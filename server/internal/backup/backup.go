package backup

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/Deln0r/ygo"

	"github.com/Great-YUDZZ/sporeboard/server/internal/filestore"
	boardsync "github.com/Great-YUDZZ/sporeboard/server/internal/sync"
)

// Manifest records SHA-256 integrity hashes for the SQLite snapshot and all backed-up blobs.
type Manifest struct {
	CreatedAt     int64             `json:"createdAt"`
	DatabaseFile  string            `json:"databaseFile"`
	DatabaseSHA   string            `json:"databaseSha256"`
	DatabaseBytes int64             `json:"databaseBytes"`
	Blobs         map[string]int64  `json:"blobs"`
}

// CleanupReport summarizes orphan file scanning and deletion results.
type CleanupReport struct {
	ReferencedHashes int `json:"referencedHashes"`
	MarkedOrphan     int `json:"markedOrphan"`
	DeletedFiles     int `json:"deletedFiles"`
}

// CreateBackup snapshots an active SQLite database safely via VACUUM INTO and copies all
// content-addressed blobs from fileStore with SHA-256 verification into outDir.
func CreateBackup(ctx context.Context, conn *sql.DB, store filestore.FileStore, outDir string) (Manifest, error) {
	if conn == nil {
		return Manifest{}, fmt.Errorf("backup: nil database")
	}
	cleanOut := filepath.Clean(outDir)
	if err := os.MkdirAll(cleanOut, 0o750); err != nil {
		return Manifest{}, fmt.Errorf("backup: create outDir: %w", err)
	}

	dbTarget := filepath.Join(cleanOut, "sporeboard.sqlite")
	_ = os.Remove(dbTarget)

	// VACUUM INTO creates a consistent, defragmented standalone SQLite copy while live writes proceed.
	escaped := strings.ReplaceAll(dbTarget, "'", "''")
	if _, err := conn.ExecContext(ctx, fmt.Sprintf("VACUUM INTO '%s'", escaped)); err != nil {
		return Manifest{}, fmt.Errorf("backup: sqlite VACUUM INTO: %w", err)
	}

	dbSHA, dbSize, err := hashFile(dbTarget)
	if err != nil {
		return Manifest{}, fmt.Errorf("backup: hash sqlite snapshot: %w", err)
	}

	manifest := Manifest{
		CreatedAt:     time.Now().UnixMilli(),
		DatabaseFile:  "sporeboard.sqlite",
		DatabaseSHA:   dbSHA,
		DatabaseBytes: dbSize,
		Blobs:         make(map[string]int64),
	}

	if store != nil {
		blobsSrcRoot := filepath.Join(store.BaseDir(), "blobs")
		blobsDstRoot := filepath.Join(cleanOut, "files", "blobs")
		if err := os.MkdirAll(blobsDstRoot, 0o750); err != nil {
			return Manifest{}, err
		}
		err = filepath.WalkDir(blobsSrcRoot, func(path string, d os.DirEntry, walkErr error) error {
			if walkErr != nil {
				if os.IsNotExist(walkErr) {
					return nil
				}
				return walkErr
			}
			if d.IsDir() {
				return nil
			}
			name := d.Name()
			validHash, err := filestore.ValidateSHA256(name)
			if err != nil {
				// Skip temp assembly files.
				return nil
			}
			dstPath := filepath.Join(blobsDstRoot, validHash[:2], validHash)
			if err := os.MkdirAll(filepath.Dir(dstPath), 0o750); err != nil {
				return err
			}
			actualHash, size, err := copyAndHash(path, dstPath)
			if err != nil {
				return fmt.Errorf("backup: copy blob %s: %w", validHash, err)
			}
			if actualHash != validHash {
				return fmt.Errorf("backup: source blob corrupted: expected %s got %s", validHash, actualHash)
			}
			manifest.Blobs[validHash] = size
			return nil
		})
		if err != nil {
			return Manifest{}, err
		}
	}

	manifestBytes, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return Manifest{}, err
	}
	if err := os.WriteFile(filepath.Join(cleanOut, "manifest.json"), manifestBytes, 0o640); err != nil {
		return Manifest{}, err
	}
	return manifest, nil
}

