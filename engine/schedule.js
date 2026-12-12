import { cite } from './rules.js';
import { DAY_NAMES, fwdGap, round } from './util.js';

const LIFT_MIN = 60;
const MIN_EASY = 20;

// Circular min distance (days) from day d to any day in set.
const distTo = (d, set) => set.length ? Math.min(...set.map(x => Math.min(fwdGap(x, d), fwdGap(d, x)))) : 7;

/** Pick strength days. J1: 96 h per muscle group where possible; G1-1: spacing beats weekday order. */
export function pickStrengthDays(trainingDays, n, pinned) {
  const days = [...trainingDays].sort((a, b) => a - b);
  if (pinned && n === 2 && pinned.length === 2) {
    const [a, b] = [...pinned].sort((x, y) => x - y);
    const g = [fwdGap(a, b), fwdGap(b, a)];
    if (days.includes(a) && days.includes(b) && Math.min(...g) >= 3) return { days: [a, b], gapsDays: g, pinned: true };  // J4, P14
    return { ...pickStrengthDays(trainingDays, n), rejectedPin: pinned };
  }
  if (n <= 1 || days.length < 2) return { days: days.slice(0, Math.max(n, 0) ? 1 : 0), gapsDays: [7] };
  let best = null;
  for (let i = 0; i < days.length; i++) for (let j = i + 1; j < days.length; j++) {
    const a = days[i], b = days[j];
    const g = [fwdGap(a, b), fwdGap(b, a)];
    const others = days.filter(d => d !== a && d !== b);
    const longRoom = others.length ? Math.max(...others.map(d => distTo(d, [a, b]))) : 0;
    const score = [Math.min(...g), longRoom, -a];
    if (!best || score[0] > best.score[0] || (score[0] === best.score[0] && (score[1] > best.score[1] || (score[1] === best.score[1] && score[2] > best.score[2])))) {
      best = { days: [a, b], gapsDays: g, score };
    }
  }
  return best;
}

export function capacityPerWeek({ trainingDays, morningMin, afternoonMin }, strengthDays) {
  return trainingDays.reduce((s, d) => s + morningMin + afternoonMin - (strengthDays.includes(d) ? LIFT_MIN : 0), 0);
}

const SPRINT_FIRST = new Set(['hill_sprints', 'z4']);   // X3: top of the spectrum goes first

// J21: steeper easy and long sessions on the treadmill (E28, E29); recovery sessions flatter (E30).
const withTerrain = s => {
  if (!s.footBorne || !['easy', 'long'].includes(s.kind)) return s;
  const recovery = /^Recovery/.test(s.zone || '');
  return { ...s, terrain: recovery
    ? { text: 'Flatter terrain today; treadmill at a gentle incline.', rules: cite('E30', 'J21') }
    : { text: 'Treadmill at 12-15% incline, slower so your HR stays in the zone. Outdoors: hills like your skin tracks.', rules: cite('E28', 'E29', 'J21') } };
};
const withFallback = s0 => { const s = withTerrain(s0); return s.footBorne
  ? { ...s, fallback: { mode: 'bike', message: 'If muscle fatigue makes running or weight-bearing work too much: same zone and duration on the bike. If running hurts, skip running for 3-4 days.', rules: cite('C8', 'HA-T6', 'X7', 'E27') } }
  : s; };

/**
 * Lay out one week. Returns 7 days with ordered sessions and notes.
 */
