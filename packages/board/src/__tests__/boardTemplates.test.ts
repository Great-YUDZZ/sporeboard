import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { ItemKindRegistry } from "../registry.js";
import { SporeBoardDoc, type BoardAuthor } from "../yjs/doc.js";
import { noteItemKind } from "../items/NoteNode.js";
import { codeItemKind } from "../items/CodeNode.js";
import { todoItemKind } from "../items/TodoNode.js";
import { shapeItemKind } from "../items/ShapeNode.js";
import { progressItemKind } from "../items/ProgressNode.js";
import {
  BOARD_TEMPLATES,
  getBoardTemplate,
  seedBoardTemplate,
} from "../templates/boardTemplates.js";

const author: BoardAuthor = {
  userId: "usr_yuda",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

function buildRegistry(): ItemKindRegistry {
  const registry = new ItemKindRegistry();
  registry.register(noteItemKind);
  registry.register(codeItemKind);
  registry.register(todoItemKind);
  registry.register(shapeItemKind);
  registry.register(progressItemKind);
  return registry;
}

describe("Template papan dokumentasi", () => {
  it("mendaftarkan seluruh template dasar dengan id unik", () => {
    for (const id of ["adr", "architecture", "api-contract", "onboarding", "blank"]) {
      expect(getBoardTemplate(id)).toBeTruthy();
    }
    expect(getBoardTemplate("tidak-ada")).toBeUndefined();
    const ids = BOARD_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("menanam kartu dan panah template dalam satu langkah undo", () => {
    const registry = buildRegistry();
    const boardDoc = new SporeBoardDoc("brd_template");
    const result = seedBoardTemplate({ boardDoc, registry, author, templateId: "adr" });

    expect(result).not.toBeNull();
    expect(result?.itemIds).toHaveLength(4);
    expect(result?.edgeCount).toBe(2);
    expect(boardDoc.listItems()).toHaveLength(4);
    expect(boardDoc.listActiveEdges()).toHaveLength(2);

    boardDoc.undo();
    expect(boardDoc.listItems()).toHaveLength(0);
    expect(boardDoc.listActiveEdges()).toHaveLength(0);
  });

  it("menggeser posisi kartu template sesuai origin", () => {
    const registry = buildRegistry();
    const boardDoc = new SporeBoardDoc("brd_origin");
    seedBoardTemplate({
      boardDoc,
      registry,
      author,
      templateId: "blank",
      origin: { x: 100, y: 50 },
    });
    const [item] = boardDoc.listItems();
    expect(item.x).toBe(220);
    expect(item.y).toBe(190);
  });

  it("mengisi daftar kerja dari extra.todos milik template", () => {
    const registry = buildRegistry();
    const boardDoc = new SporeBoardDoc("brd_todo");
    seedBoardTemplate({ boardDoc, registry, author, templateId: "onboarding" });
    const todo = boardDoc.listItems().find((item) => item.type === "todo");
    expect(todo).toBeTruthy();
    const todos = todo?.rawMap.get("todos");
    expect(todos).toBeInstanceOf(Y.Array);
    const texts = (todos as Y.Array<Y.Map<unknown>>).toArray().map((entry) => entry.get("text"));
    expect(texts).toEqual([
      "Clone repositori",
      "Pasang dependensi",
      "Jalankan server lokal",
      "Buka aplikasi web",
    ]);
  });

  it("menolak id template yang tidak dikenal tanpa menyentuh dokumen", () => {
    const registry = buildRegistry();
    const boardDoc = new SporeBoardDoc("brd_unknown");
    expect(seedBoardTemplate({ boardDoc, registry, author, templateId: "tidak-ada" })).toBeNull();
    expect(boardDoc.listItems()).toHaveLength(0);
  });
});
