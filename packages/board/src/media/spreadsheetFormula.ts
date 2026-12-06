// Evaluator formula spreadsheet aman (tanpa eval) untuk sel yang diawali '='.
// Mendukung referensi sel (A1), rentang (A1:B5), aritmatika (+ - * /), serta
// fungsi SUM, AVERAGE/AVG, COUNT, MIN, dan MAX.

export function colIndexToLabel(colIdx: number): string {
  let n = colIdx + 1;
  let label = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

export function parseCellRef(ref: string): { row: number; col: number } | null {
  const m = /^([A-Za-z]+)([1-9][0-9]*)$/.exec(ref.trim());
  if (!m) return null;
  const letters = m[1].toUpperCase();
  const rowNum = Number(m[2]);
  if (!Number.isFinite(rowNum) || rowNum < 1) return null;
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return { row: rowNum - 1, col: col - 1 };
}

type Token =
  | { type: "number"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: string }
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "comma" }
  | { type: "colon" };

function tokenizeFormula(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === " " || ch === "\t" || ch === "\n") {
      i++;
      continue;
    }
    if ((ch >= "0" && ch <= "9") || (ch === "." && i + 1 < expr.length && expr[i + 1] >= "0" && expr[i + 1] <= "9")) {
      let numStr = "";
      while (i < expr.length && ((expr[i] >= "0" && expr[i] <= "9") || expr[i] === ".")) {
        numStr += expr[i++];
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) throw new Error("#ERR!");
      tokens.push({ type: "number", value: num });
      continue;
    }
    if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_") {
      let ident = "";
      while (
        i < expr.length &&
        ((expr[i] >= "A" && expr[i] <= "Z") ||
          (expr[i] >= "a" && expr[i] <= "z") ||
          (expr[i] >= "0" && expr[i] <= "9") ||
          expr[i] === "_")
      ) {
        ident += expr[i++];
      }
      tokens.push({ type: "ident", value: ident.toUpperCase() });
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }
    if (ch === "," || ch === ";") {
      tokens.push({ type: "comma" });
      i++;
      continue;
    }
    if (ch === ":") {
      tokens.push({ type: "colon" });
      i++;
      continue;
    }
    throw new Error("#ERR!");
  }
  return tokens;
}

function collectRangeNumbers(
  rows: string[][],
  startRef: { row: number; col: number },
  endRef: { row: number; col: number },
  visited: Set<string>,
): number[] {
  const r0 = Math.min(startRef.row, endRef.row);
  const r1 = Math.max(startRef.row, endRef.row);
  const c0 = Math.min(startRef.col, endRef.col);
  const c1 = Math.max(startRef.col, endRef.col);
  const values: number[] = [];
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const raw = rows[r]?.[c] ?? "";
      if (raw.trim() === "") continue;
      const evaluated = evaluateCellInternal(rows, r, c, visited);
      if (typeof evaluated === "string" && evaluated.startsWith("#")) {
        throw new Error(evaluated);
      }
      const num = Number(evaluated);
      if (Number.isFinite(num)) {
        values.push(num);
      }
    }
  }
  return values;
}

function evaluateFormulaTokens(
  tokens: Token[],
  rows: string[][],
  visited: Set<string>,
): number {
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const tok = peek();
      if (tok?.type === "op" && (tok.value === "+" || tok.value === "-")) {
        consume();
        const right = parseTerm();
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();
    while (true) {
      const tok = peek();
      if (tok?.type === "op" && (tok.value === "*" || tok.value === "/")) {
        consume();
        const right = parseFactor();
        if (tok.value === "/") {
          if (right === 0) throw new Error("#DIV/0!");
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseFunctionArgs(): number[] {
    const nums: number[] = [];
    if (peek()?.type === "rparen") {
      return nums;
    }
    while (true) {
      const tok0 = peek();
      const tok1 = tokens[pos + 1];
      const tok2 = tokens[pos + 2];
      if (
        tok0?.type === "ident" &&
        tok1?.type === "colon" &&
        tok2?.type === "ident"
      ) {
        consume();
        consume();
        consume();
        const startRef = parseCellRef(tok0.value);
        const endRef = parseCellRef(tok2.value);
        if (!startRef || !endRef) throw new Error("#REF!");
        nums.push(...collectRangeNumbers(rows, startRef, endRef, visited));
      } else {
        nums.push(parseExpression());
      }
      if (peek()?.type === "comma") {
        consume();
        continue;
      }
      break;
    }
    return nums;
  }

  function parseFactor(): number {
    const tok = peek();
    if (!tok) throw new Error("#ERR!");

    if (tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
      consume();
      const val = parseFactor();
      return tok.value === "-" ? -val : val;
    }

    if (tok.type === "number") {
      consume();
      return tok.value;
    }

    if (tok.type === "lparen") {
      consume();
      const val = parseExpression();
      if (peek()?.type !== "rparen") throw new Error("#ERR!");
      consume();
      return val;
    }

    if (tok.type === "ident") {
      consume();
      if (peek()?.type === "lparen") {
        consume();
        const args = parseFunctionArgs();
        if (peek()?.type !== "rparen") throw new Error("#ERR!");
        consume();
        switch (tok.value) {
          case "SUM":
            return args.reduce((acc, v) => acc + v, 0);
          case "AVERAGE":
          case "AVG":
            if (args.length === 0) throw new Error("#DIV/0!");
            return args.reduce((acc, v) => acc + v, 0) / args.length;
          case "COUNT":
            return args.length;
          case "MIN":
            return args.length === 0 ? 0 : Math.min(...args);
          case "MAX":
            return args.length === 0 ? 0 : Math.max(...args);
          default:
            throw new Error("#NAME?");
        }
      }

      const cellRef = parseCellRef(tok.value);
      if (!cellRef) throw new Error("#REF!");
      const raw = rows[cellRef.row]?.[cellRef.col] ?? "";
      if (raw.trim() === "") return 0;
      const evaluated = evaluateCellInternal(rows, cellRef.row, cellRef.col, visited);
      if (typeof evaluated === "string" && evaluated.startsWith("#")) {
        throw new Error(evaluated);
      }
      const num = Number(evaluated);
      if (!Number.isFinite(num)) throw new Error("#VALUE!");
      return num;
    }

    throw new Error("#ERR!");
  }

  const result = parseExpression();
  if (pos < tokens.length) throw new Error("#ERR!");
  return result;
}

function evaluateCellInternal(
  rows: string[][],
  rowIdx: number,
  colIdx: number,
  visited: Set<string>,
): string {
  const raw = rows[rowIdx]?.[colIdx] ?? "";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("=")) {
    return raw;
  }

  const key = `${rowIdx}:${colIdx}`;
  if (visited.has(key)) {
    return "#CYCLE!";
  }

  const nextVisited = new Set(visited);
  nextVisited.add(key);

  const expr = trimmed.slice(1).trim();
  if (!expr) return "";

  try {
    const tokens = tokenizeFormula(expr);
    const val = evaluateFormulaTokens(tokens, rows, nextVisited);
    if (!Number.isFinite(val)) return "#ERR!";
    const rounded = Math.round(val * 1e10) / 1e10;
    return String(rounded);
  } catch (err) {
    return err instanceof Error && err.message.startsWith("#") ? err.message : "#ERR!";
  }
}

export function evaluateSpreadsheetCell(
  rows: string[][],
  rowIdx: number,
  colIdx: number,
): string {
  return evaluateCellInternal(rows, rowIdx, colIdx, new Set());
}
