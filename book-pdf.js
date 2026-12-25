// Builds a PDF of a book on the reader's own device. Nothing is uploaded and no PDFs are stored.
// Plain letters use the fonts every PDF reader has. Greek, Cyrillic and rare signs load a font from assets/fonts/ only when a book needs it.
import {isProse, lineWidth, joinLines} from './book-text.js?v=1';
import {bookUrls} from './book-shelves.js?v=twenties-25';
import {getPictures, isPictured, pictureUrl, captionOf, NOTE, INNER} from './book-pictures.js?v=twenties-25';

const AFM = {"r":[250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541,350,500,350,333,500,444,1000,500,500,333,1000,556,333,889,350,611,350,350,333,333,444,444,350,500,1000,333,980,389,333,722,350,444,722,250,333,500,500,500,500,200,500,333,760,276,500,564,333,760,333,400,564,300,300,333,500,453,250,333,300,310,500,750,750,750,444,722,722,722,722,722,722,889,667,611,611,611,611,333,333,333,333,722,722,722,722,722,722,722,564,722,722,722,722,722,722,556,500,444,444,444,444,444,444,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,564,500,500,500,500,500,500,500,500],"i":[250,333,420,500,500,833,778,214,333,333,500,675,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,675,675,675,500,920,611,611,667,722,611,611,722,722,333,444,667,556,833,667,722,611,722,611,500,556,722,611,833,611,556,556,389,278,389,422,500,333,500,500,444,500,444,278,500,500,278,278,444,278,722,500,500,500,500,389,389,278,500,444,667,444,444,389,400,275,400,541,350,500,350,333,500,556,889,500,500,333,1000,500,333,944,350,556,350,350,333,333,556,556,350,500,889,333,980,389,333,667,350,389,556,250,389,500,500,500,500,275,500,333,760,276,500,675,333,760,333,400,675,300,300,333,500,523,250,333,300,310,500,750,750,750,500,611,611,611,611,611,611,889,667,611,611,611,611,333,333,333,333,722,667,722,722,722,722,722,675,722,722,722,722,722,556,611,500,500,500,500,500,500,500,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,675,500,500,500,500,500,444,500,444],"b":[250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520,350,500,350,333,500,500,1000,500,500,333,1000,556,333,1000,350,667,350,350,333,333,500,500,350,500,1000,333,1000,389,333,722,350,444,722,250,333,500,500,500,500,220,500,333,747,300,500,570,333,747,333,400,570,300,300,333,556,540,250,333,300,330,500,750,750,750,500,722,722,722,722,722,722,1000,722,667,667,667,667,389,389,389,389,722,722,778,778,778,778,778,570,778,722,722,722,722,722,611,556,500,500,500,500,500,500,722,444,444,444,444,444,278,278,278,278,500,556,500,500,500,500,500,570,500,556,556,556,556,500,556,500]};
const PAGE = {w: 432, h: 648, side: 36, top: 44, bottom: 48}; // 6 x 9 inches, like a printed book
const BODY = {size: 11.5, lead: 15.5};
const START = /^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m;
const END = /^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m;

// ---- letters
const HIGH = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const CODE = new Map();
for (let i = 32; i < 127; i++) CODE.set(String.fromCharCode(i), i);
for (let i = 160; i < 256; i++) CODE.set(String.fromCharCode(i), i);
[...HIGH].forEach((c, i) => { if (c.charCodeAt(0) > 255) CODE.set(c, 128 + i); });
// Some old files carry Windows quotes as control characters. Read them as what was meant.
const clean = s => s.normalize('NFC').replace(/[\u0080-\u009f]/g, c => HIGH[c.charCodeAt(0) - 128]).replace(/[​-‏⁠﻿­]/g, '').replace(/−/g, '–').replace(/[ -  　]/g, ' ');

