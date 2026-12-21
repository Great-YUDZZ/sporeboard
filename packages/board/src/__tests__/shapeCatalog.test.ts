import { describe, expect, it } from "vitest";
import { DRAWIO_SHAPES } from "../items/drawioShapes.generated.js";
import {
  findShapeDefinition,
  SHAPE_CATALOG,
  SHAPE_CATEGORIES,
} from "../items/shapeCatalog.js";

describe("Katalog bentuk diagram", () => {
  it("memiliki kind unik dan mencakup semua kategori", () => {
    const kinds = SHAPE_CATALOG.map((entry) => entry.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const category of SHAPE_CATEGORIES) {
      expect(SHAPE_CATALOG.some((entry) => entry.category === category)).toBe(true);
    }
  });

  it("setiap bentuk drawio punya id unik dan geometri valid", () => {
    const ids = DRAWIO_SHAPES.map((shape) => shape.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DRAWIO_SHAPES.length).toBeGreaterThan(50);
    for (const shape of DRAWIO_SHAPES) {
      expect(shape.width).toBeGreaterThan(0);
      expect(shape.height).toBeGreaterThan(0);
      expect(shape.background.length + shape.foreground.length).toBeGreaterThan(0);
    }
  });

  it("geometri bentuk drawio tetap di dalam viewBox-nya", () => {
    for (const id of ["stencil-basic/banner", "stencil-basic/wave", "stencil-flowchart/process"]) {
      const shape = DRAWIO_SHAPES.find((entry) => entry.id === id);
      expect(shape).toBeTruthy();
      const numbers =
        `${shape!.background} ${shape!.foreground}`.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
      expect(Math.max(...numbers.map(Math.abs))).toBeLessThanOrEqual(
        Math.max(shape!.width, shape!.height) + 2,
      );
    }
  });

  it("menyediakan bentuk dasar flowchart, UML, dan ERD", () => {
    for (const kind of ["rectangle", "terminator", "diamond", "database", "actor", "class", "entity"]) {
      expect(SHAPE_CATALOG.some((entry) => entry.kind === kind)).toBe(true);
    }
  });

  it("jatuh ke bentuk pertama untuk kind yang tidak dikenal", () => {
    // kind tidak dikenal bisa muncul dari data Y.Map lama atau agent.
    expect(findShapeDefinition("tidak-ada" as never).kind).toBe(SHAPE_CATALOG[0].kind);
    expect(findShapeDefinition("database").label).toBe("Database");
  });
});
