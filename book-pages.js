// Works out which page of the printed book each paragraph was on, so the book view, the contents and the index agree.
// The texts carry no page breaks, but most contents pages say "Chapter V ... 54". Each line is matched to its heading
// in the text, and the pages in between are worked out from the amount of text. Stored texts are never changed.
const GAP = /\r?\n\s*\r?\n/;
export const cutParts = chunks => chunks.flatMap(c => c.split(GAP));
const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const ROMAN = /^(?=[ivxlc])(?:c{0,3})(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/;
const VALUE = {i: 1, v: 5, x: 10, l: 50, c: 100};
const roman = s => { let n = 0; for (let i = 0; i < s.length; i++) n += VALUE[s[i]] < (VALUE[s[i + 1]] || 0) ? -VALUE[s[i]] : VALUE[s[i]]; return n; };
const SPELLED = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const ORDINAL = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
const count = w => /^\d{1,3}$/.test(w) ? +w : ROMAN.test(w) ? roman(w) : SPELLED.indexOf(w) + 1 || ORDINAL.indexOf(w) + 1;
const KIND = {chapter: 'c', chap: 'c', ch: 'c', lecture: 'l', book: 'b', part: 'p', section: 's', sect: 's', letter: 'e', appendix: 'a', canto: 't', essay: 'y', act: 'x', lesson: 'n', volume: 'v', vol: 'v', division: 'd', article: 'r', sermon: 'm', psalm: 'q', story: 'o', tale: 'o', plate: 'z'};
// "Chapter IV. The Forge" -> {kind: 'c', n: 4, rest: 'the forge'}
function read(flat) {
  const w = flat.split(' '), k = KIND[w[0]];
  if (w[0] === 'the' && w[2] && KIND[w[2]] && ORDINAL.includes(w[1])) return {kind: KIND[w[2]], n: count(w[1]), rest: w.slice(3).join(' ')};
  if (k && w[1] && count(w[1])) return {kind: k, n: count(w[1]), rest: w.slice(2).join(' ')};
  if (k && w[1] && k === 'a' && /^[a-h]$/.test(w[1])) return {kind: k, n: w[1].charCodeAt(0), rest: w.slice(2).join(' ')};
  if (count(w[0]) && !SPELLED.includes(w[0]) && !ORDINAL.includes(w[0]) && (w.length > 1 || w[0] !== 'c')) return {kind: '', n: count(w[0]), rest: w.slice(1).join(' ')};
  return {kind: null, n: 0, rest: flat};
}
const HEAD = /^(?:(?:the |general |detailed |table of |brief )*contents?(?: of .{0,40})?|contents .{0,30}|synopsis|table)(?: (?:chap(?:ter)?|page|pages|no|pp|vol(?:ume)? \w+|guide no \d+))*$/;
// A number at the end of a line, after dots or a space.
const LAST = /^(.*?[^\s.·…_,])[\s.·…_=,—-]*?(?:[\s.·…]|--|—)[\s_=]*(?:(?:page|p\.?|pp\.?)\s*)?(\d,\d{3}|\d{1,4}|[ivxlc]{1,7})(?:\s*(?:[-–—]|to|and|,)+\s*(?:\d,\d{3}|\d{1,4}))*[\s._=)\]]*$/i;
const words = s => (s.match(/\p{L}{2,}/gu) || []).length;

