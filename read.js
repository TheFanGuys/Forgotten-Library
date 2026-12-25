// The reading page. Addresses look like read.html#read/<book>/<page>/<note>/<panel>?find=words&m=0
// The page numbers and note ids are the same ones the first reader used, so every old link still lands in the same place.
import {isProse, joinLines} from './book-text.js?v=1';
import {openBook} from './book-load.js?v=twenties-25';
import {pageMap, cutParts} from './book-pages.js?v=2';
import {getSaved} from './offline-store.js?v=twenties-25';
import {findBook} from './library.js?v=1';
import {getPictures, addPictures, firstPage} from './book-pictures.js?v=twenties-25';
import {chapterOf, chapterRank, chapterName, noteLink, plateOf, plateFigure} from './notes-shared.js?v=twenties-25';
import {createBook} from './book-view.js?v=10-touch';
import './marks.js?v=9-touch';
import {findInBook, findInSection, marked, forms, words} from './search.js?v=legal-reference-1';

const $ = id => document.getElementById(id), root = document.documentElement;
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const button = (c, s, go) => { const b = el('button', c, s); b.type = 'button'; b.onclick = go; return b; };
const count = (n, one, many = one + 's') => n.toLocaleString() + ' ' + (n === 1 ? one : many);
const quote = s => '“' + s + '”';
const years = y => Number.isFinite(y) ? (y < 0 ? -y + ' BCE' : String(y)) : '';
const address = (id, page, rest = '') => '#read/' + id + '/' + page + rest;
const preview = /preview/i.test(location.pathname);
const offlineMode = new URLSearchParams(location.search).get('offline') === '1';
let expiryTimer, lastSaved;
function watchExpiry(until) {
  clearTimeout(expiryTimer);
  expiryTimer=setTimeout(()=>{loaded=null; route();}, Math.max(0,until-Date.now())+20);
}
document.addEventListener('visibilitychange',()=>{if(offlineMode&&!document.hidden)route();});
addEventListener('pageshow', e=>{if(offlineMode&&e.persisted)route();});
$('previewTag').hidden = !preview;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// ---- what the book needs. Covers, notes and picture lists are large, so the text never waits for them.
const once = f => { let p; return () => p ||= f().catch(e => { p = undefined; throw e; }); };
const getExtras = once(async () => {
  const [covers, editions, notes, plates, figures, gallery, pdf] = await Promise.all([
    import('./book-covers.js?v=dec24-covers'), import('./book-editions.js?v=twenties-25'), import('./research-cards.js?v=moths-1'), import('./research-plates.js?v=moths-1'),
    import('./edition-figures.js?v=moths-1'), import('./edition-gallery.js?v=plain-words-1'), import('./book-pdf.js?v=13')]);
  return {bookCover: covers.bookCover, editions: editions.bookEditions, cards: notes.cards, plates: plates.plates, figures: figures.editionFigures, gallery: gallery.editionGallery, pdfButton: pdf.pdfButton};
});
let loaded = null; // {id, data}
function load(book, saved) {
  if (loaded?.id === book.id) return loaded.data;
  const data = openBook(book, saved);
  loaded = {id: book.id, data};
  data.full.catch(() => { if (loaded?.data === data) loaded = null; });
  return data;
}

// ---- the open book. "Scroll" in the text sheet goes back to one long page.
let shown = null; // what the open book last reported
// ---- highlights and bookmarks, kept on this phone or computer: fl-marks = {book: {t, a, hl: {page: [marks]}, bm: [{p, u, s, q}]}}
const MARKS = 'fl-marks';
const allMarks = () => { try { return JSON.parse(localStorage.getItem(MARKS) || '{}') || {}; } catch { return {}; } };
const mine = () => allMarks()[book?.id] || {};
function saveMine(change) {
  const all = allMarks(), m = all[book.id] ||= {t: book.title, a: book.author || ''}; change(m);
  for (const p in m.hl || {}) if (!m.hl[p].length) delete m.hl[p];
  if (!Object.keys(m.hl || {}).length && !(m.bm || []).length) delete all[book.id];
  try { localStorage.setItem(MARKS, JSON.stringify(all)); } catch { alert('This browser could not save that. Its storage may be full or turned off.'); }
}
const layer = el('div', 'b-marks'); layer.setAttribute('aria-hidden', 'true');
const marks = ReaderMarks.createMarks({stage: $('stage'), layer, skip: 'figure,.cap', units: () => [...$('body').querySelectorAll('[data-u]')], key: e => +e.dataset.u,
  get: () => mine().hl?.[page] || [], set: list => saveMine(m => { (m.hl ||= {})[page] = list.map(h => ({...h, q: marks.textOf(h.v, h.s, h.e).slice(0, 160)})); }), turn: d => view.on ? view.turn(d) : go(page + d), onTool: t => { if (t) quiet(false); }, measure: f => view.flat(f), point: (x, y) => view.point(x, y)});
