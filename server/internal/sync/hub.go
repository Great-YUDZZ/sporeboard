package sync

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/Deln0r/ygo"
	"github.com/Deln0r/ygo/persist"
	ygoserver "github.com/Deln0r/ygo/server"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

// WSIdentity identifies an authenticated WebSocket peer for tracking and revocation.
type WSIdentity struct {
	UserID   string
	ColonyID string
	Username string
	Color    string
	IsAgent  bool
	ReadOnly bool
}

type contextKey string

const identityContextKey contextKey = "sporeboard_ws_identity"

// WithWSIdentity attaches a verified peer identity to the HTTP request context.
func WithWSIdentity(ctx context.Context, id WSIdentity) context.Context {
	return context.WithValue(ctx, identityContextKey, id)
}

// WSIdentityFromContext extracts the authenticated peer identity from context.
func WSIdentityFromContext(ctx context.Context) (WSIdentity, bool) {
	id, ok := ctx.Value(identityContextKey).(WSIdentity)
	return id, ok
}

// OnlineMember summarizes a currently connected human user in a colony.
type OnlineMember struct {
	UserID   string `json:"userId"`
	Username string `json:"username"`
	Color    string `json:"color"`
	BoardID  string `json:"boardId"`
}

type trackedSession struct {
	id       uint64
	identity WSIdentity
	boardID  string
	cancel   context.CancelFunc
	mu       sync.Mutex
	conn     net.Conn
}

func (ts *trackedSession) setConn(c net.Conn) {
	ts.mu.Lock()
	ts.conn = c
	ts.mu.Unlock()
}

func (ts *trackedSession) forceClose() {
	ts.cancel()
	ts.mu.Lock()
	c := ts.conn
	ts.mu.Unlock()
	if c != nil {
		_ = c.Close()
	}
}

type hijackCaptureWriter struct {
	http.ResponseWriter
	session *trackedSession
}

func (w *hijackCaptureWriter) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	hj, ok := w.ResponseWriter.(http.Hijacker)
	if !ok {
		return nil, nil, errors.New("sync: underlying ResponseWriter does not support Hijack")
	}
	conn, rw, err := hj.Hijack()
	if err == nil && w.session != nil {
		w.session.setConn(conn)
	}
	return conn, rw, err
}

func (w *hijackCaptureWriter) Flush() {
	if fl, ok := w.ResponseWriter.(http.Flusher); ok {
		fl.Flush()
	}
}

func (w *hijackCaptureWriter) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}

// HubOptions configures the Sporeboard CRDT sync hub.
type HubOptions struct {
	Store          persist.Store
	OriginPatterns []string
	FlushEvery     int
	DocIdleTimeout time.Duration
	AuthorizeBoard func(r *http.Request, boardID string) (WSIdentity, int, error)
}

// Hub coordinates live Yjs documents via ygo/server, SQLite persistence,
// Awareness inspection/injection, and instant connection revocation.
type Hub struct {
	store          persist.Store
	backplane      *AwarenessTapBackplane
	yServer        *ygoserver.Server
	authorizeBoard func(r *http.Request, boardID string) (WSIdentity, int, error)

	mu            sync.RWMutex
	nextSessionID uint64
	sessions      map[uint64]*trackedSession
}

// NewHub builds a Hub backed by Deln0r/ygo and a persist.Store.
func NewHub(opts HubOptions) *Hub {
	bp := NewAwarenessTapBackplane()
	flushEvery := opts.FlushEvery
	if flushEvery <= 0 {
		flushEvery = 200
	}
	idleTimeout := opts.DocIdleTimeout
	if idleTimeout <= 0 {
		idleTimeout = 30 * time.Second
	}

	h := &Hub{
		store:          opts.Store,
		backplane:      bp,
		authorizeBoard: opts.AuthorizeBoard,
		sessions:       make(map[uint64]*trackedSession),
	}

	originPatterns := opts.OriginPatterns
	if len(originPatterns) == 0 {
		originPatterns = []string{"*"}
	}

	h.yServer = ygoserver.New(ygoserver.Options{
		Store:          opts.Store,
		Backplane:      bp,
		OriginPatterns: originPatterns,
		FlushEvery:     flushEvery,
		DocIdleTimeout: idleTimeout,
		DocNameFn: func(r *http.Request) string {
			return ExtractBoardIDFromPath(r.URL.Path)
		},
		ReadOnly: func(docName string, r *http.Request) bool {
			id, ok := WSIdentityFromContext(r.Context())
			if !ok {
				return false
			}
			return id.ReadOnly
		},
		OnLoadDocument: func(docName string) ([]byte, error) {
			return seedSchemaVersionUpdate(docName), nil
		},
	})

	return h
}

