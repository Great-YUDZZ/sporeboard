package api

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log"
	"time"

	"github.com/Deln0r/ygo"
)

// TrashReport merangkum hasil satu kali sapuan tempat sampah.
type TrashReport struct {
	PurgedBoards int `json:"purgedBoards"`
	PurgedItems  int `json:"purgedItems"`
	PurgedEdges  int `json:"purgedEdges"`
}

// SweepExpiredTrash menghapus permanen semua data yang sudah melewati masa inap
// retensi di tempat sampah. Dua lapis disapu sekaligus:
//
//   - Lapis papan: baris boards dengan status 'trashed' dan trashed_at lebih tua
//     dari cutoff di-purge penuh lewat jalur yang sama dengan penghapusan manual
//     (tombstone + CloseBoard + ClearDocument), sehingga klien offline menjawab
//     410 Gone dan tidak membangkitkan papan zombie dari cache IndexedDB.
//   - Lapis item dan panah: entri Y.Doc yang ber-flag deleted dengan waktu hapus
//     lebih tua dari cutoff dibuang permanen dari dokumen lewat Hub.MutateBoard,
//     lalu diff-nya direplikasi ke semua peer yang tersambung.
//
// Auto-purge papan atas nama sistem sengaja melewati kunci creator-only pada
// handleDeleteBoardPermanent: retensi 30 hari adalah kebijakan eksplisit produk,
// bukan tindakan satu pengguna. Otoritas kedaluwarsa tetap di server SQLite dan
// Y.Doc, tidak pernah di klien, sesuai aturan AGENTS.md.
func (a *App) SweepExpiredTrash(ctx context.Context, retention time.Duration) (TrashReport, error) {
	if a == nil || a.DB == nil {
		return TrashReport{}, errors.New("trash: aplikasi belum siap")
	}
	if retention < 0 {
		retention = 0
	}
	cutoff := time.Now().Add(-retention).UnixMilli()

	report := TrashReport{}

	// Pass A: papan kedaluwarsa di sampah.
	boards, err := a.DB.QueryContext(ctx,
		`SELECT id, colony_id FROM boards
		 WHERE status = 'trashed' AND trashed_at IS NOT NULL AND trashed_at < ?`,
		cutoff,
	)
	if err != nil {
		return report, fmt.Errorf("trash: daftar papan kedaluwarsa: %w", err)
	}
	type deadBoard struct{ id, colonyID string }
	var expired []deadBoard
	for boards.Next() {
		var b deadBoard
		if err := boards.Scan(&b.id, &b.colonyID); err != nil {
			_ = boards.Close()
			return report, fmt.Errorf("trash: baca papan kedaluwarsa: %w", err)
		}
		expired = append(expired, b)
	}
	if err := boards.Err(); err != nil {
		_ = boards.Close()
		return report, fmt.Errorf("trash: iterasi papan kedaluwarsa: %w", err)
	}
	_ = boards.Close()

	for _, b := range expired {
		if ctx.Err() != nil {
			return report, ctx.Err()
		}
		if _, err := a.purgeBoardPermanent(ctx, b.id, b.colonyID); err != nil {
			log.Printf("trash: gagal purge permanen papan %s: %v", b.id, err)
			continue
		}
		report.PurgedBoards++
	}

	// Pass B: item dan panah kedaluwarsa di dalam papan aktif.
	live, err := a.DB.QueryContext(ctx, `SELECT id FROM boards WHERE status = 'active'`)
	if err != nil {
		return report, fmt.Errorf("trash: daftar papan aktif: %w", err)
	}
	var liveIDs []string
	for live.Next() {
		var id string
		if err := live.Scan(&id); err != nil {
			_ = live.Close()
			return report, fmt.Errorf("trash: baca papan aktif: %w", err)
		}
		liveIDs = append(liveIDs, id)
	}
	if err := live.Err(); err != nil {
		_ = live.Close()
		return report, fmt.Errorf("trash: iterasi papan aktif: %w", err)
	}
	_ = live.Close()

	for _, id := range liveIDs {
		if ctx.Err() != nil {
			return report, ctx.Err()
		}
		items, edges, err := a.sweepBoardItems(ctx, id, cutoff)
		if err != nil {
			log.Printf("trash: gagal sapu item papan %s: %v", id, err)
			continue
		}
		report.PurgedItems += items
		report.PurgedEdges += edges
	}

	if report.PurgedBoards > 0 || report.PurgedItems > 0 || report.PurgedEdges > 0 {
		log.Printf("trash: sapu selesai (papan=%d, item=%d, panah=%d)",
			report.PurgedBoards, report.PurgedItems, report.PurgedEdges)
	}
	return report, nil
}

