import type * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { buildBoardCacheKey, type BoardSyncStatus } from "./provider.js";

export interface LocalBoardStoreOptions {
  boardId: string;
  doc: Y.Doc;
  onStatusChange?: (status: BoardSyncStatus) => void;
}

// LocalBoardStore adalah pengganti BoardSyncProvider untuk koloni yang hanya hidup
// di perangkat: tanpa WebSocket, tanpa fetch ke server, dan hanya memakai IndexedDB.
// Kolaborasi antar pengguna memang tidak tersedia pada mode ini.
export class LocalBoardStore {
  readonly boardId: string;
  readonly idb: IndexeddbPersistence | null;
  private destroyed = false;
  private readonly opts: LocalBoardStoreOptions;

  constructor(opts: LocalBoardStoreOptions) {
    this.opts = opts;
    this.boardId = opts.boardId;
    this.idb =
      typeof indexedDB !== "undefined"
        ? new IndexeddbPersistence(buildBoardCacheKey(opts.boardId), opts.doc)
        : null;
    // Status selalu tersambung karena tidak ada koneksi jaringan yang perlu ditunggu.
    this.opts.onStatusChange?.("connected");
  }

  // Tidak ada awareness jaringan pada mode lokal, sehingga cursor rekan kerja kosong.
  get awareness(): null {
    return null;
  }

  // Tidak ada state vektor untuk ditukar ulang.
  resyncNow(): void {}

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.idb) {
      void this.idb.destroy();
    }
  }
}
