// Original pictures shown in their places inside how-to books.
// tools/place-pictures.py makes a folder for each book: the pictures, and pictures.json, which says which paragraph each
// one belongs to. Paragraphs are counted the way book-load.js cuts a book, so a text must not change without running it again.
import {shelves} from './book-shelves.js?v=twenties-25';

export const picturedBooks = ('army-plumbing-2001 army-well-drilling-1994 army-rigging-2001 army-electrical-1997 navy-tools-1992 army-carpentry-1995 usda-wood-frame-house-1955 usda-home-canning-2015 navy-electrician-basic-1998 army-concrete-masonry-1998 army-welding-theory-1988 usda-home-repairs-outside-1986 usda-home-repairs-inside-1979 usda-plumbing-repairs-1972 epa-mold-moisture-home-2012 ' +
  '54244 68706 41394 56113 42124 76850 68285 40411 63071 16900 67533 10998 62609 38415 42602 27687 54546 50696 54383 60277 48134 61732 67922 26354 15678 14248 79502 34877 47917 68118 38248 31415 47823 33941 51213 70980 28269 26151 40286 57548 24077 73658 78973 41749 20467 37596 58592 40796 47694 51393 ' +
  '34501 34093 34110 55846 45493 51813 67284 55474 78603 26672 68844 34602 76930 63128 36064 68243 72042 65061 6745 13177 70339 64281 24682 26113 75361 ' +
  '43867 27257 65618 72062 66702 69019 48173 61123 58391 24855 56776 76260 71669 60765 15460 41851 22107 66616 34701 39033 67166 23991 23666 38321 26598 ' +
  '43604 71855 43574 20763 41668 58452 61150 62312 78854 20776 15147 20386 9550 23319 34822 ' +
  '20846 70226 42949 53854 38681 44215 39053 22766 23770 22298 ' +
  // famous books of the 1920s, Dec 24, 2026
  '75201 75170 1156 69768 69730 863 69087 70083 77924 67098 73011 11757 1154 69798 79877 76911 58585 ' +
  // Old West and Arizona, Dec 24, 2026
  '65863 65040 28670 9661 55071 57507 60165 4316 13150 38039 38309 21634 65675 24585 12740 45075 42195 12236 23066 48972 ' +
  // old trades manuals, Dec 24, 2026
  '38384 48846 49769 49512 49675 49252 49253 50068 26535 57391 63207 67844 13510 30983 7969 52074 20282 69488 39225 53139 49273 21531 25269 61880 36936').split(' ');
// Studies that came from PDFs, and books added Dec 24, 2026. Their pictures are kept beside the site.
const here = 'inside-the-antisemitic-mind handel-dayan-2017 cook-war-on-palestine-2024 btselem-2021 monterescu-handel-terroir-2020 sparc-2020 stove-2023 ram-pump-2023 solar-chimneys-2025 pavement-energy-2026 uspto-mpep uspto-6545444 uspto-4936961 17976 53143 woodcraft-nessmuk-1918 39272 30155 25420 6317 12797 31318 2488'.split(' ');
picturedBooks.push(...here);
const has = new Set(picturedBooks), SIZE = 50;
export const isPictured = id => has.has(String(id));

// The preview site keeps its own copy. The live site uses shelf 3.
const folder = id => (here.includes(String(id)) || /preview/i.test(location.pathname) ? './pictures/' : shelves[3].replace(/books\/$/, 'pictures/')) + id + '/';
const asked = new Map();
export function getPictures(book) {
  const id = String(book.id);
  if (!has.has(id)) return Promise.resolve(null);
  if (!asked.has(id)) asked.set(id, fetch(folder(id) + 'pictures.json').then(r => r.ok ? r.json() : null).then(d => d && Math.ceil(d.paragraphs / SIZE) === (book.sections || Math.ceil(d.paragraphs / SIZE)) ? d : null).catch(() => { asked.delete(id); return null; }));
  return asked.get(id);
}
export const pictureUrl = (id, row) => folder(id) + row.f;
export const firstPage = d => Math.floor(d.pictures[0].p / SIZE) + 1;

const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
export const NOTE = /^\s*\[\s*Illustrations?\s*[:.\-—]*\s*((?:[^[\]]|\[[^[\]]*\])*)\]?\s*$/i;
export const INNER = /\[\s*Illustrations?\s*[:.\-—]*\s*[^[\]]*\]/gi;

