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
  applyNodeChanges,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Awareness } from "y-protocols/awareness";
import type { ItemType, PresenceState } from "@sporeboard/shared";
import { ArrowDraftOverlay, PendingHyphaOverlay } from "../edges/HyphaConnectionLine.js";
import { HyphaEdge } from "../edges/HyphaEdge.js";
import {
  chaikinSmooth,
  chordShapeFromPoints,
  findSnapTarget,
  isNearlyStraight,
  pathLength,
  sideAnchor,
  simplifyPath,
  trimPathBetweenRects,
  type FlowPoint,
  type NodeRect,
} from "../edges/arrowGeometry.js";
import { DocumentEditorModal } from "../editor/DocumentEditorModal.js";
import type { ItemKindRegistry, SporeNodeData } from "../registry.js";
import { normalizeHexColor } from "../theme/cursorColor.js";
import { normalizeHandleSide, type BoardAuthor, type HandleSide, type SporeBoardDoc } from "../yjs/doc.js";
import {
  BoardProvider,
  type HandleTargetRef,
  type PendingConnectionState,
} from "./BoardContext.js";
import { FloatingDock } from "./FloatingDock.js";
import { reconcileNodesFromYjs } from "./nodeReconcile.js";

export interface SporeCanvasProps {
  boardDoc: SporeBoardDoc;
  registry: ItemKindRegistry;
  author: BoardAuthor;
  awareness?: Awareness | null;
  reduceMotion?: boolean;
  readOnly?: boolean;
  editingPeersByItem?: Record<string, PresenceState[]>;
  memberNamesById?: Record<string, string>;
  memberColorsById?: Record<string, string>;
  focusItemId?: string | null;
  onFocusHandled?: () => void;
  onCursorMove?: (canvasPoint: { x: number; y: number } | null) => void;
  onSetEditingItem?: (itemId: string | null) => void;
  onOpenComments?: (itemId: string) => void;
  onTriggerUpload?: () => void;
  onRequestUploadMedia?: (kind: "image" | "video" | "file", itemId: string, file: File) => Promise<void>;
  onUploadFileBlob?: (file: File) => Promise<{
    sha256: string;
    name: string;
    mime: string;
    sizeBytes: number;
  }>;
  onNotify?: (message: string) => void;
  onOpenLightbox?: (url: string, title: string) => void;
  onKanbanHumanAction?: (
    action: "create" | "move" | "mark_done" | "reopen" | "delete",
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
  memberColorsById = {},
  focusItemId = null,
  onFocusHandled,
  onCursorMove,
  onSetEditingItem,
  onOpenComments,
  onTriggerUpload,
  onRequestUploadMedia,
  onUploadFileBlob,
  onNotify,
  onOpenLightbox,
  onKanbanHumanAction,
  resolveFileUrl,
  renderOverlay,
  emptyState,
}: SporeCanvasProps) {
  const rf = useReactFlow();
  const [revision, setRevision] = useState(0);
  const [connectMode, setConnectMode] = useState(false);
  const [editingDocItemId, setEditingDocItemId] = useState<string | null>(null);
  const [pendingConnection, setPendingConnection] = useState<PendingConnectionState | null>(null);
  const [hoveredTargetHandle, setHoveredTargetHandle] = useState<HandleTargetRef | null>(null);
  const [pointerFlowPos, setPointerFlowPos] = useState<{ x: number; y: number } | null>(null);
  const [activeEditItemId, setActiveEditItemId] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<Set<string>>(() => new Set());
  const [awarenessColorsById, setAwarenessColorsById] = useState<Record<string, string>>({});
  const draggingIdsRef = useRef<Set<string>>(new Set());
  const lastDragPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const hoveredTargetRef = useRef<HandleTargetRef | null>(null);
  const seenItemIdsRef = useRef<Set<string>>(new Set());
  const rfInstanceRef = useRef<ReactFlowInstance<Node<SporeNodeData>, Edge> | null>(null);
  const lastCursorSampleRef = useRef<number>(0);
  // Draft panah gambar tangan: titik mentah di ruang flow, plus frame throttle preview.
  const [arrowDraft, setArrowDraft] = useState<FlowPoint[] | null>(null);
  const arrowDraftRef = useRef<FlowPoint[] | null>(null);
  const arrowDraftFrameRef = useRef<number | null>(null);
  // Saat panah dimulai dari titik sisi kartu, pangkal dan sisinya dikunci.
  const arrowSourceRef = useRef<{ nodeId: string; side: HandleSide } | null>(null);
  const nodesRef = useRef<Node<SporeNodeData>[]>([]);

  hoveredTargetRef.current = hoveredTargetHandle;

  const [nodes, setNodes] = useState<Node<SporeNodeData>[]>(() =>
    reconcileNodesFromYjs([], boardDoc.listItems(false), 0, draggingIdsRef.current),
  );
  nodesRef.current = nodes;

  // Pantau warna kursor peer aktif di Awareness agar warna panah kolaborator ikut berubah real-time.
  useEffect(() => {
    if (!awareness) {
      setAwarenessColorsById({});
      return;
    }
    const syncColors = () => {
      const next: Record<string, string> = {};
      awareness.getStates().forEach((raw) => {
        if (!raw || typeof raw !== "object") return;
        const candidate = raw as Partial<PresenceState>;
        const uid = candidate.user?.userId;
        const hex = normalizeHexColor(candidate.user?.color);
        if (uid && hex) {
          next[uid] = hex;
        }
      });
      setAwarenessColorsById((prev) => {
        const prevKeys = Object.keys(prev);
        const nextKeys = Object.keys(next);
        if (
          prevKeys.length === nextKeys.length &&
          nextKeys.every((k) => prev[k] === next[k])
        ) {
          return prev;
        }
        return next;
      });
    };
    syncColors();
    awareness.on("change", syncColors);
    return () => {
      awareness.off("change", syncColors);
    };
  }, [awareness]);

  // Selaraskan state nodes React Flow setiap kali Yjs (boardDoc atau revision) berubah,
  // sambil mempertahankan `measured`, `dragging`, dan `selected` agar tidak pernah berkedip.
  useEffect(() => {
    setNodes((prev) =>
      reconcileNodesFromYjs(prev, boardDoc.listItems(false), revision, draggingIdsRef.current),
    );
  }, [boardDoc, revision]);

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

  // Pintasan keyboard Ctrl+Z / Cmd+Z untuk Undo per-user, Ctrl+Shift+Z / Ctrl+Y untuk Redo,
  // dan Escape untuk membatalkan mode aktif.
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (arrowDraftRef.current) {
          arrowDraftRef.current = null;
          arrowSourceRef.current = null;
          if (arrowDraftFrameRef.current !== null) {
            cancelAnimationFrame(arrowDraftFrameRef.current);
            arrowDraftFrameRef.current = null;
          }
          setArrowDraft(null);
        }
        if (pendingConnection || connectMode || selectionMode || activeEditItemId) {
          setConnectMode(false);
          setPendingConnection(null);
          setHoveredTargetHandle(null);
          setSelectionMode(false);
          setActiveEditItemId(null);
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        }
        return;
      }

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
        return;
      }
      // Ctrl+Y / Cmd+Y sebagai alternatif redo.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        boardDoc.redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [boardDoc, readOnly, connectMode, selectionMode, pendingConnection, activeEditItemId]);

  // Fokus kamera ke item tertentu saat diklik dari panel Diskusi / Obrolan Agent.
  useEffect(() => {
    if (!focusItemId) return;
    const item = boardDoc.items.get(focusItemId);
    if (item && !Boolean(item.get("deleted"))) {
      const x = Number(item.get("x") ?? 0) + Number(item.get("width") ?? 240) / 2;
      const y = Number(item.get("y") ?? 0) + Number(item.get("height") ?? 160) / 2;
      rf.setCenter(x, y, { zoom: 1, duration: reduceMotion ? 0 : 220 });
      setNodes((prev) =>
        prev.map((n) => {
          const shouldSelect = n.id === focusItemId;
          return n.selected === shouldSelect ? n : { ...n, selected: shouldSelect };
        }),
      );
    }
    onFocusHandled?.();
  }, [focusItemId, boardDoc, rf, reduceMotion, onFocusHandled]);

  const nodeTypes = useMemo(() => registry.buildReactFlowNodeTypes(), [registry]);
  const availableTypes = useMemo(() => registry.list().map((k) => k.type), [registry]);

  const edges: Edge[] = useMemo(() => {
    const localColor = normalizeHexColor(author.color);
    return boardDoc.listActiveEdges().map((edge) => {
      const isSelected = selectedEdgeIds.has(edge.id);
      // Warna pilihan manual menang; tanpa itu panah mengikuti warna kursor pemiliknya.
      const ownerColor =
        normalizeHexColor(edge.strokeColor) ??
        (edge.createdBy === author.userId ? localColor : null) ??
        awarenessColorsById[edge.createdBy] ??
        normalizeHexColor(memberColorsById[edge.createdBy]) ??
        normalizeHexColor(edge.color);
      return {
        id: edge.id,
        source: edge.from,
        target: edge.to,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
        type: "hypha",
        selected: isSelected,
        data: {
          label: edge.label,
          color: ownerColor ?? undefined,
          shape: edge.shape,
          strokeWidth: edge.strokeWidth,
          strokeStyle: edge.strokeStyle,
          headType: edge.headType,
          opacity: edge.opacity,
        },
      };
    });
  }, [boardDoc, revision, selectedEdgeIds, author.userId, author.color, awarenessColorsById, memberColorsById]);

  const onNodesChange = useCallback(
    (changes: NodeChange<Node<SporeNodeData>>[]) => {
      const nonRemoveChanges: NodeChange<Node<SporeNodeData>>[] = [];
      const removedIds: string[] = [];

      for (const ch of changes) {
        if (ch.type === "position") {
          if (ch.dragging) {
            draggingIdsRef.current.add(ch.id);
            if (ch.position) {
              lastDragPosRef.current.set(ch.id, ch.position);
            }
          } else {
            draggingIdsRef.current.delete(ch.id);
            const finalPos = ch.position ?? lastDragPosRef.current.get(ch.id);
            lastDragPosRef.current.delete(ch.id);
            if (finalPos && !readOnly) {
              boardDoc.moveItem(ch.id, finalPos.x, finalPos.y);
            }
          }
          nonRemoveChanges.push(ch);
        } else if (ch.type === "select") {
          if (!ch.selected) {
            setActiveEditItemId((prev) => (prev === ch.id ? null : prev));
          }
          nonRemoveChanges.push(ch);
        } else if (ch.type === "remove") {
          if (!readOnly) {
            removedIds.push(ch.id);
            setActiveEditItemId((prev) => (prev === ch.id ? null : prev));
          }
        } else {
          // Pertahankan `dimensions` dan perubahan internal lain lewat applyNodeChanges.
          nonRemoveChanges.push(ch);
        }
      }

      // Hapus massal dalam satu transaksi supaya multi-select jadi satu langkah undo.
      if (removedIds.length > 0) {
        boardDoc.softDeleteItems(removedIds);
      }

      if (nonRemoveChanges.length > 0) {
        setNodes((prev) => applyNodeChanges(nonRemoveChanges, prev));
      }
    },
    [boardDoc, readOnly],
  );

  const handleNodeDragStop = useCallback(
    (_ev: unknown, node: Node<SporeNodeData>) => {
      const hadPending = lastDragPosRef.current.delete(node.id);
      draggingIdsRef.current.delete(node.id);
      if (hadPending && !readOnly && node.position) {
        boardDoc.moveItem(node.id, node.position.x, node.position.y);
      }
    },
    [boardDoc, readOnly],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      const removedEdgeIds: string[] = [];
      for (const ch of changes) {
        if (ch.type === "select") {
          setSelectedEdgeIds((prev) => {
            const has = prev.has(ch.id);
            if ((ch.selected && has) || (!ch.selected && !has)) return prev;
            const next = new Set(prev);
            if (ch.selected) next.add(ch.id);
            else next.delete(ch.id);
            return next;
          });
        } else if (ch.type === "remove" && !readOnly) {
          removedEdgeIds.push(ch.id);
          setSelectedEdgeIds((prev) => {
            if (!prev.has(ch.id)) return prev;
            const next = new Set(prev);
            next.delete(ch.id);
            return next;
          });
        }
      }
      if (removedEdgeIds.length > 0) {
        boardDoc.softDeleteEdges(removedEdgeIds);
      }
    },
    [boardDoc, readOnly],
  );

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      if (readOnly || !newConnection.source || !newConnection.target) return;
      const srcSide = normalizeHandleSide(newConnection.sourceHandle, "right");
      const dstSide = normalizeHandleSide(newConnection.targetHandle, "left");
      boardDoc.reconnectEdge(oldEdge.id, newConnection.source, newConnection.target, srcSide, dstSide);
    },
    [boardDoc, readOnly],
  );

  const handleStartEdgeReconnect = useCallback(
    (
      edgeId: string,
      movingEnd: "source" | "target",
      pointerClientPos: { x: number; y: number },
    ) => {
      if (readOnly) return;
      const edgeMap = boardDoc.edges.get(edgeId);
      if (!edgeMap || Boolean(edgeMap.get("deleted"))) return;
      const from = String(edgeMap.get("from") ?? "");
      const to = String(edgeMap.get("to") ?? "");
      const srcSide = normalizeHandleSide(edgeMap.get("sourceHandle"), "right");
      const dstSide = normalizeHandleSide(edgeMap.get("targetHandle"), "left");
      if (!from || !to) return;

      const fixedNodeId = movingEnd === "source" ? to : from;
      const fixedHandle = movingEnd === "source" ? dstSide : srcSide;

      setActiveEditItemId(null);
      setHoveredTargetHandle(null);
      setPointerFlowPos(rf.screenToFlowPosition(pointerClientPos));
      setPendingConnection({
        kind: "reconnect",
        edgeId,
        movingEnd,
        fixedNodeId,
        fixedHandle,
      });

      const onWindowPointerUp = (upEv: PointerEvent) => {
        window.removeEventListener("pointerup", onWindowPointerUp, true);
        const dist = Math.hypot(
          upEv.clientX - pointerClientPos.x,
          upEv.clientY - pointerClientPos.y,
        );
        // Jika user menyeret (dist > 6px), langsung cek apakah dilepas di atas titik sisi valid;
        // jika dilepas di ruang kosong, batalkan dan kembalikan panah ke titik semula.
        if (dist > 6) {
          let targetNodeId: string | null = hoveredTargetRef.current?.nodeId ?? null;
          let targetSide: HandleSide | null = hoveredTargetRef.current?.handleId ?? null;

          if (!targetNodeId || !targetSide) {
            const el = document
              .elementFromPoint(upEv.clientX, upEv.clientY)
              ?.closest("[data-sb-node][data-sb-handle]") as HTMLElement | null;
            if (el) {
              targetNodeId = el.getAttribute("data-sb-node");
              targetSide = normalizeHandleSide(el.getAttribute("data-sb-handle"), "left");
            }
          }

          if (targetNodeId && targetSide && targetNodeId !== fixedNodeId) {
            if (movingEnd === "source") {
              boardDoc.reconnectEdge(edgeId, targetNodeId, fixedNodeId, targetSide, fixedHandle);
            } else {
              boardDoc.reconnectEdge(edgeId, fixedNodeId, targetNodeId, fixedHandle, targetSide);
            }
          }
          setPendingConnection(null);
          setHoveredTargetHandle(null);
        }
      };

      window.addEventListener("pointerup", onWindowPointerUp, true);
    },
    [readOnly, boardDoc, rf],
  );

  // Kumpulkan kotak kartu dari state nodes untuk snap panah.
  const collectNodeRects = useCallback((): NodeRect[] => {
    return nodesRef.current.map((n) => ({
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      width: n.measured?.width ?? Number(n.style?.width ?? 260),
      height: n.measured?.height ?? Number(n.style?.height ?? 160),
    }));
  }, []);

  // Elemen interaktif (input aktif, editor, tombol) tidak boleh memicu gambar panah.
  const isInteractivePointerTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    if (
      target.closest(
        "button, a, select, [contenteditable='true'], .sb-cm-host.is-interactive, .sb-code-host.is-interactive, .sb-hypha-label-wrap, .react-flow__controls, .react-flow__minimap",
      )
    ) {
      return true;
    }
    const field = target.closest("input, textarea");
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      return !field.readOnly && !field.disabled;
    }
    return false;
  };

  const scheduleArrowDraftPreview = useCallback(() => {
    if (arrowDraftFrameRef.current !== null) return;
    arrowDraftFrameRef.current = requestAnimationFrame(() => {
      arrowDraftFrameRef.current = null;
      const points = arrowDraftRef.current;
      if (points) setArrowDraft(points.slice());
    });
  }, []);

  const handleArrowPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!connectMode || readOnly || e.button !== 0) return;
      if (isInteractivePointerTarget(e.target)) return;
      // Titik sisi punya gesture sendiri (tarik dari handle), jangan dobel.
      if (e.target instanceof Element && e.target.closest(".sb-handle")) return;
      const point = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      arrowDraftRef.current = [point];
      setArrowDraft([point]);
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [connectMode, readOnly, rf],
  );

  // Mulai panah langsung dari salah satu titik sisi kartu tanpa mode Panah.
  const handleStartArrowFromHandle = useCallback(
    (nodeId: string, side: HandleSide, _clientPos: { x: number; y: number }) => {
      if (readOnly) return;
      const rect = collectNodeRects().find((r) => r.id === nodeId);
      if (!rect) return;
      const anchor = sideAnchor(rect, side);
      arrowSourceRef.current = { nodeId, side };
      arrowDraftRef.current = [anchor];
      setArrowDraft([anchor]);
      setHoveredTargetHandle(null);
    },
    [readOnly, collectNodeRects],
  );

  // Merapikan jalur mentah lalu membuat panah menempel dalam satu transaksi.
  const finishArrowDraft = useCallback(() => {
    const raw = arrowDraftRef.current;
    const lockedSource = arrowSourceRef.current;
    arrowSourceRef.current = null;
    arrowDraftRef.current = null;
    if (arrowDraftFrameRef.current !== null) {
      cancelAnimationFrame(arrowDraftFrameRef.current);
      arrowDraftFrameRef.current = null;
    }
    setArrowDraft(null);
    setHoveredTargetHandle(null);
    if (!raw || raw.length < 2) return;
    if (pathLength(raw) < 16) return;

    const rects = collectNodeRects();
    const startSnap = lockedSource ?? findSnapTarget(rects, raw[0], 28);
    const endSnap = findSnapTarget(rects, raw[raw.length - 1], 28, startSnap?.nodeId);
    if (!startSnap || !endSnap || startSnap.nodeId === endSnap.nodeId) {
      onNotify?.("Gambar panah dari satu kartu ke kartu lain.");
      return;
    }

    // Bentuk disimpan relatif chord supaya tetap mulus saat kartu dipindah.
    const sourceRect = rects.find((r) => r.id === startSnap.nodeId);
    const targetRect = rects.find((r) => r.id === endSnap.nodeId);
    if (!sourceRect || !targetRect) return;
    // Buang bagian jalur yang masih di dalam kartu agar panah tidak menembus kartunya sendiri.
    const trimmed = trimPathBetweenRects(raw, sourceRect, targetRect);
    const simplified = simplifyPath(trimmed, 2);
    // Gambar yang sebenarnya lurus disimpan sebagai garis lurus sempurna,
    // supaya jitter tangan tidak berubah jadi lekukan kecil.
    const shape = isNearlyStraight(simplified)
      ? []
      : chordShapeFromPoints(chaikinSmooth(simplified, 2));
    boardDoc.createEdge(
      startSnap.nodeId,
      endSnap.nodeId,
      "",
      author.userId,
      // Pakai sisi terdekat dari titik gambar user, bukan sisi yang menghadap lawan.
      startSnap.side,
      endSnap.side,
      author.color,
      shape,
    );
    setConnectMode(false);
  }, [author, boardDoc, collectNodeRects, onNotify]);

  const handleArrowPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!arrowDraftRef.current) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      finishArrowDraft();
    },
    [finishArrowDraft],
  );

  const handleArrowPointerCancel = useCallback(() => {
    if (!arrowDraftRef.current) return;
    arrowDraftRef.current = null;
    arrowSourceRef.current = null;
    if (arrowDraftFrameRef.current !== null) {
      cancelAnimationFrame(arrowDraftFrameRef.current);
      arrowDraftFrameRef.current = null;
    }
    setArrowDraft(null);
    setHoveredTargetHandle(null);
  }, []);


  const handleAddItem = useCallback(
    (type: ItemType) => {
      if (readOnly) return;
      const vp = rf.getViewport();
      const centerX = (-vp.x + window.innerWidth * 0.42) / vp.zoom + (Math.random() * 48 - 24);
      const centerY = (-vp.y + window.innerHeight * 0.36) / vp.zoom + (Math.random() * 48 - 24);
      const { id, map } = registry.createItemYMap(type, { x: centerX, y: centerY }, author);
      boardDoc.insertItemMap(id, map);
      setActiveEditItemId(null);
      setNodes((prev) => {
        const reconciled = reconcileNodesFromYjs(
          prev,
          boardDoc.listItems(false),
          revision + 1,
          draggingIdsRef.current,
        );
        return reconciled.map((n) => ({ ...n, selected: n.id === id }));
      });
    },
    [readOnly, rf, registry, author, boardDoc, revision],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      // Saat menggambar panah, kumpulkan titik mentah dan perbarui preview.
      const draft = arrowDraftRef.current;
      if (draft) {
        const point = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
        const last = draft[draft.length - 1];
        if (Math.hypot(point.x - last.x, point.y - last.y) >= 2) {
          draft.push(point);
          scheduleArrowDraftPreview();
          const snap = findSnapTarget(collectNodeRects(), point, 28, arrowSourceRef.current?.nodeId);
          setHoveredTargetHandle((prev) => {
            const next = snap ? { nodeId: snap.nodeId, handleId: snap.side } : null;
            if (prev?.nodeId === next?.nodeId && prev?.handleId === next?.handleId) return prev;
            return next;
          });
        }
        return;
      }
      if (!onCursorMove && !pendingConnection) return;
      if (pendingConnection) {
        const pt = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
        setPointerFlowPos(pt);
        onCursorMove?.(pt);
        return;
      }
      // Throttle screenToFlowPosition agar tidak memicu layout reflow di setiap pixel pan/drag.
      const now = performance.now();
      const minGapMs = (e.buttons & 1) !== 0 ? 150 : 80;
      if (now - lastCursorSampleRef.current < minGapMs) return;
      lastCursorSampleRef.current = now;
      const pt = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      onCursorMove?.(pt);
    },
    [
      rf,
      onCursorMove,
      pendingConnection,
      collectNodeRects,
      scheduleArrowDraftPreview,
    ],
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

  const handleSetEditingItem = useCallback(
    (itemId: string | null) => {
      onSetEditingItem?.(itemId);
    },
    [onSetEditingItem],
  );

  const handleOpenComments = useCallback(
    (itemId: string) => {
      onOpenComments?.(itemId);
    },
    [onOpenComments],
  );

  const handleCreateFileCopy = useCallback(
    (
      position: { x: number; y: number },
      uploaded: { sha256: string; name: string; mime: string; sizeBytes: number },
    ) => {
      const { id, map } = registry.createItemYMap("file", position, author, {
        fileHash: uploaded.sha256,
        fileName: uploaded.name,
        fileSize: uploaded.sizeBytes,
        fileMime: uploaded.mime,
        uploadStatus: "ready",
        uploadProgress: 100,
      });
      boardDoc.insertItemMap(id, map);
    },
    [registry, author, boardDoc],
  );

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
      activeEditItemId,
      pendingConnection,
      hoveredTargetHandle,
      shouldAnimateEntry,
      onSetEditingItem: handleSetEditingItem,
      onSetActiveEditItem: setActiveEditItemId,
      onHandleHover: setHoveredTargetHandle,
      onStartArrowFromHandle: handleStartArrowFromHandle,
      onStartEdgeReconnect: handleStartEdgeReconnect,
      onOpenComments: handleOpenComments,
      onOpenDocumentEditor: setEditingDocItemId,
      onUploadFileBlob,
      onCreateFileCopy: handleCreateFileCopy,
      onNotify,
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
      activeEditItemId,
      pendingConnection,
      hoveredTargetHandle,
      shouldAnimateEntry,
      handleSetEditingItem,
      handleStartEdgeReconnect,
      handleStartArrowFromHandle,
      handleOpenComments,
      onUploadFileBlob,
      handleCreateFileCopy,
      onNotify,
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
    connectMode || pendingConnection ? "is-connect-mode" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <BoardProvider value={contextValue}>
      <div
        className={shellClassName}
        onPointerDownCapture={handleArrowPointerDown}
        onPointerUp={handleArrowPointerUp}
        onPointerCancel={handleArrowPointerCancel}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          connectionMode={ConnectionMode.Loose}
          edgesReconnectable={!readOnly}
          reconnectRadius={20}
          onNodesChange={onNodesChange}
          onNodeDragStop={handleNodeDragStop}
          onEdgesChange={onEdgesChange}
          onReconnect={onReconnect}
          onPaneClick={() => {
            setActiveEditItemId(null);
            setPendingConnection(null);
            setHoveredTargetHandle(null);
          }}
          onInit={(inst) => {
            rfInstanceRef.current = inst;
          }}
          onlyRenderVisibleElements={nodes.length > 24}
          snapToGrid={snapToGrid}
          snapGrid={[16, 16]}
          minZoom={0.2}
          maxZoom={2.5}
          nodesDraggable={!connectMode}
          panOnDrag={connectMode || selectionMode ? [1, 2] : true}
          selectionOnDrag={selectionMode && !connectMode && !pendingConnection}
          selectionKeyCode="Shift"
          panOnScroll={false}
          zoomOnPinch
          deleteKeyCode={readOnly ? null : ["Delete", "Backspace"]}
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
          {pendingConnection && (
            <PendingHyphaOverlay
              pendingConnection={pendingConnection}
              nodes={nodes}
              pointerFlowPos={pointerFlowPos}
              hoveredTargetHandle={hoveredTargetHandle}
              color={
                (edges.find((e) => e.id === pendingConnection.edgeId)?.data as { color?: string } | undefined)
                  ?.color ?? undefined
              }
            />
          )}
          {arrowDraft && <ArrowDraftOverlay points={arrowDraft} />}
        </ReactFlow>

        {nodes.length === 0 && emptyState}

        {(connectMode || pendingConnection || arrowDraft) && (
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
            {pendingConnection
              ? "Pilih titik sisi baru untuk memindahkan panah (Esc atau klik kosong untuk batal)."
              : arrowDraft
                ? "Lepas di atas kartu tujuan untuk menempelkan panah."
                : "Tahan dan seret dari kartu asal ke kartu tujuan untuk menggambar panah (Esc untuk batal)."}
          </div>
        )}

        {renderOverlay?.(rfInstanceRef.current)}

        <FloatingDock
          availableTypes={availableTypes}
          connectMode={connectMode}
          selectionMode={selectionMode}
          snapToGrid={snapToGrid}
          canUndo={boardDoc.canUndo()}
          canRedo={boardDoc.canRedo()}
          readOnly={readOnly}
          onSelectDefaultMode={() => {
            setConnectMode(false);
            setPendingConnection(null);
            setHoveredTargetHandle(null);
            setSelectionMode(false);
          }}
          onToggleSelectionMode={() => {
            setConnectMode(false);
            setPendingConnection(null);
            setHoveredTargetHandle(null);
            setSelectionMode((prev) => !prev);
          }}
          onToggleConnectMode={() => {
            setSelectionMode(false);
            setConnectMode((prev) => !prev);
            setPendingConnection(null);
            setHoveredTargetHandle(null);
          }}
          onToggleSnapToGrid={() => setSnapToGrid((prev) => !prev)}
          onAddItem={handleAddItem}
          onTriggerUpload={onTriggerUpload}
          onUndo={() => boardDoc.undo()}
          onRedo={() => boardDoc.redo()}
        />

        {editingDocItemId && boardDoc.items.get(editingDocItemId) && (
          <DocumentEditorModal
            itemId={editingDocItemId}
            itemMap={boardDoc.items.get(editingDocItemId)!}
            onClose={() => setEditingDocItemId(null)}
          />
        )}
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
