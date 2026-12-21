import { memo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { buildSmoothPath } from "../edges/arrowGeometry.js";

const SKETCH_COLORS = ["#171715", "#26684E", "#1D4ED8", "#B45309"] as const;
const MAX_STROKES = 200;
const MAX_POINTS_PER_STROKE = 1200;

export interface SketchStroke {
  color: string;
  points: [number, number][];
}

export function readSketchStrokes(raw: unknown): SketchStroke[] {
  if (!Array.isArray(raw)) return [];
  const out: SketchStroke[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const color = typeof record.color === "string" ? record.color : SKETCH_COLORS[0];
    const points: [number, number][] = [];
    if (Array.isArray(record.points)) {
      for (const point of record.points) {
        if (!Array.isArray(point) || point.length < 2) continue;
        const x = Number(point[0]);
        const y = Number(point[1]);
        if (Number.isFinite(x) && Number.isFinite(y)) points.push([x, y]);
      }
    }
    if (points.length > 1) out.push({ color, points });
  }
  return out;
}

function strokePath(stroke: SketchStroke): string {
  return buildSmoothPath(stroke.points.map(([x, y]) => ({ x, y })));
}

// Kartu sketsa bebas: goresan disimpan sebagai titik di Y.Map, jadi ikut
// sinkron, tersimpan offline, dan undo per goresan.
function SketchNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const { boardDoc, readOnly } = useBoardContext();

  const itemMap = nodeData.itemMap;
  const strokes = readSketchStrokes(itemMap.get("strokes"));
  const [color, setColor] = useState<string>(SKETCH_COLORS[0]);
  const [draft, setDraft] = useState<[number, number][] | null>(null);
  const draftRef = useRef<[number, number][]>([]);

  const toLocal = (e: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      Math.round((e.clientX - rect.left) * 10) / 10,
      Math.round((e.clientY - rect.top) * 10) / 10,
    ];
  };

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (readOnly || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture tidak wajib untuk menggambar.
    }
    draftRef.current = [toLocal(e)];
    setDraft(draftRef.current);
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (draftRef.current.length === 0) return;
    const point = toLocal(e);
    const last = draftRef.current[draftRef.current.length - 1];
    if (Math.hypot(point[0] - last[0], point[1] - last[1]) < 1.5) return;
    if (draftRef.current.length >= MAX_POINTS_PER_STROKE) return;
    draftRef.current = [...draftRef.current, point];
    setDraft(draftRef.current);
  };

  const handlePointerUp = () => {
    const points = draftRef.current;
    draftRef.current = [];
    setDraft(null);
    if (readOnly || points.length < 2) return;
    boardDoc.transactLocal(() => {
      const current = readSketchStrokes(itemMap.get("strokes"));
      itemMap.set("strokes", [...current, { color, points }].slice(-MAX_STROKES));
      itemMap.set("updatedAt", Date.now());
    });
  };

  const undoLastStroke = () => {
    if (readOnly) return;
    boardDoc.transactLocal(() => {
      const current = readSketchStrokes(itemMap.get("strokes"));
      itemMap.set("strokes", current.slice(0, -1));
      itemMap.set("updatedAt", Date.now());
    });
  };

  const clearStrokes = () => {
    if (readOnly) return;
    boardDoc.transactLocal(() => {
      itemMap.set("strokes", []);
      itemMap.set("updatedAt", Date.now());
    });
  };

  return (
    <motion.div className={selected ? "sb-node-card is-selected" : "sb-node-card"} {...entryMotion}>
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={220}
        minHeight={160}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />
      <NodeHandles nodeId={id} />

      <div className="sb-node-header">
        <span className="sb-sketch-title">Sketsa</span>
        {!readOnly && (
          <div className="sb-sketch-tools">
            {SKETCH_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className={`sb-sketch-color ${color === swatch ? "is-active" : ""}`}
                style={{ background: swatch }}
                aria-label={`Warna ${swatch}`}
                title={`Warna ${swatch}`}
                onClick={() => setColor(swatch)}
              />
            ))}
            <button
              type="button"
              className="sb-icon-btn"
              aria-label="Hapus goresan terakhir"
              title="Hapus goresan terakhir"
              onClick={undoLastStroke}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 6.5h6a3 3 0 110 6H7M4 6.5L6.5 4M4 6.5L6.5 9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="sb-icon-btn"
              aria-label="Bersihkan sketsa"
              title="Bersihkan sketsa"
              onClick={clearStrokes}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="sb-icon-btn"
              aria-label="Hapus kartu sketsa"
              title="Hapus kartu sketsa"
              onClick={() => boardDoc.softDeleteItem(id)}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div className="sb-node-body sb-sketch-body">
        <svg
          className="sb-sketch-surface nodrag"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {strokes.map((stroke, index) => (
            <path
              key={index}
              d={strokePath(stroke)}
              fill="none"
              stroke={stroke.color}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {draft && draft.length > 1 && (
            <path
              d={buildSmoothPath(draft.map(([x, y]) => ({ x, y })))}
              fill="none"
              stroke={color}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.8}
            />
          )}
        </svg>
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">{strokes.length} goresan</span>
          <ItemTimestampTag itemMap={itemMap} />
        </div>
      </div>
    </motion.div>
  );
}

export const SketchNode = memo(SketchNodeInner);

export const sketchItemKind: ItemKindDefinition = {
  type: "sketch",
  label: "Sketsa",
  defaultSize: { width: 340, height: 260 },
  Component: SketchNode,
  createDefault: (position, createdBy) => ({
    type: "sketch",
    x: position.x,
    y: position.y,
    strokes: [],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "sketch",
      position,
      { width: 340, height: 260 },
      author,
      String(extra?.title ?? "Sketsa"),
    );
    map.set("strokes", Array.isArray(extra?.strokes) ? extra.strokes : []);
    return map;
  },
  serializeForAgent: (data) =>
    `[sketch] ${Array.isArray(data.strokes) ? data.strokes.length : 0} goresan`,
  serializeYMapForAgent: (itemMap) =>
    `[sketch] ${readSketchStrokes(itemMap.get("strokes")).length} goresan`,
};
