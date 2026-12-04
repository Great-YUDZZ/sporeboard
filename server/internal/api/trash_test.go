package api_test

import (
	"context"
	"net/http"
	"testing"
	"time"

	"github.com/Deln0r/ygo"
)

// TestSweepExpiredTrashPurgesBoardsPastRetention memastikan papan yang sudah
// lebih tua dari masa inap dihapus permanen (tombstone + 410 Gone), sementara
// papan yang masih di bawah ambang tetap utuh di sampah.
func TestSweepExpiredTrashPurgesBoardsPastRetention(t *testing.T) {
	app, ts := setupTestServer(t, ":memory:")

	resp, created := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Sampah",
		"username": "Yuda",
		"color":    "#26684E",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony status %d", resp.StatusCode)
	}
	token := created["token"].(string)
	colonyID := created["colony"].(map[string]any)["id"].(string)

	_, oldBoard := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/boards", token, map[string]string{
		"title": "Papan Kedaluwarsa",
	})
	oldBoardID := oldBoard["id"].(string)
	_, newBoard := doJSON(t, http.MethodPost, ts.URL+"/api/colonies/"+colonyID+"/boards", token, map[string]string{
		"title": "Papan Masih Baru",
	})
	newBoardID := newBoard["id"].(string)

	for _, id := range []string{oldBoardID, newBoardID} {
		r, _ := doJSON(t, http.MethodPost, ts.URL+"/api/boards/"+id+"/trash", token, nil)
		if r.StatusCode != http.StatusOK {
			t.Fatalf("trash board %s status %d", id, r.StatusCode)
		}
	}

	// Geser trashed_at papan pertama jauh ke belakang supaya melewati retensi.
	oldStamp := time.Now().Add(-40 * 24 * time.Hour).UnixMilli()
	if _, err := app.DB.ExecContext(context.Background(),
		`UPDATE boards SET trashed_at = ? WHERE id = ?`, oldStamp, oldBoardID); err != nil {
		t.Fatalf("mundurkan trashed_at: %v", err)
	}

	retention := 30 * 24 * time.Hour
	report, err := app.SweepExpiredTrash(context.Background(), retention)
	if err != nil {
		t.Fatalf("SweepExpiredTrash: %v", err)
	}
	if report.PurgedBoards != 1 {
		t.Fatalf("expected 1 board purged, got %d", report.PurgedBoards)
	}

	// Papan kedaluwarsa wajib menjawab 410 Gone, bukan 404, supaya klien offline
	// membersihkan cache IndexedDB-nya dan tidak membangkitkan papan zombie.
	r, _ := doJSON(t, http.MethodGet, ts.URL+"/api/boards/"+oldBoardID, token, nil)
	if r.StatusCode != http.StatusGone {
		t.Fatalf("expired board expected 410, got %d", r.StatusCode)
	}

	var status string
	if err := app.DB.QueryRowContext(context.Background(),
		`SELECT status FROM boards WHERE id = ?`, oldBoardID).Scan(&status); err != nil {
		t.Fatalf("cek status papan kedaluwarsa: %v", err)
	}
	if status != "deleted" {
		t.Fatalf("expected status 'deleted', got %q", status)
	}

	// Papan kedua belum kedaluwarsa: harus tetap berstatus trashed.
	if err := app.DB.QueryRowContext(context.Background(),
		`SELECT status FROM boards WHERE id = ?`, newBoardID).Scan(&status); err != nil {
		t.Fatalf("cek status papan muda: %v", err)
	}
	if status != "trashed" {
		t.Fatalf("expected young board to stay 'trashed', got %q", status)
	}
}

