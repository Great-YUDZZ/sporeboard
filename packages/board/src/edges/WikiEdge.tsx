import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

// Garis putus-putus read-only untuk wiki-link antar kartu. Tidak bisa dipilih,
// digeser, atau dihapus; hanya representasi tautan teks di kanvas.
export function WikiEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
}: EdgeProps) {
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.25,
  });

  return (
    <BaseEdge
      path={path}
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
