import type { EdgePathType, EdgeShapePoint, HandleSide } from "../yjs/doc.js";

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

// Chaikin corner cutting: tiap sudut diganti dua titik 1/4 dan 3/4 di kedua
// sisinya. Loop tetap terjaga, sudut tajam berubah jadi lengkung membulat.
export function chaikinSmooth(points: FlowPoint[], passes = 2): FlowPoint[] {
  if (points.length < 3 || passes <= 0) return points.slice();
  let current = points;
  for (let pass = 0; pass < passes; pass += 1) {
    const next: FlowPoint[] = [current[0]];
    for (let i = 0; i < current.length - 1; i += 1) {
      const a = current[i];
      const b = current[i + 1];
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    next.push(current[current.length - 1]);
    current = next;
  }
  return current;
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

// Menyimpan jalur gambar relatif terhadap pangkal dalam satuan flow, termasuk
// titik ujung terakhir sebagai acuan arah dan panjang chord saat digambar.
// Bentuk jadi kaku terhadap skala: loop tetap membulat walau kartu digeser jauh.
export function chordShapeFromPoints(points: FlowPoint[], maxPoints = 36): EdgeShapePoint[] {
  if (points.length < 3) return [];
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len < 24) return [];

  // Sebar titik merata dulu agar loop tetap membulat di semua sisi.
  const evenly = resamplePath(points, Math.max(4, pathLength(points) / maxPoints));

  const out: EdgeShapePoint[] = [];
  for (const p of evenly) {
    const x = p.x - start.x;
    const y = p.y - start.y;
    // Hanya buang titik yang menempel persis di pangkal.
    if (Math.hypot(x, y) <= 2) continue;
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev[0] - x) < 0.5 && Math.abs(prev[1] - y) < 0.5) continue;
    out.push([round(x, 2), round(y, 2)]);
    if (out.length >= maxPoints) break;
  }

  // Titik ujung asli wajib jadi elemen terakhir sebagai acuan proyeksi.
  const last: EdgeShapePoint = [round(dx, 2), round(dy, 2)];
  const tail = out[out.length - 1];
  if (!tail || Math.abs(tail[0] - last[0]) > 0.5 || Math.abs(tail[1] - last[1]) > 0.5) {
    out.push(last);
  } else {
    out[out.length - 1] = last;
  }
  return out;
}

// Mengubah titik kontrol absolut (pangkal ke ujung) jadi bentuk chord-relative
// tanpa resampling, dipakai saat menyimpan titik kontrol ala Excalidraw.
export function shapeFromControlPoints(points: FlowPoint[]): EdgeShapePoint[] {
  if (points.length < 2) return [];
  const start = points[0];
  const end = points[points.length - 1];
  const out: EdgeShapePoint[] = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    out.push([round(points[i].x - start.x, 2), round(points[i].y - start.y, 2)]);
  }
  out.push([round(end.x - start.x, 2), round(end.y - start.y, 2)]);
  return out;
}

// Memproyeksikan bentuk tersimpan ke chord baru (posisi pangkal dan ujung terkini).
// Diputar mengikuti arah chord baru dengan skala seragam yang dibatasi, sehingga
// bentuk loop tidak melar liar saat jarak antar kartu berubah drastis.
export interface ShapeFrame {
  rotation: number;
  scale: number;
}

export function shapeFrame(
  source: FlowPoint,
  target: FlowPoint,
  shape: EdgeShapePoint[],
): ShapeFrame | null {
  if (shape.length < 2) return null;
  const end = shape[shape.length - 1];
  const drawnLen = Math.hypot(end[0], end[1]);
  if (drawnLen < 1) return null;
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const newLen = Math.hypot(dx, dy);
  if (newLen < 1) return null;
  return {
    rotation: Math.atan2(dy, dx) - Math.atan2(end[1], end[0]),
    scale: Math.min(1.8, Math.max(0.6, newLen / drawnLen)),
  };
}

export function projectChordShape(
  shape: EdgeShapePoint[],
  source: FlowPoint,
  target: FlowPoint,
): FlowPoint[] {
  const frame = shapeFrame(source, target, shape);
  if (!frame || shape.length < 2) return [];
  const cos = Math.cos(frame.rotation);
  const sin = Math.sin(frame.rotation);
  return shape.slice(0, -1).map(([x, y]) => {
    const sx = x * frame.scale;
    const sy = y * frame.scale;
    return {
      x: source.x + sx * cos - sy * sin,
      y: source.y + sx * sin + sy * cos,
    };
  });
}

