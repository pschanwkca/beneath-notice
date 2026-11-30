// Ten players in one room; an eleventh is turned away (BroadcastChannel transport, lobby only).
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

// Ten players in one room, each their own character; an eleventh is turned away.
// (eleven whole games don't fit in this machine: the host and the 11th are real, the other nine are light stand-ins
//  that speak the same local protocol — join, say hi, pick a character)
const logs = [];
const H = await ctx.newPage(), X = await ctx.newPage(), F = await ctx.newPage();
for (const [n, p] of [['H', H], ['X', X]]) p.on('pageerror', e => logs.push(n + ' PAGEERROR ' + e.message));
const url = 'file://' + root + '/index.html?net=local#dev';
for (const p of [H, X]) { await p.goto(url); await p.waitForFunction(() => !document.getElementById('start').hidden || document.getElementById('err').textContent.length > 0, null, { timeout: 300000 }); await p.evaluate(() => { window.__NR = true; window.__NODET = true; }); }
await F.goto('file://' + root + '/test/blank.html');
const ev = (p, f, a) => p.evaluate(f, a); const wait = ms => new Promise(r => setTimeout(r, ms));
const log = (k, v) => console.log(k.padEnd(14), JSON.stringify(v));
const until = async (p, f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await wait(200); } return false; };
const name = (p, n) => p.evaluate(n => { document.getElementById('goMP').click(); const e = document.getElementById('mpName'); e.value = n; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, n);
await name(H, 'Jason'); await ev(H, () => document.getElementById('mpCreate').click()); await until(H, () => !!window.__bn.NET.me);
const code = await ev(H, () => document.getElementById('mpRoomCode').textContent); log('room', code);
const ids = await ev(H, () => window.__bn.IDS.slice()); log('characters', ids);
await ev(H, id => window.__bn.mpPick(id), ids[0]);
// nine stand-ins join, one at a time, and each picks the next character
await ev(F, ([code, ids]) => {
  window.got = {}; window.peers = [];
  for (let i = 1; i <= 9; i++) {
    const me = 'F' + i, ch = new BroadcastChannel('bn-' + code), known = new Set(); let host = null;
    ch.onmessage = e => { const m = e.data; if (m.f === me) return; if (!known.has(m.f)) { known.add(m.f); if (m.hi) ch.postMessage({ f: me, hi: 1 }); }
      if (m.d !== undefined && (!m.to || m.to === me)) { (window.got[me] = window.got[me] || []).push(m.d.t); if (m.d.t === 'lobby' && !host) { host = m.d.host; ch.postMessage({ f: me, to: host, d: { t: 'pick', id: ids[i] } }); } } };
    setTimeout(() => { ch.postMessage({ f: me, hi: 1 }); setTimeout(() => ch.postMessage({ f: me, to: null, d: { t: 'hi', tok: 'tok' + i, n: 'P' + (i + 1) } }), 150); }, i * 400);
    window.peers.push(ch);
  }
}, [code, ids]);
await wait(6000);
log('host slots', await ev(H, () => Object.entries(window.__bn.NET.slots).filter(([k, v]) => v).map(([k]) => k)));
log('count', await ev(H, () => document.getElementById('mpCount').textContent));
// the eleventh: a real game, joining by the code
await name(X, 'Eleven'); await ev(X, v => { document.getElementById('mpCode').value = v; document.getElementById('mpJoin').click(); }, code);
log('11th turned away', await until(X, () => window.__bn.NET.full, 15000), await ev(X, () => document.getElementById('mpStatus').textContent));
await wait(1500);
log('host after', [await ev(H, () => document.getElementById('mpCount').textContent), await ev(H, () => window.__bn.NET.order.length)]);
log('start', await ev(H, () => [document.getElementById('mpStart').disabled, document.getElementById('mpStart').textContent]));
await ev(H, () => { window.__NR = false; }); await wait(6000); await H.screenshot({ path: root + '/test/mp10_lobby.png' });
log('errors', logs.slice(0, 6));
await browser.close();
