// Estimated-max recalibration from logged lifts (HA-T2: recalibrate every 5-6 weeks from RPE;
// J13: John's decision on how taps become numbers, carried over from skimo-app v2).
import { cite } from '../engine/rules.js';
import { daysBetween } from './dates.js';

export const TAPS = {
  had_more: { label: 'Had more', sub: '2+ reps left' },
  on_target: { label: 'On target', sub: 'as prescribed' },
  grindy: { label: 'Grindy', sub: '1 harder' },
  missed: { label: 'Missed reps', sub: 'tap reps got' },
};

// Reps in reserve implied by a tap, given the prescribed RPE (RPE 10 = nothing left, SMS scale).
export function tapToRir(tap, rpe) {
  const target = Math.max(0, 10 - (rpe ?? 8));
  if (tap === 'had_more') return target + 2;
  if (tap === 'on_target') return target;
  if (tap === 'grindy') return Math.max(0, target - 1);
  return 0; // missed
}

// e1RM = load x (1 + (reps + RIR) / 30), the formula skimo-app v2 used. Only valid for 3-10 reps
// and reps + RIR <= 15 (v2 guardrail).
export function estimate(loadKg, reps, rir) {
  if (!(loadKg > 0) || !(reps > 0) || reps + rir > 15) return null;
  return Math.round(loadKg * (1 + (reps + rir) / 30) * 10) / 10;
}

/**
 * Gather rated lifts from the logs. Each lift log looks like
 * { tap, repsGot, loadKg, assistKg, presc: { reps, rpe, deload, week } }.
 */
export function ratedLifts(state) {
  const out = [];
  for (const [date, day] of Object.entries(state.logs)) {
    for (const s of Object.values(day.sessions || {})) {
      for (const [lift, l] of Object.entries(s.lifts || {})) {
        if (!l.tap || !l.presc || l.presc.deload) continue;
        out.push({ date, lift, ...l });
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Proposal for new maxes: the mean of the last up to 3 rated build-week sessions per lift,
 * ignoring sessions from before a break of more than 4 weeks (P11) or before the last
 * recalibration. "Had more" alone never lowers a max. Assisted lifts re-anchor on the last
 * logged session (J5).
 */
export function proposeMaxes(state, today) {
  const a = state.profile.athlete;
  const since = state.lastRecalibration || '0000-00-00';
  const all = ratedLifts(state).filter(x => x.date > since && x.date <= today);
  const byLift = {};
  for (const x of all) (byLift[x.lift] = byLift[x.lift] || []).push(x);
  const result = {};
  for (const [lift, xs] of Object.entries(byLift)) {
    // Drop anything before the most recent gap of more than 28 days.
    let start = 0;
    for (let i = 1; i < xs.length; i++) if (daysBetween(xs[i - 1].date, xs[i].date) > 28) start = i;
    const recent = xs.slice(start).slice(-3);
    if (a.assisted?.[lift]) {
      const last = recent[recent.length - 1];
      if (last.assistKg == null) continue;
      const reps = last.tap === 'missed' ? (last.repsGot ?? last.presc.reps) : last.presc.reps;
      result[lift] = { kind: 'assisted', current: a.assisted[lift], proposed: { ...a.assisted[lift], assistKg: last.assistKg, reps }, n: 1, rules: cite('J5', 'HA-T2', 'J13') };
      continue;
    }
    const ests = recent.map(x => estimate(x.loadKg, x.tap === 'missed' ? (x.repsGot ?? 0) : x.presc.reps, tapToRir(x.tap, x.presc.rpe))).filter(v => v != null);
    if (!ests.length) continue;
    let proposed = Math.round(ests.reduce((s, v) => s + v, 0) / ests.length * 10) / 10;
    const current = a.e1RM?.[lift] ?? null;
    if (current != null && proposed < current && recent.every(x => x.tap === 'had_more')) proposed = current;
    result[lift] = { kind: 'e1rm', current, proposed, n: ests.length, rules: cite('HA-T2', 'J13') };
  }
  return result;
}

// Apply confirmed values; logs the change. values: { lift: number | { assistKg, reps } }
export function applyMaxes(state, values, date, why = 'recalibration') {
  const a = state.profile.athlete;
  for (const [lift, v] of Object.entries(values)) {
    if (v == null || (typeof v === 'number' && Number.isNaN(v))) continue;
    if (typeof v === 'object') {
      const from = a.assisted?.[lift]?.assistKg ?? null;
      a.assisted = { ...a.assisted, [lift]: { ...a.assisted?.[lift], ...v } };
      state.e1rmLog.push({ date, lift, from, to: v.assistKg, unit: 'assist kg', why });
    } else {
      const from = a.e1RM?.[lift] ?? null;
      a.e1RM = { ...a.e1RM, [lift]: v };
      state.e1rmLog.push({ date, lift, from, to: v, why });
    }
  }
  state.lastRecalibration = date;
}
