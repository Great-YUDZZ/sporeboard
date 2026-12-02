import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Awareness } from "y-protocols/awareness";
import type { ItemType, PresenceState } from "@sporeboard/shared";
import { HyphaEdge } from "../edges/HyphaEdge.js";
import type { ItemKindRegistry, SporeNodeData } from "../registry.js";
import type { BoardAuthor, SporeBoardDoc } from "../yjs/doc.js";
import { BoardProvider } from "./BoardContext.js";
import { FloatingDock } from "./FloatingDock.js";

export interface SporeCanvasProps {
  boardDoc: SporeBoardDoc;
  registry: ItemKindRegistry;
  author: BoardAuthor;
  awareness?: Awareness | null;
  reduceMotion?: boolean;
  readOnly?: boolean;
  editingPeersByItem?: Record<string, PresenceState[]>;
  memberNamesById?: Record<string, string>;
  focusItemId?: string | null;
  onFocusHandled?: () => void;
  onCursorMove?: (canvasPoint: { x: number; y: number } | null) => void;
  onSetEditingItem?: (itemId: string | null) => void;
  onOpenComments?: (itemId: string) => void;
  onTriggerUpload?: () => void;
  onRequestUploadMedia?: (kind: "image" | "video" | "file", itemId: string, file: File) => Promise<void>;
  onOpenLightbox?: (url: string, title: string) => void;
  onKanbanHumanAction?: (
    action: "create" | "mark_done" | "reopen",
    itemId: string,
    payload: Record<string, unknown>,
  ) => Promise<void>;
  resolveFileUrl?: (hash: string) => string;
  renderOverlay?: (rf: ReactFlowInstance<Node<SporeNodeData>, Edge> | null) => ReactNode;
  emptyState?: ReactNode;
}

const edgeTypes = {
  hypha: HyphaEdge,
};

