package backup_test

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"github.com/Deln0r/ygo"

	"github.com/Great-YUDZZ/sporeboard/server/internal/api"
	"github.com/Great-YUDZZ/sporeboard/server/internal/backup"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	"github.com/Great-YUDZZ/sporeboard/server/internal/db"
)

func TestBackupRestoreAndOrphanCleanup(t *testing.T) {
	ctx := context.Background()
	srcDataDir := t.TempDir()
	backupDir := filepath.Join(t.TempDir(), "snapshot-01")
	restoredDataDir := filepath.Join(t.TempDir(), "restored-instance")

	conn, err := db.Open(filepath.Join(srcDataDir, "sporeboard.sqlite"))
	if err != nil {
		t.Fatalf("db.Open src: %v", err)
	}
	cfg := config.ServerConfig{PublicURL: "http://localhost:8080", DataDir: srcDataDir, AccessMode: config.AccessModeLocal}
	app, err := api.NewApp(cfg, conn)
	if err != nil {
		t.Fatalf("NewApp src: %v", err)
	}
	ts := httptest.NewServer(app.Handler())

	// 1. Create colony, board content in Yjs, and upload 2 files (one referenced, one orphan).
	var buf bytes.Buffer
	_ = json.NewEncoder(&buf).Encode(map[string]string{
		"name":     "Koloni Backup",
		"username": "Yuda",
		"color":    "#26684E",
	})
	resp, err := http.Post(ts.URL+"/api/colonies", "application/json", &buf)
	if err != nil || resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony failed: %v", err)
	}
	var created map[string]any
	_ = json.NewDecoder(resp.Body).Decode(&created)
	resp.Body.Close()
	token := created["token"].(string)
	colonyID := created["colony"].(map[string]any)["id"].(string)
	boardID := created["defaultBoardId"].(string)

	uploadBlob := func(name string, content []byte) string {
		sum := sha256.Sum256(content)
		digest := hex.EncodeToString(sum[:])

		var initBuf bytes.Buffer
		_ = json.NewEncoder(&initBuf).Encode(map[string]any{
			"fileName": name,
			"fileSize": len(content),
			"mimeType": "application/octet-stream",
			"sha256":   digest,
		})
		reqInit, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/boards/"+boardID+"/uploads", &initBuf)
		reqInit.Header.Set("Authorization", "Bearer "+token)
		reqInit.Header.Set("Content-Type", "application/json")
		rInit, err := http.DefaultClient.Do(reqInit)
		if err != nil || rInit.StatusCode != http.StatusCreated {
			t.Fatalf("init upload %s failed", name)
		}
		var initOut map[string]any
		_ = json.NewDecoder(rInit.Body).Decode(&initOut)
		rInit.Body.Close()
		uid := initOut["uploadId"].(string)

		reqChunk, _ := http.NewRequest(http.MethodPut, ts.URL+"/api/uploads/"+uid+"/chunks/0", bytes.NewReader(content))
		reqChunk.Header.Set("Authorization", "Bearer "+token)
		rChunk, _ := http.DefaultClient.Do(reqChunk)
		rChunk.Body.Close()

		reqDone, _ := http.NewRequest(http.MethodPost, ts.URL+"/api/uploads/"+uid+"/complete", nil)
		reqDone.Header.Set("Authorization", "Bearer "+token)
		rDone, _ := http.DefaultClient.Do(reqDone)
		rDone.Body.Close()
		return digest
	}

	usedPayload := []byte("spora-file-aktif-terpakai-di-kanvas")
	usedHash := uploadBlob("aktif.bin", usedPayload)
	orphanHash := uploadBlob("yatim.bin", []byte("file-tidak-terpakai-30-hari"))

	// Reference only usedHash inside the board's Yjs document.
	_, err = app.Hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		m := items.SetMap(txn, "media-1")
		m.Set(txn, "id", "media-1")
		m.Set(txn, "type", "file")
		m.Set(txn, "fileHash", usedHash)
		m.Set(txn, "fileName", "aktif.bin")
		txt := m.SetText(txn, "text")
		return txt.Insert(txn, 0, "Data utuh setelah pemulihan")
	})
	if err != nil {
		t.Fatalf("MutateBoard: %v", err)
	}
	_ = app.Hub.FlushBoard(ctx, boardID)

	// 2. Run online VACUUM INTO backup while source server is still running!
	manifest, err := backup.CreateBackup(ctx, conn, app.FileStore, backupDir)
	if err != nil {
		t.Fatalf("CreateBackup: %v", err)
	}
	if len(manifest.Blobs) != 2 {
		t.Fatalf("expected 2 blobs in backup manifest, got %d", len(manifest.Blobs))
	}

	// Shut down source instance completely.
	ts.Close()
	_ = app.Close(ctx)
	_ = conn.Close()

	// 3. Restore backup into a completely empty directory and boot a brand-new server instance.
	if _, err := backup.RestoreBackup(ctx, backupDir, restoredDataDir); err != nil {
		t.Fatalf("RestoreBackup: %v", err)
	}

	conn2, err := db.Open(filepath.Join(restoredDataDir, "sporeboard.sqlite"))
	if err != nil {
		t.Fatalf("db.Open restored: %v", err)
	}
	defer conn2.Close()

	cfg2 := config.ServerConfig{PublicURL: "http://localhost:8080", DataDir: restoredDataDir, AccessMode: config.AccessModeLocal}
	app2, err := api.NewApp(cfg2, conn2)
	if err != nil {
		t.Fatalf("NewApp restored: %v", err)
	}
	defer app2.Close(ctx)
	ts2 := httptest.NewServer(app2.Handler())
	defer ts2.Close()

	// Verify colony survived restore.
	reqCol, _ := http.NewRequest(http.MethodGet, ts2.URL+"/api/colonies/"+colonyID, nil)
	reqCol.Header.Set("Authorization", "Bearer "+token)
	rCol, err := http.DefaultClient.Do(reqCol)
	if err != nil || rCol.StatusCode != http.StatusOK {
		t.Fatalf("restored colony lookup failed: %v", err)
	}
	rCol.Body.Close()

	// Verify Yjs board state survived 100% intact.
	restoredDoc, err := app2.Hub.ReadBoardDoc(ctx, boardID)
	if err != nil {
		t.Fatalf("ReadBoardDoc restored: %v", err)
	}
	items := ygo.NewMap(restoredDoc, "items")
	rtxn := restoredDoc.ReadTxn()
	gotMedia, ok := items.Get("media-1").(*ygo.Map)
	if !ok || gotMedia.Get("fileHash") != usedHash {
		rtxn.Close()
		t.Fatalf("expected restored media-1 with hash %s", usedHash)
	}
	rtxn.Close()

	// Verify binary file download survived byte-for-byte.
	reqFile, _ := http.NewRequest(http.MethodGet, ts2.URL+"/api/files/"+usedHash, nil)
	reqFile.Header.Set("Authorization", "Bearer "+token)
	rFile, err := http.DefaultClient.Do(reqFile)
	if err != nil || rFile.StatusCode != http.StatusOK {
		t.Fatalf("download restored file failed: %v", err)
	}
	gotBytes, _ := io.ReadAll(rFile.Body)
	rFile.Body.Close()
	if !bytes.Equal(gotBytes, usedPayload) {
		t.Fatalf("restored file bytes mismatch")
	}

	// 4. Verify 30-day orphan cleanup marks orphanHash first, then deletes only once past retention window.
	rep1, err := backup.CleanupOrphanFiles(ctx, conn2, app2.FileStore, app2.Hub, 30*24*time.Hour)
	if err != nil {
		t.Fatalf("CleanupOrphanFiles pass 1: %v", err)
	}
	if rep1.MarkedOrphan != 1 || rep1.DeletedFiles != 0 {
		t.Fatalf("expected 1 marked orphan & 0 deleted on pass 1, got %+v", rep1)
	}

	// Age unreferenced_since back 31 days and re-run cleanup.
	oldStamp := time.Now().Add(-31 * 24 * time.Hour).UnixMilli()
	_, _ = conn2.ExecContext(ctx, `UPDATE uploaded_files SET unreferenced_since = ? WHERE sha256 = ?`, oldStamp, orphanHash)

	rep2, err := backup.CleanupOrphanFiles(ctx, conn2, app2.FileStore, app2.Hub, 30*24*time.Hour)
	if err != nil {
		t.Fatalf("CleanupOrphanFiles pass 2: %v", err)
	}
	if rep2.DeletedFiles != 1 {
		t.Fatalf("expected 1 deleted orphan file on pass 2, got %+v", rep2)
	}
	if _, exists, _ := app2.FileStore.Stat(usedHash); !exists {
		t.Fatalf("referenced file %s must NOT be deleted", usedHash)
	}
	if _, exists, _ := app2.FileStore.Stat(orphanHash); exists {
		t.Fatalf("aged orphan file %s should have been deleted", orphanHash)
	}
}
