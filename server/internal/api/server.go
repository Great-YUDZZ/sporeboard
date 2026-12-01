package api

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/filestore"
	mcpserver "github.com/Great-YUDZZ/sporeboard/server/internal/mcp"
	boardsync "github.com/Great-YUDZZ/sporeboard/server/internal/sync"
)

// App bundles all dependencies for the Sporeboard HTTP, WebSocket, and MCP server.
type App struct {
	Config     config.ServerConfig
	DB         *sql.DB
	Store      *boardsync.SQLiteStore
	Hub        *boardsync.Hub
	Limiter    *auth.InviteRateLimiter
	FileStore  filestore.FileStore
	Kanban     *mcpserver.KanbanService
	mcpHandler http.Handler
	extraMux   []func(mux *http.ServeMux)
}

// NewApp constructs a fully wired Sporeboard server application.
func NewApp(cfg config.ServerConfig, conn *sql.DB) (*App, error) {
	store, err := boardsync.NewSQLiteStore(conn, false)
	if err != nil {
		return nil, err
	}
	var fs filestore.FileStore
	if strings.TrimSpace(cfg.DataDir) != "" {
		localFS, err := filestore.NewLocalFileStore(filepath.Join(cfg.DataDir, "files"))
		if err != nil {
			return nil, err
		}
		fs = localFS
	}
	app := &App{
		Config:    cfg,
		DB:        conn,
		Store:     store,
		Limiter:   auth.NewInviteRateLimiter(config.InviteRateLimitPerMinute, time.Minute),
		FileStore: fs,
	}
	app.Hub = boardsync.NewHub(boardsync.HubOptions{
		Store:          store,
		OriginPatterns: cfg.AllowedOriginPatterns(),
		AuthorizeBoard: app.authorizeBoardWS,
	})
	app.Kanban = mcpserver.NewKanbanService(conn, app.Hub)
	app.mcpHandler = mcpserver.NewHandler(conn, app.Hub, app.Kanban)
	return app, nil
}

// SetMCPHandler mounts an MCP handler at /mcp.
func (a *App) SetMCPHandler(h http.Handler) {
	a.mcpHandler = h
}

// RegisterRoutes allows optional modules (files, mobile sync, etc.) to mount handlers.
func (a *App) RegisterRoutes(fn func(mux *http.ServeMux)) {
	a.extraMux = append(a.extraMux, fn)
}

// Close releases sync hub resources cleanly.
func (a *App) Close(ctx context.Context) error {
	if a.Hub != nil {
		return a.Hub.Close(ctx)
	}
	return nil
}

// Handler returns the root http.Handler with CORS, REST API, WebSocket, and optional static UI.
func (a *App) Handler() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/health", a.handleHealth)
	mux.HandleFunc("POST /api/colonies", a.handleCreateColony)
	mux.HandleFunc("GET /api/colonies/preview", a.handlePreviewColony)
	mux.HandleFunc("POST /api/colonies/join", a.handleJoinColony)
	mux.HandleFunc("GET /api/colonies/{id}", a.handleGetColony)
	mux.HandleFunc("POST /api/colonies/{id}/invite/rotate", a.handleRotateInvite)
	mux.HandleFunc("DELETE /api/colonies/{id}", a.handleDeleteColony)
	mux.HandleFunc("POST /api/colonies/{id}/members/{userId}/kick", a.handleKickMember)

	mux.HandleFunc("GET /api/colonies/{id}/boards", a.handleListBoards)
	mux.HandleFunc("POST /api/colonies/{id}/boards", a.handleCreateBoard)
	mux.HandleFunc("GET /api/boards/{boardId}", a.handleGetBoard)
	mux.HandleFunc("POST /api/boards/{boardId}/trash", a.handleTrashBoard)
	mux.HandleFunc("POST /api/boards/{boardId}/restore", a.handleRestoreBoard)
	mux.HandleFunc("DELETE /api/boards/{boardId}", a.handleDeleteBoardPermanent)

	mux.HandleFunc("POST /api/boards/{boardId}/uploads", a.handleInitUpload)
	mux.HandleFunc("PUT /api/uploads/{uploadId}/chunks/{index}", a.handleUploadChunk)
	mux.HandleFunc("POST /api/uploads/{uploadId}/complete", a.handleCompleteUpload)
	mux.HandleFunc("GET /api/files/{hash}", a.handleDownloadFile)

	mux.HandleFunc("PATCH /api/colonies/{id}/mcp", a.handleToggleMCP)
	mux.HandleFunc("GET /api/colonies/{id}/agents", a.handleListAgents)
	mux.HandleFunc("POST /api/colonies/{id}/agents", a.handleCreateAgent)
	mux.HandleFunc("DELETE /api/agents/{agentId}", a.handleRevokeAgent)
	mux.HandleFunc("GET /api/boards/{boardId}/agent-messages", a.handleListAgentMessages)
	mux.HandleFunc("POST /api/boards/{boardId}/kanban", a.handleHumanKanbanAction)
	mux.HandleFunc("POST /api/sync/{boardId}/outbox", a.handleMobileSyncOutbox)
	mux.HandleFunc("GET /api/sync/{boardId}/inbox", a.handleMobileSyncInbox)

	mux.HandleFunc("GET /ws/boards/{boardId}", a.Hub.ServeWS)

	for _, fn := range a.extraMux {
		fn(mux)
	}

	if a.mcpHandler != nil {
		mux.Handle("/mcp", a.mcpHandler)
		mux.Handle("/mcp/", a.mcpHandler)
	}

	if a.Config.StaticDir != "" {
		mux.Handle("/", spaStaticHandler(a.Config.StaticDir))
	}

	return a.corsMiddleware(mux)
}

