import { useState } from "react";
import type { ShapeKind } from "@sporeboard/shared";
import { useHoverScrollRef } from "./useHoverScroll.js";
import { shapeViewBox, SHAPE_CATALOG, SHAPE_CATEGORIES } from "../items/shapeCatalog.js";

export interface ShapeLibraryPanelProps {
  onAddShape: (kind: ShapeKind, label: string) => void;
  onClose: () => void;
}

// Panel perpustakaan bentuk untuk Mode Flow. Kategori bisa dilipat dan klik
// bentuk menambahkannya ke kanvas, sehingga dock bawah tetap ringkas.
export function ShapeLibraryPanel({ onAddShape, onClose }: ShapeLibraryPanelProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const bodyScrollRef = useHoverScrollRef();

  const toggleCategory = (category: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  return (
    <aside className="sb-shape-library" aria-label="Perpustakaan bentuk">
      <header className="sb-shape-library-head">
        <span className="sb-shape-library-title">Bentuk</span>
        <button
          type="button"
          className="sb-icon-btn"
          aria-label="Tutup perpustakaan bentuk"
          title="Tutup perpustakaan bentuk"
          onClick={onClose}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div ref={bodyScrollRef} className="sb-shape-library-body">
        {SHAPE_CATEGORIES.map((category) => {
          const isCollapsed = collapsed.has(category);
          const shapes = SHAPE_CATALOG.filter((entry) => entry.category === category);
          return (
            <section key={category} className="sb-shape-library-section">
              <button
                type="button"
                className="sb-shape-library-cat"
                aria-expanded={!isCollapsed}
                onClick={() => toggleCategory(category)}
              >
                <span>{category}</span>
                <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d={isCollapsed ? "M5 3l5 5-5 5" : "M3 5l5 5 5-5"} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {!isCollapsed && (
                <div className="sb-shape-library-grid">
                  {shapes.map((definition) => (
                    <button
                      key={definition.kind}
                      type="button"
                      className="sb-shape-library-item"
                      title={definition.label}
                      aria-label={definition.label}
                      onClick={() => onAddShape(definition.kind, definition.label)}
                    >
                      <svg
                        viewBox={`0 0 ${shapeViewBox(definition).width} ${shapeViewBox(definition).height}`}
                        width="42"
                        height="25"
                        aria-hidden="true"
                      >
                        {definition.render("currentColor")}
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
