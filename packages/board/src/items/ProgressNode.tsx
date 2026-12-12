import { memo, useMemo } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import * as Y from "yjs";
import type { ProgressStatus } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { VotePill } from "../components/VotePill.js";
import { CollaborativeNoteEditor } from "../editor/CollaborativeNoteEditor.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";

const STATUS_META: Record<ProgressStatus, { label: string; dotColor: string; bg: string; fg: string }> = {
  idea: {
    label: "Ide",
    dotColor: "var(--sb-text-secondary)",
    bg: "var(--sb-bg-inset)",
    fg: "var(--sb-text-secondary)",
  },
  progress: {
    label: "Kemajuan",
    dotColor: "var(--sb-accent-sage)",
    bg: "var(--sb-accent-sage-soft)",
    fg: "var(--sb-accent-sage)",
  },
  blocker: {
    label: "Hambatan",
    dotColor: "var(--sb-status-blocker)",
    bg: "var(--sb-status-blocker-bg)",
    fg: "var(--sb-status-blocker)",
  },
  resolved: {
    label: "Selesai",
    dotColor: "var(--sb-accent-sage)",
    bg: "var(--sb-accent-sage-soft)",
    fg: "var(--sb-accent-sage)",
  },
};

function ProgressNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const bodyScrollRef = useHoverScrollRef();
  const {
    boardDoc,
    awareness,
    readOnly,
    editingPeersByItem,
    connectMode,
    connectSourceId,
    activeEditItemId,
    onSetEditingItem,
    onSetActiveEditItem,
    onNodeTapForConnect,
    onOpenComments,
  } = useBoardContext();

  const isEditing = !readOnly && activeEditItemId === id;

  const itemMap = nodeData.itemMap;
  const title = String(itemMap.get("title") ?? "Pembaruan progres");
  const status = (String(itemMap.get("status") ?? "progress") as ProgressStatus);
  const meta = STATUS_META[status] ?? STATUS_META.progress;
  const isAgent = Boolean(itemMap.get("isAgent"));
  const ownerName = String(itemMap.get("ownerName") ?? itemMap.get("createdByName") ?? "Anggota");
  const typingPeers = editingPeersByItem[id] ?? [];

  const yText = useMemo(() => {
    const existing = itemMap.get("text");
    if (existing instanceof Y.Text) return existing;
    const created = new Y.Text();
    if (typeof existing === "string" && existing.length > 0) {
      created.insert(0, existing);
    }
    boardDoc.transactLocal(() => {
      itemMap.set("text", created);
    });
    return created;
  }, [itemMap, boardDoc]);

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
        minHeight={150}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <NodeHandles nodeId={id} />

      <div className="sb-node-header">
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "2px 8px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 600,
              background: meta.bg,
              color: meta.fg,
            }}
          >
            <span className="sb-status-dot" style={{ background: meta.dotColor }} />
            <select
              className="nodrag"
              value={status}
              disabled={readOnly}
              aria-label="Status kartu progres"
              style={{
                border: "none",
                background: "transparent",
                color: "inherit",
                fontSize: 11,
                fontWeight: 600,
                cursor: readOnly ? "default" : "pointer",
              }}
              onChange={(e) => boardDoc.updateItemField(id, "status", e.target.value as ProgressStatus)}
            >
              <option value="idea">Ide</option>
              <option value="progress">Kemajuan</option>
              <option value="blocker">Hambatan</option>
              <option value="resolved">Selesai</option>
            </select>
          </span>
        </div>

        <input
          type="text"
          className={isEditing ? "sb-node-title-input nodrag" : "sb-node-title-input"}
          value={title}
          readOnly={readOnly || !isEditing}
          tabIndex={isEditing ? 0 : -1}
          style={isEditing ? undefined : { pointerEvents: "none" }}
          aria-label="Judul progres atau hambatan"
          onChange={(e) => boardDoc.updateItemField(id, "title", e.target.value)}
        />

        {!readOnly && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Hapus kartu progres"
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
        <CollaborativeNoteEditor
          yText={yText}
          awareness={awareness}
          undoManager={boardDoc.undoManager}
          readOnly={readOnly}
          interactive={isEditing}
          placeholderText="Catat detail ide, kemajuan, atau hambatan yang sedang dihadapi..."
          onFocusChange={(focused) => onSetEditingItem(focused ? id : null)}
          onLocalContentChange={() => boardDoc.scheduleItemContentTouch(id)}
        />
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          {isAgent && (
            <span className="sb-agent-ring-badge">
              <span className="sb-agent-ring-dot" aria-hidden="true" />
              agent
            </span>
          )}
          <span className="sb-node-footer-author">{ownerName}</span>
          <ItemTimestampTag itemMap={itemMap} />
          {typingPeers.length > 0 && (
            <span className="sb-typing-pill">{typingPeers[0].user.name} mengetik</span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <VotePill itemId={id} itemMap={itemMap} />
          <button type="button" className="sb-icon-btn nodrag" aria-label="Diskusi kartu" onClick={() => onOpenComments(id)}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.2V11H4.5A1.5 1.5 0 013 9.5v-5z" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export const ProgressNode = memo(ProgressNodeInner);

export const progressItemKind: ItemKindDefinition = {
  type: "progress",
  label: "Progres & Hambatan",
  defaultSize: { width: 296, height: 196 },
  Component: ProgressNode,
  createDefault: (position, createdBy) => ({
    type: "progress",
    x: position.x,
    y: position.y,
    status: "progress",
    title: "Kemajuan terbaru",
    text: "",
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "progress",
      position,
      { width: 296, height: 196 },
      author,
      String(extra?.title ?? "Kemajuan terbaru"),
    );
    map.set("status", String(extra?.status ?? "progress"));
    map.set("ownerName", String(extra?.ownerName ?? author.name));
    const yText = new Y.Text();
    if (typeof extra?.text === "string" && extra.text.length > 0) {
      yText.insert(0, extra.text);
    }
    map.set("text", yText);
    return map;
  },
  serializeForAgent: (data) =>
    `[progress:${String(data.status ?? "progress")}] ${String(data.title ?? "")}: ${String(data.text ?? "")}`,
  serializeYMapForAgent: (itemMap) => {
    const status = String(itemMap.get("status") ?? "progress");
    const title = String(itemMap.get("title") ?? "");
    const rawText = itemMap.get("text");
    const body = rawText instanceof Y.Text ? rawText.toString() : String(rawText ?? "");
    return `[progress:${status}] ${title}: ${body}`;
  },
};
