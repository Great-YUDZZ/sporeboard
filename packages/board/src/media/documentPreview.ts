export type DocumentPreviewKind = "docx" | "xlsx" | "csv" | "pdf" | "text" | "binary";

export interface SpreadsheetSheet {
  name: string;
  rows: string[][];
  truncated: boolean;
}

export interface DocumentPreviewResult {
  kind: DocumentPreviewKind;
  html?: string;
  text?: string;
  sheets?: SpreadsheetSheet[];
  pdfBlobUrl?: string;
  idealSize: { width: number; height: number };
}

const MAX_SHEET_ROWS = 150;
const MAX_SHEET_COLS = 24;
const MAX_TEXT_CHARS = 80_000;

export function detectPreviewKind(fileName: string, fileMime: string): DocumentPreviewKind {
  const lowerName = fileName.toLowerCase();
  const lowerMime = fileMime.toLowerCase();

  if (
    lowerName.endsWith(".docx") ||
    lowerMime.includes("wordprocessingml.document")
  ) {
    return "docx";
  }
  if (
    lowerName.endsWith(".xlsx") ||
    lowerMime.includes("spreadsheetml.sheet")
  ) {
    return "xlsx";
  }
  if (lowerName.endsWith(".csv") || lowerMime === "text/csv") {
    return "csv";
  }
  if (lowerName.endsWith(".pdf") || lowerMime === "application/pdf") {
    return "pdf";
  }
  if (
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md") ||
    lowerName.endsWith(".json") ||
    lowerName.endsWith(".log") ||
    lowerName.endsWith(".yml") ||
    lowerName.endsWith(".yaml") ||
    lowerName.endsWith(".xml") ||
    lowerMime.startsWith("text/")
  ) {
    return "text";
  }
  return "binary";
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function computeTableIdealSize(rows: string[][]): { width: number; height: number } {
  const rowCount = Math.max(1, rows.length);
  let colCount = 1;
  let maxCharWidth = 10;
  for (const row of rows.slice(0, 40)) {
    if (row.length > colCount) colCount = row.length;
    for (const cell of row) {
      if (cell.length > maxCharWidth) {
        maxCharWidth = Math.min(28, cell.length);
      }
    }
  }
  const colPx = clamp(maxCharWidth * 7.4 + 22, 86, 170);
  const width = clamp(colCount * colPx + 42, 360, 780);
  const height = clamp(rowCount * 30 + 136, 230, 620);
  return { width, height };
}

export function parseCsvRows(rawText: string): { rows: string[][]; truncated: boolean } {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let truncated = false;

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
      if (row.length < MAX_SHEET_COLS) row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && rawText[i + 1] === "\n") i++;
      if (row.length < MAX_SHEET_COLS) row.push(field.trim());
      field = "";
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
        if (rows.length >= MAX_SHEET_ROWS) {
          truncated = true;
          break;
        }
      }
      row = [];
    } else {
      field += ch;
    }
  }

  if (!truncated && (field.length > 0 || row.length > 0)) {
    if (row.length < MAX_SHEET_COLS) row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return { rows, truncated };
}

// Sanitasi ketat HTML hasil konversi .docx agar bebas script/iframe/event handler (anti-XSS).
export function sanitizeDocxHtml(rawHtml: string): string {
  if (typeof DOMParser === "undefined") {
    return rawHtml.replace(/<[^>]+>/g, " ").trim();
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, "text/html");
  const blockedTags = [
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "form",
    "input",
    "button",
    "link",
    "meta",
  ];
  for (const tag of blockedTags) {
    doc.body.querySelectorAll(tag).forEach((el) => el.remove());
  }
  doc.body.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith("on")) {
        el.removeAttribute(attr.name);
      } else if (
        (name === "href" || name === "src") &&
        (val.startsWith("javascript:") || val.startsWith("vbscript:") || val.startsWith("data:text/html"))
      ) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === "A") {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noreferrer noopener");
    }
  });
  return doc.body.innerHTML;
}

function formatCellValue(cell: unknown): string {
  if (cell === null || cell === undefined) return "";
  if (cell instanceof Date) {
    return cell.toLocaleDateString();
  }
  return String(cell);
}

export async function loadDocumentPreview(
  fileUrl: string,
  kind: DocumentPreviewKind,
): Promise<DocumentPreviewResult> {
  const resp = await fetch(fileUrl);
  if (!resp.ok) {
    throw new Error(`Gagal memuat pratinjau berkas (HTTP ${resp.status}).`);
  }
  const arrayBuffer = await resp.arrayBuffer();

  if (kind === "pdf") {
    const blob = new Blob([arrayBuffer], { type: "application/pdf" });
    return {
      kind,
      pdfBlobUrl: URL.createObjectURL(blob),
      idealSize: { width: 540, height: 620 },
    };
  }

  if (kind === "text") {
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(arrayBuffer);
    const trimmed = decoded.length > MAX_TEXT_CHARS
      ? `${decoded.slice(0, MAX_TEXT_CHARS)}\n\n... (dipotong untuk pratinjau)`
      : decoded;
    const lines = trimmed.split(/\r?\n/);
    const maxLineLen = lines.slice(0, 80).reduce((acc, l) => Math.max(acc, l.length), 24);
    return {
      kind,
      text: trimmed,
      idealSize: {
        width: clamp(maxLineLen * 7.2 + 64, 380, 680),
        height: clamp(lines.length * 22 + 120, 240, 580),
      },
    };
  }

  if (kind === "csv") {
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(arrayBuffer);
    const { rows, truncated } = parseCsvRows(decoded);
    return {
      kind,
      sheets: [{ name: "CSV", rows, truncated }],
      idealSize: computeTableIdealSize(rows),
    };
  }

  if (kind === "xlsx") {
    const excelMod = await import("read-excel-file/browser");
    const readXlsxFile = excelMod.default;
    const blob = new Blob([arrayBuffer]);
    const parsedSheets = await readXlsxFile(blob);
    const sheets: SpreadsheetSheet[] = parsedSheets.slice(0, 8).map((s) => {
      const truncated = s.data.length > MAX_SHEET_ROWS;
      const sliced = s.data.slice(0, MAX_SHEET_ROWS).map((r) =>
        r.slice(0, MAX_SHEET_COLS).map(formatCellValue),
      );
      return {
        name: s.sheet || "Sheet1",
        rows: sliced,
        truncated,
      };
    });

    const firstRows = sheets[0]?.rows ?? [[]];
    return {
      kind,
      sheets,
      idealSize: computeTableIdealSize(firstRows),
    };
  }

  if (kind === "docx") {
    const mammothMod = await import("mammoth");
    const mammoth = (mammothMod.default ?? mammothMod) as {
      convertToHtml: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
    };
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const cleanHtml = sanitizeDocxHtml(result.value || "");
    const plainLen = cleanHtml.replace(/<[^>]+>/g, " ").trim().length;
    const width = plainLen > 600 ? 600 : 480;
    const height = clamp(Math.ceil(plainLen / 55) * 24 + 180, 280, 620);
    return {
      kind,
      html: cleanHtml || "<p>(Dokumen kosong)</p>",
      idealSize: { width, height },
    };
  }

  return {
    kind: "binary",
    idealSize: { width: 280, height: 150 },
  };
}