function contentsLists(parts) {
  const lists = []; let after = 0;
  for (let i = 0; i < parts.length; i++) {
    if (i < after || parts[i].length > 6000) continue;
    const first = parts[i].trimStart().split(/\r?\n/)[0]; if (first.length > 90 || !HEAD.test(norm(first))) continue;
    if (/^table$/.test(norm(first))) continue;
    const list = {from: i, entries: [], to: i}, seen = new Set(); let idle = 0, open = null, k = i;
    // A synopsis may open with a few words from the author; its list starts at the first chapter.
    if (norm(first) === 'synopsis') { k = parts.slice(i + 1, i + 30).findIndex(p => /^chapter (?:1|i|one)\b/.test(norm(p.slice(0, 40)))) + i + 1; if (k === i) continue; }
    const close = num => { if (open && (words(open.text) || open.text.trim())) { open.num = num; open.flat = norm(open.text); if (open.flat) list.entries.push(open); } open = null; };
    outer: for (; k < parts.length && k < i + 900; k++) {
      const p = parts[k], lines = [...p.matchAll(/[^\r\n]+/g)], start = k === i ? 1 : 0, flat = norm(p.slice(0, 200));
      if (k > i) {
        // The first chapter heading coming round again means the book itself has begun.
        if (lines.length <= 5 && p.length < 260 && !LAST.test(p.trim()) && seen.has(flat) && list.entries.length > 1) break;
        // A bare "Chapter I" after a list that already named its chapters, or never used the word, is the book itself.
        const lab = lines.length < 3 && p.length < 120 && !LAST.test(p.trim()) ? read(flat) : null;
        if (lab?.kind && lab.n && list.entries.length > 2) { const of = list.entries.map(e => e.lab).filter(l => l.n && (l.kind || 'c') === lab.kind); if (of.some(l => l.n === lab.n) && (lab.kind === 'c' || of.filter(l => l.n === lab.n).length > 1) && !list.entries.some(e => e.lab.kind === 'b' || e.lab.kind === 'p' || e.lab.kind === 'v')) break; if (!of.length && list.numbered && lab.kind === 'c') break; }
        if (HEAD.test(norm(lines[0]?.[0] || ''))) break;
        if (/^(?:list of )?(?:illustrations|plates|maps|figures)\b/.test(flat) && lines.length < 3) break;
      }
      if (k > i && lines.length <= 3 && p.length < 200 && flat) seen.add(flat);
      let got = false; const numbered = lines.slice(start).some(l => LAST.test(l[0].trim())), long = p.length > 500 && !numbered;
      // A summary of the chapter under a numbered line belongs to that line, not to the next one.
      if (list.numbered && open && open.lab.kind == null && lines[start] && (LAST.test(lines[start][0].trim()) || open.long)) open = null;
      if (long && !(open && lines.length)) idle += list.numbered ? 1 : 3;
      for (const l of lines.slice(start)) {
        const t = l[0].trim(); if (!t || /^[\s*_=.\-–—]+$/.test(t)) continue; const f = norm(t); if (/^(?:chap(?:ter)?|page|pages|no|chapter page|vol|volume)?$|^guide no \d+$/.test(f)) continue;
        const m = LAST.exec(t), lab = read(f), a = l.index + l[0].indexOf(t), z = a + t.length;
        const bareRoman = m && !/\d/.test(m[2]) && (ROMAN.test(f) || !/\s{2,}|\.{2,}/.test(t));
        const num = m && !bareRoman && !(lab.kind != null && !lab.rest) ? m[2] : null;
        if (lab.kind != null && lab.n && (!open || open.lab.kind == null || open.lab.n !== lab.n)) { if (open) close(null); }
        else if (open && !list.numbered && !/^\s{3,}/.test(l[0]) && lines.length > 3 && open.lines && !numbered) close(null);
        open ||= {text: '', lab, spans: [], lines: 0};
        open.text += ' ' + (num ? m[1] : t); open.spans.push([k, a, z, num ? a + t.lastIndexOf(m[2]) : -1]); open.lines++; got ||= !!num || (lab.kind != null && !!lab.n);
        if (num) { list.numbered = true; open.alone = norm(m[1]); open.short = m[1]; close(num.replace(',', '')); }
      }
      if (open && k > i && !numbered && (open.lab.kind == null || open.lines > 1) && !list.numbered) close(null);
      if (open && list.numbered && p.length > 160) open.long = true;
      if (open && open.text.length > 2500) open = null;
      idle = got ? 0 : idle + (p.length > 200 ? 1 : .34); if (idle > 3) break outer;
      if (got) list.to = k;
    }
    if (open) close(null);
    while (list.entries.length && list.entries.at(-1).spans[0][0] > list.to) list.entries.pop();
    // Some lists put the page in brackets after the first words: "Chapter 2.--Arabia and the Arabs (33) emigrations (35) ..."
    if (!list.numbered) { const inside = e => /^([^()]{3,160}?)\s*\((\d{1,4})(?:\s*[-–—]\s*\d+)?\)/.exec(e.text.replace(/\s+/g, ' ').trim()), hit = list.entries.filter(inside); if (hit.length > 5 && hit.length > list.entries.length * .3) for (const e of hit) { const m = inside(e); e.num = m[2]; e.short = m[1]; e.alone = norm(m[1]); } }
    if (list.entries.length > 1) { lists.push(list); after = list.to + 1; }
  }
  return lists;
}

