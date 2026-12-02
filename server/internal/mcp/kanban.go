package mcpserver

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/Deln0r/ygo"

	"github.com/Great-YUDZZ/sporeboard/server/internal/auth"
	"github.com/Great-YUDZZ/sporeboard/server/internal/config"
	boardsync "github.com/Great-YUDZZ/sporeboard/server/internal/sync"
)

// KanbanTask represents one authoritative Kanban card stored in SQLite and mirrored to Y.Doc.
type KanbanTask struct {
	ID            string `json:"id"`
	ColonyID      string `json:"colonyId"`
	BoardID       string `json:"boardId"`
	ItemID        string `json:"itemId"`
	Title         string `json:"title"`
	Description   string `json:"description"`
	Acceptance    string `json:"acceptance"`
	Status        string `json:"status"`
	ClaimedBy     string `json:"claimedBy"`
	ClaimedByName string `json:"claimedByName"`
	ClaimedAt     int64  `json:"claimedAt"`
	UpdatedAt     int64  `json:"updatedAt"`
	CreatedAt     int64  `json:"createdAt"`
}

var (
	ErrTaskNotFound        = errors.New("tugas Kanban tidak ditemukan")
	ErrTaskAlreadyClaimed  = errors.New("tugas sudah diklaim agent lain atau tidak berstatus todo")
	ErrTaskNotOwnedByAgent = errors.New("agent hanya boleh mengubah tugas yang sedang diklaimnya sendiri")
	ErrAgentCannotMarkDone = errors.New("hanya manusia yang dapat memindahkan tugas Kanban ke status done")
)

// KanbanService coordinates atomic SQLite claims, human-only completion, stale-claim
// auto-release (30 minutes default), and realtime Y.Doc synchronization.
type KanbanService struct {
	db  *sql.DB
	hub *boardsync.Hub
}

// NewKanbanService constructs a KanbanService backed by SQLite and the live Yjs Hub.
func NewKanbanService(conn *sql.DB, hub *boardsync.Hub) *KanbanService {
	return &KanbanService{db: conn, hub: hub}
}

// CreateTask inserts a new Kanban task in SQLite and mirrors it into the board's Y.Doc.
func (k *KanbanService) CreateTask(ctx context.Context, colonyID, boardID, itemID, title, description, acceptance string) (KanbanTask, error) {
	cleanTitle := strings.TrimSpace(title)
	if cleanTitle == "" {
		return KanbanTask{}, errors.New("judul tugas wajib diisi")
	}
	if strings.TrimSpace(itemID) == "" {
		itemID = "kanban_main"
	}
	now := time.Now().UnixMilli()
	task := KanbanTask{
		ID:          auth.GenerateID("tsk"),
		ColonyID:    colonyID,
		BoardID:     boardID,
		ItemID:      itemID,
		Title:       cleanTitle,
		Description: strings.TrimSpace(description),
		Acceptance:  strings.TrimSpace(acceptance),
		Status:      "todo",
		UpdatedAt:   now,
		CreatedAt:   now,
	}

	if _, err := k.db.ExecContext(
		ctx,
		`INSERT INTO kanban_tasks (id, colony_id, board_id, item_id, title, description, acceptance, status, claimed_by, claimed_by_name, claimed_at, updated_at, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, 'todo', '', '', 0, ?, ?)`,
		task.ID, task.ColonyID, task.BoardID, task.ItemID, task.Title, task.Description, task.Acceptance, now, now,
	); err != nil {
		return KanbanTask{}, err
	}

	_ = k.SyncItemToDoc(ctx, boardID, itemID)
	return task, nil
}

