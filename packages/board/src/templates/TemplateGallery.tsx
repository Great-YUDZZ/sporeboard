import type { ReactNode } from "react";
import { BOARD_TEMPLATES } from "./boardTemplates.js";

export interface TemplateGalleryProps {
  onPick: (templateId: string) => void;
  busyTemplateId?: string | null;
  title?: string;
  description?: string;
}

// Ikon garis tipis konsisten dengan dock kanvas, bukan ilustrasi berwarna.
function templateIcon(id: string): ReactNode {
  switch (id) {
    case "adr":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="3" y="2.5" width="10" height="11" rx="1.5" />
          <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" strokeLinecap="round" />
        </svg>
      );
    case "architecture":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
          <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
          <path d="M7 4.75h2.5a1 1 0 011 1V9" strokeLinecap="round" />
        </svg>
      );
    case "api-contract":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M6 3.5H4.5a1 1 0 00-1 1V7L2 8l1.5 1v2.5a1 1 0 001 1H6M10 3.5h1.5a1 1 0 011 1V7L14 8l-1.5 1v2.5a1 1 0 01-1 1H10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "onboarding":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 4.5V8l2.2 1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M8 3v10M3 8h10" strokeLinecap="round" />
        </svg>
      );
  }
}

export function TemplateGallery({
  onPick,
  busyTemplateId = null,
  title = "Mulai papan dokumentasi",
  description = "Pilih titik awal. Semua kartu bisa diubah, dipindah, atau dihapus setelah masuk kanvas.",
}: TemplateGalleryProps) {
  return (
    <section className="sb-template-gallery" aria-label="Galeri template papan">
      <header className="sb-template-gallery-head">
        <h3 className="sb-template-gallery-title">{title}</h3>
        <p className="sb-template-gallery-desc">{description}</p>
      </header>
      <div className="sb-template-grid">
        {BOARD_TEMPLATES.map((template) => {
          const edgeCount = template.edges?.length ?? 0;
          return (
            <button
              key={template.id}
              type="button"
              className="sb-template-card"
              onClick={() => onPick(template.id)}
              disabled={busyTemplateId === template.id}
              title={template.description}
            >
              <span className="sb-template-icon">{templateIcon(template.id)}</span>
              <span className="sb-template-name">{template.name}</span>
              <span className="sb-template-desc">{template.description}</span>
              <span className="sb-template-meta">
                {template.items.length} kartu
                {edgeCount > 0 ? `, ${edgeCount} panah` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