// ---- the few parts of a TrueType file a PDF needs
function readFont(buffer) {
  const v = new DataView(buffer), tables = {};
  for (let i = 0, n = v.getUint16(4); i < n; i++) {
    const p = 12 + 16 * i;
    tables[String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3))] = v.getUint32(p + 8);
  }
  const unit = v.getUint16(tables.head + 18), box = [36, 38, 40, 42].map(o => Math.round(v.getInt16(tables.head + o) * 1000 / unit));
  const metrics = v.getUint16(tables.hhea + 34), up = Math.round(v.getInt16(tables.hhea + 4) * 1000 / unit), down = Math.round(v.getInt16(tables.hhea + 6) * 1000 / unit);
  const glyphs = new Map();
  for (let i = 0, n = v.getUint16(tables.cmap + 2); i < n; i++) {
    const t = tables.cmap + v.getUint32(tables.cmap + 8 + 8 * i), format = v.getUint16(t);
    if (format === 12) {
      for (let g = 0, k = v.getUint32(t + 12); g < k; g++) {
        const p = t + 16 + 12 * g, from = v.getUint32(p), to = v.getUint32(p + 4), id = v.getUint32(p + 8);
        for (let c = from; c <= to; c++) glyphs.set(c, id + c - from);
      }
    } else if (format === 4) {
      const k = v.getUint16(t + 6) / 2;
      for (let s = 0; s < k; s++) {
        const to = v.getUint16(t + 14 + 2 * s), from = v.getUint16(t + 16 + 2 * k + 2 * s), delta = v.getUint16(t + 16 + 4 * k + 2 * s), at = t + 16 + 6 * k + 2 * s, range = v.getUint16(at);
        for (let c = from; c <= to && c < 0xffff; c++) {
          let id = range ? v.getUint16(at + range + 2 * (c - from)) : c;
          if (id || !range) id = (id + delta) & 0xffff;
          if (id) glyphs.set(c, id);
        }
      }
    }
  }
  const width = id => Math.round(v.getUint16(tables.hmtx + 4 * Math.min(id, metrics - 1)) * 1000 / unit);
  return {buffer, glyphs, width, box, up, down, used: new Map()};
}

// ---- writing the file
const bytes = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const deflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const literal = s => '(' + s.replace(/[\\()]/g, '\\$&') + ')';
const hex4 = n => n.toString(16).padStart(4, '0');
const unicode = s => { let h = 'feff'; for (let i = 0; i < s.length; i++) h += hex4(s.charCodeAt(i)); return '<' + h + '>'; };
const num = n => String(Math.round(n * 100) / 100);

class Pdf {
  constructor() { this.parts = []; this.size = 0; this.at = []; this.push(bytes('%PDF-1.5\n%\xe2\xe3\xcf\xd3\n')); }
  push(b) { this.parts.push(b); this.size += b.length; }
  id() { this.at.push(0); return this.at.length; }
  put(id, text) { this.at[id - 1] = this.size; this.push(bytes(id + ' 0 obj\n' + text + '\nendobj\n')); }
  stream(id, head, data) { this.at[id - 1] = this.size; this.push(bytes(id + ' 0 obj\n<<' + head + '/Length ' + data.length + '>>\nstream\n')); this.push(data); this.push(bytes('\nendstream\nendobj\n')); }
  finish(root, info) {
    const start = this.size;
    this.push(bytes('xref\n0 ' + (this.at.length + 1) + '\n0000000000 65535 f \n' + this.at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size ' + (this.at.length + 1) + '/Root ' + root + ' 0 R/Info ' + info + ' 0 R>>\nstartxref\n' + start + '\n%%EOF\n'));
    return new Blob(this.parts, {type: 'application/pdf'});
  }
}

const CHAPTER = /^(?:chapter|book|part|section|volume|act|lecture|letter|canto|appendix|preface|introduction|contents|index|footnotes|glossary|conclusion|epilogue|prologue)\b/i;
const MARK = /(?<!\p{L})_(?=\S)([^_]+?)_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}=])=(?=[^\s=])([^=\n]{1,200}?)=(?![\p{L}\p{N}=])/gu;

/**
 * book: {title, author, year, subject, source}; raw: the whole source file as text;
 * pictures: the book's pictures.json or null, with getPicture(row) giving {data, head, w, h};
 * cover: {data: JPEG bytes, w, h} or null; loadFont(name) gives an ArrayBuffer.
 */
