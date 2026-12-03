export const WORLD_W = 1080;
export const WORLD_H = 620;
export const CYCLE_MS = 29000;
export const REDUCED_MOTION_TIME_MS = 27200;

export interface CameraKeyframe {
  t: number;
  x: number;
  y: number;
  zoom: number;
}

export interface CursorKeyframe {
  t: number;
  x: number;
  y: number;
  opacity: number;
}

export interface ShowcaseAct {
  index: number;
  startMs: number;
  label: string;
  tone: "calm" | "urgent" | "triumph";
}

export const SHOWCASE_ACTS: readonly ShowcaseAct[] = [
  { index: 0, startMs: 0, label: "Babak 1 · Percikan Ide", tone: "calm" },
  { index: 1, startMs: 5200, label: "Babak 2 · Sketsa & Tugas", tone: "calm" },
  { index: 2, startMs: 11200, label: "Babak 3 · Hambatan Kritis", tone: "urgent" },
  { index: 3, startMs: 17600, label: "Babak 4 · Terobosan Agent", tone: "calm" },
  { index: 4, startMs: 22800, label: "Babak 5 · Siap Demo", tone: "triumph" },
] as const;

export const STORY_COPY = {
  projectName: "Project Aether",
  item1: {
    title: "Bos Akhir: Penjaga Kabut",
    body: "Fase 2 membelah arena jadi 3 zona dash dengan pilar runtuh.",
  },
  item3: [
    "Pola serangan fase 1 & 2",
    "Efek kabut & suara arena",
    "Uji stabilitas collider dash",
  ] as const,
  item4: {
    title: "Boss tembus lantai di fase 2!",
    body: "Saat dash ke pilar kiri, karakter jatuh ke void. Demo tinggal 4 jam lagi.",
    commentAlex: "Collider lantai gagal baca saat kecepatan tinggi.",
    commentSteve: "Tahan dulu, aku panggil Agent-Core bantu lacak.",
  },
  item5: {
    title: "Akar masalah & Perbaikan",
    body: "Dash pakai Update() tanpa sweep test. Dipindah ke FixedUpdate + CCD. 48/48 test lulus.",
  },
  item6: {
    title: "Build Demo Siap!",
    body: "Playtest 10 menit mulus tanpa tembus lantai. Siap presentasi besok pagi.",
  },
} as const;

export const HYPHA_PATHS = [
  // 1: Item 1 (kanan) -> Item 2 (kiri)
  "M 318 122 C 342 110, 358 134, 382 122",
  // 2: Item 2 (kanan) -> Item 3 (kiri)
  "M 666 122 C 698 122, 700 139, 732 139",
  // 3: Item 3 (bawah) -> Item 4 (atas) melintasi koridor tengah y=268
  "M 880 222 C 880 282, 234 250, 234 310",
  // 4: Item 4 (kanan) -> Item 5 (kiri)
  "M 392 426 C 418 426, 422 417, 448 417",
  // 5: Item 5 (kanan) -> Item 6 (kiri)
  "M 746 417 C 768 417, 772 428, 794 428",
] as const;

