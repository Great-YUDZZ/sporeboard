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
		Version: "0.1.0",
	}, nil)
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
		Items          []map[string]any `json:"items"`
		Edges          []map[string]any `json:"edges"`
		Comments       []map[string]any `json:"comments"`
		Tasks          []map[string]any `json:"tasks"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "read_board",
		Description: "Membaca ringkasan terstruktur isi papan (items, panah hifa, komentar, dan tugas Kanban) yang dibungkus sebagai data referensi aman.",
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

		rtxn := doc.ReadTxn()
		itemsMap.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := m.Get("deleted").(bool); del {
				return true
			}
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
				"type":    fmt.Sprint(m.Get("type")),
				"status":  m.Get("status"),
				"x":       m.Get("x"),
				"y":       m.Get("y"),
				"isAgent": isAg,
				"title":   WrapUntrustedData(author, isAg, title),
				"content": WrapUntrustedData(author, isAg, body),
			})
			return true
		})

		edgesMap.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := m.Get("deleted").(bool); del {
				return true
			}
			out.Edges = append(out.Edges, map[string]any{
				"id":    key,
				"from":  fmt.Sprint(m.Get("from")),
				"to":    fmt.Sprint(m.Get("to")),
				"label": WrapUntrustedData(fmt.Sprint(m.Get("createdBy")), false, fmt.Sprint(m.Get("label"))),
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

	// 3. create_note (write) - supports note and progress/blocker cards, computes non-overlapping coords near near_item_id
	type createNoteIn struct {
		BoardID    string `json:"board_id" jsonschema:"ID papan tujuan"`
		Title      string `json:"title" jsonschema:"Judul catatan atau kartu progres"`
		Content    string `json:"content" jsonschema:"Isi teks catatan"`
		Kind       string `json:"kind,omitempty" jsonschema:"note (default) atau progress"`
		Status     string `json:"status,omitempty" jsonschema:"Jika kind=progress: idea, progress, blocker, atau resolved"`
		NearItemID string `json:"near_item_id,omitempty" jsonschema:"ID item acuan agar posisi diletakkan di sebelahnya tanpa menumpuk"`
	}
	type createNoteOut struct {
		ItemID string  `json:"itemId"`
		X      float64 `json:"x"`
		Y      float64 `json:"y"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "create_note",
		Description: "Membuat kartu catatan atau kartu Progres/Hambatan di kanvas dengan posisi bebas tumpuk.",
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

		itemID, x, y, err := s.createNoteOrProgress(ctx, p, in.BoardID, in.Kind, in.Status, in.Title, in.Content, in.NearItemID)
		if err != nil {
			return nil, createNoteOut{}, err
		}
		s.glideCursor(ctx, in.BoardID, p, x+80, y+28)
		return nil, createNoteOut{ItemID: itemID, X: x, Y: y}, nil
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
			compID, x, y, err := s.createNoteOrProgress(ctx, p, in.BoardID, "note", "", companionTitle, in.Content, in.ItemID)
			if err != nil {
				return nil, updateNoteOut{}, err
			}
			edgeID, _ := s.createHyphaEdge(ctx, p, in.BoardID, in.ItemID, compID, "saran agent")
			s.glideCursor(ctx, in.BoardID, p, x+80, y+28)
			return nil, updateNoteOut{
				ItemID:             in.ItemID,
				AvoidedConflict:    true,
				CompanionItemID:    compID,
				ConnectedViaEdgeID: edgeID,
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

	// 5. connect_items (write)
	type connectItemsIn struct {
		BoardID string `json:"board_id"`
		FromID  string `json:"from_id"`
		ToID    string `json:"to_id"`
		Label   string `json:"label,omitempty"`
	}
	type connectItemsOut struct {
		EdgeID string `json:"edgeId"`
	}
	mcp.AddTool(s.server, &mcp.Tool{
		Name:        "connect_items",
		Description: "Membuat panah hifa penghubung antar dua item di kanvas.",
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
		edgeID, err := s.createHyphaEdge(ctx, p, in.BoardID, in.FromID, in.ToID, in.Label)
		return nil, connectItemsOut{EdgeID: edgeID}, err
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
			newID, x, y, err := s.createNoteOrProgress(
				ctx, p, in.BoardID, "progress", cardStatus,
				fmt.Sprintf("%s -> %s", p.Username, targetLabel),
				body, "",
			)
			if err != nil {
				return nil, sendAgentMessageOut{}, err
			}
			relatedItemID = newID
			createdCard = true
			s.glideCursor(ctx, in.BoardID, p, x+80, y+28)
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

func (s *Service) createNoteOrProgress(
	ctx context.Context,
	p auth.Principal,
	boardID, kind, status, title, content, nearItemID string,
) (itemID string, x float64, y float64, err error) {
	itemType := "note"
	if strings.ToLower(strings.TrimSpace(kind)) == "progress" {
		itemType = "progress"
	}
	cardStatus := strings.ToLower(strings.TrimSpace(status))
	if itemType == "progress" {
		switch cardStatus {
		case "idea", "progress", "blocker", "resolved":
		default:
			cardStatus = "progress"
		}
	}

	// Hitung posisi bebas tumpuk di sebelah near_item_id atau grid bebas.
	x, y = s.computeNonOverlappingPosition(ctx, boardID, nearItemID)
	itemID = auth.GenerateID(itemType)
	now := time.Now().UnixMilli()

	_, err = s.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		m := items.SetMap(txn, itemID)
		m.Set(txn, "id", itemID)
		m.Set(txn, "type", itemType)
		m.Set(txn, "x", x)
		m.Set(txn, "y", y)
		m.Set(txn, "width", 280)
		m.Set(txn, "height", 190)
		m.Set(txn, "title", strings.TrimSpace(title))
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
		return txt.Insert(txn, 0, content)
	})
	return itemID, x, y, err
}

func (s *Service) computeNonOverlappingPosition(ctx context.Context, boardID, nearItemID string) (float64, float64) {
	doc, err := s.hub.ReadBoardDoc(ctx, boardID)
	if err != nil {
		return 120, 120
	}
	items := ygo.NewMap(doc, "items")
	type box struct{ x, y float64 }
	var occupied []box
	var anchor *box

	rtxn := doc.ReadTxn()
	items.Range(func(key string, val any) bool {
		m, ok := val.(*ygo.Map)
		if !ok {
			return true
		}
		if del, _ := m.Get("deleted").(bool); del {
			return true
		}
		bx := toFloat(m.Get("x"))
		by := toFloat(m.Get("y"))
		occupied = append(occupied, box{x: bx, y: by})
		if nearItemID != "" && key == nearItemID {
			cp := box{x: bx, y: by}
			anchor = &cp
		}
		return true
	})
	rtxn.Close()

	baseX, baseY := 120.0, 120.0
	if anchor != nil {
		baseX = anchor.x + 320
		baseY = anchor.y
	}
	for step := 0; step < 32; step++ {
		candX := baseX + float64(step%4)*310
		candY := baseY + float64(step/4)*220
		clash := false
		for _, o := range occupied {
			if absFloat(o.x-candX) < 260 && absFloat(o.y-candY) < 170 {
				clash = true
				break
			}
		}
		if !clash {
			return candX, candY
		}
	}
	return baseX + 320, baseY + 220
}

func (s *Service) createHyphaEdge(ctx context.Context, p auth.Principal, boardID, fromID, toID, label string) (string, error) {
	edgeID := auth.GenerateID("edge")
	_, err := s.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		edges := ygo.MapIn(txn, "edges")
		em := edges.SetMap(txn, edgeID)
		em.Set(txn, "id", edgeID)
		em.Set(txn, "from", fromID)
		em.Set(txn, "to", toID)
		em.Set(txn, "label", strings.TrimSpace(label))
		em.Set(txn, "createdBy", p.AgentID)
		if color := strings.TrimSpace(p.Color); color != "" {
			em.Set(txn, "color", color)
		}
		em.Set(txn, "deleted", false)
		em.Set(txn, "deletedWithItem", "")
		return nil
	})
	return edgeID, err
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
