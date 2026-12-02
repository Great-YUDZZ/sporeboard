import { INVITE_CODE_LENGTH } from "@sporeboard/shared";

export interface ParsedInviteInput {
  serverUrl?: string;
  inviteCode?: string;
  error?: string;
}

/**
 * Mengurai input pengguna di tab gabung: mendukung tautan undangan lengkap
 * (misal http://192.168.1.10:8080/?code=K7M9QP), URL server saja, atau kode 6 karakter.
 */
export function parseInviteInput(raw: string): ParsedInviteInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {};
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return { error: "Skema tautan tidak diizinkan." };
  }

  const looksLikeURL =
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    trimmed.includes("://") ||
    trimmed.includes("?code=") ||
    trimmed.includes("/");

  if (looksLikeURL) {
    let candidate = trimmed;
    if (!candidate.includes("://")) {
      candidate = `http://${candidate}`;
    }
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { error: "Tautan undangan wajib menggunakan http:// atau https://." };
      }
      if (!parsed.host) {
        return { error: "Alamat server pada tautan tidak valid." };
      }
      const rawCode = parsed.searchParams.get("code") ?? "";
      const cleanCode = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, INVITE_CODE_LENGTH);
      return {
        serverUrl: `${parsed.protocol}//${parsed.host}`,
        inviteCode: cleanCode || undefined,
      };
    } catch {
      return { error: "Format tautan undangan tidak valid." };
    }
  }

  const cleanCode = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, INVITE_CODE_LENGTH);
  return {
    inviteCode: cleanCode || undefined,
  };
}

export function formatServerHostLabel(serverUrl: string): string {
  try {
    const u = new URL(serverUrl);
    return u.host;
  } catch {
    return serverUrl;
  }
}
