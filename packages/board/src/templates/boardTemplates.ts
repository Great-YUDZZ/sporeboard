import type { ItemType, ProgressStatus, ShapeKind } from "@sporeboard/shared";
import type { ItemKindRegistry } from "../registry.js";
import type { BoardAuthor, HandleSide, SporeBoardDoc } from "../yjs/doc.js";

// Template papan dokumentasi: kumpulan kartu awal (dan panah) yang ditanam
// ke Y.Doc kosong. Semua kartu memakai ItemKind yang sudah terdaftar, jadi
// template baru cukup menambah satu entri di BOARD_TEMPLATES.

export interface BoardTemplateItemSeed {
  type: ItemType;
  x: number;
  y: number;
  size?: { width: number; height: number };
  extra?: Record<string, unknown>;
}

export interface BoardTemplateEdgeSeed {
  from: number;
  to: number;
  label?: string;
  sourceHandle?: HandleSide;
  targetHandle?: HandleSide;
}

export interface BoardTemplate {
  id: string;
  name: string;
  description: string;
  items: BoardTemplateItemSeed[];
  edges?: BoardTemplateEdgeSeed[];
}

function noteSeed(
  x: number,
  y: number,
  title: string,
  text: string,
  width = 300,
  height = 200,
): BoardTemplateItemSeed {
  return { type: "note", x, y, size: { width, height }, extra: { title, text } };
}

function codeSeed(
  x: number,
  y: number,
  title: string,
  language: string,
  text: string,
  width = 400,
  height = 260,
): BoardTemplateItemSeed {
  return { type: "code", x, y, size: { width, height }, extra: { title, language, text } };
}

function todoSeed(x: number, y: number, title: string, todos: string[]): BoardTemplateItemSeed {
  return { type: "todo", x, y, extra: { title, todos } };
}

function shapeSeed(
  x: number,
  y: number,
  label: string,
  shapeKind: ShapeKind = "rectangle",
): BoardTemplateItemSeed {
  return { type: "shape", x, y, extra: { label, shapeKind } };
}

function progressSeed(
  x: number,
  y: number,
  title: string,
  status: ProgressStatus,
  text: string,
): BoardTemplateItemSeed {
  return { type: "progress", x, y, extra: { title, status, text } };
}

