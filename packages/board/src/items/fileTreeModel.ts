// Model struktur project untuk kartu file tree. Sumbernya bisa FileList dari
// input folder (web dan desktop) atau daftar path dari masa depan integrasi fs.

export interface FileTreeSource {
  name: string;
  size: number;
  webkitRelativePath?: string;
}

export interface FileTreeEntry {
  // Path relatif terhadap folder root, mis. "src/main.ts".
  path: string;
  size: number;
}

export interface FileTreeNode {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  children: FileTreeNode[];
}

// Folder berat yang tidak berguna untuk dokumentasi project.
export const IGNORED_DIR_NAMES: ReadonlySet<string> = new Set([
  "node_modules",
  ".git",
  "dist",
  "target",
  "build",
  ".next",
  ".cache",
  "coverage",
  "vendor",
  ".turbo",
]);

export const MAX_FILE_TREE_ENTRIES = 1200;

export interface ParsedFileTree {
  rootName: string;
  entries: FileTreeEntry[];
  skipped: number;
}

// Mengubah daftar file dari input folder menjadi entri relatif terhadap root,
// melewati folder bawaan build dan membatasi jumlah entri agar dokumen tetap ringan.
export function entriesFromFiles(files: ArrayLike<FileTreeSource>): ParsedFileTree {
  const entries: FileTreeEntry[] = [];
  let rootName = "";
  let skipped = 0;

  for (const file of Array.from(files)) {
    const relative = file.webkitRelativePath || file.name;
    const parts = relative.split("/").filter(Boolean);
    if (parts.length > 1 && !rootName) rootName = parts[0];
    // Tanpa webkitRelativePath, nama berkas itu sendiri dianggap path.
    const pathParts = parts.length > 1 ? parts.slice(1) : parts;
    if (pathParts.length === 0) continue;
    if (pathParts.slice(0, -1).some((dir) => IGNORED_DIR_NAMES.has(dir))) {
      skipped += 1;
      continue;
    }
    if (entries.length >= MAX_FILE_TREE_ENTRIES) {
      skipped += 1;
      continue;
    }
    entries.push({ path: pathParts.join("/"), size: file.size });
  }

  entries.sort((a, b) => a.path.localeCompare(b.path));
  return { rootName: rootName || "Project", entries, skipped };
}

// Menyusun entri datar menjadi pohon folder dan file, folder selalu di atas.
export function buildFileTree(entries: FileTreeEntry[]): FileTreeNode[] {
  const root: FileTreeNode = {
    name: "",
    path: "",
    isDir: true,
    size: 0,
    children: [],
  };
  const dirs = new Map<string, FileTreeNode>([["", root]]);

  for (const entry of entries) {
    const parts = entry.path.split("/");
    let parent = root;
    let accumulated = "";
    for (let i = 0; i < parts.length; i += 1) {
      const name = parts[i];
      accumulated = accumulated ? `${accumulated}/${name}` : name;
      const isLeaf = i === parts.length - 1;
      let node = dirs.get(accumulated);
      if (!node) {
        node = {
          name,
          path: accumulated,
          isDir: !isLeaf,
          size: isLeaf ? entry.size : 0,
          children: [],
        };
        dirs.set(accumulated, node);
        parent.children.push(node);
      }
      if (!isLeaf) {
        parent = node;
      } else {
        node.isDir = false;
        node.size = entry.size;
      }
    }
  }

  const sortNodes = (nodes: FileTreeNode[]): void => {
    nodes.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.children.length > 0) sortNodes(node.children);
    }
  };
  sortNodes(root.children);
  return root.children;
}

export function countTreeFiles(nodes: FileTreeNode[]): number {
  let total = 0;
  for (const node of nodes) {
    total += node.isDir ? countTreeFiles(node.children) : 1;
  }
  return total;
}

export function formatFileSize(size: number): string {
  if (!Number.isFinite(size) || size <= 0) return "0 B";
  if (size < 1024) return `${Math.round(size)} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
