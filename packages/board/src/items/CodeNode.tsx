import { memo, useMemo } from "react";
import { NodeResizer, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import * as Y from "yjs";
import { useBoardContext, useNodeEntryMotion } from "../canvas/BoardContext.js";
import { useHoverScrollRef } from "../canvas/useHoverScroll.js";
import { ItemTimestampTag } from "../components/ItemTimestampTag.js";
import { NodeHandles } from "../components/NodeHandles.js";
import { CollaborativeCodeEditor } from "../editor/CollaborativeCodeEditor.js";
import {
  CODE_LANGUAGES,
  DEFAULT_CODE_LANGUAGE,
  findCodeLanguage,
  normalizeCodeLanguage,
} from "../editor/codeLanguage.js";
import { buildBaseItemMap, type ItemKindDefinition, type SporeNodeData } from "../registry.js";
import { getVoterIds } from "../yjs/doc.js";

function CodeNodeInner({ id, data, selected }: NodeProps) {
  const nodeData = data as SporeNodeData;
  const entryMotion = useNodeEntryMotion(id);
  const bodyScrollRef = useHoverScrollRef();
  const {
    boardDoc,
    awareness,
    author,
    readOnly,
    editingPeersByItem,
    memberNamesById,
    connectMode,
    connectSourceId,
    activeEditItemId,
    onSetEditingItem,
    onSetActiveEditItem,
    onNodeTapForConnect,
    onOpenComments,
  } = useBoardContext();

  const isEditing = !readOnly && activeEditItemId === id;

  const itemMap = nodeData.itemMap;
  const title = String(itemMap.get("title") ?? "");
  const language = normalizeCodeLanguage(itemMap.get("language"));
  const isAgent = Boolean(itemMap.get("isAgent"));
  const createdByName = String(itemMap.get("createdByName") ?? "Anggota");
  const voterIds = getVoterIds(itemMap);
  const hasVoted = voterIds.includes(author.userId);
  const typingPeers = editingPeersByItem[id] ?? [];

  const yText = useMemo(() => {
    const existing = itemMap.get("text");
    if (existing instanceof Y.Text) return existing;
    const created = new Y.Text();
    if (typeof existing === "string" && existing.length > 0) {
      created.insert(0, existing);
    }
    boardDoc.transactLocal(() => {
      itemMap.set("text", created);
    });
    return created;
  }, [itemMap, boardDoc]);

  const voterTooltip = voterIds
    .map((uid) => memberNamesById[uid] ?? (uid === author.userId ? author.name : uid.slice(0, 8)))
    .join(", ");

  const cardClass = [
    "sb-node-card",
    "sb-code-node",
    selected ? "is-selected" : "",
    isEditing ? "is-editing" : "",
    connectSourceId === id ? "is-connect-source" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      className={cardClass}
      {...entryMotion}
      onClick={() => {
        if (connectMode) {
          onNodeTapForConnect(id);
        }
      }}
      onDoubleClick={(e) => {
        if (!readOnly && !connectMode) {
          e.stopPropagation();
          onSetActiveEditItem(id);
        }
      }}
    >
      <NodeResizer
        isVisible={Boolean(selected) && !readOnly}
        minWidth={280}
        minHeight={180}
        lineStyle={{ borderColor: "var(--sb-accent-sage)" }}
        handleStyle={{
          width: 8,
          height: 8,
          borderRadius: 4,
          background: "var(--sb-bg-surface)",
          border: "1.5px solid var(--sb-accent-sage)",
        }}
        onResizeEnd={(_ev, params) => {
          boardDoc.resizeItem(id, params.width, params.height);
        }}
      />

      <NodeHandles nodeId={id} />

      <div className="sb-node-header">
        <input
          type="text"
          className={isEditing ? "sb-node-title-input nodrag" : "sb-node-title-input"}
          value={title}
          readOnly={readOnly || !isEditing}
          tabIndex={isEditing ? 0 : -1}
          style={isEditing ? undefined : { pointerEvents: "none" }}
          placeholder="Judul kode"
          aria-label="Judul item kode"
          onChange={(e) => boardDoc.updateItemField(id, "title", e.target.value)}
        />
        <select
          className="sb-code-lang-select nodrag"
          value={language}
          disabled={readOnly}
          aria-label="Bahasa pemrograman"
          title="Pilih bahasa pemrograman"
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => boardDoc.updateItemField(id, "language", e.target.value)}
        >
          {CODE_LANGUAGES.map((lang) => (
            <option key={lang.id} value={lang.id}>
              {lang.label}
            </option>
          ))}
        </select>
        {isAgent && (
          <span className="sb-agent-ring-badge" title={`Dibuat oleh AI agent ${createdByName}`}>
            <span className="sb-agent-ring-dot" aria-hidden="true" />
            agent
          </span>
        )}
        {!readOnly && (
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Hapus item kode"
            title="Hapus item kode (bisa dipulihkan)"
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.softDeleteItem(id);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M5 4.5l.6 8.5h4.8l.6-8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      <div ref={bodyScrollRef} className="sb-node-body">
        <CollaborativeCodeEditor
          yText={yText}
          language={language}
          awareness={awareness}
          undoManager={boardDoc.undoManager}
          readOnly={readOnly}
          interactive={isEditing}
          onFocusChange={(focused) => onSetEditingItem(focused ? id : null)}
          onLocalContentChange={() => boardDoc.scheduleItemContentTouch(id)}
        />
      </div>

      <div className="sb-node-footer">
        <div className="sb-node-footer-meta">
          <span className="sb-node-footer-author">{createdByName}</span>
          <ItemTimestampTag itemMap={itemMap} />
          {typingPeers.length > 0 && (
            <span className="sb-typing-pill">
              {typingPeers[0].user.name} sedang mengetik
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Dukung item kode"
            title={voterIds.length > 0 ? `Pemilih: ${voterTooltip}` : "Berikan suara"}
            style={{
              fontSize: 11,
              gap: 4,
              padding: "2px 7px",
              color: hasVoted ? "var(--sb-accent-sage)" : "var(--sb-text-muted)",
              background: hasVoted ? "var(--sb-accent-sage-soft)" : "transparent",
            }}
            onClick={(e) => {
              e.stopPropagation();
              boardDoc.toggleVote(id, author.userId);
            }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M8 3l4.5 6H9.8v4H6.2V9H3.5L8 3z" strokeLinejoin="round" />
            </svg>
            <span>{voterIds.length}</span>
          </button>

          <button
            type="button"
            className="sb-icon-btn nodrag"
            aria-label="Buka diskusi item kode"
            title="Buka diskusi"
            onClick={(e) => {
              e.stopPropagation();
              onOpenComments(id);
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4.5a1.5 1.5 0 011.5-1.5h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.2V11H4.5A1.5 1.5 0 013 9.5v-5z" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export const CodeNode = memo(CodeNodeInner);

export const codeItemKind: ItemKindDefinition = {
  type: "code",
  label: "Kode",
  defaultSize: { width: 380, height: 280 },
  Component: CodeNode,
  createDefault: (position, createdBy) => ({
    type: "code",
    x: position.x,
    y: position.y,
    title: "Kode baru",
    language: DEFAULT_CODE_LANGUAGE,
    text: "",
    createdBy,
  }),
  createYMap: (id, position, author, extra) => {
    const map = buildBaseItemMap(
      id,
      "code",
      position,
      { width: 380, height: 280 },
      author,
      String(extra?.title ?? "Kode baru"),
    );
    const requested = String(extra?.language ?? "").trim().toLowerCase();
    map.set("language", findCodeLanguage(requested)?.id ?? DEFAULT_CODE_LANGUAGE);
    const yText = new Y.Text();
    if (typeof extra?.text === "string" && extra.text.length > 0) {
      yText.insert(0, extra.text);
    }
    map.set("text", yText);
    return map;
  },
  serializeForAgent: (data) =>
    `[code:${normalizeCodeLanguage(data.language)}] ${String(data.title ?? "")}: ${String(data.text ?? "")}`,
  serializeYMapForAgent: (itemMap) => {
    const title = String(itemMap.get("title") ?? "");
    const language = normalizeCodeLanguage(itemMap.get("language"));
    const rawText = itemMap.get("text");
    const content = rawText instanceof Y.Text ? rawText.toString() : String(rawText ?? "");
    return `[code:${language}] ${title}: ${content}`;
  },
};
