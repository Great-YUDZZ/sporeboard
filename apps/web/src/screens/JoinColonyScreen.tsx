import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  APP_LICENSE,
  APP_NAME,
  INVITE_CODE_LENGTH,
  ROOM_TERM,
  SOURCE_REPO_URL,
} from "@sporeboard/shared";
import {
  COLONY_CURSOR_COLORS,
  CursorColorCustomizer,
  sanitizeHexColor,
  type ThemeMode,
} from "@sporeboard/board";
import { apiClient, ApiError, type ColonyPreviewDTO } from "../lib/api.js";
import {
  discoverLanServers,
  isLocalDeviceUi,
  isTauriHost,
  type DiscoveredLanServer,
  type LocalServerStatus,
} from "../lib/desktopBridge.js";
import { formatServerHostLabel, parseInviteInput } from "../lib/inviteParser.js";
import { seedDefaultBoard } from "../lib/localBoards.js";
import { createLocalColonySession, defaultServerUrl, type StoredSession } from "../lib/storage.js";
import { SporeboardLogo } from "../components/SporeboardLogo.js";
import { JoinCanvasShowcase } from "../components/JoinCanvasShowcase.js";

export interface JoinColonyScreenProps {
  theme: ThemeMode;
  reduceMotion: boolean;
  localServerStatus: LocalServerStatus;
  savedColonies?: StoredSession[];
  cursorColor?: string;
  onCursorColorChange?: (hex: string) => void;
  onUsernameChange?: (name: string) => void;
  onRestartLocalServer: () => void;
  onToggleTheme: () => void;
  onSelectSavedColony?: (colonyId: string) => void;
  onRemoveSavedColony?: (colony: StoredSession) => Promise<void> | void;
  onCancelAddColony?: () => void;
  onAuthenticated: (session: StoredSession, initialBoardId?: string) => void;
  onNotify: (text: string) => void;
}