// RestoreBackup verifies every SHA-256 digest in manifest.json and restores both
// sporeboard.sqlite and FileStore blobs into targetDataDir.
func RestoreBackup(_ context.Context, backupDir, targetDataDir string) (Manifest, error) {
	cleanSrc := filepath.Clean(backupDir)
	cleanDst := filepath.Clean(targetDataDir)

	rawManifest, err := os.ReadFile(filepath.Join(cleanSrc, "manifest.json"))
	if err != nil {
		return Manifest{}, fmt.Errorf("restore: read manifest.json: %w", err)
	}
	var m Manifest
	if err := json.Unmarshal(rawManifest, &m); err != nil {
		return Manifest{}, fmt.Errorf("restore: parse manifest.json: %w", err)
	}

	srcDB := filepath.Join(cleanSrc, m.DatabaseFile)
	actualDBHash, _, err := hashFile(srcDB)
	if err != nil {
		return Manifest{}, fmt.Errorf("restore: hash backup sqlite: %w", err)
	}
	if actualDBHash != m.DatabaseSHA {
		return Manifest{}, fmt.Errorf("restore: sqlite checksum mismatch (expected %s got %s)", m.DatabaseSHA, actualDBHash)
	}

	if err := os.MkdirAll(filepath.Join(cleanDst, "files", "blobs"), 0o750); err != nil {
		return Manifest{}, err
	}
	if err := os.MkdirAll(filepath.Join(cleanDst, "files", "chunks"), 0o750); err != nil {
		return Manifest{}, err
	}

	// Remove stale WAL/SHM files in target before restoring the clean snapshot.
	dstDB := filepath.Join(cleanDst, "sporeboard.sqlite")
	_ = os.Remove(dstDB + "-wal")
	_ = os.Remove(dstDB + "-shm")
	copiedHash, _, err := copyAndHash(srcDB, dstDB)
	if err != nil {
		return Manifest{}, fmt.Errorf("restore: copy sqlite: %w", err)
	}
	if copiedHash != m.DatabaseSHA {
		return Manifest{}, fmt.Errorf("restore: copied sqlite verification failed")
	}

	for hash, expectedSize := range m.Blobs {
		validHash, err := filestore.ValidateSHA256(hash)
		if err != nil {
			return Manifest{}, fmt.Errorf("restore: invalid blob hash in manifest: %w", err)
		}
		srcBlob := filepath.Join(cleanSrc, "files", "blobs", validHash[:2], validHash)
		dstBlob := filepath.Join(cleanDst, "files", "blobs", validHash[:2], validHash)
		if err := os.MkdirAll(filepath.Dir(dstBlob), 0o750); err != nil {
			return Manifest{}, err
		}
		gotHash, gotSize, err := copyAndHash(srcBlob, dstBlob)
		if err != nil {
			return Manifest{}, fmt.Errorf("restore: copy blob %s: %w", validHash, err)
		}
		if gotHash != validHash || gotSize != expectedSize {
			return Manifest{}, fmt.Errorf("restore: blob %s integrity mismatch", validHash)
		}
	}

	return m, nil
}

