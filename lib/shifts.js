// 24h shift handling (rules J8-J11, John's decisions carried over from skimo-app v2) and ski tours (J15).
// Takes one engine week layout and rearranges it around marked shifts and tours. Pure function.
import { cite } from '../engine/rules.js';
import { addDays } from './dates.js';
import { DAY_NAMES } from '../engine/util.js';

const HARD = new Set(['me', 'z3', 'z4', 'hill_sprints']);
const PRIORITY = s => (s.kind === 'strength' ? (s.key === 'A' ? 0 : 1) : HARD.has(s.kind) ? 2 : s.kind === 'long' ? 3 : 4);
export const TOUR_ID = 'TOUR';
export const tourSession = () => ({ id: TOUR_ID, kind: 'tour', minutes: 0, slot: 'morning', title: 'Ski tour', rules: cite('J15') });

// Stable ids so logs follow a session when it moves to another day.
export function withIds(days) {
  return days.map(d => ({
    ...d,
    sessions: d.sessions.map((s, i) => ({
      ...s,
      id: s.id || (s.kind === 'strength' ? `S${s.key}` : s.kind === 'easy' ? `E${d.day}${(s.slot || 'x')[0]}${i}` : s.kind.toUpperCase()),
    })),
  }));
}

// Status of each day of the week: 'shift' | 'after' | 'before' | 'tour' | 'afterTour' | null.
// Shifts come first (most restrictive wins, J9); tours fill the days shifts leave free (J15).
export function dayStatuses(weekStart, shifts, tours = new Set()) {
  return DAY_NAMES.map((_, d) => {
    const iso = addDays(weekStart, d);
    if (shifts.has(addDays(iso, -1))) return 'after';
    if (shifts.has(iso)) return 'shift';
    if (tours.has(iso)) return 'tour';
    if (shifts.has(addDays(iso, 1))) return 'before';
    if (tours.has(addDays(iso, -1))) return 'afterTour';
    return null;
  });
}

const allowed = (status, s) => {
  if (s.optional && s.kind === 'walk') return true;
  if (s.kind === 'tour') return true;
  if (status === 'tour') return false;                                          // J15: the tour is the day
  if (status === 'afterTour') return !(HARD.has(s.kind) || s.kind === 'long' || (s.kind === 'strength' && s.heavyLower)); // J15
  if (status === 'after') return false;                                       // J9
  if (status === 'shift') return s.kind === 'strength';                        // J8
  if (status === 'before') return s.kind === 'strength' || s.kind === 'easy';  // J10
  return true;
};

const gap = (d, others) => (others.length ? Math.min(...others.map(o => Math.abs(o - d))) : 7);

/**
 * days: engine week layout (with ids). frozen: Set of day indexes that must not change
 * (past or already logged). Returns { days, notes, statuses, changed }.
 */
