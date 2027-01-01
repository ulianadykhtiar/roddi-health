"""Build the "Що вміє Roddi Health" block on both homepages.

    python3 tools/build-features.py

Writes <section id="features"> into index.html and, in English, into en/index.html
(text from tools/features-en.json), with the stylesheet and script it needs.
Desktop: the section is pinned and its cards stack as you scroll; phones: the
features simply follow each other. Card backgrounds are assets/features/pastel-1..4.jpg
(made by tools/make-feature-backgrounds.py). Styles and behaviour:
assets/features-pin.css and assets/features-pin.js. Edit this file, not the HTML.
"""
import json
import re
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def svg(path, size=18, sw=2):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{path}</svg>')
SPARK = '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>'
ICONS = ['<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="m9.2 8 5.6 8"/>',
         '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 3 5-6"/>',
         '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
         '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 11h6M9 15h4"/>']

FEATURES = [
    ('Нагадування', 'Не пропустіть жодної дози', 'Налаштуйте курс лікування один раз, і нагадування прийдуть вчасно. Позначайте прийом одним дотиком. Так само працюють нагадування про візити, зважування та чистку клітки.'),
    ('Стан і вага', 'Стежте, як змінюється стан', 'Записуйте симптоми й вагу, а додаток покаже динаміку на графіку. Так легше помітити зміни вчасно.'),
    ('Візити', 'Приходьте до ветеринара з готовою історією', 'Візити, призначення, поточне й минуле лікування, аналізи в одному профілі улюбленця. На прийомі не доведеться згадувати.'),
    ('Нотатки', 'Усе під рукою', 'Нотатки, особливості здоров’я та швидкий пошук: знайдете потрібне за секунди, навіть якщо у вас кілька улюбленців.'),
]

# ---- scenes: 560×440 compositions of real app components ----
# Captured from the running app by tools/capture-app/capture.mjs (sizes below are the app's own, in px).
SHOTS = {'next': (274, 178), 'course': (370, 130), 'row-med': (282, 64), 'weight-chart': (362, 188), 'weight': (290, 105),
         'mood': (370, 138), 'visit': (370, 366), 'report': (370, 347),
         'search': (370, 48), 'notes': (370, 183), 'pet-archie': (370, 84), 'care': (370, 172)}
SHOTS_V = 2  # raise after re-capturing, so browsers fetch the new pictures (hero cards in index.html: the same ?v=)
FRAME = 8  # white frame around a calendar row (.fx-row padding)

# One grid for all scenes. Cards sit on the left or right edge of the 560×440 canvas and fill it top to bottom, so
# the margins of the panel are equal. Neighbours are GAP apart or overlap by exactly OVER; the covered part must be empty.
W, H, GAP, OVER = 560, 440, 12, 40

def height(name, w):
    iw, ih = SHOTS[name]
    return (w - 2 * FRAME) * ih / iw + 2 * FRAME if name == 'row-med' else w * ih / iw

def width(name, h):
    return h * SHOTS[name][0] / SHOTS[name][1]

def shot(name, side, y, w, z):
    iw, ih = SHOTS[name]
    x = 0 if side == 'left' else W - w
    return (f'<div class="fx fx-shot{" fx-row" if name == "row-med" else ""}" style="left:{x:.4g}px;top:{y:.4g}px;--w:{w:.4g}px;z-index:{z}">'
            f'<img alt="" loading="lazy" src="assets/app-ui/uk/{name}.webp?v={SHOTS_V}" width="{iw}" height="{ih}"></div>')

def scene_reminders():
    row = H - height('row-med', 300)
    course = row + OVER - height('course', 420)
    return shot('next', 'right', 0, width('next', course - GAP), 1) + shot('course', 'left', course, 420, 2) + shot('row-med', 'right', row, 300, 3)

def scene_state():
    mood = H - height('mood', 380)
    weight = mood + OVER - height('weight', 270)
    return shot('weight-chart', 'left', 0, width('weight-chart', weight - GAP), 1) + shot('weight', 'right', weight, 270, 3) + shot('mood', 'left', mood, 380, 2)

def scene_vet():  # the report's right half is empty, so the visit card covers it
    return shot('visit', 'right', H - height('visit', 340), 340, 2) + shot('report', 'left', 0, 340, 1)

