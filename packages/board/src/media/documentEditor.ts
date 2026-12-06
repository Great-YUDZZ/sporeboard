import * as Y from "yjs";
import DOMPurify from "dompurify";
import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from "docx";
import type { DocumentPreviewKind, SpreadsheetSheet } from "./documentPreview.js";

export type EditableDocumentKind = "docx" | "xlsx" | "csv" | "text";

export interface EditableDocumentData {
  kind: EditableDocumentKind;
  text?: string;
  isMarkdown?: boolean;
  html?: string;
  sheets?: SpreadsheetSheet[];
}

export interface FileVersionEntry {
  fileHash: string;
  fileName: string;
  fileSize: number;
  fileMime: string;
  savedAt: number;
  savedBy: string;
  savedByName: string;
}

export const MAX_FILE_VERSIONS = 10;
const MAX_EDITABLE_BYTES = 20 * 1024 * 1024;

export function isEditableDocumentKind(
  kind: DocumentPreviewKind,
): kind is EditableDocumentKind {
  return kind === "docx" || kind === "xlsx" || kind === "csv" || kind === "text";
}

function parseFullCsvRows(rawText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (rawText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && rawText[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length === 0) {
    return [[""]];
  }
  return rows;
}

function formatExcelCell(cell: unknown): string {
  if (cell === null || cell === undefined) return "";
  if (cell instanceof Date) {
    return cell.toISOString().slice(0, 10);
  }
  return String(cell);
}

export async function loadEditableDocument(
  fileUrl: string,
  fileName: string,
  kind: EditableDocumentKind,
): Promise<EditableDocumentData> {
  const resp = await fetch(fileUrl);
  if (!resp.ok) {
    throw new Error(`Gagal mengunduh berkas untuk disunting (HTTP ${resp.status}).`);
  }
  const arrayBuffer = await resp.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_EDITABLE_BYTES) {
    throw new Error("Ukuran berkas melebihi batas penyuntingan inline (20 MB).");
  }

  if (kind === "text") {
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(arrayBuffer);
    return {
      kind,
      text: decoded,
      isMarkdown: fileName.toLowerCase().endsWith(".md"),
    };
  }

  if (kind === "csv") {
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(arrayBuffer);
    const rows = parseFullCsvRows(decoded);
    return {
      kind,
      sheets: [{ name: "CSV", rows, truncated: false }],
    };
  }

  if (kind === "xlsx") {
    const excelMod = await import("read-excel-file/browser");
    const readXlsxFile = excelMod.default;
    const blob = new Blob([arrayBuffer]);
    const parsedSheets = await readXlsxFile(blob);
    const sheets: SpreadsheetSheet[] = parsedSheets.map((s) => ({
      name: s.sheet || "Sheet1",
      rows: s.data.length > 0
        ? s.data.map((r) => r.map(formatExcelCell))
        : [[""]],
      truncated: false,
    }));
    if (sheets.length === 0) {
      sheets.push({ name: "Sheet1", rows: [[""]], truncated: false });
    }
    return { kind, sheets };
  }

  // kind === "docx"
  const mammothMod = await import("mammoth");
  const mammoth = (mammothMod.default ?? mammothMod) as {
    convertToHtml: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
  };
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const cleanHtml = DOMPurify.sanitize(result.value || "<p></p>", {
    USE_PROFILES: { html: true },
  });
  return {
    kind,
    html: cleanHtml || "<p></p>",
  };
}

export function serializeTextToFile(
  text: string,
  fileName: string,
  fileMime: string,
): File {
  const mime = fileMime && fileMime !== "application/octet-stream"
    ? fileMime
    : fileName.toLowerCase().endsWith(".md")
      ? "text/markdown;charset=utf-8"
      : "text/plain;charset=utf-8";
  return new File([text], fileName, { type: mime });
}

