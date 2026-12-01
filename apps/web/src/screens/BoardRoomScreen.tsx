import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BoardSyncProvider,
  ItemKindRegistry,
  noteItemKind,
  populateBenchmarkBoard,
  SporeBoardDoc,
  SporeCanvas,
  SporeCursors,
  usePresence,
  type BoardSyncStatus,
  type ThemeMode,
} from "@sporeboard/board";
import type { BoardDTO } from "../lib/api.js";
import type { StoredSession } from "../lib/storage.js";
import { EmptyStateBox, OfflineBanner } from "../components/BoundaryStates.js";

export interface BoardRoomScreenProps {
  session: StoredSession;
  board: BoardDTO;
  theme: ThemeMode;
  reduceMotion: boolean;
  benchmarkMode?: boolean;
  onToggleTheme: () => void;
  onToggleReduceMotion: () => void;
  onBack: () => void;
  onRevoked: () => void;
  onNotify: (text: string) => void;
}

export function buildBoardRegistry(): ItemKindRegistry {
  const reg = new ItemKindRegistry();
  reg.register(noteItemKind);
  return reg;
}

export function BoardRoomScreen({
  session,
  board,
  theme,
  reduceMotion,
  benchmarkMode = false,
  onToggleTheme,
  onToggleReduceMotion,
  onBack,
  onRevoked,
  onNotify,
}: BoardRoomScreenProps) {
  const registry = useMemo(() => buildBoardRegistry(), []);
  const boardDoc = useMemo(() => new SporeBoardDoc(board.id), [board.id]);
  const [provider, setProvider] = useState<BoardSyncProvider | null>(null);
  const [syncStatus, setSyncStatus] = useState<BoardSyncStatus>(benchmarkMode ? "connected" : "connecting");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCommentItem, setSelectedCommentItem] = useState<string | null>(null);
  const [focusItemId, setFocusItemId] = useState<string | null>(null);

  const author = useMemo(
    () => ({
      userId: session.userId,
      name: session.username,
      color: session.color,
      isAgent: false,
    }),
    [session.userId, session.username, session.color],
  );

  // Pasang mode benchmark 300 item atau sinkronisasi WebSocket + IndexedDB nyata.
  useEffect(() => {
    if (benchmarkMode) {
      const stats = populateBenchmarkBoard(boardDoc.doc, 300, 150);
      onNotify(`Mode benchmark: ${stats.nodeCount} catatan + ${stats.edgeCount} panah (${stats.populateMs.toFixed(1)} ms).`);
      return () => {
        boardDoc.destroy();
      };
    }

    const syncProvider = new BoardSyncProvider({
      boardId: board.id,
      serverUrl: session.serverUrl,
      token: session.token,
      doc: boardDoc.doc,
      onStatusChange: setSyncStatus,
      onTombstoned: () => {
        onNotify("Papan ini telah dihapus permanen dan salinan lokal dibersihkan.");
        onBack();
      },
      onRevoked: () => {
        onNotify("Sesi aksesmu sudah dicabut oleh pemilik koloni.");
        onRevoked();
      },
    });
    setProvider(syncProvider);

    return () => {
      syncProvider.destroy();
      boardDoc.destroy();
    };
  }, [benchmarkMode, board.id, boardDoc, session.serverUrl, session.token, onBack, onRevoked, onNotify]);

  const { remotePeers, editingPeersByItem, updateCursor, setEditingItem } = usePresence(
    provider?.awareness ?? null,
    author,
  );

  const handleCreateFirstNote = useCallback(() => {
    const { id, map } = registry.createItemYMap("note", { x: 240, y: 180 }, author, {
      title: "Catatan pertama",
    });
    boardDoc.insertItemMap(id, map);
  }, [registry, author, boardDoc]);

  const statusText: Record<BoardSyncStatus, string> = {
    connecting: "Menyambungkan...",
    syncing: "Menyinkronkan...",
    connected: "Tersambung",
    offline: "Offline - tersimpan lokal",
    tombstoned: "Papan dihapus permanen",
    revoked: "Akses dicabut",
  };

  return (
    <div className="board-room">
      <div style={{ flex: 1, position: "relative", minWidth: 0 }}>
        <header className="board-topbar">
          <div className="board-topbar-pill">
            <button type="button" className="btn-secondary" style={{ minHeight: 32, padding: "0 10px" }} onClick={onBack}>
              Kembali
            </button>
            <strong style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {board.title}
            </strong>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 12,
                color: syncStatus === "connected" ? "var(--sb-accent-sage)" : "var(--sb-status-blocker)",
              }}
            >
              <span
                className="sb-status-dot"
                style={{
                  background: syncStatus === "connected" ? "var(--sb-accent-sage)" : "var(--sb-status-blocker)",
                }}
              />
              {statusText[syncStatus]}
            </span>
          </div>

          <div className="board-topbar-pill">
            <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
              {remotePeers.length + 1} online
            </span>
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 32, padding: "0 10px" }}
              onClick={onToggleReduceMotion}
              title="Matikan animasi untuk performa lebih ringan"
            >
              {reduceMotion ? "Animasi mati" : "Animasi aktif"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 32, padding: "0 10px" }}
              onClick={onToggleTheme}
            >
              {theme === "light" ? "Gelap" : "Terang"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 32, padding: "0 10px" }}
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? "Tutup panel" : "Panel"}
            </button>
          </div>
        </header>

        {syncStatus === "offline" && (
          <div style={{ position: "absolute", top: 68, left: 16, right: 16, zIndex: 24, maxWidth: 640 }}>
            <OfflineBanner onRetry={() => provider?.resyncNow()} />
          </div>
        )}

        <SporeCanvas
          boardDoc={boardDoc}
          registry={registry}
          author={author}
          awareness={provider?.awareness ?? null}
          reduceMotion={reduceMotion}
          editingPeersByItem={editingPeersByItem}
          focusItemId={focusItemId}
          onFocusHandled={() => setFocusItemId(null)}
          onCursorMove={updateCursor}
          onSetEditingItem={setEditingItem}
          onOpenComments={(itemId) => {
            setSelectedCommentItem(itemId);
            setDrawerOpen(true);
          }}
          renderOverlay={(rf) => <SporeCursors peers={remotePeers} rfInstance={rf} />}
          emptyState={
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none", zIndex: 5 }}>
              <div style={{ pointerEvents: "auto" }}>
                <EmptyStateBox
                  title="Papan masih kosong"
                  description="Tambahkan catatan pertama untuk mulai berkolaborasi atau tarik panah hifa antar ide."
                  actionLabel="Buat catatan pertama"
                  onAction={handleCreateFirstNote}
                />
              </div>
            </div>
          }
        />
      </div>

      {drawerOpen && (
        <aside className="board-drawer" aria-label="Panel informasi papan">
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--sb-border-hairline)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 14 }}>Diskusi & Pemulihan</strong>
            <button type="button" className="btn-secondary" style={{ minHeight: 30, padding: "0 10px" }} onClick={() => setDrawerOpen(false)}>
              Tutup
            </button>
          </div>
          <div style={{ padding: 16, overflowY: "auto", flex: 1 }}>
            <div style={{ fontSize: 12, color: "var(--sb-text-muted)", marginBottom: 12 }}>
              {selectedCommentItem ? `Item terpilih: ${selectedCommentItem}` : "Pilih catatan di kanvas untuk melihat komentar terkait."}
            </div>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: "100%" }}
              onClick={() => {
                if (selectedCommentItem) setFocusItemId(selectedCommentItem);
              }}
              disabled={!selectedCommentItem}
            >
              Fokuskan ke item terpilih
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