function enlarge(row, src, name) {
  const back = document.activeElement, box = el('div', 'pic-big'), img = new Image(), x = el('button', 'close');
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', name);
  x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  img.src = src; img.alt = name; img.width = row.w; img.height = row.h;
  const close = () => { box.remove(); removeEventListener('keydown', key, true); document.body.classList.remove('locked'); back?.focus?.({preventScroll: true}); };
  const key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
  x.onclick = close; box.onclick = e => { if (e.target === box) close(); };
  // A tap makes it two and a half times bigger at the spot that was tapped. Drag to look around, tap again to shrink.
  img.onclick = e => {
    const r = img.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, on = box.classList.toggle('zoomed');
    img.style.width = on ? r.width * 2.5 + 'px' : '';
    if (on) { box.scrollLeft = fx * img.offsetWidth - innerWidth / 2; box.scrollTop = fy * img.offsetHeight - innerHeight / 2; }
  };
  box.append(img, x); document.body.append(box); document.body.classList.add('locked'); addEventListener('keydown', key, true); x.focus({preventScroll: true});
}

export const captionOf = row => (row.caption || (/^(?:fig|plate|no\b)/i.test(row.alt || '') ? row.alt : '')).replace(/\+([^+]{2,80})\+/g, '$1');
function figure(id, row, marked) {
  const f = el('figure', 'pic'), b = el('button'), img = new Image(), src = pictureUrl(id, row);
  const says = captionOf(row), name = row.alt || row.caption || 'Picture from the book';
  img.loading = 'lazy'; img.decoding = 'async'; img.alt = name; img.width = row.w; img.height = row.h;
  img.onerror = () => { b.remove(); if (!f.textContent) f.remove(); };
  img.src = src; b.type = 'button'; b.setAttribute('aria-label', 'Enlarge: ' + name); b.onclick = () => enlarge(row, src, name);
  b.append(img); f.append(b);
  if (marked) { const c = el('figcaption'); c.append(...marked.childNodes); f.append(c); } else if (says) f.append(el('figcaption', '', says));
  return f;
}

// Takes a note out of a paragraph that also holds the book's own words.
function cutNotes(p) {
  for (const m of [...p.textContent.matchAll(INNER)].reverse()) {
    const range = document.createRange(), walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let at = 0, n, open = false;
    while ((n = walk.nextNode())) {
      const end = at + n.length;
      if (!open && m.index < end) { range.setStart(n, m.index - at); open = true; }
      if (open && m.index + m[0].length <= end) { range.setEnd(n, m.index + m[0].length - at); range.deleteContents(); break; }
      at = end;
    }
  }
  if (!p.textContent.replace(/[\s*]/g, '')) p.remove();
}

// Puts this page's pictures in. `list` is the page's paragraphs in order, already in the document.
export function addPictures(id, data, page, list) {
  const start = (page - 1) * SIZE, end = start + list.length, after = new Map(), gone = new Set(), mixed = new Map();
  for (const row of data.pictures) {
    const last = row.p + (row.hide || 1) - 1;
    if (last < start || row.p >= end) continue;
    for (let i = row.p; row.hide && i <= last; i++) if (list[i - start]) gone.add(list[i - start]);
    if (row.mixed && list[row.p - start]) mixed.set(list[row.p - start], (mixed.get(list[row.p - start]) || 0) + 1);
    if (row.p < start) continue; // the picture itself is on the page before
    const p = list[row.p - start], hit = row.hide && !after.has(p) && p.querySelector('mark') ? p : null;
    const f = figure(id, row, hit); (after.get(p) || p).after(f); after.set(p, f);
  }
  for (const p of gone) p.remove();
  // Only when every note in the paragraph has its picture, so no caption is lost.
  for (const [p, n] of mixed) if (!p.querySelector('mark') && [...p.textContent.matchAll(INNER)].length <= n) cutNotes(p);
  // Captions left over where one picture covers several figures.
  for (const p of list) if (p.isConnected && !gone.has(p) && !p.querySelector('mark')) {
    const m = p.textContent.match(NOTE); if (!m) continue;
    if (m[1].trim()) { p.className = 'cap'; p.removeAttribute('tabindex'); p.textContent = m[1].replace(/\s+/g, ' ').trim(); } else p.remove();
  }
}
