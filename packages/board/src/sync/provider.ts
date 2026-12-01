import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { WebsocketProvider } from "y-websocket";
import type { Awareness } from "y-protocols/awareness";

export type BoardSyncStatus =
  | "connecting"
  | "syncing"
  | "connected"
  | "offline"
  | "tombstoned"
  | "revoked";

export interface BoardSyncOptions {
  boardId: string;
  serverUrl: string;
  token: string;
  doc: Y.Doc;
  onStatusChange?: (status: BoardSyncStatus) => void;
  onTombstoned?: () => void;
  onRevoked?: () => void;
  onOfflineUpdate?: (update: Uint8Array) => void;
}

export function buildBoardCacheKey(boardId: string): string {
  return `sporeboard-doc-${boardId}`;
}

export function toWebSocketBaseUrl(serverUrl: string): string {
  const trimmed = serverUrl.replace(/\/+$/, "");
  if (trimmed.startsWith("https://")) {
    return "wss://" + trimmed.slice("https://".length) + "/ws/boards";
  }
  if (trimmed.startsWith("http://")) {
    return "ws://" + trimmed.slice("http://".length) + "/ws/boards";
  }
  if (trimmed.startsWith("ws://") || trimmed.startsWith("wss://")) {
    return trimmed + "/ws/boards";
  }
  const proto = typeof window !== "undefined" && window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = typeof window !== "undefined" ? window.location.host : "localhost:8080";
  return `${proto}//${host}/ws/boards`;
}

export async function clearLocalBoardCache(boardId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const dbName = buildBoardCacheKey(boardId);
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(dbName);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

export async function estimateLocalCacheBytes(): Promise<{ usageBytes: number; quotaBytes: number }> {
  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
      };
    } catch {
      return { usageBytes: 0, quotaBytes: 0 };
    }
  }
  return { usageBytes: 0, quotaBytes: 0 };
}

// BoardSyncProvider menggabungkan penyimpanan offline y-indexeddb dan sinkronisasi
// WebSocket ke server Go ygo dengan penanganan tombstone (410 Gone) serta reconnect otomatis.
export class BoardSyncProvider {
  readonly boardId: string;
  readonly idb: IndexeddbPersistence | null;
  readonly ws: WebsocketProvider;
  private status: BoardSyncStatus = "connecting";
  private destroyed = false;
  private readonly opts: BoardSyncOptions;
  private readonly updateListener: (update: Uint8Array, origin: unknown) => void;
  private readonly onlineHandler: () => void;
  private readonly offlineHandler: () => void;

  constructor(opts: BoardSyncOptions) {
    this.opts = opts;
    this.boardId = opts.boardId;

    this.idb =
      typeof indexedDB !== "undefined"
        ? new IndexeddbPersistence(buildBoardCacheKey(opts.boardId), opts.doc)
        : null;

    const wsBase = toWebSocketBaseUrl(opts.serverUrl);
    this.ws = new WebsocketProvider(wsBase, opts.boardId, opts.doc, {
      connect: false,
      params: { token: opts.token },
      maxBackoffTime: 10000,
    });

    this.ws.on("status", ({ status }: { status: string }) => {
      if (this.destroyed) return;
      if (status === "connected") {
        this.setStatus(this.ws.synced ? "connected" : "syncing");
      } else if (status === "connecting") {
        this.setStatus("connecting");
      } else {
        this.setStatus("offline");
        void this.checkBoardAccessibility();
      }
    });

    this.ws.on("sync", (isSynced: boolean) => {
      if (this.destroyed) return;
      if (isSynced) {
        this.setStatus("connected");
      }
    });

    this.updateListener = (update: Uint8Array, origin: unknown) => {
      if (this.destroyed) return;
      if (this.status === "offline" && origin !== this.ws && origin !== this.idb) {
        this.opts.onOfflineUpdate?.(update);
      }
    };
    opts.doc.on("update", this.updateListener);

    this.onlineHandler = () => {
      if (!this.destroyed) this.resyncNow();
    };
    this.offlineHandler = () => {
      if (!this.destroyed) this.setStatus("offline");
    };
    if (typeof window !== "undefined") {
      window.addEventListener("online", this.onlineHandler);
      window.addEventListener("offline", this.offlineHandler);
    }

    void this.start();
  }

  get awareness(): Awareness {
    return this.ws.awareness;
  }

  private setStatus(next: BoardSyncStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.opts.onStatusChange?.(next);
  }

  private async start(): Promise<void> {
    const ok = await this.checkBoardAccessibility();
    if (!ok || this.destroyed) return;
    this.ws.connect();
  }

  // Periksa status papan di server (410 Gone tombstone atau 401 token dicabut).
  async checkBoardAccessibility(): Promise<boolean> {
    if (typeof fetch === "undefined") return true;
    const base = this.opts.serverUrl.replace(/\/+$/, "");
    try {
      const resp = await fetch(`${base}/api/boards/${encodeURIComponent(this.boardId)}`, {
        headers: { Authorization: `Bearer ${this.opts.token}` },
      });
      if (resp.status === 410) {
        await this.handleTombstone();
        return false;
      }
      if (resp.status === 401 || resp.status === 403) {
        this.ws.disconnect();
        this.setStatus("revoked");
        this.opts.onRevoked?.();
        return false;
      }
      return true;
    } catch {
      // Jaringan offline: tetap biarkan user mengedit dari salinan lokal IndexedDB.
      this.setStatus("offline");
      return true;
    }
  }

  private async handleTombstone(): Promise<void> {
    this.ws.disconnect();
    if (this.idb) {
      await this.idb.clearData();
    }
    await clearLocalBoardCache(this.boardId);
    this.setStatus("tombstoned");
    this.opts.onTombstoned?.();
  }

  // Paksa pertukaran state vector ulang (dipakai tombol Coba sambungkan lagi & tab VS Code aktif).
  resyncNow(): void {
    if (this.destroyed || this.status === "tombstoned" || this.status === "revoked") return;
    this.setStatus("connecting");
    this.ws.disconnect();
    void this.start();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.opts.doc.off("update", this.updateListener);
    if (typeof window !== "undefined") {
      window.removeEventListener("online", this.onlineHandler);
      window.removeEventListener("offline", this.offlineHandler);
    }
    this.ws.destroy();
    if (this.idb) {
      void this.idb.destroy();
    }
  }
}
