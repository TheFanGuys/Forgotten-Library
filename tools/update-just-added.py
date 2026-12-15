#!/usr/bin/env python3
"""Rebuild just-added.js, which tells the home page when each book joined the library.

Run from the repo root with full git history:  python3 tools/update-just-added.py
It is safe to forget: the home page treats any catalog book missing from
just-added.js as the newest, so new books still show up first in "Just added".
"""
import json
import subprocess


def git(*args):
    return subprocess.run(['git', *args], capture_output=True, text=True, check=True).stdout


if git('rev-parse', '--is-shallow-repository').strip() == 'true':
    raise SystemExit('This clone has partial history. Run: git fetch --unshallow')

current = {str(b['id']) for b in json.load(open('catalog.json', encoding='utf-8'))}
seen, batches = set(), []
for line in git('log', '--reverse', '--first-parent', '--date=short', '--format=%H %ad', '--', 'catalog.json').splitlines():
    commit, date = line.split()
    ids = [str(b['id']) for b in json.loads(git('show', f'{commit}:catalog.json'))]
    new = [i for i in ids if i not in seen]
    seen.update(new)
    new = [i for i in new if i in current]
    if new:
        batches.append((date, new))
missing = [i for i in current if i not in seen]
assert not missing, f'not in history: {missing[:5]}'

with open('just-added.js', 'w', encoding='utf-8') as f:
    f.write('// When each book joined the library, newest first. Made by tools/update-just-added.py.\n')
    f.write('// Catalog books missing from this list count as the newest.\n')
    f.write('export const addedBatches = [\n')
    for date, ids in reversed(batches):
        f.write(f"  [{json.dumps(date)}, {json.dumps(' '.join(ids))}],\n")
    f.write('];\n')
print(len(batches), 'batches,', sum(len(i) for _, i in batches), 'books')