// ExtractBoardIDFromPath extracts the boardId from "/ws/boards/<boardId>" or "/<boardId>".
func ExtractBoardIDFromPath(urlPath string) string {
	trimmed := strings.TrimPrefix(urlPath, "/ws/boards/")
	trimmed = strings.TrimPrefix(trimmed, "/")
	if idx := strings.IndexByte(trimmed, '/'); idx >= 0 {
		trimmed = trimmed[:idx]
	}
	return strings.TrimSpace(trimmed)
}

// seedSchemaVersionUpdate initializes root meta.schemaVersion = 1 on first load.
func seedSchemaVersionUpdate(boardID string) []byte {
	d := ygo.NewDoc()
	meta := ygo.NewMap(d, "meta")
	txn := d.WriteTxn()
	meta.Set(txn, "schemaVersion", config.DocSchemaVersion)
	meta.Set(txn, "boardId", boardID)
	meta.Set(txn, "updatedAt", time.Now().UnixMilli())
	txn.Commit()
	return ygo.EncodeStateAsUpdate(d)
}

// ServeWS handles WebSocket connections on /ws/boards/{boardId}, running auth
// and tombstone checks before delegating to ygo/server while tracking the raw
// connection for instant kick/revocation.
func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request) {
	boardID := ExtractBoardIDFromPath(r.URL.Path)
	if boardID == "" {
		http.Error(w, "boardId required", http.StatusBadRequest)
		return
	}

	var identity WSIdentity
	if h.authorizeBoard != nil {
		id, statusCode, err := h.authorizeBoard(r, boardID)
		if err != nil {
			if statusCode == 0 {
				statusCode = http.StatusUnauthorized
			}
			http.Error(w, err.Error(), statusCode)
			return
		}
		identity = id
	}

	ctx, cancel := context.WithCancel(WithWSIdentity(r.Context(), identity))
	defer cancel()

	h.mu.Lock()
	h.nextSessionID++
	sess := &trackedSession{
		id:       h.nextSessionID,
		identity: identity,
		boardID:  boardID,
		cancel:   cancel,
	}
	h.sessions[sess.id] = sess
	h.mu.Unlock()

	defer func() {
		h.mu.Lock()
		delete(h.sessions, sess.id)
		h.mu.Unlock()
	}()

	capture := &hijackCaptureWriter{
		ResponseWriter: w,
		session:        sess,
	}
	h.yServer.Handler().ServeHTTP(capture, r.WithContext(ctx))
}

// DisconnectUser immediately closes all active WebSocket connections owned by userID.
func (h *Hub) DisconnectUser(userID string) int {
	h.mu.RLock()
	var targets []*trackedSession
	for _, s := range h.sessions {
		if s.identity.UserID == userID {
			targets = append(targets, s)
		}
	}
	h.mu.RUnlock()

	for _, t := range targets {
		t.forceClose()
	}
	return len(targets)
}

// CloseBoard forcibly disconnects every peer connected to boardID and evicts the doc.
func (h *Hub) CloseBoard(ctx context.Context, boardID string) error {
	h.mu.RLock()
	var targets []*trackedSession
	for _, s := range h.sessions {
		if s.boardID == boardID {
			targets = append(targets, s)
		}
	}
	h.mu.RUnlock()

	for _, t := range targets {
		t.forceClose()
	}
	h.backplane.ClearBoard(boardID)
	err := h.yServer.CloseDocument(ctx, boardID, true)
	if errors.Is(err, ygoserver.ErrDocumentNotFound) {
		return nil
	}
	return err
}

// OnlineMembersInColony returns all currently connected human members for a colony.
func (h *Hub) OnlineMembersInColony(colonyID string) []OnlineMember {
	h.mu.RLock()
	defer h.mu.RUnlock()

	seen := make(map[string]struct{})
	out := make([]OnlineMember, 0)
	for _, s := range h.sessions {
		if s.identity.ColonyID != colonyID || s.identity.IsAgent || s.identity.UserID == "" {
			continue
		}
		if _, dup := seen[s.identity.UserID]; dup {
			continue
		}
		seen[s.identity.UserID] = struct{}{}
		out = append(out, OnlineMember{
			UserID:   s.identity.UserID,
			Username: s.identity.Username,
			Color:    s.identity.Color,
			BoardID:  s.boardID,
		})
	}
	return out
}

