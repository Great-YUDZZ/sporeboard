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
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

type createColonyRequest struct {
	Name     string `json:"name"`
	Username string `json:"username"`
	Color    string `json:"color"`
}

type joinColonyRequest struct {
	InviteCode string `json:"inviteCode"`
	Username   string `json:"username"`
	Color      string `json:"color"`
}

type updateMyProfileRequest struct {
	Username string `json:"username"`
	Color    string `json:"color"`
}

func isHexDigit(b byte) bool {
	return (b >= '0' && b <= '9') || (b >= 'a' && b <= 'f') || (b >= 'A' && b <= 'F')
}

// normalizeHexColor validates #RGB or #RRGGBB hex colors and returns uppercase #RRGGBB.
func normalizeHexColor(raw string) (string, bool) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", false
	}
	trimmed = strings.TrimPrefix(trimmed, "#")
	if len(trimmed) == 3 {
		for i := 0; i < 3; i++ {
			if !isHexDigit(trimmed[i]) {
				return "", false
			}
		}
		var b strings.Builder
		b.Grow(7)
		b.WriteByte('#')
		for i := 0; i < 3; i++ {
			ch := trimmed[i]
			b.WriteByte(ch)
			b.WriteByte(ch)
		}
		return strings.ToUpper(b.String()), true
	}
	if len(trimmed) == 6 {
		for i := 0; i < 6; i++ {
			if !isHexDigit(trimmed[i]) {
				return "", false
			}
		}
		return "#" + strings.ToUpper(trimmed), true
	}
	return "", false
}

type memberView struct {
	UserID    string `json:"userId"`
	Role      string `json:"role"`
	Username  string `json:"username"`
	Color     string `json:"color"`
	Online    bool   `json:"online"`
	CreatedAt int64  `json:"createdAt"`
}

type colonyView struct {
	ID         string       `json:"id"`
	Name       string       `json:"name"`
	OwnerID    string       `json:"ownerUserId"`
	InviteCode string       `json:"inviteCode"`
	InviteURL  string       `json:"inviteUrl"`
	MCPEnabled bool         `json:"mcpEnabled"`
	CreatedAt  int64        `json:"createdAt"`
	Members    []memberView `json:"members,omitempty"`
}

func (a *App) handleCreateColony(w http.ResponseWriter, r *http.Request) {
	var req createColonyRequest
	if err := decodeJSONBody(r, &req, 64<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	name := strings.TrimSpace(req.Name)
	username := strings.TrimSpace(req.Username)
	color := strings.TrimSpace(req.Color)
	if name == "" {
		name = config.RoomTerm + " Utama"
	}
	if username == "" {
		writeError(w, http.StatusBadRequest, "username wajib diisi")
		return
	}
	if color == "" {
		color = "#26684E"
	} else {
		normalized, ok := normalizeHexColor(color)
		if !ok {
			writeError(w, http.StatusBadRequest, "format warna cursor harus hex valid (misal #26684E)")
			return
		}
		color = normalized
	}

	inviteCode, err := a.allocateUniqueInviteCode(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat kode undangan")
		return
	}

	rawToken, tokenHash, err := auth.GenerateToken()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token akses")
		return
	}

	colonyID := auth.GenerateID("col")
	ownerUserID := auth.GenerateID("usr")
	defaultBoardID := auth.GenerateID("brd")
	now := time.Now().UnixMilli()

	tx, err := a.DB.BeginTx(r.Context(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memulai transaksi database")
		return
	}
	defer tx.Rollback()

	if _, err := tx.ExecContext(
		r.Context(),
		`INSERT INTO colonies (id, name, owner_user_id, invite_code, mcp_enabled, created_at)
		 VALUES (?, ?, ?, ?, 0, ?)`,
		colonyID, name, ownerUserID, inviteCode, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan koloni")
		return
	}

	if _, err := tx.ExecContext(
		r.Context(),
		`INSERT INTO members (user_id, colony_id, role, last_username, last_color, token_hash, created_at)
		 VALUES (?, ?, 'owner', ?, ?, ?, ?)`,
		ownerUserID, colonyID, username, color, tokenHash, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan pemilik koloni")
		return
	}

	if _, err := tx.ExecContext(
		r.Context(),
		`INSERT INTO boards (id, colony_id, title, creator_user_id, status, created_at, updated_at)
		 VALUES (?, ?, 'Papan Utama', ?, 'active', ?, ?)`,
		defaultBoardID, colonyID, ownerUserID, now, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat papan awal")
		return
	}

	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan koloni")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"token": rawToken,
		"user": map[string]any{
			"userId":   ownerUserID,
			"role":     "owner",
			"username": username,
			"color":    color,
		},
		"colony": colonyView{
			ID:         colonyID,
			Name:       name,
			OwnerID:    ownerUserID,
			InviteCode: inviteCode,
			InviteURL:  a.InviteJoinURL(inviteCode),
			MCPEnabled: false,
			CreatedAt:  now,
		},
		"defaultBoardId": defaultBoardID,
	})
}

