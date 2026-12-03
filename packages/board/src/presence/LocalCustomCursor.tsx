import { useEffect, useState } from "react";
import { buildCustomCursorCssSet } from "./cursorDataUri.js";

export interface LocalCustomCursorProps {
  color: string;
  label?: string;
  showLabel: boolean;
  reduceMotion?: boolean;
  enabled?: boolean;
}

const CSS_VARS = [
  "--sb-cursor-default",
  "--sb-cursor-text",
  "--sb-cursor-grab",
  "--sb-cursor-grabbing",
] as const;

/**
 * Mengatur Native Hardware OS Cursor via CSS custom properties (0ms latency, 0% CPU per gerakan mouse).
 * Mendukung 4 bentuk seragam berwarna pilihan pengguna: panah, ketik (I-beam), siap geser (tangan terbuka),
 * dan sedang geser (tangan menggenggam), lengkap dengan label nama dibake langsung saat berada di kanvas.
 */
export function LocalCustomCursor({
  color,
  label,
  showLabel,
  enabled = true,
}: LocalCustomCursorProps) {
  const [finePointer, setFinePointer] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return !window.matchMedia("(pointer: coarse)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setFinePointer(!mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => {
      mq.removeEventListener?.("change", update);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;

    if (!enabled || !finePointer) {
      root.classList.remove("sb-hw-cursor");
      for (const prop of CSS_VARS) {
        root.style.removeProperty(prop);
      }
      return;
    }

    const cssSet = buildCustomCursorCssSet(color, label, showLabel);
    root.style.setProperty("--sb-cursor-default", cssSet.defaultCursor);
    root.style.setProperty("--sb-cursor-text", cssSet.textCursor);
    root.style.setProperty("--sb-cursor-grab", cssSet.grabCursor);
    root.style.setProperty("--sb-cursor-grabbing", cssSet.grabbingCursor);
    root.classList.add("sb-hw-cursor");
  }, [color, label, showLabel, enabled, finePointer]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    return () => {
      root.classList.remove("sb-hw-cursor");
      for (const prop of CSS_VARS) {
        root.style.removeProperty(prop);
      }
    };
  }, []);

  return null;
}
