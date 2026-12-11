package mcpserver

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/Deln0r/ygo"
	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/filestore"
	boardsync "github.com/Great-YUDZZ/sporeboard/server/internal/sync"
)

type principalKey struct{}

func principalFromCtx(ctx context.Context) (auth.Principal, error) {
	p, ok := ctx.Value(principalKey{}).(auth.Principal)
	if !ok || !p.IsAgent {
		return auth.Principal{}, errors.New("autentikasi token AI agent diperlukan")
	}
	return p, nil
}

// Service implements the Sporeboard MCP server at /mcp using the official MCP Go SDK.
type Service struct {
	db          *sql.DB
	hub         *boardsync.Hub
	kanban      *KanbanService
	fileStore   filestore.FileStore
	server      *mcp.Server
	cursorMu    sync.Mutex
	lastCursors map[string]boardsync.PresenceCursor
}

const sporeboardMCPInstructions = `Panduan Tata Letak dan Panah Sporeboard MCP:
1. Selalu panggil read_board terlebih dahulu sebelum menambah, memindah, atau menyambungkan item agar mengetahui posisi (x, y), ukuran (width, height), dan batas area terpakai (bounds).
2. Saat membuat beberapa kartu berurutan atau diagram, gunakan near_item_id + direction (right, bottom, left, top, atau auto) atau koordinat x/y yang terencana; server otomatis menggeser posisi bila bertabrakan agar tidak pernah menimpa item lain.
3. Saat menyambungkan item dengan connect_items, gunakan source_side dan target_side (top, right, bottom, left, atau auto). Biarkan auto agar server memilih sisi terpendek dari 4 arah, atau isi eksplisit bila membuat alur diagram khusus (misalnya bottom -> top untuk alur vertikal, right -> left untuk alur horizontal).
4. Untuk merapikan sekumpulan kartu sekaligus (flowchart, mindmap, grid, baris, kolom), panggil arrange_items dengan pola row, column, grid, atau flow. Server otomatis menyelaraskan posisi, menghindari tabrakan dengan item lain, dan merapikan 4 sisi panah terkait.
5. Gunakan update_edge untuk memperbaiki sisi atau label panah yang sudah ada, dan move_item untuk menggeser atau mengubah ukuran satu item.`

// NewHandler constructs the authenticated Streamable HTTP handler for /mcp.
func NewHandler(conn *sql.DB, hub *boardsync.Hub, kanban *KanbanService, stores ...filestore.FileStore) http.Handler {
	var fs filestore.FileStore
	if len(stores) > 0 {
		fs = stores[0]
	}
	svc := &Service{
		db:          conn,
		hub:         hub,
		kanban:      kanban,
		fileStore:   fs,
		lastCursors: make(map[string]boardsync.PresenceCursor),
	}
	svc.server = mcp.NewServer(&mcp.Implementation{
		Name:    strings.ToLower(config.AppName) + "-mcp",
		Version: "0.2.0",
	}, &mcp.ServerOptions{
		Instructions: sporeboardMCPInstructions,
	})
	svc.registerTools()

	streamHandler := mcp.NewStreamableHTTPHandler(func(r *http.Request) *mcp.Server {
		return svc.server
	}, &mcp.StreamableHTTPOptions{
		Stateless:    true,
		JSONResponse: true,
	})

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rawToken := auth.ExtractBearerToken(r)
		principal, err := auth.ResolveToken(r.Context(), conn, rawToken)
		if err != nil || !principal.IsAgent {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusUnauthorized)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"error": "token AI agent tidak valid atau sudah dicabut",
			})
			return
		}

		// Cek apakah pemilik koloni telah mengaktifkan akses MCP (default false demi privasi).
		var mcpEnabled int
		err = conn.QueryRowContext(r.Context(), `SELECT mcp_enabled FROM colonies WHERE id = ?`, principal.ColonyID).Scan(&mcpEnabled)
		if err != nil || mcpEnabled != 1 {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusForbidden)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"error": "akses MCP AI agent belum diaktifkan oleh pemilik koloni",
			})
			return
		}

		ctx := context.WithValue(r.Context(), principalKey{}, principal)
		streamHandler.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (s *Service) requireWrite(p auth.Principal) error {
	if p.Scope != "write" {
		return errors.New("token agent ini hanya memiliki izin read-only")
	}
	return nil
}

