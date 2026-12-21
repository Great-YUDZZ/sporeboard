import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AgentChatPanel,
  applyNativeInboxUpdates,
  arrowItemKind,
  BoardSyncProvider,
  classifyMediaItemType,
  codeItemKind,
  CursorArrowSvg,
  CursorColorCustomizer,
  DeletedItemsPanel,
  DiscussionPanel,
  enqueueNativeOutboxUpdate,
  fileItemKind,
  fileTreeItemKind,
  frameItemKind,
  gitItemKind,
  imageItemKind,
  ItemKindRegistry,
  kanbanItemKind,
  LocalBoardStore,
  noteItemKind,
  populateBenchmarkBoard,
  progressItemKind,
  seedBoardTemplate,
  shapeItemKind,
  sketchItemKind,
  SporeBoardDoc,
  SporeCanvas,
  SporeCursors,
  TemplateGallery,
  todoItemKind,
  uploadFileInChunks,
  usePresence,
  videoItemKind,
  type BoardSyncStatus,
  type ThemeMode,
} from "@sporeboard/board";
import type { AgentMessage } from "@sporeboard/shared";
import { apiClient, type BoardDTO } from "../lib/api.js";
import { onDesktopFileDrop, isTauriDesktop, pickProjectFolder, readDroppedFile, readGitStatus, readProjectFile, saveExportFile, scanProjectTree } from "../lib/desktopBridge.js";
import type { StoredSession } from "../lib/storage.js";
import { renameLocalBoard } from "../lib/localBoards.js";
import { getLocalFileUrl, loadLocalFileUrls, putLocalFile } from "../lib/localMedia.js";
import { OfflineBanner } from "../components/BoundaryStates.js";

export interface BoardRoomScreenProps {
  session: StoredSession;
  board: BoardDTO;
  theme: ThemeMode;
  reduceMotion: boolean;
  benchmarkMode?: boolean;
  onToggleTheme: () => void;
  onToggleReduceMotion: () => void;
  onUpdateCursorColor: (nextHex: string) => void;
  onRenameBoard?: (updated: BoardDTO) => void;
  onBack: () => void;
  onRevoked: () => void;
  onNotify: (text: string) => void;
}

