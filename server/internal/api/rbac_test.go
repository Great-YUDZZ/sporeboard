package api_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/Great-YUDZZ/sporeboard/server/internal/api"
	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
)

func setupTestServer(t *testing.T, dbPath string) (*api.App, *httptest.Server) {
	t.Helper()
	conn, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("db.Open: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })

	cfg := config.ServerConfig{
		ListenAddr: ":0",
		PublicURL:  "http://localhost:8080",
		DataDir:    t.TempDir(),
		AccessMode: config.AccessModeLocal,
	}
	app, err := api.NewApp(cfg, conn)
	if err != nil {
		t.Fatalf("api.NewApp: %v", err)
	}
	t.Cleanup(func() { _ = app.Close(context.Background()) })

	ts := httptest.NewServer(app.Handler())
	t.Cleanup(ts.Close)
	return app, ts
}

func doJSON(t *testing.T, method, url, token string, body any) (*http.Response, map[string]any) {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode json: %v", err)
		}
	}
	req, err := http.NewRequest(method, url, &buf)
	if err != nil {
		t.Fatalf("NewRequest: %v", err)
	}
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("HTTP %s %s: %v", method, url, err)
	}
	defer resp.Body.Close()

	var out map[string]any
	_ = json.NewDecoder(resp.Body).Decode(&out)
	return resp, out
}

func TestInviteRateLimitReturns429OnEleventhFailure(t *testing.T) {
	_, ts := setupTestServer(t, ":memory:")

	for i := 1; i <= config.InviteRateLimitPerMinute; i++ {
		resp, _ := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/join", "", map[string]string{
			"inviteCode": "ZZZZZZ",
			"username":   "Tester",
			"color":      "#26684E",
		})
		if resp.StatusCode != http.StatusUnauthorized {
			t.Fatalf("attempt %d expected 401, got %d", i, resp.StatusCode)
		}
	}

	resp, _ := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/join", "", map[string]string{
		"inviteCode": "ZZZZZZ",
		"username":   "Tester",
		"color":      "#26684E",
	})
	if resp.StatusCode != http.StatusTooManyRequests {
		t.Fatalf("11th attempt expected 429 Too Many Requests, got %d", resp.StatusCode)
	}
}

