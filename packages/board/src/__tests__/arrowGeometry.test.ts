import { describe, expect, it } from "vitest";
import {
  buildArrowRenderPath,
  buildElbowPoints,
  buildSmoothPath,
  chaikinSmooth,
  chordShapeFromPoints,
  findSnapTarget,
  isNearlyStraight,
  nearestSegmentIndex,
  pathLength,
  polylineMidpoint,
  orthogonalizePoints,
  projectChordShape,
  resamplePath,
  sampleBezierPoints,
  shapeFromControlPoints,
  simplifyPath,
  trimPathBetweenRects,
  unprojectShapePoint,
  type FlowPoint,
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

  it("menyimpan bentuk relatif pangkal lalu memproyeksikannya ke chord baru", () => {
    const drawn = [
      { x: 0, y: 0 },
      { x: 50, y: -30 },
      { x: 100, y: 0 },
    ];
    const shape = chordShapeFromPoints(drawn);
    expect(shape.length).toBeGreaterThan(1);
    // Elemen terakhir adalah titik ujung asli sebagai acuan arah chord.
    expect(shape[shape.length - 1]).toEqual([100, 0]);

    // Titik terdalam (selain ujung) ada di tengah dengan simpangan mendekati -30.
    const interior = shape.slice(0, -1);
    const deepest = interior.reduce((best, p) => (Math.abs(p[1]) > Math.abs(best[1]) ? p : best), interior[0]);
    expect(deepest[0]).toBeGreaterThan(35);
    expect(deepest[0]).toBeLessThan(65);
    expect(deepest[1]).toBeGreaterThan(-31);
    expect(deepest[1]).toBeLessThan(-27);

    // Chord baru dua kali lebih panjang: skala seragam dibatasi 1.8, bukan 2.
    const projected = projectChordShape(shape, { x: 0, y: 0 }, { x: 200, y: 0 });
    const projectedDeepest = projected.reduce(
      (best, p) => (Math.abs(p.y) > Math.abs(best.y) ? p : best),
      projected[0],
    );
    expect(projectedDeepest.x).toBeCloseTo(deepest[0] * 1.8, 3);
    expect(projectedDeepest.y).toBeCloseTo(deepest[1] * 1.8, 3);
  });

  it("mempertahankan bentuk loop yang berbalik arah", () => {
    const drawn = [
      { x: 0, y: 0 },
      { x: 60, y: -10 },
      { x: -20, y: 20 },
      { x: 140, y: -8 },
      { x: 120, y: 0 },
    ];
    const shape = chordShapeFromPoints(drawn);
    const xs = shape.map(([x]) => x);
    // Ada titik yang mundur melewati pangkal dan titik yang melewati ujung.
    expect(xs.some((x) => x < 0)).toBe(true);
    expect(xs.some((x) => x > 120)).toBe(true);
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

  it("membulatkan sudut tajam dengan Chaikin tanpa menggeser ujung", () => {
    const corner = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    const smoothed = chaikinSmooth(corner, 2);
    expect(smoothed[0]).toEqual({ x: 0, y: 0 });
    expect(smoothed[smoothed.length - 1]).toEqual({ x: 100, y: 100 });
    expect(smoothed.length).toBeGreaterThan(corner.length);
    // Sudut maksimal antar segmen jauh di bawah 90 derajat asli.
    let maxTurn = 0;
    for (let i = 1; i < smoothed.length - 1; i += 1) {
      const a = smoothed[i - 1];
      const b = smoothed[i];
      const c = smoothed[i + 1];
      const angle1 = Math.atan2(b.y - a.y, b.x - a.x);
      const angle2 = Math.atan2(c.y - b.y, c.x - b.x);
      let diff = Math.abs(angle2 - angle1);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      maxTurn = Math.max(maxTurn, diff);
    }
    expect(maxTurn).toBeLessThan(Math.PI / 2);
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
    const ys = shape.map(([, y]) => y);
    expect(Math.max(...ys)).toBeGreaterThan(10);
    expect(Math.min(...ys)).toBeLessThan(-10);
  });

  it("mendeteksi gambar yang sebenarnya lurus", () => {
    expect(
      isNearlyStraight([
        { x: 0, y: 0 },
        { x: 100, y: 2 },
        { x: 200, y: -1 },
      ]),
    ).toBe(true);
    expect(
      isNearlyStraight([
        { x: 0, y: 0 },
        { x: 100, y: 40 },
        { x: 200, y: 0 },
      ]),
    ).toBe(false);
  });

  it("membuat rute siku yang seluruh segmennya ortogonal", () => {
    const points = buildElbowPoints({ x: 0, y: 0 }, { x: 200, y: 120 }, "right", "left");
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[points.length - 1]).toEqual({ x: 200, y: 120 });
    for (let i = 1; i < points.length; i += 1) {
      const sameX = Math.abs(points[i].x - points[i - 1].x) < 0.6;
      const sameY = Math.abs(points[i].y - points[i - 1].y) < 0.6;
      expect(sameX || sameY).toBe(true);
    }
  });

  it("merutekan siku menghindari kartu yang menghalangi", () => {
    const source = { x: 0, y: 100 };
    const target = { x: 400, y: 100 };
    const obstacle = { x: 150, y: 40, width: 100, height: 120 };
    const points = buildElbowPoints(source, target, "right", "left", [obstacle]);

    expect(points[0]).toEqual(source);
    expect(points[points.length - 1]).toEqual(target);
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      // ortogonal
      const sameX = Math.abs(a.x - b.x) < 0.6;
      const sameY = Math.abs(a.y - b.y) < 0.6;
      expect(sameX || sameY).toBe(true);
      // tidak menembus kartu penghalang
      const hit =
        Math.max(a.x, b.x) > obstacle.x &&
        Math.min(a.x, b.x) < obstacle.x + obstacle.width &&
        Math.max(a.y, b.y) > obstacle.y &&
        Math.min(a.y, b.y) < obstacle.y + obstacle.height;
      expect(hit).toBe(false);
    }
  });

  it("memilih render patah tegas, lengkung, dan siku sesuai jenis jalur", () => {
    const source = { x: 0, y: 0 };
    const target = { x: 200, y: 100 };
    const shape: [number, number][] = [
      [60, -20],
      [120, 10],
    ];

    const sharp = buildArrowRenderPath(source, target, shape, "sharp", "right", "left");
    expect(sharp.path).toContain("L");
    expect(sharp.path).not.toContain("Q");

    const round = buildArrowRenderPath(source, target, shape, "round");
    expect(round.path).toContain("C");

    const elbow = buildArrowRenderPath(source, target, shape, "elbow", "right", "left");
    expect(elbow.points[0]).toEqual(source);
    expect(elbow.points[elbow.points.length - 1]).toEqual(target);
  });

  it("mengubah polilin bebas menjadi tangga ortogonal", () => {
    const points = orthogonalizePoints([
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      { x: 100, y: 120 },
    ]);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[points.length - 1]).toEqual({ x: 100, y: 120 });
    for (let i = 1; i < points.length; i += 1) {
      const sameX = Math.abs(points[i].x - points[i - 1].x) < 0.6;
      const sameY = Math.abs(points[i].y - points[i - 1].y) < 0.6;
      expect(sameX || sameY).toBe(true);
    }
  });

  it("mengembalikan titik tampilan ke bentuk tersimpan (roundtrip)", () => {
    const shape: [number, number][] = [
      [10, -5],
      [20, 8],
      [30, -3],
      [40, 0],
    ];
    const source = { x: 100, y: 100 };
    const target = { x: 260, y: 140 };
    const projected = projectChordShape(shape, source, target);
    expect(projected).toHaveLength(shape.length - 1);
    projected.forEach((point, index) => {
      const back = unprojectShapePoint(point, source, target, shape);
      expect(back?.[0]).toBeCloseTo(shape[index][0], 1);
      expect(back?.[1]).toBeCloseTo(shape[index][1], 1);
    });
  });

  it("menemukan segmen terdekat untuk menyisipkan titik", () => {
    const line = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    expect(nearestSegmentIndex(line, { x: 50, y: 5 })).toBe(0);
    expect(nearestSegmentIndex(line, { x: 95, y: 60 })).toBe(1);
  });

  it("menyamakan sampel bezier dengan ujung panah", () => {
    const samples = sampleBezierPoints({ x: 0, y: 0 }, { x: 200, y: 80 }, "right", "left");
    expect(samples[0]).toEqual({ x: 0, y: 0 });
    expect(samples[samples.length - 1]).toEqual({ x: 200, y: 80 });
    expect(samples).toHaveLength(17);
  });

  it("mengabaikan titik kosong pada jalur", () => {
    const sparse = [{ x: 0, y: 0 }, undefined, { x: 10, y: 0 }] as unknown as FlowPoint[];
    expect(() => polylineMidpoint(sparse)).not.toThrow();
    expect(() => buildSmoothPath(sparse)).not.toThrow();
    expect(buildSmoothPath(sparse)).toBe("M 0 0 L 10 0");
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
    const shape: [number, number][] = [
      [0.5, -0.2],
      [1, 0],
    ];
    const { path, mid } = buildArrowRenderPath(source, target, shape);

    expect(path.startsWith("M 0 0")).toBe(true);
    expect(path.endsWith("100,0")).toBe(true);
    expect(mid.x).toBeGreaterThan(0);
    expect(mid.x).toBeLessThanOrEqual(100);
  });

  it("kurva Catmull-Rom melewati setiap titik kontrol", () => {
    const path = buildSmoothPath([
      { x: 0, y: 0 },
      { x: 50, y: 40 },
      { x: 120, y: 0 },
    ]);
    expect(path).toContain("50,40");
    expect(path).toContain("120,0");
  });

  it("mengubah titik kontrol absolut menjadi bentuk chord tanpa resampling", () => {
    const shape = shapeFromControlPoints([
      { x: 10, y: 20 },
      { x: 60, y: 0 },
      { x: 110, y: 20 },
    ]);
    expect(shape).toEqual([
      [50, -20],
      [100, 0],
    ]);
  });

  it("menghasilkan garis lurus untuk panah tanpa bentuk", () => {
    const { path } = buildArrowRenderPath({ x: 10, y: 20 }, { x: 110, y: 20 }, []);
    expect(path).toBe("M 10 20 L 110 20");
  });

  it("tetap aman untuk jalur satu titik", () => {
    expect(buildSmoothPath([{ x: 5, y: 6 }])).toBe("M 5 6");
  });
});
