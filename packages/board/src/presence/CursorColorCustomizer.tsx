import { useEffect, useState, type ChangeEvent } from "react";
import { COLONY_CURSOR_COLORS } from "../theme/tokens.js";
import {
  isLowContrastForWhiteText,
  normalizeHexColor,
  sanitizeHexColor,
} from "../theme/cursorColor.js";
import { CursorBadge, CursorIconSvg } from "./CursorGraphic.js";

export interface CursorColorCustomizerProps {
  color: string;
  previewName: string;
  onChangeColor: (nextHex: string) => void;
  usedColors?: Iterable<string>;
  mode?: "full" | "compact";
  title?: string;
}

/**
 * Komponen pemilih warna cursor (10 preset + color picker bebas + input hex)
 * lengkap dengan kotak live preview cursor panah penuh dan label nama pemilik.
 */
export function CursorColorCustomizer({
  color,
  previewName,
  onChangeColor,
  usedColors,
  mode = "full",
  title,
}: CursorColorCustomizerProps) {
  const safeColor = sanitizeHexColor(color);
  const [hexDraft, setHexDraft] = useState<string>(safeColor);
  const [hexInvalid, setHexInvalid] = useState<boolean>(false);

  useEffect(() => {
    setHexDraft(safeColor);
    setHexInvalid(false);
  }, [safeColor]);

  const usedSet = new Set<string>();
  if (usedColors) {
    for (const raw of usedColors) {
      const normalized = normalizeHexColor(raw);
      if (normalized) usedSet.add(normalized);
    }
  }

  const displayLabel = previewName.trim() || "Nama kamu";
  const lowContrast = isLowContrastForWhiteText(safeColor);
  const isCustomColor = !COLONY_CURSOR_COLORS.some(
    (c) => normalizeHexColor(c.hex) === safeColor,
  );

  const handleNativePickerChange = (e: ChangeEvent<HTMLInputElement>) => {
    const normalized = normalizeHexColor(e.target.value);
    if (normalized) {
      setHexDraft(normalized);
      setHexInvalid(false);
      onChangeColor(normalized);
    }
  };

  const handleHexInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const nextRaw = e.target.value;
    setHexDraft(nextRaw);
    const normalized = normalizeHexColor(nextRaw);
    if (normalized) {
      setHexInvalid(false);
      onChangeColor(normalized);
    } else {
      setHexInvalid(nextRaw.trim().length > 0);
    }
  };

  const handleHexInputBlur = () => {
    const normalized = normalizeHexColor(hexDraft);
    if (normalized) {
      setHexDraft(normalized);
      setHexInvalid(false);
    } else {
      setHexDraft(safeColor);
      setHexInvalid(false);
    }
  };

  return (
    <div className={`sb-cursor-customizer is-${mode}`}>
      {title && <div className="sb-cursor-customizer-title">{title}</div>}

      <div
        className="sb-cursor-preview-stage"
        aria-label={`Pratinjau cursor ${displayLabel} berwarna ${safeColor}`}
      >
        <div className="sb-cursor-preview-header">
          <span className="sb-cursor-preview-caption">Pratinjau cursor</span>
          <span className="sb-cursor-preview-hex">
            <span className="sb-cursor-preview-dot" style={{ backgroundColor: safeColor }} />
            {safeColor}
          </span>
        </div>
        <div className="sb-cursor-preview-canvas">
          <div className="sb-cursor-preview-row">
            <div className="sb-cursor-preview-cell is-primary">
              <div className="sb-cursor-preview-sample">
                <CursorBadge color={safeColor} label={displayLabel} showLabel size={24} />
              </div>
              <span className="sb-cursor-preview-kind">Panah</span>
            </div>

            <div className="sb-cursor-preview-cell">
              <div className="sb-cursor-preview-icon-box">
                <CursorIconSvg variant="text" color={safeColor} size={22} />
              </div>
              <span className="sb-cursor-preview-kind">Ketik</span>
            </div>

            <div className="sb-cursor-preview-cell">
              <div className="sb-cursor-preview-icon-pair">
                <CursorIconSvg variant="grab" color={safeColor} size={22} />
                <CursorIconSvg variant="grabbing" color={safeColor} size={22} />
              </div>
              <span className="sb-cursor-preview-kind">Geser</span>
            </div>
          </div>
        </div>
      </div>

      <div className="sb-cursor-preset-grid" role="group" aria-label="Pilihan warna preset cursor">
        {COLONY_CURSOR_COLORS.map((preset) => {
          const presetHex = sanitizeHexColor(preset.hex);
          const isUsed = usedSet.has(presetHex);
          const selected = safeColor === presetHex;
          return (
            <button
              key={preset.hex}
              type="button"
              className={`sb-cursor-swatch-btn${selected ? " is-selected" : ""}`}
              onClick={() => onChangeColor(presetHex)}
              aria-pressed={selected}
              title={isUsed ? `${preset.label} (sedang dipakai anggota online)` : preset.label}
            >
              <span className="sb-cursor-swatch-dot" style={{ backgroundColor: presetHex }} />
              {mode === "full" && (
                <span className="sb-cursor-swatch-label">{isUsed ? "dipakai" : preset.label}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="sb-cursor-custom-row">
        <label className="sb-cursor-picker-trigger">
          <span
            className="sb-cursor-picker-swatch"
            style={{ backgroundColor: safeColor }}
            aria-hidden="true"
          />
          <span className="sb-cursor-picker-text">
            {isCustomColor ? "Warna kustom" : "Pilih warna bebas"}
          </span>
          <input
            type="color"
            className="sb-cursor-native-color"
            value={safeColor}
            onChange={handleNativePickerChange}
            aria-label="Pilih warna cursor bebas"
          />
        </label>

        <input
          type="text"
          className={`sb-cursor-hex-input${hexInvalid ? " is-invalid" : ""}`}
          value={hexDraft}
          onChange={handleHexInputChange}
          onBlur={handleHexInputBlur}
          placeholder="#26684E"
          maxLength={7}
          spellCheck={false}
          aria-label="Kode warna hex cursor"
        />
      </div>

      {lowContrast && (
        <div className="sb-cursor-contrast-note" role="status">
          Warna ini cukup terang sehingga teks putih pada label nama mungkin terlihat agak samar.
        </div>
      )}
    </div>
  );
}
