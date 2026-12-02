import { describe, expect, it, vi } from "vitest";
import { CURSOR_MAX_HZ, type PresenceState } from "@sporeboard/shared";
import { arePeerListsEqual } from "../presence/usePresence.js";
import { buildBoardCacheKey, toWebSocketBaseUrl } from "../sync/provider.js";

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
  });
});
