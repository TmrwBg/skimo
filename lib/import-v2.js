// Import a backup from skimo-app v2 ({ app: 'skimo', v: 2, log: {...} }).
// Carries over: maxes, AeT, weekly minutes, training days, focuses, shifts, thresholds, and the
// old cycles' sessions, tags and notes as read-only history. The new engine then plans the next cycle.
import { addDays } from './dates.js';

const FOCUS_MAP = {
  general_strength: 'general_strength', max_strength: 'max_strength', aerobic_base: 'aerobic_base',
  uphill_me: 'uphill_endurance', long_aerobic: 'endurance', peak_aerobic: 'peak_aerobic',
  general_ht: 'general_hypertrophy', upper_ht: 'upper_hypertrophy', lower_ht: 'lower_hypertrophy',
  maintenance: 'maintenance',
};

export const isV2Backup = o => !!(o && o.app === 'skimo' && o.log && o.log.athlete);

export function importV2(state, backup) {
  const L = backup.log;
  const a = L.athlete;
  const p = state.profile;
  const kept = [];

  p.athlete.bodyweightKg = a.bodyweightKg ?? p.athlete.bodyweightKg;
  const e = a.e1RM || {};
  p.athlete.e1RM = {
    squat: e.squat ?? null, bench: e.bench ?? null, rdl: e.rdl ?? null,
    row: e.row ?? e.cablerow ?? null,   // v2 trained the row on a cable
  };
  // v2 trained the row on a cable: keep that as a standing swap with its own max (J14).
  if (e.row == null && e.cablerow != null) {
    p.swaps = { ...p.swaps, row: 'cable_row' };
    p.exMax = { ...p.exMax, cable_row: e.cablerow };
    kept.push('cable row (as a swap for barbell row)');
  }
  kept.push('estimated maxes');
  // Assisted pull-up: v2 stored total weight moved; the assistance is bodyweight minus the load lifted.
  const lastPull = [...(L.e1rmLog || [])].reverse().find(x => x.ex === 'pullup' && x.load != null);
  if (lastPull && a.bodyweightKg) {
    p.athlete.assisted = { pullup: { assistKg: Math.round((a.bodyweightKg - lastPull.load) / 2.5) * 2.5, reps: lastPull.reps || 5, sets: 3 } };
    kept.push('pull-up assistance');
  }
  if (a.aerobic) {
    if (a.aerobic.aetBpm) p.athlete.aetBpm = a.aerobic.aetBpm;
    if (a.aerobic.antBpm) p.athlete.ltBpm = a.aerobic.antBpm;
    if (a.aerobic.currentWeeklyMinutes) p.athlete.currentWeeklyMinutes = a.aerobic.currentWeeklyMinutes;
    kept.push('AeT and weekly minutes');
  }
  // M10: easy base weeks already done in the old app (finished cycles plus the current one's weeks).
  if (a.cycle) { p.athlete.baseWeeksBefore = (a.cycle - 1) * 8 + Math.max(0, (L.pos?.w || 1) - 1); kept.push('base weeks done'); }
  if (Array.isArray(a.trainingDays) && a.trainingDays.length) p.availability.trainingDays = [...a.trainingDays].sort();
  const focuses = (a.focus || []).map(f => FOCUS_MAP[f]).filter(Boolean);
  if (focuses.length) p.focuses = [...new Set(focuses)].slice(0, 3);

  for (const [d, on] of Object.entries(L.shifts || {})) if (on) state.shifts[d] = true;
  for (const t of L.thresholds || []) {
    if (!state.thresholds.some(x => x.date === t.date)) state.thresholds.push({ date: t.date, aet: t.aet ?? null, lt: t.ant ?? null });
  }

  // History: each old cycle's dated sessions, tags and notes.
  const cycles = [...(L.history || []), { cycle: a.cycle, current: true, dates: L.dates, cardio: L.cardio, tags: L.tags, note: L.note, morningHr: L.morningHr, me: L.me }];
  const entries = [];
  for (const c of cycles) {
    const dates = c.dates || {};
    const start = c.current ? a.cycleStart : null;
    const dateFor = wd => dates[wd] || (start ? addDays(start, (Number(wd.split('-')[0]) - 1) * 7 + Number(wd.split('-')[1])) : null);
    for (const [k, v] of Object.entries(c.cardio || {})) {
      const wd = k.split('-').slice(0, 2).join('-');
      entries.push({ date: dateFor(wd), cycle: c.cycle, kind: 'endurance', min: v.min ?? null, dist: v.dist ?? null, inc: v.inc ?? null, vert: v.dv ?? v.vert ?? null, hr: v.hr ?? null });
    }
    for (const [k, v] of Object.entries(c.me || {})) {
      const wd = k.split('-').slice(0, 2).join('-');
      entries.push({ date: dateFor(wd), cycle: c.cycle, kind: 'me', ...v });
    }
    for (const [wd, tags] of Object.entries(c.tags || {})) {
      const date = dateFor(wd);
      if (!date) continue;
      const di = state.days[date] = state.days[date] || { tags: [] };
      for (const t of tags) {
        if (t === '24h shift') state.shifts[date] = true;
        else if (!di.tags.includes(t)) di.tags.push(t);
      }
    }
    for (const [wd, note] of Object.entries(c.note || {})) {
      const date = dateFor(wd);
      if (!date || !note) continue;
      const di = state.days[date] = state.days[date] || { tags: [] };
      di.note = di.note ? `${di.note}\n${note}` : note;
    }
    for (const [wd, hr] of Object.entries(c.morningHr || {})) {
      const date = dateFor(wd);
      if (date && hr) (state.days[date] = state.days[date] || { tags: [] }).morningHr = hr;
    }
  }
  const lifts = (L.e1rmLog || []).map(x => ({ date: x.at ? x.at.slice(0, 10) : null, lift: x.ex, load: x.load, reps: x.reps, tap: x.tap, from: x.from, to: x.to }));
  state.imported = {
    from: 'skimo-app v2', savedAt: backup.saved || null, cycle: a.cycle, cycleStart: a.cycleStart,
    e1RM: a.e1RM, sessions: entries.filter(x => x.date).sort((x, y) => x.date.localeCompare(y.date)), lifts,
  };
  // Old e1RM updates go into the max log so the history screen shows one continuous line.
  for (const l of lifts) if (l.date) state.e1rmLog.push({ date: l.date, lift: l.lift, from: l.from, to: l.to, why: `v2 tap: ${l.tap}` });
  kept.push(`${state.imported.sessions.length} endurance/ME logs`, `${lifts.length} lift ratings`, `${Object.keys(L.shifts || {}).length} shifts`);
  return { kept };
}
