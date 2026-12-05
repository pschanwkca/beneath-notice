// health check: per-chapter cost (logic ms/frame, draw calls, triangles, GPU memory). Usage: evalFile with window.__HCCH set.
(async () => {
  const b = window.__bn, r = b.renderer, ch = window.__HCCH;
  window.__NODET = true; document.getElementById('chaps').hidden = true;
  const t0 = performance.now();
  if (ch === 'basement') await b.startGame(0); else if (ch === 'wall') await b.startGame(1); else if (ch === 'living') await b.startChapter2(); else if (ch === 'roof') await b.startRoof(); else await b.startChapter(ch);
  for (let i = 0; i < 240 && b.state !== 'play'; i++) { await new Promise(r => setTimeout(r, 250)); }
  const load = Math.round(performance.now() - t0);
  b.step(30);
  const t1 = performance.now(); b.step(120); const logic = +((performance.now() - t1) / 120).toFixed(2);
  const frame = async () => new Promise(res => { window.__NR = false; requestAnimationFrame(() => requestAnimationFrame(() => { window.__NR = true; res(); })); });
  await frame();
  r.info.autoReset = false; r.info.reset();
  const t2 = performance.now(); await new Promise(res => { window.__NR = false; requestAnimationFrame(() => { window.__NR = true; res(); }); }); const one = performance.now() - t2;
  const calls = r.info.render.calls, tris = r.info.render.triangles; r.info.autoReset = true;
  // render cost alone: time a few direct renders of the scene
  const t3 = performance.now(); for (let i = 0; i < 4; i++) r.render(b.scene, b.camera); r.getContext().finish(); const rend = +((performance.now() - t3) / 4).toFixed(1);
  let meshes = 0, vis = 0; b.scene.traverse(o => { if (o.isMesh) { meshes++; let v = true, p = o; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } if (v) vis++; } });
  const L = b.leader;
  return { ch, state: b.state, level: b.LEVEL, load, logic, calls, tris, rendMs: rend, geo: r.info.memory.geometries, tex: r.info.memory.textures, progs: (r.info.programs || []).length, meshes, vis, pr: +r.getPixelRatio().toFixed(2), size: [r.domElement.width, r.domElement.height], heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, at: L ? L.pos.toArray().map(v => Math.round(v)) : null };
})()