func (a *App) handlePreviewColony(w http.ResponseWriter, r *http.Request) {
	ip := auth.ClientIP(r, a.Config.TrustedProxy)
	if !a.Limiter.Allow(ip) {
		writeError(w, http.StatusTooManyRequests, "terlalu banyak percobaan kode undangan, tunggu satu menit")
		return
	}

	code := auth.NormalizeInviteCode(r.URL.Query().Get("code"))
	if len(code) != config.InviteCodeLength {
		a.Limiter.RecordFailure(ip)
		writeError(w, http.StatusBadRequest, "kode undangan harus 6 karakter")
		return
	}

	var colonyID, name string
	err := a.DB.QueryRowContext(
		r.Context(),
		`SELECT id, name FROM colonies WHERE invite_code = ?`,
		code,
	).Scan(&colonyID, &name)
	if errors.Is(err, sql.ErrNoRows) {
		a.Limiter.RecordFailure(ip)
		writeError(w, http.StatusNotFound, "kode undangan tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memeriksa kode undangan")
		return
	}

	online := a.Hub.OnlineMembersInColony(colonyID)
	usedColors := make([]string, 0, len(online))
	onlineNames := make([]string, 0, len(online))
	for _, m := range online {
		if m.Color != "" {
			usedColors = append(usedColors, m.Color)
		}
		if m.Username != "" {
			onlineNames = append(onlineNames, m.Username)
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"colonyId":    colonyID,
		"name":        name,
		"usedColors":  usedColors,
		"onlineNames": onlineNames,
		"onlineCount": len(online),
		"maxUsers":    config.MaxUsersPerColony,
	})
}

