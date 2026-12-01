import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const shots = process.argv[2] || 'basic';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: +(process.env.W||960), height: +(process.env.H||540) }, ...(process.env.MOB ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text()));
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message + '\n' + e.stack));
await page.route('**/*', async route => {
  const u = route.request().url();
  if (u.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/')) {
    const rel = u.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/', '');
    const f = path.join(root, 'node_modules/three', rel);
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(f) });
  }
  if (u.includes('fonts.googleapis') || u.includes('fonts.gstatic')) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
  if (u.startsWith('file://') || u.startsWith('http://localhost')) return route.continue();
  return route.continue();
});
if (process.env.INIT) await page.addInitScript(process.env.INIT);
page.on('crash', () => { console.log('PAGE CRASHED'); console.log(logs.slice(-30).join('\n')); });
await page.goto('file://' + root + '/index.html'); page.setDefaultTimeout(180000);
await page.waitForFunction(() => document.getElementById('start') && !document.getElementById('start').hidden, null, { timeout: 240000 });
await page.waitForTimeout(1200);
await page.evaluate(() => document.getElementById('go').click());
const t0 = Date.now(); let on = false;
while (Date.now() - t0 < 200000) {
  on = await page.evaluate(() => { const h = document.getElementById('howto'); return !!(h && h.classList.contains('on')); });
  if (on) break;
  await page.evaluate(() => { const k = document.querySelector('.cskip'); if (k && getComputedStyle(k).opacity !== '0') k.click(); });
  await page.waitForTimeout(1500);
}
console.log('howto shown (no dev):', on, ((Date.now() - t0) / 1000).toFixed(1) + 's');
if (on) { await page.evaluate(() => { window.__NR = false; }); await page.waitForTimeout(1500); await page.screenshot({ path: root + '/test/howto_prod.png', timeout: 150000 }); await page.keyboard.press('Space'); await page.waitForTimeout(800); console.log('closed:', await page.evaluate(() => !document.getElementById('howto').classList.contains('on'))); }
console.log(logs.filter(l => /PAGEERROR|error/i.test(l)).slice(0, 8).join('\n'));
await browser.close();
