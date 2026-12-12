import type * as Y from "yjs";

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

// Toleransi 1 detik agar transaksi inisialisasi item baru tidak langsung ditandai sebagai "Diedit".
const EDIT_THRESHOLD_MS = 1000;

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function isItemEdited(createdAt: number, updatedAt: number): boolean {
  return createdAt > 0 && updatedAt > 0 && updatedAt - createdAt >= EDIT_THRESHOLD_MS;
}

export function formatCompactTimestamp(epochMs: number, nowMs = Date.now()): string {
  const date = new Date(epochMs);
  const now = new Date(nowMs);
  const day = date.getDate();
  const month = MONTHS_ID[date.getMonth()] ?? "";
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  if (date.getFullYear() !== now.getFullYear()) {
    return `${day} ${month} ${date.getFullYear()}, ${time}`;
  }
  return `${day} ${month}, ${time}`;
}

export function formatFullTimestamp(epochMs: number): string {
  const date = new Date(epochMs);
  const day = date.getDate();
  const month = MONTHS_ID[date.getMonth()] ?? "";
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  return `${day} ${month} ${date.getFullYear()}, ${time}`;
}

export interface ItemTimestampDisplay {
  label: string;
  tooltip: string;
  edited: boolean;
}

export function buildItemTimestampDisplay(
  createdAt: number,
  updatedAt: number,
  nowMs = Date.now(),
): ItemTimestampDisplay | null {
  const safeCreated = Number.isFinite(createdAt) && createdAt > 0 ? createdAt : 0;
  const safeUpdated = Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : 0;
  if (safeCreated === 0 && safeUpdated === 0) return null;

  const effectiveCreated = safeCreated > 0 ? safeCreated : safeUpdated;
  const edited = isItemEdited(effectiveCreated, safeUpdated);

  if (edited) {
    return {
      label: `Diedit ${formatCompactTimestamp(safeUpdated, nowMs)}`,
      tooltip: `Ditambahkan: ${formatFullTimestamp(effectiveCreated)}\nDiedit: ${formatFullTimestamp(safeUpdated)}`,
      edited: true,
    };
  }

  return {
    label: formatCompactTimestamp(effectiveCreated, nowMs),
    tooltip: `Ditambahkan: ${formatFullTimestamp(effectiveCreated)}`,
    edited: false,
  };
}

export interface ItemTimestampTagProps {
  itemMap: Y.Map<unknown>;
  variant?: "footer" | "floating";
}

// Sengaja tidak dibungkus React.memo karena itemMap adalah referensi Y.Map yang bermutasi in-place.
export function ItemTimestampTag({ itemMap, variant = "footer" }: ItemTimestampTagProps) {
  const createdAt = Number(itemMap.get("createdAt") ?? 0);
  const updatedAt = Number(itemMap.get("updatedAt") ?? 0);
  const display = buildItemTimestampDisplay(createdAt, updatedAt);
  if (!display) return null;

  const className = [
    "sb-item-timestamp",
    variant === "floating" ? "is-floating" : "",
    display.edited ? "is-edited" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      className={className}
      title={display.tooltip}
      aria-label={display.tooltip.replace("\n", ", ")}
    >
      {display.label}
    </span>
  );
}
