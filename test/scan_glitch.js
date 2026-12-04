// Scans every zone for: (1) coplanar overlapping faces from different meshes/materials (z-fighting),
// (2) badly stretched or very blurry textures. Returns a compact report.
(() => {
  const b = window.__bn, T = b.THREE, ZL = b.ZL;
  const only = window.__SCANZ || null;
  const zf = [], st = [];
  const v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3();
  const desc = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; let p = o, path = []; while (p && path.length < 3) { if (p.name) path.push(p.name); p = p.parent; }
    return (path.join('<') || '-') + '|' + (m && m.color ? m.color.getHexString() : '?') + (m && m.map ? '+map' : '') + (m && m.type ? '|' + m.type.replace('Mesh', '').replace('Material', '') : ''); };
  for (const Z of ZL) {
    if (only && !only.includes(Z.id)) continue;
    Z.lv.updateMatrixWorld(true);
    const buckets = new Map(); let mid = 0;
    Z.lv.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      let vis = true, p = o; while (p && p !== Z.lv) { if (p.visible === false) { vis = false; break; } p = p.parent; } if (!vis) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.every(m => !m || m.transparent || m.polygonOffset || m.depthWrite === false || m.colorWrite === false || m.visible === false)) return;
      const g = o.geometry, pos = g.attributes.position; if (!pos) return; const idx = g.index; const nTri = idx ? idx.count / 3 : pos.count / 3; if (nTri > 20000) return;
      const id = ++mid, uv = g.attributes.uv, groups = g.groups && g.groups.length ? g.groups : null;
      const M = o.matrixWorld;
      for (let t = 0; t < nTri; t++) {
        const a = idx ? idx.getX(t * 3) : t * 3, bb = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        let mat = mats[0]; if (groups) { const gi = groups.find(G => t * 3 >= G.start && t * 3 < G.start + G.count); if (gi) mat = mats[gi.materialIndex]; }
        if (!mat || mat.transparent || mat.polygonOffset || mat.depthWrite === false || mat.visible === false) continue;
        v0.fromBufferAttribute(pos, a).applyMatrix4(M); v1.fromBufferAttribute(pos, bb).applyMatrix4(M); v2.fromBufferAttribute(pos, c).applyMatrix4(M);
        const e1 = v1.clone().sub(v0), e2 = v2.clone().sub(v0), n = e1.clone().cross(e2), area = n.length() / 2; if (area < 1) continue; n.normalize();
        // (1) axis-aligned faces into plane buckets
        const ax = Math.abs(n.x) > .999 ? 0 : Math.abs(n.y) > .999 ? 1 : Math.abs(n.z) > .999 ? 2 : -1;
        if (ax >= 0) { const sg = Math.sign([n.x, n.y, n.z][ax]), d = [v0.x, v0.y, v0.z][ax], u = (ax + 1) % 3, w = (ax + 2) % 3;
          const P = [v0, v1, v2].map(v => [[v.x, v.y, v.z][u], [v.x, v.y, v.z][w]]);
          const key = ax + ':' + Math.round(d / .3); if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key).push({ id, o, mat, sg, d, P, ds: mat.side === T.DoubleSide, area }); }
        // (2) texture stretch: texels per world unit along the two principal directions
        if (uv && mat.map && mat.map.image && mat.map.image.width) {
          const im = mat.map.image, rp = mat.map.repeat, ua = [uv.getX(a) * rp.x * im.width, uv.getY(a) * rp.y * im.height], ub = [uv.getX(bb) * rp.x * im.width, uv.getY(bb) * rp.y * im.height], uc = [uv.getX(c) * rp.x * im.width, uv.getY(c) * rp.y * im.height];
          const du1 = [ub[0] - ua[0], ub[1] - ua[1]], du2 = [uc[0] - ua[0], uc[1] - ua[1]];
          // world-space basis on the triangle's plane
          const X = e1.clone().normalize(), Y = n.clone().cross(X); const w1 = [e1.dot(X), e1.dot(Y)], w2 = [e2.dot(X), e2.dot(Y)];
          // J maps world 2D -> texel 2D: J * [w1 w2] = [du1 du2]
          const det = w1[0] * w2[1] - w2[0] * w1[1]; if (Math.abs(det) < 1e-6) continue;
          const iw = [[w2[1] / det, -w2[0] / det], [-w1[1] / det, w1[0] / det]];
          const J = [[du1[0] * iw[0][0] + du2[0] * iw[1][0], du1[0] * iw[0][1] + du2[0] * iw[1][1]], [du1[1] * iw[0][0] + du2[1] * iw[1][0], du1[1] * iw[0][1] + du2[1] * iw[1][1]]];
          const A = J[0][0] ** 2 + J[1][0] ** 2, B = J[0][0] * J[0][1] + J[1][0] * J[1][1], C = J[0][1] ** 2 + J[1][1] ** 2, tr = A + C, dd = Math.sqrt(Math.max(0, (A - C) ** 2 / 4 + B * B));
          const s1 = Math.sqrt(Math.max(0, tr / 2 + dd)), s2 = Math.sqrt(Math.max(0, tr / 2 - dd));
          if (s2 < 1e-6) { st.push({ z: Z.id, k: 'degenerate', area, at: v0.toArray().map(Math.round), m: desc(o) }); continue; }
          const an = s1 / s2; if (an > 3.5 && area > 150) st.push({ z: Z.id, k: 'stretch', an: +an.toFixed(1), tpu: +s2.toFixed(2), area: Math.round(area), at: v0.toArray().map(Math.round), m: desc(o) });
        }
      }
    });
    // (1) pairs in the same or neighbouring plane buckets, different meshes, same facing (or double-sided), overlapping
    const keys = [...buckets.keys()];
    const inTri = (p, P) => { const s = (a, b2, c2) => (a[0] - c2[0]) * (b2[1] - c2[1]) - (b2[0] - c2[0]) * (a[1] - c2[1]); const d1 = s(p, P[0], P[1]), d2 = s(p, P[1], P[2]), d3 = s(p, P[2], P[0]); const neg = d1 < 0 || d2 < 0 || d3 < 0, pos2 = d1 > 0 || d2 > 0 || d3 > 0; return !(neg && pos2); };
    const seen = new Set();
    for (const key of keys) {
      const [ax, q] = key.split(':').map(Number); const L = [...buckets.get(key), ...(buckets.get(ax + ':' + (q + 1)) || [])];
      if (L.length < 2) continue;
      // a coarse 2D grid inside the plane
      const grid = new Map(); const C = 60;
      L.forEach((t, i) => { const xs = t.P.map(p => p[0]), ys = t.P.map(p => p[1]); t.bb = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        for (let gx = Math.floor(t.bb[0] / C); gx <= Math.floor(t.bb[1] / C); gx++) for (let gy = Math.floor(t.bb[2] / C); gy <= Math.floor(t.bb[3] / C); gy++) { const k = gx + ',' + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); } });
      for (const cell of grid.values()) for (let i = 0; i < cell.length; i++) for (let j = i + 1; j < cell.length; j++) {
        const A = L[cell[i]], B = L[cell[j]]; if (A.id === B.id) continue; if (Math.abs(A.d - B.d) > .15) continue;
        if (A.sg !== B.sg) continue;
        if (A.mat === B.mat || (A.mat.color && B.mat.color && A.mat.color.equals(B.mat.color) && A.mat.map === B.mat.map)) continue;
        const ox0 = Math.max(A.bb[0], B.bb[0]), ox1 = Math.min(A.bb[1], B.bb[1]), oy0 = Math.max(A.bb[2], B.bb[2]), oy1 = Math.min(A.bb[3], B.bb[3]);
        if (ox1 - ox0 < 1.5 || oy1 - oy0 < 1.5) continue;
        let hit = false; for (const [fx, fy] of [[.5, .5], [.25, .25], [.75, .25], [.25, .75], [.75, .75]]) { const p = [ox0 + (ox1 - ox0) * fx, oy0 + (oy1 - oy0) * fy]; if (inTri(p, A.P) && inTri(p, B.P)) { hit = true; break; } }
        if (!hit) continue;
        const pk = [A.id, B.id].sort().join('-') + ':' + ax + ':' + Math.round(A.d); if (seen.has(pk)) continue; seen.add(pk);
        const c3 = [0, 0, 0]; c3[ax] = A.d; c3[(ax + 1) % 3] = (ox0 + ox1) / 2; c3[(ax + 2) % 3] = (oy0 + oy1) / 2;
        zf.push({ z: Z.id, sg: A.sg, ax: 'xyz'[ax], dd: +(Math.abs(A.d - B.d)).toFixed(2), sz: [Math.round(ox1 - ox0), Math.round(oy1 - oy0)], at: c3.map(Math.round), a: desc(A.o), b: desc(B.o) });
      }
    }
  }
  // merge stretch reports by mesh, keep worst
  const sm = new Map(); for (const s of st) { const k = s.z + s.m + s.k; const e = sm.get(k); if (!e || (s.an || 0) * s.area > (e.an || 0) * e.area) sm.set(k, { ...s, n: (e ? e.n : 0) + 1 }); else e.n++; }
  const zm = new Map(); for (const f of zf) { const k = f.z + f.a + f.b; const e = zm.get(k); if (!e || f.sz[0] * f.sz[1] > e.sz[0] * e.sz[1]) zm.set(k, { ...f, n: (e ? e.n : 0) + 1 }); else e.n++; }
  return JSON.stringify({ zfight: [...zm.values()].sort((a, b2) => b2.sz[0] * b2.sz[1] - a.sz[0] * a.sz[1]), stretch: [...sm.values()].sort((a, b2) => (b2.an || 0) * b2.area - (a.an || 0) * a.area) });
})()
