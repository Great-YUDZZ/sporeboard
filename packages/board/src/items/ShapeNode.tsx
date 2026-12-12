import { memo } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import type { ShapeKind } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { VotePill } from "../components/VotePill.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";

const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = [
  { kind: "rectangle", label: "Persegi" },
  { kind: "ellipse", label: "Elips" },
  { kind: "diamond", label: "Belah ketupat" },
];

function ShapeNodeInner({ id, data, selected }: NodeProps) {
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
  } = useBoardContext();

  const isEditing = !readOnly && activeEditItemId === id;

  const itemMap = nodeData.itemMap;
  const shapeKind = (String(itemMap.get("shapeKind") ?? "rectangle") as ShapeKind);
  const label = String(itemMap.get("label") ?? itemMap.get("title") ?? "Bentuk");

  const stroke = selected || connectSourceId === id ? "var(--sb-accent-sage)" : "var(--sb-border-strong)";

  return (
    <motion.div
      className={selected ? "sb-shape-node is-selected" : "sb-shape-node"}
      style={{ position: "relative", width: "100%", height: "100%", minWidth: 160, minHeight: 100 }}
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
        minWidth={150}
        minHeight={96}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <NodeHandles nodeId={id} />

      <svg
        width="100%"
        height="100%"
        viewBox="0 0 200 120"
        preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
        aria-hidden="true"
      >
        {shapeKind === "rectangle" && (
          <rect
            x="2"
            y="2"
            width="196"
            height="116"
            rx="12"
            fill="var(--sb-bg-surface)"
            stroke={stroke}
            strokeWidth={selected ? 2 : 1.5}
          />
        )}
        {shapeKind === "ellipse" && (
          <ellipse
            cx="100"
            cy="60"
            rx="98"
            ry="58"
            fill="var(--sb-bg-surface)"
            stroke={stroke}
            strokeWidth={selected ? 2 : 1.5}
          />
        )}
        {shapeKind === "diamond" && (
          <polygon
            points="100,2 198,60 100,118 2,60"
            fill="var(--sb-bg-surface)"
            stroke={stroke}
            strokeWidth={selected ? 2 : 1.5}
            strokeLinejoin="round"
          />
        )}
      </svg>

      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px 24px",
        }}
      >
        <input
          type="text"
          className={isEditing ? "nodrag" : undefined}
          value={label}
          readOnly={readOnly || !isEditing}
          tabIndex={isEditing ? 0 : -1}
          aria-label="Label bentuk"
          style={{
            width: "100%",
            textAlign: "center",
            border: "none",
            background: "transparent",
            fontSize: 13,
            fontWeight: 600,
            pointerEvents: isEditing ? "auto" : "none",
            color: "var(--sb-text-primary)",
          }}
          onChange={(e) => {
            boardDoc.updateItemField(id, "label", e.target.value);
            boardDoc.updateItemField(id, "title", e.target.value);
          }}
        />
      </div>

      {selected && !readOnly && (
        <div
          className="nodrag"
          style={{
            position: "absolute",
            top: -38,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 6px",
            borderRadius: 8,
            background: "var(--sb-bg-surface)",
            border: "1px solid var(--sb-border-hairline)",
            boxShadow: "var(--sb-shadow-card)",
            zIndex: 10,
          }}
        >
          {SHAPE_OPTIONS.map((opt) => (
            <button
              key={opt.kind}
              type="button"
              className="sb-icon-btn"
              style={{
                fontSize: 11,
                padding: "2px 6px",
                background: shapeKind === opt.kind ? "var(--sb-accent-sage-soft)" : "transparent",
                color: shapeKind === opt.kind ? "var(--sb-accent-sage)" : "var(--sb-text-secondary)",
              }}
              onClick={(e) => {
                e.stopPropagation();
                boardDoc.updateItemField(id, "shapeKind", opt.kind);
              }}
            >
              {opt.label}
            </button>
          ))}
          <VotePill itemId={id} itemMap={itemMap} />
          <button
            type="button"
            className="sb-icon-btn"
            aria-label="Diskusi bentuk"
            onClick={(e) => {
              e.stopPropagation();
              onOpenComments(id);
            }}
          >
            c
          </button>
          <button
            type="button"
            className="sb-icon-btn"
            aria-label="Hapus bentuk"
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.softDeleteItem(id);
            }}
          >
            x
          </button>
        </div>
      )}

      <ItemTimestampTag itemMap={itemMap} variant="floating" />
    </motion.div>
  );
}

export const ShapeNode = memo(ShapeNodeInner);

export const shapeItemKind: ItemKindDefinition = {
  type: "shape",
  label: "Bentuk",
  defaultSize: { width: 204, height: 120 },
  Component: ShapeNode,
  createDefault: (position, createdBy) => ({
    type: "shape",
    x: position.x,
    y: position.y,
    shapeKind: "rectangle",
    label: "Langkah alur",
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const label = String(extra?.label ?? "Langkah alur");
    const map = buildBaseItemMap(id, "shape", position, { width: 204, height: 120 }, author, label);
    map.set("shapeKind", String(extra?.shapeKind ?? "rectangle"));
    map.set("label", label);
    return map;
  },
  serializeForAgent: (data) => `[shape:${String(data.shapeKind ?? "rectangle")}] ${String(data.label ?? "")}`,
  serializeYMapForAgent: (itemMap) =>
    `[shape:${String(itemMap.get("shapeKind") ?? "rectangle")}] ${String(itemMap.get("label") ?? "")}`,
};
