// The reading page. Addresses look like read.html#read/<book>/<page>/<note>/<panel>?find=words&m=0
// The page numbers and note ids are the same ones the first reader used, so every old link still lands in the same place.
import {lineWidth, isProse, joinLines} from './book-text.js?v=1';
import {bookUrls} from './book-shelves.js?v=shelves-4';
import {findInBook, findInSection, marked, forms, words} from './search.js?v=legal-reference-1';

const $ = id => document.getElementById(id), root = document.documentElement;
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const button = (c, s, go) => { const b = el('button', c, s); b.type = 'button'; b.onclick = go; return b; };
const count = (n, one, many = one + 's') => n.toLocaleString() + ' ' + (n === 1 ? one : many);
const quote = s => '“' + s + '”';
const years = y => Number.isFinite(y) ? (y < 0 ? -y + ' BCE' : String(y)) : '';
const address = (id, page, rest = '') => '#read/' + id + '/' + page + rest;
const preview = /preview/i.test(location.pathname);
$('previewTag').hidden = !preview;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// ---- what the book needs. Covers, notes and picture lists are large, so the text never waits for them.
const once = f => { let p; return () => p ||= f().catch(e => { p = undefined; throw e; }); };
const getCatalog = once(async () => { const r = await fetch('./catalog.json', {cache: 'no-cache'}); if (!r.ok) throw Error('The catalog could not load'); return r.json(); });
const getExtras = once(async () => {
  const [covers, editions, notes, plates, figures, gallery, pdf] = await Promise.all([
    import('./book-covers.js?v=law-1'), import('./book-editions.js?v=law-1'), import('./research-cards.js?v=moths-1'), import('./research-plates.js?v=moths-1'),
    import('./edition-figures.js?v=moths-1'), import('./edition-gallery.js?v=plain-words-1'), import('./book-pdf.js?v=1')]);
  return {bookCover: covers.bookCover, editions: editions.bookEditions, cards: notes.cards, plates: plates.plates, figures: figures.editionFigures, gallery: gallery.editionGallery, pdfButton: pdf.pdfButton};
});
let loaded = null; // {id, promise}
function load(book) {
  if (loaded?.id === book.id) return loaded.promise;
  const promise = (async () => {
    const blobs = [];
    for (const name of book.parts || ['pg' + book.id + '.txt.gz']) {
      let f;
      for (const url of bookUrls(book.id, name)) { try { f = await fetch(url); if (f.ok) break; } catch { f = undefined; } }
      if (!f?.ok) throw Error('This book could not be opened. Check your connection.');
      blobs.push(await f.blob());
    }
    const raw = await new Response(new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const s = new TextDecoder().decode(raw);
    const a = s.match(/^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m), b = s.match(/^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m);
    if (!a || !b) throw Error('This book’s text file is damaged.');
    // Fifty paragraphs to a page. Saved links and notes depend on this, so it must not change.
    const parts = s.slice(a.index + a[0].length, b.index).trim().split(/\r?\n\s*\r?\n/).filter(x => x.trim()), chunks = [];
    for (let i = 0; i < parts.length; i += 50) chunks.push(parts.slice(i, i + 50).join('\n\n'));
    return {chunks, raw, width: lineWidth(parts)};
  })();
  loaded = {id: book.id, promise};
  promise.catch(() => { if (loaded?.promise === promise) loaded = null; });
  return promise;
}

// ---- drawing the text
const CHAPTER = /^(?:chapter|book|part|section|volume|act|lecture|letter|canto|appendix|preface|introduction|contents|index|footnotes|glossary|conclusion|epilogue|prologue)\b/i;
const TABLE = /[^\s.]\s{3,}\S|[│┃|┼├┤┬┴]|[-─=_]{6,}|\.{5,}|(?:\. ){4,}/;
// _italics_ and =bold= are how plain text files mark type.
const MARK = /(?<!\p{L})_(?=\S)([^_]+?)_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}=])=(?=[^\s=])([^=\n]{1,200}?)=(?![\p{L}\p{N}=])/gu;
function kind(text, width) {
  const lines = text.split(/\r?\n/);
  if (lines.length > 1 && isProse(lines, width)) return lines[1].length - lines[1].trimStart().length >= 2 ? 'inset' : '';
  const table = lines.some(l => TABLE.test(l.trim())), flat = lines.map(l => l.trim()).join(' ');
  const bare = flat.replace(/^[_=*\s]+|[_=*\s]+$/g, ''), letters = bare.replace(/[^\p{L}]/gu, '');
  const loud = letters.length > 1 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
  if (!table && lines.length <= 4 && bare.length < 110 && (loud || (lines.length < 3 && bare.length < 80 && CHAPTER.test(bare) && !/[a-z][.;,]$/.test(bare)))) return CHAPTER.test(bare) ? 'h big' : 'h';
  if (table && lines.length > 1) return /\[(?:Illustration|Footnote)/.test(text) ? '' : 'table';
  const least = Math.min(...lines.filter(l => l.trim()).map(l => l.length - l.trimStart().length));
  if (least > 12 && lines.length < 5) return 'mid';
  return lines.length === 1 ? (least > 1 ? 'inset' : '') : 'verse';
}
// One block of text with its type marks turned into italics and bold, and any search matches marked.
function block(text, width, ranges) {
  const type = kind(text, width), box = el('p', type);
  const joined = type === '' || type === 'inset' ? joinLines(text, width) : {text, at: i => i}, t = joined.text;
  const hits = ranges.map(([a, b, n]) => [joined.at(a), joined.at(b), n]);
  const styles = [], skip = [];
  if (type !== 'table') for (const m of t.matchAll(MARK)) { const end = m.index + m[0].length; styles.push([m.index, end, m[1] != null ? 'em' : 'b']); skip.push([m.index, m.index + 1], [end - 1, end]); }
  const cuts = [...new Set([0, t.length, ...hits.flatMap(h => [h[0], h[1]]), ...styles.flatMap(s => [s[0], s[1]]), ...skip.flat()])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], within = r => r[0] <= a && r[1] >= b;
    if (skip.some(within)) continue;
    let node = document.createTextNode(t.slice(a, b));
    const style = styles.find(within), hit = hits.find(within);
    if (style) { const e = el(style[2]); e.append(node); node = e; }
    if (hit) { const e = el('mark'); e.dataset.hit = hit[2]; e.append(node); node = e; }
    box.append(node);
  }
  if (type === 'table') box.tabIndex = 0; // so a keyboard can scroll it
  return box;
}
function blocks(section, width, ranges = []) {
  const out = []; let at = 0;
  const add = end => { out.push(block(section.slice(at, end), width, ranges.map(([a, b], n) => [Math.max(a, at) - at, Math.min(b, end) - at, n]).filter(r => r[0] < r[1]))); };
  for (const m of section.matchAll(/\r?\n\s*\r?\n/g)) { add(m.index); at = m.index + m[0].length; }
  add(section.length); return out;
}

