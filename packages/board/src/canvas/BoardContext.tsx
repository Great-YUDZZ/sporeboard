import { createContext, useContext, useMemo, useState } from "react";
import type { Awareness } from "y-protocols/awareness";
import type { ItemType, PresenceState } from "@sporeboard/shared";
import { MOTION_EASE } from "../theme/tokens.js";
import type { BoardAuthor, HandleSide, SporeBoardDoc } from "../yjs/doc.js";

export type PendingConnectionState =
  | {
      kind: "create";
      sourceId: string;
      sourceHandle: HandleSide;
    }
  | {
      kind: "reconnect";
      edgeId: string;
      movingEnd: "source" | "target";
      fixedNodeId: string;
      fixedHandle: HandleSide;
    };

export interface HandleTargetRef {
  nodeId: string;
  handleId: HandleSide;
}

// Struktur folder project lokal yang dikirim shell desktop ke kanvas.
export interface ProjectTreeData {
  rootName: string;
  rootPath: string;
  entries: { path: string; size: number }[];
  skipped: number;
  truncated: boolean;
}

// Ringkasan Git untuk kartu Git ringkas.
export interface GitCommitEntryData {
  graph: string;
  hash: string;
  message: string;
  author: string;
  date: string;
}

export interface GitStatusData {
  isRepo: boolean;
  branch: string;
  lastCommitHash: string;
  lastCommitMessage: string;
  lastCommitDate: string;
  changedFiles: number;
  stagedFiles: number;
  untrackedFiles: number;
  ahead: number;
  behind: number;
  history: GitCommitEntryData[];
}

export interface BoardContextValue {
  boardDoc: SporeBoardDoc;
  awareness: Awareness | null;
  author: BoardAuthor;
  reduceMotion: boolean;
  readOnly: boolean;
  editingPeersByItem: Record<string, PresenceState[]>;
  memberNamesById: Record<string, string>;
  connectMode: boolean;
  activeEditItemId: string | null;
  pendingConnection: PendingConnectionState | null;
  hoveredTargetHandle: HandleTargetRef | null;
  shouldAnimateEntry?: (itemId: string) => boolean;
  onSetEditingItem: (itemId: string | null) => void;
  onSetActiveEditItem: (itemId: string | null) => void;
  onHandleHover: (target: HandleTargetRef | null) => void;
  onHandlePointerDown?: (nodeId: string, side: HandleSide, clientPos: { x: number; y: number }) => void;
  onStartEdgeReconnect: (
    edgeId: string,
    movingEnd: "source" | "target",
    pointerClientPos: { x: number; y: number },
  ) => void;
  onOpenComments: (itemId: string) => void;
  onOpenDocumentEditor?: (itemId: string) => void;
  onUploadFileBlob?: (file: File) => Promise<{
    sha256: string;
    name: string;
    mime: string;
    sizeBytes: number;
  }>;
  onCreateFileCopy?: (
    position: { x: number; y: number },
    uploaded: { sha256: string; name: string; mime: string; sizeBytes: number },
  ) => void;
  onNotify?: (message: string) => void;
  // Membuat kartu Kode di kanvas dari nama dan isi berkas project.
  onCreateCodeFromText?: (name: string, text: string, position: { x: number; y: number }) => void;
  // Folder project lokal, hanya diisi shell desktop Tauri.
  // rootPath opsional: isi untuk memindai ulang folder tanpa membuka dialog.
  onPickProjectFolder?: (rootPath?: string) => Promise<ProjectTreeData | null>;
  onReadProjectFile?: (rootPath: string, relPath: string) => Promise<string>;
  // Status Git ringkas untuk kartu Git, desktop only.
  isDesktopHost?: boolean;
  onReadGitStatus?: (rootPath: string) => Promise<GitStatusData>;
  onRequestUploadMedia?: (kind: "image" | "video" | "file", itemId: string, file: File) => Promise<void>;
  onOpenLightbox?: (url: string, title: string) => void;
  onKanbanHumanAction?: (
    action: "create" | "move" | "mark_done" | "reopen" | "delete",
    itemId: string,
    payload: Record<string, unknown>,
  ) => Promise<void>;
  // Melepas seluruh child dari frame lalu menghapus frame-nya.
  onUngroupFrame?: (frameId: string) => void;
  resolveFileUrl?: (hash: string) => string;
  onAddItem?: (type: ItemType) => void;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export const BoardProvider = BoardContext.Provider;

export function useBoardContext(): BoardContextValue {
  const ctx = useContext(BoardContext);
  if (!ctx) {
    throw new Error("useBoardContext harus dipanggil di dalam BoardProvider");
  }
  return ctx;
}

const INITIAL_HIDDEN = { opacity: 0, scale: 0.95 } as const;
const ANIMATE_VISIBLE = { opacity: 1, scale: 1 } as const;
const TRANSITION_ENTRY = { duration: 0.2, ease: MOTION_EASE } as const;
const TRANSITION_INSTANT = { duration: 0 } as const;

// Menjalankan animasi masuk spora hanya sekali per item dan menjaga referensi prop motion tetap stabil
// agar tidak memicu kedipan saat node digeser atau di-render ulang.
export function useNodeEntryMotion(itemId: string) {
  const { reduceMotion, shouldAnimateEntry } = useBoardContext();
  const [animateOnMount] = useState(() =>
    reduceMotion ? false : (shouldAnimateEntry ? shouldAnimateEntry(itemId) : true),
  );

  return useMemo(
    () => ({
      initial: animateOnMount ? INITIAL_HIDDEN : (false as const),
      animate: ANIMATE_VISIBLE,
      transition: reduceMotion ? TRANSITION_INSTANT : TRANSITION_ENTRY,
    }),
    [animateOnMount, reduceMotion],
  );
}
