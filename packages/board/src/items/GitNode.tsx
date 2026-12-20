import { memo, useCallback, useEffect, useState } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import { useBoardContext, useNodeEntryMotion, type GitCommitEntryData } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";

const STATUS_FIELDS = [
  "isRepo",
  "branch",
  "lastCommitHash",
  "lastCommitMessage",
  "lastCommitDate",
  "changedFiles",
  "stagedFiles",
  "untrackedFiles",
  "ahead",
  "behind",
] as const;

// Warna garis cabang pada graf riwayat, dipakai bergiliran per kolom.
const LANE_COLORS = ["#26684E", "#1D4ED8", "#B45309", "#B91C1C", "#7C3AED", "#0F766E"];

function readHistory(raw: unknown): GitCommitEntryData[] {
  if (!Array.isArray(raw)) return [];
  const out: GitCommitEntryData[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    out.push({
      graph: String(record.graph ?? ""),
      hash: String(record.hash ?? ""),
      message: String(record.message ?? ""),
      author: String(record.author ?? ""),
      date: String(record.date ?? ""),
    });
  }
  return out;
}

function GitBranchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="5" cy="3.5" r="1.6" />
      <circle cx="5" cy="12.5" r="1.6" />
      <circle cx="11" cy="6.5" r="1.6" />
      <path d="M5 5.1v5.8M11 8.1c0 2-1.4 2.6-3.2 3.2" strokeLinecap="round" />
    </svg>
  );
}