func (a *App) handleJoinColony(w http.ResponseWriter, r *http.Request) {
	var req joinColonyRequest
	if err := decodeJSONBody(r, &req, 64<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	// Reconnect flow: if the caller sends an existing valid human token, refresh profile without invite code.
	if rawExisting := auth.ExtractBearerToken(r); rawExisting != "" {
		principal, err := auth.ResolveToken(r.Context(), a.DB, rawExisting)
		if err == nil && !principal.IsAgent {
			newUsername := strings.TrimSpace(req.Username)
			if newUsername == "" {
				newUsername = principal.Username
			}
			newColor := strings.TrimSpace(req.Color)
			if newColor == "" {
				newColor = principal.Color
			} else {
				normalized, ok := normalizeHexColor(newColor)
				if !ok {
					writeError(w, http.StatusBadRequest, "format warna cursor harus hex valid (misal #26684E)")
					return
				}
				newColor = normalized
			}
			if a.isUsernameConflictOnline(principal.ColonyID, newUsername, principal.UserID) {
				writeError(w, http.StatusConflict, "username sedang dipakai anggota lain yang online")
				return
			}
			if _, err := a.DB.ExecContext(
				r.Context(),
				`UPDATE members SET last_username = ?, last_color = ? WHERE user_id = ?`,
				newUsername, newColor, principal.UserID,
			); err != nil {
				writeError(w, http.StatusInternalServerError, "gagal memperbarui profil anggota")
				return
			}
			a.Hub.UpdateUserProfile(principal.UserID, newUsername, newColor)
			colony, err := a.loadColonyView(r.Context(), principal.ColonyID)
			if err != nil {
				writeError(w, http.StatusNotFound, "koloni tidak ditemukan")
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{
				"reconnected": true,
				"user": map[string]any{
					"userId":   principal.UserID,
					"role":     principal.Role,
					"username": newUsername,
					"color":    newColor,
				},
				"colony": colony,
			})
			return
		}
	}

	ip := auth.ClientIP(r, a.Config.TrustedProxy)
	if !a.Limiter.Allow(ip) {
		writeError(w, http.StatusTooManyRequests, "terlalu banyak percobaan kode undangan, tunggu satu menit")
		return
	}

	code := auth.NormalizeInviteCode(req.InviteCode)
	if len(code) != config.InviteCodeLength {
		a.Limiter.RecordFailure(ip)
		writeError(w, http.StatusBadRequest, "kode undangan harus 6 karakter")
		return
	}

	var colonyID string
	err := a.DB.QueryRowContext(
		r.Context(),
		`SELECT id FROM colonies WHERE invite_code = ?`,
		code,
	).Scan(&colonyID)
	if errors.Is(err, sql.ErrNoRows) {
		a.Limiter.RecordFailure(ip)
		writeError(w, http.StatusUnauthorized, "kode undangan salah atau sudah kedaluwarsa")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memvalidasi kode undangan")
		return
	}

	username := strings.TrimSpace(req.Username)
	if username == "" {
		writeError(w, http.StatusBadRequest, "username wajib diisi")
		return
	}
	color := strings.TrimSpace(req.Color)
	if color == "" {
		color = "#2563EB"
	} else {
		normalized, ok := normalizeHexColor(color)
		if !ok {
			writeError(w, http.StatusBadRequest, "format warna cursor harus hex valid (misal #2563EB)")
			return
		}
		color = normalized
	}

	online := a.Hub.OnlineMembersInColony(colonyID)
	if len(online) >= config.MaxUsersPerColony {
		writeError(w, http.StatusConflict, "koloni sedang penuh (maksimal 10 pengguna online bersamaan)")
		return
	}
	if a.isUsernameConflictOnline(colonyID, username, "") {
		writeError(w, http.StatusConflict, "username sedang dipakai anggota lain yang online")
		return
	}

	rawToken, tokenHash, err := auth.GenerateToken()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token anggota")
		return
	}

	userID := auth.GenerateID("usr")
	now := time.Now().UnixMilli()

	if _, err := a.DB.ExecContext(
		r.Context(),
		`INSERT INTO members (user_id, colony_id, role, last_username, last_color, token_hash, created_at)
		 VALUES (?, ?, 'member', ?, ?, ?, ?)`,
		userID, colonyID, username, color, tokenHash, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mendaftarkan anggota koloni")
		return
	}

	colony, err := a.loadColonyView(r.Context(), colonyID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat detail koloni")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"reconnected": false,
		"token":       rawToken,
		"user": map[string]any{
			"userId":   userID,
			"role":     "member",
			"username": username,
			"color":    color,
		},
		"colony": colony,
	})
}

func (a *App) handleGetColony(w http.ResponseWriter, r *http.Request) {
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
	view, err := a.loadColonyView(r.Context(), colonyID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "koloni tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat koloni")
		return
	}
	writeJSON(w, http.StatusOK, view)
}

func (a *App) handleRotateInvite(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.IsAgent || principal.ColonyID != colonyID || principal.Role != "owner" {
		writeError(w, http.StatusForbidden, "hanya pemilik koloni yang dapat merotasi kode undangan")
		return
	}

	newCode, err := a.allocateUniqueInviteCode(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat kode undangan baru")
		return
	}
	if _, err := a.DB.ExecContext(
		r.Context(),
		`UPDATE colonies SET invite_code = ? WHERE id = ?`,
		newCode, colonyID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan kode undangan baru")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"inviteCode": newCode,
		"inviteUrl":  a.InviteJoinURL(newCode),
	})
}

