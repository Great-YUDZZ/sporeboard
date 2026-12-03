import type { CSSProperties } from "react";

interface SporeboardLogoProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
  decorative?: boolean;
}

/**
 * Simbol resmi Sporeboard (Atelier S: Calligraphic Flow).
 * Warna mengikuti token tema aktif (Quiet Stone Paper / Quiet Graphite Studio).
 */
export function SporeboardLogo({
  size = 24,
  className,
  style,
  decorative = true,
}: SporeboardLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={className}
      style={{ display: "block", flexShrink: 0, ...style }}
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Sporeboard"}
    >
      <path
        d="M142 38 C74 30 36 60 38 98 C40 132 76 138 126 140 C176 142 196 150 194 172 C192 194 164 204 128 198 L114 218 C182 226 220 196 218 158 C216 124 180 118 130 116 C80 114 60 106 62 84 C64 62 92 52 128 58 Z"
        fill="var(--sb-text-primary, #171715)"
      />
      <path
        fillRule="evenodd"
        d="M154 70 C154 52.327 168.327 38 186 38 C203.673 38 218 52.327 218 70 C218 87.673 203.673 102 186 102 C168.327 102 154 87.673 154 70 Z M183 58 C174.716 58 168 64.716 168 73 C168 81.284 174.716 88 183 88 C191.284 88 198 81.284 198 73 C198 64.716 191.284 58 183 58 Z"
        fill="var(--sb-accent, #26684E)"
      />
      <circle cx="70" cy="186" r="29" fill="var(--sb-accent, #26684E)" />
    </svg>
  );
}
