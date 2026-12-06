import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  isEditableDocumentKind,
  pushFileVersionHistory,
  readFileVersionHistory,
  serializeCsvToFile,
  serializeHtmlToDocxFile,
  serializeTextToFile,
} from "../media/documentEditor.js";
import { colIndexToLabel, evaluateSpreadsheetCell } from "../media/spreadsheetFormula.js";

describe("spreadsheetFormula", () => {
  it("mengonversi indeks kolom ke label huruf Excel", () => {
    expect(colIndexToLabel(0)).toBe("A");
    expect(colIndexToLabel(25)).toBe("Z");
    expect(colIndexToLabel(26)).toBe("AA");
  });

  it("mengevaluasi formula SUM, AVERAGE, COUNT, MIN, MAX, dan aritmatika", () => {
    const grid = [
      ["10", "20", "=A1+B1*2"],
      ["30", "40", "=SUM(A1:B2)"],
      ["=AVERAGE(A1:B2)", "=COUNT(A1:B2)", "=MIN(A1:B2)+MAX(A1:B2)"],
    ];
    expect(evaluateSpreadsheetCell(grid, 0, 2)).toBe("50");
    expect(evaluateSpreadsheetCell(grid, 1, 2)).toBe("100");
    expect(evaluateSpreadsheetCell(grid, 2, 0)).toBe("25");
    expect(evaluateSpreadsheetCell(grid, 2, 1)).toBe("4");
    expect(evaluateSpreadsheetCell(grid, 2, 2)).toBe("50");
  });

  it("mendeteksi referensi siklik dan pembagian nol", () => {
    const grid = [
      ["=B1+1", "=A1+1"],
      ["10", "=A2/0"],
    ];
    expect(evaluateSpreadsheetCell(grid, 0, 0)).toBe("#CYCLE!");
    expect(evaluateSpreadsheetCell(grid, 1, 1)).toBe("#DIV/0!");
  });
});

async function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("FileReader error"));
    reader.readAsText(file);
  });
}

describe("documentEditor helpers", () => {
  it("memvalidasi jenis dokumen yang dapat disunting", () => {
    expect(isEditableDocumentKind("docx")).toBe(true);
    expect(isEditableDocumentKind("xlsx")).toBe(true);
    expect(isEditableDocumentKind("csv")).toBe(true);
    expect(isEditableDocumentKind("text")).toBe(true);
    expect(isEditableDocumentKind("pdf")).toBe(false);
    expect(isEditableDocumentKind("binary")).toBe(false);
  });

  it("menyerialisasi berkas teks, CSV, dan DOCX", async () => {
    const mdFile = serializeTextToFile("# Halo\n\nDunia", "catatan.md", "");
    expect(mdFile.name).toBe("catatan.md");
    expect(await readFileAsText(mdFile)).toContain("# Halo");

    const csvFile = serializeCsvToFile([["Nama", "Nilai"], ["A, B", "100"]], "data.csv");
    expect(await readFileAsText(csvFile)).toBe('Nama,Nilai\n"A, B",100');

    const docxFile = await serializeHtmlToDocxFile("<h1>Judul</h1><p>Isi <strong>tebal</strong></p>", "dokumen.docx");
    expect(docxFile.name).toBe("dokumen.docx");
    expect(docxFile.size).toBeGreaterThan(500);
  });

  it("menyimpan riwayat versi maksimal 10 entri di Y.Map", () => {
    const doc = new Y.Doc();
    const map = doc.getMap("item");
    for (let i = 1; i <= 12; i++) {
      pushFileVersionHistory(map, {
        fileHash: `hash-${i}`,
        fileName: "catatan.md",
        fileSize: 100 + i,
        fileMime: "text/markdown",
        savedAt: 1000 + i,
        savedBy: "u1",
        savedByName: "Yuda",
      });
    }
    const hist = readFileVersionHistory(map);
    expect(hist).toHaveLength(10);
    expect(hist[0].fileHash).toBe("hash-12");
    expect(hist[9].fileHash).toBe("hash-3");
  });
});
