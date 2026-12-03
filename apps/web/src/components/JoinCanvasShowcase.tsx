import { useCallback, useEffect, useRef } from "react";
import { CursorArrowSvg } from "@sporeboard/board";
import {
  AGENT_TRACK,
  ALEX_TRACK,
  CYCLE_MS,
  HYPHA_PATHS,
  REDUCED_MOTION_TIME_MS,
  STEVE_TRACK,
  STORY_COPY,
  WORLD_H,
  WORLD_W,
  computeCameraStyle,
  progressBetween,
  sampleCamera,
  sampleCursor,
  typedLength,
} from "./showcaseStory.js";

export interface JoinCanvasShowcaseProps {
  reduceMotion: boolean;
}

function setTextIfChanged(
  el: HTMLElement | null,
  cache: Record<string, string>,
  key: string,
  next: string,
) {
  if (!el || cache[key] === next) return;
  cache[key] = next;
  el.textContent = next;
}

function setClass(el: Element | null, cls: string, on: boolean) {
  if (!el) return;
  el.classList.toggle(cls, on);
}

export function JoinCanvasShowcase({ reduceMotion }: JoinCanvasShowcaseProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<HTMLDivElement | null>(null);
  const onlineCountRef = useRef<HTMLSpanElement | null>(null);

  // Refs 6 kartu
  const cardRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null, null]);

  // Refs 5 panah hifa + mata panah + 10 titik port
  const hyphaPathRefs = useRef<(SVGPathElement | null)[]>([null, null, null, null, null]);
  const hyphaArrowRefs = useRef<(SVGPolygonElement | null)[]>([null, null, null, null, null]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Refs sketsa vektor arena bos (Item 2)
  const arenaOuterRef = useRef<SVGPathElement | null>(null);
  const arenaPillarsRef = useRef<SVGGElement | null>(null);
  const arenaBossRef = useRef<SVGGElement | null>(null);
  const arenaDashRef = useRef<SVGPathElement | null>(null);

  // Refs teks ketikan & caret
  const noteTitleRef = useRef<HTMLSpanElement | null>(null);
  const noteBodyRef = useRef<HTMLSpanElement | null>(null);
  const noteCaretTitleRef = useRef<HTMLSpanElement | null>(null);
  const noteCaretBodyRef = useRef<HTMLSpanElement | null>(null);

  const todoCountRef = useRef<HTMLSpanElement | null>(null);
  const todoRowRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const todoTextRefs = useRef<(HTMLSpanElement | null)[]>([null, null, null]);
  const todoCaretRefs = useRef<(HTMLSpanElement | null)[]>([null, null, null]);

  const bugTitleRef = useRef<HTMLSpanElement | null>(null);
  const bugBodyRef = useRef<HTMLSpanElement | null>(null);
  const bugCaretTitleRef = useRef<HTMLSpanElement | null>(null);
  const bugCaretBodyRef = useRef<HTMLSpanElement | null>(null);
  const bugBadgeRef = useRef<HTMLSpanElement | null>(null);
  const commentAlexRowRef = useRef<HTMLDivElement | null>(null);
  const commentAlexTextRef = useRef<HTMLSpanElement | null>(null);
  const commentAlexCaretRef = useRef<HTMLSpanElement | null>(null);
  const commentSteveRowRef = useRef<HTMLDivElement | null>(null);
  const commentSteveTextRef = useRef<HTMLSpanElement | null>(null);
  const commentSteveCaretRef = useRef<HTMLSpanElement | null>(null);

  const agentBadgeRef = useRef<HTMLSpanElement | null>(null);
  const agentTitleRef = useRef<HTMLSpanElement | null>(null);
  const agentBodyRef = useRef<HTMLSpanElement | null>(null);
  const agentCaretTitleRef = useRef<HTMLSpanElement | null>(null);
  const agentCaretBodyRef = useRef<HTMLSpanElement | null>(null);

  const launchTitleRef = useRef<HTMLSpanElement | null>(null);
  const launchBodyRef = useRef<HTMLSpanElement | null>(null);
  const launchCaretTitleRef = useRef<HTMLSpanElement | null>(null);
  const launchCaretBodyRef = useRef<HTMLSpanElement | null>(null);
  const votePillRef = useRef<HTMLDivElement | null>(null);
  const voteTextRef = useRef<HTMLSpanElement | null>(null);

  // Refs 3 kursor 60 FPS
  const steveCursorRef = useRef<HTMLDivElement | null>(null);
  const alexCursorRef = useRef<HTMLDivElement | null>(null);
  const agentCursorRef = useRef<HTMLDivElement | null>(null);

  const elapsedRef = useRef<number>(reduceMotion ? REDUCED_MOTION_TIME_MS : 200);
  const viewportSizeRef = useRef<{ w: number; h: number }>({ w: 800, h: 680 });
  const textCacheRef = useRef<Record<string, string>>({});

  // Fungsi pembaruan 1 frame penuh langsung ke DOM (0 re-render React)
  const applyFrame = useCallback((t: number) => {
    const cache = textCacheRef.current;

    // 1. Kamera pan & zoom + fade transisi akhir siklus
    const camEl = cameraRef.current;
    if (camEl) {
      const cam = sampleCamera(t);
      const { w, h } = viewportSizeRef.current;
      camEl.style.transform = computeCameraStyle(w, h, cam.x, cam.y, cam.zoom);

      let worldOpacity = 1;
      if (t < 280) {
        worldOpacity = progressBetween(t, 0, 280);
      } else if (t > 28350) {
        worldOpacity = 1 - progressBetween(t, 28350, CYCLE_MS);
      }
      camEl.style.opacity = worldOpacity.toFixed(3);
    }

    // 2. Hitung jumlah kolaborator online untuk pill atas
    const online = t >= 17000 ? 3 : t >= 7900 ? 2 : 1;
    setTextIfChanged(
      onlineCountRef.current,
      cache,
      "online",
      `${online} online · Siap offline`,
    );

    // 5. Kemunculan & fokus dramatis 6 kartu
    const shown = [
      t >= 350, // Item 1: Ide Bos
      t >= 5400, // Item 2: Sketsa Arena
      t >= 8700, // Item 3: Checklist Demo
      t >= 12000, // Item 4: Hambatan Kritis
      t >= 18100, // Item 5: AI Agent
      t >= 22950, // Item 6: Siap Demo
    ];

    const isWideShot = t >= 25300;
    const focusedCardIdx = isWideShot
      ? -1
      : t < 5000
        ? 0
        : t < 8350
          ? 1
          : t < 11400
            ? 2
            : t < 17750
              ? 3
              : t < 22550
                ? 4
                : 5;

    const crisisActive = t >= 12000 && t < 21600;

    for (let i = 0; i < 6; i++) {
      const card = cardRefs.current[i];
      setClass(card, "is-shown", shown[i]);
      setClass(card, "is-active", !isWideShot && focusedCardIdx === i && shown[i] && !(i === 3 && crisisActive));
      setClass(card, "is-dimmed", !isWideShot && focusedCardIdx !== -1 && focusedCardIdx !== i && shown[i]);
      setClass(card, "is-urgent", i === 3 && crisisActive);
      setClass(card, "is-triumph", i === 5 && t >= 24550);
    }

    // 6. Item 1: Catatan Ide Bos (Steve)
    const i1TitleLen = typedLength(STORY_COPY.item1.title.length, t, 750, 1750);
    const i1BodyLen = typedLength(STORY_COPY.item1.body.length, t, 1900, 4150);
    setTextIfChanged(noteTitleRef.current, cache, "n1t", STORY_COPY.item1.title.slice(0, i1TitleLen));
    setTextIfChanged(noteBodyRef.current, cache, "n1b", STORY_COPY.item1.body.slice(0, i1BodyLen));
    setClass(noteCaretTitleRef.current, "is-visible", t >= 700 && t < 1850);
    setClass(noteCaretBodyRef.current, "is-visible", t >= 1850 && t < 4300);

    // 7. Item 2: Sketsa Arena Bos SVG hidup (Steve)
    const outerP = progressBetween(t, 5650, 6500);
    if (arenaOuterRef.current) {
      arenaOuterRef.current.style.strokeDashoffset = (1 - outerP).toFixed(4);
    }
    setClass(arenaPillarsRef.current, "is-shown", t >= 6450);
    setClass(arenaBossRef.current, "is-shown", t >= 6800);
    const dashP = progressBetween(t, 7000, 7850);
    if (arenaDashRef.current) {
      arenaDashRef.current.style.strokeDashoffset = (1 - dashP).toFixed(4);
      arenaDashRef.current.style.opacity = dashP > 0 ? "1" : "0";
    }

    // 8. Item 3: Daftar Kerja Demo (Alex)
    const todoRanges: [number, number][] = [
      [9000, 9600],
      [9680, 10200],
      [10280, 10820],
    ];
    const todoChecked = [t >= 9620, t >= 10220, t >= 21650];
    let doneCount = 0;
    for (let i = 0; i < 3; i++) {
      if (todoChecked[i]) doneCount++;
      const full = STORY_COPY.item3[i];
      const len = typedLength(full.length, t, todoRanges[i][0], todoRanges[i][1]);
      setTextIfChanged(todoTextRefs.current[i], cache, `td${i}`, full.slice(0, len));
      setClass(todoRowRefs.current[i], "is-visible", len > 0);
      setClass(todoRowRefs.current[i], "is-checked", todoChecked[i]);
      setClass(
        todoCaretRefs.current[i],
        "is-visible",
        t >= todoRanges[i][0] && t < todoRanges[i][1] + 80,
      );
    }
    setTextIfChanged(todoCountRef.current, cache, "tdc", `${doneCount}/3`);

    // 9. Item 4: Hambatan Kritis + Komentar Alex & Steve
    const bTitleLen = typedLength(STORY_COPY.item4.title.length, t, 12350, 13050);
    const bBodyLen = typedLength(STORY_COPY.item4.body.length, t, 13100, 14050);
    setTextIfChanged(bugTitleRef.current, cache, "b4t", STORY_COPY.item4.title.slice(0, bTitleLen));
    setTextIfChanged(bugBodyRef.current, cache, "b4b", STORY_COPY.item4.body.slice(0, bBodyLen));
    setClass(bugCaretTitleRef.current, "is-visible", t >= 12300 && t < 13080);
    setClass(bugCaretBodyRef.current, "is-visible", t >= 13080 && t < 14120);

    const bugResolved = t >= 21600;
    setTextIfChanged(bugBadgeRef.current, cache, "b4s", bugResolved ? "Teratasi" : "Kritis · H-1");
    setClass(bugBadgeRef.current, "is-resolved", bugResolved);

    const cAlexLen = typedLength(STORY_COPY.item4.commentAlex.length, t, 14200, 15150);
    setClass(commentAlexRowRef.current, "is-shown", t >= 14120);
    setTextIfChanged(
      commentAlexTextRef.current,
      cache,
      "cAlex",
      STORY_COPY.item4.commentAlex.slice(0, cAlexLen),
    );
    setClass(commentAlexCaretRef.current, "is-visible", t >= 14150 && t < 15220);

    const cSteveLen = typedLength(STORY_COPY.item4.commentSteve.length, t, 15450, 16850);
    setClass(commentSteveRowRef.current, "is-shown", t >= 15350);
    setTextIfChanged(
      commentSteveTextRef.current,
      cache,
      "cSteve",
      STORY_COPY.item4.commentSteve.slice(0, cSteveLen),
    );
    setClass(commentSteveCaretRef.current, "is-visible", t >= 15400 && t < 16950);

    // 10. Item 5: Kartu AI Agent (Agent-Core)
    const aTitleLen = typedLength(STORY_COPY.item5.title.length, t, 18500, 19250);
    const aBodyLen = typedLength(STORY_COPY.item5.body.length, t, 19350, 21450);
    setTextIfChanged(agentTitleRef.current, cache, "a5t", STORY_COPY.item5.title.slice(0, aTitleLen));
    setTextIfChanged(agentBodyRef.current, cache, "a5b", STORY_COPY.item5.body.slice(0, aBodyLen));
    setClass(agentCaretTitleRef.current, "is-visible", t >= 18450 && t < 19300);
    setClass(agentCaretBodyRef.current, "is-visible", t >= 19300 && t < 21550);

    const agentStatus = t >= 21600 ? "Selesai" : t >= 19200 ? "Dikerjakan" : "Mengklaim";
    setTextIfChanged(agentBadgeRef.current, cache, "a5s", agentStatus);
    setClass(agentBadgeRef.current, "is-done", t >= 21600);

    // 11. Item 6: Keputusan Akhir "Build Demo Siap!" + Voting 2/2
    const lTitleLen = typedLength(STORY_COPY.item6.title.length, t, 23200, 23650);
    const lBodyLen = typedLength(STORY_COPY.item6.body.length, t, 23700, 24450);
    setTextIfChanged(launchTitleRef.current, cache, "l6t", STORY_COPY.item6.title.slice(0, lTitleLen));
    setTextIfChanged(launchBodyRef.current, cache, "l6b", STORY_COPY.item6.body.slice(0, lBodyLen));
    setClass(launchCaretTitleRef.current, "is-visible", t >= 23150 && t < 23680);
    setClass(launchCaretBodyRef.current, "is-visible", t >= 23680 && t < 24500);

    const votes = t >= 24550 ? 2 : t >= 23950 ? 1 : 0;
    setTextIfChanged(voteTextRef.current, cache, "v6", `Setuju · ${votes}/2`);
    setClass(votePillRef.current, "is-approved", votes === 2);

    // 12. 5 Panah Hifa + titik port
    const hyphaRanges: [number, number][] = [
      [4800, 5450],
      [8150, 8750],
      [11150, 12050],
      [17450, 18150],
      [22350, 23000],
    ];
    for (let i = 0; i < 5; i++) {
      const p = progressBetween(t, hyphaRanges[i][0], hyphaRanges[i][1]);
      const pathEl = hyphaPathRefs.current[i];
      const arrowEl = hyphaArrowRefs.current[i];
      const isUrgentEdge = i === 2 && crisisActive;
      const edgeColor = isUrgentEdge ? "var(--sb-status-danger)" : "var(--sb-accent-sage)";

      if (pathEl) {
        pathEl.style.opacity = p > 0 ? "1" : "0";
        pathEl.style.strokeDashoffset = (1 - p).toFixed(4);
        pathEl.style.stroke = edgeColor;
      }
      if (arrowEl) {
        arrowEl.style.opacity = p >= 0.92 ? "1" : "0";
        arrowEl.style.fill = edgeColor;
      }

      // Port pangkal (2*i) & port ujung (2*i + 1)
      const srcPort = portRefs.current[i * 2];
      const dstPort = portRefs.current[i * 2 + 1];
      setClass(srcPort, "is-connected", p > 0);
      setClass(srcPort, "is-urgent-port", isUrgentEdge && p > 0);
      setClass(dstPort, "is-connected", p >= 0.9);
      setClass(dstPort, "is-urgent-port", isUrgentEdge && p >= 0.9);
    }

    // 13. 3 Kursor 60 FPS langsung via translate3d
    const cursors: Array<[HTMLDivElement | null, ReturnType<typeof sampleCursor>]> = [
      [steveCursorRef.current, sampleCursor(STEVE_TRACK, t)],
      [alexCursorRef.current, sampleCursor(ALEX_TRACK, t)],
      [agentCursorRef.current, sampleCursor(AGENT_TRACK, t)],
    ];
    for (const [el, pos] of cursors) {
      if (!el) continue;
      el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      el.style.opacity = pos.opacity.toFixed(3);
    }
  }, []);

  // Pantau ukuran viewport panggung kanan untuk menghitung kamera yang selalu bebas overflow
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        viewportSizeRef.current = { w: rect.width, h: rect.height };
        applyFrame(reduceMotion ? REDUCED_MOTION_TIME_MS : elapsedRef.current);
      }
    };
    syncSize();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyFrame, reduceMotion]);

  // Loop utama 60 FPS requestAnimationFrame
  useEffect(() => {
    if (reduceMotion) {
      elapsedRef.current = REDUCED_MOTION_TIME_MS;
      applyFrame(REDUCED_MOTION_TIME_MS);
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    applyFrame(elapsedRef.current);

    const tick = (now: number) => {
      const dt = Math.min(Math.max(now - lastTs, 0), 50);
      lastTs = now;
      if (!document.hidden) {
        elapsedRef.current = (elapsedRef.current + dt) % CYCLE_MS;
        applyFrame(elapsedRef.current);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      lastTs = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [applyFrame, reduceMotion]);

  return (
    <div className="showcase-root">
      {/* Bilah atas melayang tipis */}
      <div className="showcase-topbar" aria-hidden="true">
        <div className="showcase-topbar-pill">
          <span className="sb-status-dot" style={{ background: "var(--sb-accent-sage)" }} />
          <strong style={{ fontSize: 12, fontWeight: 600 }}>{STORY_COPY.projectName}</strong>
          <span className="showcase-topbar-sep" />
          <span ref={onlineCountRef} style={{ fontSize: 11, color: "var(--sb-text-muted)" }}>
            1 online · Siap offline
          </span>
        </div>
      </div>

      {/* Viewport kamera sinematik 60 FPS */}
      <div className="showcase-viewport" ref={viewportRef} aria-hidden="true">
        <div className="showcase-camera" ref={cameraRef}>
          {/* Latar dot-grid berada di dalam dunia agar ikut zoom & pan bersama kamera */}
          <div className="showcase-world-grid" />

          {/* Layer 5 Panah Hifa Organik */}
          <svg
            className="showcase-edges-svg"
            width={WORLD_W}
            height={WORLD_H}
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            fill="none"
          >
            {HYPHA_PATHS.map((d, idx) => (
              <g key={idx}>
                <path
                  ref={(el) => {
                    hyphaPathRefs.current[idx] = el;
                  }}
                  d={d}
                  pathLength={1}
                  stroke="var(--sb-accent-sage)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                  style={{ opacity: 0 }}
                  fill="none"
                />
              </g>
            ))}
            {/* Mata panah masing-masing hifa */}
            <polygon
              ref={(el) => {
                hyphaArrowRefs.current[0] = el;
              }}
              points="385,122 376,117.5 376,126.5"
              fill="var(--sb-accent-sage)"
              style={{ opacity: 0 }}
            />
            <polygon
              ref={(el) => {
                hyphaArrowRefs.current[1] = el;
              }}
              points="735,139 726,134.5 726,143.5"
              fill="var(--sb-accent-sage)"
              style={{ opacity: 0 }}
            />
            <polygon
              ref={(el) => {
                hyphaArrowRefs.current[2] = el;
              }}
              points="234,313 229.5,304 238.5,304"
              fill="var(--sb-status-danger)"
              style={{ opacity: 0 }}
            />
            <polygon
              ref={(el) => {
                hyphaArrowRefs.current[3] = el;
              }}
              points="451,417 442,412.5 442,421.5"
              fill="var(--sb-accent-sage)"
              style={{ opacity: 0 }}
            />
            <polygon
              ref={(el) => {
                hyphaArrowRefs.current[4] = el;
              }}
              points="797,428 788,423.5 788,432.5"
              fill="var(--sb-accent-sage)"
              style={{ opacity: 0 }}
            />
          </svg>

          {/* ITEM 1: Ide Bos (Steve) */}
          <div
            ref={(el) => {
              cardRefs.current[0] = el;
            }}
            className="showcase-card"
            style={{ left: 50, top: 50, width: 268, height: 144 }}
          >
            <div className="showcase-card-header">
              <span className="showcase-card-kind">
                <span className="sb-status-dot" style={{ background: "var(--sb-accent-sage)" }} />
                <span>Ide</span>
              </span>
              <span className="showcase-card-tag">Steve</span>
            </div>
            <div className="showcase-card-body">
              <div className="showcase-card-title">
                <span ref={noteTitleRef} />
                <span ref={noteCaretTitleRef} className="showcase-caret" />
              </div>
              <p className="showcase-card-text">
                <span ref={noteBodyRef} />
                <span ref={noteCaretBodyRef} className="showcase-caret" />
              </p>
            </div>
            <span
              ref={(el) => {
                portRefs.current[0] = el;
              }}
              className="showcase-port port-right"
              style={{ top: 68 }}
            />
          </div>

          {/* ITEM 2: Sketsa / Bentuk Arena Bos (Steve) */}
          <div
            ref={(el) => {
              cardRefs.current[1] = el;
            }}
            className="showcase-card"
            style={{ left: 386, top: 36, width: 280, height: 174 }}
          >
            <div className="showcase-card-header">
              <span className="showcase-card-kind">
                <span className="sb-status-dot" style={{ background: "#2563EB" }} />
                <span>Sketsa Arena Bos</span>
              </span>
              <span className="showcase-card-tag">Bentuk</span>
            </div>
            <div className="showcase-card-body" style={{ padding: "8px 12px 10px" }}>
              <div className="showcase-arena-canvas">
                <svg viewBox="0 0 250 118" width="100%" height="100%" fill="none">
                  {/* Batas arena oktagonal */}
                  <path
                    ref={arenaOuterRef}
                    d="M 52 10 L 198 10 L 236 38 L 236 80 L 198 108 L 52 108 L 14 80 L 14 38 Z"
                    pathLength={1}
                    stroke="var(--sb-text-primary)"
                    strokeWidth="1.6"
                    strokeDasharray="1"
                    strokeDashoffset="1"
                  />
                  {/* 4 pilar sudut arena */}
                  <g ref={arenaPillarsRef} className="showcase-svg-reveal">
                    <rect x="44" y="24" width="14" height="14" rx="3" fill="var(--sb-bg-inset)" stroke="var(--sb-border-strong)" strokeWidth="1.2" />
                    <rect x="192" y="24" width="14" height="14" rx="3" fill="var(--sb-bg-inset)" stroke="var(--sb-border-strong)" strokeWidth="1.2" />
                    <rect x="44" y="80" width="14" height="14" rx="3" fill="var(--sb-bg-inset)" stroke="var(--sb-border-strong)" strokeWidth="1.2" />
                    <rect x="192" y="80" width="14" height="14" rx="3" fill="var(--sb-bg-inset)" stroke="var(--sb-border-strong)" strokeWidth="1.2" />
                  </g>
                  {/* Inti Bos di tengah arena */}
                  <g ref={arenaBossRef} className="showcase-svg-reveal">
                    <circle cx="125" cy="59" r="18" fill="var(--sb-accent-sage-soft)" stroke="var(--sb-accent-sage)" strokeWidth="1.4" />
                    <circle cx="125" cy="59" r="5" fill="var(--sb-accent-sage)" />
                    <text x="125" y="96" textAnchor="middle" fill="var(--sb-text-muted)" fontSize="8.5" fontFamily="var(--sb-font-mono)">
                      ZONA DASH FASE 2
                    </text>
                  </g>
                  {/* Jalur dash serang 3 titik */}
                  <path
                    ref={arenaDashRef}
                    d="M 125 59 Q 88 26 52 34 M 125 59 Q 168 30 198 34 M 125 59 Q 86 90 52 86"
                    pathLength={1}
                    stroke="#2563EB"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeDasharray="1"
                    strokeDashoffset="1"
                    style={{ opacity: 0 }}
                  />
                </svg>
              </div>
            </div>
            <span
              ref={(el) => {
                portRefs.current[1] = el;
              }}
              className="showcase-port port-left"
              style={{ top: 82 }}
            />
            <span
              ref={(el) => {
                portRefs.current[2] = el;
              }}
              className="showcase-port port-right"
              style={{ top: 82 }}
            />
          </div>

          {/* ITEM 3: Daftar Kerja Demo (Alex) */}
          <div
            ref={(el) => {
              cardRefs.current[2] = el;
            }}
            className="showcase-card"
            style={{ left: 736, top: 56, width: 288, height: 166 }}
          >
            <div className="showcase-card-header">
              <span className="showcase-card-kind">
                <span className="sb-status-dot" style={{ background: "#D97706" }} />
                <span>Checklist Demo</span>
              </span>
              <span ref={todoCountRef} className="showcase-card-tag">
                0/3
              </span>
            </div>
            <div className="showcase-card-body showcase-checklist">
              {STORY_COPY.item3.map((_, idx) => (
                <div
                  key={idx}
                  ref={(el) => {
                    todoRowRefs.current[idx] = el;
                  }}
                  className="showcase-check-row"
                >
                  <span className="showcase-checkbox">
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none" className="showcase-check-svg">
                      <path
                        d="M2.5 6.2L5 8.7L9.5 3.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="showcase-check-text">
                    <span
                      ref={(el) => {
                        todoTextRefs.current[idx] = el;
                      }}
                    />
                    <span
                      ref={(el) => {
                        todoCaretRefs.current[idx] = el;
                      }}
                      className="showcase-caret"
                    />
                  </span>
                </div>
              ))}
            </div>
            <span
              ref={(el) => {
                portRefs.current[3] = el;
              }}
              className="showcase-port port-left"
              style={{ top: 79 }}
            />
            <span
              ref={(el) => {
                portRefs.current[4] = el;
              }}
              className="showcase-port port-bottom"
            />
          </div>

          {/* ITEM 4: Hambatan Kritis + Komentar Alex & Steve */}
          <div
            ref={(el) => {
              cardRefs.current[3] = el;
            }}
            className="showcase-card"
            style={{ left: 76, top: 314, width: 316, height: 224 }}
          >
            <div className="showcase-card-header">
              <span className="showcase-card-kind">
                <span className="sb-status-dot" style={{ background: "var(--sb-status-danger)" }} />
                <span>Hambatan</span>
              </span>
              <span ref={bugBadgeRef} className="showcase-urgent-badge">
                Kritis · H-1
              </span>
            </div>
            <div className="showcase-card-body">
              <div className="showcase-card-title">
                <span ref={bugTitleRef} />
                <span ref={bugCaretTitleRef} className="showcase-caret" />
              </div>
              <p className="showcase-card-text" style={{ minHeight: 32 }}>
                <span ref={bugBodyRef} />
                <span ref={bugCaretBodyRef} className="showcase-caret" />
              </p>

              {/* Utas komentar krisis manusia */}
              <div className="showcase-comments">
                <div ref={commentAlexRowRef} className="showcase-comment-item">
                  <span className="showcase-comment-author" style={{ color: "#D97706" }}>
                    Alex
                  </span>
                  <span className="showcase-comment-body">
                    <span ref={commentAlexTextRef} />
                    <span ref={commentAlexCaretRef} className="showcase-caret" />
                  </span>
                </div>
                <div ref={commentSteveRowRef} className="showcase-comment-item">
                  <span className="showcase-comment-author" style={{ color: "#2563EB" }}>
                    Steve
                  </span>
                  <span className="showcase-comment-body">
                    <span ref={commentSteveTextRef} />
                    <span ref={commentSteveCaretRef} className="showcase-caret" />
                  </span>
                </div>
              </div>
            </div>
            <span
              ref={(el) => {
                portRefs.current[5] = el;
              }}
              className="showcase-port port-top"
            />
            <span
              ref={(el) => {
                portRefs.current[6] = el;
              }}
              className="showcase-port port-right"
              style={{ top: 108 }}
            />
          </div>

          {/* ITEM 5: Kartu AI Agent (Agent-Core) */}
          <div
            ref={(el) => {
              cardRefs.current[4] = el;
            }}
            className="showcase-card"
            style={{ left: 452, top: 330, width: 294, height: 174 }}
          >
            <div className="showcase-card-header">
              <span className="showcase-card-kind">
                <span className="sb-agent-ring-dot" />
                <span>Agent-Core</span>
              </span>
              <span ref={agentBadgeRef} className="showcase-agent-badge">
                Mengklaim
              </span>
            </div>
            <div className="showcase-card-body">
              <div className="showcase-card-title">
                <span ref={agentTitleRef} />
                <span ref={agentCaretTitleRef} className="showcase-caret" />
              </div>
              <p className="showcase-card-text">
                <span ref={agentBodyRef} />
                <span ref={agentCaretBodyRef} className="showcase-caret" />
              </p>
            </div>
            <span
              ref={(el) => {
                portRefs.current[7] = el;
              }}
              className="showcase-port port-left"
              style={{ top: 83 }}
            />
            <span
              ref={(el) => {
                portRefs.current[8] = el;
              }}
              className="showcase-port port-right"
              style={{ top: 83 }}
            />
          </div>

          {/* ITEM 6: Keputusan Akhir "Build Demo Siap!" + Voting 2/2 */}
          <div
            ref={(el) => {
              cardRefs.current[5] = el;
            }}
            className="showcase-card"
            style={{ left: 798, top: 344, width: 246, height: 168 }}
          >
            <div className="showcase-card-header">
              <span className="showcase-card-kind">
                <span className="sb-status-dot" style={{ background: "var(--sb-accent-sage)" }} />
                <span>Milestone</span>
              </span>
              <span className="showcase-card-tag">Keputusan</span>
            </div>
            <div className="showcase-card-body">
              <div className="showcase-card-title">
                <span ref={launchTitleRef} />
                <span ref={launchCaretTitleRef} className="showcase-caret" />
              </div>
              <p className="showcase-card-text" style={{ minHeight: 34 }}>
                <span ref={launchBodyRef} />
                <span ref={launchCaretBodyRef} className="showcase-caret" />
              </p>
              <div ref={votePillRef} className="showcase-vote-pill">
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M2.5 6.2L5 8.7L9.5 3.5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span ref={voteTextRef}>Setuju · 0/2</span>
              </div>
            </div>
            <span
              ref={(el) => {
                portRefs.current[9] = el;
              }}
              className="showcase-port port-left"
              style={{ top: 80 }}
            />
          </div>

          {/* KURSOR 1: Steve (Cobalt) */}
          <div ref={steveCursorRef} className="showcase-cursor-60fps" style={{ opacity: 0 }}>
            <CursorArrowSvg color="#2563EB" size={18} />
            <span className="showcase-cursor-label" style={{ background: "#2563EB" }}>
              Steve
            </span>
          </div>

          {/* KURSOR 2: Alex (Amber) */}
          <div ref={alexCursorRef} className="showcase-cursor-60fps" style={{ opacity: 0 }}>
            <CursorArrowSvg color="#D97706" size={18} />
            <span className="showcase-cursor-label" style={{ background: "#D97706" }}>
              Alex
            </span>
          </div>

          {/* KURSOR 3: Agent-Core (Cincin Konsentris Sage) */}
          <div ref={agentCursorRef} className="showcase-cursor-60fps" style={{ opacity: 0 }}>
            <span className="showcase-agent-cursor-ring" />
            <span
              className="showcase-cursor-label"
              style={{ background: "var(--sb-accent-sage)", marginLeft: 4 }}
            >
              Agent-Core
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
