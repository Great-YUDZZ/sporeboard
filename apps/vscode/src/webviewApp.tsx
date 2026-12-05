import { StrictMode, useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import "@sporeboard/board/styles.css";
import {
  BoardSyncProvider,
  codeItemKind,
  fileItemKind,
  imageItemKind,
  ItemKindRegistry,
  kanbanItemKind,
  LocalCustomCursor,
  noteItemKind,
  progressItemKind,
  shapeItemKind,
  SporeBoardDoc,
  SporeCanvas,
  SporeCursors,
  todoItemKind,
  usePresence,
  videoItemKind,
  type BoardSyncStatus,
} from "@sporeboard/board";

interface IdeBootConfig {
  serverUrl: string;
  token: string;
  boardId: string;
  boardTitle: string;
  userId: string;
  username: string;
  color: string;
  theme: "light" | "dark";
}

function WebviewBoardApp({ cfg }: { cfg: IdeBootConfig }) {
  const registry = useMemo(() => {
    const reg = new ItemKindRegistry();
    reg.register(noteItemKind);
    reg.register(codeItemKind);
    reg.register(progressItemKind);
    reg.register(todoItemKind);
    reg.register(shapeItemKind);
    reg.register(kanbanItemKind);
    reg.register(imageItemKind);
    reg.register(videoItemKind);
    reg.register(fileItemKind);
    return reg;
  }, []);

  const boardDoc = useMemo(() => new SporeBoardDoc(cfg.boardId), [cfg.boardId]);
  const [provider, setProvider] = useState<BoardSyncProvider | null>(null);
  const [status, setStatus] = useState<BoardSyncStatus>("connecting");

  const author = useMemo(
    () => ({
      userId: cfg.userId,
      name: cfg.username,
      color: cfg.color,
      isAgent: false,
    }),
    [cfg.userId, cfg.username, cfg.color],
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", cfg.theme);
    const sync = new BoardSyncProvider({
      boardId: cfg.boardId,
      serverUrl: cfg.serverUrl,
      token: cfg.token,
      doc: boardDoc.doc,
      onStatusChange: setStatus,
    });
    setProvider(sync);

    const onMsg = (ev: MessageEvent) => {
      if (ev.data && ev.data.type === "resync") {
        sync.resyncNow();
      }
    };
    window.addEventListener("message", onMsg);
    return () => {
      window.removeEventListener("message", onMsg);
      // boardDoc tidak di-destroy karena instansinya memoized dan dipakai ulang saat
      // effect berjalan lagi (StrictMode atau cfg berubah); mematikan UndoManager
      // membuat undo mati permanen.
      sync.destroy();
    };
  }, [cfg, boardDoc]);

  const { remotePeers, editingPeersByItem, updateCursor, setEditingItem } = usePresence(
    provider?.awareness ?? null,
    author,
  );

  const renderOverlay = useCallback(
    (rf: Parameters<NonNullable<ComponentProps<typeof SporeCanvas>["renderOverlay"]>>[0]) => (
      <SporeCursors peers={remotePeers} rfInstance={rf} />
    ),
    [remotePeers],
  );

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <LocalCustomCursor color={cfg.color} label={cfg.username} showLabel />
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 12,
          zIndex: 30,
          padding: "5px 10px",
          borderRadius: 10,
          background: "var(--sb-bg-surface)",
          border: "1px solid var(--sb-border-hairline)",
          fontSize: 12,
          display: "flex",
          gap: 10,
          alignItems: "center",
        }}
      >
        <strong>{cfg.boardTitle}</strong>
        <span style={{ color: status === "connected" ? "var(--sb-accent-sage)" : "var(--sb-status-blocker)" }}>
          {status === "connected" ? "Tersambung" : status}
        </span>
        <button
          type="button"
          className="sb-icon-btn"
          style={{ fontSize: 11, padding: "2px 8px" }}
          onClick={() => provider?.resyncNow()}
        >
          Sinkron ulang
        </button>
      </div>

      <SporeCanvas
        boardDoc={boardDoc}
        registry={registry}
        author={author}
        awareness={provider?.awareness ?? null}
        editingPeersByItem={editingPeersByItem}
        onCursorMove={updateCursor}
        onSetEditingItem={setEditingItem}
        renderOverlay={renderOverlay}
      />
    </div>
  );
}

const boot = (window as unknown as { __SPOREBOARD_IDE_BOOT__?: IdeBootConfig })
  .__SPOREBOARD_IDE_BOOT__;
const root = document.getElementById("root");
if (boot && root) {
  createRoot(root).render(
    <StrictMode>
      <WebviewBoardApp cfg={boot} />
    </StrictMode>,
  );
}
