// Opens one book's text and cuts it into reader pages. Used by the reading page and by search inside books.
import {lineWidth} from './book-text.js?v=1';
import {bookUrls} from './book-shelves.js?v=shelves-5';

export async function loadBook(book) {
  const blobs = [];
  for (const name of book.parts || ['pg' + book.id + '.txt.gz']) {
    let f;
    for (const url of bookUrls(book.id, name)) { try { f = await fetch(url); if (f.ok) break; } catch { f = undefined; } }
    if (!f?.ok) throw Error('This book could not be opened. Check your connection.');
    blobs.push(await f.blob());
  }
  const raw = await new Response(new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const s = new TextDecoder().decode(raw);
  const a = s.match(/^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m), b = s.match(/^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m);
  if (!a || !b) throw Error('This book’s text file is damaged.');
  // Fifty paragraphs to a page. Saved links and notes depend on this, so it must not change.
  const parts = s.slice(a.index + a[0].length, b.index).trim().split(/\r?\n\s*\r?\n/).filter(x => x.trim()), chunks = [];
  for (let i = 0; i < parts.length; i += 50) chunks.push(parts.slice(i, i + 50).join('\n\n'));
  return {chunks, raw, width: lineWidth(parts)};
}
