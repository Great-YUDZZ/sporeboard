export type LocalServerPhase = "starting" | "running" | "error" | "unsupported";

export type TunnelKind = "none" | "cloudflare" | "tailscale";

export interface LocalServerStatus {
  supported: boolean;
  status: LocalServerPhase;
  port?: number;
  localUrl?: string;
  lanUrl?: string;
  publicUrl?: string;
  tunnelKind?: TunnelKind;
  error?: string;
}

export interface TunnelCapabilities {
  supported: boolean;
  cloudflaredInstalled: boolean;
  cloudflaredPath?: string;
  tailscaleInstalled: boolean;
  tailscaleRunning: boolean;
  tailscaleUrl?: string;
  tailscaleError?: string;
}

export interface TunnelProgressEvent {
  stage: "downloading" | "starting" | "ready" | "error";
  downloadedBytes: number;
  totalBytes?: number;
  message: string;
}

export interface DiscoveredLanServer {
  app: string;
  hostname: string;
  lanUrl: string;
  port: number;
  version: string;
  sourceIp: string;
}

export interface AppVersionInfo {
  currentVersion: string;
  platform: string;
  installKind: string;
  autoInstallSupported: boolean;
}

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  prerelease: boolean;
  releaseUrl: string;
  releaseNotes: string;
  publishedAt?: string;
  assetName?: string;
  assetUrl?: string;
  assetSize?: number;
  checksumUrl?: string;
  installKind: string;
  canAutoInstall: boolean;
}

export interface AppUpdateProgressEvent {
  stage: "downloading" | "verifying" | "installing" | "ready" | "error";
  downloadedBytes: number;
  totalBytes?: number;
  message: string;
}

export interface AppUpdateInstallResult {
  launched: boolean;
  willRestart: boolean;
  verifiedSha256: boolean;
  downloadedPath: string;
  message: string;
}

interface TauriInternals {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: (callback: (payload: unknown) => void, once?: boolean) => number;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauriHost(): boolean {
  if (typeof window === "undefined") return false;
  return typeof window.__TAURI_INTERNALS__?.invoke === "function";
}

// APK Android juga memiliki bridge Tauri, tetapi tidak menjalankan sidecar server.
// Pemisahan ini menjaga jalur pembaruan aplikasi tetap memakai isTauriDesktop().
export function isMobileApp(): boolean {
  if (!isTauriHost()) return false;
  if (typeof navigator === "undefined") return false;
  return /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}

// Bentuk isTauriDesktop sebelumnya (hanya cek keberadaan bridge Tauri).
export function isTauriDesktop(): boolean {
  return isTauriHost();
}

// Koloni lokal di perangkat hanya ditawarkan pada APK mobile. Flag ?localDevice=1
// dipakai untuk menguji alur yang sama di browser desktop.
export function isLocalDeviceUi(): boolean {
  if (isMobileApp()) return true;
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("localDevice") === "1";
}

async function invokeDesktop<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const fn = window.__TAURI_INTERNALS__?.invoke;
  if (!fn) {
    throw new Error("Bridge desktop tidak tersedia di lingkungan browser.");
  }
  return fn<T>(cmd, args);
}

export async function getLocalServerStatus(): Promise<LocalServerStatus> {
  if (!isTauriDesktop()) {
    return { supported: false, status: "unsupported" };
  }
  try {
    return await invokeDesktop<LocalServerStatus>("get_local_server_status");
  } catch (err) {
    return {
      supported: true,
      status: "error",
      error: err instanceof Error ? err.message : "Gagal memeriksa status server lokal.",
    };
  }
}

export async function restartLocalServer(): Promise<LocalServerStatus> {
  if (!isTauriDesktop()) {
    return { supported: false, status: "unsupported" };
  }
  return invokeDesktop<LocalServerStatus>("restart_local_server");
}

export async function getTunnelCapabilities(): Promise<TunnelCapabilities> {
  if (!isTauriDesktop()) {
    return {
      supported: false,
      cloudflaredInstalled: false,
      tailscaleInstalled: false,
      tailscaleRunning: false,
    };
  }
  return invokeDesktop<TunnelCapabilities>("get_tunnel_capabilities");
}

export async function startCloudflareTunnel(): Promise<LocalServerStatus> {
  return invokeDesktop<LocalServerStatus>("start_cloudflare_tunnel");
}

export async function startTailscaleShare(): Promise<LocalServerStatus> {
  return invokeDesktop<LocalServerStatus>("start_tailscale_share");
}

export async function stopInternetTunnel(): Promise<LocalServerStatus> {
  return invokeDesktop<LocalServerStatus>("stop_internet_tunnel");
}

export async function openTailscaleDownload(): Promise<void> {
  if (!isTauriDesktop()) return;
  await invokeDesktop<void>("open_tailscale_download");
}

export async function getAppVersionInfoDesktop(): Promise<AppVersionInfo | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invokeDesktop<AppVersionInfo>("get_app_version_info");
  } catch {
    return null;
  }
}

