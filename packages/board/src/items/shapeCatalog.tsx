import type { ReactNode } from "react";
import type { ShapeKind } from "@sporeboard/shared";
import { DRAWIO_SHAPES } from "./drawioShapes.generated.js";

// Katalog bentuk diagram untuk kartu Bentuk. Semua digambar pada viewBox
// 200 x 120 yang sama dengan ShapeNode, jadi ukuran kartu berapa pun tetap rapi.
// Kategori mengikuti kebutuhan diagram alur sistem: flowchart, UML, dan ERD.

export interface ShapeDefinition {
  kind: ShapeKind;
  label: string;
  category: string;
  // Posisi label sebagai fraksi kartu; dipakai sebagai titik awal sebelum
  // dicek terhadap outline bentuk.
  labelPosition?: { x: number; y: number };
  // Sistem koordinat gambar; bawaan 200 x 120.
  viewBox?: { width: number; height: number };
  // Titik koneksi bawaan stencil (fraksi 0..1), dipakai sebagai titik panah.
  connections?: Array<{ name: string; x: number; y: number }>;
  render: (stroke: string) => ReactNode;
}

export const DEFAULT_SHAPE_VIEWBOX = { width: 200, height: 120 };

export function shapeViewBox(definition: ShapeDefinition): { width: number; height: number } {
  return definition.viewBox ?? DEFAULT_SHAPE_VIEWBOX;
}

const surface = "var(--sb-bg-surface)";

