#!/usr/bin/env python3
"""Build the word index used by "Search inside books".

Run from the repository root after books are added or changed:

    python3 tools/build-search-index.py

It reads catalog.json and the book .gz files on the shelf repos (see tools/book_paths.py) (the same files the reader opens), and
writes search/manifest.json plus search/shards/<xx>.json.gz.

The index only says which books contain each word and how often. The browser
uses it to pick candidate books, then downloads just the books on the visible
results page to find the exact passage. Tokenizing here must match
`words()` in search.js: accents removed, lower case, runs of a-z and 0-9.
"""
import gzip, hashlib, json, os, re, sys, unicodedata
import sys as _sys, os as _os
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from book_paths import book_path
from collections import Counter, defaultdict
from multiprocessing import Pool

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'search')
START = re.compile(r'^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$', re.M)
END = re.compile(r'^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$', re.M)
TOKEN = re.compile(r'[a-z0-9]+')


def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()


def book_files(row):
    return row.get('parts') or ['pg%s.txt.gz' % row['id']]


def fingerprint(data):
    """Short hash of a book's stored bytes; check-search-index.py compares it to spot stale entries."""
    return hashlib.sha256(data).hexdigest()[:16]


def read_book(row):
    data = b''.join(open(book_path(f), 'rb').read() for f in book_files(row))
    text = gzip.decompress(data).decode('utf-8')
    a, b = START.search(text), END.search(text)
    if not a or not b:
        return fingerprint(data), None
    return fingerprint(data), text[a.end():b.start()]


def count(row):
    try:
        fp, text = read_book(row)
    except Exception as e:  # missing or damaged file
        return row['id'], None, None, str(e)
    if text is None:
        return row['id'], None, None, 'missing book markers'
    c = Counter(w for w in TOKEN.findall(norm(text)) if 2 <= len(w) <= 30 and not (w.isdigit() and len(w) > 4))
    return row['id'], fp, c, None


LIMIT = 120_000  # target compressed bytes per shard, so one lookup stays small on a phone


def split(words, depth=2):
    """Group words by prefix; a group that is too big is split by a longer prefix.
    The browser picks the longest listed prefix of a word (see shardFor in search.js)."""
    groups = defaultdict(dict)
    for w, flat in words.items():
        groups[w[:depth]][w] = flat
    out = {}
    for key, group in groups.items():
        raw = json.dumps(group, separators=(',', ':'), sort_keys=True).encode()
        if depth < 5 and len(group) > 1 and len(gzip.compress(raw, 6)) > LIMIT:
            out.update(split(group, depth + 1))
        else:
            out[key] = raw
    return out


def main():
    rows = json.load(open(os.path.join(ROOT, 'catalog.json')))
    ids, fingerprints, postings, problems = [], {}, defaultdict(list), []
    with Pool(max(1, os.cpu_count() or 1)) as pool:
        for n, (book, fp, counts, err) in enumerate(pool.imap(count, rows, chunksize=8), 1):
            if counts is None:
                problems.append((book, err))
                continue
            idx = len(ids)
            ids.append(book)
            fingerprints[book] = fp
            for w, tf in counts.items():
                postings[w].append((idx, min(tf, 65535)))
            if n % 200 == 0:
                print(n, 'books', file=sys.stderr)
    encoded = {}
    for w, plist in postings.items():
        flat, prev = [], 0
        for idx, tf in plist:  # ascending book index; store gaps to keep files small
            flat += [idx - prev, tf]
            prev = idx
        encoded[w] = flat
    shards = {}
    by_two = defaultdict(dict)
    for w, flat in encoded.items():
        by_two[w[:2]][w] = flat
    for group in by_two.values():
        shards.update(split(group))
    os.makedirs(os.path.join(OUT, 'shards'), exist_ok=True)
    for old in os.listdir(os.path.join(OUT, 'shards')):
        os.remove(os.path.join(OUT, 'shards', old))
    total = 0
    for key, raw in shards.items():
        path = os.path.join(OUT, 'shards', key + '.json.gz')
        with open(path, 'wb') as f:
            f.write(gzip.compress(raw, 9, mtime=0))
        total += os.path.getsize(path)
    manifest = {'version': 1, 'books': ids, 'shards': sorted(shards), 'words': len(postings)}
    json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
    # Kept apart from manifest.json so phones never download it; only the release check reads it.
    json.dump(fingerprints, open(os.path.join(OUT, 'fingerprints.json'), 'w'), separators=(',', ':'), sort_keys=True)
    print('indexed %d books, %d words, %d shards, %.1f MB' % (len(ids), len(postings), len(shards), total / 1e6))
    for p in problems:
        print('skipped', *p)
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
