import { cite } from './rules.js';
import { round } from './util.js';

// UA zones anchored on AeT (top of Z2) and LT (top of Z3). C1: UA zones;
// HA's Tanaka formula (X11) and MAF (T3) only as fallbacks when no test exists.
export function computeZones({ aetBpm, ltBpm, age }) {
  let aet = aetBpm;
  let aetSource = { kind: 'tested', rules: cite('Z1', 'C1') };
  if (!aet) {
    if (!age) throw new Error('Need a tested AeT, or age for the MAF fallback (T3).');
    aet = 180 - age;
    aetSource = { kind: 'estimated (MAF 180 - age)', rules: cite('T3', 'C1') };
  }
  const z1Top = round(aet * 0.9);          // Z2: top of Z1 about 10% below AeT
  const recoveryTop = round(z1Top * 0.8);  // Z3: recovery at least 20% below top of Z1
  const zones = {
    aet, aetSource,
    recovery: { lo: null, hi: recoveryTop, rules: cite('Z3') },
    z1: { lo: recoveryTop, hi: z1Top, rules: cite('Z2') },
    z2: { lo: z1Top, hi: aet, rules: cite('Z1', 'Z2') },
  };
  if (ltBpm) {
    zones.z3 = { lo: aet, hi: ltBpm, rules: cite('Z1') };
    zones.z4 = { lo: ltBpm, hi: null, note: 'about 90-95% of max HR', rules: cite('Z4') };
  } else {
    zones.z3 = null;
    zones.z4 = null;
    zones.missing = { message: 'LT not tested: Z3 and Z4 are undefined. Do the 30-min uphill LT test.', rules: cite('T1', 'T2', 'J2') };
  }
  zones.z5 = { lo: null, hi: null, note: 'bursts under 30-45 s; go by effort, not HR', rules: cite('Z5') };
  return zones;
}