func (a *App) handleDeleteColony(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.IsAgent || principal.ColonyID != colonyID || principal.Role != "owner" {
		writeError(w, http.StatusForbidden, "hanya pemilik koloni yang dapat menghapus koloni")
		return
	}

	rows, err := a.DB.QueryContext(r.Context(), `SELECT id FROM boards WHERE colony_id = ?`, colonyID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca daftar papan")
		return
	}
	var boardIDs []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err == nil {
			boardIDs = append(boardIDs, id)
		}
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		writeError(w, http.StatusInternalServerError, "gagal membaca daftar papan")
		return
	}
	rows.Close()

	memberRows, err := a.DB.QueryContext(r.Context(), `SELECT user_id FROM members WHERE colony_id = ?`, colonyID)
	var memberIDs []string
	if err == nil {
		for memberRows.Next() {
			var uid string
			if err := memberRows.Scan(&uid); err == nil {
				memberIDs = append(memberIDs, uid)
			}
		}
		if err := memberRows.Err(); err != nil {
			memberRows.Close()
			writeError(w, http.StatusInternalServerError, "gagal membaca daftar anggota")
			return
		}
		memberRows.Close()
	}

	for _, uid := range memberIDs {
		a.Hub.DisconnectUser(uid)
	}
	for _, bid := range boardIDs {
		_ = a.Hub.CloseBoard(r.Context(), bid)
		_ = a.Store.ClearDocument(r.Context(), bid)
	}

	if _, err := a.DB.ExecContext(r.Context(), `DELETE FROM colonies WHERE id = ?`, colonyID); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menghapus koloni")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"deleted":  true,
		"colonyId": colonyID,
	})
}

