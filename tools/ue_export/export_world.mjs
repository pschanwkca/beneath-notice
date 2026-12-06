// BENEATH NOTICE — export the whole prototype world for Unreal.
//
//   node tools/ue_export/export_world.mjs [outDir]
//
// Boots the prototype headless (Chrome + Playwright, like test/run.mjs), waits until the whole
// continuous world is built, and writes:
//   BN_World.json          zones, every collider, lights, named spots (the test warps), sun
//   BN_World_Slopes.glb    the walkable roof slopes as a mesh (UE uses it as complex collision)
//   Ref/BN_Ref_<part>.glb  how each place looks (meshes + materials + textures, positions baked),
//                          for reference in the editor; UE builds its own art
// Every number is in story centimetres, Y up, exactly as in the prototype.
// Content/Python/BN_BuildWorld.py turns it into one World Partition map: UE (x, y, z) = 35 × (x, z, y).
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';

const root = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const out = path.resolve(process.argv[2] || path.join(root, '..', 'ue_world_export'));
fs.mkdirSync(path.join(out, 'Ref'), { recursive: true });
const commit = (() => { try { return execSync('git rev-parse --short HEAD', { cwd: root }).toString().trim(); } catch (e) { return 'unknown'; } })();

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text()));
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
await page.route('**/*', async route => {
  const u = route.request().url();
  if (u.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/')) {
    const f = path.join(root, 'node_modules/three', u.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/', ''));
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(f) });
  }
  if (u.includes('fonts.googleapis') || u.includes('fonts.gstatic')) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
  return route.continue();
});
// keep every painted canvas (the memory saver would otherwise let go of them after upload)
await page.addInitScript('window.__KEEPCANVAS = true;');
page.setDefaultTimeout(300000);
await page.goto('file://' + root + '/index.html#dev');
await page.waitForFunction(() => document.getElementById('start') && !document.getElementById('start').hidden || document.getElementById('err').textContent.length > 0, null, { timeout: 300000 });
const err = await page.$eval('#err', e => e.textContent); if (err) { console.log('ERR:', err); process.exit(1); }
await page.evaluate(() => window.__bn.applyQ('high'));
await page.evaluate(async () => { const b = window.__bn; window.__NODET = true; document.getElementById('chaps').hidden = true; await b.startChapter2(); for (let i = 0; i < 240 && b.state !== 'play'; i++) await new Promise(r => setTimeout(r, 250)); });
// the whole map at once, then a few frames so everything that builds lazily is in
await page.evaluate(() => { window.__ALLZ = 2; });
await page.waitForTimeout(2500);
// then stop the game loop: drawing the whole world in software between texture encodes is what makes an export slow
await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
await page.waitForTimeout(500);

