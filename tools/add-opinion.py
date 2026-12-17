#!/usr/bin/env python3
"""Put one piece from the "Add an opinion" form (.github/ISSUE_TEMPLATE/add-opinion.yml) into data/opinions.json.

    python3 tools/add-opinion.py event.json reply.md

Each piece is kept under its form number, so editing a form replaces the same piece. The "on" list says which
pages show it, like "book:3076" or "documents:ru-ten-days". The form's contents are only ever treated as text.
"""
import html, json, os, re, sys, unicodedata, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {'book': 'Home', 'documents': 'Documents', 'censored': 'Censored', 'studies': 'Studies', 'treaties': 'Treaties'}


class Problem(Exception):
    """Something the person can fix. The message is posted on their form."""


def fields(body):
    body, out, at, spots = body.replace('\r\n', '\n'), {}, 0, []
    names = ['Which title', 'Headline', 'Your opinion', 'Signed by', 'Show it or take it down']
    for n in names:
        found = list(re.finditer(r'^### ' + re.escape(n) + r'[ \t]*$', body[at:], re.M))
        if not found: raise Problem(f'The "{n}" part of the form is missing. Please fill in a new "Add an opinion" form.')
        m = found[-1] if n in names[3:] else found[0]  # a heading inside the pasted piece stays in the piece
        spots.append((n, at + m.start(), at + m.end())); at += m.end()
    for i, (n, _, end) in enumerate(spots):
        v = body[end:spots[i + 1][1] if i + 1 < len(spots) else len(body)].strip()
        out[n] = '' if v == '_No response_' else v
    return out


def flat(s):
    s = unicodedata.normalize('NFD', html.unescape(s or '')).lower()
    s = re.sub(r'[^\w]+', ' ', re.sub(r"[\u0300-\u036f'’‘]", '', s)).strip()
    return re.sub(r'^(?:the|an|a) (?=.)', '', s)


def everything():
    load = lambda name: json.load(open(os.path.join(ROOT, *name.split('/')), encoding='utf-8'))
    rows = [dict(key='book:' + str(b['id']), names=[b['title'], *b.get('aliases', [])], by=b.get('author') or '', year=b.get('year'), book=str(b['id'])) for b in load('library.json')]
    inside = lambda link: (re.search(r'#read/([^/"]+)', link or '') or [None, None])[1]
    d = load('data/documents.json')
    for r in d['news'] + d['documents']:
        read = r.get('read') or []
        rows.append(dict(key='documents:' + r['id'], names=[r['title'], r.get('official', '')], by=r.get('by', ''), year=r.get('year') or r.get('date', '')[:4], book=read[0]['id'] if len(read) == 1 else None))
    for r in load('data/studies.json'):
        rows.append(dict(key='studies:' + r['id'], names=[r.get('known', ''), r['title']], by=r['author'], year=r['year'], book=inside(r.get('internal'))))
    for r in load('data/treaty-reference.json') + load('data/current-events.json'):
        rows.append(dict(key='treaties:' + r['id'], names=[r['title']], by=r.get('author') or r.get('parties', ''), year=r['year'], book=inside(r.get('internal'))))
    page = open(os.path.join(ROOT, 'censored.html'), encoding='utf-8').read()
    for m in re.finditer(r'<article id="([^"]+)"(.*?)</article>', page, re.S):
        title = re.search(r'<h2>(.*?)</h2>', m[2], re.S); by = re.search(r'class="byline">(.*?)</p>', m[2], re.S)
        if not title: continue
        who, _, year = html.unescape(re.sub(r'<[^>]+>', '', by[1] if by else '')).rpartition(' · ')
        reads = {x for x in re.findall(r'#read/([^/"]+)', m[2])}
        rows.append(dict(key='censored:' + m[1], names=[html.unescape(re.sub(r'<[^>]+>', '', title[1]))], by=who or year, year=year if who else '', book=reads.pop() if len(reads) == 1 else None))
    for r in rows:
        r['names'] = [n for n in r['names'] if n]; r['flat'] = [flat(n) for n in r['names']]
        r['short'] = {flat(re.split(r'[:;(,]', n)[0]) for n in r['names'][:2]}
    return rows


def address(key, site):
    page, _, i = key.partition(':'); i = urllib.parse.quote(i)
    return site + (f'home.html#book/{i}' if page == 'book' else f'{page}.html#{i}')


def together(hits, rows):
    """The same work on other pages: the same book behind it, or the same title by the same author."""
    last = lambda r: (flat(r['by']).split() or [''])[-1]
    out = list(hits); books = {r['book'] for r in hits if r['book']}
    for r in rows:
        if r in out: continue
        if r['book'] and r['book'] in books: out.append(r)
        elif any(r['flat'][0] == h['flat'][0] and len(h['flat'][0]) > 3 and (last(h) and last(h) in flat(r['by']).split() or str(r['year'])[:4] == str(h['year'])[:4]) for h in hits): out.append(r)
    return out


