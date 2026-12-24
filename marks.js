// Highlighting on the reading page: pick a color and drag over the words. An eraser and undo work the same way.
// Marks are drawn behind the text, never inside it, so the text itself is not changed. Shared by The Forgotten Library and The Focus Word.
(() => {
'use strict';
const COLORS = [['Yellow', '#f2c14e'], ['Pink', '#ec6a86'], ['Green', '#46c08a'], ['Blue', '#48b4ff']];
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const ICON = {
  erase: '<path d="M8.5 19.500h11M5 15.500 14 6.300a1.800 1.800 0 0 1 2.600 0l2.600 2.600a1.800 1.800 0 0 1 0 2.600L11.500 19.500H8.500L5 16.500a.7.7 0 0 1 0-1ZM9.700 10.700l5.100 5.100"/>',
  undo: '<path d="M8.500 5 4.500 9l4 4M5 9h9.500a5 5 0 0 1 0 10H10"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>'
};
const svg = k => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>';

// units(): the paragraphs or verses on show, in order. key(e): the number a mark is saved under. skip: parts that are not the text.
// get()/set(list): the saved marks of this page, each {v: key, s: first letter, e: end letter, c: color, id}.
function createMarks({stage, layer, units, key, skip, get, set, turn, onTool}) {
  const root = document.documentElement; let tool = null, past = [], drag = null, preview = null, tray = null;
  function nodes(u) { const w = document.createTreeWalker(u, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT}), out = []; let n, at = 0; while ((n = w.nextNode())) { out.push([n, at]); at += n.length; } return out; }
  // Where letters s to e of a unit are on the screen, one box for each line.
  function boxes(list, s, e) {
    const out = [], range = document.createRange();
    for (const [n, at] of list) {
      const a = Math.max(0, s - at), b = Math.min(n.length, e - at); if (a >= b) continue;
      range.setStart(n, a); range.setEnd(n, b);
      for (const r of range.getClientRects()) {
        if (r.width < .5) continue; const p = out[out.length - 1];
        if (p && Math.abs(p.bottom - r.bottom) < r.height * .5 && r.left > p.left - 2 && r.left - p.right < 26) { p.right = Math.max(p.right, r.right); p.top = Math.min(p.top, r.top); p.bottom = Math.max(p.bottom, r.bottom); }
        else out.push({left: r.left, right: r.right, top: r.top, bottom: r.bottom});
      }
    }
    return out;
  }
  function rects() {
    const list = preview || get(); if (!list.length) return [];
    const by = new Map(units().map(u => [String(key(u)), u])), cache = new Map(), out = [];
    for (const m of list) { const u = by.get(String(m.v)); if (!u) continue; if (!cache.has(u)) cache.set(u, nodes(u)); for (const r of boxes(cache.get(u), m.s, m.e)) out.push({...r, c: m.c}); }
    return out;
  }
  const dim = () => root.dataset.theme === 'dark' || (root.classList.contains('book') ? root.dataset.paper === 'night' : root.dataset.theme !== 'light'), strength = () => dim() ? .38 : .55;
  function draw() {
    const o = layer.getBoundingClientRect(), a = strength();
    layer.replaceChildren(...rects().map(r => { const d = el('i'); d.style.cssText = `left:${r.left - o.left - 1.5}px;top:${r.top - o.top}px;width:${r.right - r.left + 3}px;height:${r.bottom - r.top}px;background:${r.c};opacity:${a}`; return d; }));
  }
  // The same marks on the picture of a page that is being turned.
  function paint(g, ox, oy, w) { g.save(); g.globalAlpha = strength(); for (const r of rects()) if (r.right > ox && r.left < ox + w) { g.fillStyle = r.c; g.beginPath(); g.roundRect(r.left - ox - 1.5, r.top - oy, r.right - r.left + 3, r.bottom - r.top, 3); g.fill(); } g.restore(); }

  // Every word on screen now, in reading order.
  function words() {
    const h = stage.getBoundingClientRect(), v = h.width ? h : {left: 0, right: innerWidth, top: 0, bottom: innerHeight}, out = [];
    const seen = r => r.right > v.left && r.left < v.right && r.bottom > Math.max(0, v.top) && r.top < Math.min(innerHeight, v.bottom);
    for (const u of units()) {
      if (![...u.getClientRects()].some(seen)) continue; const list = nodes(u), text = list.map(x => x[0].data).join('');
      for (const m of text.matchAll(/\S+/g)) { const bs = boxes(list, m.index, m.index + m[0].length); if (bs.some(seen)) out.push({u: key(u), s: m.index, e: m.index + m[0].length, bs, text, starts: seen(bs[0])}); }
    }
    return out;
  }
  const near = (ws, x, y) => { let best = -1, d = 1e9; ws.forEach((w, i) => { for (const b of w.bs) { const q = Math.max(b.left - x, 0, x - b.right) + 4 * Math.max(b.top - y, 0, y - b.bottom); if (q < d) { d = q; best = i; } } }); return d < 260 ? best : -1; };
  function spans(ws, a, b) { const out = []; for (const w of ws.slice(Math.min(a, b), Math.max(a, b) + 1)) { const p = out[out.length - 1]; if (p && p.v === w.u) p.e = w.e; else out.push({v: w.u, s: w.s, e: w.e, text: w.text}); } return out; }
  function without(list, sp) { let out = list; for (const q of sp) out = out.flatMap(m => String(m.v) !== String(q.v) || m.e <= q.s || m.s >= q.e ? [m] : [m.s < q.s && {...m, e: q.s}, m.e > q.e && {...m, s: q.e}].filter(Boolean)); return out.filter(m => m.e > m.s); }
  function change(list, sp, c) {
    const out = without(list, sp); if (c === 'erase') return out;
    const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    for (const q of sp) { // marks of one color that touch become one mark
      let {s, e} = q; for (let i = out.length; i--;) { const m = out[i]; if (String(m.v) !== String(q.v) || m.c !== c) continue; if (m.e <= s && !q.text.slice(m.e, s).trim() || m.s >= e && !q.text.slice(e, m.s).trim()) { s = Math.min(s, m.s); e = Math.max(e, m.e); out.splice(i, 1); } }
      out.push({v: q.v, s, e, c, id});
    }
    return out;
  }
  function commit(sp) { const was = get(), now = change(was, sp, tool); if (JSON.stringify(was) !== JSON.stringify(now)) { past.push(was); if (past.length > 60) past.shift(); set(now); } preview = null; draw(); state(); }
  function undo() { if (!past.length) return; set(past.pop()); draw(); state(); }

  stage.addEventListener('pointerdown', e => {
    if (!tool || !e.isPrimary || e.button) return; e.stopImmediatePropagation(); e.preventDefault();
    const ws = words(), at = near(ws, e.clientX, e.clientY); if (at < 0) return; drag = {id: e.pointerId, ws, from: at, to: at}; show();
  }, true);
  const show = () => { preview = change(get(), spans(drag.ws, drag.from, drag.to), tool); draw(); };
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; e.stopImmediatePropagation(); const at = near(drag.ws, e.clientX, e.clientY); if (at >= 0 && at !== drag.to) { drag.to = at; show(); } }, true);
  addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.id) return; e.stopImmediatePropagation(); const d = drag; drag = null; commit(spans(d.ws, d.from, d.to)); }, true);
  addEventListener('pointercancel', e => { if (!drag || e.pointerId !== drag.id) return; drag = null; preview = null; draw(); }, true);
  stage.addEventListener('click', e => { if (tool) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  // Words already selected by hand take the color straight away.
  function useSelection() { const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return; const r = s.getRangeAt(0), all = []; for (const u of units()) { if (!r.intersectsNode(u)) continue; const list = nodes(u), text = list.map(x => x[0].data).join(''); for (const m of text.matchAll(/\S+/g)) { const mid = m.index + (m[0].length >> 1), n = list.findLast(x => x[1] <= mid); if (n && r.isPointInRange(n[0], mid - n[1])) all.push({u: key(u), s: m.index, e: m.index + m[0].length, text}); } } s.removeAllRanges(); if (all.length) commit(spans(all, 0, all.length - 1)); }
  function pick(t) { tool = t; root.classList.toggle('marking', !!t); if (t && t !== 'erase') useSelection(); else if (t) getSelection().removeAllRanges(); state(); onTool?.(t); }
  function state() { if (!tray) return; for (const b of tray.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === tool); tray.querySelector('.m-undo').disabled = !past.length; }
  function makeTray() {
    tray = el('div', 'm-tray'); tray.setAttribute('role', 'toolbar'); tray.setAttribute('aria-label', 'Highlighter');
    const add = (c, label, html, go) => { const b = el('button', c); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.innerHTML = html; b.onclick = go; tray.append(b); return b; };
    add('m-turn', 'Page back', svg('prev'), () => turn(-1));
    for (const [name, c] of COLORS) { const b = add('m-color', name + ' highlighter', '<i></i>', () => pick(c)); b.dataset.tool = c; b.style.setProperty('--c', c); b.onpointerdown = e => e.preventDefault(); }
    add('', 'Eraser', svg('erase'), () => pick('erase')).dataset.tool = 'erase'; add('m-undo', 'Undo', svg('undo'), undo);
    add('m-turn', 'Next page', svg('next'), () => turn(1)); add('m-done', 'Done', 'Done', () => pick(null)); state(); return tray;
  }
  return {draw, paint, words, makeTray, COLORS, get on() { return !!tool; }, open() { pick(COLORS[0][1]); }, close() { pick(null); }, reset() { past = []; drag = preview = null; state(); },
    find(v, s) { const u = units().find(u => String(key(u)) === String(v)); if (!u) return null; const n = nodes(u).findLast(x => x[1] <= s); if (!n) return u; const r = document.createRange(), at = Math.min(s - n[1], n[0].length - 1); r.setStart(n[0], Math.max(0, at)); r.setEnd(n[0], Math.max(0, at) + 1); return r; },
    textOf(v, s, e) { const u = units().find(u => String(key(u)) === String(v)); return u ? nodes(u).map(x => x[0].data).join('').slice(s, e).replace(/\s+/g, ' ') : ''; }};
}

// The light over the book: -100 is daylight from a window, 0 is as it was, 100 is a warm lamp in a dark room.
function createLight(stage) {
  const a = el('div', 'b-light'); a.setAttribute('aria-hidden', 'true'); stage.append(a);
  return v => { v = Math.max(-100, Math.min(100, Number(v) || 0)); a.hidden = !v; a.className = 'b-light ' + (v < 0 ? 'day' : 'lamp'); a.style.opacity = Math.abs(v) / 100; };
}
function lightSlider(value, on) {
  const box = el('label', 'm-light'), i = el('input'); i.type = 'range'; i.min = -100; i.max = 100; i.step = 5; i.value = value || 0; i.setAttribute('aria-label', 'Light: daylight to lamp light');
  i.oninput = () => { if (Math.abs(i.value) < 8) i.value = 0; on(Number(i.value)); }; box.append(el('span', '', 'Daylight'), i, el('span', '', 'Lamp')); return box;
}
globalThis.ReaderMarks = {createMarks, createLight, lightSlider};
})();
