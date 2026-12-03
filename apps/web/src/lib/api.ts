import type { AgentMessage, AgentScope } from "@sporeboard/shared";

export interface ColonyMemberDTO {
  userId: string;
  role: "owner" | "member";
  username: string;
  color: string;
  online: boolean;
  createdAt: number;
}

export interface ColonyDTO {
  id: string;
  name: string;
  ownerUserId: string;
  inviteCode: string;
  inviteUrl: string;
  mcpEnabled: boolean;
  createdAt: number;
  members?: ColonyMemberDTO[];
}

export interface BoardDTO {
  id: string;
  colonyId: string;
  title: string;
  creatorUserId: string;
  status: "active" | "trashed" | "deleted";
  trashedBy?: string;
  trashedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ColonyPreviewDTO {
  colonyId: string;
  name: string;
  usedColors: string[];
  onlineNames: string[];
  onlineCount: number;
  maxUsers: number;
}

export interface AgentTokenDTO {
  agentId: string;
  colonyId: string;
  ownerUserId: string;
  ownerName: string;
  agentName: string;
  color: string;
  scope: AgentScope;
  createdAt: number;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJSON<T>(
  serverUrl: string,
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  const base = serverUrl.replace(/\/+$/, "");
  const headers = new Headers(init.headers ?? {});
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof Uint8Array)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  let resp: Response;
  try {
    resp = await fetch(`${base}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Server tidak dapat dihubungi. Pastikan server Sporeboard aktif dan alamatnya benar.");
  }
  const text = await resp.text();
  let parsed: Record<string, unknown> = {};
  let isJson = false;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
      isJson = true;
    } catch {
      parsed = {};
    }
  }
  if (!resp.ok) {
    if (!isJson && resp.status === 404) {
      throw new ApiError(
        404,
        "Alamat server tidak mengarah ke Sporeboard (404). Pastikan server lokal aktif atau periksa alamat di Pengaturan lanjutan.",
      );
    }
    const fallbackMsg =
      typeof parsed.error === "string" && parsed.error.trim()
        ? parsed.error
        : `Permintaan gagal (${resp.status})`;
    throw new ApiError(resp.status, fallbackMsg);
  }
  return parsed as T;
}

export const apiClient = {
  createColony(serverUrl: string, payload: { name: string; username: string; color: string }) {
    return requestJSON<{
      token: string;
      user: { userId: string; role: "owner"; username: string; color: string };
      colony: ColonyDTO;
      defaultBoardId: string;
    }>(serverUrl, "/api/colonies", { method: "POST", body: JSON.stringify(payload) });
  },

  previewColony(serverUrl: string, inviteCode: string) {
    return requestJSON<ColonyPreviewDTO>(
      serverUrl,
      `/api/colonies/preview?code=${encodeURIComponent(inviteCode)}`,
    );
  },

  joinColony(
    serverUrl: string,
    payload: { inviteCode?: string; username: string; color: string },
    existingToken?: string,
  ) {
    return requestJSON<{
      reconnected: boolean;
      token?: string;
      user: { userId: string; role: "owner" | "member"; username: string; color: string };
      colony: ColonyDTO;
    }>(
      serverUrl,
      "/api/colonies/join",
      { method: "POST", body: JSON.stringify(payload) },
      existingToken,
    );
  },

  getColony(serverUrl: string, token: string, colonyId: string) {
    return requestJSON<ColonyDTO>(serverUrl, `/api/colonies/${encodeURIComponent(colonyId)}`, {}, token);
  },

  updateMyProfile(
    serverUrl: string,
    token: string,
    colonyId: string,
    payload: { color?: string; username?: string },
  ) {
    return requestJSON<{
      user: { userId: string; role: "owner" | "member"; username: string; color: string };
    }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/members/me`,
      { method: "PATCH", body: JSON.stringify(payload) },
      token,
    );
  },

  rotateInvite(serverUrl: string, token: string, colonyId: string) {
    return requestJSON<{ inviteCode: string; inviteUrl: string }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/invite/rotate`,
      { method: "POST" },
      token,
    );
  },

  kickMember(serverUrl: string, token: string, colonyId: string, userId: string) {
    return requestJSON<{ newInviteCode: string; disconnectedWS: number }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/members/${encodeURIComponent(userId)}/kick`,
      { method: "POST" },
      token,
    );
  },

