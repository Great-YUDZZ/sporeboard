import { useState } from "react";
import type { SpreadsheetSheet } from "../media/documentPreview.js";
import { colIndexToLabel, evaluateSpreadsheetCell } from "../media/spreadsheetFormula.js";

export interface SpreadsheetEditorProps {
  sheets: SpreadsheetSheet[];
  allowMultiSheet: boolean;
  readOnly: boolean;
  onChange: (nextSheets: SpreadsheetSheet[]) => void;
}

function normalizeGrid(rows: string[][], minRows = 10, minCols = 6): { grid: string[][]; colCount: number } {
  const maxCols = Math.max(
    minCols,
    rows.reduce((acc, r) => Math.max(acc, r.length), 0),
  );
  const targetRows = Math.max(minRows, rows.length);
  const grid: string[][] = [];
  for (let r = 0; r < targetRows; r++) {
    const src = rows[r] ?? [];
    const nextRow: string[] = [];
    for (let c = 0; c < maxCols; c++) {
      nextRow.push(src[c] ?? "");
    }
    grid.push(nextRow);
  }
  return { grid, colCount: maxCols };
}

export function SpreadsheetEditor({
  sheets,
  allowMultiSheet,
  readOnly,
  onChange,
}: SpreadsheetEditorProps) {
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);

  const safeIdx = Math.min(activeSheetIdx, Math.max(0, sheets.length - 1));
  const activeSheet = sheets[safeIdx] ?? { name: "Sheet1", rows: [[""]], truncated: false };
  const { grid, colCount } = normalizeGrid(activeSheet.rows);

  const updateActiveRows = (nextRows: string[][]) => {
    const nextSheets = sheets.map((s, idx) =>
      idx === safeIdx ? { ...s, rows: nextRows } : s,
    );
    onChange(nextSheets);
  };

  const setCellValue = (rowIdx: number, colIdx: number, value: string) => {
    const nextRows = grid.map((r, rIdx) => {
      if (rIdx !== rowIdx) return [...r];
      const copy = [...r];
      copy[colIdx] = value;
      return copy;
    });
    updateActiveRows(nextRows);
  };

  const addRow = () => {
    if (readOnly) return;
    updateActiveRows([...grid, Array(colCount).fill("")]);
  };

  const removeLastRow = () => {
    if (readOnly || grid.length <= 1) return;
    updateActiveRows(grid.slice(0, -1));
  };

  const addColumn = () => {
    if (readOnly) return;
    updateActiveRows(grid.map((r) => [...r, ""]));
  };

  const removeLastColumn = () => {
    if (readOnly || colCount <= 1) return;
    updateActiveRows(grid.map((r) => r.slice(0, -1)));
  };

  const handleAddSheet = () => {
    if (readOnly || !allowMultiSheet) return;
    const nextNum = sheets.length + 1;
    const nextSheets: SpreadsheetSheet[] = [
      ...sheets,
      { name: `Sheet${nextNum}`, rows: Array.from({ length: 10 }, () => Array(6).fill("")), truncated: false },
    ];
    onChange(nextSheets);
    setActiveSheetIdx(nextSheets.length - 1);
    setSelectedCell({ row: 0, col: 0 });
    setEditingCell(null);
  };

  const handleRenameSheet = (idx: number) => {
    if (readOnly || !allowMultiSheet) return;
    const current = sheets[idx]?.name ?? `Sheet${idx + 1}`;
    const nextName = window.prompt("Nama sheet:", current);
    if (!nextName || !nextName.trim()) return;
    onChange(sheets.map((s, i) => (i === idx ? { ...s, name: nextName.trim().slice(0, 31) } : s)));
  };

  const handleDeleteSheet = (idx: number) => {
    if (readOnly || !allowMultiSheet || sheets.length <= 1) return;
    const next = sheets.filter((_, i) => i !== idx);
    onChange(next);
    setActiveSheetIdx(Math.max(0, Math.min(safeIdx, next.length - 1)));
    setSelectedCell({ row: 0, col: 0 });
    setEditingCell(null);
  };

  const activeRawValue = grid[selectedCell.row]?.[selectedCell.col] ?? "";
  const activeCellLabel = `${colIndexToLabel(selectedCell.col)}${selectedCell.row + 1}`;

  return (
    <div className="sb-sheet-editor-wrap">
      <div className="sb-doc-toolbar sb-doc-toolbar-wrap">
        <span className="sb-sheet-cell-badge">{activeCellLabel}</span>
        <input
          type="text"
          className="sb-input sb-sheet-formula-input"
          value={activeRawValue}
          disabled={readOnly}
          placeholder="Nilai sel atau formula (misal =SUM(A1:A5))"
          onChange={(e) => setCellValue(selectedCell.row, selectedCell.col, e.target.value)}
        />
        {!readOnly && (
          <div className="sb-doc-toolbar-actions">
            <button type="button" className="sb-doc-tool-btn" onClick={addRow}>
              + Baris
            </button>
            <button type="button" className="sb-doc-tool-btn" onClick={removeLastRow} disabled={grid.length <= 1}>
              - Baris
            </button>
            <button type="button" className="sb-doc-tool-btn" onClick={addColumn}>
              + Kolom
            </button>
            <button type="button" className="sb-doc-tool-btn" onClick={removeLastColumn} disabled={colCount <= 1}>
              - Kolom
            </button>
          </div>
        )}
      </div>

      <div className="sb-sheet-grid-scroll">
        <table className="sb-sheet-grid-table">
          <thead>
            <tr>
              <th className="sb-sheet-corner" />
              {Array.from({ length: colCount }, (_, cIdx) => (
                <th key={cIdx} className="sb-sheet-col-head">
                  {colIndexToLabel(cIdx)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, rIdx) => (
              <tr key={rIdx}>
                <th className="sb-sheet-row-head">{rIdx + 1}</th>
                {row.map((rawVal, cIdx) => {
                  const isSelected = selectedCell.row === rIdx && selectedCell.col === cIdx;
                  const isEditing = !readOnly && editingCell?.row === rIdx && editingCell?.col === cIdx;
                  const displayVal = isEditing
                    ? rawVal
                    : evaluateSpreadsheetCell(grid, rIdx, cIdx);
                  const isFormulaError = !isEditing && displayVal.startsWith("#");

                  return (
                    <td
                      key={cIdx}
                      className={`sb-sheet-cell ${isSelected ? "is-selected" : ""} ${isFormulaError ? "is-error" : ""}`}
                      onClick={() => {
                        setSelectedCell({ row: rIdx, col: cIdx });
                        if (!readOnly && isSelected) {
                          setEditingCell({ row: rIdx, col: cIdx });
                        } else {
                          setEditingCell(null);
                        }
                      }}
                      onDoubleClick={() => {
                        setSelectedCell({ row: rIdx, col: cIdx });
                        if (!readOnly) setEditingCell({ row: rIdx, col: cIdx });
                      }}
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          type="text"
                          className="sb-sheet-cell-input"
                          value={rawVal}
                          onChange={(e) => setCellValue(rIdx, cIdx, e.target.value)}
                          onBlur={() => setEditingCell(null)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              setEditingCell(null);
                              setSelectedCell({ row: Math.min(grid.length - 1, rIdx + 1), col: cIdx });
                            } else if (e.key === "Tab") {
                              e.preventDefault();
                              setEditingCell(null);
                              setSelectedCell({ row: rIdx, col: Math.min(colCount - 1, cIdx + 1) });
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              setEditingCell(null);
                            }
                          }}
                        />
                      ) : (
                        <span className="sb-sheet-cell-text">{displayVal}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {allowMultiSheet && (
        <div className="sb-sheet-tabs-bar">
          {sheets.map((s, idx) => (
            <div
              key={`${s.name}-${idx}`}
              className={`sb-sheet-tab-item ${idx === safeIdx ? "is-active" : ""}`}
            >
              <button
                type="button"
                className="sb-sheet-tab-btn"
                onClick={() => {
                  setActiveSheetIdx(idx);
                  setSelectedCell({ row: 0, col: 0 });
                  setEditingCell(null);
                }}
                onDoubleClick={() => handleRenameSheet(idx)}
                title="Klik dua kali untuk ganti nama sheet"
              >
                {s.name}
              </button>
              {!readOnly && sheets.length > 1 && (
                <button
                  type="button"
                  className="sb-sheet-tab-close"
                  aria-label={`Hapus ${s.name}`}
                  onClick={() => handleDeleteSheet(idx)}
                >
                  x
                </button>
              )}
            </div>
          ))}
          {!readOnly && (
            <button type="button" className="sb-doc-tool-btn" onClick={handleAddSheet}>
              + Sheet
            </button>
          )}
        </div>
      )}
    </div>
  );
}
