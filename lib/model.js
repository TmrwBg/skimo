// App state and the pure functions that turn it into what the screens show.
import { buildPlan, nextCycleInput } from '../engine/index.js';
import { cite } from '../engine/rules.js';
import { withIds, adjustWeek, dayStatuses, TOUR_ID } from './shifts.js';
import { addDays, dateOf, cyclePos, nextMonday, todayISO, daysBetween } from './dates.js';

export const STATE_VERSION = 1;
export const TAGS = ['Tired', 'Poor sleep', 'Sore', 'Illness', 'Travel', 'High stress', 'Underfed', 'Altitude'];

export function defaultProfile() {
  return {
    athlete: {
      bodyweightKg: 80, aetBpm: null, ltBpm: null, age: null, liftingYears: 0.5, annualHours: null,
      currentWeeklyMinutes: 180, halfSquatBodyweight: false, meWorkoutsDone: 0, daysSinceLastMe: 0,
      maxWeeklyEnduranceMin: 540, e1RM: { squat: null, bench: null, rdl: null, row: null }, assisted: {}, baseWeeksBefore: 0,
    },
    availability: { trainingDays: [0, 1, 2, 3, 4], morningMin: 60, afternoonMin: 180, strengthDays: null, pairSets: 'auto', inSeason: false },
    race: { mode: 'none', date: null },
    focuses: ['general_strength', 'aerobic_base', 'uphill_endurance'],
  };
}

export function emptyState(today = todayISO()) {
  return {
    v: STATE_VERSION,
    profile: defaultProfile(),
    cycle: null,            // { n, start, input }  input = the engine input this cycle was built from
    overrides: {},          // { [week]: { days, notes } } shift-adjusted layouts
    shifts: {},             // { 'YYYY-MM-DD': true } day a 24h shift starts
    tours: {},              // { 'YYYY-MM-DD': true } ski tour days (J15)
    logs: {},               // { date: { sessions: { [id]: {...} } } }
    days: {},               // { date: { tags: [], morningHr, note } }
    thresholds: [],         // [{ date, aet, lt }]
    e1rmLog: [],            // [{ date, lift, from, to, why }]
    history: [],            // archived cycles
    imported: null,         // history from skimo-app v2
    settings: { decimalSep: ',' },
    createdAt: today,
  };
}

const planCache = new Map();
export function planFor(state) {
  if (!state.cycle) return null;
  const input = { ...state.cycle.input, startDate: state.cycle.start };   // the race switch counts from the cycle start (J16)
  const key = JSON.stringify(input);
  if (!planCache.has(key)) {
    if (planCache.size > 4) planCache.clear();
    planCache.set(key, buildPlan(input));
  }
  return planCache.get(key);
}

export function startCycle(state, { start, n } = {}) {
  const input = JSON.parse(JSON.stringify(state.profile));
  buildPlan(input); // throws on a refused focus set before anything changes
  const prev = state.cycle?.n ?? state.imported?.cycle ?? 0; // continue the old app's numbering
  state.cycle = { n: n ?? prev + 1, start: start || nextMonday(todayISO()), input };
  state.overrides = {};
  return state;
}

// Rebuild the current cycle from the edited profile, keeping start date and logs.
export function rebuildCycle(state) {
  const input = JSON.parse(JSON.stringify(state.profile));
  buildPlan(input);
  state.cycle = { ...state.cycle, input };
  state.overrides = {};
  reapplyShifts(state);
  return state;
}

export function hasLogs(state, date) {
  const l = state.logs[date];
  return !!(l && Object.values(l.sessions || {}).some(isLogged));
}
export const isLogged = s => !!s && (s.done || s.tap || (s.sets && s.sets.some(Boolean)) ||
  Object.values(s.lifts || {}).some(l => l.sets?.some(Boolean) || l.tap) || s.min != null);

function engineDays(plan, week) { return withIds(plan.weeks[week - 1].days); }

// Days and notes to show for a week: the shift-adjusted override if there is one.
export function weekView(state, week) {
  const plan = planFor(state);
  if (!plan) return null;
  const w = plan.weeks[week - 1];
  const ov = state.overrides[week];
  const start = addDays(state.cycle.start, (week - 1) * 7);
  const shifts = new Set(Object.keys(state.shifts).filter(k => state.shifts[k]));
  const days = (ov ? ov.days : engineDays(plan, week)).map(d => ({ ...d, date: addDays(start, d.day), sessions: d.sessions.map(s => ({ ...s })) }));
  const cover = tourCoverage(state, plan, days);
  const logged = days.reduce((a, d) => a + Object.values(state.logs[d.date]?.sessions || {}).reduce((b, l) => b + (l.lifts ? 0 : (l.min || 0)), 0), 0);
  return {
    week, type: w.type, phase: w.phase, start, endurance: w.endurance, strength: w.strength, days, loggedMin: logged,
    notes: [...w.notes, ...(ov ? ov.notes : []), ...cover.notes],
    statuses: dayStatuses(start, shifts, tourSet(state)),
  };
}