// Keyframe kamera pan & zoom (zoom 1.0 = seluruh kanvas 1080x620 muat utuh)
export const CAMERA_TRACK: readonly CameraKeyframe[] = [
  // Babak 1: Zoom tenang ke Item 1 (Ide Bos)
  { t: 0, x: 210, y: 140, zoom: 1.38 },
  { t: 700, x: 184, y: 122, zoom: 1.56 },
  { t: 4700, x: 184, y: 122, zoom: 1.56 },
  // Babak 2A: Pan mengikuti Hypha 1 menuju Item 2 (Sketsa Arena Bos)
  { t: 5600, x: 526, y: 124, zoom: 1.54 },
  { t: 8100, x: 526, y: 124, zoom: 1.54 },
  // Babak 2B: Pan mengikuti Hypha 2 menuju Item 3 (Checklist Demo Alex)
  { t: 8950, x: 874, y: 140, zoom: 1.52 },
  { t: 10900, x: 874, y: 140, zoom: 1.52 },
  // Babak 3: Sweep dramatis menuruni Hypha 3 & zoom ketat ke Item 4 (Hambatan Kritis)
  { t: 11700, x: 540, y: 270, zoom: 1.18 },
  { t: 12400, x: 234, y: 422, zoom: 1.58 },
  { t: 17200, x: 234, y: 432, zoom: 1.58 },
  // Babak 4: Pan halus ke Item 5 (Agent-Core perbaikan CCD)
  { t: 18300, x: 598, y: 416, zoom: 1.56 },
  { t: 22300, x: 598, y: 416, zoom: 1.56 },
  // Babak 5A: Pan ke Item 6 (Build Demo Siap + Voting 2/2)
  { t: 23300, x: 916, y: 426, zoom: 1.54 },
  { t: 25100, x: 916, y: 426, zoom: 1.54 },
  // Babak 5B: Pull-back lebar sinematik memamerkan seluruh 6 item + 5 panah hifa
  { t: 26700, x: 540, y: 294, zoom: 1.0 },
  { t: 29000, x: 540, y: 294, zoom: 1.0 },
] as const;

// Kursor Steve (Game Designer - Cobalt #2563EB)
export const STEVE_TRACK: readonly CursorKeyframe[] = [
  { t: 0, x: 130, y: 170, opacity: 0 },
  { t: 350, x: 165, y: 108, opacity: 1 },
  { t: 1800, x: 248, y: 112, opacity: 1 },
  { t: 4200, x: 276, y: 164, opacity: 1 },
  // Tarik Hypha 1 ke Item 2
  { t: 4750, x: 318, y: 122, opacity: 1 },
  { t: 5450, x: 386, y: 122, opacity: 1 },
  // Menggambar sketsa arena bos di Item 2
  { t: 5850, x: 526, y: 102, opacity: 1 },
  { t: 6700, x: 584, y: 150, opacity: 1 },
  { t: 7800, x: 472, y: 164, opacity: 1 },
  // Tarik Hypha 2 ke Item 3
  { t: 8100, x: 666, y: 122, opacity: 1 },
  { t: 8750, x: 736, y: 139, opacity: 1 },
  { t: 9400, x: 690, y: 200, opacity: 1 },
  // Bergegas turun saat Alex lapor bug kritis di Item 4
  { t: 14600, x: 440, y: 310, opacity: 1 },
  { t: 15250, x: 280, y: 506, opacity: 1 },
  { t: 17200, x: 342, y: 512, opacity: 1 },
  // Menemani saat Agent-Core selesai dan menuju Item 6 (voting 2/2)
  { t: 22400, x: 750, y: 470, opacity: 1 },
  { t: 23400, x: 872, y: 416, opacity: 1 },
  { t: 24500, x: 856, y: 486, opacity: 1 },
  // Istirahat tenang di wide-shot
  { t: 25600, x: 960, y: 540, opacity: 1 },
  { t: 29000, x: 960, y: 540, opacity: 1 },
] as const;

// Kursor Alex (Tech / Physics - Amber #D97706)
export const ALEX_TRACK: readonly CursorKeyframe[] = [
  { t: 0, x: 860, y: 210, opacity: 0 },
  { t: 7800, x: 860, y: 210, opacity: 0 },
  { t: 8300, x: 832, y: 118, opacity: 1 },
  { t: 9600, x: 932, y: 142, opacity: 1 },
  { t: 10800, x: 940, y: 184, opacity: 1 },
  // Tarik Hypha 3 menuruni koridor ke Item 4 (Hambatan Kritis!)
  { t: 11100, x: 880, y: 222, opacity: 1 },
  { t: 12050, x: 234, y: 314, opacity: 1 },
  { t: 13200, x: 296, y: 382, opacity: 1 },
  { t: 14500, x: 312, y: 458, opacity: 1 },
  { t: 17200, x: 120, y: 518, opacity: 1 },
  // Bergerak ke kanan setelah Agent-Core bereskan collider
  { t: 22000, x: 780, y: 258, opacity: 1 },
  { t: 23900, x: 842, y: 486, opacity: 1 },
  // Istirahat tenang di wide-shot
  { t: 25600, x: 758, y: 258, opacity: 1 },
  { t: 29000, x: 758, y: 258, opacity: 1 },
] as const;

