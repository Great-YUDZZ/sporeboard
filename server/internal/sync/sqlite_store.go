package sync

import (
	"context"
	"database/sql"
	"fmt"
	"sync"
	"time"

	"github.com/Deln0r/ygo"
	"github.com/Deln0r/ygo/persist"
)

// SQLiteStore implements github.com/Deln0r/ygo/persist.Store on top of a shared
// SQLite database using board_updates for the append-only CRDT update log.
type SQLiteStore struct {
	db      *sql.DB
	ownsDB  bool
	mu      sync.Mutex
	closed  bool
}

// NewSQLiteStore creates a persist.Store backed by an existing *sql.DB.
// If ownsDB is true, Close() will close the underlying *sql.DB as well.
func NewSQLiteStore(db *sql.DB, ownsDB bool) (*SQLiteStore, error) {
	if db == nil {
		return nil, fmt.Errorf("sync: nil sqlite database")
	}
	store := &SQLiteStore{db: db, ownsDB: ownsDB}
	if err := store.ensureSchema(context.Background()); err != nil {
		return nil, err
	}
	return store, nil
}

func (s *SQLiteStore) ensureSchema(ctx context.Context) error {
	const ddl = `
CREATE TABLE IF NOT EXISTS board_updates (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	board_id TEXT NOT NULL,
	update_blob BLOB NOT NULL,
	created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_board_updates_board_id ON board_updates(board_id, id);
CREATE TABLE IF NOT EXISTS board_snapshots (
	board_id TEXT PRIMARY KEY,
	snapshot_blob BLOB NOT NULL,
	updated_at INTEGER NOT NULL
);
`
	_, err := s.db.ExecContext(ctx, ddl)
	return err
}

// StoreUpdate appends one opaque V1 Yjs update blob to the board log.
func (s *SQLiteStore) StoreUpdate(ctx context.Context, docName string, update []byte) error {
	if len(update) == 0 {
		return persist.ErrEmptyUpdate
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return fmt.Errorf("sync: store is closed")
	}
	_, err := s.db.ExecContext(
		ctx,
		`INSERT INTO board_updates (board_id, update_blob, created_at) VALUES (?, ?, ?)`,
		docName, update, time.Now().UnixMilli(),
	)
	return err
}

// GetUpdates returns all persisted updates for a board in insertion order.
func (s *SQLiteStore) GetUpdates(ctx context.Context, docName string) ([][]byte, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return nil, fmt.Errorf("sync: store is closed")
	}
	rows, err := s.db.QueryContext(
		ctx,
		`SELECT update_blob FROM board_updates WHERE board_id = ? ORDER BY id ASC`,
		docName,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var updates [][]byte
	for rows.Next() {
		var blob []byte
		if err := rows.Scan(&blob); err != nil {
			return nil, err
		}
		cp := make([]byte, len(blob))
		copy(cp, blob)
		updates = append(updates, cp)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(updates) == 0 {
		return nil, nil
	}
	return updates, nil
}

// Flush compacts all update rows for a board into one merged snapshot update
// atomically inside a single SQLite transaction.
func (s *SQLiteStore) Flush(ctx context.Context, docName string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return fmt.Errorf("sync: store is closed")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	rows, err := tx.QueryContext(
		ctx,
		`SELECT update_blob FROM board_updates WHERE board_id = ? ORDER BY id ASC`,
		docName,
	)
	if err != nil {
		return err
	}
	var updates [][]byte
	for rows.Next() {
		var blob []byte
		if err := rows.Scan(&blob); err != nil {
			rows.Close()
			return err
		}
		cp := make([]byte, len(blob))
		copy(cp, blob)
		updates = append(updates, cp)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	if len(updates) <= 1 {
		return nil
	}

	merged, err := ygo.MergeUpdates(updates)
	if err != nil {
		return fmt.Errorf("sync: merge updates for %s: %w", docName, err)
	}

	now := time.Now().UnixMilli()
	if _, err := tx.ExecContext(ctx, `DELETE FROM board_updates WHERE board_id = ?`, docName); err != nil {
		return err
	}
	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO board_updates (board_id, update_blob, created_at) VALUES (?, ?, ?)`,
		docName, merged, now,
	); err != nil {
		return err
	}
	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO board_snapshots (board_id, snapshot_blob, updated_at)
		 VALUES (?, ?, ?)
		 ON CONFLICT(board_id) DO UPDATE SET snapshot_blob = excluded.snapshot_blob, updated_at = excluded.updated_at`,
		docName, merged, now,
	); err != nil {
		return err
	}

	return tx.Commit()
}

// DocumentExists reports whether a board has at least one stored update row.
func (s *SQLiteStore) DocumentExists(ctx context.Context, docName string) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return false, fmt.Errorf("sync: store is closed")
	}
	var exists int
	err := s.db.QueryRowContext(
		ctx,
		`SELECT EXISTS(SELECT 1 FROM board_updates WHERE board_id = ?)`,
		docName,
	).Scan(&exists)
	return exists == 1, err
}

// ListDocuments returns all board IDs that currently have stored CRDT updates.
func (s *SQLiteStore) ListDocuments(ctx context.Context) ([]string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return nil, fmt.Errorf("sync: store is closed")
	}
	rows, err := s.db.QueryContext(ctx, `SELECT DISTINCT board_id FROM board_updates`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var names []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		names = append(names, name)
	}
	return names, rows.Err()
}

// ClearDocument deletes all CRDT update rows and snapshots for a board.
func (s *SQLiteStore) ClearDocument(ctx context.Context, docName string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return fmt.Errorf("sync: store is closed")
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := tx.ExecContext(ctx, `DELETE FROM board_updates WHERE board_id = ?`, docName); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM board_snapshots WHERE board_id = ?`, docName); err != nil {
		return err
	}
	return tx.Commit()
}

// UpdateRowCount returns how many update rows are stored for a board (useful for tests/metrics).
func (s *SQLiteStore) UpdateRowCount(ctx context.Context, docName string) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	var count int
	err := s.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM board_updates WHERE board_id = ?`, docName).Scan(&count)
	return count, err
}

// Close marks the store closed and optionally closes the SQLite handle if owned.
func (s *SQLiteStore) Close() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.closed {
		return nil
	}
	s.closed = true
	if s.ownsDB && s.db != nil {
		return s.db.Close()
	}
	return nil
}

// Ensure compile-time conformance to ygo persist.Store.
var _ persist.Store = (*SQLiteStore)(nil)
