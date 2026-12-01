package db

import (
	"context"
	"database/sql"
)

const schemaSQL = `
CREATE TABLE IF NOT EXISTS colonies (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	owner_user_id TEXT NOT NULL,
	invite_code TEXT NOT NULL UNIQUE,
	mcp_enabled INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
	user_id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	role TEXT NOT NULL CHECK(role IN ('owner', 'member')),
	last_username TEXT NOT NULL,
	last_color TEXT NOT NULL,
	token_hash TEXT NOT NULL UNIQUE,
	revoked_at INTEGER,
	created_at INTEGER NOT NULL,
	FOREIGN KEY(colony_id) REFERENCES colonies(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_members_colony ON members(colony_id);

CREATE TABLE IF NOT EXISTS agent_tokens (
	agent_id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	owner_user_id TEXT NOT NULL,
	agent_name TEXT NOT NULL,
	color TEXT NOT NULL,
	scope TEXT NOT NULL CHECK(scope IN ('read', 'write')),
	token_hash TEXT NOT NULL UNIQUE,
	revoked_at INTEGER,
	created_at INTEGER NOT NULL,
	FOREIGN KEY(colony_id) REFERENCES colonies(id) ON DELETE CASCADE,
	FOREIGN KEY(owner_user_id) REFERENCES members(user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_agent_tokens_colony ON agent_tokens(colony_id);

CREATE TABLE IF NOT EXISTS boards (
	id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	title TEXT NOT NULL,
	creator_user_id TEXT NOT NULL,
	status TEXT NOT NULL CHECK(status IN ('active', 'trashed', 'deleted')) DEFAULT 'active',
	trashed_by TEXT,
	trashed_at INTEGER,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL,
	FOREIGN KEY(colony_id) REFERENCES colonies(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_boards_colony ON boards(colony_id, status);

CREATE TABLE IF NOT EXISTS board_tombstones (
	board_id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	deleted_at INTEGER NOT NULL
);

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

CREATE TABLE IF NOT EXISTS uploaded_files (
	sha256 TEXT NOT NULL,
	colony_id TEXT NOT NULL,
	board_id TEXT NOT NULL,
	original_name TEXT NOT NULL,
	mime_type TEXT NOT NULL,
	size_bytes INTEGER NOT NULL,
	created_at INTEGER NOT NULL,
	unreferenced_since INTEGER,
	PRIMARY KEY (sha256, colony_id),
	FOREIGN KEY(colony_id) REFERENCES colonies(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_board ON uploaded_files(board_id);

CREATE TABLE IF NOT EXISTS upload_sessions (
	upload_id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	board_id TEXT NOT NULL,
	uploader_user_id TEXT NOT NULL,
	original_name TEXT NOT NULL,
	mime_type TEXT NOT NULL,
	expected_size INTEGER NOT NULL,
	expected_sha256 TEXT NOT NULL,
	total_chunks INTEGER NOT NULL,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS kanban_tasks (
	id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	board_id TEXT NOT NULL,
	item_id TEXT NOT NULL,
	title TEXT NOT NULL,
	description TEXT NOT NULL DEFAULT '',
	acceptance TEXT NOT NULL DEFAULT '',
	status TEXT NOT NULL CHECK(status IN ('todo', 'doing', 'review', 'done')) DEFAULT 'todo',
	claimed_by TEXT NOT NULL DEFAULT '',
	claimed_by_name TEXT NOT NULL DEFAULT '',
	claimed_at INTEGER NOT NULL DEFAULT 0,
	updated_at INTEGER NOT NULL,
	created_at INTEGER NOT NULL,
	FOREIGN KEY(colony_id) REFERENCES colonies(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_kanban_tasks_board ON kanban_tasks(board_id, item_id);

CREATE TABLE IF NOT EXISTS agent_messages (
	id TEXT PRIMARY KEY,
	colony_id TEXT NOT NULL,
	board_id TEXT NOT NULL,
	from_agent_id TEXT NOT NULL,
	from_agent_name TEXT NOT NULL,
	to_agent_id TEXT,
	related_item_id TEXT,
	kind TEXT NOT NULL CHECK(kind IN ('idea', 'progress', 'blocker', 'question', 'reply')),
	body TEXT NOT NULL,
	read_at INTEGER,
	created_at INTEGER NOT NULL,
	FOREIGN KEY(colony_id) REFERENCES colonies(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_agent_messages_colony ON agent_messages(colony_id, board_id, created_at);
`

// Migrate applies idempotent DDL statements for all Sporeboard SQLite tables.
func Migrate(ctx context.Context, conn *sql.DB) error {
	_, err := conn.ExecContext(ctx, schemaSQL)
	return err
}
