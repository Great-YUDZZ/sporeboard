import * as Y from "yjs";
import { DOC_SCHEMA_VERSION, type ItemType } from "@sporeboard/shared";
import { normalizeHexColor } from "../theme/cursorColor.js";

export interface BoardAuthor {
  userId: string;
  name: string;
  color: string;
  isAgent: boolean;
  ownerName?: string;
}

export interface BoardItemSnapshot {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  createdBy: string;
  createdByName: string;
  isAgent: boolean;
  createdAt: number;
  updatedAt: number;
  deleted: boolean;
  // Waktu soft-delete (epoch ms); 0 saat item aktif. Dipakai countdown sampah dan sweeper server.
  deletedAt: number;
  rawMap: Y.Map<unknown>;
}

export type HandleSide = "top" | "right" | "bottom" | "left";

// Titik bentuk panah tersimpan relatif chord: [u sepanjang panah, v tegak lurus].
export type EdgeShapePoint = [number, number];

export type EdgeStrokeStyle = "solid" | "dashed" | "dotted";

export type EdgeHeadType = "closed" | "open" | "none";

// Jenis jalur panah: lengkung halus (bawaan), garis patah tegas, atau siku ortogonal.
export type EdgePathType = "round" | "sharp" | "elbow";

export const DEFAULT_EDGE_STROKE_WIDTH = 2;
export const DEFAULT_EDGE_STROKE_STYLE: EdgeStrokeStyle = "solid";
export const DEFAULT_EDGE_HEAD_TYPE: EdgeHeadType = "closed";
export const DEFAULT_EDGE_PATH_TYPE: EdgePathType = "round";
export const DEFAULT_EDGE_OPACITY = 1;

export function readEdgeStrokeWidth(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_EDGE_STROKE_WIDTH;
  return Math.min(8, Math.max(1, value));
}

export function readEdgeStrokeStyle(raw: unknown): EdgeStrokeStyle {
  return raw === "dashed" || raw === "dotted" ? raw : DEFAULT_EDGE_STROKE_STYLE;
}

export function readEdgeHeadType(raw: unknown): EdgeHeadType {
  return raw === "open" || raw === "none" ? raw : DEFAULT_EDGE_HEAD_TYPE;
}

export function readEdgePathType(raw: unknown): EdgePathType {
  return raw === "sharp" || raw === "elbow" ? raw : DEFAULT_EDGE_PATH_TYPE;
}

export function readEdgeOpacity(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) return DEFAULT_EDGE_OPACITY;
  return Math.min(1, Math.max(0.2, value));
}

// Lapisan panah untuk urutan tampil (z-index); nilai lebih besar tampil di atas.
export function readEdgeLayer(raw: unknown): number {
  const value = Number(raw);
  return Number.isFinite(value) ? Math.round(value) : 0;
}

export function readEdgeShape(raw: unknown): EdgeShapePoint[] | null {
  if (!Array.isArray(raw)) return null;
  const out: EdgeShapePoint[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const u = Number(entry[0]);
    const v = Number(entry[1]);
    if (!Number.isFinite(u) || !Number.isFinite(v)) continue;
    out.push([u, v]);
  }
  return out;
}

export function normalizeHandleSide(raw: unknown, fallback: HandleSide): HandleSide {
  if (raw === "top" || raw === "right" || raw === "bottom" || raw === "left") {
    return raw;
  }
  return fallback;
}

export interface BoardEdgeSnapshot {
  id: string;
  from: string;
  to: string;
  sourceHandle: HandleSide;
  targetHandle: HandleSide;
  label: string;
  createdBy: string;
  color?: string;
  // Warna garis yang dipilih manual lewat toolbar; null berarti ikut warna kursor.
  strokeColor: string | null;
  // Bentuk jalur hasil gambar tangan; null berarti panah lama yang memakai bezier bawaan.
  shape: EdgeShapePoint[] | null;
  strokeWidth: number;
  strokeStyle: EdgeStrokeStyle;
  headType: EdgeHeadType;
  pathType: EdgePathType;
  opacity: number;
  layer: number;
  deleted: boolean;
  deletedWithItem: string;
  // Waktu soft-delete panah (epoch ms); 0 saat aktif.
  deletedAt: number;
}

