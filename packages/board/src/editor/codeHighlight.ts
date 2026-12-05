import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

// Warna token sintaks memakai variabel CSS --sb-code-* yang didefinisikan per
// tema di board.css, sehingga item kode mengikuti Quiet Stone Paper (terang)
// dan Quiet Graphite Studio (gelap) tanpa editor tema terpisah.
const codeHighlightStyle = HighlightStyle.define([
  { tag: t.keyword, color: "var(--sb-code-keyword)" },
  { tag: [t.name, t.deleted, t.character, t.propertyName, t.macroName], color: "var(--sb-code-identifier)" },
  { tag: [t.function(t.variableName), t.labelName], color: "var(--sb-code-function)" },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: "var(--sb-code-constant)" },
  { tag: [t.definition(t.name), t.separator], color: "var(--sb-code-identifier)" },
  { tag: [t.typeName, t.className, t.number, t.changed, t.annotation, t.self, t.namespace], color: "var(--sb-code-type)" },
  { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp, t.link, t.special(t.string)], color: "var(--sb-code-operator)" },
  { tag: [t.meta, t.comment], color: "var(--sb-code-comment)", fontStyle: "italic" },
  { tag: t.strong, fontWeight: "bold" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.strikethrough, textDecoration: "line-through" },
  { tag: t.link, color: "var(--sb-code-link)", textDecoration: "underline" },
  { tag: t.heading, fontWeight: "bold", color: "var(--sb-code-keyword)" },
  { tag: [t.atom, t.bool, t.special(t.variableName)], color: "var(--sb-code-atom)" },
  { tag: [t.processingInstruction, t.string, t.inserted], color: "var(--sb-code-string)" },
  { tag: t.invalid, color: "var(--sb-status-danger)" },
]);

export const sporeCodeHighlighting = syntaxHighlighting(codeHighlightStyle);
