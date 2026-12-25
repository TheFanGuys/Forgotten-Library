// Only explicitly selected texts go in this database. Metadata and every text part commit together.
import {bookUrls} from './book-shelves.js?v=twenties-25';
export const retention = 14 * 24 * 60 * 60 * 1000;
const BOOK_LIMIT = 64 * 1024 * 1024;
const LIBRARY_LIMIT = 256 * 1024 * 1024;
const base = new URL('./', import.meta.url);
let opening;
function db() {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const r = indexedDB.open('forgotten-offline:' + base.pathname, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('books', {keyPath: 'id'});
    r.onblocked = () => reject(Error('Close other library tabs, then try again.'));
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {const d = r.result; d.onversionchange = () => {d.close(); opening = null;};resolve(d);};
  }).catch(e => {opening = null; throw e;});
  return opening;
}
async function transaction(mode, work) {
  const d = await db();
  return new Promise((ok, bad) => {
    const tx = d.transaction('books', mode);
    let result, failure;
    tx.oncomplete = () => ok(result);
    tx.onabort = () => bad(failure || tx.error || Error('Storage was interrupted.'));
    try {work(tx.objectStore('books'), v => {result = v;}, e => {failure = e;tx.abort();});}
    catch (e) {failure = e;tx.abort();}
  });
}
export function sweep(now = Date.now()) {
  return transaction('readwrite', (s, set) => {
    const r = s.openCursor(); const available = [];
    r.onsuccess = () => {
      const c = r.result; if (!c) {set(available);return;}
      if (c.value.expires <= now) c.delete();
      else {const {files, ...info} = c.value; available.push(info);}
      c.continue();
    };
  });
}
export function getSaved(id) {
  return transaction('readwrite', (s, set) => {
    const r = s.get(String(id));
    r.onsuccess = () => {
      const b = r.result;
      if (b && b.expires <= Date.now()) s.delete(b.id);
      else set(b || null);
    };
  });
}
export function removeSaved(id) {return transaction('readwrite', s => {s.delete(String(id));});}
async function download(id, name, remaining, first) {
  if (!/^[a-zA-Z0-9._-]+\.gz(?:\.part-\d+)?$/.test(name)) throw Error('This edition has an unsupported text file.');
  for (const url of bookUrls(id, name)) {
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const r = await fetch(url, {cache:'no-store', credentials:'omit', signal:controller.signal});
      if (!r.ok || !r.body) continue;
      if (Number(r.headers.get('Content-Length')) > remaining) throw Error('This book is too large to save.');
      const reader = r.body.getReader(), chunks = []; let bytes = 0;
      for (;;) {
        const {done, value} = await reader.read(); if (done) break;
        bytes += value.length;
        if (bytes > remaining) {reader.cancel().catch(()=>{}); throw Error('This book is too large to save.');}
        chunks.push(value);
      }
      const blob = new Blob(chunks);
      const magic = new Uint8Array(await blob.slice(0,2).arrayBuffer());
      if (blob.size && (!first || (magic[0] === 31 && magic[1] === 139))) return blob;
    } catch (e) {if (e.message === 'This book is too large to save.') throw e;}
    finally {clearTimeout(timer);}
  }
  throw Error('The full text could not be downloaded. Try again when connected.');
}
export async function saveBook(book) {
  if (!book?.id || book.external) throw Error('Only books with text hosted in the library can be saved.');
  if (!('DecompressionStream' in globalThis)) throw Error('This reader needs a newer browser to open compressed books.');
  const id = String(book.id);
  const names = book.parts?.length ? book.parts : ['pg' + id + '.txt.gz'];
  const files = {}; let bytes = 0;
  for (const [i, name] of names.entries()) {
    files[name] = await download(id, name, BOOK_LIMIT - bytes, i === 0); bytes += files[name].size;
  }
  const saved = Date.now(), expires = saved + retention, row = {id, book:{...book,id}, files, saved, expires, bytes};
  return storeRow(row);
}
async function storeRow(row) {
  const {id,saved,bytes}=row;
  return transaction('readwrite', (s, set, stop) => {
    let used = 0; const r = s.openCursor();
    r.onsuccess = () => {
      const c = r.result;
      if (c) {if (c.value.expires <= saved) c.delete();else if (c.value.id !== id) used += c.value.bytes; c.continue();return;}
      if (used + bytes > LIBRARY_LIMIT) {stop(Error('Offline Library is full. Remove a saved book first.'));return;}
      s.put(row); set(row.expires);
    };
  });
}

// A card stores only its published editorial text. It does not download attachments.
export async function saveCard(card) {
  const id='card:'+card.id, saved=Date.now(), expires=saved+retention;
  if(!/^[\w-]+$/.test(card.id)||typeof card.title!=='string')throw Error('Invalid card.');
  const clean={kind:card.status?'News':'Document',title:card.title,author:card.by||card.official||'',date:String(card.date||card.year||''),summary:card.shows||'',points:Array.isArray(card.points)?card.points.filter(x=>typeof x==='string'):[],where:card.where||'',note:card.mind||''};
  const bytes=new Blob([JSON.stringify(clean)]).size;
  if(bytes>1024*1024)throw Error('This card is too large to save.');
  return storeRow({id,book:{id,title:clean.title,author:clean.author},card:clean,saved,expires,bytes});
}
