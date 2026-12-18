import { memo, useMemo } from "react";
import { type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import {
  buildArrowHeadPath,
  buildPolylinePath,
  buildSmoothPath,
  orthogonalizePoints,
  type FlowPoint,
} from "../edges/arrowGeometry.js";
import { ArrowStyleControls, dashArrayForStrokeStyle } from "../edges/ArrowStyleControls.js";
import {
  readEdgeHeadType,
  readEdgeOpacity,
  readEdgePathType,
  readEdgeStrokeStyle,
  readEdgeStrokeWidth,
} from "../yjs/doc.js";
import { normalizeHexColor } from "../theme/cursorColor.js";

function readPoints(raw: unknown): FlowPoint[] {
  if (!Array.isArray(raw)) return [];
  const out: FlowPoint[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const x = Number(entry[0]);
    const y = Number(entry[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) out.push({ x, y });
  }
  return out;
}

// Panah bebas: bukan kartu, jadi tidak punya header atau isi. Hanya jalur SVG
// dengan area interaksi tipis agar tetap bisa dipilih dan digeser.
function ArrowNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const { boardDoc, author, readOnly } = useBoardContext();

  const itemMap = nodeData.itemMap;
  const points = useMemo(() => readPoints(itemMap.get("points")), [itemMap]);

  const pathType = readEdgePathType(itemMap.get("pathType"));
  const headType = readEdgeHeadType(itemMap.get("headType"));
  const strokeWidth = readEdgeStrokeWidth(itemMap.get("strokeWidth"));
  const strokeStyle = readEdgeStrokeStyle(itemMap.get("strokeStyle"));
  const opacity = readEdgeOpacity(itemMap.get("opacity"));

  const rawStroke = itemMap.get("strokeColor");
  const rawColor = itemMap.get("color");
  const strokeColor =
    normalizeHexColor(typeof rawStroke === "string" ? rawStroke : null) ??
    normalizeHexColor(typeof rawColor === "string" ? rawColor : null) ??
    author.color;

  const renderPoints = pathType === "elbow" ? orthogonalizePoints(points) : points;
  const path = pathType === "round" ? buildSmoothPath(renderPoints) : buildPolylinePath(renderPoints);
  const tip = renderPoints[renderPoints.length - 1] ?? { x: 0, y: 0 };
  const beforeTip = renderPoints[renderPoints.length - 2] ?? tip;
  const endAngle = Math.atan2(tip.y - beforeTip.y, tip.x - beforeTip.x);
  const headPath = buildArrowHeadPath(tip, endAngle, headType);

  const update = (key: string, value: unknown) => boardDoc.updateItemField(id, key, value);

  return (
    <motion.div className="sb-arrow-node" {...entryMotion}>
      <svg className="sb-arrow-node-svg" aria-hidden={!selected}>
        <path
          d={path}
          fill="none"
          stroke={strokeColor}
          strokeWidth={selected ? strokeWidth + 0.75 : strokeWidth}
          strokeDasharray={dashArrayForStrokeStyle(strokeStyle)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={opacity}
        />
        {headPath && (
          <path
            d={headPath}
            fill={headType === "closed" ? strokeColor : "none"}
            stroke={strokeColor}
            strokeWidth={headType === "open" ? Math.max(1.5, strokeWidth) : 0}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={opacity}
          />
        )}
        {/* Area interaksi: memungkinkan panah dipilih dan kartu node digeser. */}
        <path d={path} fill="none" stroke="transparent" strokeWidth={22} className="sb-arrow-node-hit" />
      </svg>

      {selected && !readOnly && (
        <div
          className="sb-hypha-toolbar nodrag nopan"
          role="toolbar"
          aria-label="Gaya panah bebas"
          style={{
            position: "absolute",
            bottom: "calc(100% + 10px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 30,
          }}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <ArrowStyleControls
            value={{
              strokeWidth,
              strokeStyle,
              headType,
              pathType,
              opacity,
            }}
            color={strokeColor}
            onColorAuto={() => update("strokeColor", null)}
            onChange={update}
            onDelete={() => boardDoc.softDeleteItem(id)}
            deleteLabel="Hapus panah"
          />
        </div>
      )}
    </motion.div>
  );
}

export const ArrowNode = memo(ArrowNodeInner);

export const arrowItemKind: ItemKindDefinition = {
  type: "arrow",
  label: "Panah bebas",
  defaultSize: { width: 280, height: 40 },
  Component: ArrowNode,
  createDefault: (position, createdBy) => ({
    type: "arrow",
    x: position.x,
    y: position.y,
    points: [
      [0, 20],
      [260, 20],
    ],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const width = Number(extra?.width ?? 280);
    const height = Number(extra?.height ?? 40);
    const map = buildBaseItemMap(
      id,
      "arrow",
      position,
      { width, height },
      author,
      String(extra?.title ?? "Panah bebas"),
    );
    map.set("points", Array.isArray(extra?.points) ? extra.points : [[0, 20], [260, 20]]);
    map.set("color", author.color);
    if (extra?.pathType) map.set("pathType", String(extra.pathType));
    return map;
  },
  serializeForAgent: (data) =>
    `[arrow] ${Array.isArray(data.points) ? data.points.length : 0} titik`,
  serializeYMapForAgent: (itemMap) => {
    const pts = readPoints(itemMap.get("points"));
    const head = readEdgeHeadType(itemMap.get("headType"));
    return `[arrow] panah bebas ${pts.length} titik, mata panah ${head}`;
  },
};
