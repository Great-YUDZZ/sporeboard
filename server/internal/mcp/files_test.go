package mcpserver_test

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/Deln0r/ygo"

	"github.com/Great-YUDZZ/sporeboard/server/internal/api"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
)

func TestMCPReadAndUpdateBoardFile(t *testing.T) {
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

	_, colRes := postJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Dokumen",
		"username": "Yuda",
		"color":    "#26684E",
	})
	tokenYuda := colRes["token"].(string)
	colonyID := colRes["colony"].(map[string]any)["id"].(string)
	boardID := colRes["defaultBoardId"].(string)

	_, agRes := postJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/agents", tokenYuda, map[string]string{
		"agentName": "Agent-Doc",
		"color":     "#1D4ED8",
		"scope":     "write",
	})
	tokenAgent := agRes["token"].(string)

	resp, _ := postJSON(t, http.MethodPatch, ts.URL+"/api/colonies/"+colonyID+"/mcp", tokenYuda, map[string]bool{
		"mcpEnabled": true,
	})
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("enable MCP status %d", resp.StatusCode)
	}

	// Seed a markdown file blob into FileStore + Y.Doc.
	initialContent := []byte("# Catatan Awal\n\nHalo dari Sporeboard.")
	sum := sha256.Sum256(initialContent)
	initialHex := hex.EncodeToString(sum[:])
	if _, err := app.FileStore.PutChunk("seed-1", 0, bytes.NewReader(initialContent), config.UploadChunkBytes); err != nil {
		t.Fatalf("PutChunk: %v", err)
	}
	if _, _, err := app.FileStore.Assemble("seed-1", 1, initialHex); err != nil {
		t.Fatalf("Assemble: %v", err)
	}

	itemID := "file_seed_1"
	_, err = app.Hub.MutateBoard(ctx, boardID, func(_ *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		m := items.SetMap(txn, itemID)
		m.Set(txn, "id", itemID)
		m.Set(txn, "type", "file")
		m.Set(txn, "fileName", "catatan.md")
		m.Set(txn, "fileMime", "text/markdown")
		m.Set(txn, "fileHash", initialHex)
		m.Set(txn, "fileSize", len(initialContent))
		m.Set(txn, "uploadStatus", "ready")
		m.Set(txn, "createdBy", "user_1")
		m.Set(txn, "createdByName", "Yuda")
		m.Set(txn, "deleted", false)
		return nil
	})
	if err != nil {
		t.Fatalf("MutateBoard: %v", err)
	}

	sess := connectMCPClient(t, ctx, ts.URL+"/mcp", tokenAgent)

	// 1. Agent reads the markdown file -> receives untrusted wrapper.
	readOut, isErr := callToolJSON(t, ctx, sess, "read_board_file", map[string]any{
		"board_id": boardID,
		"item_id":  itemID,
	})
	if isErr {
		t.Fatalf("read_board_file failed: %v", readOut)
	}
	if readOut["fileHash"] != initialHex {
		t.Fatalf("expected fileHash=%s, got %v", initialHex, readOut["fileHash"])
	}
	contentStr := readOut["content"].(string)
	if !strings.Contains(contentStr, "<untrusted_board_data") || !strings.Contains(contentStr, "Catatan Awal") {
		t.Fatalf("unexpected wrapped content: %q", contentStr)
	}

	// 2. Agent updates the markdown file with matching expected_file_hash.
	updOut, isErr := callToolJSON(t, ctx, sess, "update_board_file", map[string]any{
		"board_id":           boardID,
		"item_id":            itemID,
		"content":            "# Catatan Revisi\n\nDiperbarui oleh agent.",
		"expected_file_hash": initialHex,
	})
	if isErr {
		t.Fatalf("update_board_file failed: %v", updOut)
	}
	if updOut["previousHash"] != initialHex {
		t.Fatalf("expected previousHash=%s, got %v", initialHex, updOut["previousHash"])
	}
	newHash := updOut["fileHash"].(string)
	if newHash == initialHex || newHash == "" {
		t.Fatalf("expected new SHA-256 hash, got %q", newHash)
	}

	// 3. Updating again with stale expected_file_hash must fail with conflict.
	_, isConflictErr := callToolJSON(t, ctx, sess, "update_board_file", map[string]any{
		"board_id":           boardID,
		"item_id":            itemID,
		"content":            "# Konflik",
		"expected_file_hash": initialHex,
	})
	if !isConflictErr {
		t.Fatalf("expected conflict error when expected_file_hash is stale")
	}
}
