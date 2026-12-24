/* Записує перші три екрани онбордингу застосунку (маскот і три можливості) у безшовне відео для /waitlist:
   assets/app-ui/{uk,en}/onboarding.mp4 і onboarding.webp (постер, перший кадр).

   Запуск такий самий, як у capture.mjs (застосунок на 8084, puppeteer-core), плюс ffmpeg:
     node tools/capture-app/onboarding.mjs uk; node tools/capture-app/onboarding.mjs en

   Час на сторінці керований: кожен кадр рахується окремо, тож відео плавне незалежно від швидкості комп'ютера.
   HOLD — скільки тримається кожен екран (у застосунку 4,2 с; тут довше, щоб встигнути прочитати).
   Щоб відео крутилося без стрибка, скрипт знімає перший екран двічі й шукає два найсхожіші моменти. */
import puppeteer from 'puppeteer-core';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
const LAND = path.resolve(import.meta.dirname, '../..');
const APP = process.env.APP_URL || 'http://localhost:8084';
const L = process.argv[2] === 'en' ? 'en' : 'uk';
const OUT = path.join(LAND, 'assets/app-ui', L);
const FPS = 60, HOLD = 6200, LANDED = 1300, SEARCH = 2600; // мс
const EN = {
  'Здоров’я під контролем': 'Health under control',
  'Фіксуйте вагу, самопочуття та важливі зміни, щоб завжди мати повну картину здоров’я улюбленця.': 'Log weight, wellbeing and important changes to always have the full picture of your pet’s health.',
  'Турбота без пропусків': 'Care without missed doses',
  'Отримуйте своєчасні нагадування про ліки та процедури, щоб нічого важливого не залишилося поза увагою.': 'Get timely reminders about medication and procedures, so nothing important slips by.',
  'Вся історія здоров’я\nпід рукою': 'The whole health history\nat hand',
  'Зберігайте медичну історію улюбленця в одному місці та легко діліться нею з ветеринаром.': 'Keep your pet’s medical history in one place and share it easily with your vet.',
  'Далі': 'Next', 'Почати': 'Start',
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'onb-'));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 402, height: 874, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
await page.evaluateOnNewDocument((dict) => {
  // Керований годинник: до __freeze() усе йде як завжди, після — час рухає лише __tick(ms)
  const D = Date, perf = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window);
  let manual = false, now = 0, base = 0, id = 1e6, rafs = new Map(), timers = new Map();
  const P = () => (manual ? now : perf());
  performance.now = P;
  class F extends D { constructor(...a) { a.length ? super(...a) : super(F.now()); } static now() { return manual ? base + now : D.now(); } }
  window.Date = F;
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // погляди й кліпання однакові в кожному записі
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
const run = async (ms) => { for (let t = 0; t < ms; t += 1000 / FPS) await page.evaluate((d) => window.__tick(d), 1000 / FPS); };
let n = 0; const file = (i) => path.join(tmp, String(i).padStart(5, '0') + '.png');
const rec = async (ms) => {
  for (let i = 0; i < Math.round((ms * FPS) / 1000); i++) {
    await page.evaluate((d) => window.__tick(d), 1000 / FPS);
    const png = Buffer.from(await page.screenshot({ optimizeForSpeed: true, clip: { x: 0, y: 0, width: 402, height: 874 }, captureBeyondViewport: false }));
    if (png.readUInt32BE(16) !== 804 || png.readUInt32BE(20) !== 1748) throw new Error(`кадр ${n}: ${png.readUInt32BE(16)}×${png.readUInt32BE(20)} замість 804×1748`);
    fs.writeFileSync(file(n++), png);
  }
};
// Прогін без запису: 1 → 2 → 3 → 1, далі рахуємо кадри
await go(2); await run(1500); await go(3); await run(1500);
if (L === 'en') console.log('кирилиця:', await page.evaluate(() => /[а-яіїєґ]/i.test(document.body.innerText)));
await go(1); await run(LANDED);
await rec(HOLD); await go(2); await rec(HOLD); await go(3); await rec(HOLD); await go(1); await rec(LANDED + SEARCH);
await browser.close();

// Шов: кадр a на початку і кадр b після повного кола, які найменше відрізняються (разом із сусіднім кадром, щоб збігся й напрямок руху)
const SW = 100, SH = 217;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-framerate', String(FPS), '-i', path.join(tmp, '%05d.png'), '-vf', `scale=${SW}:${SH}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
const S = SW * SH, fr = (i) => raw.subarray(i * S, (i + 1) * S);
const diff = (x, y) => { const p = fr(x), q = fr(y); let s = 0; for (let i = 0; i < S; i++) { const d = p[i] - q[i]; s += d * d; } return s; };
const second = Math.round((3 * HOLD + LANDED) * FPS / 1000), range = Math.round(1400 * FPS / 1000);
let best = { d: Infinity };
for (let a = 1; a < range; a++) for (let b = second; b < n - 1; b++) { const d = diff(a, b); if (d < best.d) { const e = d + diff(a + 1, b + 1); if (e < best.d) best = { a, b, d: e }; } }
const len = best.b - best.a;
console.log(L, 'шов', best, 'тривалість', (len / FPS).toFixed(2), 'с');
fs.mkdirSync(OUT, { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-start_number', String(best.a), '-i', path.join(tmp, '%05d.png'), '-frames:v', String(len),
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '21', '-an', '-movflags', '+faststart', path.join(OUT, 'onboarding.mp4')]);
execFileSync('cwebp', ['-quiet', '-q', '84', '-o', path.join(OUT, 'onboarding.webp'), file(best.a)]);
if (process.env.KEEP) console.log(tmp); else fs.rmSync(tmp, { recursive: true });
