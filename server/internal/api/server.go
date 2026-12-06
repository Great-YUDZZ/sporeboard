package api

import (
	"context"
	"crypto/subtle"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/filestore"
	mcpserver "github.com/Great-YUDZZ/sporeboard/server/internal/mcp"
	boardsync "github.com/Great-YUDZZ/sporeboard/server/internal/sync"
	"github.com/Great-YUDZZ/sporeboard/server/internal/webui"
)

// App bundles all dependencies for the Sporeboard HTTP, WebSocket, and MCP server.
type App struct {
	Config           config.ServerConfig
	DB               *sql.DB
	Store            *boardsync.SQLiteStore
	Hub              *boardsync.Hub
	Limiter          *auth.InviteRateLimiter
	FileStore        filestore.FileStore
	Kanban           *mcpserver.KanbanService
	mcpHandler       http.Handler
	extraMux         []func(mux *http.ServeMux)
	publicURLMu      sync.RWMutex
	runtimePublicURL string
}

// NewApp constructs a fully wired Sporeboard server application.
func NewApp(cfg config.ServerConfig, conn *sql.DB) (*App, error) {
	store, err := boardsync.NewSQLiteStore(conn, false)
	if err != nil {
		return nil, err
	}
	var fileStore filestore.FileStore
	if strings.TrimSpace(cfg.DataDir) != "" {
		localFS, err := filestore.NewLocalFileStore(filepath.Join(cfg.DataDir, "files"))
		if err != nil {
			return nil, err
		}
		fileStore = localFS
	}
	app := &App{
		Config:           cfg,
		DB:               conn,
		Store:            store,
		Limiter:          auth.NewInviteRateLimiter(config.InviteRateLimitPerMinute, time.Minute),
		FileStore:        fileStore,
		runtimePublicURL: cfg.DefaultInviteBaseURL(),
	}
	app.Hub = boardsync.NewHub(boardsync.HubOptions{
		Store:          store,
		OriginPatterns: cfg.AllowedOriginPatterns(),
		AuthorizeBoard: app.authorizeBoardWS,
	})
	app.Kanban = mcpserver.NewKanbanService(conn, app.Hub)
	app.mcpHandler = mcpserver.NewHandler(conn, app.Hub, app.Kanban, app.FileStore)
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
	mux.HandleFunc("POST /api/colonies/{id}/leave", a.handleLeaveColony)
	mux.HandleFunc("PATCH /api/colonies/{id}/members/me", a.handleUpdateMyProfile)
	mux.HandleFunc("POST /api/colonies/{id}/members/{userId}/kick", a.handleKickMember)

	mux.HandleFunc("GET /api/colonies/{id}/boards", a.handleListBoards)
	mux.HandleFunc("POST /api/colonies/{id}/boards", a.handleCreateBoard)
	mux.HandleFunc("GET /api/boards/{boardId}", a.handleGetBoard)
	mux.HandleFunc("PATCH /api/boards/{boardId}", a.handleUpdateBoard)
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

	if a.Config.LocalAdminSecret != "" {
		mux.HandleFunc("POST /api/local/public-url", a.handleSetLocalPublicURL)
	}

	if a.Config.StaticDir != "" {
		mux.Handle("/", spaStaticHandler(a.Config.StaticDir))
	} else if embeddedFS, ok := webui.EmbeddedFS(); ok {
		mux.Handle("/", spaFSHandler(embeddedFS))
	}

	return a.corsMiddleware(mux)
}

// ActivePublicURL returns the current public or LAN base URL for shareable invite links.
func (a *App) ActivePublicURL() string {
	a.publicURLMu.RLock()
	defer a.publicURLMu.RUnlock()
	if strings.TrimSpace(a.runtimePublicURL) != "" {
		return a.runtimePublicURL
	}
	return a.Config.DefaultInviteBaseURL()
}

// SetRuntimePublicURL updates or resets the active public URL at runtime.
func (a *App) SetRuntimePublicURL(raw string) error {
	clean := strings.TrimRight(strings.TrimSpace(raw), "/")
	if clean != "" {
		u, err := url.Parse(clean)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			return fmt.Errorf("publicUrl harus berupa URL http atau https yang valid")
		}
		clean = u.Scheme + "://" + u.Host
	} else {
		clean = a.Config.DefaultInviteBaseURL()
	}

	a.publicURLMu.Lock()
	a.runtimePublicURL = clean
	a.publicURLMu.Unlock()
	return nil
}

// InviteJoinURL builds a shareable join URL using the active runtime public/LAN URL.
func (a *App) InviteJoinURL(inviteCode string) string {
	return config.InviteJoinURLForBase(a.ActivePublicURL(), inviteCode)
}

// IsOriginAllowed verifies whether an HTTP/WS Origin header is permitted.
func (a *App) IsOriginAllowed(origin string) bool {
	return a.Config.IsOriginAllowedForPublicURL(origin, a.ActivePublicURL())
}

func (a *App) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":     "ok",
		"appName":    config.AppName,
		"license":    config.AppLicense,
		"repoUrl":    config.SourceRepoURL,
		"accessMode": a.Config.AccessMode,
		"publicUrl":  a.ActivePublicURL(),
		"lanUrl":     a.Config.LANURL,
	})
}

func (a *App) handleSetLocalPublicURL(w http.ResponseWriter, r *http.Request) {
	if !isLoopbackRemoteAddr(r.RemoteAddr) {
		writeError(w, http.StatusForbidden, "hanya dapat diakses dari loopback lokal")
		return
	}
	secret := strings.TrimSpace(r.Header.Get("X-Sporeboard-Admin-Secret"))
	if secret == "" || subtle.ConstantTimeCompare([]byte(secret), []byte(a.Config.LocalAdminSecret)) != 1 {
		writeError(w, http.StatusForbidden, "kredensial admin lokal tidak valid")
		return
	}

	var req struct {
		PublicURL string `json:"publicUrl"`
	}
	if err := decodeJSONBody(r, &req, 16<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if err := a.SetRuntimePublicURL(req.PublicURL); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"publicUrl": a.ActivePublicURL(),
	})
}

func isLoopbackRemoteAddr(remoteAddr string) bool {
	host, _, err := net.SplitHostPort(strings.TrimSpace(remoteAddr))
	if err != nil {
		host = strings.TrimSpace(remoteAddr)
	}
	host = strings.Trim(host, "[]")
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

func (a *App) authorizeBoardWS(r *http.Request, boardID string) (boardsync.WSIdentity, int, error) {
	if !a.IsOriginAllowed(r.Header.Get("Origin")) {
		return boardsync.WSIdentity{}, http.StatusForbidden, errors.New("origin websocket tidak diizinkan")
	}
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
			if !a.IsOriginAllowed(origin) {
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
	return spaFSHandler(os.DirFS(cleanDir))
}

func spaFSHandler(root fs.FS) http.Handler {
	fileServer := http.FileServer(http.FS(root))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rel := strings.TrimPrefix(filepath.ToSlash(filepath.Clean("/"+r.URL.Path)), "/")
		if rel != "" {
			if info, err := fs.Stat(root, rel); err == nil && !info.IsDir() {
				fileServer.ServeHTTP(w, r)
				return
			}
		}
		indexBytes, err := fs.ReadFile(root, "index.html")
		if err == nil {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(indexBytes)
			return
		}
		http.NotFound(w, r)
	})
}