export async function makePdf({book, raw, edition = '', cover = null, pictures = null, getPicture = null, loadFont, progress = () => {}}) {
  const a = raw.match(START), b = raw.match(END);
  if (!a || !b) throw Error('Missing book markers');
  const split = s => s.trim().split(/\r?\n[^\S\r\n]*\r?\n/).map(x => x.replace(/\r/g, '').replace(/^(?:[^\S\n]*\n)+/, '').trimEnd()).filter(x => x.trim());
  const firstIndent = raw.slice(a.index + a[0].length, b.index).replace(/^(?:[^\S\n]*\n)+/, '');
  const blocks = split('.\n\n' + firstIndent).slice(1), width = lineWidth(blocks);
  const fonts = {}; // S, N, M: loaded only when needed
  const need = async (key, name) => fonts[key] ||= readFont(await loadFont(name));
  // Find out which extra fonts this book needs before laying out a single line.
  let odd = new Set();
  for (const c of clean(raw)) if (!CODE.has(c) && c > '~') odd.add(c);
  if (odd.size) {
    const serif = await need('S', 'pdf-serif.ttf');
    odd = [...odd].filter(c => !serif.glyphs.has(c.codePointAt(0)));
    if (odd.length) await need('N', 'pdf-symbols.ttf');
  }
  const pick = c => { const n = c.codePointAt(0); return fonts.S?.glyphs.has(n) ? 'S' : fonts.N?.glyphs.has(n) ? 'N' : ''; };
  const file = new Pdf(), pagesId = file.id(), resId = file.id(), fontId = file.id(), kids = [], outline = [];
  let page = [], y = 0, number = 0, count = 0, shown = new Map(); // shown: pictures on this page
  const placed = new Map(); // picture file name -> its object in the PDF

  const glyph = (key, c) => { const f = fonts[key], n = c.codePointAt(0), id = f.glyphs.get(n) || 0; if (id) f.used.set(id, n); return id; };
  // A word becomes runs of one font each: [font, encoded text, width in 1/1000 em]
  const cache = {r: new Map(), i: new Map(), b: new Map()};
  const RTL = /[֐-ۿיִ-﷿ﹰ-﻿]/;
  function shape(word, style) {
    const known = cache[style].get(word); if (known) return known;
    const runs = []; let total = 0, chars = [...word];
    if (RTL.test(word)) chars = chars.reverse(); // right-to-left scripts
    for (const c of chars) {
      const code = CODE.get(c); let key = style, text, w;
      if (code) { text = String.fromCharCode(code); w = AFM[style][code - 32]; }
      else {
        key = pick(c);
        if (!key) { key = style; text = '?'; w = AFM[style][31]; }
        else { const id = glyph(key, c); text = hex4(id); w = fonts[key].width(id); }
      }
      const last = runs[runs.length - 1];
      if (last && last[0] === key) { last[1] += text; last[2] += w; } else runs.push([key, text, w]);
      total += w;
    }
    const made = {runs, w: total}; cache[style].set(word, made); return made;
  }
  const show = (key, text) => (key === 'S' || key === 'N' || key === 'M') ? '<' + text + '>' : literal(text);

  async function endPage(footer = true) {
    if (footer) { number++; const s = String(number), w = s.length * 500 * 9 / 1000; page.push('/r 9 Tf 0 Tw 1 0 0 1 ' + num((PAGE.w - w) / 2) + ' 26 Tm ' + literal(s) + ' Tj'); }
    const c = file.id(), p = file.id();
    file.stream(c, '/Filter/FlateDecode', await deflate(bytes('BT\n' + page.join('\n') + '\nET')));
    file.put(p, '<</Type/Page/Parent ' + pagesId + ' 0 R/MediaBox[0 0 ' + PAGE.w + ' ' + PAGE.h + ']/Resources ' + (shown.size ? '<</Font ' + fontId + ' 0 R/XObject<<' + [...shown].map(([k, id]) => '/' + k + ' ' + id + ' 0 R').join('') + '>>>>' : resId + ' 0 R') + '/Contents ' + c + ' 0 R>>');
    kids.push(p); shown = new Map(); page = []; y = PAGE.h - PAGE.top; count++;
  }
  const room = async h => { if (y - h < PAGE.bottom && page.length) await endPage(); };

  // Cuts marked text into words with a style, keeping where spaces were.
  function words(text, base = 'r') {
    const out = []; let last = 0;
    const add = (s, style) => { for (const m of s.matchAll(/(\s*)([^\s]+?(?:--|—|(?<=\p{L})-(?=\p{L}))|[^\s]+)|\s+$/gu)) { if (m[2] === undefined) { out.push({gap: true, text: '', style}); continue; } out.push({gap: !!m[1], text: m[2], style}); } };
    for (const m of text.matchAll(MARK)) { add(text.slice(last, m.index), base); add(m[1] ?? m[2], m[1] ? 'i' : 'b'); last = m.index + m[0].length; }
    add(text.slice(last), base); return out;
  }
  async function flow(list, {size = BODY.size, lead = BODY.lead, left = 0, hang = 0, first = 0, center = false, justify = false} = {}) {
    const max = (PAGE.w - 2 * PAGE.side - left) * 1000 / size; // in font units
    let line = [], w = 0, start = first * 1000 / size, spaces = 0, gap = false;
    const draw = async end => {
      if (!line.length) return;
      await room(lead); y -= lead;
      const plain = line.every(t => t.s.runs.every(r => r[0].length === 1 && 'rib'.includes(r[0])));
      const slack = max - start - w, stretch = justify && !end && plain && spaces && slack / spaces < 800 ? slack / spaces * size / 1000 : 0;
      let x = PAGE.side + left + start * size / 1000; if (center) x += slack * size / 2000;
      let out = num(stretch) + ' Tw 1 0 0 1 ' + num(x) + ' ' + num(y) + ' Tm', key = '', text = '';
      const flush = () => { if (text) out += ' /' + key + ' ' + num(size) + ' Tf ' + show(key, text) + ' Tj'; text = ''; };
      for (const t of line) {
        if (t.space) { if (!'rib'.includes(key) || !key) { flush(); key = t.style; } text += ' '; }
        for (const [k, s] of t.s.runs) { if (k !== key) { flush(); key = k; } text += s; }
      }
      flush(); page.push(out); line = []; w = 0; spaces = 0; start = hang * 1000 / size;
    };
    for (const t of list) {
      gap ||= t.gap; if (!t.text) continue;
      let pieces = [t.text];
      if (shape(t.text, t.style).w > max - 20) pieces = t.text.match(/.{1,24}/gsu); // no page is wide enough for some strings
      for (const piece of pieces) {
        const s = shape(piece, t.style), sp = gap && line.length ? 250 : 0;
        if (line.length && start + w + sp + s.w > max) await draw(false);
        const space = gap && line.length > 0;
        if (space) { w += 250; spaces++; }
        line.push({s, space, style: t.style}); w += s.w; gap = false;
      }
    }
    await draw(true);
  }
  // Tables line up only in a typewriter font, shrunk to fit the page.
  async function table(lines) {
    lines = lines.map(l => l.replace(/\t/g, '        ')); const cut = Math.min(...lines.filter(l => l.trim()).map(l => l.length - l.trimStart().length)); lines = lines.map(l => l.slice(cut));
    const wide = Math.max(...lines.map(l => [...l].length)), special = lines.some(l => [...l].some(c => !CODE.has(c)));
    if (special) await need('M', 'pdf-mono.ttf');
    const size = Math.max(3.6, Math.min(8.5, (PAGE.w - 2 * PAGE.side) / wide / .603)), lead = size * 1.22;
    if (lines.length * lead < 260) await room(lines.length * lead);
    for (const l of lines) {
      await room(lead); y -= lead; if (!l.trim()) continue;
      const text = special ? [...l].map(c => hex4(glyph('M', c) || glyph('M', '?'))).join('') : [...l].map(c => String.fromCharCode(CODE.get(c))).join('');
      page.push('0 Tw 1 0 0 1 ' + PAGE.side + ' ' + num(y) + ' Tm /' + (special ? 'M' : 'c') + ' ' + num(size) + ' Tf ' + show(special ? 'M' : 'c', text) + ' Tj');
    }
  }

  // A picture with its caption under it, kept together on one page.
  async function picture(row) {
    const pic = await getPicture(row), says = clean(captionOf(row)), wide = PAGE.w - 2 * PAGE.side;
    const size = 9, lead = 11.5, lines = says ? Math.ceil(says.length * size * .47 / wide) : 0, under = lines ? lines * lead + 6 : 0;
    let w = Math.min(wide, row.w * .68), h = w * row.h / row.w; const tall = PAGE.h - PAGE.top - PAGE.bottom - under - 16;
    if (h > tall * .86) { w *= tall * .86 / h; h = tall * .86; }
    const left = y - PAGE.bottom - under - 16;
    // A picture that nearly fits is made a little smaller instead of leaving a gap.
    if (h > left) { if (left > h * .72 && page.length) { w *= left / h; h = left; } else if (page.length) await endPage(); }
    let id = placed.get(row.f);
    if (!id) { id = file.id(); file.stream(id, '/Type/XObject/Subtype/Image/Width ' + pic.w + '/Height ' + pic.h + pic.head, pic.data); placed.set(row.f, id); }
    shown.set('P' + id, id); y -= h + 6;
    page.push('ET\nq ' + num(w) + ' 0 0 ' + num(h) + ' ' + num((PAGE.w - w) / 2) + ' ' + num(y) + ' cm /P' + id + ' Do Q\nBT');
    if (says) { y -= 2; await flow(plainWords(says), {size, lead, center: true}); }
    y -= 10;
  }
  const plainWords = (s, style = 'r') => clean(String(s)).split(/\s+/).filter(Boolean).map(text => ({gap: true, text, style}));

  // ---- cover, then a title page
  let image = 0;
  if (cover) {
    image = file.id(); file.stream(image, '/Type/XObject/Subtype/Image/Width ' + cover.w + '/Height ' + cover.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode', cover.data);
    const k = Math.min(PAGE.w / cover.w, PAGE.h / cover.h), w = cover.w * k, h = cover.h * k;
    const c = file.id(), p = file.id();
    file.stream(c, '', bytes('q ' + num(w) + ' 0 0 ' + num(h) + ' ' + num((PAGE.w - w) / 2) + ' ' + num((PAGE.h - h) / 2) + ' cm /cover Do Q'));
    file.put(p, '<</Type/Page/Parent ' + pagesId + ' 0 R/MediaBox[0 0 ' + PAGE.w + ' ' + PAGE.h + ']/Resources<</XObject<</cover ' + image + ' 0 R>>>>/Contents ' + c + ' 0 R>>'); kids.push(p);
  }
  y = PAGE.h - 170;
  await flow(plainWords(book.title, 'b'), {size: 24, lead: 29, center: true}); y -= 18;
  if (book.author) { await flow(plainWords(book.author), {size: 15, lead: 19, center: true}); y -= 8; }
  if (book.year) await flow(plainWords(book.year < 0 ? -book.year + ' BC' : book.year), {size: 12, lead: 16, center: true});
  if (edition) { y -= 8; await flow(plainWords(edition, 'i'), {size: 10.5, lead: 14, center: true}); }
  y = Math.min(y - 20, 120);
  await flow(plainWords('The Forgotten Library'), {size: 11, lead: 14, center: true});
  if (book.source) await flow(plainWords('Text from ' + book.source), {size: 8, lead: 11, center: true});
  await endPage(false);

  // ---- the book
  let pending = null, sinceHeading = 0;
  const TABLE = /[^\s.]\s{3,}\S|[│┃|┼├┤┬┴]|[-─=_]{6,}|\.{5,}|(?:\. ){4,}/;
  const pics = new Map(), hidden = new Set(); let ahead = 0;
  // Places are paragraph numbers, so they only hold when this book was cut into the same paragraphs.
  if (pictures && pictures.paragraphs !== blocks.length) throw Error('The pictures do not match this text');
  for (const row of pictures?.pictures || []) { pics.set(row.p, [...(pics.get(row.p) || []), row]); for (let i = 0; i < (row.hide || 0); i++) hidden.add(row.p + i); }
  for (let i = 0; i < blocks.length; i++) {
    if (i % (pictures ? 20 : 400) === 0) { progress(i / blocks.length); await new Promise(r => setTimeout(r)); }
    const rows = pics.get(i) || []; let text = clean(blocks[i]);
    if (pictures && !hidden.has(i)) {
      const mixed = rows.filter(r => r.mixed).length, note = text.match(NOTE);
      if (mixed && [...text.matchAll(INNER)].length <= mixed) text = text.replace(INNER, '').replace(/^(?:[^\S\n]*\n)+/, '').trimEnd();
      else if (note) { if (note[1].trim()) { await flow(plainWords(note[1]), {size: 9, lead: 11.5, center: true}); y -= 7; } text = ''; }
    }
    // A heading stays with the picture that comes right after it.
    const next = rows[0] || (hidden.has(i + 1) && pics.get(i + 1)?.[0]);
    ahead = next ? Math.min(400, next.h * Math.min(.68, (PAGE.w - 2 * PAGE.side) / next.w)) * .75 : 0;
    if (!hidden.has(i) && text.trim()) await paragraph(text);
    for (const row of rows) await picture(row);
  }
  async function paragraph(text) {
    const lines = text.split('\n');
    const prose = lines.length > 1 && isProse(lines, width), flat = lines.map(l => l.trim()).join(' ');
    const bare = flat.replace(/^[_=*\s]+|[_=*\s]+$/g, ''), letters = bare.replace(/[^\p{L}]/gu, '');
    const loud = letters.length > 1 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
    if (!prose && lines.length <= 4 && bare.length < 110 && !lines.some(l => TABLE.test(l.trim())) && (loud || (lines.length < 3 && bare.length < 80 && CHAPTER.test(bare) && !/[a-z][.;,]$/.test(bare)))) {
      const chapter = CHAPTER.test(bare);
      await room((chapter ? 110 : 62) + ahead); y -= chapter ? 20 : 10;
      for (const l of lines) await flow(words(l.trim().replace(/^[_=]+|[_=]+$/g, ''), 'b'), {size: chapter ? 14 : 12.5, lead: chapter ? 18 : 16, center: true});
      y -= 8;
      if (!pending || chapter) pending = {title: bare, page: kids.length, y: Math.min(PAGE.h, y + 60)};
      return;
    }
    // Only headings with real text under them become bookmarks, so a contents list adds none.
    if (pending && (prose || flat.length > 160)) { outline.push(pending); }
    if (prose || flat.length > 40 || lines.length > 2) pending = null;
    const indent = lines[0].length - lines[0].trimStart().length;
    if (prose) {
      const edge = lines[1].length - lines[1].trimStart().length, left = edge >= 2 ? Math.min(40, edge * 4) : 0;
      await flow(words(joinLines(text, width).text.trim()), {left, justify: true});
    } else if (lines.length === 1 && !TABLE.test(text.trim())) {
      const center = indent > 12 && text.trim().length < 60;
      await flow(words(text.trim()), {left: center ? 0 : Math.min(60, indent * 3), center, justify: !center});
    } else if (lines.some(l => TABLE.test(l.trim())) && lines.every(l => l.length < 170)) {
      if (/\[(?:Illustration|Footnote)/.test(text)) await flow(words(flat), {left: 12}); else await table(lines);
    } else {
      const cut = Math.min(...lines.map(l => l.length - l.trimStart().length)), base = cut >= 2 ? 18 : 0;
      if (lines.length < 12) await room(lines.length * BODY.lead);
      // Marks can open on one line of a poem and close on another.
      const marked = text.replace(/(?<!\p{L})_(?=\S)([^_]+?)_(?![\p{L}\p{N}])/gu, m => m.includes('\n') ? m.slice(1, -1).split('\n').map(l => l.replace(/^(\s*)(.*?)(\s*)$/, (_, p, q, r) => q ? p + '_' + q + '_' + r : l)).join('\n') : m).split('\n');
      for (const l of marked) { const left = base + Math.min(120, (l.length - l.trimStart().length - cut) * 3.5); await flow(words(l.trim()), {left, hang: 18}); }
    }
    y -= 7;
  }
  if (page.length) await endPage();

  // ---- the notices that came with the text
  const about = [raw.slice(0, a.index), raw.slice(b.index + b[0].length)].map(s => s.trim()).filter(Boolean);
  y = PAGE.h - PAGE.top;
  if (about.length) {
    outline.push({title: 'About this text', page: kids.length, y: PAGE.h});
    await flow(plainWords('About this text', 'b'), {size: 12.5, lead: 18}); y -= 6;
    for (const part of about) for (const t of split(part)) {
      const ls = clean(t).split('\n');
      if (isProse(ls, 72)) await flow(plainWords(ls.join(' ')), {size: 7.5, lead: 9.5}); else for (const l of ls) await flow(plainWords(l), {size: 7.5, lead: 9.5});
      y -= 4;
    }
    if (page.length) await endPage();
  }

  // ---- fonts, bookmarks, file ends
  const res = [];
  for (const [k, n] of [['r', 'Times-Roman'], ['i', 'Times-Italic'], ['b', 'Times-Bold'], ['c', 'Courier']]) { const id = file.id(); file.put(id, '<</Type/Font/Subtype/Type1/BaseFont/' + n + '/Encoding/WinAnsiEncoding>>'); res.push('/' + k + ' ' + id + ' 0 R'); }
  for (const [k, n] of [['S', 'AAAAAA+ForgottenSerif'], ['N', 'AAAAAB+ForgottenSymbols'], ['M', 'AAAAAC+ForgottenMono']]) {
    const f = fonts[k]; if (!f || !f.used.size) continue;
    const data = new Uint8Array(f.buffer), ff = file.id(), fd = file.id(), cid = file.id(), uni = file.id(), id = file.id(), used = [...f.used].sort((x, z) => x[0] - z[0]);
    file.stream(ff, '/Filter/FlateDecode/Length1 ' + data.length, await deflate(data));
    file.put(fd, '<</Type/FontDescriptor/FontName/' + n + '/Flags 4/FontBBox[' + f.box.join(' ') + ']/ItalicAngle 0/Ascent ' + f.up + '/Descent ' + f.down + '/CapHeight 729/StemV 80/FontFile2 ' + ff + ' 0 R>>');
    file.put(cid, '<</Type/Font/Subtype/CIDFontType2/BaseFont/' + n + '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ' + fd + ' 0 R/CIDToGIDMap/Identity/DW 600/W[' + used.map(([g]) => g + '[' + f.width(g) + ']').join('') + ']>>');
    let map = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CMapName /U def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n';
    for (let i = 0; i < used.length; i += 100) { const s = used.slice(i, i + 100); map += s.length + ' beginbfchar\n' + s.map(([g, c]) => '<' + hex4(g) + '><' + [...String.fromCodePoint(c)].join('').split('').map(x => hex4(x.charCodeAt(0))).join('') + '>').join('\n') + '\nendbfchar\n'; }
    file.stream(uni, '/Filter/FlateDecode', await deflate(bytes(map + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend')));
    file.put(id, '<</Type/Font/Subtype/Type0/BaseFont/' + n + '/Encoding/Identity-H/DescendantFonts[' + cid + ' 0 R]/ToUnicode ' + uni + ' 0 R>>'); res.push('/' + k + ' ' + id + ' 0 R');
  }
  file.put(fontId, '<<' + res.join('') + '>>');
  file.put(resId, '<</Font ' + fontId + ' 0 R>>');
  file.put(pagesId, '<</Type/Pages/Count ' + kids.length + '/Kids[' + kids.map(k => k + ' 0 R').join(' ') + ']>>');
  let marks = '';
  if (outline.length) {
    const top = file.id(), ids = outline.map(() => file.id());
    outline.forEach((o, i) => file.put(ids[i], '<</Title ' + unicode(o.title.replace(/\s+/g, ' ').slice(0, 90)) + '/Parent ' + top + ' 0 R' + (i ? '/Prev ' + ids[i - 1] + ' 0 R' : '') + (i < ids.length - 1 ? '/Next ' + ids[i + 1] + ' 0 R' : '') + '/Dest[' + kids[Math.min(o.page, kids.length - 1)] + ' 0 R/XYZ 0 ' + num(o.y) + ' 0]>>'));
    file.put(top, '<</Type/Outlines/First ' + ids[0] + ' 0 R/Last ' + ids[ids.length - 1] + ' 0 R/Count ' + ids.length + '>>'); marks = '/Outlines ' + top + ' 0 R';
  }
  const root = file.id(), info = file.id();
  file.put(root, '<</Type/Catalog/Pages ' + pagesId + ' 0 R' + marks + '>>');
  file.put(info, '<</Title ' + unicode(book.title) + '/Author ' + unicode(book.author || '') + '/Creator ' + unicode('The Forgotten Library') + '>>');
  progress(1);
  return file.finish(root, info);
}

// ---- the button
async function bookText(r) {
  const blobs = [];
  for (const name of r.parts || ['pg' + r.id + '.txt.gz']) {
    let f;
    for (const url of bookUrls(r.id, name)) { try { f = await fetch(url); if (f.ok) break; } catch { f = undefined; } }
    if (!f?.ok) throw Error('Book not available');
    blobs.push(await f.blob());
  }
  return new Response(new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
async function coverJpeg(src) {
  if (!src || new URL(src, location.href).origin !== location.origin) return null;
  try {
    const i = new Image(); i.src = src; await i.decode();
    const k = Math.min(1, 1100 / i.naturalWidth), c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    const blob = await new Promise(done => c.toBlob(done, 'image/jpeg', .86));
    return blob && {data: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height};
  } catch { return null; }
}
// Line drawings pack smaller as 16 shades of gray, photographs as JPEG. Try both and keep the smaller.
async function packPicture(url) {
  let r; for (let n = 0; n < 3 && !r?.ok; n++) { if (n) await new Promise(w => setTimeout(w, 600 * n)); r = await fetch(url).catch(() => null); }
  if (!r?.ok) throw Error('A picture could not load');
  const i = new Image(), from = URL.createObjectURL(await r.blob());
  try {
    i.src = from; await i.decode();
    const c = document.createElement('canvas'), w = c.width = i.naturalWidth, h = c.height = i.naturalHeight, x = c.getContext('2d', {willReadFrequently: true});
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(i, 0, 0);
    const d = x.getImageData(0, 0, w, h).data, row = (w + 1) >> 1, gray = new Uint8Array(row * h); let color = 0;
    for (let py = 0, p = 0; py < h; py++) for (let px = 0; px < w; px++, p += 4) {
      const a = d[p], g = d[p + 1], b = d[p + 2]; if (Math.max(a, g, b) - Math.min(a, g, b) > 26) color++;
      gray[py * row + (px >> 1)] |= Math.round((a * .299 + g * .587 + b * .114) / 17) << (px & 1 ? 0 : 4);
    }
    const jpeg = new Uint8Array(await (await new Promise(done => c.toBlob(done, 'image/jpeg', .72))).arrayBuffer());
    const flat = color < w * h * .01 ? await deflate(gray) : null; c.width = c.height = 0;
    return flat && flat.length < jpeg.length ? {data: flat, w, h, head: '/ColorSpace/DeviceGray/BitsPerComponent 4/Filter/FlateDecode'} : {data: jpeg, w, h, head: '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode'};
  } finally { URL.revokeObjectURL(from); }
}
// Fetches pictures a few at a time, a little ahead of where the PDF has got to.
function pictureLoader(id, data) {
  const files = [...new Map(data.pictures.map(r => [r.f, r])).values()], ready = new Map(), order = new Map(files.map((r, n) => [r.f, n])), AHEAD = 12;
  const start = n => { if (n < files.length && !ready.has(files[n].f)) { const p = packPicture(pictureUrl(id, files[n])); p.catch(() => {}); ready.set(files[n].f, p); } };
  return async row => { const n = order.get(row.f); for (let k = n; k < n + AHEAD; k++) start(k); const pic = await ready.get(row.f); ready.set(row.f, {w: pic.w, h: pic.h}); return pic; };
}
export const pdfName = title => (title.replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'book') + '.pdf';

// A button that makes the PDF, then turns into the link that saves it.
export function pdfButton(book, {className = '', edition = '', coverSrc = '', text = null} = {}) {
  const a = document.createElement('a'); a.className = className; a.setAttribute('role', 'button'); a.setAttribute('aria-live', 'polite'); a.href = '#'; a.textContent = 'Download PDF';
  let busy = false, blob = null, url = '';
  // Opened from the Home Screen, an iPhone hands files over through the share sheet.
  const homeScreen = navigator.standalone === true;
  const share = async e => {
    const f = new File([blob], pdfName(book.title), {type: 'application/pdf'});
    if (!navigator.canShare?.({files: [f]})) return;
    e.preventDefault(); try { await navigator.share({files: [f]}); } catch {}
  };
  a.onclick = async e => {
    if (blob) { if (homeScreen) await share(e); return; }
    e.preventDefault(); if (busy) return; busy = true; a.textContent = 'Making PDF…';
    try {
      const raw = text ? await text() : await bookText(book);
      const pictures = await getPictures(book);
      if (!pictures && isPictured(book.id)) throw Error('The pictures could not load');
      blob = await makePdf({book, raw, edition, pictures, getPicture: pictures && pictureLoader(String(book.id), pictures), cover: await coverJpeg(coverSrc), loadFont: async n => { const f = await fetch('./assets/fonts/' + n); if (!f.ok) throw Error('Font not available'); return f.arrayBuffer(); }, progress: p => { a.textContent = 'Making PDF… ' + Math.round(p * 100) + '%'; }});
      url = URL.createObjectURL(blob); a.href = url; a.download = pdfName(book.title); a.textContent = 'Save PDF (' + (blob.size / 1048576).toFixed(1) + ' MB)';
      if (!homeScreen && a.isConnected) a.click();
    } catch (err) { console.error(err); blob = null; a.textContent = 'PDF failed. Tap to retry'; }
    busy = false;
  };
  a.release = () => { if (url) URL.revokeObjectURL(url); };
  return a;
}
