import { useEffect, useRef } from "react";
import * as Y from "yjs";
import type { Awareness } from "y-protocols/awareness";
import { Compartment, EditorState, Transaction } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from "@codemirror/view";
import { defaultKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, foldGutter, indentOnInput } from "@codemirror/language";
import { yCollab } from "y-codemirror.next";
import { codeLanguageExtension } from "./codeLanguage.js";
import { sporeCodeHighlighting } from "./codeHighlight.js";

export interface CollaborativeCodeEditorProps {
  yText: Y.Text;
  language: string;
  awareness?: Awareness | null;
  undoManager?: Y.UndoManager | null;
  placeholderText?: string;
  readOnly?: boolean;
  interactive?: boolean;
  onFocusChange?: (focused: boolean) => void;
  onLocalContentChange?: () => void;
}

// Editor kode kolaboratif berbasis CodeMirror 6. Bahasa dipasang lewat
// Compartment agar pergantian bahasa tidak me-reset binding yCollab, cursor,
// maupun riwayat undo dokumen.
export function CollaborativeCodeEditor({
  yText,
  language,
  awareness = null,
  undoManager = null,
  placeholderText = "Tulis kode di sini...",
  readOnly = false,
  interactive = true,
  onFocusChange,
  onLocalContentChange,
}: CollaborativeCodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const languageCompartmentRef = useRef(new Compartment());
  const editableCompartmentRef = useRef(new Compartment());
  const languageRef = useRef(language);
  languageRef.current = language;
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  const focusCbRef = useRef(onFocusChange);
  focusCbRef.current = onFocusChange;
  const contentChangeCbRef = useRef(onLocalContentChange);
  contentChangeCbRef.current = onLocalContentChange;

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

    const updateListener = EditorView.updateListener.of((update) => {
      if (!update.docChanged) return;
      const isLocalUserEdit = update.transactions.some(
        (tr) => tr.docChanged && Boolean(tr.annotation(Transaction.userEvent)),
      );
      if (isLocalUserEdit) {
        contentChangeCbRef.current?.();
      }
    });

    const state = EditorState.create({
      doc: yText.toString(),
      extensions: [
        lineNumbers(),
        foldGutter(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        bracketMatching(),
        indentOnInput(),
        keymap.of([...defaultKeymap, indentWithTab]),
        sporeCodeHighlighting,
        languageCompartmentRef.current.of(codeLanguageExtension(languageRef.current)),
        EditorView.contentAttributes.of({ "aria-label": "Editor kode", spellcheck: "false" }),
        EditorState.readOnly.of(readOnly),
        editableCompartmentRef.current.of(
          EditorView.editable.of(interactiveRef.current && !readOnly),
        ),
        focusListeners,
        updateListener,
        yCollab(yText, awareness ?? null, {
          undoManager: undoManager ?? false,
        }),
      ],
    });

    const view = new EditorView({ state, parent });
    viewRef.current = view;

    return () => {
      focusCbRef.current?.(false);
      view.destroy();
      viewRef.current = null;
    };
  }, [yText, awareness, undoManager, readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: languageCompartmentRef.current.reconfigure(codeLanguageExtension(language)),
    });
  }, [language]);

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
      className={interactive ? "sb-code-host is-interactive nodrag nopan" : "sb-code-host"}
      onPointerDown={interactive ? (e) => e.stopPropagation() : undefined}
    />
  );
}
