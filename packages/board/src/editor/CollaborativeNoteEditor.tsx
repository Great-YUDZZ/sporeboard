import { useEffect, useRef } from "react";
import * as Y from "yjs";
import type { Awareness } from "y-protocols/awareness";
import { Compartment, EditorState } from "@codemirror/state";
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
  const viewRef = useRef<EditorView | null>(null);
  const editableCompartmentRef = useRef(new Compartment());
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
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
      editableCompartmentRef.current.of(
        EditorView.editable.of(interactiveRef.current && !readOnly),
      ),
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
    viewRef.current = view;

    return () => {
      focusCbRef.current?.(false);
      view.destroy();
      viewRef.current = null;
    };
  }, [yText, awareness, undoManager, placeholderText, readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: editableCompartmentRef.current.reconfigure(
        EditorView.editable.of(interactive && !readOnly),
      ),
    });
  }, [interactive, readOnly]);

  return (
    <div
      ref={hostRef}
      className={interactive ? "sb-cm-host is-interactive nodrag nopan" : "sb-cm-host"}
      onPointerDown={interactive ? (e) => e.stopPropagation() : undefined}
    />
  );
}
