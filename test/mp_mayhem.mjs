// Online: 意外 — hazards, sweets and the death feed between two players (e61_mayhem).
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

const tp = (p, x, y, z, yaw) => ev(p, ([x, y, z, yaw]) => { const L = window.__bn.leader; L.pos.set(x, y, z); L.vel.set(0, 0, 0); L.climbing = false; L.mantle = null; if (yaw !== undefined) L.yaw = yaw; }, [x, y, z, yaw]);
const aId = await ev(A, () => window.__bn.leader.id), bId = await ev(B, () => window.__bn.leader.id);


const away = () => ev(A, () => { for (const C of window.__bn.party) if (!window.__bn.NET.slots[C.id]) { C.pos.set(-60, 0.6, -120); C.queue = []; } });
await away();
log('seeds', [await ev(A, () => window.__bn.MH.seed), await until(B, s => window.__bn.MH.seed === s, 8000, await ev(A, () => window.__bn.MH.seed))]);
// 1. B walks onto a mousetrap
await B.bringToFront();
await ev(B, () => { const b = window.__bn, T0 = b.MH.traps[0], L = b.leader; L.pos.set(T0.px, T0.y, T0.pz); L.vel.set(0, 0, 0); });
log('B trapped', await until(B, () => window.__bn.leader.frozen || window.__bn.MH.deaths.length > 0, 8000));
await A.bringToFront();
log('A sees B toy', await until(A, bid => window.__bn.chars[bid].frozen, 8000, bId));
log('A feed', await ev(A, () => window.__bn.MH.deaths.map(d => [d.name, d.why])));
log('A trap sprung', await ev(A, () => !window.__bn.MH.traps[0].armed));
const front = async p => { await p.bringToFront(); await wait(150); await p.evaluate(() => { const e = document.getElementById('pause'); if (e && !e.hidden) document.getElementById('resume').click(); }); };
// 2. A eats a sweet: B sees it gone
const ci = await ev(A, () => { const b = window.__bn, M = b.MH, i = M.candy.findIndex(c => !c.got && c.y < 1 && M.cmap[c.col] !== 'pop'); const c = M.candy[i], L = b.leader; L.pos.set(c.x, c.y, c.z); L.vel.set(0, 0, 0); return [i, M.cmap[c.col]]; });
log('A ate', [ci, await until(A, i => window.__bn.MH.candy[i].got, 5000, ci[0])]);
await front(B);
log('B sees it gone', await until(B, i => window.__bn.MH.candy[i].got, 6000, ci[0]));
// 3. the toaster: A stands on it, B hears it tick
await front(A);
await ev(A, () => { const b = window.__bn, r = b.MH.toastR, L = b.leader; L.pos.set((r.c.x0 + r.c.x1) / 2, r.c.y1 + .5, (r.c.z0 + r.c.z1) / 2); L.vel.set(0, 0, 0); });
log('A toaster ticking', await until(A, () => window.__bn.MH.toastT > 0, 6000));
await front(B);
log('B toaster ticking', await until(B, () => window.__bn.MH.toastT > 0 || window.__bn.MH.toastCd > 0, 6000));
await front(A);
log('A flew + died', await until(A, () => window.__bn.leader.frozen, 12000));
log('B feed', await ev(B, () => window.__bn.MH.deaths.map(d => [d.name, d.why])));
console.log('errors', logs.filter(l => /error/i.test(l)).slice(0, 6));
await browser.close();