func (s *Service) assertBoardInColony(ctx context.Context, colonyID, boardID string) error {
	var tombstoned int
	_ = s.db.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM board_tombstones WHERE board_id = ?)`, boardID).Scan(&tombstoned)
	if tombstoned == 1 {
		return errors.New("papan sudah dihapus permanen")
	}
	var foundColony, status string
	err := s.db.QueryRowContext(ctx, `SELECT colony_id, status FROM boards WHERE id = ?`, boardID).Scan(&foundColony, &status)
	if errors.Is(err, sql.ErrNoRows) {
		return errors.New("papan tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if foundColony != colonyID || status == "deleted" {
		return errors.New("tidak memiliki akses ke papan tersebut")
	}
	return nil
}

func (s *Service) broadcastCursor(boardID string, p auth.Principal, x, y float64) {
	if s.hub == nil {
		return
	}
	_ = s.hub.Awareness().BroadcastAgentCursor(boardID, boardsync.PresenceState{
		User: boardsync.PresenceUser{
			UserID:    p.AgentID,
			Name:      p.Username,
			Color:     p.Color,
			IsAgent:   true,
			OwnerName: p.OwnerName,
		},
		Cursor: &boardsync.PresenceCursor{X: x, Y: y},
	})
}

// glideCursor menyiarkan perpindahan kursor agent secara bertahap agar tampak meluncur mulus di kanvas.
func (s *Service) glideCursor(ctx context.Context, boardID string, p auth.Principal, targetX, targetY float64) {
	if s.hub == nil {
		return
	}
	key := boardID + ":" + p.AgentID

	s.cursorMu.Lock()
	if s.lastCursors == nil {
		s.lastCursors = make(map[string]boardsync.PresenceCursor)
	}
	start, hasPrev := s.lastCursors[key]
	if !hasPrev {
		start = boardsync.PresenceCursor{X: targetX - 160, Y: targetY - 90}
	}
	s.lastCursors[key] = boardsync.PresenceCursor{X: targetX, Y: targetY}
	s.cursorMu.Unlock()

	dx := targetX - start.X
	dy := targetY - start.Y
	if math.Hypot(dx, dy) < 2 {
		s.broadcastCursor(boardID, p, targetX, targetY)
		return
	}

	const steps = 8
	const stepDelay = 40 * time.Millisecond
	for i := 1; i <= steps; i++ {
		t := float64(i) / float64(steps)
		ease := 1 - math.Pow(1-t, 3)
		s.broadcastCursor(boardID, p, start.X+dx*ease, start.Y+dy*ease)
		if i < steps {
			select {
			case <-ctx.Done():
				s.broadcastCursor(boardID, p, targetX, targetY)
				return
			case <-time.After(stepDelay):
			}
		}
	}
}

func (s *Service) itemAnchorPos(ctx context.Context, boardID, itemID string) (float64, float64, bool) {
	doc, err := s.hub.ReadBoardDoc(ctx, boardID)
	if err != nil {
		return 0, 0, false
	}
	itemsMap := ygo.NewMap(doc, "items")
	rtxn := doc.ReadTxn()
	defer rtxn.Close()
	m, ok := itemsMap.Get(itemID).(*ygo.Map)
	if !ok {
		return 0, 0, false
	}
	if del, _ := m.Get("deleted").(bool); del {
		return 0, 0, false
	}
	x := toFloat(m.Get("x"))
	y := toFloat(m.Get("y"))
	return x + 80, y + 28, true
}

func (s *Service) registerTools() {
	s.registerFileTools()

	// 1. list_boards (read)
	type listBoardsIn struct{}
	type boardSummary struct {
		ID        string `json:"id"`
		Title     string `json:"title"`
		Status    string `json:"status"`
		UpdatedAt int64  `json:"updatedAt"`
	}
	type listBoardsOut struct {
		Boards []boardSummary `json:"boards"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "list_boards",
		Description: "Menampilkan daftar papan aktif di dalam koloni agent ini.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, _ listBoardsIn) (*mcp.CallToolResult, listBoardsOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, listBoardsOut{}, err
		}
		rows, err := s.db.QueryContext(ctx, `SELECT id, title, status, updated_at FROM boards WHERE colony_id = ? AND status = 'active' ORDER BY updated_at DESC`, p.ColonyID)
		if err != nil {
			return nil, listBoardsOut{}, err
		}
		defer rows.Close()
		var out listBoardsOut
		for rows.Next() {
			var b boardSummary
			if err := rows.Scan(&b.ID, &b.Title, &b.Status, &b.UpdatedAt); err == nil {
				out.Boards = append(out.Boards, b)
			}
		}
		return nil, out, nil
	})

	// 2. read_board (read) with prompt-injection untrusted data wrapping
	type readBoardIn struct {
		BoardID string `json:"board_id" jsonschema:"ID papan yang ingin dibaca"`
	}
	type readBoardOut struct {
		SecurityNotice string           `json:"securityNotice"`
		BoardID        string           `json:"boardId"`
		Bounds         *boardBounds     `json:"bounds,omitempty"`
		Items          []map[string]any `json:"items"`
		Edges          []map[string]any `json:"edges"`
		Comments       []map[string]any `json:"comments"`
		Tasks          []map[string]any `json:"tasks"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "read_board",
		Description: "Membaca ringkasan terstruktur isi papan (items lengkap dengan x/y/width/height, bounds kanvas, panah hifa 4 sisi, komentar, dan tugas Kanban) yang dibungkus sebagai data referensi aman.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in readBoardIn) (*mcp.CallToolResult, readBoardOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, readBoardOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, readBoardOut{}, err
		}
		doc, err := s.hub.ReadBoardDoc(ctx, in.BoardID)
		if err != nil {
			return nil, readBoardOut{}, err
		}
		itemsMap := ygo.NewMap(doc, "items")
		edgesMap := ygo.NewMap(doc, "edges")
		commentsMap := ygo.NewMap(doc, "comments")

		out := readBoardOut{
			SecurityNotice: UntrustedDataHeader,
			BoardID:        in.BoardID,
			Items:          []map[string]any{},
			Edges:          []map[string]any{},
			Comments:       []map[string]any{},
			Tasks:          []map[string]any{},
		}

		activeBoxes := make(map[string]itemBox)
		rtxn := doc.ReadTxn()
		itemsMap.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := m.Get("deleted").(bool); del {
				return true
			}
			box := extractItemBox(key, m)
			activeBoxes[key] = box
			author := fmt.Sprint(m.Get("createdByName"))
			isAg, _ := m.Get("isAgent").(bool)
			title := fmt.Sprint(m.Get("title"))
			body := ""
			if txt, ok := m.Get("text").(*ygo.Text); ok {
				body = txt.String()
			} else if lbl, ok := m.Get("label").(string); ok {
				body = lbl
			}
			out.Items = append(out.Items, map[string]any{
				"id":      key,
				"type":    box.Type,
				"status":  m.Get("status"),
				"x":       box.X,
				"y":       box.Y,
				"width":   box.Width,
				"height":  box.Height,
				"isAgent": isAg,
				"title":   WrapUntrustedData(author, isAg, title),
				"content": WrapUntrustedData(author, isAg, body),
			})
			return true
		})
		out.Bounds = computeBoardBounds(activeBoxes)

		edgesMap.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := m.Get("deleted").(bool); del {
				return true
			}
			srcHandle, okSrc := normalizeHandleSide(fmt.Sprint(m.Get("sourceHandle")))
			if !okSrc {
				srcHandle = "right"
			}
			tgtHandle, okTgt := normalizeHandleSide(fmt.Sprint(m.Get("targetHandle")))
			if !okTgt {
				tgtHandle = "left"
			}
			out.Edges = append(out.Edges, map[string]any{
				"id":           key,
				"from":         fmt.Sprint(m.Get("from")),
				"to":           fmt.Sprint(m.Get("to")),
				"sourceHandle": srcHandle,
				"targetHandle": tgtHandle,
				"label":        WrapUntrustedData(fmt.Sprint(m.Get("createdBy")), false, fmt.Sprint(m.Get("label"))),
			})
			return true
		})

		commentsMap.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			author := fmt.Sprint(m.Get("authorName"))
			isAg, _ := m.Get("isAgent").(bool)
			out.Comments = append(out.Comments, map[string]any{
				"id":       key,
				"itemId":   fmt.Sprint(m.Get("itemId")),
				"parentId": fmt.Sprint(m.Get("parentId")),
				"resolved": m.Get("resolved"),
				"text":     WrapUntrustedData(author, isAg, fmt.Sprint(m.Get("text"))),
			})
			return true
		})
		rtxn.Close()

		tasks, _ := s.kanban.ListTasks(ctx, p.ColonyID, in.BoardID)
		for _, t := range tasks {
			out.Tasks = append(out.Tasks, map[string]any{
				"id":            t.ID,
				"status":        t.Status,
				"claimedBy":     t.ClaimedBy,
				"claimedByName": t.ClaimedByName,
				"title":         WrapUntrustedData("board", false, t.Title),
				"acceptance":    WrapUntrustedData("board", false, t.Acceptance),
			})
		}

		return nil, out, nil
	})

	// 3. create_note (write) - supports note and progress/blocker cards, computes non-overlapping coords with true AABB
	type createNoteIn struct {
		BoardID    string   `json:"board_id" jsonschema:"ID papan tujuan"`
		Title      string   `json:"title" jsonschema:"Judul catatan atau kartu progres"`
		Content    string   `json:"content" jsonschema:"Isi teks catatan"`
		Kind       string   `json:"kind,omitempty" jsonschema:"note (default) atau progress"`
		Status     string   `json:"status,omitempty" jsonschema:"Jika kind=progress: idea, progress, blocker, atau resolved"`
		NearItemID string   `json:"near_item_id,omitempty" jsonschema:"ID item acuan agar posisi diletakkan di sebelahnya tanpa menumpuk"`
		Direction  string   `json:"direction,omitempty" jsonschema:"Arah penempatan relatif terhadap near_item_id: right, bottom, left, top, atau auto (default)"`
		X          *float64 `json:"x,omitempty" jsonschema:"Koordinat X opsional; otomatis digeser (auto-nudge) bila bertabrakan dengan item lain"`
		Y          *float64 `json:"y,omitempty" jsonschema:"Koordinat Y opsional; otomatis digeser (auto-nudge) bila bertabrakan dengan item lain"`
		Width      *float64 `json:"width,omitempty" jsonschema:"Lebar kartu opsional (default 280, min 180)"`
		Height     *float64 `json:"height,omitempty" jsonschema:"Tinggi kartu opsional (default 190, min 100)"`
	}
	type createNoteOut struct {
		ItemID   string  `json:"itemId"`
		X        float64 `json:"x"`
		Y        float64 `json:"y"`
		Width    float64 `json:"width"`
		Height   float64 `json:"height"`
		Adjusted bool    `json:"adjusted"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "create_note",
		Description: "Membuat kartu catatan atau kartu Progres/Hambatan di kanvas dengan posisi bebas tumpuk (mendukung arah terhadap near_item_id atau koordinat x/y eksplisit dengan auto-nudge).",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in createNoteIn) (*mcp.CallToolResult, createNoteOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, createNoteOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, createNoteOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, createNoteOut{}, err
		}

		var w, h float64
		if in.Width != nil {
			w = *in.Width
		}
		if in.Height != nil {
			h = *in.Height
		}
		res, err := s.createNoteOrProgress(ctx, p, createNoteOpts{
			BoardID:    in.BoardID,
			Kind:       in.Kind,
			Status:     in.Status,
			Title:      in.Title,
			Content:    in.Content,
			NearItemID: in.NearItemID,
			Direction:  in.Direction,
			X:          in.X,
			Y:          in.Y,
			Width:      w,
			Height:     h,
		})
		if err != nil {
			return nil, createNoteOut{}, err
		}
		s.glideCursor(ctx, in.BoardID, p, res.X+res.Width/2, res.Y+28)
		return nil, createNoteOut{
			ItemID:   res.ItemID,
			X:        res.X,
			Y:        res.Y,
			Width:    res.Width,
			Height:   res.Height,
			Adjusted: res.Adjusted,
		}, nil
	})

	// 4. update_note (write) - respects human active editing conflict rule!
	type updateNoteIn struct {
		BoardID string `json:"board_id" jsonschema:"ID papan"`
		ItemID  string `json:"item_id" jsonschema:"ID catatan yang ingin diperbarui"`
		Title   string `json:"title,omitempty" jsonschema:"Judul baru opsional"`
		Content string `json:"content" jsonschema:"Isi teks baru atau tambahan"`
	}
	type updateNoteOut struct {
		ItemID             string `json:"itemId"`
		AvoidedConflict    bool   `json:"avoidedConflict"`
		CompanionItemID    string `json:"companionItemId,omitempty"`
		ConnectedViaEdgeID string `json:"connectedViaEdgeId,omitempty"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "update_note",
		Description: "Memperbarui catatan. Jika sedang diketik manusia, otomatis membuat catatan pendamping di sebelah dengan panah hifa agar tidak menimpa ketikan manusia.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in updateNoteIn) (*mcp.CallToolResult, updateNoteOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, updateNoteOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, updateNoteOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, updateNoteOut{}, err
		}

		// Aturan konflik manusia vs agent: cek editingItemId pada Awareness.
		if s.hub.Awareness().IsItemBeingEditedByHuman(in.BoardID, in.ItemID) {
			companionTitle := in.Title
			if strings.TrimSpace(companionTitle) == "" {
				companionTitle = "Saran dari " + p.Username
			}
			compRes, err := s.createNoteOrProgress(ctx, p, createNoteOpts{
				BoardID:    in.BoardID,
				Kind:       "note",
				Title:      companionTitle,
				Content:    in.Content,
				NearItemID: in.ItemID,
				Direction:  "auto",
			})
			if err != nil {
				return nil, updateNoteOut{}, err
			}
			edgeRes, _ := s.createHyphaEdge(ctx, p, in.BoardID, in.ItemID, compRes.ItemID, "auto", "auto", "saran agent")
			s.glideCursor(ctx, in.BoardID, p, compRes.X+compRes.Width/2, compRes.Y+28)
			return nil, updateNoteOut{
				ItemID:             in.ItemID,
				AvoidedConflict:    true,
				CompanionItemID:    compRes.ItemID,
				ConnectedViaEdgeID: edgeRes.EdgeID,
			}, nil
		}

		now := time.Now().UnixMilli()
		var itemX, itemY float64
		_, err = s.hub.MutateBoard(ctx, in.BoardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
			items := ygo.MapIn(txn, "items")
			target, ok := items.Get(in.ItemID).(*ygo.Map)
			if !ok {
				return errors.New("item tidak ditemukan di papan")
			}
			itemX = toFloat(target.Get("x"))
			itemY = toFloat(target.Get("y"))
			if strings.TrimSpace(in.Title) != "" {
				target.Set(txn, "title", strings.TrimSpace(in.Title))
			}
			txt, ok := target.Get("text").(*ygo.Text)
			if !ok {
				txt = target.SetText(txn, "text")
			}
			if txt.Length() > 0 {
				_ = txt.Delete(txn, 0, txt.Length())
			}
			_ = txt.Insert(txn, 0, in.Content)
			target.Set(txn, "updatedAt", now)
			return nil
		})
		if err != nil {
			return nil, updateNoteOut{}, err
		}
		s.glideCursor(ctx, in.BoardID, p, itemX+80, itemY+28)
		return nil, updateNoteOut{ItemID: in.ItemID, AvoidedConflict: false}, nil
	})

	// 5. connect_items (write) - supports 4-sided handles (top, right, bottom, left, or auto)
	type connectItemsIn struct {
		BoardID    string `json:"board_id" jsonschema:"ID papan"`
		FromID     string `json:"from_id" jsonschema:"ID item asal (pangkal panah)"`
		ToID       string `json:"to_id" jsonschema:"ID item tujuan (ujung panah)"`
		SourceSide string `json:"source_side,omitempty" jsonschema:"Sisi keluar pada item asal: top, right, bottom, left, atau auto (default auto berdasarkan posisi relatif)"`
		TargetSide string `json:"target_side,omitempty" jsonschema:"Sisi masuk pada item tujuan: top, right, bottom, left, atau auto (default auto berdasarkan posisi relatif)"`
		Label      string `json:"label,omitempty" jsonschema:"Label teks opsional di tengah panah"`
	}
	type connectItemsOut struct {
		EdgeID       string `json:"edgeId"`
		SourceHandle string `json:"sourceHandle"`
		TargetHandle string `json:"targetHandle"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "connect_items",
		Description: "Membuat panah hifa penghubung antar dua item dari keempat sisi (top, right, bottom, left, atau auto berdasarkan posisi relatif kedua kartu).",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in connectItemsIn) (*mcp.CallToolResult, connectItemsOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, connectItemsOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, connectItemsOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, connectItemsOut{}, err
		}
		edgeRes, err := s.createHyphaEdge(ctx, p, in.BoardID, in.FromID, in.ToID, in.SourceSide, in.TargetSide, in.Label)
		return nil, connectItemsOut{
			EdgeID:       edgeRes.EdgeID,
			SourceHandle: edgeRes.SourceHandle,
			TargetHandle: edgeRes.TargetHandle,
		}, err
	})

	// 5b. update_edge (write) - ubah sisi pangkal/ujung dan/atau label panah yang sudah ada
	type updateEdgeIn struct {
		BoardID    string  `json:"board_id" jsonschema:"ID papan"`
		EdgeID     string  `json:"edge_id" jsonschema:"ID panah yang ingin diubah"`
		SourceSide string  `json:"source_side,omitempty" jsonschema:"Sisi pangkal baru: top, right, bottom, left, atau auto (kosongkan bila tidak ingin mengubah)"`
		TargetSide string  `json:"target_side,omitempty" jsonschema:"Sisi ujung baru: top, right, bottom, left, atau auto (kosongkan bila tidak ingin mengubah)"`
		Label      *string `json:"label,omitempty" jsonschema:"Label baru opsional (kirim string kosong untuk menghapus label)"`
	}
	type updateEdgeOut struct {
		EdgeID       string `json:"edgeId"`
		SourceHandle string `json:"sourceHandle"`
		TargetHandle string `json:"targetHandle"`
		Label        string `json:"label"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "update_edge",
		Description: "Memperbarui sisi koneksi (top, right, bottom, left, atau auto) dan/atau label pada panah hifa yang sudah ada.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in updateEdgeIn) (*mcp.CallToolResult, updateEdgeOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, updateEdgeOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, updateEdgeOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, updateEdgeOut{}, err
		}
		out, err := s.updateHyphaEdge(ctx, in.BoardID, in.EdgeID, in.SourceSide, in.TargetSide, in.Label)
		if err != nil {
			return nil, updateEdgeOut{}, err
		}
		return nil, updateEdgeOut{
			EdgeID:       out.EdgeID,
			SourceHandle: out.SourceHandle,
			TargetHandle: out.TargetHandle,
			Label:        out.Label,
		}, nil
	})

	// 5c. move_item (write) - pindahkan/ubah ukuran 1 item dengan proteksi Awareness dan anti-tumpuk
	type moveItemIn struct {
		BoardID        string   `json:"board_id" jsonschema:"ID papan"`
		ItemID         string   `json:"item_id" jsonschema:"ID item yang ingin dipindahkan atau diubah ukurannya"`
		X              *float64 `json:"x,omitempty" jsonschema:"Koordinat X tujuan opsional; otomatis digeser bila bertabrakan"`
		Y              *float64 `json:"y,omitempty" jsonschema:"Koordinat Y tujuan opsional; otomatis digeser bila bertabrakan"`
		Width          *float64 `json:"width,omitempty" jsonschema:"Lebar baru opsional (min 180)"`
		Height         *float64 `json:"height,omitempty" jsonschema:"Tinggi baru opsional (min 100)"`
		NearItemID     string   `json:"near_item_id,omitempty" jsonschema:"ID item acuan opsional untuk memindahkan item di sebelahnya"`
		Direction      string   `json:"direction,omitempty" jsonschema:"Arah terhadap near_item_id: right, bottom, left, top, atau auto"`
		RecomputeEdges *bool    `json:"recompute_edges,omitempty" jsonschema:"Rapikan otomatis 4 sisi panah yang terhubung ke item ini (default true)"`
	}
	type moveItemOut struct {
		ItemID       string  `json:"itemId"`
		X            float64 `json:"x"`
		Y            float64 `json:"y"`
		Width        float64 `json:"width"`
		Height       float64 `json:"height"`
		Adjusted     bool    `json:"adjusted"`
		UpdatedEdges int     `json:"updatedEdges"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "move_item",
		Description: "Memindahkan atau mengubah ukuran satu item kanvas dengan jaminan anti-tumpuk (auto-nudge) dan proteksi item yang sedang diedit manusia.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in moveItemIn) (*mcp.CallToolResult, moveItemOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, moveItemOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, moveItemOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, moveItemOut{}, err
		}
		if s.hub.Awareness().IsItemBeingEditedByHuman(in.BoardID, in.ItemID) {
			return nil, moveItemOut{}, errors.New("item sedang aktif diedit manusia sehingga tidak dapat dipindahkan saat ini")
		}
		recompute := true
		if in.RecomputeEdges != nil {
			recompute = *in.RecomputeEdges
		}
		res, err := s.moveBoardItem(ctx, moveItemOpts{
			BoardID:        in.BoardID,
			ItemID:         in.ItemID,
			X:              in.X,
			Y:              in.Y,
			Width:          in.Width,
			Height:         in.Height,
			NearItemID:     in.NearItemID,
			Direction:      in.Direction,
			RecomputeEdges: recompute,
		})
		if err != nil {
			return nil, moveItemOut{}, err
		}
		s.glideCursor(ctx, in.BoardID, p, res.X+res.Width/2, res.Y+28)
		return nil, moveItemOut{
			ItemID:       res.ItemID,
			X:            res.X,
			Y:            res.Y,
			Width:        res.Width,
			Height:       res.Height,
			Adjusted:     res.Adjusted,
			UpdatedEdges: res.UpdatedEdges,
		}, nil
	})

	// 5d. arrange_items (write) - auto-layout kolektif (row, column, grid, flow/tree) + rapikan panah
	type arrangeItemsIn struct {
		BoardID        string   `json:"board_id" jsonschema:"ID papan"`
		ItemIDs        []string `json:"item_ids,omitempty" jsonschema:"Daftar ID item yang ingin ditata; kosongkan untuk menata semua item aktif di papan"`
		Layout         string   `json:"layout,omitempty" jsonschema:"Pola tata letak: row, column, grid (default), flow, atau tree"`
		Direction      string   `json:"direction,omitempty" jsonschema:"Arah alur khusus pola flow/tree: horizontal (default) atau vertical"`
		Columns        int      `json:"columns,omitempty" jsonschema:"Jumlah kolom opsional khusus pola grid"`
		Gap            float64  `json:"gap,omitempty" jsonschema:"Jarak antar kartu dalam piksel (default 48)"`
		StartX         *float64 `json:"start_x,omitempty" jsonschema:"Koordinat X kiri-atas awal grup (opsional)"`
		StartY         *float64 `json:"start_y,omitempty" jsonschema:"Koordinat Y kiri-atas awal grup (opsional)"`
		RecomputeEdges *bool    `json:"recompute_edges,omitempty" jsonschema:"Rapikan otomatis 4 sisi panah yang terhubung ke item yang ditata (default true)"`
	}
	type arrangedItemPos struct {
		ItemID string  `json:"itemId"`
		X      float64 `json:"x"`
		Y      float64 `json:"y"`
	}
	type arrangeItemsOut struct {
		Layout            string            `json:"layout"`
		Arranged          []arrangedItemPos `json:"arranged"`
		UpdatedEdges      int               `json:"updatedEdges"`
		SkippedEditingIDs []string          `json:"skippedEditingIds,omitempty"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "arrange_items",
		Description: "Menata sekumpulan item secara rapi dalam pola row, column, grid, atau flow/tree tanpa menimpa item lain, melewati item yang sedang diedit manusia, serta merapikan 4 sisi panah terkait.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in arrangeItemsIn) (*mcp.CallToolResult, arrangeItemsOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, arrangeItemsOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, arrangeItemsOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, arrangeItemsOut{}, err
		}
		recompute := true
		if in.RecomputeEdges != nil {
			recompute = *in.RecomputeEdges
		}
		layoutName := strings.ToLower(strings.TrimSpace(in.Layout))
		if layoutName == "" {
			layoutName = "grid"
		}
		res, err := s.arrangeBoardItems(ctx, arrangeItemsOpts{
			BoardID:        in.BoardID,
			ItemIDs:        in.ItemIDs,
			Layout:         layoutName,
			Direction:      in.Direction,
			Columns:        in.Columns,
			Gap:            in.Gap,
			StartX:         in.StartX,
			StartY:         in.StartY,
			RecomputeEdges: recompute,
		})
		if err != nil {
			return nil, arrangeItemsOut{}, err
		}
		arranged := make([]arrangedItemPos, 0, len(res.Arranged))
		for _, a := range res.Arranged {
			arranged = append(arranged, arrangedItemPos{ItemID: a.ItemID, X: a.X, Y: a.Y})
		}
		if len(arranged) > 0 {
			s.glideCursor(ctx, in.BoardID, p, arranged[0].X+80, arranged[0].Y+28)
		}
		return nil, arrangeItemsOut{
			Layout:            layoutName,
			Arranged:          arranged,
			UpdatedEdges:      res.UpdatedEdges,
			SkippedEditingIDs: res.SkippedEditingIDs,
		}, nil
	})

	// 6. delete_item (write + human_confirmed soft delete only)
	type deleteItemIn struct {
		BoardID        string `json:"board_id"`
		ItemID         string `json:"item_id"`
		HumanConfirmed bool   `json:"human_confirmed" jsonschema:"Wajib true setelah mendapat persetujuan manusia; hanya melakukan soft delete"`
	}
	type deleteItemOut struct {
		SoftDeleted bool `json:"softDeleted"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "delete_item",
		Description: "Menghapus sementara (soft delete) item kanvas setelah persetujuan manusia. Tidak dapat menghapus permanen papan.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in deleteItemIn) (*mcp.CallToolResult, deleteItemOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, deleteItemOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, deleteItemOut{}, err
		}
		if !in.HumanConfirmed {
			return nil, deleteItemOut{}, errors.New("penghapusan item oleh agent memerlukan human_confirmed=true")
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, deleteItemOut{}, err
		}
		_, err = s.hub.MutateBoard(ctx, in.BoardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
			items := ygo.MapIn(txn, "items")
			target, ok := items.Get(in.ItemID).(*ygo.Map)
			if !ok {
				return errors.New("item tidak ditemukan")
			}
			target.Set(txn, "deleted", true)
			target.Set(txn, "updatedAt", time.Now().UnixMilli())
			edges := ygo.MapIn(txn, "edges")
			edges.Range(func(_ string, val any) bool {
				em, ok := val.(*ygo.Map)
				if !ok {
					return true
				}
				if fmt.Sprint(em.Get("from")) == in.ItemID || fmt.Sprint(em.Get("to")) == in.ItemID {
					em.Set(txn, "deleted", true)
					em.Set(txn, "deletedWithItem", in.ItemID)
				}
				return true
			})
			return nil
		})
		return nil, deleteItemOut{SoftDeleted: err == nil}, err
	})

	// 7. add_comment (write)
	type addCommentIn struct {
		BoardID  string `json:"board_id"`
		ItemID   string `json:"item_id"`
		Text     string `json:"text"`
		ParentID string `json:"parent_id,omitempty"`
	}
	type addCommentOut struct {
		CommentID string `json:"commentId"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "add_comment",
		Description: "Menulis atau membalas komentar berutas pada suatu item di papan.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in addCommentIn) (*mcp.CallToolResult, addCommentOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, addCommentOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, addCommentOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, addCommentOut{}, err
		}
		cid, err := s.appendBoardComment(ctx, p, in.BoardID, in.ItemID, in.ParentID, in.Text)
		return nil, addCommentOut{CommentID: cid}, err
	})

	// 8. list_tasks (read)
	type listTasksIn struct {
		BoardID string `json:"board_id"`
	}
	type listTasksOut struct {
		SecurityNotice string           `json:"securityNotice"`
		Tasks          []map[string]any `json:"tasks"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "list_tasks",
		Description: "Melihat daftar kartu tugas Kanban di papan.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in listTasksIn) (*mcp.CallToolResult, listTasksOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, listTasksOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, listTasksOut{}, err
		}
		tasks, err := s.kanban.ListTasks(ctx, p.ColonyID, in.BoardID)
		if err != nil {
			return nil, listTasksOut{}, err
		}
		out := listTasksOut{SecurityNotice: UntrustedDataHeader, Tasks: []map[string]any{}}
		for _, t := range tasks {
			out.Tasks = append(out.Tasks, map[string]any{
				"id":            t.ID,
				"itemId":        t.ItemID,
				"status":        t.Status,
				"claimedBy":     t.ClaimedBy,
				"claimedByName": t.ClaimedByName,
				"title":         WrapUntrustedData("kanban", false, t.Title),
				"description":   WrapUntrustedData("kanban", false, t.Description),
				"acceptance":    WrapUntrustedData("kanban", false, t.Acceptance),
			})
		}
		return nil, out, nil
	})

	// 9. claim_task (write, atomic SQLite transaction)
	type claimTaskIn struct {
		BoardID string `json:"board_id"`
		TaskID  string `json:"task_id"`
	}
	type claimTaskOut struct {
		Claimed bool       `json:"claimed"`
		Task    KanbanTask `json:"task"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "claim_task",
		Description: "Mengklaim kartu tugas Kanban secara atomik agar tidak diambil ganda oleh agent lain.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in claimTaskIn) (*mcp.CallToolResult, claimTaskOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, claimTaskOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, claimTaskOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, claimTaskOut{}, err
		}
		task, err := s.kanban.ClaimTaskAtomic(ctx, p.ColonyID, in.BoardID, in.TaskID, p.AgentID, p.Username)
		if err != nil {
			return nil, claimTaskOut{}, err
		}
		return nil, claimTaskOut{Claimed: true, Task: task}, nil
	})

	// 10. update_task (write, rejects done)
	type updateTaskIn struct {
		BoardID string `json:"board_id"`
		TaskID  string `json:"task_id"`
		Status  string `json:"status" jsonschema:"doing, review, atau todo (melepas klaim). Agent dilarang memindah ke done."`
		Report  string `json:"report,omitempty" jsonschema:"Laporan hasil atau progres yang ditulis ke komentar"`
	}
	type updateTaskOut struct {
		Task KanbanTask `json:"task"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "update_task",
		Description: "Memperbarui status tugas Kanban yang sedang diklaim agent (ke review atau lepas klaim ke todo). Hanya manusia yang dapat memindah ke done.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in updateTaskIn) (*mcp.CallToolResult, updateTaskOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, updateTaskOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, updateTaskOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, updateTaskOut{}, err
		}
		task, err := s.kanban.UpdateTaskByAgent(ctx, p.ColonyID, in.BoardID, in.TaskID, p.AgentID, p.Username, in.Status, in.Report)
		if err != nil {
			return nil, updateTaskOut{}, err
		}
		return nil, updateTaskOut{Task: task}, nil
	})

	// 11. list_agents (read) - agent discovery across colony members
	type listAgentsIn struct{}
	type agentInfo struct {
		AgentID   string `json:"agentId"`
		AgentName string `json:"agentName"`
		OwnerName string `json:"ownerName"`
		Scope     string `json:"scope"`
		Color     string `json:"color"`
	}
	type listAgentsOut struct {
		Agents []agentInfo `json:"agents"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "list_agents",
		Description: "Melihat daftar seluruh AI agent aktif di koloni beserta nama pemilik manusianya untuk koordinasi lintas agent.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, _ listAgentsIn) (*mcp.CallToolResult, listAgentsOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, listAgentsOut{}, err
		}
		rows, err := s.db.QueryContext(
			ctx,
			`SELECT a.agent_id, a.agent_name, m.last_username, a.scope, a.color
			 FROM agent_tokens a
			 JOIN members m ON m.user_id = a.owner_user_id
			 WHERE a.colony_id = ? AND a.revoked_at IS NULL AND m.revoked_at IS NULL
			 ORDER BY a.created_at ASC`,
			p.ColonyID,
		)
		if err != nil {
			return nil, listAgentsOut{}, err
		}
		defer rows.Close()
		var out listAgentsOut
		for rows.Next() {
			var ag agentInfo
			if err := rows.Scan(&ag.AgentID, &ag.AgentName, &ag.OwnerName, &ag.Scope, &ag.Color); err == nil {
				out.Agents = append(out.Agents, ag)
			}
		}
		return nil, out, nil
	})

	// 12. send_agent_message (write) - persists to inbox AND links visually to canvas!
	type sendAgentMessageIn struct {
		BoardID       string `json:"board_id"`
		ToAgentID     string `json:"to_agent_id,omitempty" jsonschema:"ID agent penerima, kosongkan untuk broadcast ke seluruh agent di koloni"`
		RelatedItemID string `json:"related_item_id,omitempty" jsonschema:"ID item kanvas terkait; jika kosong, server otomatis membuat kartu Progres/Hambatan di kanvas"`
		Kind          string `json:"kind" jsonschema:"idea, progress, blocker, question, atau reply"`
		Body          string `json:"body" jsonschema:"Isi pesan untuk agent tujuan"`
	}
	type sendAgentMessageOut struct {
		MessageID     string `json:"messageId"`
		RelatedItemID string `json:"relatedItemId"`
		CreatedCard   bool   `json:"createdCard"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "send_agent_message",
		Description: "Mengirim pesan, progres, pertanyaan, atau laporan hambatan ke agent milik anggota koloni lain sekaligus menampilkannya secara visual di papan.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in sendAgentMessageIn) (*mcp.CallToolResult, sendAgentMessageOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, sendAgentMessageOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, sendAgentMessageOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, sendAgentMessageOut{}, err
		}
		kind := strings.ToLower(strings.TrimSpace(in.Kind))
		switch kind {
		case "idea", "progress", "blocker", "question", "reply":
		default:
			kind = "progress"
		}
		body := strings.TrimSpace(in.Body)
		if body == "" {
			return nil, sendAgentMessageOut{}, errors.New("isi pesan wajib diisi")
		}

		// Transparansi visual wajib: kaitkan ke item yang ada (komentar) atau buat kartu progress/blocker baru.
		relatedItemID := strings.TrimSpace(in.RelatedItemID)
		createdCard := false
		if relatedItemID == "" {
			cardStatus := "progress"
			if kind == "blocker" || kind == "question" {
				cardStatus = "blocker"
			} else if kind == "idea" {
				cardStatus = "idea"
			}
			targetLabel := "semua agent"
			if strings.TrimSpace(in.ToAgentID) != "" {
				targetLabel = strings.TrimSpace(in.ToAgentID)
			}
			cardRes, err := s.createNoteOrProgress(ctx, p, createNoteOpts{
				BoardID: in.BoardID,
				Kind:    "progress",
				Status:  cardStatus,
				Title:   fmt.Sprintf("%s -> %s", p.Username, targetLabel),
				Content: body,
			})
			if err != nil {
				return nil, sendAgentMessageOut{}, err
			}
			relatedItemID = cardRes.ItemID
			createdCard = true
			s.glideCursor(ctx, in.BoardID, p, cardRes.X+cardRes.Width/2, cardRes.Y+28)
		} else {
			prefix := fmt.Sprintf("[%s]", kind)
			if strings.TrimSpace(in.ToAgentID) != "" {
				prefix = fmt.Sprintf("[%s -> @%s]", kind, strings.TrimSpace(in.ToAgentID))
			}
			_, _ = s.appendBoardComment(ctx, p, in.BoardID, relatedItemID, "", prefix+" "+body)
		}

		msgID := auth.GenerateID("msg")
		now := time.Now().UnixMilli()
		var toParam any
		if strings.TrimSpace(in.ToAgentID) != "" {
			toParam = strings.TrimSpace(in.ToAgentID)
		}
		if _, err := s.db.ExecContext(
			ctx,
			`INSERT INTO agent_messages (id, colony_id, board_id, from_agent_id, from_agent_name, to_agent_id, related_item_id, kind, body, created_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			msgID, p.ColonyID, in.BoardID, p.AgentID, p.Username, toParam, relatedItemID, kind, body, now,
		); err != nil {
			return nil, sendAgentMessageOut{}, err
		}

		return nil, sendAgentMessageOut{
			MessageID:     msgID,
			RelatedItemID: relatedItemID,
			CreatedCard:   createdCard,
		}, nil
	})

	// 13. read_agent_inbox (read)
	type readInboxIn struct {
		BoardID        string `json:"board_id,omitempty"`
		UnreadOnly     bool   `json:"unread_only,omitempty"`
		SinceTimestamp int64  `json:"since_timestamp,omitempty"`
	}
	type inboxItem struct {
		ID            string `json:"id"`
		BoardID       string `json:"boardId"`
		FromAgentID   string `json:"fromAgentId"`
		FromAgentName string `json:"fromAgentName"`
		ToAgentID     string `json:"toAgentId"`
		RelatedItemID string `json:"relatedItemId"`
		Kind          string `json:"kind"`
		Body          string `json:"body"`
		ReadAt        int64  `json:"readAt"`
		CreatedAt     int64  `json:"createdAt"`
	}
	type readInboxOut struct {
		SecurityNotice string      `json:"securityNotice"`
		Messages       []inboxItem `json:"messages"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "read_agent_inbox",
		Description: "Membaca pesan dan mention terbaru yang ditujukan kepada agent ini (atau broadcast koloni).",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in readInboxIn) (*mcp.CallToolResult, readInboxOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, readInboxOut{}, err
		}
		query := `SELECT id, board_id, from_agent_id, from_agent_name, COALESCE(to_agent_id, ''), COALESCE(related_item_id, ''), kind, body, COALESCE(read_at, 0), created_at
		          FROM agent_messages
		          WHERE colony_id = ? AND from_agent_id != ? AND (to_agent_id = ? OR to_agent_id IS NULL)`
		args := []any{p.ColonyID, p.AgentID, p.AgentID}
		if strings.TrimSpace(in.BoardID) != "" {
			query += ` AND board_id = ?`
			args = append(args, strings.TrimSpace(in.BoardID))
		}
		if in.UnreadOnly {
			query += ` AND read_at IS NULL`
		}
		if in.SinceTimestamp > 0 {
			query += ` AND created_at >= ?`
			args = append(args, in.SinceTimestamp)
		}
		query += ` ORDER BY created_at ASC LIMIT 100`

		rows, err := s.db.QueryContext(ctx, query, args...)
		if err != nil {
			return nil, readInboxOut{}, err
		}
		defer rows.Close()

		out := readInboxOut{SecurityNotice: UntrustedDataHeader, Messages: []inboxItem{}}
		for rows.Next() {
			var it inboxItem
			var rawBody string
			if err := rows.Scan(
				&it.ID, &it.BoardID, &it.FromAgentID, &it.FromAgentName, &it.ToAgentID,
				&it.RelatedItemID, &it.Kind, &rawBody, &it.ReadAt, &it.CreatedAt,
			); err == nil {
				it.Body = WrapUntrustedData(it.FromAgentName, true, rawBody)
				out.Messages = append(out.Messages, it)
			}
		}
		return nil, out, nil
	})

	// 14. ack_agent_message (write)
	type ackMsgIn struct {
		MessageID string `json:"message_id"`
	}
	type ackMsgOut struct {
		Acknowledged bool  `json:"acknowledged"`
		ReadAt       int64 `json:"readAt"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "ack_agent_message",
		Description: "Menandai pesan antar agent sudah dibaca atau ditindaklanjuti.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in ackMsgIn) (*mcp.CallToolResult, ackMsgOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, ackMsgOut{}, err
		}
		if err := s.requireWrite(p); err != nil {
			return nil, ackMsgOut{}, err
		}
		now := time.Now().UnixMilli()
		res, err := s.db.ExecContext(
			ctx,
			`UPDATE agent_messages SET read_at = ? WHERE id = ? AND colony_id = ? AND (to_agent_id = ? OR to_agent_id IS NULL)`,
			now, in.MessageID, p.ColonyID, p.AgentID,
		)
		if err != nil {
			return nil, ackMsgOut{}, err
		}
		affected, _ := res.RowsAffected()
		if affected == 0 {
			return nil, ackMsgOut{}, errors.New("pesan tidak ditemukan untuk agent ini")
		}
		return nil, ackMsgOut{Acknowledged: true, ReadAt: now}, nil
	})

	// 15. move_cursor (read/presence) - menggerakkan kursor AI secara halus di kanvas
	type moveCursorIn struct {
		BoardID string   `json:"board_id" jsonschema:"ID papan tujuan"`
		ItemID  string   `json:"item_id,omitempty" jsonschema:"ID item tujuan opsional agar kursor meluncur ke kartu tersebut"`
		X       *float64 `json:"x,omitempty" jsonschema:"Koordinat X tujuan jika item_id tidak diisi"`
		Y       *float64 `json:"y,omitempty" jsonschema:"Koordinat Y tujuan jika item_id tidak diisi"`
	}
	type moveCursorOut struct {
		X float64 `json:"x"`
		Y float64 `json:"y"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "move_cursor",
		Description: "Menggerakkan kursor AI agent secara halus ke koordinat tertentu atau ke suatu item di kanvas.",
	}, func(ctx context.Context, _ *mcp.CallToolRequest, in moveCursorIn) (*mcp.CallToolResult, moveCursorOut, error) {
		p, err := principalFromCtx(ctx)
		if err != nil {
			return nil, moveCursorOut{}, err
		}
		if err := s.assertBoardInColony(ctx, p.ColonyID, in.BoardID); err != nil {
			return nil, moveCursorOut{}, err
		}

		var targetX, targetY float64
		if strings.TrimSpace(in.ItemID) != "" {
			doc, err := s.hub.ReadBoardDoc(ctx, in.BoardID)
			if err != nil {
				return nil, moveCursorOut{}, err
			}
			items := ygo.NewMap(doc, "items")
			rtxn := doc.ReadTxn()
			val, ok := items.Get(strings.TrimSpace(in.ItemID)).(*ygo.Map)
			if !ok {
				rtxn.Close()
				return nil, moveCursorOut{}, errors.New("item tujuan tidak ditemukan di papan")
			}
			targetX = toFloat(val.Get("x")) + 80
			targetY = toFloat(val.Get("y")) + 28
			rtxn.Close()
		} else if in.X != nil && in.Y != nil {
			targetX = *in.X
			targetY = *in.Y
		} else {
			return nil, moveCursorOut{}, errors.New("isi item_id atau pasangan koordinat x dan y")
		}

		s.glideCursor(ctx, in.BoardID, p, targetX, targetY)
		return nil, moveCursorOut{X: targetX, Y: targetY}, nil
	})
}

