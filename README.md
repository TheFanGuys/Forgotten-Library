# The Forgotten Library

Public reading pilot for historical books first published before 1920. This repository contains the reader, catalog and original Project Gutenberg downloads (stored as compressed text). The reader preserves the original download bytes and source notices. Catalog notes record edition and structure checks where available; these are not scan-by-scan proofreads. Reader sections are not printed pages.

The private project dashboard, handoff, and internal job records are not published here.

The homepage offers 25 subject shelves, featured reading, authors, historical discoveries, and a six-era timeline. Shelf counts reflect the texts on the site today. The hero and era panels are original illustrations, not photographs or facsimiles.

## Search inside books

"Inside books" search uses a word index in `search/` so a phone never downloads the whole library. The index lists which books contain each word; only the books on the visible results page are opened to find the passage. After adding or changing books, rebuild it from the repository root:

    python3 tools/build-search-index.py

Books missing from the index are still readable and are reported in the search summary as not yet indexed.
