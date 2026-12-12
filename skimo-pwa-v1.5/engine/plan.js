import { cite, rule } from './rules.js';
import { computeZones } from './zones.js';
import { intensityGate } from './gate.js';
import { resolveFocuses } from './focuses.js';
import { planEndurance } from './endurance.js';
import { planStrength } from './strength.js';
import { pickStrengthDays, capacityPerWeek, layoutWeek } from './schedule.js';
import { DAY_NAMES } from './util.js';
import { weekTypes } from './phases.js';

/**
 * Build an 8-week plan.
 * input = { athlete: {...}, availability: { trainingDays, morningMin, afternoonMin }, focuses: [ids] }
 */
export function buildPlan(input) {
  const { athlete, availability: avail } = input;
  const zones = computeZones(athlete);
  const gate = intensityGate(athlete);
  const { errors, warnings, focuses } = resolveFocuses(input.focuses, gate);
  if (errors.length) {
    const err = new Error('Focus selection is not allowed: ' + errors.map(e => e.message || e).join(' '));
    err.details = errors;
    throw err;
  }
  const notes = [...warnings];
  const phases = weekTypes(input);
  notes.push(...phases.notes);
  const inSeason = !!avail.inSeason;
  if (inSeason) notes.push({ message: 'In season: lower-body lifts once a week (2 heavy sets each), upper body twice.', rules: cite('J17', 'K1', 'R3') });
  const strengthFirst = ['strength', 'hypertrophy'].includes(focuses[0].family);

  const probe = planStrength({ focuses, athlete });
  const picked = pickStrengthDays(avail.trainingDays, probe.sessionsPerWeek, avail.strengthDays);
  if (picked.rejectedPin) notes.push({ message: `Pinned lifting days ${picked.rejectedPin.map(d => DAY_NAMES[d]).join('/')} were not used: both must be training days at least 72 h apart.`, rules: cite('J4', 'P14') });
  const strengthDays = picked.days;
  if (probe.sessionsPerWeek === 2) {
    const [g1, g2] = picked.gapsDays;
    const ok = Math.min(g1, g2) >= 4;
    notes.push({
      message: ok
        ? `Heavy lifting days ${strengthDays.map(d => DAY_NAMES[d]).join(' and ')}: ${g1 * 24} h and ${g2 * 24} h apart.`
        : `Heavy lifting days ${strengthDays.map(d => DAY_NAMES[d]).join(' and ')}: ${g1 * 24} h and ${g2 * 24} h apart. Two sessions a week cannot both be 96 h apart, so this is the widest spacing possible.`,
      rules: cite('J1', 'G1-1', 'R8', 'P14'),
    });
  }

  const capacityMin = capacityPerWeek(avail, strengthDays);
  const startMin = athlete.currentWeeklyMinutes;
  const endurance = planEndurance({ startMin, focuses, gate, athlete, capacityMin, weekTypes: phases.weeks });
  const meSetsByWeek = endurance.weeks.map(w => (w.me ? w.me.sets * w.me.exercises.length : 0));
  const liftBudgetMin = avail.liftBudgetMin ?? avail.morningMin;
  const strength = planStrength({ focuses, athlete, meSetsByWeek, liftBudgetMin, pairMode: avail.pairSets || 'auto', weekTypes: phases.weeks, inSeason });

  const weeks = endurance.weeks.map((ew, i) => {
    const sw = strength.weeks[i];
    const layout = layoutWeek({ avail, strengthDays, strengthSessions: sw.sessions, endWeek: ew, strengthFirst, zones });
    return {
      week: ew.week, type: ew.type, phase: ew.phase, raceDay: ew.race ? ew.race.day : null,
      endurance: { totalMin: ew.totalMin, changePct: ew.changePct, longMin: ew.longMin, z3Pct: ew.z3Pct, z2Policy: ew.z2Policy, rules: ew.rules },
      strength: { muscles: sw.muscles, recalibrate: sw.recalibrate || null, timeWarning: sw.timeWarning || null, rules: sw.rules },
      days: layout.days,
      hardDays: layout.hardDays, longDay: layout.longDay, footDays: layout.footDays,
      notes: [...ew.notes, ...layout.notes, ...(sw.timeWarning ? [sw.timeWarning] : []), ...(sw.note ? [sw.note] : [])],
    };
  });

  const plan = { version: '0.6.0', state: endurance.state, input, zones, gate, focuses, strengthDays, strengthScheme: strength.scheme, capacityMin, notes, weeks, race: phases.race };
  plan.rulesUsed = collectRules(plan);
  return plan;
}

export function collectRules(obj, out = new Set()) {
  if (Array.isArray(obj)) obj.forEach(x => collectRules(x, out));
  else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if ((k === 'rules' || k === 'longRules') && Array.isArray(v)) v.forEach(id => out.add(id));
      else collectRules(v, out);
    }
  }
  return [...out].sort();
}

export const explain = id => rule(id);

/**
 * Input for the next cycle (J6). The next cycle starts from the last build week's volume
 * (P1 allows the step after a recovery week); after more than 4 weeks off it restarts at
 * about 50% of the cycle's average weekly volume (P11). ME continues the UA table; more
 * than 12 days since the last ME workout repeats the previous one (M2).
 */
export function nextCycleInput(plan, { weeksOff = 0, e1RM, aetBpm, ltBpm } = {}) {
  const input = JSON.parse(JSON.stringify(plan.input));
  const a = input.athlete;
  const W = plan.weeks;
  const lastBuild = plan.state.lastBuild ?? W[6].endurance.totalMin;
  const avg = W.reduce((s, w) => s + w.endurance.totalMin, 0) / W.length;
  a.currentWeeklyMinutes = weeksOff > 4 ? Math.round(avg * 0.5 / 5) * 5 : lastBuild;
  a.prevZ3Share = plan.state.z3Started ? plan.state.z3Share : 0;
  a.meWorkoutsDone = plan.state.meWorkoutsDone;
  a.prevHillSprintReps = plan.state.hillSprintReps;
  a.baseWeeksBefore = weeksOff > 4 ? 0 : plan.state.baseWeeks;        // M10
  a.prevPrecompZ3Weeks = plan.state.precompZ3Weeks || 0;             // K2
  delete input.startDate;
  const lastMeWeek = [...W].reverse().find(w => w.days.some(d => d.sessions.some(s => s.kind === 'me')));
  a.daysSinceLastMe = lastMeWeek ? (8 - lastMeWeek.week) * 7 + weeksOff * 7 : 0;
  if (e1RM) a.e1RM = { ...a.e1RM, ...e1RM };       // HA-T2: recalibrated from logged RPE
  if (aetBpm) a.aetBpm = aetBpm;                    // T7 retests
  if (ltBpm) a.ltBpm = ltBpm;
  return { input, rules: cite('J6', 'P1', 'P11', 'M2', 'M10', 'HA-T2', 'T7') };
}
