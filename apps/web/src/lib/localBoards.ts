import type { BoardDTO } from "./api.js";

// Daftar papan milik koloni yang hanya ada di perangkat ini. Isi kanvas tetap
// disimpan oleh Yjs di IndexedDB, jadi modul ini hanya mengurus metadata papan.
const LOCAL_BOARDS_KEY = "sporeboard.localBoards.v1";

const DEFAULT_BOARD_TITLE = "Papan Utama";

function randomBoardId(): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `brd_local_${uuid}`;
}

function isBoardRecord(value: unknown): value is BoardDTO {
  if (!value || typeof value !== "object") return false;
  const rec = value as Partial<BoardDTO>;
  return (
    typeof rec.id === "string" &&
    typeof rec.colonyId === "string" &&
    typeof rec.title === "string" &&
    typeof rec.creatorUserId === "string" &&
    (rec.status === "active" || rec.status === "trashed" || rec.status === "deleted")
  );
}

function readAll(): Record<string, BoardDTO[]> {
  try {
    const raw = localStorage.getItem(LOCAL_BOARDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const result: Record<string, BoardDTO[]> = {};
    for (const [colonyId, boards] of Object.entries(parsed)) {
      if (!Array.isArray(boards)) continue;
      const valid = boards.filter(isBoardRecord);
      if (valid.length > 0) result[colonyId] = valid;
    }
    return result;
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, BoardDTO[]>): void {
  try {
    localStorage.setItem(LOCAL_BOARDS_KEY, JSON.stringify(map));
  } catch {
    // Abaikan bila penyimpanan penuh atau tidak tersedia.
  }
}

function getBoards(colonyId: string): BoardDTO[] {
  return readAll()[colonyId] ?? [];
}

function setBoards(colonyId: string, boards: BoardDTO[]): void {
  const all = readAll();
  if (boards.length === 0) {
    delete all[colonyId];
  } else {
    all[colonyId] = boards;
  }
  writeAll(all);
}

function sortActive(boards: BoardDTO[]): BoardDTO[] {
  return [...boards].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

function sortTrashed(boards: BoardDTO[]): BoardDTO[] {
  return [...boards].sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0));
}

// Mengembalikan papan aktif dan papan di tempat sampah, meniru bentuk listBoards server.
export function loadLocalBoards(colonyId: string): { active: BoardDTO[]; trashed: BoardDTO[] } {
  const boards = getBoards(colonyId);
  return {
    active: sortActive(boards.filter((b) => b.status === "active")),
    trashed: sortTrashed(boards.filter((b) => b.status === "trashed")),
  };
}

export function getLocalBoard(colonyId: string, boardId: string): BoardDTO | null {
  return getBoards(colonyId).find((b) => b.id === boardId) ?? null;
}

export function createLocalBoard(colonyId: string, creatorUserId: string, title: string): BoardDTO {
  const now = Date.now();
  const board: BoardDTO = {
    id: randomBoardId(),
    colonyId,
    title: title.trim() || "Papan Baru",
    creatorUserId,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
  setBoards(colonyId, [...getBoards(colonyId), board]);
  return board;
}

// Pastikan koloni baru langsung memiliki satu papan agar pengguna bisa membuka kanvas.
export function seedDefaultBoard(colonyId: string, creatorUserId: string): BoardDTO {
  const boards = getBoards(colonyId);
  const existingActive = sortActive(boards.filter((b) => b.status === "active"));
  if (existingActive.length > 0) return existingActive[0];
  return createLocalBoard(colonyId, creatorUserId, DEFAULT_BOARD_TITLE);
}

export function renameLocalBoard(colonyId: string, boardId: string, title: string): BoardDTO | null {
  const trimmed = title.trim();
  if (!trimmed) return null;
  let updated: BoardDTO | null = null;
  const next = getBoards(colonyId).map((board) => {
    if (board.id !== boardId) return board;
    updated = { ...board, title: trimmed, updatedAt: Date.now() };
    return updated;
  });
  if (updated) setBoards(colonyId, next);
  return updated;
}

export function trashLocalBoard(colonyId: string, boardId: string, trashedBy: string): BoardDTO | null {
  const now = Date.now();
  let updated: BoardDTO | null = null;
  const next = getBoards(colonyId).map((board) => {
    if (board.id !== boardId) return board;
    updated = {
      ...board,
      status: "trashed",
      trashedBy,
      trashedAt: now,
      updatedAt: now,
    };
    return updated;
  });
  if (updated) setBoards(colonyId, next);
  return updated;
}

export function restoreLocalBoard(colonyId: string, boardId: string): BoardDTO | null {
  let updated: BoardDTO | null = null;
  const next = getBoards(colonyId).map((board) => {
    if (board.id !== boardId) return board;
    const { trashedBy: _trashedBy, trashedAt: _trashedAt, ...rest } = board;
    updated = { ...rest, status: "active", updatedAt: Date.now() };
    return updated;
  });
  if (updated) setBoards(colonyId, next);
  return updated;
}

export function deleteLocalBoard(colonyId: string, boardId: string): void {
  setBoards(
    colonyId,
    getBoards(colonyId).filter((b) => b.id !== boardId),
  );
}

// Dipakai saat koloni lokal dikeluarkan dari perangkat.
export function clearLocalColonyBoards(colonyId: string): void {
  const all = readAll();
  if (!all[colonyId]) return;
  delete all[colonyId];
  writeAll(all);
}

export function listAllLocalBoardIds(): string[] {
  return Object.values(readAll())
    .flat()
    .map((b) => b.id);
}
