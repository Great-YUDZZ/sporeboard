import { createContext, useContext, useState } from "react";
import type { Awareness } from "y-protocols/awareness";
import type { ItemType, PresenceState } from "@sporeboard/shared";
import { MOTION_EASE } from "../theme/tokens.js";
import type { BoardAuthor, SporeBoardDoc } from "../yjs/doc.js";

export interface BoardContextValue {
  boardDoc: SporeBoardDoc;
  awareness: Awareness | null;
  author: BoardAuthor;
  reduceMotion: boolean;
  readOnly: boolean;
  editingPeersByItem: Record<string, PresenceState[]>;
  memberNamesById: Record<string, string>;
  connectMode: boolean;
  connectSourceId: string | null;
  shouldAnimateEntry?: (itemId: string) => boolean;
  onSetEditingItem: (itemId: string | null) => void;
  onNodeTapForConnect: (itemId: string) => void;
  onOpenComments: (itemId: string) => void;
  onRequestUploadMedia?: (kind: "image" | "video" | "file", itemId: string, file: File) => Promise<void>;
  onOpenLightbox?: (url: string, title: string) => void;
  onKanbanHumanAction?: (
    action: "create" | "mark_done" | "reopen",
    itemId: string,
    payload: Record<string, unknown>,
  ) => Promise<void>;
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

// Menjalankan animasi masuk spora hanya sekali per item agar remount saat viewport culling tidak berkedip.
export function useNodeEntryMotion(itemId: string) {
  const { reduceMotion, shouldAnimateEntry } = useBoardContext();
  const [animateOnMount] = useState(() =>
    reduceMotion ? false : (shouldAnimateEntry ? shouldAnimateEntry(itemId) : true),
  );

  return {
    initial: animateOnMount ? ({ opacity: 0, scale: 0.95 } as const) : (false as const),
    animate: { opacity: 1, scale: 1 } as const,
    transition: reduceMotion ? { duration: 0 } : { duration: 0.2, ease: MOTION_EASE },
  };
}
