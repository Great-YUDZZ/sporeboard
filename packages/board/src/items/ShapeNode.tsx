import { memo, useEffect, useRef, useState } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import type { ShapeKind } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { VotePill } from "../components/VotePill.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { findShapeDefinition, shapeViewBox, SHAPE_CATALOG, SHAPE_CATEGORIES } from "./shapeCatalog.js";
import type { HandleSide } from "../yjs/doc.js";
import { pickLabelAnchor } from "./shapeGeometry.js";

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
  const label = String(itemMap.get("label") ?? itemMap.get("title") ?? "Bentuk");

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [anchors, setAnchors] = useState<Partial<Record<HandleSide, { x: number; y: number }>> | null>(
    null,
  );
  const [textAnchor, setTextAnchor] = useState({ x: 50, y: 50 });

  // Ukur outline asli bentuk: titik panah diletakkan di titik ekstrem tiap sisi
  // dan label diletakkan di titik yang benar-benar berada di dalam bentuk.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const paths = Array.from(svg.querySelectorAll("path"));
    const points: Array<{ x: number; y: number }> = [];
    let longestPolygon: Array<{ x: number; y: number }> = [];
    let longestLength = -1;
    for (const path of paths) {
      const length = path.getTotalLength();
      if (!Number.isFinite(length) || length <= 0) continue;
      const steps = Math.max(24, Math.min(300, Math.round(length)));
      const polygon: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= steps; i += 1) {
        const point = path.getPointAtLength((i / steps) * length);
        polygon.push({ x: point.x, y: point.y });
        points.push({ x: point.x, y: point.y });
      }
      if (length > longestLength) {
        longestLength = length;
        longestPolygon = polygon;
      }
    }
    if (points.length === 0) {
      setAnchors(null);
      return;
    }
    const minX = Math.min(...points.map((p) => p.x));
    const maxX = Math.max(...points.map((p) => p.x));
    const minY = Math.min(...points.map((p) => p.y));
    const maxY = Math.max(...points.map((p) => p.y));
    const tolerance = Math.max(0.5, Math.min(maxX - minX, maxY - minY) * 0.02);
    const median = (values: number[]): number => {
      const sorted = [...values].sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length / 2)] ?? 0;
    };
    const left = points.filter((p) => p.x <= minX + tolerance);
    const right = points.filter((p) => p.x >= maxX - tolerance);
    const top = points.filter((p) => p.y <= minY + tolerance);
    const bottom = points.filter((p) => p.y >= maxY - tolerance);
    const toPercent = (value: number, total: number) => Math.min(100, Math.max(0, (value / total) * 100));

    setAnchors({
      left: { x: toPercent(minX, viewBox.width), y: toPercent(median(left.map((p) => p.y)), viewBox.height) },
      right: { x: toPercent(maxX, viewBox.width), y: toPercent(median(right.map((p) => p.y)), viewBox.height) },
      top: { x: toPercent(median(top.map((p) => p.x)), viewBox.width), y: toPercent(minY, viewBox.height) },
      bottom: { x: toPercent(median(bottom.map((p) => p.x)), viewBox.width), y: toPercent(maxY, viewBox.height) },
    });

    // Label: posisi khusus penulis stencil dipakai apa adanya, selain itu cari
    // titik di dalam bentuk.
    const labelAnchor = shapeDefinition.labelPosition
      ? {
          x: shapeDefinition.labelPosition.x * viewBox.width,
          y: shapeDefinition.labelPosition.y * viewBox.height,
        }
      : pickLabelAnchor(longestPolygon, { minX, minY, maxX, maxY });
    setTextAnchor({
      x: toPercent(labelAnchor.x, viewBox.width),
      y: toPercent(labelAnchor.y, viewBox.height),
    });
  }, [shapeKind, viewBox.width, viewBox.height, shapeDefinition]);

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

      <NodeHandles nodeId={id} anchors={anchors ?? undefined} />

      <svg
        ref={svgRef}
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
          position: "absolute",
          left: `${textAnchor.x}%`,
          top: `${textAnchor.y}%`,
          transform: "translate(-50%, -50%)",
          width: "72%",
          zIndex: 2,
          display: "flex",
          justifyContent: "center",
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
