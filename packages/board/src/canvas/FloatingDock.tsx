import { useLayoutEffect, useRef, useState } from "react";
import type { ItemType } from "@sporeboard/shared";

export interface FloatingDockProps {
  availableTypes: ItemType[];
  connectMode: boolean;
  arrowMode: "hypha" | "free";
  flowMode: boolean;
  selectionMode: boolean;
  snapToGrid: boolean;
  canUndo: boolean;
  canRedo: boolean;
  readOnly: boolean;
  onSelectDefaultMode: () => void;
  onToggleSelectionMode: () => void;
  onToggleConnectMode: () => void;
  onToggleFlowMode: () => void;
  onChangeArrowMode: (mode: "hypha" | "free") => void;
  onToggleSnapToGrid: () => void;
  onAddItem: (type: ItemType) => void;
  onTriggerUpload?: () => void;
  onExportPng?: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function FloatingDock({
  availableTypes,
  connectMode,
  arrowMode,
  flowMode,
  selectionMode,
  snapToGrid,
  canUndo,
  canRedo,
  readOnly,
  onSelectDefaultMode,
  onToggleSelectionMode,
  onToggleConnectMode,
  onToggleFlowMode,
  onChangeArrowMode,
  onToggleSnapToGrid,
  onAddItem,
  onTriggerUpload,
  onExportPng,
  onUndo,
  onRedo,
}: FloatingDockProps) {
  const has = (t: ItemType) => availableTypes.includes(t);
  const panahButtonRef = useRef<HTMLButtonElement | null>(null);
  const [panahCenterX, setPanahCenterX] = useState<number | null>(null);

  // Popover mode harus tepat di atas tombol Panah, bukan di tengah dock.
  // Dock bisa bergeser (lebar layar atau scroll horizontal), jadi posisi diukur ulang.
  useLayoutEffect(() => {
    if (!connectMode) {
      setPanahCenterX(null);
      return;
    }
    const measure = () => {
      const button = panahButtonRef.current;
      if (!button) return;
      const shell = button.closest(".sb-canvas-shell") ?? document.documentElement;
      const base = shell.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      setPanahCenterX(rect.left + rect.width / 2 - base.left);
    };
    measure();
    window.addEventListener("resize", measure);
    const dock = panahButtonRef.current?.closest(".sb-floating-dock");
    dock?.addEventListener("scroll", measure);
    return () => {
      window.removeEventListener("resize", measure);
      dock?.removeEventListener("scroll", measure);
    };
  }, [connectMode]);

  return (
    <>
      {connectMode && (
        <div
          className="sb-dock-mode-popover"
          role="group"
          aria-label="Mode panah"
          style={panahCenterX !== null ? { left: panahCenterX } : undefined}
        >
          <button
            type="button"
            className={`sb-dock-mode-btn ${arrowMode === "hypha" ? "is-active" : ""}`}
            onClick={() => onChangeArrowMode("hypha")}
            title="Panah menempel ke kartu"
          >
            Hifa
          </button>
          <button
            type="button"
            className={`sb-dock-mode-btn ${arrowMode === "free" ? "is-active" : ""}`}
            onClick={() => onChangeArrowMode("free")}
            title="Panah bebas tanpa menempel kartu"
          >
            Bebas
          </button>
        </div>
      )}
      <div className={`sb-floating-dock ${flowMode ? "is-flow-mode" : ""}`} role="toolbar" aria-label="Alat kanvas">
      <button
        type="button"
        className={`sb-dock-btn ${!connectMode && !selectionMode ? "is-active" : ""}`}
        onClick={onSelectDefaultMode}
        title="Mode pilih dan geser kanvas (tahan area kosong untuk menggeser)"
        aria-label="Mode pilih dan geser"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3.5 2.5l9 4.7-4.2 1.4-1.4 4.2-3.4-10.3z" strokeLinejoin="round" />
        </svg>
        <span className="sb-dock-label">Pilih</span>
      </button>

      <button
        type="button"
        className={`sb-dock-btn ${selectionMode && !connectMode ? "is-active" : ""}`}
        onClick={onToggleSelectionMode}
        title="Mode kotak seleksi (atau tahan Shift + geser)"
        aria-label="Mode kotak seleksi"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 5V3.5A.5.5 0 013.5 3H5M11 3h1.5a.5.5 0 01.5.5V5M13 11v1.5a.5.5 0 01-.5.5H11M5 13H3.5a.5.5 0 01-.5-.5V11" strokeLinecap="round" />
          <path d="M7.5 3h1M7.5 13h1M3 7.5v1M13 7.5v1" strokeLinecap="round" />
        </svg>
        <span className="sb-dock-label">Seleksi</span>
      </button>

      <button
        type="button"
        className={`sb-dock-btn ${flowMode ? "is-active" : ""}`}
        onClick={onToggleFlowMode}
        title="Mode Flow: perpustakaan bentuk diagram"
        aria-label="Mode Flow"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
          <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
          <path d="M7 4.75h2.5a1 1 0 011 1V9" strokeLinecap="round" />
        </svg>
        <span className="sb-dock-label">Flow</span>
      </button>

      {!readOnly && (
        <>
          <button
            ref={panahButtonRef}
            type="button"
            className={`sb-dock-btn ${connectMode ? "is-active" : ""}`}
            onClick={onToggleConnectMode}
            title="Mode panah: hifa menempel kartu, bebas berdiri sendiri"
            aria-label="Mode panah"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 12.5C5.5 12.5 6 3.5 13 3.5" strokeLinecap="round" />
              <path d="M10.5 2l2.5 1.5-2.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sb-dock-label">Panah</span>
          </button>

          <div className="sb-dock-sep" aria-hidden="true" />

          {has("note") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("note")}
              title="Tambah catatan kolaboratif"
              aria-label="Tambah catatan"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
                <path d="M5 6h6M5 8.5h6M5 11h3.5" strokeLinecap="round" />
              </svg>
              <span className="sb-dock-label">Catatan</span>
            </button>
          )}

          {has("sketch") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("sketch")}
              title="Tambah kartu sketsa bebas"
              aria-label="Tambah sketsa"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M10.8 2.7l2.5 2.5-7.6 7.6-3 .5.5-3 7.6-7.6z" strokeLinejoin="round" />
                <path d="M9.4 4.1l2.5 2.5" strokeLinecap="round" />
              </svg>
              <span className="sb-dock-label">Sketsa</span>
            </button>
          )}

