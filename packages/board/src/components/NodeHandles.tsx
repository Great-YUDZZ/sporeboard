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
  // Posisi persen tiap sisi; dipakai bentuk agar titik panah mengikuti outline.
  anchors?: Partial<Record<HandleSide, { x: number; y: number }>>;
  // Sisi yang ditampilkan; default keempat sisi.
  sides?: HandleSide[];
}

// Empat titik sisi kartu sebagai penanda target snap dan tujuan saat memindahkan
// ujung panah. Pembuatan panah kini lewat gesture gambar, bukan klik titik sisi.
export function NodeHandles({ nodeId, anchors, sides }: NodeHandlesProps) {
  const {
    readOnly,
    connectMode,
    pendingConnection,
    hoveredTargetHandle,
    onHandleHover,
    onHandlePointerDown,
  } = useBoardContext();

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

  return (
    <>
      {HANDLE_SIDES.filter((h) => !sides || sides.includes(h.id)).map((h) => {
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

        const anchor = anchors?.[h.id];

        return (
          <Handle
            key={h.id}
            id={h.id}
            type="source"
            position={h.position}
            className={cls}
            isConnectable={false}
            style={
              anchor
                ? {
                    left: `${anchor.x}%`,
                    top: `${anchor.y}%`,
                    right: "auto",
                    bottom: "auto",
                    transform: "translate(-50%, -50%)",
                  }
                : undefined
            }
            data-sb-node={nodeId}
            data-sb-handle={h.id}
            role="button"
            aria-label={`${h.label} kartu`}
            title={`${h.label}: tarik untuk membuat panah`}
            onPointerDown={(e) => {
              if (readOnly || e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              onHandlePointerDown?.(nodeId, h.id, { x: e.clientX, y: e.clientY });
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
