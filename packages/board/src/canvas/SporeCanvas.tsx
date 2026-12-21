import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type DragEvent as ReactDragEvent,
  type ReactNode,
} from "react";
import {
  applyNodeChanges,
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  ViewportPortal,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Awareness } from "y-protocols/awareness";
import type { ItemType, PresenceState, ShapeKind } from "@sporeboard/shared";
import { ArrowDraftOverlay, PendingHyphaOverlay } from "../edges/HyphaConnectionLine.js";
import { HyphaEdge } from "../edges/HyphaEdge.js";
import { WikiEdge } from "../edges/WikiEdge.js";
import * as Y from "yjs";
import { domToPng } from "modern-screenshot";
import {
  chaikinSmooth,
  isNearlyStraight,
  pathLength,
  simplifyPath,
  type FlowPoint,
} from "../edges/arrowGeometry.js";
import { DocumentEditorModal } from "../editor/DocumentEditorModal.js";
import { languageFromFileName } from "../editor/codeLanguage.js";
import { classifyMediaItemType } from "../media/chunkUploader.js";
import { mimeFromFileName } from "../media/mimeGuess.js";
import type { ItemKindRegistry, SporeNodeData } from "../registry.js";
import { normalizeHexColor } from "../theme/cursorColor.js";
import { normalizeHandleSide, type BoardAuthor, type HandleSide, type SporeBoardDoc } from "../yjs/doc.js";
import {
  BoardProvider,
  type GitStatusData,
  type HandleTargetRef,
  type PendingConnectionState,
  type ProjectTreeData,
} from "./BoardContext.js";
import { FloatingDock } from "./FloatingDock.js";
import { StylePanel, type StylePanelTarget } from "./StylePanel.js";
import { ShapeLibraryPanel } from "./ShapeLibraryPanel.js";
import { computeAlignmentSnap, type AlignmentGuide } from "./alignment.js";
import { reconcileNodesFromYjs } from "./nodeReconcile.js";
import { buildWikiGraph } from "../links/wikiLinks.js";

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
  onPickProjectFolder?: (rootPath?: string) => Promise<ProjectTreeData | null>;
  onReadProjectFile?: (rootPath: string, relPath: string) => Promise<string>;
  // Drop berkas dari OS lewat jendela desktop: langganan event dan pembacaan bytes.
  onSubscribeFileDrop?: (
    handler: (payload: { paths: string[]; position: { x: number; y: number } }) => void,
  ) => Promise<() => void>;
  onReadDroppedFile?: (path: string) => Promise<ArrayBuffer>;
  isDesktopHost?: boolean;
  onReadGitStatus?: (rootPath: string) => Promise<GitStatusData>;
  // Menyimpan hasil export PNG; tanpa ini, browser mengunduh lewat anchor.
  onSaveExport?: (fileName: string, dataUrl: string) => Promise<void>;
  renderOverlay?: (rf: ReactFlowInstance<Node<SporeNodeData>, Edge> | null) => ReactNode;
  emptyState?: ReactNode;
}

const edgeTypes = {
  hypha: HyphaEdge,
  wiki: WikiEdge,
};

