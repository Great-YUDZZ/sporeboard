import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { ItemKindRegistry } from "../registry.js";
import { todoItemKind } from "../items/TodoNode.js";
import { shapeItemKind } from "../items/ShapeNode.js";
import { progressItemKind } from "../items/ProgressNode.js";
import { getVoterIds, SporeBoardDoc, type BoardAuthor } from "../yjs/doc.js";

const userYuda: BoardAuthor = {
  userId: "usr_yuda_fixed",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

const userBudi: BoardAuthor = {
  userId: "usr_budi_fixed",
  name: "Budi",
  color: "#2563EB",
  isAgent: false,
};

describe("Fitur kolaborasi: Todo, Shape, Progress, Komentar Berutas, dan Voting Terbuka", () => {
  it("mensinkronkan Todo, Shape, Progress, dan menyediakan serializeForAgent lengkap", () => {
    const reg = new ItemKindRegistry();
    reg.register(todoItemKind);
    reg.register(shapeItemKind);
    reg.register(progressItemKind);

    const boardA = new SporeBoardDoc("board-collab");
    const boardB = new SporeBoardDoc("board-collab");
    Y.applyUpdate(boardA.doc, Y.encodeStateAsUpdate(boardB.doc), "remote");
    Y.applyUpdate(boardB.doc, Y.encodeStateAsUpdate(boardA.doc), "remote");

    const td = reg.createItemYMap("todo", { x: 0, y: 0 }, userYuda, { title: "Sprint 1" });
    const sh = reg.createItemYMap("shape", { x: 300, y: 0 }, userYuda, { shapeKind: "diamond", label: "Review?" });
    const pr = reg.createItemYMap("progress", { x: 600, y: 0 }, userYuda, {
      status: "blocker",
      title: "API Timeout",
      text: "Endpoint lambat saat beban tinggi",
    });

    boardA.insertItemMap(td.id, td.map);
    boardA.insertItemMap(sh.id, sh.map);
    boardA.insertItemMap(pr.id, pr.map);

    // Sinkronkan boardA -> boardB.
    Y.applyUpdate(boardB.doc, Y.encodeStateAsUpdate(boardA.doc), "remote");

    expect(boardB.listItems(false)).toHaveLength(3);
    expect(reg.serializeItemForAgent(boardB.items.get(td.id)!)).toContain("[todo] Sprint 1");
    expect(reg.serializeItemForAgent(boardB.items.get(sh.id)!)).toBe("[shape:diamond] Review?");
    expect(reg.serializeItemForAgent(boardB.items.get(pr.id)!)).toBe(
      "[progress:blocker] API Timeout: Endpoint lambat saat beban tinggi",
    );
  });

  it("menjaga batas 1 suara per userId meski pengguna mengganti username", () => {
    const reg = new ItemKindRegistry();
    reg.register(progressItemKind);

    const board = new SporeBoardDoc("board-vote");
    const pr = reg.createItemYMap("progress", { x: 10, y: 10 }, userYuda, { title: "Usulan Arsitektur" });
    board.insertItemMap(pr.id, pr.map);

    // Yuda memilih 1x.
    expect(board.toggleVote(pr.id, userYuda.userId)).toBe(true);
    // Budi memilih 1x.
    expect(board.toggleVote(pr.id, userBudi.userId)).toBe(true);
    expect(getVoterIds(board.items.get(pr.id)!)).toEqual([userYuda.userId, userBudi.userId]);

    // Yuda berganti nama jadi "Yuda-Baru" tetapi userId token tetap sama: klik lagi mencabut suara, bukan menambah!
    const renamedYudaUserId = userYuda.userId;
    expect(board.toggleVote(pr.id, renamedYudaUserId)).toBe(false);
    expect(getVoterIds(board.items.get(pr.id)!)).toEqual([userBudi.userId]);
  });

  it("mendukung komentar berutas (parentId) dan status resolved", () => {
    const board = new SporeBoardDoc("board-comments");
    const rootId = board.addComment("item-1", "Ada kendala di build Android @Budi", userYuda);
    expect(rootId).toBeTruthy();

    const replyId = board.addComment("item-1", "Siap, ku cek WorkManager-nya", userBudi, rootId!);
    expect(replyId).toBeTruthy();

    board.setCommentResolved(rootId!, true);

    const list = board.listComments("item-1");
    expect(list).toHaveLength(2);
    expect(list[0].resolved).toBe(true);
    expect(list[1].parentId).toBe(rootId);
  });
});
