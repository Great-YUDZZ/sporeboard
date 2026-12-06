import type { ThemeMode } from "@sporeboard/board";
import { isMobileApp, isTauriDesktop } from "./desktopBridge.js";

export interface StoredSession {
  serverUrl: string;
  isLocalSidecar?: boolean;
  // Koloni yang hanya hidup di perangkat ini (Android tanpa server): tidak ada API server.
  isLocalDevice?: boolean;
  token: string;
  userId: string;
  role: "owner" | "member";
  username: string;
  color: string;
  colonyId: string;
  colonyName: string;
  lastAccessedAt?: number;
}

export interface StoredColonyStore {
  activeColonyId: string | null;
  colonies: StoredSession[];
}

const LEGACY_SESSION_KEY = "sporeboard.session.v1";
const SESSIONS_KEY = "sporeboard.sessions.v2";
const THEME_KEY = "sporeboard.theme.v1";
const REDUCE_MOTION_KEY = "sporeboard.reduceMotion.v1";

function normalizeStoredSession(raw: Partial<StoredSession> | null | undefined): StoredSession | null {
  if (!raw || !raw.token || !raw.colonyId || !raw.userId) return null;
  const isLocalDevice = Boolean(raw.isLocalDevice);
  return {
    // Sesi perangkat tidak punya server, jadi jangan diisi alamat bawaan platform.
    serverUrl: isLocalDevice ? "" : raw.serverUrl || defaultServerUrl(),
    isLocalSidecar: Boolean(raw.isLocalSidecar),
    isLocalDevice,
    token: raw.token,
    userId: raw.userId,
    role: raw.role === "owner" ? "owner" : "member",
    username: raw.username || "Anggota",
    color: raw.color || "#26684E",
    colonyId: raw.colonyId,
    colonyName: raw.colonyName || "Koloni",
    lastAccessedAt: typeof raw.lastAccessedAt === "number" ? raw.lastAccessedAt : Date.now(),
  };
}

function sortColonies(colonies: StoredSession[]): StoredSession[] {
  return [...colonies].sort((a, b) => (b.lastAccessedAt ?? 0) - (a.lastAccessedAt ?? 0));
}

export function loadColonyStore(): StoredColonyStore {
  try {
    const rawV2 = localStorage.getItem(SESSIONS_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<StoredColonyStore>;
      const dedup = new Map<string, StoredSession>();
      for (const item of Array.isArray(parsed.colonies) ? parsed.colonies : []) {
        const normalized = normalizeStoredSession(item);
        if (normalized) {
          dedup.set(normalized.colonyId, normalized);
        }
      }
      const colonies = sortColonies(Array.from(dedup.values()));
      const activeId =
        parsed.activeColonyId && dedup.has(parsed.activeColonyId)
          ? parsed.activeColonyId
          : colonies[0]?.colonyId ?? null;
      return { activeColonyId: activeId, colonies };
    }

    // Migrasi otomatis dari sesi tunggal v1 agar pengguna lama tidak kehilangan akses Pemilik.
    const rawLegacy = localStorage.getItem(LEGACY_SESSION_KEY);
    if (rawLegacy) {
      const legacy = normalizeStoredSession(JSON.parse(rawLegacy) as Partial<StoredSession>);
      if (legacy) {
        const migrated: StoredColonyStore = {
          activeColonyId: legacy.colonyId,
          colonies: [legacy],
        };
        saveColonyStore(migrated);
        return migrated;
      }
    }
  } catch {
    // Abaikan data storage yang rusak.
  }
  return { activeColonyId: null, colonies: [] };
}

export function saveColonyStore(store: StoredColonyStore): void {
  const dedup = new Map<string, StoredSession>();
  for (const item of store.colonies) {
    const normalized = normalizeStoredSession(item);
    if (normalized) {
      dedup.set(normalized.colonyId, normalized);
    }
  }
  const colonies = sortColonies(Array.from(dedup.values()));
  const activeColonyId =
    store.activeColonyId && dedup.has(store.activeColonyId)
      ? store.activeColonyId
      : colonies[0]?.colonyId ?? null;
  const payload: StoredColonyStore = { activeColonyId, colonies };
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(payload));
  // Hapus kunci v1 lama setelah v2 tersimpan bersih.
  localStorage.removeItem(LEGACY_SESSION_KEY);
}

export function getActiveSession(store: StoredColonyStore): StoredSession | null {
  if (!store.activeColonyId) return null;
  return store.colonies.find((c) => c.colonyId === store.activeColonyId) ?? null;
}

