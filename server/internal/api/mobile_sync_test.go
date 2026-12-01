package api_test

import (
	"bytes"
	"io"
	"net/http"
	"testing"

	"github.com/Deln0r/ygo"

	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
)

func TestMobileSyncOutboxAndInboxWith8MBLimit(t *testing.T) {
	_, ts := setupTestServer(t, ":memory:")

	resp, created := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Mobile",
		"username": "Yuda",
		"color":    "#26684E",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony status %d", resp.StatusCode)
	}
	token := created["token"].(string)
	boardID := created["defaultBoardId"].(string)

	// Payload > 8 MB MUST be rejected with 413 Payload Too Large.
	oversized := make([]byte, config.MaxAndroidSyncBytes+64)
	reqBig, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/sync/"+boardID+"/outbox", bytes.NewReader(oversized))
	reqBig.Header.Set("Authorization", "Bearer "+token)
	respBig, err := http.DefaultClient.Do(reqBig)
	if err != nil {
		t.Fatalf("post oversized outbox: %v", err)
	}
	respBig.Body.Close()
	if respBig.StatusCode != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413 for >8MB outbox payload, got %d", respBig.StatusCode)
	}

	// Build a valid offline Yjs update on Android peer and push via /outbox.
	mobileDoc := ygo.NewDoc()
	items := ygo.NewMap(mobileDoc, "items")
	txn := mobileDoc.WriteTxn()
	n := items.SetMap(txn, "mobile-note-1")
	n.Set(txn, "id", "mobile-note-1")
	n.Set(txn, "type", "note")
	n.Set(txn, "title", "Catatan Offline Android")
	txt := n.SetText(txn, "text")
	_ = txt.Insert(txn, 0, "Terkirim lewat WorkManager.")
	txn.Commit()
	updateBytes := ygo.EncodeStateAsUpdate(mobileDoc)

	reqPush, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/sync/"+boardID+"/outbox", bytes.NewReader(updateBytes))
	reqPush.Header.Set("Authorization", "Bearer "+token)
	respPush, err := http.DefaultClient.Do(reqPush)
	if err != nil {
		t.Fatalf("post outbox: %v", err)
	}
	respPush.Body.Close()
	if respPush.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 for valid outbox push, got %d", respPush.StatusCode)
	}

	// Pull inbox from another peer and verify the note arrived intact.
	reqPull, _ := http.NewRequest(http.MethodGet, ts.URL+"/api/sync/"+boardID+"/inbox", nil)
	reqPull.Header.Set("Authorization", "Bearer "+token)
	respPull, err := http.DefaultClient.Do(reqPull)
	if err != nil {
		t.Fatalf("get inbox: %v", err)
	}
	inboxBytes, _ := io.ReadAll(respPull.Body)
	respPull.Body.Close()
	if respPull.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 for inbox pull, got %d", respPull.StatusCode)
	}

	peerDoc := ygo.NewDoc()
	if err := ygo.ApplyUpdate(peerDoc, inboxBytes); err != nil {
		t.Fatalf("apply inbox bytes: %v", err)
	}
	peerItems := ygo.NewMap(peerDoc, "items")
	noteMap, ok := peerItems.Get("mobile-note-1").(*ygo.Map)
	if !ok {
		t.Fatalf("expected mobile-note-1 in pulled inbox doc")
	}
	if noteMap.Get("text").(*ygo.Text).String() != "Terkirim lewat WorkManager." {
		t.Fatalf("unexpected note text in pulled inbox: %q", noteMap.Get("text").(*ygo.Text).String())
	}
}
