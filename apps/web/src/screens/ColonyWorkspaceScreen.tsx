import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  APP_LICENSE,
  APP_NAME,
  ROOM_TERM,
  SOURCE_REPO_URL,
  TRASH_RETENTION_DAYS,
  type AgentScope,
} from "@sporeboard/shared";
import {
  clearLocalBoardCache,
  COLONY_CURSOR_COLORS,
  CursorColorCustomizer,
  estimateLocalCacheBytes,
  type ThemeMode,
} from "@sporeboard/board";
import {
  apiClient,
  type AgentTokenDTO,
  type BoardDTO,
  type ColonyDTO,
} from "../lib/api.js";
import { SporeboardLogo } from "../components/SporeboardLogo.js";
import { ColonySwitcher } from "../components/ColonySwitcher.js";
import {
  getTunnelCapabilities,
  listenDesktopEvent,
  openTailscaleDownload,
  startCloudflareTunnel,
  startTailscaleShare,
  stopInternetTunnel,
  type AppUpdateInfo,
  type LocalServerStatus,
  type TunnelCapabilities,
  type TunnelProgressEvent,
} from "../lib/desktopBridge.js";
import type { StoredSession } from "../lib/storage.js";
import { clearAllLocalFiles } from "../lib/localMedia.js";
import {
  createLocalBoard,
  deleteLocalBoard,
  loadLocalBoards,
  renameLocalBoard,
  restoreLocalBoard,
  trashLocalBoard,
} from "../lib/localBoards.js";
import { BoardSkeletonGrid, EmptyStateBox, OfflineBanner } from "../components/BoundaryStates.js";

type WorkspaceTab = "boards" | "trash" | "members" | "agents" | "settings";

const DAY_MS = 24 * 60 * 60 * 1000;

// Label sisa masa inap tempat sampah. Papan yang trashedAt-nya belum tersimpan
// (mis. data lama) ditampilkan tanpa hitungan mundur.
function trashRetentionLabel(trashedAt: number | undefined): string {
  if (!trashedAt) return "";
  const elapsedDays = Math.floor((Date.now() - trashedAt) / DAY_MS);
  const left = TRASH_RETENTION_DAYS - elapsedDays;
  if (left <= 0) return `· siap dihapus permanen otomatis`;
  return `· tersisa ${left} hari`;
}

export interface ColonyWorkspaceScreenProps {
  session: StoredSession;
  savedColonies: StoredSession[];
  theme: ThemeMode;
  reduceMotion: boolean;
  localServerStatus: LocalServerStatus;
  currentAppVersion: string;
  updateInfo: AppUpdateInfo | null;
  updateChecking: boolean;
  updateBusy: boolean;
  onCheckForUpdate: () => void;
  onInstallUpdate: () => void;
  onLocalServerStatusChange: (next: LocalServerStatus) => void;
  onToggleTheme: () => void;
  onToggleReduceMotion: () => void;
  onUpdateCursorColor: (nextHex: string) => void;
  onOpenBoard: (board: BoardDTO) => void;
  onSwitchColony: (colonyId: string) => void;
  onAddColony: () => void;
  onLeaveColony: (target: StoredSession) => Promise<void>;
  onColonyDeleted: (colonyId: string) => void;
  onNotify: (text: string) => void;
}