// Kursor AI Agent (Agent-Core - Sage Ring)
export const AGENT_TRACK: readonly CursorKeyframe[] = [
  { t: 0, x: 598, y: 560, opacity: 0 },
  { t: 16800, x: 598, y: 560, opacity: 0 },
  { t: 17400, x: 392, y: 426, opacity: 1 },
  // Tarik Hypha 4 dari Hambatan ke Kartu AI Agent
  { t: 18150, x: 452, y: 417, opacity: 1 },
  { t: 19200, x: 572, y: 404, opacity: 1 },
  { t: 21500, x: 676, y: 454, opacity: 1 },
  // Tarik Hypha 5 ke Item 6 (Build Demo Siap)
  { t: 22300, x: 746, y: 417, opacity: 1 },
  { t: 23000, x: 798, y: 428, opacity: 1 },
  // Istirahat tenang di bawah kartu agent
  { t: 24200, x: 604, y: 534, opacity: 1 },
  { t: 29000, x: 604, y: 534, opacity: 1 },
] as const;

export function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

export function easeInOutCubic(p: number): number {
  const x = clamp01(p);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function progressBetween(t: number, startMs: number, endMs: number): number {
  return clamp01((t - startMs) / (endMs - startMs));
}

export function typedLength(fullLen: number, t: number, startMs: number, endMs: number): number {
  if (t <= startMs) return 0;
  if (t >= endMs) return fullLen;
  return Math.max(1, Math.floor(((t - startMs) / (endMs - startMs)) * fullLen));
}

export function sampleCamera(t: number): { x: number; y: number; zoom: number } {
  const track = CAMERA_TRACK;
  if (t <= track[0].t) return track[0];
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (t <= b.t) {
      const span = b.t - a.t;
      const p = span > 0 ? easeInOutCubic((t - a.t) / span) : 1;
      return {
        x: a.x + (b.x - a.x) * p,
        y: a.y + (b.y - a.y) * p,
        zoom: a.zoom + (b.zoom - a.zoom) * p,
      };
    }
  }
  return track[track.length - 1];
}

export function sampleCursor(
  track: readonly CursorKeyframe[],
  t: number,
): { x: number; y: number; opacity: number } {
  if (t <= track[0].t) return track[0];
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (t <= b.t) {
      const span = b.t - a.t;
      const p = span > 0 ? easeInOutCubic((t - a.t) / span) : 1;
      return {
        x: a.x + (b.x - a.x) * p,
        y: a.y + (b.y - a.y) * p,
        opacity: a.opacity + (b.opacity - a.opacity) * p,
      };
    }
  }
  return track[track.length - 1];
}

export function getActForTime(t: number): ShowcaseAct {
  let current = SHOWCASE_ACTS[0];
  for (const act of SHOWCASE_ACTS) {
    if (t >= act.startMs) current = act;
  }
  return current;
}

export function computeCameraStyle(
  viewportW: number,
  viewportH: number,
  focusX: number,
  focusY: number,
  zoom: number,
): string {
  const safeW = Math.max(viewportW, 320);
  const safeH = Math.max(viewportH, 280);
  const baseFit = Math.min(safeW / WORLD_W, safeH / WORLD_H) * 0.92;
  const actualScale = baseFit * zoom;
  const tx = safeW / 2 - focusX * actualScale;
  const ty = safeH / 2 - focusY * actualScale;
  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${actualScale.toFixed(4)})`;
}
