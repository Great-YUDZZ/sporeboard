package api

import (
	"database/sql"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/filestore"
)

type initUploadRequest struct {
	FileName string `json:"fileName"`
	FileSize int64  `json:"fileSize"`
	MimeType string `json:"mimeType"`
	SHA256   string `json:"sha256"`
}

func (a *App) handleInitUpload(w http.ResponseWriter, r *http.Request) {
	if a.FileStore == nil {
		writeError(w, http.StatusServiceUnavailable, "penyimpanan file belum diaktifkan")
		return
	}
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent && principal.Scope != "write" {
		writeError(w, http.StatusForbidden, "agent read-only tidak dapat mengunggah media")
		return
	}

	boardID := r.PathValue("boardId")
	if tombstoned, _ := a.isBoardTombstoned(r.Context(), boardID); tombstoned {
		writeError(w, http.StatusGone, "papan sudah dihapus permanen")
		return
	}

	var colonyID string
	err = a.DB.QueryRowContext(r.Context(), `SELECT colony_id FROM boards WHERE id = ?`, boardID).Scan(&colonyID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "papan tidak ditemukan")
		return
	}
	if err != nil || colonyID != principal.ColonyID {
		writeError(w, http.StatusForbidden, "akses papan ditolak")
		return
	}

	var req initUploadRequest
	if err := decodeJSONBody(r, &req, 64<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if req.FileSize <= 0 {
		writeError(w, http.StatusBadRequest, "ukuran file wajib lebih dari 0 byte")
		return
	}
	if req.FileSize > config.MaxUploadBytes {
		writeError(w, http.StatusRequestEntityTooLarge, "ukuran file melebihi batas maksimal 100 MB")
		return
	}

	cleanName := filestore.SanitizeDownloadFilename(req.FileName)
	mimeType := strings.TrimSpace(req.MimeType)
	if mimeType == "" {
		mimeType = "application/octet-stream"
	}

	validHash := ""
	if strings.TrimSpace(req.SHA256) != "" {
		var err error
		validHash, err = filestore.ValidateSHA256(req.SHA256)
		if err != nil {
			writeError(w, http.StatusBadRequest, "format sha256 tidak valid")
			return
		}
		// Deduplikasi instan bila blob dengan SHA-256 identik sudah tersimpan di server.
		if size, exists, err := a.FileStore.Stat(validHash); err == nil && exists && size == req.FileSize {
			now := time.Now().UnixMilli()
			_, _ = a.DB.ExecContext(
				r.Context(),
				`INSERT INTO uploaded_files (sha256, colony_id, board_id, original_name, mime_type, size_bytes, created_at, unreferenced_since)
				 VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
				 ON CONFLICT(sha256, colony_id) DO UPDATE SET unreferenced_since = NULL, board_id = excluded.board_id`,
				validHash, colonyID, boardID, cleanName, mimeType, size, now,
			)
			writeJSON(w, http.StatusOK, map[string]any{
				"deduplicated": true,
				"sha256":       validHash,
				"sizeBytes":    size,
				"chunkBytes":   config.UploadChunkBytes,
			})
			return
		}

		// Resume: cek apakah sesi unggah untuk SHA-256 & user yang sama masih ada.
		var existingUploadID string
		var existingTotal int
		err = a.DB.QueryRowContext(
			r.Context(),
			`SELECT upload_id, total_chunks FROM upload_sessions
			 WHERE colony_id = ? AND board_id = ? AND uploader_user_id = ? AND expected_sha256 = ? AND expected_size = ?`,
			colonyID, boardID, principal.UserID, validHash, req.FileSize,
		).Scan(&existingUploadID, &existingTotal)
		if err == nil {
			doneChunks, _ := a.FileStore.UploadedChunks(existingUploadID)
			writeJSON(w, http.StatusOK, map[string]any{
				"deduplicated":   false,
				"resumed":        true,
				"uploadId":       existingUploadID,
				"chunkBytes":     config.UploadChunkBytes,
				"totalChunks":    existingTotal,
				"uploadedChunks": doneChunks,
			})
			return
		}
	}

	totalChunks := int(math.Ceil(float64(req.FileSize) / float64(config.UploadChunkBytes)))
	if totalChunks < 1 {
		totalChunks = 1
	}
	uploadID := auth.GenerateID("upl")
	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(
		r.Context(),
		`INSERT INTO upload_sessions (upload_id, colony_id, board_id, uploader_user_id, original_name, mime_type, expected_size, expected_sha256, total_chunks, created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		uploadID, colonyID, boardID, principal.UserID, cleanName, mimeType, req.FileSize, validHash, totalChunks, now, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat sesi unggah")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"deduplicated":   false,
		"resumed":        false,
		"uploadId":       uploadID,
		"chunkBytes":     config.UploadChunkBytes,
		"totalChunks":    totalChunks,
		"uploadedChunks": []int{},
	})
}

func (a *App) handleUploadChunk(w http.ResponseWriter, r *http.Request) {
	if a.FileStore == nil {
		writeError(w, http.StatusServiceUnavailable, "penyimpanan file belum diaktifkan")
		return
	}
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}

	uploadID := r.PathValue("uploadId")
	index, err := strconv.Atoi(r.PathValue("index"))
	if err != nil || index < 0 {
		writeError(w, http.StatusBadRequest, "indeks chunk tidak valid")
		return
	}

	var colonyID, uploaderID string
	var totalChunks int
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT colony_id, uploader_user_id, total_chunks FROM upload_sessions WHERE upload_id = ?`,
		uploadID,
	).Scan(&colonyID, &uploaderID, &totalChunks)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "sesi unggah tidak ditemukan")
		return
	}
	if err != nil || colonyID != principal.ColonyID || uploaderID != principal.UserID {
		writeError(w, http.StatusForbidden, "tidak memiliki akses ke sesi unggah ini")
		return
	}
	if index >= totalChunks {
		writeError(w, http.StatusBadRequest, "indeks chunk melebihi total chunk")
		return
	}

	written, err := a.FileStore.PutChunk(uploadID, index, r.Body, config.UploadChunkBytes)
	if errors.Is(err, filestore.ErrChunkTooLarge) {
		writeError(w, http.StatusRequestEntityTooLarge, "chunk melebihi batas 5 MB")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan chunk")
		return
	}

	_, _ = a.DB.ExecContext(r.Context(), `UPDATE upload_sessions SET updated_at = ? WHERE upload_id = ?`, time.Now().UnixMilli(), uploadID)

	writeJSON(w, http.StatusOK, map[string]any{
		"uploadId": uploadID,
		"index":    index,
		"written":  written,
	})
}