export const tourSet = state => new Set(Object.keys(state.tours || {}).filter(k => state.tours[k]));

// Average uphill grade of a tour: vertical over the uphill distance you enter; downhill is ignored (J15).
export function tourGrade(log) {
  if (!log || !(log.upKm > 0) || !(log.vert > 0)) return null;
  return log.vert / (log.upKm * 1000);
}

// Q2 (UA): more than two Cs in a row, or a C and a D within one week. Notes only (J22).
export function gradeAlert(state, today = todayISO()) {
  const gs = [];
  for (const [date, l] of Object.entries(state.logs || {})) {
    if (date > today) continue;
    for (const x of Object.values(l.sessions || {})) if (x.grade) gs.push({ date, grade: x.grade });
  }
  gs.sort((a, b) => a.date.localeCompare(b.date));
  const recent = gs.filter(g => daysBetween(g.date, today) <= 7);
  if (!recent.length) return null;
  const last3 = gs.slice(-3);
  if (last3.length === 3 && last3.every(g => g.grade === 'C')) return { kind: 'cs', message: 'Your last three graded workouts were all C.' };
  const wk = gs.filter(g => daysBetween(g.date, today) < 7);
  if (wk.some(g => g.grade === 'C') && wk.some(g => g.grade === 'D' || g.grade === 'F')) return { kind: 'cd', message: 'You graded a C and a D (or F) within the last week.' };
  return null;
}
export const tourCountsAsMe = log => (log?.me != null ? !!log.me : (tourGrade(log) ?? 0) >= 0.20);  // M3, J15
const tourLogged = log => !!log && (log.min != null || log.hr != null || log.done);

// HR band of a session's zone, from the plan's zones.
export function zoneBand(zone, z) {
  if (!z || !zone) return null;
  if (zone === 'Z1-Z2') return [z.z1.lo, z.z2.hi];
  if (zone === 'Z1') return [z.z1.lo, z.z1.hi];
  if (zone === 'Z2') return [z.z2.lo, z.z2.hi];
  return null;
}

// J15: a tour in the week covers the long session (avg HR in its zone, at least as long) and the ME
// session (ticked as ME). A planned tour, not yet logged, marks them optional with what it needs.
function tourCoverage(state, plan, days) {
  const notes = [];
  const tours = days.filter(d => d.sessions.some(s => s.kind === 'tour'));
  if (!tours.length) return { notes };
  const logOf = (d, id) => state.logs[d.date]?.sessions?.[id];
  const done = (d, s) => { const l = logOf(d, s.id); return !!l && (l.done || l.min != null || (l.sets || []).some(Boolean)); };
  const tl = tours.map(d => ({ d, log: logOf(d, TOUR_ID) }));
  const name = d => d.name;
  for (const d of days) {
    for (const s of d.sessions) {
      if ((s.kind !== 'long' && s.kind !== 'me') || done(d, s)) continue;
      if (s.kind === 'long') {
        const band = zoneBand(s.zone, plan.zones);
        const ok = tl.find(t => tourLogged(t.log) && t.log.hr != null && band && t.log.hr >= band[0] && t.log.hr <= band[1] && (t.log.min || 0) >= s.minutes);
        const planned = tl.find(t => !tourLogged(t.log));
        if (ok) { s.optional = true; s.coveredBy = ok.d.date; s.cover = `Covered by your ski tour on ${name(ok.d)}.`; }
        else if (planned) { s.optional = true; s.cover = `Your tour on ${name(planned.d)} replaces this if it lasts at least ${s.minutes} min with average HR ${band ? `${band[0]}-${band[1]}` : 'in zone'} bpm.`; }
        else {
          const t = tl[0];
          notes.push({ message: `Your ski tour on ${name(t.d)} did not replace the long session: ${t.log.hr == null ? 'no average HR logged' : (t.log.min || 0) < s.minutes ? `shorter than ${s.minutes} min` : `average HR ${t.log.hr} is outside ${s.zone} (${band?.join('-')} bpm)`}.`, rules: cite('J15') });
        }
      } else {
        const ok = tl.find(t => tourLogged(t.log) && tourCountsAsMe(t.log));
        const planned = tl.find(t => !tourLogged(t.log));
        if (ok) { s.optional = true; s.coveredBy = ok.d.date; s.cover = `Done by your ski tour on ${name(ok.d)} (ticked as ME).`; }
        else if (planned) { s.optional = true; s.cover = `Your tour on ${name(planned.d)} counts as this ME session if you tick it as ME (pre-ticked at 20%+ average uphill grade).`; }
      }
    }
  }
  return { notes };
}

