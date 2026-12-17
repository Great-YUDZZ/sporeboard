import {
  getBezierPath,
  Position,
  ViewportPortal,
  type Node,
} from "@xyflow/react";
import { useBoardContext, type HandleTargetRef, type PendingConnectionState } from "../canvas/BoardContext.js";
import type { SporeNodeData } from "../registry.js";
import { sanitizeHexColor } from "../theme/cursorColor.js";
import type { HandleSide } from "../yjs/doc.js";
import { buildSmoothPath, type FlowPoint } from "./arrowGeometry.js";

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
  anchorPt: { x: number; y: number },
  cursorPt: { x: number; y: number },
): Position {
  const dx = cursorPt.x - anchorPt.x;
  const dy = cursorPt.y - anchorPt.y;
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

// Kepala panah generik mengikuti arah segmen terakhir, dipakai preview gambar tangan.
function buildAngledArrowHead(tip: FlowPoint, angle: number, size = 9, half = 5): string {
  const backX = tip.x - Math.cos(angle) * size;
  const backY = tip.y - Math.sin(angle) * size;
  const perpX = -Math.sin(angle) * half;
  const perpY = Math.cos(angle) * half;
  return `M ${backX + perpX} ${backY + perpY} L ${tip.x} ${tip.y} L ${backX - perpX} ${backY - perpY} Z`;
}

// Preview jalur panah mentah saat user menggambar dengan gesture.
export function ArrowDraftOverlay({ points, color }: { points: FlowPoint[]; color?: string }) {
  const { author } = useBoardContext();
  const lineColor = color ?? sanitizeHexColor(author.color);
  if (points.length < 2) return null;

  const tip = points[points.length - 1];
  const beforeTip = points[points.length - 2];
  const angle = Math.atan2(tip.y - beforeTip.y, tip.x - beforeTip.x);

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
          zIndex: 16,
        }}
      >
        <path
          d={buildSmoothPath(points)}
          fill="none"
          stroke={lineColor}
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray="7 4"
          opacity={0.9}
        />
        <path d={buildAngledArrowHead(tip, angle)} fill={lineColor} />
      </svg>
    </ViewportPortal>
  );
}

export interface PendingHyphaOverlayProps {
  pendingConnection: PendingConnectionState;
  nodes: Node<SporeNodeData>[];
  pointerFlowPos: { x: number; y: number } | null;
  hoveredTargetHandle: HandleTargetRef | null;
  color?: string;
}

// Overlay panah hifa live saat memindahkan pangkal atau ujung panah terpilih.
export function PendingHyphaOverlay({
  pendingConnection,
  nodes,
  pointerFlowPos,
  hoveredTargetHandle,
  color,
}: PendingHyphaOverlayProps) {
  const { author } = useBoardContext();
  const lineColor = color ?? sanitizeHexColor(author.color);
  const fixedNodeId = pendingConnection.fixedNodeId;
  const fixedSide = pendingConnection.fixedHandle;
  const movingSource = pendingConnection.movingEnd === "source";

  const fixedNode = nodes.find((n) => n.id === fixedNodeId);
  if (!fixedNode) return null;

  const fixedAnchor = computeHandleAnchor(fixedNode, fixedSide);
  const fixedPos = sideToPosition(fixedSide);

  let dynamicAnchor = pointerFlowPos ?? fixedAnchor;
  let dynamicPos = inferCursorPosition(fixedAnchor, dynamicAnchor);

  if (hoveredTargetHandle) {
    const hoverNode = nodes.find((n) => n.id === hoveredTargetHandle.nodeId);
    if (hoverNode) {
      dynamicAnchor = computeHandleAnchor(hoverNode, hoveredTargetHandle.handleId);
      dynamicPos = sideToPosition(hoveredTargetHandle.handleId);
    }
  }

  const sourceAnchor = movingSource ? dynamicAnchor : fixedAnchor;
  const sourcePos = movingSource ? dynamicPos : fixedPos;
  const targetAnchor = movingSource ? fixedAnchor : dynamicAnchor;
  const targetPos = movingSource ? fixedPos : dynamicPos;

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
          stroke={lineColor}
          strokeWidth={2}
          strokeDasharray="6 4"
          strokeLinecap="round"
        />
        <path d={buildArrowHeadPath(targetAnchor.x, targetAnchor.y, targetPos)} fill={lineColor} />
      </svg>
    </ViewportPortal>
  );
}