export const BOARD_TEMPLATES: readonly BoardTemplate[] = [
  {
    id: "adr",
    name: "Keputusan arsitektur",
    description: "Rekam konteks, keputusan, dan dampaknya dalam satu alur.",
    items: [
      noteSeed(
        64,
        96,
        "Konteks",
        "Masalah atau kebutuhan yang memicu keputusan ini.\n\nLatar belakang:\nBatasan:",
      ),
      noteSeed(
        416,
        96,
        "Keputusan",
        "Pilihan yang diambil beserta alasannya.\n\nStatus: **diusulkan**",
      ),
      noteSeed(
        768,
        96,
        "Konsekuensi",
        "Dampak positif, risiko, dan alternatif yang ditolak.\n\nTindak lanjut:",
      ),
      progressSeed(
        64,
        356,
        "Status keputusan",
        "progress",
        "Sedang ditinjau tim. Ganti status saat keputusan disepakati.",
      ),
    ],
    edges: [
      { from: 0, to: 1, label: "menuju" },
      { from: 1, to: 2, label: "berdampak" },
    ],
  },
  {
    id: "architecture",
    name: "Peta arsitektur",
    description: "Gambaran modul, alur data, dan catatan desain sistem.",
    items: [
      shapeSeed(64, 96, "Aplikasi klien"),
      shapeSeed(372, 96, "Server API"),
      shapeSeed(680, 96, "SQLite", "ellipse"),
      shapeSeed(372, 296, "Sinkron Yjs", "diamond"),
      noteSeed(
        64,
        296,
        "Catatan arsitektur",
        "Jelaskan alur data utama, batasan platform, dan bagian kode yang paling rawan berubah.\n\nLampirkan potongan kode atau dokumen kalau perlu.",
      ),
    ],
    edges: [
      { from: 0, to: 1, label: "HTTP/WS" },
      { from: 1, to: 2, label: "baca/tulis" },
      { from: 1, to: 3, label: "siarkan" },
      { from: 3, to: 0, label: "update" },
    ],
  },
  {
    id: "api-contract",
    name: "Kontrak API",
    description: "Bentuk data, aturan endpoint, dan checklist kesiapan.",
    items: [
      codeSeed(
        64,
        96,
        "Bentuk respons",
        "typescript",
        [
          "export interface ApiResponse<T> {",
          "  data: T;",
          "  error: string | null;",
          "}",
          "",
          "export interface BoardSummary {",
          "  id: string;",
          "  title: string;",
          "  updatedAt: number;",
          "}",
        ].join("\n"),
      ),
      noteSeed(
        512,
        96,
        "Aturan endpoint",
        "Autentikasi: token undangan.\nFormat galat: { error: string }.\nRate limit:\nVersi kontrak:",
      ),
      todoSeed(512, 326, "Checklist endpoint", [
        "Definisikan bentuk request",
        "Validasi input di server",
        "Tulis unit test",
        "Catat di dokumentasi",
      ]),
    ],
    edges: [
      { from: 0, to: 1, label: "kontrak" },
      { from: 1, to: 2, label: "dicek", sourceHandle: "bottom", targetHandle: "top" },
    ],
  },
  {
    id: "onboarding",
    name: "Onboarding tim",
    description: "Langkah setup, perintah menjalankan, dan checklist pertama.",
    items: [
      noteSeed(
        64,
        96,
        "Setup lingkungan",
        "Node 20+ dan npm.\nGo 1.23+ untuk server.\nRust dan Tauri hanya jika membangun aplikasi desktop.\n\nSalin berkas contoh environment lalu isi kredensial lokal.",
      ),
      codeSeed(
        432,
        96,
        "Perintah menjalankan",
        "bash",
        [
          "npm install",
          "cd server && go run ./cmd/sporeboard",
          "npm run dev --workspace=@sporeboard/web",
        ].join("\n"),
        400,
        200,
      ),
      todoSeed(64, 376, "Checklist onboarding", [
        "Clone repositori",
        "Pasang dependensi",
        "Jalankan server lokal",
        "Buka aplikasi web",
      ]),
      progressSeed(
        400,
        376,
        "Status onboarding",
        "idea",
        "Baru mulai. Catat hambatan di sini supaya tim bisa bantu.",
      ),
    ],
    edges: [
      { from: 0, to: 1, label: "lanjut" },
      { from: 1, to: 2, label: "verifikasi" },
      { from: 2, to: 3, label: "status" },
    ],
  },
  {
    id: "blank",
    name: "Kanvas kosong",
    description: "Mulai dari satu catatan kosong tanpa struktur.",
    items: [noteSeed(120, 140, "Catatan baru", "")],
  },
];

export function getBoardTemplate(id: string): BoardTemplate | undefined {
  return BOARD_TEMPLATES.find((template) => template.id === id);
}

export interface SeedBoardTemplateOptions {
  boardDoc: SporeBoardDoc;
  registry: ItemKindRegistry;
  author: BoardAuthor;
  templateId: string;
  origin?: { x: number; y: number };
}

export interface SeedBoardTemplateResult {
  templateId: string;
  itemIds: string[];
  edgeCount: number;
}

// Menanam seluruh isi template dalam satu transaksi Yjs, sehingga satu kali
// Ctrl+Z sudah membatalkan seluruh template dan tidak ada kartu setengah jadi.
export function seedBoardTemplate({
  boardDoc,
  registry,
  author,
  templateId,
  origin = { x: 0, y: 0 },
}: SeedBoardTemplateOptions): SeedBoardTemplateResult | null {
  const template = getBoardTemplate(templateId);
  if (!template) return null;

  const itemIds: string[] = [];
  let edgeCount = 0;

  boardDoc.transactLocal(() => {
    for (const seed of template.items) {
      const { id, map } = registry.createItemYMap(
        seed.type,
        { x: origin.x + seed.x, y: origin.y + seed.y },
        author,
        seed.extra,
      );
      if (seed.size) {
        map.set("width", seed.size.width);
        map.set("height", seed.size.height);
      }
      boardDoc.items.set(id, map);
      itemIds.push(id);
    }

    for (const edge of template.edges ?? []) {
      const from = itemIds[edge.from];
      const to = itemIds[edge.to];
      if (!from || !to) continue;
      const created = boardDoc.createEdge(
        from,
        to,
        edge.label ?? "",
        author.userId,
        edge.sourceHandle ?? "right",
        edge.targetHandle ?? "left",
      );
      if (created) edgeCount += 1;
    }
  });

  return { templateId: template.id, itemIds, edgeCount };
}