// Kebalikan proyeksi: titik tampilan dikembalikan ke koordinat bentuk tersimpan,
// dipakai saat user menyeret titik panah.
export function unprojectShapePoint(
  point: FlowPoint,
  source: FlowPoint,
  target: FlowPoint,
  shape: EdgeShapePoint[],
): EdgeShapePoint | null {
  const frame = shapeFrame(source, target, shape);
  if (!frame) return null;
  const dx = point.x - source.x;
  const dy = point.y - source.y;
  const cos = Math.cos(-frame.rotation);
  const sin = Math.sin(-frame.rotation);
  return [
    round((dx * cos - dy * sin) / frame.scale, 2),
    round((dx * sin + dy * cos) / frame.scale, 2),
  ];
}

function controlOffset(distance: number, curvature: number): number {
  return distance >= 0 ? 0.5 * distance : curvature * 25 * Math.sqrt(-distance);
}

function bezierControlPoint(
  side: HandleSide,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curvature: number,
): FlowPoint {
  switch (side) {
    case "left":
      return { x: x1 - controlOffset(x1 - x2, curvature), y: y1 };
    case "right":
      return { x: x1 + controlOffset(x2 - x1, curvature), y: y1 };
    case "top":
      return { x: x1, y: y1 - controlOffset(y1 - y2, curvature) };
    case "bottom":
      return { x: x1, y: y1 + controlOffset(y2 - y1, curvature) };
  }
}

// Sampel kurva bezier bawaan kanvas, dipakai untuk memulai edit titik pada panah
// lama yang belum punya bentuk tersimpan.
export function sampleBezierPoints(
  source: FlowPoint,
  target: FlowPoint,
  sourceSide: HandleSide,
  targetSide: HandleSide,
  curvature = 0.32,
  count = 16,
): FlowPoint[] {
  const c1 = bezierControlPoint(sourceSide, source.x, source.y, target.x, target.y, curvature);
  const c2 = bezierControlPoint(targetSide, target.x, target.y, source.x, source.y, curvature);
  const points: FlowPoint[] = [];
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const mt = 1 - t;
    points.push({
      x: mt ** 3 * source.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t ** 3 * target.x,
      y: mt ** 3 * source.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t ** 3 * target.y,
    });
  }
  return points;
}

// Indeks segmen terdekat dari sebuah titik, untuk menyisipkan titik baru di jalur.
export function nearestSegmentIndex(points: FlowPoint[], point: FlowPoint): number {
  if (points.length < 2) return 0;
  let bestIndex = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length - 1; i += 1) {
    const dist = distanceToSegment(point, points[i], points[i + 1]);
    if (dist < bestDist) {
      bestDist = dist;
      bestIndex = i;
    }
  }
  return bestIndex;
}

// Buang titik yang tidak valid dari data Y.Map lama atau setengah jadi,
// supaya fungsi kurva tidak pernah membaca properti dari nilai kosong.
function sanitizePoints(points: FlowPoint[]): FlowPoint[] {
  return points.filter(
    (p): p is FlowPoint => Boolean(p) && Number.isFinite(p.x) && Number.isFinite(p.y),
  );
}

// Kurva halus melalui semua titik memakai konversi Catmull-Rom ke cubic bezier,
// rumus yang sama dengan curveToBezier milik Excalidraw (packages/math/src/curveToBezier.ts).
// Titik tetap dilewati persis, jadi bentuk hasil edit mengikuti titik kontrol user.
export function buildSmoothPath(points: FlowPoint[]): string {
  const safe = sanitizePoints(points);
  if (safe.length === 0) return "";
  const first = safe[0];
  if (safe.length === 1) return `M ${round(first.x)} ${round(first.y)}`;
  if (safe.length === 2) {
    const second = safe[1];
    return `M ${round(first.x)} ${round(first.y)} L ${round(second.x)} ${round(second.y)}`;
  }

  // Padding ujung ganda agar segmen pertama dan terakhir tetap mulus.
  const padded = [first, ...safe, safe[safe.length - 1]];
  let d = `M ${round(first.x)} ${round(first.y)}`;
  for (let i = 1; i + 2 < padded.length; i += 1) {
    const p0 = padded[i - 1];
    const p1 = padded[i];
    const p2 = padded[i + 1];
    const p3 = padded[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x + (p1.x - p3.x) / 6;
    const cp2y = p2.y + (p1.y - p3.y) / 6;
    d += ` C ${round(cp1x)},${round(cp1y)} ${round(cp2x)},${round(cp2y)} ${round(p2.x)},${round(p2.y)}`;
  }
  return d;
}

export function buildPolylinePath(points: FlowPoint[]): string {
  const safe = sanitizePoints(points);
  if (safe.length === 0) return "";
  let d = `M ${round(safe[0].x)} ${round(safe[0].y)}`;
  for (let i = 1; i < safe.length; i += 1) {
    d += ` L ${round(safe[i].x)} ${round(safe[i].y)}`;
  }
  return d;
}

// Mengubah polilin bebas menjadi tangga ortogonal: tiap pasangan titik diberi
// satu belokan horizontal-lalu-vertikal, dipakai untuk gaya jalur siku.
export function orthogonalizePoints(points: FlowPoint[]): FlowPoint[] {
  if (points.length < 2) return points.slice();
  const out: FlowPoint[] = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    const prev = out[out.length - 1];
    const next = points[i];
    if (Math.abs(prev.x - next.x) > 0.5 && Math.abs(prev.y - next.y) > 0.5) {
      out.push({ x: next.x, y: prev.y });
    }
    out.push(next);
  }
  return out;
}