// sweepBoardItems membuang item dan panah yang sudah kedaluwarsa dari satu papan.
// Mengembalikan jumlah item dan panah yang dihapus. Panah hasil cascade soft-delete
// (deletedWithItem menunjuk item) ikut dihitung sebagai panah, bukan item.
func (a *App) sweepBoardItems(ctx context.Context, boardID string, cutoff int64) (int, int, error) {
	var purgedItems, purgedEdges int
	_, err := a.Hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		edges := ygo.MapIn(txn, "edges")

		var deadItems []string
		items.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := m.Get("deleted").(bool); !del {
				return true
			}
			if deleteTime(m) < cutoff {
				deadItems = append(deadItems, key)
			}
			return true
		})

		var deadEdges []string
		edges.Range(func(key string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if del, _ := m.Get("deleted").(bool); !del {
				return true
			}
			if deleteTime(m) < cutoff {
				deadEdges = append(deadEdges, key)
			}
			return true
		})

		// Buang panah yang ujung-ujungnya menunjuk item yang ikut dihapus permanen,
		// agar tidak ada panah menggantung di kanvas.
		if len(deadItems) > 0 {
			gone := make(map[string]bool, len(deadItems))
			for _, id := range deadItems {
				gone[id] = true
			}
			edges.Range(func(key string, val any) bool {
				m, ok := val.(*ygo.Map)
				if !ok {
					return true
				}
				from, _ := m.Get("from").(string)
				to, _ := m.Get("to").(string)
				if gone[from] || gone[to] {
					for _, existing := range deadEdges {
						if existing == key {
							return true
						}
					}
					deadEdges = append(deadEdges, key)
				}
				return true
			})
		}

		for _, key := range deadEdges {
			edges.Delete(txn, key)
		}
		for _, key := range deadItems {
			items.Delete(txn, key)
		}
		purgedItems = len(deadItems)
		purgedEdges = len(deadEdges)
		return nil
	})
	if err != nil {
		return 0, 0, err
	}
	return purgedItems, purgedEdges, nil
}

// deleteTime menentukan waktu soft-delete sebuah entri Y.Map. Field deletedAt
// diperkenalkan bersamaan fitur retensi sampah; entri lama yang dihapus sebelum
// field itu ada hanya menyimpan updatedAt, sehingga dipakai sebagai fallback.
func deleteTime(m *ygo.Map) int64 {
	if v := toEpochMs(m.Get("deletedAt")); v > 0 {
		return v
	}
	return toEpochMs(m.Get("updatedAt"))
}

// toEpochMs mengonversi nilai numerik apa pun dari Y.Map (float64, int, int64)
// menjadi epoch milidetik. Nilai non-angka atau negatif menghasilkan 0.
func toEpochMs(raw any) int64 {
	switch n := raw.(type) {
	case float64:
		if n < 0 {
			return 0
		}
		return int64(n)
	case float32:
		if n < 0 {
			return 0
		}
		return int64(n)
	case int:
		if n < 0 {
			return 0
		}
		return int64(n)
	case int64:
		if n < 0 {
			return 0
		}
		return n
	case sql.NullInt64:
		if n.Valid && n.Int64 > 0 {
			return n.Int64
		}
	}
	return 0
}

// StartTrashSweeper menjalankan penyapu tempat sampah berkala hingga ctx dibatalkan.
// Interval dan masa inap dibaca dari konfigurasi server.
func (a *App) StartTrashSweeper(ctx context.Context, interval time.Duration, retention time.Duration) {
	if interval <= 0 {
		interval = time.Hour
	}
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if _, err := a.SweepExpiredTrash(ctx, retention); err != nil && ctx.Err() == nil {
				log.Printf("trash: penyapu gagal: %v", err)
			}
		}
	}
}