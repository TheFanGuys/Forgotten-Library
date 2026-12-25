// Opens one book's text and cuts it into reader pages. Used by the reading page and by search inside books.
import {lineWidth} from './book-text.js?v=1';
import {bookUrls} from './book-shelves.js?v=twenties-25';

const START = /^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m;
const END = /^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m;
// Fifty paragraphs to a page. Saved links and notes depend on this, so it must not change.
const SIZE = 50;
const cut = s => s.trim().split(/\r?\n\s*\r?\n/).filter(x => x.trim());

async function file(book, name, saved) {
  if (saved) {
    if (!saved[name]) throw Error('This saved copy is incomplete.');
    return new Response(saved[name]);
  }
  let f;
  for (const url of bookUrls(book.id, name)) { try { f = await fetch(url); if (f.ok) break; } catch { f = undefined; } }
  if (!f?.ok) throw Error('This book could not be opened. Check your connection.');
  return f;
}

// Starts opening a book. `section(n)` gives page n as soon as its text has arrived, which matters for the law
// dictionaries: they are 15 times the size of a usual book. `full` gives the whole book. `total` and `width` come from
// the book list; when they are not known yet, pages wait for the whole book.
export function openBook(book, saved) {
  const ready = book.sections > 0 && Number.isFinite(book.width);
  const d = {total: book.sections || 0, width: book.width || 0, whole: null}, waiting = [];
  const early = text => {
    if (!waiting.length || END.test(text)) return;
    const a = text.match(START); if (!a) return;
    const parts = cut(text.slice(a.index + a[0].length)); parts.pop(); // the last one may still be arriving
    for (let i = waiting.length - 1; i >= 0; i--) { const w = waiting[i]; if (parts.length >= w.n * SIZE) { waiting.splice(i, 1); w.done(parts.slice((w.n - 1) * SIZE, w.n * SIZE).join('\n\n')); } }
  };
  async function read() {
    const files = (book.parts || ['pg' + book.id + '.txt.gz']).map(n => file(book, n, saved)); files.forEach(f => f.catch(() => {}));
    const gz = new DecompressionStream('gzip'), bits = [], words = new TextDecoder();
    const send = (async () => { const w = gz.writable.getWriter(); try { for (const f of files) { const r = (await f).body.getReader(); for (;;) { const {done, value} = await r.read(); if (done) break; await w.write(value); } } await w.close(); } catch (e) { w.abort(e).catch(() => {}); throw e; } })();
    send.catch(() => {});
    let text = '', look = 60000;
    const r = gz.readable.getReader();
    try {
      for (;;) {
        const {done, value} = await r.read(); if (done) break;
        bits.push(value); text += words.decode(value, {stream: true});
        // Look again each time the text has grown by a third, so a big book is not searched over and over.
        if (ready && text.length > look) { early(text); look = text.length * 1.33; }
      }
    } catch (e) { await send; throw e; }
    await send;
    text += words.decode();
    const a = text.match(START), b = text.match(END);
    if (!a || !b) throw Error('This book’s text file is damaged.');
    const parts = cut(text.slice(a.index + a[0].length, b.index)), chunks = [];
    for (let i = 0; i < parts.length; i += SIZE) chunks.push(parts.slice(i, i + SIZE).join('\n\n'));
    d.total = chunks.length; d.width = lineWidth(parts);
    return d.whole = {chunks, raw: new Blob(bits), width: d.width};
  }
  d.full = read();
  d.full.then(x => waiting.splice(0).forEach(w => w.done(x.chunks[w.n - 1])), e => waiting.splice(0).forEach(w => w.fail(e)));
  d.section = n => d.whole ? Promise.resolve(d.whole.chunks[n - 1]) : new Promise((done, fail) => { waiting.push({n, done, fail}); d.full.catch(fail); });
  d.known = ready ? Promise.resolve() : d.full; // when the number of pages can be trusted
  return d;
}

export const loadBook = book => openBook(book).full;
