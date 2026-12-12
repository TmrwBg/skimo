// Recalibration from logged lifts. J13 (John, 10 Dec 2026): use SMS p.29, "start your accumulation
// phases with weights that land you in your target rep range at an RPE 7 for the first week".
// No max formula: the next block starts from the load you last rated "On target" in a set
// prescribed at RPE 7. The engine prescribes loads as a percentage of an estimated max (R1), so the
// max is set to startLoad / week-1 percentage, which makes week 1 prescribe exactly that load.
import { cite } from '../engine/rules.js';
import { exerciseInfo, ORIGINAL } from './swaps.js';

export const TAPS = {
  had_more: { label: 'Had more', sub: '2+ reps left' },
  on_target: { label: 'On target', sub: 'as prescribed' },
  grindy: { label: 'Grindy', sub: '1 harder' },
  missed: { label: 'Missed reps', sub: 'tap reps got' },
};

/**
 * Rated lifts from the logs. Each lift log looks like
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

// Week-1 percentage of the max for each lift in the current plan (engine table, R1/S4).
export function weekOnePct(plan) {
  const pct = {};
  for (const d of plan.weeks[0].days) for (const s of d.sessions) {
    const sessionPct = (s.lifts || []).find(x => x.pctE1RM)?.pctE1RM;
    for (const l of s.lifts || []) if (pct[l.lift] == null && (l.pctE1RM || sessionPct)) pct[l.lift] = (l.pctE1RM || sessionPct) / 100;
  }
  return pct;
}

/**
 * For each lift: the latest session prescribed at RPE 7 since the last recalibration.
 *  - On target: that load is the next start load.
 *  - Had more: the load was lighter than RPE 7. Proposed as is, flagged so you can add weight
 *    (SMS: "add enough weight to keep the RPE the same or raise it by one").
 *  - Grindy / missed: the load was heavier than RPE 7. Proposed as is, flagged so you can lower it.
 * Lifts without an RPE 7 rating are not proposed. Nothing changes until you confirm.
 */
export function proposeStarts(state, plan, today) {
  const since = state.lastRecalibration || '0000-00-00';
  const pct = weekOnePct(plan);
  const a = state.profile.athlete;
  const latest = {};
  for (const x of ratedLifts(state)) {
    if (x.date <= since || x.date > today || x.presc.rpe !== 7) continue;
    const ex = x.presc.exId && x.presc.exId !== ORIGINAL[x.lift] ? x.presc.exId : null;
    latest[ex ? `${x.lift}:${ex}` : x.lift] = { ...x, ex };
  }
  const result = {};
  for (const [key, x] of Object.entries(latest)) {
    const lift = x.lift;
    const feel = x.tap === 'on_target' ? 'ok' : x.tap === 'had_more' ? 'light' : 'heavy';
    const name = x.ex ? exerciseInfo(lift, x.ex, state.profile.customEx)?.name : null;
    const assisted = x.ex ? exerciseInfo(lift, x.ex, state.profile.customEx)?.assisted : !!a.assisted?.[lift];
    if (assisted) {
      if (x.assistKg == null) continue;
      const current = x.ex ? state.profile.exAssist?.[x.ex] ?? null : a.assisted[lift].assistKg;
      result[key] = { kind: 'assisted', lift, ex: x.ex, name, date: x.date, tap: x.tap, feel, currentAssist: current, startAssistKg: x.assistKg, rules: cite('J13', 'J5', 'R6', 'R7') };
      continue;
    }
    if (x.loadKg == null || !pct[lift]) continue;
    const curMax = x.ex ? state.profile.exMax?.[x.ex] ?? null : a.e1RM?.[lift] ?? null;
    const step = x.ex ? exerciseInfo(lift, x.ex, state.profile.customEx)?.inc || 2.5 : 2.5;
    result[key] = {
      kind: 'load', lift, ex: x.ex, name, date: x.date, tap: x.tap, feel, startLoad: x.loadKg, pct: pct[lift],
      current: curMax, currentStart: curMax ? Math.round(curMax * pct[lift] / step) * step : null,
      rules: cite('J13', 'R6', 'R7', 'R1', ...(x.ex ? ['J14'] : [])),
    };
  }
  return result;
}

// Max that makes week 1 prescribe `startLoad` (engine rounds loads to 2.5 kg).
export const maxForStart = (startLoad, pct) => Math.round(startLoad / pct * 10) / 10;

// Apply confirmed values; logs every change. values: { lift: { startLoad, pct } | { assistKg, reps } }
export function applyStarts(state, values, date) {
  const a = state.profile.athlete;
  const p = state.profile;
  for (const [key, v] of Object.entries(values)) {
    const [lift, ex] = key.split(':');
    const label = ex ? `${lift} (${exerciseInfo(lift, ex, p.customEx)?.name || ex})` : lift;
    if (v.assistKg != null) {
      if (ex) {
        const from = p.exAssist?.[ex] ?? null;
        p.exAssist = { ...p.exAssist, [ex]: v.assistKg };
        state.e1rmLog.push({ date, lift: label, from, to: v.assistKg, unit: 'kg assist', why: 'restart at RPE 7 load (SMS p.29)' });
      } else {
        const from = a.assisted?.[lift]?.assistKg ?? null;
        a.assisted = { ...a.assisted, [lift]: { ...a.assisted?.[lift], assistKg: v.assistKg } };
        state.e1rmLog.push({ date, lift: label, from, to: v.assistKg, unit: 'kg assist', why: 'restart at RPE 7 load (SMS p.29)' });
      }
    } else if (v.startLoad > 0 && v.pct) {
      const to = maxForStart(v.startLoad, v.pct);
      const from = ex ? p.exMax?.[ex] ?? null : a.e1RM?.[lift] ?? null;
      if (ex) p.exMax = { ...p.exMax, [ex]: to }; else a.e1RM = { ...a.e1RM, [lift]: to };
      state.e1rmLog.push({ date, lift: label, from, to, why: `restart at ${v.startLoad} kg, the RPE 7 load (SMS p.29)` });
    }
  }
  state.lastRecalibration = date;
}