export function upsertSavedSession(
  store: StoredColonyStore,
  session: StoredSession,
  makeActive = true,
): StoredColonyStore {
  const normalized: StoredSession = {
    ...session,
    lastAccessedAt: makeActive ? Date.now() : (session.lastAccessedAt ?? Date.now()),
  };
  const rest = store.colonies.filter((c) => c.colonyId !== normalized.colonyId);
  const next: StoredColonyStore = {
    activeColonyId: makeActive ? normalized.colonyId : store.activeColonyId,
    colonies: sortColonies([normalized, ...rest]),
  };
  saveColonyStore(next);
  return next;
}

export function setActiveColony(store: StoredColonyStore, colonyId: string | null): StoredColonyStore {
  if (!colonyId) {
    const next: StoredColonyStore = { ...store, activeColonyId: null };
    saveColonyStore(next);
    return next;
  }
  const target = store.colonies.find((c) => c.colonyId === colonyId);
  if (!target) return store;
  const updatedTarget: StoredSession = { ...target, lastAccessedAt: Date.now() };
  const next: StoredColonyStore = {
    activeColonyId: colonyId,
    colonies: sortColonies([updatedTarget, ...store.colonies.filter((c) => c.colonyId !== colonyId)]),
  };
  saveColonyStore(next);
  return next;
}

export function removeSavedSession(store: StoredColonyStore, colonyId: string): StoredColonyStore {
  const remaining = sortColonies(store.colonies.filter((c) => c.colonyId !== colonyId));
  const nextActive =
    store.activeColonyId === colonyId
      ? (remaining[0]?.colonyId ?? null)
      : store.activeColonyId;
  const next: StoredColonyStore = {
    activeColonyId: nextActive,
    colonies: remaining,
  };
  saveColonyStore(next);
  return next;
}

export function syncLocalSidecarUrl(store: StoredColonyStore, localUrl: string): StoredColonyStore {
  let changed = false;
  const colonies = store.colonies.map((c) => {
    if (c.isLocalSidecar && c.serverUrl !== localUrl) {
      changed = true;
      return { ...c, serverUrl: localUrl };
    }
    return c;
  });
  if (!changed) return store;
  const next: StoredColonyStore = { ...store, colonies };
  saveColonyStore(next);
  return next;
}

export function loadStoredSession(): StoredSession | null {
  return getActiveSession(loadColonyStore());
}

export function saveStoredSession(session: StoredSession): void {
  upsertSavedSession(loadColonyStore(), session, true);
}

export function clearStoredSession(): void {
  const store = loadColonyStore();
  if (store.activeColonyId) {
    removeSavedSession(store, store.activeColonyId);
  }
}

export function loadThemeMode(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return "light";
}

export function saveThemeMode(mode: ThemeMode): void {
  localStorage.setItem(THEME_KEY, mode);
  document.documentElement.setAttribute("data-theme", mode);
}

export function loadReduceMotion(): boolean {
  const saved = localStorage.getItem(REDUCE_MOTION_KEY);
  if (saved === "true") return true;
  if (saved === "false") return false;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return false;
}

export function saveReduceMotion(val: boolean): void {
  localStorage.setItem(REDUCE_MOTION_KEY, String(val));
}

export function defaultServerUrl(): string {
  if (typeof window === "undefined") return "http://127.0.0.1:8080";
  // Aplikasi mobile tidak memiliki sidecar server, jadi jangan tawarkan alamat loopback.
  if (isMobileApp()) return window.location.origin;
  const origin = window.location.origin;
  const isTauriOrigin =
    isTauriDesktop() ||
    origin.startsWith("tauri://") ||
    origin === "http://tauri.localhost" ||
    origin === "https://tauri.localhost";
  if (isTauriOrigin) {
    return "http://127.0.0.1:8080";
  }
  // Saat diakses dari browser web atau dev Vite (port 5173), gunakan origin yang sama.
  return origin;
}

function randomId(prefix: string): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${uuid}`;
}

// Membuat sesi koloni yang hanya tersimpan di perangkat ini. Tidak ada permintaan
// jaringan: identitas pemilik dan koloni dibangkitkan lokal dan tidak dapat dibagikan.
export function createLocalColonySession(opts: {
  colonyName: string;
  username: string;
  color: string;
}): StoredSession {
  return {
    serverUrl: "",
    isLocalDevice: true,
    token: "local",
    userId: randomId("usr_local"),
    role: "owner",
    username: opts.username,
    color: opts.color,
    colonyId: randomId("col_local"),
    colonyName: opts.colonyName,
    lastAccessedAt: Date.now(),
  };
}