          {has("code") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("code")}
              title="Tambah item kode dengan syntax highlighting"
              aria-label="Tambah item kode"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M9 3l-2 10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sb-dock-label">Kode</span>
            </button>
          )}

          {has("progress") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("progress")}
              title="Tambah kartu progres atau hambatan"
              aria-label="Tambah progres atau hambatan"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 5v3.2l2.2 1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sb-dock-label">Progres</span>
            </button>
          )}

          {has("todo") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("todo")}
              title="Tambah daftar tugas"
              aria-label="Tambah daftar tugas"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 5l1.3 1.3L6.8 3.8M3 10.5l1.3 1.3 2.5-2.5M8.5 5h4.5M8.5 10.5h4.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sb-dock-label">Daftar</span>
            </button>
          )}

          {has("kanban") && (            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("kanban")}
              title="Tambah papan tugas agent"
              aria-label="Tambah papan tugas"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2.2" y="2.8" width="3.2" height="10.4" rx="1" />
                <rect x="6.4" y="2.8" width="3.2" height="7.4" rx="1" />
                <rect x="10.6" y="2.8" width="3.2" height="9" rx="1" />
              </svg>
              <span className="sb-dock-label">Tugas</span>
            </button>
          )}

          {(has("image") || has("file")) && onTriggerUpload && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={onTriggerUpload}
              title="Unggah foto, video, atau berkas (maks 100 MB)"
              aria-label="Unggah media"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 10.5V3.5M5.2 6.2L8 3.5l2.8 2.7M3 11.5v1.2a.8.8 0 00.8.8h8.4a.8.8 0 00.8-.8v-1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sb-dock-label">Media</span>
            </button>
          )}

          {has("filetree") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("filetree")}
              title="Tambah kartu struktur project"
              aria-label="Tambah struktur project"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2 4.5a1 1 0 011-1h3l1.2 1.5H12a1 1 0 011 1v5.5a1 1 0 01-1 1H3a1 1 0 01-1-1V4.5z" strokeLinejoin="round" />
                <path d="M5.5 8h5M5.5 10.5h3" strokeLinecap="round" />
              </svg>
              <span className="sb-dock-label">Struktur</span>
            </button>
          )}

          {has("git") && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={() => onAddItem("git")}
              title="Tambah kartu status Git"
              aria-label="Tambah status Git"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="5" cy="3.5" r="1.6" />
                <circle cx="5" cy="12.5" r="1.6" />
                <circle cx="11" cy="6.5" r="1.6" />
                <path d="M5 5.1v5.8M11 8.1c0 2-1.4 2.6-3.2 3.2" strokeLinecap="round" />
              </svg>
              <span className="sb-dock-label">Git</span>
            </button>
          )}

          {onExportPng && (
            <button
              type="button"
              className="sb-dock-btn"
              onClick={onExportPng}
              title="Ekspor seluruh papan sebagai PNG"
              aria-label="Ekspor PNG"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 2.5v7M5.2 6.7L8 9.5l2.8-2.8M3 11.5v1.2a.8.8 0 00.8.8h8.4a.8.8 0 00.8-.8v-1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sb-dock-label">Ekspor</span>
            </button>
          )}

          <div className="sb-dock-sep" aria-hidden="true" />

          <button
            type="button"
            className={`sb-dock-btn ${snapToGrid ? "is-active" : ""}`}
            onClick={onToggleSnapToGrid}
            title="Ratakan ke grid"
            aria-label="Ratakan ke grid"
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M5.5 2.5v11M10.5 2.5v11M2.5 5.5h11M2.5 10.5h11" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            className="sb-dock-btn"
            disabled={!canUndo}
            onClick={onUndo}
            title="Batalkan aksi terakhir saya (Ctrl+Z)"
            aria-label="Undo"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M5 6.5H10a3 3 0 110 6H7.5M5 6.5L7.5 4M5 6.5L7.5 9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sb-dock-label">Undo</span>
          </button>

          <button
            type="button"
            className="sb-dock-btn"
            disabled={!canRedo}
            onClick={onRedo}
            title="Ulangi aksi yang dibatalkan (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M11 6.5H6a3 3 0 100 6H8.5M11 6.5L8.5 4M11 6.5L8.5 9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sb-dock-label">Redo</span>
          </button>
        </>
      )}
      </div>
    </>
  );
}
