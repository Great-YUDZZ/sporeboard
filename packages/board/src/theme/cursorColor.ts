// Utilitas validasi hex warna cursor dan perhitungan kontras terhadap teks putih.

export const DEFAULT_CURSOR_COLOR = "#26684E";
export const LOW_CONTRAST_WHITE_TEXT_THRESHOLD = 2.6;

/**
 * Menormalisasi string warna hex (#RGB atau #RRGGBB, opsional tanpa '#') menjadi "#RRGGBB" huruf kapital.
 * Mengembalikan null bila format tidak valid.
 */
export function normalizeHexColor(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withoutHash = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-fA-F]{3}$/.test(withoutHash)) {
    const expanded = withoutHash
      .split("")
      .map((ch) => ch + ch)
      .join("")
      .toUpperCase();
    return `#${expanded}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(withoutHash)) {
    return `#${withoutHash.toUpperCase()}`;
  }
  return null;
}

/**
 * Memastikan nilai warna selalu berupa "#RRGGBB" yang valid untuk CSS dan SVG.
 */
export function sanitizeHexColor(
  raw: string | null | undefined,
  fallback: string = DEFAULT_CURSOR_COLOR,
): string {
  return normalizeHexColor(raw) ?? normalizeHexColor(fallback) ?? DEFAULT_CURSOR_COLOR;
}

function srgbChannelToLinear(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Menghitung rasio kontras WCAG 2.1 antara warna latar hex dan teks putih (#FFFFFF).
 */
export function getWhiteTextContrastRatio(hex: string): number {
  const normalized = sanitizeHexColor(hex);
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance =
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b);
  // Luminance putih (#FFFFFF) adalah 1.0.
  return (1.0 + 0.05) / (luminance + 0.05);
}

/**
 * Mengembalikan true jika warna latar cukup terang sehingga teks putih pada label cursor
 * mulai berkurang keterbacaannya (peringatan ringan, non-blocking).
 */
export function isLowContrastForWhiteText(hex: string): boolean {
  return getWhiteTextContrastRatio(hex) < LOW_CONTRAST_WHITE_TEXT_THRESHOLD;
}