func TestRBACMatrixF18TombstoneAndKickDisconnect(t *testing.T) {
	app, ts := setupTestServer(t, ":memory:")

	// 1. Owner creates colony.
	resp, created := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Riset",
		"username": "Yuda",
		"color":    "#26684E",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony status %d: %v", resp.StatusCode, created)
	}
	ownerToken := created["token"].(string)
	colonyMap := created["colony"].(map[string]any)
	colonyID := colonyMap["id"].(string)
	inviteCode := colonyMap["inviteCode"].(string)

	// 2. Member A and Member B join using lowercase invite code (tests case-insensitive normalization).
	resp, joinA := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/join", "", map[string]string{
		"inviteCode": strings.ToLower(inviteCode),
		"username":   "Budi",
		"color":      "#2563EB",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("member A join status %d: %v", resp.StatusCode, joinA)
	}
	tokenA := joinA["token"].(string)
	userA := joinA["user"].(map[string]any)["userId"].(string)

	resp, joinB := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/join", "", map[string]string{
		"inviteCode": inviteCode,
		"username":   "Sari",
		"color":      "#D97706",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("member B join status %d: %v", resp.StatusCode, joinB)
	}
	tokenB := joinB["token"].(string)
	userB := joinB["user"].(map[string]any)["userId"].(string)

	// Reconnect test: Member A changes username with existing token -> userId stays identical.
	resp, reconn := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/join", tokenA, map[string]string{
		"username": "Budi-Updated",
		"color":    "#0D9488",
	})
	if resp.StatusCode != http.StatusOK || reconn["reconnected"] != true {
		t.Fatalf("reconnect failed: %d %v", resp.StatusCode, reconn)
	}
	if reconn["user"].(map[string]any)["userId"].(string) != userA {
		t.Fatalf("expected userId to stay %s after username change", userA)
	}

	// 3. Member A creates board "Board Budi".
	resp, brdA := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/boards", tokenA, map[string]string{
		"title": "Board Budi",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create board A failed: %d %v", resp.StatusCode, brdA)
	}
	boardAID := brdA["id"].(string)

	// Member B (non-creator, non-owner) CAN trash Board Budi.
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardAID+"/trash", tokenB, nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("member B trash expected 200, got %d", resp.StatusCode)
	}

	// Member B CANNOT restore Board Budi (403).
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardAID+"/restore", tokenB, nil)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("member B restore expected 403, got %d", resp.StatusCode)
	}

	// Owner CAN restore Board Budi (200).
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardAID+"/restore", ownerToken, nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("owner restore expected 200, got %d", resp.StatusCode)
	}

	// Member B CAN rename active Board Budi, and blank title must be rejected (400).
	resp, _ = doJSON(t, http.MethodPatch, ts.URL+"/api/boards/"+boardAID, tokenB, map[string]string{
		"title": "   ",
	})
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("blank board title expected 400, got %d", resp.StatusCode)
	}
	resp, renamed := doJSON(t, http.MethodPatch, ts.URL+"/api/boards/"+boardAID, tokenB, map[string]string{
		"title": "Board Budi Baru",
	})
	if resp.StatusCode != http.StatusOK || renamed["title"] != "Board Budi Baru" {
		t.Fatalf("member B rename expected 200 with updated title, got %d %v", resp.StatusCode, renamed)
	}
	// Restore original title so later confirmTitle test remains consistent.
	resp, _ = doJSON(t, http.MethodPatch, ts.URL+"/api/boards/"+boardAID, tokenA, map[string]string{
		"title": "Board Budi",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("member A rename back expected 200, got %d", resp.StatusCode)
	}

	// Owner CANNOT permanently delete Board Budi because Member A is still creator (403).
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/boards/"+boardAID, ownerToken, map[string]string{
		"confirmTitle": "Board Budi",
	})
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("owner delete member's board expected 403, got %d", resp.StatusCode)
	}

	// Member A creates another board "Board Sementara" and deletes it permanently.
	resp, brdTmp := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/boards", tokenA, map[string]string{
		"title": "Board Sementara",
	})
	boardTmpID := brdTmp["id"].(string)

	// Wrong confirmation title must be rejected (400).
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/boards/"+boardTmpID, tokenA, map[string]string{
		"confirmTitle": "Salah Nama",
	})
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("wrong confirmTitle expected 400, got %d", resp.StatusCode)
	}

	// Matching title deletes permanently + creates tombstone.
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/boards/"+boardTmpID, tokenA, map[string]string{
		"confirmTitle": "Board Sementara",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("creator permanent delete expected 200, got %d", resp.StatusCode)
	}

	// Accessing tombstoned board via HTTP or WS returns 410 Gone.
	resp, _ = doJSON(t, http.MethodGet, ts.URL+"/api/boards/"+boardTmpID, ownerToken, nil)
	if resp.StatusCode != http.StatusGone {
		t.Fatalf("tombstoned board GET expected 410 Gone, got %d", resp.StatusCode)
	}

	// Member B cannot kick or delete colony (403).
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/members/"+userA+"/kick", tokenB, nil)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("member B kick expected 403, got %d", resp.StatusCode)
	}
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/colonies/"+colonyID, tokenB, nil)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("member B delete colony expected 403, got %d", resp.StatusCode)
	}

	// Insert an AI agent token and verify agent is forbidden from trashing/deleting boards or kicking.
	agentRaw, agentHash, _ := auth.GenerateToken()
	_, err := app.DB.Exec(
		`INSERT INTO agent_tokens (agent_id, colony_id, owner_user_id, agent_name, color, scope, token_hash, created_at)
		 VALUES ('agt_1', ?, ?, 'Agent-Budi', '#1D4ED8', 'write', ?, ?)`,
		colonyID, userA, agentHash, time.Now().UnixMilli(),
	)
	if err != nil {
		t.Fatalf("insert agent token: %v", err)
	}
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+boardAID+"/trash", agentRaw, nil)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("agent trash board expected 403, got %d", resp.StatusCode)
	}
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/boards/"+boardAID, agentRaw, map[string]string{"confirmTitle": "Board Budi"})
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("agent permanent delete expected 403, got %d", resp.StatusCode)
	}
	resp, _ = doJSON(t, http.MethodPatch, ts.URL+"/api/boards/"+boardAID, agentRaw, map[string]string{"title": "By Agent"})
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("agent rename board expected 403, got %d", resp.StatusCode)
	}

	// 4. Member A opens live WebSocket on Board Budi, then Owner kicks Member A.
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	wsURL := "ws" + strings.TrimPrefix(ts.URL, "http") + "/ws/boards/" + boardAID + "?token=" + tokenA
	wsConn, _, err := websocket.Dial(ctx, wsURL, nil)
	if err != nil {
		t.Fatalf("dial WS as member A: %v", err)
	}
	defer wsConn.CloseNow()

	readErrCh := make(chan error, 1)
	go func() {
		for {
			if _, _, err := wsConn.Read(ctx); err != nil {
				readErrCh <- err
				return
			}
		}
	}()

	resp, kickRes := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/members/"+userA+"/kick", ownerToken, nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("owner kick expected 200, got %d: %v", resp.StatusCode, kickRes)
	}

	// WebSocket for kicked member must close immediately.
	select {
	case err := <-readErrCh:
		if err == nil {
			t.Fatalf("expected WebSocket read error after kick")
		}
	case <-time.After(2 * time.Second):
		t.Fatalf("kicked member WebSocket was not disconnected promptly")
	}

	// Kicked member's token and their agent's token must now fail with 401.
	resp, _ = doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, tokenA, nil)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("revoked member token expected 401, got %d", resp.StatusCode)
	}
	resp, _ = doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, agentRaw, nil)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("kicked member's agent token expected 401, got %d", resp.StatusCode)
	}

	// Board Budi ownership was transferred to Owner, so Owner can now permanently delete it.
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/boards/"+boardAID, ownerToken, map[string]string{
		"confirmTitle": "Board Budi",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("owner deleting inherited board expected 200, got %d", resp.StatusCode)
	}

	// 5. Voluntary leave colony checks:
	// Owner cannot voluntarily leave their own colony (400).
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/leave", ownerToken, nil)
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("owner leave expected 400, got %d", resp.StatusCode)
	}

	// Insert an active AI agent for Member B and create a board owned by Member B.
	agentBRaw, agentBHash, _ := auth.GenerateToken()
	if _, err := app.DB.Exec(
		`INSERT INTO agent_tokens (agent_id, colony_id, owner_user_id, agent_name, color, scope, token_hash, created_at)
		 VALUES ('agt_b', ?, ?, 'Agent-Citra', '#26684E', 'write', ?, ?)`,
		colonyID, userB, agentBHash, time.Now().UnixMilli(),
	); err != nil {
		t.Fatalf("insert agent B token: %v", err)
	}
	resp, brdB := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/boards", tokenB, map[string]string{
		"title": "Board Citra",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create board B failed: %d %v", resp.StatusCode, brdB)
	}
	boardBID := brdB["id"].(string)

	// Agent cannot call /leave (403).
	resp, _ = doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/leave", agentBRaw, nil)
	if resp.StatusCode != http.StatusForbidden {
		t.Fatalf("agent leave expected 403, got %d", resp.StatusCode)
	}

	// Snapshot current invite code before Member B leaves.
	resp, colBefore := doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, ownerToken, nil)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("get colony before leave failed: %d", resp.StatusCode)
	}
	inviteBefore := colBefore["inviteCode"].(string)

	// Member B leaves voluntarily (200).
	resp, leaveRes := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/leave", tokenB, nil)
	if resp.StatusCode != http.StatusOK || leaveRes["boardsReassigned"] != true {
		t.Fatalf("member B leave expected 200, got %d %v", resp.StatusCode, leaveRes)
	}

	// Member B's token and agent token are now revoked (401).
	resp, _ = doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, tokenB, nil)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("left member token expected 401, got %d", resp.StatusCode)
	}
	resp, _ = doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, agentBRaw, nil)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("left member's agent token expected 401, got %d", resp.StatusCode)
	}

	// Invite code must remain unchanged after voluntary leave.
	resp, colAfter := doJSON(t, http.MethodGet, ts.URL+"/api/colonies/"+colonyID, ownerToken, nil)
	if resp.StatusCode != http.StatusOK || colAfter["inviteCode"].(string) != inviteBefore {
		t.Fatalf("invite code should not rotate on voluntary leave: before=%s after=%v", inviteBefore, colAfter["inviteCode"])
	}

	// Board Citra ownership transferred to Owner, so Owner can permanently delete it.
	resp, _ = doJSON(t, http.MethodDelete, ts.URL+"/api/boards/"+boardBID, ownerToken, map[string]string{
		"confirmTitle": "Board Citra",
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("owner deleting board from left member expected 200, got %d", resp.StatusCode)
	}
}

