import { describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { LocalBoardStore } from "../sync/localStore.js";

describe("LocalBoardStore", () => {
  it("melaporkan status connected tanpa koneksi jaringan", () => {
    const onStatusChange = vi.fn();
    const doc = new Y.Doc();
    const store = new LocalBoardStore({ boardId: "brd_local_1", doc, onStatusChange });

    expect(onStatusChange).toHaveBeenCalledWith("connected");
    expect(store.awareness).toBeNull();

    store.destroy();
    doc.destroy();
  });

  it("tetap aman saat IndexedDB tidak tersedia", () => {
    // Lingkungan test tidak menyediakan indexedDB, sehingga store harus no-op.
    const doc = new Y.Doc();
    const store = new LocalBoardStore({ boardId: "brd_local_2", doc });

    expect(store.idb).toBeNull();
    expect(() => store.resyncNow()).not.toThrow();
    expect(() => store.destroy()).not.toThrow();

    doc.destroy();
  });
});
