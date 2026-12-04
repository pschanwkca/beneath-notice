// Online: 捉人迴旋揈 — A grabs B, spins them round (B watches A), lets go: B flies on B's own game.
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
await tp(B, 100, 0.6, 5); await tp(A, 100, 0.6, 0, 0); await away(); await wait(1200); await tp(B, 100, 0.6, 5); await tp(A, 100, 0.6, 0, 0); await away(); await wait(300);
await A.bringToFront();
log('A sees B', await ev(A, () => { const t = window.__bn.swingTarget(window.__bn.leader); return t && t.id; }));
await ev(A, () => { window.__bn.keys.KeyZ = true; }); await wait(300);
log('grabbed', [await ev(A, () => window.__bn.PRK.grab && window.__bn.PRK.grab.id), await until(B, () => !!window.__bn.leader.grabBy, 5000)]);
const seq = [['KeyW'], ['KeyW', 'KeyD'], ['KeyD'], ['KeyD', 'KeyS'], ['KeyS'], ['KeyS', 'KeyA'], ['KeyA'], ['KeyA', 'KeyW']];
for (let c = 0; c < 5; c++) for (const k of seq) { await ev(A, k => { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__bn.keys[q] = k.includes(q); }, k); await wait(55); }
await ev(A, () => { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__bn.keys[q] = false; });
log('A spin', await ev(A, () => [+window.__bn.PRK.grab.w.toFixed(2), window.__bn.leader.state]));
log('A sees B', await ev(A, bid => { const b = window.__bn, V = b.chars[bid], L = b.leader; return { heldBy: V.heldBy, tilt: +(V.swTilt || 0).toFixed(2), lift: +(V.pos.y - L.pos.y).toFixed(1), r: +Math.hypot(V.pos.x - L.pos.x, V.pos.z - L.pos.z).toFixed(1), state: V.state }; }, 'bear'));
await ev(A, () => { for (const id of ['rcard', 'jcard', 'howto', 'chap']) { const e = document.getElementById(id); if (e) e.classList.remove('on'); } }); await shot(A, 'mpsw_grabber_spin');
await B.bringToFront(); await wait(600);
log('B view', await ev(B, aid => { const b = window.__bn, L = b.leader, Ac = b.chars[aid]; const want = Math.atan2(L.pos.x - Ac.pos.x, L.pos.z - Ac.pos.z); let d = want - b.cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return { grabBy: L.grabBy, lift: +(L.pos.y - Ac.pos.y).toFixed(1), tilt: +(L.swTilt || 0).toFixed(2), camOff: +d.toFixed(2), AswW: +(Ac.swW || 0).toFixed(1), Astate: Ac.state }; }, 'dad'));
await shot(B, 'mpsw_victim');
await A.bringToFront(); await wait(200);
await ev(A, () => { const b = window.__bn; for (let c = 0; c < 1; c++); });
for (const k of seq) { await ev(A, k => { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__bn.keys[q] = k.includes(q); }, k); await wait(55); }
await ev(A, () => { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__bn.keys[q] = false; });
await shot(A, 'mpsw_grabber');
const b0 = await ev(B, () => [window.__bn.leader.pos.x, window.__bn.leader.pos.z]);
log('release at w', await ev(A, () => { const w = window.__bn.PRK.grab ? +window.__bn.PRK.grab.w.toFixed(2) : null; window.__bn.keys.KeyZ = false; return w; }));
await B.bringToFront();
log('B flew', [await until(B, () => !!window.__bn.leader.fling, 4000), await until(B, () => !window.__bn.leader.fling, 8000), await ev(B, b0 => { const L = window.__bn.leader; return [+Math.hypot(L.pos.x - b0[0], L.pos.z - b0[1]).toFixed(1), L.grabBy, document.getElementById('toast').textContent]; }, b0)]);
log('A free', await ev(A, () => [window.__bn.PRK.grab, window.__bn.leader.grabbing, window.__bn.leader.swingLock]));
// a computer teammate, swung by the client (the host owns it)
const ai = await ev(A, () => window.__bn.party.find(c => !window.__bn.NET.slots[c.id]).id);
await tp(B, 140, 0.6, 0, 0); await ev(A, ([id]) => { const C = window.__bn.chars[id]; C.pos.set(140, 0.6, 5); C.queue = []; }, [ai]); await wait(900); await tp(B, 140, 0.6, 0, 0); await ev(A, ([id]) => { const C = window.__bn.chars[id]; C.pos.set(140, 0.6, 5); C.queue = []; }, [ai]); await wait(400);
await B.bringToFront(); for (let k = 0; k < 3; k++) { await tp(B, 140, 0.6, 0, 0); await ev(A, ([id]) => { const C = window.__bn.chars[id]; C.pos.set(140, 0.6, 5); C.queue = []; }, [ai]); if (await until(B, () => !!window.__bn.swingTarget(window.__bn.leader), 2500)) break; }
log('B sees AI', await ev(B, () => { const t = window.__bn.swingTarget(window.__bn.leader); return t && t.id; }));
await ev(B, () => { window.__bn.keys.KeyZ = true; }); await wait(300);
for (let c = 0; c < 3; c++) for (const k of seq) { await ev(B, k => { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__bn.keys[q] = k.includes(q); }, k); await wait(55); }
await ev(B, () => { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) window.__bn.keys[q] = false; });
const a0 = await ev(A, id => [window.__bn.chars[id].pos.x, window.__bn.chars[id].pos.z], ai);
log('B spin AI', await ev(B, () => [window.__bn.PRK.grab && +window.__bn.PRK.grab.w.toFixed(1)]));
await ev(B, () => { window.__bn.keys.KeyZ = false; }); await A.bringToFront(); await wait(2500);
log('AI flew (host)', await ev(A, ([id, a0]) => { const C = window.__bn.chars[id]; return [+Math.hypot(C.pos.x - a0[0], C.pos.z - a0[1]).toFixed(1), C.grabBy]; }, [ai, a0]));
log('errors', logs.filter(l => /PAGEERROR|error/i.test(l) && !/WebGL|GPU stall|favicon/i.test(l)).slice(0, 8));
await browser.close();