func TestPersistenceAcrossRestartAndOwnerRecovery(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "sporeboard.sqlite")

	// Instance 1 creates colony and board.
	conn1, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("db.Open #1: %v", err)
	}
	cfg := config.ServerConfig{PublicURL: "http://localhost:8080", AccessMode: config.AccessModeLocal}
	app1, err := api.NewApp(cfg, conn1)
	if err != nil {
		t.Fatalf("NewApp #1: %v", err)
	}
	ts1 := httptest.NewServer(app1.Handler())

	resp, created := doJSON(t, http.MethodPost, ts1.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Persisten",
		"username": "Owner1",
		"color":    "#26684E",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony status %d", resp.StatusCode)
	}
	oldToken := created["token"].(string)
	colonyID := created["colony"].(map[string]any)["id"].(string)

	ts1.Close()
	_ = app1.Close(context.Background())
	_ = conn1.Close()

	// Instance 2 reopens same SQLite file and recovers owner token.
	conn2, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("db.Open #2: %v", err)
	}
	defer conn2.Close()

	_, recoveredToken, err := api.RecoverOwner(context.Background(), conn2, colonyID)
	if err != nil {
		t.Fatalf("RecoverOwner: %v", err)
	}

	app2, err := api.NewApp(cfg, conn2)
	if err != nil {
		t.Fatalf("NewApp #2: %v", err)
	}
	defer app2.Close(context.Background())
	ts2 := httptest.NewServer(app2.Handler())
	defer ts2.Close()

	// Old token must no longer work; recovered token must load the persisted colony.
	resp, _ = doJSON(t, http.MethodGet, ts2.URL+"/api/colonies/"+colonyID, oldToken, nil)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("old token after recovery expected 401, got %d", resp.StatusCode)
	}
	resp, col := doJSON(t, http.MethodGet, ts2.URL+"/api/colonies/"+colonyID, recoveredToken, nil)
	if resp.StatusCode != http.StatusOK || col["name"] != "Koloni Persisten" {
		t.Fatalf("recovered token failed to fetch persisted colony: %d %v", resp.StatusCode, col)
	}
}
