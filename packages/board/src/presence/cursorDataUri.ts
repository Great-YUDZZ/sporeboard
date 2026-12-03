import { sanitizeHexColor } from "../theme/cursorColor.js";

export type CustomCursorVariant = "arrow" | "text" | "grab" | "grabbing";

export const MAX_HARDWARE_CURSOR_WIDTH = 128;

// Geometri SVG bersama agar hardware cursor dan komponen React pratinjau 100% seragam.
export const CURSOR_ARROW_PATH =
  "M 4 4.4 L 4 21.1 Q 4 23.1 5.1 22.2 L 10.6 17.4 Q 11.2 16.9 12.1 16.9 L 18.2 16.9 Q 20.1 16.9 19.1 15.9 L 5.2 3.5 Q 4 2.4 4 4.4 Z";

export const CURSOR_TEXT_PATH =
  "M 8.2 3.6 H 15.8 A 1.3 1.3 0 0 1 15.8 6.2 H 13.4 V 19.8 H 15.8 A 1.3 1.3 0 0 1 15.8 22.4 H 8.2 A 1.3 1.3 0 0 1 8.2 19.8 H 10.6 V 6.2 H 8.2 A 1.3 1.3 0 0 1 8.2 3.6 Z";

export const CURSOR_GRAB_PATH =
  "M 8.4 14.8 V 6.2 A 1.3 1.3 0 0 1 11.0 6.2 V 4.8 A 1.3 1.3 0 0 1 13.6 4.8 V 5.8 A 1.3 1.3 0 0 1 16.2 5.8 V 7.8 A 1.25 1.25 0 0 1 18.7 7.8 V 15.2 C 18.7 19.4 16.2 22.2 12.3 22.2 H 10.9 C 8.5 22.2 6.7 20.9 5.5 18.8 L 3.8 15.3 A 1.4 1.4 0 0 1 6.2 13.6 L 8.4 14.8 Z";

export const CURSOR_GRAB_DETAIL_LINES = [
  "M 11.0 6.8 V 11.4",
  "M 13.6 6.4 V 11.4",
  "M 16.2 8.2 V 12.0",
] as const;

export const CURSOR_GRABBING_PATH =
  "M 8.0 13.6 V 10.2 A 1.4 1.4 0 0 1 10.8 10.2 V 9.4 A 1.4 1.4 0 0 1 13.6 9.4 V 10.0 A 1.4 1.4 0 0 1 16.4 10.0 V 11.2 A 1.35 1.35 0 0 1 19.1 11.2 V 15.4 C 19.1 19.2 16.6 21.8 12.8 21.8 H 10.8 C 8.3 21.8 6.4 20.5 5.4 18.4 L 4.3 15.8 A 1.45 1.45 0 0 1 6.9 14.3 L 8.0 15.2 Z";

export const CURSOR_GRABBING_DETAIL_LINES = [
  "M 10.8 10.6 V 13.8",
  "M 13.6 10.2 V 13.8",
  "M 16.4 11.2 V 14.2",
] as const;

const VARIANT_HOTSPOTS: Record<CustomCursorVariant, { x: number; y: number }> = {
  arrow: { x: 4, y: 3 },
  text: { x: 12, y: 13 },
  grab: { x: 12, y: 12 },
  grabbing: { x: 12, y: 13 },
};

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function estimateCharWidth(ch: string): number {
  if ("ilIjft1.,:;!'| ".includes(ch)) return 4.2;
  if ("mwMW@#%&".includes(ch)) return 8.8;
  if (ch >= "A" && ch <= "Z") return 7.4;
  return 6.3;
}

function measureAndTruncateLabel(raw: string, maxTextWidthPx: number): { text: string; width: number } {
  const clean = raw.trim().replace(/\s+/g, " ");
  if (!clean) return { text: "", width: 0 };

  let total = 0;
  for (const ch of clean) {
    total += estimateCharWidth(ch);
  }
  if (total <= maxTextWidthPx) {
    return { text: clean, width: Math.ceil(total) };
  }

  const ellipsisWidth = 10.5;
  const budget = Math.max(12, maxTextWidthPx - ellipsisWidth);
  let acc = 0;
  let out = "";
  for (const ch of clean) {
    const w = estimateCharWidth(ch);
    if (acc + w > budget) break;
    out += ch;
    acc += w;
  }
  const finalText = `${out.trimEnd()}...`;
  return { text: finalText, width: Math.ceil(acc + ellipsisWidth) };
}

function encodeSvgDataUri(svg: string): string {
  // Encoding ringkas kompatibel penuh lintas Chromium, WebKitGTK, Firefox, dan Edge WebView2.
  const compact = svg.replace(/\s+/g, " ").trim();
  return `data:image/svg+xml,${encodeURIComponent(compact)}`;
}

