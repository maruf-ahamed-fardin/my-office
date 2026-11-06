import { ExcelSheetData } from './file-types';

/**
 * Parses a human-formatted spreadsheet cell value (e.g. "$125,000", "28.5%", "$1.2M", "42")
 * into a numeric float for formula evaluation.
 */
export function parseNumericCell(raw: string | number | undefined): {
  value: number;
  hasDollar: boolean;
  hasPercent: boolean;
} {
  if (typeof raw === 'number') {
    return { value: raw, hasDollar: false, hasPercent: false };
  }
  const str = String(raw ?? '').trim();
  const hasDollar = str.includes('$');
  const hasPercent = str.endsWith('%');

  let multiplier = 1;
  if (/k$/i.test(str)) multiplier = 1_000;
  else if (/m$/i.test(str)) multiplier = 1_000_000;
  else if (/b$/i.test(str)) multiplier = 1_000_000_000;

  const cleaned = str.replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return {
    value: Number.isFinite(num) ? num * multiplier : 0,
    hasDollar,
    hasPercent,
  };
}

export function formatComputedNumber(
  num: number,
  hasDollar: boolean,
  hasPercent: boolean
): string {
  if (!Number.isFinite(num)) return '#VALUE!';
  if (hasPercent) {
    return `${Number(num.toFixed(2))}%`;
  }
  if (hasDollar) {
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    const formatted = abs.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return `${sign}$${formatted}`;
  }
  return Number.isInteger(num)
    ? String(num)
    : Number(num.toFixed(2)).toLocaleString('en-US');
}

function refToIndices(ref: string): { rowIdx: number; colIdx: number } | null {
  const match = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!match) return null;
  const colLetter = match[1].toUpperCase();
  const rowNum = parseInt(match[2], 10);
  // Row 1 is column headers; Row 2 is rows[0]
  const colIdx = colLetter.charCodeAt(0) - 65;
  const rowIdx = Math.max(0, rowNum - 2);
  return { rowIdx, colIdx };
}

function expandRangeValues(
  rangeExpr: string,
  rows: (string | number)[][]
): { values: number[]; rawCells: (string | number)[]; hasDollar: boolean; hasPercent: boolean } {
  const parts = rangeExpr.split(':');
  if (parts.length !== 2) {
    const single = refToIndices(rangeExpr);
    if (!single) {
      const parsed = parseNumericCell(rangeExpr);
      return {
        values: [parsed.value],
        rawCells: [rangeExpr],
        hasDollar: parsed.hasDollar,
        hasPercent: parsed.hasPercent,
      };
    }
    const raw = rows[single.rowIdx]?.[single.colIdx] ?? 0;
    const parsed = parseNumericCell(raw);
    return {
      values: [parsed.value],
      rawCells: [raw],
      hasDollar: parsed.hasDollar,
      hasPercent: parsed.hasPercent,
    };
  }

  const start = refToIndices(parts[0]);
  const end = refToIndices(parts[1]);
  if (!start || !end) {
    return { values: [], rawCells: [], hasDollar: false, hasPercent: false };
  }

  const minR = Math.min(start.rowIdx, end.rowIdx);
  const maxR = Math.max(start.rowIdx, end.rowIdx);
  const minC = Math.min(start.colIdx, end.colIdx);
  const maxC = Math.max(start.colIdx, end.colIdx);

  const values: number[] = [];
  const rawCells: (string | number)[] = [];
  let hasDollar = false;
  let hasPercent = false;

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const cell = rows[r]?.[c];
      if (cell !== undefined && cell !== '') {
        rawCells.push(cell);
        const parsed = parseNumericCell(cell);
        values.push(parsed.value);
        if (parsed.hasDollar) hasDollar = true;
        if (parsed.hasPercent) hasPercent = true;
      }
    }
  }

  return { values, rawCells, hasDollar, hasPercent };
}

/**
 * Evaluates an Excel formula string (starting with '=') against the sheet rows.
 * Supports:
 * - =SUM(B2:B5), =AVERAGE(B2:B5), =AVG(B2:B5), =MIN(B2:B5), =MAX(B2:B5), =COUNT(B2:B5), =COUNTA(B2:B5)
 * - =B2+C2, =B2-B3, =B2*C2, =B2/C2, =(B2-B3)/B2*100
 */
