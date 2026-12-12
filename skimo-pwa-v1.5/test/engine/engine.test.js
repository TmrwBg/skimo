import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildPlan, computeZones, intensityGate, resolveFocuses, allRules, rule, cite,
  ME_TABLE, meWorkout, planStrength, LANDMARKS,
} from '../../engine/index.js';
import { pickStrengthDays } from '../../engine/schedule.js';
import { fwdGap } from '../../engine/util.js';

const john = () => JSON.parse(readFileSync(new URL('../../tools/john.json', import.meta.url)));
const withInput = patch => { const j = john(); patch(j); return j; };
const allSessions = w => w.days.flatMap(d => d.sessions.map(s => ({ ...s, day: d.day })));
const circGap = (a, b) => Math.min(fwdGap(a, b), fwdGap(b, a));

test('registry: every rule has a source, a quote and a location; ids unique', () => {
  const rules = allRules();
  assert.ok(rules.length >= 150);
  assert.equal(new Set(rules.map(r => r.id)).size, rules.length);
  for (const r of rules) {
    assert.ok(r.source && r.quote && r.where && r.rule, `rule ${r.id} incomplete`);
  }
  assert.throws(() => cite('NOPE'));
});

test('traceability: every rule a plan cites exists in the registry', () => {
  const plan = buildPlan(john());
  assert.ok(plan.rulesUsed.length > 40);
  for (const id of plan.rulesUsed) assert.ok(rule(id), id);
});

test('zones (UA, C1): Z1 top 10% below AeT, recovery 20% below Z1 top', () => {
  const z = computeZones({ aetBpm: 125, ltBpm: 150 });
  assert.equal(z.z1.hi, 113);
  assert.equal(z.recovery.hi, 90);
  assert.equal(z.z2.hi, 125);
  assert.equal(z.z3.hi, 150);
  const noLt = computeZones({ aetBpm: 125 });
  assert.equal(noLt.z3, null);
  assert.ok(noLt.missing.rules.includes('J2'));
  assert.equal(computeZones({ age: 40 }).aet, 140); // T3 fallback
});

test('Z3 gate (T5, T6, E6, J2)', () => {
  assert.equal(intensityGate({ aetBpm: 125, ltBpm: null }).status, 'unknown');
  assert.equal(intensityGate({ aetBpm: 125, ltBpm: null }).z3Allowed, false);
  const ads = intensityGate({ aetBpm: 125, ltBpm: 170 });
  assert.equal(ads.status, 'ads'); assert.equal(ads.maxIntensitySessions, 1);
  assert.equal(intensityGate({ aetBpm: 154, ltBpm: 170 }).z3Allowed, false); // 10.4%
  const open = intensityGate({ aetBpm: 155, ltBpm: 170 });                  // 9.7%
  assert.equal(open.z3Allowed, true); assert.equal(open.maxIntensitySessions, 2);
});

test('focus rules: blocked pairs, warnings, weights (G1-2, G1-4, G1-5)', () => {
  const g = intensityGate({ aetBpm: 125 });
  assert.ok(resolveFocuses(['general_hypertrophy', 'upper_hypertrophy'], g).errors.length);
  assert.ok(resolveFocuses(['max_strength', 'general_strength'], g).errors.length);
  const r = resolveFocuses(['lower_hypertrophy', 'uphill_endurance', 'peak_aerobic'], g);
  assert.equal(r.errors.length, 0);
  assert.equal(r.warnings.length, 2);
  assert.deepEqual(r.focuses.map(f => f.weight), [1.0, 0.6, 0.3]);
  assert.equal(resolveFocuses(['maintenance'], g).errors.length, 0); // G1-6 selectable
  assert.throws(() => buildPlan(withInput(j => { j.focuses = ['max_strength', 'general_strength']; })));
});