$('dock').append(marks.makeTray());
// The reading lamp: brightness, warmth and which side it stands on, kept as fl-reader.lamp.
const setLamp = ReaderMarks.createLamp($('main')), lamp = settings().lamp || ReaderMarks.fromOld(settings().light), lit = v => { setLamp(v); $('lampLevel').textContent = Math.round(v.b) + '%'; };
const lampBox = ReaderMarks.lampPanel(lamp, v => { lit(v); try { localStorage.setItem('fl-reader', JSON.stringify({...settings(), lamp: v})); } catch {} }, {get: () => settings().zoom || 1, set: z => view.zoomTo(z)});
lit(lamp); $('lampPanel').append(lampBox); const showLamp=ReaderMarks.popover($('openLamp'), $('lampPanel')); $('main').addEventListener('reader-lamp-open',()=>showLamp(true));
const bmRange = b => marks.find(b.u, b.s);
// The bookmark that is on the open page, if there is one.
function hereMark() { const list = (mine().bm || []).filter(b => b.p === page); return view.on ? list.find(b => view.shows(bmRange(b))) : list.find(b => { const r = bmRange(b)?.getClientRects()[0]; return r && r.top > -20 && r.top < innerHeight; }); }
function showRibbon() { const on = !!(book && data && hereMark()); $('mark').setAttribute('aria-pressed', on); $('mark').setAttribute('aria-label', on ? 'Remove the bookmark on this page' : 'Bookmark this page'); $('ribbon').hidden = !on || !view.on; }
$('mark').onclick = () => {
  if (!book || !data) return; const old = hereMark();
  if (old) saveMine(m => { m.bm = m.bm.filter(b => !(b.p === old.p && b.u === old.u && b.s === old.s)); });
  else { const ws = marks.words(), w = ws.find(w => w.starts) || ws[0], b = w ? {p: page, u: w.u, s: w.s, q: w.text.slice(w.s, w.s + 110).replace(/[\s_=]+/g, ' ').trim()} : {p: page, u: 0, s: 0, q: ''}; saveMine(m => { (m.bm ||= []).push(b); }); }
  showRibbon();
};
$('openMarks').onclick = () => marks.on ? marks.close() : marks.open();
const placeOf = (id, b) => address(id, b.p, '?at=' + b.u + '.' + b.s);
// The list in the "..." sheet.
function markList() {
  const m = mine(), rows = [...(m.bm || []).map(b => ({...b, kind: 'bm'})), ...Object.entries(m.hl || {}).flatMap(([p, l]) => l.map(h => ({p: +p, u: h.v, s: h.s, e: h.e, c: h.c, q: h.q, kind: 'hl'})))].sort((a, b) => a.p - b.p || a.u - b.u || a.s - b.s);
  if (!rows.length) return null; const box = el('div'), list = el('ol', 'r-hits r-marks');
  box.append(el('h3', '', 'Your bookmarks and highlights · ' + rows.length));
  for (const r of rows) { const li = el('li'), a = el('a'), dot = el('i'); a.href = placeOf(book.id, r); dot.style.background = r.kind === 'bm' ? '#c8262f' : r.c; if (r.kind === 'bm') dot.className = 'bm'; const small = el('small', '', (r.kind === 'bm' ? 'Bookmark · ' : 'Highlight · ') + pageAt(r.p, r.u)); small.prepend(dot); a.append(small, r.q || 'Open this spot'); li.append(a); list.append(li); }
  box.append(list); return box;
}
const view = createBook({folio: i => folio(i), art: './reader-art/', onPinch: () => marks.cancel(), onZoom: z => { try { localStorage.setItem('fl-reader', JSON.stringify({...settings(), zoom: z})); } catch {} lampBox.showZoom(); }, layer, onLayout: () => marks.draw(), paint: marks.paint, main: $('main'), stage: $('stage'), body: $('body'), head: $('head'), go: n => go(n), onLeaf: l => { shown = l; showPlace(); showRibbon(); try { sessionStorage.setItem('fl-spot', JSON.stringify({at: book.id + '/' + page, spot: l.spot})); } catch {} }});
view.zoomTo(settings().zoom, true); view.use(root.classList.contains('book'));
// ---- page numbers. The same number shows in the contents, at the foot of the page and in the bar. When a book's
// contents gives page numbers these are the printed book's own pages; otherwise they are counted from the amount of text.
let map = null; // {data, ...pageMap}
const PART = 50, spotOf = (p, u = 0) => (p - 1) * PART + +u;
const named = n => n >= 1 ? 'Page ' + n.toLocaleString() : 'Front pages';
const pageAt = (p, u) => map?.loose ? map.page(Math.min(spotOf(p, u), map.at.length - 2)) + '% in' : map ? named(map.page(Math.min(spotOf(p, u), map.at.length - 2))) : 'Part ' + p;
async function numberPages(d) {
  let whole; try { whole = await d.full; } catch { return; }
  await new Promise(r => setTimeout(r, 30)); if (data !== d || map?.data === d) return;
  try { map = {data: d, ...pageMap(cutParts(whole.chunks))}; } catch (e) { console.warn(e); return; }
  if (linkContents()) { marks.reset(); if (view.on) view.refresh(); }
  sheetOf = {}; view.refresh(); nameParts(); showPlace();
}
let sheetOf = {};
// The page number of each side of paper in the part that is open.
function numbers() {
  if (sheetOf.stamp === view.stamp && sheetOf.page === page && sheetOf.map === map) return sheetOf.list;
  const list = Array(view.leaves).fill(null), start = spotOf(page);
  if (map) for (const e of $('body').querySelectorAll('[data-u]')) {
    const k = start + +e.dataset.u, r = view.leavesOf(e); if (!r) continue; const [a, b] = r, n = map.exact.get(k);
    if (n && list[a] !== undefined) list[a] = Math.max(list[a] ?? 0, n);
    for (let i = Math.max(0, a); i <= b && i < list.length; i++) list[i] ??= map.page(k, i === a ? 0 : (i - a) / (b - a + 1));
  }
  let was = null; for (let i = 0; i < list.length; i++) { if (list[i] == null || (was != null && list[i] < was && was - list[i] < 40)) list[i] = was; was = list[i]; }
  sheetOf = {stamp: view.stamp, page, map, list}; return list;
}
const folio = i => { const n = map && !map.loose && numbers()[i]; return n >= 1 ? String(n) : ''; };
// In one long page, the paragraph at the top of the screen says where we are.
function topSpot() { const e = [...$('body').querySelectorAll('[data-u]')].find(e => e.getBoundingClientRect().bottom > 90); return spotOf(page, e?.dataset.u || 0); }
function nameParts() { const o = $('part').options; for (let i = 0; i < o.length; i++) o[i].textContent = pageAt(i + 1); }
function showPlace() {
  if (map?.data === data) {
    const total = data.total; let a, z, k, share;
    if (view.on) { if (!shown) return; const l = numbers(); a = l[shown.leaf]; z = l[Math.min(shown.last, shown.leaves) - 1] ?? a; k = spotOf(page); share = (page - 1 + shown.last / shown.leaves) / total; }
    else { k = Math.min(topSpot(), map.at.length - 2); a = z = map.page(k); share = map.share(k); }
    const pct = page === total && (!view.on || shown.last >= shown.leaves) ? 100 : Math.min(99, Math.round(100 * share));
    if (map.loose) { $('pageLabel').textContent = (a ?? pct) + '%'; $('pageLabel').append(el('small', '', 'of the book')); }
    else { $('pageLabel').textContent = !(a >= 1) ? 'Front' : z > a ? 'Pages ' + a.toLocaleString() + '–' + z.toLocaleString() : named(a);
    const small = el('small', '', a >= 1 ? ' of ' + map.last(Math.min(k, map.at.length - 2)).toLocaleString() : ' pages'); small.append(el('i', 'pct', ' · ' + pct + '%')); $('pageLabel').append(small); }
    $('line').style.width = 100 * share + '%';
    $('prev').disabled = view.on ? !view.can(-1) : page === 1; $('next').disabled = view.on ? !view.can(1) : page === total; return;
  }
  const total = data.total, part = view.on && shown ? shown.last / shown.leaves : 1;
  $('pageLabel').textContent = Math.round(100 * (page - 1 + part) / total) + '%';
  $('line').style.width = 100 * (page - 1 + part) / total + '%';
  $('prev').disabled = view.on ? !view.can(-1) : page === 1; $('next').disabled = view.on ? !view.can(1) : page === total;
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
function block(text, width, ranges, links) {
  const type = kind(text, width), box = el('p', type);
  const joined = type === '' || type === 'inset' ? joinLines(text, width) : {text, at: i => i}, t = joined.text;
  const hits = ranges.map(([a, b, n]) => [joined.at(a), joined.at(b), n]);
  // A contents line leads to its chapter. Its number is shown at the right, as printed.
  const rows = links?.map(([a, z, n, to, num]) => ({a: joined.at(a), z: joined.at(z), n: n >= 0 ? joined.at(n) : -1, to, num})), listed = rows && !/^(?:h|mid)/.test(type);
  if (rows) box.className = listed ? 'toc' : type;
  const styles = [], skip = [];
  if (type !== 'table' || rows) for (const m of t.matchAll(MARK)) { const end = m.index + m[0].length; styles.push([m.index, end, m[1] != null ? 'em' : 'b']); skip.push([m.index, m.index + 1], [end - 1, end]); }
  const cuts = [...new Set([0, t.length, ...hits.flatMap(h => [h[0], h[1]]), ...styles.flatMap(s => [s[0], s[1]]), ...skip.flat(), ...(rows || []).flatMap(r => [r.a, r.z, r.n]).filter(n => n >= 0)])].sort((a, b) => a - b);
  let line = null, holder = box;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], within = r => r[0] <= a && r[1] >= b;
    if (skip.some(within)) continue;
    let node = document.createTextNode(t.slice(a, b));
    if (rows) { const r = rows.find(r => r.a <= a && r.z >= b); if (r !== line) { line = r; if (r) { holder = r.to != null ? el('a', 'toc-row') : el('span', 'toc-row'); if (r.to != null) holder.href = address(book.id, Math.floor(r.to / PART) + 1, '?at=' + r.to % PART + '.0'); const n = r.to != null ? map.page(r.to) : 0; if (map.clash ? n >= 1 : n >= 1 && r.n < 0 && !r.num) { holder.dataset.n = n; } box.append(holder); } else holder = box; }
      if (r && r.n >= 0 && a >= r.n) { const s = el('span', map.clash ? 'toc-n old' : 'toc-n'); s.append(node); node = s; }
      else if (!r && listed) { const s = el('span', t.slice(a, b).trim() ? 'toc-row' : 'toc-gap'); s.append(node); node = s; } }
    const style = styles.find(within), hit = hits.find(within);
    if (style) { const e = el(style[2]); e.append(node); node = e; }
    if (hit) { const e = el('mark'); e.dataset.hit = hit[2]; e.append(node); node = e; }
    holder.append(node);
  }
  if (type === 'table' && !rows) box.tabIndex = 0; // so a keyboard can scroll it
  return box;
}
// Turns the contents lines on the open page into links, once the whole book has been read.
function linkContents(list = null, section = null) {
  if (!map || map.data !== data || $('body').querySelector('mark')) return false; let any = false; const start = spotOf(page), parts = (section ?? data.whole.chunks[page - 1]).split(/\r?\n\s*\r?\n/);
  for (const [k, row] of map.links) { const u = k - start; if (u < 0 || u >= parts.length) continue; const old = list ? list[u] : $('body').querySelector('[data-u="' + u + '"]'); if (!old || old.querySelector('.pic,.toc-row')) continue; const e = block(parts[u], data.width, [], row); e.dataset.u = u; if (list) list[u] = e; else old.replaceWith(e); any = true; }
  return any;
}
function blocks(section, width, ranges = []) {
  const out = []; let at = 0;
  const add = end => { out.push(block(section.slice(at, end), width, ranges.map(([a, b], n) => [Math.max(a, at) - at, Math.min(b, end) - at, n]).filter(r => r[0] < r[1]))); };
  for (const m of section.matchAll(/\r?\n\s*\r?\n/g)) { add(m.index); at = m.index + m[0].length; }
  add(section.length); return out;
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
  if(offlineMode){body.append(el('h2','',b.title),el('p','r-said','This is your saved text. Reconnect and open the regular reader for pictures and downloads.'));return;}
  body.append(el('h2', '', b.title), el('div', 'by', [b.author, years(b.year)].filter(Boolean).join(' · ')));
  if (map?.data === data && map.toc.length) {
    const box = el('details', 'r-toc'), list = el('ol'); box.append(el('summary', '', 'Contents'), list); if (map.toc.length < 15) box.open = true;
    const here = spotOf(page, 49), now = map.toc.findLast(t => t.to <= here);
    for (const t of map.toc) { const li = el('li'), a = el('a'), n = map.page(t.to); a.href = address(b.id, Math.floor(t.to / PART) + 1, '?at=' + t.to % PART + '.0'); a.append(el('span', '', t.title), el('b', '', map.loose ? n + '%' : n >= 1 ? n.toLocaleString() : '')); if (t === now) a.setAttribute('aria-current', 'true'); li.append(a); list.append(li); }
    body.append(box); box.addEventListener('toggle', () => { if (box.open) box.querySelector('[aria-current]')?.scrollIntoView({block: 'nearest'}); }, {once: true});
  }
  const wait = el('p', 'r-said', 'Loading…'); body.append(wait);
  let x, whole; try { [x, whole] = await Promise.all([getExtras(), data.full, import('./favorites.js?v=1')]); } catch { wait.textContent = 'The details could not load. Close this and try again.'; return; }
  if (!body.isConnected || book !== b) return;
  wait.remove();
  if (pdf?.id !== b.id) {
    pdf?.button.release(); if (textUrl) URL.revokeObjectURL(textUrl);
    const scan = x.bookCover(b).querySelector('img')?.getAttribute('src') || '';
    pdf = {id: b.id, button: x.pdfButton(b, {className: 'btn btn-play', edition: x.editions[b.id] || '', coverSrc: scan, text: () => whole.raw.text()})};
    textUrl = URL.createObjectURL(new Blob([whole.raw], {type: 'text/plain;charset=utf-8'}));
  }
  const actions = el('div', 'actions'), text = el('a', 'btn btn-more', 'Text file'), source = el('a', 'btn btn-more', 'Source');
  text.href = textUrl; text.download = (/^\d+$/.test(b.id) ? 'pg' : '') + b.id + '.txt';
  source.href = b.edition_source || b.source; source.target = '_blank'; source.rel = 'noopener';
  actions.append(FLFav.wide('book:' + b.id, {t: b.title, a: b.author, y: b.year}), pdf.button, text, source); body.append(actions); const list = markList(); if (list) body.append(list);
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
function defaultTextSize() { return view.on && matchMedia('(min-width:700px) and (min-aspect-ratio:112/100)').matches ? 1 : 2; }
function settings() { try { return JSON.parse(localStorage.getItem('fl-reader') || '{}'); } catch { return {}; } }
function openType() {
  const body = openSheet('Text size and colors'), sizes = el('div', 'r-sizes'), themes = el('div', 'r-themes');
  const look = el('div', 'r-look'), papers = el('div', 'r-papers');
  body.append(el('h2', '', 'Text'), look, sizes, themes, papers);
  const set = change => {
    // Keep the line being read where it is while the size changes.
    const line = view.on ? null : [...$('body').children].find(p => p.getBoundingClientRect().bottom > 90), was = line?.getBoundingClientRect().top;
    const s = {theme: 'dark', paper: 'aged', ...settings(), size: Number(root.dataset.size ?? defaultTextSize()), view: view.on ? 'book' : 'scroll', ...change}, flip = (s.view === 'book') !== view.on, bright = s.view === 'book' ? s.paper !== 'night' : s.theme === 'light';
    if (root.dataset.paper !== s.paper) root.dataset.paper = s.paper;
    root.dataset.size = s.size; if (bright) root.dataset.theme = 'light'; else delete root.dataset.theme;
    document.querySelector('meta[name=theme-color]').content = s.view === 'book' ? '#20150d' : bright ? '#faf6ec' : '#0b0b0d';
    try { localStorage.setItem('fl-reader', JSON.stringify({...settings(), ...s})); } catch {}
    if (line && scrollY > 0) scrollBy(0, line.getBoundingClientRect().top - was);
    if (flip) { view.use(s.view === 'book'); shown = null; draw(); }
    themes.hidden = view.on; papers.hidden = !view.on; themes.style.display = view.on ? 'none' : ''; papers.style.display = view.on ? '' : 'none';
    asBook.setAttribute('aria-pressed', view.on); asScroll.setAttribute('aria-pressed', !view.on); inks.forEach(([b, k]) => b.setAttribute('aria-pressed', s.paper === k));
    less.disabled = s.size <= 0; more.disabled = s.size >= 6; dark.setAttribute('aria-pressed', s.theme !== 'light'); light.setAttribute('aria-pressed', s.theme === 'light');
  };
  const size = () => Number(root.dataset.size ?? defaultTextSize());
  const less = button('', 'A', () => set({size: Math.max(0, size() - 1)})), more = button('', 'A', () => set({size: Math.min(6, size() + 1)}));
  less.setAttribute('aria-label', 'Smaller text'); more.setAttribute('aria-label', 'Larger text');
  const dark = button('', 'Dark', () => set({theme: 'dark'})), light = button('', 'Light', () => set({theme: 'light'}));
  const asBook = button('', 'Open book', () => set({view: 'book'})), asScroll = button('', 'Scroll', () => set({view: 'scroll'})); look.append(asBook, asScroll);
  const inks = [['Aged', 'aged'], ['White', 'white'], ['Night', 'night']].map(([t, k]) => [button('', t, () => set({paper: k})), k]); papers.append(...inks.map(i => i[0]));
  sizes.append(less, more); themes.append(dark, light); set({});
}
function openFind(query = '') {
  if (!book || !data) return;
  const body = openSheet('Find in this book'), form = el('form', 'r-ask'), input = el('input'), said = el('p', 'r-said'), list = el('ol', 'r-hits');
  input.type = 'search'; input.value = query; input.placeholder = 'A word or phrase'; input.enterKeyHint = 'search'; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Word or phrase'); said.setAttribute('role', 'status');
  const go = el('button', 'btn btn-play', 'Find'); form.append(input, go); body.append(el('h2', '', 'Find in this book'), form, said, list);
  const from = data;
  const run = async () => {
    const q = input.value.trim(); list.replaceChildren(); if (!q) { said.textContent = ''; return; }
    // A very large book may still be arriving.
    if (!from.whole) { said.textContent = 'Getting the rest of the book…'; try { await from.full; } catch (e) { said.textContent = e.message; return; } if (!form.isConnected || input.value.trim() !== q) return; }
    const found = findInBook(from.whole.chunks, q, 100);
    said.textContent = !found.hits.length ? 'Not found in this book.' : (found.kind === 'phrase' ? count(found.total, 'match', 'matches') : count(found.total, 'place') + ' with these words close together') + (found.total > found.hits.length ? '. Showing ' + found.hits.length + '.' : '.');
    list.append(...found.hits.map(h => { const li = el('li'), a = el('a'); a.href = address(book.id, h.section, '?' + new URLSearchParams({find: q, m: h.match})); a.append(el('small', '', pageAt(h.section)), h.before ? '…' : '', marked(h.text, h.marks, {collapse: true}), h.after ? '…' : ''); li.append(a); return li; }));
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
  if (offlineMode) { $('back').href='./offline.html'; $('backLabel').textContent='Offline Library'; return; }
  let list = null; try { const r = JSON.parse(sessionStorage.getItem('fl-return') || 'null'); if (r?.book === id && /^(?:#search|notes\.html)/.test(r.list)) list = r; } catch {}
  // An old-style link passes through index.html, which notes the page it was on.
  const pageOf = s => { try { const u = new URL(s); return u.origin === location.origin ? u.pathname.split('/').pop() || 'index.html' : ''; } catch { return ''; } };
  let name = pageOf(document.referrer); if (name === 'index.html') try { name = pageOf(sessionStorage.getItem('fl-from')); } catch {}
  const fromNotes = list?.list.startsWith('notes.html'), known = {'favorites.html': 'Favorites', 'notes.html': 'Notes', 'documents.html': 'Documents', 'treaties.html': 'Treaties', 'studies.html': 'Studies', 'censored.html': 'Censored'};
  $('back').href = list ? (fromNotes ? './' : './home.html') + list.list : known[name] ? './' + name : './home.html';
  $('backLabel').textContent = fromNotes ? 'Notes' : list ? 'Results' : known[name] || 'Library';
}

// ---- matches on this page
let hit = 0, hitCount = 0;
function showHit() {
  if (!hitCount) return;
  let first; for (const m of $('body').querySelectorAll('mark')) { const on = Number(m.dataset.hit) === hit; m.classList.toggle('current', on); if (on) first ||= m; }
  if (view.on) { if (first) view.reveal(first); } else first?.scrollIntoView({block: 'center'});
  $('findLabel').textContent = (hit + 1) + ' of ' + hitCount;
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
    getPictures(b).then(d => { if (d && head.dataset.book === b.id) pills.prepend(button('chip', count(d.pictures.length, 'picture') + ' inside', () => go(firstPage(d)))); });
    if (pictures) pills.append(button('chip', count(pictures, 'picture'), () => openMore('pictures'))); else if (b.facsimile) pills.append(button('chip', 'See the signed original', () => openMore('pictures')));
    if (notes) pills.append(button('chip', count(notes, 'research note'), () => openMore('notes')));
  }).catch(() => { cover.remove(); });
}
function drawRelated(x, query) {
  const terms = [...new Set(words(query))], flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), notes = x.cards.filter(c => c.book === book.id);
  const here = notes.filter(c => c.section === page), topical = notes.filter(c => c.section !== page && terms.every(t => forms(t).some(f => flat(c.title + ' ' + c.summary).includes(f))));
  const strip = el('div', 'r-strip');
  for (const c of [...here, ...topical].slice(0, 8)) {
    const a = el('a'), p = plateOf(x.plates, c); a.href = noteLink(c);
    if (p) { const i = new Image(); i.loading = 'lazy'; i.alt = ''; i.onerror = () => i.remove(); i.src = './' + p.path; a.append(i); }
    a.append(el('strong', '', c.title), el('small', '', c.source)); strip.append(a);
  }
  const pictures = x.figures[book.id]?.figures?.length;
  if (pictures) { const a = el('a'); a.href = address(book.id, page, '//illustrations'); a.append(el('strong', '', 'Original illustrations'), el('small', '', count(pictures, 'picture') + ' from this book')); strip.append(a); }
  $('related').replaceChildren(el('h2', '', 'Related in this book'), strip); $('related').hidden = !strip.children.length;
}

let turn = 0;
const draw = () => route();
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
  let b, d, x, section;
  let saved;
  try {
    if (offlineMode) {
      saved = await getSaved(id);
      if (mine !== turn) return;
      if (!saved) { loaded = book = data = null; $('rName').textContent=''; $('head').hidden=$('rBar').hidden=$('end').hidden=true; $('openFind').disabled=$('openMore').disabled=true; failed('This offline copy expired or was removed. ', false); $('wait').lastElementChild.href='./offline.html'; return; }
      if(lastSaved !== saved.saved){loaded=null;lastSaved=saved.saved;}
      b=saved.book; watchExpiry(saved.expires);
    } else b = await findBook(id);
  } catch (e) { if (mine === turn) failed(e.message + '. '); return; }
  if (mine !== turn) return;
  if (!b) { document.title = 'Book not found · The Forgotten Library'; failed('That book isn’t in the library. ', false); return; }
  $('rName').textContent = b.title; document.title = (preview ? 'PREVIEW · ' : '') + b.title + ' · The Forgotten Library';
  let total, want, pics;
  try {
    const coming = offlineMode ? Promise.resolve(null) : getPictures(b); d = load(b, saved?.files); await d.known; total = d.total; want = Math.max(1, Math.min(total, Math.floor(Number(number)) || 1));
    if (book?.id === id && !d.whole) $('pageLabel').textContent = 'Opening…';
    section = await d.section(want); if (note && !offlineMode) x = await getExtras();
    // The list of pictures is small. Wait for it briefly so the page does not jump, and go on without it if it is slow.
    pics = await Promise.race([coming, new Promise(r => setTimeout(r, 2500, null))]);
  } catch (e) { if (mine === turn) failed(e.message + ' '); return; }
  if (mine !== turn) return;
  const same = book?.id === id && data === d, first = !book;
  if (view.on && same && Math.abs(want - page) === 1 && !query && !note) view.before(want - page);
  book = b; data = d; page = want; const body = $('body');
  let passage = null, found = null;
  if (query) found = findInSection(section, query);
  const list = blocks(section, d.width, found?.ranges), plain = list.slice(); list.forEach((e, i) => { e.dataset.u = i; }); if (!query && map?.data === d) { linkContents(list, section); plain.splice(0, plain.length, ...list); } marks.reset();
  const card = note && x?.cards.find(c => c.book === id && c.id === note && c.section === page);
  if (card) {
    const parts = section.split(/\r?\n\s*\r?\n/), p = parts[card.paragraph];
    if (p?.replace(/\s+/g, ' ').includes(card.anchor)) {
      const heading = p.split(/\r?\n/).length === 1 && p.trim() === card.anchor;
      const marked = list.slice(card.paragraph, card.paragraph + (heading && parts[card.paragraph + 1] ? 2 : 1));
      marked.forEach(m => m.classList.add('passage')); passage = marked[0]; passage.tabIndex = -1;
      const plate = plateOf(x.plates, card); if (plate) { const f = plateFigure(plate); list.splice(card.paragraph, 0, f); }
    }
  }
  body.replaceChildren(...list); $('wait').hidden = true;
  if (pics) addPictures(id, pics, page, plain);
  $('head').hidden = page !== 1; if (page === 1 && !offlineMode) drawHead(b);
  if (offlineMode) { $('endHome').href = './offline.html'; if(page===1)$('head').replaceChildren(el('h1','',b.title),el('div','by',b.author||'')); }
  if ($('part').options.length !== total) $('part').replaceChildren(...Array.from({length: total}, (_, i) => new Option('', i + 1)));
  if (map?.data !== d) map = null; if ($('part').dataset.book !== id + total || !map) { $('part').dataset.book = id + total; nameParts(); } if (!map) numberPages(d);
  $('part').value = page; $('part').disabled = total === 1; shown = null; showPlace();
  $('rBar').hidden = $('end').hidden = false;
  $('endNext').hidden = page === total; $('endHome').hidden = page !== total; $('openFind').disabled = $('openMore').disabled = false;
  if (query) {
    hitCount = found.ranges.length; hit = Math.max(0, Math.min(hitCount - 1, parseInt(params.get('m'), 10) || 0));
    $('findTerm').textContent = quote(query); $('findLabel').textContent = hitCount ? '' : 'Not on this page'; $('findPrev').hidden = $('findNext').hidden = hitCount < 2; $('findDone').href = address(id, page);
    getExtras().then(y => { if (mine === turn) drawRelated(y, query); }).catch(() => {});
  } else hitCount = 0;
  const at = /^(\d+)\.(\d+)$/.exec(params.get('at') || ''), saved_ = at && marks.find(at[1], +at[2]);
  if (view.on) {
    let spot = 0; if (first && !query && !passage) try { const s = JSON.parse(sessionStorage.getItem('fl-spot')); if (s?.at === id + '/' + page) spot = s.spot; } catch {}
    view.show({page, total, title: b.title, spot, at: hitCount ? body.querySelector('mark[data-hit="' + hit + '"]') : passage || saved_});
    if (!offlineMode) getExtras().then(y => { if (book === b) view.cloth(y.bookCover(b).style.getPropertyValue('--jacket-cloth')); }).catch(() => {});
  }
  if (hitCount) showHit();
  else if (view.on) passage?.focus({preventScroll: true});
  else if (passage) { passage.focus({preventScroll: true}); (passage.previousElementSibling?.matches('figure') ? passage.previousElementSibling : passage).scrollIntoView({block: 'start'}); }
  else if (saved_) scrollBy(0, saved_.getClientRects()[0].top - innerHeight * .3);
  else scrollTo(0, 0);
  if (!view.on) marks.draw(); $('openMarks').disabled = $('mark').disabled = false; showRibbon();
  still = scrollY;
  if (panel === 'illustrations') openMore('pictures'); else if (panel === 'find') openFind(query);
  if(!offlineMode)getExtras().catch(() => {});
}
// "Done" keeps the reader's place instead of jumping to the top of the page.
$('findDone').onclick = e => {
  e.preventDefault(); history.replaceState(null, '', address(book.id, page)); hitCount = 0; $('findBar').hidden = $('related').hidden = true;
  const m = $('body').querySelector('mark.current'), was = m?.getBoundingClientRect().top; root.classList.remove('finding'); if (m) scrollBy(0, m.getBoundingClientRect().top - was);
  for (const k of $('body').querySelectorAll('mark')) k.replaceWith(...k.childNodes);
};

// ---- turning pages
const go = n => { if (book && n >= 1 && n <= data.total && n !== page) { document.activeElement?.blur?.(); location.hash = address(book.id, n); } };
$('prev').onclick = () => view.on ? view.turn(-1) : go(page - 1); $('next').onclick = () => view.on ? view.turn(1) : go(page + 1); $('endNext').onclick = () => go(page + 1); $('part').onchange = () => go(Number($('part').value));
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (marks.on) marks.close(); else closeSheet(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || $('sheet').classList.contains('open') || e.target.closest('input,select,.table')) return;
  const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (dir) view.on ? view.turn(dir) : go(page + dir);
});

// ---- the bars step aside while reading and come back on a tap or a scroll up
let still = 0;
const quiet = on => root.classList.toggle('quiet', on && !view.on && $('findBar').hidden);
addEventListener('scroll', () => {
  const y = scrollY, end = y + innerHeight > root.scrollHeight - 120;
  if (y < 80 || end) { quiet(false); still = y; } else if (y - still > 12) { quiet(true); still = y; } else if (still - y > 12) { quiet(false); still = y; }
}, {passive: true});
$('body').addEventListener('click', e => { if (!marks.on && !e.target.closest('a,button,.table') && !String(getSelection())) quiet(!root.classList.contains('quiet')); });

new ResizeObserver(() => { if (!view.on) marks.draw(); }).observe($('body'));
let placing = 0; addEventListener('scroll', () => { if (view.on) return; showRibbon(); if (map && data && !placing) placing = setTimeout(() => { placing = 0; if (!view.on) showPlace(); }, 120); }, {passive: true});
addEventListener('storage', e => { if (e.key === MARKS) { marks.draw(); showRibbon(); } });
addEventListener('hashchange', route); route();
