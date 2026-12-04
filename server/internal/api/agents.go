package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
)

type toggleMCPRequest struct {
	MCPEnabled bool `json:"mcpEnabled"`
}

type createAgentRequest struct {
	AgentName string `json:"agentName"`
	Color     string `json:"color"`
	Scope     string `json:"scope"`
}

type agentTokenView struct {
	AgentID     string `json:"agentId"`
	ColonyID    string `json:"colonyId"`
	OwnerUserID string `json:"ownerUserId"`
	OwnerName   string `json:"ownerName"`
	AgentName   string `json:"agentName"`
	Color       string `json:"color"`
	Scope       string `json:"scope"`
	CreatedAt   int64  `json:"createdAt"`
}

type agentMessageView struct {
	ID            string  `json:"id"`
	ColonyID      string  `json:"colonyId"`
	BoardID       string  `json:"boardId"`
	FromAgentID   string  `json:"fromAgentId"`
	FromAgentName string  `json:"fromAgentName"`
	ToAgentID     *string `json:"toAgentId"`
	RelatedItemID *string `json:"relatedItemId"`
	Kind          string  `json:"kind"`
	Body          string  `json:"body"`
	ReadAt        *int64  `json:"readAt"`
	CreatedAt     int64   `json:"createdAt"`
}

func (a *App) handleToggleMCP(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.IsAgent || principal.ColonyID != colonyID || principal.Role != "owner" {
		writeError(w, http.StatusForbidden, "hanya pemilik koloni yang dapat mengatur akses AI Agent")
		return
	}

	var req toggleMCPRequest
	if err := decodeJSONBody(r, &req, 16<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	flag := 0
	if req.MCPEnabled {
		flag = 1
	}
	if _, err := a.DB.ExecContext(r.Context(), `UPDATE colonies SET mcp_enabled = ? WHERE id = ?`, flag, colonyID); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memperbarui status MCP koloni")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"colonyId":   colonyID,
		"mcpEnabled": req.MCPEnabled,
	})
}

