#!/usr/bin/env python3
"""Work out where a Project Gutenberg book's pictures belong in our plain text.

    python3 tools/place-pictures.py <pgID-h.zip> <pgID.txt.gz ...> --id ID --out FOLDER

Writes FOLDER/<ID>/*.webp and FOLDER/<ID>/pictures.json. Book texts are only read.
Needs beautifulsoup4, lxml and Pillow.

The words of the illustrated web page and of our text are lined up (short runs of
words that appear once in both, kept in order). A picture then goes to the
"[Illustration]" note that stands in its spot, or after the paragraph before it.
Places are paragraph numbers, counted the way book-load.js cuts a book.
"""
import argparse, bisect, gzip, hashlib, io, json, pathlib, posixpath, re, sys, unicodedata, zipfile
from collections import Counter
from bs4 import BeautifulSoup, NavigableString, Tag, Comment
from PIL import Image

START = re.compile(r'^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$', re.M)
END = re.compile(r'^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$', re.M)
WORD = re.compile(r'[a-z0-9]+')
BLOCK = {'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'table', 'tr', 'td', 'th', 'blockquote', 'figure', 'figcaption', 'center', 'pre', 'dd', 'dt', 'section', 'body', 'hr', 'ul', 'ol', 'dl'}
NOTE = re.compile(r'\[\s*(?:Illustrations?|Figure|Image)\b', re.I)
WIDE = 800


def words(s):
    s = unicodedata.normalize('NFD', s)
    return WORD.findall(''.join(c for c in s if not unicodedata.combining(c)).lower())


def book_parts(files):
    s = gzip.decompress(b''.join(open(f, 'rb').read() for f in files)).decode('utf-8', 'replace')
    a, b = START.search(s), END.search(s)
    # JavaScript's trim and \s also cover the byte-order mark and no-break spaces, as Python's do here.
    return [p for p in re.split(r'\r?\n\s*\r?\n', s[a.end():b.start()].strip()) if p.strip()]


def notes(parts):
    """Runs of paragraphs that make up each [Illustration ...] note: (first, last, caption, whole, count)."""
    out, i = [], 0
    while i < len(parts):
        p = parts[i]
        if not NOTE.search(p):
            i += 1
            continue
        if p.lstrip().startswith('[') and NOTE.match(p.lstrip()):
            j, depth = i, p.count('[') - p.count(']')
            while depth > 0 and j + 1 < len(parts) and j - i < 12:
                j += 1
                depth += parts[j].count('[') - parts[j].count(']')
            if depth > 0:
                j = i  # a bracket that never closes: touch only this paragraph
            text = '\n\n'.join(parts[i:j + 1]).strip()
            whole = depth <= 0 and text.endswith(']')
            n = len(NOTE.findall(text))
            out.append((i, j, text, whole, n))
            i = j + 1
        else:
            out.append((i, i, p, False, len(NOTE.findall(p))))
            i += 1
    return out


def caption_of(text):
    bits = [re.sub(r'^\[\s*(?:Illustrations?|Figure|Image)\s*[:.\-—]*\s*', '', b.strip(), flags=re.I) for b in re.split(r'(?=\[\s*Illustration)', text, flags=re.I) if b.strip()]
    return [re.sub(r'\s+', ' ', re.sub(r'\]\s*$', '', b)).replace('_', '').replace('=', '').strip() for b in bits]


FIG = re.compile(r'\bfig(?:s|ures?)?\s*[.:]?\s*(\d+)\s*(?:([a-d])\b)?', re.I)


def number(s):
    m = FIG.search(s or '')
    return m.group(1) if m else None


def page_stream(html):
    """The web page as words, and the pictures with their position among those words."""
    soup = BeautifulSoup(html, 'lxml')
    for x in soup.select('#pg-header, #pg-footer, #pg-start-separator, #pg-end-separator, style, script, .pagenum, .pageno, .pagenumber, .page-number, .x-ebookmaker-drop'):
        x.decompose()
    ws, pics, texts = [], [], []

    def walk(node):
        for c in node.children:
            if isinstance(c, Comment):
                continue
            if isinstance(c, NavigableString):
                ws.extend(words(str(c))); texts.append(str(c))
            elif isinstance(c, Tag):
                if c.name == 'img':
                    box = c
                    while box.parent is not None and box.name not in BLOCK:
                        box = box.parent
                    around = len(words(box.get_text(' '))) if box.name in ('p', 'li', 'td', 'h1', 'h2', 'h3', 'h4') else 0
                    pics.append({'src': c.get('src', ''), 'alt': (c.get('alt') or '').strip(), 'at': len(ws), 'around': around, 'cell': bool(c.find_parent('table')),
                                 'w': c.get('width'), 'h': c.get('height'), 'raw': len(texts), 'link': (c.find_parent('a') or {}).get('href', '')}); texts.append('\x00')
                else:
                    walk(c)
    walk(soup.body)
    for p in pics:
        # A caption sits right under its picture, sometimes right above it.
        after = re.sub(r'\s+', ' ', ''.join(texts[p['raw'] + 1:p['raw'] + 8]).split('\x00')[0]).strip()[:60]
        above = re.sub(r'\s+', ' ', ''.join(texts[max(0, p['raw'] - 4):p['raw']]).split('\x00')[-1]).strip()[-40:]
        m = re.match(r'\W*(?:fig|no|plate)', after, re.I)
        p['num'] = number(p['alt']) or (number(after[:16]) if m else None)
        p['under'] = after
    return ws, pics


def anchors(a, b, n=5):
    """Places where the same run of n words appears once in each, in order."""
    def once(x):
        d = {}
        for i in range(len(x) - n + 1):
            k = tuple(x[i:i + n])
            d[k] = -1 if k in d else i
        return d
    da, db = once(a), once(b)
    pairs = sorted((i, db[k]) for k, i in da.items() if i >= 0 and db.get(k, -1) >= 0)
    tails, idx, prev = [], [], [None] * len(pairs)
    for q, (_, j) in enumerate(pairs):
        t = bisect.bisect_left(tails, j)
        prev[q] = idx[t - 1] if t else None
        if t == len(tails):
            tails.append(j); idx.append(q)
        else:
            tails[t] = j; idx[t] = q
    out, q = [], idx[-1] if idx else None
    while q is not None:
        out.append(pairs[q]); q = prev[q]
    return out[::-1]


def place(parts, html):
    ws, pics = page_stream(html)
    tw, owner = [], []
    for i, p in enumerate(parts):
        w = words(NOTE.sub(' ', p))
        tw += w; owner += [i] * len(w)
    pairs = anchors(ws, tw); left = [p[0] for p in pairs]
    runs, taken = notes(parts), {}
    starts = [r[0] for r in runs]
    n = 5
    for p in pics:
        k = bisect.bisect_right(left, p['at'] - n)  # last run of words wholly before the picture
        before = pairs[k - 1] if k else None
        k2 = bisect.bisect_left(left, p['at'])
        after = pairs[k2] if k2 < len(pairs) else None
        p['lo'] = owner[before[1] + n - 1] if before else 0
        p['hi'] = owner[after[1]] if after else len(parts) - 1
        p['gap'] = (p['at'] - before[0] - n if before else 999, after[0] - p['at'] if after else 999)
    return ws, pics, runs, starts, taken


def match(pics, runs):
    """Pair pictures with notes, both in reading order, for the best total score."""
    slots = []
    for ri, r in enumerate(runs):
        caps = caption_of(r[2])
        for k in range(r[4]):
            cap = caps[k] if k < len(caps) else ''
            slots.append((ri, k, r[0], r[1], cap, number(cap[:24]), set(words(cap)[:14]) - STOP))
    m, n = len(pics), len(slots)

    def score(p, s):
        a, b = s[2], s[3]
        off = max(p['lo'] - b, a - p['hi'], 0)
        v = 3 - min(off / 2, 8)
        if p['num'] and s[5]:
            v += 6 if p['num'] == s[5] else -7
        w = (set(words(p['under'])[:14]) | set(words(p['alt'])[:14])) - STOP
        if w and s[6]:
            v += 4 * len(w & s[6]) / len(s[6])
        return v
    best = [[0.0] * (n + 1) for _ in range(m + 1)]
    step = [bytearray(n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        up, row, st, p = best[i - 1], best[i], step[i], pics[i - 1]
        for j in range(1, n + 1):
            v, s = up[j], 1
            if row[j - 1] > v: v, s = row[j - 1], 2
            d = up[j - 1] + score(p, slots[j - 1])
            if d > v: v, s = d, 3
            row[j], st[j] = v, s
    i, j, pair = m, n, {}
    while i and j:
        s = step[i][j]
        if s == 3:
            pair[i - 1] = slots[j - 1]; i -= 1; j -= 1
        elif s == 1: i -= 1
        else: j -= 1
    return pair


STOP = {'fig', 'figs', 'figure', 'the', 'a', 'of', 'and', 'in', 'from', 'to', 'no', 'illustration', 'for', 'with'}


def decide(parts, pics, runs, sizes):
    """Give each picture a paragraph. Returns entries and why others were left out."""
    entries, skipped, keep = [], Counter(), []
    seen = Counter(p['src'] for p in pics)
    for p in pics:
        w, h = sizes.get(p['src'], (0, 0))
        why = None
        if not w:
            why = 'file missing'
        elif re.search(r'cover\.(?:jpe?g|png)$', p['src'], re.I) and p['lo'] < 3:
            why = 'cover'
        elif seen[p['src']] > 2:
            why = 'repeated ornament'
        elif not p['num'] and (max(w, h) < 60 or (p['around'] > 8 and h < 45) or h < 30):
            why = 'tiny mark in a line'
        if why: skipped[why] += 1
        else: keep.append(p)
    pair, used = match(keep, runs), Counter()
    for i, p in enumerate(keep):
        if i in pair:
            ri, k, a, b, cap, num, _ = pair[i]; used[ri] += 1
            entries.append({'p': a, 'to': b, 'k': k, 'note': runs[ri][3], 'ri': ri, 'cap': cap, 'num': num, 'pic': p, 'how': 'note'})
        elif p['hi'] - p['lo'] <= 8 or p['gap'][0] <= 12:
            entries.append({'p': p['lo'], 'to': p['lo'], 'note': False, 'cap': '', 'num': None, 'pic': p, 'how': 'words'})
        elif p['gap'][1] <= 12 and p['hi'] > 0:
            entries.append({'p': p['hi'] - 1, 'to': p['hi'] - 1, 'note': False, 'cap': '', 'num': None, 'pic': p, 'how': 'words'})
        else:
            skipped['no sure place'] += 1
    # A note with several pictures in it is only replaced when every one of them was found.
    for e in entries:
        if e['how'] == 'note' and used[e['ri']] < runs[e['ri']][4]: e['note'] = False
    return entries, skipped, used


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('zip'); ap.add_argument('texts', nargs='+'); ap.add_argument('--id', required=True); ap.add_argument('--out', required=True); ap.add_argument('--big', type=int, default=1200, help='widest a larger copy may be'); ap.add_argument('--dry', action='store_true')
    o = ap.parse_args()
    z = zipfile.ZipFile(o.zip)
    page = next(n for n in z.namelist() if re.search(r'\.html?$', n))
    parts = book_parts(o.texts)
    ws, pics, runs, _, _ = place(parts, z.read(page).decode('utf-8', 'replace'))
    names, sizes = set(z.namelist()), {}
    for p in pics:
        f = posixpath.normpath(posixpath.join(posixpath.dirname(page), p['src']))
        if f in names:
            p['file'] = f
            sizes[p['src']] = Image.open(io.BytesIO(z.read(f))).size
    entries, skipped, used = decide(parts, pics, runs, sizes)
    out = pathlib.Path(o.out) / o.id
    rows, total, made = [], 0, {}
    for e in entries:
        p = e['pic']
        row = {'p': e['p']}
        # A note made only of the picture and a short caption is replaced. Longer ones (lists of parts) stay as text.
        if e['note'] and len(e['cap']) <= 320:
            row['hide'] = e['to'] - e['p'] + 1
            if e['cap']: row['caption'] = e['cap']
        elif e['how'] == 'note' and not e['note']:
            # The note shares its paragraph with the book's own words, so only the note itself comes out.
            row['mixed'] = 1
            inner = re.findall(r'\[\s*Illustrations?\s*[:.\-—]*\s*([^\[\]]*)\]', '\n\n'.join(parts[e['p']:e['to'] + 1]), re.I)
            if e['k'] < len(inner) and inner[e['k']].strip(): row['caption'] = re.sub(r'\s+', ' ', inner[e['k']]).replace('_', '').strip()
        alt = re.sub(r'^\[\s*Illustrations?\s*[:.]?\s*|\]\s*$', '', re.sub(r'\s+', ' ', p['alt']), flags=re.I).strip()
        if alt and alt.lower() not in ('', 'illustration', 'see caption', 'image') and words(alt) != words(row.get('caption', '')): row['alt'] = alt[:300]
        if not o.dry:
            big = posixpath.normpath(posixpath.join(posixpath.dirname(page), p['link'])) if re.search(r'\.(?:jpe?g|png|gif)$', p['link'], re.I) else ''
            if big not in names:  # or the larger one sits beside it, such as plate1.png and plate1lg.png
                big = next((x for x in (re.sub(r'(\.\w+)$', tail + r'\1', p['file']) for tail in ('lg', '-lg', '_lg', '-large', '_large')) if x in names), '')
            if big:
                # Some small drawings link to a whole plate. Only take the larger file when it is the same picture, by shape.
                (w, h), (bw, bh) = sizes[p['src']], Image.open(io.BytesIO(z.read(big))).size
                if bw > w and abs((bw / bh) / (w / h) - 1) < .04: p['file'] = big
                else: big = ''
            name = made.get(p['file'])
            if not name:
                out.mkdir(parents=True, exist_ok=True)
                im = Image.open(io.BytesIO(z.read(p['file'])))
                if im.mode in ('RGBA', 'LA', 'P'):
                    im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); im = Image.alpha_composite(bg, im)
                im = im.convert('RGB')
                most = o.big if big else WIDE
                if im.width > most: im = im.resize((most, round(im.height * most / im.width)), Image.LANCZOS)
                name = re.sub(r'[^\w-]+', '-', pathlib.PurePosixPath(p['file']).stem) + '.webp'
                if name in [m[0] for m in made.values()]: name = hashlib.sha1(p['file'].encode()).hexdigest()[:8] + '.webp'
                im.save(out / name, 'WEBP', quality=56, method=6)
                total += (out / name).stat().st_size
                name = made[p['file']] = (name, im.width, im.height)
            row['f'], row['w'], row['h'] = name
        rows.append(row)
    rows.sort(key=lambda r: r['p'])
    free = sum(r[4] for r in runs) - sum(used.values())
    if not o.dry:
        (out / 'pictures.json').write_text(json.dumps({'id': o.id, 'source': f'https://www.gutenberg.org/ebooks/{o.id}', 'paragraphs': len(parts), 'pictures': rows}, ensure_ascii=False, separators=(',', ':')) + '\n')
    both = [e for e in entries if e['num'] and e['pic']['num']]
    far = sum(max(e['pic']['lo'] - e['to'], e['p'] - e['pic']['hi'], 0) > 3 for e in entries)
    print(f"{o.id}: {len(pics)} on the page, {len(rows)} placed ({sum(e['how'] == 'note' for e in entries)} at a note, {sum(e['how'] == 'words' for e in entries)} by words), {total / 1e6:.1f} MB; left out {dict(skipped)}; notes {sum(r[4] for r in runs)}, without a picture {free}; figure numbers agree {sum(e['num'] == e['pic']['num'] for e in both)}/{len(both)}; far from its words {far}")


if __name__ == '__main__':
    main()
