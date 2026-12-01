export type ThemeMode = "light" | "dark";

// Palet 10 warna cursor anggota koloni sesuai internal/design/MASTER.md.
export const COLONY_CURSOR_COLORS = [
  { hex: "#26684E", label: "Sage" },
  { hex: "#2563EB", label: "Cobalt" },
  { hex: "#D97706", label: "Amber" },
  { hex: "#E11D48", label: "Rose" },
  { hex: "#0D9488", label: "Teal" },
  { hex: "#7C3AED", label: "Indigo" },
  { hex: "#EA580C", label: "Terracotta" },
  { hex: "#4F46E5", label: "Slate Blue" },
  { hex: "#059669", label: "Emerald" },
  { hex: "#CA8A04", label: "Ochre" },
] as const;

// Token warna Dual Mode: Quiet Stone Paper (terang) dan Quiet Graphite Studio (gelap).
export const DESIGN_TOKENS = {
  light: {
    bgCanvas: "#F7F7F5",
    bgSurface: "#FFFFFF",
    bgElevated: "#F2F2EE",
    bgInset: "#EFEFEA",
    borderHairline: "#E6E6E1",
    borderStrong: "#CFCFC8",
    textPrimary: "#171715",
    textSecondary: "#575752",
    textMuted: "#6E6E68",
    actionPrimaryBg: "#171715",
    actionPrimaryText: "#FFFFFF",
    accentSage: "#26684E",
    accentSageSoft: "#E9F3EE",
    statusBlocker: "#92400E",
    statusBlockerBg: "#FEF3C7",
    statusAgent: "#1D4ED8",
    statusAgentBg: "#EFF6FF",
    statusDanger: "#B91C1C",
    statusDangerBg: "#FEE2E2",
  },
  dark: {
    bgCanvas: "#111211",
    bgSurface: "#181918",
    bgElevated: "#202220",
    bgInset: "#131413",
    borderHairline: "#262826",
    borderStrong: "#3A3D3A",
    textPrimary: "#EFEFED",
    textSecondary: "#A1A19B",
    textMuted: "#82827C",
    actionPrimaryBg: "#EFEFED",
    actionPrimaryText: "#111211",
    accentSage: "#52B788",
    accentSageSoft: "#162A21",
    statusBlocker: "#FBBF24",
    statusBlockerBg: "#272013",
    statusAgent: "#93C5FD",
    statusAgentBg: "#152033",
    statusDanger: "#F87171",
    statusDangerBg: "#2B1717",
  },
} as const;

export const MOTION_EASE = [0.23, 1, 0.32, 1] as const;
