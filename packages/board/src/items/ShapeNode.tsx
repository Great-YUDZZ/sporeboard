import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { NodeResizer, useUpdateNodeInternals, type NodeProps } from "@xyflow/react";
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
  const rotation = Number(itemMap.get("rotation") ?? 0) || 0;
  const nodeWidth = Number(itemMap.get("width") ?? 200);
  const nodeHeight = Number(itemMap.get("height") ?? 120);
  const [draftRotation, setDraftRotation] = useState<number | null>(null);
  const draftRotationRef = useRef<number | null>(null);
  const effectiveRotation = draftRotation ?? rotation;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [extremes, setExtremes] = useState<{
    anchors: Partial<Record<HandleSide, { x: number; y: number }>>;
    spanX: number;
    spanY: number;
  } | null>(null);
  const [textAnchor, setTextAnchor] = useState({ x: 50, y: 50 });

  // Ukur outline bentuk: titik ekstrem tiap sisi untuk titik panah bentuk Panah,
  // dan titik yang benar-benar berada di dalam bentuk untuk label.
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
      setExtremes(null);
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

    setExtremes({
      anchors: {
        left: { x: toPercent(minX, viewBox.width), y: toPercent(median(left.map((p) => p.y)), viewBox.height) },
        right: { x: toPercent(maxX, viewBox.width), y: toPercent(median(right.map((p) => p.y)), viewBox.height) },
        top: { x: toPercent(median(top.map((p) => p.x)), viewBox.width), y: toPercent(minY, viewBox.height) },
        bottom: { x: toPercent(median(bottom.map((p) => p.x)), viewBox.width), y: toPercent(maxY, viewBox.height) },
      },
      spanX: maxX - minX,
      spanY: maxY - minY,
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

  const isArrowShape = shapeDefinition.category === "Panah";

  // Titik koneksi bawaan stencil draw.io: untuk bentuk Panah inilah ujung depan
  // dan belakang yang dimaksud (mis. Circular Arrow: SW dan SE).
  const connectionAnchors = useMemo<
    Partial<Record<HandleSide, { x: number; y: number }>> | null
  >(() => {
    const connections = shapeDefinition.connections;
    if (!connections || connections.length === 0) return null;
    const points = connections
      .map((entry) => ({ x: entry.x * 100, y: entry.y * 100 }))
      .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (points.length === 0) return null;

    const allSides: HandleSide[] = ["left", "right", "top", "bottom"];
    const sideDistance = (point: { x: number; y: number }, side: HandleSide): number => {
      switch (side) {
        case "left":
          return Math.abs(point.x);
        case "right":
          return Math.abs(point.x - 100);
        case "top":
          return Math.abs(point.y);
        case "bottom":
          return Math.abs(point.y - 100);
      }
    };

    // Bentuk Panah cukup dua titik: ambil pasangan terjauh (ujung depan dan belakang).
    let chosen = points;
    if (isArrowShape && points.length > 2) {
      let best: [number, number] = [0, 1];
      let bestDistance = -1;
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const distance = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
          if (distance > bestDistance) {
            bestDistance = distance;
            best = [i, j];
          }
        }
      }
      chosen = [points[best[0]], points[best[1]]];
    }

    const limit = isArrowShape ? 2 : 4;
    const out: Partial<Record<HandleSide, { x: number; y: number }>> = {};
    const used = new Set<HandleSide>();
    for (const point of chosen) {
      if (used.size >= limit) break;
      const ordered = [...allSides].sort((a, b) => sideDistance(point, a) - sideDistance(point, b));
      const side = ordered.find((candidate) => !used.has(candidate));
      if (!side) break;
      used.add(side);
      out[side] = {
        x: Math.min(100, Math.max(0, point.x)),
        y: Math.min(100, Math.max(0, point.y)),
      };
    }
    return Object.keys(out).length > 0 ? out : null;
  }, [shapeDefinition, isArrowShape]);

  // Tanpa titik koneksi stencil: bentuk Panah memakai dua sisi sumbu panah,
  // bentuk lain memakai empat titik yang mengikuti outline.
  const baseAnchors = useMemo<Partial<Record<HandleSide, { x: number; y: number }>>>(() => {
    const symmetric: Partial<Record<HandleSide, { x: number; y: number }>> = {
      top: { x: 50, y: 0 },
      right: { x: 100, y: 50 },
      bottom: { x: 50, y: 100 },
      left: { x: 0, y: 50 },
    };
    if (connectionAnchors) return connectionAnchors;
    if (!extremes) return symmetric;
    if (!isArrowShape) return extremes.anchors;
    return extremes.spanX >= extremes.spanY
      ? { left: extremes.anchors.left, right: extremes.anchors.right }
      : { top: extremes.anchors.top, bottom: extremes.anchors.bottom };
  }, [connectionAnchors, isArrowShape, extremes]);

  const visibleSides = useMemo(() => Object.keys(baseAnchors) as HandleSide[], [baseAnchors]);

  // Titik panah ikut berputar bersama bentuk (rotasi dihitung di ruang piksel kartu).
  const rotatedAnchors = useMemo(() => {
    if (!effectiveRotation) return baseAnchors;
    const radians = (effectiveRotation * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const centerX = nodeWidth / 2;
    const centerY = nodeHeight / 2;
    const out: Partial<Record<HandleSide, { x: number; y: number }>> = {};
    for (const side of Object.keys(baseAnchors) as HandleSide[]) {
      const anchor = baseAnchors[side];
      if (!anchor) continue;
      const px = (anchor.x / 100) * nodeWidth;
      const py = (anchor.y / 100) * nodeHeight;
      const rx = centerX + (px - centerX) * cos - (py - centerY) * sin;
      const ry = centerY + (px - centerX) * sin + (py - centerY) * cos;
      out[side] = {
        x: Math.min(100, Math.max(0, (rx / nodeWidth) * 100)),
        y: Math.min(100, Math.max(0, (ry / nodeHeight) * 100)),
      };
    }
    return out;
  }, [baseAnchors, effectiveRotation, nodeWidth, nodeHeight]);

  // Posisi handle berubah mengikuti bentuk: minta React Flow mengukur ulang
  // agar garis panah ikut menempel ke titik yang baru.
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, rotatedAnchors, updateNodeInternals]);

  // Seret knob untuk memutar bentuk; Shift mengunci ke kelipatan 15 derajat.
  const startRotate = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (readOnly) return;
    e.stopPropagation();
    e.preventDefault();
    const nodeEl = e.currentTarget.closest(".react-flow__node") as HTMLElement | null;
    if (!nodeEl) return;
    const rect = nodeEl.getBoundingClientRect();
    const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const startPointerAngle = Math.atan2(e.clientY - center.y, e.clientX - center.x);
    const startRotation = effectiveRotation;
    draftRotationRef.current = startRotation;
    setDraftRotation(startRotation);

    const onMove = (ev: PointerEvent) => {
      const pointerAngle = Math.atan2(ev.clientY - center.y, ev.clientX - center.x);
      let degrees = startRotation + ((pointerAngle - startPointerAngle) * 180) / Math.PI;
      degrees = ((degrees % 360) + 360) % 360;
      if (ev.shiftKey) {
        degrees = Math.round(degrees / 15) * 15;
      } else {
        // Grid magnet: menempel ke kelipatan 90 derajat saat sudah dekat.
        const nearest90 = Math.round(degrees / 90) * 90;
        if (Math.abs(degrees - nearest90) <= 5) degrees = nearest90;
      }
      const rounded = Math.round(degrees);
      draftRotationRef.current = rounded;
      setDraftRotation(rounded);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      const finalRotation = draftRotationRef.current;
      draftRotationRef.current = null;
      setDraftRotation(null);
      if (finalRotation !== null) boardDoc.updateItemField(id, "rotation", finalRotation);
    };
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
  };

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

      {selected && !readOnly && (
        <button
          type="button"
          className="sb-rotate-knob nodrag"
          aria-label="Rotasi bentuk"
          title="Seret untuk memutar (menempel ke 90 derajat, Shift untuk kelipatan 15 derajat)"
          onPointerDown={startRotate}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M13 8a5 5 0 11-1.5-3.5M13 3v3h-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      <NodeHandles nodeId={id} anchors={rotatedAnchors} sides={visibleSides} />

      <svg
        ref={svgRef}
        className="sb-shape-node-svg"
        width="100%"
        height="100%"
        viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          inset: 0,
          overflow: "visible",
          pointerEvents: "none",
          transform: effectiveRotation ? `rotate(${effectiveRotation}deg)` : undefined,
          transformOrigin: "center",
        }}
        aria-hidden="true"
      >
        {shapeDefinition.render(stroke)}
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          pointerEvents: "none",
          transform: effectiveRotation ? `rotate(${effectiveRotation}deg)` : undefined,
          transformOrigin: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: `${textAnchor.x}%`,
            top: `${textAnchor.y}%`,
            transform: "translate(-50%, -50%)",
            width: "72%",
            display: "flex",
            justifyContent: "center",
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
