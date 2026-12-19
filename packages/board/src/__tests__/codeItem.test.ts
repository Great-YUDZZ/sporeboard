import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { codeItemKind } from "../items/CodeNode.js";
import { ItemKindRegistry } from "../registry.js";
import { codeLanguageExtension, languageFromFileName, normalizeCodeLanguage } from "../editor/codeLanguage.js";
import type { BoardAuthor } from "../yjs/doc.js";

const author: BoardAuthor = {
  userId: "usr_a",
  name: "Yuda",
  color: "#26684E",
  isAgent: false,
};

function buildRegistry(): ItemKindRegistry {
  const registry = new ItemKindRegistry();
  registry.register(codeItemKind);
  return registry;
}

// Y.Map hanya bisa dibaca setelah diintegrasikan ke Y.Doc, sama seperti
// jalur produksi yang selalu memanggil boardDoc.insertItemMap lebih dulu.
function integrate(map: Y.Map<unknown>, id: string): void {
  const doc = new Y.Doc();
  doc.getMap("items").set(id, map);
}

describe("Item kode dan syntax highlighting", () => {
  it("membuat Y.Map code dengan bahasa default dan Y.Text kosong", () => {
    const registry = buildRegistry();
    const { id, map } = registry.createItemYMap("code", { x: 12, y: 24 }, author);
    integrate(map, id);

    expect(id.startsWith("code_")).toBe(true);
    expect(map.get("type")).toBe("code");
    expect(map.get("language")).toBe("javascript");
    expect(map.get("text")).toBeInstanceOf(Y.Text);
    expect(registry.serializeItemForAgent(map)).toContain("[code:javascript]");
  });

  it("menerima bahasa dari extra dan menolak bahasa yang tidak dikenal", () => {
    const registry = buildRegistry();
    const python = registry.createItemYMap("code", { x: 0, y: 0 }, author, {
      language: "python",
      text: "print('halo')",
    });
    integrate(python.map, python.id);
    expect(python.map.get("language")).toBe("python");
    expect((python.map.get("text") as Y.Text).toString()).toBe("print('halo')");

    const unknown = registry.createItemYMap("code", { x: 0, y: 0 }, author, { language: "kotlin" });
    integrate(unknown.map, unknown.id);
    expect(unknown.map.get("language")).toBe("javascript");
  });

  it("menormalkan bahasa tak dikenal ke plaintext saat membaca item lama", () => {
    expect(normalizeCodeLanguage("Rust")).toBe("rust");
    expect(normalizeCodeLanguage("kotlin")).toBe("plaintext");
    expect(normalizeCodeLanguage(undefined)).toBe("plaintext");
  });

  it("memetakan ekstensi berkas ke bahasa editor", () => {
    expect(languageFromFileName("main.ts")).toBe("typescript");
    expect(languageFromFileName("App.tsx")).toBe("tsx");
    expect(languageFromFileName("server.go")).toBe("go");
    expect(languageFromFileName("script.sh")).toBe("bash");
    expect(languageFromFileName("catatan.md")).toBe("plaintext");
    expect(languageFromFileName("tanpa-ekstensi")).toBe("plaintext");
  });

  it("menyediakan ekstensi grammar untuk semua bahasa terdaftar", () => {
    for (const id of ["plaintext", "javascript", "typescript", "html", "css", "json", "python", "go", "rust", "sql", "bash"]) {
      expect(() => codeLanguageExtension(id)).not.toThrow();
    }
  });

  it("menyertakan bahasa dan isi kode pada serialisasi untuk agent", () => {
    const registry = buildRegistry();
    const { id, map } = registry.createItemYMap("code", { x: 0, y: 0 }, author, {
      title: "Handler login",
      language: "go",
      text: "func main() {}",
    });
    integrate(map, id);
    expect(registry.serializeItemForAgent(map)).toBe("[code:go] Handler login: func main() {}");
  });
});
