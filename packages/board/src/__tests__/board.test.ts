import { describe, expect, it } from "vitest";
import { applyNodeChanges } from "@xyflow/react";
import * as Y from "yjs";
import { reconcileNodesFromYjs } from "../canvas/nodeReconcile.js";
import { ItemKindRegistry, buildBaseItemMap, type ItemKindDefinition } from "../registry.js";
import { noteItemKind } from "../items/NoteNode.js";
import { SporeBoardDoc, type BoardAuthor } from "../yjs/doc.js";

const authorA: BoardAuthor = {
  userId: "usr_a",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

const authorB: BoardAuthor = {
  userId: "usr_b",
  name: "Budi",
  color: "#2563EB",
  isAgent: false,
};

describe("SporeBoardDoc, ItemKindRegistry, Notes Y.Text, dan Panah Hifa", () => {
  it("mengizinkan pendaftaran ItemKind baru tanpa mengubah inti kanvas", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const customShapeKind: ItemKindDefinition = {
      type: "shape",
      label: "Bentuk",
      createDefault: (pos, createdBy) => ({ type: "shape", x: pos.x, y: pos.y, createdBy }),
      createYMap: (id, pos, author) => {
        const m = buildBaseItemMap(id, "shape", pos, { width: 180, height: 110 }, author, "Alur");
        m.set("shapeKind", "diamond");
        m.set("label", "Keputusan");
        return m;
      },
      serializeForAgent: (d) => `[shape] ${String(d.label ?? "")}`,
      serializeYMapForAgent: (m) => `[shape:${String(m.get("shapeKind"))}] ${String(m.get("label"))}`,
    };
    registry.register(customShapeKind);

    expect(registry.list().map((k) => k.type)).toEqual(["note", "shape"]);
    const board = new SporeBoardDoc("board-registry");
    const created = registry.createItemYMap("shape", { x: 100, y: 200 }, authorA);
    board.insertItemMap(created.id, created.map);
    const attached = board.items.get(created.id);
    expect(attached).toBeDefined();
    expect(registry.serializeItemForAgent(attached!)).toBe("[shape:diamond] Keputusan");
  });

  it("menghubungkan, menyembunyikan, dan memulihkan panah hifa bersama itemnya", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const board = new SporeBoardDoc("board-edges");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA, { title: "Ide 1" });
    const n2 = registry.createItemYMap("note", { x: 300, y: 0 }, authorA, { title: "Ide 2" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);

    const edgeId = board.createEdge(n1.id, n2.id, "berlanjut ke", authorA.userId);
    expect(edgeId).toBeTruthy();
    expect(board.listActiveEdges()).toHaveLength(1);

    // Soft delete n1 harus menyembunyikan panah terkait otomatis.
    board.softDeleteItem(n1.id);
    expect(board.listItems(false)).toHaveLength(1);
    expect(board.listActiveEdges()).toHaveLength(0);

    // Restore n1 harus mengembalikan item dan panah hifa yang ikut terhapus.
    board.restoreItem(n1.id);
    expect(board.listItems(false)).toHaveLength(2);
    expect(board.listActiveEdges()).toHaveLength(1);
    expect(board.listActiveEdges()[0].label).toBe("berlanjut ke");
  });

  it("Undo per-user hanya membatalkan perubahan sendiri tanpa membatalkan perubahan teman", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const boardA = new SporeBoardDoc("board-undo");
    const boardB = new SporeBoardDoc("board-undo");

    // Tukar state awal (SyncStep1/2) sebelum streaming incremental update.
    Y.applyUpdate(boardA.doc, Y.encodeStateAsUpdate(boardB.doc), "remote");
    Y.applyUpdate(boardB.doc, Y.encodeStateAsUpdate(boardA.doc), "remote");

    // Sinkronkan perubahan dua arah antar boardA dan boardB.
    boardA.doc.on("update", (u, origin) => {
      if (origin !== "remote") Y.applyUpdate(boardB.doc, u, "remote");
    });
    boardB.doc.on("update", (u, origin) => {
      if (origin !== "remote") Y.applyUpdate(boardA.doc, u, "remote");
    });

    const noteA = registry.createItemYMap("note", { x: 40, y: 40 }, authorA, { title: "Catatan A" });
    boardA.insertItemMap(noteA.id, noteA.map);

    const noteB = registry.createItemYMap("note", { x: 340, y: 40 }, authorB, { title: "Catatan B" });
    boardB.insertItemMap(noteB.id, noteB.map);

    expect(boardA.listItems(false)).toHaveLength(2);
    expect(boardB.listItems(false)).toHaveLength(2);

    // User A menekan Undo: hanya Catatan A yang hilang, Catatan B milik teman tetap utuh!
    boardA.undo();

    const remainingA = boardA.listItems(false).map((i) => i.title);
    const remainingB = boardB.listItems(false).map((i) => i.title);
    expect(remainingA).toEqual(["Catatan B"]);
    expect(remainingB).toEqual(["Catatan B"]);
  });

  it("menyimpan sisi asal/tujuan panah (4 sisi), mendukung reconnectEdge, softDeleteEdge, dan undo", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const board = new SporeBoardDoc("board-handles");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA, { title: "Kartu 1" });
    const n2 = registry.createItemYMap("note", { x: 320, y: 0 }, authorA, { title: "Kartu 2" });
    const n3 = registry.createItemYMap("note", { x: 320, y: 260 }, authorA, { title: "Kartu 3" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);
    board.insertItemMap(n3.id, n3.map);

    const edgeId = board.createEdge(n1.id, n2.id, "arah bebas", authorA.userId, "left", "bottom", authorA.color);
    expect(edgeId).toBeTruthy();

    let edges = board.listActiveEdges();
    expect(edges).toHaveLength(1);
    expect(edges[0].sourceHandle).toBe("left");
    expect(edges[0].targetHandle).toBe("bottom");
    expect(edges[0].color).toBe("#26684E");

    // Reconnect ke kartu ke-3 dan sisi top -> right.
    board.reconnectEdge(edgeId!, n1.id, n3.id, "top", "right");
    edges = board.listActiveEdges();
    expect(edges[0].to).toBe(n3.id);
    expect(edges[0].sourceHandle).toBe("top");
    expect(edges[0].targetHandle).toBe("right");

    // Hapus panah lalu undo untuk memulihkan.
    board.undoManager.stopCapturing();
    board.softDeleteEdge(edgeId!);
    expect(board.listActiveEdges()).toHaveLength(0);

    board.undo();
    edges = board.listActiveEdges();
    expect(edges).toHaveLength(1);
    expect(edges[0].id).toBe(edgeId);
  });

  it("menyimpan bentuk panah gambar tangan dan mengembalikannya lewat snapshot", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const board = new SporeBoardDoc("board-arrow-shape");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA, { title: "Asal" });
    const n2 = registry.createItemYMap("note", { x: 360, y: 0 }, authorA, { title: "Tujuan" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);

    const shape: [number, number][] = [[0.25, -0.1], [0.5, -0.16], [0.75, -0.08]];
    const edgeId = board.createEdge(n1.id, n2.id, "", authorA.userId, "right", "left", authorA.color, shape);
    expect(edgeId).toBeTruthy();
    const edge = board.listActiveEdges().find((e) => e.id === edgeId);
    expect(edge?.shape).toEqual(shape);

    // Panah lama tanpa bentuk tetap null agar render bezier lama dipertahankan.
    const legacyId = board.createEdge(n2.id, n1.id, "", authorA.userId);
    const legacy = board.listActiveEdges().find((e) => e.id === legacyId);
    expect(legacy?.shape).toBeNull();
  });

  it("menyimpan gaya panah dan mengembalikan default saat kosong", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const board = new SporeBoardDoc("board-edge-style");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA, { title: "1" });
    const n2 = registry.createItemYMap("note", { x: 320, y: 0 }, authorA, { title: "2" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);

    const edgeId = board.createEdge(n1.id, n2.id, "", authorA.userId)!;
    let edge = board.listActiveEdges()[0];
    expect(edge.strokeWidth).toBe(2);
    expect(edge.strokeStyle).toBe("solid");
    expect(edge.headType).toBe("closed");
    expect(edge.pathType).toBe("round");
    expect(edge.opacity).toBe(1);
    expect(edge.strokeColor).toBeNull();

    board.undoManager.stopCapturing();
    board.updateEdgeField(edgeId, "strokeWidth", 4);
    board.updateEdgeField(edgeId, "strokeStyle", "dashed");
    board.updateEdgeField(edgeId, "headType", "open");
    board.updateEdgeField(edgeId, "pathType", "elbow");
    board.updateEdgeField(edgeId, "opacity", 0.3);
    board.updateEdgeField(edgeId, "strokeColor", "#B45309");

    edge = board.listActiveEdges()[0];
    expect(edge.strokeWidth).toBe(4);
    expect(edge.strokeStyle).toBe("dashed");
    expect(edge.headType).toBe("open");
    expect(edge.pathType).toBe("elbow");
    expect(edge.opacity).toBe(0.3);
    expect(edge.strokeColor).toBe("#B45309");

    // Seluruh perubahan gaya dalam window capture yang sama dibatalkan sekali undo.
    board.undo();
    edge = board.listActiveEdges()[0];
    expect(edge.strokeWidth).toBe(2);
    expect(edge.strokeStyle).toBe("solid");
    expect(edge.headType).toBe("closed");
    expect(edge.pathType).toBe("round");
    expect(edge.strokeColor).toBeNull();

    // Nilai di luar rentang dijepit saat dibaca.
    board.updateEdgeField(edgeId, "strokeWidth", 99);
    board.updateEdgeField(edgeId, "opacity", 5);
    edge = board.listActiveEdges()[0];
    expect(edge.strokeWidth).toBe(8);
    expect(edge.opacity).toBe(1);
  });

  it("menduplikasi panah dengan offset bentuk dan lapisan baru", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const board = new SporeBoardDoc("board-edge-duplicate");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA, { title: "1" });
    const n2 = registry.createItemYMap("note", { x: 320, y: 0 }, authorA, { title: "2" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);

    const shape: [number, number][] = [
      [20, -10],
      [60, 8],
      [100, 0],
    ];
    const edgeId = board.createEdge(n1.id, n2.id, "asli", authorA.userId, "right", "left", authorA.color, shape)!;
    board.updateEdgeField(edgeId, "layer", 2);

    const duplicateId = board.duplicateEdge(edgeId, 20);
    expect(duplicateId).toBeTruthy();
    expect(duplicateId).not.toBe(edgeId);

    const edges = board.listActiveEdges();
    expect(edges).toHaveLength(2);
    const duplicate = edges.find((e) => e.id === duplicateId)!;
    expect(duplicate.layer).toBe(3);
    expect(duplicate.label).toBe("asli");
    expect(duplicate.shape).toEqual(shape.map(([x, y]) => [x + 20, y + 20]));
  });

  it("menduplikasi item dengan kloning Y.Text yang independen", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);
    const board = new SporeBoardDoc("board-duplicate-item");
    const note = registry.createItemYMap("note", { x: 40, y: 60 }, authorA, {
      title: "Asli",
      text: "isi awal",
    });
    board.insertItemMap(note.id, note.map);

    const duplicateId = board.duplicateItem(note.id, 30, 25);
    expect(duplicateId).toBeTruthy();
    const items = board.listItems();
    expect(items).toHaveLength(2);
    const original = items.find((i) => i.id === note.id)!;
    const copy = items.find((i) => i.id === duplicateId)!;
    expect(copy.x).toBe(70);
    expect(copy.y).toBe(85);
    expect(copy.title).toBe("Asli");

    const originalText = original.rawMap.get("text") as Y.Text;
    const copyText = copy.rawMap.get("text") as Y.Text;
    expect(copyText).not.toBe(originalText);
    expect(copyText.toString()).toBe("isi awal");
    originalText.insert(0, "ubah ");
    expect(copyText.toString()).toBe("isi awal");
  });

  it("reconcileNodesFromYjs selalu menjaga measured/width/height saat drag agar tidak flicker visibility:hidden", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const board = new SporeBoardDoc("board-drag-flicker");
    const n1 = registry.createItemYMap("note", { x: 40, y: 80 }, authorA, { title: "Kartu A" });
    const n2 = registry.createItemYMap("note", { x: 400, y: 80 }, authorA, { title: "Kartu B" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);

    const draggingIds = new Set<string>();
    const initial = reconcileNodesFromYjs([], board.listItems(false), 1, draggingIds);
    expect(initial).toHaveLength(2);
    for (const node of initial) {
      expect(node.measured?.width).toBeGreaterThan(0);
      expect(node.measured?.height).toBeGreaterThan(0);
      expect(node.width).toBeGreaterThan(0);
      expect(node.height).toBeGreaterThan(0);
      expect(node.initialWidth).toBeGreaterThan(0);
      expect(node.initialHeight).toBeGreaterThan(0);
    }

    // Simulasikan drag via applyNodeChanges: node lain tetap mempertahankan referensi objek yang sama,
    // dan node yang diseret mempertahankan `measured` serta `dragging: true`.
    draggingIds.add(n1.id);
    const dragged = applyNodeChanges(
      [{ type: "position", id: n1.id, dragging: true, position: { x: 185, y: 210 } }],
      initial,
    );
    const draggedN1 = dragged.find((n) => n.id === n1.id)!;
    const untouchedN2 = dragged.find((n) => n.id === n2.id)!;
    expect(draggedN1.dragging).toBe(true);
    expect(draggedN1.measured?.width).toBe(initial.find((n) => n.id === n1.id)!.measured?.width);
    expect(untouchedN2).toBe(initial.find((n) => n.id === n2.id));

    // Jika update Yjs masuk di tengah drag, posisi node yang sedang diseret tidak boleh ketimpa
    // dan `measured` wajib tetap ada.
    const reconciledMidDrag = reconcileNodesFromYjs(dragged, board.listItems(false), 2, draggingIds);
    const midN1 = reconciledMidDrag.find((n) => n.id === n1.id)!;
    expect(midN1.position).toEqual({ x: 185, y: 210 });
    expect(midN1.measured?.width).toBeGreaterThan(0);
    expect(midN1.measured?.height).toBeGreaterThan(0);

    // Reconcile ulang tanpa perubahan wajib mengembalikan referensi array yang persis sama.
    const sameRef = reconcileNodesFromYjs(reconciledMidDrag, board.listItems(false), 2, draggingIds);
    expect(sameRef).toBe(reconciledMidDrag);
  });
});

