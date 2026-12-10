import { cite } from './rules.js';

// G4: focus definitions as accepted by John.
export const FOCUS = {
  aerobic_base:        { family: 'endurance',   name: 'Aerobic base' },
  endurance:           { family: 'endurance',   name: 'Endurance', intensity: true },
  uphill_endurance:    { family: 'endurance',   name: 'Uphill endurance', me: true },
  peak_aerobic:        { family: 'endurance',   name: 'Peak aerobic capacity', intensity: true, z4: true },
  max_strength:        { family: 'strength',    name: 'Max strength', scheme: 'max' },
  general_strength:    { family: 'strength',    name: 'General strength', scheme: 'general' },
  general_hypertrophy: { family: 'hypertrophy', name: 'General hypertrophy', regions: ['upper', 'lower'] },
  upper_hypertrophy:   { family: 'hypertrophy', name: 'Upper body hypertrophy', regions: ['upper'] },
  lower_hypertrophy:   { family: 'hypertrophy', name: 'Lower body hypertrophy', regions: ['lower'] },
  maintenance:         { family: 'maintenance', name: 'Maintenance / in season' },
};

export const WEIGHTS = [1.0, 0.6, 0.3]; // G1-2 (John's rule, carried over from v2)

const BLOCKED = [
  ['general_hypertrophy', 'upper_hypertrophy'],
  ['general_hypertrophy', 'lower_hypertrophy'],
  ['max_strength', 'general_strength'],
];

export function resolveFocuses(ids, gate) {
  const errors = [], warnings = [];
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 3) errors.push('Choose one to three focuses.');
  const seen = new Set();
  for (const id of ids || []) {
    if (!FOCUS[id]) errors.push(`Unknown focus: ${id}`);
    if (seen.has(id)) errors.push(`Focus listed twice: ${id}`);
    seen.add(id);
  }
  for (const [a, b] of BLOCKED) {
    if (seen.has(a) && seen.has(b)) {
      errors.push({ message: `${FOCUS[a].name} and ${FOCUS[b].name} train the same thing; pick one.`, rules: cite('G1-4', 'X9') });
    }
  }
  if (errors.length) return { errors, warnings, focuses: [] };

  if (seen.has('lower_hypertrophy') && seen.has('uphill_endurance')) {
    warnings.push({ message: 'Lower-body hypertrophy adds leg mass, which UA advises against for uphill athletes.', rules: cite('G1-5', 'C10', 'S3') });
  }
  if (seen.has('peak_aerobic') && !gate.z3Allowed) {
    warnings.push({ message: 'Peak aerobic capacity needs the Z3 gate open first. Z4 work is held back until then.', rules: cite('G1-5', 'E6', 'E11') });
  }
  const focuses = ids.map((id, i) => ({ id, ...FOCUS[id], rank: i + 1, weight: WEIGHTS[i], rules: cite('G1-2', 'HA-T3') }));
  return { errors, warnings, focuses };
}

// Highest weight among focuses of a family (0 if none).
export function familyWeight(focuses, family, pred = () => true) {
  return focuses.filter(f => f.family === family && pred(f)).reduce((m, f) => Math.max(m, f.weight), 0);
}