// ---------------------------------------------------------------- 1) the data
const data = await page.evaluate(() => {
  const b = window.__bn, W = b.W, THREE = b.THREE;
  const r1 = v => Math.round(v * 10) / 10, hex = c => c ? '#' + c.getHexString() : null;
  const ZL = W.ZL;
  const inCore = (Z, x, y, z) => Z.core.some(q => x > q[0] && x < q[1] && y > q[2] && y < q[3] && z > q[4] && z < q[5]);
  const zoneOf = (x, y, z, fb) => { for (const Z of ZL) if (inCore(Z, x, y, z)) return Z.id; if (fb) return fb; let best = null, bd = 1e18; for (const Z of ZL) for (const q of Z.core) { const dx = Math.max(q[0] - x, 0, x - q[1]), dy = Math.max(q[2] - y, 0, y - q[3]), dz = Math.max(q[4] - z, 0, z - q[5]); const d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = Z.id; } } return best; };

  // zones and how each one looks (atmosphere): UE builds its own, these are the prototype's numbers
  const zones = ZL.map(Z => {
    const D = b.LEVELS[Z.id] || {}, h = Z.lights.find(l => l.isHemisphereLight);
    return { id: Z.id, title: D.title || '', room: D.room || '', chapter: D.chapter || '', house: !!D.house, core: Z.core.map(q => q.map(r1)),
      atmo: { fog: D.fog ? [('#' + D.fog[0].toString(16).padStart(6, '0')), D.fog[1]] : null, expo: D.expo ?? null, envI: D.envI ?? null, bloom: D.bloom || null },
      hemi: h ? { sky: hex(h.color), ground: hex(h.groundColor), intensity: h.intensity } : null };
  });

  // every collider (the prototype's whole collision world)
  const fl = c => { const f = []; if (c.push) f.push('dyn'); if (c.door) f.push('door'); if (c.small) f.push('small'); if (c.noCam) f.push('noCam'); if (c.noRay) f.push('noRay'); if (c.slick) f.push('slick'); if (c.grip) f.push('grip'); if (c.soft) f.push('soft'); if (c.bouncy) f.push('bouncy'); if (c.auto) f.push('auto'); if (c.cat) f.push('cat'); if (c.shell) f.push('shell'); return f; };
  const colOf = c => { const m = c.m; if (!m || !m.material) return null; const mm = Array.isArray(m.material) ? m.material[0] : m.material; return mm && mm.color ? hex(mm.color) : null; };
  const colliders = [], slopes = [], skipped = { dead: 0, odd: 0 };
  for (const c of W.cols) {
    if (!(c.y1 > -900)) { skipped.dead++; continue; }
    if (c.t === 'b') { const x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2, z = (c.z0 + c.z1) / 2; const zid = c.zone || zoneOf(x, y, z); colliders.push({ z: zid, t: 'b', b: [c.x0, c.x1, c.y0, c.y1, c.z0, c.z1].map(r1), c: colOf(c), f: fl(c) }); }
    else if (c.t === 'c') { const zid = c.zone || zoneOf(c.x, (c.y0 + c.y1) / 2, c.z); colliders.push({ z: zid, t: 'c', x: r1(c.x), zc: r1(c.z), r: r1(c.r), y0: r1(c.y0), y1: r1(c.y1), c: colOf(c), f: fl(c) }); }
    else if (c.t === 'h') slopes.push({ z: c.zone || zoneOf((c.x0 + c.x1) / 2, c.y1, (c.z0 + c.z1) / 2), b: [c.x0, c.x1, c.y0, c.y1, c.z0, c.z1].map(r1), th: c.th });
    else skipped.odd++;
  }

  // lights, as authored (the light pool picks a few of them at a time; UE can have them all)
  const lights = [], _p = new THREE.Vector3(), _t = new THREE.Vector3();
  for (const Z of ZL) for (const l of Z.lights) {
    if (l.isHemisphereLight) continue;
    l.getWorldPosition(_p); const L = { z: Z.id, name: l.name || '', color: hex(l.color), intensity: l.intensity, p: _p.toArray().map(r1), shadow: !!l.castShadow, prio: !!(l.userData && l.userData.prio) };
    if (l.isPointLight) Object.assign(L, { type: 'point', distance: l.distance, decay: l.decay });
    else if (l.isSpotLight) { l.target.getWorldPosition(_t); Object.assign(L, { type: 'spot', tgt: _t.toArray().map(r1), distance: l.distance, decay: l.decay, angle: l.angle, penumbra: l.penumbra }); }
    else if (l.isDirectionalLight) { l.target.getWorldPosition(_t); Object.assign(L, { type: 'dir', tgt: _t.toArray().map(r1) }); }
    else if (l.isRectAreaLight) Object.assign(L, { type: 'rect', w: l.width, h: l.height });
    else continue;
    lights.push(L);
  }
  // each outdoor place fakes the sun with its own huge spot high up, aimed at that place (that's the per-place
  // lighting): mark them, and work out ONE sun from them (direction, and its brightness where it lands: I / d²)
  const sunSpots = [];
  for (const L of lights) {
    const Zc = W.ZONES[L.z]; const placed = Zc.core.some(q => L.p[0] > q[0] - 400 && L.p[0] < q[1] + 400 && L.p[2] > q[4] - 400 && L.p[2] < q[5] + 400);
    if (!(L.intensity > 0) && !placed) L.unplaced = true;
    if (L.type === 'spot' && L.intensity >= 1e6) { L.sun = true; if (L.color === '#fff0dc') sunSpots.push(L); }
  }
  let sun = null;
  if (sunSpots.length) {
    const d = [0, 0, 0]; let lux = 0;
    for (const L of sunSpots) { const v = [L.tgt[0] - L.p[0], L.tgt[1] - L.p[1], L.tgt[2] - L.p[2]], n = Math.hypot(...v); for (let k = 0; k < 3; k++) d[k] += v[k] / n; lux += L.intensity / (n * n); }
    const n = Math.hypot(...d); sun = { color: '#fff0dc', lux: lux / sunSpots.length, dir: d.map(v => +(v / n).toFixed(4)), from: sunSpots.length + ' sun spots' };
  }
  const S = b.RL && b.RL.sun; if (S && S.intensity > 0) { S.getWorldPosition(_p); S.target.getWorldPosition(_t); const v = [_t.x - _p.x, _t.y - _p.y, _t.z - _p.z], n = Math.hypot(...v); sun = { color: hex(S.color), lux: S.intensity, dir: v.map(x => +(x / n).toFixed(4)), from: 'RL.sun' }; }

  // named spots: the test-mode warps (chapter, place, where you stand, which way you face)
  const warps = (b.WARPS || []).map(w => { const p = w[2](); return { chapter: w[0], name: w[1], p: [p.x, p.y, p.z].map(r1), yaw: w[3], z: zoneOf(p.x, p.y + 5, p.z) }; });

  return { zones, colliders, slopes, lights, sun, warps, skipped };
});