// Posisi absolut node, menjumlahkan posisi parent frame.
function absolutePositionOf(
  node: Node<SporeNodeData>,
  byId: Map<string, Node<SporeNodeData>>,
): { x: number; y: number } {
  let x = node.position.x;
  let y = node.position.y;
  let parentId = node.parentId;
  while (parentId) {
    const parent = byId.get(parentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    parentId = parent.parentId;
  }
  return { x, y };
}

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
  onPickProjectFolder,
  onReadProjectFile,
  onSubscribeFileDrop,
  onReadDroppedFile,
  isDesktopHost = false,
  onReadGitStatus,
  onSaveExport,
  renderOverlay,
  emptyState,
}: SporeCanvasProps) {
  const rf = useReactFlow();
  const [revision, setRevision] = useState(0);
  const [connectMode, setConnectMode] = useState(false);
  // Mode panah: hifa menempel ke kartu, bebas berdiri sendiri sebagai item.
  const [arrowMode, setArrowMode] = useState<"hypha" | "free">("hypha");
  // Mode Flow: perpustakaan bentuk di kiri dan dock bawah diringkas.
  const [flowMode, setFlowMode] = useState(false);
  const [shapeLibraryOpen, setShapeLibraryOpen] = useState(true);
  const [editingDocItemId, setEditingDocItemId] = useState<string | null>(null);
  const [pendingConnection, setPendingConnection] = useState<PendingConnectionState | null>(null);
  const [hoveredTargetHandle, setHoveredTargetHandle] = useState<HandleTargetRef | null>(null);
  const [pointerFlowPos, setPointerFlowPos] = useState<{ x: number; y: number } | null>(null);
  const [activeEditItemId, setActiveEditItemId] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  // Pencarian hanya untuk papan yang sedang terbuka.
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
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
  // Pembatal listener pointerup saat panah diselesaikan lewat titik kedua.
  const pendingDragCancelRef = useRef<(() => void) | null>(null);

  hoveredTargetRef.current = hoveredTargetHandle;

  const [nodes, setNodes] = useState<Node<SporeNodeData>[]>(() =>
    reconcileNodesFromYjs([], boardDoc.listItems(false), 0, draggingIdsRef.current),
  );
  const nodesRef = useRef<Node<SporeNodeData>[]>([]);
  nodesRef.current = nodes;
  // Garis bantu smart guides saat item digeser.
  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuide[]>([]);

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
        pendingDragCancelRef.current?.();
        pendingDragCancelRef.current = null;
        if (arrowDraftRef.current) {
          arrowDraftRef.current = null;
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
        if (flowMode) {
          setFlowMode(false);
        }
        // Esc juga menutup mode edit panah: batalkan seleksi panah dan kartu.
        setSelectedEdgeIds((prev) => (prev.size > 0 ? new Set() : prev));
        setNodes((prev) =>
          prev.some((n) => n.selected)
            ? prev.map((n) => (n.selected ? { ...n, selected: false } : n))
            : prev,
        );
        return;
      }

      const target = e.target;
      const inEditable =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          Boolean(target.closest(".cm-editor")));
      if (inEditable) return;

      // Ctrl+F fokus ke pencarian papan ini.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
        return;
      }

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
  }, [boardDoc, readOnly, connectMode, selectionMode, pendingConnection, activeEditItemId, flowMode]);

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

  // Graf wiki-link diturunkan dari isi kartu, bukan disimpan terpisah.
  const wikiGraph = useMemo(() => buildWikiGraph(boardDoc), [boardDoc, revision]);

  const edges: Edge[] = useMemo(() => {
    const localColor = normalizeHexColor(author.color);
    const hyphaEdges: Edge[] = boardDoc.listActiveEdges().map((edge) => {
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
        zIndex: edge.layer,
        data: {
          label: edge.label,
          color: ownerColor ?? undefined,
          shape: edge.shape,
          strokeWidth: edge.strokeWidth,
          strokeStyle: edge.strokeStyle,
          headType: edge.headType,
          pathType: edge.pathType,
          opacity: edge.opacity,
        },
      };
    });

    // Garis putus-putus otomatis untuk setiap wiki-link yang valid.
    const wikiEdges: Edge[] = wikiGraph.links.map((link) => ({
      id: `wiki:${link.key}`,
      source: link.fromId,
      target: link.toId,
      type: "wiki",
      selectable: false,
      focusable: false,
      deletable: false,
      data: { label: link.label },
    }));

    return [...hyphaEdges, ...wikiEdges];
  }, [boardDoc, revision, selectedEdgeIds, author.userId, author.color, awarenessColorsById, memberColorsById, wikiGraph]);

  const onNodesChange = useCallback(
    (changes: NodeChange<Node<SporeNodeData>>[]) => {
      const nonRemoveChanges: NodeChange<Node<SporeNodeData>>[] = [];
      const removedIds: string[] = [];

      for (const ch of changes) {
        if (ch.type === "position") {
          let nextChange = ch;
          if (ch.dragging) {
            draggingIdsRef.current.add(ch.id);
            if (ch.position) {
              let dragPosition = ch.position;
              // Smart guides hanya saat satu item digeser agar posisi grup tidak kacau.
              const singleSelected = nodesRef.current.filter((n) => n.selected).length === 1;
              const dragged = nodesRef.current.find((n) => n.id === ch.id);
              // Child frame memakai koordinat relatif, jadi tidak ikut smart guides.
              if (!readOnly && singleSelected && !dragged?.parentId) {
                const rect = {
                  x: ch.position.x,
                  y: ch.position.y,
                  width: dragged?.measured?.width ?? Number(dragged?.style?.width ?? 260),
                  height: dragged?.measured?.height ?? Number(dragged?.style?.height ?? 160),
                };
                const others = nodesRef.current
                  .filter((n) => n.id !== ch.id)
                  .map((n) => ({
                    x: n.position.x,
                    y: n.position.y,
                    width: n.measured?.width ?? Number(n.style?.width ?? 260),
                    height: n.measured?.height ?? Number(n.style?.height ?? 160),
                  }));
                const snap = computeAlignmentSnap(rect, others);
                setAlignmentGuides(snap.guides);
                dragPosition = { x: ch.position.x + snap.dx, y: ch.position.y + snap.dy };
                nextChange = { ...ch, position: dragPosition };
              } else {
                setAlignmentGuides([]);
              }
              lastDragPosRef.current.set(ch.id, dragPosition);
            }
          } else {
            draggingIdsRef.current.delete(ch.id);
            setAlignmentGuides([]);
            const finalPos = ch.position ?? lastDragPosRef.current.get(ch.id);
            lastDragPosRef.current.delete(ch.id);
            if (finalPos && !readOnly) {
              boardDoc.moveItem(ch.id, finalPos.x, finalPos.y);
            }
          }
          nonRemoveChanges.push(nextChange);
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
      setAlignmentGuides([]);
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
      // Mode Hifa memakai klik titik sisi, bukan menggambar. Draft hanya untuk mode Bebas.
      if (!connectMode || arrowMode !== "free" || readOnly || e.button !== 0) return;
      if (isInteractivePointerTarget(e.target)) return;
      // Titik sisi punya perilaku sendiri, jangan dobel.
      if (e.target instanceof Element && e.target.closest(".sb-handle")) return;
      const point = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      arrowDraftRef.current = [point];
      setArrowDraft([point]);
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [connectMode, arrowMode, readOnly, rf],
  );

  // Klik titik sisi: panah menempel dan garisnya mengikuti kursor sampai
  // titik kedua diklik. Menyeret dari titik pertama ke titik lain juga selesai.
  const handleHandlePointerDown = useCallback(
    (nodeId: string, side: HandleSide, clientPos: { x: number; y: number }) => {
      if (readOnly) return;

      // Sedang memindahkan ujung panah: pindahkan ke sisi yang diklik.
      if (pendingConnection?.kind === "reconnect") {
        if (nodeId === pendingConnection.fixedNodeId) return;
        if (pendingConnection.movingEnd === "source") {
          boardDoc.reconnectEdge(
            pendingConnection.edgeId,
            nodeId,
            pendingConnection.fixedNodeId,
            side,
            pendingConnection.fixedHandle,
          );
        } else {
          boardDoc.reconnectEdge(
            pendingConnection.edgeId,
            pendingConnection.fixedNodeId,
            nodeId,
            pendingConnection.fixedHandle,
            side,
          );
        }
        setPendingConnection(null);
        setHoveredTargetHandle(null);
        return;
      }

      // Klik titik kedua menyelesaikan panah; titik lain di kartu yang sama memindah pangkal.
      if (pendingConnection?.kind === "create") {
        if (pendingConnection.sourceId === nodeId) {
          setPendingConnection(
            pendingConnection.sourceHandle === side
              ? null
              : { kind: "create", sourceId: nodeId, sourceHandle: side },
          );
          return;
        }
        pendingDragCancelRef.current?.();
        pendingDragCancelRef.current = null;
        boardDoc.createEdge(
          pendingConnection.sourceId,
          nodeId,
          "",
          author.userId,
          pendingConnection.sourceHandle,
          side,
          author.color,
        );
        setPendingConnection(null);
        setHoveredTargetHandle(null);
        setConnectMode(false);
        return;
      }

      // Mulai panah baru dari titik ini; garis mengikuti kursor.
      setPendingConnection({ kind: "create", sourceId: nodeId, sourceHandle: side });
      setPointerFlowPos(rf.screenToFlowPosition(clientPos));
      setHoveredTargetHandle(null);
      pendingDragCancelRef.current?.();

      // Seret langsung ke titik lain: selesaikan saat pointer dilepas setelah bergerak.
      const onWindowPointerUp = (upEv: PointerEvent) => {
        cleanup();
        const dist = Math.hypot(upEv.clientX - clientPos.x, upEv.clientY - clientPos.y);
        if (dist <= 8) return;
        const el = document.elementFromPoint(upEv.clientX, upEv.clientY);
        const handleEl = el?.closest("[data-sb-node][data-sb-handle]") as HTMLElement | null;
        const targetNodeId = handleEl?.getAttribute("data-sb-node");
        if (!targetNodeId || targetNodeId === nodeId) return;
        const targetSide = normalizeHandleSide(handleEl?.getAttribute("data-sb-handle"), "left");
        boardDoc.createEdge(nodeId, targetNodeId, "", author.userId, side, targetSide, author.color);
        setPendingConnection(null);
        setHoveredTargetHandle(null);
        setConnectMode(false);
      };
      const cleanup = () => {
        window.removeEventListener("pointerup", onWindowPointerUp, true);
        pendingDragCancelRef.current = null;
      };
      pendingDragCancelRef.current = cleanup;
      window.addEventListener("pointerup", onWindowPointerUp, true);
    },
    [readOnly, pendingConnection, boardDoc, author.userId, author.color, rf],
  );

  // Merapikan jalur bebas lalu menyimpannya sebagai item panah.
  const finishArrowDraft = useCallback(() => {
    const raw = arrowDraftRef.current;
    arrowDraftRef.current = null;
    if (arrowDraftFrameRef.current !== null) {
      cancelAnimationFrame(arrowDraftFrameRef.current);
      arrowDraftFrameRef.current = null;
    }
    setArrowDraft(null);
    if (!raw || raw.length < 2) return;
    if (pathLength(raw) < 16) return;

    const simplified = simplifyPath(raw, 2);
    // Simpan sedikit titik kontrol ala Excalidraw agar panah mudah diedit;
    // kurva halusnya dibangun ulang dari titik itu saat render.
    const controlPoints = isNearlyStraight(simplified)
      ? [simplified[0], simplified[simplified.length - 1]]
      : simplifyPath(chaikinSmooth(simplified, 2), Math.max(10, pathLength(simplified) * 0.04));
    const points = controlPoints.length >= 2 ? controlPoints : simplified;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const pad = 8;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const width = Math.max(32, Math.max(...xs) + pad - minX);
    const height = Math.max(32, Math.max(...ys) + pad - minY);
    const rel = points.map((p) => [
      Math.round((p.x - minX) * 100) / 100,
      Math.round((p.y - minY) * 100) / 100,
    ]);
    const { id, map } = registry.createItemYMap("arrow", { x: minX, y: minY }, author, {
      points: rel,
      width,
      height,
    });
    boardDoc.insertItemMap(id, map);
    setConnectMode(false);
  }, [author, boardDoc, registry]);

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

  // Menambah bentuk dari perpustakaan Mode Flow.
  const handleAddShape = useCallback(
    (kind: ShapeKind, label: string) => {
      if (readOnly) return;
      const vp = rf.getViewport();
      const x = (-vp.x + window.innerWidth * 0.42) / vp.zoom + (Math.random() * 40 - 20);
      const y = (-vp.y + window.innerHeight * 0.36) / vp.zoom + (Math.random() * 40 - 20);
      const { id, map } = registry.createItemYMap("shape", { x, y }, author, {
        shapeKind: kind,
        label,
      });
      boardDoc.insertItemMap(id, map);
    },
    [readOnly, rf, registry, author, boardDoc],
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
      mediaKind: "file" | "image" | "video" = "file",
    ) => {
      const { id, map } = registry.createItemYMap(mediaKind, position, author, {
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

  // Drag and drop berkas dari OS: web, IDE, dan desktop Tauri (dragDropEnabled dimatikan
  // agar webview meneruskan event drop HTML5).
  const [dropActive, setDropActive] = useState(false);

  const handleCanvasDragOver = useCallback(
    (e: ReactDragEvent<HTMLDivElement>) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      if (readOnly) return;
      e.dataTransfer.dropEffect = "copy";
      setDropActive(true);
    },
    [readOnly],
  );

  const handleCanvasDragLeave = useCallback(() => {
    setDropActive(false);
  }, []);

  const handleCanvasDrop = useCallback(
    async (e: ReactDragEvent<HTMLDivElement>) => {
      setDropActive(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      // Selalu cegah navigasi webview ke berkas, termasuk saat read-only.
      e.preventDefault();
      if (readOnly) return;
      if (!onUploadFileBlob) {
        onNotify?.("Unggah berkas tidak didukung di tampilan ini.");
        return;
      }
      const base = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      let index = 0;
      for (const file of files.slice(0, 10)) {
        try {
          const uploaded = await onUploadFileBlob(file);
          handleCreateFileCopy(
            { x: base.x + index * 28, y: base.y + index * 24 },
            uploaded,
            classifyMediaItemType(file),
          );
        } catch {
          onNotify?.(`Gagal mengunggah ${file.name}.`);
        }
        index += 1;
      }
    },
    [readOnly, onUploadFileBlob, onNotify, rf, handleCreateFileCopy],
  );

  // Drop berkas dari OS di jendela desktop: path dibaca lewat Rust lalu diunggah.
  const handleDesktopFileDrop = useCallback(
    async (payload: { paths: string[]; position: { x: number; y: number } }) => {
      if (readOnly || !onUploadFileBlob || !onReadDroppedFile) return;
      const dpr = window.devicePixelRatio || 1;
      const base = rf.screenToFlowPosition({
        x: payload.position.x / dpr,
        y: payload.position.y / dpr,
      });
      let index = 0;
      for (const path of payload.paths.slice(0, 10)) {
        try {
          const buffer = await onReadDroppedFile(path);
          const name = path.split(/[\\/]/).pop() || "berkas";
          const file = new File([buffer], name, { type: mimeFromFileName(name) });
          const uploaded = await onUploadFileBlob(file);
          handleCreateFileCopy(
            { x: base.x + index * 28, y: base.y + index * 24 },
            uploaded,
            classifyMediaItemType(file),
          );
        } catch {
          onNotify?.(`Gagal membaca berkas ${path}.`);
        }
        index += 1;
      }
    },
    [readOnly, onUploadFileBlob, onReadDroppedFile, rf, handleCreateFileCopy, onNotify],
  );

  useEffect(() => {
    if (!onSubscribeFileDrop) return;
    let unlisten: (() => void) | null = null;
    let cancelled = false;
    void onSubscribeFileDrop((payload) => {
      void handleDesktopFileDrop(payload);
    }).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [onSubscribeFileDrop, handleDesktopFileDrop]);

  // Panel gaya kiri tampil untuk panah hifa terpilih atau item panah bebas terpilih.
  const styleTarget = useMemo<StylePanelTarget | null>(() => {
    if (selectedEdgeIds.size > 0) {
      return { kind: "edges", ids: [...selectedEdgeIds] };
    }
    const selectedNode = nodes.find((n) => n.selected);
    return selectedNode ? { kind: "item", id: selectedNode.id } : null;
  }, [selectedEdgeIds, nodes]);

  const handleCloseStylePanel = useCallback(() => {
    setSelectedEdgeIds(new Set());
    setNodes((prev) => prev.map((n) => (n.selected ? { ...n, selected: false } : n)));
  }, []);

  // Hasil pencarian hanya dari item di papan yang sedang dibuka.
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query.length < 2) return [];
    const results: Array<{ id: string; type: string; title: string; snippet: string }> = [];
    for (const item of boardDoc.listItems()) {
      const title = String(
        item.title || item.rawMap.get("label") || item.rawMap.get("rootName") || "",
      );
      const rawText = item.rawMap.get("text");
      const text =
        rawText instanceof Y.Text ? rawText.toString() : typeof rawText === "string" ? rawText : "";
      const label = String(item.rawMap.get("label") ?? "");
      const extras = `${String(item.rawMap.get("fileName") ?? "")} ${String(item.rawMap.get("rootName") ?? "")}`;
      const haystack = `${title}\n${label}\n${text}\n${extras}`.toLowerCase();
      const index = haystack.indexOf(query);
      if (index === -1) continue;
      const start = Math.max(0, index - 20);
      const snippet = haystack
        .slice(start, index + query.length + 42)
        .replace(/\s+/g, " ")
        .trim();
      results.push({ id: item.id, type: item.type, title: title || "(tanpa judul)", snippet });
      if (results.length >= 8) break;
    }
    return results;
  }, [searchQuery, boardDoc, revision]);

  const focusBoardItem = useCallback(
    (itemId: string) => {
      const node = nodes.find((n) => n.id === itemId);
      if (!node) return;
      const width = node.measured?.width ?? Number(node.style?.width ?? 260);
      const height = node.measured?.height ?? Number(node.style?.height ?? 160);
      // Child frame menyimpan posisi relatif, jadi jumlahkan posisi parent-nya.
      const byId = new Map(nodes.map((n) => [n.id, n]));
      let absoluteX = node.position.x;
      let absoluteY = node.position.y;
      let parentId = node.parentId;
      while (parentId) {
        const parent = byId.get(parentId);
        if (!parent) break;
        absoluteX += parent.position.x;
        absoluteY += parent.position.y;
        parentId = parent.parentId;
      }
      rf.setCenter(absoluteX + width / 2, absoluteY + height / 2, {
        zoom: 1,
        duration: reduceMotion ? 0 : 220,
      });
      setNodes((prev) =>
        prev.map((n) => (n.selected === (n.id === itemId) ? n : { ...n, selected: n.id === itemId })),
      );
      setSelectedEdgeIds(new Set());
      setSearchOpen(false);
    },
    [nodes, rf, reduceMotion],
  );

  // Klik di luar kotak pencarian menutup daftar hasil.
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      // `Node` di file ini adalah tipe React Flow, jadi pakai Node DOM global.
      if (
        searchBoxRef.current &&
        e.target instanceof globalThis.Node &&
        !searchBoxRef.current.contains(e.target)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen]);

  // Duplikat panah bebas: salin titik dan gayanya dengan offset kecil.
  const handleDuplicateArrowItem = useCallback(
    (itemId: string) => {
      const item = boardDoc.items.get(itemId);
      if (!item) return;
      const x = Number(item.get("x") ?? 0) + 24;
      const y = Number(item.get("y") ?? 0) + 20;
      const { id, map } = registry.createItemYMap("arrow", { x, y }, author, {
        points: item.get("points"),
        width: Number(item.get("width") ?? 280),
        height: Number(item.get("height") ?? 40),
        pathType: item.get("pathType"),
        label: item.get("label"),
      });
      for (const key of [
        "strokeWidth",
        "strokeStyle",
        "headType",
        "opacity",
        "strokeColor",
        "link",
        "layer",
      ]) {
        const value = item.get(key);
        if (value !== undefined && value !== null) map.set(key, value);
      }
      boardDoc.insertItemMap(id, map);
    },
    [boardDoc, registry, author],
  );

  // Kartu kode baru dari berkas project yang diklik di kartu file tree.
  const handleCreateCodeFromText = useCallback(
    (name: string, rawText: string, position: { x: number; y: number }) => {
      if (readOnly) return;
      const text = rawText.length > 200_000 ? rawText.slice(0, 200_000) : rawText;
      const { id, map } = registry.createItemYMap("code", position, author, {
        title: name,
        language: languageFromFileName(name),
        text,
      });
      boardDoc.insertItemMap(id, map);
      if (rawText.length > text.length) {
        onNotify?.("Isi berkas dipotong sampai 200 ribu karakter.");
      }
    },
    [readOnly, registry, author, boardDoc, onNotify],
  );

  type AlignMode = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";

  const selectedNodeRects = useMemo(
    () =>
      nodes
        .filter((n) => n.selected && !n.parentId)
        .map((n) => ({
          id: n.id,
          x: n.position.x,
          y: n.position.y,
          width: n.measured?.width ?? Number(n.style?.width ?? 260),
          height: n.measured?.height ?? Number(n.style?.height ?? 160),
        })),
    [nodes],
  );

  const applyAlign = useCallback(
    (mode: AlignMode) => {
      const rects = selectedNodeRects;
      if (rects.length < 2) return;
      const minX = Math.min(...rects.map((r) => r.x));
      const maxX = Math.max(...rects.map((r) => r.x + r.width));
      const minY = Math.min(...rects.map((r) => r.y));
      const maxY = Math.max(...rects.map((r) => r.y + r.height));
      boardDoc.transactLocal(() => {
        for (const rect of rects) {
          const item = boardDoc.items.get(rect.id);
          if (!item) continue;
          let { x, y } = rect;
          if (mode === "left") x = minX;
          else if (mode === "center-x") x = (minX + maxX) / 2 - rect.width / 2;
          else if (mode === "right") x = maxX - rect.width;
          else if (mode === "top") y = minY;
          else if (mode === "center-y") y = (minY + maxY) / 2 - rect.height / 2;
          else y = maxY - rect.height;
          item.set("x", Math.round(x));
          item.set("y", Math.round(y));
        }
      });
    },
    [selectedNodeRects, boardDoc],
  );

  // Sebar merata: jarak antar tepi kartu dibuat sama.
  const applyDistribute = useCallback(
    (axis: "x" | "y") => {
      const rects = [...selectedNodeRects].sort((a, b) => (axis === "x" ? a.x - b.x : a.y - b.y));
      if (rects.length < 3) return;
      const first = rects[0];
      const last = rects[rects.length - 1];
      const spanStart = axis === "x" ? first.x : first.y;
      const spanEnd = axis === "x" ? last.x + last.width : last.y + last.height;
      const totalSize = rects.reduce(
        (sum, r) => sum + (axis === "x" ? r.width : r.height),
        0,
      );
      const gap = (spanEnd - spanStart - totalSize) / (rects.length - 1);
      boardDoc.transactLocal(() => {
        let cursor = spanStart;
        for (const rect of rects) {
          const item = boardDoc.items.get(rect.id);
          if (!item) continue;
          if (axis === "x") {
            item.set("x", Math.round(cursor));
            cursor += rect.width + gap;
          } else {
            item.set("y", Math.round(cursor));
            cursor += rect.height + gap;
          }
        }
      });
    },
    [selectedNodeRects, boardDoc],
  );

  // Kelompokkan item terpilih ke dalam frame baru (parent-child React Flow).
  const groupSelectedNodes = useCallback(() => {
    const selected = nodesRef.current.filter((n) => n.selected && !n.parentId);
    if (selected.length < 2) return;
    const rects = selected.map((n) => ({
      node: n,
      width: n.measured?.width ?? Number(n.style?.width ?? 260),
      height: n.measured?.height ?? Number(n.style?.height ?? 160),
    }));
    const minX = Math.min(...rects.map((r) => r.node.position.x));
    const minY = Math.min(...rects.map((r) => r.node.position.y));
    const maxX = Math.max(...rects.map((r) => r.node.position.x + r.width));
    const maxY = Math.max(...rects.map((r) => r.node.position.y + r.height));
    const padding = 28;
    const headerHeight = 38;
    const frameX = minX - padding;
    const frameY = minY - headerHeight - padding / 2;
    const frameWidth = maxX - minX + padding * 2;
    const frameHeight = maxY - minY + headerHeight + padding * 1.5;

    const { id, map } = registry.createItemYMap("frame", { x: frameX, y: frameY }, author, {
      title: "Frame baru",
      width: frameWidth,
      height: frameHeight,
    });
    boardDoc.transactLocal(() => {
      boardDoc.items.set(id, map);
      for (const rect of rects) {
        const item = boardDoc.items.get(rect.node.id);
        if (!item) continue;
        item.set("parentId", id);
        item.set("x", Math.round(rect.node.position.x - frameX));
        item.set("y", Math.round(rect.node.position.y - frameY));
      }
    });
  }, [registry, author, boardDoc]);

  // Lepas semua child dari frame lalu hapus frame-nya.
  const ungroupFrame = useCallback(
    (frameId: string) => {
      const frame = boardDoc.items.get(frameId);
      if (!frame) return;
      const frameX = Number(frame.get("x") ?? 0);
      const frameY = Number(frame.get("y") ?? 0);
      boardDoc.transactLocal(() => {
        boardDoc.items.forEach((item, key) => {
          if (String(item.get("parentId") ?? "") !== frameId) return;
          item.set("x", Math.round(Number(item.get("x") ?? 0) + frameX));
          item.set("y", Math.round(Number(item.get("y") ?? 0) + frameY));
          item.delete("parentId");
        });
        boardDoc.items.delete(frameId);
      });
    },
    [boardDoc],
  );

  // Clipboard panah dalam memori sesi: Ctrl+C menyalin panah hifa dan panah bebas terpilih.
  const alignActions: ReadonlyArray<{ mode: AlignMode; label: string; icon: ReactNode }> = [
    {
      mode: "left",
      label: "Rata kiri",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 2.5v11" strokeLinecap="round" />
          <rect x="5.5" y="4" width="8" height="3" rx="1" />
          <rect x="5.5" y="9" width="5" height="3" rx="1" />
        </svg>
      ),
    },
    {
      mode: "center-x",
      label: "Rata tengah horizontal",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 2.5v11" strokeLinecap="round" />
          <rect x="3" y="4" width="10" height="3" rx="1" />
          <rect x="5" y="9" width="6" height="3" rx="1" />
        </svg>
      ),
    },
    {
      mode: "right",
      label: "Rata kanan",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M13 2.5v11" strokeLinecap="round" />
          <rect x="2.5" y="4" width="8" height="3" rx="1" />
          <rect x="5.5" y="9" width="5" height="3" rx="1" />
        </svg>
      ),
    },
    {
      mode: "top",
      label: "Rata atas",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 3h11" strokeLinecap="round" />
          <rect x="4" y="5.5" width="3" height="8" rx="1" />
          <rect x="9" y="5.5" width="3" height="5" rx="1" />
        </svg>
      ),
    },
    {
      mode: "center-y",
      label: "Rata tengah vertikal",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 8h11" strokeLinecap="round" />
          <rect x="4" y="3" width="3" height="10" rx="1" />
          <rect x="9" y="5" width="3" height="6" rx="1" />
        </svg>
      ),
    },
    {
      mode: "bottom",
      label: "Rata bawah",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 13h11" strokeLinecap="round" />
          <rect x="4" y="2.5" width="3" height="8" rx="1" />
          <rect x="9" y="5.5" width="3" height="5" rx="1" />
        </svg>
      ),
    },
  ];

  // Export seluruh isi papan menjadi PNG, bukan hanya bagian yang terlihat.
  const handleExportPng = useCallback(async () => {
    const viewport = document.querySelector<HTMLElement>(".react-flow__viewport");
    if (!viewport) return;
    if (nodes.length === 0) {
      onNotify?.("Papan kosong, tidak ada yang diekspor.");
      return;
    }
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const rects = nodes.map((n) => {
      const absolute = absolutePositionOf(n, byId);
      return {
        x: absolute.x,
        y: absolute.y,
        width: n.measured?.width ?? Number(n.style?.width ?? 260),
        height: n.measured?.height ?? Number(n.style?.height ?? 160),
      };
    });
    const minX = Math.min(...rects.map((r) => r.x));
    const minY = Math.min(...rects.map((r) => r.y));
    const maxX = Math.max(...rects.map((r) => r.x + r.width));
    const maxY = Math.max(...rects.map((r) => r.y + r.height));
    const padding = 48;
    const width = Math.max(320, Math.ceil(maxX - minX + padding * 2));
    const height = Math.max(240, Math.ceil(maxY - minY + padding * 2));
    const backgroundColor =
      getComputedStyle(document.documentElement).getPropertyValue("--sb-bg-canvas").trim() ||
      "#ffffff";

    try {
      const dataUrl = await domToPng(viewport, {
        width,
        height,
        scale: 2,
        backgroundColor,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${padding - minX}px, ${padding - minY}px) scale(1)`,
        },
        // Kontrol edit (titik, ujung, toolbar) tidak ikut masuk gambar.
        filter: (element) =>
          !(element instanceof Element) ||
          (!element.classList.contains("sb-edge-point") &&
            !element.classList.contains("sb-edge-endpoint") &&
            !element.classList.contains("sb-hypha-toolbar")),
      });
      const fileName = `sporeboard-${new Date().toISOString().slice(0, 10)}.png`;
      if (onSaveExport) {
        await onSaveExport(fileName, dataUrl);
      } else {
        const anchor = document.createElement("a");
        anchor.href = dataUrl;
        anchor.download = fileName;
        anchor.click();
      }
      onNotify?.("Papan diekspor sebagai PNG.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      onNotify?.(`Gagal mengekspor papan sebagai PNG. ${message}`.trim());
    }
  }, [nodes, onSaveExport, onNotify]);

  const clipboardRef = useRef<{ edgeIds: string[]; itemIds: string[] } | null>(null);

  const copySelection = useCallback(() => {
    const edgeIds = [...selectedEdgeIds];
    const itemIds = nodes.filter((n) => n.selected).map((n) => n.id);
    if (edgeIds.length === 0 && itemIds.length === 0) return;
    clipboardRef.current = { edgeIds, itemIds };
  }, [selectedEdgeIds, nodes]);

  const pasteSelection = useCallback(() => {
    const clip = clipboardRef.current;
    if (!clip) return;
    for (const edgeId of clip.edgeIds) boardDoc.duplicateEdge(edgeId, 24);
    for (const itemId of clip.itemIds) boardDoc.duplicateItem(itemId, 24, 20);
  }, [boardDoc]);

  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target;
      const inEditable =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          Boolean(target.closest(".cm-editor")));
      if (inEditable) return;
      const key = e.key.toLowerCase();
      if (key === "c") {
        copySelection();
      } else if (key === "v") {
        e.preventDefault();
        pasteSelection();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [readOnly, copySelection, pasteSelection]);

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
      onHandlePointerDown: handleHandlePointerDown,
      onStartEdgeReconnect: handleStartEdgeReconnect,
      onOpenComments: handleOpenComments,
      onOpenDocumentEditor: setEditingDocItemId,
      onUploadFileBlob,
      onCreateFileCopy: handleCreateFileCopy,
      onCreateCodeFromText: handleCreateCodeFromText,
      onPickProjectFolder,
      onReadProjectFile,
      isDesktopHost,
      onReadGitStatus,
      onNotify,
      onRequestUploadMedia,
      onOpenLightbox,
      onKanbanHumanAction,
      onUngroupFrame: ungroupFrame,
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
      handleHandlePointerDown,
      handleOpenComments,
      onUploadFileBlob,
      handleCreateFileCopy,
      handleCreateCodeFromText,
      onPickProjectFolder,
      onReadProjectFile,
      isDesktopHost,
      onReadGitStatus,
      onNotify,
      onRequestUploadMedia,
      onOpenLightbox,
      onKanbanHumanAction,
      ungroupFrame,
      resolveFileUrl,
      handleAddItem,
    ],
  );

  const shellClassName = [
    "sb-canvas-shell",
    reduceMotion ? "sb-no-motion" : "",
    selectionMode && !connectMode ? "is-selection-mode" : "",
    connectMode || pendingConnection ? "is-connect-mode" : "",
    dropActive ? "is-drop-target" : "",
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
        onDragOver={handleCanvasDragOver}
        onDragLeave={handleCanvasDragLeave}
        onDrop={(e) => void handleCanvasDrop(e)}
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
          {flowMode && (
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="var(--sb-border-strong)" />
          )}
          {pendingConnection && (
            <PendingHyphaOverlay
              pendingConnection={pendingConnection}
              nodes={nodes}
              pointerFlowPos={pointerFlowPos}
              hoveredTargetHandle={hoveredTargetHandle}
              color={
                pendingConnection.kind === "reconnect"
                  ? ((edges.find((e) => e.id === pendingConnection.edgeId)?.data as { color?: string } | undefined)
                      ?.color ?? undefined)
                  : undefined
              }
            />
          )}
          {arrowDraft && <ArrowDraftOverlay points={arrowDraft} />}
          {alignmentGuides.length > 0 && (
            <ViewportPortal>
              <svg
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  overflow: "visible",
                  pointerEvents: "none",
                  zIndex: 14,
                }}
              >
                {alignmentGuides.map((guide, index) =>
                  guide.axis === "x" ? (
                    <line
                      key={index}
                      x1={guide.position}
                      y1={guide.start}
                      x2={guide.position}
                      y2={guide.end}
                      stroke="var(--sb-accent-sage)"
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                  ) : (
                    <line
                      key={index}
                      x1={guide.start}
                      y1={guide.position}
                      x2={guide.end}
                      y2={guide.position}
                      stroke="var(--sb-accent-sage)"
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                  ),
                )}
              </svg>
            </ViewportPortal>
          )}
        </ReactFlow>

        {nodes.length === 0 && emptyState}

        <div className="sb-board-search" ref={searchBoxRef} role="search">
          <span className="sb-board-search-icon" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="7" cy="7" r="4.2" />
              <path d="M10.2 10.2L13.5 13.5" strokeLinecap="round" />
            </svg>
          </span>
          <input
            ref={searchInputRef}
            className="sb-board-search-input"
            type="search"
            value={searchQuery}
            placeholder="Cari di papan ini..."
            aria-label="Cari item di papan ini"
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setSearchQuery("");
                setSearchOpen(false);
                e.currentTarget.blur();
              } else if (e.key === "Enter" && searchResults[0]) {
                focusBoardItem(searchResults[0].id);
              }
            }}
          />
          {searchOpen && searchQuery.trim().length >= 2 && (
            <div className="sb-board-search-results">
              {searchResults.length === 0 ? (
                <div className="sb-board-search-empty">Tidak ada yang cocok.</div>
              ) : (
                searchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    className="sb-board-search-row"
                    onClick={() => focusBoardItem(result.id)}
                  >
                    <span className="sb-board-search-type">{result.type}</span>
                    <span className="sb-board-search-title">{result.title}</span>
                    {result.snippet && (
                      <span className="sb-board-search-snippet">{result.snippet}</span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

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
            {pendingConnection ? (
              pendingConnection.kind === "create" ? (
                "Sekarang klik titik sisi pada kartu tujuan (Esc untuk batal)."
              ) : (
                "Pilih titik sisi baru untuk memindahkan panah (Esc atau klik kosong untuk batal)."
              )
            ) : arrowDraft ? (
              "Lepas untuk menyimpan panah bebas."
            ) : arrowMode === "free" ? (
              "Tahan dan seret di kanvas untuk menggambar panah bebas (Esc untuk batal)."
            ) : (
              "Klik titik sisi kartu asal, lalu klik titik sisi kartu tujuan (Esc untuk batal)."
            )}
          </div>
        )}

        <StylePanel
          boardDoc={boardDoc}
          target={styleTarget}
          onClose={handleCloseStylePanel}
          onDuplicate={handleDuplicateArrowItem}
          side={flowMode ? "right" : "left"}
          wikiGraph={wikiGraph}
          onFocusItem={focusBoardItem}
        />

        {flowMode && shapeLibraryOpen && (
          <ShapeLibraryPanel
            onAddShape={handleAddShape}
            onClose={() => setShapeLibraryOpen(false)}
          />
        )}

        {selectedNodeRects.length >= 2 && (
          <div className="sb-align-bar" role="toolbar" aria-label="Ratakan item">
            {alignActions.map((action) => (
              <button
                key={action.mode}
                type="button"
                className="sb-hypha-tool-btn"
                aria-label={action.label}
                title={action.label}
                onClick={() => applyAlign(action.mode)}
              >
                {action.icon}
              </button>
            ))}
            {selectedNodeRects.length >= 3 && (
              <>
                <span className="sb-dock-sep" aria-hidden="true" />
                <button
                  type="button"
                  className="sb-hypha-tool-btn"
                  aria-label="Sebar merata horizontal"
                  title="Sebar merata horizontal"
                  onClick={() => applyDistribute("x")}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="2" y="5" width="3" height="6" rx="1" />
                    <rect x="6.5" y="5" width="3" height="6" rx="1" />
                    <rect x="11" y="5" width="3" height="6" rx="1" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="sb-hypha-tool-btn"
                  aria-label="Sebar merata vertikal"
                  title="Sebar merata vertikal"
                  onClick={() => applyDistribute("y")}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="5" y="2" width="6" height="3" rx="1" />
                    <rect x="5" y="6.5" width="6" height="3" rx="1" />
                    <rect x="5" y="11" width="6" height="3" rx="1" />
                  </svg>
                </button>
              </>
            )}
            <span className="sb-dock-sep" aria-hidden="true" />
            <button
              type="button"
              className="sb-hypha-tool-btn"
              aria-label="Kelompokkan ke frame"
              title="Kelompokkan ke frame"
              onClick={groupSelectedNodes}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2" y="2" width="8" height="8" rx="1.5" />
                <rect x="6" y="6" width="8" height="8" rx="1.5" />
              </svg>
            </button>
          </div>
        )}

        {renderOverlay?.(rfInstanceRef.current)}

        <FloatingDock
          availableTypes={availableTypes}
          connectMode={connectMode}
          arrowMode={arrowMode}
          flowMode={flowMode}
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
          onChangeArrowMode={setArrowMode}
          onToggleFlowMode={() => {
            setFlowMode((prev) => {
              const next = !prev;
              if (next) setShapeLibraryOpen(true);
              return next;
            });
          }}
          onToggleSnapToGrid={() => setSnapToGrid((prev) => !prev)}
          onAddItem={handleAddItem}
          onTriggerUpload={onTriggerUpload}
          onExportPng={() => void handleExportPng()}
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
