import { AnimatePresence, motion } from "motion/react";
import type { AppUpdateInfo, AppUpdateProgressEvent } from "../lib/desktopBridge.js";

export interface UpdateBannerProps {
  updateInfo: AppUpdateInfo | null;
  visible: boolean;
  busy: boolean;
  progress: AppUpdateProgressEvent | null;
  error: string;
  reduceMotion: boolean;
  onInstall: () => void;
  onDismiss: () => void;
  onOpenReleasePage: () => void;
}

export function UpdateBanner({
  updateInfo,
  visible,
  busy,
  progress,
  error,
  reduceMotion,
  onInstall,
  onDismiss,
  onOpenReleasePage,
}: UpdateBannerProps) {
  const show = Boolean(visible && updateInfo && updateInfo.updateAvailable);

  const percent =
    progress && progress.totalBytes && progress.totalBytes > 0
      ? Math.min(100, Math.round((progress.downloadedBytes / progress.totalBytes) * 100))
      : null;

  const primaryLabel = busy
    ? progress?.stage === "verifying"
      ? "Memverifikasi..."
      : progress?.stage === "installing"
        ? "Memasang..."
        : "Mengunduh..."
    : updateInfo?.canAutoInstall
      ? "Perbarui sekarang"
      : updateInfo?.installKind === "android-apk"
        ? "Unduh APK terbaru"
        : "Lihat pembaruan";

  return (
    <AnimatePresence>
      {show && updateInfo && (
        <motion.aside
          className="update-banner"
          role="dialog"
          aria-label="Pembaruan Sporeboard tersedia"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: 10 }}
          transition={{ duration: 0.16 }}
        >
          <div className="update-banner-header">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 13 }}>Pembaruan tersedia</strong>
              <span className="update-version-badge">v{updateInfo.latestVersion}</span>
              {updateInfo.prerelease && <span className="update-beta-badge">Beta</span>}
            </div>
            <span style={{ fontSize: 11, color: "var(--sb-text-muted)" }}>
              Terpasang: v{updateInfo.currentVersion}
            </span>
          </div>

          {updateInfo.releaseNotes && !progress && (
            <p className="update-banner-notes">{updateInfo.releaseNotes}</p>
          )}

          {progress && (
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ fontSize: 12, color: "var(--sb-text-secondary)" }}>
                {progress.message}
              </div>
              {percent !== null && (
                <div className="share-progress-track">
                  <div className="share-progress-bar" style={{ width: `${percent}%` }} />
                </div>
              )}
            </div>
          )}

          {error && (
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
              {error}
            </div>
          )}

          <div className="update-banner-actions">
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: 36, padding: "0 14px", fontSize: 13 }}
              disabled={busy}
              onClick={onInstall}
            >
              {error ? "Coba lagi" : primaryLabel}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 36, padding: "0 12px", fontSize: 12 }}
              disabled={busy}
              onClick={onDismiss}
            >
              Nanti
            </button>
            {error && (
              <button
                type="button"
                className="btn-link-subtle"
                onClick={onOpenReleasePage}
              >
                Buka GitHub
              </button>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
