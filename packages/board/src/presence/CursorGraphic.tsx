import { memo } from "react";
import { sanitizeHexColor } from "../theme/cursorColor.js";

export interface CursorArrowSvgProps {
  color: string;
  size?: number;
  className?: string;
}

/**
 * Ikon panah cursor sudut membulat berisi warna penuh dengan garis tepi putih tipis.
 * Ujung atas-kiri (hotspot) berada di sekitar koordinat (4, 3) pada viewBox 24x26.
 */
function CursorArrowSvgInner({ color, size = 22, className }: CursorArrowSvgProps) {
  const safeColor = sanitizeHexColor(color);
  const height = Math.round((size * 26) / 24);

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
        d="M 4 4.4 L 4 21.1 Q 4 23.1 5.1 22.2 L 10.6 17.4 Q 11.2 16.9 12.1 16.9 L 18.2 16.9 Q 20.1 16.9 19.1 15.9 L 5.2 3.5 Q 4 2.4 4 4.4 Z"
        fill={safeColor}
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        paintOrder="stroke fill"
      />
    </svg>
  );
}

export const CursorArrowSvg = memo(CursorArrowSvgInner);

export interface CursorBadgeProps {
  color: string;
  label?: string;
  showLabel?: boolean;
  size?: number;
  className?: string;
}

/**
 * Gabungan panah warna penuh dan label nama pemilik berlatar warna cursor dengan teks putih.
 */
function CursorBadgeInner({
  color,
  label,
  showLabel = true,
  size = 22,
  className,
}: CursorBadgeProps) {
  const safeColor = sanitizeHexColor(color);
  const trimmedLabel = (label ?? "").trim();

  return (
    <span className={className ? `sb-cursor-graphic ${className}` : "sb-cursor-graphic"}>
      <CursorArrowSvg color={safeColor} size={size} />
      {showLabel && trimmedLabel.length > 0 && (
        <span className="sb-cursor-tag" style={{ backgroundColor: safeColor }}>
          {trimmedLabel}
        </span>
      )}
    </span>
  );
}

export const CursorBadge = memo(CursorBadgeInner);
