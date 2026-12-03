import {
  APP_RELEASE_VERSION,
  compareSemver,
  GITHUB_REPO_SLUG,
  isNewerVersion,
  parseSemver,
} from "@sporeboard/shared";
import {
  checkForAppUpdateDesktop,
  downloadAndInstallAppUpdate,
  getAppVersionInfoDesktop,
  isTauriDesktop,
  openReleaseUrlDesktop,
  type AppUpdateInfo,
  type AppUpdateInstallResult,
} from "./desktopBridge.js";

const DISMISSED_VERSION_KEY = "sporeboard.update.dismissed.v1";
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_REPO_SLUG}/releases?per_page=10`;

interface GithubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GithubReleaseResponse {
  tag_name: string;
  html_url: string;
  draft: boolean;
  prerelease: boolean;
  body?: string | null;
  published_at?: string | null;
  assets?: GithubReleaseAsset[];
}

function isAndroidBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

function stripTagPrefix(tag: string): string {
  return tag.trim().replace(/^v/i, "");
}

function summarizeReleaseNotes(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("<!--"))
    .slice(0, 6)
    .join("\n");
}

export function isUpdateDismissedForSession(version: string): boolean {
  try {
    return sessionStorage.getItem(DISMISSED_VERSION_KEY) === version;
  } catch {
    return false;
  }
}

export function dismissUpdateForSession(version: string): void {
  try {
    sessionStorage.setItem(DISMISSED_VERSION_KEY, version);
  } catch {
    // Abaikan bila sessionStorage tidak tersedia.
  }
}

export function clearDismissedUpdateForSession(): void {
  try {
    sessionStorage.removeItem(DISMISSED_VERSION_KEY);
  } catch {
    // Abaikan bila sessionStorage tidak tersedia.
  }
}

/**
 * Memeriksa versi rilis terbaru Sporeboard lintas platform (Desktop Tauri, Android, dan Web).
 */
export async function checkForSporeboardUpdate(): Promise<AppUpdateInfo> {
  if (isTauriDesktop()) {
    const versionMeta = await getAppVersionInfoDesktop();
    if (versionMeta && versionMeta.platform !== "mobile") {
      return checkForAppUpdateDesktop();
    }
  }

  const resp = await fetch(GITHUB_RELEASES_API, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!resp.ok) {
    throw new Error(`GitHub Releases mengembalikan status ${resp.status}.`);
  }

  const releases = (await resp.json()) as GithubReleaseResponse[];
  const valid = releases.filter((r) => !r.draft && parseSemver(r.tag_name) !== null);
  if (valid.length === 0) {
    throw new Error("Belum ada rilis tersedia di GitHub.");
  }

  valid.sort((a, b) => compareSemver(b.tag_name, a.tag_name));
  const latest = valid[0];
  const latestVersion = stripTagPrefix(latest.tag_name);
  const currentVersion = APP_RELEASE_VERSION;
  const android = isAndroidBrowser();
  const assets = latest.assets ?? [];
  const apkAsset = android
    ? assets.find((a) => a.name.toLowerCase().endsWith(".apk"))
    : undefined;

  return {
    currentVersion,
    latestVersion,
    updateAvailable: isNewerVersion(currentVersion, latestVersion),
    prerelease: Boolean(latest.prerelease),
    releaseUrl: latest.html_url,
    releaseNotes: summarizeReleaseNotes(latest.body),
    publishedAt: latest.published_at ?? undefined,
    assetName: apkAsset?.name,
    assetUrl: apkAsset?.browser_download_url,
    assetSize: apkAsset?.size,
    installKind: android ? "android-apk" : "web",
    canAutoInstall: false,
  };
}

/**
 * Menjalankan pemasangan otomatis pada Desktop Tauri atau membuka tautan unduhan pada Android/Web.
 */
export async function applySporeboardUpdate(
  info: AppUpdateInfo,
): Promise<AppUpdateInstallResult | null> {
  if (info.canAutoInstall && info.assetUrl && info.assetName && isTauriDesktop()) {
    return downloadAndInstallAppUpdate({
      assetUrl: info.assetUrl,
      assetName: info.assetName,
      checksumUrl: info.checksumUrl,
    });
  }

  const targetUrl = info.assetUrl || info.releaseUrl;
  if (isTauriDesktop()) {
    await openReleaseUrlDesktop(info.releaseUrl);
  } else if (typeof window !== "undefined") {
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }
  return null;
}

export async function openSporeboardReleasePage(releaseUrl: string): Promise<void> {
  if (isTauriDesktop()) {
    await openReleaseUrlDesktop(releaseUrl);
  } else if (typeof window !== "undefined") {
    window.open(releaseUrl, "_blank", "noopener,noreferrer");
  }
}
