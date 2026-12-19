import { useCallback, useEffect, useRef, useState } from "react";
import { APP_NAME, APP_RELEASE_VERSION } from "@sporeboard/shared";
import {
  COLONY_CURSOR_COLORS,
  LocalCustomCursor,
  sanitizeHexColor,
  type ThemeMode,
} from "@sporeboard/board";
import { apiClient, ApiError, type BoardDTO } from "./lib/api.js";
import {
  getLocalServerStatus,
  isMobileApp,
  isTauriDesktop,
  listenDesktopEvent,
  restartLocalServer,
  type AppUpdateInfo,
  type AppUpdateProgressEvent,
  type LocalServerStatus,
} from "./lib/desktopBridge.js";
import {
  applySporeboardUpdate,
  checkForSporeboardUpdate,
  clearDismissedUpdateForSession,
  dismissUpdateForSession,
  isUpdateDismissedForSession,
  openSporeboardReleasePage,
} from "./lib/updater.js";
import {
  getActiveSession,
  loadColonyStore,
  loadReduceMotion,
  loadThemeMode,
  removeSavedSession,
  saveReduceMotion,
  saveThemeMode,
  setActiveColony,
  syncLocalSidecarUrl,
  upsertSavedSession,
  type StoredColonyStore,
  type StoredSession,
} from "./lib/storage.js";
import { clearLocalColonyBoards, loadLocalBoards } from "./lib/localBoards.js";
import { AppErrorBoundary, ToastStack, type ToastMessage } from "./components/BoundaryStates.js";
import { UpdateBanner } from "./components/UpdateBanner.js";
import { JoinColonyScreen } from "./screens/JoinColonyScreen.js";
import { ColonyWorkspaceScreen } from "./screens/ColonyWorkspaceScreen.js";
import { BoardRoomScreen } from "./screens/BoardRoomScreen.js";

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => loadReduceMotion());
  const [colonyStore, setColonyStore] = useState<StoredColonyStore>(() => loadColonyStore());
  const [addingColony, setAddingColony] = useState<boolean>(false);
  const session = getActiveSession(colonyStore);
  const savedColonies = colonyStore.colonies;
  const [draftCursorColor, setDraftCursorColor] = useState<string>(COLONY_CURSOR_COLORS[0].hex);
  const [draftUsername, setDraftUsername] = useState<string>("");
  const [activeBoard, setActiveBoard] = useState<BoardDTO | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const colorSyncTimerRef = useRef<number | null>(null);
  const sessionRef = useRef<StoredSession | null>(session);
  sessionRef.current = session;
  const [localServerStatus, setLocalServerStatus] = useState<LocalServerStatus>(() => ({
    // Aplikasi mobile tidak menjalankan sidecar server, jadi status server selalu tidak didukung.
    supported: isTauriDesktop() && !isMobileApp(),
    status: isTauriDesktop() && !isMobileApp() ? "starting" : "unsupported",
  }));
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<AppUpdateProgressEvent | null>(null);
  const [updateError, setUpdateError] = useState("");
  const [updateBannerVisible, setUpdateBannerVisible] = useState(false);

  const isBenchmarkMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("benchmark") === "300";

  // Cegah webview membuka berkas yang dijatuhkan di luar kanvas. Tanpa ini,
  // drop foto atau dokumen akan menavigasi jendela ke berkas tersebut.
  useEffect(() => {
    const preventFileOpen = (event: DragEvent) => {
      const types = event.dataTransfer?.types;
      if (!types || !Array.from(types).includes("Files")) return;
      event.preventDefault();
      if (event.dataTransfer && event.type === "dragover") {
        const insideCanvas =
          event.target instanceof Element && Boolean(event.target.closest(".sb-canvas-shell"));
        event.dataTransfer.dropEffect = insideCanvas ? "copy" : "none";
      }
    };
    window.addEventListener("dragover", preventFileOpen);
    window.addEventListener("drop", preventFileOpen);
    return () => {
      window.removeEventListener("dragover", preventFileOpen);
      window.removeEventListener("drop", preventFileOpen);
    };
  }, []);

  useEffect(() => {
    document.title = APP_NAME;
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    saveReduceMotion(reduceMotion);
  }, [reduceMotion]);

  // Pantau status sidecar server lokal saat berjalan di aplikasi Desktop Tauri.
  useEffect(() => {
    if (!isTauriDesktop() || isMobileApp()) return;
    let active = true;
    let timerId: number | undefined;
    let unlisten: (() => void) | undefined;

    const syncStatus = async () => {
      const next = await getLocalServerStatus();
      if (!active) return;
      setLocalServerStatus(next);
      if (next.status === "starting") {
        timerId = window.setTimeout(() => {
          void syncStatus();
        }, 600);
      }
    };

    void syncStatus();
    void listenDesktopEvent<LocalServerStatus>("local-server-status", (payload) => {
      if (active) setLocalServerStatus(payload);
    }).then((fn) => {
      if (active) {
        unlisten = fn;
      } else {
        fn();
      }
    });

    return () => {
      active = false;
      if (timerId !== undefined) window.clearTimeout(timerId);
      unlisten?.();
    };
  }, []);

  // Sinkronkan port sidecar terbaru ke seluruh sesi lokal yang tersimpan jika port bergeser.
  useEffect(() => {
    if (localServerStatus.status === "running" && localServerStatus.localUrl) {
      const nextUrl = localServerStatus.localUrl;
      setColonyStore((prev) => syncLocalSidecarUrl(prev, nextUrl));
    }
  }, [localServerStatus.status, localServerStatus.localUrl]);

  const handleRestartLocalServer = useCallback(async () => {
    setLocalServerStatus((prev) => ({ ...prev, status: "starting", error: undefined }));
    try {
      const next = await restartLocalServer();
      setLocalServerStatus(next);
    } catch (err) {
      setLocalServerStatus({
        supported: true,
        status: "error",
        error: err instanceof Error ? err.message : "Gagal menyalakan ulang server lokal.",
      });
    }
  }, []);

  const notify = useCallback((text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleCheckForUpdate = useCallback(
    async (manual: boolean) => {
      if (isBenchmarkMode) return;
      setUpdateChecking(true);
      setUpdateError("");
      try {
        const info = await checkForSporeboardUpdate();
        setUpdateInfo(info);
        if (info.updateAvailable) {
          if (manual) {
            clearDismissedUpdateForSession();
            setUpdateBannerVisible(true);
            notify(`Pembaruan v${info.latestVersion} tersedia.`);
          } else if (!isUpdateDismissedForSession(info.latestVersion)) {
            setUpdateBannerVisible(true);
          }
        } else if (manual) {
          setUpdateBannerVisible(false);
          notify(`Sporeboard sudah memakai versi terbaru (v${info.currentVersion}).`);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal memeriksa pembaruan dari GitHub.";
        if (manual) {
          setUpdateError(message);
          notify(message);
        }
      } finally {
        setUpdateChecking(false);
      }
    },
    [isBenchmarkMode, notify],
  );

  // Cek pembaruan otomatis diam-diam setelah aplikasi terbuka.
  useEffect(() => {
    if (isBenchmarkMode) return;
    const timer = window.setTimeout(() => {
      void handleCheckForUpdate(false);
    }, 2500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [handleCheckForUpdate, isBenchmarkMode]);

  // Dengarkan progres unduhan dan verifikasi SHA-256 dari Rust Desktop Updater.
  useEffect(() => {
    if (!isTauriDesktop()) return;
    let active = true;
    let unlisten: (() => void) | undefined;
    void listenDesktopEvent<AppUpdateProgressEvent>("app-update-progress", (evt) => {
      if (active) setUpdateProgress(evt);
    }).then((fn) => {
      if (active) unlisten = fn;
      else fn();
    });
    return () => {
      active = false;
      unlisten?.();
    };
  }, []);

  const handleInstallUpdate = useCallback(async () => {
    if (!updateInfo) return;
    setUpdateError("");
    setUpdateBusy(true);
    try {
      const result = await applySporeboardUpdate(updateInfo);
      if (result) {
        notify(result.message);
        if (!result.willRestart) {
          setUpdateProgress(null);
          setUpdateBannerVisible(false);
        }
      } else {
        setUpdateBannerVisible(false);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mengunduh atau memasang pembaruan.";
      setUpdateError(message);
      setUpdateProgress(null);
    } finally {
      setUpdateBusy(false);
    }
  }, [updateInfo, notify]);

  const handleDismissUpdate = useCallback(() => {
    if (updateInfo?.latestVersion) {
      dismissUpdateForSession(updateInfo.latestVersion);
    }
    setUpdateBannerVisible(false);
  }, [updateInfo]);

  const handleOpenReleasePage = useCallback(() => {
    if (!updateInfo?.releaseUrl) return;
    void openSporeboardReleasePage(updateInfo.releaseUrl);
  }, [updateInfo]);

  // Saat sesi aktif berubah atau dibuka ulang, verifikasi diam-diam tanpa meminta ulang kode undangan.
  useEffect(() => {
    const active = sessionRef.current;
    // Koloni di perangkat tidak punya server untuk diverifikasi.
    if (!active || active.isLocalDevice) return;
    let cancelled = false;
    void apiClient
      .joinColony(
        active.serverUrl,
        { username: active.username, color: active.color },
        active.token,
      )
      .then((res) => {
        if (cancelled) return;
        setColonyStore((prev) => {
          const current = prev.colonies.find((c) => c.colonyId === active.colonyId);
          if (!current) return prev;
          const refreshed: StoredSession = {
            ...current,
            role: res.user.role,
            username: res.user.username,
            color: res.user.color,
            colonyName: res.colony.name,
          };
          return upsertSavedSession(prev, refreshed, prev.activeColonyId === active.colonyId);
        });
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 404 || err.status === 410)) {
          setColonyStore((prev) => removeSavedSession(prev, active.colonyId));
          setActiveBoard(null);
          notify(`Akses ke "${active.colonyName}" sudah dicabut atau koloni telah dihapus.`);
        }
        // Jika offline, pertahankan sesi lokal agar papan IndexedDB tetap dapat dibuka.
      });
    return () => {
      cancelled = true;
    };
  }, [session?.colonyId, session?.serverUrl, notify]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const toggleReduceMotion = useCallback(() => {
    setReduceMotion((prev) => !prev);
  }, []);

  const clearPendingColorSync = useCallback(() => {
    if (colorSyncTimerRef.current !== null) {
      window.clearTimeout(colorSyncTimerRef.current);
      colorSyncTimerRef.current = null;
    }
  }, []);

  const handleSwitchColony = useCallback(
    (colonyId: string) => {
      clearPendingColorSync();
      setActiveBoard(null);
      setAddingColony(false);
      setColonyStore((prev) => setActiveColony(prev, colonyId));
    },
    [clearPendingColorSync],
  );

  const handleOpenAddColony = useCallback(() => {
    clearPendingColorSync();
    setActiveBoard(null);
    setAddingColony(true);
  }, [clearPendingColorSync]);

  const handleRemoveColonyFromDevice = useCallback(
    (colonyId: string, toastMessage?: string) => {
      clearPendingColorSync();
      setActiveBoard(null);
      setAddingColony(false);
      setColonyStore((prev) => removeSavedSession(prev, colonyId));
      if (toastMessage) {
        notify(toastMessage);
      }
    },
    [clearPendingColorSync, notify],
  );

  const handleLeaveColony = useCallback(
    async (target: StoredSession) => {
      clearPendingColorSync();
      const isCurrentActive = target.colonyId === sessionRef.current?.colonyId;
      // Koloni di perangkat tidak punya server: hapus data lokalnya lalu keluarkan.
      if (target.isLocalDevice) {
        if (isCurrentActive) {
          setActiveBoard(null);
        }
        clearLocalColonyBoards(target.colonyId);
        setColonyStore((prev) => removeSavedSession(prev, target.colonyId));
        notify(`Koloni "${target.colonyName}" dihapus dari perangkat ini.`);
        return;
      }
      if (target.role === "owner") {
        if (isCurrentActive) {
          setActiveBoard(null);
        }
        setColonyStore((prev) => removeSavedSession(prev, target.colonyId));
        notify(`Koloni "${target.colonyName}" dihapus dari perangkat ini.`);
        return;
      }

      let serverRevoked = false;
      try {
        await apiClient.leaveColony(target.serverUrl, target.token, target.colonyId);
        serverRevoked = true;
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 404 || err.status === 410)) {
          serverRevoked = true;
        }
      }

      if (isCurrentActive) {
        setActiveBoard(null);
      }
      setColonyStore((prev) => removeSavedSession(prev, target.colonyId));
      notify(
        serverRevoked
          ? `Keluar dari koloni "${target.colonyName}".`
          : `Server sedang tidak terjangkau. "${target.colonyName}" tetap dihapus dari perangkat ini.`,
      );
    },
    [clearPendingColorSync, notify],
  );

  const handleRevoked = useCallback(() => {
    const active = sessionRef.current;
    if (!active) return;
    handleRemoveColonyFromDevice(
      active.colonyId,
      `Sesi untuk "${active.colonyName}" telah berakhir atau dicabut.`,
    );
  }, [handleRemoveColonyFromDevice]);

  useEffect(() => {
    return () => {
      clearPendingColorSync();
    };
  }, [clearPendingColorSync]);

  // Perbarui warna cursor secara instan (lokal + awareness) lalu sinkronkan ke server dengan debounce.
  const handleUpdateCursorColor = useCallback(
    (nextRawColor: string) => {
      const safeColor = sanitizeHexColor(nextRawColor);
      const current = sessionRef.current;
      if (!current) {
        setDraftCursorColor(safeColor);
        return;
      }
      if (sanitizeHexColor(current.color) === safeColor) return;

      const updated: StoredSession = { ...current, color: safeColor };
      setColonyStore((prev) => upsertSavedSession(prev, updated, prev.activeColonyId === updated.colonyId));

      // Koloni di perangkat tidak punya profil di server untuk diperbarui.
      if (current.isLocalDevice) return;

      clearPendingColorSync();
      colorSyncTimerRef.current = window.setTimeout(() => {
        colorSyncTimerRef.current = null;
        const latest = sessionRef.current;
        if (!latest || latest.colonyId !== updated.colonyId) return;
        void apiClient
          .updateMyProfile(latest.serverUrl, latest.token, latest.colonyId, {
            color: safeColor,
          })
          .catch(() => {
            notify("Warna cursor tersimpan lokal dan akan disinkronkan saat tersambung.");
          });
      }, 260);
    },
    [clearPendingColorSync, notify],
  );

  const handleAuthenticated = useCallback(
    async (newSession: StoredSession, initialBoardId?: string) => {
      setAddingColony(false);
      setActiveBoard(null);
      setColonyStore((prev) => upsertSavedSession(prev, newSession, true));
      if (newSession.isLocalDevice) {
        // Papan lokal dibaca dari penyimpanan perangkat, bukan dari API server.
        const local = loadLocalBoards(newSession.colonyId);
        const target = initialBoardId
          ? local.active.find((b) => b.id === initialBoardId)
          : local.active[0];
        if (target) setActiveBoard(target);
        return;
      }
      if (initialBoardId) {
        try {
          const list = await apiClient.listBoards(newSession.serverUrl, newSession.token, newSession.colonyId);
          const found = list.active.find((b) => b.id === initialBoardId);
          if (found) setActiveBoard(found);
        } catch {
          // Tetap di daftar papan jika fetch awal gagal.
        }
      }
    },
    [],
  );

  if (isBenchmarkMode) {
    const benchSession: StoredSession = session ?? {
      serverUrl: "http://localhost:8080",
      token: "bench",
      userId: "bench_usr",
      role: "owner",
      username: "Benchmark",
      color: "#26684E",
      colonyId: "bench_col",
      colonyName: "Benchmark",
    };
    const benchBoard: BoardDTO = {
      id: "benchmark-300",
      colonyId: benchSession.colonyId,
      title: "Benchmark 300 Item",
      creatorUserId: benchSession.userId,
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    return (
      <AppErrorBoundary>
        <div className={`app-root ${reduceMotion ? "sb-no-motion" : ""}`}>
          <LocalCustomCursor
            color={benchSession.color}
            label={benchSession.username}
            showLabel
            reduceMotion={reduceMotion}
          />
          <BoardRoomScreen
            session={benchSession}
            board={benchBoard}
            theme={theme}
            reduceMotion={reduceMotion}
            benchmarkMode
            onToggleTheme={toggleTheme}
            onToggleReduceMotion={toggleReduceMotion}
            onUpdateCursorColor={handleUpdateCursorColor}
            onBack={() => {
              window.location.search = "";
            }}
            onRevoked={handleRevoked}
            onNotify={notify}
          />
          <ToastStack toasts={toasts} />
        </div>
      </AppErrorBoundary>
    );
  }

  const showingJoin = !session || addingColony;
  const activeCursorColor = !showingJoin && session ? session.color : draftCursorColor;
  const activeCursorLabel = !showingJoin && session ? session.username : draftUsername;
  const showLocalCursorLabel = Boolean(!showingJoin && session && activeBoard);

  return (
    <AppErrorBoundary>
      <div className={`app-root ${reduceMotion ? "sb-no-motion" : ""}`}>
        <LocalCustomCursor
          color={activeCursorColor}
          label={activeCursorLabel}
          showLabel={showLocalCursorLabel}
          reduceMotion={reduceMotion}
        />
        {showingJoin ? (
          <JoinColonyScreen
            theme={theme}
            reduceMotion={reduceMotion}
            localServerStatus={localServerStatus}
            savedColonies={savedColonies}
            cursorColor={draftCursorColor}
            onCursorColorChange={setDraftCursorColor}
            onUsernameChange={setDraftUsername}
            onRestartLocalServer={() => void handleRestartLocalServer()}
            onToggleTheme={toggleTheme}
            onSelectSavedColony={handleSwitchColony}
            onRemoveSavedColony={(target) => handleLeaveColony(target)}
            onCancelAddColony={session && addingColony ? () => setAddingColony(false) : undefined}
            onAuthenticated={(s, bid) => void handleAuthenticated(s, bid)}
            onNotify={notify}
          />
        ) : activeBoard ? (
          <BoardRoomScreen
            session={session}
            board={activeBoard}
            theme={theme}
            reduceMotion={reduceMotion}
            onToggleTheme={toggleTheme}
            onToggleReduceMotion={toggleReduceMotion}
            onUpdateCursorColor={handleUpdateCursorColor}
            onRenameBoard={(updated) => setActiveBoard(updated)}
            onBack={() => setActiveBoard(null)}
            onRevoked={handleRevoked}
            onNotify={notify}
          />
        ) : (
          <ColonyWorkspaceScreen
            key={session.colonyId}
            session={session}
            savedColonies={savedColonies}
            theme={theme}
            reduceMotion={reduceMotion}
            localServerStatus={localServerStatus}
            currentAppVersion={updateInfo?.currentVersion ?? APP_RELEASE_VERSION}
            updateInfo={updateInfo}
            updateChecking={updateChecking}
            updateBusy={updateBusy}
            onCheckForUpdate={() => void handleCheckForUpdate(true)}
            onInstallUpdate={() => {
              setUpdateBannerVisible(true);
              void handleInstallUpdate();
            }}
            onLocalServerStatusChange={setLocalServerStatus}
            onToggleTheme={toggleTheme}
            onToggleReduceMotion={toggleReduceMotion}
            onUpdateCursorColor={handleUpdateCursorColor}
            onOpenBoard={(b) => setActiveBoard(b)}
            onSwitchColony={handleSwitchColony}
            onAddColony={handleOpenAddColony}
            onLeaveColony={(target) => handleLeaveColony(target)}
            onColonyDeleted={(colonyId) => handleRemoveColonyFromDevice(colonyId)}
            onNotify={notify}
          />
        )}
        <UpdateBanner
          updateInfo={updateInfo}
          visible={updateBannerVisible}
          busy={updateBusy}
          progress={updateProgress}
          error={updateError}
          reduceMotion={reduceMotion}
          onInstall={() => void handleInstallUpdate()}
          onDismiss={handleDismissUpdate}
          onOpenReleasePage={handleOpenReleasePage}
        />
        <ToastStack toasts={toasts} />
      </div>
    </AppErrorBoundary>
  );
}
