import { memo, useState } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import type { ShapeKind } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { VotePill } from "../components/VotePill.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { findShapeDefinition, shapeViewBox, SHAPE_CATALOG, SHAPE_CATEGORIES } from "./shapeCatalog.js";

function ShapeNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const {
    boardDoc,
    readOnly,
    connectMode,
    activeEditItemId,
    onSetActiveEditItem,
    onOpenComments,
  } = useBoardContext();

  const isEditing = !readOnly && activeEditItemId === id;
  const [pickerOpen, setPickerOpen] = useState(false);

  const itemMap = nodeData.itemMap;
  const shapeKind = String(itemMap.get("shapeKind") ?? "rectangle") as ShapeKind;
  const shapeDefinition = findShapeDefinition(shapeKind);
  const viewBox = shapeViewBox(shapeDefinition);
  const labelPlacement = shapeDefinition.labelPlacement ?? "center";
  const label = String(itemMap.get("label") ?? itemMap.get("title") ?? "Bentuk");

  const stroke = selected ? "var(--sb-accent-sage)" : "var(--sb-border-strong)";

  return (
    <motion.div
      className={selected ? "sb-shape-node is-selected" : "sb-shape-node"}
      style={{ position: "relative", width: "100%", height: "100%", minWidth: 160, minHeight: 100, pointerEvents: "none" }}
      {...entryMotion}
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
        lineStyle={{ borderColor: "transparent" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <NodeHandles nodeId={id} />

      <svg
        className="sb-shape-node-svg"
        width="100%"
        height="100%"
        viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
        preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
        aria-hidden="true"
      >
        {shapeDefinition.render(stroke)}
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
          justifyContent: labelPlacement === "bottom" ? "flex-end" : "center",
          padding: labelPlacement === "bottom" ? "12px 16px 6px" : "16px 24px",
          pointerEvents: "none",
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
            pointerEvents: "auto",
          }}
        >
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="sb-icon-btn"
              style={{ fontSize: 11, padding: "2px 8px", gap: 4 }}
              aria-expanded={pickerOpen}
              aria-label="Pilih bentuk"
              title="Pilih bentuk diagram"
              onClick={(e) => {
                e.stopPropagation();
                setPickerOpen((open) => !open);
              }}
            >
              <svg width="14" height="10" viewBox={`0 0 ${viewBox.width} ${viewBox.height}`} aria-hidden="true">
                {shapeDefinition.render("currentColor")}
              </svg>
              Bentuk
            </button>
            {pickerOpen && (
              <div className="sb-shape-picker" role="dialog" aria-label="Katalog bentuk">
                {SHAPE_CATEGORIES.map((category) => (
                  <div key={category} className="sb-shape-picker-section">
                    <span className="sb-shape-picker-cat">{category}</span>
                    <div className="sb-shape-picker-grid">
                      {SHAPE_CATALOG.filter((entry) => entry.category === category).map((entry) => (
                        <button
                          key={entry.kind}
                          type="button"
                          className={`sb-shape-picker-item ${shapeKind === entry.kind ? "is-active" : ""}`}
                          title={entry.label}
                          aria-label={entry.label}
                          onClick={(e) => {
                            e.stopPropagation();
                            boardDoc.updateItemField(id, "shapeKind", entry.kind);
                            setPickerOpen(false);
                          }}
                        >
                          <svg
                            viewBox={`0 0 ${(entry.viewBox ?? { width: 200, height: 120 }).width} ${(entry.viewBox ?? { width: 200, height: 120 }).height}`}
                            width="38"
                            height="23"
                            aria-hidden="true"
                          >
                            {entry.render("currentColor")}
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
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
    const shapeKind = String(extra?.shapeKind ?? "rectangle") as ShapeKind;
    // Ukuran awal mengikuti proporsi bentuk aslinya agar tidak gepeng.
    const viewBox = shapeViewBox(findShapeDefinition(shapeKind));
    const scale = Math.min(2.5, Math.max(1, 180 / Math.max(viewBox.width, viewBox.height)));
    const width = Number(extra?.width ?? Math.round(viewBox.width * scale));
    const height = Number(extra?.height ?? Math.round(viewBox.height * scale));
    const map = buildBaseItemMap(
      id,
      "shape",
      position,
      { width: Math.max(120, width), height: Math.max(80, height) },
      author,
      label,
    );
    map.set("shapeKind", shapeKind);
    map.set("label", label);
    return map;
  },
  serializeForAgent: (data) => `[shape:${String(data.shapeKind ?? "rectangle")}] ${String(data.label ?? "")}`,
  serializeYMapForAgent: (itemMap) =>
    `[shape:${String(itemMap.get("shapeKind") ?? "rectangle")}] ${String(itemMap.get("label") ?? "")}`,
};
