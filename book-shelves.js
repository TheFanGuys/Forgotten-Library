// Where each book's text files live.
// The library's book texts are kept in separate "shelf" repos so the main site stays under GitHub Pages' 1 GB limit.
// To move every shelf somewhere else later (for example Cloudflare R2), change only the addresses in `shelves`.
export const shelves = {
  1: 'https://thefanguys.github.io/Forgotten-Library-Books-1/books/',
  2: 'https://thefanguys.github.io/Forgotten-Library-Books-2/books/',
  3: 'https://thefanguys.github.io/Forgotten-Library-Books-3/books/'
};

// Books on shelf 1 (every book added up to Dec 15, 2026) need no entry here.
// When a new book's files are put on shelf 2 or 3, add its id to that list.
const onShelf = {
  2: [],
  3: []
};

const shelfById = new Map();
for (const [shelf, ids] of Object.entries(onShelf)) for (const id of ids) shelfById.set(String(id), Number(shelf));

export const shelfOf = id => shelfById.get(String(id)) || 1;

// Old location inside the main site, kept as a fallback while books move.
export const localBooks = './books/';

export function bookUrls(id, file) {
  const shelf = shelves[shelfOf(id)];
  return shelf ? [shelf + file, localBooks + file] : [localBooks + file];
}
