// Decimal input that accepts both "6,5" and "6.5" (Slovak keyboards give a comma).
// Returns null for empty input and NaN for something that is not a number.
export function parseDecimal(v) {
  if (v == null) return null;
  let s = String(v).trim().replace(/[\s ]/g, '');
  if (s === '') return null;
  // "1.234,5" or "1,234.5": the last separator is the decimal one, the other groups thousands.
  const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    const dec = lastComma > lastDot ? ',' : '.';
    s = s.split(dec === ',' ? '.' : ',').join('');
  }
  s = s.replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return parseFloat(s);
}

// Format for display with a decimal comma or point (default comma, as typed in Slovakia).
export function fmtDecimal(x, { sep = ',', max = 2 } = {}) {
  if (x == null || Number.isNaN(x)) return '';
  const r = Math.round(x * 10 ** max) / 10 ** max;
  return String(r).replace('.', sep);
}

// Vertical metres from treadmill distance and incline: km x % x 10 (geometry, not a training rule).
export const verticalFrom = (distKm, inclinePct) =>
  distKm != null && inclinePct != null && !Number.isNaN(distKm) && !Number.isNaN(inclinePct)
    ? Math.round(distKm * inclinePct * 10) : null;

// "2x8, 2x10" -> [[2, 8], [2, 10]]; '' -> null (default); invalid -> undefined
export function parseSteps(txt) {
  const t = String(txt || '').trim();
  if (!t) return null;
  const out = [];
  for (const part of t.split(/[,;]+/).map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*[x×*]\s*(\d+)$/i) || part.match(/^()(\d+)$/);
    if (!m) return undefined;
    const reps = m[1] ? +m[1] : 1, min = +m[2];
    if (reps < 1 || reps > 6 || min < 1 || min > 90) return undefined;
    out.push([reps, min]);
  }
  return out.length ? out : null;
}

