import { memo } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  type EdgeProps,
} from "@xyflow/react";
import { useBoardContext } from "../canvas/BoardContext.js";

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

// Panah organik bergaya hifa dengan kurva bezier halus (1.5px), cabang tipis
// organik di dekat pangkal, tombol hapus saat terpilih, serta 2 titik pegangan
// pangkal & ujung untuk memindahkan panah ke titik sisi/item lain.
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

  const isReconnectingThis =
    pendingConnection?.kind === "reconnect" && pendingConnection.edgeId === id;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.32,
  });

  // Cabang halus sekunder menyerupai serat hifa di 30% awal jalur.
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const branchStartX = sourceX + dx * 0.22;
  const branchStartY = sourceY + dy * 0.22;
  const branchCtrlX = sourceX + dx * 0.34 - dy * 0.08;
  const branchCtrlY = sourceY + dy * 0.34 + dx * 0.08;
  const branchEndX = sourceX + dx * 0.46;
  const branchEndY = sourceY + dy * 0.46;
  const branchPath = `M ${branchStartX} ${branchStartY} Q ${branchCtrlX} ${branchCtrlY} ${branchEndX} ${branchEndY}`;

  const edgeData = data as { color?: unknown } | undefined;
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
      <path
        d={branchPath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1}
        strokeOpacity={isReconnectingThis ? 0.1 : selected ? 0.55 : 0.3}
        strokeLinecap="round"
        style={{ pointerEvents: "none" }}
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
