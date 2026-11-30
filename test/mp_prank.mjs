// Online: 惡搞 — shove another player, hit one with a thrown pea, shout (the host's Mom hears it), shove a computer teammate from either side.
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
// A shoves B
const away = () => ev(A, () => { for (const C of window.__bn.party) if (!window.__bn.NET.slots[C.id]) { C.pos.set(-60, 0.6, -120); C.queue = []; } });
await tp(B, 100, 0.6, 5); await tp(A, 100, 0.6, 0, 0); await away(); await wait(1200); await tp(A, 100, 0.6, 0, 0); await away(); await wait(300);
log('A sees B in front', await ev(A, () => { const t = window.__bn.prankTarget(window.__bn.leader); return t && t.id; }));
await ev(A, () => window.__bn.prankShove(window.__bn.leader)); await wait(400);
log('B shoved', [await ev(B, () => [+(window.__bn.leader.tumble || 0).toFixed(2), document.getElementById('toast').textContent])]);
await wait(1500);
// B throws a pea at A
await tp(A, 100, 0.6, 40); await tp(B, 100, 0.6, 0, 0); await wait(1200); await tp(A, 100, 0.6, 40);
await ev(B, id => { const b = window.__bn, A = b.chars[id], L = b.leader; b.prankLaunch(new b.THREE.Vector3(L.pos.x, L.pos.y + 4, L.pos.z + 2), new b.THREE.Vector3(A.pos.x, A.pos.y + 2, A.pos.z), .45, 0, 'tst1', L.id, true); }, aId);
await B.bringToFront(); log('A hit', await until(A, () => window.__bn.leader.tumble > 0, 12000), await ev(A, () => document.getElementById('toast').textContent));
await wait(1500);
// B shouts: A sees the bubble; A's Mom (the host's) hears it
const km0 = await ev(A, () => window.__bn.KM.mode);
await ev(B, () => { window.__bn.PRK.cd.yell = 0; window.__bn.prankYell(window.__bn.leader); }); await wait(800);
log('shout', [await ev(A, id => window.__bn.PRK.yb[id] && window.__bn.PRK.yb[id].x, bId), km0, await ev(A, () => [window.__bn.KM.mode, +window.__bn.HB.sus.toFixed(2)])]);
// a computer teammate shoved by the client (the host owns it)
const ai = await ev(A, () => window.__bn.party.find(c => !window.__bn.NET.slots[c.id]).id);
await ev(A, id => { const C = window.__bn.chars[id]; C.pos.set(160, 0.6, 85); C.queue = []; }, ai); await tp(B, 160, 0.6, 80, 0); await wait(1200);
await ev(A, id => { const C = window.__bn.chars[id]; C.pos.set(160, 0.6, 85); C.queue = []; }, ai); await tp(B, 160, 0.6, 80, 0); await wait(600);
log('B sees the AI in front', await ev(B, () => { const t = window.__bn.prankTarget(window.__bn.leader); return t && t.id; }), ai);
await ev(B, () => window.__bn.prankShove(window.__bn.leader)); await wait(300);
log('AI stumbles on host', await ev(A, id => [!!window.__bn.chars[id].kb, window.__bn.chars[id].state], ai));
log('errors', logs.filter(l => /PAGEERROR/.test(l)).slice(0, 6));
await browser.close();