export interface BoardCommentSnapshot {
  id: string;
  itemId: string;
  parentId: string;
  authorId: string;
  authorName: string;
  isAgent: boolean;
  text: string;
  resolved: boolean;
  createdAt: number;
}

export function generateClientId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`;
}

// SporeBoardDoc membungkus Y.Doc kanonik (meta, items, edges, comments) beserta
// Y.UndoManager yang hanya melacak origin lokal pengguna saat ini.
export class SporeBoardDoc {
  readonly doc: Y.Doc;
  readonly localOrigin: symbol;
  readonly meta: Y.Map<unknown>;
  readonly items: Y.Map<Y.Map<unknown>>;
  readonly edges: Y.Map<Y.Map<unknown>>;
  readonly comments: Y.Map<Y.Map<unknown>>;
  readonly undoManager: Y.UndoManager;
  private readonly contentTouchTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(boardId: string, existingDoc?: Y.Doc) {
    this.doc = existingDoc ?? new Y.Doc();
    this.localOrigin = Symbol(`sporeboard-local-${boardId}`);
    this.meta = this.doc.getMap<unknown>("meta");
    this.items = this.doc.getMap<Y.Map<unknown>>("items");
    this.edges = this.doc.getMap<Y.Map<unknown>>("edges");
    this.comments = this.doc.getMap<Y.Map<unknown>>("comments");

    if (this.meta.get("schemaVersion") === undefined) {
      this.doc.transact(() => {
        this.meta.set("schemaVersion", DOC_SCHEMA_VERSION);
        this.meta.set("boardId", boardId);
        this.meta.set("updatedAt", Date.now());
      }, "schema-init");
    }

    // Track ONLY this user's localOrigin so Ctrl+Z never undoes peers or AI agents.
    this.undoManager = new Y.UndoManager([this.items, this.edges, this.comments], {
      trackedOrigins: new Set([this.localOrigin]),
      captureTimeout: 400,
    });
  }

  transactLocal(fn: () => void): void {
    this.doc.transact(() => {
      fn();
      this.meta.set("updatedAt", Date.now());
    }, this.localOrigin);
  }

  insertItemMap(id: string, itemMap: Y.Map<unknown>): void {
    this.transactLocal(() => {
      this.items.set(id, itemMap);
    });
  }

  moveItem(itemId: string, x: number, y: number): void {
    const item = this.items.get(itemId);
    if (!item) return;
    this.transactLocal(() => {
      item.set("x", Math.round(x));
      item.set("y", Math.round(y));
    });
  }

  resizeItem(itemId: string, width: number, height: number): void {
    const item = this.items.get(itemId);
    if (!item) return;
    this.transactLocal(() => {
      item.set("width", Math.max(180, Math.round(width)));
      item.set("height", Math.max(100, Math.round(height)));
    });
  }

  // Memperbarui stempel waktu konten item tanpa mencemari riwayat Y.UndoManager lokal.
  touchItemContentUpdatedAt(itemId: string, stamp = Date.now()): void {
    const item = this.items.get(itemId);
    if (!item) return;
    this.doc.transact(() => {
      item.set("updatedAt", stamp);
      this.meta.set("updatedAt", stamp);
    }, "content-timestamp");
  }

  // Debounce pembaruan updatedAt saat pengguna mengetik di Y.Text (catatan/progres/kode).
  scheduleItemContentTouch(itemId: string, delayMs = 600): void {
    const prev = this.contentTouchTimers.get(itemId);
    if (prev) clearTimeout(prev);
    const timer = setTimeout(() => {
      this.contentTouchTimers.delete(itemId);
      this.touchItemContentUpdatedAt(itemId);
    }, delayMs);
    this.contentTouchTimers.set(itemId, timer);
  }

  updateItemField(itemId: string, key: string, value: unknown): void {
    const item = this.items.get(itemId);
    if (!item) return;
    this.transactLocal(() => {
      item.set(key, value);
      item.set("updatedAt", Date.now());
    });
  }

  // Soft delete item sekaligus menandai semua panah hifa yang terhubung agar
  // tersembunyi bersama item dan dapat pulih otomatis saat item direstore.
  softDeleteItem(itemId: string): void {
    this.softDeleteItems([itemId]);
  }

  // Versi batch untuk hapus multi-select: semua item dihapus dalam satu transaksi
  // sehingga menjadi satu langkah undo. stopCapturing menjaga penghapusan tetap
  // terpisah dari aksi lokal sebelumnya (tidak ikut tergabung window capture 400ms).
  softDeleteItems(itemIds: string[]): void {
    const idSet = new Set(itemIds);
    const targets: Y.Map<unknown>[] = [];
    for (const id of idSet) {
      const item = this.items.get(id);
      if (item) targets.push(item);
    }
    if (targets.length === 0) return;
    this.undoManager.stopCapturing();
    const stamp = Date.now();
    this.transactLocal(() => {
      for (const item of targets) {
        item.set("deleted", true);
        item.set("deletedAt", stamp);
        item.set("updatedAt", stamp);
      }
      this.edges.forEach((edgeMap) => {
        const from = String(edgeMap.get("from") ?? "");
        const to = String(edgeMap.get("to") ?? "");
        const alreadyDeleted = Boolean(edgeMap.get("deleted"));
        if (!alreadyDeleted && (idSet.has(from) || idSet.has(to))) {
          edgeMap.set("deleted", true);
          edgeMap.set("deletedAt", stamp);
          edgeMap.set("deletedWithItem", idSet.has(from) ? from : to);
        }
      });
    });
  }

  // Hard delete membuang item beserta panah yang menggantung darinya secara permanen dari Y.Doc.
  // Dipakai panel sampah untuk penghapusan lebih cepat sebelum masa inap 30 hari habis.
  hardDeleteItem(itemId: string): void {
    if (!this.items.get(itemId)) return;
    this.undoManager.stopCapturing();
    this.transactLocal(() => {
      this.edges.forEach((edgeMap, edgeKey) => {
        const from = String(edgeMap.get("from") ?? "");
        const to = String(edgeMap.get("to") ?? "");
        if (from === itemId || to === itemId) {
          this.edges.delete(edgeKey);
        }
      });
      this.comments.forEach((commentMap, commentKey) => {
        if (String(commentMap.get("itemId") ?? "") === itemId) {
          this.comments.delete(commentKey);
        }
      });
      this.items.delete(itemId);
    });
  }

  restoreItem(itemId: string): void {
    const item = this.items.get(itemId);
    if (!item) return;
    this.undoManager.stopCapturing();
    this.transactLocal(() => {
      item.set("deleted", false);
      item.set("deletedAt", 0);
      item.set("updatedAt", Date.now());
      this.edges.forEach((edgeMap) => {
        const deletedWith = String(edgeMap.get("deletedWithItem") ?? "");
        if (deletedWith !== itemId) return;
        const from = String(edgeMap.get("from") ?? "");
        const to = String(edgeMap.get("to") ?? "");
        const fromItem = this.items.get(from);
        const toItem = this.items.get(to);
        const fromActive = fromItem && !Boolean(fromItem.get("deleted"));
        const toActive = toItem && !Boolean(toItem.get("deleted"));
        if (fromActive && toActive) {
          edgeMap.set("deleted", false);
          edgeMap.set("deletedAt", 0);
          edgeMap.set("deletedWithItem", "");
        }
      });
    });
  }

  // Menduplikasi item apa pun beserta isinya (Y.Text dan Y.Array dikloning),
  // dengan offset posisi dan tanpa membawa suara voting.
  duplicateItem(itemId: string, offsetX = 24, offsetY = 20): string | null {
    const source = this.items.get(itemId);
    if (!source) return null;
    const type = String(source.get("type") ?? "note") as ItemType;
    const id = generateClientId(type);
    this.undoManager.stopCapturing();
    this.transactLocal(() => {
      const copy = new Y.Map<unknown>();
      source.forEach((value, key) => {
        if (key === "votes") return;
        copy.set(key, cloneYValue(value));
      });
      copy.set("id", id);
      copy.set("x", Math.round(Number(source.get("x") ?? 0) + offsetX));
      copy.set("y", Math.round(Number(source.get("y") ?? 0) + offsetY));
      copy.set("createdAt", Date.now());
      copy.set("updatedAt", Date.now());
      copy.set("deleted", false);
      copy.set("deletedAt", 0);
      copy.set("votes", new Y.Map<boolean>());
      this.items.set(id, copy);
    });
    return id;
  }

  createEdge(
    from: string,
    to: string,
    label: string,
    createdBy: string,
    sourceHandle: HandleSide = "right",
    targetHandle: HandleSide = "left",
    color?: string,
    shape?: EdgeShapePoint[],
  ): string | null {
    if (!from || !to || from === to) return null;
    const cleanSource = normalizeHandleSide(sourceHandle, "right");
    const cleanTarget = normalizeHandleSide(targetHandle, "left");
    const cleanColor = normalizeHexColor(color);
    let existingId: string | null = null;
    this.edges.forEach((edgeMap, key) => {
      if (
        !Boolean(edgeMap.get("deleted")) &&
        String(edgeMap.get("from")) === from &&
        String(edgeMap.get("to")) === to &&
        normalizeHandleSide(edgeMap.get("sourceHandle"), "right") === cleanSource &&
        normalizeHandleSide(edgeMap.get("targetHandle"), "left") === cleanTarget
      ) {
        existingId = key;
      }
    });
    if (existingId) return existingId;

    const id = generateClientId("edge");
    this.transactLocal(() => {
      const m = new Y.Map<unknown>();
      m.set("id", id);
      m.set("from", from);
      m.set("to", to);
      m.set("sourceHandle", cleanSource);
      m.set("targetHandle", cleanTarget);
      m.set("label", label.trim());
      m.set("createdBy", createdBy);
      if (cleanColor) {
        m.set("color", cleanColor);
      }
      if (shape !== undefined) {
        m.set("shape", shape);
      }
      m.set("deleted", false);
      m.set("deletedAt", 0);
      m.set("deletedWithItem", "");
      this.edges.set(id, m);
    });
    return id;
  }

  reconnectEdge(
    edgeId: string,
    from: string,
    to: string,
    sourceHandle: HandleSide,
    targetHandle: HandleSide,
  ): void {
    if (!from || !to || from === to) return;
    const edge = this.edges.get(edgeId);
    if (!edge) return;
    this.transactLocal(() => {
      edge.set("from", from);
      edge.set("to", to);
      edge.set("sourceHandle", normalizeHandleSide(sourceHandle, "right"));
      edge.set("targetHandle", normalizeHandleSide(targetHandle, "left"));
    });
  }

  updateEdgeLabel(edgeId: string, label: string): void {
    const edge = this.edges.get(edgeId);
    if (!edge) return;
    this.transactLocal(() => {
      edge.set("label", label.trim());
    });
  }

  // Menduplikasi panah hifa beserta gayanya. Bentuk jalur digeser agar salinan
  // tidak menumpuk persis di atas aslinya, dan lapisannya naik satu tingkat.
  duplicateEdge(edgeId: string, offset = 24): string | null {
    const sourceEdge = this.edges.get(edgeId);
    if (!sourceEdge) return null;
    const from = String(sourceEdge.get("from") ?? "");
    const to = String(sourceEdge.get("to") ?? "");
    if (!from || !to) return null;

    const id = generateClientId("edge");
    this.undoManager.stopCapturing();
    this.transactLocal(() => {
      const copy = new Y.Map<unknown>();
      sourceEdge.forEach((value, key) => copy.set(key, value));
      copy.set("id", id);
      copy.set("deleted", false);
      copy.set("deletedAt", 0);
      copy.set("deletedWithItem", "");
      copy.set("layer", Number(sourceEdge.get("layer") ?? 0) + 1);
      const shape = readEdgeShape(sourceEdge.get("shape"));
      if (shape && shape.length > 0) {
        copy.set(
          "shape",
          shape.map(([x, y]) => [x + offset, y + offset]),
        );
      }
      this.edges.set(id, copy);
    });
    return id;
  }

  // Mengubah gaya tampilan panah (lebar, garis, mata panah, opacity, warna).
  updateEdgeField(edgeId: string, key: string, value: unknown): void {
    const edge = this.edges.get(edgeId);
    if (!edge) return;
    this.transactLocal(() => {
      edge.set(key, value);
    });
  }

  softDeleteEdge(edgeId: string): void {
    this.softDeleteEdges([edgeId]);
  }

  // Versi batch untuk hapus multi-select panah: satu transaksi, satu langkah undo.
  softDeleteEdges(edgeIds: string[]): void {
    const targets: Y.Map<unknown>[] = [];
    for (const id of new Set(edgeIds)) {
      const edge = this.edges.get(id);
      if (edge) targets.push(edge);
    }
    if (targets.length === 0) return;
    this.undoManager.stopCapturing();
    const stamp = Date.now();
    this.transactLocal(() => {
      for (const edge of targets) {
        edge.set("deleted", true);
        edge.set("deletedAt", stamp);
        edge.set("deletedWithItem", "");
      }
    });
  }

  // Hard delete panah secara permanen dari Y.Doc, dipakai panel sampah untuk hapus lebih cepat.
  hardDeleteEdge(edgeId: string): void {
    if (!this.edges.get(edgeId)) return;
    this.undoManager.stopCapturing();
    this.transactLocal(() => {
      this.edges.delete(edgeId);
    });
  }

  // Voting terbuka berbasis userId dari token (satu suara per userId, klik ulang cabut suara).
  toggleVote(itemId: string, userId: string): boolean {
    const item = this.items.get(itemId);
    if (!item || !userId) return false;
    let votedNow = false;
    this.transactLocal(() => {
      let votes = item.get("votes") as Y.Map<boolean> | undefined;
      if (!(votes instanceof Y.Map)) {
        votes = new Y.Map<boolean>();
        item.set("votes", votes);
      }
      if (votes.get(userId)) {
        votes.delete(userId);
        votedNow = false;
      } else {
        votes.set(userId, true);
        votedNow = true;
      }
    });
    return votedNow;
  }

  addComment(itemId: string, text: string, author: BoardAuthor, parentId = ""): string | null {
    const clean = text.trim();
    if (!itemId || !clean) return null;
    const id = generateClientId("cmt");
    this.transactLocal(() => {
      const m = new Y.Map<unknown>();
      m.set("id", id);
      m.set("itemId", itemId);
      m.set("parentId", parentId);
      m.set("authorId", author.userId);
      m.set("authorName", author.name);
      m.set("isAgent", author.isAgent);
      m.set("text", clean);
      m.set("resolved", false);
      m.set("createdAt", Date.now());
      this.comments.set(id, m);
    });
    return id;
  }

  setCommentResolved(commentId: string, resolved: boolean): void {
    const c = this.comments.get(commentId);
    if (!c) return;
    this.transactLocal(() => {
      c.set("resolved", resolved);
    });
  }

  listItems(includeDeleted = false): BoardItemSnapshot[] {
    const out: BoardItemSnapshot[] = [];
    this.items.forEach((rawMap, key) => {
      if (!(rawMap instanceof Y.Map)) return;
      const deleted = Boolean(rawMap.get("deleted"));
      if (!includeDeleted && deleted) return;
      out.push({
        id: String(rawMap.get("id") ?? key),
        type: (String(rawMap.get("type") ?? "note") as ItemType),
        x: Number(rawMap.get("x") ?? 0),
        y: Number(rawMap.get("y") ?? 0),
        width: Number(rawMap.get("width") ?? 240),
        height: Number(rawMap.get("height") ?? 160),
        title: String(rawMap.get("title") ?? ""),
        createdBy: String(rawMap.get("createdBy") ?? ""),
        createdByName: String(rawMap.get("createdByName") ?? "Anggota"),
        isAgent: Boolean(rawMap.get("isAgent")),
        createdAt: Number(rawMap.get("createdAt") ?? 0),
        updatedAt: Number(rawMap.get("updatedAt") ?? 0),
        deleted,
        // Fallback ke updatedAt untuk item yang dihapus sebelum field deletedAt diperkenalkan.
        deletedAt: Number(rawMap.get("deletedAt") ?? 0) || (deleted ? Number(rawMap.get("updatedAt") ?? 0) : 0),
        rawMap,
      });
    });
    return out;
  }

  // Semua panah termasuk yang sedang di soft-delete, untuk panel sampah.
  listEdges(includeDeleted = false): BoardEdgeSnapshot[] {
    const out: BoardEdgeSnapshot[] = [];
    this.edges.forEach((rawMap, key) => {
      if (!(rawMap instanceof Y.Map)) return;
      const deleted = Boolean(rawMap.get("deleted"));
      if (!includeDeleted && deleted) return;
      const from = String(rawMap.get("from") ?? "");
      const to = String(rawMap.get("to") ?? "");
      const rawColor = normalizeHexColor(
        typeof rawMap.get("color") === "string" ? String(rawMap.get("color")) : null,
      );
      out.push({
        id: String(rawMap.get("id") ?? key),
        from,
        to,
        sourceHandle: normalizeHandleSide(rawMap.get("sourceHandle"), "right"),
        targetHandle: normalizeHandleSide(rawMap.get("targetHandle"), "left"),
        label: String(rawMap.get("label") ?? ""),
        createdBy: String(rawMap.get("createdBy") ?? ""),
        ...(rawColor ? { color: rawColor } : {}),
        strokeColor: normalizeHexColor(
          typeof rawMap.get("strokeColor") === "string" ? String(rawMap.get("strokeColor")) : null,
        ),
        shape: readEdgeShape(rawMap.get("shape")),
        strokeWidth: readEdgeStrokeWidth(rawMap.get("strokeWidth")),
        strokeStyle: readEdgeStrokeStyle(rawMap.get("strokeStyle")),
        headType: readEdgeHeadType(rawMap.get("headType")),
        pathType: readEdgePathType(rawMap.get("pathType")),
        opacity: readEdgeOpacity(rawMap.get("opacity")),
        layer: readEdgeLayer(rawMap.get("layer")),
        deleted,
        deletedWithItem: String(rawMap.get("deletedWithItem") ?? ""),
        deletedAt:
          Number(rawMap.get("deletedAt") ?? 0) ||
          (deleted ? Number(rawMap.get("updatedAt") ?? 0) : 0),
      });
    });
    return out;
  }

  listActiveEdges(): BoardEdgeSnapshot[] {
    const out: BoardEdgeSnapshot[] = [];
    this.edges.forEach((rawMap, key) => {
      if (!(rawMap instanceof Y.Map)) return;
      if (Boolean(rawMap.get("deleted"))) return;
      const from = String(rawMap.get("from") ?? "");
      const to = String(rawMap.get("to") ?? "");
      const fromItem = this.items.get(from);
      const toItem = this.items.get(to);
      if (!fromItem || !toItem) return;
      if (Boolean(fromItem.get("deleted")) || Boolean(toItem.get("deleted"))) return;
      const rawColor = normalizeHexColor(
        typeof rawMap.get("color") === "string" ? String(rawMap.get("color")) : null,
      );
      out.push({
        id: String(rawMap.get("id") ?? key),
        from,
        to,
        sourceHandle: normalizeHandleSide(rawMap.get("sourceHandle"), "right"),
        targetHandle: normalizeHandleSide(rawMap.get("targetHandle"), "left"),
        label: String(rawMap.get("label") ?? ""),
        createdBy: String(rawMap.get("createdBy") ?? ""),
        ...(rawColor ? { color: rawColor } : {}),
        strokeColor: normalizeHexColor(
          typeof rawMap.get("strokeColor") === "string" ? String(rawMap.get("strokeColor")) : null,
        ),
        shape: readEdgeShape(rawMap.get("shape")),
        strokeWidth: readEdgeStrokeWidth(rawMap.get("strokeWidth")),
        strokeStyle: readEdgeStrokeStyle(rawMap.get("strokeStyle")),
        headType: readEdgeHeadType(rawMap.get("headType")),
        pathType: readEdgePathType(rawMap.get("pathType")),
        opacity: readEdgeOpacity(rawMap.get("opacity")),
        layer: readEdgeLayer(rawMap.get("layer")),
        deleted: false,
        deletedWithItem: String(rawMap.get("deletedWithItem") ?? ""),
        deletedAt: 0,
      });
    });
    return out;
  }

  listComments(itemId?: string): BoardCommentSnapshot[] {
    const out: BoardCommentSnapshot[] = [];
    this.comments.forEach((rawMap, key) => {
      if (!(rawMap instanceof Y.Map)) return;
      const cid = String(rawMap.get("itemId") ?? "");
      if (itemId && cid !== itemId) return;
      out.push({
        id: String(rawMap.get("id") ?? key),
        itemId: cid,
        parentId: String(rawMap.get("parentId") ?? ""),
        authorId: String(rawMap.get("authorId") ?? ""),
        authorName: String(rawMap.get("authorName") ?? "Anggota"),
        isAgent: Boolean(rawMap.get("isAgent")),
        text: String(rawMap.get("text") ?? ""),
        resolved: Boolean(rawMap.get("resolved")),
        createdAt: Number(rawMap.get("createdAt") ?? 0),
      });
    });
    out.sort((a, b) => a.createdAt - b.createdAt);
    return out;
  }

  undo(): void {
    this.undoManager.undo();
  }

  redo(): void {
    this.undoManager.redo();
  }

  canUndo(): boolean {
    return this.undoManager.canUndo();
  }

  canRedo(): boolean {
    return this.undoManager.canRedo();
  }

  destroy(): void {
    this.contentTouchTimers.forEach((timer) => clearTimeout(timer));
    this.contentTouchTimers.clear();
    this.undoManager.destroy();
  }
}

// Kloning nilai Yjs untuk duplikasi item: Y.Text, Y.Array, dan Y.Map harus jadi
// instance baru, kalau tidak dua kartu akan berbagi isi yang sama.
function cloneYValue(value: unknown): unknown {
  if (value instanceof Y.Text) {
    const text = new Y.Text();
    const content = value.toString();
    if (content.length > 0) text.insert(0, content);
    return text;
  }
  if (value instanceof Y.Array) {
    const entries = value.toArray().map(cloneYValue);
    const array = new Y.Array<unknown>();
    array.push(entries);
    return array;
  }
  if (value instanceof Y.Map) {
    const map = new Y.Map<unknown>();
    value.forEach((entry, key) => map.set(key, cloneYValue(entry)));
    return map;
  }
  if (Array.isArray(value)) return value.map(cloneYValue);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = cloneYValue(entry);
    }
    return out;
  }
  return value;
}

export function getVoterIds(itemMap: Y.Map<unknown>): string[] {
  const votes = itemMap.get("votes");
  if (!(votes instanceof Y.Map)) return [];
  const ids: string[] = [];
  votes.forEach((val, key) => {
    if (val) ids.push(key);
  });
  return ids;
}
