import { memo, useEffect, useRef } from "react";
import type { Edge, Node, ReactFlowInstance } from "@xyflow/react";
import type { PresenceState } from "@sporeboard/shared";
import type { SporeNodeData } from "../registry.js";
import { sanitizeHexColor } from "../theme/cursorColor.js";
import { CursorBadge } from "./CursorGraphic.js";

export interface SporeCursorsProps {
  peers: PresenceState[];
  rfInstance: ReactFlowInstance<Node<SporeNodeData>, Edge> | null;
  reduceMotion?: boolean;
}

interface SmoothPeerTrack {
  currentX: number;
  currentY: number;
  targetX: number;
  targetY: number;
}

// Overlay terpisah untuk cursor kolaborator manusia dan AI agent (panah warna penuh + label)
// dengan interpolasi requestAnimationFrame 60fps sub-pixel agar gerakan 10 Hz meluncur mulus.
function SporeCursorsInner({ peers, rfInstance, reduceMotion = false }: SporeCursorsProps) {
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const tracksRef = useRef<Map<string, SmoothPeerTrack>>(new Map());
  const rafIdRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const viewport = rfInstance ? rfInstance.getViewport() : null;

  useEffect(() => {
    if (!viewport) return;

    const activeKeys = new Set<string>();
    for (const peer of peers) {
      if (!peer.cursor) continue;
      const key = `${peer.user.userId}-${peer.user.isAgent ? "a" : "h"}`;
      activeKeys.add(key);

      const targetX = peer.cursor.x * viewport.zoom + viewport.x;
      const targetY = peer.cursor.y * viewport.zoom + viewport.y;
      const existing = tracksRef.current.get(key);

      if (!existing || reduceMotion) {
        tracksRef.current.set(key, {
          currentX: targetX,
          currentY: targetY,
          targetX,
          targetY,
        });
        const el = itemRefs.current.get(key);
        if (el) {
          el.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
        }
      } else {
        existing.targetX = targetX;
        existing.targetY = targetY;
      }
    }

    for (const key of tracksRef.current.keys()) {
      if (!activeKeys.has(key)) {
        tracksRef.current.delete(key);
      }
    }

    if (reduceMotion || activeKeys.size === 0) {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      const dtSec =
        lastFrameRef.current > 0 ? Math.min(0.05, (now - lastFrameRef.current) / 1000) : 1 / 60;
      lastFrameRef.current = now;
      // Exponential smoothing tahan variasi refresh rate (60Hz/120Hz/144Hz).
      const alpha = 1 - Math.exp(-18 * dtSec);

      let needsNextFrame = false;
      tracksRef.current.forEach((track, key) => {
        const dx = track.targetX - track.currentX;
        const dy = track.targetY - track.currentY;
        if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
          track.currentX = track.targetX;
          track.currentY = track.targetY;
        } else {
          track.currentX += dx * alpha;
          track.currentY += dy * alpha;
          needsNextFrame = true;
        }
        const el = itemRefs.current.get(key);
        if (el) {
          el.style.transform = `translate3d(${track.currentX.toFixed(1)}px, ${track.currentY.toFixed(1)}px, 0)`;
        }
      });

      if (needsNextFrame) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
        lastFrameRef.current = 0;
      }
    };

    if (rafIdRef.current === null) {
      lastFrameRef.current = 0;
      rafIdRef.current = window.requestAnimationFrame(tick);
    }
  }, [peers, viewport?.x, viewport?.y, viewport?.zoom, reduceMotion]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  if (!rfInstance || !viewport || peers.length === 0) return null;

  return (
    <div className="sb-cursors-layer" aria-hidden="true">
      {peers.map((peer) => {
        if (!peer.cursor) return null;
        const key = `${peer.user.userId}-${peer.user.isAgent ? "a" : "h"}`;
        const track = tracksRef.current.get(key);
        const initialX = track ? track.currentX : peer.cursor.x * viewport.zoom + viewport.x;
        const initialY = track ? track.currentY : peer.cursor.y * viewport.zoom + viewport.y;
        const color = sanitizeHexColor(
          peer.user.color,
          peer.user.isAgent ? "#1D4ED8" : "#26684E",
        );
        const label = peer.user.isAgent
          ? `agent: ${peer.user.name}${peer.user.ownerName ? ` (${peer.user.ownerName})` : ""}`
          : peer.user.name;

        return (
          <div
            key={key}
            ref={(node) => {
              if (node) {
                itemRefs.current.set(key, node);
              } else {
                itemRefs.current.delete(key);
              }
            }}
            className="sb-cursor-item"
            style={{
              transform: `translate3d(${initialX.toFixed(1)}px, ${initialY.toFixed(1)}px, 0)`,
              color,
            }}
          >
            <CursorBadge color={color} label={label} showLabel size={22} />
          </div>
        );
      })}
    </div>
  );
}

export const SporeCursors = memo(SporeCursorsInner);
