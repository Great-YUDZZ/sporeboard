import { describe, expect, it } from "vitest";
import {
  hasScrollableOverflow,
  isElementScrollable,
  isPointerOnScrollbar,
} from "../canvas/useHoverScroll.js";

function setMetrics(
  el: HTMLElement,
  metrics: {
    clientHeight?: number;
    scrollHeight?: number;
    clientWidth?: number;
    scrollWidth?: number;
    offsetWidth?: number;
    offsetHeight?: number;
  },
) {
  for (const [key, val] of Object.entries(metrics)) {
    Object.defineProperty(el, key, { value: val, configurable: true });
  }
}

describe("useHoverScroll helpers", () => {
  it("mendeteksi overflow vertikal dan horizontal pada elemen scrollable", () => {
    const el = document.createElement("div");
    el.style.overflowY = "auto";
    setMetrics(el, { clientHeight: 100, scrollHeight: 240, clientWidth: 200, scrollWidth: 200 });
    expect(isElementScrollable(el)).toBe(true);

    setMetrics(el, { clientHeight: 100, scrollHeight: 100 });
    expect(isElementScrollable(el)).toBe(false);

    const elX = document.createElement("div");
    elX.style.overflowX = "scroll";
    setMetrics(elX, { clientHeight: 100, scrollHeight: 100, clientWidth: 200, scrollWidth: 360 });
    expect(isElementScrollable(elX)).toBe(true);

    const elHidden = document.createElement("div");
    elHidden.style.overflow = "hidden";
    setMetrics(elHidden, { clientHeight: 100, scrollHeight: 240, clientWidth: 200, scrollWidth: 360 });
    expect(isElementScrollable(elHidden)).toBe(false);
  });

  it("berjalan dari target ke batas boundary tanpa keluar ke ancestor luar", () => {
    const outer = document.createElement("div");
    outer.style.overflowY = "auto";
    setMetrics(outer, { clientHeight: 100, scrollHeight: 500 });

    const boundary = document.createElement("div");
    boundary.style.overflowY = "hidden";
    setMetrics(boundary, { clientHeight: 180, scrollHeight: 180 });

    const scroller = document.createElement("div");
    scroller.style.overflowY = "auto";
    setMetrics(scroller, { clientHeight: 160, scrollHeight: 420 });

    const line = document.createElement("div");
    scroller.appendChild(line);
    boundary.appendChild(scroller);
    outer.appendChild(boundary);

    expect(hasScrollableOverflow(line, boundary)).toBe(true);

    // Saat konten pendek (tidak overflow), outer tidak boleh ikut terdeteksi.
    setMetrics(scroller, { clientHeight: 160, scrollHeight: 120 });
    expect(hasScrollableOverflow(line, boundary)).toBe(false);
  });

  it("mendeteksi klik pada area scrollbar vertikal dan horizontal", () => {
    const boundary = document.createElement("div");
    boundary.style.overflowY = "auto";
    boundary.style.overflowX = "auto";
    setMetrics(boundary, {
      clientWidth: 200,
      offsetWidth: 214,
      scrollWidth: 320,
      clientHeight: 120,
      offsetHeight: 134,
      scrollHeight: 300,
    });
    boundary.getBoundingClientRect = () =>
      ({
        left: 10,
        top: 20,
        right: 224,
        bottom: 154,
        width: 214,
        height: 134,
        x: 10,
        y: 20,
        toJSON: () => ({}),
      }) as DOMRect;

    // Di dalam area konten.
    expect(isPointerOnScrollbar({ target: boundary, clientX: 120, clientY: 80 }, boundary)).toBe(
      false,
    );
    // Di atas scrollbar vertikal (clientX >= left + clientWidth = 210).
    expect(isPointerOnScrollbar({ target: boundary, clientX: 215, clientY: 80 }, boundary)).toBe(
      true,
    );
    // Di atas scrollbar horizontal (clientY >= top + clientHeight = 140).
    expect(isPointerOnScrollbar({ target: boundary, clientX: 120, clientY: 145 }, boundary)).toBe(
      true,
    );
  });
});