for (const focuses of [
  ['general_strength', 'aerobic_base', 'uphill_endurance'],
  ['aerobic_base', 'uphill_endurance', 'general_strength'],
  ['max_strength', 'upper_hypertrophy', 'aerobic_base'],
  ['general_hypertrophy', 'aerobic_base'],
  ['endurance', 'peak_aerobic', 'max_strength'],
  ['maintenance'],
]) {
  for (const lt of [null, 135, 170]) {
    test(`plan invariants: ${focuses.join('+')} LT=${lt}`, () => {
      const plan = buildPlan(withInput(j => { j.focuses = focuses; j.athlete.ltBpm = lt; }));
      const W = plan.weeks;
      // D1: 3+1+3+1
      assert.deepEqual(W.map(w => w.type), ['build', 'build', 'build', 'recovery', 'build', 'build', 'build', 'recovery']);
      let consecutive = 0;
      for (let i = 1; i < 8; i++) {
        const prev = W[i - 1], cur = W[i];
        if (cur.type === 'build') {
          const base = prev.type === 'recovery' ? W[i - 2].endurance.totalMin : prev.endurance.totalMin;
          const ch = cur.endurance.totalMin / base - 1;
          assert.ok(ch <= 0.10 + 1e-9, `P1 week ${i + 1}: ${ch}`);
          consecutive = ch > 0 ? consecutive + 1 : consecutive;
          assert.ok(consecutive <= 3, 'P2');
        } else {
          consecutive = 0;
          const ratio = cur.endurance.totalMin / prev.endurance.totalMin;
          assert.ok(ratio >= 0.4 && ratio <= 0.6, `P6 week ${i + 1}: ${ratio}`);
        }
      }
      for (const w of W) {
        const longShare = w.endurance.longMin / w.endurance.totalMin;
        if (w.type === 'build') assert.ok(longShare >= 0.30 - 0.03 && longShare <= 0.40 + 0.03, `P9 ${longShare}`);
        else assert.ok(Math.abs(longShare - 0.40) <= 0.05, `P8 ${longShare}`);
        const S = allSessions(w);
        // Gate
        if (!plan.gate.z3Allowed) {
          assert.ok(!S.some(s => s.kind === 'z3' || s.kind === 'z4'), 'no Z3/Z4 while gate closed');
          assert.ok(S.filter(s => s.kind === 'hill_sprints').length <= 1, 'E6 one higher-intensity session');
        }
        if (w.type === 'recovery') assert.ok(S.filter(s => ['z3', 'z4', 'hill_sprints'].includes(s.kind)).length <= 1, 'P7');
        // 72 h between hard sessions (E15, M5, C9), including across the week boundary
        const hardDays = [...new Set(S.filter(s => s.hard).map(s => s.day))];
        for (let a = 0; a < hardDays.length; a++) for (let b = a + 1; b < hardDays.length; b++) {
          assert.ok(circGap(hardDays[a], hardDays[b]) >= 3, `72 h rule: ${hardDays}`);
        }
        // C9: hard endurance sits on a heavy-leg day when there are enough lifting days
        for (const d of hardDays) {
          if (plan.strengthDays.length >= hardDays.length) assert.ok(plan.strengthDays.includes(d), 'C9 co-location');
        }
        // R4 and R3 per session; R18 beginner RPE cap; R7 RPE step
        for (const s of S.filter(x => x.kind === 'strength')) {
          assert.ok(s.heavySets < 15, 'R4');
          for (const l of s.lifts) {
            assert.ok(l.sets >= 2 && l.sets <= 5, 'R3');
            if (l.rpe != null) assert.ok(l.rpe <= 9, 'R18');
          }
        }
        // HA-T5: strength first means at most 4 running days
        if (['strength', 'hypertrophy'].includes(plan.focuses[0].family)) {
          const runDays = new Set(S.filter(s => s.footBorne).map(s => s.day));
          assert.ok(runDays.size <= 4, `HA-T5: ${[...runDays]}`);
        }
        // Daily time limit
        for (const d of w.days) {
          const mins = d.sessions.reduce((a, s) => a + s.minutes, 0);
          assert.ok(mins <= 240, `day over budget ${mins}`);
          if (!d.training) assert.equal(d.sessions.length, 0);
        }
        // C8 fallback present on every foot-borne session
        for (const s of S.filter(x => x.footBorne)) assert.equal(s.fallback.mode, 'bike');
      }
    });
  }
}

test('J1: strength days spaced as widely as possible; 96 h on at least one side', () => {
  const p = pickStrengthDays([0, 1, 2, 3, 4], 2);
  assert.deepEqual(p.days, [0, 4]);
  assert.deepEqual(p.gapsDays.sort(), [3, 4]);
  const all7 = pickStrengthDays([0, 1, 2, 3, 4, 5, 6], 2);
  assert.equal(Math.max(...all7.gapsDays), 4);
});

