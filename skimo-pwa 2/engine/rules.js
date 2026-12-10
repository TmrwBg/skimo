// Rule registry. Every number or choice the engine makes is tagged with rule ids
// through cite(); an unknown id throws, so nothing untraceable can enter a plan.
// rules-data.js is generated from rules.json (tools/sync-rules.mjs) so this runs in a browser too.
import RULES from './rules-data.js';

const BY_ID = new Map(RULES.map(r => [r.id, r]));

export function cite(...ids) {
  for (const id of ids) {
    if (!BY_ID.has(id)) throw new Error(`Unknown rule id: ${id}`);
  }
  return ids;
}

export const rule = id => BY_ID.get(id);
export const allRules = () => RULES.slice();