function escapeCsvCell(raw: string): string {
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function serializeCsvToFile(rows: string[][], fileName: string): File {
  const lines = rows.map((row) => row.map((cell) => escapeCsvCell(cell ?? "")).join(","));
  return new File([lines.join("\n")], fileName, { type: "text/csv;charset=utf-8" });
}

export async function serializeSheetsToXlsxFile(
  sheets: SpreadsheetSheet[],
  fileName: string,
): Promise<File> {
  const mod = await import("write-excel-file/browser");
  const writeXlsxFile = mod.default;

  const safeSheets = sheets.length > 0 ? sheets : [{ name: "Sheet1", rows: [[""]], truncated: false }];

  const sheetPayload = safeSheets.map((sheet, idx) => ({
    sheet: sheet.name.trim() || `Sheet${idx + 1}`,
    data: sheet.rows.map((row) =>
      row.map((rawCell) => {
        const val = rawCell ?? "";
        const trimmed = val.trim();
        if (trimmed.startsWith("=") && trimmed.length > 1) {
          return {
            type: "Formula" as const,
            value: trimmed.slice(1),
          };
        }
        if (trimmed !== "" && /^-?\d+(\.\d+)?$/.test(trimmed)) {
          const num = Number(trimmed);
          if (Number.isFinite(num)) {
            return { type: Number, value: num };
          }
        }
        if (trimmed.toLowerCase() === "true") {
          return { type: Boolean, value: true };
        }
        if (trimmed.toLowerCase() === "false") {
          return { type: Boolean, value: false };
        }
        return { type: String, value: val };
      }),
    ),
  }));

  const blob = await writeXlsxFile(sheetPayload);

  return new File([blob as unknown as BlobPart], fileName, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

interface InlineRunStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  href?: string;
}

function collectInlineChildren(
  node: Node,
  style: InlineRunStyle,
  out: Array<TextRun | ExternalHyperlink>,
): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (!text) return;
    const run = new TextRun({
      text,
      bold: style.bold,
      italics: style.italics,
      underline: style.underline ? { type: UnderlineType.SINGLE } : undefined,
      strike: style.strike,
      font: style.code ? "Courier New" : undefined,
    });
    if (style.href) {
      out.push(
        new ExternalHyperlink({
          link: style.href,
          children: [run],
        }),
      );
    } else {
      out.push(run);
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    out.push(new TextRun({ text: "", break: 1 }));
    return;
  }

  const nextStyle: InlineRunStyle = { ...style };
  if (tag === "strong" || tag === "b") nextStyle.bold = true;
  if (tag === "em" || tag === "i") nextStyle.italics = true;
  if (tag === "u") nextStyle.underline = true;
  if (tag === "s" || tag === "del" || tag === "strike") nextStyle.strike = true;
  if (tag === "code") nextStyle.code = true;
  if (tag === "a") {
    const href = el.getAttribute("href") ?? "";
    if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) {
      nextStyle.href = href;
    }
  }

  for (const child of Array.from(el.childNodes)) {
    collectInlineChildren(child, nextStyle, out);
  }
}

function elementToParagraph(
  el: HTMLElement,
  opts?: {
    heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel];
    bulletLevel?: number;
    quote?: boolean;
  },
): Paragraph {
  const children: Array<TextRun | ExternalHyperlink> = [];
  for (const child of Array.from(el.childNodes)) {
    collectInlineChildren(child, {}, children);
  }
  if (children.length === 0) {
    children.push(new TextRun(""));
  }
  return new Paragraph({
    children,
    heading: opts?.heading,
    bullet: opts?.bulletLevel !== undefined ? { level: opts.bulletLevel } : undefined,
    indent: opts?.quote ? { left: 480 } : undefined,
    alignment: AlignmentType.LEFT,
  });
}

