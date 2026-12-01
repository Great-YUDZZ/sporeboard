import { memo } from "react";
import type { Edge, Node, ReactFlowInstance } from "@xyflow/react";
import type { PresenceState } from "@sporeboard/shared";
import type { SporeNodeData } from "../registry.js";

export interface SporeCursorsProps {
  peers: PresenceState[];
  rfInstance: ReactFlowInstance<Node<SporeNodeData>, Edge> | null;
}

// Overlay terpisah untuk cursor spora manusia dan cincin konsentris AI agent,
// dirender tanpa memicu re-render seluruh pohon node kanvas.
function SporeCursorsInner({ peers, rfInstance }: SporeCursorsProps) {
  if (!rfInstance || peers.length === 0) return null;

  const viewport = rfInstance.getViewport();

  return (
    <div className="sb-cursors-layer" aria-hidden="true">
      {peers.map((peer) => {
        if (!peer.cursor) return null;
        const screenX = peer.cursor.x * viewport.zoom + viewport.x;
        const screenY = peer.cursor.y * viewport.zoom + viewport.y;
        const color = peer.user.color || (peer.user.isAgent ? "#1D4ED8" : "#26684E");
        const label = peer.user.isAgent
          ? `agent: ${peer.user.name}${peer.user.ownerName ? ` (${peer.user.ownerName})` : ""}`
          : peer.user.name;

        return (
          <div
            key={`${peer.user.userId}-${peer.user.isAgent ? "a" : "h"}`}
            className="sb-cursor-item"
            style={{
              transform: `translate3d(${Math.round(screenX)}px, ${Math.round(screenY)}px, 0)`,
              color,
            }}
          >
            {peer.user.isAgent ? (
              <span className="sb-cursor-agent-ring">
                <span className="sb-cursor-agent-core" />
              </span>
            ) : (
              <span className="sb-cursor-spore" style={{ backgroundColor: color }} />
            )}
            <span className="sb-cursor-tag" style={{ backgroundColor: color }}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const SporeCursors = memo(SporeCursorsInner);
