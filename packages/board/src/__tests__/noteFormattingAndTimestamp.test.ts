import { describe, expect, it } from "vitest";
import { EditorSelection, EditorState, type TransactionSpec } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import type { EditorView } from "@codemirror/view";
import { toggleInlineMarkdown } from "../editor/noteMarkdown.js";
import {
  buildItemTimestampDisplay,
  formatCompactTimestamp,
  isItemEdited,
} from "../components/ItemTimestampTag.js";
import { noteItemKind } from "../items/NoteNode.js";
import { ItemKindRegistry } from "../registry.js";
import { SporeBoardDoc, type BoardAuthor } from "../yjs/doc.js";

// Harness ringan EditorView untuk menguji fungsi transaksi CodeMirror di lingkungan Node.
function createEditorHarness(doc: string, from: number, to = from) {
  let state = EditorState.create({
    doc,
    selection: EditorSelection.range(from, to),
    extensions: [markdown()],
  });
  const fakeView = {
    get state() {
      return state;
    },
    dispatch(...specs: TransactionSpec[]) {
      state = state.update(...specs).state;
    },
  } as unknown as EditorView;

  return {
    view: fakeView,
    text: () => state.doc.toString(),
    selection: () => ({ from: state.selection.main.from, to: state.selection.main.to }),
  };
}

describe("noteMarkdown toggleInlineMarkdown", () => {
  it("membungkus dan melepas bold (**) pada teks terseleksi", () => {
    const h = createEditorHarness("halo dunia", 5, 10);
    toggleInlineMarkdown(h.view, "**");
    expect(h.text()).toBe("halo **dunia**");
    expect(h.selection()).toEqual({ from: 7, to: 12 });

    toggleInlineMarkdown(h.view, "**");
    expect(h.text()).toBe("halo dunia");
    expect(h.selection()).toEqual({ from: 5, to: 10 });
  });

  it("membungkus dan melepas italic (*) secara mandiri dari bold (***)", () => {
    const h = createEditorHarness("halo **dunia**", 7, 12);
    // Tambah italic pada teks yang sudah bold -> ***dunia***
    toggleInlineMarkdown(h.view, "*");
    expect(h.text()).toBe("halo ***dunia***");

    // Lepas bold saja -> *dunia*
    toggleInlineMarkdown(h.view, "**");
    expect(h.text()).toBe("halo *dunia*");

    // Lepas italic -> dunia
    toggleInlineMarkdown(h.view, "*");
    expect(h.text()).toBe("halo dunia");
  });

  it("memformat kata di posisi kursor ketika seleksi kosong", () => {
    const h = createEditorHarness("catatan penting", 10);
    toggleInlineMarkdown(h.view, "**");
    expect(h.text()).toBe("catatan **penting**");
  });

  it("menyisipkan dan menghapus marker kosong di area spasi", () => {
    const h = createEditorHarness("halo ", 5);
    toggleInlineMarkdown(h.view, "*");
    expect(h.text()).toBe("halo **");
    expect(h.selection()).toEqual({ from: 6, to: 6 });

    toggleInlineMarkdown(h.view, "*");
    expect(h.text()).toBe("halo ");
    expect(h.selection()).toEqual({ from: 5, to: 5 });
  });
});

describe("ItemTimestampTag helpers", () => {
  const author: BoardAuthor = {
    userId: "u1",
    name: "Yuda",
    color: "#3F7D58",
    isAgent: false,
  };

  it("membedakan item baru dan item yang sudah diedit", () => {
    const created = new Date(2026, 11, 12, 16, 55).getTime();
    const sameMoment = created + 400;
    const edited = new Date(2026, 11, 12, 17, 12).getTime();

    expect(isItemEdited(created, sameMoment)).toBe(false);
    expect(isItemEdited(created, edited)).toBe(true);

    const fresh = buildItemTimestampDisplay(created, sameMoment, created);
    expect(fresh).not.toBeNull();
    expect(fresh?.edited).toBe(false);
    expect(fresh?.label).toBe("12 Des, 16:55");
    expect(fresh?.tooltip).toBe("Ditambahkan: 12 Des 2026, 16:55");

    const updated = buildItemTimestampDisplay(created, edited, edited);
    expect(updated).not.toBeNull();
    expect(updated?.edited).toBe(true);
    expect(updated?.label).toBe("Diedit 12 Des, 17:12");
    expect(updated?.tooltip).toBe(
      "Ditambahkan: 12 Des 2026, 16:55\nDiedit: 12 Des 2026, 17:12",
    );
  });

  it("menyertakan tahun jika berbeda dengan tahun berjalan dan aman saat kosong", () => {
    const past = new Date(2025, 0, 5, 9, 4).getTime();
    const now = new Date(2026, 11, 12, 16, 55).getTime();
    expect(formatCompactTimestamp(past, now)).toBe("5 Jan 2025, 09:04");
    expect(buildItemTimestampDisplay(0, 0, now)).toBeNull();
  });

  it("moveItem dan resizeItem tidak mengubah updatedAt, sementara konten memperbaruinya tanpa mengotori undo", () => {
    const reg = new ItemKindRegistry();
    reg.register(noteItemKind);
    const boardDoc = new SporeBoardDoc("b-ts-test");
    const { id, map } = reg.createItemYMap("note", { x: 10, y: 20 }, author, {
      title: "Catatan uji",
    });
    boardDoc.insertItemMap(id, map);
    const initialUpdatedAt = Number(map.get("updatedAt"));

    boardDoc.moveItem(id, 120, 240);
    boardDoc.resizeItem(id, 340, 220);
    expect(Number(map.get("updatedAt"))).toBe(initialUpdatedAt);

    boardDoc.undoManager.clear();
    const bumped = initialUpdatedAt + 5000;
    boardDoc.touchItemContentUpdatedAt(id, bumped);
    expect(Number(map.get("updatedAt"))).toBe(bumped);
    expect(boardDoc.canUndo()).toBe(false);

    boardDoc.destroy();
  });
});
