package api

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
)

type boardView struct {
	ID            string `json:"id"`
	ColonyID      string `json:"colonyId"`
	Title         string `json:"title"`
	CreatorUserID string `json:"creatorUserId"`
	Status        string `json:"status"`
	TrashedBy     string `json:"trashedBy,omitempty"`
	TrashedAt     int64  `json:"trashedAt,omitempty"`
	CreatedAt     int64  `json:"createdAt"`
	UpdatedAt     int64  `json:"updatedAt"`
}

type createBoardRequest struct {
	Title string `json:"title"`
}

type updateBoardRequest struct {
	Title string `json:"title"`
}

type deleteBoardPermanentRequest struct {
	ConfirmTitle string `json:"confirmTitle"`
}

func (a *App) handleListBoards(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.ColonyID != colonyID {
		writeError(w, http.StatusForbidden, "akses ditolak untuk koloni ini")
		return
	}

	rows, err := a.DB.QueryContext(
		r.Context(),
		`SELECT id, colony_id, title, creator_user_id, status, COALESCE(trashed_by, ''), COALESCE(trashed_at, 0), created_at, updated_at
		 FROM boards
		 WHERE colony_id = ? AND status IN ('active', 'trashed')
		 ORDER BY updated_at DESC`,
		colonyID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat daftar papan")
		return
	}
	defer rows.Close()

	active := make([]boardView, 0)
	trashed := make([]boardView, 0)
	for rows.Next() {
		var b boardView
		if err := rows.Scan(
			&b.ID, &b.ColonyID, &b.Title, &b.CreatorUserID, &b.Status,
			&b.TrashedBy, &b.TrashedAt, &b.CreatedAt, &b.UpdatedAt,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal membaca papan")
			return
		}
		if b.Status == "trashed" {
			trashed = append(trashed, b)
		} else {
			active = append(active, b)
		}
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca papan")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"active":  active,
		"trashed": trashed,
	})
}

func (a *App) handleCreateBoard(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.ColonyID != colonyID || (principal.IsAgent && principal.Scope != "write") {
		writeError(w, http.StatusForbidden, "tidak memiliki izin membuat papan di koloni ini")
		return
	}

	var req createBoardRequest
	if err := decodeJSONBody(r, &req, 32<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	title := strings.TrimSpace(req.Title)
	if title == "" {
		title = "Papan Tanpa Judul"
	}

	creatorID := principal.UserID
	if principal.IsAgent && principal.OwnerUserID != "" {
		creatorID = principal.OwnerUserID
	}

	boardID := auth.GenerateID("brd")
	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(
		r.Context(),
		`INSERT INTO boards (id, colony_id, title, creator_user_id, status, created_at, updated_at)
		 VALUES (?, ?, ?, ?, 'active', ?, ?)`,
		boardID, colonyID, title, creatorID, now, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat papan baru")
		return
	}

	writeJSON(w, http.StatusCreated, boardView{
		ID:            boardID,
		ColonyID:      colonyID,
		Title:         title,
		CreatorUserID: creatorID,
		Status:        "active",
		CreatedAt:     now,
		UpdatedAt:     now,
	})
}

func (a *App) handleGetBoard(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	boardID := r.PathValue("boardId")

	tombstoned, err := a.isBoardTombstoned(r.Context(), boardID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memeriksa status papan")
		return
	}
	if tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var b boardView
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT id, colony_id, title, creator_user_id, status, COALESCE(trashed_by, ''), COALESCE(trashed_at, 0), created_at, updated_at
		 FROM boards WHERE id = ?`,
		boardID,
	).Scan(
		&b.ID, &b.ColonyID, &b.Title, &b.CreatorUserID, &b.Status,
		&b.TrashedBy, &b.TrashedAt, &b.CreatedAt, &b.UpdatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat papan")
		return
	}
	if b.ColonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "akses ditolak untuk papan ini")
		return
	}
	writeJSON(w, http.StatusOK, b)
}

// handleUpdateBoard renames an active board.
// Allowed for human members of the same colony. Denied for AI agents.
func (a *App) handleUpdateBoard(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "AI agent tidak diizinkan mengubah nama papan")
		return
	}

	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var req updateBoardRequest
	if err := decodeJSONBody(r, &req, 32<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	title := strings.TrimSpace(req.Title)
	if title == "" {
		writeError(w, http.StatusBadRequest, "judul papan tidak boleh kosong")
		return
	}
	if len([]rune(title)) > 120 {
		writeError(w, http.StatusBadRequest, "judul papan maksimal 120 karakter")
		return
	}

	var b boardView
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT id, colony_id, title, creator_user_id, status, COALESCE(trashed_by, ''), COALESCE(trashed_at, 0), created_at, updated_at
		 FROM boards WHERE id = ?`,
		boardID,
	).Scan(
		&b.ID, &b.ColonyID, &b.Title, &b.CreatorUserID, &b.Status,
		&b.TrashedBy, &b.TrashedAt, &b.CreatedAt, &b.UpdatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat papan")
		return
	}
	if b.ColonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "papan bukan milik koloni ini")
		return
	}
	if b.Status != "active" {
		writeError(w, http.StatusBadRequest, "hanya papan aktif yang dapat diubah namanya")
		return
	}

	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(
		r.Context(),
		`UPDATE boards SET title = ?, updated_at = ? WHERE id = ?`,
		title, now, boardID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mengubah nama papan")
		return
	}

	b.Title = title
	b.UpdatedAt = now
	writeJSON(w, http.StatusOK, b)
}

