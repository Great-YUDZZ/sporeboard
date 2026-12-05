package sync_test

import (
	"context"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/Deln0r/ygo"
	ygoclient "github.com/Deln0r/ygo/client"
	_ "modernc.org/sqlite"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	boardsync "github.com/Great-YUDZZ/sporeboard/server/internal/sync"
)

func openTestSQLite(t *testing.T) *sql.DB {
	t.Helper()
	db, err := sql.Open("sqlite", ":memory:?_pragma=busy_timeout(5000)&_pragma=foreign_keys(ON)")
	if err != nil {
		t.Fatalf("open sqlite: %v", err)
	}
	db.SetMaxOpenConns(1)
	t.Cleanup(func() { _ = db.Close() })
	return db
}

func TestOfflineConvergenceAndSchemaVersion(t *testing.T) {
	ctx := context.Background()
	db := openTestSQLite(t)
	store, err := boardsync.NewSQLiteStore(db, false)
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	hub := boardsync.NewHub(boardsync.HubOptions{Store: store})
	t.Cleanup(func() { _ = hub.Close(ctx) })

	// Verify initial schemaVersion = 1 is seeded on first load.
	doc, err := hub.ReadBoardDoc(ctx, "board-schema")
	if err != nil {
		t.Fatalf("ReadBoardDoc: %v", err)
	}
	meta := ygo.NewMap(doc, "meta")
	rawVer := meta.Get("schemaVersion")
	switch v := rawVer.(type) {
	case int64:
		if int(v) != config.DocSchemaVersion {
			t.Fatalf("expected schemaVersion %d, got %d", config.DocSchemaVersion, v)
		}
	case float64:
		if int(v) != config.DocSchemaVersion {
			t.Fatalf("expected schemaVersion %d, got %v", config.DocSchemaVersion, v)
		}
	default:
		t.Fatalf("unexpected schemaVersion type %T (%v)", rawVer, rawVer)
	}

	// Simulate 2 offline peers editing the same note Y.Text concurrently.
	base := ygo.NewDoc()
	baseItems := ygo.NewMap(base, "items")
	txn := base.WriteTxn()
	noteMap := baseItems.SetMap(txn, "note-1")
	noteMap.Set(txn, "type", "note")
	noteText := noteMap.SetText(txn, "text")
	_ = noteText.Insert(txn, 0, "Ide awal: ")
	txn.Commit()
	seed := ygo.EncodeStateAsUpdate(base)

	peerA := ygo.NewDoc()
	peerB := ygo.NewDoc()
	if err := ygo.ApplyUpdate(peerA, seed); err != nil {
		t.Fatalf("apply seed peerA: %v", err)
	}
	if err := ygo.ApplyUpdate(peerB, seed); err != nil {
		t.Fatalf("apply seed peerB: %v", err)
	}

	// Peer A edits while offline.
	txnA := peerA.WriteTxn()
	itemA := ygo.MapIn(txnA, "items").Get("note-1").(*ygo.Map)
	textA := itemA.Get("text").(*ygo.Text)
	_ = textA.Insert(txnA, textA.Length(), "dari A. ")
	txnA.Commit()

	// Peer B edits while offline.
	txnB := peerB.WriteTxn()
	itemB := ygo.MapIn(txnB, "items").Get("note-1").(*ygo.Map)
	textB := itemB.Get("text").(*ygo.Text)
	_ = textB.Insert(txnB, textB.Length(), "dari B.")
	txnB.Commit()

	// Exchange updates through server hub.
	if err := hub.ApplyBoardUpdate(ctx, "board-offline", ygo.EncodeStateAsUpdate(peerA)); err != nil {
		t.Fatalf("ApplyBoardUpdate A: %v", err)
	}
	if err := hub.ApplyBoardUpdate(ctx, "board-offline", ygo.EncodeStateAsUpdate(peerB)); err != nil {
		t.Fatalf("ApplyBoardUpdate B: %v", err)
	}

	merged, err := hub.ReadBoardDoc(ctx, "board-offline")
	if err != nil {
		t.Fatalf("ReadBoardDoc merged: %v", err)
	}
	mergedItem := ygo.NewMap(merged, "items").Get("note-1").(*ygo.Map)
	got := mergedItem.Get("text").(*ygo.Text).String()
	if !strings.Contains(got, "Ide awal: ") || !strings.Contains(got, "dari A. ") || !strings.Contains(got, "dari B.") {
		t.Fatalf("expected merged text to preserve both offline edits, got %q", got)
	}
}

