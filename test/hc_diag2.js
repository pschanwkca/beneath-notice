(async () => {
  const b = window.__bn, r = b.renderer, S = b.scene, C = b.camera, THREE = b.THREE;
  window.__NODET = true; document.getElementById('chaps').hidden = true;
  const ch = window.__HCCH;
  if (ch === 'living') await b.startChapter2(); else if (ch === 'roof') await b.startRoof(); else await b.startChapter(ch);
  for (let i = 0; i < 240 && b.state !== 'play'; i++) await new Promise(res => setTimeout(res, 250));
  b.step(30); C.updateMatrixWorld();
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
  const H = r.domElement.height, k = H / (2 * Math.tan(C.fov * Math.PI / 360)), sph = new THREE.Sphere();
  const bins = { '<1': 0, '<2': 0, '<4': 0, '<8': 0, '<16': 0, '>=16': 0 }; let n = 0; const zones = {}; const heavy = [];
  S.traverse(o => { if (!o.isMesh || o.frustumCulled === false && !o.isInstancedMesh) { if (o.isMesh) { bins['>=16']++; n++; } return; } let v = true, p = o; while (p) { if (!p.visible) { v = false; break; } p = p.parent; } if (!v) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (!fr.intersectsSphere(sph)) return; n++;
    const d = Math.max(1, sph.center.distanceTo(C.position) - sph.radius), px = 2 * sph.radius / d * k;
    const key = px < 1 ? '<1' : px < 2 ? '<2' : px < 4 ? '<4' : px < 8 ? '<8' : px < 16 ? '<16' : '>=16'; bins[key]++;
    let z = o; while (z.parent && z.parent !== S) z = z.parent; zones[z.name || z.type] = (zones[z.name || z.type] || 0) + 1;
    const t = (g.index ? g.index.count : g.attributes.position.count) / 3; if (t > 20000) heavy.push([Math.round(t), g.type, g.parameters ? [g.parameters.widthSegments, g.parameters.heightSegments, +(g.parameters.radius || 0).toFixed(1)] : null, sph.center.toArray().map(v => Math.round(v)), o.material.type, !!o.material.userData.fur || !!(o.material.defines && o.material.defines.FUR)]); });
  heavy.sort((a, b) => b[0] - a[0]);
  return { ch, n, bins, zones, cam: C.position.toArray().map(v => Math.round(v)), heavyN: heavy.length, heavy: heavy.slice(0, 12) };
})()