test('R6/R7/R12: max strength starts RPE 7, +1 per week, deload 70% then 50%', () => {
  const plan = buildPlan(withInput(j => { j.focuses = ['max_strength', 'aerobic_base']; }));
  const lift = w => plan.weeks[w].days.flatMap(d => d.sessions).find(s => s.kind === 'strength').lifts[0];
  assert.deepEqual([0, 1, 2].map(w => lift(w).rpe), [7, 8, 9]);
  assert.deepEqual([4, 5, 6].map(w => lift(w).rpe), [7, 8, 9]); // C7 same phase
  for (const w of [0, 1, 2, 4, 5, 6]) assert.ok(lift(w).pctE1RM >= 80 && lift(w).pctE1RM <= 92.5, 'R1');
  const dl = plan.weeks[3].days.flatMap(d => d.sessions).filter(s => s.kind === 'strength');
  assert.equal(dl[0].lifts[0].sets, lift(2).sets);  // same sets
  assert.equal(dl[0].lifts[0].pctE1RM, Math.round(lift(2).pctE1RM * 0.7 * 10) / 10);
  assert.equal(dl[1].lifts[0].pctE1RM, Math.round(lift(2).pctE1RM * 0.5 * 10) / 10);
  assert.ok(plan.weeks[4].strength.recalibrate.rules.includes('HA-T2'));
});

test('ME: UA gym table, one a week, dropped in recovery weeks, G3 credit 0.4', () => {
  assert.equal(ME_TABLE.length, 12);
  assert.equal(meWorkout(3, 84).addedLoadKg, 8.5);
  assert.equal(meWorkout(12, 84).addedLoadKg, 17);
  assert.equal(meWorkout(20, 84).number, 12);
  const plan = buildPlan(john());
  const me = plan.weeks.map(w => allSessions(w).filter(s => s.kind === 'me').map(s => s.number));
  assert.deepEqual(me, [[1], [2], [3], [], [4], [5], [6], []]);
  assert.equal(plan.weeks[0].strength.muscles.quads.meCredit, 9.6); // 6 sets x 4 exercises x 0.4
  // M2: more than 12 days since last ME repeats the previous workout
  const p2 = buildPlan(withInput(j => { j.athlete.meWorkoutsDone = 5; j.athlete.daysSinceLastMe = 20; }));
  assert.equal(allSessions(p2.weeks[0]).find(s => s.kind === 'me').number, 5);
  // M7: skimo racer drops ME once Z3 starts
  const p3 = buildPlan(withInput(j => { j.athlete.ltBpm = 135; }));
  assert.ok(!p3.weeks.some(w => allSessions(w).some(s => s.kind === 'me')));
});

test('Hypertrophy: MEV start, +2 sets/week x weight, MV deload, beginner ceiling', () => {
  const plan = buildPlan(withInput(j => { j.focuses = ['general_hypertrophy', 'aerobic_base']; }));
  const q = plan.weeks.map(w => w.strength.muscles.chest.target);
  assert.equal(q[0], LANDMARKS.chest.mev);
  assert.equal(q[1] - q[0], 2);
  assert.equal(q[3], LANDMARKS.chest.mv);
  assert.equal(q[4], LANDMARKS.chest.mev);           // H1: new mesocycle restarts at MEV
  for (const w of plan.weeks) for (const [m, v] of Object.entries(w.strength.muscles)) assert.ok(v.target <= LANDMARKS[m].mavTop);
  // C3: endurance first means HA dose
  const ha = buildPlan(withInput(j => { j.focuses = ['aerobic_base', 'upper_hypertrophy']; }));
  assert.equal(ha.weeks[0].strength.muscles.chest.target, 6);
  assert.ok(ha.weeks[0].strength.muscles.chest.rules.includes('C3'));
});

test('E9/E11: with the gate open Z3 starts near 5% and grows at most 10% a week', () => {
  const plan = buildPlan(withInput(j => { j.athlete.ltBpm = 135; j.focuses = ['endurance', 'aerobic_base']; }));
  const b = plan.weeks.filter(w => w.type === 'build').map(w => w.endurance.z3Pct);
  assert.ok(Math.abs(b[0] - 5) < 0.6);
  for (let i = 1; i < b.length; i++) assert.ok(b[i] / b[i - 1] <= 1.115, 'E9 (display rounded to 0.1%)');
  assert.ok(b.every(x => x <= 10));
});

