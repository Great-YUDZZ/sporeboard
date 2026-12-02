import { describe, expect, it } from "vitest";
import {
  computeTableIdealSize,
  detectPreviewKind,
  parseCsvRows,
  sanitizeDocxHtml,
} from "../media/documentPreview.js";

describe("documentPreview helper untuk Docs dan Excel inline", () => {
  it("mendeteksi jenis berkas docx, xlsx, csv, pdf, dan text dengan tepat", () => {
    expect(detectPreviewKind("laporan.docx", "")).toBe("docx");
    expect(detectPreviewKind("anggaran.xlsx", "")).toBe("xlsx");
    expect(detectPreviewKind("data.csv", "text/csv")).toBe("csv");
    expect(detectPreviewKind("manual.pdf", "application/pdf")).toBe("pdf");
    expect(detectPreviewKind("catatan.md", "text/markdown")).toBe("text");
    expect(detectPreviewKind("arsip.zip", "application/zip")).toBe("binary");
  });

  it("mengurai baris CSV termasuk kolom ber-tanda kutip dan menghitung ukuran ideal kartu", () => {
    const { rows, truncated } = parseCsvRows('Nama,Peran,Catatan\n"Yuda, A.",Dev,"Siap, oke"\nBudi,Desain,Selesai\n');
    expect(truncated).toBe(false);
    expect(rows).toEqual([
      ["Nama", "Peran", "Catatan"],
      ["Yuda, A.", "Dev", "Siap, oke"],
      ["Budi", "Desain", "Selesai"],
    ]);

    const size = computeTableIdealSize(rows);
    expect(size.width).toBeGreaterThanOrEqual(360);
    expect(size.height).toBeGreaterThanOrEqual(230);
  });

  it("mensanitasi HTML hasil konversi .docx dari script, iframe, dan atribut on*", () => {
    const dirty =
      '<p onclick="alert(1)">Halo</p><script>evil()</script><a href="javascript:alert(2)">Klik</a><iframe src="https://evil.test"></iframe>';
    const clean = sanitizeDocxHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("<iframe");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("Halo");
  });
});