// Recompute the shift layout of every week touched by a shift. Past and logged days keep
// what they showed (J11).
export function reapplyShifts(state, today = todayISO()) {
  const plan = planFor(state);
  if (!plan) return;
  const shifts = new Set(Object.keys(state.shifts).filter(k => state.shifts[k]));
  const tours = tourSet(state);
  const avail = state.cycle.input.availability;
  for (let week = 1; week <= 8; week++) {
    const start = addDays(state.cycle.start, (week - 1) * 7);
    const current = state.overrides[week]?.days || engineDays(plan, week);
    const frozen = new Set();
    for (let d = 0; d < 7; d++) {
      const iso = addDays(start, d);
      if (iso < today || hasLogs(state, iso)) frozen.add(d);
    }
    // Start from the engine layout for open days, from what was shown for frozen days.
    const base = engineDays(plan, week).map(d => (frozen.has(d.day) ? current[d.day] : d));
    const res = adjustWeek({ days: base, weekStart: start, shifts, tours, frozen, trainingDays: avail.trainingDays, morningMin: avail.morningMin, afternoonMin: avail.afternoonMin });
    if (res.changed || [...frozen].some(d => current[d] !== base[d])) state.overrides[week] = { days: res.days, notes: res.notes };
    else delete state.overrides[week];
    // A week with no shift at all and nothing frozen differently goes back to the engine layout.
    if (!res.changed && !state.overrides[week]?.notes?.length && JSON.stringify(state.overrides[week]?.days) === JSON.stringify(engineDays(plan, week))) delete state.overrides[week];
  }
}

export function toggleShift(state, date, today = todayISO()) {
  if (state.shifts[date]) delete state.shifts[date]; else state.shifts[date] = true;
  reapplyShifts(state, today);
}

// Fill fields that newer versions added, so a saved state from v1.2 keeps working.
export function migrate(state) {
  state.tours = state.tours || {};
  const p = state.profile;
  p.race = p.race || { mode: 'none', date: null };
  p.availability.inSeason = !!p.availability.inSeason;
  if (p.athlete.baseWeeksBefore == null) {
    // M10: weeks of easy base already behind you: old-app cycles plus finished cycles here.
    const old = state.imported?.cycle ? (state.imported.cycle - 1) * 8 : 0;
    p.athlete.baseWeeksBefore = old + (state.history?.length || 0) * 8;
  }
  if (state.cycle && state.cycle.input.athlete.baseWeeksBefore == null) state.cycle.input.athlete.baseWeeksBefore = p.athlete.baseWeeksBefore;
  return state;
}

// Add or remove a ski tour on a day (J15). A tour with logged data can't be removed.
export function toggleTour(state, date, today = todayISO()) {
  state.tours = state.tours || {};
  if (state.tours[date]) {
    const l = state.logs[date]?.sessions?.[TOUR_ID];
    if (l && (l.min != null || l.hr != null || l.dist != null || l.vert != null || l.done)) return false;
    delete state.tours[date];
  } else state.tours[date] = true;
  reapplyShifts(state, today);
  return true;
}

// J18: prompt to recheck AeT/LT when the last test is more than 60 days old.
export function retestDue(state, today = todayISO()) {
  const dates = (state.thresholds || []).map(t => t.date).filter(Boolean).sort();
  const last = dates[dates.length - 1] || null;
  if (state.settings?.retestSnoozeUntil && today < state.settings.retestSnoozeUntil) return null;
  const age = last ? daysBetween(last, today) : null;
  if (last && age <= 60) return null;
  return { last, age };
}

export function currentPos(state, today = todayISO()) {
  if (!state.cycle) return null;
  const p = cyclePos(state.cycle.start, today);
  if (p) return p;
  return today < state.cycle.start ? { week: 1, day: 0, before: true } : { week: 8, day: 6, after: true };
}

// Session log helpers
export function sessionLog(state, date, id) {
  state.logs[date] = state.logs[date] || { sessions: {} };
  state.logs[date].sessions[id] = state.logs[date].sessions[id] || {};
  return state.logs[date].sessions[id];
}
export function dayInfo(state, date) {
  state.days[date] = state.days[date] || { tags: [] };
  return state.days[date];
}

export function finishCycle(state, { e1RM, aetBpm, ltBpm, weeksOff = 0, start } = {}) {
  const plan = planFor(state);
  const { input } = nextCycleInput(plan, { e1RM, aetBpm, ltBpm, weeksOff });
  state.history.push({ n: state.cycle.n, start: state.cycle.start, input: state.cycle.input, overrides: state.overrides, finishedAt: todayISO() });
  state.profile = JSON.parse(JSON.stringify(input));
  const end = addDays(state.cycle.start, 56 + weeksOff * 7);
  state.cycle = { n: state.cycle.n + 1, start: start || nextMonday(end), input };
  state.overrides = {};
  reapplyShifts(state);
  return state;
}

export { dateOf };

// Restart from week N: move the cycle start so week N begins on `monday`. Logs keep their dates.
export function restartFromWeek(state, week, monday, today = todayISO()) {
  state.cycle = { ...state.cycle, start: addDays(monday, -(week - 1) * 7) };
  state.overrides = {};
  reapplyShifts(state, today);
  return state;
}
