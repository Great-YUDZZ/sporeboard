import { useCallback, useEffect, useRef, useState } from "react";
import { APP_NAME } from "@sporeboard/shared";
import {
  COLONY_CURSOR_COLORS,
  LocalCustomCursor,
  sanitizeHexColor,
  type ThemeMode,
} from "@sporeboard/board";
import { apiClient, type BoardDTO } from "./lib/api.js";
import {
  getLocalServerStatus,
  isTauriDesktop,
  listenDesktopEvent,
  restartLocalServer,
  type LocalServerStatus,
} from "./lib/desktopBridge.js";
import {
  clearStoredSession,
  loadReduceMotion,
  loadStoredSession,
  loadThemeMode,
  saveReduceMotion,
  saveStoredSession,
  saveThemeMode,
  type StoredSession,
} from "./lib/storage.js";
import { AppErrorBoundary, ToastStack, type ToastMessage } from "./components/BoundaryStates.js";
import { JoinColonyScreen } from "./screens/JoinColonyScreen.js";
import { ColonyWorkspaceScreen } from "./screens/ColonyWorkspaceScreen.js";
import { BoardRoomScreen } from "./screens/BoardRoomScreen.js";

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => loadReduceMotion());
  const [session, setSession] = useState<StoredSession | null>(() => loadStoredSession());
  const [draftCursorColor, setDraftCursorColor] = useState<string>(COLONY_CURSOR_COLORS[0].hex);
  const [draftUsername, setDraftUsername] = useState<string>("");
  const [activeBoard, setActiveBoard] = useState<BoardDTO | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const colorSyncTimerRef = useRef<number | null>(null);
  const sessionRef = useRef<StoredSession | null>(session);
  sessionRef.current = session;
  const [localServerStatus, setLocalServerStatus] = useState<LocalServerStatus>(() => ({
    supported: isTauriDesktop(),
    status: isTauriDesktop() ? "starting" : "unsupported",
  }));

  const isBenchmarkMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("benchmark") === "300";

  useEffect(() => {
    document.title = APP_NAME;
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    saveReduceMotion(reduceMotion);
  }, [reduceMotion]);

  // Pantau status sidecar server lokal saat berjalan di aplikasi Desktop Tauri.
  useEffect(() => {
    if (!isTauriDesktop()) return;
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

  // Sinkronkan port sidecar terbaru ke sesi lokal yang tersimpan jika port bergeser.
  useEffect(() => {
    if (
      localServerStatus.status === "running" &&
      localServerStatus.localUrl &&
      session?.isLocalSidecar &&
      session.serverUrl !== localServerStatus.localUrl
    ) {
      const updated: StoredSession = { ...session, serverUrl: localServerStatus.localUrl };
      saveStoredSession(updated);
      setSession(updated);
    }
  }, [localServerStatus, session]);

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

  // Saat sesi tersimpan dibuka ulang, verifikasi diam-diam tanpa meminta ulang kode undangan.
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    void apiClient
      .joinColony(
        session.serverUrl,
        { username: session.username, color: session.color },
        session.token,
      )
      .then((res) => {
        if (cancelled) return;
        const refreshed: StoredSession = {
          ...session,
          role: res.user.role,
          username: res.user.username,
          color: res.user.color,
          colonyName: res.colony.name,
        };
        saveStoredSession(refreshed);
        setSession(refreshed);
      })
      .catch(() => {
        // Jika offline, pertahankan sesi lokal agar papan IndexedDB tetap dapat dibuka.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const toggleReduceMotion = useCallback(() => {
    setReduceMotion((prev) => !prev);
  }, []);

  const handleLogout = useCallback(() => {
    if (colorSyncTimerRef.current !== null) {
      window.clearTimeout(colorSyncTimerRef.current);
      colorSyncTimerRef.current = null;
    }
    clearStoredSession();
    setActiveBoard(null);
    setSession(null);
  }, []);

  useEffect(() => {
    return () => {
      if (colorSyncTimerRef.current !== null) {
        window.clearTimeout(colorSyncTimerRef.current);
      }
    };
  }, []);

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
      saveStoredSession(updated);
      setSession(updated);

      if (colorSyncTimerRef.current !== null) {
        window.clearTimeout(colorSyncTimerRef.current);
      }
      colorSyncTimerRef.current = window.setTimeout(() => {
        colorSyncTimerRef.current = null;
        const latest = sessionRef.current;
        if (!latest) return;
        void apiClient
          .updateMyProfile(latest.serverUrl, latest.token, latest.colonyId, {
            color: safeColor,
          })
          .catch(() => {
            notify("Warna cursor tersimpan lokal dan akan disinkronkan saat tersambung.");
          });
      }, 260);
    },
    [notify],
  );

  const handleAuthenticated = useCallback(
    async (newSession: StoredSession, initialBoardId?: string) => {
      saveStoredSession(newSession);
      setSession(newSession);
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
            onRevoked={handleLogout}
            onNotify={notify}
          />
          <ToastStack toasts={toasts} />
        </div>
      </AppErrorBoundary>
    );
  }

  const activeCursorColor = session ? session.color : draftCursorColor;
  const activeCursorLabel = session ? session.username : draftUsername;
  const showLocalCursorLabel = Boolean(session && activeBoard);

  return (
    <AppErrorBoundary>
      <div className={`app-root ${reduceMotion ? "sb-no-motion" : ""}`}>
        <LocalCustomCursor
          color={activeCursorColor}
          label={activeCursorLabel}
          showLabel={showLocalCursorLabel}
          reduceMotion={reduceMotion}
        />
        {!session ? (
          <JoinColonyScreen
            theme={theme}
            reduceMotion={reduceMotion}
            localServerStatus={localServerStatus}
            cursorColor={draftCursorColor}
            onCursorColorChange={setDraftCursorColor}
            onUsernameChange={setDraftUsername}
            onRestartLocalServer={() => void handleRestartLocalServer()}
            onToggleTheme={toggleTheme}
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
            onBack={() => setActiveBoard(null)}
            onRevoked={handleLogout}
            onNotify={notify}
          />
        ) : (
          <ColonyWorkspaceScreen
            session={session}
            theme={theme}
            reduceMotion={reduceMotion}
            localServerStatus={localServerStatus}
            onLocalServerStatusChange={setLocalServerStatus}
            onToggleTheme={toggleTheme}
            onToggleReduceMotion={toggleReduceMotion}
            onUpdateCursorColor={handleUpdateCursorColor}
            onOpenBoard={(b) => setActiveBoard(b)}
            onLogout={handleLogout}
            onNotify={notify}
          />
        )}
        <ToastStack toasts={toasts} />
      </div>
    </AppErrorBoundary>
  );
}
