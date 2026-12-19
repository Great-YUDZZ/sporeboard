import { useEffect } from "react";

// Pintasan saat satu titik panah aktif (baru diklik atau diseret):
// Delete/Backspace menghapus titik, Enter/Escape selesai mengedit.
// Listener memakai fase capture agar mengalahkan handler Escape kanvas.
export function useActivePointKeys(
  activePoint: number | null,
  onClear: () => void,
  onRemove: (index: number) => void,
): void {
  useEffect(() => {
    if (activePoint === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        e.stopPropagation();
        onRemove(activePoint);
        onClear();
      } else if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        onClear();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [activePoint, onClear, onRemove]);
}