export function adjustWeek({ days, weekStart, shifts, tours = new Set(), frozen = new Set(), trainingDays, morningMin = 60, afternoonMin = 180 }) {
  const statuses = dayStatuses(weekStart, shifts, tours);
  const tourDays = DAY_NAMES.map((_, d) => d).filter(d => tours.has(addDays(weekStart, d)));
  const hasTourSessions = days.some(d => d.sessions.some(s => s.kind === 'tour'));
  if (!statuses.some(Boolean) && !tourDays.length && !hasTourSessions) return { days, notes: [], statuses, changed: false };
  const out = days.map(d => ({ ...d, sessions: d.sessions.filter(s => s.kind !== 'tour' || tourDays.includes(d.day)).map(s => ({ ...s })) }));
  const notes = [];
  const pool = [];

  // J15: a heavy-leg lift the day after a tour first trades days with an upper-body lift of the same week.
  for (const d of out) {
    if (frozen.has(d.day) || statuses[d.day] !== 'afterTour') continue;
    const heavy = d.sessions.find(s => s.kind === 'strength' && s.heavyLower);
    if (!heavy) continue;
    const other = out.find(o => o.day !== d.day && !frozen.has(o.day) && [null, 'before'].includes(statuses[o.day]) && o.sessions.some(s => s.kind === 'strength' && !s.heavyLower));
    if (!other) continue;
    const light = other.sessions.find(s => s.kind === 'strength' && !s.heavyLower);
    d.sessions[d.sessions.indexOf(heavy)] = { ...light, slot: heavy.slot };
    other.sessions[other.sessions.indexOf(light)] = { ...heavy, slot: light.slot };
    notes.push({ message: `${heavy.title} and ${light.title} swapped days: no heavy legs the day after a ski tour.`, rules: cite('J15', 'J17') });
  }

  // 1. Pull out everything a shift makes impossible on its day.
  for (const d of out) {
    if (frozen.has(d.day)) continue;
    const st = statuses[d.day];
    const keep = [];
    for (const s of d.sessions) {
      if (allowed(st, s)) keep.push(st === 'shift' ? { ...s, slot: 'morning' } : s);
      else pool.push({ ...s, from: d.day });
    }
    d.sessions = keep;
  }
  // A shift day keeps only one strength session (J8).
  for (const d of out) {
    if (frozen.has(d.day) || statuses[d.day] !== 'shift') continue;
    const lifts = d.sessions.filter(s => s.kind === 'strength');
    for (const extra of lifts.slice(1)) { pool.push({ ...extra, from: d.day }); d.sessions.splice(d.sessions.indexOf(extra), 1); }
  }
  if (!pool.length) return finish();

  const open = d => !frozen.has(d) && trainingDays.includes(d);
  const used = d => out[d].sessions.reduce((a, s) => a + (s.minutes || 0), 0);
  const cap = d => (statuses[d] === 'shift' ? morningMin : morningMin + afternoonMin);
  const strengthDays = () => out.filter(d => d.sessions.some(s => s.kind === 'strength')).map(d => d.day);
  const hardDays = () => out.filter(d => d.sessions.some(s => HARD.has(s.kind))).map(d => d.day);
  const why = st => (st === 'tour' ? 'ski tour' : st === 'afterTour' ? 'day after a ski tour' : '24h shift');
  const moved = (s, to) => notes.push({ message: `${s.title} moved from ${DAY_NAMES[s.from]} to ${DAY_NAMES[to]} (${why(statuses[s.from])}).`, rules: cite('J11', ...ruleFor(statuses[s.from])) });
  const dropped = (s, why) => notes.push({ message: `${s.title} dropped this week: ${why}`, rules: cite('J11', ...ruleFor(statuses[s.from])) });
  const place = (s, d) => { const { from, ...clean } = s; out[d].sessions.push(clean); moved(s, d); };

  pool.sort((a, b) => PRIORITY(a) - PRIORITY(b));
  let easyMinutes = 0;
  const easyCap = Math.max(30, ...days.flatMap(d => d.sessions).filter(s => s.kind === 'easy').map(s => s.minutes || 0));

  for (const s of pool) {
    if (s.kind === 'strength') {
      const others = strengthDays();
      const cands = [0, 1, 2, 3, 4, 5, 6].filter(d => open(d) && allowed(statuses[d], s) && !others.includes(d) && gap(d, others) >= 2);
      if (!cands.length) { dropped(s, 'no free day at least 48 h from the other lift.'); continue; }
      // Widest spacing first (J1), then the day closest to where it was.
      cands.sort((a, b) => gap(b, others) - gap(a, others) || Math.abs(a - s.from) - Math.abs(b - s.from));
      const to = cands[0];
      place({ ...s, slot: 'morning' }, to);
    } else if (HARD.has(s.kind)) {
      const others = hardDays();
      const cands = [0, 1, 2, 3, 4, 5, 6].filter(d => open(d) && statuses[d] == null && !others.includes(d) && gap(d, others) >= 3);
      if (!cands.length) { dropped(s, 'no day at least 72 h from the other hard sessions and clear of the shift.'); continue; }
      const sd = strengthDays();
      // Prefer a heavy-leg day (C9), then the day nearest the original.
      cands.sort((a, b) => (sd.includes(b) - sd.includes(a)) || Math.abs(a - s.from) - Math.abs(b - s.from));
      place({ ...s, slot: sd.includes(cands[0]) ? 'afternoon' : s.slot, rules: [...(s.rules || []), ...cite('C9')] }, cands[0]);
    } else if (s.kind === 'long') {
      const busy = [...hardDays(), ...strengthDays()];
      const cands = [0, 1, 2, 3, 4, 5, 6].filter(d => open(d) && statuses[d] == null && !hardDays().includes(d) && cap(d) - used(d) >= s.minutes);
      if (!cands.length) { dropped(s, 'no full day left clear of the shift.'); continue; }
      cands.sort((a, b) => (busy.includes(a) - busy.includes(b)) || gap(b, busy) - gap(a, busy));
      place({ ...s, slot: out[cands[0]].sessions.length ? 'afternoon' : 'morning' }, cands[0]);
    } else {
      easyMinutes += s.minutes || 0;
      if (s.addOn) notes.push({ message: `${s.addOn.title.split(' ')[0]} dropped this week with the easy session it was part of.`, rules: cite('J11') });
    }
  }

  // Displaced easy minutes: optional sessions, none longer than the week's usual easy session (J11).
  if (easyMinutes > 0) {
    let left = easyMinutes;
    const cands = [0, 1, 2, 3, 4, 5, 6].filter(d => open(d) && (statuses[d] == null || statuses[d] === 'before' || statuses[d] === 'afterTour'))
      .sort((a, b) => used(a) - used(b));
    for (const d of cands) {
      if (left < 20) break;
      const room = Math.min(easyCap, cap(d) - used(d));
      if (room < 20) continue;
      const minutes = Math.min(room, left);
      const rounded = Math.max(20, Math.round(minutes / 5) * 5);
      out[d].sessions.push({
        id: `O${d}`, kind: 'easy', optional: true, footBorne: true, minutes: rounded, zone: 'Z1-Z2',
        title: `Optional easy ${rounded} min`, slot: out[d].sessions.length ? 'afternoon' : 'morning',
        rules: cite('J11', 'E1', 'E2'),
      });
      left -= rounded;
    }
    notes.push({
      message: `${easyMinutes} easy min displaced by the ${tourDays.length && !shifts.size ? 'tour' : 'shift'}${left < easyMinutes ? `; ${easyMinutes - Math.max(0, left)} offered as optional sessions` : ''}${left >= 20 ? `; ${left} min left out (no room)` : ''}. Skipping them makes this a lighter week.`,
      rules: cite('J11'),
    });
  }
  return finish();

  function finish() {
    // The tour itself (J15), also on past or logged days.
    for (const d of tourDays) if (!out[d].sessions.some(s => s.kind === 'tour')) out[d].sessions.unshift(tourSession());
    // Recovery walk on each day after a shift (J9).
    for (const d of out) {
      if (statuses[d.day] === 'after' && !frozen.has(d.day) && !d.sessions.some(s => s.kind === 'walk')) {
        d.sessions.push({ id: 'WALK', kind: 'walk', optional: true, minutes: 25, zone: 'Recovery', title: 'Optional recovery walk 20-30 min', slot: 'morning', rules: cite('J9') });
      }
    }
    for (const d of out) d.sessions.sort((a, b) => (a.slot === 'afternoon') - (b.slot === 'afternoon'));
    return { days: out, notes, statuses, changed: true };
  }
}

function ruleFor(status) {
  return status === 'shift' ? ['J8'] : status === 'after' ? ['J9'] : status === 'before' ? ['J10'] : status === 'tour' || status === 'afterTour' ? ['J15'] : [];
}
