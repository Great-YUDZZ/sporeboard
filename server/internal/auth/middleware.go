package auth

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"
)

// Principal represents an authenticated human member or AI agent token.
type Principal struct {
	UserID      string `json:"userId"`
	AgentID     string `json:"agentId,omitempty"`
	ColonyID    string `json:"colonyId"`
	Role        string `json:"role"`
	Username    string `json:"username"`
	Color       string `json:"color"`
	IsAgent     bool   `json:"isAgent"`
	OwnerUserID string `json:"ownerUserId,omitempty"`
	OwnerName   string `json:"ownerName,omitempty"`
	Scope       string `json:"scope"`
}

// ErrUnauthorized signals a missing, invalid, or revoked bearer token.
var ErrUnauthorized = errors.New("unauthorized")

// ExtractBearerToken reads a token from Authorization: Bearer or ?token= query param.
func ExtractBearerToken(r *http.Request) string {
	authHeader := strings.TrimSpace(r.Header.Get("Authorization"))
	if strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
		return strings.TrimSpace(authHeader[7:])
	}
	if q := strings.TrimSpace(r.URL.Query().Get("token")); q != "" {
		return q
	}
	return ""
}

// ResolveToken validates a raw bearer token against active members and agent_tokens.
func ResolveToken(ctx context.Context, conn *sql.DB, rawToken string) (Principal, error) {
	if rawToken == "" {
		return Principal{}, ErrUnauthorized
	}
	digest := HashToken(rawToken)

	var p Principal
	err := conn.QueryRowContext(
		ctx,
		`SELECT user_id, colony_id, role, last_username, last_color
		 FROM members
		 WHERE token_hash = ? AND revoked_at IS NULL`,
		digest,
	).Scan(&p.UserID, &p.ColonyID, &p.Role, &p.Username, &p.Color)
	if err == nil {
		p.IsAgent = false
		p.Scope = "write"
		return p, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return Principal{}, err
	}

	err = conn.QueryRowContext(
		ctx,
		`SELECT a.agent_id, a.colony_id, a.owner_user_id, a.agent_name, a.color, a.scope, m.last_username
		 FROM agent_tokens a
		 JOIN members m ON m.user_id = a.owner_user_id
		 WHERE a.token_hash = ? AND a.revoked_at IS NULL AND m.revoked_at IS NULL`,
		digest,
	).Scan(&p.AgentID, &p.ColonyID, &p.OwnerUserID, &p.Username, &p.Color, &p.Scope, &p.OwnerName)
	if err == nil {
		p.UserID = p.AgentID
		p.Role = "agent"
		p.IsAgent = true
		return p, nil
	}
	if errors.Is(err, sql.ErrNoRows) {
		return Principal{}, ErrUnauthorized
	}
	return Principal{}, err
}
