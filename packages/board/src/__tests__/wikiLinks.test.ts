import { describe, expect, it } from "vitest";
import { ItemKindRegistry } from "../registry.js";
import { noteItemKind } from "../items/NoteNode.js";
import { SporeBoardDoc, type BoardAuthor } from "../yjs/doc.js";
import { buildWikiGraph, extractWikiLinkLabels } from "../links/wikiLinks.js";

const author: BoardAuthor = {
  userId: "usr_a",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

describe("Wiki-link antar kartu", () => {
  it("mengekstrak label dari teks", () => {
    expect(extractWikiLinkLabels("lihat [[Modul Auth]] dan [[ADR-001]]")).toEqual([
      "Modul Auth",
      "ADR-001",
    ]);
    expect(extractWikiLinkLabels("tanpa tautan")).toEqual([]);
  });

  it("menyelesaikan tautan ke judul kartu dan mencatat backlink", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);
    const board = new SporeBoardDoc("board-wiki");
    const source = registry.createItemYMap("note", { x: 0, y: 0 }, author, {
      title: "Ringkasan",
      text: "lihat [[Modul Auth]]",
    });
    const target = registry.createItemYMap("note", { x: 300, y: 0 }, author, {
      title: "Modul Auth",
      text: "",
    });
    board.insertItemMap(source.id, source.map);
    board.insertItemMap(target.id, target.map);

    const graph = buildWikiGraph(board);
    expect(graph.links).toHaveLength(1);
    expect(graph.links[0]).toMatchObject({ fromId: source.id, toId: target.id });
    expect(graph.outgoingByItem.get(source.id)).toHaveLength(1);
    expect(graph.backlinksByItem.get(target.id)).toHaveLength(1);
    expect(graph.titleById.get(target.id)).toBe("Modul Auth");
  });

  it("mengabaikan tautan diri dan target tak dikenal, serta dedupe tautan ganda", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);
    const board = new SporeBoardDoc("board-wiki-dedupe");
    const source = registry.createItemYMap("note", { x: 0, y: 0 }, author, {
      title: "Sendiri",
      text: "[[Sendiri]] [[Tidak Ada]] [[Tujuan]] [[Tujuan]]",
    });
    const target = registry.createItemYMap("note", { x: 300, y: 0 }, author, {
      title: "Tujuan",
      text: "",
    });
    board.insertItemMap(source.id, source.map);
    board.insertItemMap(target.id, target.map);

    const graph = buildWikiGraph(board);
    expect(graph.links).toHaveLength(1);
    expect(graph.unresolved.map((entry) => entry.label)).toEqual(["Sendiri", "Tidak Ada"]);
  });
});
