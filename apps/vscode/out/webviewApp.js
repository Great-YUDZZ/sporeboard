import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@sporeboard/board/styles.css";
import { BoardSyncProvider, fileItemKind, imageItemKind, ItemKindRegistry, kanbanItemKind, noteItemKind, progressItemKind, shapeItemKind, SporeBoardDoc, SporeCanvas, SporeCursors, todoItemKind, usePresence, videoItemKind, } from "@sporeboard/board";
function WebviewBoardApp({ cfg }) {
    const registry = useMemo(() => {
        const reg = new ItemKindRegistry();
        reg.register(noteItemKind);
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
    const [provider, setProvider] = useState(null);
    const [status, setStatus] = useState("connecting");
    const author = useMemo(() => ({
        userId: cfg.userId,
        name: cfg.username,
        color: cfg.color,
        isAgent: false,
    }), [cfg.userId, cfg.username, cfg.color]);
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
        const onMsg = (ev) => {
            if (ev.data && ev.data.type === "resync") {
                sync.resyncNow();
            }
        };
        window.addEventListener("message", onMsg);
        return () => {
            window.removeEventListener("message", onMsg);
            sync.destroy();
            boardDoc.destroy();
        };
    }, [cfg, boardDoc]);
    const { remotePeers, editingPeersByItem, updateCursor, setEditingItem } = usePresence(provider?.awareness ?? null, author);
    return (_jsxs("div", { style: { width: "100vw", height: "100vh", position: "relative" }, children: [_jsxs("div", { style: {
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
                }, children: [_jsx("strong", { children: cfg.boardTitle }), _jsx("span", { style: { color: status === "connected" ? "var(--sb-accent-sage)" : "var(--sb-status-blocker)" }, children: status === "connected" ? "Tersambung" : status }), _jsx("button", { type: "button", className: "sb-icon-btn", style: { fontSize: 11, padding: "2px 8px" }, onClick: () => provider?.resyncNow(), children: "Sinkron ulang" })] }), _jsx(SporeCanvas, { boardDoc: boardDoc, registry: registry, author: author, awareness: provider?.awareness ?? null, editingPeersByItem: editingPeersByItem, onCursorMove: updateCursor, onSetEditingItem: setEditingItem, renderOverlay: (rf) => _jsx(SporeCursors, { peers: remotePeers, rfInstance: rf }) })] }));
}
const boot = window
    .__SPOREBOARD_IDE_BOOT__;
const root = document.getElementById("root");
if (boot && root) {
    createRoot(root).render(_jsx(StrictMode, { children: _jsx(WebviewBoardApp, { cfg: boot }) }));
}
//# sourceMappingURL=webviewApp.js.map