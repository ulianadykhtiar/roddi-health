/* Знімає справжні компоненти застосунку Roddi Health для лендингу (assets/app-ui/uk і /en, WebP з прозорим тлом).

   1. У репозиторії застосунку: npx expo start --web --port 8084   (саме dev-режим)
   2. Тут, один раз: npm i --prefix tools/capture-app puppeteer-core   (node_modules у .gitignore); потрібні Google Chrome і cwebp
   3. node tools/capture-app/capture.mjs uk; node tools/capture-app/capture.mjs en

   Дані вигадані (seed нижче), дата й час зафіксовані (NOW). Застосунок лише українською, тож для /en тексти
   підставляються зі словника en.json просто перед знімком; скрипт пише «!!», якщо щось не знайдено чи не перекладено. */
import puppeteer from 'puppeteer-core';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const LAND = path.resolve(import.meta.dirname, '../..');
const APP = process.env.APP_URL || 'http://localhost:8084';
const L = process.argv[2] === 'en' ? 'en' : 'uk';
const OUT = path.join(LAND, 'assets/app-ui', L);
fs.mkdirSync(OUT, { recursive: true });
const NOW = new Date(2026, 10, 12, 18, 41, 37).getTime();
const img = (p) => 'data:image/' + (p.endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(path.join(LAND, p)).toString('base64');
const photos = { martin: img('assets/home/pet-martin.png'), archie: img('assets/home/pet-andriyko.png'), sky: img('assets/app/sky.png') };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 402, height: 874, deviceScaleFactor: 3 });
const cdp = await page.createCDPSession();
await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 54, bottom: 22, left: 0, right: 0 } }).catch((e) => console.log('no insets', e.message));
await page.evaluateOnNewDocument((now) => { const D = Date; class F extends D { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } } window.Date = F; }, NOW);
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
const seed = async (visit) => {
  await page.goto(APP + '/onboarding', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__r && [...window.__r.getModules()].some(([, m]) => m.verboseName === 'src/lib/store.ts' && m.isInitialized), { timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1500));
  await page.evaluate(({ photos, visit }) => {
    const req = (name) => window.__r([...window.__r.getModules()].find(([, m]) => m.verboseName === name)[0]);
    const { useApp } = req('src/lib/store.ts'); const { allDoses, markGiven } = req('src/lib/doses.ts');
    const H = 36e5, DAY = 24 * H, now = Date.now(); const key = (o) => { const d = new Date(now + o * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const pet = (id, name, status, ageApprox, extra) => ({ id, name, photo: photos[id], species: 'Щур', sex: 'Самець', ageApprox, status, statusHistory: [{ status: 'healthy', at: now - 30 * DAY }, { status, at: now - 5 * DAY }], weighInEveryDays: 3, dailyCheckIn: true, archived: false, ...extra });
    const pets = [
      pet('martin', 'Мартін', 'treating', '1 рік 8 місяців', { forbidden: 'Кедровий наповнювач: від нього чхає', character: 'Боїться пилососа, живе з Арчі' }),
      pet('archie', 'Арчі', 'observation', '1 рік', {}), pet('sky', 'Андрійко', 'healthy', '8 місяців', {}),
    ];
    const med = (id, name, dose, unit, iconForm, color, x = {}) => ({ id, name, dosePerPet: dose, unit, type: 'med', iconForm, color, onItsOwn: false, waitMinutes: 60, dontMiss: false, withFood: false, ...x });
    const tr = (id, petIds, times, meds, days = 10, start = -5) => ({ id, prescribedDate: key(start), startDate: key(start), createdAt: now + (start - 1) * DAY, petIds, times, durationDays: days, meds, changes: [] });
    const treatments = [
      tr('t1', ['martin'], ['08:30', '20:30'], [med('melox', 'Мелоксикам', { martin: '0.05' }, 'мл', 'liquid', 'yellow')]),
      tr('t2', ['archie'], ['10:00', '22:00'], [med('norf', 'Норфлоксацин', { archie: '0.06' }, 'мл', 'drops', 'blue')]),
      tr('t3', ['martin', 'archie', 'sky'], ['19:00'], [med('probio', 'Пробіотик', { martin: '1/4', archie: '1/4', sky: '1/4' }, 'пакетик', 'sachet', 'violet')]),
      tr('t4', ['archie'], ['19:00'], [med('levo', 'Левомеколь', { archie: '' }, 'без дози', 'ointment', 'pink', { route: 'skin' })]),
    ];
    const marks = {}; for (const d of allDoses(treatments, now - 10 * DAY, now - H / 6, {}, now, '04:00')) marks[d.key] = markGiven(d.scheduledAt, d.scheduledAt + 4 * 6e4);
    const w = (petId, l) => l.map(([d, grams], i) => ({ id: petId + 'w' + i, petId, grams, at: now - d * DAY - 9 * H }));
    const n = (id, petId, d, trend, categories, text) => ({ id, petId, at: now - d * DAY - 8 * H, trend, categories, text });
    const s = useApp.getState();
    s.replaceAll({ pets, treatments, marks,
      weights: [...w('martin', [[17, 331], [14, 332], [10, 334], [7, 335], [3, 335], [0, 338]]), ...w('archie', [[8, 412], [3, 415]]), ...w('sky', [[2, 290]])],
      notes: [n('a', 'martin', 3, 'worse', ['Дихання'], 'Чхав зранку, апетит нормальний'), n('b', 'martin', 2, 'same', ['Дихання'], 'Чхає рідше, їсть добре'), n('c', 'martin', 1, 'better', ['Активність'], 'Бігав по клітці, взяв ласощі'), n('d', 'martin', 0, 'better', [], 'Не чхає, апетит гарний'), n('e', 'archie', 6, 'same', ['Очі й ніс'], 'Чхає після зміни наповнювача')],
      tasks: [{ id: 'cage', title: 'Помити клітку', kind: 'other', petIds: ['martin', 'archie'], date: key(0), repeat: 'weekly', doneOn: [], createdAt: now },
        ...(visit ? [{ id: 'vet', title: 'Огляд у ветеринара', kind: 'vet', petIds: ['martin'], date: key(1), time: '11:00', reason: 'Контроль після курсу: чхає рідше', questions: ['Чи можна завершити курс?'], repeat: 'once', doneOn: [], createdAt: now }] : [])],
      settings: { ...s.settings, onboarded: true, attributionDismissed: true }, dismissed: {}, timeOffsetMs: 0 });
  }, { photos, visit });
  await new Promise((r) => setTimeout(r, 1000));
};
const dict = JSON.parse(fs.readFileSync(new URL('./en.json', import.meta.url), 'utf8'));
const translate = async () => { const m = await page.evaluate((dict) => { const miss = []; const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (it.nextNode()) { const t = it.currentNode; const k = t.data.trim(); if (!/[а-яіїєґ]/i.test(k) || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(t.parentElement?.tagName)) continue; if (dict[k]) t.data = t.data.replace(k, dict[k]); else miss.push(k); } return miss; }, dict); return m; };
const go = async (url, lang, prep) => { await page.goto(APP + url, { waitUntil: 'load' }); await page.waitForFunction(() => document.body.innerText.trim().length > 40 && [...document.images].every((i) => i.complete), { timeout: 20000 }); await page.evaluate(() => document.fonts.ready.then(() => 1)); await new Promise((r) => setTimeout(r, 700)); if (prep) await prep(); if (lang === 'en') return translate(); return []; };
const ONLY = process.env.ONLY?.split(',');   // ONLY=weight,mood — перезберегти лише ці знімки
const save = (name, buf) => (!ONLY || ONLY.includes(name)) && execFileSync('cwebp', ['-quiet', '-q', '84', '-alpha_q', '90', '-m', '6', '-o', path.join(OUT, name + '.webp'), '--', '-'], { input: buf });
const full = async (name) => save(name, await page.screenshot());
/** карта: лист із текстом → найближчий предок із білим/синім тлом і заокругленням ≥ r */
const card = async (name, ua, { minW = 300, r = 14, lift = 0, any = false } = {}) => {
  const box = await page.evaluate(({ ua, minW, r, lift, LANG, any }) => {
    document.querySelectorAll('[data-cap]').forEach((e) => e.removeAttribute('data-cap'));
    const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let el;
    while (it.nextNode()) if (it.currentNode.data.trim() === ua && it.currentNode.parentElement.getClientRects().length) { el = it.currentNode.parentElement; break; }
    if (!el) return null;
    while (el && el !== document.body) { const c = getComputedStyle(el), b = el.getBoundingClientRect(); if (b.width >= minW && parseFloat(c.borderTopLeftRadius) >= r && (any || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none')) break; el = el.parentElement; }
    if (!el || el === document.body) return null;
    for (let i = 0; i < lift; i++) el = el.parentElement;
    el.scrollIntoView({ block: 'center' }); el.setAttribute('data-cap', ''); el.style.boxShadow = 'none';
    let st = document.getElementById('capst'); if (!st) { st = document.createElement('style'); st.id = 'capst'; st.textContent = 'html,body{background:transparent!important} body *{visibility:hidden!important} [data-cap],[data-cap] *{visibility:visible!important}'; document.head.append(st); }
    const cy = LANG === 'en' && /[а-яіїєґ]/i.test(el.innerText) ? el.innerText : ''; const b = el.getBoundingClientRect(); return { cy, x: b.x, y: b.y, width: b.width, height: b.height };
  }, { ua, minW, r, lift, LANG: L, any });
  if (!box) { console.log('!! not found', name, ua); return; }
  if (box.cy) console.log('!! cyrillic in', name, JSON.stringify(box.cy));
  await new Promise((r) => setTimeout(r, 200));
  const b = await page.evaluate(() => { const b = document.querySelector('[data-cap]').getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; });
  save(name, await page.screenshot({ clip: b, omitBackground: true, captureBeyondViewport: false })); console.log(name, Math.round(b.width), Math.round(b.height));
  await page.evaluate(() => document.getElementById('capst')?.remove());
};
const t = (s) => (L === 'en' ? dict[s] ?? s : s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const click = async (text) => { await page.evaluate((x) => [...document.querySelectorAll('*')].find((e) => !e.children.length && e.textContent === x).click(), text); await sleep(900); };
const size = (height, deviceScaleFactor) => page.setViewport({ width: 402, height, deviceScaleFactor });
const row = { minW: 200, r: 10 };

// Без візиту: екран «Сьогодні» для телефона в hero і синя картка «Наступний крок»
await seed(false);
await size(874, 2);
await go('/today', L);
await full('today');
await size(1900, 3);
await card('next', t('Наступний крок:'), { minW: 200, any: true });

// Завтра візит до ветеринара
await seed(true);
await go('/today', L);
await card('visit', t('Завтра візит до лікаря · 11:00'));
// Іконка ваг: нова об'ємна (scale.svg) на білій плашці, як у ліків і візиту. Коли вона з'явиться в застосунку, цю підміну приберіть
const scale = fs.readFileSync(new URL('./scale.svg', import.meta.url), 'utf8');
await go('/calendar', L, () => page.evaluate((svg) => {
  let el = [...document.querySelectorAll('*')].find((e) => !e.children.length && e.textContent === 'Вага 338 г');
  const tile = () => [...el.children].find((c) => { const b = c.getBoundingClientRect(); return b.width === b.height && b.width > 36 && b.width < 50; });
  while (!tile()) el = el.parentElement;
  const t = tile(); t.innerHTML = svg; t.style.backgroundColor = '#fff';
  Object.assign(t.style, { display: 'flex', alignItems: 'center', justifyContent: 'center' });
}, scale));
await card('row-med', t('Мелоксикам 0,05 мл'), row);
await card('row-weight', t('Вага 338 г'), row);
await card('row-vet', t('Огляд у ветеринара'), row);
await go('/pet/martin', L);
await card('mood', t('Самопочуття за тиждень'));
await card('care', t('Догляд і особливості'));
await go('/treatment/t1', L);
await card('course', t('День 6 з 10'));
await go('/pets', L);
await card('pet-archie', t('Арчі'));

// Пошук у нотатках: справжня фільтрація; поле перед знімком стає текстом, щоб для /en підставити переклад
await go('/notes', L, async () => { await page.type('input', 'апетит'); await sleep(500); await page.evaluate(() => document.activeElement.blur()); });
await card('notes', t('Не чхає, апетит гарний'));
const query = L === 'en' ? 'appetite' : 'апетит';
await page.evaluate((q) => {
  const i = document.querySelector('input'), c = getComputedStyle(i), s = document.createElement('span');
  s.textContent = q;
  for (const p of ['font', 'color', 'padding', 'background-color', 'border-radius', 'border', 'height', 'width', 'box-sizing']) s.style.setProperty(p, c.getPropertyValue(p));
  s.style.display = 'flex'; s.style.alignItems = 'center';
  i.replaceWith(s);
}, query);
await card('search', query, { minW: 250, r: 6 });

// Звіт для лікаря
await go('/today', L, async () => { await click('Підготувати звіт'); await click('Переглянути звіт'); });
await card('report', t('Ліки дано'));

// Поточна вага. Для лендингу: без підпису про минуле зважування, а приріст великою пілюлею «↑ 3 г» зі шторки «Зважити»
await go('/pet/martin', L, async () => {
  await click('Додати'); await page.type('[aria-label="Вага в грамах"]', '341'); await sleep(800);
  await page.evaluate(() => {
    const leaf = (x) => [...document.querySelectorAll('*')].find((e) => !e.children.length && e.textContent === x);
    const chip = document.querySelector('[aria-label^="Більше на 3 "]').cloneNode(true); chip.style.margin = '0 0 0 4px';
    const line = leaf('Зараз').parentElement; line.nextElementSibling.remove(); line.style.alignItems = 'center'; line.append(chip);
    let c = line; while (parseFloat(getComputedStyle(c).borderTopLeftRadius) < 14) c = c.parentElement;
    c.style.width = '290px';
  });
});
await card('weight', t('Вага'), { minW: 280 });

// Графік «Динаміка ваги» у шторці «Зважити»: сьогоднішні 338 г саме вводяться, тож їхнього запису ще немає.
// Останнім: цей запис видаляється зі сховища, а інші картки його показують
await go('/pet/martin', L, async () => {
  await page.evaluate(() => { const { useApp } = window.__r([...window.__r.getModules()].find(([, m]) => m.verboseName === 'src/lib/store.ts')[0]); const s = useApp.getState(); s.replaceAll({ ...s, weights: s.weights.filter((w) => w.grams !== 338) }); });
  await sleep(500); await click('Додати'); await page.type('[aria-label="Вага в грамах"]', '338'); await sleep(2000);
});
await card('weight-chart', t('Динаміка ваги'));
await browser.close();
