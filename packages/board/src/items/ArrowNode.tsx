import { memo, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { type NodeProps, useReactFlow } from "@xyflow/react";
import { motion } from "motion/react";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import {
  buildArrowHeadPath,
  buildPolylinePath,
  buildSmoothPath,
  findSnapTarget,
  nearestSegmentIndex,
  orthogonalizePoints,
  polylineMidpoint,
  shapeFromControlPoints,
  sideAnchor,
  type FlowPoint,
  type NodeRect,
} from "../edges/arrowGeometry.js";
import { dashArrayForStrokeStyle } from "../edges/ArrowStyleControls.js";
import { useActivePointKeys } from "../edges/useActivePointKeys.js";
import {
  readEdgeHeadType,
  readEdgeOpacity,
  readEdgePathType,
  readEdgeStrokeStyle,
  readEdgeStrokeWidth,
  type HandleSide,
} from "../yjs/doc.js";
import { normalizeHexColor } from "../theme/cursorColor.js";

function readPoints(raw: unknown): FlowPoint[] {
  if (!Array.isArray(raw)) return [];
  const out: FlowPoint[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const x = Number(entry[0]);
    const y = Number(entry[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) out.push({ x, y });
  }
  return out;
}

function serializePoints(points: FlowPoint[]): [number, number][] {
  return points.map((p) => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]);
}

// Panah bebas: bukan kartu, jadi tidak punya header atau isi. Hanya jalur SVG
// dengan area interaksi tipis agar tetap bisa dipilih dan digeser, plus titik
// kontrol yang bisa diseret, ditambah, dan dihapus saat panah dipilih.
function ArrowNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const { boardDoc, author, readOnly } = useBoardContext();
  const rf = useReactFlow();

  const [draftPoints, setDraftPoints] = useState<FlowPoint[] | null>(null);
  const draftPointsRef = useRef<FlowPoint[] | null>(null);
  const [activePoint, setActivePoint] = useState<number | null>(null);

  const itemMap = nodeData.itemMap;
  // Dibaca langsung tiap render: Y.Map berubah di tempat tanpa ganti referensi.
  const storedPoints = readPoints(itemMap.get("points"));
  const points = draftPoints ?? storedPoints;

  const pathType = readEdgePathType(itemMap.get("pathType"));
  const headType = readEdgeHeadType(itemMap.get("headType"));
  const strokeWidth = readEdgeStrokeWidth(itemMap.get("strokeWidth"));
  const strokeStyle = readEdgeStrokeStyle(itemMap.get("strokeStyle"));
  const opacity = readEdgeOpacity(itemMap.get("opacity"));

  const rawStroke = itemMap.get("strokeColor");
  const rawColor = itemMap.get("color");
  const strokeColor =
    normalizeHexColor(typeof rawStroke === "string" ? rawStroke : null) ??
    normalizeHexColor(typeof rawColor === "string" ? rawColor : null) ??
    author.color;
  const label = String(itemMap.get("label") ?? "");

  const renderPoints = pathType === "elbow" ? orthogonalizePoints(points) : points;
  const path = pathType === "round" ? buildSmoothPath(renderPoints) : buildPolylinePath(renderPoints);
  const tip = renderPoints[renderPoints.length - 1] ?? { x: 0, y: 0 };
  const beforeTip = renderPoints[renderPoints.length - 2] ?? tip;
  const endAngle = Math.atan2(tip.y - beforeTip.y, tip.x - beforeTip.x);
  const headPath = buildArrowHeadPath(tip, endAngle, headType);
  const mid = polylineMidpoint(points);

  // Batasi jumlah dot tampilan agar panah panjang tetap enak diedit.
  const dotIndices = useMemo(() => {
    const count = points.length;
    if (count <= 8) return points.map((_, i) => i);
    const step = Math.ceil(count / 8);
    const out: number[] = [];
    for (let i = 0; i < count; i += step) out.push(i);
    if (out[out.length - 1] !== count - 1) out.push(count - 1);
    return out;
  }, [points.length]);

  // Konversi koordinat layar ke koordinat lokal node (relatif pojok kiri atas kartu).
  const toLocalPoint = (clientX: number, clientY: number, element: Element): FlowPoint | null => {
    const nodeEl = element.closest(".react-flow__node");
    if (!nodeEl) return null;
    const rect = nodeEl.getBoundingClientRect();
    const zoom = rf.getZoom() || 1;
    return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom };
  };

  const removePoint = (index: number) => {
    if (readOnly) return;
    if (points.length <= 2 || index < 0 || index >= points.length) return;
    const next = points.filter((_, i) => i !== index);
    boardDoc.updateItemField(id, "points", serializePoints(next));
  };

  useActivePointKeys(activePoint, () => setActivePoint(null), removePoint);

  // Saat ujung panah bebas dilepas di atas kartu: ujung menempel ke sisi kartu,
  // dan bila kedua ujung berada di kartu berbeda, panah berubah jadi panah hifa.
  const resolveAttachmentOnRelease = (finalPoints: FlowPoint[]): FlowPoint[] => {
    const self = rf.getNode(id);
    if (!self) return finalPoints;
    const originX = self.position.x;
    const originY = self.position.y;
    const absolute = finalPoints.map((p) => ({ x: p.x + originX, y: p.y + originY }));
    const rects: NodeRect[] = rf.getNodes().map((n) => ({
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      width: n.measured?.width ?? Number(n.style?.width ?? 260),
      height: n.measured?.height ?? Number(n.style?.height ?? 160),
    }));
    const startSnap = findSnapTarget(rects, absolute[0], 30, id);
    const endSnap = findSnapTarget(rects, absolute[absolute.length - 1], 30, id);

    if (startSnap && endSnap && startSnap.nodeId !== endSnap.nodeId) {
      const startRect = rects.find((r) => r.id === startSnap.nodeId);
      const endRect = rects.find((r) => r.id === endSnap.nodeId);
      if (startRect && endRect) {
        const startAnchor = sideAnchor(startRect, startSnap.side);
        const endAnchor = sideAnchor(endRect, endSnap.side);
        const shape = shapeFromControlPoints([
          startAnchor,
          ...absolute.slice(1, -1),
          endAnchor,
        ]);
        boardDoc.transactLocal(() => {
          const edgeId = boardDoc.createEdge(
            startSnap.nodeId,
            endSnap.nodeId,
            "",
            author.userId,
            startSnap.side,
            endSnap.side,
            strokeColor,
            shape,
          );
          const edgeMap = edgeId ? boardDoc.edges.get(edgeId) : null;
          if (edgeMap) {
            for (const key of [
              "strokeWidth",
              "strokeStyle",
              "headType",
              "pathType",
              "opacity",
              "strokeColor",
              "layer",
              "label",
              "link",
            ]) {
              const value = itemMap.get(key);
              if (value !== undefined && value !== null) edgeMap.set(key, value);
            }
          }
          // Satu transaksi: undo mengembalikan panah bebas dan menghapus edge baru.
          const item = boardDoc.items.get(id);
          if (item) {
            item.set("deleted", true);
            item.set("deletedAt", Date.now());
          }
        });
      }
      return finalPoints;
    }

    // Hanya satu ujung yang dekat kartu: rekatkan ujung itu ke sisi terdekat.
    const next = [...finalPoints];
    const snapPoint = (snap: { nodeId: string; side: HandleSide } | null, index: number) => {
      if (!snap) return;
      const rect = rects.find((r) => r.id === snap.nodeId);
      if (!rect) return;
      const anchor = sideAnchor(rect, snap.side);
      next[index] = { x: anchor.x - originX, y: anchor.y - originY };
    };
    snapPoint(startSnap, 0);
    snapPoint(endSnap, next.length - 1);
    return next;
  };

  const startPointDrag = (e: ReactPointerEvent<HTMLButtonElement>, index: number) => {
    if (readOnly) return;
    e.stopPropagation();
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      removePoint(index);
      return;
    }
    const dotEl = e.currentTarget;
    const base = points;
    draftPointsRef.current = base;
    setDraftPoints(base);

    const onMove = (ev: PointerEvent) => {
      const local = toLocalPoint(ev.clientX, ev.clientY, dotEl);
      if (!local) return;
      const current = draftPointsRef.current ?? base;
      const next = [...current];
      next[index] = local;
      draftPointsRef.current = next;
      setDraftPoints(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      const finalPoints = draftPointsRef.current;
      draftPointsRef.current = null;
      setDraftPoints(null);
      if (!finalPoints) return;
      const attached = resolveAttachmentOnRelease(finalPoints);
      const item = boardDoc.items.get(id);
      if (item && !item.get("deleted")) {
        boardDoc.updateItemField(id, "points", serializePoints(attached));
      }
    };
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
  };

  // Klik dua kali di jalur menyisipkan titik baru pada segmen terdekat.
  const handlePathDoubleClick = (e: ReactMouseEvent<SVGPathElement>) => {
    if (readOnly) return;
    e.stopPropagation();
    e.preventDefault();
    const local = toLocalPoint(e.clientX, e.clientY, e.currentTarget);
    if (!local) return;
    const segment = nearestSegmentIndex(points, local);
    const next = [...points];
    next.splice(Math.min(segment + 1, points.length), 0, local);
    boardDoc.updateItemField(id, "points", serializePoints(next));
  };

  return (
    <motion.div className="sb-arrow-node" {...entryMotion}>
      <svg className="sb-arrow-node-svg" aria-hidden={!selected}>
        <path
          d={path}
          fill="none"
          stroke={strokeColor}
          strokeWidth={selected ? strokeWidth + 0.75 : strokeWidth}
          strokeDasharray={dashArrayForStrokeStyle(strokeStyle)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={opacity}
        />
        {headPath && (
          <path
            d={headPath}
            fill={headType === "closed" ? strokeColor : "none"}
            stroke={strokeColor}
            strokeWidth={headType === "open" ? Math.max(1.5, strokeWidth) : 0}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={opacity}
          />
        )}
        {/* Area interaksi: memungkinkan panah dipilih dan kartu node digeser. */}
        <path
          d={path}
          fill="none"
          stroke="transparent"
          strokeWidth={22}
          className="sb-arrow-node-hit"
          onDoubleClick={handlePathDoubleClick}
        />
      </svg>

      {selected &&
        !readOnly &&
        dotIndices.map((index) => {
          const point = points[index];
          if (!point) return null;
          return (
            <button
              key={index}
              type="button"
              className={`sb-edge-point nodrag nopan ${activePoint === index ? "is-active" : ""}`}
              aria-label={`Titik panah ${index + 1}`}
              title="Seret untuk membentuk panah. Klik dua kali atau Ctrl+klik untuk menghapus."
              style={{
                position: "absolute",
                left: point.x,
                top: point.y,
                transform: "translate(-50%, -50%)",
              }}
              onPointerDown={(e) => {
                setActivePoint(index);
                startPointDrag(e, index);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                removePoint(index);
              }}
            />
          );
        })}

      {label && (
        <span
          className="sb-edge-label"
          style={{
            position: "absolute",
            left: mid.x,
            top: mid.y,
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
          }}
        >
          {label}
        </span>
      )}
    </motion.div>
  );
}

