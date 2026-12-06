import { describe, expect, it, beforeEach } from "vitest";
import {
  createLocalBoard,
  deleteLocalBoard,
  getLocalBoard,
  loadLocalBoards,
  renameLocalBoard,
  restoreLocalBoard,
  seedDefaultBoard,
  trashLocalBoard,
} from "../localBoards.js";

const COLONY = "col_test";

describe("localBoards", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("membuat papan aktif dengan judul yang diberikan", () => {
    const board = createLocalBoard(COLONY, "usr_owner", "Riset awal");
    expect(board.title).toBe("Riset awal");
    expect(board.colonyId).toBe(COLONY);
    expect(board.status).toBe("active");

    const { active, trashed } = loadLocalBoards(COLONY);
    expect(active).toHaveLength(1);
    expect(active[0].id).toBe(board.id);
    expect(trashed).toHaveLength(0);
  });

  it("memakai judul bawaan saat judul kosong", () => {
    const board = createLocalBoard(COLONY, "usr_owner", "   ");
    expect(board.title).toBe("Papan Baru");
  });

  it("memisahkan papan lokal antar koloni", () => {
    createLocalBoard(COLONY, "usr_owner", "Papan A");
    createLocalBoard("col_lain", "usr_owner", "Papan B");

    expect(loadLocalBoards(COLONY).active).toHaveLength(1);
    expect(loadLocalBoards("col_lain").active).toHaveLength(1);
    expect(loadLocalBoards(COLONY).active[0].title).toBe("Papan A");
  });

  it("seedDefaultBoard membuat satu papan dan tidak menduplikasi", () => {
    const first = seedDefaultBoard(COLONY, "usr_owner");
    expect(first.title).toBe("Papan Utama");

    const second = seedDefaultBoard(COLONY, "usr_owner");
    expect(second.id).toBe(first.id);
    expect(loadLocalBoards(COLONY).active).toHaveLength(1);
  });

  it("mengganti judul papan lokal", () => {
    const board = createLocalBoard(COLONY, "usr_owner", "Lama");
    const updated = renameLocalBoard(COLONY, board.id, "Baru");

    expect(updated?.title).toBe("Baru");
    expect(getLocalBoard(COLONY, board.id)?.title).toBe("Baru");
  });

  it("menolak penggantian judul kosong", () => {
    const board = createLocalBoard(COLONY, "usr_owner", "Lama");
    expect(renameLocalBoard(COLONY, board.id, "  ")).toBeNull();
    expect(getLocalBoard(COLONY, board.id)?.title).toBe("Lama");
  });

  it("memindahkan papan ke sampah lalu memulihkannya", () => {
    const board = createLocalBoard(COLONY, "usr_owner", "Papan");
    trashLocalBoard(COLONY, board.id, "usr_owner");

    const afterTrash = loadLocalBoards(COLONY);
    expect(afterTrash.active).toHaveLength(0);
    expect(afterTrash.trashed).toHaveLength(1);
    expect(afterTrash.trashed[0].trashedBy).toBe("usr_owner");
    expect(afterTrash.trashed[0].trashedAt).toBeTypeOf("number");

    restoreLocalBoard(COLONY, board.id);
    const afterRestore = loadLocalBoards(COLONY);
    expect(afterRestore.trashed).toHaveLength(0);
    expect(afterRestore.active).toHaveLength(1);
    expect(afterRestore.active[0].status).toBe("active");
    expect(afterRestore.active[0].trashedAt).toBeUndefined();
  });

  it("menghapus papan secara permanen", () => {
    const board = createLocalBoard(COLONY, "usr_owner", "Papan");
    deleteLocalBoard(COLONY, board.id);

    expect(getLocalBoard(COLONY, board.id)).toBeNull();
    expect(loadLocalBoards(COLONY).active).toHaveLength(0);
  });

  it("mengabaikan data penyimpanan yang rusak", () => {
    localStorage.setItem("sporeboard.localBoards.v1", "{bukan json");
    expect(loadLocalBoards(COLONY)).toEqual({ active: [], trashed: [] });
  });
});
