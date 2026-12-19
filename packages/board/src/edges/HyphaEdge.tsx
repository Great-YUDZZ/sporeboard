import { memo, useCallback, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";
import { useBoardContext } from "../canvas/BoardContext.js";
import type {
  EdgeHeadType,
  EdgePathType,
  EdgeShapePoint,
  EdgeStrokeStyle,
  HandleSide,
} from "../yjs/doc.js";
import {
  buildArrowHeadPath,
  buildArrowRenderPath,
  nearestSegmentIndex,
  pathLength,
  projectChordShape,
  sampleBezierPoints,
  shapeFromControlPoints,
  simplifyPath,
  unprojectShapePoint,
} from "./arrowGeometry.js";
import { dashArrayForStrokeStyle } from "./ArrowStyleControls.js";
import { useActivePointKeys } from "./useActivePointKeys.js";

interface HyphaEdgeData {
  label?: string;
  color?: string;
  shape?: EdgeShapePoint[] | null;
  strokeWidth?: number;
  strokeStyle?: EdgeStrokeStyle;
  headType?: EdgeHeadType;
  pathType?: EdgePathType;
  opacity?: number;
}

// Arah masuk panah di ujung saat panah lama (tanpa bentuk tersimpan) memakai bezier.
function angleFromTargetPosition(position: Position): number {
  switch (position) {
    case Position.Left:
      return 0;
    case Position.Right:
      return Math.PI;
    case Position.Top:
      return Math.PI / 2;
    case Position.Bottom:
      return -Math.PI / 2;
  }
}

function positionToSide(position: Position): HandleSide {
  switch (position) {
    case Position.Top:
      return "top";
    case Position.Right:
      return "right";
    case Position.Bottom:
      return "bottom";
    case Position.Left:
      return "left";
  }
}

function offsetEndpoint(
  x: number,
  y: number,
  pos: Position,
  distance: number,
): { x: number; y: number } {
  switch (pos) {
    case Position.Top:
      return { x, y: y - distance };
    case Position.Bottom:
      return { x, y: y + distance };
    case Position.Left:
      return { x: x - distance, y };
    case Position.Right:
      return { x: x + distance, y };
  }
}

// Panah hifa dengan gaya per panah (warna, lebar, garis, mata panah, opacity),
// tombol hapus saat terpilih, 2 titik pegangan pangkal & ujung, serta titik
// tengah yang bisa diseret, ditambah, dan dihapus untuk membentuk ulang jalur.
function HyphaEdgeInner({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}: EdgeProps) {
  const { boardDoc, readOnly, pendingConnection, onStartEdgeReconnect } = useBoardContext();
  const rf = useReactFlow();

  const [draftShape, setDraftShape] = useState<EdgeShapePoint[] | null>(null);
  const draftShapeRef = useRef<EdgeShapePoint[] | null>(null);
  const [activePoint, setActivePoint] = useState<number | null>(null);
  const clearActivePoint = useCallback(() => setActivePoint(null), []);

  const isReconnectingThis =
    pendingConnection?.kind === "reconnect" && pendingConnection.edgeId === id;

  const [bezierPath, bezierLabelX, bezierLabelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.32,
  });

  const edgeData = data as HyphaEdgeData | undefined;
  const edgeLabel = edgeData?.label ?? "";
  const shape = edgeData?.shape ?? null;
  const activeShape = draftShape ?? shape;
  const pathType = edgeData?.pathType ?? "round";
  const sourceSide = positionToSide(sourcePosition);
  const targetSide = positionToSide(targetPosition);
  // Rute siku memakai kotak kartu lain sebagai penghalang agar tidak menembusnya.
  const obstacleRects =
    pathType === "elbow"
      ? rf.getNodes().map((n) => ({
          x: n.position.x,
          y: n.position.y,
          width: n.measured?.width ?? Number(n.style?.width ?? 260),
          height: n.measured?.height ?? Number(n.style?.height ?? 160),
        }))
      : [];
  // Panah hasil gambar tangan mengikuti bentuk tersimpan; panah lama tetap bezier
  // kecuali user memilih jenis jalur tegas atau siku.
  const drawn =
    activeShape !== null || pathType !== "round"
      ? buildArrowRenderPath(
          { x: sourceX, y: sourceY },
          { x: targetX, y: targetY },
          activeShape,
          pathType,
          sourceSide,
          targetSide,
          obstacleRects,
        )
      : null;
  const edgePath = drawn?.path ?? bezierPath;
  const labelX = drawn?.mid.x ?? bezierLabelX;
  const labelY = drawn?.mid.y ?? bezierLabelY;

  const strokeWidth = edgeData?.strokeWidth ?? 2;
  const strokeStyle = edgeData?.strokeStyle ?? "solid";
  const headType = edgeData?.headType ?? "closed";
  const opacity = edgeData?.opacity ?? 1;

  const ownerColor =
    typeof edgeData?.color === "string" && edgeData.color.trim()
      ? edgeData.color.trim()
      : null;
  const strokeColor = ownerColor ?? (selected ? "var(--sb-accent-sage)" : "var(--sb-border-strong)");

  const endAngle = drawn?.endAngle ?? angleFromTargetPosition(targetPosition);
  const headPath = buildArrowHeadPath({ x: targetX, y: targetY }, endAngle, headType);
  const sourceGrab = offsetEndpoint(sourceX, sourceY, sourcePosition, 16);
  const targetGrab = offsetEndpoint(targetX, targetY, targetPosition, 16);

  // Bentuk awal untuk panah bezier yang belum punya bentuk tersimpan.
  const initialShapeFromBezier = useCallback((): EdgeShapePoint[] => {
    const dx = targetX - sourceX;
    const dy = targetY - sourceY;
    const samples = sampleBezierPoints(
      { x: sourceX, y: sourceY },
      { x: targetX, y: targetY },
      sourceSide,
      targetSide,
      0.32,
      18,
    );
    const reduced = simplifyPath(samples, Math.max(10, Math.hypot(dx, dy) * 0.08));
    const sampled = shapeFromControlPoints(reduced);
    if (sampled.length >= 2) return sampled;
    // Jalur yang hampir lurus tetap butuh satu titik tengah agar bisa diedit.
    const middle = samples[Math.floor(samples.length / 2)];
    return [
      [middle.x - sourceX, middle.y - sourceY],
      [dx, dy],
    ];
  }, [sourceX, sourceY, targetX, targetY, sourceSide, targetSide]);

  // Bentuk yang dipakai saat edit. Panah tanpa bentuk tersimpan memakai turunan
  // kurva yang tampil, bentuk rapat lama diringkas sekali, sehingga indeks dot
  // selalu cocok dengan bentuk yang disimpan.
  const editShape = useMemo<EdgeShapePoint[]>(() => {
    if (activeShape === null) return initialShapeFromBezier();
    if (activeShape.length <= 12) return activeShape;
    const absolute = [
      { x: sourceX, y: sourceY },
      ...projectChordShape(activeShape, { x: sourceX, y: sourceY }, { x: targetX, y: targetY }),
      { x: targetX, y: targetY },
    ];
    const reduced = simplifyPath(absolute, Math.max(10, pathLength(absolute) * 0.04));
    const compact = shapeFromControlPoints(reduced);
    return compact.length >= 2 ? compact : activeShape;
  }, [activeShape, sourceX, sourceY, targetX, targetY, initialShapeFromBezier]);

  // Titik tengah yang ditampilkan (tanpa sentinel ujung) dari bentuk edit.
  const interior = useMemo(
    () =>
      editShape.length > 1
        ? projectChordShape(editShape, { x: sourceX, y: sourceY }, { x: targetX, y: targetY })
        : [],
    [editShape, sourceX, sourceY, targetX, targetY],
  );

  // Batasi jumlah dot agar panah panjang tidak penuh titik.
  const dotIndices = useMemo(() => {
    const count = interior.length;
    if (count <= 6) return interior.map((_, i) => i);
    const step = Math.ceil(count / 6);
    const out: number[] = [];
    for (let i = 0; i < count; i += step) out.push(i);
    if (out[out.length - 1] !== count - 1) out.push(count - 1);
    return out;
  }, [interior.length]);

  const removePoint = useCallback(
    (index: number) => {
      if (readOnly) return;
      // Sentinel ujung tidak boleh dihapus.
      if (index < 0 || index >= editShape.length - 1) return;
      const next = [...editShape];
      next.splice(index, 1);
      boardDoc.updateEdgeField(id, "shape", next);
    },
    [readOnly, editShape, boardDoc, id],
  );

  useActivePointKeys(activePoint, clearActivePoint, removePoint);

  const startPointDrag = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, index: number) => {
      if (readOnly) return;
      e.stopPropagation();
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        removePoint(index);
        return;
      }
      const base = editShape;
      if (!base || !base[index]) return;
      draftShapeRef.current = base;
      setDraftShape(base);

      const onMove = (ev: PointerEvent) => {
        const flow = rf.screenToFlowPosition({ x: ev.clientX, y: ev.clientY });
        const nextPoint = unprojectShapePoint(
          flow,
          { x: sourceX, y: sourceY },
          { x: targetX, y: targetY },
          base,
        );
        if (!nextPoint) return;
        const current = draftShapeRef.current ?? base;
        const next = [...current];
        next[index] = nextPoint;
        draftShapeRef.current = next;
        setDraftShape(next);
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("pointerup", onUp, true);
        const finalShape = draftShapeRef.current;
        draftShapeRef.current = null;
        setDraftShape(null);
        if (finalShape) boardDoc.updateEdgeField(id, "shape", finalShape);
      };
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
    },
    [readOnly, editShape, rf, sourceX, sourceY, targetX, targetY, boardDoc, id, removePoint],
  );

  // Klik dua kali di jalur menyisipkan titik baru pada segmen terdekat.
  const handlePathDoubleClick = useCallback(
    (e: ReactMouseEvent<SVGPathElement>) => {
      if (readOnly || isReconnectingThis) return;
      e.stopPropagation();
      e.preventDefault();
      const flow = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const base = editShape;
      const displayed = [
        { x: sourceX, y: sourceY },
        ...projectChordShape(base, { x: sourceX, y: sourceY }, { x: targetX, y: targetY }),
        { x: targetX, y: targetY },
      ];
      const segment = nearestSegmentIndex(displayed, flow);
      const insertAt = Math.min(Math.max(segment, 0), Math.max(base.length - 1, 0));
      const newPoint =
        unprojectShapePoint(flow, { x: sourceX, y: sourceY }, { x: targetX, y: targetY }, base) ??
        ([flow.x - sourceX, flow.y - sourceY] as EdgeShapePoint);
      const next = [...base];
      next.splice(insertAt, 0, newPoint);
      boardDoc.updateEdgeField(id, "shape", next);
    },
    [
      readOnly,
      isReconnectingThis,
      rf,
      editShape,
      sourceX,
      sourceY,
      targetX,
      targetY,
      boardDoc,
      id,
    ],
  );

  return (
    <>
      {selected && !isReconnectingThis && (
        <path
          d={edgePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth + 4}
          strokeOpacity={0.22}
          strokeLinecap="round"
          style={{ pointerEvents: "none" }}
        />
      )}
      <BaseEdge
        id={id}
        path={edgePath}
        interactionWidth={22}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? strokeWidth + 0.75 : strokeWidth,
          strokeDasharray: dashArrayForStrokeStyle(strokeStyle),
          strokeLinecap: "round",
          opacity: isReconnectingThis ? 0.2 : opacity,
          transition: "stroke 120ms cubic-bezier(0.23, 1, 0.32, 1), opacity 120ms ease",
        }}
      />
      {headPath && (
        <path
          d={headPath}
          style={{
            fill: headType === "closed" ? strokeColor : "none",
            stroke: strokeColor,
            strokeWidth: headType === "open" ? Math.max(1.5, strokeWidth) : 0,
            strokeLinejoin: "round",
            strokeLinecap: "round",
            opacity: isReconnectingThis ? 0.2 : opacity,
            pointerEvents: "none",
          }}
        />
      )}

      {edgeLabel && (
        <EdgeLabelRenderer>
          <div
            className="sb-edge-label nodrag nopan"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            {edgeLabel}
          </div>
        </EdgeLabelRenderer>
      )}

      {/* Jalur transparan untuk menambah titik lewat klik dua kali. */}
      {selected && !readOnly && !isReconnectingThis && (
        <path
          d={edgePath}
          fill="none"
          stroke="transparent"
          strokeWidth={24}
          style={{ pointerEvents: "stroke", cursor: "copy" }}
          onDoubleClick={handlePathDoubleClick}
        />
      )}

      {selected && !readOnly && !isReconnectingThis && (
        <EdgeLabelRenderer>
          {dotIndices.map((index) => {
            const point = interior[index];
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
                  transform: `translate(-50%, -50%) translate(${point.x}px, ${point.y}px)`,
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

          <button
            type="button"
            className="sb-edge-endpoint nodrag nopan"
            aria-label="Pindahkan pangkal panah"
            title="Klik atau seret untuk memindahkan pangkal panah"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${sourceGrab.x}px, ${sourceGrab.y}px)`,
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              onStartEdgeReconnect(id, "source", { x: e.clientX, y: e.clientY });
            }}
          />

          <button
            type="button"
            className="sb-edge-endpoint is-target nodrag nopan"
            aria-label="Pindahkan ujung panah"
            title="Klik atau seret untuk memindahkan ujung panah"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${targetGrab.x}px, ${targetGrab.y}px)`,
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              onStartEdgeReconnect(id, "target", { x: e.clientX, y: e.clientY });
            }}
          />
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const HyphaEdge = memo(HyphaEdgeInner);
