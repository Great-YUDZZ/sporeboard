import { useEffect, useState } from "react";
import { TRASH_RETENTION_DAYS } from "@sporeboard/shared";
import type { BoardEdgeSnapshot, BoardItemSnapshot, SporeBoardDoc } from "../yjs/doc.js";

export interface DeletedItemsPanelProps {
  boardDoc: SporeBoardDoc;
  readOnly?: boolean;
  onRestored?: (itemId: string) => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Sisa masa inap di tempat sampah. Entri lama tanpa deletedAt jatuh ke updatedAt,
// sehingga tetap punya perkiraan waktu hapus yang wajar.
function remainingDays(deletedAt: number): number {
  if (deletedAt <= 0) return TRASH_RETENTION_DAYS;
  const elapsedDays = Math.floor((Date.now() - deletedAt) / DAY_MS);
  return Math.max(0, TRASH_RETENTION_DAYS - elapsedDays);
}

function retentionLabel(deletedAt: number): string {
  const left = remainingDays(deletedAt);
  if (left <= 0) return "Siap dihapus permanen";
  return `Tersisa ${left} hari`;
}

// Panel pemulihan item dan panah yang di-soft-delete, sekaligus penghapusan
// permanen lebih cepat sebelum masa inap 30 hari habis.
export function DeletedItemsPanel({
  boardDoc,
  readOnly = false,
  onRestored,
}: DeletedItemsPanelProps) {
  const [deletedItems, setDeletedItems] = useState<BoardItemSnapshot[]>([]);
  const [deletedEdges, setDeletedEdges] = useState<BoardEdgeSnapshot[]>([]);

  useEffect(() => {
    const refresh = () => {
      const items = boardDoc.listItems(true).filter((i) => i.deleted);
      items.sort((a, b) => b.deletedAt - a.deletedAt || b.updatedAt - a.updatedAt);
      setDeletedItems(items);
      const edges = boardDoc.listEdges(true).filter((e) => e.deleted);
      edges.sort((a, b) => b.deletedAt - a.deletedAt);
      setDeletedEdges(edges);
    };
    refresh();
    boardDoc.items.observeDeep(refresh);
    boardDoc.edges.observeDeep(refresh);
    return () => {
      boardDoc.items.unobserveDeep(refresh);
      boardDoc.edges.unobserveDeep(refresh);
    };
  }, [boardDoc]);

  if (deletedItems.length === 0 && deletedEdges.length === 0) {
    return (
      <div style={{ fontSize: 13, color: "var(--sb-text-muted)", padding: "12px 0" }}>
        Tidak ada item terhapus di papan ini.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {deletedItems.map((item) => (
        <div
          key={item.id}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            padding: "10px 0",
            borderBottom: "1px solid var(--sb-border-hairline)",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {item.title || `Item ${item.type}`}
            </div>
            <div style={{ fontSize: 11, color: "var(--sb-text-muted)" }}>
              Tipe: {item.type} · oleh {item.createdByName} · {retentionLabel(item.deletedAt)}
            </div>
          </div>
          {!readOnly && (
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                style={{
                  minHeight: 32,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "1px solid var(--sb-border-hairline)",
                  background: "var(--sb-bg-surface)",
                  color: "var(--sb-text-primary)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
                onClick={() => {
                  boardDoc.restoreItem(item.id);
                  onRestored?.(item.id);
                }}
              >
                Pulihkan
              </button>
              <button
                type="button"
                style={{
                  minHeight: 32,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "1px solid var(--sb-border-hairline)",
                  background: "transparent",
                  color: "var(--sb-status-danger, #B91C1C)",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
                onClick={() => {
                  const label = item.title || `Item ${item.type}`;
                  if (window.confirm(`Hapus permanen "${label}"? Tindakan ini tidak dapat dibatalkan.`)) {
                    boardDoc.hardDeleteItem(item.id);
                  }
                }}
              >
                Hapus permanen
              </button>
            </div>
          )}
        </div>
      ))}

      {deletedEdges.length > 0 && (
        <div style={{ marginTop: 4 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--sb-text-muted)", marginBottom: 6 }}>
            Panah terhapus
          </div>
          {deletedEdges.map((edge) => (
            <div
              key={edge.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                padding: "8px 0",
                borderBottom: "1px solid var(--sb-border-hairline)",
              }}
            >
              <div style={{ minWidth: 0, fontSize: 12, color: "var(--sb-text-muted)" }}>
                {edge.label || "Panah tanpa label"} · {retentionLabel(edge.deletedAt)}
              </div>
              {!readOnly && (
                <button
                  type="button"
                  style={{
                    minHeight: 32,
                    padding: "0 10px",
                    borderRadius: 8,
                    border: "1px solid var(--sb-border-hairline)",
                    background: "transparent",
                    color: "var(--sb-status-danger, #B91C1C)",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                  onClick={() => {
                    if (window.confirm("Hapus permanen panah ini? Tindakan ini tidak dapat dibatalkan.")) {
                      boardDoc.hardDeleteEdge(edge.id);
                    }
                  }}
                >
                  Hapus permanen
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}