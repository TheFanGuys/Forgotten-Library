#!/usr/bin/env node
// Also makes data/censored-list.json from censored.html.
// Makes library.json, the small list of books the pages load instead of catalog.json and the cover lists.
//   node tools/build-library.mjs          write it
//   node tools/build-library.mjs --check  fail if it is out of date (changes nothing)
// Reads catalog.json, historic-covers.js, illustrated-covers.js and the book texts. Never changes them.
// A book's line length lets the reader show a page before the whole book arrives. It is worked out once from the text
// and kept in tools/line-widths.json. Texts come from BOOK_DIRS, shelf clones beside this repo, or the shelf sites.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), check = process.argv.includes('--check');
// The site's scripts are modules without a package.json saying so, so load them from their text.
const load = async f => import('data:text/javascript;base64,' + fs.readFileSync(at(f)).toString('base64'));
const {historicCovers} = await load('historic-covers.js'), {illustratedCovers} = await load('illustrated-covers.js'), {lineWidth} = await load('book-text.js'), {bookUrls} = await load('book-shelves.js');
const catalog = JSON.parse(fs.readFileSync(at('catalog.json'), 'utf8'));

const dirs = (process.env.BOOK_DIRS || '').split(':').filter(Boolean);
for (const d of fs.readdirSync(path.dirname(root))) if (/^forgotten-library-books-\d$/i.test(d)) dirs.push(path.join(path.dirname(root), d, 'books'));
async function bytes(id, name) {
  for (const d of dirs) if (fs.existsSync(path.join(d, name))) return fs.readFileSync(path.join(d, name));
  for (const url of bookUrls(id, name)) if (/^https:/.test(url)) { try { const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer()); } catch {} }
  throw Error('no text');
}
// Same steps as book-load.js.
async function measure(b) {
  const files = []; for (const n of b.parts || ['pg' + b.id + '.txt.gz']) files.push(await bytes(b.id, n));
  const s = new TextDecoder().decode(zlib.gunzipSync(Buffer.concat(files)));
  const a = s.match(/^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m), e = s.match(/^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m);
  const parts = s.slice(a.index + a[0].length, e.index).trim().split(/\r?\n\s*\r?\n/).filter(x => x.trim());
  return [Math.ceil(parts.length / 50), lineWidth(parts)];
}
const keep = at('tools/line-widths.json'), known = fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep, 'utf8')) : {}, widths = {};
let unread = 0;
for (const b of catalog) {
  // [text version, pages, line length]
  const mark = String(b.sha256 || b.bytes || '').slice(0, 8); let w = known[b.id];
  if (!w || w[0] !== mark) {
    w = null;
    if (!check) try { w = [mark, ...await measure(b)]; } catch { unread++; console.log('Could not read the text of', b.id, '(the reader will wait for the whole book)'); }
  }
  if (w) widths[b.id] = w;
}

const rows = catalog.map(b => {
  const id = String(b.id), r = {id, title: b.title, author: b.author || undefined, year: Number.isFinite(b.year) ? b.year : undefined, subject: b.subject, words: b.words || undefined};
  if (b.source !== 'https://www.gutenberg.org/ebooks/' + id) r.source = b.source || '';
  if ((b.download || '') !== (b.source || '')) r.download = b.download || '';
  if (b.edition_source && b.edition_source !== b.source) r.edition_source = b.edition_source;
  for (const k of ['parts', 'aliases', 'synopsis', 'facsimile', 'study', 'badge']) if (b[k]) r[k] = b[k];
  const w = widths[id]; if (w) { r.sections = w[1]; r.width = w[2]; }
  const h = historicCovers[id], c = h || illustratedCovers[id];
  if (c) r.c = [c.path.replace(/^assets\//, ''), h?.source || '', h ? (/title page|first page/i.test(h.edition || '') ? 2 : 1) : 0];
  return r;
});
// data/censored-list.json: the Censored page's titles, so Home search can find them without loading that whole page.
const text = s => s.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ({amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' '})[e]).replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).trim();
const censored = [...fs.readFileSync(at('censored.html'), 'utf8').matchAll(/<article id="([^"]+)"[^>]*? data-room="([^"]*)" data-sub="([^"]*)"[\s\S]*?<\/article>/g)].map(m => [m[1], text(m[0].match(/<h2>([\s\S]*?)<\/h2>/)[1]), text(m[0].match(/<p class="byline">([\s\S]*?)<\/p>/)?.[1] || ''), text(m[2] + ' ' + m[3])]);
const listOut = '[\n' + censored.map(r => JSON.stringify(r)).join(',\n') + '\n]\n', listFile = at('data/censored-list.json');

const out = '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n', file = at('library.json');
if (check) {
  const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === out && fs.existsSync(listFile) && fs.readFileSync(listFile, 'utf8') === listOut;
  console.log(same ? `library.json is current (${rows.length} books).` : 'library.json or data/censored-list.json is out of date. Run: node tools/build-library.mjs');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(file, out);
fs.writeFileSync(listFile, listOut);
fs.writeFileSync(keep, '{\n' + Object.entries(widths).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log(`library.json: ${rows.length} books, ${Math.round(out.length / 1024)} KB, ${unread} texts not read.`);
