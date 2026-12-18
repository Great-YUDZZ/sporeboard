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
  EdgePathType,
  EdgeShapePoint,
  EdgeStrokeStyle,
  HandleSide,
} from "../yjs/doc.js";
import { buildArrowHeadPath, buildArrowRenderPath } from "./arrowGeometry.js";
import { ArrowStyleControls, dashArrayForStrokeStyle } from "./ArrowStyleControls.js";

interface HyphaEdgeData {
  color?: string;
  shape?: EdgeShapePoint[] | null;
  strokeWidth?: number;
  strokeStyle?: EdgeStrokeStyle;
  headType?: EdgeHeadType;
  pathType?: EdgePathType;
  opacity?: number;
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

function positionToSide(position: Position): HandleSide {
  switch (position) {
    case Position.Top:
      return "top";
    case Position.Right:
      return "right";
    case Position.Bottom:
      return "bottom";
    case Position.Left:
      return "left";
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

  const isReconnectingThis =
    pendingConnection?.kind === "reconnect" && pendingConnection.edgeId === id;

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
  const pathType = edgeData?.pathType ?? "round";
  const sourceSide = positionToSide(sourcePosition);
  const targetSide = positionToSide(targetPosition);
  // Panah hasil gambar tangan mengikuti bentuk tersimpan; panah lama tetap bezier
  // kecuali user memilih jenis jalur tegas atau siku.
  const drawn =
    shape !== null || pathType !== "round"
      ? buildArrowRenderPath(
          { x: sourceX, y: sourceY },
          { x: targetX, y: targetY },
          shape,
          pathType,
          sourceSide,
          targetSide,
        )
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
          strokeDasharray: dashArrayForStrokeStyle(strokeStyle),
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
            <ArrowStyleControls
              value={{ strokeWidth, strokeStyle, headType, pathType, opacity }}
              color={ownerColor}
              onColorAuto={() => update("strokeColor", null)}
              onChange={update}
              onDelete={() => boardDoc.softDeleteEdge(id)}
              deleteLabel="Hapus panah"
            />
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
