// Draws one saved title as a cover card. Used by the Favorites page and the Favorites row on Home.
import {thumbImage} from './library.js?v=1';
import {jacket} from './jacket.js?v=1';
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const KINDS = {documents: 'Document', treaties: 'Treaty or law', studies: 'Study', censored: 'Censored'};
const years = y => typeof y === 'number' ? (y < 0 ? -y + ' BCE' : String(y)) : y || '';

// x: {k, t, a, y, c, h, s: subject}. x.read adds a link straight into the book.
export function favCard(x) {
  const c = el('div', 'card'), p = el('div', 'poster'), cap = el('div', 'cap'), kind = KINDS[x.k.split(':')[0]];
  const plain = () => jacket({id: x.k.replace(/^book:/, ''), title: x.t, author: x.a, year: Number.isFinite(x.y) ? x.y : parseInt(x.y, 10), subject: x.s});
  p.append(x.c ? thumbImage(x.c, i => i.replaceWith(plain())) : plain());
  cap.append(x.t.split(/[:;]|, or |; or /i)[0].trim() + ' ', el('span', null, years(x.y))); c.append(p, cap);
  if (kind) c.append(el('span', 'fav-kind', kind));
  FLFav.put(c, x.k, x, FLFav.href(x), [x.t, x.a, years(x.y)].filter(Boolean).join(', '));
  if (x.read) { const a = el('a', 'fav-read', 'Read ›'); a.href = x.read; a.setAttribute('aria-label', 'Read ' + x.t); c.append(a); }
  return c;
}