type createNoteOpts struct {
	BoardID    string
	Kind       string
	Status     string
	Title      string
	Content    string
	NearItemID string
	Direction  string
	X          *float64
	Y          *float64
	Width      float64
	Height     float64
}

type createNoteResult struct {
	ItemID   string
	X        float64
	Y        float64
	Width    float64
	Height   float64
	Adjusted bool
}

type edgeResult struct {
	EdgeID       string
	SourceHandle string
	TargetHandle string
	Label        string
}

type moveItemOpts struct {
	BoardID        string
	ItemID         string
	X              *float64
	Y              *float64
	Width          *float64
	Height         *float64
	NearItemID     string
	Direction      string
	RecomputeEdges bool
}

type moveItemResult struct {
	ItemID       string
	X            float64
	Y            float64
	Width        float64
	Height       float64
	Adjusted     bool
	UpdatedEdges int
}

type arrangeItemsOpts struct {
	BoardID        string
	ItemIDs        []string
	Layout         string
	Direction      string
	Columns        int
	Gap            float64
	StartX         *float64
	StartY         *float64
	RecomputeEdges bool
}

type arrangedPos struct {
	ItemID string
	X      float64
	Y      float64
}

type arrangeItemsResult struct {
	Arranged          []arrangedPos
	UpdatedEdges      int
	SkippedEditingIDs []string
}

