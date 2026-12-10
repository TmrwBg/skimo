// Dates are local calendar days as 'YYYY-MM-DD' strings; arithmetic is done in UTC to dodge DST.
const toUTC = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromUTC = ms => new Date(ms).toISOString().slice(0, 10);
export const addDays = (iso, n) => fromUTC(toUTC(iso) + n * 86400000);
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);
export const weekdayOf = iso => (new Date(toUTC(iso)).getUTCDay() + 6) % 7; // 0 = Monday
export const mondayOf = iso => addDays(iso, -weekdayOf(iso));
export function todayISO(now = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
export const nextMonday = iso => (weekdayOf(iso) === 0 ? iso : addDays(mondayOf(iso), 7));
// Week 1..8 and day 0..6 of a date inside a cycle starting on `start` (a Monday); null outside.
export function cyclePos(start, iso) {
  const n = daysBetween(start, iso);
  if (n < 0 || n >= 56) return null;
  return { week: Math.floor(n / 7) + 1, day: n % 7 };
}
export const dateOf = (start, week, day) => addDays(start, (week - 1) * 7 + day);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDate = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
