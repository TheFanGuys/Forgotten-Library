// Full-text search helpers for "Search inside books".
// The word index (search/, built by tools/build-search-index.py) says which
// books contain each word. Only books on the visible results page are opened
// to find the passage, and nothing is fetched until a search is submitted.

const strip = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const words = s => (strip(s).match(/[a-z0-9]+/g) || []).filter(w => w.length >= 2 && w.length <= 30);

// Old books mix British and American spelling; search both.
const spelling = [
 ['color','colour'],['colors','colours'],['colored','coloured'],['coloring','colouring'],['honor','honour'],['labor','labour'],
 ['favor','favour'],['harbor','harbour'],['neighbor','neighbour'],['behavior','behaviour'],['vapor','vapour'],['odor','odour'],
 ['humor','humour'],['vigor','vigour'],['rumor','rumour'],['armor','armour'],['parlor','parlour'],['savior','saviour'],
 ['center','centre'],['meter','metre'],['theater','theatre'],['fiber','fibre'],['gray','grey'],['plow','plough'],
 ['jewelry','jewellery'],['mold','mould'],['catalog','catalogue'],['program','programme'],['defense','defence'],['offense','offence']
];
const alt = new Map();
for (const [a, b] of spelling) { alt.set(a, b); alt.set(b, a); }
export function forms(w) {
 const out = new Set([w]);
 const add = x => { out.add(x); if (alt.has(x)) out.add(alt.get(x)); };
 add(w);
 if (w.length > 3) { add(w + 's'); if (/(s|x|z|ch|sh)$/.test(w)) add(w + 'es'); }
 if (w.length > 4 && w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
 return [...out];
}

let manifest, shardList, supplement;
const shards = new Map();
async function gunzipJSON(url) {
 const res = await fetch(url);
 if (!res.ok) throw Error('Search index unavailable');
 const text = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).text();
 return JSON.parse(text);
}
export async function loadManifest() {
 if (!manifest) manifest = fetch('./search/manifest.json',{cache:'no-cache'}).then(r => { if (!r.ok) throw Error('Search index unavailable'); return r.json(); })
  .then(m => { shardList = new Set(m.shards); return m; })
  .catch(e => { manifest = undefined; throw e; });
 return manifest;
}
function shardFor(w) {
 for (let n = Math.min(5, w.length); n >= 2; n--) if (shardList.has(w.slice(0, n))) return w.slice(0, n);
 return null;
}
async function postings(w) {
 if (!supplement) supplement = loadManifest().then(m => m.supplement
   ? gunzipJSON('./search/' + m.supplement.file + '.json.gz')
   : null).catch(e => { supplement=undefined; throw e; });
 const overlay = supplement.then(d=>d&&Object.hasOwn(d,w)?d[w]:null);
 const key = shardFor(w);
 if (!key) {
   const add=await overlay;
   if(!add)return null;
   const result=new Map();
   for(let i=0;i<add.length;i+=2)result.set(add[i],add[i+1]);
   return result;
 }
 if (!shards.has(key)) shards.set(key, gunzipJSON('./search/shards/' + key + '.json.gz').catch(e => { shards.delete(key); throw e; }));
 const [shard,add] = await Promise.all([shards.get(key),overlay]);
 const flat=Object.hasOwn(shard,w)?shard[w]:null;
 if(!flat&&!add)return null;
 const m = new Map();
 if(flat)for (let i = 0, b = 0; i < flat.length; i += 2) { b += flat[i]; m.set(b, flat[i + 1]); }
 if(add)for(let i=0;i<add.length;i+=2)m.set(add[i],add[i+1]);
 return m;
}

// Returns books that contain every query word (in any spelling form), best first.
export async function lookup(query, eligibleIds, wordCounts) {
 const m = await loadManifest();
 const terms = [...new Set(words(query))];
 if (!terms.length) return {terms, books: [], indexed: new Set(m.books)};
 let combined = null;
 for (const t of terms) {
  const union = new Map();
  for (const f of forms(t)) {
   const p = await postings(f);
   if (p) for (const [b, tf] of p) union.set(b, (union.get(b) || 0) + tf);
  }
  if (combined === null) combined = new Map([...union].map(([b, tf]) => [b, [tf]]));
  else for (const [b, tfs] of combined) union.has(b) ? tfs.push(union.get(b)) : combined.delete(b);
  if (!combined.size) break;
 }
 const books = [];
 for (const [b, tfs] of combined) {
  const id = m.books[b];
  if (!eligibleIds.has(id)) continue;
  const size = Math.max(2000, wordCounts.get(id) || 50000);
  const score = tfs.reduce((s, tf) => s + Math.log1p(10000 * tf / size) + 0.15 * Math.log1p(tf), 0);
  books.push({id, mentions: Math.min(...tfs), score});
 }
 books.sort((a, b) => b.score - a.score || b.mentions - a.mentions);
 return {terms, books, indexed: new Set(m.books)};
}

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const termPattern = t => '(?:' + forms(t).map(escape).join('|') + ')';

