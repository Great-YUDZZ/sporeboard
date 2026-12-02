import {
  getBezierPath,
  Position,
  ViewportPortal,
  type ConnectionLineComponentProps,
  type Node,
} from "@xyflow/react";
import type { HandleTargetRef, PendingConnectionState } from "../canvas/BoardContext.js";
import type { SporeNodeData } from "../registry.js";
import type { HandleSide } from "../yjs/doc.js";

function sideToPosition(side: HandleSide): Position {
  switch (side) {
    case "top":
      return Position.Top;
    case "right":
      return Position.Right;
    case "bottom":
      return Position.Bottom;
    case "left":
      return Position.Left;
  }
}

function computeHandleAnchor(
  node: Node<SporeNodeData>,
  side: HandleSide,
): { x: number; y: number } {
  const width = node.measured?.width ?? Number(node.style?.width ?? 260);
  const height = node.measured?.height ?? Number(node.style?.height ?? 160);
  const x = node.position.x;
  const y = node.position.y;

  switch (side) {
    case "top":
      return { x: x + width / 2, y };
    case "right":
      return { x: x + width, y: y + height / 2 };
    case "bottom":
      return { x: x + width / 2, y: y + height };
    case "left":
      return { x, y: y + height / 2 };
  }
}

function inferCursorPosition(
  sourcePt: { x: number; y: number },
  targetPt: { x: number; y: number },
): Position {
  const dx = targetPt.x - sourcePt.x;
  const dy = targetPt.y - sourcePt.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? Position.Left : Position.Right;
  }
  return dy >= 0 ? Position.Top : Position.Bottom;
}

function buildArrowHeadPath(
  tipX: number,
  tipY: number,
  targetPos: Position,
): string {
  const size = 9;
  const half = 5;
  switch (targetPos) {
    case Position.Left:
      return `M ${tipX - size} ${tipY - half} L ${tipX} ${tipY} L ${tipX - size} ${tipY + half} Z`;
    case Position.Right:
      return `M ${tipX + size} ${tipY - half} L ${tipX} ${tipY} L ${tipX + size} ${tipY + half} Z`;
    case Position.Top:
      return `M ${tipX - half} ${tipY - size} L ${tipX} ${tipY} L ${tipX + half} ${tipY - size} Z`;
    case Position.Bottom:
      return `M ${tipX - half} ${tipY + size} L ${tipX} ${tipY} L ${tipX + half} ${tipY + size} Z`;
  }
}

// Preview garis panah hifa saat user menyeret langsung dari titik sisi kartu.
export function HyphaConnectionLine({
  fromX,
  fromY,
  fromPosition,
  toX,
  toY,
  toPosition,
}: ConnectionLineComponentProps) {
  const [edgePath] = getBezierPath({
    sourceX: fromX,
    sourceY: fromY,
    sourcePosition: fromPosition,
    targetX: toX,
    targetY: toY,
    targetPosition: toPosition,
    curvature: 0.32,
  });

  return (
    <g>
      <path
        d={edgePath}
        fill="none"
        stroke="var(--sb-accent-sage)"
        strokeWidth={2}
        strokeDasharray="5 4"
        strokeLinecap="round"
      />
      <path d={buildArrowHeadPath(toX, toY, toPosition)} fill="var(--sb-accent-sage)" />
    </g>
  );
}

export interface PendingHyphaOverlayProps {
  pendingConnection: PendingConnectionState;
  nodes: Node<SporeNodeData>[];
  pointerFlowPos: { x: number; y: number } | null;
  hoveredTargetHandle: HandleTargetRef | null;
}

// Overlay panah hifa live di ruang koordinat flow saat user klik sisi asal lalu menggerakkan kursor ke tujuan.
export function PendingHyphaOverlay({
  pendingConnection,
  nodes,
  pointerFlowPos,
  hoveredTargetHandle,
}: PendingHyphaOverlayProps) {
  const sourceNode = nodes.find((n) => n.id === pendingConnection.sourceId);
  if (!sourceNode) return null;

  const sourceAnchor = computeHandleAnchor(sourceNode, pendingConnection.sourceHandle);
  const sourcePos = sideToPosition(pendingConnection.sourceHandle);

  let targetAnchor = pointerFlowPos ?? sourceAnchor;
  let targetPos = inferCursorPosition(sourceAnchor, targetAnchor);

  if (hoveredTargetHandle) {
    const targetNode = nodes.find((n) => n.id === hoveredTargetHandle.nodeId);
    if (targetNode) {
      targetAnchor = computeHandleAnchor(targetNode, hoveredTargetHandle.handleId);
      targetPos = sideToPosition(hoveredTargetHandle.handleId);
    }
  }

  const [edgePath] = getBezierPath({
    sourceX: sourceAnchor.x,
    sourceY: sourceAnchor.y,
    sourcePosition: sourcePos,
    targetX: targetAnchor.x,
    targetY: targetAnchor.y,
    targetPosition: targetPos,
    curvature: 0.32,
  });

  return (
    <ViewportPortal>
      <svg
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          overflow: "visible",
          pointerEvents: "none",
          zIndex: 15,
        }}
      >
        <path
          d={edgePath}
          fill="none"
          stroke="var(--sb-accent-sage)"
          strokeWidth={2}
          strokeDasharray="6 4"
          strokeLinecap="round"
        />
        <path d={buildArrowHeadPath(targetAnchor.x, targetAnchor.y, targetPos)} fill="var(--sb-accent-sage)" />
      </svg>
    </ViewportPortal>
  );
}
