// Perhitungan smart guides saat menyeret item: bandingkan tepi dan titik tengah
// kartu yang digeser dengan kartu lain, lalu kembalikan offset snap terkecil
// beserta garis bantu untuk digambar di kanvas.

export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AlignmentGuide {
  axis: "x" | "y";
  position: number;
  start: number;
  end: number;
}

export interface AlignmentSnap {
  dx: number;
  dy: number;
  guides: AlignmentGuide[];
}

export const ALIGNMENT_SNAP_THRESHOLD = 6;

function bestMatch(
  candidates: number[],
  targets: number[],
  threshold: number,
): { delta: number; target: number } | null {
  let best: { delta: number; target: number } | null = null;
  for (const candidate of candidates) {
    for (const target of targets) {
      const delta = target - candidate;
      if (Math.abs(delta) > threshold) continue;
      if (!best || Math.abs(delta) < Math.abs(best.delta)) {
        best = { delta, target };
      }
    }
  }
  return best;
}

export function computeAlignmentSnap(
  dragged: RectLike,
  others: RectLike[],
  threshold = ALIGNMENT_SNAP_THRESHOLD,
): AlignmentSnap {
  const xCandidates = [dragged.x, dragged.x + dragged.width / 2, dragged.x + dragged.width];
  const yCandidates = [dragged.y, dragged.y + dragged.height / 2, dragged.y + dragged.height];

  let bestX: { delta: number; target: number; other: RectLike } | null = null;
  let bestY: { delta: number; target: number; other: RectLike } | null = null;

  for (const other of others) {
    const xMatch = bestMatch(
      xCandidates,
      [other.x, other.x + other.width / 2, other.x + other.width],
      threshold,
    );
    if (xMatch && (!bestX || Math.abs(xMatch.delta) < Math.abs(bestX.delta))) {
      bestX = { ...xMatch, other };
    }
    const yMatch = bestMatch(
      yCandidates,
      [other.y, other.y + other.height / 2, other.y + other.height],
      threshold,
    );
    if (yMatch && (!bestY || Math.abs(yMatch.delta) < Math.abs(bestY.delta))) {
      bestY = { ...yMatch, other };
    }
  }

  const guides: AlignmentGuide[] = [];
  if (bestX) {
    guides.push({
      axis: "x",
      position: bestX.target,
      start: Math.min(dragged.y, bestX.other.y),
      end: Math.max(dragged.y + dragged.height, bestX.other.y + bestX.other.height),
    });
  }
  if (bestY) {
    guides.push({
      axis: "y",
      position: bestY.target,
      start: Math.min(dragged.x, bestY.other.x),
      end: Math.max(dragged.x + dragged.width, bestY.other.x + bestY.other.width),
    });
  }

  return { dx: bestX?.delta ?? 0, dy: bestY?.delta ?? 0, guides };
}