test('P3/P4: when volume and Z3 both rise, combined increase stays under 15%', () => {
  const plan = buildPlan(withInput(j => { j.athlete.ltBpm = 135; j.focuses = ['endurance', 'aerobic_base']; }));
  for (let i = 1; i < 8; i++) {
    const w = plan.weeks[i], p = plan.weeks[i - 1];
    if (w.type !== 'build' || p.type !== 'build') continue;
    const vol = w.endurance.totalMin / p.endurance.totalMin - 1;
    const z3 = w.endurance.z3Pct / p.endurance.z3Pct - 1;
    if (vol > 0 && z3 > 0) assert.ok(vol + z3 < 0.15 + 0.01, `week ${i + 1}: ${vol} + ${z3}`);
  }
});

test('J3: weekly endurance never exceeds 9 h, even after many cycles (J6)', async () => {
  const { nextCycleInput } = await import('../../engine/index.js');
  let input = withInput(j => { j.athlete.currentWeeklyMinutes = 400; j.focuses = ['aerobic_base', 'general_strength']; j.availability.trainingDays = [0, 1, 2, 3, 4, 5, 6]; });
  let maxSeen = 0;
  for (let c = 0; c < 6; c++) {
    const plan = buildPlan(input);
    for (const w of plan.weeks) maxSeen = Math.max(maxSeen, w.endurance.totalMin);
    input = nextCycleInput(plan).input;
  }
  assert.equal(maxSeen, 540);
});

test('J6: next cycle continues volume, ME number and resets after a long break (P11, M2)', async () => {
  const { nextCycleInput } = await import('../../engine/index.js');
  const plan = buildPlan(john());
  const next = nextCycleInput(plan).input;
  assert.equal(next.athlete.currentWeeklyMinutes, plan.weeks[6].endurance.totalMin);
  assert.equal(next.athlete.meWorkoutsDone, 6);
  const p2 = buildPlan(next);
  assert.equal(allSessions(p2.weeks[0]).find(s => s.kind === 'me').number, 7);
  const afterBreak = nextCycleInput(plan, { weeksOff: 6 }).input;
  assert.ok(afterBreak.athlete.currentWeeklyMinutes < plan.weeks[6].endurance.totalMin * 0.6);
  // M10: after a long break the base restarts, so ME waits 4 weeks; M2 then repeats the last workout
  const ab = buildPlan(afterBreak);
  assert.ok(!allSessions(ab.weeks[0]).some(s => s.kind === 'me'));
  assert.equal(allSessions(ab.weeks[4]).find(s => s.kind === 'me').number, 6);
});

test('J4: pinned Mon/Thu lifting days are honoured; invalid pins fall back', () => {
  const p = buildPlan(withInput(j => { j.availability.strengthDays = [0, 3]; }));
  assert.deepEqual(p.strengthDays, [0, 3]);
  const bad = buildPlan(withInput(j => { j.availability.strengthDays = [0, 1]; }));
  assert.notDeepEqual(bad.strengthDays, [0, 1]);
  assert.ok(bad.notes.some(n => n.rules.includes('J4')));
});

test('J5: assisted pull-up anchored at 35 kg assistance, less assistance as load rises, more on deload', () => {
  const plan = buildPlan(john());
  const pu = w => plan.weeks[w].days.flatMap(d => d.sessions).find(s => s.key === 'A').lifts.find(l => l.lift === 'pullup');
  assert.equal(pu(0).assistKg, 35);
  assert.ok(pu(2).assistKg <= pu(1).assistKg && pu(1).assistKg <= pu(0).assistKg);
  assert.ok(pu(3).assistKg > pu(0).assistKg);
  assert.ok(pu(0).rules.includes('J5'));
});