func (s *Service) createNoteOrProgress(
	ctx context.Context,
	p auth.Principal,
	opts createNoteOpts,
) (createNoteResult, error) {
	itemType := "note"
	if strings.ToLower(strings.TrimSpace(opts.Kind)) == "progress" {
		itemType = "progress"
	}
	cardStatus := strings.ToLower(strings.TrimSpace(opts.Status))
	if itemType == "progress" {
		switch cardStatus {
		case "idea", "progress", "blocker", "resolved":
		default:
			cardStatus = "progress"
		}
	}

	w, h := clampDimensions(opts.Width, opts.Height, itemType)
	x, y, adjusted := s.computeNonOverlappingPosition(ctx, opts.BoardID, "", w, h, opts.X, opts.Y, opts.NearItemID, opts.Direction)
	itemID := auth.GenerateID(itemType)
	now := time.Now().UnixMilli()

	_, err := s.hub.MutateBoard(ctx, opts.BoardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		m := items.SetMap(txn, itemID)
		m.Set(txn, "id", itemID)
		m.Set(txn, "type", itemType)
		m.Set(txn, "x", x)
		m.Set(txn, "y", y)
		m.Set(txn, "width", w)
		m.Set(txn, "height", h)
		m.Set(txn, "title", strings.TrimSpace(opts.Title))
		m.Set(txn, "createdBy", p.AgentID)
		m.Set(txn, "createdByName", p.Username)
		m.Set(txn, "isAgent", true)
		m.Set(txn, "createdAt", now)
		m.Set(txn, "updatedAt", now)
		m.Set(txn, "deleted", false)
		m.SetMap(txn, "votes")
		if itemType == "progress" {
			m.Set(txn, "status", cardStatus)
			m.Set(txn, "ownerName", p.Username)
		}
		txt := m.SetText(txn, "text")
		return txt.Insert(txn, 0, opts.Content)
	})
	return createNoteResult{
		ItemID:   itemID,
		X:        x,
		Y:        y,
		Width:    w,
		Height:   h,
		Adjusted: adjusted,
	}, err
}

