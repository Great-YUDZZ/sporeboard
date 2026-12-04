import * as Y from "yjs";
import { DOC_SCHEMA_VERSION } from "@sporeboard/shared";

export interface BenchmarkResult {
  nodeCount: number;
  edgeCount: number;
  populateMs: number;
  encodedStateBytes: number;
}

// Populates a Y.Doc with 300 note nodes and 150 hypha edges to benchmark
// canvas rendering, Yjs encoding size, and viewport culling performance.
export function populateBenchmarkBoard(
  doc: Y.Doc,
  nodeCount = 300,
  edgeCount = 150,
): BenchmarkResult {
  const start = performance.now();
  const now = Date.now();

  doc.transact(() => {
    const meta = doc.getMap("meta");
    meta.set("schemaVersion", DOC_SCHEMA_VERSION);
    meta.set("boardId", "benchmark-300");
    meta.set("updatedAt", now);

    const items = doc.getMap<Y.Map<unknown>>("items");
    const edges = doc.getMap<Y.Map<unknown>>("edges");

    const cols = 15;
    const spacingX = 280;
    const spacingY = 190;

    for (let i = 0; i < nodeCount; i += 1) {
      const id = `bench-note-${i + 1}`;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const itemMap = new Y.Map<unknown>();
      itemMap.set("id", id);
      itemMap.set("type", "note");
      itemMap.set("x", col * spacingX + 40);
      itemMap.set("y", row * spacingY + 40);
      itemMap.set("width", 240);
      itemMap.set("height", 150);
      itemMap.set("title", `Catatan #${i + 1}`);
      itemMap.set("createdBy", "benchmark-user");
      itemMap.set("createdByName", "Benchmark");
      itemMap.set("isAgent", i % 10 === 0);
      itemMap.set("createdAt", now);
      itemMap.set("updatedAt", now);
      itemMap.set("deleted", false);
      itemMap.set("deletedAt", 0);
      itemMap.set("votes", new Y.Map<boolean>());

      const text = new Y.Text();
      text.insert(0, `Isi catatan uji performa #${i + 1} untuk validasi kanvas 300 item.`);
      itemMap.set("text", text);

      items.set(id, itemMap);
    }

    const cappedEdges = Math.min(edgeCount, Math.max(0, nodeCount - 1));
    for (let i = 0; i < cappedEdges; i += 1) {
      const edgeId = `bench-edge-${i + 1}`;
      const fromId = `bench-note-${i + 1}`;
      const toId = `bench-note-${((i + 1) % nodeCount) + 1}`;
      const edgeMap = new Y.Map<unknown>();
      edgeMap.set("id", edgeId);
      edgeMap.set("from", fromId);
      edgeMap.set("to", toId);
      edgeMap.set("label", i % 5 === 0 ? "terkait" : "");
      edgeMap.set("createdBy", "benchmark-user");
      edgeMap.set("deleted", false);
      edgeMap.set("deletedAt", 0);
      edgeMap.set("deletedWithItem", "");
      edges.set(edgeId, edgeMap);
    }
  }, "benchmark-seed");

  const encoded = Y.encodeStateAsUpdate(doc);
  const populateMs = performance.now() - start;

  return {
    nodeCount,
    edgeCount: Math.min(edgeCount, Math.max(0, nodeCount - 1)),
    populateMs,
    encodedStateBytes: encoded.byteLength,
  };
}
