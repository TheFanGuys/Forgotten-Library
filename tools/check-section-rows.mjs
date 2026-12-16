#!/usr/bin/env node
// Checks that every pick in section-rows.js is really on its page:  node tools/check-section-rows.mjs
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
globalThis.window = {}; (0, eval)(read('section-rows.js'));
const list = f => { const x = JSON.parse(read(f)); return Array.isArray(x) ? x : Object.values(x).find(Array.isArray); };
const d = JSON.parse(read('data/documents.json'));
const pages = {
  documents: [...d.news, ...d.documents].map(x => x.id),
  censored: [...read('censored.html').matchAll(/<article id="([^"]+)"/g)].map(m => m[1]),
  treaties: [...list('data/treaty-reference.json'), ...list('data/current-events.json')].map(x => x.id),
  studies: list('data/studies.json').map(x => x.id)
};
let bad = 0;
for (const [page, rows] of Object.entries(window.ForgottenRows)) {
  const ids = new Set(pages[page]); let picks = 0;
  for (const r of rows) { const seen = new Set(); for (const [id, why] of r.picks) { picks++; if (!ids.has(id) || !why || seen.has(id)) { bad++; console.log(page, '|', r.title, '|', id, !ids.has(id) ? 'is not on the page' : seen.has(id) ? 'is listed twice' : 'has no reason'); } seen.add(id); } }
  console.log(`${page}: ${rows.length} rows, ${picks} picks`);
}
process.exit(bad ? 1 : 0);