// Ranges to highlight in one reader section. "phrase" means the words appear
// together in order; "nearby" means each word appears within a short stretch.
export function findInSection(text, query) {
 const terms = [...new Set(words(query))];
 if (!terms.length) return {kind: 'none', ranges: [], starts: []};
 const phrase = new RegExp('(?<![\\p{L}\\p{N}])' + words(query).map(termPattern).join('[^\\p{L}\\p{N}]{1,12}') + '(?![\\p{L}\\p{N}])', 'giu');
 const ranges = [];
 for (const hit of text.matchAll(phrase)) ranges.push([hit.index, hit.index + hit[0].length]);
 if (ranges.length) return {kind: 'phrase', ranges, starts: ranges.map((_, i) => i)};
 if (terms.length < 2) return {kind: 'none', ranges: [], starts: []};
 const each = [];
 terms.forEach((t, ti) => {
  for (const hit of text.matchAll(new RegExp('(?<![\\p{L}\\p{N}])' + termPattern(t) + '(?![\\p{L}\\p{N}])', 'giu'))) each.push([hit.index, hit.index + hit[0].length, ti]);
 });
 each.sort((a, b) => a[0] - b[0]);
 const starts = [], used = new Set(), span = 300;
 for (let i = 0; i < each.length; i++) {
  const seen = new Set();
  for (let j = i; j < each.length && each[j][0] - each[i][0] <= span; j++) {
   seen.add(each[j][2]);
   if (seen.size === terms.length) { starts.push(i); for (let k = i; k <= j; k++) used.add(k); i = j; break; }
  }
 }
 if (!starts.length) return {kind: 'none', ranges: [], starts: []};
 // Keep only words that belong to a nearby group, and remember where each group starts.
 const keep = each.map((r, i) => [r, i]).filter(([, i]) => used.has(i));
 const index = new Map(keep.map(([, i], n) => [i, n]));
 return {kind: 'nearby', ranges: keep.map(([r]) => [r[0], r[1]]), starts: starts.map(i => index.get(i))};
}

// Up to `limit` places in a book, each with an excerpt and where to open it.
export function findInBook(chunks, query, limit = 3) {
 const all = chunks.map((c, s) => [s, findInSection(c, query)]).filter(([, f]) => f.kind !== 'none');
 // Exact phrases win; "nearby" places are shown only when the phrase never appears.
 const kind = all.some(([, f]) => f.kind === 'phrase') ? 'phrase' : all.length ? 'nearby' : 'none';
 const use = all.filter(([, f]) => f.kind === kind);
 const hits = [];
 let total = 0;
 for (const [s, found] of use) {
  total += found.starts.length;
  let shownTo = -1;
  for (const m of found.starts) {
   if (hits.length >= limit) break;
   if (found.ranges[m][0] < shownTo) continue; // already visible in the previous excerpt
   const ex = excerpt(chunks[s], found, m);
   shownTo = ex.end;
   hits.push({kind, section: s + 1, match: m, ...ex});
  }
 }
 return {kind, total, hits};
}

function excerpt(text, found, m) {
 const first = found.ranges[m];
 let from = Math.max(0, first[0] - 70), to = Math.min(text.length, first[1] + 150);
 if (from > 0) { const sp = text.indexOf(' ', from); if (sp > -1 && sp < first[0]) from = sp + 1; }
 if (to < text.length) { const sp = text.lastIndexOf(' ', to); if (sp > first[1]) to = sp; }
 const marks = found.ranges.filter(([a, b]) => a >= from && b <= to).map(([a, b]) => [a - from, b - from]);
 return {text: text.slice(from, to), marks, before: from > 0, after: to < text.length, end: to};
}

// Text with <mark> elements, collapsing whitespace for compact excerpts.
export function marked(text, marks, {collapse = false, className = ''} = {}) {
 const frag = document.createDocumentFragment();
 const tidy = s => collapse ? s.replace(/\s+/g, ' ') : s;
 let at = 0;
 marks.forEach(([a, b], i) => {
  if (a > at) frag.append(tidy(text.slice(at, a)));
  const mk = document.createElement('mark');
  if (className) mk.className = className;
  mk.dataset.hit = i;
  mk.textContent = tidy(text.slice(a, b));
  frag.append(mk);
  at = b;
 });
 if (at < text.length) frag.append(tidy(text.slice(at)));
 return frag;
}
