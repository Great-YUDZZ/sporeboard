package api

import (
	"database/sql"
	"encoding/base64"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

// handleMobileSyncOutbox accepts pending binary Yjs V1 updates from Android WorkManager
// or desktop background sync, enforcing a strict 8 MB payload limit per request.
func (a *App) handleMobileSyncOutbox(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent && principal.Scope != "write" {
		writeError(w, http.StatusForbidden, "token read-only tidak dapat mengirim outbox")
		return
	}

	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var colonyID string
	err = a.DB.QueryRowContext(r.Context(), `SELECT colony_id FROM boards WHERE id = ? AND status != 'deleted'`, boardID).Scan(&colonyID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil || colonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "akses papan ditolak")
		return
	}

	limited := io.LimitReader(r.Body, config.MaxAndroidSyncBytes+1)
	payload, err := io.ReadAll(limited)
	if err != nil {
		writeError(w, http.StatusBadRequest, "gagal membaca payload outbox")
		return
	}
	if int64(len(payload)) > config.MaxAndroidSyncBytes {
		writeError(w, http.StatusRequestEntityTooLarge, "ukuran payload outbox melebihi batas maksimal 8 MB")
		return
	}
	if len(payload) == 0 {
		writeError(w, http.StatusBadRequest, "payload outbox kosong")
		return
	}

	if err := a.Hub.ApplyBoardUpdate(r.Context(), boardID, payload); err != nil {
		writeError(w, http.StatusBadRequest, "update Yjs biner tidak valid")
		return
	}

	now := time.Now().UnixMilli()
	_, _ = a.DB.ExecContext(r.Context(), `UPDATE boards SET updated_at = ? WHERE id = ?`, now, boardID)

	writeJSON(w, http.StatusOK, map[string]any{
		"accepted":  true,
		"boardId":   boardID,
		"bytes":     len(payload),
		"updatedAt": now,
	})
}

// handleMobileSyncInbox returns a binary Yjs V1 diff (or full state if sv query is empty)
// up to 8 MB so mobile clients can store it in inbox/ and replay on next app open.
func (a *App) handleMobileSyncInbox(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}

	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var colonyID string
	err = a.DB.QueryRowContext(r.Context(), `SELECT colony_id FROM boards WHERE id = ? AND status != 'deleted'`, boardID).Scan(&colonyID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil || colonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "akses papan ditolak")
		return
	}

	var remoteSV []byte
	if rawSV := strings.TrimSpace(r.URL.Query().Get("sv")); rawSV != "" {
		decoded, err := base64.URLEncoding.DecodeString(rawSV)
		if err != nil {
			decoded, err = base64.StdEncoding.DecodeString(rawSV)
		}
		if err != nil {
			writeError(w, http.StatusBadRequest, "format state vector base64 tidak valid")
			return
		}
		remoteSV = decoded
	}

	diff, err := a.Hub.EncodeBoardDiff(r.Context(), boardID, remoteSV)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyusun diff inbox")
		return
	}
	if int64(len(diff)) > config.MaxAndroidSyncBytes {
		writeError(w, http.StatusRequestEntityTooLarge, "diff papan melebihi 8 MB; gunakan sinkronisasi WebSocket saat aplikasi aktif")
		return
	}

	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("X-Sporeboard-Sync-Time", strconv.FormatInt(time.Now().UnixMilli(), 10))
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(diff)
}
