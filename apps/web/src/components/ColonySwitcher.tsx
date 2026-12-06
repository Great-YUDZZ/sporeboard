import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatServerHostLabel } from "../lib/inviteParser.js";
import type { StoredSession } from "../lib/storage.js";

export interface ColonySwitcherProps {
  activeSession: StoredSession;
  savedColonies: StoredSession[];
  reduceMotion: boolean;
  onSelectColony: (colonyId: string) => void;
  onAddColony: () => void;
  onOpenSettings: () => void;
}

function colonyOriginLabel(item: StoredSession): string {
  if (item.isLocalDevice) return "Perangkat";
  if (item.isLocalSidecar) return "Lokal";
  return formatServerHostLabel(item.serverUrl);
}

export function ColonySwitcher({
  activeSession,
  savedColonies,
  reduceMotion,
  onSelectColony,
  onAddColony,
  onOpenSettings,
}: ColonySwitcherProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const roleText = activeSession.role === "owner" ? "Pemilik" : "Anggota";

  return (
    <div className="colony-switcher" ref={rootRef}>
      <button
        type="button"
        className="colony-switcher-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        title="Pindah koloni tersimpan"
      >
        <div className="colony-switcher-trigger-text">
          <span className="colony-switcher-name">{activeSession.colonyName}</span>
          <span className="colony-switcher-meta">
            {activeSession.username} ({roleText})
          </span>
        </div>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`colony-switcher-chevron ${open ? "open" : ""}`}
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            className="colony-switcher-popover"
            initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
          >
            <div className="colony-switcher-section-label">
              Koloni tersimpan ({savedColonies.length})
            </div>

            <div className="colony-switcher-list">
              {savedColonies.map((item) => {
                const isActive = item.colonyId === activeSession.colonyId;
                return (
                  <button
                    key={item.colonyId}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    className={`colony-switcher-item ${isActive ? "active" : ""}`}
                    onClick={() => {
                      setOpen(false);
                      if (!isActive) {
                        onSelectColony(item.colonyId);
                      }
                    }}
                  >
                    <div className="colony-switcher-item-main">
                      <span className="colony-switcher-item-name">{item.colonyName}</span>
                      <span className="colony-switcher-item-sub">
                        {item.username} · {colonyOriginLabel(item)}
                      </span>
                    </div>
                    <div className="colony-switcher-item-right">
                      <span className={`colony-role-badge ${item.role === "owner" ? "owner" : ""}`}>
                        {item.role === "owner" ? "Pemilik" : "Anggota"}
                      </span>
                      {isActive && <span className="colony-active-dot" aria-hidden="true" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="colony-switcher-divider" />

            <div className="colony-switcher-actions">
              <button
                type="button"
                role="menuitem"
                className="colony-switcher-action-btn"
                onClick={() => {
                  setOpen(false);
                  onAddColony();
                }}
              >
                Gabung / Buat koloni
              </button>
              <button
                type="button"
                role="menuitem"
                className="colony-switcher-action-btn muted"
                onClick={() => {
                  setOpen(false);
                  onOpenSettings();
                }}
              >
                Kelola sesi di Pengaturan
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
