import type { EdgeShapePoint, HandleSide } from "../yjs/doc.js";

// Geometri panah gambar tangan: menyederhanakan jalur mentah, menyimpan bentuk
// relatif terhadap garis chord (pangkal ke ujung), lalu memproyeksikannya kembali
// ke posisi kartu terkini. Hasilnya panah mengikuti bentuk gambar user tetapi
// tetap menempel rapi walau kartu dipindah atau diubah ukurannya.

export interface FlowPoint {
  x: number;
  y: number;
}

export interface NodeRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function distanceToSegment(p: FlowPoint, a: FlowPoint, b: FlowPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

// Douglas-Peucker: membuang titik yang hampir segaris agar panah tidak beriak.
export function simplifyPath(points: FlowPoint[], epsilon = 4): FlowPoint[] {
  if (points.length <= 2) return points.slice();
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack: Array<[number, number]> = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxDist = -1;
    let maxIndex = -1;
    for (let i = start + 1; i < end; i += 1) {
      const dist = distanceToSegment(points[i], points[start], points[end]);
      if (dist > maxDist) {
        maxDist = dist;
        maxIndex = i;
      }
    }
    if (maxDist > epsilon && maxIndex > -1) {
      keep[maxIndex] = true;
      stack.push([start, maxIndex], [maxIndex, end]);
    }
  }

  return points.filter((_, index) => keep[index]);
}

// Menyebar titik secara merata mengikuti panjang lintasan. Titik yang tidak
// merata membuat kurva gepeng di satu sisi dan tajam di sisi lain.
export function resamplePath(points: FlowPoint[], spacing = 10): FlowPoint[] {
  if (points.length < 2) return points;
  const total = pathLength(points);
  if (total <= 0) return [points[0]];
  const step = Math.max(1, spacing);
  const count = Math.max(2, Math.round(total / step) + 1);
  const exactStep = total / (count - 1);

  const out: FlowPoint[] = [points[0]];
  let walked = 0;
  let segmentIndex = 0;
  let segmentStart = points[0];
  let segmentEnd = points[1];
  let segmentLength = Math.hypot(segmentEnd.x - segmentStart.x, segmentEnd.y - segmentStart.y);

  for (let target = exactStep; target < total && out.length < count - 1; target += exactStep) {
    while (walked + segmentLength < target && segmentIndex < points.length - 2) {
      walked += segmentLength;
      segmentIndex += 1;
      segmentStart = points[segmentIndex];
      segmentEnd = points[segmentIndex + 1];
      segmentLength = Math.hypot(segmentEnd.x - segmentStart.x, segmentEnd.y - segmentStart.y);
    }
    const t = segmentLength === 0 ? 0 : (target - walked) / segmentLength;
    out.push({
      x: segmentStart.x + (segmentEnd.x - segmentStart.x) * t,
      y: segmentStart.y + (segmentEnd.y - segmentStart.y) * t,
    });
  }

  out.push(points[points.length - 1]);
  return out;
}

// Menyimpan titik tengah jalur relatif chord: u sepanjang panah, v tegak lurus
// ternormalisasi panjang chord. Lingkaran dan lengkungan balik tetap disimpan
// apa adanya supaya bentuk gambar user tidak hilang.
export function chordShapeFromPoints(points: FlowPoint[], maxPoints = 36): EdgeShapePoint[] {
  if (points.length < 3) return [];
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len < 24) return [];
  const ux = dx / len;
  const uy = dy / len;

  // Sebar titik merata dulu agar loop tetap membulat di semua sisi.
  const evenly = resamplePath(points, Math.max(4, pathLength(points) / maxPoints));

  const out: EdgeShapePoint[] = [];
  for (const p of evenly) {
    const relX = p.x - start.x;
    const relY = p.y - start.y;
    const u = (relX * ux + relY * uy) / len;
    const v = (relX * -uy + relY * ux) / len;
    // Hanya buang titik yang menempel persis di anchor pangkal/ujung.
    const nearAnchor =
      Math.abs(v) <= 0.02 && (Math.abs(u) <= 0.02 || Math.abs(u - 1) <= 0.02);
    if (nearAnchor) continue;
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev[0] - u) < 1e-3 && Math.abs(prev[1] - v) < 1e-3) continue;
    out.push([round(u, 4), round(v, 4)]);
    if (out.length >= maxPoints) break;
  }

  return out;
}

// Memproyeksikan bentuk tersimpan ke chord baru (posisi pangkal dan ujung terkini).
export function projectChordShape(
  shape: EdgeShapePoint[],
  source: FlowPoint,
  target: FlowPoint,
): FlowPoint[] {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const len = Math.hypot(dx, dy);
  if (len < 1 || shape.length === 0) return [];
  const ux = dx / len;
  const uy = dy / len;
  return shape.map(([u, v]) => ({
    x: source.x + ux * u * len - uy * v * len,
    y: source.y + uy * u * len + ux * v * len,
  }));
}

// Satu lintasan penghalus bobot 1-2-1 dengan ujung tetap di place.
function softenPoints(points: FlowPoint[]): FlowPoint[] {
  if (points.length <= 2) return points;
  return points.map((p, index) => {
    if (index === 0 || index === points.length - 1) return p;
    const prev = points[index - 1];
    const next = points[index + 1];
    return {
      x: (prev.x + 2 * p.x + next.x) / 4,
      y: (prev.y + 2 * p.y + next.y) / 4,
    };
  });
}

