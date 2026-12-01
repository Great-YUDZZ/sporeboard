import { useEffect, useState } from "react";
import type { BoardItemSnapshot, SporeBoardDoc } from "../yjs/doc.js";

export interface DeletedItemsPanelProps {
  boardDoc: SporeBoardDoc;
  readOnly?: boolean;
  onRestored?: (itemId: string) => void;
}

// Panel pemulihan item yang di-soft-delete beserta panah hifa terkaitnya.
export function DeletedItemsPanel({
  boardDoc,
  readOnly = false,
  onRestored,
}: DeletedItemsPanelProps) {
  const [deletedItems, setDeletedItems] = useState<BoardItemSnapshot[]>([]);

  useEffect(() => {
    const refresh = () => {
      const all = boardDoc.listItems(true);
      setDeletedItems(all.filter((i) => i.deleted).sort((a, b) => b.updatedAt - a.updatedAt));
    };
    refresh();
    boardDoc.items.observeDeep(refresh);
    return () => {
      boardDoc.items.unobserveDeep(refresh);
    };
  }, [boardDoc]);

  if (deletedItems.length === 0) {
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
              Tipe: {item.type} · oleh {item.createdByName}
            </div>
          </div>
          {!readOnly && (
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
                flexShrink: 0,
              }}
              onClick={() => {
                boardDoc.restoreItem(item.id);
                onRestored?.(item.id);
              }}
            >
              Pulihkan
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
