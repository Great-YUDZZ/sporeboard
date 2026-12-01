import { useState } from "react";
import type * as Y from "yjs";
import { useBoardContext } from "../canvas/BoardContext.js";
import { getVoterIds } from "../yjs/doc.js";

export interface VotePillProps {
  itemId: string;
  itemMap: Y.Map<unknown>;
}

// Tombol voting terbuka berbasis userId dari token (1 suara per userId, daftar pemilih terlihat).
export function VotePill({ itemId, itemMap }: VotePillProps) {
  const { boardDoc, author, memberNamesById, readOnly } = useBoardContext();
  const [showVoters, setShowVoters] = useState(false);

  const voterIds = getVoterIds(itemMap);
  const hasVoted = voterIds.includes(author.userId);
  const voterNames = voterIds.map((uid) =>
    uid === author.userId ? `${author.name} (kamu)` : (memberNamesById[uid] ?? uid.slice(0, 8)),
  );

  return (
    <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <button
        type="button"
        className="sb-icon-btn nodrag"
        disabled={readOnly}
        aria-label="Dukung item ini"
        aria-pressed={hasVoted}
        title={voterNames.length > 0 ? `Pemilih: ${voterNames.join(", ")}` : "Berikan suara"}
        style={{
          fontSize: 11,
          gap: 4,
          padding: "2px 7px",
          color: hasVoted ? "var(--sb-accent-sage)" : "var(--sb-text-muted)",
          background: hasVoted ? "var(--sb-accent-sage-soft)" : "transparent",
        }}
        onMouseEnter={() => {
          if (voterNames.length > 0) setShowVoters(true);
        }}
        onMouseLeave={() => setShowVoters(false)}
        onClick={(e) => {
          e.stopPropagation();
          boardDoc.toggleVote(itemId, author.userId);
        }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 3l4.5 6H9.8v4H6.2V9H3.5L8 3z" strokeLinejoin="round" />
        </svg>
        <span>{voterIds.length}</span>
      </button>

      {showVoters && voterNames.length > 0 && (
        <div
          role="tooltip"
          style={{
            position: "absolute",
            bottom: "calc(100% + 6px)",
            right: 0,
            zIndex: 40,
            minWidth: 140,
            padding: "6px 10px",
            borderRadius: 8,
            background: "var(--sb-bg-surface)",
            border: "1px solid var(--sb-border-hairline)",
            boxShadow: "var(--sb-shadow-card)",
            fontSize: 11,
            color: "var(--sb-text-primary)",
            whiteSpace: "nowrap",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 3, color: "var(--sb-text-muted)" }}>
            Pemilih ({voterNames.length})
          </div>
          {voterNames.map((name, i) => (
            <div key={i}>{name}</div>
          ))}
        </div>
      )}
    </div>
  );
}
