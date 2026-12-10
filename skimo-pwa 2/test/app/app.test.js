import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDecimal, fmtDecimal, verticalFrom } from '../../lib/num.js';
import { emptyState, startCycle, weekView, toggleShift, restartFromWeek, sessionLog, currentPos, planFor, rebuildCycle } from '../../lib/model.js';
import { importV2 } from '../../lib/import-v2.js';
import { proposeStarts, applyStarts } from '../../lib/e1rm.js';
import { allRules, rule } from '../../engine/index.js';
import { swappedLift, activeSwap } from '../../lib/swaps.js';

const backup = () => JSON.parse(readFileSync(new URL('../../tools/sample-v2-backup.json', import.meta.url), 'utf8'));
const fresh = (start = '2026-12-07') => { const s = emptyState('2026-12-10'); importV2(s, backup()); startCycle(s, { start }); return s; };

test('decimals accept comma and point', () => {
  assert.equal(parseDecimal('6,5'), 6.5);
  assert.equal(parseDecimal('6.5'), 6.5);
  assert.equal(parseDecimal(' 12,25 '), 12.25);
  assert.equal(parseDecimal(',5'), 0.5);
  assert.equal(parseDecimal(''), null);
  assert.ok(Number.isNaN(parseDecimal('7,5x')));
  assert.ok(Number.isNaN(parseDecimal('1,2,3')));
  assert.equal(fmtDecimal(6.5), '6,5');
  assert.equal(verticalFrom(6.5, 7.5), 488);
});

test('import carries maxes, AeT, shifts and history', () => {
  const s = fresh();
  assert.equal(s.profile.athlete.e1RM.squat, 61.1);
  assert.equal(s.profile.athlete.e1RM.row, 42.4);
  assert.equal(s.profile.athlete.aetBpm, 125);
  assert.deepEqual(s.profile.athlete.assisted.pullup, { assistKg: 40, reps: 8, sets: 3 });
  assert.deepEqual(s.profile.focuses, ['general_strength', 'aerobic_base', 'uphill_endurance']);
  assert.ok(s.shifts['2026-11-10'] && s.shifts['2026-09-28']);
  assert.ok(s.imported.sessions.length >= 10);
  assert.equal(s.cycle.n, 3);
});

test('24h shift: shift day lift only, day after walk only, day before no hard or long', () => {
  const s = fresh();
  toggleShift(s, '2026-12-15', '2026-12-10'); // Tue of week 2
  const v = weekView(s, 2);
  const kinds = d => v.days[d].sessions.map(x => x.kind);
  assert.ok(kinds(1).every(k => k === 'strength'));
  assert.deepEqual(kinds(2), ['walk']);
  assert.ok(!kinds(0).some(k => ['me', 'z3', 'z4', 'hill_sprints', 'long'].includes(k)));
  // Nothing hard vanished silently: it either moved or a note says it was dropped
  assert.ok(v.days.some(d => d.sessions.some(x => x.kind === 'me')) || v.notes.some(n => /dropped/.test(n.message)));
  assert.ok(v.notes.every(n => n.rules.every(id => rule(id))));
  // Unmarking restores the engine layout
  toggleShift(s, '2026-12-15', '2026-12-10');
  assert.equal(s.overrides[2], undefined);
});

test('shift never moves logged or past days', () => {
  const s = fresh();
  sessionLog(s, '2026-12-14', 'SA').lifts = { squat: { sets: [true] } };
  const before = JSON.stringify(weekView(s, 2).days[0].sessions);
  toggleShift(s, '2026-12-14', '2026-12-10');
  assert.equal(JSON.stringify(weekView(s, 2).days[0].sessions), before);
});

test('Sunday shift makes the next Monday a recovery day', () => {
  const s = fresh();
  toggleShift(s, '2026-12-13', '2026-12-10');
  const v = weekView(s, 2);
  assert.deepEqual(v.days[0].sessions.map(x => x.kind), ['walk']);
});

