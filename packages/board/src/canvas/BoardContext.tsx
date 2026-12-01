import { createContext, useContext } from "react";
import type { Awareness } from "y-protocols/awareness";
import type { ItemType, PresenceState } from "@sporeboard/shared";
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