// ListTasks returns all Kanban tasks for a board within a colony.
func (k *KanbanService) ListTasks(ctx context.Context, colonyID, boardID string) ([]KanbanTask, error) {
	rows, err := k.db.QueryContext(
		ctx,
		`SELECT id, colony_id, board_id, item_id, title, description, acceptance, status, claimed_by, claimed_by_name, claimed_at, updated_at, created_at
		 FROM kanban_tasks
		 WHERE colony_id = ? AND board_id = ?
		 ORDER BY created_at ASC`,
		colonyID, boardID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []KanbanTask
	for rows.Next() {
		var t KanbanTask
		if err := rows.Scan(
			&t.ID, &t.ColonyID, &t.BoardID, &t.ItemID, &t.Title, &t.Description,
			&t.Acceptance, &t.Status, &t.ClaimedBy, &t.ClaimedByName, &t.ClaimedAt,
			&t.UpdatedAt, &t.CreatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

// ClaimTaskAtomic atomically claims a todo Kanban task in SQLite so two concurrent
// agents racing on the same task result in exactly one winner.
func (k *KanbanService) ClaimTaskAtomic(ctx context.Context, colonyID, boardID, taskID, agentID, agentName string) (KanbanTask, error) {
	tx, err := k.db.BeginTx(ctx, nil)
	if err != nil {
		return KanbanTask{}, err
	}
	defer tx.Rollback()

	now := time.Now().UnixMilli()
	res, err := tx.ExecContext(
		ctx,
		`UPDATE kanban_tasks
		 SET status = 'doing', claimed_by = ?, claimed_by_name = ?, claimed_at = ?, updated_at = ?
		 WHERE id = ? AND colony_id = ? AND board_id = ? AND status = 'todo' AND claimed_by = ''`,
		agentID, agentName, now, now, taskID, colonyID, boardID,
	)
	if err != nil {
		return KanbanTask{}, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		var exists int
		_ = tx.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM kanban_tasks WHERE id = ? AND colony_id = ? AND board_id = ?)`, taskID, colonyID, boardID).Scan(&exists)
		if exists == 0 {
			return KanbanTask{}, ErrTaskNotFound
		}
		return KanbanTask{}, ErrTaskAlreadyClaimed
	}

	var t KanbanTask
	if err := tx.QueryRowContext(
		ctx,
		`SELECT id, colony_id, board_id, item_id, title, description, acceptance, status, claimed_by, claimed_by_name, claimed_at, updated_at, created_at
		 FROM kanban_tasks WHERE id = ?`,
		taskID,
	).Scan(
		&t.ID, &t.ColonyID, &t.BoardID, &t.ItemID, &t.Title, &t.Description,
		&t.Acceptance, &t.Status, &t.ClaimedBy, &t.ClaimedByName, &t.ClaimedAt,
		&t.UpdatedAt, &t.CreatedAt,
	); err != nil {
		return KanbanTask{}, err
	}

	if err := tx.Commit(); err != nil {
		return KanbanTask{}, err
	}

	_ = k.SyncItemToDoc(ctx, boardID, t.ItemID)
	return t, nil
}

// UpdateTaskByAgent lets the claiming agent update progress, move to review, or release back to todo.
// Moving a task to done is strictly forbidden for AI agents.
func (k *KanbanService) UpdateTaskByAgent(
	ctx context.Context,
	colonyID, boardID, taskID, agentID, agentName, nextStatus, report string,
) (KanbanTask, error) {
	status := strings.ToLower(strings.TrimSpace(nextStatus))
	if status == "done" {
		return KanbanTask{}, ErrAgentCannotMarkDone
	}
	if status == "" {
		status = "doing"
	}
	if status != "todo" && status != "doing" && status != "review" {
		return KanbanTask{}, fmt.Errorf("status tidak valid untuk agent: %s", status)
	}

	tx, err := k.db.BeginTx(ctx, nil)
	if err != nil {
		return KanbanTask{}, err
	}
	defer tx.Rollback()

	var currentClaimedBy, itemID string
	err = tx.QueryRowContext(
		ctx,
		`SELECT claimed_by, item_id FROM kanban_tasks WHERE id = ? AND colony_id = ? AND board_id = ?`,
		taskID, colonyID, boardID,
	).Scan(&currentClaimedBy, &itemID)
	if errors.Is(err, sql.ErrNoRows) {
		return KanbanTask{}, ErrTaskNotFound
	}
	if err != nil {
		return KanbanTask{}, err
	}
	if currentClaimedBy != agentID {
		return KanbanTask{}, ErrTaskNotOwnedByAgent
	}

	now := time.Now().UnixMilli()
	newClaimedBy := agentID
	newClaimedName := agentName
	newClaimedAt := now
	if status == "todo" {
		// Agent melepas klaim tugas kembali ke antrean todo.
		newClaimedBy = ""
		newClaimedName = ""
		newClaimedAt = 0
	}

	if _, err := tx.ExecContext(
		ctx,
		`UPDATE kanban_tasks
		 SET status = ?, claimed_by = ?, claimed_by_name = ?, claimed_at = ?, updated_at = ?
		 WHERE id = ?`,
		status, newClaimedBy, newClaimedName, newClaimedAt, now, taskID,
	); err != nil {
		return KanbanTask{}, err
	}

	var t KanbanTask
	if err := tx.QueryRowContext(
		ctx,
		`SELECT id, colony_id, board_id, item_id, title, description, acceptance, status, claimed_by, claimed_by_name, claimed_at, updated_at, created_at
		 FROM kanban_tasks WHERE id = ?`,
		taskID,
	).Scan(
		&t.ID, &t.ColonyID, &t.BoardID, &t.ItemID, &t.Title, &t.Description,
		&t.Acceptance, &t.Status, &t.ClaimedBy, &t.ClaimedByName, &t.ClaimedAt,
		&t.UpdatedAt, &t.CreatedAt,
	); err != nil {
		return KanbanTask{}, err
	}

	if err := tx.Commit(); err != nil {
		return KanbanTask{}, err
	}

	_ = k.SyncItemToDoc(ctx, boardID, itemID)

	if strings.TrimSpace(report) != "" && k.hub != nil {
		_, _ = k.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
			comments := ygo.MapIn(txn, "comments")
			cid := auth.GenerateID("cmt")
			cm := comments.SetMap(txn, cid)
			cm.Set(txn, "id", cid)
			cm.Set(txn, "itemId", itemID)
			cm.Set(txn, "parentId", "")
			cm.Set(txn, "authorId", agentID)
			cm.Set(txn, "authorName", agentName)
			cm.Set(txn, "isAgent", true)
			cm.Set(txn, "text", fmt.Sprintf("[Kanban:%s -> %s] %s", t.Title, status, strings.TrimSpace(report)))
			cm.Set(txn, "resolved", false)
			cm.Set(txn, "createdAt", now)
			return nil
		})
	}
	return t, nil
}

// HumanSetStatus allows a human colony member to mark a task done or reopen it to todo.
func (k *KanbanService) HumanSetStatus(ctx context.Context, colonyID, boardID, taskID, status string) (KanbanTask, error) {
	return k.HumanMoveTask(ctx, colonyID, boardID, taskID, status, "", "")
}

// HumanMoveTask lets a human move any Kanban task across todo, doing, review, and done.
func (k *KanbanService) HumanMoveTask(ctx context.Context, colonyID, boardID, taskID, status, actorID, actorName string) (KanbanTask, error) {
	status = strings.ToLower(strings.TrimSpace(status))
	if status != "todo" && status != "doing" && status != "review" && status != "done" {
		return KanbanTask{}, fmt.Errorf("status tidak valid: %s", status)
	}
	now := time.Now().UnixMilli()
	var res sql.Result
	var err error
	switch status {
	case "todo":
		res, err = k.db.ExecContext(
			ctx,
			`UPDATE kanban_tasks SET status = 'todo', claimed_by = '', claimed_by_name = '', claimed_at = 0, updated_at = ?
			 WHERE id = ? AND colony_id = ? AND board_id = ?`,
			now, taskID, colonyID, boardID,
		)
	case "doing":
		if strings.TrimSpace(actorName) != "" {
			res, err = k.db.ExecContext(
				ctx,
				`UPDATE kanban_tasks
				 SET status = 'doing',
				     claimed_by = CASE WHEN claimed_by = '' THEN ? ELSE claimed_by END,
				     claimed_by_name = CASE WHEN claimed_by_name = '' THEN ? ELSE claimed_by_name END,
				     claimed_at = CASE WHEN claimed_at = 0 THEN ? ELSE claimed_at END,
				     updated_at = ?
				 WHERE id = ? AND colony_id = ? AND board_id = ?`,
				actorID, actorName, now, now, taskID, colonyID, boardID,
			)
		} else {
			res, err = k.db.ExecContext(
				ctx,
				`UPDATE kanban_tasks SET status = 'doing', updated_at = ?
				 WHERE id = ? AND colony_id = ? AND board_id = ?`,
				now, taskID, colonyID, boardID,
			)
		}
	default:
		res, err = k.db.ExecContext(
			ctx,
			`UPDATE kanban_tasks SET status = ?, updated_at = ?
			 WHERE id = ? AND colony_id = ? AND board_id = ?`,
			status, now, taskID, colonyID, boardID,
		)
	}
	if err != nil {
		return KanbanTask{}, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return KanbanTask{}, ErrTaskNotFound
	}

	var t KanbanTask
	err = k.db.QueryRowContext(
		ctx,
		`SELECT id, colony_id, board_id, item_id, title, description, acceptance, status, claimed_by, claimed_by_name, claimed_at, updated_at, created_at
		 FROM kanban_tasks WHERE id = ?`,
		taskID,
	).Scan(
		&t.ID, &t.ColonyID, &t.BoardID, &t.ItemID, &t.Title, &t.Description,
		&t.Acceptance, &t.Status, &t.ClaimedBy, &t.ClaimedByName, &t.ClaimedAt,
		&t.UpdatedAt, &t.CreatedAt,
	)
	if err != nil {
		return KanbanTask{}, err
	}
	_ = k.SyncItemToDoc(ctx, boardID, t.ItemID)
	return t, nil
}

// HumanDeleteTask removes a Kanban task from SQLite and syncs the board Yjs document.
func (k *KanbanService) HumanDeleteTask(ctx context.Context, colonyID, boardID, taskID string) error {
	var itemID string
	err := k.db.QueryRowContext(
		ctx,
		`SELECT item_id FROM kanban_tasks WHERE id = ? AND colony_id = ? AND board_id = ?`,
		taskID, colonyID, boardID,
	).Scan(&itemID)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrTaskNotFound
	}
	if err != nil {
		return err
	}
	if _, err := k.db.ExecContext(
		ctx,
		`DELETE FROM kanban_tasks WHERE id = ? AND colony_id = ? AND board_id = ?`,
		taskID, colonyID, boardID,
	); err != nil {
		return err
	}
	_ = k.SyncItemToDoc(ctx, boardID, itemID)
	return nil
}

// ReleaseStaleClaims releases any 'doing' claims idle longer than maxIdle back to 'todo'.
func (k *KanbanService) ReleaseStaleClaims(ctx context.Context, maxIdle time.Duration) (int, error) {
	if maxIdle <= 0 {
		maxIdle = time.Duration(config.AgentTaskClaimTimeoutMins) * time.Minute
	}
	cutoff := time.Now().Add(-maxIdle).UnixMilli()
	now := time.Now().UnixMilli()

	rows, err := k.db.QueryContext(
		ctx,
		`SELECT id, board_id, item_id FROM kanban_tasks
		 WHERE status = 'doing' AND claimed_by != '' AND updated_at < ?`,
		cutoff,
	)
	if err != nil {
		return 0, err
	}
	type staleRef struct{ id, boardID, itemID string }
	var stale []staleRef
	for rows.Next() {
		var r staleRef
		if err := rows.Scan(&r.id, &r.boardID, &r.itemID); err == nil {
			stale = append(stale, r)
		}
	}
	rows.Close()

	if len(stale) == 0 {
		return 0, nil
	}

	released := 0
	boardsToSync := make(map[string]string)
	for _, s := range stale {
		res, err := k.db.ExecContext(
			ctx,
			`UPDATE kanban_tasks
			 SET status = 'todo', claimed_by = '', claimed_by_name = '', claimed_at = 0, updated_at = ?
			 WHERE id = ? AND status = 'doing' AND updated_at < ?`,
			now, s.id, cutoff,
		)
		if err == nil {
			if n, _ := res.RowsAffected(); n > 0 {
				released += int(n)
				boardsToSync[s.boardID+":"+s.itemID] = s.boardID + "|" + s.itemID
			}
		}
	}

	for _, pair := range boardsToSync {
		parts := strings.SplitN(pair, "|", 2)
		if len(parts) == 2 {
			_ = k.SyncItemToDoc(ctx, parts[0], parts[1])
		}
	}
	return released, nil
}

// StartClaimSweeper launches a background goroutine releasing stale Kanban claims periodically.
func (k *KanbanService) StartClaimSweeper(ctx context.Context, interval, maxIdle time.Duration) {
	if interval <= 0 {
		interval = time.Minute
	}
	if maxIdle <= 0 {
		maxIdle = time.Duration(config.AgentTaskClaimTimeoutMins) * time.Minute
	}
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				_, _ = k.ReleaseStaleClaims(ctx, maxIdle)
			}
		}
	}()
}

// SyncItemToDoc mirrors SQLite kanban_tasks for itemID into the board's Y.Doc Kanban node.
func (k *KanbanService) SyncItemToDoc(ctx context.Context, boardID, itemID string) error {
	if k.hub == nil {
		return nil
	}
	rows, err := k.db.QueryContext(
		ctx,
		`SELECT id, title, description, acceptance, status, claimed_by, claimed_by_name, claimed_at
		 FROM kanban_tasks
		 WHERE board_id = ? AND item_id = ?
		 ORDER BY created_at ASC`,
		boardID, itemID,
	)
	if err != nil {
		return err
	}
	var tasks []KanbanTask
	for rows.Next() {
		var t KanbanTask
		if err := rows.Scan(&t.ID, &t.Title, &t.Description, &t.Acceptance, &t.Status, &t.ClaimedBy, &t.ClaimedByName, &t.ClaimedAt); err == nil {
			tasks = append(tasks, t)
		}
	}
	rows.Close()

	now := time.Now().UnixMilli()
	_, err = k.hub.MutateBoard(ctx, boardID, func(d *ygo.Doc, txn *ygo.TransactionMut) error {
		items := ygo.MapIn(txn, "items")
		var km *ygo.Map
		if existing, ok := items.Get(itemID).(*ygo.Map); ok {
			km = existing
		} else {
			km = items.SetMap(txn, itemID)
			km.Set(txn, "id", itemID)
			km.Set(txn, "type", "kanban")
			km.Set(txn, "x", 80)
			km.Set(txn, "y", 80)
			km.Set(txn, "width", 580)
			km.Set(txn, "height", 320)
			km.Set(txn, "title", "Tugas agent")
			km.Set(txn, "createdBy", "system")
			km.Set(txn, "createdByName", "Sistem")
			km.Set(txn, "isAgent", false)
			km.Set(txn, "createdAt", now)
			km.Set(txn, "deleted", false)
			km.SetMap(txn, "votes")
		}
		km.Set(txn, "updatedAt", now)

		arr := km.SetArray(txn, "tasks")
		for idx, t := range tasks {
			entry := arr.InsertMap(txn, uint64(idx))
			entry.Set(txn, "id", t.ID)
			entry.Set(txn, "title", t.Title)
			entry.Set(txn, "description", t.Description)
			entry.Set(txn, "acceptance", t.Acceptance)
			entry.Set(txn, "status", t.Status)
			entry.Set(txn, "claimedBy", t.ClaimedBy)
			entry.Set(txn, "claimedByName", t.ClaimedByName)
			entry.Set(txn, "claimedAt", t.ClaimedAt)
		}
		return nil
	})
	return err
}
