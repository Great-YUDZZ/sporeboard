import { describe, expect, it } from "vitest";
import { computeAlignmentSnap } from "../canvas/alignment.js";

describe("Smart guides alignment", () => {
  it("menyentak tepi kiri ke tepi kartu lain", () => {
    const snap = computeAlignmentSnap(
      { x: 98, y: 300, width: 100, height: 60 },
      [{ x: 100, y: 0, width: 80, height: 40 }],
    );
    expect(snap.dx).toBeCloseTo(2);
    expect(snap.guides.some((g) => g.axis === "x" && g.position === 100)).toBe(true);
  });

  it("menyentak titik tengah vertikal", () => {
    const snap = computeAlignmentSnap(
      { x: 400, y: 292, width: 100, height: 60 },
      [{ x: 0, y: 300, width: 40, height: 40 }],
    );
    expect(snap.dy).toBeCloseTo(-2);
    expect(snap.guides.some((g) => g.axis === "y" && g.position === 320)).toBe(true);
  });

  it("memilih kandidat terdekat saat ada beberapa kartu", () => {
    const snap = computeAlignmentSnap(
      { x: 100, y: 100, width: 50, height: 50 },
      [
        { x: 300, y: 0, width: 20, height: 20 },
        { x: 103, y: 0, width: 10, height: 10 },
      ],
    );
    // Hanya kartu di x=103 yang dalam radius snap; tepi kirinya berjarak 3.
    expect(snap.dx).toBeCloseTo(3);
  });

  it("tidak menyentak jika semua jauh", () => {
    const snap = computeAlignmentSnap(
      { x: 0, y: 0, width: 10, height: 10 },
      [{ x: 500, y: 500, width: 10, height: 10 }],
    );
    expect(snap.dx).toBe(0);
    expect(snap.dy).toBe(0);
    expect(snap.guides).toHaveLength(0);
  });
});
