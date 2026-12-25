# The Forgotten Library

Public reading pilot for historical books first published before 1920. This repository contains the reader, catalog and original Project Gutenberg downloads (stored as compressed text). The reader preserves the original download bytes and source notices. Catalog notes record edition and structure checks where available; these are not scan-by-scan proofreads. Reader sections are not printed pages.

The private project dashboard, handoff, and internal job records are not published here.

`home.html` is the front page, with shelves, a timeline by era, and search. `read.html` opens a book (`read.html#read/<id>/<page>`). `notes.html` lists every research note and picture gallery. `favorites.html` shows the titles a reader has marked with the heart box; the list is kept in that reader's own browser (`favorites.js`). `index.html` only forwards: a bare visit goes to the front page, and links saved from the first version of the site go to their new place. Shelf counts reflect the texts on the site today. The era panels are original illustrations, not photographs or facsimiles.

## Search inside books

"Inside books" search uses a word index in `search/` so a phone never downloads the whole library. The index lists which books contain each word; only the books on the visible results page are opened to find the passage.

**It rebuilds itself.** When a push to `main` changes `catalog.json` or `book-shelves.js`, the "Search index" GitHub Action checks the index, rebuilds it if any book is missing or changed, and commits the new index to `main` (about 3–5 minutes). Pull requests get the same check without the rebuild.

**Release check.** Before publishing, or any time:

    python3 tools/check-search-index.py

It fails and lists the books if a book file is missing from the shelf repos (`Forgotten-Library-Books-1`, `-2`, `-3`; see `book-shelves.js`), a book is not indexed, a book changed since indexing, the index lists a book no longer in the catalog, or an index file is missing. Rebuild by hand with:

    python3 tools/build-search-index.py

Until the index catches up, new books still open normally; the search summary says how many are not indexed yet.