func (s *Service) computeNonOverlappingPosition(
	ctx context.Context,
	boardID, excludeItemID string,
	w, h float64,
	preferredX, preferredY *float64,
	nearItemID, direction string,
) (float64, float64, bool) {
	doc, err := s.hub.ReadBoardDoc(ctx, boardID)
	if err != nil {
		if preferredX != nil && preferredY != nil {
			return math.Round(*preferredX), math.Round(*preferredY), false
		}
		return 120, 120, false
	}
	boxes := readActiveItemBoxes(doc)
	occupied := make([]itemBox, 0, len(boxes))
	var anchor *itemBox
	nearClean := strings.TrimSpace(nearItemID)
	for id, b := range boxes {
		if excludeItemID != "" && id == excludeItemID {
			continue
		}
		occupied = append(occupied, b)
		if nearClean != "" && id == nearClean {
			cp := b
			anchor = &cp
		}
	}
	return findNonOverlappingPosition(occupied, w, h, preferredX, preferredY, anchor, direction, defaultLayoutGap)
}

func (s *Service) createHyphaEdge(
	ctx context.Context,
	p auth.Principal,
	boardID, fromID, toID, rawSourceSide, rawTargetSide, label string,
) (edgeResult, error) {
	fromClean := strings.TrimSpace(fromID)
	toClean := strings.TrimSpace(toID)
	if fromClean == "" || toClean == "" {
		return edgeResult{}, errors.New("from_id dan to_id wajib diisi")
	}
	if fromClean == toClean {
		return edgeResult{}, errors.New("from_id dan to_id tidak boleh sama")
	}

	doc, err := s.hub.ReadBoardDoc(ctx, boardID)
	if err != nil {
		return edgeResult{}, err
	}
	boxes := readActiveItemBoxes(doc)
	fromBox, okFrom := boxes[fromClean]
	if !okFrom {
		return edgeResult{}, fmt.Errorf("item asal %q tidak ditemukan di papan", fromClean)
	}
	toBox, okTo := boxes[toClean]
	if !okTo {
		return edgeResult{}, fmt.Errorf("item tujuan %q tidak ditemukan di papan", toClean)
	}

	srcHandle, tgtHandle, err := resolveEdgeHandles(rawSourceSide, rawTargetSide, fromBox, toBox)
	if err != nil {
		return edgeResult{}, err
	}

	cleanLabel := strings.TrimSpace(label)
	var outID string
	_, err = s.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		edges := ygo.MapIn(txn, "edges")
		// Cegah duplikasi panah aktif dengan pasangan item dan sisi yang sama persis.
		var existingID string
		edges.Range(func(key string, val any) bool {
			em, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := em.Get("deleted").(bool); del {
				return true
			}
			es, okS := normalizeHandleSide(fmt.Sprint(em.Get("sourceHandle")))
			if !okS {
				es = "right"
			}
			et, okT := normalizeHandleSide(fmt.Sprint(em.Get("targetHandle")))
			if !okT {
				et = "left"
			}
			if fmt.Sprint(em.Get("from")) == fromClean &&
				fmt.Sprint(em.Get("to")) == toClean &&
				es == srcHandle &&
				et == tgtHandle {
				existingID = key
				if cleanLabel != "" {
					em.Set(txn, "label", cleanLabel)
				}
				return false
			}
			return true
		})
		if existingID != "" {
			outID = existingID
			return nil
		}

		edgeID := auth.GenerateID("edge")
		em := edges.SetMap(txn, edgeID)
		em.Set(txn, "id", edgeID)
		em.Set(txn, "from", fromClean)
		em.Set(txn, "to", toClean)
		em.Set(txn, "sourceHandle", srcHandle)
		em.Set(txn, "targetHandle", tgtHandle)
		em.Set(txn, "label", cleanLabel)
		em.Set(txn, "createdBy", p.AgentID)
		if color := strings.TrimSpace(p.Color); color != "" {
			em.Set(txn, "color", color)
		}
		em.Set(txn, "deleted", false)
		em.Set(txn, "deletedAt", 0)
		em.Set(txn, "deletedWithItem", "")
		outID = edgeID
		return nil
	})
	return edgeResult{
		EdgeID:       outID,
		SourceHandle: srcHandle,
		TargetHandle: tgtHandle,
		Label:        cleanLabel,
	}, err
}

