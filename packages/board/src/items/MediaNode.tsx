import { memo, useEffect, useState } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import type { ItemType } from "@sporeboard/shared";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import {
  detectPreviewKind,
  loadDocumentPreview,
  type DocumentPreviewResult,
} from "../media/documentPreview.js";
import { isEditableDocumentKind } from "../media/documentEditor.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { getVoterIds } from "../yjs/doc.js";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fitAspectSize(naturalW: number, naturalH: number, maxW = 440, maxH = 380): { width: number; height: number } {
  if (naturalW <= 0 || naturalH <= 0) return { width: 320, height: 240 };
  const scale = Math.min(maxW / naturalW, maxH / naturalH, 1);
  return {
    width: Math.max(160, Math.round(naturalW * scale)),
    height: Math.max(110, Math.round(naturalH * scale)),
  };
}

function MediaNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const bodyScrollRef = useHoverScrollRef();
  const {
    boardDoc,
    author,
    readOnly,
    connectMode,
    connectSourceId,
    onNodeTapForConnect,
    onOpenComments,
    onOpenDocumentEditor,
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
  const autoSized = Boolean(itemMap.get("autoSized"));
  const voterIds = getVoterIds(itemMap);
  const hasVoted = voterIds.includes(author.userId);

  const fileUrl = fileHash && resolveFileUrl ? resolveFileUrl(fileHash) : "";
  const isReady = uploadStatus === "ready" && Boolean(fileUrl);
  const isPureVisual = (itemType === "image" || itemType === "video") && isReady;
  const previewKind = itemType === "file" ? detectPreviewKind(fileName, fileMime) : "binary";

  const [docPreview, setDocPreview] = useState<DocumentPreviewResult | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState("");
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  // Muat pratinjau inline untuk Docs (.docx), Excel (.xlsx/.csv), Teks/MD, dan PDF.
  useEffect(() => {
    if (itemType !== "file" || !isReady || previewKind === "binary") {
      setDocPreview(null);
      setDocError("");
      return;
    }
    let cancelled = false;
    let createdBlobUrl: string | undefined;
    setDocLoading(true);
    setDocError("");

    void loadDocumentPreview(fileUrl, previewKind)
      .then((res) => {
        if (cancelled) {
          if (res.pdfBlobUrl) URL.revokeObjectURL(res.pdfBlobUrl);
          return;
        }
        createdBlobUrl = res.pdfBlobUrl;
        setDocPreview(res);
        setActiveSheetIdx(0);
        if (!autoSized && !readOnly) {
          boardDoc.transactLocal(() => {
            itemMap.set("width", res.idealSize.width);
            itemMap.set("height", res.idealSize.height);
            itemMap.set("autoSized", true);
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDocError(err instanceof Error ? err.message : "Gagal memuat isi berkas.");
        }
      })
      .finally(() => {
        if (!cancelled) setDocLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
    };
  }, [itemType, isReady, previewKind, fileUrl, autoSized, readOnly, boardDoc, itemMap]);

  const applyNaturalVisualSize = (naturalW: number, naturalH: number) => {
    if (autoSized || readOnly || naturalW <= 0 || naturalH <= 0) return;
    const fitted = fitAspectSize(naturalW, naturalH);
    boardDoc.transactLocal(() => {
      itemMap.set("width", fitted.width);
      itemMap.set("height", fitted.height);
      itemMap.set("autoSized", true);
    });
  };

  // Mode pure tanpa card pembungkus untuk foto dan video yang sudah siap.
  if (isPureVisual) {
    const pureClass = [
      "sb-media-pure",
      selected ? "is-selected" : "",
      connectSourceId === id ? "is-connect-source" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <motion.div
        className={pureClass}
        {...entryMotion}
        onClick={() => {
          if (connectMode) onNodeTapForConnect(id);
        }}
        onDoubleClick={(e) => {
          if (itemType === "image" && !connectMode) {
            e.stopPropagation();
            onOpenLightbox?.(fileUrl, fileName);
          }
        }}
      >
        <NodeResizer
          isVisible={Boolean(selected) && !readOnly}
          minWidth={140}
          minHeight={100}
          keepAspectRatio={itemType === "image"}
          lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
          onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
        />

        <NodeHandles nodeId={id} />

        {itemType === "image" ? (
          <img
            src={fileUrl}
            alt={fileName}
            draggable={false}
            loading="lazy"
            className="sb-media-pure-el"
            onLoad={(e) => {
              applyNaturalVisualSize(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
            }}
          />
        ) : (
          <video
            src={fileUrl}
            controls
            preload="metadata"
            className="sb-media-pure-el"
            onLoadedMetadata={(e) => {
              applyNaturalVisualSize(e.currentTarget.videoWidth, e.currentTarget.videoHeight);
            }}
          />
        )}

        <div className={`sb-media-float-actions nodrag ${selected ? "is-visible" : ""}`}>
          {itemType === "image" && (
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Perbesar foto"
              title="Perbesar foto"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightbox?.(fileUrl, fileName);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 2.5H2.5V6M10 2.5h3.5V6M6 13.5H2.5V10M10 13.5h3.5V10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Dukung media"
            style={{
              fontSize: 11,
              padding: "2px 6px",
              color: hasVoted ? "var(--sb-accent-sage)" : "var(--sb-text-secondary)",
            }}
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.toggleVote(id, author.userId);
            }}
          >
            +{voterIds.length}
          </button>
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Diskusi media"
            title="Buka diskusi"
            onClick={(e) => {
              e.stopPropagation();
              onOpenComments(id);
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.2V11H4.5A1.5 1.5 0 013 9.5v-5z" strokeLinejoin="round" />
            </svg>
          </button>
          {!readOnly && (
            <button
              type="button"
              className="sb-icon-btn nodrag"
              aria-label="Hapus media"
              title="Hapus media"
              onClick={(e) => {
                e.stopPropagation();
                boardDoc.softDeleteItem(id);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>

        <ItemTimestampTag itemMap={itemMap} variant="floating" />
      </motion.div>
    );
  }

  const cardClass = [
    "sb-node-card",
    selected ? "is-selected" : "",
    connectSourceId === id ? "is-connect-source" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const activeSheet = docPreview?.sheets?.[activeSheetIdx] ?? docPreview?.sheets?.[0];

  return (
    <motion.div
      className={cardClass}
      {...entryMotion}
      onClick={() => {
        if (connectMode) onNodeTapForConnect(id);
      }}
    >
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={240}
        minHeight={150}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        onResizeEnd={(_ev, params) => boardDoc.resizeItem(id, params.width, params.height)}
      />

      <NodeHandles nodeId={id} />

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
        {isReady && isEditableDocumentKind(previewKind) && onOpenDocumentEditor && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            title={readOnly ? "Buka editor (hanya baca)" : "Edit dokumen"}
            aria-label={readOnly ? "Buka editor (hanya baca)" : "Edit dokumen"}
            style={{ fontSize: 11, padding: "2px 8px", fontWeight: 600 }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDocumentEditor(id);
            }}
          >
            {readOnly ? "Lihat" : "Edit"}
          </button>
        )}
        {isReady && (
          <a
            href={`${fileUrl}${fileUrl.includes("?") ? "&" : "?"}download=1`}
            download={fileName}
            className="sb-icon-btn nodrag"
            title="Unduh berkas"
            aria-label="Unduh berkas"
            style={{ fontSize: 11, padding: "2px 7px", textDecoration: "none" }}
            onClick={(e) => e.stopPropagation()}
          >
            Unduh
          </a>
        )}
        {!readOnly && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Hapus berkas"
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

      <div
        ref={bodyScrollRef}
        className={previewKind === "pdf" ? "sb-node-body nowheel" : "sb-node-body"}
        style={{ padding: previewKind === "pdf" ? 0 : undefined }}
      >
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
        ) : previewKind !== "binary" ? (
          docLoading ? (
            <div style={{ fontSize: 12, color: "var(--sb-text-muted)", padding: 10 }}>
              Memuat isi dokumen...
            </div>
          ) : docError ? (
            <div style={{ fontSize: 12, color: "var(--sb-status-danger)", padding: 8 }}>
              {docError}
            </div>
          ) : docPreview?.kind === "docx" ? (
            <div
              className="sb-doc-preview nodrag"
              onPointerDown={(e) => e.stopPropagation()}
              dangerouslySetInnerHTML={{ __html: docPreview.html ?? "" }}
            />
          ) : docPreview?.kind === "xlsx" || docPreview?.kind === "csv" ? (
            <div className="sb-sheet-container nodrag" onPointerDown={(e) => e.stopPropagation()}>
              {docPreview.sheets && docPreview.sheets.length > 1 && (
                <div className="sb-sheet-tabs">
                  {docPreview.sheets.map((s, idx) => (
                    <button
                      key={s.name}
                      type="button"
                      className={`sb-sheet-tab ${idx === activeSheetIdx ? "is-active" : ""}`}
                      onClick={() => setActiveSheetIdx(idx)}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="sb-xlsx-scroll">
                <table className="sb-xlsx-table">
                  <tbody>
                    {(activeSheet?.rows ?? []).map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? "is-header-row" : undefined}>
                        {row.map((cell, cIdx) =>
                          rIdx === 0 ? (
                            <th key={cIdx}>{cell}</th>
                          ) : (
                            <td key={cIdx}>{cell}</td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {activeSheet?.truncated && (
                  <div style={{ fontSize: 11, color: "var(--sb-text-muted)", padding: "6px 4px" }}>
                    Menampilkan 150 baris pertama. Unduh berkas untuk melihat seluruh isi.
                  </div>
                )}
              </div>
            </div>
          ) : docPreview?.kind === "text" ? (
            <pre
              className="sb-doc-text-preview nodrag"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {docPreview.text}
            </pre>
          ) : docPreview?.kind === "pdf" && docPreview.pdfBlobUrl ? (
            <iframe
              src={docPreview.pdfBlobUrl}
              title={fileName}
              className="nodrag"
              style={{ width: "100%", height: "100%", border: "none", flex: 1 }}
            />
          ) : null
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
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">{formatBytes(fileSize)}</span>
          <ItemTimestampTag itemMap={itemMap} />
        </div>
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
    type === "file" ? { width: 380, height: 240 } : { width: 320, height: 240 };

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
