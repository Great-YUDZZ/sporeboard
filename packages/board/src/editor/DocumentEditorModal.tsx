import { useCallback, useEffect, useRef, useState } from "react";
import type * as Y from "yjs";
import { useBoardContext } from "../canvas/BoardContext.js";
import {
  isEditableDocumentKind,
  loadEditableDocument,
  pushFileVersionHistory,
  readFileVersionHistory,
  serializeCsvToFile,
  serializeHtmlToDocxFile,
  serializeSheetsToXlsxFile,
  serializeTextToFile,
  type EditableDocumentKind,
  type FileVersionEntry,
} from "../media/documentEditor.js";
import { detectPreviewKind, type SpreadsheetSheet } from "../media/documentPreview.js";
import { DocxRichEditor } from "./DocxRichEditor.js";
import { SpreadsheetEditor } from "./SpreadsheetEditor.js";
import { TextDocumentEditor } from "./TextDocumentEditor.js";

export interface DocumentEditorModalProps {
  itemId: string;
  itemMap: Y.Map<unknown>;
  onClose: () => void;
}

export function DocumentEditorModal({
  itemId,
  itemMap,
  onClose,
}: DocumentEditorModalProps) {
  const {
    boardDoc,
    author,
    readOnly,
    resolveFileUrl,
    onUploadFileBlob,
    onCreateFileCopy,
    onNotify,
  } = useBoardContext();

  const fileName = String(itemMap.get("fileName") ?? itemMap.get("title") ?? "Dokumen");
  const fileMime = String(itemMap.get("fileMime") ?? "application/octet-stream");
  const fileSize = Number(itemMap.get("fileSize") ?? 0);
  const currentFileHash = String(itemMap.get("fileHash") ?? "");
  const previewKind = detectPreviewKind(fileName, fileMime);
  const editableKind: EditableDocumentKind | null = isEditableDocumentKind(previewKind)
    ? previewKind
    : null;

  const [openedFileHash, setOpenedFileHash] = useState(currentFileHash);
  const [reloadTick, setReloadTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [dirty, setDirty] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conflictActive, setConflictActive] = useState(false);

  const [textValue, setTextValue] = useState("");
  const [isMarkdown, setIsMarkdown] = useState(false);
  const [htmlValue, setHtmlValue] = useState("<p></p>");
  const [sheetsValue, setSheetsValue] = useState<SpreadsheetSheet[]>([]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg("");
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Deteksi konflik jika fileHash pada itemMap berubah oleh kolaborator/agent lain saat modal terbuka.
  useEffect(() => {
    if (openedFileHash && currentFileHash && currentFileHash !== openedFileHash) {
      setConflictActive(true);
    }
  }, [openedFileHash, currentFileHash]);

  // Muat isi dokumen saat modal dibuka atau di-reload.
  useEffect(() => {
    if (!editableKind) {
      setLoading(false);
      setLoadError("Format berkas ini belum didukung untuk disunting.");
      return;
    }
    const url = currentFileHash && resolveFileUrl ? resolveFileUrl(currentFileHash) : "";
    if (!url) {
      setLoading(false);
      setLoadError("Berkas belum tersedia di perangkat atau server.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError("");
    setSaveError("");

    void loadEditableDocument(url, fileName, editableKind)
      .then((data) => {
        if (cancelled) return;
        if (data.kind === "text") {
          setTextValue(data.text ?? "");
          setIsMarkdown(Boolean(data.isMarkdown));
        } else if (data.kind === "docx") {
          setHtmlValue(data.html ?? "<p></p>");
        } else if (data.kind === "xlsx" || data.kind === "csv") {
          setSheetsValue(data.sheets ?? [{ name: "Sheet1", rows: [[""]], truncated: false }]);
        }
        setOpenedFileHash(currentFileHash);
        setConflictActive(false);
        setDirty(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Gagal memuat dokumen.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // Sengaja hanya memuat ulang saat reloadTick berubah atau itemId berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId, reloadTick]);

  const buildOutputFile = useCallback(async (): Promise<File> => {
    if (editableKind === "text") {
      return serializeTextToFile(textValue, fileName, fileMime);
    }
    if (editableKind === "csv") {
      return serializeCsvToFile(sheetsValue[0]?.rows ?? [[""]], fileName);
    }
    if (editableKind === "xlsx") {
      return serializeSheetsToXlsxFile(sheetsValue, fileName);
    }
    if (editableKind === "docx") {
      return serializeHtmlToDocxFile(htmlValue, fileName);
    }
    throw new Error("Jenis dokumen tidak mendukung penyimpanan.");
  }, [editableKind, textValue, fileName, fileMime, sheetsValue, htmlValue]);

  const performSave = useCallback(
    async (mode: "normal" | "overwrite" | "copy") => {
      if (readOnly || !onUploadFileBlob || saving) return;
      const latestHash = String(itemMap.get("fileHash") ?? "");
      if (mode === "normal" && openedFileHash && latestHash && latestHash !== openedFileHash) {
        setConflictActive(true);
        return;
      }

      setSaving(true);
      setSaveError("");
      try {
        const outFile = await buildOutputFile();
        const uploaded = await onUploadFileBlob(outFile);

        if (mode === "copy") {
          if (onCreateFileCopy) {
            const origX = Number(itemMap.get("x") ?? 240);
            const origY = Number(itemMap.get("y") ?? 160);
            onCreateFileCopy(
              { x: origX + 48, y: origY + 48 },
              uploaded,
            );
          }
          setDirty(false);
          showToast(`Salinan "${uploaded.name}" dibuat di kanvas.`);
          onNotify?.(`Salinan "${uploaded.name}" disimpan ke kanvas.`);
          return;
        }

        const prevEntry: FileVersionEntry = {
          fileHash: latestHash,
          fileName: String(itemMap.get("fileName") ?? fileName),
          fileSize: Number(itemMap.get("fileSize") ?? fileSize),
          fileMime: String(itemMap.get("fileMime") ?? fileMime),
          savedAt: Number(itemMap.get("updatedAt") ?? Date.now()),
          savedBy: String(itemMap.get("updatedBy") ?? itemMap.get("createdBy") ?? author.userId),
          savedByName: String(itemMap.get("updatedByName") ?? itemMap.get("createdByName") ?? author.name),
        };

        boardDoc.transactLocal(() => {
          if (prevEntry.fileHash && prevEntry.fileHash !== uploaded.sha256) {
            pushFileVersionHistory(itemMap, prevEntry);
          }
          itemMap.set("fileHash", uploaded.sha256);
          itemMap.set("fileName", uploaded.name);
          itemMap.set("fileSize", uploaded.sizeBytes);
          itemMap.set("fileMime", uploaded.mime);
          itemMap.set("uploadStatus", "ready");
          itemMap.set("uploadProgress", 100);
          itemMap.set("updatedAt", Date.now());
          itemMap.set("updatedBy", author.userId);
          itemMap.set("updatedByName", author.name);
        });

        setOpenedFileHash(uploaded.sha256);
        setConflictActive(false);
        setDirty(false);
        showToast("Perubahan dokumen tersimpan.");
        onNotify?.(`"${uploaded.name}" diperbarui.`);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : "Gagal menyimpan dokumen.");
      } finally {
        setSaving(false);
      }
    },
    [
      readOnly,
      onUploadFileBlob,
      saving,
      itemMap,
      openedFileHash,
      buildOutputFile,
      onCreateFileCopy,
      fileName,
      fileSize,
      fileMime,
      author.userId,
      author.name,
      boardDoc,
      showToast,
      onNotify,
    ],
  );

  const handleRestoreVersion = useCallback(
    (entry: FileVersionEntry) => {
      if (readOnly) return;
      const latestHash = String(itemMap.get("fileHash") ?? "");
      if (latestHash === entry.fileHash) {
        setShowHistory(false);
        return;
      }
      const currentEntry: FileVersionEntry = {
        fileHash: latestHash,
        fileName: String(itemMap.get("fileName") ?? fileName),
        fileSize: Number(itemMap.get("fileSize") ?? fileSize),
        fileMime: String(itemMap.get("fileMime") ?? fileMime),
        savedAt: Number(itemMap.get("updatedAt") ?? Date.now()),
        savedBy: String(itemMap.get("updatedBy") ?? itemMap.get("createdBy") ?? author.userId),
        savedByName: String(itemMap.get("updatedByName") ?? itemMap.get("createdByName") ?? author.name),
      };

      boardDoc.transactLocal(() => {
        if (currentEntry.fileHash) {
          pushFileVersionHistory(itemMap, currentEntry);
        }
        itemMap.set("fileHash", entry.fileHash);
        itemMap.set("fileName", entry.fileName);
        itemMap.set("fileSize", entry.fileSize);
        itemMap.set("fileMime", entry.fileMime);
        itemMap.set("updatedAt", Date.now());
        itemMap.set("updatedBy", author.userId);
        itemMap.set("updatedByName", author.name);
      });

      setShowHistory(false);
      setReloadTick((n) => n + 1);
      showToast("Versi sebelumnya dipulihkan.");
    },
    [readOnly, itemMap, fileName, fileSize, fileMime, author.userId, author.name, boardDoc, showToast],
  );

  // Pintasan Ctrl+S / Cmd+S dan Escape.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void performSave("normal");
      } else if (e.key === "Escape" && !dirty) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [performSave, dirty, onClose]);

  const versions = readFileVersionHistory(itemMap);
  const canEdit = !readOnly && Boolean(onUploadFileBlob);

  return (
    <div
      className="sb-doc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Editor dokumen ${fileName}`}
      onClick={() => {
        if (!dirty) onClose();
      }}
    >
      <div className="sb-doc-modal-card" onClick={(e) => e.stopPropagation()}>
        <header className="sb-doc-modal-header">
          <div className="sb-doc-modal-title-group">
            <strong className="sb-doc-modal-title">{fileName}</strong>
            <span className="sb-doc-modal-badge">
              {editableKind ? editableKind.toUpperCase() : "FILE"}
            </span>
            {dirty && <span className="sb-doc-dirty-dot">Belum disimpan</span>}
            {readOnly && <span className="sb-doc-readonly-pill">Hanya baca</span>}
          </div>

          <div className="sb-doc-modal-actions">
            {toastMsg && <span className="sb-doc-toast-pill">{toastMsg}</span>}
            <button
              type="button"
              className={`sb-doc-tool-btn ${showHistory ? "is-active" : ""}`}
              onClick={() => setShowHistory((v) => !v)}
            >
              Riwayat ({versions.length})
            </button>
            {canEdit && (
              <button
                type="button"
                className="sb-btn sb-btn-primary"
                disabled={saving || loading || Boolean(loadError)}
                onClick={() => void performSave("normal")}
              >
                {saving ? "Menyimpan..." : "Simpan Versi Baru"}
              </button>
            )}
            <button
              type="button"
              className="sb-btn sb-btn-ghost"
              onClick={() => {
                if (dirty && !window.confirm("Ada perubahan yang belum disimpan. Tutup editor?")) {
                  return;
                }
                onClose();
              }}
            >
              Tutup
            </button>
          </div>
        </header>

        {conflictActive && (
          <div className="sb-doc-conflict-banner">
            <span>
              Berkas ini telah diperbarui oleh anggota atau agent lain sejak editor dibuka.
            </span>
            <div className="sb-doc-conflict-actions">
              <button
                type="button"
                className="sb-doc-tool-btn"
                onClick={() => setReloadTick((n) => n + 1)}
              >
                Muat Versi Terbaru
              </button>
              {canEdit && onCreateFileCopy && (
                <button
                  type="button"
                  className="sb-doc-tool-btn"
                  disabled={saving}
                  onClick={() => void performSave("copy")}
                >
                  Simpan sebagai Salinan
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  className="sb-doc-tool-btn sb-doc-tool-btn-danger"
                  disabled={saving}
                  onClick={() => void performSave("overwrite")}
                >
                  Timpa Versi Terbaru
                </button>
              )}
            </div>
          </div>
        )}

        {saveError && (
          <div className="sb-doc-error-banner">
            <span>{saveError}</span>
            <button type="button" className="sb-doc-tool-btn" onClick={() => setSaveError("")}>
              Tutup
            </button>
          </div>
        )}

        <div className="sb-doc-modal-body">
          <div className="sb-doc-editor-pane">
            {loading ? (
              <div className="sb-doc-skeleton-wrap">
                <div className="sb-doc-skeleton sb-doc-skeleton-lg" />
                <div className="sb-doc-skeleton" />
                <div className="sb-doc-skeleton sb-doc-skeleton-sm" />
              </div>
            ) : loadError ? (
              <div className="sb-doc-empty-state">
                <p>{loadError}</p>
                <button
                  type="button"
                  className="sb-btn sb-btn-ghost"
                  onClick={() => setReloadTick((n) => n + 1)}
                >
                  Coba Lagi
                </button>
              </div>
            ) : editableKind === "text" ? (
              <TextDocumentEditor
                value={textValue}
                fileName={fileName}
                isMarkdown={isMarkdown}
                readOnly={!canEdit}
                onChange={(next) => {
                  setTextValue(next);
                  setDirty(true);
                }}
              />
            ) : editableKind === "docx" ? (
              <DocxRichEditor
                initialHtml={htmlValue}
                readOnly={!canEdit}
                onChange={(nextHtml) => {
                  setHtmlValue(nextHtml);
                  setDirty(true);
                }}
              />
            ) : editableKind === "xlsx" || editableKind === "csv" ? (
              <SpreadsheetEditor
                sheets={sheetsValue}
                allowMultiSheet={editableKind === "xlsx"}
                readOnly={!canEdit}
                onChange={(nextSheets) => {
                  setSheetsValue(nextSheets);
                  setDirty(true);
                }}
              />
            ) : (
              <div className="sb-doc-empty-state">
                <p>Format berkas tidak didukung untuk penyuntingan.</p>
              </div>
            )}
          </div>

          {showHistory && (
            <aside className="sb-doc-history-drawer">
              <div className="sb-doc-history-head">
                <strong>Riwayat Versi</strong>
                <span className="sb-doc-history-sub">Maksimal 10 versi terakhir</span>
              </div>
              {versions.length === 0 ? (
                <div className="sb-doc-history-empty">
                  Belum ada versi sebelumnya untuk berkas ini.
                </div>
              ) : (
                <ul className="sb-doc-history-list">
                  {versions.map((ver) => {
                    const dlUrl = resolveFileUrl ? resolveFileUrl(ver.fileHash) : "";
                    return (
                      <li key={`${ver.fileHash}-${ver.savedAt}`} className="sb-doc-history-item">
                        <div className="sb-doc-history-meta">
                          <strong>{ver.savedByName || "Anggota"}</strong>
                          <span>{new Date(ver.savedAt).toLocaleString()}</span>
                          <span>{Math.max(1, Math.round(ver.fileSize / 1024))} KB</span>
                        </div>
                        <div className="sb-doc-history-btns">
                          {dlUrl && (
                            <a
                              href={dlUrl}
                              download={ver.fileName}
                              className="sb-doc-tool-btn"
                            >
                              Unduh
                            </a>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              className="sb-doc-tool-btn"
                              onClick={() => handleRestoreVersion(ver)}
                            >
                              Pulihkan
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
