#!/usr/bin/env python3
"""Add one book from the "Add a book" form (.github/ISSUE_TEMPLATE/add-book.yml).

    python3 tools/add-book.py event.json reply.md

Writes books/pg<id>.txt.gz, the catalog.json entry and the edition line. The Action then runs
tools/build-library.mjs. Ids are my-<form number>-<title>, so editing a form replaces the same book.
The form's contents are only ever treated as text.
"""
import gzip, hashlib, html, io, json, math, os, re, subprocess, sys, tempfile, unicodedata, urllib.parse, urllib.request, zipfile
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARKS = r'\*\*\* (?:START|END) OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*'
BODY = re.compile(r'^\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG.*?\*\*\*[ \t]*\n(.*?)^[ \t]*\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG', re.M | re.S)
LIMIT = 60 * 1024 * 1024


class Problem(Exception):
    """Something the person can fix. The message is posted on their form."""


def fields(body):
    # Only the form's own headings count, so a "### " line inside a pasted book stays in the book.
    names = ['Title', 'Author', 'Year first published', 'Section', 'Special page', 'Book text', 'Summary', 'Note for the special page', 'Publisher and edition year', 'Where the text came from']
    newer = ('Special page', 'Note for the special page')  # forms sent before these boxes existed do not have them
    body = body.replace('\r\n', '\n')
    at, spots = 0, []
    for n in names:
        found = list(re.finditer(r'^### ' + re.escape(n) + r'[ \t]*$', body[at:], re.M))
        if not found and n in newer: continue
        if not found:
            raise Problem(f'The "{n}" part of the form is missing. Please fill in a new "Add a book" form.')
        m = found[-1] if n in ('Summary', 'Note for the special page', 'Publisher and edition year', 'Where the text came from') else found[0]
        spots.append((n, at + m.start(), at + m.end())); at += m.end()
    out = {n: '' for n in newer}
    for i, (n, _, end) in enumerate(spots):
        v = body[end:spots[i + 1][1] if i + 1 < len(spots) else len(body)].strip('\n')
        out[n] = '' if v.strip() == '_No response_' else v
    return out


def fetch(url):
    if not url.startswith('https://'):
        raise Problem('The link has to start with https://')
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'ForgottenLibrary/1.0'}), timeout=120) as r:
            data, kind = r.read(LIMIT + 1), r.headers.get('Content-Type', '')
    except OSError as e:
        raise Problem(f'I could not download the file from that link ({e}). Try attaching the file instead.')
    if len(data) > LIMIT:
        raise Problem('That file is over 60 MB. Please use a plain text (.txt) copy.')
    return data, kind


def from_docx(data):
    w = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if z.getinfo('word/document.xml').file_size > 4 * LIMIT:
            raise Problem('That Word file is too big.')
        raw = z.read('word/document.xml')
    if b'<!DOCTYPE' in raw[:2000]:
        raise Problem('That Word file could not be read.')
    paras = []
    for p in ET.fromstring(raw).iter(w + 'p'):
        paras.append(''.join(t.text or '' if t.tag == w + 't' else '\n' if t.tag == w + 'br' else ' ' if t.tag == w + 'tab' else '' for t in p.iter()))
    return '\n\n'.join(paras)


def from_pdf(data):
    with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
        f.write(data); f.flush()
        r = subprocess.run(['pdftotext', '-enc', 'UTF-8', f.name, '-'], capture_output=True, timeout=600)
    pages = r.stdout.decode('utf-8', 'replace').split('\f')
    if len(''.join(pages).split()) < 20 * max(1, len(pages) - 1):
        raise Problem('That PDF is only pictures of pages, with no text inside it. Please use a text copy of the book.')
    # Take off page numbers and the running title repeated at the top or bottom of pages.
    key = lambda l: re.sub(r'[\W\d_]+', '', l).lower()
    rows, seen = [[l.rstrip() for l in p.strip('\n').split('\n')] for p in pages], {}
    for p in rows:
        for l in {key(x) for x in p[:1] + p[-1:]}: seen[l] = seen.get(l, 0) + 1
    out = []
    for p in rows:
        for end in (0, -1):
            while p and (not p[end].strip() or not key(p[end]) and len(p[end].strip()) < 8 or len(rows) > 8 and key(p[end]) and len(p[end]) < 80 and seen.get(key(p[end]), 0) > max(3, len(rows) * .2)):
                p.pop(end)
        if not p: continue
        text = '\n'.join(p)
        # A sentence that runs over the page edge stays one paragraph.
        if out and re.search(r'[a-z,;-]$', out[-1]) and re.match(r'[a-z]', text): out[-1] += '\n' + text
        else: out.append(text)
    text = re.sub(r'(?<=[a-z])-\n(?=[a-z])', '', '\n\n'.join(out))
    # PDFs often have no gap between paragraphs. A short line that ends a sentence closes one.
    sizes = sorted(len(l) for l in text.split('\n') if l.strip())
    wide = sizes[int(len(sizes) * .85)] if sizes else 0
    return '\n'.join(l + '\n' if len(l) < wide * .8 and re.search(r'[.!?]["\'”’)]*$', l) else l for l in text.split('\n'))


