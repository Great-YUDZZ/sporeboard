import { describe, expect, it } from "vitest";
import { absoluteNodePosition, boxEdgePoint } from "../canvas/nodePosition.js";

describe("Geometri garis wiki", () => {
  const box = { x: 0, y: 0, width: 100, height: 50 };

  it("keluar dari sisi bawah saat target di bawah", () => {
    const point = boxEdgePoint(box, { x: 50, y: 400 });
    expect(point.x).toBeCloseTo(50);
    expect(point.y).toBeCloseTo(50);
  });

  it("keluar dari sisi kanan saat target di kanan", () => {
    const point = boxEdgePoint(box, { x: 400, y: 25 });
    expect(point.x).toBeCloseTo(100);
    expect(point.y).toBeCloseTo(25);
  });

  it("keluar dari sisi kiri dan atas sesuai arah", () => {
    expect(boxEdgePoint(box, { x: -100, y: 25 }).x).toBeCloseTo(0);
    expect(boxEdgePoint(box, { x: 50, y: -100 }).y).toBeCloseTo(0);
  });

  it("memakai sisi dominan saat arah diagonal", () => {
    const point = boxEdgePoint(box, { x: 200, y: 60 });
    // dx 150 dan dy 35: skala x lebih kecil, jadi keluar dari sisi kanan.
    expect(point.x).toBeCloseTo(100);
    expect(point.y).toBeGreaterThan(25);
    expect(point.y).toBeLessThan(50);
  });

  it("menjumlahkan posisi parent frame", () => {
    const byId = new Map<string, { position: { x: number; y: number }; parentId?: string }>([
      ["frame", { position: { x: 100, y: 40 } }],
      ["child", { position: { x: 10, y: 10 }, parentId: "frame" }],
    ]);
    const absolute = absoluteNodePosition({ position: { x: 10, y: 10 }, parentId: "frame" }, byId);
    expect(absolute).toEqual({ x: 110, y: 50 });
  });
});
