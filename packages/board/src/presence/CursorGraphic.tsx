import { memo } from "react";
import { sanitizeHexColor } from "../theme/cursorColor.js";
import {
  CURSOR_ARROW_PATH,
  CURSOR_GRAB_DETAIL_LINES,
  CURSOR_GRAB_PATH,
  CURSOR_GRABBING_DETAIL_LINES,
  CURSOR_GRABBING_PATH,
  CURSOR_TEXT_PATH,
  type CustomCursorVariant,
} from "./cursorDataUri.js";

export interface CursorIconSvgProps {
  variant?: CustomCursorVariant;
  color: string;
  size?: number;
  className?: string;
}

/**
 * Ikon SVG seragam untuk keempat bentuk custom cursor:
 * arrow (panah), text (I-beam), grab (tangan terbuka), dan grabbing (tangan menggenggam).
 */
function CursorIconSvgInner({
  variant = "arrow",
  color,
  size = 22,
  className,
}: CursorIconSvgProps) {
  const safeColor = sanitizeHexColor(color);
  const height = Math.round((size * 26) / 24);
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

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 24 26"
      fill="none"
      aria-hidden="true"
      className={className ? `sb-cursor-arrow-svg ${className}` : "sb-cursor-arrow-svg"}
    >
      <path
        d={pathData}
        transform="translate(0.7 1.1)"
        fill="rgba(0, 0, 0, 0.2)"
        stroke="rgba(0, 0, 0, 0.14)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={pathData}
        fill={safeColor}
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        paintOrder="stroke fill"
      />
      {detailLines.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="rgba(255, 255, 255, 0.72)"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export const CursorIconSvg = memo(CursorIconSvgInner);

export interface CursorArrowSvgProps {
  color: string;
  size?: number;
  className?: string;
}

export const CursorArrowSvg = memo(function CursorArrowSvg({
  color,
  size = 22,
  className,
}: CursorArrowSvgProps) {
  return <CursorIconSvg variant="arrow" color={color} size={size} className={className} />;
});

export interface CursorBadgeProps {
  color: string;
  label?: string;
  showLabel?: boolean;
  variant?: Exclude<CustomCursorVariant, "text">;
  size?: number;
  className?: string;
}

/**
 * Gabungan ikon cursor warna penuh dan label nama pemilik berlatar warna cursor dengan teks putih.
 */
function CursorBadgeInner({
  color,
  label,
  showLabel = true,
  variant = "arrow",
  size = 22,
  className,
}: CursorBadgeProps) {
  const safeColor = sanitizeHexColor(color);
  const trimmedLabel = (label ?? "").trim();

  return (
    <span className={className ? `sb-cursor-graphic ${className}` : "sb-cursor-graphic"}>
      <CursorIconSvg variant={variant} color={safeColor} size={size} />
      {showLabel && trimmedLabel.length > 0 && (
        <span className="sb-cursor-tag" style={{ backgroundColor: safeColor }}>
          {trimmedLabel}
        </span>
      )}
    </span>
  );
}

export const CursorBadge = memo(CursorBadgeInner);
