import { memo, useState } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";

// Frame: wadah berjudul untuk mengelompokkan item (batas sistem, modul, swimlane).
// Item di dalamnya menjadi child node React Flow dengan parentId, jadi ikut
// bergeser saat frame digeser. Badan frame transparan agar klik tetap tembus
// ke item di dalamnya; frame dipilih dan digeser lewat judulnya.
function FrameNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const { boardDoc, readOnly, onUngroupFrame } = useBoardContext();
  const [editing, setEditing] = useState(false);

  const itemMap = nodeData.itemMap;
  const title = String(itemMap.get("title") ?? "Frame");

  return (
    <motion.div className={`sb-frame-node ${selected ? "is-selected" : ""}`} {...entryMotion}>
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={220}
        minHeight={140}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <div className="sb-frame-header">
        <input
          className={editing ? "sb-frame-title-input nodrag" : "sb-frame-title-input"}
          value={title}
          readOnly={readOnly || !editing}
          aria-label="Judul frame"
          onChange={(e) => boardDoc.updateItemField(id, "title", e.target.value)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!readOnly) setEditing(true);
          }}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Escape") {
              setEditing(false);
              e.currentTarget.blur();
            }
          }}
        />
        {!readOnly && (
          <div style={{ display: "flex", gap: 2 }}>
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Lepas kelompok"
              title="Lepas kelompok dan hapus frame"
              onClick={(e) => {
                e.stopPropagation();
                onUngroupFrame?.(id);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 10l-1.5 1.5a2.5 2.5 0 01-3.5-3.5L3 6M10 6l1.5-1.5a2.5 2.5 0 013.5 3.5L13 10" strokeLinecap="round" />
                <path d="M6.5 9.5l3-3" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Hapus frame"
              title="Hapus frame beserta isinya"
              onClick={(e) => {
                e.stopPropagation();
                boardDoc.softDeleteItem(id);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export const FrameNode = memo(FrameNodeInner);

export const frameItemKind: ItemKindDefinition = {
  type: "frame",
  label: "Frame",
  defaultSize: { width: 420, height: 320 },
  Component: FrameNode,
  createDefault: (position, createdBy) => ({
    type: "frame",
    x: position.x,
    y: position.y,
    title: "Frame baru",
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const width = Number(extra?.width ?? 420);
    const height = Number(extra?.height ?? 320);
    return buildBaseItemMap(
      id,
      "frame",
      position,
      { width, height },
      author,
      String(extra?.title ?? "Frame baru"),
    );
  },
  serializeForAgent: (data) => `[frame] ${String(data.title ?? "")}`,
  serializeYMapForAgent: (itemMap) => `[frame] ${String(itemMap.get("title") ?? "")}`,
};
