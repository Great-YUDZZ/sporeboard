import { useEffect, useMemo, useRef, useState } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { json } from "@codemirror/lang-json";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { rust } from "@codemirror/lang-rust";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { sporeCodeHighlighting } from "./codeHighlight.js";

export interface TextDocumentEditorProps {
  value: string;
  fileName: string;
  isMarkdown: boolean;
  readOnly: boolean;
  onChange: (nextValue: string) => void;
}

type MarkdownViewMode = "edit" | "split" | "preview";

function getLanguageExtension(fileName: string) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".md")) return markdown();
  if (lower.endsWith(".json")) return json();
  if (lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".xml") || lower.endsWith(".svg")) {
    return html();
  }
  if (lower.endsWith(".css")) return css();
  if (lower.endsWith(".js") || lower.endsWith(".jsx") || lower.endsWith(".ts") || lower.endsWith(".tsx")) {
    return javascript({ typescript: lower.endsWith(".ts") || lower.endsWith(".tsx") });
  }
  if (lower.endsWith(".py")) return python();
  if (lower.endsWith(".sql")) return sql();
  if (lower.endsWith(".rs")) return rust();
  return null;
}

export function TextDocumentEditor({
  value,
  fileName,
  isMarkdown,
  readOnly,
  onChange,
}: TextDocumentEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [viewMode, setViewMode] = useState<MarkdownViewMode>(isMarkdown ? "split" : "edit");

  useEffect(() => {
    setViewMode(isMarkdown ? "split" : "edit");
  }, [isMarkdown]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || viewMode === "preview") return;

    const langExt = getLanguageExtension(fileName);
    const extensions = [
      lineNumbers(),
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      sporeCodeHighlighting,
      EditorView.lineWrapping,
      EditorState.readOnly.of(readOnly),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChangeRef.current(update.state.doc.toString());
        }
      }),
      EditorView.theme({
        "&": {
          height: "100%",
          fontSize: "13px",
          fontFamily: "var(--sb-font-mono)",
          backgroundColor: "var(--sb-surface)",
          color: "var(--sb-ink)",
        },
        ".cm-scroller": {
          overflow: "auto",
          padding: "8px 0",
        },
        ".cm-gutters": {
          backgroundColor: "var(--sb-surface-2)",
          color: "var(--sb-muted)",
          borderRight: "1px solid var(--sb-border)",
        },
        ".cm-activeLine": {
          backgroundColor: "color-mix(in srgb, var(--sb-accent) 7%, transparent)",
        },
        ".cm-cursor": {
          borderLeftColor: "var(--sb-accent)",
        },
      }),
    ];
    if (langExt) extensions.push(langExt);

    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions,
      }),
      parent: host,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [fileName, readOnly, viewMode]);

  // Sinkronkan nilai eksternal (misal saat pulihkan versi) tanpa membuat ulang editor.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  const renderedMarkdownHtml = useMemo(() => {
    if (!isMarkdown || viewMode === "edit") return "";
    const rawHtml = marked.parse(value, { async: false }) as string;
    return DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
  }, [isMarkdown, value, viewMode]);

  return (
    <div className="sb-doc-text-wrap">
      {isMarkdown && (
        <div className="sb-doc-toolbar">
          <span className="sb-doc-toolbar-label">Tampilan Markdown</span>
          <div className="sb-doc-seg-group">
            {(["edit", "split", "preview"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`sb-doc-tool-btn ${viewMode === mode ? "is-active" : ""}`}
                onClick={() => setViewMode(mode)}
              >
                {mode === "edit" ? "Edit" : mode === "split" ? "Split" : "Pratinjau"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`sb-doc-text-grid ${isMarkdown && viewMode === "split" ? "is-split" : ""}`}>
        {viewMode !== "preview" && (
          <div ref={hostRef} className="sb-doc-cm-host" />
        )}
        {isMarkdown && viewMode !== "edit" && (
          <div
            className="sb-doc-md-preview sb-docx-preview"
            dangerouslySetInnerHTML={{ __html: renderedMarkdownHtml }}
          />
        )}
      </div>
    </div>
  );
}