export async function checkForAppUpdateDesktop(): Promise<AppUpdateInfo> {
  return invokeDesktop<AppUpdateInfo>("check_for_app_update");
}

export async function downloadAndInstallAppUpdate(payload: {
  assetUrl: string;
  assetName: string;
  checksumUrl?: string;
}): Promise<AppUpdateInstallResult> {
  return invokeDesktop<AppUpdateInstallResult>("download_and_install_update", {
    assetUrl: payload.assetUrl,
    assetName: payload.assetName,
    checksumUrl: payload.checksumUrl ?? null,
  });
}

export async function openReleaseUrlDesktop(url: string): Promise<void> {
  if (!isTauriDesktop()) return;
  await invokeDesktop<void>("open_release_url", { url });
}

export async function discoverLanServers(timeoutMs = 1200): Promise<DiscoveredLanServer[]> {
  if (!isTauriHost()) {
    return [];
  }
  return invokeDesktop<DiscoveredLanServer[]>("discover_lan_servers", { timeoutMs });
}

export interface ProjectTreeEntry {
  path: string;
  size: number;
}

export interface ProjectTree {
  rootName: string;
  rootPath: string;
  entries: ProjectTreeEntry[];
  skipped: number;
  truncated: boolean;
}

// Folder project lokal hanya tersedia di aplikasi desktop Tauri.
export async function pickProjectFolder(): Promise<string | null> {
  if (!isTauriDesktop()) return null;
  return invokeDesktop<string | null>("pick_project_folder");
}

export async function scanProjectTree(root: string): Promise<ProjectTree> {
  if (!isTauriDesktop()) {
    throw new Error("Folder project hanya bisa dibaca di aplikasi desktop.");
  }
  return invokeDesktop<ProjectTree>("scan_project_tree", { root });
}

export async function readProjectFile(root: string, relPath: string): Promise<string> {
  if (!isTauriDesktop()) {
    throw new Error("Berkas project hanya bisa dibaca di aplikasi desktop.");
  }
  return invokeDesktop<string>("read_project_file", { root, relPath });
}

export interface DesktopFileDropPayload {
  paths: string[];
  position: { x: number; y: number };
}

// Event drop berkas dari OS. Di desktop, Tauri menangkap drop sehingga webview
// tidak pernah membuka berkasnya; frontend menerima daftar path lewat event ini.
export function onDesktopFileDrop(
  handler: (payload: DesktopFileDropPayload) => void,
): Promise<() => void> {
  return listenDesktopEvent<DesktopFileDropPayload>("desktop://file-drop", handler);
}

export async function readDroppedFile(path: string): Promise<ArrayBuffer> {
  if (!isTauriDesktop()) {
    throw new Error("Berkas dari OS hanya bisa dibaca di aplikasi desktop.");
  }
  return invokeDesktop<ArrayBuffer>("read_dropped_file", { path });
}

export interface GitCommitEntry {
  graph: string;
  hash: string;
  message: string;
  author: string;
  date: string;
}

export interface GitStatus {
  isRepo: boolean;
  branch: string;
  lastCommitHash: string;
  lastCommitMessage: string;
  lastCommitDate: string;
  changedFiles: number;
  stagedFiles: number;
  untrackedFiles: number;
  ahead: number;
  behind: number;
  history: GitCommitEntry[];
}

export async function readGitStatus(root: string): Promise<GitStatus> {
  if (!isTauriDesktop()) {
    throw new Error("Status Git hanya tersedia di aplikasi desktop.");
  }
  return invokeDesktop<GitStatus>("read_git_status", { root });
}

// Simpan hasil export lewat dialog native desktop; null jika user membatalkan.
export async function saveExportFile(fileName: string, dataBase64: string): Promise<string | null> {
  if (!isTauriDesktop()) return null;
  return invokeDesktop<string | null>("save_export_file", { fileName, dataBase64 });
}

export async function listenDesktopEvent<T>(
  eventName: string,
  handler: (payload: T) => void,
): Promise<() => void> {
  if (!isTauriDesktop()) {
    return () => {};
  }
  const internals = window.__TAURI_INTERNALS__;
  if (!internals?.invoke || !internals.transformCallback) {
    return () => {};
  }
  try {
    const callbackId = internals.transformCallback((evt: unknown) => {
      const wrapped = evt as { payload?: T };
      if (wrapped && "payload" in wrapped && wrapped.payload !== undefined) {
        handler(wrapped.payload);
      } else {
        handler(evt as T);
      }
    });
    const unlistenId = await internals.invoke<number>("plugin:event|listen", {
      event: eventName,
      target: { kind: "Any" },
      handler: callbackId,
    });
    return () => {
      void internals.invoke?.("plugin:event|unlisten", {
        event: eventName,
        eventId: unlistenId,
      });
    };
  } catch {
    return () => {};
  }
}