def find(asked, rows, site):
    link = re.search(r'https?://\S+', asked)
    if link:
        u = urllib.parse.unquote(link[0].rstrip(').,>]'))
        m = re.search(r'#(?:book|read)/([^/?&]+)', u); p = re.search(r'/(documents|censored|studies|treaties)\.html#([\w-]+)', u)
        key = f'book:{m[1]}' if m else f'{p[1]}:{p[2]}' if p else ''
        hit = [r for r in rows if r['key'] == key]
        if hit: return together(hit, rows)
        raise Problem('That link does not open a title in the library. Open the title on the site, copy the link, and paste that.')
    want, author = flat(asked), ''
    steps = [lambda r, w: w in r['flat'][:2], lambda r, w: w in r['short'], lambda r, w: w in r['flat']]
    def look(w, a):
        for s in steps:
            hit = [r for r in rows if s(r, w) and all(x in flat(r['by']).split() for x in a.split())]
            if hit: return hit
        return []
    hit = look(want, '')
    if not hit:
        for m in reversed(list(re.finditer(r'(?:\s+by\s+|\s*,\s*)', asked, re.I))):
            hit = look(flat(asked[:m.start()]), flat(asked[m.end():]))
            if hit: break
    near = hit
    if not hit:
        near = [r for r in rows if all(x in ' '.join(r['flat'] + [flat(r['by'])]).split() for x in want.split() if x != 'by')]
        if len(near) == 1: hit = near
    if hit:
        # One work, however many pages it is on.
        for h in hit:
            group = together([h], rows)
            if all(r in group for r in hit): return group
    if near:
        near.sort(key=lambda r: len(r['names'][0]))
        lines = '\n'.join(f'- {r["names"][0]}, {r["by"]} {r["year"] or ""} ({PAGES[r["key"].split(":")[0]]}): {address(r["key"], site)}' for r in near[:12])
        raise Problem(f'More than one title fits "{asked}". Copy the link of the one you mean into the "Which title" box:\n\n{lines}' + ('\n\nThere are more. Adding the author will help.' if len(near) > 12 else ''))
    import difflib
    names = {f: r for r in rows for f in r['flat'][:2] + list(r['short'])}
    close = list(dict.fromkeys(names[c]['names'][0] for c in difflib.get_close_matches(want, names, 5, .6)))
    raise Problem(f'I could not find "{asked}" in the library.' + (' Did you mean one of these?\n\n' + '\n'.join('- ' + c for c in close) if close else ' Check the spelling, or paste the link to its page.'))


def main(event, reply):
    issue = json.load(open(event, encoding='utf-8'))['issue']; repo = os.environ['REPO']; number = int(issue['number'])
    site = 'https://%s.github.io/%s/' % (repo.split('/')[0].lower(), repo.split('/')[1])
    f = fields(issue['body'] or ''); one = lambda n: ' '.join(f[n].split())
    path = os.path.join(ROOT, 'data', 'opinions.json'); rows = json.load(open(path, encoding='utf-8'))
    old = next((r for r in rows if r['form'] == number), None)
    if f['Show it or take it down'].startswith('Take'):
        rows = [r for r in rows if r is not old]
        say = f'**Taken down.** Your piece on {old["title"]} is off the site in a few minutes.' if old else 'There was nothing from this form on the site.'
    else:
        text = re.sub(r'\n{3,}', '\n\n', ''.join(c for c in f['Your opinion'] if c == '\n' or c == '\t' or unicodedata.category(c) != 'Cc')).strip()
        if not text: raise Problem('The "Your opinion" box is empty.')
        hits = find(one('Which title'), everything(), site)
        row = dict(form=number, on=[r['key'] for r in hits], title=hits[0]['names'][0], headline=one('Headline'), by=one('Signed by'), date=(old or {}).get('date') or issue['created_at'][:10], text=text)
        rows = [row if r is old else r for r in rows] if old else rows + [row]
        where = '\n'.join(f'- {PAGES[r["key"].split(":")[0]]}: {address(r["key"], site)}' for r in hits)
        say = (f'**{"Updated" if old else "Added"}: your piece on {row["title"]}**\n\n{len(text.split()):,} words. It shows here in a few minutes:\n\n{where}\n\nIt ends: `{" ".join(text.split()[-12:]).replace("`", chr(39))}`\n\n'
               'To fix it, edit this form. To take it down, edit this form and pick "Take it down".')
    open(path, 'w', encoding='utf-8').write(json.dumps(rows, ensure_ascii=False, indent=1) + '\n')
    open(reply, 'w', encoding='utf-8').write(say + '\n')


if __name__ == '__main__':
    try: main(sys.argv[1], sys.argv[2])
    except Problem as e:
        open(sys.argv[2], 'w', encoding='utf-8').write(f'Your piece was not added. {e}\n\nEdit this form to fix it and it will try again. Nothing on the site changed.\n')
        print('Problem:', e); sys.exit(1)
