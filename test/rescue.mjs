// Alone: one Prototype each (used up, picked up, back at a new chapter) and the traps round every place toys are put.
import { chromium } from 'playwright'; import fs from 'fs';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); page.setDefaultTimeout(90000); const logs = []; page.on('pageerror', e => logs.push(e.message + '\n' + e.stack));
await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:') || u.startsWith('blob:') || u.startsWith('data:')) return r.continue(); if (u.includes('three@0.170.0/')) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(root + '/node_modules/three/' + u.split('three@0.170.0/')[1]) }); return r.fulfill({ contentType: 'text/css', body: '' }); });
await page.addInitScript('window.__NR=true;window.__NOBRIEF=true;window.__NODET=true;');
await page.goto('file://' + root + '/index.html#dev'); await page.waitForFunction(() => !document.getElementById('start').hidden || document.getElementById('err').textContent);
await page.evaluate(async () => { const b = window.__bn; b.applyQ('med'); b.startChapter2(); for (let i = 0; i < 100 && b.state !== 'play'; i++) await new Promise(r => setTimeout(r, 100)); });
let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x === undefined ? '' : JSON.stringify(x)); };
await page.evaluate(() => { window.H = { b: window.__bn, place(C, p, x, y, z) { C.frozen = true; C.toyAt = 'box'; C.toyPlace = p; C.pos.set(x, y, z); b0().toyLook(C, true); }, free() { b0().toyUnfreezeAll(); } }; window.b0 = () => window.__bn; window.go = (n) => { document.getElementById('pause').hidden = true; b0().step(n, 1 / 30); }; });
const P = await page.evaluate(() => { const b = b0(), r = {}; const [d, s, m] = [b.chars.dad, b.chars.sq, b.chars.bear]; r.start = b.party.map(c => c.pv).join('');
  H.place(s, '玩具箱', 250, 3, 120); d.pos.set(250, .1, 84); m.pos.set(-200, 0, 100); b.chars.cham.pos.set(-200, 0, 100); if (m.disp) m.disp.copy(m.pos); if (b.chars.cham.disp) b.chars.cham.disp.copy(m.pos); b.useProto(); r.used = [d.pv, s.frozen, s.pv];
  H.place(s, '玩具箱', 250, 3, 120); d.pos.set(250, .1, 84); r.none = b.protoTry(d); r.stillToy = s.frozen; m.pos.set(240, .1, 80); b.protoTry(d); r.mate = [d.pv, m.pv, s.frozen];
  const i = b.VIALS.findIndex(v => !v.got && !v.cold); b.netGet('vial', i); r.pick = [d.pv, m.pv, b.VIALS[i].got]; const j = b.VIALS.findIndex(v => !v.got && !v.cold); m.pos.set(-250, 0, 100); s.pos.copy(m.pos); b.netGet('vial', j); r.full = [d.pv, b.VIALS[j].got];
  b.protoChapter(1); r.chapter = b.party.map(c => c.pv).join(''); d.pv = 0; b.protoChapter(1); r.again = d.pv; d.pv = 1; return r; });
ok('everyone starts with one', /^1+$/.test(P.start), P.start); ok('using it takes mine, frees them', P.used[0] === 0 && !P.used[1] && P.used[2] === 1, P.used); ok('none left: no rescue', P.none && P.stillToy, P.none); ok('teammate beside me uses theirs', P.mate[1] === 0 && !P.mate[2], P.mate); ok('found one', P.pick[0] === 1 && P.pick[2], P.pick); ok('never two', P.full[0] === 1 && !P.full[1], P.full); ok('new chapter refills', /^1+$/.test(P.chapter), P.chapter); ok('once per chapter', P.again === 0);
const T = await page.evaluate(() => b0().RT.list.map(t => [t.place, t.k, Math.round(t.x), Math.round(t.y), Math.round(t.z), t.zone])); console.log(T.map(t => t.join(' ')).join('\n'));
ok('traps at all 7 places', new Set(T.map(t => t[0])).size === 7);
const spots = { '玩具箱': [250, 3, 120], '證物箱': [1376, -15, 268], '狗屋': [2300, -15, 412], '書枱': [2704, 58, 186], '回收桶': [2717, -12, 754], '狗玩具桶': [1470, -3, 2436], '失物認領箱': [2298, -15, 4368] };
const zones = { '玩具箱': 'kitchen', '證物箱': 'garage', '狗屋': 'yard', '書枱': 'yard', '回收桶': 'road', '狗玩具桶': 'park', '失物認領箱': 'school' };
for (const [pl, at] of Object.entries(spots)) {
  const R = await page.evaluate(([pl, at, z]) => { const b = b0(), d = b.chars.dad, s = b.chars.sq; H.free(); if (b.LEVEL !== z) b.enterZone(z, true); d.pos.set(at[0], at[1] + 300, at[2]); const out = [];
    H.place(s, pl, ...at); for (const q of b.party) if (q !== d && q !== s) { q.pos.set(at[0] + 900, at[1], at[2]); }
    for (const t of b.RT.list.filter(q => q.place === pl)) { b.RT.warn[pl] = 1; b.RT.tip[t.k] = 1; d.rtGlue = null; d.rtOff = 0; d.climbing = false; d.crouch = false; d.vel.set(0, 0, 0); d.pos.set(at[0], at[1] + 300, at[2]); for (let i = 0; i < 20; i++) { d.pos.y = at[1] + 300; d.vel.set(0, 0, 0); H.place(s, pl, ...at); go(1); }
      const bx = t.k === 'beam' ? [Math.sin(t.ang) * 14, Math.cos(t.ang) * 14] : [0, 0]; const vis = t.g.visible;
      const tryIt = (crouch, dy) => { t.cd = 0; t.fall = 0; d.rtGlue = null; d.rtOff = -9; d.crouch = crouch; d.pos.set(t.x + (t.k === 'beam' ? Math.sin(t.ang) * 14 : t.k === 'cans' ? 0 : 0), t.y + dy, t.z + (t.k === 'beam' ? Math.cos(t.ang) * 14 : t.k === 'cans' ? -9 : 0)); d.vel.set(0, 0, t.k === 'cans' ? 10 : 0); b.rtTick(0); return t.cd > 0 || !!d.rtGlue; };
      const safe = t.k === 'duck' || t.k === 'bone' || t.k === 'cans' ? tryIt(true, .05) : t.k === 'glue' ? tryIt(false, 3) : tryIt(false, 4); const hit = tryIt(false, .05); const toy = d.frozen; let free = null; if (d.rtGlue) { let n = 0; while (d.rtGlue && n < 400) { b.rtTick(1 / 30); n++; } free = +(n / 30).toFixed(1); }
      out.push([t.k, vis, hit, !safe, !toy, free]); }
    H.free(); for (let i = 0; i < 20; i++) { d.pos.y = at[1] + 300; d.vel.set(0, 0, 0); go(1); } out.gone = b.RT.list.filter(q => q.place === pl).every(q => !q.g.visible); return [out, out.gone]; }, [pl, at, zones[pl]]);
  ok(pl, R[0].length && R[0].every(q => q[1] && q[2] && q[3] && q[4]) && R[1], R);
}
ok('page errors', !logs.length, logs.slice(0, 4)); await browser.close(); process.exit(bad ? 1 : 0);