func (a *App) handleListAgents(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.ColonyID != colonyID {
		writeError(w, http.StatusForbidden, "akses koloni ditolak")
		return
	}

	rows, err := a.DB.QueryContext(
		r.Context(),
		`SELECT a.agent_id, a.colony_id, a.owner_user_id, m.last_username, a.agent_name, a.color, a.scope, a.created_at
		 FROM agent_tokens a
		 JOIN members m ON m.user_id = a.owner_user_id
		 WHERE a.colony_id = ? AND a.revoked_at IS NULL AND m.revoked_at IS NULL
		 ORDER BY a.created_at DESC`,
		colonyID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat daftar agent")
		return
	}
	defer rows.Close()

	list := make([]agentTokenView, 0)
	for rows.Next() {
		var v agentTokenView
		if err := rows.Scan(
			&v.AgentID, &v.ColonyID, &v.OwnerUserID, &v.OwnerName,
			&v.AgentName, &v.Color, &v.Scope, &v.CreatedAt,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal membaca data agent")
			return
		}
		list = append(list, v)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca data agent")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"agents": list})
}

func (a *App) handleCreateAgent(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	colonyID := r.PathValue("id")
	if principal.IsAgent || principal.ColonyID != colonyID {
		writeError(w, http.StatusForbidden, "hanya anggota manusia koloni yang dapat membuat token AI Agent")
		return
	}

	var req createAgentRequest
	if err := decodeJSONBody(r, &req, 32<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	name := strings.TrimSpace(req.AgentName)
	if name == "" {
		writeError(w, http.StatusBadRequest, "nama agent wajib diisi")
		return
	}
	scope := strings.ToLower(strings.TrimSpace(req.Scope))
	if scope != "read" && scope != "write" {
		scope = "write"
	}
	color := strings.TrimSpace(req.Color)
	if color == "" {
		color = "#1D4ED8"
	}

	rawToken, tokenHash, err := auth.GenerateToken()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token agent")
		return
	}

	agentID := auth.GenerateID("agt")
	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(
		r.Context(),
		`INSERT INTO agent_tokens (agent_id, colony_id, owner_user_id, agent_name, color, scope, token_hash, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		agentID, colonyID, principal.UserID, name, color, scope, tokenHash, now,
	); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menyimpan token agent")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"token": rawToken,
		"agent": agentTokenView{
			AgentID:     agentID,
			ColonyID:    colonyID,
			OwnerUserID: principal.UserID,
			OwnerName:   principal.Username,
			AgentName:   name,
			Color:       color,
			Scope:       scope,
			CreatedAt:   now,
		},
	})
}

func (a *App) handleRevokeAgent(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "AI agent tidak dapat mencabut token agent")
		return
	}
	agentID := r.PathValue("agentId")

	var colonyID, ownerUserID string
	err = a.DB.QueryRowContext(
		r.Context(),
		`SELECT colony_id, owner_user_id FROM agent_tokens WHERE agent_id = ? AND revoked_at IS NULL`,
		agentID,
	).Scan(&colonyID, &ownerUserID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "token agent tidak ditemukan")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca token agent")
		return
	}
	if colonyID != principal.ColonyID || (principal.Role != "owner" && principal.UserID != ownerUserID) {
		writeError(w, http.StatusForbidden, "hanya pemilik token atau pemilik koloni yang dapat mencabut token agent")
		return
	}

	now := time.Now().UnixMilli()
	if _, err := a.DB.ExecContext(r.Context(), `UPDATE agent_tokens SET revoked_at = ? WHERE agent_id = ?`, now, agentID); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mencabut token agent")
		return
	}
	a.Hub.DisconnectUser(agentID)
	writeJSON(w, http.StatusOK, map[string]any{"revoked": true, "agentId": agentID})
}

func (a *App) handleListAgentMessages(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	boardID := r.PathValue("boardId")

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

	rows, err := a.DB.QueryContext(
		r.Context(),
		`SELECT id, colony_id, board_id, from_agent_id, from_agent_name, to_agent_id, related_item_id, kind, body, read_at, created_at
		 FROM agent_messages
		 WHERE colony_id = ? AND board_id = ?
		 ORDER BY created_at DESC
		 LIMIT 100`,
		colonyID, boardID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memuat pesan antar agent")
		return
	}
	defer rows.Close()

	msgs := make([]agentMessageView, 0)
	for rows.Next() {
		var m agentMessageView
		var toID, relID sql.NullString
		var readAt sql.NullInt64
		if err := rows.Scan(
			&m.ID, &m.ColonyID, &m.BoardID, &m.FromAgentID, &m.FromAgentName,
			&toID, &relID, &m.Kind, &m.Body, &readAt, &m.CreatedAt,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "gagal membaca pesan agent")
			return
		}
		if toID.Valid {
			v := toID.String
			m.ToAgentID = &v
		}
		if relID.Valid {
			v := relID.String
			m.RelatedItemID = &v
		}
		if readAt.Valid {
			v := readAt.Int64
			m.ReadAt = &v
		}
		msgs = append(msgs, m)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membaca pesan agent")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"messages": msgs})
}

type humanKanbanRequest struct {
	Action      string `json:"action"`
	ItemID      string `json:"itemId"`
	TaskID      string `json:"taskId"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Acceptance  string `json:"acceptance"`
	Status      string `json:"status"`
}

func (a *App) handleHumanKanbanAction(w http.ResponseWriter, r *http.Request) {
	principal, err := a.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "token tidak valid")
		return
	}
	if principal.IsAgent {
		writeError(w, http.StatusForbidden, "endpoint ini khusus aksi manusia; AI agent wajib memakai /mcp")
		return
	}

	boardID := r.PathValue("boardId")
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

	var req humanKanbanRequest
	if err := decodeJSONBody(r, &req, 64<<10); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}

	switch req.Action {
	case "create":
		task, err := a.Kanban.CreateTask(r.Context(), colonyID, boardID, req.ItemID, req.Title, req.Description, req.Acceptance)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusCreated, map[string]any{"task": task})
	case "move":
		task, err := a.Kanban.HumanMoveTask(r.Context(), colonyID, boardID, req.TaskID, req.Status, principal.UserID, principal.Username)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"task": task})
	case "delete":
		if err := a.Kanban.HumanDeleteTask(r.Context(), colonyID, boardID, req.TaskID); err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
	case "mark_done":
		task, err := a.Kanban.HumanSetStatus(r.Context(), colonyID, boardID, req.TaskID, "done")
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"task": task})
	case "reopen":
		task, err := a.Kanban.HumanSetStatus(r.Context(), colonyID, boardID, req.TaskID, "todo")
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"task": task})
	default:
		writeError(w, http.StatusBadRequest, "aksi Kanban tidak dikenal")
	}
}
