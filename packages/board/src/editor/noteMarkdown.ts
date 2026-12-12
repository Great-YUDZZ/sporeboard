import { syntaxTree } from "@codemirror/language";
import { EditorSelection, type EditorState, type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";

export type InlineFormatMarker = "**" | "*";

export interface ActiveNoteFormats {
  bold: boolean;
  italic: boolean;
}

const boldMark = Decoration.mark({ class: "sb-md-bold" });
const italicMark = Decoration.mark({ class: "sb-md-italic" });
const mutedMarkerMark = Decoration.mark({ class: "sb-md-marker" });
const hiddenMarker = Decoration.replace({});

function countStarsLeft(doc: EditorState["doc"], pos: number): number {
  let count = 0;
  let cursor = pos;
  while (cursor > 0 && doc.sliceString(cursor - 1, cursor) === "*") {
    count++;
    cursor--;
  }
  return count;
}

function countStarsRight(doc: EditorState["doc"], pos: number): number {
  let count = 0;
  let cursor = pos;
  const len = doc.length;
  while (cursor < len && doc.sliceString(cursor, cursor + 1) === "*") {
    count++;
    cursor++;
  }
  return count;
}

function isWordChar(ch: string): boolean {
  return /[\p{L}\p{N}_-]/u.test(ch);
}

function expandWordAt(doc: EditorState["doc"], pos: number): { from: number; to: number } | null {
  const line = doc.lineAt(pos);
  const offset = pos - line.from;
  const text = line.text;
  let start = offset;
  let end = offset;

  while (start > 0 && isWordChar(text[start - 1])) {
    start--;
  }
  while (end < text.length && isWordChar(text[end])) {
    end++;
  }
  if (start === end) return null;
  return { from: line.from + start, to: line.from + end };
}

function hasOuterMarker(leftStars: number, rightStars: number, marker: InlineFormatMarker): boolean {
  if (marker === "**") {
    return leftStars >= 2 && rightStars >= 2;
  }
  return leftStars % 2 === 1 && rightStars % 2 === 1;
}

// Toggle format bold (**) atau italic (*) pada seleksi saat ini atau kata di posisi kursor.
// Penghitungan jumlah tanda * kiri-kanan memastikan kombinasi ***bold+italic*** tetap akurat.
export function toggleInlineMarkdown(view: EditorView, marker: InlineFormatMarker): boolean {
  const mLen = marker.length;
  const { state } = view;
  const doc = state.doc;

  const transaction = state.changeByRange((range) => {
    let from = range.from;
    let to = range.to;

    // Jika kursor kosong tepat di dalam marker kosong (misal **|** atau *|*), hapus marker kosong tersebut.
    if (from === to) {
      const leftStars = countStarsLeft(doc, from);
      const rightStars = countStarsRight(doc, to);
      if (hasOuterMarker(leftStars, rightStars, marker)) {
        const charBeforeOuter = from - mLen > 0 ? doc.sliceString(from - mLen - 1, from - mLen) : "";
        const charAfterOuter = to + mLen < doc.length ? doc.sliceString(to + mLen, to + mLen + 1) : "";
        const looksEmptyPair = !isWordChar(charBeforeOuter) && !isWordChar(charAfterOuter);
        if (looksEmptyPair) {
          return {
            changes: [
              { from: from - mLen, to: from, insert: "" },
              { from: to, to: to + mLen, insert: "" },
            ],
            range: EditorSelection.cursor(from - mLen),
          };
        }
      }

      const word = expandWordAt(doc, from);
      if (!word) {
        return {
          changes: { from, to, insert: `${marker}${marker}` },
          range: EditorSelection.cursor(from + mLen),
        };
      }
      from = word.from;
      to = word.to;
    }

    // Jika user ikut menyeleksi tanda * di tepi, cek apakah bisa langsung di-unwrap.
    const selectedText = doc.sliceString(from, to);
    let innerLeftStars = 0;
    while (innerLeftStars < selectedText.length && selectedText[innerLeftStars] === "*") {
      innerLeftStars++;
    }
    let innerRightStars = 0;
    while (
      innerRightStars < selectedText.length - innerLeftStars &&
      selectedText[selectedText.length - 1 - innerRightStars] === "*"
    ) {
      innerRightStars++;
    }

    const innerContent = selectedText.slice(innerLeftStars, selectedText.length - innerRightStars);
    if (
      innerContent.length > 0 &&
      hasOuterMarker(innerLeftStars, innerRightStars, marker) &&
      !innerContent.includes("\n")
    ) {
      return {
        changes: [
          { from, to: from + mLen, insert: "" },
          { from: to - mLen, to, insert: "" },
        ],
        range: EditorSelection.range(from, to - mLen * 2),
      };
    }

    const leftStars = countStarsLeft(doc, from);
    const rightStars = countStarsRight(doc, to);
    if (hasOuterMarker(leftStars, rightStars, marker)) {
      return {
        changes: [
          { from: from - mLen, to: from, insert: "" },
          { from: to, to: to + mLen, insert: "" },
        ],
        range: EditorSelection.range(from - mLen, to - mLen),
      };
    }

    return {
      changes: [
        { from, to: from, insert: marker },
        { from: to, to: to, insert: marker },
      ],
      range: EditorSelection.range(from + mLen, to + mLen),
    };
  });

  view.dispatch(transaction, { userEvent: "input.format" });
  return true;
}

export function getActiveNoteFormats(state: EditorState): ActiveNoteFormats {
  const { from, to } = state.selection.main;
  let bold = false;
  let italic = false;

  const tree = syntaxTree(state);
  const probePos = from === to ? from : Math.min(from + 1, to);
  let node: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(probePos, -1);
  while (node) {
    if (node.name === "StrongEmphasis") bold = true;
    if (node.name === "Emphasis") italic = true;
    node = node.parent;
  }

  // Fallback untuk marker kosong yang belum ter-parse Lezer sebagai Emphasis (misal **|** atau *|*).
  if (from === to) {
    const leftStars = countStarsLeft(state.doc, from);
    const rightStars = countStarsRight(state.doc, to);
    if (!bold && leftStars >= 2 && rightStars >= 2) bold = true;
    if (!italic && leftStars % 2 === 1 && rightStars % 2 === 1) italic = true;
  }

  return { bold, italic };
}

function selectionTouchesRange(state: EditorState, from: number, to: number): boolean {
  for (const r of state.selection.ranges) {
    if (r.from <= to && r.to >= from) {
      return true;
    }
  }
  return false;
}

function buildLivePreviewDecorations(view: EditorView): DecorationSet {
  const { state } = view;
  const isEditable = state.facet(EditorView.editable);
  const showActiveMarkers = isEditable && view.hasFocus;
  const tree = syntaxTree(state);
  const decos: Range<Decoration>[] = [];

  for (const { from, to } of view.visibleRanges) {
    tree.iterate({
      from,
      to,
      enter(node) {
        if (node.name === "StrongEmphasis") {
          decos.push(boldMark.range(node.from, node.to));
          return;
        }
        if (node.name === "Emphasis") {
          decos.push(italicMark.range(node.from, node.to));
          return;
        }
        if (node.name === "EmphasisMark") {
          const parent = node.node.parent;
          if (!parent || (parent.name !== "StrongEmphasis" && parent.name !== "Emphasis")) {
            return;
          }
          if (showActiveMarkers && selectionTouchesRange(state, parent.from, parent.to)) {
            decos.push(mutedMarkerMark.range(node.from, node.to));
          } else {
            decos.push(hiddenMarker.range(node.from, node.to));
          }
        }
      },
    });
  }

  return Decoration.set(decos, true);
}

// Extension Live Preview ala Obsidian: teks **bold** dan *italic* tampil bersih tanpa
// simbol Markdown saat dibaca, lalu memunculkan simbol halus saat kursor masuk untuk menyunting.
export const noteLivePreviewExtension: Extension = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildLivePreviewDecorations(view);
    }

    update(update: ViewUpdate) {
      const editableChanged =
        update.startState.facet(EditorView.editable) !== update.state.facet(EditorView.editable);
      const treeChanged = syntaxTree(update.startState) !== syntaxTree(update.state);
      if (
        update.docChanged ||
        update.viewportChanged ||
        update.selectionSet ||
        update.focusChanged ||
        editableChanged ||
        treeChanged
      ) {
        this.decorations = buildLivePreviewDecorations(update.view);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  },
);
