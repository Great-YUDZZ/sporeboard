import { describe, expect, it } from "vitest";
import {
  buildFileTree,
  countTreeFiles,
  entriesFromFiles,
  formatFileSize,
  MAX_FILE_TREE_ENTRIES,
} from "../items/fileTreeModel.js";

const source = (path: string, size = 10) => ({
  name: path.split("/").pop() ?? path,
  size,
  webkitRelativePath: `project/${path}`,
});

describe("Model file tree project", () => {
  it("membangun entri relatif dan melewati folder dependency", () => {
    const parsed = entriesFromFiles([
      source("src/main.ts", 100),
      source("node_modules/lib/index.js", 200),
      source(".git/config", 5),
      source("README.md", 30),
    ]);
    expect(parsed.rootName).toBe("project");
    expect(parsed.entries.map((e) => e.path)).toEqual(["README.md", "src/main.ts"]);
    expect(parsed.skipped).toBe(2);
  });

  it("menerima berkas tanpa webkitRelativePath", () => {
    const parsed = entriesFromFiles([{ name: "catatan.md", size: 12 }]);
    expect(parsed.rootName).toBe("Project");
    expect(parsed.entries).toEqual([{ path: "catatan.md", size: 12 }]);
  });

  it("menyusun pohon folder dengan folder selalu di atas", () => {
    const tree = buildFileTree([
      { path: "src/b.ts", size: 1 },
      { path: "src/a.ts", size: 2 },
      { path: "README.md", size: 3 },
    ]);
    expect(tree.map((n) => n.name)).toEqual(["src", "README.md"]);
    const src = tree[0];
    expect(src.isDir).toBe(true);
    expect(src.children.map((n) => n.name)).toEqual(["a.ts", "b.ts"]);
    expect(tree[1].isDir).toBe(false);
    expect(tree[1].size).toBe(3);
    expect(countTreeFiles(tree)).toBe(3);
  });

  it("membatasi jumlah entri yang disimpan", () => {
    const many = Array.from({ length: MAX_FILE_TREE_ENTRIES + 100 }, (_, i) => source(`f${i}.ts`));
    const parsed = entriesFromFiles(many);
    expect(parsed.entries).toHaveLength(MAX_FILE_TREE_ENTRIES);
    expect(parsed.skipped).toBe(100);
  });

  it("memformat ukuran berkas", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});