// handleTrashBoard moves an active board to Trash.
// Allowed by F18: colony owner, board creator, and other human members. Denied for AI agents.
func (a *App) handleTrashBoard(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "AI agent tidak diizinkan memindahkan papan ke sampah")
		return
	}
	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var colonyID, status string
	err = a.DB.QueryRowContext(r.Context(), `SELECT colony_id, status FROM boards WHERE id = ?`, boardID).Scan(&colonyID, &status)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat papan")
		return
	}
	if colonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "papan bukan milik koloni ini")
		return
	}

	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(
		r.Context(),
		`UPDATE boards SET status = 'trashed', trashed_by = ?, trashed_at = ?, updated_at = ? WHERE id = ?`,
		principal.UserID, now, now, boardID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memindahkan papan ke sampah")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"boardId":   boardID,
		"status":    "trashed",
		"trashedBy": principal.UserID,
		"trashedAt": now,
	})
}

// handleRestoreBoard restores a trashed board back to active.
// Allowed by F18: strictly board creator or colony owner. Regular members and AI agents are rejected (403).
func (a *App) handleRestoreBoard(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "AI agent tidak diizinkan memulihkan papan")
		return
	}
	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var colonyID, creatorID, status string
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT colony_id, creator_user_id, status FROM boards WHERE id = ?`,
		boardID,
	).Scan(&colonyID, &creatorID, &status)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat papan")
		return
	}
	if colonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "papan bukan milik koloni ini")
		return
	}
	if principal.Role != "owner" && principal.UserID != creatorID {
		writeError(w, http.StatusForbidden, "hanya pembuat papan atau pemilik koloni yang dapat memulihkan papan")
		return
	}

	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(
		r.Context(),
		`UPDATE boards SET status = 'active', trashed_by = NULL, trashed_at = NULL, updated_at = ? WHERE id = ?`,
		now, boardID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memulihkan papan")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"boardId": boardID,
		"status":  "active",
	})
}

// handleDeleteBoardPermanent permanently destroys a board and inserts a tombstone.
// Allowed by F18: strictly the board creator (colony owner can only permanently delete boards
// they created themselves or inherited after kicking a member). Requires confirmTitle == board.title.
func (a *App) handleDeleteBoardPermanent(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "AI agent dilarang menghapus papan secara permanen")
		return
	}

	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var req deleteBoardPermanentRequest
	if err := decodeJSONBody(r, &req, 32<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	var colonyID, creatorID, title string
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT colony_id, creator_user_id, title FROM boards WHERE id = ?`,
		boardID,
	).Scan(&colonyID, &creatorID, &title)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat papan")
		return
	}
	if colonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "papan bukan milik koloni ini")
		return
	}
	if principal.UserID != creatorID {
		writeError(w, http.StatusForbidden, "hanya pembuat papan yang dapat menghapus papan secara permanen")
		return
	}
	if strings.TrimSpace(req.ConfirmTitle) != strings.TrimSpace(title) {
		writeError(w, http.StatusBadRequest, "konfirmasi nama papan tidak cocok")
		return
	}

	deletedAt, err := a.purgeBoardPermanent(r.Context(), boardID, colonyID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menghapus papan secara permanen")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"boardId":    boardID,
		"tombstoned": true,
		"deletedAt":  deletedAt,
	})
}

// purgeBoardPermanent menghancurkan papan secara permanen: menulis tombstone,
// menandai status 'deleted', memutus semua peer, lalu menghapus log CRDT papan.
// Setelah ini, GET/WS papan yang sama dijawab 410 Gone sehingga klien offline tidak
// membangkitkan papan zombie dari cache IndexedDB mereka.
//
// Dipakai dua jalur: handleDeleteBoardPermanent (setelah cek RBAC creator-only dan
// konfirmasi judul) serta sweeper sampah 30 hari yang berjalan atas nama sistem.
func (a *App) purgeBoardPermanent(ctx context.Context, boardID, colonyID string) (int64, error) {
	now := time.Now().UnixMilli()
	tx, err := a.DB.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("mulai transaksi: %w", err)
	}
	defer tx.Rollback()

	if _, err := tx.ExecContext(
		ctx,
		`INSERT OR REPLACE INTO board_tombstones (board_id, colony_id, deleted_at) VALUES (?, ?, ?)`,
		boardID, colonyID, now,
	); err != nil {
		return 0, fmt.Errorf("catat tombstone: %w", err)
	}
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE boards SET status = 'deleted', updated_at = ? WHERE id = ?`,
		now, boardID,
	); err != nil {
		return 0, fmt.Errorf("tandai papan terhapus: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("commit tombstone: %w", err)
	}

	_ = a.Hub.CloseBoard(ctx, boardID)
	_ = a.Store.ClearDocument(ctx, boardID)
	return now, nil
}