// CleanupOrphanFiles scans every active and trashed board's Yjs document for referenced fileHash
// values, marks unreferenced files with unreferenced_since, and deletes only those unreferenced
// for at least minAge (default 30 days).
func CleanupOrphanFiles(
	ctx context.Context,
	conn *sql.DB,
	store filestore.FileStore,
	hub *boardsync.Hub,
	minAge time.Duration,
) (CleanupReport, error) {
	if minAge <= 0 {
		minAge = 30 * 24 * time.Hour
	}

	// 1. Collect every fileHash still referenced in any non-deleted board Yjs document.
	referenced := make(map[string]bool)
	boardRows, err := conn.QueryContext(ctx, `SELECT id FROM boards WHERE status IN ('active', 'trashed')`)
	if err != nil {
		return CleanupReport{}, err
	}
	var boardIDs []string
	for boardRows.Next() {
		var id string
		if err := boardRows.Scan(&id); err == nil {
			boardIDs = append(boardIDs, id)
		}
	}
	boardRows.Close()

	for _, bid := range boardIDs {
		doc, err := hub.ReadBoardDoc(ctx, bid)
		if err != nil {
			continue
		}
		items := ygo.NewMap(doc, "items")
		rtxn := doc.ReadTxn()
		items.Range(func(_ string, val any) bool {
			m, ok := val.(*ygo.Map)
			if !ok {
				return true
			}
			if h, ok := m.Get("fileHash").(string); ok && h != "" {
				referenced[strings.ToLower(strings.TrimSpace(h))] = true
			}
			return true
		})
		rtxn.Close()
	}

	report := CleanupReport{ReferencedHashes: len(referenced)}
	now := time.Now().UnixMilli()
	cutoff := time.Now().Add(-minAge).UnixMilli()

	// 2. Inspect uploaded_files rows.
	fileRows, err := conn.QueryContext(ctx, `SELECT sha256, colony_id, unreferenced_since FROM uploaded_files`)
	if err != nil {
		return report, err
	}
	type fileRow struct {
		hash     string
		colonyID string
		unmarked sql.NullInt64
	}
	var allFiles []fileRow
	for fileRows.Next() {
		var r fileRow
		if err := fileRows.Scan(&r.hash, &r.colonyID, &r.unmarked); err == nil {
			allFiles = append(allFiles, r)
		}
	}
	fileRows.Close()

	deletedHashes := make(map[string]bool)
	for _, f := range allFiles {
		norm := strings.ToLower(strings.TrimSpace(f.hash))
		if referenced[norm] {
			if f.unmarked.Valid {
				_, _ = conn.ExecContext(ctx, `UPDATE uploaded_files SET unreferenced_since = NULL WHERE sha256 = ? AND colony_id = ?`, f.hash, f.colonyID)
			}
			continue
		}
		if !f.unmarked.Valid {
			_, _ = conn.ExecContext(ctx, `UPDATE uploaded_files SET unreferenced_since = ? WHERE sha256 = ? AND colony_id = ?`, now, f.hash, f.colonyID)
			report.MarkedOrphan++
			continue
		}
		if f.unmarked.Int64 <= cutoff {
			_, _ = conn.ExecContext(ctx, `DELETE FROM uploaded_files WHERE sha256 = ? AND colony_id = ?`, f.hash, f.colonyID)
			deletedHashes[norm] = true
		}
	}

	// 3. Delete physical blob only when no colony still has a row referencing it.
	for h := range deletedHashes {
		var stillCount int
		_ = conn.QueryRowContext(ctx, `SELECT COUNT(*) FROM uploaded_files WHERE sha256 = ?`, h).Scan(&stillCount)
		if stillCount == 0 && store != nil {
			if err := store.Delete(h); err == nil {
				report.DeletedFiles++
			}
		}
	}

	return report, nil
}

func hashFile(path string) (string, int64, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", 0, err
	}
	defer f.Close()
	h := sha256.New()
	n, err := io.Copy(h, f)
	if err != nil {
		return "", 0, err
	}
	return hex.EncodeToString(h.Sum(nil)), n, nil
}

func copyAndHash(srcPath, dstPath string) (string, int64, error) {
	in, err := os.Open(srcPath)
	if err != nil {
		return "", 0, err
	}
	defer in.Close()

	out, err := os.OpenFile(dstPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o640)
	if err != nil {
		return "", 0, err
	}
	h := sha256.New()
	n, copyErr := io.Copy(io.MultiWriter(out, h), in)
	closeErr := out.Close()
	if copyErr != nil {
		return "", 0, copyErr
	}
	if closeErr != nil {
		return "", 0, closeErr
	}
	return hex.EncodeToString(h.Sum(nil)), n, nil
}
