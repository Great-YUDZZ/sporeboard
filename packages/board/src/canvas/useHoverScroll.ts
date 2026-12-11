import { useCallback, useRef } from "react";

const SCROLLABLE_OVERFLOW_VALUES = new Set(["auto", "scroll", "overlay"]);

export function isElementScrollable(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  const overflowY = style.overflowY || style.overflow;
  const overflowX = style.overflowX || style.overflow;
  const canScrollY =
    SCROLLABLE_OVERFLOW_VALUES.has(overflowY) &&
    el.scrollHeight > el.clientHeight + 1;
  const canScrollX =
    SCROLLABLE_OVERFLOW_VALUES.has(overflowX) &&
    el.scrollWidth > el.clientWidth + 1;
  return canScrollY || canScrollX;
}

// Periksa apakah target event atau salah satu ancestor di dalam batas item
// memiliki konten yang meluap dan bisa di-scroll.
export function hasScrollableOverflow(
  target: EventTarget | null,
  boundary: HTMLElement,
): boolean {
  let current: HTMLElement | null =
    target instanceof HTMLElement
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;

  while (current) {
    if (isElementScrollable(current)) {
      return true;
    }
    if (current === boundary) {
      break;
    }
    current = current.parentElement;
  }

  return false;
}

// Deteksi klik pada batang scrollbar agar seret scrollbar tidak ikut menyeret kartu kanvas.
export function isPointerOnScrollbar(
  event: Pick<MouseEvent, "target" | "clientX" | "clientY">,
  boundary: HTMLElement,
): boolean {
  let current: HTMLElement | null =
    event.target instanceof HTMLElement
      ? event.target
      : event.target instanceof Node
        ? event.target.parentElement
        : null;

  while (current) {
    if (isElementScrollable(current)) {
      const rect = current.getBoundingClientRect();
      const hasVerticalBar =
        current.scrollHeight > current.clientHeight + 1 &&
        current.offsetWidth > current.clientWidth;
      const hasHorizontalBar =
        current.scrollWidth > current.clientWidth + 1 &&
        current.offsetHeight > current.clientHeight;

      if (hasVerticalBar && event.clientX >= rect.left + current.clientWidth) {
        return true;
      }
      if (hasHorizontalBar && event.clientY >= rect.top + current.clientHeight) {
        return true;
      }
    }
    if (current === boundary) {
      break;
    }
    current = current.parentElement;
  }

  return false;
}

// Pasang listener wheel & scrollbar native pada body item agar scroll langsung bekerja
// saat kursor berada di atas item tanpa perlu double klik.
// Bila item tidak punya overflow atau user memakai Ctrl/Cmd + Wheel (pinch zoom),
// event tetap diteruskan ke React Flow untuk zoom kanvas.
export function useHoverScrollRef<T extends HTMLElement = HTMLDivElement>() {
  const cleanupRef = useRef<(() => void) | null>(null);

  return useCallback((node: T | null) => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    if (!node) return;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      if (hasScrollableOverflow(event.target, node)) {
        event.stopPropagation();
      }
    };

    const onPointerOrMouseDown = (event: PointerEvent | MouseEvent) => {
      if (isPointerOnScrollbar(event, node)) {
        event.stopPropagation();
      }
    };

    node.addEventListener("wheel", onWheel, { passive: true });
    node.addEventListener("pointerdown", onPointerOrMouseDown);
    node.addEventListener("mousedown", onPointerOrMouseDown);

    cleanupRef.current = () => {
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("pointerdown", onPointerOrMouseDown);
      node.removeEventListener("mousedown", onPointerOrMouseDown);
    };
  }, []);
}
