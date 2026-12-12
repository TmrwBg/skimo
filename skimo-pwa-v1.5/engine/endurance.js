import { cite } from './rules.js';
import { round } from './util.js';
import { familyWeight } from './focuses.js';

import { WEEK_TYPES } from './phases.js';
export { WEEK_TYPES };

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

// Outdoor ME (M3, M11), stepped from UA's start (2 x 8-10 min) to its end point (40 min) over eight workouts (J19).
export const OUTDOOR_ME = [[2, 8], [2, 10], [2, 12], [2, 14], [2, 16], [2, 18], [2, 20], [1, 40]];
// steps: your own list from Setup (J19), e.g. [[2, 8], [2, 8], [2, 10], ...]; the last step repeats if it is short.
export function outdoorMe(number, bodyweightKg, steps) {
  const table = Array.isArray(steps) && steps.length && steps.every(x => Array.isArray(x) && x[0] >= 1 && x[1] >= 1) ? steps : OUTDOOR_ME;
  const n = Math.max(number, 1);
  const [reps, min] = table[Math.min(n, table.length) - 1];
  const packLo = Math.round(bodyweightKg * 0.10 * 2) / 2, packHi = Math.round(bodyweightKg * 0.15 * 2) / 2;
  return {
    number: n, reps, repMin: min, workMin: reps * min, packKg: [packLo, packHi],
    minutes: 15 + reps * min + (reps - 1) * 5 + 10,
    text: `${reps > 1 ? `${reps} x ${min} min` : `${min} min`} steady uphill with a low-level leg burn${reps > 1 ? ', 5 min moving recovery between' : ''}. ` +
      `Warm up 15 min, last 2-3 min harder. On a 20-50% hill: no pack needed. On less steep ground or the treadmill at 15%: pack ${packLo}-${packHi} kg (10-15% bodyweight).`,
    rules: cite('M3', 'M11', 'J19'),
  };
}

/**
 * Weekly endurance targets for the 8-week cycle.
 * Volume in minutes; ME and lifting are not part of aerobic volume.
 */
