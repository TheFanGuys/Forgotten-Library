// Favorites: the heart box on every title, the Favorites button in each page's header, and the saved list itself.
// The list stays on this phone or computer as fl-favorites = [{k, t, a, y, c, h}], oldest first:
//   k  page:id, the same keys opinions use (book:1342, documents:doc-1, treaties:..., studies:..., censored:...)
//   t, a, y  title, author, year · c  cover path · h  address, only for a title that has no page of its own here
// Load this before the page's own script. favorites.html shows the list; favorites-card.js draws a saved title.
window.FLFav = (() => {
  const KEY = 'fl-favorites', OLD = 'forgotten-library-special-favorites-v1', MOVED = 'fl-favorites-moved';
  const PAGES = {book: 'home.html#book/', documents: 'documents.html#', treaties: 'treaties.html#', studies: 'studies.html#', censored: 'censored.html#'};
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const HEART = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.500S3.500 15.600 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700C20.500 15.600 12 20.500 12 20.500Z"/></svg>';

  let kept = null; // Map of key -> saved title
  const read = () => {
    let l; try { l = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch {}
    return new Map((Array.isArray(l) ? l : []).filter(x => typeof x?.k === 'string' && PAGES[x.k.split(':')[0]]).map(x => [x.k, x]));
  };
  const all = () => kept ||= read();
  function save(map) { try { localStorage.setItem(KEY, JSON.stringify([...map.values()])); kept = map; return true; } catch { kept = read(); return false; } }
  const has = key => all().has(key), list = () => [...all().values()].reverse();
  const href = x => x.h || './' + PAGES[x.k.split(':')[0]] + x.k.slice(x.k.indexOf(':') + 1);

  // ---- keep every heart and count on the page in step
  function paint(root = document) {
    for (const b of root.querySelectorAll('[data-fav]')) { const on = has(b.dataset.fav); b.setAttribute('aria-pressed', on); if (b._word) b._word.textContent = on ? 'In your favorites' : 'Add to favorites'; }
    for (const n of root.querySelectorAll('.fav-count')) { n.textContent = all().size || ''; n.hidden = !all().size; }
  }
  const changed = () => { paint(); dispatchEvent(new Event('fl-favorites')); };
  const again = () => { kept = null; changed(); };
  addEventListener('storage', e => { if (!e.key || e.key === KEY) again(); });
  addEventListener('pageshow', e => { if (e.persisted) again(); });

  // ---- the short message after a tap
  let note, timer;
  function say(text, button) {
    if (!note) { note = el('div', 'fav-note'); note.setAttribute('role', 'status'); document.body.append(note); }
    note.replaceChildren(el('span', '', text)); if (button) note.append(button);
    note.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => note.classList.remove('on'), 4000);
  }
  function toggle(key, info) {
    const map = read(), before = [...map.values()], on = !map.delete(key);
    if (on) { const x = {k: key}; for (const f of 'taych') if (info[f] != null && info[f] !== '') x[f] = info[f]; map.set(key, x); }
    if (!save(map)) { changed(); say('This browser could not save that. Its storage may be full or turned off.'); return; }
    changed();
    if (on) { const a = el('a', '', 'See them'); a.href = './favorites.html'; say('Added to favorites', a); }
    else { const u = el('button', '', 'Undo'); u.type = 'button'; u.onclick = () => { save(new Map(before.map(x => [x.k, x]))); changed(); note.classList.remove('on'); }; say('Removed from favorites', u); }
  }
  function button(cls, key, info) {
    const b = el('button', cls); b.type = 'button'; b.dataset.fav = key; b.innerHTML = HEART; b.setAttribute('aria-pressed', has(key));
    // Inside a card, link or fold-out, a tap on the heart must not open the title too.
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); toggle(key, info); };
    return b;
  }
  // The small heart box that sits on a cover or a row.
  function box(key, info) { const b = button('fav', key, info); b.setAttribute('aria-label', 'Favorite: ' + info.t); return b; }
  // The full-size button on a title's page.
  function wide(key, info) { const b = button('btn btn-more fav-wide', key, info); b._word = el('span', '', has(key) ? 'In your favorites' : 'Add to favorites'); b.append(b._word); return b; }
  // Makes a card or row open its title anywhere it is tapped, except on its heart box. A button cannot hold another button,
  // so the card is a plain box with both laid on top. `to` is what to do, or the address to go to.
  function put(card, key, info, to, label) {
    const open = el(typeof to === 'string' ? 'a' : 'button', 'fav-open'); open.setAttribute('aria-label', label || info.t);
    if (typeof to === 'string') open.href = to; else { open.type = 'button'; open.onclick = to; }
    card.classList.add('fav-host'); card.append(open, box(key, info)); return card;
  }

  // ---- the stars saved on the Censored page before favorites covered the whole library
  try {
    if (!localStorage.getItem(MOVED)) {
      const old = JSON.parse(localStorage.getItem(OLD) || '[]'), ids = Array.isArray(old) ? old.filter(x => typeof x === 'string') : [];
      const map = new Map([...ids.map(id => ['censored:' + id, {k: 'censored:' + id}]), ...read()]);
      if (!ids.length || save(map)) localStorage.setItem(MOVED, '1');
    }
  } catch {}
  // They were saved without their names, so look those up once.
  if ([...all().values()].some(x => !x.t)) fetch('./data/censored-list.json').then(r => r.json()).then(rows => {
    const names = new Map(rows.map(r => ['censored:' + r[0], r])), map = read();
    for (const [k, x] of map) { const r = names.get(k); if (!x.t && r) { const at = r[2].lastIndexOf(' · '); x.t = r[1]; x.a = at > 0 ? r[2].slice(0, at) : r[2]; if (at > 0) x.y = r[2].slice(at + 3); } }
    if (save(map)) changed();
  }).catch(() => {});

  // ---- the Favorites button in the header
  const bar = document.querySelector('.top .bar');
  if (bar) {
    const a = el('a', 'fav-link'); a.href = './favorites.html'; a.innerHTML = HEART; a.append(el('span', 'fav-word', 'Favorites'), el('b', 'fav-count'));
    if (/\/favorites(?:\.html)?$/.test(location.pathname)) a.setAttribute('aria-current', 'page');
    bar.insertBefore(a, document.getElementById('openSearch')); paint(bar);
  }
  return {has, list, href, box, wide, put, paint};
})();