def decode(data):
    for enc in ('utf-8-sig', 'utf-16') if data[:2] in (b'\xff\xfe', b'\xfe\xff') else ('utf-8-sig', 'cp1252'):
        try: return data.decode(enc)
        except UnicodeDecodeError: pass
    return data.decode('latin-1')


def book_text(v):
    v = v.strip()
    link = re.fullmatch(r'(?:\[[^\]]*\]\((https?://[^\s)]+)\)|<?(https?://\S+?)>?)', v)
    if not link:
        if re.search(r'\]\(https://github\.com/(?:user-attachments|[^/]+/[^/]+)/files/', v) and len(v) < 3000:
            raise Problem('The Book text box has more than one thing in it. Leave only the one attached file there.')
        return html.unescape(v) if v.count('&amp;') + v.count('&lt;') > 3 else v
    url = link[1] or link[2]
    data, kind = fetch(url)
    name = urllib.parse.urlparse(url).path.lower()
    if data[:5] == b'%PDF-': return from_pdf(data)
    if data[:2] == b'PK':
        try: return from_docx(data)
        except (KeyError, zipfile.BadZipFile, ET.ParseError): raise Problem('I can read .txt, .docx and .pdf files. That file is something else.')
    if data[:2] == b'\x1f\x8b':
        data = gzip.GzipFile(fileobj=io.BytesIO(data)).read(LIMIT)
    if 'html' in kind or re.match(rb'\s*<(?:!doctype html|html)', data[:300], re.I):
        raise Problem('That link opens a web page, not the book file. Use the direct link to the .txt file, or attach the file.')
    if b'\0' in data[:4000] and data[:2] not in (b'\xff\xfe', b'\xfe\xff'):
        raise Problem('I can read .txt, .docx and .pdf files. That file is something else.')
    return decode(data)


def clean(t):
    t = t.replace('\r\n', '\n').replace('\r', '\n').replace('﻿', '').replace('\f', '\n\n')
    m = BODY.search(t)
    if m: t = m[1]  # a Project Gutenberg file: keep the book, not the wrapper
    t = re.sub(r'^[ \t]*' + MARKS + r'[ \t]*$', '', t, flags=re.M)
    t = ''.join(c for c in t if c in '\n\t' or unicodedata.category(c) != 'Cc')
    lines = [l.rstrip() for l in t.split('\n')]
    full = [l for l in lines if l.strip()]
    blanks = len(re.findall(r'\n\s*\n', '\n'.join(lines).strip()))
    if len(full) > 20 and blanks < len(full) / 60:
        # No blank lines between paragraphs. Long lines are whole paragraphs; otherwise an indent starts one.
        dented = sum(1 for l in full if re.match(r'[ \t]{1,8}\S', l))
        if sorted(map(len, full))[int(len(full) * .75)] > 130: lines = [x for l in full for x in (l, '')]
        elif len(full) / 40 < dented < len(full) * .6: lines = [x for l in full for x in (['', l.strip()] if re.match(r'[ \t]{1,8}\S', l) else [l])]
    return re.sub(r'\n{3,}', '\n\n', '\n'.join(lines)).strip('\n')


