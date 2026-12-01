import { MAX_UPLOAD_BYTES, UPLOAD_CHUNK_BYTES } from "@sporeboard/shared";

export interface UploadProgress {
  uploadedBytes: number;
  totalBytes: number;
  percent: number;
}

export interface UploadedFileResult {
  sha256: string;
  name: string;
  mime: string;
  sizeBytes: number;
}

const MEDIA_CACHE_NAME = "sporeboard-media-cache-v1";

export async function computeFileSHA256(file: File): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    return "";
  }
  const buf = await file.arrayBuffer();
  const hashBuf = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Mengunggah berkas secara terpotong per 5 MB (maks 100 MB) dengan dukungan resume
// dan deduplikasi otomatis berbasis SHA-256.
export async function uploadFileInChunks(opts: {
  serverUrl: string;
  token: string;
  boardId: string;
  file: File;
  onProgress?: (progress: UploadProgress) => void;
}): Promise<UploadedFileResult> {
  const { serverUrl, token, boardId, file, onProgress } = opts;
  if (file.size <= 0) {
    throw new Error("Berkas kosong tidak dapat diunggah.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran berkas melebihi batas maksimal 100 MB.");
  }

  const base = serverUrl.replace(/\/+$/, "");
  const sha256 = await computeFileSHA256(file);
  const mime = file.type || "application/octet-stream";

  const initResp = await fetch(`${base}/api/boards/${encodeURIComponent(boardId)}/uploads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      fileName: file.name,
      fileSize: file.size,
      mimeType: mime,
      sha256,
    }),
  });
  if (!initResp.ok) {
    const errBody = await initResp.text();
    throw new Error(errBody || `Gagal memulai unggah (${initResp.status})`);
  }

  const initData = (await initResp.json()) as {
    deduplicated?: boolean;
    sha256?: string;
    sizeBytes?: number;
    uploadId?: string;
    chunkBytes?: number;
    totalChunks?: number;
    uploadedChunks?: number[];
  };

  if (initData.deduplicated && initData.sha256) {
    onProgress?.({ uploadedBytes: file.size, totalBytes: file.size, percent: 100 });
    return {
      sha256: initData.sha256,
      name: file.name,
      mime,
      sizeBytes: initData.sizeBytes ?? file.size,
    };
  }

  const uploadId = initData.uploadId;
  if (!uploadId) {
    throw new Error("Server tidak mengembalikan uploadId.");
  }
  const chunkBytes = initData.chunkBytes ?? UPLOAD_CHUNK_BYTES;
  const totalChunks = initData.totalChunks ?? Math.max(1, Math.ceil(file.size / chunkBytes));
  const doneSet = new Set<number>(initData.uploadedChunks ?? []);

  let uploadedBytes = 0;
  for (const idx of doneSet) {
    const start = idx * chunkBytes;
    uploadedBytes += Math.min(chunkBytes, Math.max(0, file.size - start));
  }
  onProgress?.({
    uploadedBytes,
    totalBytes: file.size,
    percent: Math.min(99, Math.round((uploadedBytes / file.size) * 100)),
  });

  for (let i = 0; i < totalChunks; i += 1) {
    if (doneSet.has(i)) continue;
    const start = i * chunkBytes;
    const end = Math.min(file.size, start + chunkBytes);
    const slice = file.slice(start, end);

    const putResp = await fetch(`${base}/api/uploads/${encodeURIComponent(uploadId)}/chunks/${i}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/octet-stream",
      },
      body: slice,
    });
    if (!putResp.ok) {
      throw new Error(`Gagal mengunggah potongan #${i + 1} (${putResp.status})`);
    }
    uploadedBytes += slice.size;
    onProgress?.({
      uploadedBytes,
      totalBytes: file.size,
      percent: Math.min(99, Math.round((uploadedBytes / file.size) * 100)),
    });
  }

  const completeResp = await fetch(`${base}/api/uploads/${encodeURIComponent(uploadId)}/complete`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!completeResp.ok) {
    throw new Error(`Gagal menyelesaikan unggah berkas (${completeResp.status})`);
  }

  const finalRes = (await completeResp.json()) as UploadedFileResult;
  onProgress?.({ uploadedBytes: file.size, totalBytes: file.size, percent: 100 });
  return finalRes;
}

export async function clearMediaBlobCache(): Promise<void> {
  if (typeof caches === "undefined") return;
  await caches.delete(MEDIA_CACHE_NAME);
}

export function classifyMediaItemType(file: File): "image" | "video" | "file" {
  const mime = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();
  // SVG selalu diperlakukan sebagai file unduhan aman agar tidak dieksekusi inline.
  if (mime === "image/svg+xml" || name.endsWith(".svg")) return "file";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return "file";
}
