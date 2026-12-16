// Original pictures shown in their places inside how-to books.
// tools/place-pictures.py makes a folder for each book: the pictures, and pictures.json, which says which paragraph each
// one belongs to. Paragraphs are counted the way book-load.js cuts a book, so a text must not change without running it again.
import {shelves} from './book-shelves.js?v=shelves-5';

export const picturedBooks = ('43604 71855 43574 20763 41668 58452 61150 62312 78854 20776 15147 20386 9550 23319 34822 ' +
  '20846 70226 42949 53854 38681 44215 39053 22766 23770 22298').split(' ');
const has = new Set(picturedBooks), SIZE = 50;
export const isPictured = id => has.has(String(id));

// The preview site keeps its own copy. The live site uses shelf 3.
const folder = id => (/preview/i.test(location.pathname) ? './pictures/' : shelves[3].replace(/books\/$/, 'pictures/')) + id + '/';
const asked = new Map();
export function getPictures(book) {
  const id = String(book.id);
  if (!has.has(id)) return Promise.resolve(null);
  if (!asked.has(id)) asked.set(id, fetch(folder(id) + 'pictures.json').then(r => r.ok ? r.json() : null).then(d => d && Math.ceil(d.paragraphs / SIZE) === (book.sections || Math.ceil(d.paragraphs / SIZE)) ? d : null).catch(() => { asked.delete(id); return null; }));
  return asked.get(id);
}
export const firstPage = d => Math.floor(d.pictures[0].p / SIZE) + 1;

const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const NOTE = /^\s*\[\s*Illustrations?\s*[:.\-—]*\s*([\s\S]*?)\]?\s*$/i;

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

function figure(id, row, marked) {
  const f = el('figure', 'pic'), b = el('button'), img = new Image(), src = folder(id) + row.f;
  const says = row.caption || (/^(?:fig|plate|no\b)/i.test(row.alt || '') ? row.alt : ''), name = row.alt || row.caption || 'Picture from the book';
  img.loading = 'lazy'; img.decoding = 'async'; img.alt = name; img.width = row.w; img.height = row.h;
  img.onerror = () => { b.remove(); if (!f.textContent) f.remove(); };
  img.src = src; b.type = 'button'; b.setAttribute('aria-label', 'Enlarge: ' + name); b.onclick = () => enlarge(row, src, name);
  b.append(img); f.append(b);
  if (marked) { const c = el('figcaption'); c.append(...marked.childNodes); f.append(c); } else if (says) f.append(el('figcaption', '', says));
  return f;
}

// Puts this page's pictures in. `list` is the page's paragraphs in order, already in the document.
export function addPictures(id, data, page, list) {
  const start = (page - 1) * SIZE, end = start + list.length, after = new Map(), gone = new Set();
  for (const row of data.pictures) {
    const last = row.p + (row.hide || 1) - 1;
    if (last < start || row.p >= end) continue;
    for (let i = row.p; row.hide && i <= last; i++) if (list[i - start]) gone.add(list[i - start]);
    if (row.p < start) continue; // the picture itself is on the page before
    const p = list[row.p - start], hit = row.hide && !after.has(p) && p.querySelector('mark') ? p : null;
    const f = figure(id, row, hit); (after.get(p) || p).after(f); after.set(p, f);
  }
  for (const p of gone) p.remove();
  // Captions left over where one picture covers several figures.
  for (const p of list) if (p.isConnected && !gone.has(p) && !p.querySelector('mark')) {
    const m = p.textContent.match(NOTE); if (!m) continue;
    if (m[1].trim()) { p.className = 'cap'; p.removeAttribute('tabindex'); p.textContent = m[1].replace(/\s+/g, ' ').trim(); } else p.remove();
  }
}
