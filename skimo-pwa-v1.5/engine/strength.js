import { cite } from './rules.js';
import { round } from './util.js';
import { familyWeight } from './focuses.js';
import { WEEK_TYPES } from './phases.js';
import { fitSession } from './sessiontime.js';

// RP landmarks (sets/week). Ranges from H6, back from H8-H10.
// mev = top of RP's MEV range, mavTop = top of MAV range (beginner ceiling, R18), mv = top of MV range.
export const LANDMARKS = {
  quads:      { region: 'lower', mv: 4, mev: 6,  mavTop: 14, mrv: 18 },
  hamstrings: { region: 'lower', mv: 2, mev: 4,  mavTop: 8,  mrv: 14 },
  glutes:     { region: 'lower', mv: 6, mev: 8,  mavTop: 24, mrv: 30 },
  calves:     { region: 'lower', mv: 4, mev: 6,  mavTop: 16, mrv: 24 },
  chest:      { region: 'upper', mv: 4, mev: 6,  mavTop: 16, mrv: 24 },
  back:       { region: 'upper', mv: 6, mev: 10, mavTop: 16, mrv: 20 },
  side_delts: { region: 'upper', mv: 6, mev: 8,  mavTop: 24, mrv: 30 },
  rear_delts: { region: 'upper', mv: 4, mev: 4,  mavTop: 12, mrv: 20 },
  biceps:     { region: 'upper', mv: 8, mev: 10, mavTop: 20, mrv: 26 },
  triceps:    { region: 'upper', mv: 4, mev: 6,  mavTop: 16, mrv: 20 },
};
const LANDMARK_RULES = ['H6', 'H8', 'H9', 'H10'];

const ACCESSORY = {
  quads: 'Leg press', hamstrings: 'Leg curl', glutes: 'Hip thrust', calves: 'Calf raise',
  chest: 'Dumbbell bench press', back: 'Cable row', side_delts: 'Lateral raise',
  rear_delts: 'Reverse fly', biceps: 'Curl', triceps: 'Triceps pushdown',
};

// Two full-body sessions. Main lifts and the muscles their sets count toward (R3).
export const SESSIONS = {
  A: [{ lift: 'squat', name: 'Back squat', muscles: ['quads', 'glutes'], lower: true },
      { lift: 'bench', name: 'Bench press', muscles: ['chest', 'triceps'] },
      { lift: 'pullup', name: 'Pull-up', muscles: ['back', 'biceps'] }],
  B: [{ lift: 'rdl', name: 'Romanian deadlift', muscles: ['hamstrings', 'glutes'], lower: true },
      { lift: 'bench', name: 'Bench press', muscles: ['chest', 'triceps'] },
      { lift: 'row', name: 'Barbell row', muscles: ['back', 'biceps'] }],
};
const L = Object.fromEntries([...SESSIONS.A, ...SESSIONS.B].map(m => [m.lift, m]));
// J17 in season: both lower-body lifts in one session a week; upper body stays twice a week.
export const SESSIONS_IN_SEASON = { A: [L.squat, L.rdl, L.bench], B: [L.bench, L.pullup, L.row] };
// K1 precompetition: one whole-body session a week.
export const SESSION_PRECOMP = { A: [L.squat, L.rdl, L.bench, L.pullup] };

// SMS max strength, same phase both mesocycles (C7). Beginners cap RPE at 9 (R18).
const MAX_WEEKS = [
  { reps: 5, pct: 0.80,  rpe: 7 },
  { reps: 4, pct: 0.85,  rpe: 8 },
  { reps: 3, pct: 0.875, rpe: 9 },
];
// UA general strength: low reps, high intensity, steady (S4, S5) within SMS loading range (R1).
const GENERAL_WEEKS = [
  { reps: 5, pct: 0.80,  rpe: 7 },
  { reps: 5, pct: 0.825, rpe: 7.5 },
  { reps: 5, pct: 0.85,  rpe: 8 },
];

const loadFor = (e1rm, pct, step = 2.5) => (e1rm ? round(e1rm * pct, step) : null);

/**
 * Strength and hypertrophy prescription for each of the 8 weeks.
 * meCreditByWeek: G3 credit (sets) toward quads/glutes from ME work.
 */
