(async () => {
  const b = window.__bn, r = b.renderer, S = b.scene, cam = b.camera;
  window.__NODET = true; document.getElementById('chaps').hidden = true;
  const ch = window.__HCCH;
  if (ch === 'living') await b.startChapter2(); else if (ch === 'roof') await b.startRoof(); else await b.startChapter(ch);
  for (let i = 0; i < 240 && b.state !== 'play'; i++) await new Promise(res => setTimeout(res, 250));
  b.step(30);
  const meas = () => { r.info.autoReset = false; r.info.reset(); r.render(S, cam); const o = { calls: r.info.render.calls, tris: Math.round(r.info.render.triangles / 1000) + 'k' }; r.info.autoReset = true; return o; };
  const sm = r.shadowMap; const full = (sm.needsUpdate = true, meas());
  sm.autoUpdate = false; sm.needsUpdate = false; const main = meas(); sm.autoUpdate = true;
  // shadow-casting lights that are on
  const lights = []; S.traverse(o => { if (o.isLight && o.castShadow) { let v = true, p = o; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } lights.push([o.type, o.name || '', +o.intensity.toFixed(1), v, o.shadow.autoUpdate, o.shadow.mapSize.x]); } });
  // casters
  let casters = 0, tiny = 0, tinyTris = 0, castTris = 0; const sph = new b.THREE.Sphere(); const big = {};
  S.traverse(o => { if (!o.isMesh || !o.castShadow) return; let v = true, p = o; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } if (!v) return; casters++; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); castTris += t; if (sph.radius < 3) { tiny++; tinyTris += t; } });
  // top triangle meshes among visible
  const top = []; S.traverse(o => { if (!o.isMesh) return; let v = true, p = o; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } if (!v) return; const g = o.geometry; const t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); top.push([Math.round(t), o.name || (o.parent && o.parent.name) || o.geometry.type, o.castShadow ? 'C' : '', o.material && o.material.type]); });
  top.sort((a, b) => b[0] - a[0]);
  return { ch, full, main, lights, casters, tiny, tinyTrisK: Math.round(tinyTris / 1000), castTrisK: Math.round(castTris / 1000), top: top.slice(0, 18) };
})()