// ---------------------------------------------------------------- 2) meshes (GLB)
// parts: each place's own group, plus the pieces that sit outside them (house shell, town, windows)
const PARTS = await page.evaluate(() => { const b = window.__bn; const P = b.W.ZL.map(Z => Z.id); if (b.scene.getObjectByName('houseShell')) P.push('houseShell'); if (b.scene.getObjectByName('town')) P.push('town'); if (b.WIN && b.WIN.g) P.push('windows'); return P; });

const EXPORT_PART = async (part) => page.evaluate(async (part) => {
  const b = window.__bn, W = b.W, THREE = b.THREE;
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const Z = W.ZONES[part];
  const roots = Z ? [Z.lv, Z.fx] : part === 'windows' ? [b.WIN.g] : [b.scene.getObjectByName(part)];
  const skip = new Set(); if (Z && Z.npcs) for (const o of Z.npcs) skip.add(o);
  const skipped = o => { while (o) { if (skip.has(o)) return true; o = o.parent; } return false; };
  // the roots themselves may be switched off (only nearby places are drawn): ignore that, keep everything inside
  const visible = o => { while (o && !roots.includes(o)) { if (!o.visible) return false; o = o.parent; } return true; };
  for (const r of roots) r.updateMatrixWorld(true);
  const groups = new Map(); const st = { meshes: 0, shader: 0, hidden: 0, npc: 0, instances: 0, tris: 0 };
  // many objects carry their own copy of the same material: group by what the material looks like, not by which copy it is
  const tx = t => t ? t.source.uuid + ':' + t.repeat.x.toFixed(3) + ',' + t.repeat.y.toFixed(3) + ':' + t.offset.x.toFixed(3) + ',' + t.offset.y.toFixed(3) : '';
  const sig = m => [m.type, m.color && m.color.getHexString(), m.emissive && m.emissive.getHexString(), m.emissiveIntensity, m.roughness, m.metalness, m.opacity, m.transparent, m.side, m.alphaTest, m.vertexColors,
    tx(m.map), tx(m.normalMap), tx(m.roughnessMap), tx(m.metalnessMap), tx(m.emissiveMap), tx(m.alphaMap), tx(m.aoMap)].join('|');
  const add = (mat, geo, cast) => { const key = sig(mat) + (cast ? '' : '_ns'); if (!groups.has(key)) groups.set(key, { mat, cast, list: [] }); groups.get(key).list.push(geo); };
  function slice(ni, start, count, M) {
    const o = new THREE.BufferGeometry(), pos = ni.getAttribute('position'), nor = ni.getAttribute('normal'), uv = ni.getAttribute('uv');
    const P = new Float32Array(count * 3), N = new Float32Array(count * 3), U = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { const s = start + i; P[i * 3] = pos.getX(s); P[i * 3 + 1] = pos.getY(s); P[i * 3 + 2] = pos.getZ(s);
      if (nor) { N[i * 3] = nor.getX(s); N[i * 3 + 1] = nor.getY(s); N[i * 3 + 2] = nor.getZ(s); } if (uv) { U[i * 2] = uv.getX(s); U[i * 2 + 1] = uv.getY(s); } }
    o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    if (!nor) o.computeVertexNormals();
    o.applyMatrix4(M);
    if (M.determinant() < 0) for (const name of ['position', 'normal', 'uv']) { const a = o.getAttribute(name), k = a.itemSize, arr = a.array; for (let t = 0; t + 2 < count; t += 3) for (let c = 0; c < k; c++) { const i1 = (t + 1) * k + c, i2 = (t + 2) * k + c, tmp = arr[i1]; arr[i1] = arr[i2]; arr[i2] = tmp; } }
    return o;
  }
  for (const r of roots) r.traverse(o => {
    if (!o.isMesh) return;
    if (skipped(o)) { st.npc++; return; }
    if (!visible(o)) { st.hidden++; return; }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some(m => !m || m.isShaderMaterial || m.isRawShaderMaterial)) { st.shader++; return; }
    const pa = o.geometry.getAttribute('position'); if (!pa || !pa.count) return;
    const ni = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, total = ni.getAttribute('position').count;
    const Ms = [];
    if (o.isInstancedMesh) { const fur = mats[0].userData && mats[0].userData.U; const n = fur ? Math.min(1, o.count) : o.count; for (let i = 0; i < n; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); Ms.push(new THREE.Matrix4().multiplyMatrices(o.matrixWorld, m)); } st.instances += n; }
    else Ms.push(o.matrixWorld);
    for (const M of Ms) {
      if (Array.isArray(o.material) && o.geometry.groups.length) { for (const g of o.geometry.groups) { const c = Math.min(g.count, total - g.start); if (c > 0) add(mats[g.materialIndex] || mats[0], slice(ni, g.start, c, M), o.castShadow); } }
      else add(mats[0], slice(ni, 0, total, M), o.castShadow);
    }
    st.meshes++;
  });
  const scn = new THREE.Scene(); let i = 0;
  for (const [, G] of groups) {
    const geo = G.list.length === 1 ? G.list[0] : mergeGeometries(G.list, false); if (!geo) continue;
    st.tris += geo.getAttribute('position').count / 3;
    const hx = G.mat.color ? G.mat.color.getHexString() : '000000';
    const name = 'BN_' + part + '_' + String(i).padStart(3, '0') + '_' + (G.mat.type || 'Mat').replace('Mesh', '').replace('Material', '') + '_' + hx + (G.cast ? '' : '_NoShadow') + (G.mat.transparent ? '_Trans' : '');
    const m2 = G.mat.clone(); m2.name = name; m2.onBeforeCompile = () => { };
    const mesh = new THREE.Mesh(geo, m2); mesh.name = name; scn.add(mesh); i++;
  }
  // the same asymmetric marker as the basement export: 2 x 4 x 6 at (100, 50, 200), so UE can work out the axes
  const mk = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 6).translate(100, 50, 200), new THREE.MeshBasicMaterial({ color: 0xff00ff })); mk.material.name = 'BN_Marker'; mk.name = 'BN_Marker'; scn.add(mk);
  st.materials = i;
  const glb = await new GLTFExporter().parseAsync(scn, { binary: true, maxTextureSize: 1024 });
  const bytes = new Uint8Array(glb); let s = ''; for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
  st.tris = Math.round(st.tris);
  return { st, b64: btoa(s) };
}, part);