def scene_notes():
    notes = height('search', 340) + GAP
    pet = notes + height('notes', 340) - OVER
    care = pet + height('pet-archie', 268) + GAP
    return (shot('search', 'left', 0, 340, 1) + shot('notes', 'left', notes, 340, 1) + shot('pet-archie', 'right', pet, 268, 3)
            + shot('care', 'right', care, width('care', H - care), 2))

SCENES = [scene_reminders, scene_state, scene_vet, scene_notes]

def background(i):
    """A soft pastel picture behind the widgets; it drifts slowly (see the CSS)."""
    return f'<div class="fp-glow" aria-hidden="true"><img alt="" src="assets/features/pastel-{i + 1}.webp?v=blue1"></div>'

def pill(text):
    return (f'<span class="inline-flex items-center gap-[8px] rounded-full border border-[#e7e9ec] bg-white text-[#0f0f11] px-[14px] py-[6px] text-[13px] font-medium">'
            f'{svg(SPARK, 13, 2.2)}{text}</span>')

def section():
    items = ''.join(
        f'<li><a href="#feat-{i + 1}" data-fp-link class="fp-link{" is-active" if i == 0 else ""}"><span class="fp-num">0{i + 1}</span>'
        f'<span><b>{title}</b><span class="fp-desc"><span>{text}</span></span></span></a></li>'
        for i, (tag, title, text) in enumerate(FEATURES))
    slides = ''.join(
        f'<article id="feat-{i + 1}" data-fp-slide class="fp-slide{" is-active" if i == 0 else ""}">'
        f'<div class="fp-m-text"><span class="fp-m-icon">{svg(ICONS[i], 19)}</span><h3>{title}</h3><p>{text}</p></div>'
        f'<div class="fp-card">{background(i)}<div class="fp-scene-wrap"><div class="fp-scene" aria-hidden="true">{SCENES[i]()}</div></div></div></article>'
        for i, (tag, title, text) in enumerate(FEATURES))
    return f'''<section id="features" data-fp class="fp">
  <div class="fp-pin">
    <div>
      <div data-reveal>{pill('Можливості')}</div>
      <h2 data-reveal data-d="80" class="t-h2-app mt-[18px]">Що вміє Roddi Health</h2>
      <p data-reveal data-d="160" class="mt-[14px] max-w-[520px] text-[16px] leading-[1.45] text-[#6e727a]">Чотири речі, які забирають найбільше нервів, зібрані в одному місці.</p>
      <ol class="fp-list">{items}</ol>
    </div>
    <div class="fp-stage">{slides}</div>
  </div>
</section>'''

EN = json.loads((ROOT / 'tools' / 'features-en.json').read_text(encoding='utf-8'))
BUST = str(int(time.time()))  # new query on every build, so browsers fetch fresh CSS/JS

def english(html):
    """The section in English: every text node from tools/features-en.json, assets one folder up."""
    def node(m):
        t = m.group(1).strip()
        if not t or not re.search('[А-Яа-яІіЇїЄєҐґ]', t):
            return m.group(0)
        if t not in EN:
            raise SystemExit(f'No English for: {t!r} (add it to tools/features-en.json)')
        return m.group(0).replace(t, EN[t])
    html = re.sub(r'>([^<>]+)<', node, html)
    return html.replace('src="assets/app-ui/uk/', 'src="assets/app-ui/en/').replace('src="assets/', 'src="../assets/')

def put_section(page, html, prefix=''):
    """Swap the features block, its stylesheet and its script in a page."""
    page, n = re.subn(r'<section id="features".*?</section>', lambda m: html, page, count=1, flags=re.S)
    assert n == 1
    css = f'<link rel="stylesheet" href="{prefix}assets/features-pin.css?v={BUST}">'
    if 'features-pin.css' in page:
        page = re.sub(r'<link rel="stylesheet" href="[^"]*features-pin\.css[^"]*">', css, page)
    else:
        page = page.replace('</head>', f'  {css}\n</head>', 1)
    page = re.sub(r'<script src="[^"]*features-(?:list|pin)\.js[^"]*" defer></script>',
                  f'<script src="{prefix}assets/features-pin.js?v={BUST}" defer></script>', page)
    return page

if __name__ == '__main__':
    for path, html, prefix in [('index.html', section(), ''), ('en/index.html', english(section()), '../')]:
        f = ROOT / path
        f.write_text(put_section(f.read_text(encoding='utf-8'), html, prefix), encoding='utf-8')
        print(path, 'updated')
