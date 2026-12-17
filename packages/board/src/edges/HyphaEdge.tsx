import { memo } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  type EdgeProps,
} from "@xyflow/react";
import { useBoardContext } from "../canvas/BoardContext.js";
import type {
  EdgeHeadType,
  EdgeShapePoint,
  EdgeStrokeStyle,
} from "../yjs/doc.js";
import { buildArrowHeadPath, buildArrowRenderPath } from "./arrowGeometry.js";

interface HyphaEdgeData {
  color?: string;
  shape?: EdgeShapePoint[] | null;
  strokeWidth?: number;
  strokeStyle?: EdgeStrokeStyle;
  headType?: EdgeHeadType;
  opacity?: number;
}

const EDGE_COLORS = ["#26684E", "#1D4ED8", "#B45309", "#B91C1C", "#7C3AED", "#0F766E"] as const;

const STROKE_WIDTH_OPTIONS = [
  { value: 1.5, label: "Tipis" },
  { value: 2.5, label: "Sedang" },
  { value: 4, label: "Tebal" },
] as const;

const STROKE_STYLE_OPTIONS: ReadonlyArray<{ value: EdgeStrokeStyle; label: string; dash?: string }> = [
  { value: "solid", label: "Garis penuh" },
  { value: "dashed", label: "Garis putus-putus", dash: "7 5" },
  { value: "dotted", label: "Garis titik-titik", dash: "1.5 4" },
];

const HEAD_TYPE_OPTIONS: ReadonlyArray<{ value: EdgeHeadType; label: string }> = [
  { value: "closed", label: "Mata panah tertutup" },
  { value: "open", label: "Mata panah terbuka" },
  { value: "none", label: "Tanpa mata panah" },
];

const OPACITY_OPTIONS = [
  { value: 1, label: "Opasitas penuh" },
  { value: 0.6, label: "Opasitas sedang" },
  { value: 0.3, label: "Opasitas rendah" },
] as const;

function dashArrayFor(style: EdgeStrokeStyle): string | undefined {
  return STROKE_STYLE_OPTIONS.find((opt) => opt.value === style)?.dash;
}

// Arah masuk panah di ujung saat panah lama (tanpa bentuk tersimpan) memakai bezier.
function angleFromTargetPosition(position: Position): number {
  switch (position) {
    case Position.Left:
      return 0;
    case Position.Right:
      return Math.PI;
    case Position.Top:
      return Math.PI / 2;
    case Position.Bottom:
      return -Math.PI / 2;
  }
}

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

