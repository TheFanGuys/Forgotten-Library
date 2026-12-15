// Project Gutenberg texts keep the short lines of a typed page (about 72 letters).
// On a phone each one wraps and leaves a stub. This joins the lines of ordinary paragraphs
// when a book is shown. Poems, tables, lists, headings and title pages keep their lines.
// Stored texts are never changed.
const BREAK = /\r?\n/;
const TABLE = /[^\s.]\s{3,}\S|\t|[│┃|┼├┤┬┴]|[-─=_]{6,}|\.{5,}|(?:\. ){4,}/;

// The line length a book was typed to. 0 means its paragraphs are already single lines.
export function lineWidth(parts) {
  const full = [];
  for (const p of parts) {
    const lines = p.split(BREAK);
    if (lines.length < 4) continue;
    for (const l of lines.slice(0, -1)) full.push(l.trimEnd().length);
    if (full.length > 6000) break;
  }
  if (full.length < 12) return 0;
  full.sort((a, b) => a - b);
  const w = full[Math.floor(full.length * .85)];
  return w >= 45 && w <= 110 ? w : 0;
}

const indentOf = l => l.length - l.trimStart().length;

// True when a block is running text that was only cut to fit a typed page.
export function isProse(lines, width) {
  const n = lines.length;
  if (n < 2 || !width) return false;
  const t = lines.map(l => l.trimEnd());
  if (t.some(l => !l.trim() || TABLE.test(l.trim()))) return false;
  const longest = Math.max(...t.map(l => l.length));
  if (longest > width + 25) return false;
  // Lines after the first must share one left edge; poems and lists step in and out.
  const indents = t.slice(1).map(indentOf);
  if (Math.max(...indents) - Math.min(...indents) > 1) return false;
  const edge = indents[0], first = indentOf(t[0]);
  if (first - edge > 8 || edge - first > 8) return false;
  // Each line must be as full as it could be: the next word would not have fitted.
  // Some blocks were typed narrower than the rest of the book, so a long one sets its own width.
  const narrow = n >= 5 && longest >= 46 && longest < width - 6;
  const room = narrow ? longest : edge >= 2 ? Math.max(longest, width - 2 * edge - 4) : width;
  let loose = 0, capitals = 0;
  for (let i = 0; i < n - 1; i++) {
    const next = t[i + 1].trimStart();
    if (t[i].length + 1 + next.split(/\s/, 1)[0].length < room - 7) loose++;
    if (/^[^\p{L}\p{N}]*\p{Lu}/u.test(next)) capitals++;
  }
  if (loose > Math.floor((n - 1) * .12)) return false;
  // Long verse fills the line too, but nearly every line starts with a capital.
  if (n >= 4 && capitals / (n - 1) > (narrow ? .35 : .8)) return false;
  return true;
}

// Joins a stretch of book text. `at` turns a position in the old text into one in the new text.
export function joinLines(text, width) {
  if (!width) return {text, at: i => i};
  let out = '', last = 0;
  const cuts = []; // [old position, how much shorter the text is after it]
  let shorter = 0;
  const blank = /\r?\n[^\S\r\n]*(?:\r?\n[^\S\r\n]*)+/g;
  const block = (from, to) => {
    const part = text.slice(from, to), lines = part.split(BREAK);
    if (!isProse(lines, width)) { out += part; return; }
    const gap = /[^\S\r\n]*\r?\n[^\S\r\n]*/g;
    let p = 0;
    for (const m of part.matchAll(gap)) {
      out += part.slice(p, m.index);
      // "well-" + "known" and "stop--" + "and" already carry their own join.
      const glue = /[\p{L}]-$|--$|—$/u.test(part.slice(Math.max(0, m.index - 3), m.index)) ? '' : ' ';
      out += glue;
      shorter += m[0].length - glue.length;
      p = m.index + m[0].length;
      cuts.push([from + p, shorter]);
    }
    out += part.slice(p);
  };
  for (const m of text.matchAll(blank)) {
    // Keep the spaces that indent the next block; they tell poems from prose.
    const tail = m[0].match(/[^\S\r\n]*$/)[0].length, end = m.index + m[0].length - tail;
    block(last, m.index); out += text.slice(m.index, end); last = end;
  }
  block(last, text.length);
  return {text: out, at: i => {
    let lo = 0, hi = cuts.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cuts[mid][0] <= i) lo = mid + 1; else hi = mid; }
    return lo ? i - cuts[lo - 1][1] : i;
  }};
}
