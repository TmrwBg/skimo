export const round = (x, step = 1) => Math.round(x / step) * step;
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Days between two weekdays going forward (b after a), 1..7
export const fwdGap = (a, b) => ((b - a + 7) % 7) || 7;
