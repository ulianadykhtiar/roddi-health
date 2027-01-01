#!/usr/bin/env python3
"""Builds the short sign-up page for sharing: waitlist.html (/waitlist) and en/waitlist.html (/en/waitlist).

    python3 tools/build-waitlist.py

One screen: what Roddi Health is, the email field, the bonus for the waitlist. Edit the texts in COPY below, not the HTML.
The form is the same as on the home page (assets/forms.js); in the Sheet its rows have "waitlist" in the "Форма" column.
Styles: assets/waitlist.css (raise CSS_V after changing it).
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CSS_V = 2
VIDEO_V = 2   # raise after re-recording: node tools/capture-app/onboarding.mjs uk|en
VIDEO_START = 2.45   # «старт» printed by that script: seconds before the end where the first screen appears

COPY = {
    'uk': dict(
        file='waitlist.html', path='/waitlist', home='/', privacy='/privacy', locale='uk_UA', og='og-uk-v5.jpg',
        title='Список очікування · Roddi Health',
        desc='Додаток для здоров’я щурів, хом’яків, морських свинок, кроликів, їжаків, тхорів та інших маленьких улюбленців. Залиште email, щоб отримати ранній доступ і бонус для списку очікування.',
        skip='Перейти до змісту', home_label='Roddi Health — на головну', lang_label='Мова сторінки',
        badge='Скоро запуск',
        h1='Усе про здоров’я вашого маленького улюбленця в&nbsp;одному додатку',
        lead='Ліки, вага, самопочуття й візити до ветеринара. Для щурів, хом’яків, морських свинок та інших маленьких улюбленців.',
        ask='Залиште email. Ми напишемо, щойно додаток запуститься, і ви отримаєте доступ одними з перших.',
        ph='Ваш email', button='Хочу ранній доступ',
        consent='Погоджуюсь отримувати листи про запуск, новини застосунку й корисні поради.', policy='Політика конфіденційності',
        bonus_h='Бонус для списку очікування',
        bonus='Його отримають усі, хто записався до запуску. Що саме, розкажемо в листі. А під час бети додаток безкоштовний.',
        more='Докладніше про Roddi Health'),
    'en': dict(
        file='en/waitlist.html', path='/en/waitlist', home='/en', privacy='/en/privacy', locale='en_US', og='og-en-v5.jpg',
        title='Join the waitlist · Roddi Health',
        desc='A health app for rats, hamsters, guinea pigs, rabbits, hedgehogs, ferrets and other small pets. Leave your email to get early access and a bonus for the waitlist.',
        skip='Skip to content', home_label='Roddi Health — home', lang_label='Page language',
        badge='Launching soon',
        h1='Your small pet’s health, all in&nbsp;one app',
        lead='Medication, weight, wellbeing and vet visits. For rats, hamsters, guinea pigs and other small pets.',
        ask='Leave your email. We’ll write as soon as the app launches, and you’ll be among the first to get access.',
        ph='Your email', button='Get early access',
        consent='I agree to receive emails about the launch, app news and useful tips.', policy='Privacy Policy',
        bonus_h='A bonus for the waitlist',
        bonus='Everyone who signs up before the launch gets it. We’ll reveal what it is by email. And the app is free during the beta.',
        more='More about Roddi Health'),
}


def toggle(lang):
    out = []
    for l, name in (('uk', 'UA'), ('en', 'EN')):
        if l == lang:
            out.append(f'<span class="wl-lang-opt is-active" lang="{l}" aria-current="true">{name}</span>')
        else:
            out.append(f'<a href="{COPY[l]["path"]}" class="wl-lang-opt" lang="{l}" hreflang="{l}">{name}</a>')
    return ''.join(out)


def page(lang):
    c = COPY[lang]
    site = 'https://roddihealth.app'
    return f'''<!doctype html>
<html lang="{lang}">
<!-- Built by tools/build-waitlist.py: edit the texts there. -->
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{c['title']}</title>
  <meta name="description" content="{c['desc']}">
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="{site}{c['path']}">
  <link rel="alternate" hreflang="uk" href="{site}/waitlist">
  <link rel="alternate" hreflang="en" href="{site}/en/waitlist">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Roddi Health">
  <meta property="og:title" content="{c['title']}">
  <meta property="og:description" content="{c['desc']}">
  <meta property="og:url" content="{site}{c['path']}">
  <meta property="og:image" content="{site}/assets/{c['og']}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="{c['locale']}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=blue2">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=2">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=2">
  <meta name="theme-color" content="#0768ce">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/onest-cyrillic-400.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/onest-latin-400.woff2" crossorigin>
  <link rel="stylesheet" href="/assets/fonts/fonts.css?v=1">
  <link rel="stylesheet" href="/assets/tailwind.css?v=blue4">
  <link rel="stylesheet" href="/assets/styles.css?v=blue2">
  <script src="/assets/clarity.js?v=bar1" defer></script>
  <link rel="stylesheet" href="/assets/theme.css?v=blue1">
  <link rel="stylesheet" href="/assets/app-home.css?v=hero67">
  <link rel="stylesheet" href="/assets/pages.css?v=blue1">
  <link rel="stylesheet" href="/assets/waitlist.css?v={CSS_V}">
</head>
<body class="page-soft wl">
<a class="skip-link" href="#main">{c['skip']}</a>
<div class="wl-panel soft-grad soft-grad--three">
  <header class="wl-top">
    <a href="{c['home']}" class="wl-logo" aria-label="{c['home_label']}"><img alt="" src="/assets/logo-mauve.svg?v=blue2" width="38" height="38"><span class="ff-montserrat">roddi<br>health</span></a>
    <div class="wl-lang" role="group" aria-label="{c['lang_label']}">{toggle(lang)}</div>
  </header>
  <main id="main" class="wl-main">
    <div class="wl-text">
      <p class="wl-badge">{c['badge']}</p>
      <h1>{c['h1']}</h1>
      <p class="wl-lead">{c['lead']}</p>
      <p class="wl-ask">{c['ask']}</p>
      <form data-signup data-form="waitlist" novalidate class="wl-form">
        <div class="signup">
          <img alt="" class="wl-mail" src="/assets/formkitemail.svg" width="24" height="21">
          <input type="email" name="email" autocomplete="email" inputmode="email" required placeholder="{c['ph']}" aria-label="{c['ph']}">
          <button class="btn btn-navy">{c['button']}</button>
        </div>
        <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="wl-trap">
        <p class="form-msg" role="status" aria-live="polite" hidden></p>
        <label class="consent"><input type="checkbox" required><span>{c['consent']} <a href="{c['privacy']}" target="_blank" rel="noopener">{c['policy']}</a></span></label>
      </form>
      <div class="wl-bonus">
        <img alt="" src="/assets/email-mascot-party.png" width="620" height="511">
        <div><h2>{c['bonus_h']}</h2><p>{c['bonus']}</p></div>
      </div>
      <a class="wl-more" href="{c['home']}">{c['more']}</a>
    </div>
    <div class="wl-art" aria-hidden="true">
      <div class="ip-body wl-phone"><i class="ip-sb ip-s1"></i><i class="ip-sb ip-s2"></i><i class="ip-sb ip-s3"></i><i class="ip-sb ip-s4"></i><div class="ip-screen"><video class="wl-video" src="/assets/app-ui/{lang}/onboarding.mp4?v={VIDEO_V}" poster="/assets/app-ui/{lang}/onboarding.webp?v={VIDEO_V}" width="804" height="1748" muted loop autoplay playsinline preload="auto"></video><img alt="" class="ip-status" src="/assets/home/status-bar.svg"><i class="ip-isl"></i><i class="ip-gl"></i></div></div>
    </div>
  </main>
</div>
<script>
  // This page has no language dialog (the link already picks the language). Remember it, so the next page does not ask either.
  document.querySelector('form[data-signup]').addEventListener('submit', function () {{
    try {{ if (!localStorage.getItem('roddi:lang')) localStorage.setItem('roddi:lang', document.documentElement.lang); }} catch (e) {{}}
  }});
  // The app video: a still first frame for people who asked for less motion.
  (function () {{
    var v = document.querySelector('.wl-video'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    function sync() {{ if (calm.matches) {{ v.pause(); }} else {{ var p = v.play(); if (p) p.catch(function () {{}}); }} }}
    // The loop point is in the middle of the first screen; start where that screen appears, so its first showing is as long as the others.
    function start() {{ if (v.currentTime < 1) v.currentTime = v.duration - {VIDEO_START}; }}
    if (v.readyState) start(); else v.addEventListener('loadedmetadata', start, {{ once: true }});
    sync(); calm.addEventListener('change', sync);
  }})();
</script>
<script src="/assets/forms.js?v=FORMS_V"></script>
</body>
</html>
'''


forms_v = __import__('re').search(r'assets/forms\.js\?v=([\w.-]+)', (ROOT / 'index.html').read_text(encoding='utf-8')).group(1)
for lang, c in COPY.items():
    (ROOT / c['file']).write_text(page(lang).replace('FORMS_V', forms_v), encoding='utf-8')
    print('built', c['file'])