export function planStrength({ focuses, athlete, meSetsByWeek = [], liftBudgetMin = 60, pairMode = 'auto', weekTypes = WEEK_TYPES.map(type => ({ type, phase: 'base' })), inSeason = false }) {
  const ids = new Set(focuses.map(f => f.id));
  const first = focuses[0];
  const strengthF = focuses.find(f => f.family === 'strength');
  const hyperF = focuses.filter(f => f.family === 'hypertrophy');
  const maintenanceOnly = focuses.every(f => f.family === 'maintenance' || f.family === 'endurance') && ids.has('maintenance');
  const beginner = (athlete.liftingYears ?? 0) < 3;                // R18
  const e1 = athlete.e1RM || {};

  // Scheme and weight for the main lifts
  let scheme, wS, schemeRules;
  if (strengthF) {
    scheme = strengthF.scheme; wS = strengthF.weight;
    schemeRules = scheme === 'max' ? cite('R1', 'R3', 'R6', 'R7', 'R18', 'C6', 'C7') : cite('S4', 'S5', 'S7', 'R1', 'R3');
  } else {
    scheme = 'general'; wS = 0.3;
    schemeRules = cite('P10', 'S8', 'S5', 'R1', 'R3', 'C3');
  }
  const sessionsPerWeek = maintenanceOnly && !strengthF && !hyperF.length ? 1 : 2;   // K1 vs R8/P10
  const sessionRules = sessionsPerWeek === 1 ? cite('K1', 'G1-6') : cite('R8', 'P10', 'J1');
  const setsPerLift = wS >= 1 ? [3, 3, 4] : wS >= 0.6 ? [3, 3, 3] : [2, 2, 2];     // R3: 2-5 sets

  // Hypertrophy targets per muscle
  const hyperRegions = new Set(hyperF.flatMap(f => f.regions));
  const hyperWeight = region => hyperF.filter(f => f.regions.includes(region)).reduce((m, f) => Math.max(m, f.weight), 0);
  const haDose = hyperF.length && first.family === 'endurance';     // C3: HA dose when endurance is focus 1

  const weeks = [];
  let mesoWeek = 0;
  weekTypes.forEach(({ type, phase }, i) => {
    const wk = { week: i + 1, type, sessions: [], muscles: {}, rules: [...schemeRules, ...sessionRules] };
    if (type === 'taper' || type === 'race') {
      wk.rules = type === 'race' ? cite('K5') : cite('K9');
      wk.note = { message: type === 'race' ? 'Race week: no strength.' : 'Taper week: one core strength workout, no heavy lifting.', rules: wk.rules };
      mesoWeek = 0;
      weeks.push(wk);
      return;
    }
    const deload = type === 'recovery';
    const precomp = phase === 'precomp';
    const table0 = precomp ? SESSION_PRECOMP : inSeason ? SESSIONS_IN_SEASON : SESSIONS;
    if (precomp) wk.rules = [...wk.rules, ...cite('K1')];
    if (inSeason) wk.rules = [...wk.rules, ...cite('J17')];
    if (!deload) mesoWeek += 1;                                       // H1: each mesocycle restarts at MEV
    const idx = deload ? 2 : mesoWeek - 1;
    const table = scheme === 'max' ? MAX_WEEKS : GENERAL_WEEKS;
    const p = table[idx];

    // Main lifts
    const sessionKeys = sessionsPerWeek === 1 || precomp ? ['A'] : ['A', 'B'];
    sessionKeys.forEach((key, sIdx) => {
      const deloadPct = sIdx === 0 ? 0.70 : 0.50;                     // R12: first half 70%, second half 50%
      const lifts = table0[key].map(m => {
        const sets = inSeason && m.lower && !deload ? 2 : setsPerLift[idx];   // J17, R3 minimum
        const pct = deload ? p.pct * deloadPct : p.pct;
        const assisted = athlete.assisted && athlete.assisted[m.lift];
        if (assisted) {
          // J5: anchor on the last logged assistance; effective load = bodyweight - assistance.
          // Week-to-week change follows the same % steps as the other lifts (R1 table), deloads 70%/50% (R12).
          const bw = athlete.bodyweightKg;
          const eff0 = bw - assisted.assistKg;
          const eff = eff0 * (pct / table[0].pct);
          const assistKg = Math.max(0, round(bw - eff, 2.5));
          return {
            name: `Assisted ${m.name.toLowerCase()}`, lift: m.lift, lower: !!m.lower, muscles: m.muscles,
            sets, reps: p.reps, assistKg, pctE1RM: null, loadKg: null, rpe: deload ? null : p.rpe,
            rules: [...cite('J5', 'R6', 'R7'), ...(deload ? cite('R12', 'C5') : schemeRules)],
          };
        }
        return {
          name: m.name, lift: m.lift, lower: !!m.lower, muscles: m.muscles,
          sets, reps: p.reps, pctE1RM: Math.round(pct * 1000) / 10,
          loadKg: loadFor(e1[m.lift], pct), rpe: deload ? null : p.rpe,
          rules: deload ? cite('R12', 'C5', 'R14') : [...schemeRules, ...(inSeason && m.lower ? cite('J17', 'K1') : [])],
        };
      });
      wk.sessions.push({ key, kind: 'strength', heavyLower: !deload && lifts.some(l => l.lower), lifts, rules: cite('X3', 'R22', 'R23', ...(inSeason ? ['J17'] : []), ...(precomp ? ['K1'] : [])) });
    });

    // Weekly set count per muscle from main lifts (R3: sets count across exercises of a pattern)
    const fromMain = {};
    for (const s of wk.sessions) for (const l of s.lifts) for (const mu of l.muscles) fromMain[mu] = (fromMain[mu] || 0) + l.sets;
    const meCredit = meSetsByWeek[i] ? Math.round(meSetsByWeek[i] * 0.4 * 10) / 10 : 0;   // G3

    for (const [mu, L] of Object.entries(LANDMARKS)) {
      let target, why;
      if (hyperRegions.has(L.region)) {
        if (haDose) {
          target = deload ? L.mv : 3 * sessionsPerWeek;                    // H7: 2-3 sets to fatigue per session
          why = cite('C3', 'H7', ...(deload ? ['H3', 'H5'] : []));
        } else {
          const w = hyperWeight(L.region);
          const ceiling = beginner ? L.mavTop : L.mrv;                      // R18
          target = deload ? L.mv : Math.min(ceiling, round(L.mev + 2 * w * (mesoWeek - 1)));  // H1, H2
          why = cite('H1', 'H2', 'H3', 'R18', 'G1-2', ...LANDMARK_RULES);
        }
      } else if (hyperF.length) {
        target = L.mv;                                                       // non-focus region at MV
        why = cite('H5', 'G4', ...LANDMARK_RULES);
      } else {
        target = null; why = [];
      }
      const credit = (mu === 'quads' || mu === 'glutes') ? meCredit : 0;
      const main = fromMain[mu] || 0;
      const accessorySets = target == null ? 0 : Math.max(0, Math.round(target - main - credit));
      wk.muscles[mu] = { target, fromMainLifts: main, meCredit: credit, accessorySets, rules: credit ? [...why, ...cite('G3')] : why };
    }

    // Spread accessory sets over the sessions (2-5 sets per movement, R3)
    for (const [mu, m] of Object.entries(wk.muscles)) {
      if (!m.accessorySets) continue;
      const per = Math.ceil(m.accessorySets / wk.sessions.length);
      let left = m.accessorySets;
      for (const s of wk.sessions) {
        const sets = Math.min(per, left);
        if (sets <= 0) continue;
        s.accessories = s.accessories || [];
        s.accessories.push({
          name: ACCESSORY[mu], muscle: mu, sets, reps: haDose ? '8-12' : '8-15',
          rir: deload ? 4 : [3, 2, 1][idx], rules: haDose ? cite('H7', 'C3') : cite('H4', 'R18', 'X9'),
        });
        left -= sets;
      }
    }
    wk.sessions = wk.sessions.map(s => fitSession(s, liftBudgetMin, { pairMode, deload }));   // J7, R4 checked in tests
    // After the time check: report muscles whose delivered sets fell below the plan
    const delivered = {};
    for (const s of wk.sessions) {
      for (const l of s.lifts) for (const mu of l.muscles) delivered[mu] = (delivered[mu] || 0) + l.sets;
      for (const a of s.accessories || []) delivered[a.muscle] = (delivered[a.muscle] || 0) + a.sets;
    }
    const short = Object.entries(wk.muscles).filter(([mu, m]) => m.target != null && (delivered[mu] || 0) + m.meCredit < m.target - 0.5)
      .map(([mu, m]) => `${mu} ${Math.round((delivered[mu] || 0) + m.meCredit)}/${m.target}`);
    for (const [mu, m] of Object.entries(wk.muscles)) m.delivered = Math.round(((delivered[mu] || 0) + m.meCredit) * 10) / 10;
    if (short.length) wk.timeWarning = { message: `Time limit leaves these muscles under their weekly target: ${short.join(', ')}. Lift in the afternoon (liftBudgetMin) to get the full volume.`, rules: cite('J7', 'H1') };
    if (i === 4) wk.recalibrate = { message: 'Recalibrate e1RMs from week 3 RPE before this mesocycle (no true 1RM test).', rules: cite('HA-T2', 'R23', 'S6') };
    if (deload) mesoWeek = 0;
    weeks.push(wk);
  });
  return { scheme, sessionsPerWeek, weeks, rules: [...schemeRules, ...sessionRules] };
}