export function evaluateSpreadsheetFormula(
  formula: string,
  rows: (string | number)[][]
): string {
  const trimmed = formula.trim();
  if (!trimmed.startsWith('=')) return trimmed;

  const body = trimmed.slice(1).trim();

  // Check aggregate function: FUNC(arg)
  const fnMatch = /^([A-Za-z]+)\(([^)]+)\)$/.exec(body);
  if (fnMatch) {
    const fnName = fnMatch[1].toUpperCase();
    const argStr = fnMatch[2];
    const segments = argStr.split(',').map((s) => s.trim());

    let allValues: number[] = [];
    let allRaw: (string | number)[] = [];
    let hasDollar = false;
    let hasPercent = false;

    for (const seg of segments) {
      const expanded = expandRangeValues(seg, rows);
      allValues = allValues.concat(expanded.values);
      allRaw = allRaw.concat(expanded.rawCells);
      if (expanded.hasDollar) hasDollar = true;
      if (expanded.hasPercent) hasPercent = true;
    }

    if (fnName === 'COUNTA') {
      return String(allRaw.filter((x) => String(x).trim() !== '').length);
    }
    if (fnName === 'COUNT') {
      return String(allValues.length);
    }
    if (allValues.length === 0) return '0';

    if (fnName === 'SUM') {
      const total = allValues.reduce((a, b) => a + b, 0);
      return formatComputedNumber(total, hasDollar, hasPercent);
    }
    if (fnName === 'AVERAGE' || fnName === 'AVG') {
      const avg = allValues.reduce((a, b) => a + b, 0) / allValues.length;
      return formatComputedNumber(avg, hasDollar, hasPercent);
    }
    if (fnName === 'MIN') {
      return formatComputedNumber(
        Math.min(...allValues),
        hasDollar,
        hasPercent
      );
    }
    if (fnName === 'MAX') {
      return formatComputedNumber(
        Math.max(...allValues),
        hasDollar,
        hasPercent
      );
    }
  }

  // Otherwise evaluate arithmetic expression with cell references (e.g. B2-B3 or B2*C2)
  let hasDollar = false;
  let hasPercent = false;

  const replaced = body.replace(/\b([A-Za-z]+\d+)\b/g, (ref) => {
    const idx = refToIndices(ref);
    if (!idx) return '0';
    const raw = rows[idx.rowIdx]?.[idx.colIdx] ?? 0;
    const parsed = parseNumericCell(raw);
    if (parsed.hasDollar) hasDollar = true;
    if (parsed.hasPercent) hasPercent = true;
    return String(parsed.value);
  });

  // Safe arithmetic parser for numbers and + - * / ( )
  if (!/^[0-9.+\-*/()\s]+$/.test(replaced)) {
    return trimmed;
  }

  try {
    const result = computeSafeArithmetic(replaced);
    return formatComputedNumber(result, hasDollar, hasPercent);
  } catch {
    return '#ERROR!';
  }
}

function computeSafeArithmetic(expr: string): number {
  const tokens = expr.match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
  if (!tokens) return 0;
  let pos = 0;

  function parseExpression(): number {
    let val = parseTerm();
    while (pos < tokens!.length && (tokens![pos] === '+' || tokens![pos] === '-')) {
      const op = tokens![pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (pos < tokens!.length && (tokens![pos] === '*' || tokens![pos] === '/')) {
      const op = tokens![pos++];
      const right = parseFactor();
      val = op === '*' ? val * right : right !== 0 ? val / right : 0;
    }
    return val;
  }

  function parseFactor(): number {
    if (tokens![pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (tokens![pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (tokens![pos] === '(') {
      pos++;
      const val = parseExpression();
      if (tokens![pos] === ')') pos++;
      return val;
    }
    const num = parseFloat(tokens![pos++] || '0');
    return Number.isFinite(num) ? num : 0;
  }

  return parseExpression();
}

/**
 * Recalculates all formula cells in an ExcelSheetData object so dependent cells update in real time.
 */
export function recalculateSheetFormulas(sheet: ExcelSheetData): ExcelSheetData {
  if (!sheet.formulas || Object.keys(sheet.formulas).length === 0) {
    return sheet;
  }

  const nextRows = sheet.rows.map((r) => [...r]);
  const entries = Object.entries(sheet.formulas);

  // Two passes to resolve chained formulas
  for (let pass = 0; pass < 2; pass++) {
    for (const [coord, formula] of entries) {
      if (!formula.trim().startsWith('=')) continue;
      const [rStr, cStr] = coord.split('-');
      const r = parseInt(rStr, 10);
      const c = parseInt(cStr, 10);
      if (nextRows[r] && c >= 0 && c < sheet.columns.length) {
        nextRows[r][c] = evaluateSpreadsheetFormula(formula, nextRows);
      }
    }
  }

  return {
    ...sheet,
    rows: nextRows,
  };
}

