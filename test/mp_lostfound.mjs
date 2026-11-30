// Online: a teammate who's a toy out in the school grounds is carried by the guard to the lost-and-found box in his booth; everyone sees him go; a Prototype inside the booth brings them back.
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
for (const p of [A, B]) await p.evaluate(() => { window.__NR = true; window.__NODET = true; window.__bn.applyQ('low'); });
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
for (const p of [A, B]) await ev(p, () => { window.__NODET = true; window.__bn.SC.films = { recess: 1, essay: 1, end: 1 }; });
await ev(A, () => { const b = window.__bn; b.PK.chipOn = b.PK.charged = b.PK.chipGot = true; b.setQuest(b.MPQ_PARK + 4); });
await tp(A, 2060, -20, 3745); await tp(B, 2066, -20, 3748);
log('school', await until(A, () => window.__bn.quest === window.__bn.MPQ_SCHOOL, 10000));
await tp(A, 2060, -19, 4200); await tp(B, 2070, -19, 4205); await wait(1500);
await tp(A, 2600, -19, 4500); await tp(B, 1300, -19, 4800); await wait(2500);
const bId = await ev(B, () => window.__bn.leader.id);
await ev(B, () => window.__bn.toyFreeze('skid0'));
log('B toy', [await until(A, id => window.__bn.chars[id].frozen, 8000, bId), await ev(A, () => window.__bn.TAKE.job && window.__bn.TAKE.job.who)]);
await A.bringToFront();
log('guard out (A / B)', [await until(A, () => !!window.__bn.SC.grd.f, 8000), await until(B, () => window.__bn.SC.grd.mode === 'fetch', 8000)]);
await wait(5000);
log('guard pos A / B', [await ev(A, () => window.__bn.SC.grd.H.pos.toArray().map(Math.round)), await ev(B, () => window.__bn.SC.grd.H.pos.toArray().map(Math.round))]);
log('B in the box', [await until(B, id => window.__bn.chars[id].toyAt === 'box', 60000, bId), await ev(B, id => window.__bn.chars[id].toyPlace, bId), await ev(A, id => window.__bn.chars[id].pos.toArray().map(Math.round), bId)]);
await shot(B, 'mplf_b');
log('guard back (A / B)', [await until(A, () => !window.__bn.SC.grd.f, 20000), await until(B, () => window.__bn.SC.grd.mode !== 'fetch', 8000), await ev(B, () => window.__bn.SC.grd.H.pos.toArray().map(Math.round))]);
await tp(A, 2342, -19, 4368); await wait(800); await ev(A, () => { window.__bn.PROTO = 1; window.__bn.useProto(); }); await wait(1000);
log('through the wall: no', [await ev(B, () => window.__bn.leader.frozen), await ev(A, () => window.__bn.PROTO)]);
await tp(A, 2300, -18.8, 4394); await wait(1200); await ev(A, () => window.__bn.useProto()); await wait(2000);
log('inside the booth: back', [await until(B, () => !window.__bn.leader.frozen, 8000), await ev(A, () => window.__bn.PROTO)]);
log('errors', logs.filter(l => /PAGEERROR/.test(l)).slice(0, 6));
await browser.close();
