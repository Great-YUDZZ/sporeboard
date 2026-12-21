import { ArrowStyleControls } from "../edges/ArrowStyleControls.js";
import { normalizeHexColor } from "../theme/cursorColor.js";
import type { WikiGraph } from "../links/wikiLinks.js";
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
  | { kind: "item"; id: string };

export interface StylePanelProps {
  boardDoc: SporeBoardDoc;
  target: StylePanelTarget | null;
  onClose: () => void;
  onDuplicate?: (itemId: string) => void;
  // Panel gaya pindah ke kanan saat Mode Flow memakai sisi kiri untuk perpustakaan bentuk.
  side?: "left" | "right";
  // Graf wiki-link untuk daftar tautan keluar dan backlink.
  wikiGraph?: WikiGraph;
  onFocusItem?: (itemId: string) => void;
}

function readColor(map: { get: (key: string) => unknown }): string | null {
  const stroke = map.get("strokeColor");
  const base = map.get("color");
  return (
    normalizeHexColor(typeof stroke === "string" ? stroke : null) ??
    normalizeHexColor(typeof base === "string" ? base : null)
  );
}

function readLink(map: { get: (key: string) => unknown }): string {
  const raw = map.get("link");
  return typeof raw === "string" ? raw : "";
}

function readLayer(map: { get: (key: string) => unknown }): number {
  const value = Number(map.get("layer"));
  return Number.isFinite(value) ? Math.round(value) : 0;
}

function isSafeLink(link: string): boolean {
  return /^https?:\/\//i.test(link.trim());
}

function CloseIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

