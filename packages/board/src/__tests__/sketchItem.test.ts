import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { ItemKindRegistry } from "../registry.js";
import { readSketchStrokes, sketchItemKind } from "../items/SketchNode.js";
import { SporeBoardDoc, type BoardAuthor } from "../yjs/doc.js";

const author: BoardAuthor = {
  userId: "usr_yuda",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

describe("Kartu sketsa bebas", () => {
  it("membuat kartu sketsa kosong dan menserialisasinya untuk agent", () => {
    const registry = new ItemKindRegistry();
    registry.register(sketchItemKind);
    const { map } = registry.createItemYMap("sketch", { x: 10, y: 20 }, author);
    // Y.Map baru bisa dibaca setelah diintegrasikan ke Y.Doc.
    const doc = new Y.Doc();
    doc.getMap("items").set("sketch", map);
    expect(map.get("type")).toBe("sketch");
    expect(readSketchStrokes(map.get("strokes"))).toEqual([]);
    expect(registry.serializeItemForAgent(map)).toContain("[sketch]");
  });

  it("menyaring data goresan lama yang rusak", () => {
    const strokes = readSketchStrokes([
      { color: "#26684E", points: [[0, 0], [10, 10]] },
      { points: [[5, 5]] },
      null,
      { color: "#B45309", points: [[1, 1], ["x", 2], [3, 3]] },
    ]);
    expect(strokes).toHaveLength(2);
    expect(strokes[0].points).toEqual([[0, 0], [10, 10]]);
    expect(strokes[1].points).toEqual([[1, 1], [3, 3]]);
  });

  it("menduplikasi goresan tanpa berbagi referensi titik", () => {
    const registry = new ItemKindRegistry();
    registry.register(sketchItemKind);
    const board = new SporeBoardDoc("board-sketch");
    const item = registry.createItemYMap("sketch", { x: 0, y: 0 }, author);
    board.insertItemMap(item.id, item.map);
    board.updateItemField(item.id, "strokes", [
      { color: "#26684E", points: [[0, 0], [10, 10], [20, 5]] },
    ]);

    const duplicateId = board.duplicateItem(item.id);
    expect(duplicateId).toBeTruthy();
    const original = board.items.get(item.id)!;
    const copy = board.items.get(duplicateId!)!;
    const copyStrokes = readSketchStrokes(copy.get("strokes"));
    expect(copyStrokes[0].points).toEqual([[0, 0], [10, 10], [20, 5]]);
    expect(copyStrokes[0].points).not.toBe(readSketchStrokes(original.get("strokes"))[0].points);
  });
});
