// Online: the washer, slinky, train and soap between two players (e62_mayhem2).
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



const front = async p => { await p.bringToFront(); await wait(150); await p.evaluate(() => { const e = document.getElementById('pause'); if (e && !e.hidden) document.getElementById('resume').click(); }); };
const away = () => ev(A, () => { for (const C of window.__bn.party) if (!window.__bn.NET.slots[C.id]) { C.pos.set(-60, 0.6, -120); C.queue = []; } });
await away();
log('ids', [aId, bId]);
log('built both', [await ev(A, () => { const M = window.__bn.MH2; return [!!M.wash.armed, !!M.slk, !!M.train, M.soaps.length, window.__bn.HX.id.washer.i, window.__bn.HX.id.train.i]; }), await ev(B, () => { const M = window.__bn.MH2; return [!!M.wash.armed, !!M.slk, !!M.train, M.soaps.length, window.__bn.HX.id.washer.i, window.__bn.HX.id.train.i]; })]);
// 1. B climbs into the washer drum; A (host) presses start
await front(B);
await ev(B, () => { const L = window.__bn.leader; L.pos.set(522, 27.6, -439); L.vel.set(0, 0, 0); });
await wait(600);
await front(A);
await ev(A, aid => { const b = window.__bn; b.hxSet(b.HX.id.washer, true, aid); }, aId);
await front(B);
log('B washer runs', await until(B, () => window.__bn.MH2.wash.st === 'run', 6000));
log('B trapped', await until(B, () => !!window.__bn.leader.mhWash, 6000));
let washed = false; for (let i = 0; i < 60 && !washed; i++) { await ev(A, () => window.__bn.step(12)); washed = await ev(B, () => window.__bn.leader.frozen); await wait(250); }
log('B washed', washed);
await front(A);
for (let i = 0; i < 10; i++) await ev(A, () => window.__bn.step(10));
log('A feed', await until(A, bid => window.__bn.MH.deaths.some(d => d.id === bid && d.why === 'wash'), 8000, bId), await ev(A, () => window.__bn.MH.deaths.map(d => [d.name, d.why, d.by])));
log('A clock', await ev(A, () => window.__bn.MH2.wash.lcd.last));
// revive B for the next ones
await ev(B, () => { const b = window.__bn, L = b.leader; b.toyRevive(L, false, L); });
await wait(1200);
// 2. B bumps the slinky on the landing: the host starts it; both see it walk
await front(B);
await ev(B, () => { const L = window.__bn.leader; L.pos.set(784, 300.2, -482); L.vel.set(20, 0, 0); L.spd = 3; });
log('A slinky goes', await until(A, () => ['wob', 'walk'].includes(window.__bn.MH2.slk.mode), 6000));
log('B slinky goes', await until(B, () => ['wob', 'walk'].includes(window.__bn.MH2.slk.mode), 6000));
await ev(B, () => { const L = window.__bn.leader; L.pos.set(640, 300.3, 150); L.vel.set(0, 0, 0); });
log('slk by', await ev(A, () => window.__bn.MH2.slk.by));
// 3. the train: same place on both; B switches it off
await wait(1500);
log('train a', [await ev(A, () => +window.__bn.MH2.train.a.toFixed(2)), await ev(B, () => +window.__bn.MH2.train.a.toFixed(2))]);
await front(B);
await ev(B, () => { const b = window.__bn, o = b.HX.id.train, L = b.leader; L.pos.set(o.p.x - 6, 300.3, o.p.z); b.hxRequest(o, L); });
log('A train off', await until(A, () => !window.__bn.MH2.train.on, 6000));
log('B train off', await until(B, () => !window.__bn.MH2.train.on, 6000));
// 4. B steps on the floor soap: A sees it kicked
await ev(B, () => { const b = window.__bn, S = b.MH2.soaps[1], L = b.leader; L.pos.set(S.p.x - 1.5, 0, S.p.z); L.vel.set(30, 0, 0); L.grounded = true; });
log('B slipped', await until(B, () => window.__bn.MH2.soaps[1].out, 5000));
await front(A);
log('A soap out', await until(A, () => window.__bn.MH2.soaps[1].out, 5000));
// 5. the host throws a paper plane (school): the other side flies the same one
await front(A); await ev(A, () => window.__bn.mh3PlaneThrow([1900, 80, 5400], [2100, 48.5, 5400], 2));
log('B plane flies', await until(B, () => window.__bn.MH3.planes.some(p => p.on && Math.abs(p.a.x - 1900) < .5), 5000));
console.log('errors', logs.filter(l => /error/i.test(l)).slice(0, 6));
await browser.close();
