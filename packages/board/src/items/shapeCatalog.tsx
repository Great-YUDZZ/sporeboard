import type { ReactNode } from "react";
import type { ShapeKind } from "@sporeboard/shared";

// Katalog bentuk diagram untuk kartu Bentuk. Semua digambar pada viewBox
// 200 x 120 yang sama dengan ShapeNode, jadi ukuran kartu berapa pun tetap rapi.
// Kategori mengikuti kebutuhan diagram alur sistem: flowchart, UML, dan ERD.

export type ShapeCategory = "Flowchart" | "UML" | "ERD";

export interface ShapeDefinition {
  kind: ShapeKind;
  label: string;
  category: ShapeCategory;
  // Posisi label di dalam kartu; aktor butuh label di bawah karena gambarnya di tengah.
  labelPlacement?: "center" | "bottom";
  render: (stroke: string) => ReactNode;
}

const surface = "var(--sb-bg-surface)";

export const SHAPE_CATALOG: readonly ShapeDefinition[] = [
  {
    kind: "rectangle",
    label: "Proses",
    category: "Flowchart",
    render: (stroke) => <rect x="2" y="2" width="196" height="116" rx="12" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "terminator",
    label: "Mulai / selesai",
    category: "Flowchart",
    render: (stroke) => <rect x="2" y="2" width="196" height="116" rx="58" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "diamond",
    label: "Keputusan",
    category: "Flowchart",
    render: (stroke) => <polygon points="100,2 198,60 100,118 2,60" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    kind: "data",
    label: "Data",
    category: "Flowchart",
    render: (stroke) => <polygon points="34,2 198,2 166,118 2,118" fill={surface} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />,
  },
  {
    kind: "document",
    label: "Dokumen",
    category: "Flowchart",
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
    category: "Flowchart",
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
    category: "Flowchart",
    render: (stroke) => <circle cx="100" cy="60" r="40" fill={surface} stroke={stroke} strokeWidth="2" />,
  },
  {
    kind: "actor",
    label: "Aktor",
    category: "UML",
    labelPlacement: "bottom",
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
];

export const SHAPE_CATEGORIES: readonly ShapeCategory[] = ["Flowchart", "UML", "ERD"];

export function findShapeDefinition(kind: ShapeKind): ShapeDefinition {
  return SHAPE_CATALOG.find((entry) => entry.kind === kind) ?? SHAPE_CATALOG[0];
}