function buildVariantShapeMarkup(variant: CustomCursorVariant, safeColor: string): string {
  const pathData =
    variant === "arrow"
      ? CURSOR_ARROW_PATH
      : variant === "text"
        ? CURSOR_TEXT_PATH
        : variant === "grab"
          ? CURSOR_GRAB_PATH
          : CURSOR_GRABBING_PATH;

  const detailLines =
    variant === "grab"
      ? CURSOR_GRAB_DETAIL_LINES
      : variant === "grabbing"
        ? CURSOR_GRABBING_DETAIL_LINES
        : [];

  // Bayangan lembut baked-in sebagai duplikat path transparan (tanpa filter SVG agar 100% cepat di semua OS).
  const shadow = `<path d="${pathData}" transform="translate(0.7 1.1)" fill="rgba(0,0,0,0.22)" stroke="rgba(0,0,0,0.16)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  const main = `<path d="${pathData}" fill="${safeColor}" stroke="#FFFFFF" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill"/>`;
  const details = detailLines
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="1.05" stroke-linecap="round"/>`,
    )
    .join("");

  return `${shadow}${main}${details}`;
}

/**
 * Membangun SVG data URI untuk ikon hardware cursor tanpa label nama (24x26 px).
 */
export function buildIconCursorDataUri(
  variant: CustomCursorVariant,
  color: string,
): string {
  const safeColor = sanitizeHexColor(color);
  const shape = buildVariantShapeMarkup(variant, safeColor);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="26" viewBox="0 0 24 26">${shape}</svg>`;
  return encodeSvgDataUri(svg);
}

/**
 * Membangun SVG data URI hardware cursor dengan label nama pemilik dibake langsung
 * di kanan-bawah ikon (dibatasi maksimal 128x44 px agar tetap berjalan di hardware cursor plane OS).
 */
export function buildLabeledCursorDataUri(
  variant: Exclude<CustomCursorVariant, "text">,
  color: string,
  label: string,
): { uri: string; width: number; height: number } | null {
  const safeColor = sanitizeHexColor(color);
  const pillX = 16;
  const pillY = 20;
  const pillH = 20;
  const padX = 8;
  const maxTextWidth = MAX_HARDWARE_CURSOR_WIDTH - pillX - padX * 2 - 4;
  const measured = measureAndTruncateLabel(label, maxTextWidth);
  if (!measured.text) return null;

  const pillW = Math.min(
    MAX_HARDWARE_CURSOR_WIDTH - pillX - 2,
    Math.max(30, measured.width + padX * 2),
  );
  const width = Math.min(MAX_HARDWARE_CURSOR_WIDTH, pillX + pillW + 2);
  const height = 44;
  const shape = buildVariantShapeMarkup(variant, safeColor);
  const escapedText = escapeXml(measured.text);

  const badgeShadow = `<rect x="${pillX + 0.6}" y="${pillY + 1.2}" width="${pillW}" height="${pillH}" rx="7" fill="rgba(0,0,0,0.2)"/>`;
  const badgeRect = `<rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="7" fill="${safeColor}" stroke="rgba(255,255,255,0.42)" stroke-width="1"/>`;
  const badgeText = `<text x="${pillX + padX}" y="${pillY + 13.5}" fill="#FFFFFF" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="11" font-weight="600">${escapedText}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shape}${badgeShadow}${badgeRect}${badgeText}</svg>`;
  return {
    uri: encodeSvgDataUri(svg),
    width,
    height,
  };
}

export interface CustomCursorCssSet {
  defaultCursor: string;
  textCursor: string;
  grabCursor: string;
  grabbingCursor: string;
}

/**
 * Menghasilkan seluruh set nilai CSS `cursor` (arrow, text, grab, grabbing) dengan rantai fallback
 * berurutan: versi berlabel (jika aktif) -> versi ikon 24x26px -> fallback OS standar.
 */
export function buildCustomCursorCssSet(
  color: string,
  label?: string,
  showLabel: boolean = false,
): CustomCursorCssSet {
  const safeColor = sanitizeHexColor(color);
  const arrowIcon = buildIconCursorDataUri("arrow", safeColor);
  const textIcon = buildIconCursorDataUri("text", safeColor);
  const grabIcon = buildIconCursorDataUri("grab", safeColor);
  const grabbingIcon = buildIconCursorDataUri("grabbing", safeColor);

  const arrowHs = VARIANT_HOTSPOTS.arrow;
  const textHs = VARIANT_HOTSPOTS.text;
  const grabHs = VARIANT_HOTSPOTS.grab;
  const grabbingHs = VARIANT_HOTSPOTS.grabbing;

  const arrowFallback = `url("${arrowIcon}") ${arrowHs.x} ${arrowHs.y}, auto`;
  const textCursor = `url("${textIcon}") ${textHs.x} ${textHs.y}, text`;
  const grabFallback = `url("${grabIcon}") ${grabHs.x} ${grabHs.y}, grab`;
  const grabbingFallback = `url("${grabbingIcon}") ${grabbingHs.x} ${grabbingHs.y}, grabbing`;

  const cleanLabel = (label ?? "").trim();
  if (!showLabel || !cleanLabel) {
    return {
      defaultCursor: arrowFallback,
      textCursor,
      grabCursor: grabFallback,
      grabbingCursor: grabbingFallback,
    };
  }

  const labeledArrow = buildLabeledCursorDataUri("arrow", safeColor, cleanLabel);
  const labeledGrab = buildLabeledCursorDataUri("grab", safeColor, cleanLabel);
  const labeledGrabbing = buildLabeledCursorDataUri("grabbing", safeColor, cleanLabel);

  return {
    defaultCursor: labeledArrow
      ? `url("${labeledArrow.uri}") ${arrowHs.x} ${arrowHs.y}, ${arrowFallback}`
      : arrowFallback,
    textCursor,
    grabCursor: labeledGrab
      ? `url("${labeledGrab.uri}") ${grabHs.x} ${grabHs.y}, ${grabFallback}`
      : grabFallback,
    grabbingCursor: labeledGrabbing
      ? `url("${labeledGrabbing.uri}") ${grabbingHs.x} ${grabbingHs.y}, ${grabbingFallback}`
      : grabbingFallback,
  };
}
