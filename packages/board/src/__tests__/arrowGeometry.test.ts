import { describe, expect, it } from "vitest";
import {
  buildArrowRenderPath,
  buildSmoothPath,
  chordShapeFromPoints,
  findSnapTarget,
  pathLength,
  polylineMidpoint,
  projectChordShape,
  resamplePath,
  simplifyPath,
  trimPathBetweenRects,
} from "../edges/arrowGeometry.js";

describe("Geometri panah gambar tangan", () => {
  it("menyederhanakan jalur yang hampir lurus", () => {
    const raw = [
      { x: 0, y: 0 },
      { x: 10, y: 1 },
      { x: 20, y: -1 },
      { x: 30, y: 0.5 },
      { x: 40, y: 0 },
    ];
    const simplified = simplifyPath(raw, 4);
    expect(simplified).toEqual([
      { x: 0, y: 0 },
      { x: 40, y: 0 },
    ]);
  });

  it("mempertahankan titik belok yang signifikan", () => {
    const raw = [
      { x: 0, y: 0 },
      { x: 20, y: 40 },
      { x: 40, y: 0 },
    ];
    expect(simplifyPath(raw, 4)).toHaveLength(3);
  });

  it("menyimpan bentuk relatif chord lalu memproyeksikannya ke chord baru", () => {
    const drawn = [
      { x: 0, y: 0 },
      { x: 50, y: -30 },
      { x: 100, y: 0 },
    ];
    const shape = chordShapeFromPoints(drawn);
    expect(shape.length).toBeGreaterThan(1);
    // Titik terdalam ada di tengah chord dengan simpangan mendekati -0.3.
    const deepestIndex = shape.reduce(
      (bestIndex, p, index) => (Math.abs(p[1]) > Math.abs(shape[bestIndex][1]) ? index : bestIndex),
      0,
    );
    const deepest = shape[deepestIndex];
    expect(deepest[0]).toBeCloseTo(0.5, 1);
    expect(deepest[1]).toBeGreaterThan(-0.31);
    expect(deepest[1]).toBeLessThan(-0.27);

    // Chord baru dua kali lebih panjang: bentuk ikut berskala proporsional.
    const projected = projectChordShape(shape, { x: 0, y: 0 }, { x: 200, y: 0 });
    expect(projected[deepestIndex].x).toBeCloseTo(shape[deepestIndex][0] * 200, 5);
    expect(projected[deepestIndex].y).toBeCloseTo(shape[deepestIndex][1] * 200, 5);
  });

  it("mempertahankan bentuk loop yang berbalik arah", () => {
    const drawn = [
      { x: 0, y: 0 },
      { x: 60, y: -10 },
      { x: 40, y: 20 },
      { x: 140, y: -8 },
      { x: 120, y: 0 },
    ];
    const shape = chordShapeFromPoints(drawn);
    const us = shape.map(([u]) => u);
    // Ada titik yang mundur (u menurun) dan titik yang melewati ujung (u > 1).
    expect(us.some((u, i) => i > 0 && u < us[i - 1])).toBe(true);
    expect(us.some((u) => u > 1)).toBe(true);
  });

  it("menemukan kartu terdekat dalam radius snap", () => {
    const rects = [
      { id: "a", x: 0, y: 0, width: 100, height: 100 },
      { id: "b", x: 300, y: 0, width: 100, height: 100 },
    ];
    expect(findSnapTarget(rects, { x: 310, y: 50 }, 28)?.nodeId).toBe("b");
    expect(findSnapTarget(rects, { x: 150, y: 50 }, 28)).toBeNull();
    // Titik di dalam kartu selalu menempel walau radius nol.
    expect(findSnapTarget(rects, { x: 50, y: 50 }, 0)?.nodeId).toBe("a");
  });

  it("memangkas jalur yang masih berada di dalam kartu asal dan tujuan", () => {
    const startRect = { id: "a", x: 0, y: 0, width: 100, height: 100 };
    const endRect = { id: "b", x: 300, y: 0, width: 100, height: 100 };
    const raw = [
      { x: 50, y: 50 },
      { x: 120, y: 50 },
      { x: 250, y: 60 },
      { x: 320, y: 40 },
    ];
    const trimmed = trimPathBetweenRects(raw, startRect, endRect);
    expect(trimmed[0]).toEqual({ x: 120, y: 50 });
    expect(trimmed[trimmed.length - 1]).toEqual({ x: 250, y: 60 });
  });

  it("menyebar titik merata mengikuti panjang lintasan", () => {
    const sampled = resamplePath(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      10,
    );
    expect(sampled).toHaveLength(11);
    expect(sampled[0]).toEqual({ x: 0, y: 0 });
    expect(sampled[sampled.length - 1]).toEqual({ x: 100, y: 0 });
    expect(sampled[5].x).toBeCloseTo(50, 5);
  });

  it("menjaga bentuk loop tetap membulat dengan titik yang cukup", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 80, y: -40 },
      { x: 140, y: 0 },
      { x: 80, y: 40 },
      { x: 0, y: 20 },
      { x: -40, y: 0 },
      { x: 40, y: -10 },
      { x: 160, y: 0 },
    ];
    const shape = chordShapeFromPoints(points);
    expect(shape.length).toBeGreaterThan(12);
    const vs = shape.map(([, v]) => v);
    expect(Math.max(...vs)).toBeGreaterThan(0.1);
    expect(Math.min(...vs)).toBeLessThan(-0.1);
  });

  it("menghitung panjang jalur dan titik tengah polilin", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      { x: 3, y: 14 },
    ];
    expect(pathLength(points)).toBeCloseTo(15);
    const mid = polylineMidpoint(points);
    expect(mid.x).toBeCloseTo(3);
    // Separuh dari total 15: 5 di segmen pertama, 2.5 di segmen kedua.
    expect(mid.y).toBeCloseTo(6.5);
  });

  it("membangun jalur mulus yang dimulai dan diakhiri di anchor", () => {
    const source = { x: 0, y: 0 };
    const target = { x: 100, y: 0 };
    const shape: [number, number][] = [[0.5, -0.2]];
    const { path, mid } = buildArrowRenderPath(source, target, shape);

    expect(path.startsWith("M 0 0")).toBe(true);
    expect(path.endsWith("L 100 0")).toBe(true);
    expect(mid.x).toBeGreaterThan(0);
    expect(mid.x).toBeLessThanOrEqual(100);
  });

  it("menghasilkan garis lurus untuk panah tanpa bentuk", () => {
    const { path } = buildArrowRenderPath({ x: 10, y: 20 }, { x: 110, y: 20 }, []);
    expect(path).toBe("M 10 20 L 110 20");
  });

  it("tetap aman untuk jalur satu titik", () => {
    expect(buildSmoothPath([{ x: 5, y: 6 }])).toBe("M 5 6");
  });
});