// ---- research notes and pictures
const roman = s => [...s].reduce((n, c, i, a) => { const v = {I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000}; return n + (v[c] < (v[a[i + 1]] || 0) ? -v[c] : v[c]); }, 0);
const chapterTitles = {
  '5350': ['First Glimpses of Japan', 'Grave Lands of China', 'To Hongkong and Canton', 'Up the Si-Kiang, West River', 'Extent of Canalization and Surface Fitting of Fields', 'Some Customs of the Common People', 'The Fuel Problem, Building and Textile Materials'],
  '4525': ['What Goes to Make Up Permanent Fertility', 'The Nitrogen Problem and Its Economical Solution', 'Phosphorus: The Master Key to Permanent Agriculture', 'Permanent Soil Fertility: Profits and Future Values'],
  '20772': ['The Soil', 'The Soil and the Plant', 'The Plant', 'How to Raise a Fruit Tree', 'Horticulture', 'The Diseases of Plants', 'Orchard, Garden, and Field Insects', 'Farm Crops', 'Feed Stuffs', 'Domestic Animals', 'Farm Dairying', 'Miscellaneous']
};
const chapterOf = c => c.source.split(' · ')[0];
const chapterRank = s => s === 'Preface' ? -2 : s === 'Introduction' ? -1 : s === 'Glossary' ? Infinity : /^§\s+\d+$/.test(s) ? Number(s.slice(1)) : /^Chapter [IVXLCDM]+$/.test(s) ? roman(s.slice(8)) : 0;
const chapterName = (id, s) => { const t = /^Chapter [IVXLCDM]+$/.test(s) && chapterTitles[id]?.[roman(s.slice(8)) - 1]; return t ? s + ': ' + t : s; };
const noteLink = c => address(c.book, c.section, '/' + c.id);
const plateOf = (x, c) => x.plates[c.book + '/' + c.id] || (c.book === '20772' ? x.plates[c.id] : null);
function plateFigure(p) {
  const figure = el('figure', 'research-plate'), link = el('a'), img = new Image(p.width, p.height), caption = el('figcaption', '', (p.fig == null ? '' : (String(p.fig).includes('–') ? 'Figs. ' : 'Fig. ') + p.fig + ' · ') + p.caption);
  link.href = img.src = './' + p.path; link.setAttribute('aria-label', 'Open larger image: ' + p.caption); img.alt = p.alt;
  img.onerror = () => img.replaceWith('Image unavailable');
  const source = el('a', 'plate-source', (p.credit || '1914 edition') + (p.original ? ' · Source text' : ' · Source scan')); source.href = p.source;
  link.append(img); caption.append(source); figure.append(link, caption); return figure;
}