function LayerIcon({ direction }: { direction: "up" | "down" }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d={direction === "up" ? "M8 12V4M4.5 7.5L8 4l3.5 3.5" : "M8 4v8M4.5 8.5L8 12l3.5-3.5"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function OpenLinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M6.5 3.5H4a1 1 0 00-1 1V13a1 1 0 001 1h8.5a1 1 0 001-1V10.5M9 3h4v4M12.5 3.5L7 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface SharedSectionProps {
  layer: number;
  link: string;
  onLayer: (next: number) => void;
  onLink: (next: string) => void;
}

// Kontrol lapisan dan tautan, sama untuk panah hifa maupun panah bebas.
function LayerAndLinkSections({ layer, link, onLayer, onLink }: SharedSectionProps) {
  return (
    <>
      <div className="sb-hypha-toolbar-group" aria-label="Lapisan panah">
        <span className="sb-style-label">Lapisan</span>
        <button
          type="button"
          className="sb-hypha-tool-btn"
          aria-label="Turunkan lapisan"
          title="Turunkan lapisan"
          onClick={() => onLayer(layer - 1)}
        >
          <LayerIcon direction="down" />
        </button>
        <button
          type="button"
          className="sb-hypha-tool-btn"
          aria-label="Naikkan lapisan"
          title="Naikkan lapisan"
          onClick={() => onLayer(layer + 1)}
        >
          <LayerIcon direction="up" />
        </button>
        <span className="sb-style-meta">z {layer}</span>
      </div>

      <div className="sb-hypha-toolbar-group" aria-label="Tautan panah">
        <span className="sb-style-label">Tautan</span>
        <input
          className="sb-style-input"
          type="url"
          value={link}
          placeholder="https://..."
          maxLength={300}
          aria-label="Tautan panah"
          onChange={(e) => onLink(e.target.value)}
        />
        {isSafeLink(link) && (
          <a
            className="sb-hypha-tool-btn"
            href={link.trim()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Buka tautan"
            title="Buka tautan"
          >
            <OpenLinkIcon />
          </a>
        )}
      </div>
    </>
  );
}

// Daftar tautan keluar dan backlink untuk item terpilih.
function LinkSection({
  graph,
  itemId,
  onFocusItem,
}: {
  graph?: WikiGraph;
  itemId: string;
  onFocusItem?: (itemId: string) => void;
}) {
  if (!graph) return null;
  const outgoing = graph.outgoingByItem.get(itemId) ?? [];
  const backlinks = graph.backlinksByItem.get(itemId) ?? [];
  if (outgoing.length === 0 && backlinks.length === 0) return null;
  const titleOf = (id: string) => graph.titleById.get(id) || id;

  return (
    <div className="sb-hypha-toolbar-group" aria-label="Tautan wiki">
      {outgoing.length > 0 && (
        <>
          <span className="sb-style-label">Tautan keluar</span>
          <div className="sb-link-chips">
            {outgoing.map((link) => (
              <button
                key={link.key}
                type="button"
                className="sb-link-chip"
                title={`Buka ${titleOf(link.toId)}`}
                onClick={() => onFocusItem?.(link.toId)}
              >
                {titleOf(link.toId)}
              </button>
            ))}
          </div>
        </>
      )}
      {backlinks.length > 0 && (
        <>
          <span className="sb-style-label">Dirujuk oleh</span>
          <div className="sb-link-chips">
            {backlinks.map((link) => (
              <button
                key={link.key}
                type="button"
                className="sb-link-chip is-backlink"
                title={`Buka ${titleOf(link.fromId)}`}
                onClick={() => onFocusItem?.(link.fromId)}
              >
                {titleOf(link.fromId)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Panel gaya di sisi kiri kanvas, muncul saat panah hifa atau panah bebas dipilih.
// Nilai dibaca langsung dari Y.Map sehingga selalu mengikuti perubahan terbaru.
export function StylePanel({ boardDoc, target, onClose, onDuplicate, side = "left", wikiGraph, onFocusItem }: StylePanelProps) {
  if (!target) return null;
  const panelClass = side === "right" ? "sb-style-panel is-right" : "sb-style-panel";

  if (target.kind === "edges") {
    const first = boardDoc.edges.get(target.ids[0]);
    if (!first) return null;
    const ids = target.ids;
    return (
      <aside className={panelClass} aria-label="Pengaturan gaya panah">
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
          <LayerAndLinkSections
            layer={readLayer(first)}
            link={readLink(first)}
            onLayer={(next) => ids.forEach((edgeId) => boardDoc.updateEdgeField(edgeId, "layer", next))}
            onLink={(next) => ids.forEach((edgeId) => boardDoc.updateEdgeField(edgeId, "link", next))}
          />
        </div>
      </aside>
    );
  }

  const item = boardDoc.items.get(target.id);
  if (!item) return null;
  const itemType = String(item.get("type") ?? "note");
  const isArrow = itemType === "arrow";
  const outgoing = wikiGraph?.outgoingByItem.get(target.id) ?? [];
  const backlinks = wikiGraph?.backlinksByItem.get(target.id) ?? [];
  // Item biasa hanya menampilkan panel kalau punya tautan wiki.
  if (!isArrow && outgoing.length === 0 && backlinks.length === 0) return null;

  return (
    <aside
      className={panelClass}
      aria-label={isArrow ? "Pengaturan gaya panah bebas" : "Tautan kartu"}
    >
      <header className="sb-style-panel-head">
        <span className="sb-style-panel-title">{isArrow ? "Panah bebas" : "Tautan kartu"}</span>
        <button type="button" className="sb-icon-btn" aria-label="Tutup panel gaya" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>
      <div className="sb-style-panel-body">
        {isArrow && (
          <>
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
            <LayerAndLinkSections
              layer={readLayer(item)}
              link={readLink(item)}
              onLayer={(next) => boardDoc.updateItemField(target.id, "layer", next)}
              onLink={(next) => boardDoc.updateItemField(target.id, "link", next)}
            />
            {onDuplicate && (
              <button
                type="button"
                className="sb-style-action"
                onClick={() => onDuplicate(target.id)}
              >
                Duplikat panah
              </button>
            )}
          </>
        )}
        <LinkSection graph={wikiGraph} itemId={target.id} onFocusItem={onFocusItem} />
      </div>
    </aside>
  );
}
