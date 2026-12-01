import * as Y from "yjs";
import { MAX_ANDROID_SYNC_BYTES } from "@sporeboard/shared";

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

function getTauriInternals(): TauriInternals | null {
  if (typeof window === "undefined") return null;
  const candidate = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__;
  return candidate && typeof candidate.invoke === "function" ? candidate : null;
}

export function isTauriRuntime(): boolean {
  return getTauriInternals() !== null;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

// Menulis update Yjs biner tertunda ke outbox/ Tauri (maks 8 MB) agar dikirim oleh WorkManager Android.
export async function enqueueNativeOutboxUpdate(boardId: string, update: Uint8Array): Promise<boolean> {
  const tauri = getTauriInternals();
  if (!tauri || update.byteLength === 0 || update.byteLength > MAX_ANDROID_SYNC_BYTES) {
    return false;
  }
  try {
    await tauri.invoke("enqueue_outbox_update", {
      boardId,
      updateBase64: toBase64(update),
    });
    return true;
  } catch {
    return false;
  }
}

// Menerapkan seluruh update biner yang diterima di inbox/ saat aplikasi dibuka kembali.
export async function applyNativeInboxUpdates(boardId: string, doc: Y.Doc): Promise<number> {
  const tauri = getTauriInternals();
  if (!tauri) return 0;
  try {
    const items = await tauri.invoke<string[]>("drain_inbox_updates", { boardId });
    if (!Array.isArray(items) || items.length === 0) return 0;
    for (const b64 of items) {
      const bytes = fromBase64(b64);
      if (bytes.byteLength > 0) {
        Y.applyUpdate(doc, bytes, "native-inbox");
      }
    }
    return items.length;
  } catch {
    return 0;
  }
}