function headings(parts, from, to) {
  const out = [];
  for (let k = from; k < to; k++) {
    const p = parts[k];
    const lead = /^\s*(?:=([^=\n]{3,120})=|_([^_\n]{3,120})_|~([^~\n]{3,120})~|([A-Z][A-Z ,'’&-]{4,90})(?=[.:—]|--))/.exec(p);
    if (lead && p.length > lead[0].length + 40) { const flat = norm(lead.slice(1).find(Boolean)); if (flat) { out.push({k, flat, ...read(flat), size: flat.length, lead: true}); continue; } }
    if (p.length > 700) continue;
    const t = p.trim(); if (!t || t.length > 420 || t.startsWith('[')) continue;
    const lines = t.split(/\r?\n/); if (lines.length > 7) continue; const flat = norm(t); if (!flat || flat.length > 330) continue;
    const r = read(flat), plain = /[a-z,;][^A-Z]{0,3}$/.test(t) && lines.length > 1 && t.length > 130 && r.kind == null; if (plain) continue;
    const h = {k, flat, ...r, size: t.length}; if (r.kind != null && !r.rest && parts[k + 1] && parts[k + 1].length < 330) h.next = norm(parts[k + 1]);
    out.push(h);
  }
  return out;
}
const bare = s => s ? s.replace(/^(?:the|a|an) /, '') : s;
const like = (a, b) => { a = bare(a); b = bare(b); if (!a || !b) return 0; if (a === b) return a.length > 2 ? 3 : 1; const [s, l] = a.length < b.length ? [a, b] : [b, a]; if (s.length >= 7 && l.startsWith(s + ' ') ) return s.length / l.length > .45 || s.length > 22 ? 2.6 : 1.6; if (s.length > 14 && l.startsWith(s.slice(0, Math.max(14, Math.floor(s.length * .7))))) return 2; return 0; };
function match(list, heads) {
  const byN = new Map(), byWord = new Map();
  heads.forEach((h, i) => { if (h.n) { const a = byN.get(h.n) || []; a.push(i); byN.set(h.n, a); } for (const s of new Set([h.flat, h.rest, h.next].map(bare))) if (s) { const w = s.slice(0, 5), a = byWord.get(w) || []; a.push(i); byWord.set(w, a); } });
  const pairs = [];
  list.entries.forEach((e, i) => {
    const flat = e.flat, r = read(flat), c = new Map(), own = e.alone && e.alone !== flat ? bare(e.alone) : null;
    for (const s of [flat, r.rest, own].map(bare)) if (s) for (const h of byWord.get(s.slice(0, 5)) || []) c.set(h, 0);
    if (r.n) for (const h of byN.get(r.n) || []) c.set(h, 0);
    let best = [];
    for (const j of c.keys()) {
      const h = heads[j]; let s = Math.max(like(flat, h.flat), like(r.rest, h.rest), like(r.rest, h.flat), like(flat, h.rest), h.next ? like(r.rest, h.next) : 0, own ? Math.max(like(own, h.flat), like(own, h.rest)) : 0) - (h.lead ? .3 : 0);
      if (r.n && h.n === r.n && (r.kind === h.kind || (r.kind || 'c') === (h.kind || 'c'))) s += r.kind && h.kind ? 2 : 1.4; else if (r.n && h.n && r.kind != null && h.kind != null && s < 3) s = 0;
      if (s >= 1.4) best.push([s, j]);
    }
    best.sort((a, b) => b[0] - a[0]); for (const [s, j] of best.slice(0, 24)) pairs.push({i, j, s});
  });
  // The best run of matches that goes forward through both the list and the book.
  pairs.sort((a, b) => a.i - b.i || b.j - a.j); if (pairs.length > 6000) pairs.length = 6000;
  const tree = new Array(heads.length + 2).fill(null), ask = j => { let b = null; for (let x = j; x > 0; x -= x & -x) if (tree[x] && (!b || tree[x].t > b.t)) b = tree[x]; return b; }, put = (j, v) => { for (let x = j + 1; x < tree.length; x += x & -x) if (!tree[x] || tree[x].t < v.t) tree[x] = v; };
  let top = null;
  for (let a = 0; a < pairs.length;) { let b = a; const row = []; while (b < pairs.length && pairs[b].i === pairs[a].i) row.push(pairs[b++]); for (const p of row) { const u = ask(p.j); p.t = p.s + (u?.t || 0); p.up = u; } for (const p of row) { put(p.j, p); if (!top || p.t > top.t) top = p; } a = b; }
  const chain = []; for (let p = top; p; p = p.up) chain.push(p); chain.reverse();
  for (const p of chain) list.entries[p.i].to = heads[p.j].k;
}

export function pageMap(parts) {
  const size = parts.map(p => p.length + 2), at = [0]; for (const s of size) at.push(at.at(-1) + s);
  let end = parts.length; const lists = contentsLists(parts);
  for (let k = parts.length - 1; k > parts.length * .55; k--) if (/^(?:general |analytical |alphabetical )?index(?: of .{0,30}| to .{0,30})?$/.test(norm(parts[k].trimStart().split(/\r?\n/)[0]))) end = k;
  // Two lists in a row (a short one and a detailed one) both look at the text after them; a later volume starts afresh.
  lists.forEach((l, i) => { let stop = end; for (const m of lists.slice(i + 1)) if (at[m.from] - at[l.to] > 40000) { stop = m.from; break; }
    const one = headings(parts, l.to + 1, stop); match(l, one); const got = l.entries.filter(e => e.to != null).length;
    // A chain squeezed into a few pages is another list (a longer contents, or the illustrations). Look past it.
    for (let turn = 0, from = l.to + 1; turn < 3; turn++) { const t = l.entries.filter(e => e.to != null).map(e => e.to); if (t.length < 3) break; const mid = t[Math.floor(t.length * .8)]; if (at[mid] - at[t[0]] > (at[stop] - at[l.to]) * .12) break;
      from = mid + 1; const keep = l.entries.map(e => e.to); l.entries.forEach(e => { delete e.to; }); match(l, headings(parts, from, stop)); const now = l.entries.filter(e => e.to != null).length; if (now < t.length * .5) { l.entries.forEach((e, n) => { e.to = keep[n]; }); break; } }
    if (stop !== end) { const keep = l.entries.map(e => e.to); l.entries.forEach(e => { delete e.to; }); match(l, headings(parts, l.to + 1, end)); if (l.entries.filter(e => e.to != null).length < got * 1.25 + 1) l.entries.forEach((e, n) => { e.to = keep[n]; }); } });
  // Every line that has both a printed number and a heading fixes one point.
  const spots = new Map();
  for (const l of lists) for (const e of l.entries) if (e.to != null && /^\d+$/.test(e.num || '') && +e.num) { const n = +e.num, was = spots.get(e.to); if (was == null || n < was) spots.set(e.to, n); }
  let pts = [...spots].map(([k, n]) => ({k, n, x: at[k]})).sort((a, b) => a.x - b.x);
  // Volumes start again at page 1, so split there; inside a run, keep the longest one that only goes up.
  const runs = []; { let run = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = run.at(-1); if (q && p.n < q.n * .5 && p.n < 60 && q.n > 60 && (pts[i + 1]?.n ?? p.n) < q.n && (pts[i + 2]?.n ?? p.n) < q.n) { runs.push(run); run = []; } run.push(p); } if (run.length) runs.push(run); }
  const clean = run => { const L = run.map(() => 1), up = run.map(() => -1); let b = 0; run.forEach((p, i) => { for (let j = 0; j < i; j++) if (run[j].n <= p.n && L[j] + 1 > L[i]) { L[i] = L[j] + 1; up[i] = j; } if (L[i] > L[b]) b = i; }); let out = []; for (let i = b; i >= 0; i = up[i]) out.push(run[i]); out.reverse();
    const rate = r => { const s = []; for (let i = 1; i < r.length; i++) if (r[i].n > r[i - 1].n) s.push((r[i].x - r[i - 1].x) / (r[i].n - r[i - 1].n)); s.sort((a, c) => a - c); return s[s.length >> 1]; };
    for (let pass = 0; pass < 4 && out.length > 3; pass++) { const m = rate(out), bad = out.findIndex((p, i) => { const l = out[i - 1], r = out[i + 1], ok = (a, c) => { if (!a || !c) return true; const d = c.x - a.x, want = (c.n - a.n) * m; return Math.abs(d - want) < Math.max(want * 2.5, m * 6); }; return !ok(l, p) && !ok(p, r) || (!l && !ok(p, r)) || (!r && !ok(l, p)); }); if (bad < 0) break; out.splice(bad, 1); }
    // Dates and other stray numbers ask for far more pages than the text between could fill.
    for (let i = 1; i < out.length; i++) { const m = rate(out); if ((out[i].n - out[i - 1].n) * m > 7 * (out[i].x - out[i - 1].x) + m * 18) { out = i > out.length / 2 ? out.slice(0, i) : out.slice(i); i = 0; } }
    return {pts: out, rate: rate(out)}; };
  const sets = runs.map(clean).filter(r => r.pts.length > 1 && r.rate > 250 && r.rate < 12000);
  const asked = new Set(lists.flatMap(l => l.entries.filter(e => +e.num).map(e => e.flat))).size, held = sets.reduce((n, r) => n + r.pts.length, 0), last = sets.at(-1)?.pts.at(-1);
  const printed = held >= 3 && last.n - sets.at(-1).pts[0].n >= 8 && (held >= asked * .3 || (held >= 6 && last.n - sets.at(-1).pts[0].n > .5 * Math.max(...lists.at(-1).entries.map(e => +e.num || 0))));
  const total = at.at(-1);
  if (!printed) { sets.length = 0; sets.push({pts: [{x: 0, n: 1, k: 0}], rate: 1900}); }
  // Page of the letter `x`. Whole numbers fall exactly on the headings the contents names.
  const number = x => {
    let s = sets[0]; for (const t of sets) if (x >= t.pts[0].x - (t.pts[0].n - 1) * t.rate) s = t; const p = s.pts;
    if (x < p[0].x && s === sets[0] && p[0].n > 60 && x < p[0].x) return 0; // a later volume: what comes before is front matter
    if (x < p[0].x) return Math.floor(p[0].n - (p[0].x - x) / s.rate + 1e-9);
    let i = 0; while (i + 1 < p.length && p[i + 1].x <= x) i++;
    if (i + 1 < p.length) return Math.min(p[i + 1].n, Math.floor(p[i].n + (p[i + 1].n - p[i].n) * (x - p[i].x) / (p[i + 1].x - p[i].x)));
    return Math.floor(p[i].n + (x - p[i].x) / s.rate);
  };
  // The last page of the volume the letter x is in.
  const until = x => { const i = sets.findIndex(s => x < s.pts[0].x - (s.pts[0].n - 1) * s.rate); return number((i > 0 ? Math.floor(sets[i].pts[0].x - (sets[i].pts[0].n - 1) * sets[i].rate) : total) - 1); };
  const exact = new Map(sets.flatMap(s => s.pts.map(p => [p.k, p.n])));
  let page = (k, part = 0) => part === 0 && exact.get(k) || number(at[k] + part * size[k]);
  const share = (k, part = 0) => (at[k] + part * size[k]) / total;
  // Contents lines, by paragraph: [start, end, where its number is, paragraph it leads to, its printed number]
  const links = new Map(), toc = [], tidy = t => t.replace(/[_=~]/g, '').replace(/\s+/g, ' ').replace(/[\s.·…]+$/, '').trim();
  for (const l of lists) for (const e of l.entries) {
    let to = null;
    for (const [k, a, z, num] of e.spans) { const row = links.get(k) || [], was = row.at(-1); if (was && was.e === e) { was[1] = z; if (num >= 0) was[2] = num; } else { const r = [a, z, num, e.to ?? null, e.num]; r.e = e; row.push(r); } links.set(k, row); to = k; }
    if (e.to != null) { const t = tidy((e.text.length > 90 || /\(\d/.test(e.text)) && words(e.short || '') > 1 ? e.short : e.text); toc.push({title: t.length > 120 ? t.slice(0, 118).replace(/\s\S*$/, '') + '…' : t, to: e.to, from: to}); }
  }
  // When few lines could be matched, the list is left as printed and the reader shows how far along it is instead of a page.
  const rowsAll = lists.flatMap(l => l.entries), clash = !printed && asked >= 4 && asked >= rowsAll.length * .25, loose = clash && rowsAll.filter(e => e.to != null).length < rowsAll.length * .6;
  if (loose) links.clear();
  for (const [k, row] of links) if (!row.some(r => r[3] != null)) links.delete(k);
  const one = toc.filter((t, i) => toc.findIndex(u => u.to === t.to) === i).sort((a, b) => a.to - b.to);
  if (one.length < 3) { one.length = 0; const seen = new Set(); for (const h of headings(parts, 0, end)) if ('cblpaytxe'.includes(h.kind || '?') && h.n && h.size < 200 && !h.lead) { const id = h.kind + h.n + (h.rest || ''); if (!seen.has(id)) { seen.add(id); const t = tidy(parts[h.k]); one.push({title: t.length > 120 ? t.slice(0, 118) + '…' : t, to: h.k}); } } if (one.length < 3) one.length = 0; }
  if (loose) { exact.clear(); page = (k, part = 0) => Math.floor(100 * share(k, part)); }
  for (const t of one) if (!exact.has(t.to)) { const n = page(t.to); if (n >= 1) exact.set(t.to, n); }
  return {printed, clash, loose, lists, at, exact, asked, held, sets, page, links, toc: one, last: k => until(at[k]), share};
}