func (a *App) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":     "ok",
		"appName":    config.AppName,
		"license":    config.AppLicense,
		"repoUrl":    config.SourceRepoURL,
		"accessMode": a.Config.AccessMode,
	})
}

func (a *App) authorizeBoardWS(r *http.Request, boardID string) (boardsync.WSIdentity, int, error) {
	rawToken := auth.ExtractBearerToken(r)
	principal, err := auth.ResolveToken(r.Context(), a.DB, rawToken)
	if err != nil {
		return boardsync.WSIdentity{}, http.StatusUnauthorized, errors.New("token tidak valid atau sudah dicabut")
	}

	tombstoned, err := a.isBoardTombstoned(r.Context(), boardID)
	if err != nil {
		return boardsync.WSIdentity{}, http.StatusInternalServerError, errors.New("gagal memeriksa status papan")
	}
	if tombstoned {
		return boardsync.WSIdentity{}, http.StatusGone, errors.New("papan sudah dihapus permanen")
	}

	var colonyID, status string
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT colony_id, status FROM boards WHERE id = ?`,
		boardID,
	).Scan(&colonyID, &status)
	if errors.Is(err, sql.ErrNoRows) {
		return boardsync.WSIdentity{}, http.StatusNotFound, errors.New("papan tidak ditemukan")
	}
	if err != nil {
		return boardsync.WSIdentity{}, http.StatusInternalServerError, errors.New("gagal memuat papan")
	}
	if colonyID != principal.ColonyID {
		return boardsync.WSIdentity{}, http.StatusForbidden, errors.New("tidak memiliki akses ke koloni papan ini")
	}
	if status == "deleted" {
		return boardsync.WSIdentity{}, http.StatusGone, errors.New("papan sudah dihapus permanen")
	}

	return boardsync.WSIdentity{
		UserID:   principal.UserID,
		ColonyID: principal.ColonyID,
		Username: principal.Username,
		Color:    principal.Color,
		IsAgent:  principal.IsAgent,
		ReadOnly: principal.IsAgent && principal.Scope == "read",
	}, http.StatusOK, nil
}

func (a *App) authenticateRequest(r *http.Request) (auth.Principal, error) {
	return auth.ResolveToken(r.Context(), a.DB, auth.ExtractBearerToken(r))
}

func (a *App) isBoardTombstoned(ctx context.Context, boardID string) (bool, error) {
	var exists int
	err := a.DB.QueryRowContext(
		ctx,
		`SELECT EXISTS(SELECT 1 FROM board_tombstones WHERE board_id = ?)`,
		boardID,
	).Scan(&exists)
	return exists == 1, err
}

func (a *App) corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := strings.TrimSpace(r.Header.Get("Origin"))
		if origin != "" {
			if !a.Config.IsOriginAllowed(origin) {
				writeError(w, http.StatusForbidden, "origin tidak diizinkan oleh mode akses server")
				return
			}
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type, Mcp-Session-Id")
			w.Header().Set("Access-Control-Expose-Headers", "Mcp-Session-Id, Content-Disposition")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func decodeJSONBody(r *http.Request, dst any, maxBytes int64) error {
	if maxBytes <= 0 {
		maxBytes = 1 << 20
	}
	limited := io.LimitReader(r.Body, maxBytes+1)
	data, err := io.ReadAll(limited)
	if err != nil {
		return err
	}
	if int64(len(data)) > maxBytes {
		return fmt.Errorf("ukuran payload terlalu besar")
	}
	if len(strings.TrimSpace(string(data))) == 0 {
		return nil
	}
	return json.Unmarshal(data, dst)
}

func spaStaticHandler(staticDir string) http.Handler {
	cleanDir := filepath.Clean(staticDir)
	fs := http.FileServer(http.Dir(cleanDir))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rel := strings.TrimPrefix(filepath.Clean("/"+r.URL.Path), "/")
		candidate := filepath.Join(cleanDir, rel)
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			fs.ServeHTTP(w, r)
			return
		}
		indexPath := filepath.Join(cleanDir, "index.html")
		if _, err := os.Stat(indexPath); err == nil {
			http.ServeFile(w, r, indexPath)
			return
		}
		http.NotFound(w, r)
	})
}