export function JoinColonyScreen({
  theme,
  reduceMotion,
  localServerStatus,
  savedColonies = [],
  cursorColor,
  onCursorColorChange,
  onUsernameChange,
  onRestartLocalServer,
  onToggleTheme,
  onSelectSavedColony,
  onRemoveSavedColony,
  onCancelAddColony,
  onAuthenticated,
  onNotify,
}: JoinColonyScreenProps) {
  const initialCode = (() => {
    if (typeof window === "undefined") return "";
    const q = new URLSearchParams(window.location.search).get("code");
    return q ? q.toUpperCase().slice(0, INVITE_CODE_LENGTH) : "";
  })();

  // Koloni lokal di perangkat hanya ditawarkan di APK mobile (dan flag QA di browser).
  const localDeviceMode = isLocalDeviceUi();
  const canCreateLocal = localDeviceMode;
  // Server lokal hanya mungkin ada di aplikasi desktop yang menjalankan sidecar.
  const localServerAvailable = localServerStatus.supported && !canCreateLocal;

  const [mode, setMode] = useState<"join" | "create">(initialCode ? "join" : "join");
  const [serverUrl, setServerUrl] = useState(defaultServerUrl);
  const [serverUrlTouched, setServerUrlTouched] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [inviteRawInput, setInviteRawInput] = useState(initialCode);
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [colonyName, setColonyName] = useState("");
  const [username, setUsername] = useState("");
  const [localColor, setLocalColor] = useState<string>(
    sanitizeHexColor(cursorColor, COLONY_CURSOR_COLORS[0].hex),
  );
  const color = cursorColor ? sanitizeHexColor(cursorColor) : localColor;
  const setColor = (nextHex: string) => {
    const safe = sanitizeHexColor(nextHex);
    setLocalColor(safe);
    onCursorColorChange?.(safe);
  };
  const [preview, setPreview] = useState<ColonyPreviewDTO | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [lanServers, setLanServers] = useState<DiscoveredLanServer[]>([]);
  const [lanScanning, setLanScanning] = useState(false);
  const [lanScanError, setLanScanError] = useState("");
  const canDiscoverLan = isTauriHost();

  const scanLanServers = useCallback(async () => {
    if (!canDiscoverLan) return;
    setLanScanning(true);
    setLanScanError("");
    try {
      const found = await discoverLanServers(1200);
      setLanServers(found);
      if (canCreateLocal && found.length === 1 && !serverUrlTouched) {
        setServerUrl(found[0].lanUrl);
        setServerUrlTouched(true);
      }
    } catch (err) {
      setLanScanError(err instanceof Error ? err.message : "Gagal memindai server LAN.");
    } finally {
      setLanScanning(false);
    }
  }, [canCreateLocal, canDiscoverLan, serverUrlTouched]);

  useEffect(() => {
    if (canDiscoverLan && mode === "join") {
      void scanLanServers();
    }
  }, [canDiscoverLan, mode]);

  // Sinkronkan alamat server otomatis saat sidecar Desktop siap (selama user belum mengubah manual).
  useEffect(() => {
    if (
      !serverUrlTouched &&
      localServerAvailable &&
      localServerStatus.status === "running" &&
      localServerStatus.localUrl
    ) {
      setServerUrl(localServerStatus.localUrl);
    }
  }, [localServerAvailable, localServerStatus, serverUrlTouched]);

  // Periksa pratinjau koloni dan warna terpakai saat kode 6 karakter terisi lengkap.
  useEffect(() => {
    if (mode !== "join" || inviteCode.trim().length !== INVITE_CODE_LENGTH) {
      setPreview(null);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiClient.previewColony(serverUrl, inviteCode.trim());
        if (active) {
          setPreview(res);
          setErrorMsg("");
        }
      } catch (err) {
        if (active) {
          setPreview(null);
          if (err instanceof ApiError && err.status === 429) {
            setErrorMsg(err.message);
          }
        }
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mode, inviteCode, serverUrl]);

  const handleSmartInviteChange = (nextRaw: string) => {
    setInviteRawInput(nextRaw);
    const parsed = parseInviteInput(nextRaw);
    if (parsed.error) {
      setErrorMsg(parsed.error);
      return;
    }
    setErrorMsg("");
    if (parsed.serverUrl) {
      setServerUrl(parsed.serverUrl);
      setServerUrlTouched(true);
    }
    if (parsed.inviteCode !== undefined) {
      setInviteCode(parsed.inviteCode);
    } else if (!nextRaw.trim()) {
      setInviteCode("");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const cleanName = username.trim();
    if (!cleanName) {
      setErrorMsg("Masukkan nama tampilan terlebih dahulu.");
      return;
    }
    const isUsingLocalSidecar =
      localServerAvailable &&
      localServerStatus.status === "running" &&
      localServerStatus.localUrl === serverUrl;

    if (
      mode === "create" &&
      localServerAvailable &&
      !serverUrlTouched &&
      localServerStatus.status === "starting"
    ) {
      setErrorMsg("Server lokal masih disiapkan, tunggu sebentar lalu coba lagi.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "create") {
        if (canCreateLocal) {
          // Koloni di perangkat: tidak ada permintaan jaringan sama sekali.
          const localSession = createLocalColonySession({
            colonyName: colonyName.trim() || `${ROOM_TERM} Baru`,
            username: cleanName,
            color,
          });
          const firstBoard = seedDefaultBoard(localSession.colonyId, localSession.userId);
          onNotify(`${ROOM_TERM} "${localSession.colonyName}" dibuat di perangkat ini.`);
          onAuthenticated(localSession, firstBoard.id);
          return;
        }
        const res = await apiClient.createColony(serverUrl, {
          name: colonyName.trim() || `${ROOM_TERM} Baru`,
          username: cleanName,
          color,
        });
        onNotify(`${ROOM_TERM} "${res.colony.name}" berhasil dibuat.`);
        onAuthenticated(
          {
            serverUrl,
            isLocalSidecar: isUsingLocalSidecar,
            token: res.token,
            userId: res.user.userId,
            role: res.user.role,
            username: res.user.username,
            color: res.user.color,
            colonyId: res.colony.id,
            colonyName: res.colony.name,
          },
          res.defaultBoardId,
        );
      } else {
        const cleanCode = inviteCode.trim().toUpperCase();
        if (cleanCode.length !== INVITE_CODE_LENGTH) {
          setErrorMsg(`Kode undangan wajib ${INVITE_CODE_LENGTH} karakter.`);
          return;
        }
        const res = await apiClient.joinColony(serverUrl, {
          inviteCode: cleanCode,
          username: cleanName,
          color,
        });
        if (!res.token) {
          setErrorMsg("Server tidak mengembalikan token akses.");
          return;
        }
        onNotify(`Berhasil masuk ke ${res.colony.name}.`);
        onAuthenticated({
          serverUrl,
          isLocalSidecar: isUsingLocalSidecar,
          token: res.token,
          userId: res.user.userId,
          role: res.user.role,
          username: res.user.username,
          color: res.user.color,
          colonyId: res.colony.id,
          colonyName: res.colony.name,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const usedColorSet = new Set(preview?.usedColors ?? []);
  const waitingSidecarForCreate =
    mode === "create" &&
    localServerAvailable &&
    !serverUrlTouched &&
    localServerStatus.status === "starting";

  return (
    <div className="join-page">
      <section className="join-form-col">
        <div>
          <div className="join-brand-row">
            <span className="brand-lockup">
              <SporeboardLogo size={26} />
              <span className="wordmark">{APP_NAME}</span>
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {onCancelAddColony && (
                <button type="button" className="btn-secondary" onClick={onCancelAddColony}>
                  Kembali
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={onToggleTheme}>
                {theme === "light" ? "Mode gelap" : "Mode terang"}
              </button>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            {savedColonies.length > 0 && onSelectSavedColony && (
              <div className="saved-colonies-box">
                <div className="saved-colonies-header">
                  <span>Koloni tersimpan di perangkat ini</span>
                  <span style={{ color: "var(--sb-text-muted)", fontWeight: 500 }}>
                    {savedColonies.length}
                  </span>
                </div>
                <div className="saved-colonies-list">
                  {savedColonies.map((item) => {
                    const isConfirming = confirmRemoveId === item.colonyId;
                    const isRemoving = removingId === item.colonyId;
                    return (
                      <div key={item.colonyId} className="saved-colony-row">
                        <button
                          type="button"
                          className="saved-colony-main-btn"
                          onClick={() => onSelectSavedColony(item.colonyId)}
                        >
                          <div className="colony-switcher-item-main">
                            <span className="colony-switcher-item-name">{item.colonyName}</span>
                          <span className="colony-switcher-item-sub">
                            {item.username} ·{" "}
                            {item.isLocalDevice
                              ? "Perangkat"
                              : item.isLocalSidecar
                                ? "Lokal"
                                : formatServerHostLabel(item.serverUrl)}
                          </span>
                          </div>
                          <span className={`colony-role-badge ${item.role === "owner" ? "owner" : ""}`}>
                            {item.role === "owner" ? "Pemilik" : "Anggota"}
                          </span>
                        </button>
                        {onRemoveSavedColony &&
                          (isConfirming ? (
                            <div className="saved-colony-confirm-actions">
                              <button
                                type="button"
                                className="saved-colony-confirm-btn"
                                disabled={isRemoving}
                                onClick={async () => {
                                  setRemovingId(item.colonyId);
                                  try {
                                    await onRemoveSavedColony(item);
                                  } finally {
                                    setRemovingId(null);
                                    setConfirmRemoveId(null);
                                  }
                                }}
                              >
                                {isRemoving ? "..." : item.role === "owner" ? "Hapus" : "Keluar"}
                              </button>
                              <button
                                type="button"
                                className="saved-colony-cancel-btn"
                                disabled={isRemoving}
                                onClick={() => setConfirmRemoveId(null)}
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="saved-colony-remove-btn"
                              aria-label={`Hapus koloni ${item.colonyName} dari perangkat`}
                              title={item.role === "owner" ? "Hapus dari daftar perangkat" : "Keluar & hapus dari daftar"}
                              onClick={() => setConfirmRemoveId(item.colonyId)}
                            >
                              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                <path
                                  d="M3.5 4.5h9M6.5 4.5V3.2c0-.4.3-.7.7-.7h1.6c.4 0 .7.3.7.7v1.3m-5 0 .5 8c0 .5.4.9.9.9h4.2c.5 0 .9-.4.9-.9l.5-8"
                                  stroke="currentColor"
                                  strokeWidth="1.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>
                          ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <h1 className="join-heading">
              {mode === "join"
                ? `Masuk ke ${ROOM_TERM.toLowerCase()}`
                : canCreateLocal
                  ? `Buat ${ROOM_TERM.toLowerCase()} di perangkat`
                  : `Buat ${ROOM_TERM.toLowerCase()} baru`}
            </h1>
            <p className="join-subtitle">
              {canCreateLocal && mode === "create"
                ? "Koloni ini disimpan hanya di perangkat ini. Tidak perlu server dan tidak bisa dibagikan ke pengguna lain."
                : "Ruang papan bersama yang langsung berjalan otomatis di perangkatmu, mendukung kerja offline serta kolaborasi bersama AI agent."}
            </p>

            {localServerAvailable && (
              <div className="server-pill" aria-live="polite">
                <div className="server-pill-left">
                  <span
                    className="sb-status-dot"
                    style={{
                      background:
                        localServerStatus.status === "running"
                          ? "var(--sb-accent-sage)"
                          : localServerStatus.status === "error"
                            ? "var(--sb-status-danger)"
                            : "var(--sb-text-muted)",
                    }}
                  />
                  {localServerStatus.status === "starting" && (
                    <span style={{ color: "var(--sb-text-secondary)" }}>Menyiapkan server lokal...</span>
                  )}
                  {localServerStatus.status === "running" && (
                    <span>
                      Server lokal aktif{" "}
                      <span style={{ color: "var(--sb-text-muted)" }}>
                        (Port {localServerStatus.port ?? 8080})
                      </span>
                    </span>
                  )}
                  {localServerStatus.status === "error" && (
                    <span style={{ color: "var(--sb-status-danger)" }}>
                      {localServerStatus.error || "Server lokal gagal berjalan."}
                    </span>
                  )}
                </div>
                {localServerStatus.status === "error" && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: 30, padding: "0 10px", fontSize: 12 }}
                    onClick={onRestartLocalServer}
                  >
                    Coba lagi
                  </button>
                )}
              </div>
            )}

            <div className="segmented-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "join"}
                className={`segmented-tab ${mode === "join" ? "is-active" : ""}`}
                onClick={() => {
                  setMode("join");
                  setErrorMsg("");
                }}
              >
                Pakai kode undangan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "create"}
                className={`segmented-tab ${mode === "create" ? "is-active" : ""}`}
                onClick={() => {
                  setMode("create");
                  setErrorMsg("");
                  if (
                    localServerAvailable &&
                    localServerStatus.status === "running" &&
                    localServerStatus.localUrl &&
                    !serverUrlTouched
                  ) {
                    setServerUrl(localServerStatus.localUrl);
                  }
                }}
              >
                {canCreateLocal ? "Buat di perangkat" : `Buat ${ROOM_TERM.toLowerCase()}`}
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {mode === "join" ? (
                <>
                  {canDiscoverLan && (
                    <div className="lan-discovery-box" aria-live="polite">
                      <div className="saved-colonies-header">
                        <span>Server di jaringan lokal (LAN)</span>
                        <button
                          type="button"
                          className="lan-rescan-btn"
                          disabled={lanScanning}
                          onClick={() => void scanLanServers()}
                        >
                          {lanScanning ? "Memindai..." : "Pindai ulang"}
                        </button>
                      </div>
                      {lanScanning && lanServers.length === 0 ? (
                        <div className="lan-discovery-empty">Mencari server Sporeboard di Wi-Fi yang sama...</div>
                      ) : lanScanError ? (
                        <div className="lan-discovery-error">{lanScanError}</div>
                      ) : lanServers.length === 0 ? (
                        <div className="lan-discovery-empty">
                          Belum ada server ditemukan. Pastikan server di laptop aktif pada Wi-Fi yang sama, atau tempel tautan undangan di bawah.
                        </div>
                      ) : (
                        <div className="saved-colonies-list">
                          {lanServers.map((srv) => {
                            const selected = serverUrl.replace(/\/+$/, "") === srv.lanUrl.replace(/\/+$/, "");
                            return (
                              <button
                                key={srv.lanUrl}
                                type="button"
                                className={`lan-discovery-row ${selected ? "is-selected" : ""}`}
                                onClick={() => {
                                  setServerUrl(srv.lanUrl);
                                  setServerUrlTouched(true);
                                  setErrorMsg("");
                                }}
                              >
                                <div className="colony-switcher-item-main">
                                  <span className="colony-switcher-item-name">{srv.hostname}</span>
                                  <span className="colony-switcher-item-sub">
                                    {formatServerHostLabel(srv.lanUrl)}
                                  </span>
                                </div>
                                <span className={`colony-role-badge ${selected ? "owner" : ""}`}>
                                  {selected ? "Dipilih" : "Pilih"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="field-group">
                    <label className="field-label" htmlFor="invite-code-input">
                      Tautan atau kode undangan
                    </label>
                    <input
                      id="invite-code-input"
                      className="input-field"
                      type="text"
                      value={inviteRawInput}
                      onChange={(e) => handleSmartInviteChange(e.target.value)}
                      placeholder="Masukan kode undangan(mis. K7M9QP)"
                      required
                    />
                    {serverUrlTouched && (
                      <div style={{ fontSize: 12, color: "var(--sb-text-muted)", marginTop: 2 }}>
                        Terhubung ke: <span className="mono-code">{formatServerHostLabel(serverUrl)}</span>
                      </div>
                    )}
                    {preview && (
                      <div style={{ fontSize: 12, color: "var(--sb-accent-sage)", marginTop: 2 }}>
                        {preview.name} ({preview.onlineCount}/{preview.maxUsers} sedang online)
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="field-group">
                  <label className="field-label" htmlFor="colony-name-input">
                    Nama {ROOM_TERM.toLowerCase()}
                  </label>
                  <input
                    id="colony-name-input"
                    className="input-field"
                    type="text"
                    value={colonyName}
                    onChange={(e) => setColonyName(e.target.value)}
                    placeholder="Tim Produk dan Riset"
                    required
                  />
                </div>
              )}

              <div className="field-group">
                <label className="field-label" htmlFor="username-input">
                  Nama tampilan
                </label>
                <input
                  id="username-input"
                  className="input-field"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    onUsernameChange?.(e.target.value);
                  }}
                  placeholder="Nama yang akan dilihat user lain"
                  required
                />
              </div>

              <div className="field-group">
                <span className="field-label">Warna cursor</span>
                <CursorColorCustomizer
                  color={color}
                  previewName={username}
                  onChangeColor={setColor}
                  usedColors={usedColorSet}
                  mode="full"
                />
              </div>

              {/* Mode buat di perangkat tidak butuh server, tetapi mode gabung tetap memerlukannya. */}
              {!(canCreateLocal && mode === "create") && (
                <div style={{ marginBottom: 14 }}>
                  <button
                    type="button"
                    className="btn-link-subtle"
                    aria-expanded={showAdvanced}
                    onClick={() => setShowAdvanced((v) => !v)}
                  >
                    {showAdvanced ? "Sembunyikan pengaturan server" : "Pengaturan server (Lanjutan)"}
                  </button>
                  <AnimatePresence initial={false}>
                    {showAdvanced && (
                      <motion.div
                        initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.16 }}
                        style={{ overflow: "hidden" }}
                      >
                        <div className="field-group" style={{ marginTop: 10, marginBottom: 4 }}>
                          <label className="field-label" htmlFor="server-url-input">
                            Alamat server
                          </label>
                          <input
                            id="server-url-input"
                            className="input-field mono-code"
                            type="url"
                            value={serverUrl}
                            onChange={(e) => {
                              setServerUrl(e.target.value);
                              setServerUrlTouched(true);
                            }}
                            placeholder="http://127.0.0.1:8080"
                            required
                          />
                          {serverUrlTouched && localServerStatus.localUrl && (
                            <button
                              type="button"
                              className="btn-link-subtle"
                              style={{ alignSelf: "flex-start" }}
                              onClick={() => {
                                setServerUrl(localServerStatus.localUrl!);
                                setServerUrlTouched(false);
                              }}
                            >
                              Gunakan server lokal otomatis
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  style={{
                    marginBottom: 14,
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: "var(--sb-status-danger-bg)",
                    color: "var(--sb-status-danger)",
                    fontSize: 13,
                  }}
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary"
                style={{ width: "100%" }}
                disabled={submitting || waitingSidecarForCreate}
              >
                {waitingSidecarForCreate
                  ? "Menyiapkan server lokal..."
                  : submitting
                    ? "Menyambungkan..."
                    : mode === "join"
                      ? `Masuk ke ${ROOM_TERM.toLowerCase()}`
                      : canCreateLocal
                        ? `Buat ${ROOM_TERM.toLowerCase()} di perangkat`
                        : `Buat ${ROOM_TERM.toLowerCase()} sekarang`}
              </button>
            </form>
          </div>
        </div>

        <footer style={{ marginTop: 28, fontSize: 12, color: "var(--sb-text-muted)" }}>
          {APP_NAME} dirilis dengan lisensi {APP_LICENSE}.{" "}
          <a
            href={SOURCE_REPO_URL}
            target="_blank"
            rel="noreferrer"
            style={{ color: "var(--sb-text-secondary)", textDecoration: "underline" }}
          >
            Lihat kode sumber
          </a>
        </footer>
      </section>

      <aside className="join-preview-col" aria-label="Pratinjau animasi kanvas kolaborasi">
        <JoinCanvasShowcase reduceMotion={reduceMotion} />
      </aside>
    </div>
  );
}
