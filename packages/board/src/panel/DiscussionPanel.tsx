import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { BoardAuthor, BoardCommentSnapshot, SporeBoardDoc } from "../yjs/doc.js";

export interface DiscussionPanelProps {
  boardDoc: SporeBoardDoc;
  author: BoardAuthor;
  selectedItemId: string | null;
  mentionTargets?: string[];
  readOnly?: boolean;
  onFocusItem?: (itemId: string) => void;
}

// Panel komentar berutas dengan filter Aktif/Selesai, balasan (parentId), dan mention @user/@agent.
export function DiscussionPanel({
  boardDoc,
  author,
  selectedItemId,
  mentionTargets = [],
  readOnly = false,
  onFocusItem,
}: DiscussionPanelProps) {
  const [comments, setComments] = useState<BoardCommentSnapshot[]>([]);
  const [filter, setFilter] = useState<"active" | "resolved">("active");
  const [replyToId, setReplyToId] = useState<string>("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const refresh = () => {
      setComments(boardDoc.listComments(selectedItemId ?? undefined));
    };
    refresh();
    boardDoc.comments.observeDeep(refresh);
    return () => {
      boardDoc.comments.unobserveDeep(refresh);
    };
  }, [boardDoc, selectedItemId]);

  const roots = useMemo(() => {
    return comments.filter((c) => {
      if (c.parentId) return false;
      return filter === "resolved" ? c.resolved : !c.resolved;
    });
  }, [comments, filter]);

  const repliesByParent = useMemo(() => {
    const map: Record<string, BoardCommentSnapshot[]> = {};
    for (const c of comments) {
      if (!c.parentId) continue;
      if (!map[c.parentId]) map[c.parentId] = [];
      map[c.parentId].push(c);
    }
    return map;
  }, [comments]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (readOnly || !draft.trim()) return;
    const targetItemId = selectedItemId || boardDoc.listItems(false)[0]?.id || "board";
    boardDoc.addComment(targetItemId, draft, author, replyToId);
    setDraft("");
    setReplyToId("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            type="button"
            className={filter === "active" ? "btn-primary" : "btn-secondary"}
            style={{ minHeight: 30, padding: "0 10px", fontSize: 12 }}
            onClick={() => setFilter("active")}
          >
            Aktif
          </button>
          <button
            type="button"
            className={filter === "resolved" ? "btn-primary" : "btn-secondary"}
            style={{ minHeight: 30, padding: "0 10px", fontSize: 12 }}
            onClick={() => setFilter("resolved")}
          >
            Selesai
          </button>
        </div>
        {selectedItemId && onFocusItem && (
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 30, padding: "0 8px", fontSize: 11 }}
            onClick={() => onFocusItem(selectedItemId)}
          >
            Ke item
          </button>
        )}
      </div>

      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        {roots.length === 0 ? (
          <div style={{ fontSize: 13, color: "var(--sb-text-muted)", padding: "8px 0" }}>
            {filter === "active"
              ? "Belum ada diskusi aktif pada cakupan ini."
              : "Belum ada thread yang ditandai selesai."}
          </div>
        ) : (
          roots.map((root) => {
            const replies = repliesByParent[root.id] ?? [];
            return (
              <div
                key={root.id}
                style={{
                  paddingBottom: 10,
                  borderBottom: "1px solid var(--sb-border-hairline)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700 }}>
                    {root.isAgent && <span className="sb-agent-ring-dot" aria-hidden="true" />}
                    <span>{root.authorName}</span>
                  </div>
                  <span style={{ fontSize: 11, color: "var(--sb-text-muted)" }}>
                    {new Date(root.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>

                <div style={{ fontSize: 13, color: "var(--sb-text-primary)", marginTop: 4, whiteSpace: "pre-wrap" }}>
                  {root.text}
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  {!readOnly && (
                    <>
                      <button
                        type="button"
                        style={{ border: "none", background: "transparent", padding: 0, fontSize: 11, color: "var(--sb-text-muted)", cursor: "pointer" }}
                        onClick={() => setReplyToId(root.id)}
                      >
                        Balas
                      </button>
                      <button
                        type="button"
                        style={{ border: "none", background: "transparent", padding: 0, fontSize: 11, color: "var(--sb-accent-sage)", cursor: "pointer" }}
                        onClick={() => boardDoc.setCommentResolved(root.id, !root.resolved)}
                      >
                        {root.resolved ? "Buka kembali" : "Tandai selesai"}
                      </button>
                    </>
                  )}
                  {onFocusItem && root.itemId && root.itemId !== "board" && (
                    <button
                      type="button"
                      style={{ border: "none", background: "transparent", padding: 0, fontSize: 11, color: "var(--sb-text-muted)", cursor: "pointer" }}
                      onClick={() => onFocusItem(root.itemId)}
                    >
                      Lihat item
                    </button>
                  )}
                </div>

                {replies.length > 0 && (
                  <div
                    style={{
                      marginTop: 8,
                      paddingLeft: 12,
                      borderLeft: "1px solid var(--sb-border-hairline)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    {replies.map((rep) => (
                      <div key={rep.id} style={{ fontSize: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 600 }}>
                          {rep.isAgent && <span className="sb-agent-ring-dot" aria-hidden="true" />}
                          <span>{rep.authorName}</span>
                        </div>
                        <div style={{ color: "var(--sb-text-secondary)", marginTop: 2 }}>{rep.text}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {!readOnly && (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 8, borderTop: "1px solid var(--sb-border-hairline)" }}>
          {replyToId && (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--sb-accent-sage)" }}>
              <span>Membalas thread terpilih</span>
              <button
                type="button"
                style={{ border: "none", background: "transparent", color: "inherit", cursor: "pointer" }}
                onClick={() => setReplyToId("")}
              >
                Batal
              </button>
            </div>
          )}

          {mentionTargets.length > 0 && (
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {mentionTargets.slice(0, 6).map((handle) => (
                <button
                  key={handle}
                  type="button"
                  style={{
                    border: "1px solid var(--sb-border-hairline)",
                    background: "var(--sb-bg-inset)",
                    borderRadius: 6,
                    padding: "2px 6px",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                  onClick={() => setDraft((prev) => `${prev}${prev.endsWith(" ") || prev === "" ? "" : " "}@${handle} `)}
                >
                  @{handle}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              className="input-field"
              style={{ minHeight: 38, fontSize: 13 }}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Tulis komentar atau mention @nama..."
            />
            <button type="submit" className="btn-primary" style={{ minHeight: 38, padding: "0 12px" }}>
              Kirim
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