test('J7: session time check pairs sets before cutting; switch respected; sets never below 2', async () => {
  const { fitSession, estimateMinutes } = await import('../../engine/index.js');
  const plan = buildPlan(john());
  for (const w of plan.weeks) for (const s of allSessions(w).filter(x => x.kind === 'strength')) {
    assert.ok(s.minutes <= 60 || s.timeCheck.notes.some(n => n.includes('Cannot fit')), `over budget ${s.minutes}`);
    assert.ok(s.timeCheck.rules.includes('J7'));
    assert.equal(s.slot, 'morning');
  }
  const big = { lifts: [
    { name: 'Squat', lower: true, sets: 5 }, { name: 'Bench', sets: 5 }, { name: 'Row', sets: 5 }],
    accessories: [{ name: 'Curl', sets: 4 }, { name: 'Pushdown', sets: 4 }] };
  const raw = estimateMinutes(big);
  const auto = fitSession(big, 60);
  assert.ok(raw > 60);
  assert.equal(auto.paired, true);                 // paired first
  assert.ok(auto.minutes <= 60);
  const never = fitSession(big, 60, { pairMode: 'never' });
  assert.equal(never.paired, false);
  assert.ok(never.heavySets + never.accessories.reduce((a, x) => a + x.sets, 0) < auto.heavySets + auto.accessories.reduce((a, x) => a + x.sets, 0)); // more cut without pairing
  const fits = fitSession({ lifts: [{ name: 'Squat', lower: true, sets: 3 }] }, 60);
  assert.equal(fits.paired, false);                // no switch when it already fits
  const tiny = fitSession(big, 20, { pairMode: 'never' });
  for (const l of tiny.lifts) assert.ok(l.sets >= 2);
  assert.equal(tiny.lifts[0].sets, 2);
});

test('J7: hypertrophy plan in 60 min switches to alternating sets', () => {
  const plan = buildPlan(withInput(j => { j.focuses = ['general_hypertrophy', 'max_strength', 'aerobic_base']; }));
  const s = allSessions(plan.weeks[2]).filter(x => x.kind === 'strength');
  assert.ok(s.some(x => x.paired));
  for (const x of s) assert.ok(x.minutes <= 60);
});

test('M10: ME waits for 4 base weeks, then runs 8 workouts and stops; outdoor is the default (J19)', () => {
  const fresh = buildPlan(withInput(j => { j.athlete.baseWeeksBefore = 0; }));
  const me = fresh.weeks.map(w => allSessions(w).filter(s => s.kind === 'me').map(s => s.number));
  assert.deepEqual(me, [[], [], [], [], [1], [2], [3], []]);
  assert.ok(fresh.weeks[0].notes.some(n => n.rules.includes('M10')));
  const late = buildPlan(withInput(j => { j.athlete.meWorkoutsDone = 6; }));
  const nums = late.weeks.map(w => allSessions(w).filter(s => s.kind === 'me').map(s => s.number));
  assert.deepEqual(nums, [[7], [8], [9], [], [10], [11], [12], []]);   // J23: on until the Z3 gate opens
  assert.ok(late.weeks[2].notes.some(n => n.rules.includes('J23')));
  const w9 = allSessions(late.weeks[2]).find(x => x.kind === 'me');
  assert.equal(w9.gym.number, 9);
  assert.equal(w9.outdoor.workMin, 40);
  const later = buildPlan(withInput(j => { j.athlete.meWorkoutsDone = 14; }));
  assert.equal(allSessions(later.weeks[0]).find(x => x.kind === 'me').gym.number, 12);   // repeats 12
  const s = allSessions(buildPlan(john()).weeks[0]).find(x => x.kind === 'me');
  assert.equal(s.mode, 'outdoor');
  assert.equal(s.outdoor.workMin, 16);
  assert.deepEqual(s.outdoor.packKg, [8.5, 12.5]);
  assert.equal(s.gym.number, 1);
  assert.ok(s.rules.includes('M3') && s.rules.includes('J19'));
});