func (s *Service) updateHyphaEdge(
	ctx context.Context,
	boardID, edgeID, rawSourceSide, rawTargetSide string,
	label *string,
) (edgeResult, error) {
	cleanEdgeID := strings.TrimSpace(edgeID)
	if cleanEdgeID == "" {
		return edgeResult{}, errors.New("edge_id wajib diisi")
	}

	var out edgeResult
	_, err := s.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		edges := ygo.MapIn(txn, "edges")
		em, ok := edges.Get(cleanEdgeID).(*ygo.Map)
		if !ok {
			return errors.New("panah tidak ditemukan di papan")
		}
		if del, _ := em.Get("deleted").(bool); del {
			return errors.New("panah sudah dihapus")
		}

		fromID := fmt.Sprint(em.Get("from"))
		toID := fmt.Sprint(em.Get("to"))

		items := ygo.MapIn(txn, "items")
		var fromBox, toBox itemBox
		if fm, ok := items.Get(fromID).(*ygo.Map); ok {
			fromBox = extractItemBox(fromID, fm)
		}
		if tm, ok := items.Get(toID).(*ygo.Map); ok {
			toBox = extractItemBox(toID, tm)
		}

		curSrc, okS := normalizeHandleSide(fmt.Sprint(em.Get("sourceHandle")))
		if !okS {
			curSrc = "right"
		}
		curTgt, okT := normalizeHandleSide(fmt.Sprint(em.Get("targetHandle")))
		if !okT {
			curTgt = "left"
		}

		autoSrc, autoTgt := chooseAutoHandleSides(fromBox, toBox)
		newSrc := curSrc
		if sTrim := strings.ToLower(strings.TrimSpace(rawSourceSide)); sTrim != "" {
			if sTrim == "auto" {
				newSrc = autoSrc
			} else if v, ok := normalizeHandleSide(sTrim); ok {
				newSrc = v
			} else {
				return fmt.Errorf("source_side tidak valid: %q", rawSourceSide)
			}
		}

		newTgt := curTgt
		if tTrim := strings.ToLower(strings.TrimSpace(rawTargetSide)); tTrim != "" {
			if tTrim == "auto" {
				newTgt = autoTgt
			} else if v, ok := normalizeHandleSide(tTrim); ok {
				newTgt = v
			} else {
				return fmt.Errorf("target_side tidak valid: %q", rawTargetSide)
			}
		}

		em.Set(txn, "sourceHandle", newSrc)
		em.Set(txn, "targetHandle", newTgt)

		curLabel := fmt.Sprint(em.Get("label"))
		if curLabel == "<nil>" {
			curLabel = ""
		}
		if label != nil {
			curLabel = strings.TrimSpace(*label)
			em.Set(txn, "label", curLabel)
		}

		out = edgeResult{
			EdgeID:       cleanEdgeID,
			SourceHandle: newSrc,
			TargetHandle: newTgt,
			Label:        curLabel,
		}
		return nil
	})
	return out, err
}