export function buildBoardRegistry(): ItemKindRegistry {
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
  reg.register(arrowItemKind);
  reg.register(fileTreeItemKind);
  reg.register(gitItemKind);
  reg.register(frameItemKind);
  reg.register(sketchItemKind);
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
  onUpdateCursorColor,
  onRenameBoard,
  onBack,
  onRevoked,
  onNotify,
}: BoardRoomScreenProps) {
  const registry = useMemo(() => buildBoardRegistry(), []);
  const boardDoc = useMemo(() => new SporeBoardDoc(board.id), [board.id]);
  // Koloni di perangkat tidak punya server: kanvas hanya memakai IndexedDB.
  const localMode = Boolean(session.isLocalDevice);
  const [provider, setProvider] = useState<BoardSyncProvider | null>(null);
  const [localFileUrls, setLocalFileUrls] = useState<Record<string, string>>({});
  const [syncStatus, setSyncStatus] = useState<BoardSyncStatus>(
    benchmarkMode || localMode ? "connected" : "connecting",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cursorPopoverOpen, setCursorPopoverOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(board.title);
  const [savingTitle, setSavingTitle] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"discussion" | "agents" | "deleted">("discussion");
  const [selectedCommentItem, setSelectedCommentItem] = useState<string | null>(null);
  const [focusItemId, setFocusItemId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [memberNamesById, setMemberNamesById] = useState<Record<string, string>>({
    [session.userId]: session.username,
  });
  const [memberColorsById, setMemberColorsById] = useState<Record<string, string>>({
    [session.userId]: session.color,
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cursorPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraftTitle(board.title);
    setEditingTitle(false);
  }, [board.id, board.title]);

  const handleSaveTitle = async () => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      onNotify("Judul papan tidak boleh kosong.");
      setDraftTitle(board.title);
      setEditingTitle(false);
      return;
    }
    if (trimmed === board.title || benchmarkMode) {
      setEditingTitle(false);
      return;
    }
    setSavingTitle(true);
    try {
      const updated = localMode
        ? renameLocalBoard(session.colonyId, board.id, trimmed)
        : await apiClient.renameBoard(session.serverUrl, session.token, board.id, trimmed);
      if (!updated) {
        setDraftTitle(board.title);
        setEditingTitle(false);
        onNotify("Gagal mengubah nama kanvas.");
        return;
      }
      onRenameBoard?.(updated);
      setEditingTitle(false);
      onNotify(`Nama kanvas diubah menjadi "${updated.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mengubah nama kanvas.");
      setDraftTitle(board.title);
    } finally {
      setSavingTitle(false);
    }
  };

  useEffect(() => {
    if (!cursorPopoverOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (cursorPopoverRef.current && !cursorPopoverRef.current.contains(e.target as Node)) {
        setCursorPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCursorPopoverOpen(false);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cursorPopoverOpen]);

  const loadAgentMessages = useCallback(async () => {
    if (benchmarkMode || localMode) return;
    setLoadingMessages(true);
    try {
      const res = await apiClient.listAgentMessages(session.serverUrl, session.token, board.id);
      setAgentMessages(res.messages ?? []);
    } catch {
      // Abaikan jika offline.
    } finally {
      setLoadingMessages(false);
    }
  }, [benchmarkMode, localMode, session.serverUrl, session.token, board.id]);

  useEffect(() => {
    if (drawerOpen && drawerTab === "agents") {
      void loadAgentMessages();
    }
  }, [drawerOpen, drawerTab, loadAgentMessages]);

  useEffect(() => {
    if (benchmarkMode || localMode) return;
    void apiClient
      .getColony(session.serverUrl, session.token, session.colonyId)
      .then((col) => {
        const nextNames: Record<string, string> = { [session.userId]: session.username };
        const nextColors: Record<string, string> = { [session.userId]: session.color };
        for (const m of col.members ?? []) {
          nextNames[m.userId] = m.username;
          if (m.color) {
            nextColors[m.userId] = m.color;
          }
        }
        setMemberNamesById(nextNames);
        setMemberColorsById(nextColors);
      })
      .catch(() => {});
  }, [benchmarkMode, localMode, session.serverUrl, session.token, session.colonyId, session.userId, session.username, session.color]);

  const author = useMemo(
    () => ({
      userId: session.userId,
      name: session.username,
      color: session.color,
      isAgent: false,
    }),
    [session.userId, session.username, session.color],
  );

  // Muat object URL berkas lokal untuk semua item media yang sudah punya hash.
  // Object URL dibuat dari Blob di IndexedDB, jadi tidak ada permintaan jaringan.
  useEffect(() => {
    if (!localMode) return;
    let cancelled = false;
    const collectHashes = () => {
      const hashes: string[] = [];
      for (const item of boardDoc.listItems()) {
        const type = String(item.rawMap.get("type") ?? "");
        if (type !== "image" && type !== "video" && type !== "file") continue;
        const hash = String(item.rawMap.get("fileHash") ?? "");
        if (hash) hashes.push(hash);
      }
      return hashes;
    };
    const sync = async () => {
      const urls = await loadLocalFileUrls(collectHashes());
      if (!cancelled) {
        setLocalFileUrls((prev) => ({ ...prev, ...urls }));
      }
    };
    void sync();
    const observer = () => {
      void sync();
    };
    boardDoc.items.observeDeep(observer);
    return () => {
      cancelled = true;
      boardDoc.items.unobserveDeep(observer);
    };
  }, [localMode, boardDoc]);

  useEffect(() => {
    if (benchmarkMode) {
      const stats = populateBenchmarkBoard(boardDoc.doc, 300, 150);
      onNotify(`Mode benchmark: ${stats.nodeCount} catatan + ${stats.edgeCount} panah (${stats.populateMs.toFixed(1)} ms).`);
      // boardDoc adalah instansi memoized yang hidup lintas effect (StrictMode mount ulang),
      // jadi tidak di-destroy di sini agar UndoManager tetap melacak transaksi lokal.
      return () => {};
    }

    if (localMode) {
      // Mode perangkat: hanya IndexedDB, tanpa WebSocket maupun permintaan server.
      const store = new LocalBoardStore({
        boardId: board.id,
        doc: boardDoc.doc,
        onStatusChange: setSyncStatus,
      });
      return () => {
        store.destroy();
      };
    }

    // Antrean inbox native hanya relevan untuk papan yang disinkronkan lewat server.
    void applyNativeInboxUpdates(board.id, boardDoc.doc);

    const syncProvider = new BoardSyncProvider({
      boardId: board.id,
      serverUrl: session.serverUrl,
      token: session.token,
      doc: boardDoc.doc,
      onStatusChange: setSyncStatus,
      onOfflineUpdate: (update) => {
        void enqueueNativeOutboxUpdate(board.id, update);
      },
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

    // boardDoc tidak di-destroy karena instansinya memoized dan dipakai ulang saat
    // StrictMode mount ulang effect; mematikan UndoManager membuat undo mati permanen.
    return () => {
      syncProvider.destroy();
    };
  }, [benchmarkMode, localMode, board.id, boardDoc, session.serverUrl, session.token, onBack, onRevoked, onNotify]);

  const { remotePeers, editingPeersByItem, updateCursor, setEditingItem } = usePresence(
    provider?.awareness ?? null,
    author,
  );

  // Menanam template papan dokumentasi ke Y.Doc kosong. Semua kartu masuk
  // dalam satu transaksi sehingga cukup satu Ctrl+Z untuk membatalkannya.
  const handleApplyTemplate = useCallback(
    (templateId: string) => {
      const result = seedBoardTemplate({ boardDoc, registry, author, templateId });
      if (!result) return;
      onNotify(
        `${result.itemIds.length} kartu template ditambahkan${
          result.edgeCount > 0 ? ` dan ${result.edgeCount} panah` : ""
        }.`,
      );
    },
    [boardDoc, registry, author, onNotify],
  );

  const handleFileSelected = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;

      const mediaKind = classifyMediaItemType(file);
      const { id, map } = registry.createItemYMap(
        mediaKind,
        { x: 260 + Math.random() * 80, y: 160 + Math.random() * 80 },
        author,
        {
          fileName: file.name,
          fileSize: file.size,
          fileMime: file.type || "application/octet-stream",
          uploadStatus: "uploading",
          uploadProgress: 0,
        },
      );
      boardDoc.insertItemMap(id, map);

      try {
        // Mode perangkat menyimpan Blob di IndexedDB; mode server mengunggah ke /api.
        const result = localMode
          ? await putLocalFile(file)
          : await uploadFileInChunks({
              serverUrl: session.serverUrl,
              token: session.token,
              boardId: board.id,
              file,
              onProgress: (p) => {
                boardDoc.updateItemField(id, "uploadProgress", p.percent);
              },
            });
        boardDoc.transactLocal(() => {
          const target = boardDoc.items.get(id);
          if (!target) return;
          target.set("fileHash", result.sha256);
          target.set("fileName", result.name);
          target.set("fileSize", result.sizeBytes);
          target.set("fileMime", result.mime);
          target.set("uploadStatus", "ready");
          target.set("uploadProgress", 100);
        });
        if (localMode) {
          // Daftarkan object URL baru agar pratinjau langsung tampil tanpa menunggu observer.
          const url = await getLocalFileUrl(result.sha256);
          if (url) setLocalFileUrls((prev) => ({ ...prev, [result.sha256]: url }));
          onNotify(`"${result.name}" disimpan di perangkat.`);
        } else {
          onNotify(`"${result.name}" selesai diunggah.`);
        }
      } catch (err) {
        boardDoc.updateItemField(id, "uploadStatus", "unavailable");
        onNotify(err instanceof Error ? err.message : "Unggahan gagal atau perangkat offline.");
      }
    },
    [registry, author, boardDoc, localMode, session.serverUrl, session.token, board.id, onNotify],
  );

  const uploadFileBlob = useCallback(
    async (file: File) => {
      if (localMode) {
        const result = await putLocalFile(file);
        const url = await getLocalFileUrl(result.sha256);
        if (url) setLocalFileUrls((prev) => ({ ...prev, [result.sha256]: url }));
        return result;
      }
      return uploadFileInChunks({
        serverUrl: session.serverUrl,
        token: session.token,
        boardId: board.id,
        file,
      });
    },
    [localMode, session.serverUrl, session.token, board.id],
  );

  const resolveFileUrl = useCallback(
    (hash: string) => {
      // Berkas lokal dilayani dari object URL, bukan endpoint /api/files.
      if (localMode) return localFileUrls[hash] ?? "";
      const base = session.serverUrl.replace(/\/+$/, "");
      return `${base}/api/files/${encodeURIComponent(hash)}?token=${encodeURIComponent(session.token)}`;
    },
    [localMode, localFileUrls, session.serverUrl, session.token],
  );

  const handleFocusHandled = useCallback(() => {
    setFocusItemId(null);
  }, []);

  const handleOpenComments = useCallback((itemId: string) => {
    setSelectedCommentItem(itemId);
    setDrawerTab("discussion");
    setDrawerOpen(true);
  }, []);

  const handleTriggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleOpenLightbox = useCallback((url: string, title: string) => {
    setLightbox({ url, title });
  }, []);

  const handleKanbanHumanAction = useCallback(
    async (
      action: "create" | "move" | "mark_done" | "reopen" | "delete",
      itemId: string,
      payload: Record<string, unknown>,
    ) => {
      await apiClient.humanKanbanAction(session.serverUrl, session.token, board.id, {
        action,
        itemId,
        ...payload,
      });
      if (action === "mark_done") {
        onNotify("Tugas ditandai selesai.");
      } else if (action === "delete") {
        onNotify("Tugas dihapus dari papan Kanban.");
      } else if (action === "move") {
        onNotify("Status tugas Kanban diperbarui.");
      } else {
        onNotify("Daftar tugas diperbarui.");
      }
    },
    [session.serverUrl, session.token, board.id, onNotify],
  );

  const renderCursorOverlay = useCallback(
    (rf: Parameters<NonNullable<ComponentProps<typeof SporeCanvas>["renderOverlay"]>>[0]) => (
      <SporeCursors peers={remotePeers} rfInstance={rf} reduceMotion={reduceMotion} />
    ),
    [remotePeers, reduceMotion],
  );

  // Pencarian item hanya untuk papan yang sedang dibuka.
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchRevision, setSearchRevision] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bump = () => setSearchRevision((r) => r + 1);
    boardDoc.items.observeDeep(bump);
    return () => boardDoc.items.unobserveDeep(bump);
  }, [boardDoc]);

  // Ctrl+F fokus ke pencarian papan.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "f") return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          target.closest(".cm-editor"))
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Klik di luar kotak pencarian menutup daftar hasil.
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        searchBoxRef.current &&
        e.target instanceof globalThis.Node &&
        !searchBoxRef.current.contains(e.target)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen]);

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query.length < 2) return [];
    const results: Array<{ id: string; type: string; title: string; snippet: string }> = [];
    for (const item of boardDoc.listItems()) {
      const title = String(
        item.title || item.rawMap.get("label") || item.rawMap.get("rootName") || "",
      );
      const rawText = item.rawMap.get("text");
      const text = typeof rawText === "string" ? rawText : rawText ? String(rawText) : "";
      const label = String(item.rawMap.get("label") ?? "");
      const extras = `${String(item.rawMap.get("fileName") ?? "")} ${String(item.rawMap.get("rootName") ?? "")}`;
      const haystack = `${title}\n${label}\n${text}\n${extras}`.toLowerCase();
      const index = haystack.indexOf(query);
      if (index === -1) continue;
      const start = Math.max(0, index - 20);
      const snippet = haystack
        .slice(start, index + query.length + 42)
        .replace(/\s+/g, " ")
        .trim();
      results.push({ id: item.id, type: item.type, title: title || "(tanpa judul)", snippet });
      if (results.length >= 8) break;
    }
    return results;
    // searchRevision memaksa hasil segar saat isi papan berubah.
  }, [searchQuery, boardDoc, searchRevision]);

  const emptyStateNode = useMemo(
    () => (
      <div className="sb-empty-overlay">
        <TemplateGallery onPick={handleApplyTemplate} />
      </div>
    ),
    [handleApplyTemplate],
  );

  const statusText: Record<BoardSyncStatus, string> = {
    connecting: "Menyambungkan...",
    syncing: "Menyinkronkan...",
    connected: localMode ? "Lokal - tersimpan di perangkat" : "Tersambung",
    offline: "Offline - tersimpan lokal",
    tombstoned: "Papan dihapus permanen",
    revoked: "Akses dicabut",
  };

  return (
    <div className="board-room">
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: "none" }}
        onChange={(e) => void handleFileSelected(e)}
        aria-label="Pilih media atau berkas untuk diunggah"
      />

      <div style={{ flex: 1, position: "relative", minWidth: 0 }}>
        <header className="board-topbar">
          <div className="board-topbar-pill board-topbar-left">
            <button type="button" className="btn-secondary board-topbar-btn" onClick={onBack}>
              Kembali
            </button>
            {editingTitle ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveTitle();
                }}
                style={{ display: "inline-flex", alignItems: "center", gap: 4, minWidth: 0 }}
              >
                <input
                  type="text"
                  className="sb-input"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setDraftTitle(board.title);
                      setEditingTitle(false);
                    }
                  }}
                  maxLength={120}
                  autoFocus
                  disabled={savingTitle}
                  aria-label="Ganti nama kanvas"
                  style={{ minHeight: 30, width: 140, maxWidth: "42vw", padding: "2px 8px", fontSize: 13 }}
                />
                <button
                  type="submit"
                  className="btn-primary board-topbar-btn"
                  disabled={savingTitle}
                >
                  {savingTitle ? "..." : "Simpan"}
                </button>
                <button
                  type="button"
                  className="btn-secondary board-topbar-btn"
                  onClick={() => {
                    setDraftTitle(board.title);
                    setEditingTitle(false);
                  }}
                  disabled={savingTitle}
                >
                  Batal
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="board-title-btn"
                onClick={() => {
                  if (!benchmarkMode) {
                    setDraftTitle(board.title);
                    setEditingTitle(true);
                  }
                }}
                title={benchmarkMode ? board.title : "Klik untuk ganti nama kanvas"}
                style={{
                  cursor: benchmarkMode ? "default" : "pointer",
                }}
              >
                {board.title}
              </button>
            )}
            <span
              className="board-status-badge"
              title={statusText[syncStatus]}
              style={{
                color: syncStatus === "connected" ? "var(--sb-accent-sage)" : "var(--sb-status-blocker)",
              }}
            >
              <span
                className="sb-status-dot"
                style={{
                  background: syncStatus === "connected" ? "var(--sb-accent-sage)" : "var(--sb-status-blocker)",
                }}
              />
              <span className="board-status-label">{statusText[syncStatus]}</span>
            </span>
          </div>

          <div className="board-topbar-pill board-search" ref={searchBoxRef}>
            <span className="board-search-icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="7" cy="7" r="4.2" />
                <path d="M10.2 10.2L13.5 13.5" strokeLinecap="round" />
              </svg>
            </span>
            <input
              ref={searchInputRef}
              className="board-search-input"
              type="search"
              value={searchQuery}
              placeholder="Cari di papan ini..."
              aria-label="Cari item di papan ini"
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setSearchQuery("");
                  setSearchOpen(false);
                  e.currentTarget.blur();
                } else if (e.key === "Enter" && searchResults[0]) {
                  setFocusItemId(searchResults[0].id);
                  setSearchOpen(false);
                }
              }}
            />
            {searchOpen && searchQuery.trim().length >= 2 && (
              <div className="board-search-results">
                {searchResults.length === 0 ? (
                  <div className="board-search-empty">Tidak ada yang cocok.</div>
                ) : (
                  searchResults.map((result) => (
                    <button
                      key={result.id}
                      type="button"
                      className="board-search-row"
                      onClick={() => {
                        setFocusItemId(result.id);
                        setSearchOpen(false);
                      }}
                    >
                      <span className="board-search-type">{result.type}</span>
                      <span className="board-search-title">{result.title}</span>
                      {result.snippet && (
                        <span className="board-search-snippet">{result.snippet}</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="board-topbar-pill board-topbar-right">
            <span className="board-online-count">
              {remotePeers.length + 1} online
            </span>
            <div className="cursor-popover-anchor" ref={cursorPopoverRef}>
              <button
                type="button"
                className="btn-secondary cursor-topbar-btn board-topbar-btn"
                aria-expanded={cursorPopoverOpen}
                aria-label="Ubah warna cursor"
                onClick={() => setCursorPopoverOpen((v) => !v)}
              >
                <span className="cursor-topbar-icon" aria-hidden="true">
                  <CursorArrowSvg color={session.color} size={15} />
                </span>
                <span className="cursor-topbar-label">Cursor</span>
              </button>

              <AnimatePresence>
                {cursorPopoverOpen && (
                  <motion.div
                    className="cursor-popover-panel"
                    role="dialog"
                    aria-label="Pengaturan warna cursor"
                    initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                  >
                    <CursorColorCustomizer
                      title="Warna cursor kamu"
                      color={session.color}
                      previewName={session.username}
                      onChangeColor={onUpdateCursorColor}
                      mode="compact"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button
              type="button"
              className="btn-secondary board-topbar-btn"
              onClick={onToggleTheme}
            >
              {theme === "light" ? "Gelap" : "Terang"}
            </button>
            <button
              type="button"
              className="btn-secondary board-topbar-btn"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? "Tutup" : "Panel"}
            </button>
          </div>
        </header>

        {syncStatus === "offline" && !localMode && (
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
          memberNamesById={memberNamesById}
          memberColorsById={memberColorsById}
          focusItemId={focusItemId}
          onFocusHandled={handleFocusHandled}
          onCursorMove={updateCursor}
          onSetEditingItem={setEditingItem}
          onOpenComments={handleOpenComments}
          onTriggerUpload={handleTriggerUpload}
          onUploadFileBlob={uploadFileBlob}
          onNotify={onNotify}
          onOpenLightbox={handleOpenLightbox}
          onKanbanHumanAction={localMode ? undefined : handleKanbanHumanAction}
          resolveFileUrl={resolveFileUrl}
          onPickProjectFolder={async (rootPath) => {
            const root = rootPath ?? (await pickProjectFolder());
            if (!root) return null;
            return scanProjectTree(root);
          }}
          onReadProjectFile={(rootPath, relPath) => readProjectFile(rootPath, relPath)}
          onSubscribeFileDrop={onDesktopFileDrop}
          onReadDroppedFile={readDroppedFile}
          isDesktopHost={isTauriDesktop()}
          onReadGitStatus={(root) => readGitStatus(root)}
          onSaveExport={
            isTauriDesktop()
              ? async (fileName, dataUrl) => {
                  await saveExportFile(fileName, dataUrl.split(",")[1] ?? "");
                }
              : undefined
          }
          renderOverlay={renderCursorOverlay}
          emptyState={emptyStateNode}
        />
      </div>

      {drawerOpen && (
        <aside className="board-drawer" aria-label="Panel informasi papan">
          <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--sb-border-hairline)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={drawerTab === "discussion" ? "btn-primary" : "btn-secondary"}
                style={{ minHeight: 32, padding: "0 10px" }}
                onClick={() => setDrawerTab("discussion")}
              >
                Diskusi
              </button>
              {!localMode && (
                <button
                  type="button"
                  className={drawerTab === "agents" ? "btn-primary" : "btn-secondary"}
                  style={{ minHeight: 32, padding: "0 10px" }}
                  onClick={() => setDrawerTab("agents")}
                >
                  Agent
                </button>
              )}
              <button
                type="button"
                className={drawerTab === "deleted" ? "btn-primary" : "btn-secondary"}
                style={{ minHeight: 32, padding: "0 10px" }}
                onClick={() => setDrawerTab("deleted")}
              >
                Terhapus
              </button>
            </div>
            <button type="button" className="btn-secondary" style={{ minHeight: 30, padding: "0 10px" }} onClick={() => setDrawerOpen(false)}>
              Tutup
            </button>
          </div>
          <div style={{ padding: 16, overflowY: "auto", flex: 1 }}>
            {drawerTab === "deleted" ? (
              <DeletedItemsPanel
                boardDoc={boardDoc}
                onRestored={(itemId) => {
                  setFocusItemId(itemId);
                  onNotify("Item dan panah terkait dipulihkan.");
                }}
              />
            ) : drawerTab === "agents" ? (
              <AgentChatPanel
                messages={agentMessages}
                loading={loadingMessages}
                onRefresh={() => void loadAgentMessages()}
                onFocusItem={(itemId) => setFocusItemId(itemId)}
              />
            ) : (
              <DiscussionPanel
                boardDoc={boardDoc}
                author={author}
                selectedItemId={selectedCommentItem}
                mentionTargets={Object.values(memberNamesById)}
                onFocusItem={(itemId) => setFocusItemId(itemId)}
              />
            )}
          </div>
        </aside>
      )}

      {lightbox && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
        >
          <div
            style={{
              maxWidth: "92vw",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              background: "var(--sb-bg-surface)",
              padding: 14,
              borderRadius: 14,
              border: "1px solid var(--sb-border-hairline)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <strong style={{ fontSize: 14 }}>{lightbox.title}</strong>
              <button type="button" className="btn-secondary" style={{ minHeight: 32 }} onClick={() => setLightbox(null)}>
                Tutup
              </button>
            </div>
            <img
              src={lightbox.url}
              alt={lightbox.title}
              style={{ maxWidth: "85vw", maxHeight: "76vh", objectFit: "contain", borderRadius: 8 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
