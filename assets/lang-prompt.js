/* Language choice: Ukrainian or English.
 *
 * - If the browser's language differs from the page's, a slim bar above the header offers the other version. It is part of the
 *   page and never covers the text: search engines run scripts too, so nothing here may hide the content.
 * - The bar goes in as soon as <body> exists, before the first paint, so nothing jumps. That is why the script tag has no defer.
 * - The choice is kept in localStorage (roddi:lang). It is saved when a visitor uses the bar's link or the UA/EN switcher.
 *   Closing the bar only hides it for good (roddi:lang-bar); it is not a language choice.
 * - Later, a visitor who chose a language and lands on the other version from outside the site (a search result, a link)
 *   is taken to the version they chose.
 * Both language versions are linked with <link rel="alternate" hreflang="..."> in the head; that is where the target comes from. */
(function (w, d) {
  var KEY = 'roddi:lang';
  var cur = d.documentElement.lang === 'en' ? 'en' : 'uk';
  function read() { try { var v = localStorage.getItem(KEY); return v === 'en' || v === 'uk' ? v : null; } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function alt(lang) {
    var l = d.querySelector('link[rel="alternate"][hreflang="' + lang + '"]');
    if (!l) return null;
    var p; try { p = new URL(l.href).pathname; } catch (e) { return null; }
    return p;
  }

  // The switcher in the header counts as a choice too.
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.lang-opt');
    if (a && (a.getAttribute('lang') === 'en' || a.getAttribute('lang') === 'uk')) write(a.getAttribute('lang'));
  });

  var saved = read();
  var first = ((navigator.languages && navigator.languages[0]) || navigator.language || 'uk').toLowerCase();
  var wanted = first.indexOf('uk') === 0 ? 'uk' : 'en';

  if (saved) {
    // Arrived from outside the site on the other version: take them to the one they chose.
    var fromOutside = !d.referrer || new URL(d.referrer, location.href).origin !== location.origin;
    var target = saved !== cur && fromOutside ? alt(saved) : null;
    if (target) { location.replace(target + location.search + location.hash); return; }
    return;
  }
  var BAR = 'roddi:lang-bar';
  var closed = false;
  try { closed = localStorage.getItem(BAR) === 'closed'; } catch (e) {}
  if (wanted === cur || closed) return;

  // Written in the language it offers: that is the one the visitor reads.
  var TEXT = {
    uk: { msg: 'Цей сайт є й українською', go: 'Перейти', close: 'Закрити', label: 'Мова сайту' },
    en: { msg: 'This site is also in English', go: 'Switch', close: 'Close', label: 'Site language' }
  }[wanted];

  function show() {
    var target = alt(wanted);
    if (!target) return;
    var st = d.createElement('style');
    st.textContent = '.lb{position:relative;z-index:50;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;min-height:44px;padding:0 48px 0 16px;background:#e4edfb;color:#0f0f11;font:400 14px/1.3 Onest,system-ui,sans-serif}' +
      '.lb p{margin:0}.lb a{display:inline-flex;align-items:center;min-height:44px;color:#0f0f11;font-weight:500;text-decoration:underline;text-underline-offset:3px}.lb a:hover{color:#0768ce}' +
      '.lb button{position:absolute;right:2px;top:0;width:44px;height:44px;padding:0;border:0;background:none;color:#0f0f11;cursor:pointer}.lb svg{display:block;margin:auto}' +
      '.lb a:focus-visible,.lb button:focus-visible{outline:2px solid #3172c8;outline-offset:-4px;border-radius:10px}';
    d.head.appendChild(st);
    var bar = d.createElement('aside');
    bar.className = 'lb';
    bar.lang = wanted;
    bar.setAttribute('aria-label', TEXT.label);
    bar.innerHTML = '<p>' + TEXT.msg + '</p><a hreflang="' + wanted + '">' + TEXT.go + '</a><button type="button" aria-label="' + TEXT.close + '">' +
      '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg></button>';
    var a = bar.querySelector('a');
    a.href = target + location.search;
    a.addEventListener('click', function () { write(wanted); });
    bar.querySelector('button').addEventListener('click', function () {
      try { localStorage.setItem(BAR, 'closed'); } catch (e) {}
      bar.remove();
      w.dispatchEvent(new Event('resize')); // scroll effects measure the page again
    });
    d.body.insertBefore(bar, d.body.firstChild);
  }
  if (d.body) show();
  else new MutationObserver(function (_, o) { if (d.body) { o.disconnect(); show(); } }).observe(d.documentElement, { childList: true });
})(window, document);