def put_on_page(choice, book, about, src, site):
    """Show the book on one of the special pages too. Each page has its own list. Any earlier entry for this
    book is taken out first, so editing a form can move it or take it off. Returns a link, or ''."""
    bid, title, author, year = book['id'], book['title'], book['author'], book['year']
    summary, read = book.get('synopsis', ''), f'./read.html#read/{bid}/1'
    page, _, shelf = choice.partition(': ')
    at = lambda name: os.path.join(ROOT, *name.split('/'))
    load = lambda name: open(at(name), encoding='utf-8').read()

    def save(name, text, old):
        if text != old: open(at(name), 'w', encoding='utf-8').write(text)

    def names(js, i):  # the shelf names a page knows, read from the page's own script
        return {m[i]: m[1] for m in re.finditer(r"^  \['([\w-]+)','([^']+)','#", load(js), re.M)}

    def listing(name, new, key=None):
        old = load(name); data = json.loads(old); rows = data[key] if key else data
        keep = [r for r in rows if r['id'] != bid] + ([new] if new else [])
        if keep == rows: return
        if key: data[key] = keep
        else: data = keep
        indent = len(re.match(r'[\[{]\n( *)', old)[1]) if re.match(r'[\[{]\n', old) else None
        tail = '\n' if old.endswith('\n') else ''
        save(name, json.dumps(data, ensure_ascii=False, indent=indent) + tail, old)

    doc = study = treaty = now = None; hook = ''
    if page == 'Documents':
        code = names('documents.js', 2).get(shelf)
        if not code: raise Problem('That Documents shelf is not on the page any more. Please pick another one.')
        doc = dict(id=bid, title=title, year=year, shelf=code, by=author, shows=summary or f'{title}, by {author}.', read=[dict(id=bid, label='Read it here in full')], links=[])
        if about: doc['mind'] = about
        hook = f'documents.html#{bid}'
    elif page == 'Studies':
        if shelf not in names('studies.js', 2): raise Problem('That Studies shelf is not on the page any more. Please pick another one.')
        study = dict(id=bid, title=title, known=title, author=author, year=year, shelf=shelf, found=summary, changed=about, debate='', source=src, internal=read)
        hook = f'studies.html#{bid}'
    elif page == 'Treaties':
        if shelf not in names('treaties.js', 2): raise Problem('That Treaties shelf is not on the page any more. Please pick another one.')
        row = dict(id=bid, title=title, year=year, era=shelf, parties=author, author=author, synopsis=summary, source=src, access='full text', internal=read)
        if about: row['why'] = about
        if shelf == 'Ukraine, Russia and NATO': now = row
        else: treaty = row
        hook = f'treaties.html#{bid}'
    listing('data/documents.json', doc, 'documents'); listing('data/studies.json', study)
    listing('data/treaty-reference.json', treaty); listing('data/current-events.json', now)

    old = page_html = load('censored.html')
    page_html = re.sub(r'<article id="' + re.escape(bid) + r'" .*?</article>', '', page_html, flags=re.S)
    if page == 'Censored':
        e = lambda s: html.escape(s, quote=True)
        mark = re.search(r'data-room="' + re.escape(html.escape(shelf)) + r'"[^>]*><div class="tag"><span class="category-chip-mark".*?</span>', page_html, re.S)
        if not mark: raise Problem('That Censored shelf is not on the page any more. Please pick another one.')
        mark = mark[0][mark[0].index('<span'):]
        when = f'{-year} BC' if year < 0 else str(year)
        card = (f'<article id="{bid}" data-access="onsite" data-room="{e(shelf)}" data-sub="Library additions"><div class="tag">{mark}{e(shelf)} · Library additions</div>'
                f'<div class="title-line"><h2>{e(title)}</h2><button type="button" class="favorite-star" data-favorite="{bid}" aria-pressed="false" aria-label="Favorite: {e(title)}"><span aria-hidden="true">☆</span></button></div>'
                f'<p class="byline">{e(author)} · {when}</p><p>{e(summary or title + ", by " + author + ".")}</p>' + (f'<p class="history">{e(about)}</p>' if about else '')
                + f'<div class="links"><a href="{read}">Read in Forgotten Library</a></div></article>')
        end = page_html.rindex('</article></section>') + len('</article>')
        page_html = page_html[:end] + card + page_html[end:]
        hook = f'censored.html#{bid}'
    save('censored.html', page_html, old)
    return site + hook if hook else ''


