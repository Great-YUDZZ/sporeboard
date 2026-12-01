import { useEffect, useState, type FormEvent } from "react";
import {
  APP_LICENSE,
  APP_NAME,
  INVITE_CODE_LENGTH,
  ROOM_TERM,
  SOURCE_REPO_URL,
} from "@sporeboard/shared";
import { COLONY_CURSOR_COLORS, type ThemeMode } from "@sporeboard/board";
import { apiClient, ApiError, type ColonyPreviewDTO } from "../lib/api.js";
import { defaultServerUrl, type StoredSession } from "../lib/storage.js";

export interface JoinColonyScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (session: StoredSession, initialBoardId?: string) => void;
  onNotify: (text: string) => void;
}

export function JoinColonyScreen({
  theme,
  onToggleTheme,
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
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [colonyName, setColonyName] = useState("");
  const [username, setUsername] = useState("");
  const [color, setColor] = useState<string>(COLONY_CURSOR_COLORS[0].hex);
  const [preview, setPreview] = useState<ColonyPreviewDTO | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const cleanName = username.trim();
    if (!cleanName) {
      setErrorMsg("Masukkan nama tampilan terlebih dahulu.");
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

  return (
    <div className="join-page">
      <section className="join-form-col">
        <div>
          <div className="join-brand-row">
            <span className="wordmark">{APP_NAME}</span>
            <button type="button" className="btn-secondary" onClick={onToggleTheme}>
              {theme === "light" ? "Mode gelap" : "Mode terang"}
            </button>
          </div>

          <div style={{ marginTop: 32 }}>
            <h1 className="join-heading">
              {mode === "join" ? `Masuk ke ${ROOM_TERM.toLowerCase()}` : `Buat ${ROOM_TERM.toLowerCase()} baru`}
            </h1>
            <p className="join-subtitle">
              Ruang papan bersama yang berjalan di server pilihanmu, mendukung kerja offline serta kolaborasi bersama AI agent.
            </p>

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
                }}
              >
                Buat {ROOM_TERM.toLowerCase()}
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="server-url-input">
                  Alamat server
                </label>
                <input
                  id="server-url-input"
                  className="input-field mono-code"
                  type="url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="http://localhost:8080"
                  required
                />
              </div>

              {mode === "join" ? (
                <div className="field-group">
                  <label className="field-label" htmlFor="invite-code-input">
                    Kode undangan (6 karakter)
                  </label>
                  <input
                    id="invite-code-input"
                    className="input-field mono-code"
                    type="text"
                    maxLength={INVITE_CODE_LENGTH}
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                    placeholder="K7M9QP"
                    required
                  />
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
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nama kamu di papan"
                  required
                />
              </div>

              <div className="field-group">
                <span className="field-label">Warna cursor spora</span>
                <div className="color-grid">
                  {COLONY_CURSOR_COLORS.map((c) => {
                    const isUsed = usedColorSet.has(c.hex);
                    const selected = color === c.hex;
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        className={`color-swatch-btn ${selected ? "is-selected" : ""}`}
                        onClick={() => setColor(c.hex)}
                        title={isUsed ? `${c.label} (sedang dipakai anggota online)` : c.label}
                      >
                        <span className="color-swatch-dot" style={{ backgroundColor: c.hex }} />
                        <span>{isUsed ? "dipakai" : c.label}</span>
                      </button>
                    );
                  })}
                </div>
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

              <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={submitting}>
                {submitting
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
