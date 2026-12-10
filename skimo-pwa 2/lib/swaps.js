// Exercise switching (J14, HA-T8). The engine plans five lift slots; a swap shows another exercise
// of the same movement in that slot with its own load. Sets, reps, RPE and percentages stay the engine's.
import { cite } from '../engine/rules.js';

export const PATTERNS = {
  squat: 'Squat / knee-dominant', rdl: 'Hinge', bench: 'Horizontal press', row: 'Horizontal pull', pullup: 'Vertical pull',
};
// inc = smallest load step in kg
export const CATALOG = {
  squat: [['back_squat', 'Back squat', 2.5], ['front_squat', 'Front squat', 2.5], ['safety_bar_squat', 'Safety-bar squat', 2.5], ['hack_squat', 'Hack squat', 5], ['leg_press', 'Leg press', 5], ['goblet_squat', 'Goblet squat', 2], ['bss', 'Bulgarian split squat (per hand)', 2], ['step_up', 'Weighted step-up (per hand)', 2]],
  rdl: [['rdl', 'Romanian deadlift', 2.5], ['trap_bar_dl', 'Trap-bar deadlift', 2.5], ['deadlift', 'Deadlift', 2.5], ['good_morning', 'Good morning', 2.5], ['hip_thrust', 'Hip thrust', 2.5], ['db_rdl', 'Dumbbell RDL (per hand)', 2], ['sl_rdl', 'Single-leg RDL (per hand)', 2]],
  bench: [['bench', 'Bench press', 2.5], ['db_bench', 'Dumbbell bench press (per hand)', 2], ['incline_bench', 'Incline bench press', 2.5], ['machine_press', 'Machine chest press', 5], ['ohp', 'Overhead press', 2.5], ['dips', 'Weighted dip', 2.5]],
  row: [['row', 'Barbell row', 2.5], ['cable_row', 'Cable row', 5], ['cs_row', 'Chest-supported row', 2.5], ['db_row', 'One-arm dumbbell row', 2], ['machine_row', 'Machine row', 5]],
  pullup: [['pullup', 'Assisted pull-up', 2.5], ['lat_pulldown', 'Lat pulldown', 5], ['chinup', 'Assisted chin-up', 2.5], ['neutral_pulldown', 'Neutral-grip pulldown', 5]],
};
export const ORIGINAL = { squat: 'back_squat', rdl: 'rdl', bench: 'bench', row: 'row', pullup: 'pullup' };
const ASSISTED = new Set(['pullup', 'chinup']);

export function exerciseInfo(slot, id, custom = {}) {
  const c = CATALOG[slot]?.find(x => x[0] === id);
  if (c) return { id, name: c[1], inc: c[2], assisted: ASSISTED.has(id) };
  const k = custom[id];
  return k ? { id, name: k.name, inc: k.inc || 2.5, assisted: false, custom: true } : null;
}

// Which exercise fills a slot on a date: today-only swap in the log wins over the standing swap.
export function activeSwap(state, slot, log) {
  const today = log?.swapToday?.[slot];
  if (today) return today === ORIGINAL[slot] ? null : today;
  return state.profile.swaps?.[slot] || null;
}

/**
 * Prescription for a lift slot after a swap. l = engine lift. sessionPct = a percentage from the same
 * session, for slots whose engine lift had none (assisted pull-up swapped to a pulldown).
 */
export function swappedLift(state, l, exId, sessionPct) {
  const info = exerciseInfo(l.lift, exId, state.profile.customEx);
  if (!info) return l;
  const pct = l.pctE1RM ?? sessionPct;
  const max = state.profile.exMax?.[exId] ?? null;
  const loadKg = max && pct ? Math.round(max * pct / 100 / info.inc) * info.inc : null;
  return {
    ...l, name: info.name, exId, swapped: true, assistKg: info.assisted ? (state.profile.exAssist?.[exId] ?? null) : undefined,
    pctE1RM: info.assisted ? null : pct, loadKg, findLoad: !info.assisted && loadKg == null,
    rules: [...l.rules, ...cite('J14', 'HA-T8')],
  };
}