const CORE_SHAPES: readonly ShapeDefinition[] = [
  {
    kind: "rectangle",
    label: "Proses",
    category: "Diagram Alir",
    render: (stroke) => <rect x="2" y="2" width="196" height="116" rx="12" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "terminator",
    label: "Mulai / selesai",
    category: "Diagram Alir",
    render: (stroke) => <rect x="2" y="2" width="196" height="116" rx="58" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "diamond",
    label: "Keputusan",
    category: "Diagram Alir",
    render: (stroke) => <polygon points="100,2 198,60 100,118 2,60" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    kind: "data",
    label: "Data",
    category: "Diagram Alir",
    render: (stroke) => <polygon points="34,2 198,2 166,118 2,118" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    kind: "document",
    label: "Dokumen",
    category: "Diagram Alir",
    render: (stroke) => (
      <path
        d="M2 2 H198 V98 C150 120 50 76 2 98 Z"
        fill={surface}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    ),
  },
  {
    kind: "database",
    label: "Database",
    category: "Diagram Alir",
    render: (stroke) => (
      <>
        <path
          d="M2 20 A98 18 0 0 1 198 20 V100 A98 18 0 0 1 2 100 Z"
          fill={surface}
          stroke={stroke}
          strokeWidth="2"
        />
        <path d="M2 20 A98 18 0 0 0 198 20" fill="none" stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "connector",
    label: "Konektor",
    category: "Diagram Alir",
    render: (stroke) => <circle cx="100" cy="60" r="40" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "actor",
    label: "Aktor",
    category: "UML",
    labelPosition: { x: 0.5, y: 0.93 },
    render: (stroke) => (
      <g fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" transform="translate(0,-16)">
        <circle cx="100" cy="30" r="13" />
        <path d="M100 43 V80" />
        <path d="M70 56 H130" />
        <path d="M100 80 L78 108" />
        <path d="M100 80 L122 108" />
      </g>
    ),
  },
  {
    kind: "usecase",
    label: "Use case",
    category: "UML",
    render: (stroke) => <ellipse cx="100" cy="60" rx="98" ry="58" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "class",
    label: "Kelas",
    category: "UML",
    render: (stroke) => (
      <>
        <rect x="2" y="2" width="196" height="116" rx="6" fill={surface} stroke={stroke} strokeWidth="2" />
        <path d="M2 30 H198 M2 52 H198" stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "component",
    label: "Komponen",
    category: "UML",
    render: (stroke) => (
      <>
        <rect x="24" y="10" width="166" height="100" rx="6" fill={surface} stroke={stroke} strokeWidth="2" />
        <rect x="10" y="26" width="26" height="14" rx="3" fill={surface} stroke={stroke} strokeWidth="2" />
        <rect x="10" y="50" width="26" height="14" rx="3" fill={surface} stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "entity",
    label: "Entitas",
    category: "ERD",
    render: (stroke) => (
      <>
        <rect x="2" y="2" width="196" height="116" rx="6" fill={surface} stroke={stroke} strokeWidth="2" />
        <path d="M2 30 H198" stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "relationship",
    label: "Relasi",
    category: "ERD",
    render: (stroke) => <polygon points="100,2 198,60 100,118 2,60" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    kind: "ellipse",
    label: "Atribut",
    category: "ERD",
    render: (stroke) => <ellipse cx="100" cy="60" rx="98" ry="58" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "package",
    label: "Paket",
    category: "UML",
    render: (stroke) => (
      <>
        <path d="M2 20 V4 H80 V20 Z" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <rect x="2" y="20" width="196" height="98" fill={surface} stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "uml-note",
    label: "Catatan UML",
    category: "UML",
    render: (stroke) => (
      <>
        <path d="M2 2 H170 L198 30 V118 H2 Z" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <path d="M170 2 V30 H198" fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
  },
  {
    kind: "interface",
    label: "Interface (lollipop)",
    category: "UML",
    render: (stroke) => (
      <>
        <circle cx="150" cy="60" r="18" fill={surface} stroke={stroke} strokeWidth="2" />
        <path d="M2 60 H132" stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "state-initial",
    label: "State awal",
    category: "UML",
    render: (stroke) => <circle cx="100" cy="60" r="18" fill={stroke} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "state-final",
    label: "State akhir",
    category: "UML",
    render: (stroke) => (
      <>
        <circle cx="100" cy="60" r="22" fill={surface} stroke={stroke} strokeWidth="2" />
        <circle cx="100" cy="60" r="14" fill={stroke} />
      </>
    ),
  },
  {
    kind: "lifeline",
    label: "Lifeline",
    category: "UML",
    render: (stroke) => (
      <>
        <rect x="60" y="2" width="80" height="30" fill={surface} stroke={stroke} strokeWidth="2" />
        <path d="M100 32 V118" stroke={stroke} strokeWidth="2" strokeDasharray="5 4" />
      </>
    ),
  },
  {
    kind: "fork-join",
    label: "Fork / join",
    category: "UML",
    render: (stroke) => <rect x="40" y="52" width="120" height="16" rx="2" fill={stroke} />,
  },
  {
    kind: "weak-entity",
    label: "Entitas lemah",
    category: "ERD",
    render: (stroke) => (
      <>
        <rect x="2" y="2" width="196" height="116" fill={surface} stroke={stroke} strokeWidth="2" />
        <rect x="8" y="8" width="184" height="104" fill="none" stroke={stroke} strokeWidth="1.5" />
        <path d="M2 30 H198" stroke={stroke} strokeWidth="2" />
      </>
    ),
  },
  {
    kind: "multi-attribute",
    label: "Atribut multinilai",
    category: "ERD",
    render: (stroke) => (
      <>
        <ellipse cx="100" cy="60" rx="98" ry="58" fill={surface} stroke={stroke} strokeWidth="2" />
        <ellipse cx="100" cy="60" rx="90" ry="50" fill="none" stroke={stroke} strokeWidth="1.5" />
      </>
    ),
  },
  {
    kind: "identifying-relationship",
    label: "Relasi identifikasi",
    category: "ERD",
    render: (stroke) => (
      <>
        <polygon points="100,2 198,60 100,118 2,60" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="100,16 182,60 100,104 18,60" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
      </>
    ),
  },
];

// Bentuk hasil impor draw.io digambar pada viewBox aslinya masing-masing.
const DRAWIO_DEFINITIONS: ShapeDefinition[] = DRAWIO_SHAPES.map((entry) => ({
  kind: `drawio:${entry.id}` as ShapeKind,
  label: entry.label,
  category: entry.category,
  viewBox: { width: entry.width, height: entry.height },
  ...(entry.connections ? { connections: entry.connections } : {}),
  ...(entry.textX !== undefined && entry.textY !== undefined
    ? { labelPosition: { x: entry.textX, y: entry.textY } }
    : {}),
  render: (stroke) => (
    <>
      {entry.background && (
        <path
          d={entry.background}
          fill="var(--sb-bg-surface)"
          stroke={stroke}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      )}
      {entry.foreground && (
        <path
          d={entry.foreground}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      )}
    </>
  ),
}));

export const SHAPE_CATALOG: readonly ShapeDefinition[] = [
  ...DRAWIO_DEFINITIONS,
  ...CORE_SHAPES,
];

export const SHAPE_CATEGORIES: readonly string[] = [
  "Diagram Alir",
  "Umum",
  "Panah",
  "Jaringan",
  "BPMN",
  "Mockup UI",
  "Ikon Teknologi",
  "Cloud & Server",
  "UML",
  "ERD",
];

export function findShapeDefinition(kind: ShapeKind): ShapeDefinition {
  return SHAPE_CATALOG.find((entry) => entry.kind === kind) ?? SHAPE_CATALOG[0];
}
