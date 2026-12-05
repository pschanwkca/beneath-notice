(async () => {
  const b = window.__bn, r = b.renderer, S = b.scene, cam = b.camera;
  window.__NODET = true; document.getElementById('chaps').hidden = true;
  const ch = window.__HCCH;
  if (ch === 'living') await b.startChapter2(); else if (ch === 'roof') await b.startRoof(); else await b.startChapter(ch);
  for (let i = 0; i < 240 && b.state !== 'play'; i++) await new Promise(res => setTimeout(res, 250));
  b.step(30);
  if (window.__HCPOS) { const L = b.leader; L.pos.set(...window.__HCPOS); b.step(20); }
  const frame = () => new Promise(res => { window.__NR = false; requestAnimationFrame(() => requestAnimationFrame(() => { window.__NR = true; res(); })); });
  const meas = () => { const sm = r.shadowMap; r.info.autoReset = false; r.info.reset(); sm.needsUpdate = true; r.render(S, cam); const full = r.info.render.calls; r.info.reset(); sm.autoUpdate = false; r.render(S, cam); const main = r.info.render.calls; sm.autoUpdate = true; r.info.autoReset = true;
    r.info.autoReset = false; r.info.reset(); const t0 = performance.now(); return new Promise(res => { window.__NR = false; requestAnimationFrame(() => { window.__NR = true; const fr = r.info.render.calls; r.info.autoReset = true; res({ full, main, frame: fr }); }); }); };
  window.__NOCULL = true; await frame(); b.cullTick(); await frame(); const off = await meas();
  window.__NOCULL = false; for (let i = 0; i < 4; i++) b.cullTick(); await frame(); await frame(); const on = await meas();
  return { ch, cam: cam.position.toArray().map(v => Math.round(v)), off, on, hidden: b.CULL.hidden, list: b.CULL.list.length };
})()