  deleteColony(serverUrl: string, token: string, colonyId: string) {
    return requestJSON<{ deleted: boolean }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}`,
      { method: "DELETE" },
      token,
    );
  },

  leaveColony(serverUrl: string, token: string, colonyId: string) {
    return requestJSON<{ leftUserId: string; disconnectedWS: number; boardsReassigned: boolean }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/leave`,
      { method: "POST" },
      token,
    );
  },

  listBoards(serverUrl: string, token: string, colonyId: string) {
    return requestJSON<{ active: BoardDTO[]; trashed: BoardDTO[] }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/boards`,
      {},
      token,
    );
  },

  createBoard(serverUrl: string, token: string, colonyId: string, title: string) {
    return requestJSON<BoardDTO>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/boards`,
      { method: "POST", body: JSON.stringify({ title }) },
      token,
    );
  },

  trashBoard(serverUrl: string, token: string, boardId: string) {
    return requestJSON<{ status: string }>(
      serverUrl,
      `/api/boards/${encodeURIComponent(boardId)}/trash`,
      { method: "POST" },
      token,
    );
  },

  renameBoard(serverUrl: string, token: string, boardId: string, title: string) {
    return requestJSON<BoardDTO>(
      serverUrl,
      `/api/boards/${encodeURIComponent(boardId)}`,
      { method: "PATCH", body: JSON.stringify({ title }) },
      token,
    );
  },

  restoreBoard(serverUrl: string, token: string, boardId: string) {
    return requestJSON<{ status: string }>(
      serverUrl,
      `/api/boards/${encodeURIComponent(boardId)}/restore`,
      { method: "POST" },
      token,
    );
  },

  deleteBoardPermanent(serverUrl: string, token: string, boardId: string, confirmTitle: string) {
    return requestJSON<{ tombstoned: boolean }>(
      serverUrl,
      `/api/boards/${encodeURIComponent(boardId)}`,
      { method: "DELETE", body: JSON.stringify({ confirmTitle }) },
      token,
    );
  },

  // Endpoint MCP & Agent (aktif penuh saat Task 09 dipasang di server)
  setMcpEnabled(serverUrl: string, token: string, colonyId: string, enabled: boolean) {
    return requestJSON<{ mcpEnabled: boolean }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/mcp`,
      { method: "PATCH", body: JSON.stringify({ mcpEnabled: enabled }) },
      token,
    );
  },

  listAgents(serverUrl: string, token: string, colonyId: string) {
    return requestJSON<{ agents: AgentTokenDTO[] }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/agents`,
      {},
      token,
    );
  },

  createAgent(
    serverUrl: string,
    token: string,
    colonyId: string,
    payload: { agentName: string; color: string; scope: AgentScope },
  ) {
    return requestJSON<{ token: string; agent: AgentTokenDTO }>(
      serverUrl,
      `/api/colonies/${encodeURIComponent(colonyId)}/agents`,
      { method: "POST", body: JSON.stringify(payload) },
      token,
    );
  },

  revokeAgent(serverUrl: string, token: string, agentId: string) {
    return requestJSON<{ revoked: boolean }>(
      serverUrl,
      `/api/agents/${encodeURIComponent(agentId)}`,
      { method: "DELETE" },
      token,
    );
  },

  listAgentMessages(serverUrl: string, token: string, boardId: string) {
    return requestJSON<{ messages: AgentMessage[] }>(
      serverUrl,
      `/api/boards/${encodeURIComponent(boardId)}/agent-messages`,
      {},
      token,
    );
  },

  humanKanbanAction(
    serverUrl: string,
    token: string,
    boardId: string,
    payload: Record<string, unknown>,
  ) {
    return requestJSON<Record<string, unknown>>(
      serverUrl,
      `/api/boards/${encodeURIComponent(boardId)}/kanban`,
      { method: "POST", body: JSON.stringify(payload) },
      token,
    );
  },
};
