#!/usr/bin/env python3
"""Release check for the search index. Run from the repository root:

    python3 tools/check-search-index.py

Fails (exit 1) and lists the problem books if:
  - a catalog book's text file is missing from books/ (the book itself is broken)
  - a catalog book is not in the search index (missing)
  - a book's file changed since the index was built (stale)
  - the index lists a book that is no longer in the catalog (extra)
  - a shard named in search/manifest.json is missing
Fix the last four with: python3 tools/build-search-index.py
"""
import gzip, hashlib, json, os, sys
import sys as _sys, os as _os
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from book_paths import book_path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    rows = json.load(open(os.path.join(ROOT, 'catalog.json')))
    try:
        manifest = json.load(open(os.path.join(ROOT, 'search', 'manifest.json')))
    except FileNotFoundError:
        print('FAIL: search/manifest.json is missing. Run: python3 tools/build-search-index.py')
        return 1
    try:
        prints = json.load(open(os.path.join(ROOT, 'search', 'fingerprints.json')))
    except FileNotFoundError:
        prints = {}
    indexed = set(manifest.get('books', []))
    broken, missing, stale = [], [], []
    for row in rows:
        files = row.get('parts') or ['pg%s.txt.gz' % row['id']]
        paths = [book_path(f) for f in files]
        absent = [f for f, p in zip(files, paths) if not os.path.isfile(p)]
        if absent:
            broken.append('%s %s (no %s)' % (row['id'], row['title'][:50], ', '.join(absent)))
            continue
        if row['id'] not in indexed:
            missing.append('%s %s' % (row['id'], row['title'][:50]))
            continue
        h = hashlib.sha256()
        for p in paths:
            with open(p, 'rb') as f:
                h.update(f.read())
        if prints.get(row['id']) != h.hexdigest()[:16]:
            stale.append('%s %s' % (row['id'], row['title'][:50]))
    extra = sorted(indexed - {r['id'] for r in rows})
    shard_dir = os.path.join(ROOT, 'search', 'shards')
    lost = [k for k in manifest.get('shards', []) if not os.path.isfile(os.path.join(shard_dir, k + '.json.gz'))]
    delta = manifest.get('supplement')
    if delta:
        try:
            with gzip.open(os.path.join(ROOT, 'search', delta['file'] + '.json.gz'), 'rt') as stream:
                supplement = json.load(stream)
            found = {i for posting in supplement.values() for i in posting[::2]}
            if found != set(range(delta['firstBook'], len(manifest['books']))):
                lost.append('supplement coverage')
        except (OSError, ValueError, KeyError, TypeError):
            lost.append('supplement missing or invalid')
    print('Catalog books: %d  Indexed: %d  Up to date: %d' % (len(rows), len(indexed & {r['id'] for r in rows}), len(rows) - len(broken) - len(missing) - len(stale)))
    report = [('Book files missing from books/ (fix the book, then rebuild)', broken),
              ('Not in the search index', missing), ('Changed since the index was built', stale),
              ('In the index but no longer in the catalog', extra), ('Index shards missing', lost)]
    failed = False
    for label, items in report:
        if items:
            failed = True
            print('FAIL: %s: %d' % (label, len(items)))
            for item in items[:25]:
                print('   ', item)
            if len(items) > 25:
                print('    … and %d more' % (len(items) - 25))
    if failed:
        print('Fix: python3 tools/build-search-index.py')
        return 1
    print('OK: every catalog book is in the search index and up to date.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
