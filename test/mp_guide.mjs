// Online: the guide — host's mode picker, the kitchen flyover (everyone), chapter goals, 還原清單, 角色卡, 用得着 chips, ability marks; impostor safeguards.
import { chromium, devices } from 'playwright';
import fs from 'fs'; import path from 'path';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const PHONE = process.env.DEV === 'phone';
const ctx = await browser.newContext(PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent } : { viewport: { width: 1280, height: 720 } });
await ctx.route('**/*', async route => {
  const u = route.request().url();
  if (u.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/')) { const f = path.join(root, 'node_modules/three', u.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/', '')); return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(f) }); }
  if (u.includes('fonts.googleapis') || u.includes('fonts.gstatic')) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
  return route.continue();
});
await ctx.addInitScript(process.env.INIT || 'window.__NR=true;window.__NOBRIEF=true;');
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
log('mode picker A / B', [await ev(A, () => [document.getElementById('mpMode').hidden, document.getElementById('mpModeTxt').textContent]), await ev(B, () => document.getElementById('mpMode').hidden)]);
await ev(A, () => { window.__HOWTO = 1; });
await A.evaluate(() => document.getElementById('mpStart').click());
await until(A, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'portal', 90000); await until(B, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'portal', 90000);
await A.bringToFront();
log('howto online', [await until(A, () => document.getElementById('howto') && document.getElementById('howto').classList.contains('on'), 8000), await ev(A, () => [document.querySelector('#howto h3') && [...document.querySelectorAll('#howto h3')].map(h => h.textContent).join('|'), document.querySelector('#howto .hx').textContent]), await ev(B, () => !!(document.getElementById('howto') && document.getElementById('howto').classList.contains('on')))]);
await A.evaluate(() => { window.__NR = false; }); await wait(1200); await A.screenshot({ path: root + '/test/howto_online.png', timeout: 150000 }); await A.evaluate(() => { window.__NR = true; });
await wait(500); await ev(A, () => document.querySelector('#howto .hgo').click());
log('role card after', await until(A, () => document.getElementById('rcard').classList.contains('on'), 6000));
await ev(A, () => window.__bn.proSkip()); await ev(B, () => window.__bn.proSkip());
log('both kitchen', [await until(A, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'kitchen', 90000), await until(B, () => window.__bn.state === 'play' && window.__bn.LEVEL === 'kitchen', 90000)]);
await wait(1500); await ev(B, () => { document.getElementById('resume').click(); }); await wait(800);

const tp = (p, x, y, z) => ev(p, ([x, y, z]) => { const L = window.__bn.leader; L.pos.set(x, y, z); L.vel.set(0, 0, 0); L.climbing = false; L.mantle = null; }, [x, y, z]);
await wait(2500);
log('header after skip', await ev(A, () => [document.querySelector('#quest .qh span').textContent, document.getElementById('chapG').textContent]));
// the flyover, as when the team comes up through the mouse hole (host plays it for everyone)
await A.bringToFront();
await ev(A, () => { const b = window.__bn; b.PRO.skipped = false; b.guideKitchenFilm(); });
const raw = async (p, name, ms) => { await p.evaluate(() => { window.__NR = false; }); await wait(ms); await p.screenshot({ path: root + '/test/' + name + '.png', timeout: 150000 }); await p.evaluate(() => { window.__NR = true; }); };
log('film on A / B', [await ev(A, () => window.__bn.state), await until(B, () => window.__bn.state === 'cine', 5000)]);
await raw(A, 'guide_film1', 3500);
await raw(A, 'guide_film2', 5200);
await raw(A, 'guide_film3', 4500);
await until(A, () => window.__bn.state !== 'cine', 60000); await ev(A, () => { window.__NR = false; }); await wait(1500); await ev(A, () => { window.__NR = true; });
log('after film', [await ev(A, () => [window.__bn.state, document.getElementById('chapA').textContent, document.getElementById('chapG').textContent]), await until(B, () => /目標/.test(document.getElementById('chapG').textContent), 20000)]);
await raw(A, 'guide_banner', 300);
// the list, the role card, "用得着"
await ev(A, () => { window.__bn.journeyCard(true); }); await raw(A, 'guide_journey', 900); await ev(A, () => document.getElementById('jcard').classList.remove('on'));
await ev(A, () => window.__bn.roleCard(window.__bn.leader)); await raw(A, 'guide_role', 900); await ev(A, () => document.getElementById('rcard').classList.remove('on'));
await ev(A, () => window.__bn.setQuest(1)); await wait(600);
log('need chips', await ev(A, () => [document.getElementById('qneed').hidden, document.getElementById('qneed').textContent]));
log('ability marks', await ev(A, () => { const b = window.__bn; return [b.leader.id, b.abSpotsFind(b.leader).map(s => [s.g, Math.round(s.d)])]; }));
await raw(A, 'guide_need', 1200);
// a new chapter: banner + goal on everyone's screen
await ev(A, () => window.__bn.setQuest(8)); await wait(1500);
log('chapter 2', [await ev(A, () => [document.getElementById('chapA').textContent, document.getElementById('chapB').textContent, document.getElementById('chapG').textContent]), await until(B, () => document.getElementById('chapA').textContent === '第二章', 8000), await ev(B, () => [document.querySelector('#quest .qh span').textContent, window.__bn.state, window.__bn.quest])]);
await B.bringToFront(); log('chapter 2 B', [await until(B, () => document.getElementById('chapA').textContent === '第二章', 15000), await ev(B, () => [document.querySelector('#quest .qh span').textContent, window.__bn.state, window.__bn.quest])]); await A.bringToFront();
// impostor safeguards (host): 純合作 deals nobody; the mercy rule; stolen Prototypes come back
await ev(A, () => { window.__IMPN = 1; window.__bn.NET.impOn = false; window.__bn.impDeal(); }); log('純合作', await ev(A, () => window.__bn.IMP.host));
await ev(A, () => { window.__bn.NET.impOn = true; window.__bn.impDeal(); }); await wait(500); log('內鬼局', await ev(A, () => window.__bn.IMP.host));
await ev(A, () => { const b = window.__bn; b.PROTO = 0; b.IMP.stash[b.IMP.host[0]] = b.party.map(C => C.id); b.impEnd('imp'); }); await wait(300);
log('returned', await ev(A, () => window.__bn.PROTO));
await ev(A, () => { const b = window.__bn; b.impDeal(); b.impEnd('imp'); }); await wait(300);
log('mercy', await ev(A, () => [window.__bn.IMP.pauseCp, window.__bn.cp]));
await ev(A, () => { window.__bn.impDeal(); }); log('paused deal', await ev(A, () => window.__bn.IMP.host));
log('errors', logs.filter(l => /PAGEERROR/.test(l)).slice(0, 6));
await browser.close();