func (a *App) handleUpdateMyProfile(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.IsAgent || principal.ColonyID != colonyID {
		writeError(w, http.StatusForbidden, "akses ditolak untuk memperbarui profil anggota")
		return
	}

	var req updateMyProfileRequest
	if err := decodeJSONBody(r, &req, 16<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	newUsername := strings.TrimSpace(req.Username)
	if newUsername == "" {
		newUsername = principal.Username
	}
	newColor := strings.TrimSpace(req.Color)
	if newColor == "" {
		newColor = principal.Color
	} else {
		normalized, ok := normalizeHexColor(newColor)
		if !ok {
			writeError(w, http.StatusBadRequest, "format warna cursor harus hex valid (misal #26684E)")
			return
		}
		newColor = normalized
	}

	if newUsername != principal.Username && a.isUsernameConflictOnline(principal.ColonyID, newUsername, principal.UserID) {
		writeError(w, http.StatusConflict, "username sedang dipakai anggota lain yang online")
		return
	}

	if _, err := a.DB.ExecContext(
		r.Context(),
		`UPDATE members SET last_username = ?, last_color = ? WHERE user_id = ? AND colony_id = ?`,
		newUsername, newColor, principal.UserID, principal.ColonyID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memperbarui profil anggota")
		return
	}

	a.Hub.UpdateUserProfile(principal.UserID, newUsername, newColor)

	writeJSON(w, http.StatusOK, map[string]any{
		"user": map[string]any{
			"userId":   principal.UserID,
			"role":     principal.Role,
			"username": newUsername,
			"color":    newColor,
		},
	})
}

func (a *App) handleKickMember(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	targetUserID := r.PathValue("userId")
	if principal.IsAgent || principal.ColonyID != colonyID || principal.Role != "owner" {
		writeError(w, http.StatusForbidden, "hanya pemilik koloni yang dapat mengeluarkan anggota")
		return
	}
	if targetUserID == principal.UserID {
		writeError(w, http.StatusBadRequest, "pemilik koloni tidak dapat mengeluarkan dirinya sendiri")
		return
	}

	newCode, err := a.allocateUniqueInviteCode(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal merotasi kode undangan")
		return
	}
	now := time.Now().UnixMilli()

	tx, err := a.DB.BeginTx(r.Context(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memulai transaksi")
		return
	}
	defer tx.Rollback()

	res, err := tx.ExecContext(
		r.Context(),
		`UPDATE members SET revoked_at = ? WHERE user_id = ? AND colony_id = ? AND revoked_at IS NULL`,
		now, targetUserID, colonyID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mencabut token anggota")
		return
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		writeError(w, http.StatusNotFound, "anggota tidak ditemukan atau sudah dikeluarkan")
		return
	}

	// Revoke all AI agent tokens owned by the kicked member.
	if _, err := tx.ExecContext(
		r.Context(),
		`UPDATE agent_tokens SET revoked_at = ? WHERE owner_user_id = ? AND colony_id = ? AND revoked_at IS NULL`,
		now, targetUserID, colonyID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mencabut token agent milik anggota")
		return
	}

	// Transfer board creator ownership to the colony owner (PRD F18).
	if _, err := tx.ExecContext(
		r.Context(),
		`UPDATE boards SET creator_user_id = ?, updated_at = ? WHERE colony_id = ? AND creator_user_id = ?`,
		principal.UserID, now, colonyID, targetUserID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memindahkan kepemilikan papan")
		return
	}

	// Rotate invite code automatically so the kicked member cannot rejoin with the old code.
	if _, err := tx.ExecContext(
		r.Context(),
		`UPDATE colonies SET invite_code = ? WHERE id = ?`,
		newCode, colonyID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mengganti kode undangan")
		return
	}

	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan perubahan")
		return
	}

	disconnected := a.Hub.DisconnectUser(targetUserID)

	writeJSON(w, http.StatusOK, map[string]any{
		"kickedUserId":     targetUserID,
		"disconnectedWS":   disconnected,
		"newInviteCode":    newCode,
		"newInviteUrl":     a.InviteJoinURL(newCode),
		"boardsReassigned": true,
	})
}

// handleLeaveColony lets a non-owner human member voluntarily leave a colony.
// It revokes the member's own token and their AI agent tokens, transfers board
// creator ownership to the colony owner, and disconnects active WebSockets
// without rotating the colony's invite code.
func (a *App) handleLeaveColony(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "AI agent tidak dapat keluar dari koloni sendiri")
		return
	}
	if principal.ColonyID != colonyID {
		writeError(w, http.StatusForbidden, "akses ditolak untuk koloni ini")
		return
	}
	if principal.Role == "owner" {
		writeError(w, http.StatusBadRequest, "pemilik koloni tidak dapat keluar; gunakan hapus koloni atau lupakan dari perangkat")
		return
	}

	now := time.Now().UnixMilli()
	tx, err := a.DB.BeginTx(r.Context(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memulai transaksi")
		return
	}
	defer tx.Rollback()

	var ownerUserID string
	if err := tx.QueryRowContext(
		r.Context(),
		`SELECT owner_user_id FROM colonies WHERE id = ?`,
		colonyID,
	).Scan(&ownerUserID); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeError(w, http.StatusNotFound, "koloni tidak ditemukan")
			return
		}
		writeError(w, http.StatusInternalServerError, "gagal memuat data koloni")
		return
	}

	res, err := tx.ExecContext(
		r.Context(),
		`UPDATE members SET revoked_at = ? WHERE user_id = ? AND colony_id = ? AND revoked_at IS NULL`,
		now, principal.UserID, colonyID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mencabut token keanggotaan")
		return
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		writeError(w, http.StatusNotFound, "anggota tidak ditemukan atau sudah keluar")
		return
	}

	if _, err := tx.ExecContext(
		r.Context(),
		`UPDATE agent_tokens SET revoked_at = ? WHERE owner_user_id = ? AND colony_id = ? AND revoked_at IS NULL`,
		now, principal.UserID, colonyID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mencabut token agent milik anggota")
		return
	}

	if _, err := tx.ExecContext(
		r.Context(),
		`UPDATE boards SET creator_user_id = ?, updated_at = ? WHERE colony_id = ? AND creator_user_id = ?`,
		ownerUserID, now, colonyID, principal.UserID,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memindahkan kepemilikan papan")
		return
	}

	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan perubahan")
		return
	}

	disconnected := a.Hub.DisconnectUser(principal.UserID)

	writeJSON(w, http.StatusOK, map[string]any{
		"leftUserId":       principal.UserID,
		"disconnectedWS":   disconnected,
		"boardsReassigned": true,
	})
}

