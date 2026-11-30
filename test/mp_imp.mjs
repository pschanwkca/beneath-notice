// Online: 內鬼 — the host deals a secret impostor; role cards; Q sabotage (noise / steal a Prototype); the crew all toys → impostors win, roles shown, dealt again.
import { chromium, devices } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const PHONE = process.env.DEV === 'phone';
const ctx = await browser.newContext(PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent } : { viewport: { width: 1280, height: 720 } });
await ctx.route('**/*', async route => {
  const u = route.request().url();
  if (u.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/')) { const f = path.join(root, 'node_modules/three', u.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/', '')); return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(f) }); }
  if (u.includes('fonts.googleapis') || u.includes('fonts.gstatic')) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
  return route.continue();
});
await ctx.addInitScript(process.env.INIT || 'window.__NR=true;');
const logs = []; const pages = {};
for (const n of ['A', 'B']) { const p = await ctx.newPage(); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(n + ' ' + m.type() + ': ' + m.text()); }); p.on('pageerror', e => logs.push(n + ' PAGEERROR: ' + e.message + '\n' + e.stack)); pages[n] = p; }
const { A, B } = pages; const url = 'file://' + root + '/index.html?net=local#dev';
for (const p of [A, B]) { await p.goto(url); await p.waitForFunction(() => !document.getElementById('start').hidden || document.getElementById('err').textContent.length > 0, null, { timeout: 300000 }); await p.evaluate(() => { window.__NR = true; }); }
console.log('loaded');
for (const p of [A, B]) await p.evaluate(() => { window.__NR = true; window.__NODET = true; window.__IMPN = 1; window.__bn.applyQ('low'); });
const ev = (p, f, a) => p.evaluate(f, a); const wait = ms => new Promise(r => setTimeout(r, ms));
const log = (k, v) => console.log(k.padEnd(14), JSON.stringify(v));
const until = async (p, f, ms = 20000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, arg)) return true; await wait(150); } return false; };
const shot = async (p, name) => { await p.evaluate(() => { window.__NR = false; }); await wait(2500); await p.screenshot({ path: root + '/test/' + name + '.png', timeout: 150000 }); await p.evaluate(() => { window.__NR = true; }); };


// lobby
await A.evaluate(() => document.getElementById('goMP').click()); await A.evaluate(() => { const e = document.getElementById('mpName'); e.value = 'Jason'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await A.evaluate(() => document.getElementById('mpCreate').click());
await until(A, () => !!window.__bn.NET.me);
const code = await ev(A, () => document.getElementById('mpRoomCode').textContent); log('room', code);
await B.evaluate(() => document.getElementById('goMP').click()); await B.evaluate(() => { const e = document.getElementById('mpName'); e.value = 'Kiki'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await B.evaluate(v => { document.getElementById('mpCode').value = v; }, code); await B.evaluate(() => document.getElementById('mpJoin').click());
log('B found host', await until(B, () => !!window.__bn.NET.hostId));
await ev(A, () => window.__bn.mpPick('dad')); await wait(300); await ev(B, () => window.__bn.mpPick('bear'));
await until(A, () => window.__bn.NET.slots.bear && window.__bn.NET.slots.dad);
await A.evaluate(() => document.getElementById('mpStart').click());
await until(A, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'portal', 90000); await until(B, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'portal', 90000);
await ev(A, () => window.__bn.proSkip()); await ev(B, () => window.__bn.proSkip());
log('both kitchen', [await until(A, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'kitchen', 90000), await until(B, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'kitchen', 90000)]);
await wait(1500); await ev(B, () => { document.getElementById('resume').click(); }); await wait(800);

const tp = (p, x, y, z) => ev(p, ([x, y, z]) => { const L = window.__bn.leader; L.pos.set(x, y, z); L.vel.set(0, 0, 0); L.climbing = false; L.mantle = null; }, [x, y, z]);
await wait(4500);
const st = p => ev(p, () => { const I = window.__bn.IMP; return { n: I.n, me: I.me, ids: I.ids, host: I.host, round: I.round, card: document.getElementById('impCard').className, h2: (document.querySelector('#impCard h2') || {}).textContent }; });
const sA = await st(A), sB = await st(B); log('A', sA); log('B', sB);
const [I, Cr] = sA.me ? [A, B] : [B, A]; log('impostor is', sA.me ? 'A (host)' : 'B (client)');
await I.bringToFront(); await wait(300); await shot(I, 'imp_card'); await Cr.bringToFront(); await wait(300); await shot(Cr, 'imp_crew');
await ev(A, () => window.__bn.impCard && document.getElementById('impCard').classList.remove('on')); await ev(B, () => document.getElementById('impCard').classList.remove('on'));
// noise, away from the crew
await tp(I, 100, 0.5, 0); await tp(Cr, -200, 0.5, 100); await wait(1000);
await ev(I, () => { window.__bn.IMP.cd = 0; window.__bn.impPress(); }); await wait(1500);
log('noise', [await ev(I, () => [window.__bn.IMP.charge, document.getElementById('toast').textContent]), await ev(A, () => window.__bn.KM && window.__bn.KM.mode)]);
await I.bringToFront(); await wait(500); await shot(I, 'imp_hud');
// steal, next to a teammate
await ev(A, () => { window.__bn.PROTO = 1; }); await tp(I, -195, 0.5, 104); await wait(1500);
log('hud before steal', await ev(I, () => document.getElementById('imph').textContent));
await ev(I, () => { window.__bn.IMP.cd = 0; window.__bn.impPress(); }); await wait(1500);
log('steal', [await ev(A, () => window.__bn.PROTO), await ev(I, () => document.getElementById('toast').textContent)]);
log('crew told', await until(Cr, () => /少咗一支/.test(document.getElementById('toast').textContent), 9000));
// the crew all toys: impostors win
await ev(Cr, () => window.__bn.toyFreeze('mom')); await wait(2500);
log('end card A / B', [await ev(A, () => [document.getElementById('impCard').className, (document.querySelector('#impCard h2') || {}).textContent, (document.querySelector('#impCard p b') || {}).textContent]), await ev(B, () => [document.getElementById('impCard').className, (document.querySelector('#impCard h2') || {}).textContent])]);
await Cr.bringToFront(); await wait(300); await shot(Cr, 'imp_end');
await A.bringToFront();
log('dealt again', await until(A, () => window.__bn.IMP.round >= 2, 40000), await ev(A, () => [window.__bn.state, window.__bn.IMP.host]));
log('errors', logs.filter(l => /PAGEERROR/.test(l)).slice(0, 6));
await browser.close();
