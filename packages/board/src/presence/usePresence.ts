import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Awareness } from "y-protocols/awareness";
import { CURSOR_MAX_HZ, type PresenceState, type PresenceUser } from "@sporeboard/shared";

const MIN_CURSOR_INTERVAL_MS = Math.ceil(1000 / CURSOR_MAX_HZ); // >= 100ms (maks 10 Hz)

export function arePeerListsEqual(a: PresenceState[], b: PresenceState[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const pa = a[i];
    const pb = b[i];
    if (
      pa.user.userId !== pb.user.userId ||
      pa.user.name !== pb.user.name ||
      pa.user.color !== pb.user.color ||
      pa.user.isAgent !== pb.user.isAgent ||
      pa.editingItemId !== pb.editingItemId ||
      (pa.cursor?.x ?? null) !== (pb.cursor?.x ?? null) ||
      (pa.cursor?.y ?? null) !== (pb.cursor?.y ?? null)
    ) {
      return false;
    }
  }
  return true;
}

export interface UsePresenceResult {
  remotePeers: PresenceState[];
  editingPeersByItem: Record<string, PresenceState[]>;
  updateCursor: (point: { x: number; y: number } | null) => void;
  setEditingItem: (itemId: string | null) => void;
}

export function usePresence(
  awareness: Awareness | null,
  localUser: PresenceUser,
): UsePresenceResult {
  const [remotePeers, setRemotePeers] = useState<PresenceState[]>([]);
  const lastCursorSentRef = useRef<number>(0);
  const lastPublishedCursorRef = useRef<{ x: number; y: number } | null>(null);
  const pendingCursorRef = useRef<{ x: number; y: number } | null>(null);
  const timerRef = useRef<number | null>(null);
  const editingItemRef = useRef<string | null>(null);
  const userRef = useRef<PresenceUser>(localUser);
  userRef.current = localUser;

  const publishLocalState = useCallback(
    (cursor: { x: number; y: number } | null, editingItemId: string | null) => {
      if (!awareness) return;
      lastPublishedCursorRef.current = cursor;
      const state: PresenceState = {
        user: userRef.current,
        cursor,
        editingItemId,
      };
      awareness.setLocalState(state);
    },
    [awareness],
  );

  // Set state awal lokal dan berlangganan perubahan Awareness peer lain.
  useEffect(() => {
    if (!awareness) {
      setRemotePeers([]);
      return;
    }
    publishLocalState(lastPublishedCursorRef.current, editingItemRef.current);

    const syncPeers = () => {
      const localClientId = awareness.clientID;
      const states = awareness.getStates();
      const peers: PresenceState[] = [];
      states.forEach((raw, clientId) => {
        if (clientId === localClientId || !raw || typeof raw !== "object") return;
        const candidate = raw as Partial<PresenceState>;
        if (!candidate.user || !candidate.user.name) return;
        peers.push({
          user: candidate.user,
          cursor: candidate.cursor ?? null,
          editingItemId: candidate.editingItemId ?? null,
        });
      });
      setRemotePeers((prev) => (arePeerListsEqual(prev, peers) ? prev : peers));
    };

    syncPeers();
    awareness.on("change", syncPeers);
    return () => {
      awareness.off("change", syncPeers);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      awareness.setLocalState(null);
    };
  }, [awareness, publishLocalState]);

  // Segera siarkan ulang state Awareness jika warna atau nama pengguna lokal berubah.
  useEffect(() => {
    if (!awareness) return;
    publishLocalState(
      pendingCursorRef.current ?? lastPublishedCursorRef.current,
      editingItemRef.current,
    );
  }, [awareness, publishLocalState, localUser.userId, localUser.name, localUser.color, localUser.isAgent]);

  // Throttle pengiriman koordinat cursor maksimal 10 kali per detik (>= 100ms).
  const updateCursor = useCallback(
    (point: { x: number; y: number } | null) => {
      if (!awareness) return;
      const now = performance.now();
      const elapsed = now - lastCursorSentRef.current;

      if (point === null) {
        pendingCursorRef.current = null;
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        lastCursorSentRef.current = now;
        publishLocalState(null, editingItemRef.current);
        return;
      }

      if (elapsed >= MIN_CURSOR_INTERVAL_MS) {
        lastCursorSentRef.current = now;
        publishLocalState(point, editingItemRef.current);
        return;
      }

      pendingCursorRef.current = point;
      if (timerRef.current === null) {
        const wait = MIN_CURSOR_INTERVAL_MS - elapsed;
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          lastCursorSentRef.current = performance.now();
          publishLocalState(pendingCursorRef.current, editingItemRef.current);
        }, wait);
      }
    },
    [awareness, publishLocalState],
  );

  const setEditingItem = useCallback(
    (itemId: string | null) => {
      if (editingItemRef.current === itemId) return;
      editingItemRef.current = itemId;
      publishLocalState(pendingCursorRef.current, itemId);
    },
    [publishLocalState],
  );

  const editingPeersByItem = useMemo(() => {
    const grouped: Record<string, PresenceState[]> = {};
    for (const peer of remotePeers) {
      if (!peer.editingItemId) continue;
      if (!grouped[peer.editingItemId]) grouped[peer.editingItemId] = [];
      grouped[peer.editingItemId].push(peer);
    }
    return grouped;
  }, [remotePeers]);

  return {
    remotePeers,
    editingPeersByItem,
    updateCursor,
    setEditingItem,
  };
}
