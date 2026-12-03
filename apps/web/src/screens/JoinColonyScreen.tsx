import { useEffect, useState, type FormEvent } from "react";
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
import type { LocalServerStatus } from "../lib/desktopBridge.js";
import { formatServerHostLabel, parseInviteInput } from "../lib/inviteParser.js";
import { defaultServerUrl, type StoredSession } from "../lib/storage.js";
import { SporeboardLogo } from "../components/SporeboardLogo.js";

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
  onCancelAddColony,
  onAuthenticated,
  onNotify,
}: JoinColonyScreenProps) {
  const initialCode = (() => {
    if (typeof window === "undefined") return "";
    const q = new URLSearchParams(window.location.search).get("code");
    return q ? q.toUpperCase().slice(0, INVITE_CODE_LENGTH) : "";
  })();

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

  // Sinkronkan alamat server otomatis saat sidecar Desktop siap (selama user belum mengubah manual).
  useEffect(() => {
    if (
      !serverUrlTouched &&
      localServerStatus.supported &&
      localServerStatus.status === "running" &&
      localServerStatus.localUrl
    ) {
      setServerUrl(localServerStatus.localUrl);
    }
  }, [localServerStatus, serverUrlTouched]);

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
      localServerStatus.supported &&
      localServerStatus.status === "running" &&
      localServerStatus.localUrl === serverUrl;

    if (
      mode === "create" &&
      localServerStatus.supported &&
      !serverUrlTouched &&
      localServerStatus.status === "starting"
    ) {
      setErrorMsg("Server lokal masih disiapkan, tunggu sebentar lalu coba lagi.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "create") {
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
    localServerStatus.supported &&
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
                  {savedColonies.map((item) => (
                    <button
                      key={item.colonyId}
                      type="button"
                      className="saved-colony-row"
                      onClick={() => onSelectSavedColony(item.colonyId)}
                    >
                      <div className="colony-switcher-item-main">
                        <span className="colony-switcher-item-name">{item.colonyName}</span>
                        <span className="colony-switcher-item-sub">
                          {item.username} · {item.isLocalSidecar ? "Lokal" : formatServerHostLabel(item.serverUrl)}
                        </span>
                      </div>
                      <span className={`colony-role-badge ${item.role === "owner" ? "owner" : ""}`}>
                        {item.role === "owner" ? "Pemilik" : "Anggota"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <h1 className="join-heading">
              {mode === "join" ? `Masuk ke ${ROOM_TERM.toLowerCase()}` : `Buat ${ROOM_TERM.toLowerCase()} baru`}
            </h1>
            <p className="join-subtitle">
              Ruang papan bersama yang langsung berjalan otomatis di perangkatmu, mendukung kerja offline serta kolaborasi bersama AI agent.
            </p>

            {localServerStatus.supported && (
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
                    localServerStatus.supported &&
                    localServerStatus.status === "running" &&
                    localServerStatus.localUrl &&
                    !serverUrlTouched
                  ) {
                    setServerUrl(localServerStatus.localUrl);
                  }
                }}
              >
                Buat {ROOM_TERM.toLowerCase()}
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {mode === "join" ? (
                <div className="field-group">
                  <label className="field-label" htmlFor="invite-code-input">
                    Tautan atau kode undangan
                  </label>
                  <input
                    id="invite-code-input"
                    className="input-field mono-code"
                    type="text"
                    value={inviteRawInput}
                    onChange={(e) => handleSmartInviteChange(e.target.value)}
                    placeholder="Tempel tautan undangan atau ketik kode 6 karakter (mis. K7M9QP)"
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
                  placeholder="Nama kamu di papan"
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

      <aside className="join-preview-col" aria-label="Ringkasan ruang kerja">
        <div className="preview-board-stage">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <strong style={{ fontSize: 15 }}>Papan kolaborasi terbuka</strong>
            <span style={{ fontSize: 12, color: "var(--sb-accent-sage)", fontWeight: 600 }}>
              Siap offline dan realtime
            </span>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-canvas)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span className="sb-status-dot" style={{ background: "var(--sb-accent-sage)" }} />
                <strong style={{ fontSize: 13 }}>Catatan, progres, dan panah hifa</strong>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--sb-text-secondary)" }}>
                Tulis catatan bersama tanpa teks saling timpa, hubungkan ide dengan panah organik, dan lacak hambatan tim di satu kanvas tenang.
              </p>
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 10,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-canvas)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span className="sb-agent-ring-dot" />
                <strong style={{ fontSize: 13 }}>Transparansi kerja antar AI agent</strong>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--sb-text-secondary)" }}>
                Sambungkan AI agent dari VS Code atau Antigravity IDE untuk membaca konteks papan, mengklaim tugas Kanban, dan berdiskusi lintas anggota koloni.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
