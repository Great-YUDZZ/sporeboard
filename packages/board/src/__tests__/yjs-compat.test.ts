import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { DOC_SCHEMA_VERSION } from "@sporeboard/shared";
import { populateBenchmarkBoard } from "../benchmark.js";

describe("Yjs CRDT schema v1 dan benchmark 300 item", () => {
  it("menggabungkan editan offline 2 perangkat pada Y.Text tanpa kehilangan teks", () => {
    const seedDoc = new Y.Doc();
    seedDoc.transact(() => {
      seedDoc.getMap("meta").set("schemaVersion", DOC_SCHEMA_VERSION);
      const item = new Y.Map<unknown>();
      item.set("id", "note-shared");
      item.set("type", "note");
      const text = new Y.Text();
      text.insert(0, "Ringkasan: ");
      item.set("text", text);
      seedDoc.getMap("items").set("note-shared", item);
    });
    const seedBytes = Y.encodeStateAsUpdate(seedDoc);

    const peerA = new Y.Doc();
    const peerB = new Y.Doc();
    Y.applyUpdate(peerA, seedBytes);
    Y.applyUpdate(peerB, seedBytes);

    // Kedua peer offline dan mengetik bersamaan pada note yang sama.
    peerA.transact(() => {
      const note = peerA.getMap<Y.Map<unknown>>("items").get("note-shared");
      const text = note?.get("text") as Y.Text;
      text.insert(text.length, "progres backend beres. ");
    });

    peerB.transact(() => {
      const note = peerB.getMap<Y.Map<unknown>>("items").get("note-shared");
      const text = note?.get("text") as Y.Text;
      text.insert(text.length, "desain hifa siap.");
    });

    // Tukar state vector dan diff seperti saat reconnect.
    const diffForB = Y.encodeStateAsUpdate(peerA, Y.encodeStateVector(peerB));
    const diffForA = Y.encodeStateAsUpdate(peerB, Y.encodeStateVector(peerA));
    Y.applyUpdate(peerB, diffForB);
    Y.applyUpdate(peerA, diffForA);

    const finalA = (
      peerA.getMap<Y.Map<unknown>>("items").get("note-shared")?.get("text") as Y.Text
    ).toString();
    const finalB = (
      peerB.getMap<Y.Map<unknown>>("items").get("note-shared")?.get("text") as Y.Text
    ).toString();

    expect(finalA).toBe(finalB);
    expect(finalA).toContain("Ringkasan: ");
    expect(finalA).toContain("progres backend beres. ");
    expect(finalA).toContain("desain hifa siap.");
  });

  it("membangun 300 node note dan 150 panah hifa dengan cepat dan ringkas", () => {
    const doc = new Y.Doc();
    const stats = populateBenchmarkBoard(doc, 300, 150);

    expect(stats.nodeCount).toBe(300);
    expect(stats.edgeCount).toBe(150);
    expect(doc.getMap("meta").get("schemaVersion")).toBe(DOC_SCHEMA_VERSION);
    expect(doc.getMap("items").size).toBe(300);
    expect(doc.getMap("edges").size).toBe(150);
    expect(stats.populateMs).toBeLessThan(1000);
    expect(stats.encodedStateBytes).toBeGreaterThan(0);
  });
});
