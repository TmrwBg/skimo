import { cite } from './rules.js';

// J7: session time check. Time model (engine default, not from a source):
// warm-up incl. potentiation set (R22) 10 min; heavy set incl. rest 3 min; accessory set 2 min;
// deload set 2 min; a heavy set in an alternating pair 2.25 min (45 s work + 90 s rest);
// an accessory set in an alternating pair 1.5 min.
export const TIME = { warmup: 10, heavy: 3, accessory: 2, deload: 2, paired: 2.25, pairedAccessory: 1.5 };

const upperMain = l => !l.lower;

/** Estimate minutes. paired: alternate the upper-body main lifts (and accessories two by two). */
export function estimateMinutes(session, { paired = false, deload = false } = {}) {
  let t = TIME.warmup;
  const lifts = session.lifts || [];
  const acc = session.accessories || [];
  if (deload) return t + [...lifts, ...acc].reduce((a, x) => a + x.sets * TIME.deload, 0);
  for (const l of lifts) t += l.sets * (paired && upperMain(l) ? TIME.paired : TIME.heavy);
  acc.forEach((a, i) => {
    const pairable = paired && (i % 2 === 0 ? i + 1 < acc.length : true);
    t += a.sets * (pairable ? TIME.pairedAccessory : TIME.accessory);
  });
  return Math.round(t);
}

/**
 * Fit a lifting session into budgetMin.
 * pairMode: 'auto' (pair only when over budget, before any cut), 'always', or 'never'.
 * Cuts, if still over: accessory sets first, then main-lift sets down to 2 (R3), lowest-priority lift first;
 * the lower-body lift (heavy leg day, C9) is cut last.
 */
export function fitSession(session, budgetMin, { pairMode = 'auto', deload = false } = {}) {
  const s = JSON.parse(JSON.stringify(session));
  const log = [];
  let paired = pairMode === 'always';
  let est = estimateMinutes(s, { paired, deload });
  if (est > budgetMin && pairMode === 'auto' && !deload) {
    paired = true;
    const e2 = estimateMinutes(s, { paired, deload });
    log.push(`${est} min is over your ${budgetMin} min; switched to alternating sets (${e2} min).`);
    est = e2;
  }
  const cuts = [];
  while (est > budgetMin) {
    const acc = (s.accessories || []).filter(a => a.sets > 1).sort((a, b) => b.sets - a.sets)[0];
    if (acc) { acc.sets -= 1; cuts.push(acc.name); }
    else {
      const order = [...s.lifts].reverse().filter(l => !l.lower && l.sets > 2)
        .concat(s.lifts.filter(l => l.lower && l.sets > 2));
      if (!order.length) break;
      order[0].sets -= 1; cuts.push(order[0].name);
    }
    est = estimateMinutes(s, { paired, deload });
  }
  if (cuts.length) log.push(`Still over, so cut ${cuts.length} set(s): ${[...new Set(cuts)].join(', ')}.`);
  if (est > budgetMin) log.push(`Cannot fit ${budgetMin} min without going under 2 sets per lift (R3); session is ${est} min.`);
  s.paired = paired;
  s.minutes = est;
  s.heavySets = s.lifts.reduce((a, l) => a + l.sets, 0);
  s.timeCheck = { budgetMin, estimateMin: est, paired, notes: log, rules: cite('J7', 'R3', 'R22', ...(cuts.length ? ['HA-T3', 'X9'] : [])) };
  return s;
}
