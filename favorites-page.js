// The Favorites page. Names and covers are looked up fresh, so a cover that changes later changes here too.
// What was saved with the heart is used for anything that cannot be found.
import {getLibrary} from './library.js?v=1';
import {favCard} from './favorites-card.js?v=1';
const $ = id => document.getElementById(id), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const TABS = [['book', 'Books'], ['documents', 'Documents'], ['treaties', 'Treaties & law'], ['studies', 'Studies'], ['censored', 'Censored']];
if (/preview/i.test(location.pathname)) { $('previewTag').hidden = false; document.title = 'PREVIEW · ' + document.title; }

const json = path => fetch(path).then(r => { if (!r.ok) throw Error(path); return r.json(); });
const script = src => new Promise((ok, bad) => document.head.append(Object.assign(document.createElement('script'), {src, onload: ok, onerror: bad})));
const byId = rows => new Map(rows.map(r => [r.id, r]));
// Each gives back a function: id -> what is known about that title now.
const SOURCES = {
  book: async () => { const {byId, covers} = await getLibrary(); return id => { const b = byId.get(id); return b && {t: b.title, a: b.author, y: b.year, s: b.subject, c: covers.get(id)?.path, read: b.external ? '' : './read.html#read/' + id + '/1'}; }; },
  documents: async () => { const d = await json('./data/documents.json'), m = byId([...d.documents, ...d.news]); return id => { const r = m.get(id); return r && {t: r.title, y: r.year || r.date?.slice(0, 4), c: r.cover}; }; },
  studies: async () => { const m = byId(await json('./data/studies.json')); return id => { const r = m.get(id); return r && {t: r.known, a: r.author, y: r.year, c: r.cover?.path}; }; },
  treaties: async () => { const [a, b, art] = await Promise.all([json('./data/treaty-reference.json?v=2'), json('./data/current-events.json'), json('./data/treaty-covers.json')]), m = byId([...a, ...b]); return id => { const r = m.get(id); return r && {t: r.title, a: r.author || r.parties, y: r.display_year || r.year, c: art[id] ? 'assets/treaty-covers/' + art[id].file : ''}; }; },
  censored: async () => { await script('./censored-cover-originals.js?v=48'); return id => { const art = window.ForgottenCensoredOriginals?.[id]; return art && {c: 'assets/censored-covers/' + art.file}; }; }
};
const found = {}, asked = new Set(), kindOf = x => x.k.split(':')[0], idOf = x => x.k.slice(x.k.indexOf(':') + 1);
const fresh = x => { const now = found[kindOf(x)]?.(idOf(x)) || {}, out = {...x}; for (const k in now) if (now[k] != null && now[k] !== '') out[k] = now[k]; return out; };

function draw() {
  const all = FLFav.list().filter(x => x.t || found.book && x.k.startsWith('book:')), tabs = TABS.filter(([k]) => all.some(x => kindOf(x) === k));
  let on = location.hash.slice(1); if (!tabs.some(([k]) => k === on)) on = '';
  const shown = on ? all.filter(x => kindOf(x) === on) : all;
  $('tabs').replaceChildren(...(tabs.length > 1 ? [['', 'All'], ...tabs] : []).map(([k, name]) => {
    const n = k ? all.filter(x => kindOf(x) === k).length : all.length, b = el('button', 'chip', name + ' (' + n + ')'); b.type = 'button'; b.setAttribute('aria-pressed', k === on);
    b.onclick = () => { history.replaceState(null, '', k ? '#' + k : location.pathname + location.search); draw(); }; return b;
  }));
  $('list').replaceChildren(...shown.map(x => favCard(fresh(x)))); $('none').hidden = all.length > 0; $('said').hidden = !all.length;
}
async function show() {
  const need = TABS.map(t => t[0]).filter(k => !asked.has(k) && FLFav.list().some(x => kindOf(x) === k)); need.forEach(k => asked.add(k));
  await Promise.all(need.map(async k => { try { found[k] = await SOURCES[k](); } catch (e) { console.error(e); } }));
  draw(); $('loading').hidden = true;
}
show(); addEventListener('fl-favorites', show); addEventListener('hashchange', draw);