test('restart from week keeps logs and moves the start', () => {
  const s = fresh();
  sessionLog(s, '2026-12-08', 'E11m0').done = true;
  restartFromWeek(s, 2, '2026-12-14', '2026-12-10');
  assert.equal(s.cycle.start, '2026-12-07');
  restartFromWeek(s, 4, '2026-12-14', '2026-12-10');
  assert.equal(s.cycle.start, '2026-11-23');
  assert.deepEqual(currentPos(s, '2026-12-14'), { week: 4, day: 0 });
  assert.ok(s.logs['2026-12-08'].sessions.E11m0.done);
});

test('recalibration restarts at the RPE 7 load, no formula (J13, SMS p.29)', () => {
  const s = fresh();
  const plan = planFor(s);
  const p7 = { reps: 5, rpe: 7, deload: false }, p8 = { reps: 5, rpe: 8, deload: false };
  sessionLog(s, '2026-12-07', 'SA').lifts = { squat: { tap: 'on_target', loadKg: 50, presc: p7 }, bench: { tap: 'had_more', loadKg: 42.5, presc: p7 } };
  sessionLog(s, '2026-12-21', 'SA').lifts = { squat: { tap: 'grindy', loadKg: 52.5, presc: p8 } };      // not RPE 7: ignored
  sessionLog(s, '2026-12-28', 'SA').lifts = { squat: { tap: 'on_target', loadKg: 30, presc: { ...p7, deload: true } } }; // deload: ignored
  const p = proposeStarts(s, plan, '2026-12-31');
  assert.equal(p.squat.startLoad, 50);
  assert.equal(p.squat.feel, 'ok');
  assert.equal(p.bench.feel, 'light');
  assert.equal(p.rdl, undefined);
  applyStarts(s, { squat: { startLoad: 55, pct: p.squat.pct } }, '2026-12-31');
  assert.equal(s.profile.athlete.e1RM.squat, 68.8);
  rebuildCycle(s);
  const wk1 = planFor(s).weeks[0].days.flatMap(d => d.sessions).flatMap(x => x.lifts || []).find(l => l.lift === 'squat');
  assert.equal(wk1.loadKg, 55);                      // week 1 now prescribes exactly the chosen start load
  assert.deepEqual(proposeStarts(s, planFor(s), '2026-12-31'), {}); // nothing new since the recalibration
});

test('every rule has a source and quote; app rules J8-J13 exist', () => {
  for (const r of allRules()) assert.ok(r.source && r.quote && r.where, r.id);
  for (const id of ['J8', 'J9', 'J10', 'J11', 'J12', 'J13']) assert.equal(rule(id).source, 'John');
});

test('exercise swap keeps sets/reps/RPE, uses its own load (J14)', () => {
  const s = fresh();
  assert.equal(s.profile.swaps.row, 'cable_row');             // imported from v2's cable row
  const plan = planFor(s);
  const sb = plan.weeks[0].days.flatMap(d => d.sessions).find(x => x.key === 'B');
  const row = sb.lifts.find(l => l.lift === 'row');
  const sw = swappedLift(s, row, 'cable_row', 80);
  assert.equal(sw.name, 'Cable row');
  assert.equal(sw.sets, row.sets); assert.equal(sw.reps, row.reps); assert.equal(sw.rpe, row.rpe);
  assert.equal(sw.loadKg, Math.round(42.4 * row.pctE1RM / 100 / 5) * 5);
  const lp = swappedLift(s, { ...row, lift: 'squat', pctE1RM: 80 }, 'leg_press', 80);
  assert.equal(lp.findLoad, true);                              // no load yet: find it
  const pu = sb.lifts.find(l => l.lift === 'bench');
  assert.ok(swappedLift(s, pu, 'db_bench', 80).rules.includes('HA-T8'));
  // today-only swap wins over the standing one; "plan" exercise today cancels it
  assert.equal(activeSwap(s, 'row', { swapToday: { row: 'db_row' } }), 'db_row');
  assert.equal(activeSwap(s, 'row', { swapToday: { row: 'row' } }), null);
});
