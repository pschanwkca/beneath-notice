// Online: 內鬼 part 2 — grab (hold Z) and drag; glass jars: lock up the impostor (crew wins, awards), lock up an innocent (30 s, lids jam), let them out; the impostor's three jobs.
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

const tp = (p, x, y, z, yaw) => ev(p, ([x, y, z, yaw]) => { const L = window.__bn.leader; L.pos.set(x, y, z); L.vel.set(0, 0, 0); L.climbing = false; L.mantle = null; if (yaw !== undefined) L.yaw = yaw; }, [x, y, z, yaw]);
await wait(4500);
const st = p => ev(p, () => { const I = window.__bn.IMP; return { n: I.n, me: I.me, host: I.host, round: I.round }; });
let sA = await st(A); const pick = async () => { sA = await st(A); return sA.me ? [A, B] : [B, A]; };
let [I, Cr] = await pick(); log('impostor is', sA.me ? 'A (host)' : 'B (client)');
for (const p of [A, B]) await ev(p, () => document.getElementById('impCard').classList.remove('on'));
log('jars', await ev(A, () => window.__bn.JAR.list.map(J => [J.name, J.pos.toArray().map(Math.round), J.g.visible])));
const jar = await ev(A, () => { const J = window.__bn.JAR.list[0]; return [J.mouth.x, J.mouth.y, J.mouth.z, J.yaw]; });
const iId = await ev(I, () => window.__bn.leader.id), cId = await ev(Cr, () => window.__bn.leader.id);
const away = () => ev(A, () => { for (const C of window.__bn.party) if (!window.__bn.NET.slots[C.id]) { C.pos.set(-60, 0.6, -120); C.queue = []; } });
// the crew grabs the impostor at the jar's mouth
const yaw = jar[3] + Math.PI / 2;   // (facing along the jar, towards its mouth's outside: doesn't matter much)
await tp(Cr, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6, 0); await tp(I, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6 + 5); await away(); await wait(1200);
await tp(Cr, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6, 0); await tp(I, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6 + 5); await away(); await wait(600); await away();
log('Cr sees', await ev(Cr, () => { const t = window.__bn.swingTarget(window.__bn.leader); return t && t.id; }));
await ev(Cr, () => { const b = window.__bn; b.swingGrab(b.leader, b.swingTarget(b.leader)); }); await wait(800);
log('grabbed', [await ev(I, () => window.__bn.leader.grabBy), await ev(Cr, () => [!!window.__bn.PRK.grab, document.getElementById('hint').textContent])]);
await Cr.bringToFront(); await wait(300); await shot(Cr, 'jar_grab');
await ev(Cr, () => { const b = window.__bn; b.jarInput(b.leader); }); await wait(1800);
log('jailed', [await ev(I, () => [window.__bn.leader.jail, document.getElementById('hint').textContent]), await ev(Cr, () => document.getElementById('toast').textContent)]);
await I.bringToFront(); await wait(400); await ev(I, () => { const r = document.getElementById('resume'); if (r && r.offsetParent) r.click(); document.getElementById('impCard').classList.remove('on'); }); await wait(500); await shot(I, 'jar_in');
log('end card', await until(Cr, () => /隊員贏咗/.test(document.getElementById('impCard').textContent), 8000), await ev(Cr, () => [(document.querySelector('#impCard .k') || {}).textContent, [...document.querySelectorAll('#impCard .aw span')].map(e => e.textContent)]));
await Cr.bringToFront(); await wait(400); await ev(Cr, () => { const r = document.getElementById('resume'); if (r && r.offsetParent) r.click(); }); await wait(500); await shot(Cr, 'jar_end');
await A.bringToFront();
log('dealt again', await until(A, () => window.__bn.IMP.round >= 2, 40000), await ev(I, () => window.__bn.leader.jail));
await wait(4500); for (const p of [A, B]) await ev(p, () => document.getElementById('impCard').classList.remove('on'));
[I, Cr] = await pick(); log('round 2 impostor', sA.me ? 'A (host)' : 'B (client)');
// the impostor locks up an innocent: 冤枉, the lids jam; then lets them out
await Cr.bringToFront(); await tp(I, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6, 0); await tp(Cr, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6 + 5); await away(); await wait(1500); await tp(I, jar[0] + Math.cos(jar[3]) * 6, jar[1] + .6, jar[2] - Math.sin(jar[3]) * 6, 0);
log('I sees', [await until(I, () => !!window.__bn.swingTarget(window.__bn.leader), 8000), await ev(I, () => { const b = window.__bn, L = b.leader; const t = b.swingTarget(L); return [t && t.id, L.id, [L.pos.x, L.pos.y, L.pos.z].map(Math.round), +L.yaw.toFixed(2), b.party.map(c => [c.id, [c.pos.x, c.pos.y, c.pos.z].map(Math.round), !!c.grabBy, !!c.jail, c.root.visible, !!c.frozen])]; })]);
await ev(I, () => { const b = window.__bn; b.swingGrab(b.leader, b.swingTarget(b.leader)); }); await wait(900);
log('I holds', await ev(I, () => { const b = window.__bn, L = b.leader; return [b.PRK.grab && b.PRK.grab.id, L.climbing, L.tumble, L.state, b.state]; }));
await ev(I, () => { const b = window.__bn; b.jarInput(b.leader); }); await wait(1500);
log('wrong', [await ev(Cr, () => [!!window.__bn.leader.jail, document.getElementById('hint').textContent]), await ev(A, () => +(window.__bn.JAR.cd - window.__bn.T).toFixed(0))]);
await ev(I, () => { const b = window.__bn; b.jarInput(b.leader); }); await wait(1500);
log('let out', await ev(Cr, () => [window.__bn.leader.jail, window.__bn.leader.pos.toArray().map(Math.round)]));
// the impostor's jobs (counted on the host)
await ev(A, () => { const b = window.__bn, h = b.IMP.host[0], crew = Object.keys(b.NET.slots).find(id => id !== h); b.impNote('steal', h); b.impNote('steal', h); for (let i = 0; i < 2; i++) b.impNote('sw', h, crew); b.impNote('toy', null, crew); window.__dbgJ = [h, crew, JSON.stringify(b.IMP.task), JSON.stringify(b.NET.slots), b.IMP.host]; });
log('host task', await ev(A, () => window.__dbgJ));
await I.bringToFront(); await wait(500); await ev(I, () => { const r = document.getElementById('resume'); if (r && r.offsetParent) r.click(); }); await wait(1200);
log('jobs', await ev(I, () => [window.__bn.IMP.tp, document.querySelector('#imph .tk').textContent])); await shot(I, 'jar_jobs');
await ev(A, () => { const b = window.__bn, h = b.IMP.host[0], crew = Object.keys(b.NET.slots).find(id => id !== h); b.impNote('toy', null, crew); });
log('jobs done', await until(Cr, () => /內鬼贏咗/.test(document.getElementById('impCard').textContent), 8000), await ev(Cr, () => [(document.querySelector('#impCard .k') || {}).textContent, [...document.querySelectorAll('#impCard .aw span')].map(e => e.textContent)]));
log('errors', logs.filter(l => /PAGEERROR/.test(l)).slice(0, 6));
await browser.close();