// TestSweepExpiredTrashHardDeletesExpiredItems memastikan item dan panah yang
// soft-delete-nya lebih tua dari retensi dibuang permanen dari Y.Doc, sementara
// item yang masih dalam masa inap dipertahankan. Entri lama tanpa field deletedAt
// tetap tersapu lewat fallback updatedAt.
func TestSweepExpiredTrashHardDeletesExpiredItems(t *testing.T) {
	app, ts := setupTestServer(t, ":memory:")

	resp, created := doJSON(t, http.MethodPost, ts.URL+"/api/colonies", "", map[string]string{
		"name":     "Koloni Hifa",
		"username": "Yuda",
		"color":    "#26684E",
	})
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create colony status %d", resp.StatusCode)
	}
	boardID := created["defaultBoardId"].(string)

	ctx := context.Background()
	ancient := time.Now().Add(-40 * 24 * time.Hour).UnixMilli()
	recent := time.Now().UnixMilli()

	// Seed tiga item: satu active, satu deletedAt kedaluwarsa, satu entri lama
	// tanpa deletedAt (fallback ke updatedAt yang kedaluwarsa).
	if _, err := app.Hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		edges := ygo.MapIn(txn, "edges")

		seed := func(id string, deleted bool, deletedAt any, updatedAt int64) {
			m := items.SetMap(txn, id)
			m.Set(txn, "id", id)
			m.Set(txn, "type", "note")
			m.Set(txn, "title", id)
			m.Set(txn, "deleted", deleted)
			if deletedAt != nil {
				m.Set(txn, "deletedAt", deletedAt)
			}
			m.Set(txn, "updatedAt", updatedAt)
			m.SetMap(txn, "votes")
		}
		seed("item-active", false, int64(0), recent)
		seed("item-expired", true, ancient, ancient)
		seed("item-legacy", true, nil, ancient)

		// Panah menggantung ke item-expired: ikut dibuang meski flag deleted-nya muda.
		e := edges.SetMap(txn, "edge-dangling")
		e.Set(txn, "id", "edge-dangling")
		e.Set(txn, "from", "item-active")
		e.Set(txn, "to", "item-expired")
		e.Set(txn, "deleted", true)
		e.Set(txn, "deletedAt", recent)
		e.Set(txn, "deletedWithItem", "item-expired")

		// Panah kedaluwarsa mandiri.
		e2 := edges.SetMap(txn, "edge-expired")
		e2.Set(txn, "id", "edge-expired")
		e2.Set(txn, "from", "item-expired")
		e2.Set(txn, "to", "item-legacy")
		e2.Set(txn, "deleted", true)
		e2.Set(txn, "deletedAt", ancient)
		e2.Set(txn, "deletedWithItem", "")

		// Panah aktif tidak boleh tersentuh.
		e3 := edges.SetMap(txn, "edge-live")
		e3.Set(txn, "id", "edge-live")
		e3.Set(txn, "from", "item-active")
		e3.Set(txn, "to", "item-active")
		e3.Set(txn, "deleted", false)
		e3.Set(txn, "deletedAt", int64(0))
		e3.Set(txn, "deletedWithItem", "")
		return nil
	}); err != nil {
		t.Fatalf("seed doc: %v", err)
	}

	report, err := app.SweepExpiredTrash(ctx, 30*24*time.Hour)
	if err != nil {
		t.Fatalf("SweepExpiredTrash: %v", err)
	}
	if report.PurgedItems != 2 {
		t.Fatalf("expected 2 items purged (expired + legacy fallback), got %d", report.PurgedItems)
	}
	if report.PurgedEdges != 2 {
		t.Fatalf("expected 2 edges purged (expired + dangling), got %d", report.PurgedEdges)
	}

	doc, err := app.Hub.ReadBoardDoc(ctx, boardID)
	if err != nil {
		t.Fatalf("ReadBoardDoc: %v", err)
	}
	items := ygo.NewMap(doc, "items")
	edges := ygo.NewMap(doc, "edges")
	rtxn := doc.ReadTxn()
	defer rtxn.Close()

	if items.Has("item-active") != true {
		t.Fatal("item aktif ikut terhapus")
	}
	if items.Has("item-expired") {
		t.Error("item-expired seharusnya dibuang permanen")
	}
	if items.Has("item-legacy") {
		t.Error("entri lama tanpa deletedAt seharusnya tersapu lewat fallback updatedAt")
	}
	if edges.Has("edge-live") != true {
		t.Fatal("panah aktif ikut terhapus")
	}
	if edges.Has("edge-expired") {
		t.Error("edge-expired seharusnya dibuang permanen")
	}
	if edges.Has("edge-dangling") {
		t.Error("panah yang menggantung ke item terhapus permanen seharusnya ikut dibuang")
	}
}