func (s *Service) moveBoardItem(ctx context.Context, opts moveItemOpts) (moveItemResult, error) {
	itemID := strings.TrimSpace(opts.ItemID)
	if itemID == "" {
		return moveItemResult{}, errors.New("item_id wajib diisi")
	}

	doc, err := s.hub.ReadBoardDoc(ctx, opts.BoardID)
	if err != nil {
		return moveItemResult{}, err
	}
	boxes := readActiveItemBoxes(doc)
	curBox, exists := boxes[itemID]
	if !exists {
		return moveItemResult{}, errors.New("item tidak ditemukan di papan")
	}

	targetW := curBox.Width
	targetH := curBox.Height
	if opts.Width != nil && *opts.Width > 0 {
		targetW = *opts.Width
	}
	if opts.Height != nil && *opts.Height > 0 {
		targetH = *opts.Height
	}
	targetW, targetH = clampDimensions(targetW, targetH, curBox.Type)

	// Jika hanya resize tanpa x/y maupun near_item_id, jaga posisi lama sebagai target awal.
	prefX := opts.X
	prefY := opts.Y
	if prefX == nil && prefY == nil && strings.TrimSpace(opts.NearItemID) == "" {
		cx, cy := curBox.X, curBox.Y
		prefX = &cx
		prefY = &cy
	} else if prefX != nil && prefY == nil {
		cy := curBox.Y
		prefY = &cy
	} else if prefX == nil && prefY != nil {
		cx := curBox.X
		prefX = &cx
	}

	finalX, finalY, adjusted := s.computeNonOverlappingPosition(
		ctx, opts.BoardID, itemID, targetW, targetH, prefX, prefY, opts.NearItemID, opts.Direction,
	)

	now := time.Now().UnixMilli()
	updatedEdges := 0
	_, err = s.hub.MutateBoard(ctx, opts.BoardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		target, ok := items.Get(itemID).(*ygo.Map)
		if !ok {
			return errors.New("item tidak ditemukan di papan")
		}
		target.Set(txn, "x", finalX)
		target.Set(txn, "y", finalY)
		target.Set(txn, "width", targetW)
		target.Set(txn, "height", targetH)
		target.Set(txn, "updatedAt", now)

		if opts.RecomputeEdges {
			boxes[itemID] = itemBox{
				ID:     itemID,
				Type:   curBox.Type,
				X:      finalX,
				Y:      finalY,
				Width:  targetW,
				Height: targetH,
			}
			touched := map[string]bool{itemID: true}
			updatedEdges = recomputeTouchedEdgesInTxn(txn, boxes, touched)
		}
		return nil
	})
	return moveItemResult{
		ItemID:       itemID,
		X:            finalX,
		Y:            finalY,
		Width:        targetW,
		Height:       targetH,
		Adjusted:     adjusted,
		UpdatedEdges: updatedEdges,
	}, err
}

