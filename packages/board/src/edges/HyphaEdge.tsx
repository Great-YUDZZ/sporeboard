import { memo, useState } from "react";
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";
import { useBoardContext } from "../canvas/BoardContext.js";

// Panah organik bergaya hifa dengan kurva bezier halus (1.5px), cabang tipis
// organik di dekat pangkal, ujung panah tegas, serta edit label inline di tengah garis.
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
  markerEnd,
}: EdgeProps) {
  const { boardDoc, readOnly } = useBoardContext();
  const label = String((data as Record<string, unknown> | undefined)?.label ?? "");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(label);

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

  const strokeColor = selected ? "var(--sb-accent-sage)" : "var(--sb-border-strong)";

  const commitLabel = () => {
    setEditing(false);
    boardDoc.updateEdgeLabel(id, draft);
  };

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={22}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? 2 : 1.5,
          transition: "stroke 120ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      />
      <path
        d={branchPath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1}
        strokeOpacity={selected ? 0.55 : 0.3}
        strokeLinecap="round"
        style={{ pointerEvents: "none" }}
      />
      <EdgeLabelRenderer>
        <div
          className="sb-hypha-label-wrap nodrag nopan"
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          {editing && !readOnly ? (
            <input
              type="text"
              className="sb-hypha-label-input"
              value={draft}
              autoFocus
              placeholder="Label panah"
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitLabel}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitLabel();
                if (e.key === "Escape") {
                  setDraft(label);
                  setEditing(false);
                }
              }}
            />
          ) : (
            (label || selected) && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <button
                  type="button"
                  className="sb-hypha-label"
                  onClick={() => {
                    if (readOnly) return;
                    setDraft(label);
                    setEditing(true);
                  }}
                >
                  {label || "+ Label"}
                </button>
                {selected && !readOnly && (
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
                )}
              </div>
            )
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export const HyphaEdge = memo(HyphaEdgeInner);
