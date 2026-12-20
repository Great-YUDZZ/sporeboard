// Helper penempatan label bentuk: cari titik yang benar-benar berada di dalam
// area bentuk, bukan sekadar titik tengah bounding box.

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

// Uji titik di dalam poligon dengan ray casting (aturan ganjil-genap).
export function pointInPolygon(polygon: Point[], point: Point): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersects =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi || Number.EPSILON) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

// Titik berat poligon (centroid area), bukan rata-rata titik.
export function polygonCentroid(polygon: Point[]): Point {
  if (polygon.length === 0) return { x: 0, y: 0 };
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const cross = polygon[j].x * polygon[i].y - polygon[i].x * polygon[j].y;
    area += cross;
    cx += (polygon[j].x + polygon[i].x) * cross;
    cy += (polygon[j].y + polygon[i].y) * cross;
  }
  if (Math.abs(area) < 1e-6) {
    const sum = polygon.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
    return { x: sum.x / polygon.length, y: sum.y / polygon.length };
  }
  return { x: cx / (3 * area), y: cy / (3 * area) };
}

const GRID_STEPS = 20;

// Pilih titik label: utamakan titik yang diminta (mis. posisi teks stencil),
// lalu centroid, lalu tengah bbox, asalkan di dalam bentuk. Jika semuanya di
// luar, cari titik di dalam dengan jarak terjauh ke tepi lewat grid.
export function pickLabelAnchor(
  polygon: Point[],
  bounds: Bounds,
  preferred?: Point,
): Point {
  const candidates: Point[] = [];
  if (preferred) candidates.push(preferred);
  if (polygon.length >= 3) {
    candidates.push(polygonCentroid(polygon));
    for (const candidate of candidates) {
      if (pointInPolygon(polygon, candidate)) return candidate;
    }
  }
  candidates.push({
    x: (bounds.minX + bounds.maxX) / 2,
    y: (bounds.minY + bounds.maxY) / 2,
  });
  for (const candidate of candidates) {
    if (polygon.length < 3 || pointInPolygon(polygon, candidate)) return candidate;
  }

  let best: Point | null = null;
  let bestDistance = -1;
  for (let gx = 1; gx < GRID_STEPS; gx += 1) {
    for (let gy = 1; gy < GRID_STEPS; gy += 1) {
      const point = {
        x: bounds.minX + ((bounds.maxX - bounds.minX) * gx) / GRID_STEPS,
        y: bounds.minY + ((bounds.maxY - bounds.minY) * gy) / GRID_STEPS,
      };
      if (!pointInPolygon(polygon, point)) continue;
      let nearest = Infinity;
      for (const vertex of polygon) {
        const distance = (vertex.x - point.x) ** 2 + (vertex.y - point.y) ** 2;
        if (distance < nearest) nearest = distance;
      }
      if (nearest > bestDistance) {
        bestDistance = nearest;
        best = point;
      }
    }
  }
  return best ?? { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 };
}
