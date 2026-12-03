import { useEffect, useRef, useState } from "react";
import { sanitizeHexColor } from "../theme/cursorColor.js";
import { CursorBadge } from "./CursorGraphic.js";

export interface LocalCustomCursorProps {
  color: string;
  label?: string;
  showLabel: boolean;
  reduceMotion?: boolean;
  enabled?: boolean;
}

const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/**
 * Memeriksa apakah target pointer adalah area ketik teks sehingga cursor teks (I-beam)
 * bawaan OS perlu ditampilkan agar pengeditan dan seleksi teks tetap nyaman.
 */
export function isTextEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  const htmlEl = target as HTMLElement;
  if (htmlEl.isContentEditable) return true;

  if (target.closest("[contenteditable='true'], .cm-content, .cm-editor")) {
    return true;
  }

  const inputEl = target.closest("input, textarea");
  if (!inputEl) return false;
  if (inputEl.tagName === "TEXTAREA") return true;

  if (inputEl.tagName === "INPUT") {
    const type = ((inputEl as HTMLInputElement).type || "text").toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }

  return false;
}

/**
 * Overlay custom cursor lokal yang aktif di seluruh layar aplikasi/web pada perangkat pointer halus
 * (mouse/trackpad). Posisi diperbarui langsung melalui DOM transform tanpa memicu re-render React.
 */
export function LocalCustomCursor({
  color,
  label,
  showLabel,
  reduceMotion = false,
  enabled = true,
}: LocalCustomCursorProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [finePointer, setFinePointer] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return !window.matchMedia("(pointer: coarse)").matches;
  });

  const safeColor = sanitizeHexColor(color);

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
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const root = document.documentElement;
    const overlay = overlayRef.current;

    if (!enabled || !finePointer) {
      root.classList.remove("sb-custom-cursor-active");
      if (overlay) {
        overlay.classList.remove("is-visible", "is-pressed");
      }
      return;
    }

    let isVisible = false;
    let isTextHover = false;

    const setCursorHiddenOS = (hideOS: boolean) => {
      if (hideOS) {
        root.classList.add("sb-custom-cursor-active");
      } else {
        root.classList.remove("sb-custom-cursor-active");
      }
    };

    const showOverlay = () => {
      if (!overlay) return;
      if (!isVisible) {
        isVisible = true;
        overlay.classList.add("is-visible");
      }
      setCursorHiddenOS(true);
    };

    const hideOverlay = () => {
      if (!overlay) return;
      if (isVisible) {
        isVisible = false;
        overlay.classList.remove("is-visible", "is-pressed");
      }
      setCursorHiddenOS(false);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        hideOverlay();
        return;
      }

      if (overlay) {
        overlay.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      const nextTextHover = isTextEditableTarget(e.target);
      isTextHover = nextTextHover;

      if (nextTextHover) {
        if (overlay && isVisible) {
          isVisible = false;
          overlay.classList.remove("is-visible", "is-pressed");
        }
        setCursorHiddenOS(false);
      } else {
        showOverlay();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || isTextHover || !overlay) return;
      overlay.classList.add("is-pressed");
    };

    const handlePointerUp = () => {
      overlay?.classList.remove("is-pressed");
    };

    const handleMouseLeave = () => {
      hideOverlay();
    };

    const handleWindowBlur = () => {
      hideOverlay();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointercancel", handlePointerUp, { passive: true });
    root.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      root.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("blur", handleWindowBlur);
      root.classList.remove("sb-custom-cursor-active");
    };
  }, [enabled, finePointer]);

  if (!enabled || !finePointer) return null;

  return (
    <div
      ref={overlayRef}
      className={`sb-local-cursor${reduceMotion ? " is-no-motion" : ""}`}
      aria-hidden="true"
    >
      <CursorBadge color={safeColor} label={label} showLabel={showLabel} size={22} />
    </div>
  );
}
