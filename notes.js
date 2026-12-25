// Every research note in one searchable list, and the books that have picture galleries.
import {getLibrary, thumbImage} from './library.js?v=1';
import {jacket} from './jacket.js?v=1';
import {chapterOf, chapterRank, chapterName, noteLink, plateOf, plateFigure} from './notes-shared.js?v=twenties-25';

const $ = id => document.getElementById(id), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const count = (n, one) => n.toLocaleString() + ' ' + one + (n === 1 ? '' : 's'), flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let covers; const poster = b => { const p = el('div', 'poster'), c = covers.get(b.id); p.append(c ? thumbImage(c.path, i => i.replaceWith(jacket(b))) : jacket(b)); return p; };
const favInfo = b => ({t: b.title, a: b.author, y: b.year, c: covers.get(b.id)?.path});
if (/preview/i.test(location.pathname)) { $('previewTag').hidden = false; document.title = 'PREVIEW · ' + document.title; }

let groups = [], only = false;
// The address keeps the search, and the note being read, so the way back from a book returns here.
function address(note = '') { const p = new URLSearchParams(), q = $('q').value.trim(); if (q) p.set('q', q); if (only) p.set('pictures', 1); if (note) p.set('note', note); const s = p.toString(); return 'notes.html' + (s ? '#' + s : ''); }
const leave = (book, note) => { const here = address(note); history.replaceState(null, '', './' + here); try { sessionStorage.setItem('fl-return', JSON.stringify({list: here, book, query: ''})); } catch {} };

function draw(g) {
  const shown = g.notes.filter(n => n.on), box = g.inside; box.replaceChildren();
  for (const ch of [...new Set(shown.map(n => chapterOf(n.card)))].sort((a, b) => chapterRank(a) - chapterRank(b))) {
    box.append(el('h3', null, chapterName(g.book.id, ch)));
    for (const {card, plate} of shown.filter(n => chapterOf(n.card) === ch)) {
      const note = el('article', 'n-note'), read = el('a', null, 'Read the passage ›'); note.dataset.note = card.book + '/' + card.id;
      read.href = './read.html' + noteLink(card); read.onclick = () => leave(card.book, card.book + '/' + card.id);
      note.append(el('h4', null, card.title), el('p', null, card.summary)); if (plate) { const f = plateFigure(plate); f.querySelector('img').loading = 'lazy'; note.append(f); }
      note.append(read); box.append(note);
    }
  }
}
function filter() {
  const terms = flat($('q').value.trim()).split(/\s+/).filter(Boolean), narrowed = only || terms.length > 0; let total = 0, books = 0;
  $('only').setAttribute('aria-pressed', only);
  for (const g of groups) {
    for (const n of g.notes) n.on = (!only || !!n.plate) && terms.every(t => n.text.includes(t));
    const n = g.notes.filter(x => x.on).length, pictures = g.notes.filter(x => x.on && x.plate).length; total += n; if (n) books++;
    g.box.hidden = !n; g.said.textContent = count(n, 'note') + (pictures ? ' · ' + count(pictures, 'picture') : ''); g.inside.replaceChildren();
    // Open what was found when the list is short enough to scan.
    g.box.open = narrowed && n > 0; if (g.box.open) draw(g);
  }
  $('said').textContent = total ? count(total, 'note') + ' from ' + count(books, 'book') : 'No notes match. Try a different word' + (only ? ', or turn off With pictures.' : '.');
}
function restore() {
  const p = new URLSearchParams(location.hash.slice(1)); $('q').value = p.get('q') || ''; only = p.get('pictures') === '1'; filter();
  const note = p.get('note'), g = note && groups.find(g => g.book.id === note.split('/')[0]);
  if (g) { g.box.open = true; draw(g); g.inside.querySelector('[data-note="' + CSS.escape(note) + '"]')?.scrollIntoView({block: 'start'}); }
}
try {
  const [library, {cards}, {plates}, {editionFigures}] = await Promise.all([getLibrary(), import('./research-cards.js?v=moths-1'), import('./research-plates.js?v=moths-1'), import('./edition-figures.js?v=moths-1')]);
  const {byId} = library; covers = library.covers;
  for (const [id, record] of Object.entries(editionFigures)) {
    const b = byId.get(id); if (!b || !record.figures?.length) continue;
    const a = el('div', 'card'), cap = el('div', 'cap', b.title.split(/[:;]/)[0] + ' '); cap.append(el('span', null, count(record.figures.length, 'picture'))); a.append(poster(b), cap); FLFav.put(a, 'book:' + id, favInfo(b), './read.html#read/' + id + '/1//illustrations', b.title).querySelector('.fav-open').onclick = () => leave(id); $('galleries').append(a);
  }
  for (const id of new Set(cards.map(c => c.book))) {
    const book = byId.get(id); if (!book) continue;
    const g = {book, box: el('details', 'n-book'), said: el('span'), inside: el('div', 'n-in')}, top = el('summary'), name = el('span', 'n-name');
    g.notes = cards.filter(c => c.book === id).map(card => ({card, plate: plateOf(plates, card), text: flat([book.title, book.author, card.title, card.summary, card.source].join(' '))}));
    name.append(el('strong', null, book.title), g.said); top.append(poster(book), name, FLFav.box('book:' + book.id, favInfo(book))); g.box.append(top, g.inside); g.box.addEventListener('toggle', () => { if (g.box.open && !g.inside.children.length) draw(g); }); groups.push(g);
  }
  groups.sort((a, b) => b.notes.length - a.notes.length); $('books').append(...groups.map(g => g.box));
  $('loading').hidden = true; $('pictures').hidden = $('notes').hidden = false;
  const changed = () => { filter(); history.replaceState(null, '', './' + address()); };
  let wait; $('q').oninput = () => { clearTimeout(wait); wait = setTimeout(changed, 120); }; $('q').onkeydown = e => { if (e.key === 'Enter') $('q').blur(); };
  $('only').onclick = () => { only = !only; changed(); };
  restore(); addEventListener('hashchange', restore);
} catch (e) { console.error(e); $('loading').replaceChildren('The notes could not load. ', Object.assign(el('button', 'btn btn-play', 'Try again'), {onclick: () => location.reload()})); $('loading').hidden = false; }
