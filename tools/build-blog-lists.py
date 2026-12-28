#!/usr/bin/env python3
"""Refreshes the generated parts of the two blog pages, without touching anything else.

    python3 tools/build-blog-lists.py

blog.html and en/blog.html each carry
  * the post list for bots without JavaScript (between posts:start and posts:end), and
  * an ItemList in the page's structured data (inside seo:start / seo:end), and
  * the animal filter and the article count as they look before any filtering. The page script draws
    both again; having them in the HTML keeps the page from jumping while it loads.
build_en.py rebuilds whole English pages and must not be run right now, so this script
updates only these parts from assets/blog-posts.js, assets/blog-posts.en.js and
assets/blog-articles.js. Run it after adding or removing a card or an article.
Differences from build_en.py: each static card says it is an article on an external site,
and both ItemLists (and the English bot list) also include our own articles. Running build_en.py would undo both,
so port them there before using it again.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://roddihealth.app'
EXTERNAL = {'uk': 'стаття на сторонньому сайті', 'en': 'article on an external site'}
# blog.html keeps build_en.py's markers; en/blog.html is generated without them, so there the
# list is the run of static cards at the start of #blog-grid.
POSTS_RE = re.compile(r'<!-- posts:start -->.*?<!-- posts:end -->', re.S)
EN_POSTS_RE = re.compile(r'(<div id="blog-grid"[^>]*>)(?:<article class="blog-static">.*?</article>)*', re.S)
LD_RE = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)


def esc(t):
    return html.escape(t, quote=True)


def read_posts():
    uk_js = (ROOT / 'assets/blog-posts.js').read_text(encoding='utf-8')
    en_js = (ROOT / 'assets/blog-posts.en.js').read_text(encoding='utf-8')
    uk = re.findall(r"title: '([^']*)',\s*excerpt: '([^']*)',.*?source: '([^']*)', url: '([^']*)'", uk_js, re.S)
    en = re.findall(r"title: '([^']*)',\s*excerpt: '([^']*)',", en_js)
    if len(uk) != len(en):
        sys.exit('blog-posts.js and blog-posts.en.js have different numbers of posts')
    return {
        'uk': [{'title': t, 'excerpt': e, 'source': s, 'url': u} for t, e, s, u in uk],
        'en': [{'title': e2[0], 'excerpt': e2[1], 'source': u2[2], 'url': u2[3]} for e2, u2 in zip(en, uk)],
    }


def read_articles(name):
    js = (ROOT / 'assets' / name).read_text(encoding='utf-8')
    return json.loads(js[js.index('['):js.rindex(']') + 1])


posts = read_posts()
articles = {'uk': read_articles('blog-articles.js'), 'en': read_articles('blog-articles.en.js')}


def posts_html(lang):
    return ''.join(
        '<article class="blog-static"><h3><a href="%s" rel="noopener">%s</a></h3><p>%s</p><p>%s · %s</p></article>'
        % (esc(p['url']), esc(p['title']), esc(p['excerpt']), esc(p['source']), EXTERNAL[lang])
        for p in posts[lang])


def articles_html(lang):
    # blog.html gets its article list from build-articles.py; en/blog.html gets it here.
    return ''.join('<article class="blog-static"><h3><a href="%s">%s</a></h3><p>%s</p></article>'
                   % (esc(a['url']), esc(a['title']), esc(a['excerpt'])) for a in articles[lang])


def filters(lang):
    """The filter buttons and the count, the same markup renderChips() and render() produce."""
    js = (ROOT / 'assets/blog-posts.js').read_text(encoding='utf-8')
    if lang == 'uk':
        labels = dict(re.findall(r"\{ key: '([^']*)',\s*label: '([^']*)'", js))
    else:
        en_js = (ROOT / 'assets/blog-posts.en.js').read_text(encoding='utf-8')
        block = re.search(r'var LABELS = \{(.*?)\};', en_js, re.S).group(1)
        labels = {a or b: label for a, b, label in re.findall(r"(?:'([^']+)'|(\w+)): '([^']*)'", block)}
    animals = [a['rodent'] for a in articles[lang]]
    animals += re.findall(r"rodent: '([^']*)'", js[js.index('var BLOG_POSTS'):])
    assert labels and len(animals) == len(articles[lang]) + len(posts[lang]) and set(animals) <= set(labels)
    total = len(animals)
    rows = [('all', {'uk': 'Усі тварини', 'en': 'All animals'}[lang], total)]
    rows += [(k, label, animals.count(k)) for k, label in labels.items()]
    chips = ''.join(
        '<button type="button" class="chip" data-r="%s" aria-pressed="%s"%s>%s<span class="chip-n">%d</span></button>'
        % (k, 'true' if k == 'all' else 'false', '' if n or k == 'all' else ' disabled', esc(label), n)
        for k, label, n in rows)
    if lang == 'uk':
        word = 'статей'
        if total % 10 == 1 and total % 100 != 11:
            word = 'стаття'
        elif 2 <= total % 10 <= 4 and not 12 <= total % 100 <= 14:
            word = 'статті'
    else:
        word = 'article' if total == 1 else 'articles'
    return chips, '%d %s' % (total, word)


def item_list(lang):
    items = [(a['title'], BASE + '/' + a['url'].lstrip('/')) for a in articles[lang]]
    items += [(p['title'], p['url']) for p in posts[lang]]
    return [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'url': u} for i, (n, u) in enumerate(items)]


def refresh(name, lang):
    path = ROOT / name
    s = path.read_text(encoding='utf-8')
    if lang == 'uk':
        assert len(POSTS_RE.findall(s)) == 1, name
        s = POSTS_RE.sub(lambda m: '<!-- posts:start -->%s<!-- posts:end -->' % posts_html(lang), s)
    else:
        assert len(EN_POSTS_RE.findall(s)) == 1, name
        s = EN_POSTS_RE.sub(lambda m: m.group(1) + articles_html(lang) + posts_html(lang), s)
    chips, count = filters(lang)
    for pattern, text in ((r'(<div id="blog-chips"[^>]*>).*?(</div>)', chips), (r'(<p id="blog-count"[^>]*>).*?(</p>)', count)):
        s, n = re.subn(pattern, lambda m: m.group(1) + text + m.group(2), s, flags=re.S)
        assert n == 1, name
    m = LD_RE.search(s)
    assert m, name
    data = json.loads(m.group(2).replace('<\\/', '</'))
    page = next(g for g in data['@graph'] if g.get('@type') == 'CollectionPage')
    page['mainEntity']['itemListElement'] = item_list(lang)
    body = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    s = s[:m.start(2)] + body + s[m.end(2):]
    path.write_text(s, encoding='utf-8')
    return len(page['mainEntity']['itemListElement'])


for name, lang in (('blog.html', 'uk'), ('en/blog.html', 'en')):
    print(name, refresh(name, lang), 'items')
