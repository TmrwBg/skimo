import { cite } from './rules.js';
import { round } from './util.js';
import { familyWeight } from './focuses.js';

export const WEEK_TYPES = ['build', 'build', 'build', 'recovery', 'build', 'build', 'build', 'recovery']; // D1, P5

// UA gym ME progression (M1, M1b). Index = workout number - 1.
export const ME_TABLE = [
  { sets: 6, pctBW: 0,    restSec: 60 }, { sets: 6, pctBW: 0,    restSec: 60 },
  { sets: 6, pctBW: 0.10, restSec: 60 }, { sets: 6, pctBW: 0.10, restSec: 60 },
  { sets: 8, pctBW: 0.10, restSec: 60 },
  { sets: 6, pctBW: 0.10, restSec: 30 }, { sets: 6, pctBW: 0.10, restSec: 30 },
  { sets: 8, pctBW: 0.10, restSec: 30 },
  { sets: 6, pctBW: 0.15, restSec: 60 }, { sets: 6, pctBW: 0.15, restSec: 45 },
  { sets: 6, pctBW: 0.20, restSec: 60 }, { sets: 6, pctBW: 0.20, restSec: 45 },
];
export const ME_EXERCISES = ['Box step-up (10/leg)', 'Front lunge (10/leg)', 'Split jump squat (10/leg)', 'Squat jump (10)'];

export function meWorkout(number, bodyweightKg) {
  const n = Math.min(Math.max(number, 1), ME_TABLE.length);
  const row = ME_TABLE[n - 1];
  return {
    number: n, sets: row.sets, restSec: row.restSec,
    addedLoadKg: round(bodyweightKg * row.pctBW, 0.5),
    exercises: ME_EXERCISES,
    minutes: 60,
    rules: cite('M1', 'M1b'),
  };
}

/**
 * Weekly endurance targets for the 8-week cycle.
 * Volume in minutes; ME and lifting are not part of aerobic volume.
 */
