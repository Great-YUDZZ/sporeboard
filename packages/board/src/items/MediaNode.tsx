import { memo } from "react";
import { Handle, NodeResizer, Position, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import type { ItemType } from "@sporeboard/shared";
import { useBoardContext } from "../canvas/BoardContext.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { MOTION_EASE } from "../theme/tokens.js";
import { getVoterIds } from "../yjs/doc.js";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function MediaNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const {
    boardDoc,
    author,
    reduceMotion,
    readOnly,
    connectMode,
    connectSourceId,
    onNodeTapForConnect,
    onOpenComments,
    onOpenLightbox,
    resolveFileUrl,
  } = useBoardContext();

  const itemMap = nodeData.itemMap;
  const itemType = String(itemMap.get("type") ?? "file") as ItemType;
  const fileHash = String(itemMap.get("fileHash") ?? "");
  const fileName = String(itemMap.get("fileName") ?? itemMap.get("title") ?? "Lampiran");
  const fileSize = Number(itemMap.get("fileSize") ?? 0);
  const fileMime = String(itemMap.get("fileMime") ?? "application/octet-stream");
  const uploadStatus = String(itemMap.get("uploadStatus") ?? "unavailable");
  const uploadProgress = Number(itemMap.get("uploadProgress") ?? 0);
  const voterIds = getVoterIds(itemMap);
  const hasVoted = voterIds.includes(author.userId);

  const fileUrl = fileHash && resolveFileUrl ? resolveFileUrl(fileHash) : "";
  const isReady = uploadStatus === "ready" && Boolean(fileUrl);

  const cardClass = [
    "sb-node-card",
    selected ? "is-selected" : "",
    connectSourceId === id ? "is-connect-source" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      className={cardClass}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: MOTION_EASE }}
      onClick={() => {
        if (connectMode) onNodeTapForConnect(id);
      }}
    >
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={220}
        minHeight={150}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <Handle type="target" position={Position.Top} className="sb-handle" />
      <Handle type="target" position={Position.Left} className="sb-handle" />
      <Handle type="source" position={Position.Right} className="sb-handle" />
      <Handle type="source" position={Position.Bottom} className="sb-handle" />

      <div className="sb-node-header">
        <span
          style={{
            flex: 1,
            fontSize: 13,
            fontWeight: 700,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={fileName}
        >
          {fileName}
        </span>
        {!readOnly && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Hapus media"
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.softDeleteItem(id);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      <div className="sb-node-body" style={{ justifyContent: "center", alignItems: "center" }}>
        {!isReady ? (
          <div style={{ textAlign: "center", width: "100%", padding: 8 }}>
            <div style={{ fontSize: 12, color: "var(--sb-text-muted)", marginBottom: 6 }}>
              {uploadStatus === "uploading"
                ? `Mengunggah (${uploadProgress}%)...`
                : "Belum tersedia (offline atau unggahan tertunda)"}
            </div>
            {uploadStatus === "uploading" && (
              <div style={{ width: "100%", height: 6, borderRadius: 999, background: "var(--sb-bg-inset)", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${Math.max(4, Math.min(100, uploadProgress))}%`,
                    height: "100%",
                    background: "var(--sb-accent-sage)",
                  }}
                />
              </div>
            )}
          </div>
        ) : itemType === "image" ? (
          <button
            type="button"
            className="nodrag"
            style={{
              border: "none",
              padding: 0,
              background: "transparent",
              width: "100%",
              height: "100%",
              cursor: "zoom-in",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox?.(fileUrl, fileName);
            }}
          >
            <img
              src={fileUrl}
              alt={fileName}
              loading="lazy"
              style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8, objectFit: "contain" }}
            />
          </button>
        ) : itemType === "video" ? (
          <video
            src={fileUrl}
            controls
            preload="metadata"
            className="nodrag"
            style={{ width: "100%", maxHeight: "100%", borderRadius: 8, background: "#000" }}
            onPointerDown={(e) => e.stopPropagation()}
          />
        ) : (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
            <div style={{ fontSize: 12, color: "var(--sb-text-secondary)" }}>
              {fileMime} · {formatBytes(fileSize)}
            </div>
            <a
              href={`${fileUrl}${fileUrl.includes("?") ? "&" : "?"}download=1`}
              download={fileName}
              className="nodrag"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid var(--sb-border-hairline)",
                background: "var(--sb-bg-inset)",
                color: "var(--sb-text-primary)",
                fontSize: 12,
                fontWeight: 600,
                textDecoration: "none",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              Unduh berkas aman
            </a>
          </div>
        )}
      </div>

      <div className="sb-node-footer">
        <span>{formatBytes(fileSize)}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            className="sb-icon-btn nodrag"
            style={{
              fontSize: 11,
              gap: 4,
              padding: "2px 7px",
              color: hasVoted ? "var(--sb-accent-sage)" : "var(--sb-text-muted)",
              background: hasVoted ? "var(--sb-accent-sage-soft)" : "transparent",
            }}
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.toggleVote(id, author.userId);
            }}
          >
            <span>+{voterIds.length}</span>
          </button>
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Diskusi media"
            onClick={(e) => {
              e.stopPropagation();
              onOpenComments(id);
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.2V11H4.5A1.5 1.5 0 013 9.5v-5z" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export const MediaNode = memo(MediaNodeInner);

function makeMediaKind(type: "image" | "video" | "file", label: string): ItemKindDefinition {
  const defaultSize =
    type === "file" ? { width: 260, height: 150 } : { width: 320, height: 240 };

  return {
    type,
    label,
    defaultSize,
    Component: MediaNode,
    createDefault: (position, createdBy) => ({
      type,
      x: position.x,
      y: position.y,
      fileName: label,
      fileHash: "",
      fileSize: 0,
      fileMime: "application/octet-stream",
      uploadStatus: "unavailable",
      createdBy,
    }),
    createYMap: (id, position, author, extra) => {
      const name = String(extra?.fileName ?? label);
      const map = buildBaseItemMap(id, type, position, defaultSize, author, name);
      map.set("fileHash", String(extra?.fileHash ?? ""));
      map.set("fileName", name);
      map.set("fileSize", Number(extra?.fileSize ?? 0));
      map.set("fileMime", String(extra?.fileMime ?? "application/octet-stream"));
      map.set("uploadStatus", String(extra?.uploadStatus ?? "uploading"));
      map.set("uploadProgress", Number(extra?.uploadProgress ?? 0));
      return map;
    },
    serializeForAgent: (data) =>
      `[${type}] ${String(data.fileName ?? "")} (${String(data.fileMime ?? "")}, ${Number(data.fileSize ?? 0)} B)`,
    serializeYMapForAgent: (itemMap) =>
      `[${type}] ${String(itemMap.get("fileName") ?? "")} (${String(itemMap.get("fileMime") ?? "")}, status=${String(itemMap.get("uploadStatus") ?? "")})`,
  };
}

export const imageItemKind = makeMediaKind("image", "Foto");
export const videoItemKind = makeMediaKind("video", "Video");
export const fileItemKind = makeMediaKind("file", "Berkas");
