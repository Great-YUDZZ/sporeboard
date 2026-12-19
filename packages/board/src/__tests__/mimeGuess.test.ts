import { describe, expect, it } from "vitest";
import { mimeFromFileName } from "../media/mimeGuess.js";

describe("Tebakan MIME dari nama berkas", () => {
  it("mengenali ekstensi umum tanpa peduli huruf besar kecil", () => {
    expect(mimeFromFileName("foto.PNG")).toBe("image/png");
    expect(mimeFromFileName("video.mp4")).toBe("video/mp4");
    expect(mimeFromFileName("proposal.md")).toBe("text/markdown");
    expect(mimeFromFileName("data.csv")).toBe("text/csv");
  });

  it("mengenali dokumen kantor", () => {
    expect(mimeFromFileName("laporan.docx")).toContain("wordprocessingml");
    expect(mimeFromFileName("rekap.xlsx")).toContain("spreadsheetml");
  });

  it("jatuh ke octet-stream untuk ekstensi tak dikenal", () => {
    expect(mimeFromFileName("tanpa-ekstensi")).toBe("application/octet-stream");
    expect(mimeFromFileName("arsip.xyz")).toBe("application/octet-stream");
  });
});
