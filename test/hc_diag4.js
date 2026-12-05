(async () => {
  const b = window.__bn, r = b.renderer, S = b.scene, C = b.camera, THREE = b.THREE;
  window.__NODET = true; document.getElementById('chaps').hidden = true;
  const ch = window.__HCCH;
  if (ch === 'living') await b.startChapter2(); else if (ch === 'roof') await b.startRoof(); else await b.startChapter(ch);
  for (let i = 0; i < 240 && b.state !== 'play'; i++) await new Promise(res => setTimeout(res, 250));
  b.step(30); for (let i = 0; i < 4; i++) b.cullTick();
  await new Promise(res => { window.__NR = false; requestAnimationFrame(() => requestAnimationFrame(() => { window.__NR = true; res(); })); });
  C.updateMatrixWorld();
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)), sph = new THREE.Sphere();
  const reg = {}, add = (k, n) => reg[k] = (reg[k] || 0) + n; const top = {};
  S.traverse(o => { if (!o.isMesh) return; let v = true, p = o; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } if (!v || !o.layers.test(C.layers)) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (o.frustumCulled && !fr.intersectsSphere(sph)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material]; let n = 0; for (const m of mats) n += (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass) ? 2 : 1; if (g.groups && g.groups.length > 1 && Array.isArray(o.material)) n = g.groups.length;
    const c = sph.center; let z = o; while (z.parent && z.parent !== S) z = z.parent; const zn = z.name || z.type;
    const k = zn === 'zone-kitchen' ? (c.y > 300 ? 'house-up' : c.y < -5 ? 'house-below' : 'house-down') : zn; add(k, n);
    // what kinds of things, in the house downstairs: group by nearest named ancestor
    if (k === 'house-down') { let a = o, nm = ''; while (a && a !== z) { if (a.name) { nm = a.name; break; } a = a.parent; } nm = nm || (o.material && o.material.name) || g.type; top[nm] = (top[nm] || 0) + n; }
  });
  const tt = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 20);
  return { ch, reg, top: tt };
})()
