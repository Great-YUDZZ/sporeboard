import { memo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import { useBoardContext, useNodeEntryMotion, type ProjectTreeData } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import {
  buildFileTree,
  countTreeFiles,
  entriesFromFiles,
  formatFileSize,
  type FileTreeNode as TreeNode,
} from "./fileTreeModel.js";

function readFiles(raw: unknown): [string, number][] {
  if (!Array.isArray(raw)) return [];
  const out: [string, number][] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 1) continue;
    const path = String(entry[0] ?? "");
    const size = Number(entry[1] ?? 0);
    if (path) out.push([path, Number.isFinite(size) ? size : 0]);
  }
  return out;
}

function FolderIcon({ open }: { open: boolean }) {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      {open ? (
        <path d="M2 4.5a1 1 0 011-1h3l1.2 1.5H12a1 1 0 011 1V7M2 4.5v7a1 1 0 001 1h9.2a1 1 0 00.9-.6l1.6-4a1 1 0 00-.9-1.4H5.4a1 1 0 00-.9.6L2 12" strokeLinejoin="round" />
      ) : (
        <path d="M2 4.5a1 1 0 011-1h3l1.2 1.5H12a1 1 0 011 1v5.5a1 1 0 01-1 1H3a1 1 0 01-1-1V4.5z" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M4 2h5l3 3v9H4V2z" strokeLinejoin="round" />
      <path d="M9 2v3h3" strokeLinejoin="round" />
    </svg>
  );
}

// Kartu struktur project: folder dipilih lewat input folder bawaan browser/webview,
// jadi berjalan sama di web, desktop, dan IDE. Isi berkas dibaca dari File yang
// dipilih; kolaborator lain tetap melihat strukturnya lewat Y.Map.
function FileTreeCardInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const { boardDoc, readOnly, isDesktopHost, onCreateCodeFromText, onPickProjectFolder, onReadProjectFile, onNotify } =
    useBoardContext();

  const itemMap = nodeData.itemMap;
  const rootName = String(itemMap.get("rootName") ?? "");
  const rootPath = String(itemMap.get("rootPath") ?? "");
  const files = readFiles(itemMap.get("files"));
  const tree = buildFileTree(files.map(([path, size]) => ({ path, size })));
  const totalFiles = countTreeFiles(tree);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileObjectsRef = useRef<Map<string, File>>(new Map());
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  // Scroll langsung di kartu saat kursor di atasnya, tanpa ikut zoom kanvas.
  const bodyScrollRef = useHoverScrollRef();

  const openPicker = () => {
    // Picker native hanya di desktop; web dan IDE memakai input folder HTML.
    if (isDesktopHost && onPickProjectFolder) {
      void readTree();
      return;
    }
    inputRef.current?.click();
  };

  const applyTree = (tree: ProjectTreeData) => {
    boardDoc.transactLocal(() => {
      itemMap.set("rootName", tree.rootName);
      itemMap.set("rootPath", tree.rootPath);
      itemMap.set(
        "files",
        tree.entries.map((entry) => [entry.path, entry.size]),
      );
      itemMap.set("updatedAt", Date.now());
    });
    if (tree.truncated) {
      onNotify?.("Sebagian berkas tidak ditampilkan karena batas entri.");
    }
  };

  // rootPath diisi untuk memindai ulang folder yang sama tanpa dialog (desktop).
  const readTree = async (rootPath?: string) => {
    if (!onPickProjectFolder) return;
    try {
      const tree = await onPickProjectFolder(rootPath);
      if (!tree) return;
      applyTree(tree);
      if (!rootPath) setCollapsed(new Set());
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "Gagal membaca folder project.");
    }
  };

  const handlePick = (e: ChangeEvent<HTMLInputElement>) => {
    // Salin dulu: mengosongkan value input ikut mengosongkan FileList aslinya.
    const list = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (list.length === 0) return;
    const parsed = entriesFromFiles(list);

    const objects = new Map<string, File>();
    for (const file of list) {
      const relative = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      const path = relative.split("/").slice(1).join("/") || file.name;
      if (path) objects.set(path, file);
    }
    fileObjectsRef.current = objects;

    boardDoc.transactLocal(() => {
      itemMap.set("rootName", parsed.rootName);
      itemMap.set(
        "files",
        parsed.entries.map((entry) => [entry.path, entry.size]),
      );
      itemMap.set("updatedAt", Date.now());
    });
    setCollapsed(new Set());
    if (parsed.skipped > 0) {
      onNotify?.(`${parsed.skipped} berkas dilewati (folder build/dependency atau batas entri).`);
    }
  };

  const toggleDir = (path: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleFileClick = async (path: string) => {
    const x = Number(itemMap.get("x") ?? 0);
    const y = Number(itemMap.get("y") ?? 0);
    const width = Number(itemMap.get("width") ?? 320);
    const position = { x: x + width + 48, y };
    const name = path.split("/").pop() ?? path;

    const file = fileObjectsRef.current.get(path);
    if (file) {
      try {
        onCreateCodeFromText?.(file.name, await file.text(), position);
      } catch {
        onNotify?.(`Gagal membaca ${file.name}.`);
      }
      return;
    }
    if (rootPath && onReadProjectFile) {
      try {
        const text = await onReadProjectFile(rootPath, path);
        onCreateCodeFromText?.(name, text, position);
      } catch (err) {
        onNotify?.(err instanceof Error ? err.message : `Gagal membaca ${name}.`);
      }
      return;
    }
    onNotify?.("Isi berkas hanya bisa dibuka di perangkat yang memilih folder ini.");
  };

  const renderNodes = (nodes: TreeNode[], depth: number): ReactNode[] =>
    nodes.flatMap((node) => {
      const row = (
        <button
          key={node.path}
          type="button"
          className={`sb-filetree-row ${node.isDir ? "is-dir" : "is-file"}`}
          style={{ paddingLeft: 10 + depth * 14 }}
          onClick={() => (node.isDir ? toggleDir(node.path) : handleFileClick(node.path))}
          title={node.path}
        >
          <span className="sb-filetree-icon">
            {node.isDir ? <FolderIcon open={!collapsed.has(node.path)} /> : <FileIcon />}
          </span>
          <span className="sb-filetree-name">{node.name}</span>
          {!node.isDir && <span className="sb-filetree-size">{formatFileSize(node.size)}</span>}
        </button>
      );
      if (node.isDir && !collapsed.has(node.path)) {
        return [row, ...renderNodes(node.children, depth + 1)];
      }
      return [row];
    });

  return (
    <motion.div className={selected ? "sb-node-card is-selected" : "sb-node-card"} {...entryMotion}>
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={240}
        minHeight={200}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />
      <NodeHandles nodeId={id} />

      <div className="sb-node-header">
        <span className="sb-filetree-title">{rootName || "Struktur project"}</span>
        {!readOnly && (
          <div style={{ display: "flex", gap: 2 }}>
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label={rootName ? "Ganti folder project" : "Pilih folder project"}
              title={rootName ? "Ganti folder project" : "Pilih folder project"}
              onClick={openPicker}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M2 4.5a1 1 0 011-1h3l1.2 1.5H12a1 1 0 011 1v5.5a1 1 0 01-1 1H3a1 1 0 01-1-1V4.5z" strokeLinejoin="round" />
                <path d="M8 6.5v4M6 8.5h4" strokeLinecap="round" />
              </svg>
            </button>
            {isDesktopHost && rootPath && (
              <button
                type="button"
                className="sb-icon-btn nodrag"
                aria-label="Muat ulang struktur folder"
                title="Muat ulang struktur folder"
                onClick={() => void readTree(rootPath)}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <path d="M13 8a5 5 0 11-1.5-3.5M13 3v3h-3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Hapus kartu struktur"
              title="Hapus kartu struktur"
              onClick={() => boardDoc.softDeleteItem(id)}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div ref={bodyScrollRef} className="sb-node-body sb-filetree-body">
        {rootName ? (
          <div className="sb-filetree-tree">{renderNodes(tree, 0)}</div>
        ) : (
          <div className="sb-filetree-empty">
            <p>Pilih folder project untuk menampilkan strukturnya di papan.</p>
            {!readOnly && (
              <button type="button" className="btn-primary" onClick={openPicker}>
                Pilih folder project
              </button>
            )}
          </div>
        )}
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">{totalFiles} berkas</span>
          <ItemTimestampTag itemMap={itemMap} />
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        // Atribut non-standar pemilih folder, didukung Chromium dan WebKit.
        {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
        style={{ display: "none" }}
        onChange={handlePick}
        aria-label="Pilih folder project"
      />
    </motion.div>
  );
}

export const FileTreeCard = memo(FileTreeCardInner);

export const fileTreeItemKind: ItemKindDefinition = {
  type: "filetree",
  label: "Struktur project",
  defaultSize: { width: 320, height: 400 },
  Component: FileTreeCard,
  createDefault: (position, createdBy) => ({
    type: "filetree",
    x: position.x,
    y: position.y,
    rootName: "",
    files: [],
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "filetree",
      position,
      { width: 320, height: 400 },
      author,
      String(extra?.title ?? "Struktur project"),
    );
    map.set("rootName", String(extra?.rootName ?? ""));
    map.set("files", Array.isArray(extra?.files) ? extra.files : []);
    return map;
  },
  serializeForAgent: (data) =>
    `[filetree] ${String(data.rootName ?? "-")}: ${Array.isArray(data.files) ? data.files.length : 0} berkas`,
  serializeYMapForAgent: (itemMap) => {
    const files = readFiles(itemMap.get("files"));
    return `[filetree] ${String(itemMap.get("rootName") ?? "-")}: ${files.length} berkas`;
  },
};