function tableElementToDocxTable(tableEl: HTMLElement): Table {
  const trEls = Array.from(tableEl.querySelectorAll("tr"));
  const rows = trEls.map((tr) => {
    const cellEls = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === "td" || c.tagName.toLowerCase() === "th",
    ) as HTMLElement[];

    const cells = (cellEls.length > 0 ? cellEls : [document.createElement("td")]).map((cellEl) => {
      const isHeader = cellEl.tagName.toLowerCase() === "th";
      const paragraphs: Paragraph[] = [];
      const blockKids = Array.from(cellEl.children).filter((c) =>
        ["p", "h1", "h2", "h3", "ul", "ol"].includes(c.tagName.toLowerCase()),
      ) as HTMLElement[];

      if (blockKids.length > 0) {
        for (const bk of blockKids) {
          paragraphs.push(elementToParagraph(bk));
        }
      } else {
        const runs: Array<TextRun | ExternalHyperlink> = [];
        for (const child of Array.from(cellEl.childNodes)) {
          collectInlineChildren(child, { bold: isHeader }, runs);
        }
        paragraphs.push(new Paragraph({ children: runs.length > 0 ? runs : [new TextRun("")] }));
      }
      return new TableCell({ children: paragraphs });
    });

    return new TableRow({ children: cells });
  });

  return new Table({
    rows: rows.length > 0 ? rows : [new TableRow({ children: [new TableCell({ children: [new Paragraph("")] })] })],
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}

export async function serializeHtmlToDocxFile(
  rawHtml: string,
  fileName: string,
): Promise<File> {
  const cleanHtml = DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
  const parser = new DOMParser();
  const parsed = parser.parseFromString(cleanHtml, "text/html");
  const blocks: Array<Paragraph | Table> = [];

  const processBlockNode = (node: Node, listDepth = 0) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent ?? "").trim();
      if (txt) blocks.push(new Paragraph({ children: [new TextRun(txt)] }));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    switch (tag) {
      case "h1":
        blocks.push(elementToParagraph(el, { heading: HeadingLevel.HEADING_1 }));
        break;
      case "h2":
        blocks.push(elementToParagraph(el, { heading: HeadingLevel.HEADING_2 }));
        break;
      case "h3":
        blocks.push(elementToParagraph(el, { heading: HeadingLevel.HEADING_3 }));
        break;
      case "h4":
      case "h5":
      case "h6":
        blocks.push(elementToParagraph(el, { heading: HeadingLevel.HEADING_4 }));
        break;
      case "p":
        blocks.push(elementToParagraph(el));
        break;
      case "blockquote":
        for (const child of Array.from(el.childNodes)) {
          if (child.nodeType === Node.ELEMENT_NODE) {
            blocks.push(elementToParagraph(child as HTMLElement, { quote: true }));
          } else if (child.nodeType === Node.TEXT_NODE && (child.textContent ?? "").trim()) {
            blocks.push(
              new Paragraph({
                children: [new TextRun({ text: child.textContent ?? "", italics: true })],
                indent: { left: 480 },
              }),
            );
          }
        }
        break;
      case "pre": {
        const lines = (el.textContent ?? "").split(/\r?\n/);
        for (const line of lines) {
          blocks.push(
            new Paragraph({
              children: [new TextRun({ text: line, font: "Courier New" })],
            }),
          );
        }
        break;
      }
      case "ul":
      case "ol":
        for (const li of Array.from(el.children)) {
          if (li.tagName.toLowerCase() !== "li") continue;
          const nestedLists = Array.from(li.children).filter(
            (c) => c.tagName.toLowerCase() === "ul" || c.tagName.toLowerCase() === "ol",
          );
          const clone = li.cloneNode(true) as HTMLElement;
          clone.querySelectorAll("ul, ol").forEach((nl) => nl.remove());
          blocks.push(elementToParagraph(clone, { bulletLevel: listDepth }));
          for (const nl of nestedLists) {
            processBlockNode(nl, Math.min(listDepth + 1, 4));
          }
        }
        break;
      case "table":
        blocks.push(tableElementToDocxTable(el));
        break;
      case "hr":
        blocks.push(new Paragraph({ children: [new TextRun("──────────")] }));
        break;
      default:
        blocks.push(elementToParagraph(el));
        break;
    }
  };

  for (const child of Array.from(parsed.body.childNodes)) {
    processBlockNode(child);
  }

  if (blocks.length === 0) {
    blocks.push(new Paragraph({ children: [new TextRun("")] }));
  }

  const doc = new Document({
    sections: [{ children: blocks }],
  });
  const blob = await Packer.toBlob(doc);
  return new File([blob], fileName, {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export function readFileVersionHistory(itemMap: Y.Map<unknown>): FileVersionEntry[] {
  const raw = itemMap.get("fileHistory");
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is FileVersionEntry =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as FileVersionEntry).fileHash === "string" &&
      typeof (item as FileVersionEntry).savedAt === "number",
  );
}

export function pushFileVersionHistory(
  itemMap: Y.Map<unknown>,
  previousEntry: FileVersionEntry,
): void {
  if (!previousEntry.fileHash) return;
  const existing = readFileVersionHistory(itemMap).filter(
    (entry) => entry.fileHash !== previousEntry.fileHash,
  );
  const next = [previousEntry, ...existing].slice(0, MAX_FILE_VERSIONS);
  itemMap.set("fileHistory", next);
}
