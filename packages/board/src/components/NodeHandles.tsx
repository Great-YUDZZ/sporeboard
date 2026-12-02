import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { Handle, Position } from "@xyflow/react";
import { useBoardContext } from "../canvas/BoardContext.js";
import type { HandleSide } from "../yjs/doc.js";

const HANDLE_SIDES: ReadonlyArray<{ id: HandleSide; position: Position; label: string }> = [
  { id: "top", position: Position.Top, label: "Sisi atas" },
  { id: "right", position: Position.Right, label: "Sisi kanan" },
  { id: "bottom", position: Position.Bottom, label: "Sisi bawah" },
  { id: "left", position: Position.Left, label: "Sisi kiri" },
];

export interface NodeHandlesProps {
  nodeId: string;
}

// Empat titik koneksi dua arah (atas, kanan, bawah, kiri) untuk ConnectionMode.Loose.
// Mendukung dua cara sekaligus: klik titik sisi untuk panah mengikuti kursor, atau seret langsung.
export function NodeHandles({ nodeId }: NodeHandlesProps) {
  const {
    readOnly,
    connectMode,
    pendingConnection,
    hoveredTargetHandle,
    onHandleClick,
    onHandleHover,
  } = useBoardContext();

  const pointerStartRef = useRef<{ x: number; y: number; side: HandleSide } | null>(null);

  const lockedNodeId = pendingConnection
    ? pendingConnection.kind === "create"
      ? pendingConnection.sourceId
      : pendingConnection.fixedNodeId
    : null;

  const lockedHandleId = pendingConnection
    ? pendingConnection.kind === "create"
      ? pendingConnection.sourceHandle
      : pendingConnection.fixedHandle
    : null;

  const handlePointerDown = (side: HandleSide, e: ReactPointerEvent<HTMLDivElement>) => {
    if (readOnly) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, side };
  };

  const handlePointerUp = (side: HandleSide, e: ReactPointerEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start || start.side !== side) return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist <= 5) {
      e.stopPropagation();
      onHandleClick(nodeId, side);
    }
  };

  return (
    <>
      {HANDLE_SIDES.map((h) => {
        const isPendingSource = lockedNodeId === nodeId && lockedHandleId === h.id;
        const isPendingTarget = Boolean(pendingConnection) && lockedNodeId !== nodeId;
        const isHoveredTarget =
          hoveredTargetHandle?.nodeId === nodeId && hoveredTargetHandle?.handleId === h.id;

        const cls = [
          "sb-handle",
          isPendingSource ? "is-pending-source" : "",
          isPendingTarget ? "is-pending-target" : "",
          isHoveredTarget ? "is-hovered-target" : "",
          connectMode ? "is-connect-hint" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <Handle
            key={h.id}
            id={h.id}
            type="source"
            position={h.position}
            className={cls}
            data-sb-node={nodeId}
            data-sb-handle={h.id}
            aria-label={`${h.label} kartu`}
            onPointerDown={(e) => handlePointerDown(h.id, e)}
            onPointerUp={(e) => handlePointerUp(h.id, e)}
            onPointerEnter={() => {
              if (pendingConnection && lockedNodeId !== nodeId) {
                onHandleHover({ nodeId, handleId: h.id });
              }
            }}
            onPointerLeave={() => {
              if (hoveredTargetHandle?.nodeId === nodeId && hoveredTargetHandle?.handleId === h.id) {
                onHandleHover(null);
              }
            }}
          />
        );
      })}
    </>
  );
}