// Panah hifa dengan gaya per panah (warna, lebar, garis, mata panah, opacity),
// tombol hapus saat terpilih, serta 2 titik pegangan pangkal & ujung.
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

  const edgeData = data as HyphaEdgeData | undefined;
  const shape = edgeData?.shape ?? null;
  // Panah hasil gambar tangan mengikuti bentuk tersimpan; panah lama tetap bezier.
  const drawn =
    shape !== null
      ? buildArrowRenderPath({ x: sourceX, y: sourceY }, { x: targetX, y: targetY }, shape)
      : null;
  const edgePath = drawn?.path ?? bezierPath;
  const labelX = drawn?.mid.x ?? bezierLabelX;
  const labelY = drawn?.mid.y ?? bezierLabelY;

  const strokeWidth = edgeData?.strokeWidth ?? 2;
  const strokeStyle = edgeData?.strokeStyle ?? "solid";
  const headType = edgeData?.headType ?? "closed";
  const opacity = edgeData?.opacity ?? 1;

  const ownerColor =
    typeof edgeData?.color === "string" && edgeData.color.trim()
      ? edgeData.color.trim()
      : null;
  const strokeColor = ownerColor ?? (selected ? "var(--sb-accent-sage)" : "var(--sb-border-strong)");

  const endAngle = drawn?.endAngle ?? angleFromTargetPosition(targetPosition);
  const headPath = buildArrowHeadPath({ x: targetX, y: targetY }, endAngle, headType);
  const sourceGrab = offsetEndpoint(sourceX, sourceY, sourcePosition, 16);
  const targetGrab = offsetEndpoint(targetX, targetY, targetPosition, 16);

  const update = (key: string, value: unknown) => boardDoc.updateEdgeField(id, key, value);

  return (
    <>
      {selected && !isReconnectingThis && (
        <path
          d={edgePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth + 4}
          strokeOpacity={0.22}
          strokeLinecap="round"
          style={{ pointerEvents: "none" }}
        />
      )}
      <BaseEdge
        id={id}
        path={edgePath}
        interactionWidth={22}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? strokeWidth + 0.75 : strokeWidth,
          strokeDasharray: dashArrayFor(strokeStyle),
          strokeLinecap: "round",
          opacity: isReconnectingThis ? 0.2 : opacity,
          transition: "stroke 120ms cubic-bezier(0.23, 1, 0.32, 1), opacity 120ms ease",
        }}
      />
      {headPath && (
        <path
          d={headPath}
          style={{
            fill: headType === "closed" ? strokeColor : "none",
            stroke: strokeColor,
            strokeWidth: headType === "open" ? Math.max(1.5, strokeWidth) : 0,
            strokeLinejoin: "round",
            strokeLinecap: "round",
            opacity: isReconnectingThis ? 0.2 : opacity,
            pointerEvents: "none",
          }}
        />
      )}
      {selected && !readOnly && !isReconnectingThis && (
        <EdgeLabelRenderer>
          <div
            className="sb-hypha-toolbar nodrag nopan"
            role="toolbar"
            aria-label="Gaya panah"
            style={{
              position: "absolute",
              transform: `translate(-50%, -100%) translate(${labelX}px, ${labelY - 18}px)`,
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="sb-hypha-toolbar-group" aria-label="Warna garis">
              <button
                type="button"
                className="sb-hypha-swatch is-auto"
                title="Ikuti warna kursor"
                aria-label="Ikuti warna kursor"
                style={{ background: ownerColor ?? "var(--sb-bg-surface)" }}
                onClick={() => update("strokeColor", null)}
              />
              {EDGE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="sb-hypha-swatch"
                  title={`Warna ${color}`}
                  aria-label={`Warna ${color}`}
                  style={{ background: color }}
                  onClick={() => update("strokeColor", color)}
                />
              ))}
            </div>

            <div className="sb-hypha-toolbar-group" aria-label="Lebar garis">
              {STROKE_WIDTH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`sb-hypha-tool-btn ${strokeWidth === opt.value ? "is-active" : ""}`}
                  title={opt.label}
                  aria-label={opt.label}
                  onClick={() => update("strokeWidth", opt.value)}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                    <path d="M3 8h10" strokeWidth={opt.value} strokeLinecap="round" />
                  </svg>
                </button>
              ))}
            </div>

            <div className="sb-hypha-toolbar-group" aria-label="Gaya garis">
              {STROKE_STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`sb-hypha-tool-btn ${strokeStyle === opt.value ? "is-active" : ""}`}
                  title={opt.label}
                  aria-label={opt.label}
                  onClick={() => update("strokeStyle", opt.value)}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                    <path
                      d="M3 8h10"
                      strokeWidth={1.5}
                      strokeDasharray={opt.dash}
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              ))}
            </div>

            <div className="sb-hypha-toolbar-group" aria-label="Mata panah">
              {HEAD_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`sb-hypha-tool-btn ${headType === opt.value ? "is-active" : ""}`}
                  title={opt.label}
                  aria-label={opt.label}
                  onClick={() => update("headType", opt.value)}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M3 8h8" strokeLinecap="round" />
                    {opt.value === "closed" && (
                      <path d="M9.5 5.5L13 8l-3.5 2.5z" fill="currentColor" strokeLinejoin="round" />
                    )}
                    {opt.value === "open" && <path d="M9.5 5.5L13 8l-3.5 2.5" strokeLinejoin="round" />}
                    {opt.value === "none" && <path d="M11 5.5L13 8l-2 2.5" strokeLinecap="round" opacity="0.3" />}
                  </svg>
                </button>
              ))}
            </div>

            <div className="sb-hypha-toolbar-group" aria-label="Opasitas">
              {OPACITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`sb-hypha-tool-btn ${opacity === opt.value ? "is-active" : ""}`}
                  title={opt.label}
                  aria-label={opt.label}
                  onClick={() => update("opacity", opt.value)}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="8" cy="8" r="4.5" fill="currentColor" fillOpacity={opt.value} />
                  </svg>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="sb-hypha-delete-btn"
              aria-label="Hapus panah"
              title="Hapus panah (atau tekan Delete)"
              onClick={() => boardDoc.softDeleteEdge(id)}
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