// ---- sheets
let focusBack = null, pdf = null, textUrl = '';
function closeSheet() {
  if (!$('sheet').classList.contains('open')) return;
  $('sheet').classList.remove('open'); $('scrim').classList.remove('open'); $('sheet').inert = true; document.body.classList.remove('locked');
  focusBack?.focus?.({preventScroll: true});
}
$('scrim').onclick = closeSheet;
function openSheet(label) {
  const sheet = $('sheet'), x = button('close', '', closeSheet), body = el('div', 'r-sheet');
  x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  if (!sheet.classList.contains('open')) focusBack = document.activeElement;
  sheet.setAttribute('aria-label', label); sheet.replaceChildren(el('div', 'grab'), x, body); sheet.scrollTop = 0; sheet.inert = false;
  sheet.classList.add('open'); $('scrim').classList.add('open'); document.body.classList.add('locked'); x.focus({preventScroll: true});
  return body;
}

let book = null, page = 1, data = null, extras = null;
async function openMore(part) {
  if (!book || !data) return;
  const b = book, body = openSheet('Book details and downloads');
  body.append(el('h2', '', b.title), el('div', 'by', [b.author, years(b.year)].filter(Boolean).join(' · ')));
  const wait = el('p', 'r-said', 'Loading…'); body.append(wait);
  let x; try { x = await getExtras(); } catch { wait.textContent = 'The details could not load. Close this and try again.'; return; }
  if (!body.isConnected || book !== b) return;
  wait.remove();
  if (pdf?.id !== b.id) {
    pdf?.button.release(); if (textUrl) URL.revokeObjectURL(textUrl);
    const scan = x.bookCover(b).querySelector('img')?.getAttribute('src') || '';
    pdf = {id: b.id, button: x.pdfButton(b, {className: 'btn btn-play', edition: x.editions[b.id] || '', coverSrc: scan, text: async () => new TextDecoder().decode((await load(b)).raw)})};
    textUrl = URL.createObjectURL(new Blob([data.raw], {type: 'text/plain;charset=utf-8'}));
  }
  const actions = el('div', 'actions'), text = el('a', 'btn btn-more', 'Text file'), source = el('a', 'btn btn-more', 'Source');
  text.href = textUrl; text.download = (/^\d+$/.test(b.id) ? 'pg' : '') + b.id + '.txt';
  source.href = b.edition_source || b.source; source.target = '_blank'; source.rel = 'noopener';
  actions.append(pdf.button, text, source); body.append(actions);
  const facts = el('dl', 'facts'), fact = (k, v) => { if (v) facts.append(el('dt', '', k), el('dd', '', v)); };
  fact('Shelf', b.subject); fact('Edition', x.editions[b.id]); if (b.words) fact('Length', count(b.words, 'word')); body.append(facts);
  const notes = x.cards.filter(c => c.book === b.id), gallery = x.gallery(b);
  let pictures, research;
  if (gallery || b.facsimile) {
    pictures = el('h3', '', gallery ? gallery.querySelector('summary').textContent : 'Original document'); body.append(pictures);
    if (gallery) { body.append(gallery); gallery.open = true; }
    const f = b.facsimile;
    if (f) { const box = el('div', 'facsimile'), img = new Image(f.width, f.height), link = el('a', '', 'View the full signed document at the National Archives'); img.loading = 'lazy'; img.alt = 'Handwritten treaty signature page with four signatures and seals.'; img.src = './' + f.path; link.href = f.source; box.append(el('p', '', f.label), img, el('p', '', f.credit), link); body.append(box); }
  }
  if (notes.length) {
    research = el('h3', '', 'Research notes · ' + notes.length); body.append(research); const list = el('div', 'notes');
    for (const ch of [...new Set(notes.map(chapterOf))].sort((p, q) => chapterRank(p) - chapterRank(q))) {
      const group = el('details'), mine = notes.filter(c => chapterOf(c) === ch); group.open = mine.some(c => c.section === page);
      group.append(el('summary', '', chapterName(b.id, ch)), ...mine.map(c => { const a = el('a', '', c.title); a.href = noteLink(c); return a; })); list.append(group);
    }
    body.append(list);
  }
  (part === 'pictures' ? pictures : part === 'notes' ? research : null)?.scrollIntoView({block: 'start'});
}
function settings() { try { return JSON.parse(localStorage.getItem('fl-reader') || '{}'); } catch { return {}; } }
function openType() {
  const body = openSheet('Text size and colors'), sizes = el('div', 'r-sizes'), themes = el('div', 'r-themes');
  body.append(el('h2', '', 'Text'), sizes, themes);
  const set = change => {
    // Keep the line being read where it is while the size changes.
    const line = [...$('body').children].find(p => p.getBoundingClientRect().bottom > 90), was = line?.getBoundingClientRect().top;
    const s = {size: Number(root.dataset.size ?? 2), theme: root.dataset.theme || 'dark', ...change};
    root.dataset.size = s.size; if (s.theme === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme;
    document.querySelector('meta[name=theme-color]').content = s.theme === 'light' ? '#faf6ec' : '#0b0b0d';
    try { localStorage.setItem('fl-reader', JSON.stringify({...settings(), ...s})); } catch {}
    if (line && scrollY > 0) scrollBy(0, line.getBoundingClientRect().top - was);
    less.disabled = s.size <= 0; more.disabled = s.size >= 6; dark.setAttribute('aria-pressed', s.theme !== 'light'); light.setAttribute('aria-pressed', s.theme === 'light');
  };
  const size = () => Number(root.dataset.size ?? 2);
  const less = button('', 'A', () => set({size: Math.max(0, size() - 1)})), more = button('', 'A', () => set({size: Math.min(6, size() + 1)}));
  less.setAttribute('aria-label', 'Smaller text'); more.setAttribute('aria-label', 'Larger text');
  const dark = button('', 'Dark', () => set({theme: 'dark'})), light = button('', 'Light', () => set({theme: 'light'}));
  sizes.append(less, more); themes.append(dark, light); set({});
}
function openFind(query = '') {
  if (!book || !data) return;
  const body = openSheet('Find in this book'), form = el('form', 'r-ask'), input = el('input'), said = el('p', 'r-said'), list = el('ol', 'r-hits');
  input.type = 'search'; input.value = query; input.placeholder = 'A word or phrase'; input.enterKeyHint = 'search'; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Word or phrase'); said.setAttribute('role', 'status');
  const go = el('button', 'btn btn-play', 'Find'); form.append(input, go); body.append(el('h2', '', 'Find in this book'), form, said, list);
  const run = () => {
    const q = input.value.trim(); list.replaceChildren(); if (!q) { said.textContent = ''; return; }
    const found = findInBook(data.chunks, q, 100);
    said.textContent = !found.hits.length ? 'Not found in this book.' : (found.kind === 'phrase' ? count(found.total, 'match', 'matches') : count(found.total, 'place') + ' with these words close together') + (found.total > found.hits.length ? '. Showing ' + found.hits.length + '.' : '.');
    list.append(...found.hits.map(h => { const li = el('li'), a = el('a'); a.href = address(book.id, h.section, '?' + new URLSearchParams({find: q, m: h.match})); a.append(el('small', '', 'Page ' + h.section), h.before ? '…' : '', marked(h.text, h.marks, {collapse: true}), h.after ? '…' : ''); li.append(a); return li; }));
  };
  form.onsubmit = e => { e.preventDefault(); input.blur(); run(); };
  if (query) run(); else input.focus({preventScroll: true});
}
$('openMore').onclick = () => openMore(); $('rName').onclick = () => openMore(); $('openType').onclick = openType;
$('openFind').onclick = () => openFind(); $('findAll').onclick = () => openFind(new URLSearchParams(location.hash.split('?')[1]).get('find') || '');
// A link in a sheet may point at the page already open, which changes nothing in the address.
$('sheet').addEventListener('click', e => { const a = e.target.closest('a[href^="#read/"]'); if (!a) return; focusBack = null; closeSheet(); if (a.getAttribute('href') === location.hash) { e.preventDefault(); route(); } });

// ---- where Back goes: the search results, or the page that sent the reader here
function setBack(id) {
  let list = null; try { const r = JSON.parse(sessionStorage.getItem('fl-return') || 'null'); if (r?.book === id && r.list?.startsWith('#shelf')) list = r; } catch {}
  // An old-style link passes through index.html, which notes the page it was on.
  const pageOf = s => { try { const u = new URL(s); return u.origin === location.origin ? u.pathname.split('/').pop() || 'index.html' : ''; } catch { return ''; } };
  let name = pageOf(document.referrer); if (name === 'index.html') try { name = pageOf(sessionStorage.getItem('fl-from')); } catch {}
  const known = {'treaties.html': 'Treaties', 'studies.html': 'Studies', 'censored.html': 'Censored'};
  $('back').href = list ? './index.html' + list.list : known[name] ? './' + name : './home.html';
  $('backLabel').textContent = list ? 'Results' : known[name] || 'Library';
}

// ---- matches on this page
let hit = 0, hitCount = 0;
function showHit() {
  if (!hitCount) return;
  let first; for (const m of $('body').querySelectorAll('mark')) { const on = Number(m.dataset.hit) === hit; m.classList.toggle('current', on); if (on) first ||= m; }
  first?.scrollIntoView({block: 'center'}); $('findLabel').textContent = (hit + 1) + ' of ' + hitCount;
}
for (const [id, step] of [['findPrev', -1], ['findNext', 1]]) $(id).onclick = () => { if (hitCount) { hit = (hit + step + hitCount) % hitCount; showHit(); } };

function drawHead(b) {
  const head = $('head'); if (head.dataset.book === b.id) return; head.dataset.book = b.id;
  const cover = el('div', 'r-cover'), pills = el('div', 'pills'), ed = el('div', 'ed');
  cover.style.aspectRatio = '5/7';
  head.replaceChildren(cover, el('h1', '', b.title), el('div', 'by', [b.author, years(b.year)].filter(Boolean).join(' · ')), ed, pills);
  getExtras().then(x => {
    if (head.dataset.book !== b.id) return;
    cover.append(x.bookCover(b)); cover.style.aspectRatio = ''; ed.textContent = x.editions[b.id] || '';
    const pictures = x.figures[b.id]?.figures?.length, notes = x.cards.filter(c => c.book === b.id).length;
    if (pictures) pills.append(button('chip', count(pictures, 'picture'), () => openMore('pictures'))); else if (b.facsimile) pills.append(button('chip', 'See the signed original', () => openMore('pictures')));
    if (notes) pills.append(button('chip', count(notes, 'research note'), () => openMore('notes')));
  }).catch(() => { cover.remove(); });
}
function drawRelated(x, query) {
  const terms = [...new Set(words(query))], flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), notes = x.cards.filter(c => c.book === book.id);
  const here = notes.filter(c => c.section === page), topical = notes.filter(c => c.section !== page && terms.every(t => forms(t).some(f => flat(c.title + ' ' + c.summary).includes(f))));
  const strip = el('div', 'r-strip');
  for (const c of [...here, ...topical].slice(0, 8)) {
    const a = el('a'), p = plateOf(x, c); a.href = noteLink(c);
    if (p) { const i = new Image(); i.loading = 'lazy'; i.alt = ''; i.onerror = () => i.remove(); i.src = './' + p.path; a.append(i); }
    a.append(el('strong', '', c.title), el('small', '', c.source)); strip.append(a);
  }
  const pictures = x.figures[book.id]?.figures?.length;
  if (pictures) { const a = el('a'); a.href = address(book.id, page, '//illustrations'); a.append(el('strong', '', 'Original illustrations'), el('small', '', count(pictures, 'picture') + ' from this book')); strip.append(a); }
  $('related').replaceChildren(el('h2', '', 'Related in this book'), strip); $('related').hidden = !strip.children.length;
}

