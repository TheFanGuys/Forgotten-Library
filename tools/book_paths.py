"""Find a book's text file on disk.

Book texts no longer live in this repo. They are on the shelf repos
(Forgotten-Library-Books-1, -2, -3; see book-shelves.js). To run the search-index
tools, clone the shelf repos next to this repo, e.g.

    ../Forgotten-Library-Books-1/books/pg1004.txt.gz

or set BOOK_DIRS to a list of folders separated by ':'.
"""
import glob
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def book_dirs():
    env = os.environ.get('BOOK_DIRS')
    if env:
        return [d for d in env.split(':') if d]
    parent = os.path.dirname(ROOT)
    found = sorted(glob.glob(os.path.join(parent, '[Ff]orgotten-[Ll]ibrary-[Bb]ooks-*', 'books')))
    return [os.path.join(ROOT, 'books')] + found


def book_path(name):
    for d in book_dirs():
        p = os.path.join(d, name)
        if os.path.isfile(p):
            return p
    return os.path.join(book_dirs()[-1], name)