test('J16: race switch: taper-only puts taper and race week before the date, then a recovery week', () => {
  const p = buildPlan(withInput(j => { j.startDate = '2026-12-14'; j.race = { mode: 'taper', date: '2027-01-23' }; }));
  assert.deepEqual(p.weeks.map(w => w.type), ['build', 'build', 'build', 'recovery', 'taper', 'race', 'recovery', 'recovery']);
  assert.ok(p.weeks.every(w => w.phase !== 'precomp'));
  const race = p.weeks[5];
  assert.equal(race.raceDay, 5);
  const ss = allSessions(race);
  assert.ok(ss.some(s => s.kind === 'race' && s.day === 5));
  assert.ok(!ss.some(s => s.kind === 'strength' || s.kind === 'me' || s.kind === 'long'));
  assert.ok(ss.filter(s => s.kind === 'easy').every(s => s.zone === 'Recovery'));
  assert.equal(race.endurance.totalMin, 90);
  const taper = p.weeks[4];
  assert.equal(taper.endurance.totalMin, Math.round(p.weeks[2].endurance.totalMin * 0.6 / 5) * 5);
  assert.ok(!allSessions(taper).some(s => s.kind === 'strength'));
  assert.ok(taper.notes.some(n => n.rules.includes('K9')));
});

test('J16: full UA marks the 8 weeks before the taper as precompetition with one lifting session (K1)', () => {
  const p = buildPlan(withInput(j => { j.startDate = '2026-12-14'; j.race = { mode: 'full', date: '2027-02-27' }; }));
  // race week index 10: taper 9, precomp weeks 1..8 -> cycle weeks 2-8
  assert.deepEqual(p.weeks.map(w => w.phase), ['base', 'precomp', 'precomp', 'precomp', 'precomp', 'precomp', 'precomp', 'precomp']);
  const lifts = allSessions(p.weeks[1]).filter(s => s.kind === 'strength');
  assert.equal(lifts.length, 1);
  assert.deepEqual(lifts[0].lifts.map(l => l.lift), ['squat', 'rdl', 'bench', 'pullup']);
  assert.ok(p.weeks[1].notes.some(n => n.rules.includes('K1') && /LT/.test(n.message)));
  // with an LT, Z3 starts in precompetition even with ADS (E7) and leg ME is dropped (M7)
  const q = buildPlan(withInput(j => { j.startDate = '2026-12-14'; j.athlete.ltBpm = 150; j.race = { mode: 'full', date: '2027-02-27' }; }));
  assert.ok(allSessions(q.weeks[1]).some(s => s.kind === 'z3'));
  assert.ok(!allSessions(q.weeks[1]).some(s => s.kind === 'me'));
  // no race: unchanged default
  const n = buildPlan(withInput(j => { j.startDate = '2026-12-14'; j.race = { mode: 'none', date: '2027-02-27' }; }));
  assert.deepEqual(n.weeks.map(w => w.type), ['build', 'build', 'build', 'recovery', 'build', 'build', 'build', 'recovery']);
});

test('J17: in season, lower-body lifts once a week at 2 sets, upper body twice', () => {
  const p = buildPlan(withInput(j => { j.availability.inSeason = true; }));
  const w = p.weeks[0];
  const ss = allSessions(w).filter(s => s.kind === 'strength');
  assert.equal(ss.length, 2);
  const lower = ss.flatMap(s => s.lifts.filter(l => l.lower));
  assert.deepEqual(lower.map(l => l.lift).sort(), ['rdl', 'squat']);
  assert.ok(lower.every(l => l.sets === 2));
  assert.equal(ss.filter(s => s.heavyLower).length, 1);
  assert.equal(ss.flatMap(s => s.lifts).filter(l => l.lift === 'bench').length, 2);
});

test('J19: your own outdoor ME steps; J21: steeper easy and long sessions, recovery flatter', () => {
  const p = buildPlan(withInput(j => { j.athlete.outdoorMeSteps = [[2, 8], [2, 8], [2, 10]]; }));
  const me = p.weeks.map(w => allSessions(w).find(s => s.kind === 'me')).filter(Boolean);
  assert.deepEqual(me.map(s => s.outdoor.workMin), [16, 16, 20, 20, 20, 20]);   // last step repeats
  const ss = allSessions(buildPlan(john()).weeks[0]);
  const easy = ss.find(s => s.kind === 'easy' && /^Z/.test(s.zone));
  assert.ok(easy.terrain && /12-15%/.test(easy.terrain.text) && easy.terrain.rules.includes('E28'));
  const rec = ss.find(s => s.kind === 'easy' && /^Recovery/.test(s.zone));
  assert.ok(rec.terrain.rules.includes('E30'));
  assert.ok(ss.find(s => s.kind === 'long').terrain);
});