// RecoverOwner generates a fresh owner bearer token for colonyID and revokes the old one,
// intended for CLI disaster recovery when the colony owner loses their device.
func RecoverOwner(ctx context.Context, conn *sql.DB, colonyID string) (ownerUserID string, newToken string, err error) {
	var ownerID string
	err = conn.QueryRowContext(
		ctx,
		`SELECT owner_user_id FROM colonies WHERE id = ?`,
		colonyID,
	).Scan(&ownerID)
	if errors.Is(err, sql.ErrNoRows) {
		return "", "", fmt.Errorf("koloni %q tidak ditemukan", colonyID)
	}
	if err != nil {
		return "", "", err
	}

	raw, hash, err := auth.GenerateToken()
	if err != nil {
		return "", "", err
	}

	res, err := conn.ExecContext(
		ctx,
		`UPDATE members SET token_hash = ?, revoked_at = NULL WHERE user_id = ? AND colony_id = ?`,
		hash, ownerID, colonyID,
	)
	if err != nil {
		return "", "", err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return "", "", fmt.Errorf("data pemilik %q tidak ditemukan pada koloni %q", ownerID, colonyID)
	}
	return ownerID, raw, nil
}

func (a *App) allocateUniqueInviteCode(ctx context.Context) (string, error) {
	for i := 0; i < 16; i++ {
		code, err := auth.GenerateInviteCode()
		if err != nil {
			return "", err
		}
		var exists int
		err = a.DB.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM colonies WHERE invite_code = ?)`, code).Scan(&exists)
		if err != nil {
			return "", err
		}
		if exists == 0 {
			return code, nil
		}
	}
	return "", errors.New("gagal menghasilkan kode undangan unik")
}

func (a *App) isUsernameConflictOnline(colonyID, candidate, excludeUserID string) bool {
	for _, m := range a.Hub.OnlineMembersInColony(colonyID) {
		if m.UserID == excludeUserID {
			continue
		}
		if strings.EqualFold(strings.TrimSpace(m.Username), strings.TrimSpace(candidate)) {
			return true
		}
	}
	return false
}

func (a *App) loadColonyView(ctx context.Context, colonyID string) (colonyView, error) {
	var view colonyView
	var mcpEnabled int
	err := a.DB.QueryRowContext(
		ctx,
		`SELECT id, name, owner_user_id, invite_code, mcp_enabled, created_at
		 FROM colonies WHERE id = ?`,
		colonyID,
	).Scan(&view.ID, &view.Name, &view.OwnerID, &view.InviteCode, &mcpEnabled, &view.CreatedAt)
	if err != nil {
		return colonyView{}, err
	}
	view.MCPEnabled = mcpEnabled == 1
	view.InviteURL = a.InviteJoinURL(view.InviteCode)

	onlineSet := make(map[string]bool)
	for _, om := range a.Hub.OnlineMembersInColony(colonyID) {
		onlineSet[om.UserID] = true
	}

	rows, err := a.DB.QueryContext(
		ctx,
		`SELECT user_id, role, last_username, last_color, created_at
		 FROM members
		 WHERE colony_id = ? AND revoked_at IS NULL
		 ORDER BY created_at ASC`,
		colonyID,
	)
	if err != nil {
		return colonyView{}, err
	}
	defer rows.Close()

	for rows.Next() {
		var mv memberView
		if err := rows.Scan(&mv.UserID, &mv.Role, &mv.Username, &mv.Color, &mv.CreatedAt); err != nil {
			return colonyView{}, err
		}
		mv.Online = onlineSet[mv.UserID]
		view.Members = append(view.Members, mv)
	}
	return view, rows.Err()
}
