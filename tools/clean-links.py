#!/usr/bin/env python3
"""Rewrites internal links in the hand-written pages so they point at the canonical clean URLs (no .html, /index.html -> /).

    python3 tools/clean-links.py

Vercel serves /blog and redirects /blog.html to it, but a link that goes through the redirect wastes a crawl and splits
signals, so every internal link must already be the final address. Idempotent. Generated pages get the same form from their
generators; this script covers index.html, blog.html, en/*.html, thank-you.html, 404.html and the like.
"""
import glob
import posixpath
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://roddihealth.app'
SKIP = ('app-design/', 'node_modules/', 'screenshots/', 'index-gradients.html', 'googlecd')


def clean(ref, here):
    """ref: an href value found in file `here` (path relative to ROOT). Returns the clean form, or ref if it is not an internal page link."""
    if ref.startswith(('#', 'mailto:', 'tel:', 'javascript:', 'data:')):
        return ref
    absolute = ref.startswith(SITE)
    path_part = ref[len(SITE):] if absolute else ref
    if not absolute and re.match(r'^[a-z]+:|^//', path_part):
        return ref
    m = re.match(r'^([^#?]*)([#?].*)?$', path_part)
    path, tail = m.group(1), m.group(2) or ''
    if not (path.endswith('.html') or path.endswith('/index') or path == ''):
        return ref
    if not path.startswith('/'):
        path = posixpath.normpath(posixpath.join(posixpath.dirname('/' + here), path))
    if path.endswith('.html'):
        path = path[:-5]
    if path.endswith('/index'):
        path = path[:-6] or '/'
    if path == '':
        path = '/'
    return (SITE if absolute else '') + path + tail


def process(text, here):
    text = re.sub(r'''(\bhref=")([^"]*)(")''', lambda m: m.group(1) + clean(m.group(2), here) + m.group(3), text)
    # JSON-LD and meta urls that still carry .html
    text = re.sub(r'"(https://roddihealth\.app/[^"]*?)\.html"', lambda m: '"' + clean(m.group(1) + '.html', here) + '"', text)
    return text


if __name__ == '__main__':
    changed = 0
    for f in sorted(glob.glob('**/*.html', root_dir=ROOT, recursive=True)):
        if f.startswith(SKIP) or any(s in f for s in SKIP[3:]):
            continue
        p = ROOT / f
        old = p.read_text(encoding='utf-8')
        new = process(old, f)
        if new != old:
            p.write_text(new, encoding='utf-8')
            changed += 1
    print('clean-links: %d files changed' % changed)