export function ColonyWorkspaceScreen({
  session,
  savedColonies,
  theme,
  reduceMotion,
  localServerStatus,
  currentAppVersion,
  updateInfo,
  updateChecking,
  updateBusy,
  onCheckForUpdate,
  onInstallUpdate,
  onLocalServerStatusChange,
  onToggleTheme,
  onToggleReduceMotion,
  onUpdateCursorColor,
  onOpenBoard,
  onSwitchColony,
  onAddColony,
  onLeaveColony,
  onColonyDeleted,
  onNotify,
}: ColonyWorkspaceScreenProps) {
  const [tab, setTab] = useState<WorkspaceTab>("boards");
  const [loading, setLoading] = useState(true);
  const [offlineErr, setOfflineErr] = useState("");
  const [colony, setColony] = useState<ColonyDTO | null>(null);
  const [activeBoards, setActiveBoards] = useState<BoardDTO[]>([]);
  const [trashedBoards, setTrashedBoards] = useState<BoardDTO[]>([]);
  const [agents, setAgents] = useState<AgentTokenDTO[]>([]);

  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [creatingBoard, setCreatingBoard] = useState(false);
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editingBoardTitle, setEditingBoardTitle] = useState("");
  const [renamingBoardId, setRenamingBoardId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<BoardDTO | null>(null);
  const [confirmTitle, setConfirmTitle] = useState("");
  const [leavingColony, setLeavingColony] = useState(false);
  const [confirmForgetOwner, setConfirmForgetOwner] = useState(false);

  // State form buat token agent
  const [agentName, setAgentName] = useState("");
  const [agentScope, setAgentScope] = useState<AgentScope>("write");
  const [agentColor, setAgentColor] = useState<string>("#1D4ED8");
  const [freshAgentToken, setFreshAgentToken] = useState<string>("");

  const [cacheUsage, setCacheUsage] = useState<number>(0);

  // State berbagi jaringan & tunnel Desktop (Cloudflare Quick Tunnel + Tailscale)
  const [tunnelCaps, setTunnelCaps] = useState<TunnelCapabilities | null>(null);
  const [tunnelBusy, setTunnelBusy] = useState(false);
  const [tunnelProgress, setTunnelProgress] = useState<TunnelProgressEvent | null>(null);
  const [tunnelErr, setTunnelErr] = useState("");

  const isOwner = session.role === "owner";
  // Koloni di perangkat tidak punya server: tidak ada anggota, agen, atau kode undangan.
  const isLocalDevice = Boolean(session.isLocalDevice);
  const showDesktopShare = Boolean(
    !isLocalDevice && isOwner && localServerStatus.supported && session.isLocalSidecar,
  );

  const refreshData = useCallback(async () => {
    setLoading(true);
    setOfflineErr("");
    if (isLocalDevice) {
      // Mode perangkat: seluruh data dibaca dari penyimpanan lokal, tanpa API server.
      const brdRes = loadLocalBoards(session.colonyId);
      setColony({
        id: session.colonyId,
        name: session.colonyName,
        ownerUserId: session.userId,
        inviteCode: "",
        inviteUrl: "",
        mcpEnabled: false,
        createdAt: Date.now(),
        members: [
          {
            userId: session.userId,
            role: "owner",
            username: session.username,
            color: session.color,
            online: true,
            createdAt: Date.now(),
          },
        ],
      });
      setActiveBoards(brdRes.active);
      setTrashedBoards(brdRes.trashed);
      setAgents([]);
      setLoading(false);
      return;
    }
    try {
      const [colRes, brdRes] = await Promise.all([
        apiClient.getColony(session.serverUrl, session.token, session.colonyId),
        apiClient.listBoards(session.serverUrl, session.token, session.colonyId),
      ]);
      setColony(colRes);
      setActiveBoards(brdRes.active);
      setTrashedBoards(brdRes.trashed);

      try {
        const agRes = await apiClient.listAgents(session.serverUrl, session.token, session.colonyId);
        setAgents(agRes.agents ?? []);
      } catch {
        setAgents([]);
      }
    } catch (err) {
      setOfflineErr(
        err instanceof Error
          ? err.message
          : "Tidak dapat menghubungi server. Kamu tetap bisa membuka papan yang tersimpan lokal.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    isLocalDevice,
    session.colonyId,
    session.colonyName,
    session.userId,
    session.username,
    session.color,
    session.serverUrl,
    session.token,
  ]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (tab === "settings") {
      void estimateLocalCacheBytes().then((est) => setCacheUsage(est.usageBytes));
    }
    if (tab === "members" && showDesktopShare) {
      void getTunnelCapabilities().then(setTunnelCaps).catch(() => {});
    }
  }, [tab, showDesktopShare]);

  useEffect(() => {
    if (!showDesktopShare) return;
    let active = true;
    let unlisten: (() => void) | undefined;
    void listenDesktopEvent<TunnelProgressEvent>("tunnel-progress", (evt) => {
      if (active) setTunnelProgress(evt);
    }).then((fn) => {
      if (active) unlisten = fn;
      else fn();
    });
    return () => {
      active = false;
      unlisten?.();
    };
  }, [showDesktopShare]);

  const handleStartCloudflare = async () => {
    setTunnelErr("");
    setTunnelBusy(true);
    setTunnelProgress({ stage: "starting", downloadedBytes: 0, message: "Menyiapkan Cloudflare Quick Tunnel..." });
    try {
      const next = await startCloudflareTunnel();
      onLocalServerStatusChange(next);
      setTunnelProgress(null);
      await refreshData();
      onNotify("Tautan publik Cloudflare Quick Tunnel aktif.");
    } catch (err) {
      setTunnelErr(err instanceof Error ? err.message : "Gagal menyalakan Cloudflare Quick Tunnel.");
      setTunnelProgress(null);
    } finally {
      setTunnelBusy(false);
    }
  };

  const handleStartTailscale = async () => {
    setTunnelErr("");
    setTunnelBusy(true);
    try {
      const next = await startTailscaleShare();
      onLocalServerStatusChange(next);
      await refreshData();
      onNotify("Tautan Tailscale aktif untuk koloni ini.");
    } catch (err) {
      setTunnelErr(err instanceof Error ? err.message : "Gagal mengaktifkan Tailscale.");
    } finally {
      setTunnelBusy(false);
    }
  };

  const handleStopTunnel = async () => {
    setTunnelErr("");
    setTunnelBusy(true);
    try {
      const next = await stopInternetTunnel();
      onLocalServerStatusChange(next);
      await refreshData();
      onNotify("Berbagi ke Internet dimatikan, kembali ke jaringan lokal.");
    } catch (err) {
      setTunnelErr(err instanceof Error ? err.message : "Gagal mematikan tunnel.");
    } finally {
      setTunnelBusy(false);
    }
  };

  const handleCreateBoard = async (e: FormEvent) => {
    e.preventDefault();
    const title = newBoardTitle.trim() || "Papan Baru";
    setCreatingBoard(true);
    try {
      const created = isLocalDevice
        ? createLocalBoard(session.colonyId, session.userId, title)
        : await apiClient.createBoard(session.serverUrl, session.token, session.colonyId, title);
      setNewBoardTitle("");
      setActiveBoards((prev) => [created, ...prev]);
      onNotify(`Papan "${created.title}" dibuat.`);
      onOpenBoard(created);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal membuat papan.");
    } finally {
      setCreatingBoard(false);
    }
  };

  const handleStartRenameBoard = (board: BoardDTO) => {
    setEditingBoardId(board.id);
    setEditingBoardTitle(board.title);
  };

  const handleCancelRenameBoard = () => {
    setEditingBoardId(null);
    setEditingBoardTitle("");
  };

  const handleSaveRenameBoard = async (board: BoardDTO) => {
    const trimmed = editingBoardTitle.trim();
    if (!trimmed) {
      onNotify("Judul papan tidak boleh kosong.");
      return;
    }
    if (trimmed === board.title) {
      handleCancelRenameBoard();
      return;
    }
    setRenamingBoardId(board.id);
    try {
      const updated = isLocalDevice
        ? renameLocalBoard(session.colonyId, board.id, trimmed)
        : await apiClient.renameBoard(session.serverUrl, session.token, board.id, trimmed);
      if (!updated) {
        onNotify("Gagal mengubah nama kanvas.");
        return;
      }
      setActiveBoards((prev) => prev.map((b) => (b.id === board.id ? updated : b)));
      setEditingBoardId(null);
      setEditingBoardTitle("");
      onNotify(`Nama kanvas diubah menjadi "${updated.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mengubah nama kanvas.");
    } finally {
      setRenamingBoardId(null);
    }
  };

  const handleTrashBoard = async (board: BoardDTO) => {
    try {
      if (isLocalDevice) {
        trashLocalBoard(session.colonyId, board.id, session.userId);
      } else {
        await apiClient.trashBoard(session.serverUrl, session.token, board.id);
      }
      onNotify(`"${board.title}" dipindahkan ke Sampah.`);
      await refreshData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memindahkan papan.");
    }
  };

  const handleRestoreBoard = async (board: BoardDTO) => {
    try {
      if (isLocalDevice) {
        restoreLocalBoard(session.colonyId, board.id);
      } else {
        await apiClient.restoreBoard(session.serverUrl, session.token, board.id);
      }
      onNotify(`"${board.title}" dipulihkan.`);
      await refreshData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memulihkan papan.");
    }
  };

  const handlePermanentDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    try {
      if (isLocalDevice) {
        deleteLocalBoard(session.colonyId, deleteTarget.id);
      } else {
        await apiClient.deleteBoardPermanent(session.serverUrl, session.token, deleteTarget.id, confirmTitle);
      }
      await clearLocalBoardCache(deleteTarget.id);
      onNotify(`"${deleteTarget.title}" dihapus permanen.`);
      setDeleteTarget(null);
      setConfirmTitle("");
      await refreshData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus permanen.");
    }
  };

  const handleRotateInvite = async () => {
    try {
      const res = await apiClient.rotateInvite(session.serverUrl, session.token, session.colonyId);
      setColony((prev) => (prev ? { ...prev, inviteCode: res.inviteCode, inviteUrl: res.inviteUrl } : prev));
      onNotify(`Kode undangan diperbarui menjadi ${res.inviteCode}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal merotasi kode undangan.");
    }
  };

  const handleKick = async (userId: string, username: string) => {
    try {
      const res = await apiClient.kickMember(session.serverUrl, session.token, session.colonyId, userId);
      onNotify(`${username} dikeluarkan. Kode undangan diganti ke ${res.newInviteCode}.`);
      await refreshData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mengeluarkan anggota.");
    }
  };

  const handleDeleteColony = async () => {
    if (!window.confirm(`Hapus permanen ${ROOM_TERM.toLowerCase()} "${colony?.name}" beserta seluruh papannya?`)) {
      return;
    }
    try {
      await apiClient.deleteColony(session.serverUrl, session.token, session.colonyId);
      onNotify(`${ROOM_TERM} dihapus.`);
      onColonyDeleted(session.colonyId);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus koloni.");
    }
  };

  const handleLeaveOrForgetCurrent = async () => {
    setLeavingColony(true);
    try {
      await onLeaveColony(session);
    } finally {
      setLeavingColony(false);
      setConfirmForgetOwner(false);
    }
  };

  const handleToggleMcp = async () => {
    if (!colony) return;
    const next = !colony.mcpEnabled;
    try {
      const res = await apiClient.setMcpEnabled(session.serverUrl, session.token, session.colonyId, next);
      setColony({ ...colony, mcpEnabled: res.mcpEnabled });
      onNotify(res.mcpEnabled ? "Akses AI Agent diaktifkan untuk koloni ini." : "Akses AI Agent dimatikan.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mengubah izin AI Agent.");
    }
  };

  const handleCreateAgent = async (e: FormEvent) => {
    e.preventDefault();
    const clean = agentName.trim();
    if (!clean) return;
    try {
      const res = await apiClient.createAgent(session.serverUrl, session.token, session.colonyId, {
        agentName: clean,
        color: agentColor,
        scope: agentScope,
      });
      setFreshAgentToken(res.token);
      setAgentName("");
      setAgents((prev) => [res.agent, ...prev]);
      onNotify(`Token untuk agent "${res.agent.agentName}" siap disalin.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal membuat token agent.");
    }
  };

  const handleRevokeAgent = async (agentId: string) => {
    try {
      await apiClient.revokeAgent(session.serverUrl, session.token, agentId);
      setAgents((prev) => prev.filter((a) => a.agentId !== agentId));
      onNotify("Token agent dicabut.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mencabut token agent.");
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} disalin.`);
    } catch {
      onNotify(`Gagal menyalin otomatis. Salin manual: ${text}`);
    }
  };

  const mcpEndpoint = `${session.serverUrl.replace(/\/+$/, "")}/mcp`;
  const vscodeMcpJson = JSON.stringify(
    {
      servers: {
        sporeboard: {
          type: "http",
          url: mcpEndpoint,
          headers: { Authorization: `Bearer ${freshAgentToken || "<AGENT_TOKEN>"}` },
        },
      },
    },
    null,
    2,
  );

  const antigravityMcpJson = JSON.stringify(
    {
      mcpServers: {
        sporeboard: {
          serverUrl: mcpEndpoint,
          headers: { Authorization: `Bearer ${freshAgentToken || "<AGENT_TOKEN>"}` },
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="workspace-layout">
      <aside className="workspace-sidebar">
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <span className="brand-lockup">
              <SporeboardLogo size={22} />
              <span className="wordmark">{APP_NAME}</span>
            </span>
            <button type="button" className="btn-secondary" onClick={onToggleTheme} style={{ minHeight: 32, padding: "0 10px" }}>
              {theme === "light" ? "Gelap" : "Terang"}
            </button>
          </div>
          <ColonySwitcher
            activeSession={colony ? { ...session, colonyName: colony.name } : session}
            savedColonies={savedColonies}
            reduceMotion={reduceMotion}
            onSelectColony={onSwitchColony}
            onAddColony={onAddColony}
            onOpenSettings={() => setTab("settings")}
          />

          <nav className="sidebar-nav" aria-label="Navigasi koloni">
            <button type="button" className={`sidebar-nav-btn ${tab === "boards" ? "is-active" : ""}`} onClick={() => setTab("boards")}>
              <span>Papan</span>
              <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>{activeBoards.length}</span>
            </button>
            <button type="button" className={`sidebar-nav-btn ${tab === "trash" ? "is-active" : ""}`} onClick={() => setTab("trash")}>
              <span>Sampah</span>
              <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>{trashedBoards.length}</span>
            </button>
            {!isLocalDevice && (
              <button type="button" className={`sidebar-nav-btn ${tab === "members" ? "is-active" : ""}`} onClick={() => setTab("members")}>
                <span>Anggota</span>
                <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>{colony?.members?.length ?? 0}</span>
              </button>
            )}
            {!isLocalDevice && (
              <button type="button" className={`sidebar-nav-btn ${tab === "agents" ? "is-active" : ""}`} onClick={() => setTab("agents")}>
                <span>AI Agent</span>
                <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>{agents.length}</span>
              </button>
            )}
            <button type="button" className={`sidebar-nav-btn ${tab === "settings" ? "is-active" : ""}`} onClick={() => setTab("settings")}>
              <span>Pengaturan</span>
            </button>
          </nav>
        </div>

        <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 8 }}>
          {colony && !isLocalDevice && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void copyText(colony.inviteCode, "Kode undangan")}
              title="Salin kode undangan koloni"
            >
              Kode: <span className="mono-code">{colony.inviteCode}</span>
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onAddColony}>
            Gabung / Buat koloni
          </button>
        </div>
      </aside>

           <main className="workspace-main">
        {offlineErr && (
          <div style={{ marginBottom: 16 }}>
            <OfflineBanner message={offlineErr} onRetry={() => void refreshData()} />
          </div>
        )}

        {tab === "boards" && (
          <section>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Papan aktif</h1>
              <form onSubmit={handleCreateBoard} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  id="new-board-title"
                  type="text"
                  className="input-field"
                  style={{ width: 220 }}
                  value={newBoardTitle}
                  onChange={(e) => setNewBoardTitle(e.target.value)}
                  placeholder="Judul papan baru..."
                  aria-label="Judul papan baru"
                />
                <button type="submit" className="btn-primary" disabled={creatingBoard}>
                  {creatingBoard ? "Membuat..." : "Papan baru"}
                </button>
              </form>
            </div>

            {loading ? (
              <BoardSkeletonGrid />
            ) : activeBoards.length === 0 ? (
              <EmptyStateBox
                title="Belum ada papan"
                description="Buat papan pertama untuk mulai menyusun catatan, panah hifa, dan diskusi tim."
                actionLabel="Buat papan pertama"
                onAction={() => {
                  setNewBoardTitle("Papan Utama");
                  document.getElementById("new-board-title")?.focus();
                }}
              />
            ) : (
              <div className="boards-grid">
                {activeBoards.map((board) => {
                  const isEditing = editingBoardId === board.id;
                  const isRenaming = renamingBoardId === board.id;
                  const buttonStyle = { whiteSpace: "nowrap", padding: "0 12px", minHeight: 36, fontSize: 13 } as const;

                  return (
                    <article
                      key={board.id}
                      className="board-card"
                      style={{ display: "flex", flexDirection: "column", minWidth: 0 }}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!editingBoardTitle.trim()) return;
                            void handleSaveRenameBoard(board);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") handleCancelRenameBoard();
                          }}
                          style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 8 }}
                        >
                          <input
                            type="text"
                            className="sb-input"
                            value={editingBoardTitle}
                            onChange={(e) => setEditingBoardTitle(e.target.value)}
                            maxLength={120}
                            autoFocus
                            disabled={isRenaming}
                            aria-label="Judul baru kanvas"
                            style={{ width: "100%", minWidth: 0, boxSizing: "border-box", minHeight: 36, padding: "4px 8px", fontSize: 14, borderRadius: 10 }}
                          />
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={handleCancelRenameBoard}
                              disabled={isRenaming}
                              style={buttonStyle}
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="btn-primary"
                              disabled={isRenaming || !editingBoardTitle.trim()}
                              style={buttonStyle}
                            >
                              {isRenaming ? "Menyimpan..." : "Simpan"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <h2 style={{ margin: "0 0 6px 0", fontSize: 15, fontWeight: 700, overflowWrap: "anywhere" }}>
                          {board.title}
                        </h2>
                      )}

                      <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                        Diperbarui{" "}
                        {new Date(board.updatedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                      </div>

                      {!isEditing && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: "auto", paddingTop: 16 }}>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ ...buttonStyle, flex: "1 1 120px" }}
                            onClick={() => onOpenBoard(board)}
                          >
                            Buka kanvas
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => handleStartRenameBoard(board)}
                            title="Ganti nama kanvas"
                            style={buttonStyle}
                          >
                            Ubah nama
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => void handleTrashBoard(board)}
                            title="Pindahkan ke Sampah"
                            style={buttonStyle}
                          >
                            Sampah
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === "trash" && (
          <section>
            <h1 style={{ margin: "0 0 8px 0", fontSize: 20, fontWeight: 700 }}>Sampah papan</h1>
            <p style={{ margin: "0 0 18px 0", fontSize: 13, color: "var(--sb-text-secondary)" }}>
              Papan disimpan di sini selama {TRASH_RETENTION_DAYS} hari lalu dihapus permanen otomatis oleh server.
              Pembuat papan atau pemilik koloni dapat memulihkan lebih awal, dan pembuat papan dapat menghapus permanen sekarang.
            </p>
            {trashedBoards.length === 0 ? (
              <EmptyStateBox title="Sampah kosong" description="Tidak ada papan yang dihapus sementara." />
            ) : (
              <div>
                {trashedBoards.map((board) => {
                  const canRestore = isOwner || board.creatorUserId === session.userId;
                  const canPermanentDelete = board.creatorUserId === session.userId;
                  return (
                    <div key={board.id} className="hairline-row">
                      <div>
                        <div style={{ fontWeight: 600 }}>{board.title}</div>
                        <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                          Dipindahkan ke sampah pada {board.trashedAt ? new Date(board.trashedAt).toLocaleString("id-ID") : "-"}
                          {trashRetentionLabel(board.trashedAt)}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        {canRestore && (
                          <button type="button" className="btn-secondary" onClick={() => void handleRestoreBoard(board)}>
                            Pulihkan
                          </button>
                        )}
                        {canPermanentDelete && (
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => {
                              setDeleteTarget(board);
                              setConfirmTitle("");
                            }}
                          >
                            Hapus permanen
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === "members" && (
          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Anggota {ROOM_TERM.toLowerCase()}</h1>
              {colony && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="btn-secondary" onClick={() => void copyText(colony.inviteUrl, "Tautan undangan")}>
                    Salin tautan undangan
                  </button>
                  {isOwner && (
                    <button type="button" className="btn-secondary" onClick={() => void handleRotateInvite()}>
                      Rotasi kode undangan
                    </button>
                  )}
                </div>
              )}
            </div>

            {colony && (
              <div
                style={{
                  marginTop: 14,
                  marginBottom: 18,
                  padding: 14,
                  borderRadius: 12,
                  background: "var(--sb-bg-surface)",
                  border: "1px solid var(--sb-border-hairline)",
                  fontSize: 13,
                }}
              >
                <div>
                  Kode undangan aktif: <strong className="mono-code">{colony.inviteCode}</strong>
                </div>
                <div style={{ color: "var(--sb-text-muted)", marginTop: 4, wordBreak: "break-all" }}>
                  Tautan / payload QR: <span className="mono-code">{colony.inviteUrl}</span>
                </div>
              </div>
            )}

            {showDesktopShare && colony && (
              <div className="share-network-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Akses Jaringan dan Bagikan ke Internet</div>
                    <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                      Teman satu Wi-Fi/LAN bisa langsung membuka tautan undangan lewat browser tanpa install aplikasi.
                    </div>
                  </div>
                  {localServerStatus.tunnelKind && localServerStatus.tunnelKind !== "none" && (
                    <button type="button" className="btn-danger" disabled={tunnelBusy} onClick={() => void handleStopTunnel()}>
                      Matikan Tunnel
                    </button>
                  )}
                </div>

                {localServerStatus.lanUrl && (
                  <div style={{ fontSize: 12, color: "var(--sb-text-secondary)", wordBreak: "break-all" }}>
                    Alamat Wi-Fi / LAN:{" "}
                    <span className="mono-code">
                      {`${localServerStatus.lanUrl}/?code=${colony.inviteCode}`}
                    </span>
                  </div>
                )}

                {tunnelProgress && (
                  <div style={{ display: "grid", gap: 6 }}>
                    <div style={{ fontSize: 12, color: "var(--sb-text-secondary)" }}>
                      {tunnelProgress.message}
                    </div>
                    {tunnelProgress.stage === "downloading" && tunnelProgress.totalBytes && tunnelProgress.totalBytes > 0 && (
                      <div className="share-progress-track">
                        <div
                          className="share-progress-bar"
                          style={{
                            width: `${Math.min(100, Math.round((tunnelProgress.downloadedBytes / tunnelProgress.totalBytes) * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {tunnelErr && (
                  <div
                    role="alert"
                    style={{
                      padding: "8px 10px",
                      borderRadius: 8,
                      background: "var(--sb-status-danger-bg)",
                      color: "var(--sb-status-danger)",
                      fontSize: 12,
                    }}
                  >
                    {tunnelErr}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={tunnelBusy || localServerStatus.tunnelKind === "cloudflare"}
                    onClick={() => void handleStartCloudflare()}
                  >
                    {localServerStatus.tunnelKind === "cloudflare"
                      ? "Cloudflare Tunnel Aktif"
                      : tunnelCaps?.cloudflaredInstalled
                        ? "Bagikan ke Internet (Cloudflare)"
                        : "Bagikan ke Internet (Auto-Unduh Cloudflare)"}
                  </button>

                  {tunnelCaps?.tailscaleRunning ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={tunnelBusy || localServerStatus.tunnelKind === "tailscale"}
                      onClick={() => void handleStartTailscale()}
                    >
                      {localServerStatus.tunnelKind === "tailscale"
                        ? "Tailscale Aktif"
                        : "Bagikan via Tailscale"}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={tunnelBusy}
                        onClick={() => void openTailscaleDownload()}
                      >
                        {tunnelCaps?.tailscaleInstalled ? "Buka / Login Tailscale" : "Pasang Tailscale"}
                      </button>
                      <button
                        type="button"
                        className="btn-link-subtle"
                        onClick={() => void getTunnelCapabilities().then(setTunnelCaps)}
                      >
                        Cek ulang Tailscale
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <div>
              {(colony?.members ?? []).map((m) => (
                <div key={m.userId} className="hairline-row">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      className="sb-status-dot"
                      style={{
                        width: 10,
                        height: 10,
                        background: m.userId === session.userId ? session.color : m.color,
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {m.username} {m.userId === session.userId ? "(kamu)" : ""}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                        {m.role === "owner" ? "Pemilik" : "Anggota"} · {m.online ? "Sedang online" : "Offline"}
                      </div>
                    </div>
                  </div>
                  {isOwner && m.userId !== session.userId && (
                    <button type="button" className="btn-danger" onClick={() => void handleKick(m.userId, m.username)}>
                      Keluarkan
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "agents" && (
          <section style={{ maxWidth: 760 }}>
            <h1 style={{ margin: "0 0 8px 0", fontSize: 20, fontWeight: 700 }}>AI Agent dan Koneksi IDE</h1>
            <p style={{ margin: "0 0 16px 0", fontSize: 13, color: "var(--sb-text-secondary)" }}>
              Saat akses AI Agent dinyalakan, isi papan yang dibaca oleh agent akan dikirim ke penyedia model AI yang kamu gunakan di IDE.
            </p>

            <div className="hairline-row">
              <div>
                <div style={{ fontWeight: 600 }}>Izinkan akses AI Agent di {ROOM_TERM.toLowerCase()} ini</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  {colony?.mcpEnabled ? "Aktif: agent dengan token valid dapat terhubung." : "Nonaktif secara default demi privasi."}
                </div>
              </div>
              {isOwner ? (
                <button type="button" className={colony?.mcpEnabled ? "btn-primary" : "btn-secondary"} onClick={() => void handleToggleMcp()}>
                  {colony?.mcpEnabled ? "Matikan akses agent" : "Nyalakan akses agent"}
                </button>
              ) : (
                <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>Diatur pemilik koloni</span>
              )}
            </div>

            <form onSubmit={handleCreateAgent} style={{ marginTop: 20, display: "grid", gap: 12, maxWidth: 480 }}>
              <div style={{ fontWeight: 600 }}>Buat token AI Agent baru</div>
              <input
                type="text"
                className="input-field"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                placeholder={`Misal: Agent-${session.username}`}
                required
              />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <select
                  className="input-field"
                  style={{ flex: 1 }}
                  value={agentScope}
                  onChange={(e) => setAgentScope(e.target.value as AgentScope)}
                  aria-label="Hak akses agent"
                >
                  <option value="write">Baca dan tulis (write)</option>
                  <option value="read">Hanya baca (read)</option>
                </select>
                <select
                  className="input-field"
                  style={{ flex: 1 }}
                  value={agentColor}
                  onChange={(e) => setAgentColor(e.target.value)}
                  aria-label="Warna cincin agent"
                >
                  {COLONY_CURSOR_COLORS.map((c) => (
                    <option key={c.hex} value={c.hex}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-primary">
                  Buat token
                </button>
              </div>
            </form>

            {freshAgentToken && (
              <div
                style={{
                  marginTop: 16,
                  padding: 14,
                  borderRadius: 12,
                  background: "var(--sb-status-agent-bg)",
                  color: "var(--sb-status-agent)",
                  fontSize: 13,
                }}
              >
                <div className="Plus Jakarta Sans" style={{ fontWeight: 700, marginBottom: 6 }}>Simpan token agent sekarang (hanya ditampilkan sekali):</div>
                <div className="mono-code" style={{ wordBreak: "break-all", marginBottom: 10 }}>
                  {freshAgentToken}
                </div>
                <button type="button" className="btn-secondary" onClick={() => void copyText(freshAgentToken, "Token agent")}>
                  Salin token
                </button>
              </div>
            )}

            <div style={{ marginTop: 22 }}>
              <h2 style={{ fontSize: 15, margin: "0 0 8px 0" }}>Daftar agent terdaftar</h2>
              {agents.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--sb-text-muted)" }}>Belum ada token agent aktif.</div>
              ) : (
                agents.map((ag) => (
                  <div key={ag.agentId} className="hairline-row">
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {ag.agentName} <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>({ag.scope})</span>
                      </div>
                      <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                        Milik {ag.ownerName}
                      </div>
                    </div>
                    {(isOwner || ag.ownerUserId === session.userId) && (
                      <button type="button" className="btn-danger" onClick={() => void handleRevokeAgent(ag.agentId)}>
                        Cabut token
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div style={{ marginTop: 24, display: "grid", gap: 14 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <strong style={{ fontSize: 13 }}>Konfigurasi VS Code (.vscode/mcp.json)</strong>
                  <button type="button" className="btn-secondary" onClick={() => void copyText(vscodeMcpJson, "Konfigurasi VS Code")}>
                    Salin JSON
                  </button>
                </div>
                <pre
                  className="mono-code"
                  style={{
                    margin: 0,
                    padding: 12,
                    borderRadius: 10,
                    background: "var(--sb-bg-inset)",
                    border: "1px solid var(--sb-border-hairline)",
                    fontSize: 12,
                    overflowX: "auto",
                  }}
                >
                  {vscodeMcpJson}
                </pre>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <strong style={{ fontSize: 13 }}>Konfigurasi Antigravity IDE (.agents/mcp_config.json)</strong>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void copyText(antigravityMcpJson, "Konfigurasi Antigravity IDE")}
                  >
                    Salin JSON
                  </button>
                </div>
                <pre
                  className="mono-code"
                  style={{
                    margin: 0,
                    padding: 12,
                    borderRadius: 10,
                    background: "var(--sb-bg-inset)",
                    border: "1px solid var(--sb-border-hairline)",
                    fontSize: 12,
                    overflowX: "auto",
                  }}
                >
                  {antigravityMcpJson}
                </pre>
              </div>
            </div>
          </section>
        )}

        {tab === "settings" && (
          <section style={{ maxWidth: 640 }}>
            <h1 style={{ margin: "0 0 12px 0", fontSize: 20, fontWeight: 700 }}>Pengaturan perangkat & Tentang</h1>

            <div className="settings-cursor-card">
              <div>
                <div style={{ fontWeight: 600, marginBottom: 2 }}>Tampilan dan warna cursor</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  Warna ini berlaku pada cursor kamu di seluruh aplikasi dan langsung terlihat oleh anggota lain di kanvas.
                </div>
              </div>
              <CursorColorCustomizer
                color={session.color}
                previewName={session.username}
                onChangeColor={onUpdateCursorColor}
                mode="full"
              />
            </div>

            <div className="hairline-row">
              <div>
                <div style={{ fontWeight: 600 }}>Mode tampilan</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  Ganti antara Quiet Stone Paper (terang) dan Quiet Graphite Studio (gelap).
                </div>
              </div>
              <button type="button" className="btn-secondary" onClick={onToggleTheme}>
                {theme === "light" ? "Ubah ke gelap" : "Ubah ke terang"}
              </button>
            </div>

            <div className="hairline-row">
              <div>
                <div style={{ fontWeight: 600 }}>Matikan animasi</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  Disarankan untuk perangkat mobile kelas hemat agar kanvas tetap responsif.
                </div>
              </div>
              <button type="button" className={reduceMotion ? "btn-primary" : "btn-secondary"} onClick={onToggleReduceMotion}>
                {reduceMotion ? "Animasi dimatikan" : "Animasi aktif"}
              </button>
            </div>

            <div className="hairline-row">
              <div>
                <div style={{ fontWeight: 600 }}>Penyimpanan cache offline lokal</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  Perkiraan pemakaian penyimpanan: {(cacheUsage / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  for (const b of [...activeBoards, ...trashedBoards]) {
                    await clearLocalBoardCache(b.id);
                  }
                  // Pada koloni perangkat, berkas media juga ikut dihapus dari penyimpanan lokal.
                  if (isLocalDevice) {
                    await clearAllLocalFiles();
                  }
                  const est = await estimateLocalCacheBytes();
                  setCacheUsage(est.usageBytes);
                  onNotify("Cache lokal seluruh papan telah dibersihkan.");
                }}
              >
                Hapus Cache Lokal
              </button>
            </div>

            <div className="hairline-row">
              <div>
                <div style={{ fontWeight: 600 }}>Pembaruan aplikasi</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  {updateInfo?.updateAvailable
                    ? `Versi baru v${updateInfo.latestVersion} tersedia (terpasang v${currentAppVersion}).`
                    : `Versi terpasang: v${currentAppVersion}. Pengecekan otomatis menyertakan rilis beta.`}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {updateInfo?.updateAvailable && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={updateBusy}
                    onClick={onInstallUpdate}
                  >
                    {updateInfo.canAutoInstall ? "Perbarui sekarang" : "Unduh versi terbaru"}
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={updateChecking || updateBusy}
                  onClick={onCheckForUpdate}
                >
                  {updateChecking ? "Memeriksa..." : "Cek pembaruan"}
                </button>
              </div>
            </div>

            <div className="hairline-row" style={{ alignItems: "flex-start", flexDirection: "column", gap: 10 }}>
              <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {isOwner ? "Sesi koloni di perangkat ini" : "Keanggotaan di koloni ini"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                    {isOwner
                      ? `Koloni "${colony?.name || session.colonyName}" tersimpan dengan akses Pemilik. Pindah ke koloni lain lewat switcher di sidebar tidak akan menghapus akses ini.`
                      : `Keluar dari "${colony?.name || session.colonyName}" akan mencabut token keanggotaanmu di server dan menghapusnya dari perangkat ini.`}
                  </div>
                </div>
                {isOwner ? (
                  !confirmForgetOwner && (
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={leavingColony}
                      onClick={() => setConfirmForgetOwner(true)}
                    >
                      Lupakan dari perangkat ini
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    className="btn-danger"
                    disabled={leavingColony}
                    onClick={() => void handleLeaveOrForgetCurrent()}
                  >
                    {leavingColony ? "Keluar..." : "Keluar dari koloni ini"}
                  </button>
                )}
              </div>

              {isOwner && confirmForgetOwner && (
                <div className="danger-confirm-box" role="alert">
                  <p className="danger-confirm-text">
                    <strong>Peringatan akses Pemilik:</strong> Kamu adalah Pemilik koloni "{colony?.name || session.colonyName}".
                    Jika dilupakan dari perangkat ini, token Pemilik akan terhapus dari penyimpanan lokal.
                    Kamu tidak dapat kembali sebagai Pemilik memakai kode undangan biasa tanpa menjalankan perintah CLI{" "}
                    <code className="mono-code">recover-owner</code> di server.
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={leavingColony}
                      onClick={() => void handleLeaveOrForgetCurrent()}
                    >
                      {leavingColony ? "Melupakan..." : "Ya, lupakan akses Pemilik"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={leavingColony}
                      onClick={() => setConfirmForgetOwner(false)}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="hairline-row">
              <div>
                <div style={{ fontWeight: 600 }}>Tentang {APP_NAME}</div>
                <div style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
                  Perangkat lunak terbuka berlisensi {APP_LICENSE}. Kode sumber tersedia di repositori resmi.
                </div>
              </div>
              <a href={SOURCE_REPO_URL} target="_blank" rel="noreferrer" className="btn-secondary" style={{ textDecoration: "none" }}>
                Kode Sumber ({APP_LICENSE})
              </a>
            </div>

            {isOwner && (
              <div style={{ marginTop: 28 }}>
                <button type="button" className="btn-danger" onClick={() => void handleDeleteColony()}>
                  Hapus permanen {ROOM_TERM.toLowerCase()} ini
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      {deleteTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Konfirmasi hapus permanen papan">
          <form className="modal-sheet" onSubmit={handlePermanentDelete}>
            <h2 style={{ margin: "0 0 8px 0", fontSize: 17 }}>Hapus papan secara permanen?</h2>
            <p style={{ margin: "0 0 14px 0", fontSize: 13, color: "var(--sb-text-secondary)" }}>
              Tindakan ini tidak dapat dibatalkan dan akan menghapus seluruh salinan lokal di perangkat anggota. Ketik ulang nama papan{" "}
              <strong>{deleteTarget.title}</strong> untuk konfirmasi.
            </p>
            <input
              type="text"
              className="input-field"
              value={confirmTitle}
              onChange={(e) => setConfirmTitle(e.target.value)}
              placeholder={deleteTarget.title}
              autoFocus
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button type="button" className="btn-secondary" onClick={() => setDeleteTarget(null)}>
                Batal
              </button>
              <button
                type="submit"
                className="btn-danger"
                disabled={confirmTitle.trim() !== deleteTarget.title.trim()}
              >
                Hapus permanen
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
