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

// Empat titik sisi kartu sebagai penanda target snap dan tujuan saat memindahkan
// ujung panah. Pembuatan panah kini lewat gesture gambar, bukan klik titik sisi.
export function NodeHandles({ nodeId }: NodeHandlesProps) {
  const {
    readOnly,
    connectMode,
    pendingConnection,
    hoveredTargetHandle,
    onHandleHover,
    onStartArrowFromHandle,
  } = useBoardContext();

  const lockedNodeId = pendingConnection?.fixedNodeId ?? null;
  const lockedHandleId = pendingConnection?.fixedHandle ?? null;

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
            isConnectable={false}
            data-sb-node={nodeId}
            data-sb-handle={h.id}
            role="button"
            aria-label={`${h.label} kartu`}
            title={`${h.label}: tarik untuk membuat panah`}
            onPointerDown={(e) => {
              // Saat memindahkan ujung panah, biarkan alur reconnect yang menangani.
              if (readOnly || pendingConnection || e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Pointer capture tidak wajib; gesture tetap jalan lewat event bubble.
              }
              onStartArrowFromHandle?.(nodeId, h.id, { x: e.clientX, y: e.clientY });
            }}
            onPointerEnter={() => {
              if (pendingConnection && lockedNodeId !== nodeId && !readOnly) {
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