let turn = 0;
function failed(message, retry = true) {
  $('body').replaceChildren(); $('wait').hidden = false; $('wait').replaceChildren(message, el('br'));
  if (retry) $('wait').append(button('btn btn-play', 'Try again', route)); else { const a = el('a', 'btn btn-play', 'Go to the library'); a.href = './home.html'; $('wait').append(a); }
}
async function route() {
  const mine = ++turn, raw = location.hash.slice(1), cut = raw.indexOf('?'), params = new URLSearchParams(cut < 0 ? '' : raw.slice(cut + 1));
  const [action, id, number, note, panel] = (cut < 0 ? raw : raw.slice(0, cut)).split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  if (action !== 'read' || !id) { location.replace('./home.html'); return; }
  closeSheet(); quiet(false);
  const query = !note && params.get('find')?.trim() || '';
  if (book?.id !== id) { $('body').replaceChildren(); $('head').hidden = $('rBar').hidden = $('end').hidden = true; $('wait').hidden = false; $('wait').textContent = 'Opening book…'; $('openFind').disabled = $('openMore').disabled = true; $('rName').textContent = ''; book = data = null; }
  $('related').hidden = true; $('findBar').hidden = !query; root.classList.toggle('finding', !!query); setBack(id);
  let b, d, x;
  try { b = (await getCatalog()).find(r => String(r.id) === id); } catch (e) { if (mine === turn) failed(e.message + '. '); return; }
  if (mine !== turn) return;
  if (!b) { document.title = 'Book not found · The Forgotten Library'; failed('That book isn’t in the library. ', false); return; }
  $('rName').textContent = b.title; document.title = (preview ? 'PREVIEW · ' : '') + b.title + ' · The Forgotten Library';
  try { d = await load(b); if (note) x = await getExtras(); } catch (e) { if (mine === turn) failed(e.message + ' '); return; }
  if (mine !== turn) return;
  book = b; data = d; const total = d.chunks.length;
  page = Math.max(1, Math.min(total, Math.floor(Number(number)) || 1));
  const section = d.chunks[page - 1], body = $('body');
  let passage = null, found = null;
  if (query) found = findInSection(section, query);
  const list = blocks(section, d.width, found?.ranges);
  const card = note && x.cards.find(c => c.book === id && c.id === note && c.section === page);
  if (card) {
    const parts = section.split(/\r?\n\s*\r?\n/), p = parts[card.paragraph];
    if (p?.replace(/\s+/g, ' ').includes(card.anchor)) {
      const heading = p.split(/\r?\n/).length === 1 && p.trim() === card.anchor;
      const marked = list.slice(card.paragraph, card.paragraph + (heading && parts[card.paragraph + 1] ? 2 : 1));
      marked.forEach(m => m.classList.add('passage')); passage = marked[0]; passage.tabIndex = -1;
      const plate = plateOf(x, card); if (plate) { const f = plateFigure(plate); list.splice(card.paragraph, 0, f); }
    }
  }
  body.replaceChildren(...list); $('wait').hidden = true;
  $('head').hidden = page !== 1; if (page === 1) drawHead(b);
  if ($('part').options.length !== total) $('part').replaceChildren(...Array.from({length: total}, (_, i) => new Option('Page ' + (i + 1) + ' of ' + total, i + 1)));
  $('part').value = page; $('part').disabled = total === 1; $('pageLabel').textContent = 'Page ' + page + ' of ' + total; $('line').style.width = 100 * page / total + '%';
  $('prev').disabled = page === 1; $('next').disabled = page === total; $('rBar').hidden = $('end').hidden = false;
  $('endNext').hidden = page === total; $('endHome').hidden = page !== total; $('openFind').disabled = $('openMore').disabled = false;
  if (query) {
    hitCount = found.ranges.length; hit = Math.max(0, Math.min(hitCount - 1, parseInt(params.get('m'), 10) || 0));
    $('findTerm').textContent = quote(query); $('findLabel').textContent = hitCount ? '' : 'Not on this page'; $('findPrev').hidden = $('findNext').hidden = hitCount < 2; $('findDone').href = address(id, page);
    getExtras().then(y => { if (mine === turn) drawRelated(y, query); }).catch(() => {});
  } else hitCount = 0;
  if (hitCount) showHit();
  else if (passage) { passage.focus({preventScroll: true}); (passage.previousElementSibling?.matches('figure') ? passage.previousElementSibling : passage).scrollIntoView({block: 'start'}); }
  else scrollTo(0, 0);
  still = scrollY;
  if (panel === 'illustrations') openMore('pictures');
  getExtras().catch(() => {});
}
// "Done" keeps the reader's place instead of jumping to the top of the page.
$('findDone').onclick = e => {
  e.preventDefault(); history.replaceState(null, '', address(book.id, page)); hitCount = 0; $('findBar').hidden = $('related').hidden = true;
  const m = $('body').querySelector('mark.current'), was = m?.getBoundingClientRect().top; root.classList.remove('finding'); if (m) scrollBy(0, m.getBoundingClientRect().top - was);
  for (const k of $('body').querySelectorAll('mark')) k.replaceWith(...k.childNodes);
};

// ---- turning pages
const go = n => { if (book && n >= 1 && n <= data.chunks.length && n !== page) { document.activeElement?.blur?.(); location.hash = address(book.id, n); } };
$('prev').onclick = () => go(page - 1); $('next').onclick = $('endNext').onclick = () => go(page + 1); $('part').onchange = () => go(Number($('part').value));
addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeSheet(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || $('sheet').classList.contains('open') || e.target.closest('input,select,.table')) return;
  if (e.key === 'ArrowRight') go(page + 1); if (e.key === 'ArrowLeft') go(page - 1);
});

// ---- the bars step aside while reading and come back on a tap or a scroll up
let still = 0;
const quiet = on => root.classList.toggle('quiet', on && $('findBar').hidden);
addEventListener('scroll', () => {
  const y = scrollY, end = y + innerHeight > root.scrollHeight - 120;
  if (y < 80 || end) { quiet(false); still = y; } else if (y - still > 12) { quiet(true); still = y; } else if (still - y > 12) { quiet(false); still = y; }
}, {passive: true});
$('body').addEventListener('click', e => { if (!e.target.closest('a,button,.table') && !String(getSelection())) quiet(!root.classList.contains('quiet')); });

addEventListener('hashchange', route); route();
