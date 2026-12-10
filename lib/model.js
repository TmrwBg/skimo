// App state and the pure functions that turn it into what the screens show.
import { buildPlan, nextCycleInput } from '../engine/index.js';
import { withIds, adjustWeek, dayStatuses } from './shifts.js';
import { addDays, dateOf, cyclePos, nextMonday, todayISO } from './dates.js';

export const STATE_VERSION = 1;
export const TAGS = ['Tired', 'Poor sleep', 'Sore', 'Illness', 'Travel', 'High stress', 'Underfed', 'Altitude'];

export function defaultProfile() {
  return {
    athlete: {
      bodyweightKg: 80, aetBpm: null, ltBpm: null, age: null, liftingYears: 0.5, annualHours: null,
      currentWeeklyMinutes: 180, halfSquatBodyweight: false, meWorkoutsDone: 0, daysSinceLastMe: 0,
      maxWeeklyEnduranceMin: 540, e1RM: { squat: null, bench: null, rdl: null, row: null }, assisted: {},
    },
    availability: { trainingDays: [0, 1, 2, 3, 4], morningMin: 60, afternoonMin: 180, strengthDays: null, pairSets: 'auto' },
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
  const key = JSON.stringify(state.cycle.input);
  if (!planCache.has(key)) {
    if (planCache.size > 4) planCache.clear();
    planCache.set(key, buildPlan(state.cycle.input));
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
  return {
    week, type: w.type, start, endurance: w.endurance, strength: w.strength,
    days: (ov ? ov.days : engineDays(plan, week)).map(d => ({ ...d, date: addDays(start, d.day) })),
    notes: [...w.notes, ...(ov ? ov.notes : [])],
    statuses: dayStatuses(start, shifts),
  };
}

// Recompute the shift layout of every week touched by a shift. Past and logged days keep
// what they showed (J11).
export function reapplyShifts(state, today = todayISO()) {
  const plan = planFor(state);
  if (!plan) return;
  const shifts = new Set(Object.keys(state.shifts).filter(k => state.shifts[k]));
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
    const res = adjustWeek({ days: base, weekStart: start, shifts, frozen, trainingDays: avail.trainingDays, morningMin: avail.morningMin, afternoonMin: avail.afternoonMin });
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
