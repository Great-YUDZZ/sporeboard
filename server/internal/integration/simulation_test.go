package integration_test

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"sort"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/Deln0r/ygo"
	ygoclient "github.com/Deln0r/ygo/client"
	"github.com/modelcontextprotocol/go-sdk/mcp"

	"github.com/Great-YUDZZ/sporeboard/server/internal/api"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
)

type bearerRT struct {
	base  http.RoundTripper
	token string
}

func (b *bearerRT) RoundTrip(r *http.Request) (*http.Response, error) {
	c := r.Clone(r.Context())
	c.Header.Set("Authorization", "Bearer "+b.token)
	return b.base.RoundTrip(c)
}

func callJSON(t *testing.T, method, url, token string, body any) map[string]any {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		_ = json.NewEncoder(&buf).Encode(body)
	}
	req, _ := http.NewRequest(method, url, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatalf("%s %s: %v", method, url, err)
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		t.Fatalf("%s %s returned HTTP %d", method, url, resp.StatusCode)
	}
	var out map[string]any
	_ = json.NewDecoder(resp.Body).Decode(&out)
	return out
}

func snapshotItemKeys(d *ygo.Doc) []string {
	items := ygo.NewMap(d, "items")
	rtxn := d.ReadTxn()
	defer rtxn.Close()
	var keys []string
	items.Range(func(k string, _ any) bool {
		keys = append(keys, k)
		return true
	})
	sort.Strings(keys)
	return keys
}