func TestCompactionAfterThousandUpdates(t *testing.T) {
	ctx := context.Background()
	db := openTestSQLite(t)
	store, err := boardsync.NewSQLiteStore(db, false)
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}

	d := ygo.NewDoc()
	txt := ygo.NewText(d, "bench")
	for i := 0; i < 1050; i++ {
		before := ygo.EncodeStateVector(d)
		txn := d.WriteTxn()
		_ = txt.Insert(txn, txt.Length(), "x")
		txn.Commit()
		diff, err := ygo.EncodeDiff(d, before)
		if err != nil {
			t.Fatalf("EncodeDiff: %v", err)
		}
		if err := store.StoreUpdate(ctx, "board-compact", diff); err != nil {
			t.Fatalf("StoreUpdate #%d: %v", i, err)
		}
	}

	beforeCount, err := store.UpdateRowCount(ctx, "board-compact")
	if err != nil {
		t.Fatalf("UpdateRowCount before: %v", err)
	}
	if beforeCount != 1050 {
		t.Fatalf("expected 1050 rows before compaction, got %d", beforeCount)
	}

	if err := store.Flush(ctx, "board-compact"); err != nil {
		t.Fatalf("Flush: %v", err)
	}

	afterCount, err := store.UpdateRowCount(ctx, "board-compact")
	if err != nil {
		t.Fatalf("UpdateRowCount after: %v", err)
	}
	if afterCount != 1 {
		t.Fatalf("expected 1 compacted snapshot row after Flush, got %d", afterCount)
	}

	updates, err := store.GetUpdates(ctx, "board-compact")
	if err != nil {
		t.Fatalf("GetUpdates: %v", err)
	}
	restored := ygo.NewDoc()
	for _, u := range updates {
		if err := ygo.ApplyUpdate(restored, u); err != nil {
			t.Fatalf("ApplyUpdate restored: %v", err)
		}
	}
	if got := ygo.NewText(restored, "bench").Length(); got != 1050 {
		t.Fatalf("expected 1050 chars after compaction, got %d", got)
	}
}

func TestRealtimeWebSocketSyncLatencyAndAgentAwareness(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	db := openTestSQLite(t)
	store, err := boardsync.NewSQLiteStore(db, false)
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	hub := boardsync.NewHub(boardsync.HubOptions{
		Store: store,
		AuthorizeBoard: func(r *http.Request, boardID string) (boardsync.WSIdentity, int, error) {
			return boardsync.WSIdentity{
				UserID:   "user-1",
				ColonyID: "col-1",
				Username: "Yuda",
				Color:    "#26684E",
			}, http.StatusOK, nil
		},
	})
	t.Cleanup(func() { _ = hub.Close(context.Background()) })

	mux := http.NewServeMux()
	mux.HandleFunc("/ws/boards/", hub.ServeWS)
	ts := httptest.NewServer(mux)
	defer ts.Close()

	wsBaseURL := "ws" + strings.TrimPrefix(ts.URL, "http") + "/ws/boards"

	docA := ygo.NewDoc()
	clientA, err := ygoclient.New(ygoclient.Options{URL: wsBaseURL, DocName: "board-rt", Doc: docA})
	if err != nil {
		t.Fatalf("clientA New: %v", err)
	}
	defer clientA.Close()
	if err := clientA.Connect(ctx); err != nil {
		t.Fatalf("clientA Connect: %v", err)
	}

	docB := ygo.NewDoc()
	clientB, err := ygoclient.New(ygoclient.Options{URL: wsBaseURL, DocName: "board-rt", Doc: docB})
	if err != nil {
		t.Fatalf("clientB New: %v", err)
	}
	defer clientB.Close()
	if err := clientB.Connect(ctx); err != nil {
		t.Fatalf("clientB Connect: %v", err)
	}

	// Wait for initial sync.
	waitUntil(t, 2*time.Second, func() bool {
		return clientA.Synced() && clientB.Synced()
	})

	// Test latency of server-side mutation arriving at both WebSocket clients (< 500ms).
	itemsA := ygo.NewMap(docA, "items")
	itemsB := ygo.NewMap(docB, "items")

	start := time.Now()
	_, err = hub.MutateBoard(ctx, "board-rt", func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		n := items.SetMap(txn, "agent-note-1")
		n.Set(txn, "type", "note")
		n.Set(txn, "title", "Catatan dari Server")
		n.Set(txn, "isAgent", true)
		txt := n.SetText(txn, "text")
		return txt.Insert(txn, 0, "Sinkronisasi realtime berjalan.")
	})
	if err != nil {
		t.Fatalf("MutateBoard: %v", err)
	}

	waitUntil(t, 500*time.Millisecond, func() bool {
		var okA, okB bool
		rA := docA.ReadTxn()
		if v := itemsA.Get("agent-note-1"); v != nil {
			okA = true
		}
		rA.Close()
		rB := docB.ReadTxn()
		if v := itemsB.Get("agent-note-1"); v != nil {
			okB = true
		}
		rB.Close()
		return okA && okB
	})
	elapsed := time.Since(start)
	if elapsed >= 500*time.Millisecond {
		t.Fatalf("sync latency exceeded 500ms: %v", elapsed)
	}

	// Test human editingItemId detection through AwarenessTapBackplane.
	itemID := "agent-note-1"
	humanPresence, _ := json.Marshal(boardsync.PresenceState{
		User: boardsync.PresenceUser{
			UserID: "user-1",
			Name:   "Yuda",
			Color:  "#26684E",
		},
		Cursor:        &boardsync.PresenceCursor{X: 120, Y: 240},
		EditingItemID: &itemID,
	})
	clientA.SetAwarenessState(humanPresence)

	waitUntil(t, 1*time.Second, func() bool {
		return hub.Awareness().IsItemBeingEditedByHuman("board-rt", itemID)
	})

	// Test server-side AI agent cursor injection arriving at clientB Awareness.
	err = hub.Awareness().BroadcastAgentCursor("board-rt", boardsync.PresenceState{
		User: boardsync.PresenceUser{
			UserID:    "agent-Yudzz",
			Name:      "Agent-Yudzz",
			Color:     "#1D4ED8",
			IsAgent:   true,
			OwnerName: "Yuda",
		},
		Cursor: &boardsync.PresenceCursor{X: 300, Y: 180},
	})
	if err != nil {
		t.Fatalf("BroadcastAgentCursor: %v", err)
	}

	waitUntil(t, 1*time.Second, func() bool {
		for _, raw := range clientB.Awareness().States() {
			var st boardsync.PresenceState
			if json.Unmarshal(raw, &st) == nil && st.User.IsAgent && st.User.UserID == "agent-Yudzz" {
				return true
			}
		}
		return false
	})
}