def main(event, reply):
    issue = json.load(open(event, encoding='utf-8'))['issue']
    repo = os.environ['REPO']; number = int(issue['number'])
    f = fields(issue['body'] or '')
    one = lambda n: ' '.join(f[n].split())
    title, author = one('Title'), one('Author')
    if not title or len(title) > 300: raise Problem('Please give the book a title.')
    y = re.fullmatch(r'-?\d{1,4}', one('Year first published'))
    if not y: raise Problem('The year has to be a number, like 1919.')
    src = one('Where the text came from'); src = src if re.fullmatch(r'https?://\S+', src) else ''
    text = clean(book_text(f['Book text']))
    words = len(text.split())
    if words < 100: raise Problem(f'I only found {words} words of text. Please check the file or the pasted text.')
    note = ''
    if len(f['Book text']) > 60000: note = '\n\nYou pasted a lot of text. GitHub cuts off very long pastes, so check that the last page is really the end of the book.'

    rows = json.load(open(os.path.join(ROOT, 'catalog.json'), encoding='utf-8'))
    old = next((r for r in rows if str(r['id']).startswith(f'my-{number}-')), None)
    slug = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode().lower()).strip('-')[:40].strip('-') or 'book'
    bid = old['id'] if old else f'my-{number}-{slug}'
    flat = lambda s: re.sub(r'\W+', '', s).lower()
    twin = next((r for r in rows if r['id'] != bid and flat(r['title']) == flat(title) and flat(r['author'] or '') == flat(author)), None)
    if twin: note += f'\n\nThe library already had a book with this title and author ({twin["id"]}). Both are there now.'

    mark = title.upper().replace('*', '')
    whole = f'Title: {title}\nAuthor: {author}\n' + (f'Source: {src}\n' if src else '') + f'\n*** START OF THE FORGOTTEN LIBRARY SOURCE TEXT: {mark} ***\n\n{text}\n\n*** END OF THE FORGOTTEN LIBRARY SOURCE TEXT: {mark} ***\n'
    data = whole.encode('utf-8')
    os.makedirs(os.path.join(ROOT, 'books'), exist_ok=True)
    with open(os.path.join(ROOT, 'books', f'pg{bid}.txt.gz'), 'wb') as out: out.write(gzip.compress(data, 9, mtime=0))
    site = 'https://%s.github.io/%s/' % (repo.split('/')[0].lower(), repo.split('/')[1])
    source = src or f'https://github.com/{repo}/issues/{number}'
    pages = math.ceil(len([p for p in re.split(r'\n\s*\n', text) if p.strip()]) / 50)
    row = dict(id=bid, title=title, author=author, year=int(y[0]), subject=one('Section'), note='', source=source,
               download=f'{site}books/pg{bid}.txt.gz', rights='Added by the library owner.',
               sha256=hashlib.sha256(data).hexdigest(), bytes=len(data), words=words, edition_year=None, page_count=None, read=False,
               qa='Added with the "Add a book" form. Text not proofread.', sections=pages, edition_source=source, edition_check=one('Publisher and edition year'), aliases=[])
    if one('Summary'): row['synopsis'] = one('Summary')
    rows = [row if r is old else r for r in rows] if old else rows + [row]
    with open(os.path.join(ROOT, 'catalog.json'), 'w', encoding='utf-8') as out: json.dump(rows, out, ensure_ascii=False, separators=(',', ':'))

    path = os.path.join(ROOT, 'book-editions.js'); js = open(path, encoding='utf-8').read()
    js = re.sub(r'^  ' + re.escape(json.dumps(bid)) + r': .*\n', '', js, flags=re.M)
    if row['edition_check']:
        js = js.replace('export const bookEditions={\n', 'export const bookEditions={\n  ' + json.dumps(bid) + ': ' + json.dumps(row['edition_check'], ensure_ascii=False) + ',\n', 1)
    with open(path, 'w', encoding='utf-8') as out: out.write(js)

    shown = put_on_page(one('Special page'), row, one('Note for the special page'), src, site)

    first, last = ' '.join(text.split()[:12]), ' '.join(text.split()[-12:])
    esc = lambda s: s.replace('`', "'")
    open(reply, 'w', encoding='utf-8').write(
        f'**{"Updated" if old else "Added"}: {title}**\n\n{words:,} words, {pages:,} reader page{"" if pages == 1 else "s"}.\n\n'
        f'Read it here in about 5 to 10 minutes: {site}read.html#read/{urllib.parse.quote(bid)}/1\n\n'
        + (f'It is also on this page: {shown}\n\n' if shown else '') +
        f'It starts: `{esc(first)}`\n\nIt ends: `{esc(last)}`\n\nSearch inside the book takes a little longer, up to half an hour. '
        f'To fix anything, edit this form and it will be done again.{note}\n')
    print(bid, words, pages)


if __name__ == '__main__':
    try: main(sys.argv[1], sys.argv[2])
    except Problem as e:
        open(sys.argv[2], 'w', encoding='utf-8').write(f'The book was not added. {e}\n\nEdit this form to fix it and it will try again. Nothing on the site changed.\n')
        print('Problem:', e); sys.exit(1)
