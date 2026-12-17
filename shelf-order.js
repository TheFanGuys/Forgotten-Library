// Puts the shelves of a page in a fresh order on each visit, taking turns between hand-picked rows and regular shelves.
// Going Back to a page keeps the order it had, so nobody loses their place.
(() => {
  const key = 'fl-order:' + location.pathname;
  let seed = 0;
  try { if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') seed = Number(sessionStorage.getItem(key)) || 0; } catch {}
  if (!seed) seed = 1 + Math.floor(Math.random() * 4294967290);
  try { sessionStorage.setItem(key, String(seed)); } catch {}
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Mixes two lists of rows, then spreads the shorter one evenly through the longer one, starting with the first list.
  const takeTurns = (a, b) => {
    a = shuffle(a); b = shuffle(b);
    const all = a.map((row, i) => [i / a.length, 0, row]).concat(b.map((row, i) => [(i + .5) / b.length, 1, row]));
    return all.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]);
  };
  // Scrolls to a shelf. Shelves above it take their real height as they come into view, so it checks its aim a few
  // times, and stops as soon as the person scrolls.
  const goTo = (row, block = 'start') => {
    let on = true; const stop = () => { on = false; };
    for (const type of ['touchstart', 'wheel', 'keydown', 'pointerdown']) addEventListener(type, stop, {once: true, passive: true});
    const aim = left => { if (!on || !row.isConnected) return; row.scrollIntoView({block, behavior: 'instant'}); if (left) setTimeout(aim, 90, left - 1); };
    aim(12);
  };
  window.shelfOrder = {shuffle, takeTurns, goTo};
})();

// The strip along the bottom of a cover that says the whole text can be read on this site.
window.readHere = poster => {
  const s = document.createElement('span'); s.className = 'reads';
  s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 6C10 4.500 7 4 3 4v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/></svg>Read here';
  poster.append(s);
};

// Opinion pieces from the "Add an opinion" form (data/opinions.json), shown in full where the returned spot is placed.
let opinions = null;
window.opinionsOn = key => {
  const spot = document.createElement('div');
  const add = (into, tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; into.append(e); return e; };
  opinions ||= fetch('./data/opinions.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : []).catch(() => { opinions = null; return []; });
  opinions.then(all => { for (const o of all.filter(o => o.on.includes(key))) {
    const box = add(spot, 'section', 'opinion'); add(box, 'b', 'kind', 'Opinion'); if (o.headline) add(box, 'h3', '', o.headline);
    for (const part of o.text.split(/\n\s*\n/)) {
      const head = /^#{1,6}\s+(.+)$/.exec(part.trim()), p = add(box, head ? 'h4' : 'p', '');
      // Pasted **bold** shows as bold. Everything else is plain text.
      (head ? head[1] : part.trim().replace(/^[*-] /gm, '• ')).split(/\*\*([^*\n]+)\*\*/).forEach((s, i) => i % 2 ? add(p, 'strong', '', s) : p.append(s));
    }
    const day = new Date(o.date + 'T12:00').toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'});
    add(box, 'p', 'signed', (o.by ? o.by + ', ' : '') + day);
  } });
  return spot;
};
