import { ArrowStyleControls } from "../edges/ArrowStyleControls.js";
import { normalizeHexColor } from "../theme/cursorColor.js";
import {
  readEdgeHeadType,
  readEdgeOpacity,
  readEdgePathType,
  readEdgeStrokeStyle,
  readEdgeStrokeWidth,
  type SporeBoardDoc,
} from "../yjs/doc.js";

export type StylePanelTarget =
  | { kind: "edges"; ids: string[] }
  | { kind: "arrow-item"; id: string };

export interface StylePanelProps {
  boardDoc: SporeBoardDoc;
  target: StylePanelTarget | null;
  onClose: () => void;
}

function readColor(map: { get: (key: string) => unknown }): string | null {
  const stroke = map.get("strokeColor");
  const base = map.get("color");
  return (
    normalizeHexColor(typeof stroke === "string" ? stroke : null) ??
    normalizeHexColor(typeof base === "string" ? base : null)
  );
}

function CloseIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

// Panel gaya di sisi kiri kanvas, muncul saat panah hifa atau panah bebas dipilih.
// Nilai dibaca langsung dari Y.Map sehingga selalu mengikuti perubahan terbaru.
export function StylePanel({ boardDoc, target, onClose }: StylePanelProps) {
  if (!target) return null;

  if (target.kind === "edges") {
    const first = boardDoc.edges.get(target.ids[0]);
    if (!first) return null;
    const ids = target.ids;
    return (
      <aside className="sb-style-panel" aria-label="Pengaturan gaya panah">
        <header className="sb-style-panel-head">
          <span className="sb-style-panel-title">
            Panah hifa{ids.length > 1 ? ` (${ids.length})` : ""}
          </span>
          <button type="button" className="sb-icon-btn" aria-label="Tutup panel gaya" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        <div className="sb-style-panel-body">
          <div className="sb-hypha-toolbar-group" aria-label="Label panah">
            <span className="sb-style-label">Label</span>
            <input
              className="sb-style-input"
              type="text"
              value={String(first.get("label") ?? "")}
              placeholder="Tulis label panah..."
              maxLength={80}
              aria-label="Label panah"
              onChange={(e) =>
                ids.forEach((edgeId) => boardDoc.updateEdgeLabel(edgeId, e.target.value))
              }
            />
          </div>
          <ArrowStyleControls
            showLabels
            value={{
              strokeWidth: readEdgeStrokeWidth(first.get("strokeWidth")),
              strokeStyle: readEdgeStrokeStyle(first.get("strokeStyle")),
              headType: readEdgeHeadType(first.get("headType")),
              pathType: readEdgePathType(first.get("pathType")),
              opacity: readEdgeOpacity(first.get("opacity")),
            }}
            color={readColor(first)}
            onColorAuto={() => ids.forEach((edgeId) => boardDoc.updateEdgeField(edgeId, "strokeColor", null))}
            onChange={(key, value) => ids.forEach((edgeId) => boardDoc.updateEdgeField(edgeId, key, value))}
            onDelete={() => boardDoc.softDeleteEdges(ids)}
            deleteLabel="Hapus panah"
          />
        </div>
      </aside>
    );
  }

  const item = boardDoc.items.get(target.id);
  if (!item) return null;
  return (
    <aside className="sb-style-panel" aria-label="Pengaturan gaya panah bebas">
      <header className="sb-style-panel-head">
        <span className="sb-style-panel-title">Panah bebas</span>
        <button type="button" className="sb-icon-btn" aria-label="Tutup panel gaya" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>
      <div className="sb-style-panel-body">
        <div className="sb-hypha-toolbar-group" aria-label="Label panah">
          <span className="sb-style-label">Label</span>
          <input
            className="sb-style-input"
            type="text"
            value={String(item.get("label") ?? "")}
            placeholder="Tulis label panah..."
            maxLength={80}
            aria-label="Label panah"
            onChange={(e) => boardDoc.updateItemField(target.id, "label", e.target.value)}
          />
        </div>
        <ArrowStyleControls
          showLabels
          value={{
            strokeWidth: readEdgeStrokeWidth(item.get("strokeWidth")),
            strokeStyle: readEdgeStrokeStyle(item.get("strokeStyle")),
            headType: readEdgeHeadType(item.get("headType")),
            pathType: readEdgePathType(item.get("pathType")),
            opacity: readEdgeOpacity(item.get("opacity")),
          }}
          color={readColor(item)}
          onColorAuto={() => boardDoc.updateItemField(target.id, "strokeColor", null)}
          onChange={(key, value) => boardDoc.updateItemField(target.id, key, value)}
          onDelete={() => boardDoc.softDeleteItem(target.id)}
          deleteLabel="Hapus panah"
        />
      </div>
    </aside>
  );
}