data.refs = [];
for (const part of PARTS) {
  const t0 = Date.now();
  const r = await EXPORT_PART(part);
  const file = 'BN_Ref_' + part + '.glb';
  const buf = Buffer.from(r.b64, 'base64'); fs.writeFileSync(path.join(out, 'Ref', file), buf);
  data.refs.push({ part, file: 'Ref/' + file, bytes: buf.length, ...r.st });
  console.log(part.padEnd(11), (buf.length / 1048576).toFixed(1).padStart(6) + ' MB', String(r.st.tris).padStart(7) + ' tris', String(r.st.materials).padStart(4) + ' mats', 'hidden ' + r.st.hidden, 'shader ' + r.st.shader, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}

// ---------------------------------------------------------------- 3) the roof slopes as a walkable mesh
const sl = await page.evaluate(async () => {
  const b = window.__bn, THREE = b.THREE;
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const scn = new THREE.Scene(); let n = 0;
  for (const c of b.W.cols) {
    if (c.t !== 'h' || !(c.y1 > -900)) continue;
    // a slab that follows c.top(x, z): sampled every ~8 cm, top and bottom faces, cells where the slope is missing are left open
    const nx = Math.max(2, Math.ceil((c.x1 - c.x0) / 8)), nz = Math.max(2, Math.ceil((c.z1 - c.z0) / 8));
    const X = i => c.x0 + (c.x1 - c.x0) * i / nx, Zc = j => c.z0 + (c.z1 - c.z0) * j / nz;
    const T = []; for (let i = 0; i <= nx; i++) { T[i] = []; for (let j = 0; j <= nz; j++) { const t = c.top(Math.min(c.x1 - .01, Math.max(c.x0 + .01, X(i))), Math.min(c.z1 - .01, Math.max(c.z0 + .01, Zc(j)))); T[i][j] = t > -1e6 ? t : null; } }
    const P = [];
    const tri = (a, b2, d) => P.push(...a, ...b2, ...d);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const q = [T[i][j], T[i + 1][j], T[i + 1][j + 1], T[i][j + 1]]; if (q.some(v => v === null)) continue;
      const a = [X(i), q[0], Zc(j)], bb = [X(i + 1), q[1], Zc(j)], cc = [X(i + 1), q[2], Zc(j + 1)], d = [X(i), q[3], Zc(j + 1)];
      tri(a, d, cc); tri(a, cc, bb);                                   // top (faces up)
      const lo = v => [v[0], v[1] - c.th, v[2]];
      tri(lo(a), lo(cc), lo(d)); tri(lo(a), lo(bb), lo(cc));          // bottom (faces down)
    }
    if (!P.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8a6a58 })); m.name = m.material.name = 'BN_Slope_' + n; scn.add(m); n++;
  }
  const mk = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 6).translate(100, 50, 200), new THREE.MeshBasicMaterial({ color: 0xff00ff })); mk.material.name = 'BN_Marker'; mk.name = 'BN_Marker'; scn.add(mk);
  const glb = await new GLTFExporter().parseAsync(scn, { binary: true });
  const bytes = new Uint8Array(glb); let s = ''; for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
  return { n, b64: btoa(s) };
});
fs.writeFileSync(path.join(out, 'BN_World_Slopes.glb'), Buffer.from(sl.b64, 'base64'));

// ---------------------------------------------------------------- 4) write it out
const doc = {
  format: 'BN_World', version: 1, commit, exported: new Date().toISOString(),
  units: 'story centimetres, Y up, as in the prototype. Unreal: (x, y, z) = 35 x (x, z, y)',
  counts: { zones: data.zones.length, colliders: data.colliders.length, boxes: data.colliders.filter(c => c.t === 'b').length, cylinders: data.colliders.filter(c => c.t === 'c').length, slopes: sl.n, lights: data.lights.length, warps: data.warps.length, skipped: data.skipped },
  ...data
};
delete doc.skipped;
fs.writeFileSync(path.join(out, 'BN_World.json'), JSON.stringify(doc));
console.log('BN_World.json', JSON.stringify(doc.counts));
const errs = logs.filter(l => l.startsWith('PAGEERROR') || l.startsWith('error'));
if (errs.length) console.log(errs.slice(-10).join('\n'));
await browser.close();