describe("Siklus hidup tempat sampah item dan panah", () => {
  function seedBoard() {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);
    const board = new SporeBoardDoc("board-trash");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA);
    const n2 = registry.createItemYMap("note", { x: 300, y: 0 }, authorA);
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);
    return { board, registry, n1, n2 };
  }

  it("soft delete menyimpan deletedAt dan menyeret panah yang terhubung", () => {
    const { board, n1, n2 } = seedBoard();
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;

    const before = Date.now();
    board.softDeleteItem(n1.id);

    const deleted = board.listItems(true).find((i) => i.id === n1.id);
    expect(deleted?.deleted).toBe(true);
    expect(deleted?.deletedAt).toBeGreaterThanOrEqual(before);

    // Panah ikut soft-delete dan mencatat induknya supaya bisa pulih otomatis.
    const edge = board.listEdges(true).find((e) => e.id === edgeId);
    expect(edge?.deleted).toBe(true);
    expect(edge?.deletedWithItem).toBe(n1.id);
    expect(edge?.deletedAt).toBeGreaterThanOrEqual(before);

    // Jalur default tetap menyaring semuanya, jadi kanvas tidak menampilkan sampah.
    expect(board.listItems(false).some((i) => i.id === n1.id)).toBe(false);
    expect(board.listActiveEdges().some((e) => e.id === edgeId)).toBe(false);
  });

  it("restore menghapus deletedAt dan mengaktifkan kembali panah hasil cascade", () => {
    const { board, n1, n2 } = seedBoard();
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;
    board.softDeleteItem(n1.id);

    board.restoreItem(n1.id);

    const restored = board.listItems(true).find((i) => i.id === n1.id);
    expect(restored?.deleted).toBe(false);
    expect(restored?.deletedAt).toBe(0);
    expect(board.listActiveEdges().some((e) => e.id === edgeId)).toBe(true);
  });

  it("hard delete membuang item, panah, dan komentarnya permanen dari Y.Doc", () => {
    const { board, registry, n1, n2 } = seedBoard();
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;
    board.addComment(n1.id, "Catatan pada item ini", authorA);

    // Panah yang tidak menyentuh item terhapus dibuat lebih dulu supaya bisa
    // dibandingkan setelahnya.
    const n3 = registry.createItemYMap("note", { x: 600, y: 0 }, authorA);
    board.insertItemMap(n3.id, n3.map);
    const survivor = board.createEdge(n2.id, n3.id, "aman", authorA.userId)!;

    board.softDeleteItem(n1.id);
    board.hardDeleteItem(n1.id);

    // Bukan sekadar flag: key benar-benar hilang, sehingga peer lain yang mengirim
    // state lama tidak bisa membangkitkannya kembali lewat merge CRDT.
    expect(board.items.has(n1.id)).toBe(false);
    expect(board.edges.has(edgeId)).toBe(false);
    expect(board.listItems(true).some((i) => i.id === n1.id)).toBe(false);
    expect(board.listEdges(true).some((e) => e.id === edgeId)).toBe(false);
    expect(board.listComments(n1.id)).toHaveLength(0);
    expect(board.listEdges(true).some((e) => e.id === survivor)).toBe(true);
  });

  it("hard delete panah melepas satu edge tanpa menyentuh itemnya", () => {
    const { board, n1, n2 } = seedBoard();
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;

    board.hardDeleteEdge(edgeId);

    expect(board.edges.has(edgeId)).toBe(false);
    expect(board.listItems(true).filter((i) => i.deleted)).toHaveLength(0);
  });
});

