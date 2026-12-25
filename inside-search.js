// Search inside books, shown in the home page's search panel.
// search.js finds which books contain the words. Only the books on the page of results being looked at are opened.
import {lookup, findInBook, marked, forms} from './search.js?v=legal-reference-1';
import {loadBook} from './book-load.js?v=twenties-25';
import {noteLink, plateOf} from './notes-shared.js?v=twenties-25';

const SIZE = 8;
const quoted = s => '“' + s + '”';
const count = (n, one, many = one + 's') => n.toLocaleString() + ' ' + (n === 1 ? one : many);
const flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const years = y => Number.isFinite(y) ? (y < 0 ? -y + ' BCE' : String(y)) : '';

export function insideSearch({el, eras, eraOf, byId, catalog, shelfOf, openBook, out, cover, onPage, onFilter, saveReturn}) {
  const sizes = new Map(catalog.map(b => [String(b.id), b.words]));
  const shelves = [...new Set(catalog.map(shelfOf))].sort((a, b) => a.localeCompare(b));
  let turn = 0;
  const address = (id, page, rest = '') => './read.html#read/' + id + '/' + page + rest;
  const open = (a, book, query) => a.addEventListener('click', () => saveReturn(book, query));

  function card(b, hit, terms, query) {
    const box = el('article', 'in-book'), head = el('button', 'in-head'), text = el('span', 'in-name'), list = el('ol', 'in-hits');
    box.dataset.book = b.id; head.type = 'button'; head.onclick = () => openBook(b);
    text.append(el('strong', null, b.title), el('span', null, [b.author, years(b.year)].filter(Boolean).join(' · ')), el('small', null, terms.length > 1 ? 'Has every word' : count(hit.mentions, 'mention')));
    head.append(cover(b), text); list.append(el('li', 'in-wait', 'Finding the passage…')); box.append(head, FLFav.box('book:' + b.id, {t: b.title, a: b.author, y: b.year}), list); return box;
  }
  function fill(box, b, found, query) {
    const list = box.querySelector('.in-hits'); list.replaceChildren();
    if (!found.hits.length) {
      const li = el('li', 'in-none', 'The words are in this book, but not close together. '), a = el('a', null, 'Open the book ›'); a.href = address(b.id, 1); open(a, b.id, query); li.append(a); list.append(li); return;
    }
    for (const h of found.hits) {
      const li = el('li'), a = el('a'), text = el('span'); a.href = address(b.id, h.section, '?' + new URLSearchParams({find: query, m: h.match})); open(a, b.id, query);
      text.append(h.before ? '…' : '', marked(h.text, h.marks, {collapse: true}), h.after ? '…' : '');
      a.append(el('small', null, 'Part ' + h.section + (h.kind === 'nearby' ? ' · words close together' : '')), text); li.append(a); list.append(li);
    }
    if (found.total > found.hits.length) {
      const li = el('li', 'in-all'), a = el('a', null, 'All ' + count(found.total, 'match', 'matches') + ' in this book ›'), first = found.hits[0];
      a.href = address(b.id, first.section, '//find?' + new URLSearchParams({find: query, m: first.match})); open(a, b.id, query); li.append(a); list.append(li);
    }
  }
  async function notes(box, terms, query, first) {
    const [{cards}, {plates}] = await Promise.all([import('./research-cards.js?v=moths-1'), import('./research-plates.js?v=moths-1')]);
    if (!box.isConnected) return; // another search has started
    const found = cards.filter(c => { const text = flat([c.title, c.summary, c.source, byId.get(c.book)?.title || ''].join(' ')); return byId.has(c.book) && terms.every(t => forms(t).some(f => text.includes(f))); }).slice(0, 8);
    if (!found.length) return;
    const strip = el('div', 'in-strip');
    for (const c of found) {
      const a = el('a'), p = plateOf(plates, c); a.href = './read.html' + noteLink(c); open(a, c.book, query);
      if (p) { const i = new Image(); i.alt = ''; i.loading = 'lazy'; i.onerror = () => i.remove(); i.src = './' + p.path; a.append(i); }
      a.append(el('strong', null, c.title), el('small', null, byId.get(c.book).title)); strip.append(a);
    }
    box.append(el('h3', null, 'Research notes about ' + quoted(query)), strip); box.hidden = !first();
  }

  async function run({query, page = 0, shelf = '', era = '', focusBook = ''}) {
    const mine = ++turn, said = el('p', 'in-said', 'Looking for ' + quoted(query) + '…'), picks = el('div', 'in-picks'), related = el('div', 'in-notes'), results = el('div', 'in-list'), pager = el('nav', 'in-pager');
    said.setAttribute('role', 'status'); related.hidden = pager.hidden = true; pager.setAttribute('aria-label', 'Pages of results');
    const picker = (name, all, options, value) => { const label = el('label', null, name), s = el('select'); s.append(new Option(all, ''), ...options.map(o => new Option(o[1], o[0]))); s.value = options.some(o => o[0] === value) ? value : ''; s.onchange = () => onFilter(inShelf.value, inEra.value); label.append(s); picks.append(label); return s; };
    const inShelf = picker('Shelf', 'All shelves', shelves.map(s => [s, s]), shelf), inEra = picker('Era', 'Any time', eras.map(e => [e.id, e.label]), era);
    out.replaceChildren(picks, said, related, results, pager); out.scrollTop = 0;
    const eligible = catalog.filter(b => (!inShelf.value || shelfOf(b) === inShelf.value) && (!inEra.value || eraOf(b)?.id === inEra.value));
    let found;
    try { found = await lookup(query, new Set(eligible.map(b => String(b.id))), sizes); }
    catch { if (mine === turn) { const again = el('button', 'btn btn-play', 'Try again'); again.type = 'button'; again.onclick = () => run({query, page, shelf, era}); said.textContent = 'The search could not load. Check your connection.'; results.append(again); } return; }
    if (mine !== turn) return;
    const {terms, books} = found, missing = eligible.filter(b => !found.indexed.has(String(b.id))).length;
    const late = missing ? ' ' + count(missing, 'newer book is', 'newer books are') + ' not searchable yet.' : '';
    if (!terms.length) { said.textContent = 'Type at least one word of two letters or more.'; return; }
    notes(related, terms, query, () => page === 0).catch(() => {});
    if (!books.length) { said.textContent = 'No books' + (inShelf.value || inEra.value ? ' there' : '') + ' contain ' + (terms.length > 1 ? 'all of those words.' : quoted(query) + '.') + late; return; }
    const pages = Math.ceil(books.length / SIZE);
    const draw = async (n, back = '') => {
      page = Math.max(0, Math.min(pages - 1, n)); const now = ++turn, slice = books.slice(page * SIZE, (page + 1) * SIZE);
      said.textContent = (terms.length > 1 ? count(books.length, 'book has', 'books have') + ' all of these words' : quoted(query) + ' is in ' + count(books.length, 'book')) + '. Best matches first.' + late;
      related.hidden = page > 0 || !related.children.length;
      const pairs = slice.map(hit => { const b = byId.get(hit.id); return [b, card(b, hit, terms, query)]; }); results.replaceChildren(...pairs.map(p => p[1]));
      const prev = el('button', 'btn btn-more', 'Back'), next = el('button', 'btn btn-more', 'Next'); prev.type = next.type = 'button'; prev.disabled = page === 0; next.disabled = page === pages - 1;
      prev.onclick = () => { onPage(page - 1); draw(page - 1); }; next.onclick = () => { onPage(page + 1); draw(page + 1); };
      pager.replaceChildren(prev, el('span', null, (page + 1).toLocaleString() + ' of ' + pages.toLocaleString()), next); pager.hidden = pages < 2;
      // Two books at a time, stopping as soon as the search changes.
      let i = 0;
      const work = async () => {
        while (i < pairs.length && now === turn) {
          const [b, box] = pairs[i++];
          try { const {chunks} = await loadBook(b); if (now !== turn) return; fill(box, b, findInBook(chunks, query), query); }
          catch { const w = box.querySelector('.in-wait'); if (w) w.textContent = 'This book could not be opened. Try again later.'; }
        }
      };
      await Promise.all([work(), work()]);
      if (back && now === turn) results.querySelector('[data-book="' + CSS.escape(back) + '"]')?.scrollIntoView({block: 'start'});
    };
    await draw(page, focusBook);
  }
  return {run, stop: () => { turn++; }};
}
