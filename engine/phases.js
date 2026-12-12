import { cite } from './rules.js';

// D1, P5: the default 8-week cycle.
export const WEEK_TYPES = ['build', 'build', 'build', 'recovery', 'build', 'build', 'build', 'recovery'];

const toUTC = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);
const addDays = (iso, k) => new Date(toUTC(iso) + k * 86400000).toISOString().slice(0, 10);

/**
 * Week types for the cycle, with the race date switch applied (J16).
 * input.race = { mode: 'none' | 'full' | 'taper', date: 'YYYY-MM-DD' }, input.startDate = cycle Monday.
 * Returns [{ type: build|recovery|taper|race, phase: base|precomp|race, raceDay?, rules }] (8 weeks)
 * and notes for the plan.
 */
export function weekTypes(input) {
  const weeks = WEEK_TYPES.map(type => ({ type, phase: 'base', rules: cite('D1', 'P5') }));
  const notes = [];
  const race = input.race;
  if (!race || !race.mode || race.mode === 'none') return { weeks, notes, race: null };
  if (!race.date || !input.startDate) {
    notes.push({ message: 'Race switch is on but has no date yet: planning base weeks.', rules: cite('J16') });
    return { weeks, notes, race: null };
  }
  const n = daysBetween(input.startDate, race.date);
  const raceWeek = Math.floor(n / 7);        // 0-based week index of race week (may be outside this cycle)
  const raceDay = ((n % 7) + 7) % 7;
  const info = { date: race.date, mode: race.mode, weekIndex: raceWeek, day: raceDay };
  if (n < 0) {
    notes.push({ message: `Race date ${race.date} has passed: planning base weeks. Switch it off or set the next race.`, rules: cite('J16') });
    return { weeks, notes, race: null };
  }
  weeks.forEach((w, i) => {
    if (i === raceWeek) Object.assign(w, { type: 'race', phase: 'race', raceDay, rules: cite('J16', 'K5', 'K10') });
    else if (i === raceWeek - 1) Object.assign(w, { type: 'taper', phase: 'race', rules: cite('J16', 'K4', 'K9') });
    else if (i === raceWeek + 1) Object.assign(w, { type: 'recovery', phase: 'base', rules: cite('J16', 'P6') });
    else if (race.mode === 'full' && i < raceWeek - 1 && raceWeek - i <= 9) {
      // K1: precompetition = the 2 months before the race (8 weeks before the taper week)
      w.phase = 'precomp';
      w.rules = [...w.rules, ...cite('J16', 'K1')];
    }
  });
  if (raceWeek > 7) {
    const pre = raceWeek - 9;
    notes.push({
      message: `Race on ${race.date} is after this cycle. ` +
        (race.mode === 'full'
          ? (pre >= 8 ? `Precompetition starts the week of ${addDays(input.startDate, pre * 7)}.` : 'Precompetition has started.')
          : `The taper week starts ${addDays(input.startDate, (raceWeek - 1) * 7)}.`),
      rules: cite('J16', ...(race.mode === 'full' ? ['K1'] : [])),
    });
  }
  return { weeks, notes, race: info };
}