export const ArrowNode = memo(ArrowNodeInner);

export const arrowItemKind: ItemKindDefinition = {
  type: "arrow",
  label: "Panah bebas",
  defaultSize: { width: 280, height: 40 },
  Component: ArrowNode,
  createDefault: (position, createdBy) => ({
    type: "arrow",
    x: position.x,
    y: position.y,
    points: [
      [0, 20],
      [260, 20],
    ],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const width = Number(extra?.width ?? 280);
    const height = Number(extra?.height ?? 40);
    const map = buildBaseItemMap(
      id,
      "arrow",
      position,
      { width, height },
      author,
      String(extra?.title ?? "Panah bebas"),
    );
    map.set("points", Array.isArray(extra?.points) ? extra.points : [[0, 20], [260, 20]]);
    map.set("color", author.color);
    if (extra?.pathType) map.set("pathType", String(extra.pathType));
    return map;
  },
  serializeForAgent: (data) =>
    `[arrow] ${Array.isArray(data.points) ? data.points.length : 0} titik`,
  serializeYMapForAgent: (itemMap) => {
    const pts = readPoints(itemMap.get("points"));
    const head = readEdgeHeadType(itemMap.get("headType"));
    return `[arrow] panah bebas ${pts.length} titik, mata panah ${head}`;
  },
};