function outwardVector(side: HandleSide): FlowPoint {
  switch (side) {
    case "top":
      return { x: 0, y: -1 };
    case "right":
      return { x: 1, y: 0 };
    case "bottom":
      return { x: 0, y: 1 };
    case "left":
      return { x: -1, y: 0 };
  }
}

const ELBOW_STUB = 24;

export interface ElbowObstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

function segmentHitsRect(a: FlowPoint, b: FlowPoint, rect: ElbowObstacle, margin = 4): boolean {
  const minX = Math.min(a.x, b.x) - margin;
  const maxX = Math.max(a.x, b.x) + margin;
  const minY = Math.min(a.y, b.y) - margin;
  const maxY = Math.max(a.y, b.y) + margin;
  return (
    maxX > rect.x &&
    minX < rect.x + rect.width &&
    maxY > rect.y &&
    minY < rect.y + rect.height
  );
}

function pushDistinct(points: FlowPoint[], point: FlowPoint): void {
  const last = points[points.length - 1];
  if (last && Math.abs(last.x - point.x) < 0.5 && Math.abs(last.y - point.y) < 0.5) return;
  points.push(point);
}

function dedupeRoute(points: FlowPoint[]): FlowPoint[] {
  const deduped: FlowPoint[] = [];
  for (const point of points) pushDistinct(deduped, point);
  if (deduped.length < 3) return deduped;
  // Buang titik kolinear agar tidak ada segmen mikro bolak-balik.
  const out: FlowPoint[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i += 1) {
    const prev = out[out.length - 1];
    const curr = deduped[i];
    const next = deduped[i + 1];
    const cross = (curr.x - prev.x) * (next.y - curr.y) - (curr.y - prev.y) * (next.x - curr.x);
    if (Math.abs(cross) < 0.5) continue;
    out.push(curr);
  }
  out.push(deduped[deduped.length - 1]);
  return out;
}

// Rute siku ortogonal dengan stub keluar-masuk kartu. Beberapa koridor kandidat
// (garis tengah plus tepi setiap kartu) dinilai: utamakan rute yang tidak
// menembus kartu lain, lalu yang paling pendek dan paling sedikit belokan.
export function buildElbowPoints(
  source: FlowPoint,
  target: FlowPoint,
  sourceSide: HandleSide,
  targetSide: HandleSide,
  obstacles: ElbowObstacle[] = [],
): FlowPoint[] {
  const sourceDir = outwardVector(sourceSide);
  const targetDir = outwardVector(targetSide);
  const sourceStub = {
    x: source.x + sourceDir.x * ELBOW_STUB,
    y: source.y + sourceDir.y * ELBOW_STUB,
  };
  const targetStub = {
    x: target.x + targetDir.x * ELBOW_STUB,
    y: target.y + targetDir.y * ELBOW_STUB,
  };

  const midXs = [(sourceStub.x + targetStub.x) / 2];
  const midYs = [(sourceStub.y + targetStub.y) / 2];
  for (const obstacle of obstacles) {
    midXs.push(obstacle.x - 16, obstacle.x + obstacle.width + 16);
    midYs.push(obstacle.y - 16, obstacle.y + obstacle.height + 16);
  }

  const candidates: FlowPoint[][] = [];
  for (const midX of midXs) {
    candidates.push([
      source,
      sourceStub,
      { x: midX, y: sourceStub.y },
      { x: midX, y: targetStub.y },
      targetStub,
      target,
    ]);
  }
  for (const midY of midYs) {
    candidates.push([
      source,
      sourceStub,
      { x: sourceStub.x, y: midY },
      { x: targetStub.x, y: midY },
      targetStub,
      target,
    ]);
  }

  let best = dedupeRoute(candidates[0]);
  let bestScore = Infinity;
  for (const candidate of candidates) {
    const route = dedupeRoute(candidate);
    let hits = 0;
    let length = 0;
    for (let i = 1; i < route.length; i += 1) {
      length += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
      for (const obstacle of obstacles) {
        if (segmentHitsRect(route[i - 1], route[i], obstacle)) hits += 1;
      }
    }
    const bends = Math.max(0, route.length - 2);
    const score = hits * 1000 + length + bends * 8;
    if (score < bestScore) {
      bestScore = score;
      best = route;
    }
  }
  return best;
}

