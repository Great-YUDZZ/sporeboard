import type { Extension } from "@codemirror/state";
import { StreamLanguage } from "@codemirror/language";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { rust } from "@codemirror/lang-rust";
import { sql } from "@codemirror/lang-sql";
import { go } from "@codemirror/legacy-modes/mode/go";
import { shell } from "@codemirror/legacy-modes/mode/shell";

// Registry bahasa untuk item kode. Untuk menambah bahasa baru, tambahkan satu
// entri di sini dan pasang paket grammar-nya. Lihat dokumentasi vault
// "Panduan Menambah Bahasa Highlight" untuk langkah lengkapnya.
export interface CodeLanguageDefinition {
  id: string;
  label: string;
  extension: () => Extension;
}

export const CODE_LANGUAGES: readonly CodeLanguageDefinition[] = [
  { id: "plaintext", label: "Plaintext", extension: () => [] },
  { id: "javascript", label: "JavaScript", extension: () => javascript() },
  { id: "typescript", label: "TypeScript", extension: () => javascript({ typescript: true }) },
  { id: "jsx", label: "JavaScript JSX", extension: () => javascript({ jsx: true }) },
  { id: "tsx", label: "TypeScript TSX", extension: () => javascript({ jsx: true, typescript: true }) },
  { id: "html", label: "HTML", extension: () => html() },
  { id: "css", label: "CSS", extension: () => css() },
  { id: "json", label: "JSON", extension: () => json() },
  { id: "python", label: "Python", extension: () => python() },
  { id: "go", label: "Go", extension: () => StreamLanguage.define(go) },
  { id: "rust", label: "Rust", extension: () => rust() },
  { id: "sql", label: "SQL", extension: () => sql() },
  { id: "bash", label: "Bash", extension: () => StreamLanguage.define(shell) },
];

export const DEFAULT_CODE_LANGUAGE = "javascript";

const FALLBACK_CODE_LANGUAGE = "plaintext";

export function findCodeLanguage(id: string): CodeLanguageDefinition | undefined {
  const normalized = id.trim().toLowerCase();
  return CODE_LANGUAGES.find((lang) => lang.id === normalized);
}

// Menormalkan nilai bahasa dari Y.Map atau input agent. Bahasa tak dikenal
// jatuh ke plaintext agar tidak menampilkan highlight yang salah.
export function normalizeCodeLanguage(raw: unknown): string {
  const id = String(raw ?? "").trim().toLowerCase();
  return findCodeLanguage(id)?.id ?? FALLBACK_CODE_LANGUAGE;
}

export function codeLanguageExtension(id: string): Extension {
  const lang = findCodeLanguage(id) ?? CODE_LANGUAGES[0];
  return lang.extension();
}

// Pemetaan ekstensi berkas ke bahasa yang sudah terdaftar, dipakai saat
// membuat kartu Kode dari file project pada kartu file tree.
const LANGUAGE_BY_EXTENSION: Record<string, string> = {
  ts: "typescript",
  mts: "typescript",
  cts: "typescript",
  tsx: "tsx",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "jsx",
  py: "python",
  go: "go",
  rs: "rust",
  sql: "sql",
  sh: "bash",
  bash: "bash",
  zsh: "bash",
  html: "html",
  htm: "html",
  css: "css",
  scss: "css",
  json: "json",
};

export function languageFromFileName(fileName: string): string {
  const extension = fileName.toLowerCase().split(".").pop() ?? "";
  const candidate = LANGUAGE_BY_EXTENSION[extension] ?? "plaintext";
  return findCodeLanguage(candidate)?.id ?? "plaintext";
}
