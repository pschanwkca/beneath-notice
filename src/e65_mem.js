// =====================================================================
//  Memory.  Browsers close a tab that holds too much (phones, and laptops whose graphics share the
//  system memory, sooner than most).  Two big costs, kept down here:
//   1) every drawn texture lived twice: the canvas it was painted on, and its copy on the GPU.  Once
//      the GPU has it and nothing has painted it again for a while, the texture lets go of the
//      canvas.  Code that still paints on its canvas keeps it alive, and gets it back the moment it
//      asks for an update (WeakRef), so screens, clocks and labels carry on as before.
//   2) the render size is held to a pixel budget (qDpr, used by applyQ and onResize), so a large or
//      very sharp screen can't balloon the post-processing buffers.
//  If the GPU drops the page anyway, say so and reload rather than leave a frozen picture.
// =====================================================================
const MEM = { q: [], freed: 0, freedMB: 0, gone: 0, goneMB: 0, back: 0, stub: 0, live: new WeakSet(), on: !window.__KEEPCANVAS };
const MEM_STUB = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; })();
const MEM_FIN = typeof FinalizationRegistry !== 'undefined' ? new FinalizationRegistry(b => { MEM.gone++; MEM.goneMB += b / 1048576; }) : null;
(() => {
  if (typeof WeakRef === 'undefined') { MEM.on = false; return; }
  // a fresh paint on a released texture: take the canvas back first (it is alive if anyone paints on it)
  const SP = THREE.Source.prototype, sd = Object.getOwnPropertyDescriptor(SP, 'needsUpdate');
  Object.defineProperty(SP, 'needsUpdate', { configurable: true, set(v) {
    if (v === true && this.__wr) { const c = this.__wr.deref(); this.__wr = null; if (c) { this.data = c; MEM.back++; } else { this.data = MEM_STUB; MEM.stub++; return; } }
    sd.set.call(this, v);
  } });
  // three needs the picture again (a new GL texture for changed settings, or a lost context): same
  const TP = THREE.Texture.prototype, td = Object.getOwnPropertyDescriptor(TP, 'image');
  Object.defineProperty(TP, 'image', { configurable: true, get() { const s = this.source; if (s.__wr) { const c = s.__wr.deref(); s.__wr = null; s.data = c || MEM_STUB; if (c) MEM.back++; else MEM.stub++; } return s.data; }, set: td.set });
  // (three sets onUpdate on each new texture, so the hook sits behind an accessor: its own callback still runs)
  Object.defineProperty(TP, 'onUpdate', { configurable: true, get() { return this.__memUpd || (this.__memUpd = t => { memQueue(t); if (this.__onUpd) this.__onUpd(t); }); }, set(v) { this.__onUpd = v; } });
})();
function memQueue(t) {
  if (!MEM.on) return; const s = t.source, d = s && s.data;
  if (!d || !(d instanceof HTMLCanvasElement) || d === MEM_STUB || d.width * d.height < 256 * 128) return;
  if (s.__seen) { MEM.live.add(s); return; }   // painted again after its first upload: a live one, leave it
  s.__seen = true; MEM.q.push({ t, s, at: performance.now(), v: s.version });
}
// sources shared by more than one texture are left alone (another of them may still need the picture)
function memShared() { const n = new Map(); scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k in m) { const v = m[k]; if (v && v.isTexture && v.source) { const S = n.get(v.source) || new Set(); S.add(v); n.set(v.source, S); } } }); return n; }
function memTick() {
  if (!MEM.on || !MEM.q.length) return; const now = performance.now(); let shared = null;
  for (let i = MEM.q.length - 1; i >= 0; i--) {
    const J = MEM.q[i]; if (now - J.at < 12000) continue; MEM.q.splice(i, 1);
    const s = J.s, d = s.data; if (MEM.live.has(s) || s.version !== J.v || !(d instanceof HTMLCanvasElement) || d === MEM_STUB) continue;
    shared = shared || memShared(); const S = shared.get(s); if (S && S.size > 1) continue;
    const b = d.width * d.height * 4; if (MEM_FIN) MEM_FIN.register(d, b);
    s.__wr = new WeakRef(d); s.data = { width: d.width, height: d.height };
    MEM.freed++; MEM.freedMB += b / 1048576;
  }
}
setInterval(memTick, 3000);
// the render budget: about this many pixels drawn per frame, whatever the screen
function qDpr(q) {
  const [w, h] = viewSize(), px = w * h;
  const cap = q === 'high' ? Math.min(devicePixelRatio, 1.5) : q === 'med' ? Math.min(devicePixelRatio, 1.1) : (TOUCH ? Math.min(devicePixelRatio, 1.25) * DYN.k : .85);
  const budget = (q === 'high' ? 2.4 : q === 'med' ? 1.7 : 1.1) * 1e6;
  return Math.max(.6, Math.min(cap, Math.sqrt(budget / px)));
}
// the GPU gave up on the page (out of memory): tell the player and start again cleanly
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); if (window.__NORELOAD) return;
  const m = document.createElement('div'); m.className = 'memlost'; m.textContent = '顯示記憶體不足，正在重新載入……';
  m.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#06080b;color:#f4f0e8;font:600 16px/1.5 "Noto Sans TC",system-ui,sans-serif;z-index:999';
  document.body.appendChild(m); setTimeout(() => location.reload(), 1800);
});
// little memory to spare: phones and iPads (an iPad with a keyboard says it's a Mac), and machines that
// report 4 GB or less.  They start on 中 (e_game boot) and get no drawn texture over 1024 on the GPU
const LOWMEM = (navigator.deviceMemory && navigator.deviceMemory <= 4) || /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (TOUCH || LOWMEM) renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, 1024);
