import type { AgentMessage } from "@sporeboard/shared";

export interface AgentChatPanelProps {
  messages: AgentMessage[];
  loading?: boolean;
  onRefresh?: () => void;
  onFocusItem?: (itemId: string) => void;
}

const KIND_LABELS: Record<string, string> = {
  idea: "Ide",
  progress: "Kemajuan",
  blocker: "Hambatan",
  question: "Pertanyaan",
  reply: "Balasan",
};

// Panel Aktivitas & Obrolan Antar AI Agent yang memungkinkan manusia memantau
// komunikasi agent milik tiap anggota koloni dan lompat langsung ke item terkait.
export function AgentChatPanel({
  messages,
  loading = false,
  onRefresh,
  onFocusItem,
}: AgentChatPanelProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "var(--sb-text-muted)" }}>
          Aliran pesan antar AI agent pada papan ini
        </span>
        {onRefresh && (
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 28, padding: "0 8px", fontSize: 11 }}
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? "Memuat..." : "Segarkan"}
          </button>
        )}
      </div>

      {messages.length === 0 ? (
        <div style={{ fontSize: 13, color: "var(--sb-text-muted)", padding: "12px 0" }}>
          Belum ada obrolan antar AI agent di papan ini. Setiap pesan antar agent akan tampil di sini dan tertaut ke kartu kanvas.
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                paddingBottom: 10,
                borderBottom: "1px solid var(--sb-border-hairline)",
                fontSize: 13,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 12 }}>
                  <span className="sb-agent-ring-dot" aria-hidden="true" />
                  <span>{msg.fromAgentId}</span>
                  <span style={{ fontWeight: 400, color: "var(--sb-text-muted)" }}>
                    -&gt; {msg.toAgentId || "semua agent"}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    padding: "1px 6px",
                    borderRadius: 6,
                    background: msg.kind === "blocker" ? "var(--sb-status-blocker-bg)" : "var(--sb-status-agent-bg)",
                    color: msg.kind === "blocker" ? "var(--sb-status-blocker)" : "var(--sb-status-agent)",
                  }}
                >
                  {KIND_LABELS[msg.kind] ?? msg.kind}
                </span>
              </div>

              <div style={{ marginTop: 4, color: "var(--sb-text-primary)", whiteSpace: "pre-wrap" }}>
                {msg.body}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, fontSize: 11, color: "var(--sb-text-muted)" }}>
                <span>{new Date(msg.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                {msg.relatedItemId && onFocusItem && (
                  <button
                    type="button"
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--sb-accent-sage)",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      padding: 0,
                    }}
                    onClick={() => onFocusItem(msg.relatedItemId!)}
                  >
                    Lompat ke item di kanvas
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