export function layoutWeek({ avail, strengthDays, strengthSessions, endWeek, strengthFirst, zones }) {
  const { trainingDays, morningMin, afternoonMin } = avail;
  const days = DAY_NAMES.map((name, d) => ({ day: d, name, training: trainingDays.includes(d), sessions: [] }));
  const notes = [];

  // 1. Strength sessions
  strengthSessions.forEach((s, i) => {
    const d = strengthDays[i];
    if (d == null) return;
    days[d].sessions.push({ ...s, title: `Strength ${s.key}${s.paired ? ' (alternating sets)' : ''}` });
  });

  // 2. Hard endurance sessions go on heavy-leg days (C9, X2), else >=72 h from other hard days (E15, M5).
  const hard = [...endWeek.intensity.filter(x => x.hard), ...(endWeek.me ? [endWeek.me] : [])];
  const hardDays = [];
  for (const h of hard) {
    let d = strengthDays.find(sd => !hardDays.includes(sd));
    if (d == null) {
      const cands = trainingDays.filter(x => !hardDays.includes(x) && distTo(x, hardDays) >= 3);
      d = cands.sort((a, b) => distTo(b, hardDays) - distTo(a, hardDays))[0];
    }
    if (d == null || distTo(d, hardDays) < 3) {
      notes.push({ message: `${h.title} dropped: no day at least 72 h from the other hard sessions.`, rules: cite('E15', 'M5', 'C9') });
      continue;
    }
    hardDays.push(d);
    const entry = withFallback({ ...h, rules: [...h.rules, ...cite('C9', 'X2')] });
    if (SPRINT_FIRST.has(h.kind)) days[d].sessions.unshift(entry);    // X3
    else days[d].sessions.push(entry);
  }

  // Race day (J16): the race itself, nothing else that day.
  const raceDay = endWeek.race ? endWeek.race.day : null;
  if (raceDay != null) days[raceDay].sessions.push({ kind: 'race', id: 'RACE', minutes: 0, title: 'Race day', rules: endWeek.race.rules });

  // 3. Long session: furthest from hard days (X2, X4)
  const footDays = new Set();
  let longDay = null;
  const longCands = trainingDays.filter(d => !hardDays.includes(d) && !strengthDays.includes(d));
  const pool = longCands.length ? longCands : trainingDays.filter(d => !hardDays.includes(d));
  if (pool.length && endWeek.longMin > 0) {
    longDay = pool.sort((a, b) => distTo(b, [...hardDays, ...strengthDays]) - distTo(a, [...hardDays, ...strengthDays]) || b - a)[0];
    const cap = morningMin + afternoonMin - (strengthDays.includes(longDay) ? LIFT_MIN : 0);
    const minutes = Math.min(endWeek.longMin, cap);
    if (minutes < endWeek.longMin) notes.push({ message: `Long session capped at ${minutes} min by your available time.`, rules: cite('P9') });
    days[longDay].sessions.push(withFallback({
      kind: 'long', footBorne: true, minutes, zone: endWeek.z2Policy.z2MaxPct >= 100 ? 'Z1-Z2' : 'Z1',
      title: `Long session ${minutes} min, uphill where possible`, rules: [...endWeek.longRules, ...cite('E24', 'X2', 'X4', 'E20')],
    }));
    footDays.add(longDay);
  }
  for (const d of hardDays) if (days[d].sessions.some(s => s.footBorne)) footDays.add(d);

  // 4. Easy volume
  const used = days.flatMap(x => x.sessions).filter(s => s.footBorne).reduce((a, s) => a + s.minutes, 0);
  let easy = Math.max(0, endWeek.totalMin - used);
  const capLeft = d => morningMin + afternoonMin - days[d].sessions.reduce((a, s) => a + (s.minutes || 0), 0);
  let easyDays = trainingDays.filter(d => d !== longDay && !hardDays.includes(d) && !strengthDays.includes(d));
  easyDays.push(...trainingDays.filter(d => d !== longDay && (hardDays.includes(d) || strengthDays.includes(d)) && !easyDays.includes(d)));
  easyDays = easyDays.filter(d => capLeft(d) >= MIN_EASY && d !== raceDay);
  const maxFoot = strengthFirst ? 4 : 7;                                 // HA-T5 when strength is focus 1
  const slots = Math.max(1, Math.min(easyDays.length, Math.ceil(easy / (endWeek.easySessionMin || 45))));
  const chosen = easyDays.slice(0, slots);
  let pickupsPlaced = false;
  for (const d of chosen) {
    if (easy <= 0) break;
    const share = round(Math.min(capLeft(d), Math.max(MIN_EASY, easy / (chosen.length - chosen.indexOf(d)))), 5);
    const minutes = Math.min(share, easy);
    if (minutes < MIN_EASY) continue;
    const dayAfterHard = hardDays.some(h => fwdGap(h, d) === 1);
    const asBike = strengthFirst && !footDays.has(d) && footDays.size >= maxFoot;
    const zone = endWeek.easyZone || (dayAfterHard ? 'Recovery-Z1' : (endWeek.z2Policy.z2MaxPct >= 100 ? 'Z2' : 'Z1'));
    const s = {
      kind: 'easy', footBorne: !asBike, minutes, zone,
      title: `${asBike ? 'Easy bike' : 'Easy run/hike'} ${minutes} min ${zone}`,
      rules: cite('E1', 'E2', 'E20', 'E23', ...(endWeek.easyZone ? ['K9', 'K10'] : []), ...(asBike ? ['HA-T5', 'HA-T6', 'C8'] : ['E24']), ...(dayAfterHard ? ['Z3', 'X1'] : [])),
    };
    if (!pickupsPlaced && endWeek.pickups && !dayAfterHard && !asBike) { s.addOn = endWeek.pickups; pickupsPlaced = true; }
    days[d].sessions.push(withFallback(s));
    if (s.footBorne) footDays.add(d);
    easy -= minutes;
  }
  if (endWeek.pickups && !pickupsPlaced && longDay != null) {
    days[longDay].sessions[days[longDay].sessions.length - 1].addOn = endWeek.pickups;
  }
  if (easy > 4) notes.push({ message: `${Math.round(easy)} min of easy volume did not fit your available time.`, rules: cite('P1') });

  // Order by X3 within the day: sprint-type first, then lifting, then the rest; label time slots.
  for (const day of days) {
    const rank = s => SPRINT_FIRST.has(s.kind) ? 0 : s.kind === 'strength' ? 1 : s.kind === 'easy' || s.kind === 'long' ? 3 : 2;
    day.sessions.sort((a, b) => rank(a) - rank(b));
    let morningLeft = morningMin;
    for (const s of day.sessions) {
      if (s.minutes <= morningLeft) { s.slot = 'morning'; morningLeft -= s.minutes; morningLeft = 0; }
      else s.slot = 'afternoon';
    }
  }
  return { days, notes, hardDays, longDay, footDays: [...footDays].sort() };
}
