import { describe, expect, it } from "vitest";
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
