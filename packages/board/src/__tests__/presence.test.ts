import { describe, expect, it, vi } from "vitest";
import { CURSOR_MAX_HZ, type PresenceState } from "@sporeboard/shared";
import { arePeerListsEqual } from "../presence/usePresence.js";
import { buildBoardCacheKey, toWebSocketBaseUrl } from "../sync/provider.js";
import {
  getWhiteTextContrastRatio,
  isLowContrastForWhiteText,
  normalizeHexColor,
  sanitizeHexColor,
} from "../theme/cursorColor.js";
import { COLONY_CURSOR_COLORS } from "../theme/tokens.js";

describe("Realtime sync helper & cursor throttle constraints", () => {
  it("mengonversi URL HTTP/HTTPS server menjadi endpoint WebSocket /ws/boards", () => {
    expect(toWebSocketBaseUrl("http://localhost:8080")).toBe("ws://localhost:8080/ws/boards");
    expect(toWebSocketBaseUrl("https://board.example.com/")).toBe("wss://board.example.com/ws/boards");
    expect(buildBoardCacheKey("brd_123")).toBe("sporeboard-doc-brd_123");
  });

  it("menjaga batas throttle cursor maksimal 10 Hz (interval >= 100 ms)", () => {
    const minIntervalMs = Math.ceil(1000 / CURSOR_MAX_HZ);
    expect(minIntervalMs).toBeGreaterThanOrEqual(100);

    // Simulasikan 50 event pointer dalam 250 ms; dengan throttle 100ms jumlah kiriman <= 3.
    vi.useFakeTimers();
    let sent = 0;
    let lastSent = -Infinity;
    for (let t = 0; t <= 250; t += 5) {
      if (t - lastSent >= minIntervalMs) {
        sent += 1;
        lastSent = t;
      }
    }
    expect(sent).toBeLessThanOrEqual(3);
    vi.useRealTimers();
  });

  it("arePeerListsEqual mencegah re-render sia-sia saat daftar peer remote tidak berubah", () => {
    expect(arePeerListsEqual([], [])).toBe(true);
    const peerA: PresenceState = {
      user: { userId: "u1", name: "Yuda", color: "#26684E", isAgent: false },
      cursor: { x: 100, y: 200 },
      editingItemId: null,
    };
    const peerACopy: PresenceState = {
      user: { userId: "u1", name: "Yuda", color: "#26684E", isAgent: false },
      cursor: { x: 100, y: 200 },
      editingItemId: null,
    };
    const peerAMoved: PresenceState = {
      ...peerACopy,
      cursor: { x: 120, y: 200 },
    };
    expect(arePeerListsEqual([peerA], [peerACopy])).toBe(true);
    expect(arePeerListsEqual([peerA], [peerAMoved])).toBe(false);

    const peerRecolored: PresenceState = {
      ...peerACopy,
      user: { ...peerACopy.user, color: "#7C3AED" },
    };
    expect(arePeerListsEqual([peerA], [peerRecolored])).toBe(false);
  });
});

describe("Utilitas warna custom cursor dan kontras teks putih", () => {
  it("menormalisasi hex #RGB dan #RRGGBB serta menolak format berbahaya atau tidak valid", () => {
    expect(normalizeHexColor("#abc")).toBe("#AABBCC");
    expect(normalizeHexColor("26684e")).toBe("#26684E");
    expect(normalizeHexColor(" #7c3aed ")).toBe("#7C3AED");
    expect(normalizeHexColor("")).toBeNull();
    expect(normalizeHexColor("#12345")).toBeNull();
    expect(normalizeHexColor("red; background:url(x)")).toBeNull();
    expect(sanitizeHexColor("invalid", "#2563EB")).toBe("#2563EB");
  });

  it("mendeteksi warna sangat terang sebagai kontras rendah untuk teks putih tanpa memicu false positive pada preset", () => {
    expect(getWhiteTextContrastRatio("#FFFFFF")).toBeCloseTo(1, 2);
    expect(isLowContrastForWhiteText("#FFFFFF")).toBe(true);
    expect(isLowContrastForWhiteText("#FEF08A")).toBe(true);
    expect(isLowContrastForWhiteText("#26684E")).toBe(false);
    expect(isLowContrastForWhiteText("#5B21B6")).toBe(false);

    for (const preset of COLONY_CURSOR_COLORS) {
      expect(isLowContrastForWhiteText(preset.hex)).toBe(false);
    }
  });
});