export function planEndurance({ startMin, focuses, gate, athlete, capacityMin, weekTypes = WEEK_TYPES.map(type => ({ type, phase: 'base' })) }) {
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
  let baseWeeks = athlete.baseWeeksBefore || 0;                      // M10: weeks of Z1-2 base before this cycle
  let precompZ3Weeks = athlete.prevPrecompZ3Weeks || 0;               // K2
  let lastZ3Min = 0;
  const types = weekTypes.map(t => t.type);

  weekTypes.forEach(({ type, phase, raceDay }, i) => {
    const w = { week: i + 1, type, phase, rules: cite('D1', 'P5'), notes: [] };
    // K1 / E7: in precompetition one Z3 session a week starts once the LT is known, even with ADS.
    if (phase === 'precomp' && type === 'build' && !z3Started && !hold) {
      if (athlete.ltBpm) {
        z3Started = true; z3Share = Math.max(z3Share, 0.05);
        w.notes.push({ message: 'Precompetition: one Z3 session a week replaces Z2 work.', rules: cite('K1', 'E7', 'E9') });
      } else {
        w.notes.push({ message: 'Precompetition: one Z3 session a week would start here, but Z3 needs your LT. Do the 30-min uphill LT test.', rules: cite('K1', 'T1', 'J2') });
      }
    }
    if (type === 'taper' || type === 'race') {
      consecutive = 0;
      w.intensity = [];
      w.me = null;
      w.strengthFirst = strengthFirst;
      if (type === 'taper') {
        w.totalMin = round(lastBuild * 0.6, 5);                        // J20
        w.longMin = round(w.totalMin * 0.5, 5);                         // K9
        w.longRules = cite('K9', 'J20');
        w.rules.push(...cite('K4', 'K9', 'J20'));
        if (z3Started && lastZ3Min > 0) {
          const work = round(lastZ3Min * 0.7, 1);                       // K4: intensity down ~30%
          w.intensity.push({ kind: 'z3', hard: true, footBorne: true, title: 'Short sharpening intervals, long rests', workMin: work, minutes: work + 20, rules: cite('K4', 'E15') });
          lastZ3Min = work;
        }
        w.pickups = { title: 'A few quick-tempo pick-ups inside one easy session', rules: cite('K9') };
        w.easyZone = 'Recovery';
        w.notes.push({ message: 'Taper week: one core strength workout, no heavy lifting; easy sessions in the recovery zone.', rules: cite('K9') });
      } else {
        w.totalMin = 90;                                                 // J20: 3 x 30 min + the race
        w.longMin = 0;
        w.longRules = cite('K10', 'J20');
        w.rules.push(...cite('K5', 'K10', 'J20'));
        w.easyZone = 'Recovery';
        w.easySessionMin = 30;
        w.pickups = { title: '3-4 accelerations of 30 s to a fun, fast pace, 3 min easy between (in two of this week\'s sessions)', rules: cite('K10') };
        w.race = { day: raceDay, rules: cite('J16', 'K5', 'K10') };
        w.notes.push({ message: 'Race week: no strength, recovery zone only, rest and stay loose.', rules: cite('K5', 'K10') });
      }
      w.changePct = Math.round((w.totalMin / (weeks[i - 1]?.totalMin || startMin) - 1) * 1000) / 10;
      w.z3Pct = 0;
      w.z2Policy = { message: 'Recovery zone this week.', z2MaxPct: 0, rules: cite('K9', 'K10') };
      weeks.push(w);
      return;
    }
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
      w.changePct = Math.round((total / (i === 0 ? startMin : (types[i - 1] !== 'build' ? lastBuild : weeks[i - 1].totalMin)) - 1) * 1000) / 10;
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
      lastZ3Min = z3Min;
      if (phase === 'precomp' && type === 'build') {
        precompZ3Weeks += 1;
        // K2: after 4 weeks of Z3, one short Z4 session (30/30s) a week, 72 h from the Z3 session (E15).
        if (precompZ3Weeks > 4 && !w.intensity.some(x => x.kind === 'z4') && gate.maxIntensitySessions >= 1) {
          w.intensity.push({ kind: 'z4', hard: true, footBorne: true, title: 'Z4 30/30s: 2 x 6 min', workMin: 12, minutes: 32, rules: cite('K2', 'E13', 'E14', 'E15') });
        }
      }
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
        w.notes.push({ message: 'Z3/Z4 has started, so skimo racers drop leg ME.', rules: cite('M7', 'M10', 'C11') });
      } else if (type === 'recovery') {
        w.notes.push({ message: 'Recovery week: ME dropped.', rules: cite('P8') });
      } else if (baseWeeks < 4) {
        w.notes.push({ message: `ME starts after 4 weeks of easy base (${baseWeeks} done so far).`, rules: cite('M10') });
      } else {
        if (meNo === 8) w.notes.push({ message: "UA's 8-workout ME block is done. ME continues until the Z3 gate opens; the gym version follows UA's longer-term workouts 9-12.", rules: cite('M10', 'M1b', 'J23') });
        meNo += 1;
        const gym = meWorkout(meNo, athlete.bodyweightKg);
        const out = outdoorMe(meNo, athlete.bodyweightKg, athlete.outdoorMeSteps);
        w.me = {
          ...gym, kind: 'me', hard: true, footBorne: false, mode: 'outdoor', minutes: out.minutes,
          title: meNo <= 8 ? `ME workout ${meNo} of 8` : `ME workout ${meNo}`, outdoor: out, gym: { ...gym, title: `Gym ME workout ${gym.number}` },
          rules: [...out.rules, ...gym.rules, ...cite('M4', 'M5', 'M6', 'M10', 'C11'), ...(meNo > 8 ? cite('J23') : [])],
        };
      }
    }
    if (type === 'build' || type === 'recovery') baseWeeks += z3Started ? 0 : 1;
    w.strengthFirst = strengthFirst;
    weeks.push(w);
  });
  return { weeks, weight: wE, state: { z3Share, meWorkoutsDone: meNo, hillSprintReps: sprintReps, z3Started, lastBuild, baseWeeks, precompZ3Weeks }, rules: cite('P1', 'P6', 'P9', 'G1-2') };
}
