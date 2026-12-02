import type { ThemeMode } from "@sporeboard/board";
import { isTauriDesktop } from "./desktopBridge.js";

export interface StoredSession {
  serverUrl: string;
  isLocalSidecar?: boolean;
  token: string;
  userId: string;
  role: "owner" | "member";
  username: string;
  color: string;
  colonyId: string;
  colonyName: string;
}

const SESSION_KEY = "sporeboard.session.v1";
const THEME_KEY = "sporeboard.theme.v1";
const REDUCE_MOTION_KEY = "sporeboard.reduceMotion.v1";

export function loadStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.token || !parsed.colonyId || !parsed.userId) return null;
    return {
      serverUrl: parsed.serverUrl || defaultServerUrl(),
      isLocalSidecar: Boolean(parsed.isLocalSidecar),
      token: parsed.token,
      userId: parsed.userId,
      role: parsed.role === "owner" ? "owner" : "member",
      username: parsed.username || "Anggota",
      color: parsed.color || "#26684E",
      colonyId: parsed.colonyId,
      colonyName: parsed.colonyName || "Koloni",
    };
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  localStorage.removeItem(SESSION_KEY);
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
