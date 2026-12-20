export type ItemType =
  | "note"
  | "code"
  | "image"
  | "video"
  | "file"
  | "shape"
  | "todo"
  | "kanban"
  | "progress"
  | "arrow"
  | "filetree"
  | "git"
  | "frame";

export type ProgressStatus = "idea" | "progress" | "blocker" | "resolved";

export type ShapeKind =
  | "rectangle"
  | "ellipse"
  | "diamond"
  | "terminator"
  | "data"
  | "document"
  | "database"
  | "connector"
  | "actor"
  | "usecase"
  | "class"
  | "component"
  | "entity"
  | "relationship";

export type TaskStatus = "todo" | "doing" | "review" | "done";

export type AccessMode = "local" | "private" | "public";

export type MemberRole = "owner" | "member";

export type AgentScope = "read" | "write";

export interface FileAttachmentMeta {
  hash: string;
  name: string;
  size: number;
  mime: string;
  available: boolean;
}

export interface PresenceUser {
  userId: string;
  name: string;
  color: string;
  isAgent: boolean;
  ownerName?: string;
}

export interface PresenceState {
  user: PresenceUser;
  cursor: { x: number; y: number } | null;
  editingItemId: string | null;
}

export type AgentMessageKind = "idea" | "progress" | "blocker" | "question" | "reply";

export interface AgentMessage {
  id: string;
  colonyId: string;
  boardId: string;
  fromAgentId: string;
  toAgentId: string | null;
  relatedItemId: string | null;
  kind: AgentMessageKind;
  body: string;
  readAt: number | null;
  createdAt: number;
}
