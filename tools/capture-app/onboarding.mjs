/* Записує перші три екрани онбордингу застосунку (маскот і три можливості) у безшовне відео для /waitlist:
   assets/app-ui/{uk,en}/onboarding.mp4 і onboarding.webp (постер, перший кадр).

   Запуск такий самий, як у capture.mjs (застосунок на 8084, puppeteer-core), плюс ffmpeg:
     node tools/capture-app/onboarding.mjs uk; node tools/capture-app/onboarding.mjs en

   Час на сторінці керований: кожен кадр рахується окремо, тож відео плавне незалежно від швидкості комп'ютера.
   HOLD — скільки показується кожен екран (у застосунку 4,2 с; тут довше, щоб встигнути прочитати), для всіх трьох однаково.

   Безшовність: коло триває рівно 3 × HOLD, а серце, пульс і хвіст маскота за цей час роблять ціле число циклів (PATCH міняє
   тривалості на 1–6 % лише в записі, застосунок не змінюється). Стик стоїть на першому екрані в мить, коли майже нічого
   не рухається. Скрипт друкує «старт» — скільки секунд до кінця відео лишилося від появи першого екрана; впишіть у VIDEO_START
   у tools/build-waitlist.py: звідти відео починає грати, щоб і перший показ першого екрана був повним. */
import puppeteer from 'puppeteer-core';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
const LAND = path.resolve(import.meta.dirname, '../..');
const APP = process.env.APP_URL || 'http://localhost:8084';
const L = process.argv[2] === 'en' ? 'en' : 'uk';
const OUT = path.join(LAND, 'assets/app-ui', L);
const FPS = 60, HOLD = 6000, F = 1000 / FPS, LAP = Math.round((3 * HOLD) / F); // мс; LAP — кадрів у колі
const FROM = 95, RANGE = 110; // стик шукаємо серед кадрів FROM…FROM+RANGE після переходу на перший екран (маскот уже заспокоївся)
const EN = {
  'Здоров’я під контролем': 'Health under control',
  'Фіксуйте вагу, самопочуття та важливі зміни, щоб завжди мати повну картину здоров’я улюбленця.': 'Log weight, wellbeing and important changes to always have the full picture of your pet’s health.',
  'Турбота без пропусків': 'Care without missed doses',
  'Отримуйте своєчасні нагадування про ліки та процедури, щоб нічого важливого не залишилося поза увагою.': 'Get timely reminders about medication and procedures, so nothing important slips by.',
  'Вся історія здоров’я\nпід рукою': 'The whole health history\nat hand',
  'Зберігайте медичну історію улюбленця в одному місці та легко діліться нею з ветеринаром.': 'Keep your pet’s medical history in one place and share it easily with your vet.',
  'Далі': 'Next', 'Почати': 'Start',
};
const PATCH = [
  // кожен відрізок циклу — ціле число кадрів, інакше похибка накопичується
  ['duration: (p - kf[k][0]) * duration,', 'duration: (Math.round(p * duration * 0.06) - Math.round(kf[k][0] * duration * 0.06)) * 1000 / 60 - 2,'],
  ['2400, EASE_IN_OUT, 300, motion', '2250, EASE_IN_OUT, 300, motion'], // пульс: 8 циклів на коло
  ['* boost.get() / TAIL_PERIOD) % 1;', '* boost.get() / (window.__tail || TAIL_PERIOD)) % 1; window.__swing = (window.__swing || 0) + (f.timeSincePreviousFrame ?? 0) * boost.get();'],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'onb-'));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 402, height: 874, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
