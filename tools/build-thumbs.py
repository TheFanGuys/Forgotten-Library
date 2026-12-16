#!/usr/bin/env python3
"""Make the small cover copies that shelves show, in assets/thumbs/. Needs Pillow.

    python3 tools/build-thumbs.py          make missing or changed ones, remove leftovers
    python3 tools/build-thumbs.py --check  only say what is missing or changed

The original covers are only read, never changed. tools/thumbs.json remembers which
version of each original a small copy was made from.
"""
import hashlib, json, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = pathlib.Path(__file__).resolve().parent.parent
FOLDERS = ['covers', 'censored-covers', 'document-covers', 'treaty-covers', 'studies', 'documents', 'law']
WIDTH, QUALITY = 320, 66
KINDS = {'.webp', '.jpg', '.jpeg', '.png'}
NOTE = ROOT / 'tools/thumbs.json'
known = json.loads(NOTE.read_text()) if NOTE.exists() else {}


def small(src):
    return ROOT / 'assets/thumbs' / src.relative_to(ROOT / 'assets').with_suffix('.webp')


jobs, now = [], {}
for folder in FOLDERS:
    for src in sorted((ROOT / 'assets' / folder).rglob('*')):
        if src.suffix.lower() not in KINDS:
            continue
        key = src.relative_to(ROOT / 'assets').as_posix()
        now[key] = hashlib.sha1(src.read_bytes()).hexdigest()[:10]
        if known.get(key) != now[key] or not small(src).exists():
            jobs.append(src)
wanted = {small(ROOT / 'assets' / k) for k in now}
extra = [p for p in (ROOT / 'assets/thumbs').rglob('*.webp') if p not in wanted]
if '--check' in sys.argv:
    print(f'{len(jobs)} small covers missing or changed, {len(extra)} left over.')
    sys.exit(1 if jobs or extra else 0)

from PIL import Image


def make(src):
    out = small(src)
    out.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src)
    im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') and 'transparency' in im.info or im.mode == 'RGBA' else 'RGB')
    if im.width > WIDTH:
        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    im.save(out, 'WEBP', quality=QUALITY, method=4)
    if out.stat().st_size > src.stat().st_size and src.suffix == '.webp':
        out.write_bytes(src.read_bytes())


with ThreadPoolExecutor(4) as pool:
    list(pool.map(make, jobs))
for p in extra:
    p.unlink()
NOTE.write_text(json.dumps(now, indent=0, sort_keys=True) + '\n')
print(f'{len(jobs)} small covers made, {len(extra)} removed, {len(now)} in all.')
