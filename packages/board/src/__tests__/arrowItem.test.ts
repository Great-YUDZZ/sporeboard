import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { ItemKindRegistry } from "../registry.js";
import { arrowItemKind } from "../items/ArrowNode.js";
import type { BoardAuthor } from "../yjs/doc.js";

const author: BoardAuthor = {
  userId: "usr_yuda",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

function integrate(map: Y.Map<unknown>, id: string): void {
  const doc = new Y.Doc();
  doc.getMap("items").set(id, map);
}

describe("Item panah bebas", () => {
  it("membuat Y.Map panah dengan titik, ukuran, dan warna pembuat", () => {
    const registry = new ItemKindRegistry();
    registry.register(arrowItemKind);

    const { id, map } = registry.createItemYMap("arrow", { x: 10, y: 20 }, author, {
      points: [
        [0, 5],
        [80, 5],
      ],
      width: 88,
      height: 20,
    });
    integrate(map, id);

    expect(id.startsWith("arrow_")).toBe(true);
    expect(map.get("type")).toBe("arrow");
    expect(map.get("points")).toEqual([
      [0, 5],
      [80, 5],
    ]);
    expect(map.get("width")).toBe(88);
    expect(map.get("height")).toBe(20);
    expect(map.get("color")).toBe("#26684E");
  });

  it("memberi ukuran dan titik bawaan saat extra kosong", () => {
    const registry = new ItemKindRegistry();
    registry.register(arrowItemKind);
    const { id, map } = registry.createItemYMap("arrow", { x: 0, y: 0 }, author);
    integrate(map, id);
    expect(map.get("width")).toBe(280);
    expect(map.get("height")).toBe(40);
    expect(Array.isArray(map.get("points"))).toBe(true);
  });

  it("menyertakan ringkasan panah pada serialisasi untuk agent", () => {
    const registry = new ItemKindRegistry();
    registry.register(arrowItemKind);
    const { id, map } = registry.createItemYMap("arrow", { x: 0, y: 0 }, author, {
      points: [
        [0, 0],
        [40, 10],
        [90, 0],
      ],
    });
    integrate(map, id);
    expect(registry.serializeItemForAgent(map)).toContain("[arrow]");
    expect(registry.serializeItemForAgent(map)).toContain("3 titik");
  });
});
