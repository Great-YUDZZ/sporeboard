import { memo, useMemo, useState, type FormEvent } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import * as Y from "yjs";
import type { TaskStatus } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { generateClientId } from "../yjs/doc.js";

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "Belum" },
  { status: "doing", label: "Dikerjakan" },
  { status: "review", label: "Tinjau" },
  { status: "done", label: "Selesai" },
];

function KanbanNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const {
    boardDoc,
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
  const title = String(itemMap.get("title") ?? "Tugas agent");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAcceptance, setTaskAcceptance] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
        });
      }
      setTaskTitle("");
      setTaskAcceptance("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkDone = async (taskId: string, raw: Y.Map<unknown>) => {
    if (readOnly) return;
    if (onKanbanHumanAction) {
      await onKanbanHumanAction("mark_done", id, { taskId });
    } else {
      boardDoc.transactLocal(() => {
        raw.set("status", "done");
      });
    }
  };

  const handleReopen = async (taskId: string, raw: Y.Map<unknown>) => {
    if (readOnly) return;
    if (onKanbanHumanAction) {
      await onKanbanHumanAction("reopen", id, { taskId });
    } else {
      boardDoc.transactLocal(() => {
        raw.set("status", "todo");
        raw.set("claimedBy", "");
        raw.set("claimedByName", "");
        raw.set("claimedAt", 0);
      });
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
        minWidth={460}
        minHeight={260}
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
          aria-label="Judul papan tugas agent"
          onChange={(e) => boardDoc.updateItemField(id, "title", e.target.value)}
        />
        <span className="sb-agent-ring-badge">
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

      <div
        className={isEditing ? "sb-node-body nodrag nowheel" : "sb-node-body"}
        onPointerDown={isEditing ? (e) => e.stopPropagation() : undefined}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, flex: 1, minHeight: 140 }}>
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  padding: 8,
                  borderRadius: 8,
                  background: "var(--sb-bg-inset)",
                  border: "1px solid var(--sb-border-hairline)",
                  overflowY: "auto",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "var(--sb-text-secondary)" }}>
                  <span>{col.label}</span>
                  <span>{colTasks.length}</span>
                </div>
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      background: "var(--sb-bg-surface)",
                      border: "1px solid var(--sb-border-hairline)",
                      fontSize: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <strong style={{ fontSize: 12 }}>{t.title}</strong>
                    {t.acceptance && (
                      <div style={{ fontSize: 11, color: "var(--sb-text-muted)" }}>{t.acceptance}</div>
                    )}
                    {t.claimedByName && (
                      <div style={{ fontSize: 11, color: "var(--sb-status-agent)" }}>
                        Diklaim: {t.claimedByName}
                      </div>
                    )}
                    {!readOnly && col.status === "review" && (
                      <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                        <button
                          type="button"
                          style={{
                            flex: 1,
                            padding: "4px 6px",
                            borderRadius: 6,
                            border: "none",
                            background: "var(--sb-accent-sage)",
                            color: "#FFFFFF",
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                          onClick={() => void handleMarkDone(t.id, t.raw)}
                        >
                          Tandai selesai
                        </button>
                        <button
                          type="button"
                          style={{
                            padding: "4px 6px",
                            borderRadius: 6,
                            border: "1px solid var(--sb-border-hairline)",
                            background: "transparent",
                            fontSize: 11,
                            cursor: "pointer",
                          }}
                          onClick={() => void handleReopen(t.id, t.raw)}
                        >
                          Ulang
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {!readOnly && (
          <form onSubmit={(e) => void handleCreateTask(e)} style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Tambah tugas baru untuk agent..."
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
        <span>Hanya manusia yang dapat memindahkan tugas ke Selesai</span>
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
  label: "Tugas agent",
  defaultSize: { width: 580, height: 320 },
  Component: KanbanNode,
  createDefault: (position, createdBy) => ({
    type: "kanban",
    x: position.x,
    y: position.y,
    title: "Tugas agent",
    tasks: [],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "kanban",
      position,
      { width: 580, height: 320 },
      author,
      String(extra?.title ?? "Tugas agent"),
    );
    map.set("tasks", new Y.Array<Y.Map<unknown>>());
    return map;
  },
  serializeForAgent: (data) => `[kanban] ${String(data.title ?? "Tugas agent")}`,
  serializeYMapForAgent: (itemMap) => {
    const title = String(itemMap.get("title") ?? "Tugas agent");
    const raw = itemMap.get("tasks");
    const items: string[] = [];
    if (raw instanceof Y.Array) {
      raw.toArray().forEach((t) => {
        if (t instanceof Y.Map) {
          items.push(`${String(t.get("title") ?? "")} (${String(t.get("status") ?? "todo")})`);
        }
      });
    }
    return `[kanban] ${title}: ${items.join("; ")}`;
  },
};
