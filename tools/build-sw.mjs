// Writes sw.js with the full list of app files and a cache name derived from their content,
// so every change to any file ships a new cache on the phone. Run before uploading: node tools/build-sw.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const list = ['index.html', 'app.js', 'app.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
for (const dir of ['engine', 'lib']) for (const f of readdirSync(new URL(dir + '/', root)).sort()) if (/\.js$/.test(f)) list.push(`${dir}/${f}`);
const h = createHash('sha256');
for (const f of list) h.update(f).update(readFileSync(new URL(f, root)));
const cache = 'skimo-pwa-' + h.digest('hex').slice(0, 10);
const tpl = readFileSync(new URL('tools/sw-template.js', root), 'utf8');
writeFileSync(new URL('sw.js', root), tpl.replace('__CACHE__', cache).replace('__ASSETS__', JSON.stringify(['./', ...list.map(f => './' + f)], null, 1)));
console.log(`sw.js: ${cache}, ${list.length + 1} files`);