func TestTenConcurrentClientsAndTwoMCPAgentsConvergence(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()

	conn, err := db.Open(":memory:")
	if err != nil {
		t.Fatalf("db.Open: %v", err)
	}
	defer conn.Close()

	cfg := config.ServerConfig{PublicURL: "http://localhost:8080", DataDir: t.TempDir(), AccessMode: config.AccessModeLocal}
	app, err := api.NewApp(cfg, conn)
	if err != nil {
		t.Fatalf("NewApp: %v", err)
	}
	defer app.Close(context.Background())

	ts := httptest.NewServer(app.Handler())
	defer ts.Close()

	// 1. Owner creates colony, enables MCP, and seeds a Kanban task.
	ownerRes := callJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Simulasi 10 Peer",
		"username": "User-0",
		"color":    "#26684E",
	})
	ownerToken := ownerRes["token"].(string)
	colonyID := ownerRes["colony"].(map[string]any)["id"].(string)
	inviteCode := ownerRes["colony"].(map[string]any)["inviteCode"].(string)
	boardID := ownerRes["defaultBoardId"].(string)

	_ = callJSON(t, http.MethodPatch, ts.URL+"/api/colonies/"+colonyID+"/mcp", ownerToken, map[string]bool{
		"mcpEnabled": true,
	})

	task, err := app.Kanban.CreateTask(ctx, colonyID, boardID, "kanban_sim", "Audit Sinkronisasi", "", "10 client konvergen")
	if err != nil {
		t.Fatalf("CreateTask: %v", err)
	}

	// 2. Join 9 additional human members (total 10 humans) + create 2 AI agent tokens.
	tokens := make([]string, 10)
	tokens[0] = ownerToken
	for i := 1; i < 10; i++ {
		res := callJSON(t, http.MethodPost, ts.URL+"/api/colonies/join", "", map[string]string{
			"inviteCode": inviteCode,
			"username":   fmt.Sprintf("User-%d", i),
			"color":      "#2563EB",
		})
		tokens[i] = res["token"].(string)
	}

	ag1 := callJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/agents", tokens[0], map[string]string{
		"agentName": "Agent-Alpha",
		"color":     "#1D4ED8",
		"scope":     "write",
	})
	ag2 := callJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/agents", tokens[1], map[string]string{
		"agentName": "Agent-Beta",
		"color":     "#7C3AED",
		"scope":     "write",
	})

	// 3. Connect all 10 WebSocket CRDT clients concurrently.
	wsBase := "ws" + strings.TrimPrefix(ts.URL, "http") + "/ws/boards"
	docs := make([]*ygo.Doc, 10)
	clients := make([]*ygoclient.Client, 10)
	for i := 0; i < 10; i++ {
		docs[i] = ygo.NewDoc()
		c, err := ygoclient.New(ygoclient.Options{
			URL:     wsBase,
			DocName: boardID + "?token=" + url.QueryEscape(tokens[i]),
			Doc:     docs[i],
		})
		if err != nil {
			t.Fatalf("client %d new: %v", i, err)
		}
		if err := c.Connect(ctx); err != nil {
			t.Fatalf("client %d connect: %v", i, err)
		}
		clients[i] = c
	}
	defer func() {
		for _, c := range clients {
			if c != nil {
				_ = c.Close()
			}
		}
	}()

	// Wait until all 10 peers finish initial handshake.
	deadline := time.Now().Add(5 * time.Second)
	for time.Now().Before(deadline) {
		allSynced := true
		for _, c := range clients {
			if !c.Synced() {
				allSynced = false
				break
			}
		}
		if allSynced {
			break
		}
		time.Sleep(15 * time.Millisecond)
	}

	// 4. Connect 2 MCP AI Agent sessions.
	connectAgent := func(tok string) *mcp.ClientSession {
		mc := mcp.NewClient(&mcp.Implementation{Name: "sim-agent", Version: "0.1.0"}, nil)
		sess, err := mc.Connect(ctx, &mcp.StreamableClientTransport{
			Endpoint:   ts.URL + "/mcp",
			HTTPClient: &http.Client{Transport: &bearerRT{base: http.DefaultTransport, token: tok}},
		}, nil)
		if err != nil {
			t.Fatalf("connect MCP agent: %v", err)
		}
		t.Cleanup(func() { _ = sess.Close() })
		return sess
	}
	sess1 := connectAgent(ag1["token"].(string))
	sess2 := connectAgent(ag2["token"].(string))

	// 5. Simulate concurrent edits from all 10 humans + 2 MCP agents + disconnect/reconnect churn on client #9.
	_ = clients[9].Close() // Client 9 goes offline and edits locally.
	offlineTxn := docs[9].WriteTxn()
	offlineItem := ygo.MapIn(offlineTxn, "items").SetMap(offlineTxn, "human-offline-9")
	offlineItem.Set(offlineTxn, "id", "human-offline-9")
	offlineItem.Set(offlineTxn, "type", "note")
	offlineItem.Set(offlineTxn, "title", "Catatan Offline Peer 9")
	_ = offlineItem.SetText(offlineTxn, "text").Insert(offlineTxn, 0, "Tersinkron setelah reconnect")
	offlineTxn.Commit()

	var wg sync.WaitGroup
	for i := 0; i < 9; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			id := fmt.Sprintf("human-note-%d", idx)
			txn := docs[idx].WriteTxn()
			m := ygo.MapIn(txn, "items").SetMap(txn, id)
			m.Set(txn, "id", id)
			m.Set(txn, "type", "note")
			m.Set(txn, "title", fmt.Sprintf("Catatan Peer %d", idx))
			_ = m.SetText(txn, "text").Insert(txn, 0, fmt.Sprintf("Isi paralel dari peer %d", idx))
			txn.Commit()
		}(i)
	}

	// Both MCP agents race to claim the same Kanban task and exchange messages concurrently.
	var claimWins int
	var claimMu sync.Mutex
	for idx, sess := range []*mcp.ClientSession{sess1, sess2} {
		wg.Add(1)
		go func(n int, s *mcp.ClientSession) {
			defer wg.Done()
			res, err := s.CallTool(ctx, &mcp.CallToolParams{
				Name:      "claim_task",
				Arguments: map[string]any{"board_id": boardID, "task_id": task.ID},
			})
			if err == nil && !res.IsError {
				claimMu.Lock()
				claimWins++
				claimMu.Unlock()
			}
			_, _ = s.CallTool(ctx, &mcp.CallToolParams{
				Name: "send_agent_message",
				Arguments: map[string]any{
					"board_id": boardID,
					"kind":     "progress",
					"body":     fmt.Sprintf("Laporan paralel dari agent %d", n+1),
				},
			})
		}(idx, sess)
	}
	wg.Wait()

	if claimWins != 1 {
		t.Fatalf("expected exactly 1 MCP agent to win Kanban claim, got %d", claimWins)
	}

	// Reconnect client #9 so its offline edit merges cleanly with all other 9 peers & 2 agents.
	c9, err := ygoclient.New(ygoclient.Options{
		URL:     wsBase,
		DocName: boardID + "?token=" + url.QueryEscape(tokens[9]),
		Doc:     docs[9],
	})
	if err != nil {
		t.Fatalf("client 9 reconnect new: %v", err)
	}
	if err := c9.Connect(ctx); err != nil {
		t.Fatalf("client 9 reconnect: %v", err)
	}
	clients[9] = c9

	// Expected items: 10 human notes + 1 kanban_sim + 2 agent progress cards = 13 items!
	const expectedMinItems = 13
	startConverge := time.Now()
	converged := false
	for time.Now().Before(startConverge.Add(5 * time.Second)) {
		serverDoc, err := app.Hub.ReadBoardDoc(ctx, boardID)
		if err != nil {
			time.Sleep(20 * time.Millisecond)
			continue
		}
		serverKeys := snapshotItemKeys(serverDoc)
		if len(serverKeys) < expectedMinItems {
			time.Sleep(20 * time.Millisecond)
			continue
		}
		serverSig := strings.Join(serverKeys, ",")
		allMatch := true
		for i := 0; i < 10; i++ {
			if strings.Join(snapshotItemKeys(docs[i]), ",") != serverSig {
				allMatch = false
				break
			}
		}
		if allMatch {
			converged = true
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if !converged {
		serverDoc, _ := app.Hub.ReadBoardDoc(ctx, boardID)
		t.Fatalf("10 clients + server did not converge; server has %d items (%v)", len(snapshotItemKeys(serverDoc)), snapshotItemKeys(serverDoc))
	}

	// Measure single-update propagation latency from client 0 to client 8 (< 500ms target).
	latStart := time.Now()
	txnLat := docs[0].WriteTxn()
	lm := ygo.MapIn(txnLat, "items").SetMap(txnLat, "latency-probe")
	lm.Set(txnLat, "id", "latency-probe")
	lm.Set(txnLat, "type", "note")
	txnLat.Commit()

	probeItems := ygo.NewMap(docs[8], "items")
	arrived := false
	for time.Since(latStart) < 500*time.Millisecond {
		rt := docs[8].ReadTxn()
		if probeItems.Get("latency-probe") != nil {
			rt.Close()
			arrived = true
			break
		}
		rt.Close()
		time.Sleep(5 * time.Millisecond)
	}
	if !arrived {
		t.Fatalf("sync propagation latency exceeded 500ms")
	}
}
