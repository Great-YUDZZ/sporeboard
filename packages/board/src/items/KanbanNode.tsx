import { memo, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import * as Y from "yjs";
import type { TaskStatus } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { generateClientId } from "../yjs/doc.js";

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "Belum" },
  { status: "doing", label: "Dikerjakan" },
  { status: "review", label: "Tinjau" },
  { status: "done", label: "Selesai" },
];

const COLUMN_ORDER: TaskStatus[] = ["todo", "doing", "review", "done"];

function KanbanNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const bodyScrollRef = useHoverScrollRef();
  const {
    boardDoc,
    author,
    readOnly,
    connectMode,
    connectSourceId,
    activeEditItemId,
    onSetActiveEditItem,
    onNodeTapForConnect,
    onOpenComments,
    onKanbanHumanAction,
  } = useBoardContext();

  const isEditing = !readOnly && activeEditItemId === id;

  const itemMap = nodeData.itemMap;
  const title = String(itemMap.get("title") ?? "Papan Kanban");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAcceptance, setTaskAcceptance] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dropCol, setDropCol] = useState<TaskStatus | null>(null);

  const tasksArray = useMemo(() => {
    const existing = itemMap.get("tasks");
    if (existing instanceof Y.Array) return existing as Y.Array<Y.Map<unknown>>;
    const arr = new Y.Array<Y.Map<unknown>>();
    boardDoc.transactLocal(() => {
      itemMap.set("tasks", arr);
    });
    return arr;
  }, [itemMap, boardDoc]);

  const tasks = tasksArray.toArray().map((m, idx) => ({
    index: idx,
    id: String(m.get("id") ?? idx),
    title: String(m.get("title") ?? ""),
    description: String(m.get("description") ?? ""),
    acceptance: String(m.get("acceptance") ?? ""),
    status: (String(m.get("status") ?? "todo") as TaskStatus),
    claimedBy: String(m.get("claimedBy") ?? ""),
    claimedByName: String(m.get("claimedByName") ?? ""),
    raw: m,
  }));

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    const clean = taskTitle.trim();
    if (!clean || readOnly) return;
    setSubmitting(true);
    try {
      if (onKanbanHumanAction) {
        await onKanbanHumanAction("create", id, {
          title: clean,
          acceptance: taskAcceptance.trim(),
        });
      } else {
        boardDoc.transactLocal(() => {
          const entry = new Y.Map<unknown>();
          entry.set("id", generateClientId("tsk"));
          entry.set("title", clean);
          entry.set("description", "");
          entry.set("acceptance", taskAcceptance.trim());
          entry.set("status", "todo");
          entry.set("claimedBy", "");
          entry.set("claimedByName", "");
          entry.set("claimedAt", 0);
          tasksArray.push([entry]);
          itemMap.set("updatedAt", Date.now());
        });
      }
      setTaskTitle("");
      setTaskAcceptance("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveTask = async (
    taskId: string,
    raw: Y.Map<unknown>,
    nextStatus: TaskStatus,
  ) => {
    if (readOnly) return;
    if (String(raw.get("status") ?? "todo") === nextStatus) return;

    const applyLocal = () => {
      boardDoc.transactLocal(() => {
        raw.set("status", nextStatus);
        if (nextStatus === "todo") {
          raw.set("claimedBy", "");
          raw.set("claimedByName", "");
          raw.set("claimedAt", 0);
        } else if (nextStatus === "doing" && !String(raw.get("claimedBy") ?? "")) {
          raw.set("claimedBy", author.userId);
          raw.set("claimedByName", author.name);
          raw.set("claimedAt", Date.now());
        }
        itemMap.set("updatedAt", Date.now());
      });
    };

    if (onKanbanHumanAction) {
      try {
        await onKanbanHumanAction("move", id, { taskId, status: nextStatus });
      } catch {
        // Fallback lokal agar tetap responsif saat offline atau tugas belum disinkron ke SQLite.
        applyLocal();
      }
    } else {
      applyLocal();
    }
  };

  const handleDeleteTask = async (taskId: string, index: number) => {
    if (readOnly) return;
    const deleteLocal = () => {
      boardDoc.transactLocal(() => {
        if (index >= 0 && index < tasksArray.length) {
          tasksArray.delete(index, 1);
          itemMap.set("updatedAt", Date.now());
        }
      });
    };

    if (onKanbanHumanAction) {
      try {
        await onKanbanHumanAction("delete", id, { taskId });
      } catch {
        deleteLocal();
      }
    } else {
      deleteLocal();
    }
  };

  const handleDropOnColumn = (e: DragEvent<HTMLDivElement>, targetStatus: TaskStatus) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedId = e.dataTransfer.getData("text/spore-kanban-task") || draggingTaskId;
    setDropCol(null);
    setDraggingTaskId(null);
    if (!droppedId) return;
    const found = tasks.find((t) => t.id === droppedId);
    if (found && found.status !== targetStatus) {
      void handleMoveTask(found.id, found.raw, targetStatus);
    }
  };

  const cardClass = [
    "sb-node-card",
    selected ? "is-selected" : "",
    isEditing ? "is-editing" : "",
    connectSourceId === id ? "is-connect-source" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      className={cardClass}
      {...entryMotion}
      onClick={() => {
        if (connectMode) onNodeTapForConnect(id);
      }}
      onDoubleClick={(e) => {
        if (!readOnly && !connectMode) {
          e.stopPropagation();
          onSetActiveEditItem(id);
        }
      }}
    >
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={480}
        minHeight={280}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <NodeHandles nodeId={id} />

      <div className="sb-node-header">
        <input
          type="text"
          className={isEditing ? "sb-node-title-input nodrag" : "sb-node-title-input"}
          value={title}
          readOnly={readOnly || !isEditing}
          tabIndex={isEditing ? 0 : -1}
          style={isEditing ? undefined : { pointerEvents: "none" }}
          aria-label="Judul papan Kanban"
          onChange={(e) => boardDoc.updateItemField(id, "title", e.target.value)}
        />
        <span className="sb-agent-ring-badge" title="Dapat digunakan bersama oleh manusia dan AI agent">
          <span className="sb-agent-ring-dot" aria-hidden="true" />
          Kanban
        </span>
        {!readOnly && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Hapus papan tugas"
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.softDeleteItem(id);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      <div ref={bodyScrollRef} className="sb-node-body">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, flex: 1, minHeight: 140 }}>
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.status);
            const colIdx = COLUMN_ORDER.indexOf(col.status);
            const prevStatus = colIdx > 0 ? COLUMN_ORDER[colIdx - 1] : null;
            const nextStatus = colIdx < COLUMN_ORDER.length - 1 ? COLUMN_ORDER[colIdx + 1] : null;
            const isDropTarget = dropCol === col.status;

            return (
              <div
                key={col.status}
                onDragOver={(e) => {
                  if (readOnly) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropCol !== col.status) setDropCol(col.status);
                }}
                onDragLeave={() => {
                  if (dropCol === col.status) setDropCol(null);
                }}
                onDrop={(e) => handleDropOnColumn(e, col.status)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  padding: 8,
                  borderRadius: 8,
                  background: isDropTarget ? "var(--sb-accent-sage-soft)" : "var(--sb-bg-inset)",
                  border: isDropTarget
                    ? "1px dashed var(--sb-accent-sage)"
                    : "1px solid var(--sb-border-hairline)",
                  overflowY: "auto",
                  transition: "background-color 120ms ease, border-color 120ms ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "var(--sb-text-secondary)" }}>
                  <span>{col.label}</span>
                  <span>{colTasks.length}</span>
                </div>
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable={!readOnly}
                    className="nodrag"
                    onDragStart={(e) => {
                      e.stopPropagation();
                      setDraggingTaskId(t.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/spore-kanban-task", t.id);
                    }}
                    onDragEnd={() => {
                      setDraggingTaskId(null);
                      setDropCol(null);
                    }}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      background: "var(--sb-bg-surface)",
                      border: "1px solid var(--sb-border-hairline)",
                      fontSize: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      cursor: readOnly
                        ? "var(--sb-cursor-default, default)"
                        : "var(--sb-cursor-grab, grab)",
                      opacity: draggingTaskId === t.id ? 0.55 : 1,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 4 }}>
                      <strong style={{ fontSize: 12, wordBreak: "break-word" }}>{t.title}</strong>
                      {!readOnly && (
                        <button
                          type="button"
                          className="nodrag"
                          aria-label={`Hapus tugas ${t.title}`}
                          title="Hapus tugas"
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--sb-text-muted)",
                            fontSize: 11,
                            lineHeight: 1,
                            padding: "2px 4px",
                            cursor: "pointer",
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteTask(t.id, t.index);
                          }}
                        >
                          x
                        </button>
                      )}
                    </div>
                    {t.acceptance && (
                      <div style={{ fontSize: 11, color: "var(--sb-text-muted)", wordBreak: "break-word" }}>
                        {t.acceptance}
                      </div>
                    )}
                    {t.claimedByName && (
                      <div style={{ fontSize: 11, color: "var(--sb-status-agent)" }}>
                        Pelaksana: {t.claimedByName}
                      </div>
                    )}
                    {!readOnly && (
                      <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                        {prevStatus && (
                          <button
                            type="button"
                            className="nodrag"
                            title={`Pindah ke ${COLUMNS[colIdx - 1].label}`}
                            style={{
                              padding: "3px 6px",
                              borderRadius: 6,
                              border: "1px solid var(--sb-border-hairline)",
                              background: "transparent",
                              color: "var(--sb-text-secondary)",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveTask(t.id, t.raw, prevStatus);
                            }}
                          >
                            &lt;
                          </button>
                        )}
                        {nextStatus && (
                          <button
                            type="button"
                            className="nodrag"
                            title={`Pindah ke ${COLUMNS[colIdx + 1].label}`}
                            style={{
                              flex: 1,
                              padding: "3px 6px",
                              borderRadius: 6,
                              border: nextStatus === "done" ? "none" : "1px solid var(--sb-border-hairline)",
                              background: nextStatus === "done" ? "var(--sb-accent-sage)" : "var(--sb-bg-inset)",
                              color: nextStatus === "done" ? "#FFFFFF" : "var(--sb-text-primary)",
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveTask(t.id, t.raw, nextStatus);
                            }}
                          >
                            {COLUMNS[colIdx + 1].label} &gt;
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {!readOnly && (
          <form
            className="nodrag"
            onPointerDown={(e) => e.stopPropagation()}
            onSubmit={(e) => void handleCreateTask(e)}
            style={{ display: "flex", gap: 6, marginTop: 6 }}
          >
            <input
              type="text"
              className="nodrag"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Tambah tugas baru (manusia atau AI agent)..."
              style={{
                flex: 1,
                minWidth: 0,
                padding: "6px 8px",
                borderRadius: 6,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-inset)",
                fontSize: 12,
              }}
            />
            <input
              type="text"
              className="nodrag"
              value={taskAcceptance}
              onChange={(e) => setTaskAcceptance(e.target.value)}
              placeholder="Kriteria selesai (opsional)"
              style={{
                flex: 1,
                minWidth: 0,
                padding: "6px 8px",
                borderRadius: 6,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-inset)",
                fontSize: 12,
              }}
            />
            <button
              type="submit"
              className="nodrag"
              disabled={submitting}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                border: "none",
                background: "var(--sb-action-primary-bg)",
                color: "var(--sb-action-primary-text)",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Tambah
            </button>
          </form>
        )}
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">
            Seret atau klik tombol kolom untuk memindahkan tugas (AI agent maksimal sampai Tinjau)
          </span>
          <ItemTimestampTag itemMap={itemMap} />
        </div>
        <button type="button" className="sb-icon-btn nodrag" aria-label="Diskusi Kanban" onClick={() => onOpenComments(id)}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 4.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.2V11H4.5A1.5 1.5 0 013 9.5v-5z" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}

export const KanbanNode = memo(KanbanNodeInner);

export const kanbanItemKind: ItemKindDefinition = {
  type: "kanban",
  label: "Kanban",
  defaultSize: { width: 620, height: 340 },
  Component: KanbanNode,
  createDefault: (position, createdBy) => ({
    type: "kanban",
    x: position.x,
    y: position.y,
    title: "Papan Kanban",
    tasks: [],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "kanban",
      position,
      { width: 620, height: 340 },
      author,
      String(extra?.title ?? "Papan Kanban"),
    );
    map.set("tasks", new Y.Array<Y.Map<unknown>>());
    return map;
  },
  serializeForAgent: (data) => `[kanban] ${String(data.title ?? "Papan Kanban")}`,
  serializeYMapForAgent: (itemMap) => {
    const title = String(itemMap.get("title") ?? "Papan Kanban");
    const raw = itemMap.get("tasks");
    const items: string[] = [];
    if (raw instanceof Y.Array) {
      raw.toArray().forEach((entry) => {
        if (entry instanceof Y.Map) {
          items.push(`[${String(entry.get("status") ?? "todo")}] ${String(entry.get("title") ?? "")}`);
        }
      });
    }
    return `[kanban] ${title}: ${items.join("; ")}`;
  },
};
