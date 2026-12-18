import type { EdgeHeadType, EdgePathType, EdgeStrokeStyle } from "../yjs/doc.js";

// Kontrol gaya panah dipakai bersama oleh panah hifa (edge) dan panah bebas (item).
// Semua nilai disimpan lewat onChange ke Y.Map masing-masing pemilik.

export interface ArrowStyleState {
  strokeWidth: number;
  strokeStyle: EdgeStrokeStyle;
  headType: EdgeHeadType;
  pathType: EdgePathType;
  opacity: number;
}

export interface ArrowStyleControlsProps {
  value: ArrowStyleState;
  // Warna yang sedang tampil, dipakai sebagai isi tombol "ikuti warna".
  color?: string | null;
  onColorAuto?: () => void;
  onChange: (key: string, value: unknown) => void;
  onDelete: () => void;
  deleteLabel?: string;
  // Label seksi terlihat, dipakai saat kontrol tampil di panel kiri (gaya Excalidraw).
  showLabels?: boolean;
}

export const ARROW_COLORS = [
  "#26684E",
  "#1D4ED8",
  "#B45309",
  "#B91C1C",
  "#7C3AED",
  "#0F766E",
] as const;

export const STROKE_WIDTH_OPTIONS = [
  { value: 1.5, label: "Tipis" },
  { value: 2.5, label: "Sedang" },
  { value: 4, label: "Tebal" },
] as const;

export const STROKE_STYLE_OPTIONS: ReadonlyArray<{
  value: EdgeStrokeStyle;
  label: string;
  dash?: string;
}> = [
  { value: "solid", label: "Garis penuh" },
  { value: "dashed", label: "Garis putus-putus", dash: "7 5" },
  { value: "dotted", label: "Garis titik-titik", dash: "1.5 4" },
];

export const HEAD_TYPE_OPTIONS: ReadonlyArray<{ value: EdgeHeadType; label: string }> = [
  { value: "closed", label: "Mata panah tertutup" },
  { value: "open", label: "Mata panah terbuka" },
  { value: "none", label: "Tanpa mata panah" },
];

export const PATH_TYPE_OPTIONS: ReadonlyArray<{ value: EdgePathType; label: string }> = [
  { value: "sharp", label: "Jalur patah tegas" },
  { value: "round", label: "Jalur lengkung halus" },
  { value: "elbow", label: "Jalur siku" },
];

export const OPACITY_OPTIONS = [
  { value: 1, label: "Opasitas penuh" },
  { value: 0.6, label: "Opasitas sedang" },
  { value: 0.3, label: "Opasitas rendah" },
] as const;

export function dashArrayForStrokeStyle(style: EdgeStrokeStyle): string | undefined {
  return STROKE_STYLE_OPTIONS.find((opt) => opt.value === style)?.dash;
}

export function ArrowStyleControls({
  value,
  color = null,
  onColorAuto,
  onChange,
  onDelete,
  deleteLabel = "Hapus",
  showLabels = false,
}: ArrowStyleControlsProps) {
  const label = (text: string) =>
    showLabels ? <span className="sb-style-label">{text}</span> : null;
  return (
    <>
      <div className="sb-hypha-toolbar-group" aria-label="Warna garis">
        {label("Garis")}
        <button
          type="button"
          className="sb-hypha-swatch is-auto"
          title="Ikuti warna kursor"
          aria-label="Ikuti warna kursor"
          style={{ background: color ?? "var(--sb-bg-surface)" }}
          onClick={onColorAuto}
        />
        {ARROW_COLORS.map((swatch) => (
          <button
            key={swatch}
            type="button"
            className="sb-hypha-swatch"
            title={`Warna ${swatch}`}
            aria-label={`Warna ${swatch}`}
            style={{ background: swatch }}
            onClick={() => onChange("strokeColor", swatch)}
          />
        ))}
      </div>

      <div className="sb-hypha-toolbar-group" aria-label="Lebar garis">
        {label("Lebar")}
        {STROKE_WIDTH_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`sb-hypha-tool-btn ${value.strokeWidth === opt.value ? "is-active" : ""}`}
            title={opt.label}
            aria-label={opt.label}
            onClick={() => onChange("strokeWidth", opt.value)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor">
              <path d="M3 8h10" strokeWidth={opt.value} strokeLinecap="round" />
            </svg>
          </button>
        ))}
      </div>

      <div className="sb-hypha-toolbar-group" aria-label="Gaya garis">
        {label("Gaya garis")}
        {STROKE_STYLE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`sb-hypha-tool-btn ${value.strokeStyle === opt.value ? "is-active" : ""}`}
            title={opt.label}
            aria-label={opt.label}
            onClick={() => onChange("strokeStyle", opt.value)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor">
              <path d="M3 8h10" strokeWidth={1.5} strokeDasharray={opt.dash} strokeLinecap="round" />
            </svg>
          </button>
        ))}
      </div>

      <div className="sb-hypha-toolbar-group" aria-label="Jenis jalur">
        {label("Jenis jalur")}
        {PATH_TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`sb-hypha-tool-btn ${value.pathType === opt.value ? "is-active" : ""}`}
            title={opt.label}
            aria-label={opt.label}
            onClick={() => onChange("pathType", opt.value)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              {opt.value === "sharp" && <path d="M3 12L7 5l3 5 3-6" strokeLinejoin="round" />}
              {opt.value === "round" && <path d="M3 12C7 12 5 4 13 4" strokeLinecap="round" />}
              {opt.value === "elbow" && <path d="M3 12V8h10V4" strokeLinejoin="round" />}
            </svg>
          </button>
        ))}
      </div>

      <div className="sb-hypha-toolbar-group" aria-label="Mata panah">
        {label("Mata panah")}
        {HEAD_TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`sb-hypha-tool-btn ${value.headType === opt.value ? "is-active" : ""}`}
            title={opt.label}
            aria-label={opt.label}
            onClick={() => onChange("headType", opt.value)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 8h8" strokeLinecap="round" />
              {opt.value === "closed" && (
                <path d="M9.5 5.5L13 8l-3.5 2.5z" fill="currentColor" strokeLinejoin="round" />
              )}
              {opt.value === "open" && <path d="M9.5 5.5L13 8l-3.5 2.5" strokeLinejoin="round" />}
              {opt.value === "none" && <path d="M11 5.5L13 8l-2 2.5" strokeLinecap="round" opacity="0.3" />}
            </svg>
          </button>
        ))}
      </div>

      <div className="sb-hypha-toolbar-group" aria-label="Opasitas">
        {label("Opasitas")}
        {OPACITY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`sb-hypha-tool-btn ${value.opacity === opt.value ? "is-active" : ""}`}
            title={opt.label}
            aria-label={opt.label}
            onClick={() => onChange("opacity", opt.value)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="8" cy="8" r="4.5" fill="currentColor" fillOpacity={opt.value} />
            </svg>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="sb-hypha-delete-btn"
        aria-label={deleteLabel}
        title={`${deleteLabel} (atau tekan Delete)`}
        onClick={onDelete}
      >
        {deleteLabel}
      </button>
    </>
  );
}