export function planEndurance({ startMin, focuses, gate, athlete, capacityMin }) {
  const wE = familyWeight(focuses, 'endurance');
  const ids = new Set(focuses.map(f => f.id));
  const hold = wE === 0;                               // no endurance focus: hold volume
  const step = 0.10 * wE;                              // P1 scaled by focus weight (G1-2)
  const hasME = ids.has('uphill_endurance');
  const wantsZ4 = ids.has('peak_aerobic');
  const strengthFirst = focuses[0] && (focuses[0].family === 'strength' || focuses[0].family === 'hypertrophy');
  const cat1 = (athlete.annualHours ?? 0) < 400;      // K8

  const weeks = [];
  let lastBuild = startMin, consecutive = 0;
  let z3Share = gate.z3Allowed ? (athlete.prevZ3Share || 0.05) : 0;  // E9
  let z3Started = gate.z3Allowed && !hold;
  let meNo = (athlete.meWorkoutsDone || 0);
  if (meNo > 0 && (athlete.daysSinceLastMe ?? 0) > 12) meNo -= 1;   // M2: repeat previous
  let sprintReps = athlete.prevHillSprintReps || 6;

  WEEK_TYPES.forEach((type, i) => {
    const w = { week: i + 1, type, rules: cite('D1', 'P5'), notes: [] };
    if (type === 'build') {
      let total;
      let increased = false;
      if (i === 0 || hold) {
        total = startMin;
        if (hold) w.notes.push({ message: 'No endurance focus: volume held, kept non-interfering.', rules: cite('HA-T4', 'G1-3') });
      } else if (consecutive >= 3) {
        total = lastBuild; w.notes.push({ message: 'Third increase reached; volume held.', rules: cite('P2') });
      } else {
        total = lastBuild * (1 + step); increased = step > 0;
      }
      // P3: only one thing increases per week. If Z3 grows this week, volume holds.
      let z3Grows = false;
      if (z3Started && i > 0 && z3Share < 0.10) {
        const z3Before = z3Share;
        z3Share = Math.min(0.10, z3Share * 1.10);         // E9 (+10%/wk max), E3 cap
        const z3Step = z3Share / z3Before - 1;
        if (increased && step + z3Step >= 0.15) {         // P3/P4: two increases must stay under 15% combined
          const volStep = Math.max(0, 0.149 - z3Step);
          total = lastBuild * (1 + volStep);
          w.notes.push({ message: `Intensity rises this week, so volume rises only ${Math.round(volStep * 100)}%.`, rules: cite('P3', 'P4') });
        }
        z3Grows = true;
      }
      if (capacityMin && total > capacityMin) {
        total = capacityMin;
        w.notes.push({ message: `Capped at your available time (${capacityMin} min).`, rules: cite('P1') });
      }
      if (athlete.maxWeeklyEnduranceMin && total > athlete.maxWeeklyEnduranceMin) {
        total = athlete.maxWeeklyEnduranceMin;
        w.notes.push({ message: `Capped at your ${athlete.maxWeeklyEnduranceMin / 60} h weekly endurance limit.`, rules: cite('J3') });
      }
      if (total <= lastBuild) increased = false;
      total = increased ? Math.floor(total / 5) * 5 : round(total, 5);   // never round a ramp above 10%
      if (increased && total <= lastBuild) { total = lastBuild; increased = false; }
      consecutive = increased ? consecutive + 1 : consecutive;
      w.totalMin = total;
      w.changePct = Math.round((total / (i === 0 ? startMin : (WEEK_TYPES[i - 1] === 'recovery' ? lastBuild : weeks[i - 1].totalMin)) - 1) * 1000) / 10;
      w.rules.push(...cite('P1', 'P2', 'G1-2'));
      lastBuild = total;
      w.longMin = round(total * 0.35, 5);                 // P9: 30-40%
      w.longRules = cite('P9');
      w.z3Grows = z3Grows;
    } else {
      consecutive = 0;                                    // P2 counter resets after recovery
      w.totalMin = round(lastBuild * 0.5, 5);             // P6
      w.changePct = -50;
      w.longMin = round(w.totalMin * 0.40, 5);            // P8
      w.longRules = cite('P8');
      w.rules.push(...cite('P6', 'P7', 'P8', 'C5'));
    }

    // Intensity
    w.intensity = [];
    w.z2Policy = gate.z3Allowed
      ? { message: 'Base work mostly Z1; Z2 at most 15% of the week, reduced as Z3 is added.', z2MaxPct: Math.max(0, 15 - Math.round(z3Share * 100)), rules: cite('E5', 'E12') }
      : { message: 'Aerobic deficiency or untested LT: base work can be mostly Z2.', z2MaxPct: 100, rules: cite('E4', 'J2') };

    if (z3Started) {
      const share = type === 'recovery' ? z3Share / 2 : z3Share;           // P8: intensity halved
      const z3Min = round(w.totalMin * share, 5);
      const maxSessions = type === 'recovery' ? 1 : gate.maxIntensitySessions; // P7, E6
      const perSessionCap = cat1 ? 30 : 45;                                  // E10, HA-T7
      const n = Math.min(maxSessions, Math.max(1, Math.ceil(z3Min / perSessionCap)));
      const useZ4 = wantsZ4 && z3Share >= 0.10 && type === 'build';           // E11
      for (let k = 0; k < n; k++) {
        const work = round(z3Min / n, 1);
        const isZ4 = useZ4 && k === n - 1;
        w.intensity.push({
          kind: isZ4 ? 'z4' : 'z3', hard: true, footBorne: true,
          title: isZ4 ? 'Z4 intervals (30/30s)' : (cat1 ? 'Z3 intervals (3:1-4:1 work:rest)' : 'Z3 tempo'),
          workMin: isZ4 ? Math.min(work, round(w.totalMin * 0.05, 1)) : work,
          minutes: work + 20,                                               // E16 warm-up/cool-down
          rules: isZ4 ? cite('E11', 'E13', 'E14', 'E15') : cite('E9', 'E10', 'E15', 'E16', 'HA-T7', 'C2'),
        });
      }
      w.z3Pct = Math.round(share * 1000) / 10;
    } else {
      w.z3Pct = 0;
      // One higher-intensity session allowed while the gate is closed (E6).
      const sprintsOk = hasME && athlete.halfSquatBodyweight;               // E19, S1
      if (sprintsOk) {
        const reps = type === 'recovery' ? Math.max(3, Math.floor(sprintReps / 2)) : sprintReps;
        w.intensity.push({
          kind: 'hill_sprints', hard: true, footBorne: true,
          title: `Hill sprints ${reps} x 10 s (~30% grade, walk down 2 min) inside an easy Z1 run`,
          minutes: 40, reps, rules: cite('E18', 'E19', 'S1', 'E6', ...(type === 'recovery' ? ['P8'] : [])),
        });
        if (type === 'build') sprintReps = Math.min(8, sprintReps + 2);       // E18: +2 reps/week max
      } else if (!hold || ids.has('aerobic_base')) {
        w.pickups = { title: 'Pick-ups 6-8 x 8-15 s inside one easy run, 2 min easy between, never a full sprint', rules: cite('E17') };
      }
    }

    // ME (uphill endurance, skimo racer)
    w.me = null;
    if (hasME) {
      if (z3Started) {
        w.notes.push({ message: 'Z3/Z4 has started, so skimo racers drop leg ME.', rules: cite('M7', 'C11') });
      } else if (type === 'recovery') {
        w.notes.push({ message: 'Recovery week: ME dropped.', rules: cite('P8') });
      } else {
        meNo += 1;
        w.me = { ...meWorkout(meNo, athlete.bodyweightKg), hard: true, footBorne: false, kind: 'me', title: `Gym ME workout ${Math.min(meNo, 12)}` };
        w.me.rules = [...w.me.rules, ...cite('M4', 'M5', 'M6', 'C11')];
      }
    }
    w.strengthFirst = strengthFirst;
    weeks.push(w);
  });
  return { weeks, weight: wE, state: { z3Share, meWorkoutsDone: meNo, hillSprintReps: sprintReps, z3Started }, rules: cite('P1', 'P6', 'P9', 'G1-2') };
}