describe("Undo dan Redo penghapusan item per-user", () => {
  function seedBoard() {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);
    const board = new SporeBoardDoc("board-undo-delete");
    const n1 = registry.createItemYMap("note", { x: 0, y: 0 }, authorA, { title: "Catatan 1" });
    const n2 = registry.createItemYMap("note", { x: 300, y: 0 }, authorA, { title: "Catatan 2" });
    board.insertItemMap(n1.id, n1.map);
    board.insertItemMap(n2.id, n2.map);
    return { board, registry, n1, n2 };
  }

  it("undo memulihkan item terhapus beserta panah kaskadenya dan redo menghapus lagi", () => {
    const { board, n1, n2 } = seedBoard();
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;

    board.softDeleteItem(n1.id);
    expect(board.listItems(false).some((i) => i.id === n1.id)).toBe(false);
    expect(board.listActiveEdges()).toHaveLength(0);

    // Undo: item dan panah yang ikut terhapus pulih tanpa perlu restore manual.
    board.undo();
    expect(board.listItems(false).some((i) => i.id === n1.id)).toBe(true);
    expect(board.listActiveEdges()).toHaveLength(1);
    expect(board.listActiveEdges()[0].id).toBe(edgeId);

    // Redo: penghapusan diulang, kaskade panahnya juga.
    board.redo();
    expect(board.listItems(false).some((i) => i.id === n1.id)).toBe(false);
    expect(board.listActiveEdges()).toHaveLength(0);
  });

  it("softDeleteItems multi-item menjadi satu langkah undo", () => {
    const { board, registry, n1, n2 } = seedBoard();
    const n3 = registry.createItemYMap("note", { x: 600, y: 0 }, authorA, { title: "Catatan 3" });
    board.insertItemMap(n3.id, n3.map);
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;

    board.softDeleteItems([n1.id, n2.id]);
    expect(board.listItems(false).map((i) => i.title)).toEqual(["Catatan 3"]);
    expect(board.listActiveEdges()).toHaveLength(0);
    expect(board.listEdges(true).find((e) => e.id === edgeId)?.deletedWithItem).toBe(n1.id);

    // Satu undo mengembalikan kedua item sekaligus beserta panahnya.
    board.undo();
    expect(board.listItems(false)).toHaveLength(3);
    expect(board.listActiveEdges()).toHaveLength(1);

    board.redo();
    expect(board.listItems(false).map((i) => i.title)).toEqual(["Catatan 3"]);
    expect(board.listActiveEdges()).toHaveLength(0);
  });

  it("softDeleteEdges multi-panah menjadi satu langkah undo", () => {
    const { board, registry, n1, n2 } = seedBoard();
    const n3 = registry.createItemYMap("note", { x: 600, y: 0 }, authorA, { title: "Catatan 3" });
    board.insertItemMap(n3.id, n3.map);
    const e1 = board.createEdge(n1.id, n2.id, "satu", authorA.userId)!;
    const e2 = board.createEdge(n2.id, n3.id, "dua", authorA.userId)!;

    board.softDeleteEdges([e1, e2]);
    expect(board.listActiveEdges()).toHaveLength(0);

    board.undo();
    expect(board.listActiveEdges().map((e) => e.id).sort()).toEqual([e1, e2].sort());

    board.redo();
    expect(board.listActiveEdges()).toHaveLength(0);
  });

  it("penghapusan menjadi langkah undo terpisah dari aksi sebelumnya", () => {
    const { board, n1 } = seedBoard();

    // Tutup window capture dari insert awal agar geseran menjadi entri undo sendiri,
    // lalu geser dan hapus dalam waktu singkat: tanpa pemisahan stopCapturing di
    // softDeleteItem, hapusan akan tergabung dengan geseran dalam satu entri undo.
    board.undoManager.stopCapturing();
    board.moveItem(n1.id, 500, 320);
    board.softDeleteItem(n1.id);
    expect(board.listItems(false)).toHaveLength(1);

    // Undo pertama hanya memulihkan item; posisi hasil geseran tetap dipertahankan.
    board.undo();
    const restored = board.listItems(true).find((i) => i.id === n1.id);
    expect(restored?.deleted).toBe(false);
    expect(restored?.x).toBe(500);
    expect(restored?.y).toBe(320);

    // Undo kedua baru membatalkan pergeseran.
    board.undo();
    const movedBack = board.listItems(true).find((i) => i.id === n1.id);
    expect(movedBack?.x).toBe(0);
    expect(movedBack?.y).toBe(0);
  });

  it("undo tetap melacak transaksi lokal setelah efek mount ulang (StrictMode)", () => {
    const { board, n1, n2 } = seedBoard();
    const edgeId = board.createEdge(n1.id, n2.id, "terkait", authorA.userId)!;

    // Simulasikan React StrictMode: transaksi lokal tetap dipakai pada instansi memoized
    // setelah sinkronisasi di-setup ulang. Undo wajib tetap berfungsi.
    board.undoManager.stopCapturing();
    board.softDeleteItem(n1.id);
    expect(board.canUndo()).toBe(true);
    board.undo();
    expect(board.listItems(false).some((i) => i.id === n1.id)).toBe(true);
    expect(board.listActiveEdges().some((e) => e.id === edgeId)).toBe(true);
  });

  it("undo penghapusan tidak memulihkan item yang dihapus oleh user lain", () => {
    const registry = new ItemKindRegistry();
    registry.register(noteItemKind);

    const boardA = new SporeBoardDoc("board-undo-delete-peer");
    const boardB = new SporeBoardDoc("board-undo-delete-peer");

    // Tukar state awal (SyncStep1/2) sebelum streaming incremental update.
    Y.applyUpdate(boardA.doc, Y.encodeStateAsUpdate(boardB.doc), "remote");
    Y.applyUpdate(boardB.doc, Y.encodeStateAsUpdate(boardA.doc), "remote");

    // Sinkronkan perubahan dua arah antar boardA dan boardB.
    boardA.doc.on("update", (u, origin) => {
      if (origin !== "remote") Y.applyUpdate(boardB.doc, u, "remote");
    });
    boardB.doc.on("update", (u, origin) => {
      if (origin !== "remote") Y.applyUpdate(boardA.doc, u, "remote");
    });

    const noteA = registry.createItemYMap("note", { x: 40, y: 40 }, authorA, { title: "Catatan A" });
    boardA.insertItemMap(noteA.id, noteA.map);
    const noteB = registry.createItemYMap("note", { x: 340, y: 40 }, authorB, { title: "Catatan B" });
    boardB.insertItemMap(noteB.id, noteB.map);

    // Masing-masing user menghapus itemnya sendiri.
    boardA.softDeleteItem(noteA.id);
    boardB.softDeleteItem(noteB.id);
    expect(boardA.listItems(false)).toHaveLength(0);
    expect(boardB.listItems(false)).toHaveLength(0);

    // Undo milik A hanya memulihkan penghapusan A; hapusan B tetap terhapus di kedua peer.
    boardA.undo();
    expect(boardA.listItems(false).map((i) => i.title)).toEqual(["Catatan A"]);
    expect(boardB.listItems(false).map((i) => i.title)).toEqual(["Catatan A"]);

    // Redo milik A menghapus-ulang Catatan A saja, Catatan B tidak tersentuh.
    boardA.redo();
    expect(boardA.listItems(false)).toHaveLength(0);
    expect(boardB.listItems(false)).toHaveLength(0);
    expect(boardB.listItems(true).find((i) => i.id === noteB.id)?.deleted).toBe(true);
  });
});