await page.setRequestInterception(true);
page.on('request', async (r) => {
  if (!r.url().includes('entry.bundle')) return r.continue();
  let js = await (await fetch(r.url())).text();
  for (const [a, b] of PATCH) { if (js.split(a).length !== 2) throw new Error('PATCH: у застосунку змінився рядок ' + a); js = js.replace(a, () => b); }
  r.respond({ status: 200, contentType: 'application/javascript; charset=utf-8', body: js });
});
await page.evaluateOnNewDocument((dict) => {
  // Керований годинник: до __freeze() усе йде як завжди, після — час рухає лише __tick(ms)
  const D = Date, perf = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window);
  let manual = false, now = 0, base = 0, id = 1e6, rafs = new Map(), timers = new Map();
  const P = () => (manual ? now : perf());
  performance.now = P;
  class F extends D { constructor(...a) { a.length ? super(...a) : super(F.now()); } static now() { return manual ? base + now : D.now(); } }
  window.Date = F;
  let seed = 7; Math.random = () => (window.__calm ? 0.32 : (seed = (seed * 16807) % 2147483647) / 2147483647); // __calm: погляд прямо
  // погляди й кліпання однакові в кожному записі
  window.requestAnimationFrame = (f) => { const k = ++id; rafs.set(k, f); if (!manual) raf(() => { if (!manual) fire(k); }); return k; };
  const fire = (k) => { const f = rafs.get(k); if (f) { rafs.delete(k); f(P()); } };
  window.cancelAnimationFrame = (k) => rafs.delete(k);
  window.setTimeout = (f, ms = 0, ...a) => { const k = ++id; const h = st(() => { if (!manual && timers.has(k)) { timers.delete(k); f(...a); } }, ms); timers.set(k, { at: P() + (+ms || 0), f: () => f(...a), h }); return k; };
  window.clearTimeout = (k) => { const t = timers.get(k); if (t) { ct(t.h); timers.delete(k); } else ct(k); };
  window.__freeze = () => { now = perf(); base = D.now() - now; manual = true; };
  window.__tick = async (ms) => {
    now += ms;
    for (const [k, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && timers.delete(k)) t.f();
    await new Promise((r) => st(r, 0)); // React встигає перемалювати
    for (const k of [...rafs.keys()]) fire(k);
    await new Promise((r) => st(r, 0));
  };
  if (dict) new MutationObserver((ms) => {
    const fix = (n) => { if (n.nodeType === 3) { if (dict[n.data]) n.data = dict[n.data]; } else n.childNodes.forEach(fix); };
    ms.forEach((m) => (m.type === 'characterData' ? fix(m.target) : m.addedNodes.forEach(fix)));
  }).observe(document, { subtree: true, childList: true, characterData: true });
}, L === 'en' ? EN : null);
await page.goto(APP + '/onboarding', { waitUntil: 'load' });
await page.waitForFunction(() => document.querySelector('[aria-label="Екран 1 з 3"]') && [...document.images].every((i) => i.complete), { timeout: 90000 });
await page.evaluate(() => document.fonts.ready.then(() => 1));
await page.evaluate(() => window.__freeze());
const go = (n) => page.evaluate((n) => document.querySelector(`[aria-label="Екран ${n} з 3"]`).click(), n);
const calm = (v) => page.evaluate((v) => { window.__calm = v; }, v);
let n = 0; const file = (i) => path.join(tmp, String(i).padStart(5, '0') + '.png');
const run = async (frames, shoot) => {
  for (let i = 0; i < frames; i++) {
    await page.evaluate((d) => window.__tick(d), F);
    if (!shoot) continue;
    const png = Buffer.from(await page.screenshot({ optimizeForSpeed: true, clip: { x: 0, y: 0, width: 402, height: 874 }, captureBeyondViewport: false }));
    if (png.readUInt32BE(16) !== 804 || png.readUInt32BE(20) !== 1748) throw new Error(`кадр ${n}: ${png.readUInt32BE(16)}×${png.readUInt32BE(20)} замість 804×1748`);
    fs.writeFileSync(file(n++), png);
  }
};
const S3 = LAP / 3;
/** коло від переходу на 1-й екран до наступного такого переходу; перші skip кадрів не знімаємо */
const lap = async (shoot, skip = 0) => {
  await calm(true); await go(1); await run(skip); await run(S3 - skip, shoot);
  await calm(false); await go(2); await run(S3, shoot);
  await go(3); await run(S3 / 2, shoot); await calm(true); await run(S3 / 2, shoot);
};
// Коло без запису: міряємо, скільки «намахує» хвіст, і підганяємо його період під ціле число махів
await go(3); await run(100);
const swing = () => page.evaluate(() => window.__swing);
const s0 = await swing(); await lap(false); const total = (await swing()) - s0;
await page.evaluate((p) => { window.__tail = p; }, total / Math.round(total / 1600));
if (L === 'en') console.log('кирилиця:', await page.evaluate(() => /[а-яіїєґ]/i.test(document.body.innerText)));
await lap(true, FROM); await go(1); await run(FROM + RANGE + 4, true);
await browser.close();

// Стик: кадр a і кадр a + LAP мають бути однакові; з таких беремо той, біля якого найменше руху
const SW = 402, SH = 440, S = SW * SH; // верх екрана: маскот і іконка
const gray = (from, count) => execFileSync('ffmpeg', ['-v', 'error', '-framerate', String(FPS), '-start_number', String(from), '-i', path.join(tmp, '%05d.png'), '-frames:v', String(count), '-vf', `scale=402:874:flags=area,crop=${SW}:${SH}:0:60,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
const A = gray(0, RANGE + 4), B = gray(LAP, RANGE + 4);
const cmp = (X, x, Y, y) => { let s = 0, max = 0; for (let i = 0; i < S; i++) { const d = Math.abs(X[x * S + i] - Y[y * S + i]); s += d * d; if (d > max) max = d; } return { s, max }; };
const cand = []; for (let a = 3; a < RANGE; a++) cand.push({ a, jump: cmp(A, a, B, a).max, move: cmp(A, a - 3, A, a + 3).s });
const same = Math.min(...cand.map((c) => c.jump));
const best = cand.filter((c) => c.jump <= same + 2).sort((x, y) => x.move - y.move)[0];
const len = LAP; best.b = best.a + LAP;
console.log(L, 'стик', best, 'тривалість', len / FPS, 'с; старт', ((FROM + best.a) / FPS - 0.6).toFixed(2));
if (best.jump > 12) throw new Error('стик помітний: різниця ' + best.jump);
fs.mkdirSync(OUT, { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-start_number', String(best.a), '-i', path.join(tmp, '%05d.png'), '-frames:v', String(len),
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '18', '-an', '-movflags', '+faststart', path.join(OUT, 'onboarding.mp4')]);
execFileSync('cwebp', ['-quiet', '-q', '84', '-o', path.join(OUT, 'onboarding.webp'), file(best.a)]);
if (process.env.KEEP) console.log(tmp); else fs.rmSync(tmp, { recursive: true });
