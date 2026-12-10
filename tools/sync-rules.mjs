// Regenerates engine/rules-data.js from engine/rules.json so the engine runs in the browser
// (no fetch, no node:fs) and in Node. Run after editing rules.json: node tools/sync-rules.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = new URL('../engine/rules.json', import.meta.url);
const out = new URL('../engine/rules-data.js', import.meta.url);
const rules = JSON.parse(readFileSync(src, 'utf8'));
writeFileSync(out, '// Generated from rules.json by tools/sync-rules.mjs. Do not edit by hand.\nexport default ' + JSON.stringify(rules, null, 1) + ';\n');
console.log(`rules-data.js: ${rules.length} rules`);