// UpdateUserProfile updates cached display name and cursor color for active WebSocket sessions
// belonging to userID so colony preview and member status stay consistent without reconnecting.
func (h *Hub) UpdateUserProfile(userID, username, color string) {
	if userID == "" {
		return
	}
	h.mu.Lock()
	defer h.mu.Unlock()

	for _, s := range h.sessions {
		if s.identity.UserID != userID || s.identity.IsAgent {
			continue
		}
		if username != "" {
			s.identity.Username = username
		}
		if color != "" {
			s.identity.Color = color
		}
	}
}

// MutateBoard executes fn against the board's live Yjs document on the server,
// persisting the resulting V1 update and broadcasting it immediately to all
// connected WebSocket peers.
func (h *Hub) MutateBoard(ctx context.Context, boardID string, fn func(doc *ygo.Doc, txn *ygo.TransactionMut) error) ([]byte, error) {
	d, err := h.yServer.OpenDocument(ctx, boardID)
	if err != nil {
		return nil, err
	}
	defer d.Close()

	state, err := d.State()
	if err != nil {
		return nil, err
	}

	workDoc := ygo.NewDoc()
	if len(state) > 0 {
		if err := ygo.ApplyUpdate(workDoc, state); err != nil {
			return nil, fmt.Errorf("sync: replay state for %s: %w", boardID, err)
		}
	}

	beforeSV := ygo.EncodeStateVector(workDoc)

	txn := workDoc.WriteTxn()
	fnErr := fn(workDoc, txn)
	txn.Commit()
	if fnErr != nil {
		return nil, fnErr
	}

	diff, err := ygo.EncodeDiff(workDoc, beforeSV)
	if err != nil {
		return nil, fmt.Errorf("sync: encode diff for %s: %w", boardID, err)
	}
	if len(diff) == 0 || (len(diff) == 2 && diff[0] == 0 && diff[1] == 0) {
		return nil, nil
	}

	if err := d.ApplyUpdate(ctx, diff); err != nil {
		return nil, fmt.Errorf("sync: apply server update for %s: %w", boardID, err)
	}
	return diff, nil
}

// ReadBoardDoc returns a detached *ygo.Doc snapshot of the board's current state.
func (h *Hub) ReadBoardDoc(ctx context.Context, boardID string) (*ygo.Doc, error) {
	d, err := h.yServer.OpenDocument(ctx, boardID)
	if err != nil {
		return nil, err
	}
	defer d.Close()

	state, err := d.State()
	if err != nil {
		return nil, err
	}
	out := ygo.NewDoc()
	if len(state) > 0 {
		if err := ygo.ApplyUpdate(out, state); err != nil {
			return nil, err
		}
	}
	return out, nil
}

// EncodeBoardDiff encodes all missing updates for a remote state vector (or full
// state when remoteSV is empty). Used by Android WorkManager HTTP inbox sync.
func (h *Hub) EncodeBoardDiff(ctx context.Context, boardID string, remoteSV []byte) ([]byte, error) {
	doc, err := h.ReadBoardDoc(ctx, boardID)
	if err != nil {
		return nil, err
	}
	if len(remoteSV) == 0 {
		return ygo.EncodeStateAsUpdate(doc), nil
	}
	return ygo.EncodeDiff(doc, remoteSV)
}

// ApplyBoardUpdate validates and applies an external V1 Yjs update (e.g., from
// Android WorkManager outbox sync) to the live board and persists it.
func (h *Hub) ApplyBoardUpdate(ctx context.Context, boardID string, update []byte) error {
	if err := ygo.ValidateUpdate(update); err != nil {
		return fmt.Errorf("sync: invalid Yjs update: %w", err)
	}
	return h.yServer.ApplyUpdate(ctx, boardID, update)
}

// FlushBoard forces immediate compaction of the board's SQLite update log.
func (h *Hub) FlushBoard(ctx context.Context, boardID string) error {
	return h.yServer.Flush(ctx, boardID)
}

// Awareness returns the in-process Awareness tap bridge for inspection and AI cursor broadcast.
func (h *Hub) Awareness() *AwarenessTapBackplane {
	return h.backplane
}

// Close shuts down the sync server and backplane cleanly.
func (h *Hub) Close(ctx context.Context) error {
	err := h.yServer.Close(ctx)
	_ = h.backplane.Close()
	return err
}