// Kurva halus lewat titik tengah antar vertex (quadratic bezier). Metode ini
// tidak pernah overshoot seperti Catmull-Rom, jadi loop tetap mengikuti bentuk
// asli tanpa lonjakan aneh di sudut tajam.
export function buildSmoothPath(points: FlowPoint[]): string {
  if (points.length === 0) return "";
  const softened = softenPoints(points);
  const first = softened[0];
  if (softened.length === 1) return `M ${round(first.x)} ${round(first.y)}`;
  if (softened.length === 2) {
    const second = softened[1];
    return `M ${round(first.x)} ${round(first.y)} L ${round(second.x)} ${round(second.y)}`;
  }

  let d = `M ${round(first.x)} ${round(first.y)}`;
  for (let i = 1; i < softened.length - 1; i += 1) {
    const p = softened[i];
    const next = softened[i + 1];
    d += ` Q ${round(p.x)},${round(p.y)} ${round((p.x + next.x) / 2)},${round((p.y + next.y) / 2)}`;
  }
  const last = softened[softened.length - 1];
  d += ` L ${round(last.x)} ${round(last.y)}`;
  return d;
}

export function polylineMidpoint(points: FlowPoint[]): FlowPoint {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];
  let total = 0;
  const lengths: number[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    lengths.push(len);
    total += len;
  }
  let remaining = total / 2;
  for (let i = 0; i < lengths.length; i += 1) {
    if (remaining <= lengths[i]) {
      const t = lengths[i] === 0 ? 0 : remaining / lengths[i];
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * t,
        y: points[i].y + (points[i + 1].y - points[i].y) * t,
      };
    }
    remaining -= lengths[i];
  }
  return points[points.length - 1];
}

export interface RenderedArrowPath {
  path: string;
  mid: FlowPoint;
}

// Jalur akhir panah: pangkal asli, bentuk gambar yang diproyeksikan, ujung asli.
export function buildArrowRenderPath(
  source: FlowPoint,
  target: FlowPoint,
  shape?: EdgeShapePoint[] | null,
): RenderedArrowPath {
  const interior = shape && shape.length > 0 ? projectChordShape(shape, source, target) : [];
  const points = [source, ...interior, target];
  return { path: buildSmoothPath(points), mid: polylineMidpoint(points) };
}

// Titik tengah sisi kartu, dipakai untuk menentukan sisi snap.
export function nearestSide(rect: NodeRect, point: FlowPoint): HandleSide {
  const corners: Record<HandleSide, [FlowPoint, FlowPoint]> = {
    top: [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.width, y: rect.y },
    ],
    right: [
      { x: rect.x + rect.width, y: rect.y },
      { x: rect.x + rect.width, y: rect.y + rect.height },
    ],
    bottom: [
      { x: rect.x, y: rect.y + rect.height },
      { x: rect.x + rect.width, y: rect.y + rect.height },
    ],
    left: [
      { x: rect.x, y: rect.y },
      { x: rect.x, y: rect.y + rect.height },
    ],
  };
  const sides: HandleSide[] = ["top", "right", "bottom", "left"];
  let best: HandleSide = "right";
  let bestDist = Infinity;
  for (const side of sides) {
    const [a, b] = corners[side];
    const dist = distanceToSegment(point, a, b);
    if (dist < bestDist) {
      bestDist = dist;
      best = side;
    }
  }
  return best;
}

export interface SnapTarget {
  nodeId: string;
  side: HandleSide;
}

// Mencari kartu terdekat dari sebuah titik; radius dihitung dari tepi kartu.
export function findSnapTarget(
  rects: NodeRect[],
  point: FlowPoint,
  radius = 28,
  excludeNodeId?: string,
): SnapTarget | null {
  let best: SnapTarget | null = null;
  let bestDist = Infinity;
  for (const rect of rects) {
    if (excludeNodeId && rect.id === excludeNodeId) continue;
    const dx = Math.max(rect.x - point.x, 0, point.x - (rect.x + rect.width));
    const dy = Math.max(rect.y - point.y, 0, point.y - (rect.y + rect.height));
    const dist = Math.hypot(dx, dy);
    if (dist <= radius && dist < bestDist) {
      bestDist = dist;
      best = { nodeId: rect.id, side: nearestSide(rect, point) };
    }
  }
  return best;
}

function isInsideRect(p: FlowPoint, rect: NodeRect, pad: number): boolean {
  return (
    p.x >= rect.x - pad &&
    p.x <= rect.x + rect.width + pad &&
    p.y >= rect.y - pad &&
    p.y <= rect.y + rect.height + pad
  );
}

// Memangkas bagian jalur yang masih berada di dalam kartu asal/tujuan, supaya
// panah tidak berangkat dari sisi kartu lalu balik menembus kartunya sendiri.
export function trimPathBetweenRects(
  points: FlowPoint[],
  startRect: NodeRect,
  endRect: NodeRect,
): FlowPoint[] {
  if (points.length < 2) return points;
  let start = 0;
  while (start < points.length - 1 && isInsideRect(points[start], startRect, 2)) start += 1;
  let end = points.length - 1;
  while (end > start && isInsideRect(points[end], endRect, 2)) end -= 1;
  if (end - start < 1) return points;
  return points.slice(start, end + 1);
}

export function pathLength(points: FlowPoint[]): number {  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}