// Kartu Git ringkas: membaca branch, commit terakhir, dan hitungan perubahan
// dari folder project lokal lewat bridge desktop. Hasil disimpan di Y.Map agar
// anggota lain juga melihat ringkasan terakhir.
function GitNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const { boardDoc, readOnly, isDesktopHost, onPickProjectFolder, onReadGitStatus, onNotify } =
    useBoardContext();

  const itemMap = nodeData.itemMap;
  const rootPath = String(itemMap.get("rootPath") ?? "");
  const rootName = String(itemMap.get("rootName") ?? "");
  const isRepo = Boolean(itemMap.get("isRepo"));
  const branch = String(itemMap.get("branch") ?? "");
  const lastHash = String(itemMap.get("lastCommitHash") ?? "");
  const lastMessage = String(itemMap.get("lastCommitMessage") ?? "");
  const lastDate = String(itemMap.get("lastCommitDate") ?? "");
  const changed = Number(itemMap.get("changedFiles") ?? 0);
  const staged = Number(itemMap.get("stagedFiles") ?? 0);
  const untracked = Number(itemMap.get("untrackedFiles") ?? 0);
  const ahead = Number(itemMap.get("ahead") ?? 0);
  const behind = Number(itemMap.get("behind") ?? 0);
  const history = readHistory(itemMap.get("history"));
  const [busy, setBusy] = useState(false);
  const bodyScrollRef = useHoverScrollRef();

  const writeStatus = useCallback(
    (rootPathValue: string, rootNameValue: string, status: Awaited<ReturnType<NonNullable<typeof onReadGitStatus>>>) => {
      boardDoc.transactLocal(() => {
        itemMap.set("rootPath", rootPathValue);
        itemMap.set("rootName", rootNameValue);
        for (const field of STATUS_FIELDS) {
          itemMap.set(field, status[field]);
        }
        itemMap.set("history", status.history);
        itemMap.set("fetchedAt", Date.now());
        itemMap.set("updatedAt", Date.now());
      });
    },
    [boardDoc, itemMap],
  );

  const refresh = useCallback(
    async (path = rootPath, name = rootName) => {
      if (!onReadGitStatus || !path) return;
      setBusy(true);
      try {
        const status = await onReadGitStatus(path);
        writeStatus(path, name, status);
        if (!status.isRepo) {
          onNotify?.("Folder ini bukan repositori Git.");
        }
      } catch (err) {
        onNotify?.(err instanceof Error ? err.message : "Gagal membaca status Git.");
      } finally {
        setBusy(false);
      }
    },
    [onReadGitStatus, rootPath, rootName, writeStatus, onNotify],
  );

  const pick = useCallback(async () => {
    if (!onPickProjectFolder) return;
    const tree = await onPickProjectFolder();
    if (!tree) return;
    await refresh(tree.rootPath, tree.rootName);
  }, [onPickProjectFolder, refresh]);

  // Isi sekali otomatis saat kartu dibuka dan belum pernah membaca status.
  useEffect(() => {
    if (!isDesktopHost || !rootPath || branch || busy) return;
    void refresh();
    // Hanya dipicu saat folder berubah; refresh manual lewat tombol.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktopHost, rootPath]);

  const cardClass = [
    "sb-node-card",
    selected ? "is-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div className={cardClass} {...entryMotion}>
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={260}
        minHeight={160}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />
      <NodeHandles nodeId={id} />

      <div className="sb-node-header">
        <span className="sb-git-title">{rootName || "Status Git"}</span>
        {!readOnly && (
          <div style={{ display: "flex", gap: 2 }}>
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label={rootPath ? "Ganti folder project" : "Pilih folder project"}
              title={rootPath ? "Ganti folder project" : "Pilih folder project"}
              disabled={!isDesktopHost}
              onClick={() => void pick()}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M2 4.5a1 1 0 011-1h3l1.2 1.5H12a1 1 0 011 1v5.5a1 1 0 01-1 1H3a1 1 0 01-1-1V4.5z" strokeLinejoin="round" />
                <path d="M8 6.5v4M6 8.5h4" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Muat ulang status Git"
              title="Muat ulang status Git"
              disabled={!rootPath || busy}
              onClick={() => void refresh()}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M13 8a5 5 0 11-1.5-3.5M13 3v3h-3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Hapus kartu Git"
              title="Hapus kartu Git"
              onClick={() => boardDoc.softDeleteItem(id)}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div ref={bodyScrollRef} className="sb-node-body">
        {!isDesktopHost ? (
          <p className="sb-git-hint">Kartu Git hanya tersedia di aplikasi desktop.</p>
        ) : !rootPath ? (
          <div className="sb-git-empty">
            <p>Pilih folder project untuk membaca status Git.</p>
            {!readOnly && (
              <button type="button" className="btn-primary" onClick={() => void pick()}>
                Pilih folder
              </button>
            )}
          </div>
        ) : busy && !branch ? (
          <p className="sb-git-hint">Membaca status Git...</p>
        ) : !isRepo ? (
          <p className="sb-git-hint">Folder ini belum repositori Git.</p>
        ) : (
          <div className="sb-git-summary">
            <div className="sb-git-branch">
              <GitBranchIcon />
              <span>{branch || "tanpa branch"}</span>
            </div>
            <div className="sb-git-commit">
              <span className="sb-git-hash">{lastHash}</span>
              <span className="sb-git-message">{lastMessage}</span>
              <span className="sb-git-date">{lastDate}</span>
            </div>
            <div className="sb-git-stats">
              <span className="sb-git-stat">Berubah {changed}</span>
              <span className="sb-git-stat">Staged {staged}</span>
              <span className="sb-git-stat">Baru {untracked}</span>
              <span className="sb-git-stat">
                {ahead} naik / {behind} turun
              </span>
            </div>

            {history.length > 0 && (
              <div className="sb-git-history" aria-label="Riwayat commit">
                {history.map((entry, index) => {
                  if (!entry.hash) {
                    return (
                      <div key={`connector-${index}`} className="sb-git-history-connector">
                        <span className="sb-git-graph">{entry.graph || " "}</span>
                      </div>
                    );
                  }
                  const characters = [...entry.graph];
                  const starIndex = characters.indexOf("*");
                  const dotColor =
                    starIndex >= 0
                      ? LANE_COLORS[starIndex % LANE_COLORS.length]
                      : "var(--sb-accent-sage)";
                  return (
                    <div key={`${entry.hash}-${index}`} className="sb-git-history-row">
                      <span className="sb-git-graph" aria-hidden="true">
                        {characters.map((ch, i) =>
                          ch === "*" ? (
                            <span key={i} className="sb-git-graph-dot" style={{ color: dotColor }}>
                              *
                            </span>
                          ) : (
                            <span key={i}>{ch}</span>
                          ),
                        )}
                      </span>
                      <span className="sb-git-history-main">
                        <span className="sb-git-message" title={entry.message}>
                          {entry.message}
                        </span>
                        <span className="sb-git-history-meta">
                          <span className="sb-git-hash">{entry.hash}</span>
                          <span className="sb-git-author">{entry.author}</span>
                          <span className="sb-git-date">{entry.date}</span>
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">{busy ? "Memuat..." : rootName || "Git"}</span>
          <ItemTimestampTag itemMap={itemMap} />
        </div>
      </div>
    </motion.div>
  );
}

export const GitNode = memo(GitNodeInner);

export const gitItemKind: ItemKindDefinition = {
  type: "git",
  label: "Status Git",
  defaultSize: { width: 360, height: 460 },
  Component: GitNode,
  createDefault: (position, createdBy) => ({
    type: "git",
    x: position.x,
    y: position.y,
    rootPath: "",
    rootName: "",
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "git",
      position,
      { width: 360, height: 460 },
      author,
      String(extra?.title ?? "Status Git"),
    );
    map.set("rootPath", String(extra?.rootPath ?? ""));
    map.set("rootName", String(extra?.rootName ?? ""));
    return map;
  },
  serializeForAgent: (data) => `[git] ${String(data.branch ?? "-")}: ${String(data.lastCommitMessage ?? "")}`,
  serializeYMapForAgent: (itemMap) =>
    `[git] ${String(itemMap.get("branch") || "-")}: ${String(itemMap.get("lastCommitMessage") || "belum dibaca")}`,
};
