import { useEffect, useRef } from "react";
import * as Y from "yjs";
import type { Awareness } from "y-protocols/awareness";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder as cmPlaceholder } from "@codemirror/view";
import { defaultKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { yCollab } from "y-codemirror.next";

export interface CollaborativeNoteEditorProps {
  yText: Y.Text;
  awareness?: Awareness | null;
  undoManager?: Y.UndoManager | null;
  placeholderText?: string;
  readOnly?: boolean;
  interactive?: boolean;
  onFocusChange?: (focused: boolean) => void;
}

// Editor ringan CodeMirror 6 terikat langsung ke Y.Text via y-codemirror.next
// sehingga dua pengguna dapat mengetik bersamaan pada note yang sama tanpa konflik.
export function CollaborativeNoteEditor({
  yText,
  awareness = null,
  undoManager = null,
  placeholderText = "Tulis catatan, ide, atau ringkasan...",
  readOnly = false,
  interactive = true,
  onFocusChange,
}: CollaborativeNoteEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const focusCbRef = useRef(onFocusChange);
  focusCbRef.current = onFocusChange;

  useEffect(() => {
    const parent = hostRef.current;
    if (!parent) return;

    const focusListeners = EditorView.domEventHandlers({
      focus: () => {
        focusCbRef.current?.(true);
        return false;
      },
      blur: () => {
        focusCbRef.current?.(false);
        return false;
      },
    });

    const extensions = [
      keymap.of(defaultKeymap),
      markdown(),
      EditorView.lineWrapping,
      cmPlaceholder(placeholderText),
      EditorState.readOnly.of(readOnly),
      focusListeners,
      yCollab(yText, awareness ?? null, {
        undoManager: undoManager ?? false,
      }),
    ];

    const state = EditorState.create({
      doc: yText.toString(),
      extensions,
    });

    const view = new EditorView({
      state,
      parent,
    });

    return () => {
      focusCbRef.current?.(false);
      view.destroy();
    };
  }, [yText, awareness, undoManager, placeholderText, readOnly]);

  return (
    <div
      ref={hostRef}
      className={interactive ? "sb-cm-host nodrag nopan nowheel" : "sb-cm-host"}
      style={interactive ? undefined : { pointerEvents: "none" }}
      onPointerDown={interactive ? (e) => e.stopPropagation() : undefined}
    />
  );
}
