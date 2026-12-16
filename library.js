// The list of books the pages need, in one small file. library.json is made from catalog.json and the cover lists
// by tools/build-library.mjs (the "Fast files" Action runs it), so never edit library.json by hand.
const GUTENBERG = 'https://www.gutenberg.org/ebooks/';

function open(rows) {
  const covers = new Map(), books = rows.map(r => {
    const {c, ...b} = r;
    b.source ??= GUTENBERG + b.id; b.download ??= b.source; b.year ??= null;
    if (c) covers.set(b.id, {path: 'assets/' + c[0], source: c[1] || '', original: c[2] > 0, titlePage: c[2] === 2});
    return b;
  });
  return {books, covers, byId: new Map(books.map(b => [b.id, b]))};
}
async function get(options) {
  const r = await fetch('./library.json', options);
  if (!r.ok) throw Error('The catalog could not load');
  return open(await r.json());
}
let asked;
export const getLibrary = () => asked ||= get().catch(e => { asked = undefined; throw e; });

// One book. A book added in the last few minutes may not be in the saved copy of the list yet, so look again before giving up.
export async function findBook(id) {
  const b = (await getLibrary()).byId.get(id);
  if (b) return b;
  const fresh = await get({cache: 'no-cache'}).catch(() => null);
  if (fresh?.byId.has(id)) { asked = Promise.resolve(fresh); return fresh.byId.get(id); }
  const r = await fetch('./catalog.json', {cache: 'no-cache'});
  return r.ok ? (await r.json()).find(x => String(x.id) === id) : undefined;
}

// Covers are scanned large. Shelves show the small copies in assets/thumbs/, and the full one if a small copy is missing.
export const thumb = path => path.replace(/^(\.\/)?assets\//, './assets/thumbs/').replace(/\.(?:png|jpe?g)(?=\?|$)/i, '.webp');
export function thumbImage(path, failed) {
  const i = new Image(); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async';
  i.onload = () => i.classList.add('ok');
  i.onerror = () => { i.onerror = () => failed?.(i); i.src = path.replace(/^(?:\.\/)?/, './'); };
  i.src = thumb(path); return i;
}

// Puts the first cards in a sideways row now and the rest when someone starts to swipe it.
export function fillRail(rail, makers, first = 8) {
  const add = list => rail.append(...list.map(m => m()));
  add(makers.slice(0, first));
  const rest = makers.slice(first); if (!rest.length) return;
  const end = document.createElement('i'); end.style.cssText = 'flex:none;width:1px;height:1px'; rail.append(end);
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); end.remove(); add(rest); }, {root: rail, rootMargin: '0px 500px'});
  io.observe(end);
}
