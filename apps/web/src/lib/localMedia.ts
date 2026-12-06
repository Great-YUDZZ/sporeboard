import { MAX_UPLOAD_BYTES } from "@sporeboard/shared";
import { computeFileSHA256, type UploadedFileResult } from "@sporeboard/board";

// Penyimpanan berkas untuk koloni yang hanya ada di perangkat. Berkas disimpan
// sebagai Blob di IndexedDB dan diakses lewat object URL, menggantikan /api/files.
const DB_NAME = "sporeboard-local-files-v1";
const STORE_NAME = "files";
const DB_VERSION = 1;

interface StoredFileRecord {
  hash: string;
  name: string;
  mime: string;
  sizeBytes: number;
  blob: Blob;
}

// Object URL di-cache agar src gambar/video stabil dan tidak dibuat ulang pada tiap render.
const urlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "hash" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}

function readRecord(hash: string): Promise<StoredFileRecord | null> {
  return openDb().then(
    (db) =>
      new Promise<StoredFileRecord | null>((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(hash);
        req.onsuccess = () => {
          resolve((req.result as StoredFileRecord | undefined) ?? null);
          db.close();
        };
        req.onerror = () => {
          resolve(null);
          db.close();
        };
      }),
  );
}

// Menyimpan berkas di perangkat dan mengembalikan bentuk yang sama dengan unggahan server,
// sehingga pemanggil di kanvas tidak perlu membedakan kedua jalur.
export async function putLocalFile(file: File): Promise<UploadedFileResult> {
  if (file.size <= 0) {
    throw new Error("Berkas kosong tidak dapat disimpan.");
  }
  const hash = await computeFileSHA256(file);
  if (!hash) {
    throw new Error("Perangkat tidak mendukung penghitungan sidik berkas (SHA-256).");
  }
  const mime = file.type || "application/octet-stream";
  const db = await openDb();
  if (!db) {
    throw new Error("Penyimpanan berkas perangkat tidak tersedia.");
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const record: StoredFileRecord = {
      hash,
      name: file.name,
      mime,
      sizeBytes: file.size,
      blob: file,
    };
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Gagal menyimpan berkas di perangkat."));
    };
  });
  // Berkas berubah, jadi buang object URL lama agar pratinjau memuat versi terbaru.
  const stale = urlCache.get(hash);
  if (stale) {
    URL.revokeObjectURL(stale);
    urlCache.delete(hash);
  }
  return { sha256: hash, name: file.name, mime, sizeBytes: file.size };
}

// Mengembalikan object URL untuk hash tertentu, atau string kosong bila berkas tidak ada.
export async function getLocalFileUrl(hash: string): Promise<string> {
  if (!hash) return "";
  const cached = urlCache.get(hash);
  if (cached) return cached;
  const record = await readRecord(hash);
  if (!record) return "";
  const url = URL.createObjectURL(record.blob);
  urlCache.set(hash, url);
  return url;
}

// Dipakai saat papan dibuka: muat semua berkas yang dirujuk item media sekaligus.
export async function loadLocalFileUrls(hashes: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(hashes.filter(Boolean)));
  const entries = await Promise.all(
    unique.map(async (hash) => {
      const url = await getLocalFileUrl(hash);
      return [hash, url] as const;
    }),
  );
  const result: Record<string, string> = {};
  for (const [hash, url] of entries) {
    if (url) result[hash] = url;
  }
  return result;
}

export async function estimateLocalFilesBytes(): Promise<number> {
  const db = await openDb();
  if (!db) return 0;
  return new Promise<number>((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).openCursor();
    let total = 0;
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const record = cursor.value as StoredFileRecord;
        total += record.sizeBytes ?? 0;
        cursor.continue();
      } else {
        resolve(total);
        db.close();
      }
    };
    req.onerror = () => {
      resolve(0);
      db.close();
    };
  });
}

// Menghapus seluruh berkas perangkat beserta object URL yang masih di-cache.
export async function clearAllLocalFiles(): Promise<void> {
  for (const url of urlCache.values()) {
    URL.revokeObjectURL(url);
  }
  urlCache.clear();
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export function assertLocalFileWithinLimit(sizeBytes: number): void {
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran berkas melebihi batas maksimal 100 MB.");
  }
}
