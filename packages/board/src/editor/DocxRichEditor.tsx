import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";

export interface DocxRichEditorProps {
  initialHtml: string;
  readOnly: boolean;
  onChange: (nextHtml: string) => void;
}

export function DocxRichEditor({
  initialHtml,
  readOnly,
  onChange,
}: DocxRichEditorProps) {
  const [, setSelectionTick] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          HTMLAttributes: {
            rel: "noreferrer noopener",
            target: "_blank",
          },
        },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: initialHtml,
    editable: !readOnly,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    onSelectionUpdate: () => {
      setSelectionTick((n) => n + 1);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== initialHtml) {
      editor.commands.setContent(initialHtml, { emitUpdate: false });
    }
  }, [editor, initialHtml]);

  if (!editor) {
    return <div className="sb-doc-skeleton" />;
  }

  const handleSetLink = () => {
    if (readOnly) return;
    const prev = String(editor.getAttributes("link").href ?? "");
    const url = window.prompt("Masukkan URL tautan (https://...):", prev || "https://");
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!/^https?:\/\//i.test(trimmed) && !/^mailto:/i.test(trimmed)) {
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  };

  return (
    <div className="sb-doc-rich-wrap">
      {!readOnly && (
        <div className="sb-doc-toolbar sb-doc-toolbar-wrap">
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("paragraph") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().setParagraph().run()}
          >
            Paragraf
          </button>
          {([1, 2, 3] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={`sb-doc-tool-btn ${editor.isActive("heading", { level: lvl }) ? "is-active" : ""}`}
              onClick={() => editor.chain().focus().toggleHeading({ level: lvl }).run()}
            >
              H{lvl}
            </button>
          ))}

          <span className="sb-doc-toolbar-sep" />

          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("bold") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("italic") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("underline") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <u>U</u>
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("strike") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <s>S</s>
          </button>

          <span className="sb-doc-toolbar-sep" />

          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("bulletList") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            Daftar
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("orderedList") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            Nomor
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("blockquote") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            Kutipan
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("codeBlock") ? "is-active" : ""}`}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            Kode
          </button>
          <button
            type="button"
            className={`sb-doc-tool-btn ${editor.isActive("link") ? "is-active" : ""}`}
            onClick={handleSetLink}
          >
            Tautan
          </button>

          <span className="sb-doc-toolbar-sep" />

          <button
            type="button"
            className="sb-doc-tool-btn"
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          >
            + Tabel
          </button>
          {editor.isActive("table") && (
            <>
              <button
                type="button"
                className="sb-doc-tool-btn"
                onClick={() => editor.chain().focus().addRowAfter().run()}
              >
                + Baris
              </button>
              <button
                type="button"
                className="sb-doc-tool-btn"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              >
                + Kolom
              </button>
              <button
                type="button"
                className="sb-doc-tool-btn sb-doc-tool-btn-danger"
                onClick={() => editor.chain().focus().deleteTable().run()}
              >
                Hapus Tabel
              </button>
            </>
          )}

          <span className="sb-doc-toolbar-sep" />

          <button
            type="button"
            className="sb-doc-tool-btn"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            Undo
          </button>
          <button
            type="button"
            className="sb-doc-tool-btn"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            Redo
          </button>
        </div>
      )}

      <div className="sb-doc-rich-surface">
        <EditorContent editor={editor} className="sb-tiptap-editor" />
      </div>
    </div>
  );
}