export function polylineMidpoint(points: FlowPoint[]): FlowPoint {
  const safe = sanitizePoints(points);
  if (safe.length === 0) return { x: 0, y: 0 };
  if (safe.length === 1) return safe[0];
  let total = 0;
  const lengths: number[] = [];
  for (let i = 0; i < safe.length - 1; i += 1) {
    const len = Math.hypot(safe[i + 1].x - safe[i].x, safe[i + 1].y - safe[i].y);
    lengths.push(len);
    total += len;
  }
  let remaining = total / 2;
  for (let i = 0; i < lengths.length; i += 1) {
    if (remaining <= lengths[i]) {
      const t = lengths[i] === 0 ? 0 : remaining / lengths[i];
      return {
        x: safe[i].x + (safe[i + 1].x - safe[i].x) * t,
        y: safe[i].y + (safe[i + 1].y - safe[i].y) * t,
      };
    }
    remaining -= lengths[i];
  }
  return safe[safe.length - 1];
}

export interface RenderedArrowPath {
  path: string;
  mid: FlowPoint;
  points: FlowPoint[];
  endAngle: number;
}

// Jalur akhir panah: pangkal asli, bentuk gambar yang diproyeksikan, ujung asli.
// Jenis jalur menentukan apakah bentuk digambar mulus, patah tegas, atau dirutekan siku.
export function buildArrowRenderPath(
  source: FlowPoint,
  target: FlowPoint,
  shape?: EdgeShapePoint[] | null,
  pathType: EdgePathType = "round",
  sourceSide: HandleSide = "right",
  targetSide: HandleSide = "left",
  obstacles: ElbowObstacle[] = [],
): RenderedArrowPath {
  const interior = shape && shape.length > 0 ? projectChordShape(shape, source, target) : [];
  const points =
    pathType === "elbow"
      ? buildElbowPoints(source, target, sourceSide, targetSide, obstacles)
      : [source, ...interior, target];
  const last = points[points.length - 1];
  const beforeLast = points[points.length - 2] ?? source;
  return {
    path: pathType === "round" ? buildSmoothPath(points) : buildPolylinePath(points),
    mid: polylineMidpoint(points),
    points,
    endAngle: Math.atan2(last.y - beforeLast.y, last.x - beforeLast.x),
  };
}

// Deteksi gambar yang sebenarnya lurus: simpangan seluruh titik dari chord
// di bawah toleransi, supaya jitter tangan tidak jadi lekukan kecil.
export function isNearlyStraight(points: FlowPoint[], tolerance = 6): boolean {
  if (points.length <= 2) return true;
  const start = points[0];
  const end = points[points.length - 1];
  if (Math.hypot(end.x - start.x, end.y - start.y) < 1) return false;
  for (const point of points) {
    if (distanceToSegment(point, start, end) > tolerance) return false;
  }
  return true;
}

export type ArrowHeadKind = "closed" | "open" | "none";

// Kepala panah digambar sendiri agar tipe mata panah bisa diubah per panah.
export function buildArrowHeadPath(
  tip: FlowPoint,
  angle: number,
  kind: ArrowHeadKind = "closed",
  size = 11,
  half = 5.5,
): string {
  if (kind === "none") return "";
  const backX = tip.x - Math.cos(angle) * size;
  const backY = tip.y - Math.sin(angle) * size;
  const perpX = -Math.sin(angle) * half;
  const perpY = Math.cos(angle) * half;
  if (kind === "open") {
    return `M ${backX + perpX} ${backY + perpY} L ${tip.x} ${tip.y} L ${backX - perpX} ${backY - perpY}`;
  }
  return `M ${backX + perpX} ${backY + perpY} L ${tip.x} ${tip.y} L ${backX - perpX} ${backY - perpY} Z`;
}

// Titik tengah sisi kartu, dipakai untuk menentukan sisi snap.
// Titik tengah sisi kartu, dipakai sebagai anchor panah dari handle.
export function sideAnchor(rect: NodeRect, side: HandleSide): FlowPoint {
  switch (side) {
    case "top":
      return { x: rect.x + rect.width / 2, y: rect.y };
    case "right":
      return { x: rect.x + rect.width, y: rect.y + rect.height / 2 };
    case "bottom":
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height };
    case "left":
      return { x: rect.x, y: rect.y + rect.height / 2 };
  }
}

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