func TestCrossLanguageYjsWireCompatibility(t *testing.T) {
	nodeBin, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed; skipping JS yjs cross-language check")
	}
	repoRoot, err := filepath.Abs(filepath.Join("..", "..", ".."))
	if err != nil {
		t.Fatalf("resolve repo root: %v", err)
	}

	// Step 1: Produce a real Yjs V1 update from JavaScript yjs@13.6.x.
	jsProduce := `
import * as Y from "yjs";
const doc = new Y.Doc();
doc.transact(() => {
  doc.getMap("meta").set("schemaVersion", 1);
  const item = new Y.Map();
  item.set("id", "n-js");
  item.set("type", "note");
  const txt = new Y.Text();
  txt.insert(0, "Halo dari JS Yjs");
  item.set("text", txt);
  doc.getMap("items").set("n-js", item);
});
process.stdout.write(Buffer.from(Y.encodeStateAsUpdate(doc)).toString("base64"));
`
	cmd := exec.Command(nodeBin, "--input-type=module", "-e", jsProduce)
	cmd.Dir = repoRoot
	out, err := cmd.Output()
	if err != nil {
		t.Fatalf("node produce yjs update: %v", err)
	}
	jsUpdate, err := base64.StdEncoding.DecodeString(strings.TrimSpace(string(out)))
	if err != nil {
		t.Fatalf("decode base64 from node: %v", err)
	}

	// Step 2: Apply JS update in Go ygo, verify content, and append Go edit.
	goDoc := ygo.NewDoc()
	if err := ygo.ApplyUpdate(goDoc, jsUpdate); err != nil {
		t.Fatalf("ygo ApplyUpdate from JS: %v", err)
	}
	items := ygo.NewMap(goDoc, "items")
	noteMap, ok := items.Get("n-js").(*ygo.Map)
	if !ok {
		t.Fatalf("expected nested *ygo.Map for n-js")
	}
	txt, ok := noteMap.Get("text").(*ygo.Text)
	if !ok {
		t.Fatalf("expected nested *ygo.Text for text")
	}
	if txt.String() != "Halo dari JS Yjs" {
		t.Fatalf("unexpected text decoded from JS: %q", txt.String())
	}

	txn := goDoc.WriteTxn()
	if err := txt.Insert(txn, txt.Length(), " + Go ygo!"); err != nil {
		t.Fatalf("ygo Text.Insert: %v", err)
	}
	txn.Commit()

	goMergedB64 := base64.StdEncoding.EncodeToString(ygo.EncodeStateAsUpdate(goDoc))

	// Step 3: Decode Go ygo update back in JavaScript yjs@13.6.x.
	jsVerify := `
import * as Y from "yjs";
const doc = new Y.Doc();
const buf = Buffer.from(process.argv[1], "base64");
Y.applyUpdate(doc, new Uint8Array(buf));
const text = doc.getMap("items").get("n-js").get("text").toString();
process.stdout.write(text);
`
	cmd2 := exec.Command(nodeBin, "--input-type=module", "-e", jsVerify, goMergedB64)
	cmd2.Dir = repoRoot
	out2, err := cmd2.Output()
	if err != nil {
		t.Fatalf("node verify go update: %v", err)
	}
	if string(out2) != "Halo dari JS Yjs + Go ygo!" {
		t.Fatalf("cross-language mismatch: got %q", string(out2))
	}
}

func waitUntil(t *testing.T, timeout time.Duration, cond func() bool) {
	t.Helper()
	deadline := time.Now().Add(timeout)
	for time.Now().Before(deadline) {
		if cond() {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatalf("condition not satisfied within %v", timeout)
}
