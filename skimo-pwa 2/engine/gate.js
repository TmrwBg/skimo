import { cite } from './rules.js';

// UA Ten Percent Test gate for Z3 (T5, T6, E6). J2: closed until an LT test exists.
export function intensityGate({ aetBpm, ltBpm }) {
  if (!aetBpm || !ltBpm) {
    return {
      status: 'unknown', spreadPct: null, z3Allowed: false, maxIntensitySessions: 1,
      retestEveryWeeks: 2,
      message: 'No LT test logged, so the Z3 gate stays closed. Do the 30-minute uphill LT test.',
      rules: cite('J2', 'E6', 'T1', 'T2', 'T7'),
    };
  }
  const hi = Math.max(aetBpm, ltBpm), lo = Math.min(aetBpm, ltBpm);
  const spreadPct = (hi / lo - 1) * 100;                 // T6: higher divided by lower
  const ads = spreadPct > 10;                             // T5
  return {
    status: ads ? 'ads' : 'open',
    spreadPct: Math.round(spreadPct * 10) / 10,
    z3Allowed: !ads,
    maxIntensitySessions: ads ? 1 : 2,                    // E6
    retestEveryWeeks: 2,                                  // T7
    message: ads
      ? `Spread ${spreadPct.toFixed(1)}% is over 10%: aerobic deficiency. Z3 is delayed; at most one higher-intensity session a week.`
      : `Spread ${spreadPct.toFixed(1)}% is 10% or less: Z3 may start at about 5% of weekly volume.`,
    rules: cite('T5', 'T6', 'E6', 'T7', ...(ads ? ['E4'] : ['E9'])),
  };
}