function SporeCanvasInner({
  boardDoc,
  registry,
  author,
  awareness = null,
  reduceMotion = false,
  readOnly = false,
  editingPeersByItem = {},
  memberNamesById = {},
  focusItemId = null,
  onFocusHandled,
  onCursorMove,
  onSetEditingItem,
  onOpenComments,
  onTriggerUpload,
  onRequestUploadMedia,
  onOpenLightbox,
  onKanbanHumanAction,
  resolveFileUrl,
  renderOverlay,
  emptyState,
}: SporeCanvasProps) {
  const rf = useReactFlow();
  const [revision, setRevision] = useState(0);
  const [connectMode, setConnectMode] = useState(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const dragDraftPos = useRef<Map<string, { x: number; y: number }>>(new Map());
  const seenItemIdsRef = useRef<Set<string>>(new Set());
  const rfInstanceRef = useRef<ReactFlowInstance<Node<SporeNodeData>, Edge> | null>(null);

  // Amati seluruh perubahan Yjs pada items & edges (deep) dengan throttle microtask.
  useEffect(() => {
    let scheduled = false;
    const bump = () => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        setRevision((r) => r + 1);
      });
    };

    boardDoc.items.observeDeep(bump);
    boardDoc.edges.observeDeep(bump);
    return () => {
      boardDoc.items.unobserveDeep(bump);
      boardDoc.edges.unobserveDeep(bump);
    };
  }, [boardDoc]);

  // Pintasan keyboard Ctrl+Z / Cmd+Z untuk Undo per-user (hanya aksi sendiri).
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          Boolean(target.closest(".cm-editor")));
      if (inEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          boardDoc.redo();
        } else {
          boardDoc.undo();
        }
      }
      if (e.key === "Escape" && (connectMode || selectionMode)) {
        setConnectMode(false);
        setConnectSourceId(null);
        setSelectionMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [boardDoc, readOnly, connectMode, selectionMode]);

  // Fokus kamera ke item tertentu saat diklik dari panel Diskusi / Obrolan Agent.
  useEffect(() => {
    if (!focusItemId) return;
    const item = boardDoc.items.get(focusItemId);
    if (item && !Boolean(item.get("deleted"))) {
      const x = Number(item.get("x") ?? 0) + Number(item.get("width") ?? 240) / 2;
      const y = Number(item.get("y") ?? 0) + Number(item.get("height") ?? 160) / 2;
      rf.setCenter(x, y, { zoom: 1, duration: reduceMotion ? 0 : 220 });
      setSelectedIds(new Set([focusItemId]));
    }
    onFocusHandled?.();
  }, [focusItemId, boardDoc, rf, reduceMotion, onFocusHandled]);

  const nodeTypes = useMemo(() => registry.buildReactFlowNodeTypes(), [registry]);
  const availableTypes = useMemo(() => registry.list().map((k) => k.type), [registry]);

  const nodes: Node<SporeNodeData>[] = useMemo(() => {
    const snapshots = boardDoc.listItems(false);
    return snapshots.map((item) => {
      const pendingPos = dragDraftPos.current.get(item.id);
      return {
        id: item.id,
        type: item.type,
        position: pendingPos ?? { x: item.x, y: item.y },
        style: { width: item.width, height: item.height },
        selected: selectedIds.has(item.id),
        data: {
          itemId: item.id,
          itemType: item.type,
          itemMap: item.rawMap,
          revision,
        },
      };
    });
  }, [boardDoc, revision, selectedIds]);

  const edges: Edge[] = useMemo(() => {
    return boardDoc.listActiveEdges().map((edge) => ({
      id: edge.id,
      source: edge.from,
      target: edge.to,
      type: "hypha",
      data: { label: edge.label },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 16,
        height: 16,
        color: "var(--sb-accent-sage)",
      },
    }));
  }, [boardDoc, revision]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      let needsBump = false;
      for (const ch of changes) {
        if (ch.type === "position") {
          if (ch.position) {
            if (ch.dragging) {
              dragDraftPos.current.set(ch.id, ch.position);
              needsBump = true;
            } else {
              dragDraftPos.current.delete(ch.id);
              boardDoc.moveItem(ch.id, ch.position.x, ch.position.y);
            }
          }
        } else if (ch.type === "select") {
          setSelectedIds((prev) => {
            const next = new Set(prev);
            if (ch.selected) next.add(ch.id);
            else next.delete(ch.id);
            return next;
          });
        } else if (ch.type === "remove" && !readOnly) {
          boardDoc.softDeleteItem(ch.id);
        }
      }
      if (needsBump) {
        setRevision((r) => r + 1);
      }
    },
    [boardDoc, readOnly],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (readOnly || !connection.source || !connection.target) return;
      boardDoc.createEdge(connection.source, connection.target, "", author.userId);
    },
    [boardDoc, author.userId, readOnly],
  );

  const handleNodeTapForConnect = useCallback(
    (itemId: string) => {
      if (!connectMode || readOnly) return;
      if (!connectSourceId) {
        setConnectSourceId(itemId);
        return;
      }
      if (connectSourceId === itemId) {
        setConnectSourceId(null);
        return;
      }
      boardDoc.createEdge(connectSourceId, itemId, "", author.userId);
      setConnectSourceId(null);
      setConnectMode(false);
    },
    [connectMode, connectSourceId, readOnly, boardDoc, author.userId],
  );

  const handleAddItem = useCallback(
    (type: ItemType) => {
      if (readOnly) return;
      const vp = rf.getViewport();
      const centerX = (-vp.x + window.innerWidth * 0.42) / vp.zoom + (Math.random() * 48 - 24);
      const centerY = (-vp.y + window.innerHeight * 0.36) / vp.zoom + (Math.random() * 48 - 24);
      const { id, map } = registry.createItemYMap(type, { x: centerX, y: centerY }, author);
      boardDoc.insertItemMap(id, map);
      setSelectedIds(new Set([id]));
    },
    [readOnly, rf, registry, author, boardDoc],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!onCursorMove) return;
      const pt = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      onCursorMove(pt);
    },
    [rf, onCursorMove],
  );

  const handlePointerLeave = useCallback(() => {
    onCursorMove?.(null);
  }, [onCursorMove]);

  const shouldAnimateEntry = useCallback((itemId: string) => {
    if (seenItemIdsRef.current.has(itemId)) {
      return false;
    }
    seenItemIdsRef.current.add(itemId);
    return true;
  }, []);

  const contextValue = useMemo(
    () => ({
      boardDoc,
      awareness,
      author,
      reduceMotion,
      readOnly,
      editingPeersByItem,
      memberNamesById,
      connectMode,
      connectSourceId,
      shouldAnimateEntry,
      onSetEditingItem: (itemId: string | null) => onSetEditingItem?.(itemId),
      onNodeTapForConnect: handleNodeTapForConnect,
      onOpenComments: (itemId: string) => onOpenComments?.(itemId),
      onRequestUploadMedia,
      onOpenLightbox,
      onKanbanHumanAction,
      resolveFileUrl,
      onAddItem: handleAddItem,
    }),
    [
      boardDoc,
      awareness,
      author,
      reduceMotion,
      readOnly,
      editingPeersByItem,
      memberNamesById,
      connectMode,
      connectSourceId,
      shouldAnimateEntry,
      onSetEditingItem,
      handleNodeTapForConnect,
      onOpenComments,
      onRequestUploadMedia,
      onOpenLightbox,
      onKanbanHumanAction,
      resolveFileUrl,
      handleAddItem,
    ],
  );

  const shellClassName = [
    "sb-canvas-shell",
    reduceMotion ? "sb-no-motion" : "",
    selectionMode && !connectMode ? "is-selection-mode" : "",
    connectMode ? "is-connect-mode" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <BoardProvider value={contextValue}>
      <div
        className={shellClassName}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onConnect={onConnect}
          onInit={(inst) => {
            rfInstanceRef.current = inst;
          }}
          onlyRenderVisibleElements
          snapToGrid={snapToGrid}
          snapGrid={[16, 16]}
          minZoom={0.2}
          maxZoom={2.5}
          panOnDrag={selectionMode ? [1, 2] : true}
          selectionOnDrag={selectionMode && !connectMode}
          selectionKeyCode="Shift"
          panOnScroll={false}
          zoomOnPinch
          deleteKeyCode={readOnly ? null : ["Delete"]}
          fitView={nodes.length > 0 && nodes.length <= 20}
        >
          <Controls position="bottom-left" showInteractive={false} />
          <MiniMap
            position="bottom-right"
            pannable
            zoomable
            style={{
              backgroundColor: "var(--sb-bg-surface)",
              border: "1px solid var(--sb-border-hairline)",
              borderRadius: 12,
            }}
            nodeColor="var(--sb-border-strong)"
          />
        </ReactFlow>

        {nodes.length === 0 && emptyState}

        {connectMode && (
          <div
            role="status"
            style={{
              position: "absolute",
              top: 72,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 25,
              padding: "8px 14px",
              borderRadius: 10,
              background: "var(--sb-bg-surface)",
              border: "1px solid var(--sb-accent-sage)",
              color: "var(--sb-text-primary)",
              fontSize: 13,
              boxShadow: "var(--sb-shadow-card)",
            }}
          >
            {connectSourceId
              ? "Sekarang ketuk kartu tujuan untuk menghubungkan panah hifa."
              : "Ketuk kartu asal untuk memulai panah hifa (Esc untuk batal)."}
          </div>
        )}

        {renderOverlay?.(rfInstanceRef.current)}

        <FloatingDock
          availableTypes={availableTypes}
          connectMode={connectMode}
          selectionMode={selectionMode}
          snapToGrid={snapToGrid}
          canUndo={boardDoc.canUndo()}
          readOnly={readOnly}
          onSelectDefaultMode={() => {
            setConnectMode(false);
            setConnectSourceId(null);
            setSelectionMode(false);
          }}
          onToggleSelectionMode={() => {
            setConnectMode(false);
            setConnectSourceId(null);
            setSelectionMode((prev) => !prev);
          }}
          onToggleConnectMode={() => {
            setSelectionMode(false);
            setConnectMode((prev) => !prev);
            setConnectSourceId(null);
          }}
          onToggleSnapToGrid={() => setSnapToGrid((prev) => !prev)}
          onAddItem={handleAddItem}
          onTriggerUpload={onTriggerUpload}
          onUndo={() => boardDoc.undo()}
        />
      </div>
    </BoardProvider>
  );
}

export function SporeCanvas(props: SporeCanvasProps) {
  return (
    <ReactFlowProvider>
      <SporeCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
