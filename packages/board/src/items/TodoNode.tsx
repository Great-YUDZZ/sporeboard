import { memo, useMemo, useState, type FormEvent } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import * as Y from "yjs";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { VotePill } from "../components/VotePill.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { generateClientId } from "../yjs/doc.js";

function TodoNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const bodyScrollRef = useHoverScrollRef();
  const {
    boardDoc,
    readOnly,
    connectMode,
    connectSourceId,
    activeEditItemId,
    onSetActiveEditItem,
    onNodeTapForConnect,
    onOpenComments,
  } = useBoardContext();

  const isEditing = !readOnly && activeEditItemId === id;

  const itemMap = nodeData.itemMap;
  const title = String(itemMap.get("title") ?? "Daftar kerja");
  const [newTaskText, setNewTaskText] = useState("");

  const todosArray = useMemo(() => {
    const existing = itemMap.get("todos");
    if (existing instanceof Y.Array) return existing as Y.Array<Y.Map<unknown>>;
    const arr = new Y.Array<Y.Map<unknown>>();
    boardDoc.transactLocal(() => {
      itemMap.set("todos", arr);
    });
    return arr;
  }, [itemMap, boardDoc]);

  const rows = todosArray.toArray().map((m, idx) => ({
    index: idx,
    id: String(m.get("id") ?? idx),
    text: String(m.get("text") ?? ""),
    done: Boolean(m.get("done")),
    raw: m,
  }));

  const doneCount = rows.filter((r) => r.done).length;

  const handleAddRow = (e: FormEvent) => {
    e.preventDefault();
    const clean = newTaskText.trim();
    if (!clean || readOnly) return;
    boardDoc.transactLocal(() => {
      const entry = new Y.Map<unknown>();
      entry.set("id", generateClientId("td"));
      entry.set("text", clean);
      entry.set("done", false);
      todosArray.push([entry]);
      itemMap.set("updatedAt", Date.now());
    });
    setNewTaskText("");
  };

  const handleMove = (fromIdx: number, toIdx: number) => {
    if (readOnly || toIdx < 0 || toIdx >= todosArray.length) return;
    const src = todosArray.get(fromIdx);
    const copy = new Y.Map<unknown>();
    copy.set("id", String(src.get("id") ?? generateClientId("td")));
    copy.set("text", String(src.get("text") ?? ""));
    copy.set("done", Boolean(src.get("done")));
    boardDoc.transactLocal(() => {
      todosArray.delete(fromIdx, 1);
      todosArray.insert(toIdx, [copy]);
      itemMap.set("updatedAt", Date.now());
    });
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
        minWidth={240}
        minHeight={170}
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
          aria-label="Judul daftar kerja"
          onChange={(e) => boardDoc.updateItemField(id, "title", e.target.value)}
        />
        <span style={{ fontSize: 11, fontWeight: 600, color: "var(--sb-accent-sage)" }}>
          {doneCount}/{rows.length}
        </span>
        {!readOnly && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Hapus daftar kerja"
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
        ref={bodyScrollRef}
        className={isEditing ? "sb-node-body nodrag" : "sb-node-body"}
        onPointerDown={isEditing ? (e) => e.stopPropagation() : undefined}
      >
        <div style={{ width: "100%", height: 4, borderRadius: 999, background: "var(--sb-bg-inset)", overflow: "hidden" }}>
          <div
            style={{
              width: rows.length > 0 ? `${Math.round((doneCount / rows.length) * 100)}%` : "0%",
              height: "100%",
              background: "var(--sb-accent-sage)",
              transition: "width 140ms var(--sb-ease)",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {rows.map((row) => (
            <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                className="nodrag"
                checked={row.done}
                disabled={readOnly}
                aria-label={`Tandai ${row.text}`}
                onChange={(e) => {
                  boardDoc.transactLocal(() => {
                    row.raw.set("done", e.target.checked);
                    itemMap.set("updatedAt", Date.now());
                  });
                }}
              />
              <input
                type="text"
                value={row.text}
                readOnly={readOnly || !isEditing}
                tabIndex={isEditing ? 0 : -1}
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: "none",
                  background: "transparent",
                  fontSize: 13,
                  pointerEvents: isEditing ? "auto" : "none",
                  textDecoration: row.done ? "line-through" : "none",
                  color: row.done ? "var(--sb-text-muted)" : "var(--sb-text-primary)",
                }}
                onChange={(e) => {
                  boardDoc.transactLocal(() => {
                    row.raw.set("text", e.target.value);
                    itemMap.set("updatedAt", Date.now());
                  });
                }}
              />
              {!readOnly && (
                <div style={{ display: "inline-flex", gap: 2 }}>
                  <button
                    type="button"
                    className="sb-icon-btn"
                    style={{ minWidth: 22, minHeight: 22, fontSize: 10 }}
                    aria-label="Naikkan urutan"
                    disabled={row.index === 0}
                    onClick={() => handleMove(row.index, row.index - 1)}
                  >
                    ^
                  </button>
                  <button
                    type="button"
                    className="sb-icon-btn"
                    style={{ minWidth: 22, minHeight: 22, fontSize: 10 }}
                    aria-label="Hapus item daftar"
                    onClick={() => {
                      boardDoc.transactLocal(() => {
                        todosArray.delete(row.index, 1);
                        itemMap.set("updatedAt", Date.now());
                      });
                    }}
                  >
                    x
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {!readOnly && (
          <form onSubmit={handleAddRow} style={{ display: "flex", gap: 6, marginTop: "auto" }}>
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Tambah item..."
              style={{
                flex: 1,
                minWidth: 0,
                padding: "5px 8px",
                borderRadius: 6,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-inset)",
                fontSize: 12,
              }}
            />
            <button
              type="submit"
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-surface)",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              +
            </button>
          </form>
        )}
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">Daftar kerja</span>
          <ItemTimestampTag itemMap={itemMap} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <VotePill itemId={id} itemMap={itemMap} />
          <button type="button" className="sb-icon-btn nodrag" aria-label="Buka diskusi" onClick={() => onOpenComments(id)}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.2V11H4.5A1.5 1.5 0 013 9.5v-5z" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export const TodoNode = memo(TodoNodeInner);

export const todoItemKind: ItemKindDefinition = {
  type: "todo",
  label: "Daftar kerja",
  defaultSize: { width: 276, height: 224 },
  Component: TodoNode,
  createDefault: (position, createdBy) => ({
    type: "todo",
    x: position.x,
    y: position.y,
    title: "Daftar kerja",
    todos: [],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "todo",
      position,
      { width: 276, height: 224 },
      author,
      String(extra?.title ?? "Daftar kerja"),
    );
    const arr = new Y.Array<Y.Map<unknown>>();
    // Template papan boleh mengisi daftar awal lewat extra.todos, selain itu
    // tetap dibuat satu langkah contoh agar kartu tidak kosong.
    const requested = Array.isArray(extra?.todos) ? extra.todos : [];
    const initialTexts = requested
      .map((entry) => String(entry).trim())
      .filter((entry) => entry.length > 0);
    if (initialTexts.length === 0) initialTexts.push("Langkah pertama");
    for (const text of initialTexts) {
      const entry = new Y.Map<unknown>();
      entry.set("id", generateClientId("td"));
      entry.set("text", text);
      entry.set("done", false);
      arr.push([entry]);
    }
    map.set("todos", arr);
    return map;
  },
  serializeForAgent: (data) => `[todo] ${String(data.title ?? "")}`,
  serializeYMapForAgent: (itemMap) => {
    const title = String(itemMap.get("title") ?? "");
    const raw = itemMap.get("todos");
    const list: string[] = [];
    if (raw instanceof Y.Array) {
      raw.toArray().forEach((entry) => {
        if (entry instanceof Y.Map) {
          list.push(`${Boolean(entry.get("done")) ? "[x]" : "[ ]"} ${String(entry.get("text") ?? "")}`);
        }
      });
    }
    return `[todo] ${title}: ${list.join("; ")}`;
  },
};