func (a *App) handleCompleteUpload(w http.ResponseWriter, r *http.Request) {
	if a.FileStore == nil {
		writeError(w, http.StatusServiceUnavailable, "penyimpanan file belum diaktifkan")
		return
	}
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}

	uploadID := r.PathValue("uploadId")
	var colonyID, boardID, uploaderID, origName, mimeType, expectedSHA string
	var expectedSize int64
	var totalChunks int
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT colony_id, board_id, uploader_user_id, original_name, mime_type, expected_size, expected_sha256, total_chunks
		 FROM upload_sessions WHERE upload_id = ?`,
		uploadID,
	).Scan(&colonyID, &boardID, &uploaderID, &origName, &mimeType, &expectedSize, &expectedSHA, &totalChunks)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "sesi unggah tidak ditemukan")
		return
	}
	if err != nil || colonyID != principal.ColonyID || uploaderID != principal.UserID {
		writeError(w, http.StatusForbidden, "tidak memiliki akses menyelesaikan sesi unggah ini")
		return
	}

	actualHash, actualSize, err := a.FileStore.Assemble(uploadID, totalChunks, expectedSHA)
	if errors.Is(err, filestore.ErrHashMismatch) {
		writeError(w, http.StatusBadRequest, "hash SHA-256 berkas tidak cocok setelah digabungkan")
		return
	}
	if err != nil {
		writeError(w, http.StatusBadRequest, fmt.Sprintf("gagal menggabungkan chunk: %v", err))
		return
	}
	if actualSize > config.MaxUploadBytes {
		_ = a.FileStore.Delete(actualHash)
		writeError(w, http.StatusRequestEntityTooLarge, "berkas melampaui batas maksimal 100 MB")
		return
	}

	now := time.Now().UnixMilli()
	tx, err := a.DB.BeginTx(r.Context(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mencatat berkas")
		return
	}
	defer tx.Rollback()

	if _, err := tx.ExecContext(
		r.Context(),
		`INSERT INTO uploaded_files (sha256, colony_id, board_id, original_name, mime_type, size_bytes, created_at, unreferenced_since)
		 VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
		 ON CONFLICT(sha256, colony_id) DO UPDATE SET unreferenced_since = NULL, original_name = excluded.original_name, mime_type = excluded.mime_type`,
		actualHash, colonyID, boardID, origName, mimeType, actualSize, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan metadata berkas")
		return
	}
	_, _ = tx.ExecContext(r.Context(), `DELETE FROM upload_sessions WHERE upload_id = ?`, uploadID)
	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyelesaikan unggah")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"sha256":    actualHash,
		"name":      origName,
		"mime":      mimeType,
		"sizeBytes": actualSize,
	})
}

func (a *App) handleDownloadFile(w http.ResponseWriter, r *http.Request) {
	if a.FileStore == nil {
		writeError(w, http.StatusServiceUnavailable, "penyimpanan file belum diaktifkan")
		return
	}
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}

	hash, err := filestore.ValidateSHA256(r.PathValue("hash"))
	if err != nil {
		writeError(w, http.StatusBadRequest, "hash berkas tidak valid")
		return
	}

	var origName, mimeType string
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT original_name, mime_type FROM uploaded_files WHERE sha256 = ? AND colony_id = ?`,
		hash, principal.ColonyID,
	).Scan(&origName, &mimeType)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "berkas tidak ditemukan pada koloni ini")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca metadata berkas")
		return
	}

	reader, _, err := a.FileStore.Open(hash)
	if err != nil {
		writeError(w, http.StatusNotFound, "isi berkas tidak ditemukan di penyimpanan")
		return
	}
	defer reader.Close()

	safeName := filestore.SanitizeDownloadFilename(origName)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Security-Policy", "default-src 'none'; sandbox")
	w.Header().Set("Cache-Control", "private, max-age=86400")

	// Wajib sajikan file .html/.svg/aktif sebagai attachment agar tidak pernah dieksekusi browser.
	if filestore.IsDangerousInlineFile(safeName, mimeType) || r.URL.Query().Get("download") == "1" {
		w.Header().Set("Content-Type", "application/octet-stream")
		w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, safeName))
	} else {
		w.Header().Set("Content-Type", mimeType)
		w.Header().Set("Content-Disposition", fmt.Sprintf(`inline; filename="%s"`, safeName))
	}

	http.ServeContent(w, r, safeName, time.Time{}, reader)
}
