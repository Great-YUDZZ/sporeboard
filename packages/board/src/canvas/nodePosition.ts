import type { Node } from "@xyflow/react";

// Posisi absolut node, menjumlahkan posisi parent frame (child menyimpan posisi relatif).
export function absoluteNodePosition(
  node: Pick<Node, "position" | "parentId">,
  byId: ReadonlyMap<string, Pick<Node, "position" | "parentId">>,
): { x: number; y: number } {
  let x = node.position.x;
  let y = node.position.y;
  let parentId = node.parentId;
  while (parentId) {
    const parent = byId.get(parentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    parentId = parent.parentId;
  }
  return { x, y };
}

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Titik potong sinar dari pusat kotak menuju titik lain dengan tepi kotak.
// Hasilnya menentukan sisi mana yang dipakai garis: bawah kalau arahnya ke bawah,
// kanan kalau ke kanan, dan seterusnya.
export function boxEdgePoint(box: BoxRect, toward: { x: number; y: number }): { x: number; y: number } {
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const dx = toward.x - centerX;
  const dy = toward.y - centerY;
  if (dx === 0 && dy === 0) return { x: centerX, y: centerY };

  const scaleX = dx !== 0 ? box.width / 2 / Math.abs(dx) : Number.POSITIVE_INFINITY;
  const scaleY = dy !== 0 ? box.height / 2 / Math.abs(dy) : Number.POSITIVE_INFINITY;
  const t = Math.min(scaleX, scaleY);
  return { x: centerX + dx * t, y: centerY + dy * t };
}
