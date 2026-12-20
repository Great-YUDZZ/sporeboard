import { describe, expect, it } from "vitest";
import { pickLabelAnchor, pointInPolygon, polygonCentroid } from "../items/shapeGeometry.js";

const square = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

describe("Geometri label bentuk", () => {
  it("menguji titik di dalam poligon", () => {
    expect(pointInPolygon(square, { x: 50, y: 50 })).toBe(true);
    expect(pointInPolygon(square, { x: 150, y: 50 })).toBe(false);
    expect(pointInPolygon([], { x: 0, y: 0 })).toBe(false);
  });

  it("menghitung centroid area poligon", () => {
    expect(polygonCentroid(square)).toEqual({ x: 50, y: 50 });
    const triangle = [
      { x: 0, y: 0 },
      { x: 90, y: 0 },
      { x: 0, y: 90 },
    ];
    const centroid = polygonCentroid(triangle);
    expect(centroid.x).toBeCloseTo(30, 1);
    expect(centroid.y).toBeCloseTo(30, 1);
  });

  it("memilih titik label di dalam bentuk cekung", () => {
    // Bentuk U: rongga tengah bukan bagian dari bentuk.
    const uShape = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 70, y: 100 },
      { x: 70, y: 30 },
      { x: 30, y: 30 },
      { x: 30, y: 100 },
      { x: 0, y: 100 },
    ];
    const anchor = pickLabelAnchor(uShape, { minX: 0, minY: 0, maxX: 100, maxY: 100 });
    expect(pointInPolygon(uShape, anchor)).toBe(true);
  });

  it("memakai posisi pilihan penulis bila diberikan", () => {
    const anchor = pickLabelAnchor(
      square,
      { minX: 0, minY: 0, maxX: 100, maxY: 100 },
      { x: 20, y: 30 },
    );
    expect(anchor).toEqual({ x: 20, y: 30 });
  });
});