func (s *Service) arrangeBoardItems(ctx context.Context, opts arrangeItemsOpts) (arrangeItemsResult, error) {
	doc, err := s.hub.ReadBoardDoc(ctx, opts.BoardID)
	if err != nil {
		return arrangeItemsResult{}, err
	}

	allBoxes := readActiveItemBoxes(doc)
	if len(allBoxes) == 0 {
		return arrangeItemsResult{}, nil
	}

	// Kumpulkan daftar ID target sesuai urutan permintaan (atau semua item aktif bila kosong).
	requestedIDs := make([]string, 0, len(allBoxes))
	seen := make(map[string]bool)
	if len(opts.ItemIDs) > 0 {
		for _, raw := range opts.ItemIDs {
			id := strings.TrimSpace(raw)
			if id == "" || seen[id] {
				continue
			}
			if _, ok := allBoxes[id]; !ok {
				continue
			}
			seen[id] = true
			requestedIDs = append(requestedIDs, id)
		}
	} else {
		for id := range allBoxes {
			requestedIDs = append(requestedIDs, id)
		}
		// Urutkan deterministik berdasarkan posisi atas-ke-bawah lalu kiri-ke-kanan.
		for i := 0; i < len(requestedIDs); i++ {
			for j := i + 1; j < len(requestedIDs); j++ {
				bi := allBoxes[requestedIDs[i]]
				bj := allBoxes[requestedIDs[j]]
				if bj.Y < bi.Y || (bj.Y == bi.Y && bj.X < bi.X) {
					requestedIDs[i], requestedIDs[j] = requestedIDs[j], requestedIDs[i]
				}
			}
		}
	}

	selected := make([]itemBox, 0, len(requestedIDs))
	selectedSet := make(map[string]bool, len(requestedIDs))
	skippedEditing := make([]string, 0)
	for _, id := range requestedIDs {
		if s.hub.Awareness().IsItemBeingEditedByHuman(opts.BoardID, id) {
			skippedEditing = append(skippedEditing, id)
			continue
		}
		selected = append(selected, allBoxes[id])
		selectedSet[id] = true
	}

	if len(selected) == 0 {
		return arrangeItemsResult{
			Arranged:          []arrangedPos{},
			SkippedEditingIDs: skippedEditing,
		}, nil
	}

	stationary := make([]itemBox, 0, len(allBoxes)-len(selected))
	for id, b := range allBoxes {
		if !selectedSet[id] {
			stationary = append(stationary, b)
		}
	}

	// Baca daftar edge aktif untuk pola flow/tree.
	edges := make([]edgeLink, 0)
	edgesMap := ygo.NewMap(doc, "edges")
	rtxn := doc.ReadTxn()
	edgesMap.Range(func(_ string, val any) bool {
		em, ok := val.(*ygo.Map)
		if !ok {
			return true
		}
		if del, _ := em.Get("deleted").(bool); del {
			return true
		}
		edges = append(edges, edgeLink{
			From: fmt.Sprint(em.Get("from")),
			To:   fmt.Sprint(em.Get("to")),
		})
		return true
	})
	rtxn.Close()

	positions := computeArrangePositions(
		selected,
		stationary,
		edges,
		opts.Layout,
		opts.Direction,
		opts.Columns,
		opts.Gap,
		opts.StartX,
		opts.StartY,
	)

	now := time.Now().UnixMilli()
	arranged := make([]arrangedPos, 0, len(selected))
	updatedEdges := 0

	_, err = s.hub.MutateBoard(ctx, opts.BoardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		for _, b := range selected {
			pos, ok := positions[b.ID]
			if !ok {
				continue
			}
			m, ok := items.Get(b.ID).(*ygo.Map)
			if !ok {
				continue
			}
			m.Set(txn, "x", pos[0])
			m.Set(txn, "y", pos[1])
			m.Set(txn, "updatedAt", now)

			updatedBox := b
			updatedBox.X = pos[0]
			updatedBox.Y = pos[1]
			allBoxes[b.ID] = updatedBox
			arranged = append(arranged, arrangedPos{ItemID: b.ID, X: pos[0], Y: pos[1]})
		}
		if opts.RecomputeEdges {
			updatedEdges = recomputeTouchedEdgesInTxn(txn, allBoxes, selectedSet)
		}
		return nil
	})

	return arrangeItemsResult{
		Arranged:          arranged,
		UpdatedEdges:      updatedEdges,
		SkippedEditingIDs: skippedEditing,
	}, err
}

func recomputeTouchedEdgesInTxn(txn *ygo.TransactionMut, boxes map[string]itemBox, touched map[string]bool) int {
	edges := ygo.MapIn(txn, "edges")
	updated := 0
	edges.Range(func(_ string, val any) bool {
		em, ok := val.(*ygo.Map)
		if !ok {
			return true
		}
		if del, _ := em.Get("deleted").(bool); del {
			return true
		}
		fromID := fmt.Sprint(em.Get("from"))
		toID := fmt.Sprint(em.Get("to"))
		if !touched[fromID] && !touched[toID] {
			return true
		}
		fromBox, okF := boxes[fromID]
		toBox, okT := boxes[toID]
		if !okF || !okT {
			return true
		}
		src, tgt := chooseAutoHandleSides(fromBox, toBox)
		em.Set(txn, "sourceHandle", src)
		em.Set(txn, "targetHandle", tgt)
		updated++
		return true
	})
	return updated
}

func (s *Service) appendBoardComment(ctx context.Context, p auth.Principal, boardID, itemID, parentID, text string) (string, error) {
	cid := auth.GenerateID("cmt")
	now := time.Now().UnixMilli()
	_, err := s.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		comments := ygo.MapIn(txn, "comments")
		cm := comments.SetMap(txn, cid)
		cm.Set(txn, "id", cid)
		cm.Set(txn, "itemId", itemID)
		cm.Set(txn, "parentId", strings.TrimSpace(parentID))
		cm.Set(txn, "authorId", p.AgentID)
		cm.Set(txn, "authorName", p.Username)
		cm.Set(txn, "isAgent", true)
		cm.Set(txn, "text", strings.TrimSpace(text))
		cm.Set(txn, "resolved", false)
		cm.Set(txn, "createdAt", now)
		return nil
	})
	return cid, err
}

func toFloat(v any) float64 {
	switch n := v.(type) {
	case float64:
		return n
	case int64:
		return float64(n)
	case int:
		return float64(n)
	default:
		return 0
	}
}

func absFloat(v float64) float64 {
	if v < 0 {
		return -v
	}
	return v
}
