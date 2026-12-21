import { BaseEdge, useReactFlow, type EdgeProps } from "@xyflow/react";
import { absoluteNodePosition, boxEdgePoint } from "../canvas/nodePosition.js";

interface WikiEdgeData {
  label?: string;
  fromId?: string;
  toId?: string;
}

// Garis putus-putus read-only untuk wiki-link antar kartu. Titik keluar-masuk
// dihitung dari tepi kotak kartu ke arah kartu lawan, jadi garis selalu muncul
// dari sisi yang menghadap: bawah kalau target di bawah, kanan kalau di kanan,
// dan seterusnya.
export function WikiEdge({ data }: EdgeProps) {
  const rf = useReactFlow();
  const edgeData = (data ?? {}) as WikiEdgeData;
  const nodes = rf.getNodes();
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const fromNode = edgeData.fromId ? byId.get(edgeData.fromId) : undefined;
  const toNode = edgeData.toId ? byId.get(edgeData.toId) : undefined;
  if (!fromNode || !toNode) return null;

  const fromPosition = absoluteNodePosition(fromNode, byId);
  const toPosition = absoluteNodePosition(toNode, byId);
  const fromRect = {
    x: fromPosition.x,
    y: fromPosition.y,
    width: fromNode.measured?.width ?? Number(fromNode.style?.width ?? 260),
    height: fromNode.measured?.height ?? Number(fromNode.style?.height ?? 160),
  };
  const toRect = {
    x: toPosition.x,
    y: toPosition.y,
    width: toNode.measured?.width ?? Number(toNode.style?.width ?? 260),
    height: toNode.measured?.height ?? Number(toNode.style?.height ?? 160),
  };

  const fromCenter = { x: fromRect.x + fromRect.width / 2, y: fromRect.y + fromRect.height / 2 };
  const toCenter = { x: toRect.x + toRect.width / 2, y: toRect.y + toRect.height / 2 };
  const start = boxEdgePoint(fromRect, toCenter);
  const end = boxEdgePoint(toRect, fromCenter);

  return (
    <BaseEdge
      path={`M ${start.x} ${start.y} L ${end.x} ${end.y}`}
      interactionWidth={0}
      style={{
        stroke: "var(--sb-border-strong)",
        strokeWidth: 1.25,
        strokeDasharray: "4 5",
        opacity: 0.75,
        pointerEvents: "none",
      }}
    />
  );
}
