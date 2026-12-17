import { memo } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  type EdgeProps,
} from "@xyflow/react";
import { useBoardContext } from "../canvas/BoardContext.js";
import type { EdgeShapePoint } from "../yjs/doc.js";
import { buildArrowRenderPath } from "./arrowGeometry.js";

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

// Panah organik bergaya hifa dengan kurva bezier halus (1.5px), tombol hapus
// saat terpilih, serta 2 titik pegangan pangkal & ujung untuk memindahkan
// panah ke titik sisi/item lain.
function HyphaEdgeInner({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  markerEnd,
  data,
}: EdgeProps) {
  const { boardDoc, readOnly, pendingConnection, onStartEdgeReconnect } = useBoardContext();

  const isReconnectingThis = pendingConnection?.edgeId === id;

  const [bezierPath, bezierLabelX, bezierLabelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.32,
  });

  const edgeData = data as { color?: unknown; shape?: EdgeShapePoint[] | null } | undefined;
  const shape = edgeData?.shape ?? null;
  // Panah hasil gambar tangan mengikuti bentuk tersimpan; panah lama tetap bezier.
  const drawn = shape !== null
    ? buildArrowRenderPath({ x: sourceX, y: sourceY }, { x: targetX, y: targetY }, shape)
    : null;
  const edgePath = drawn?.path ?? bezierPath;
  const labelX = drawn?.mid.x ?? bezierLabelX;
  const labelY = drawn?.mid.y ?? bezierLabelY;

  const ownerColor =
    typeof edgeData?.color === "string" && edgeData.color.trim()
      ? edgeData.color.trim()
      : null;
  const strokeColor = ownerColor ?? (selected ? "var(--sb-accent-sage)" : "var(--sb-border-strong)");
  const sourceGrab = offsetEndpoint(sourceX, sourceY, sourcePosition, 16);
  const targetGrab = offsetEndpoint(targetX, targetY, targetPosition, 16);

  return (
    <>
      {selected && !isReconnectingThis && (
        <path
          d={edgePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={6}
          strokeOpacity={0.22}
          strokeLinecap="round"
          style={{ pointerEvents: "none" }}
        />
      )}
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={22}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? 2.5 : 1.75,
          opacity: isReconnectingThis ? 0.2 : 1,
          transition: "stroke 120ms cubic-bezier(0.23, 1, 0.32, 1), opacity 120ms ease",
        }}
      />
      {selected && !readOnly && !isReconnectingThis && (
        <EdgeLabelRenderer>
          <div
            className="sb-hypha-label-wrap nodrag nopan"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            <button
              type="button"
              className="sb-hypha-delete-btn"
              aria-label="Hapus panah"
              title="Hapus panah (atau tekan Delete)"
              onClick={(e) => {
                e.stopPropagation();
                boardDoc.softDeleteEdge(id);
              }}
            >
              Hapus
            </button>
          </div>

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
