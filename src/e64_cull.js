// =====================================================================
//  畫唔到嘅唔畫 · two culls the eye can't see (from the Dec 2026 health check: the living room drew
//  ~4,000 times a frame on a phone, most of it things too small to see or on the other floor)
//  1) Too small to see: a thing under ~2 pixels on screen isn't drawn (nor its shadow); it comes back
//     as you near it. (A little give either way, so nothing flickers at the edge.)
//  2) The other floor: inside the house, things wholly upstairs aren't drawn while the camera's down
//     (the floor between hides them all), and the other way round. Round the stairs, or from outside,
//     both floors are.
//  Both work by each mesh's layer mask, which nothing else in the game touches: whatever the game
//  hides or shows itself stays exactly as it left it. Everything is checked where it is now, so
//  people, pets and props moving between floors are always right. (__NOCULL turns it off.)
// =====================================================================
const CULL = { list: [], built: false, i: 0, cam: 0, hidden: 0 };
const _cuB = new THREE.Box3(), _cuV = new THREE.Vector3();
function cullBuild() {
  CULL.list.length = 0;
  for (const Z of ZL) { if (!Z.lv) continue;
    Z.lv.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isSprite) return;
      const g = o.geometry; if (!g || !g.attributes.position) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
      CULL.list.push({ o, Z, house: Z.id === 'kitchen', tiny: false, other: false });
    });
  }
  // people too (they're many parts each — a class of children is hundreds of draws): only the "too small" rule,
  // and only while they're shown at all
  const ppl = { near: true }; for (const H of HUMANS) if (H.root) H.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); CULL.list.push({ o, Z: ppl, house: false, tiny: false, other: false, root: H.root }); } });
  CULL.built = true; transmissionQ(QUAL === 'low');   // (the world's all here now: catch the glass made since start-up)
}
// where the camera is, for the floor rule: 1 up, -1 down, 0 both (outside, the stairs, or in the floor itself)
const cullStairs = (x, z) => x > 740 && x < 908 && z > -514 && z < -226;
function cullCamFloor() {
  const p = camera.position; if (cullStairs(p.x, p.z) || (p.y > 292 && p.y < 308)) return 0;
  const Z = ZONES.kitchen; if (!Z || !Z.core.some(b => p.x > b[0] && p.x < b[1] && p.y > b[2] && p.y < b[3] && p.z > b[4] && p.z < b[5])) return 0;
  return p.y > 300 ? 1 : -1;
}
function cullTick() {
  if (window.__NOCULL) { if (CULL.hidden) { for (const e of CULL.list) e.o.layers.mask = 1; CULL.hidden = 0; } return; }
  if (!WORLD) return; if (!CULL.built) cullBuild();
  const L = CULL.list, n = L.length; if (!n) return;
  const H = renderer.domElement.height, k = H / (2 * Math.tan(camera.fov * Math.PI / 360)), cp = camera.position, fl = cullCamFloor();
  const floorChanged = fl !== CULL.cam; CULL.cam = fl;
  // a third of them a frame (all of them when the camera changes floor)
  const step = floorChanged ? n : Math.ceil(n / 3);
  for (let c = 0; c < step; c++) {
    const e = L[CULL.i]; CULL.i = (CULL.i + 1) % n;
    if ((!e.Z.near && !window.__ALLZ) || (e.root && !e.root.visible)) continue;
    const o = e.o, g = o.geometry, m = o.matrixWorld.elements;
    // too small to see?
    const sc = Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10]));
    const r = g.boundingSphere.radius * sc;
    _cuV.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
    const d = Math.max(1, _cuV.distanceTo(cp) - r), px = 2 * r / d * k;
    if (e.tiny ? px > 2.6 : px < 1.8) e.tiny = !e.tiny;
    // wholly on the other floor?
    let other = false;
    if (e.house && fl) {
      _cuB.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      if (!cullStairs(_cuV.x, _cuV.z) && _cuB.min.y > -6) other = fl < 0 ? _cuB.min.y > 300.4 : _cuB.max.y < 299.6;
    }
    e.other = other;
    const mask = e.tiny || e.other ? 0 : 1;
    if (o.layers.mask !== mask) { o.layers.mask = mask; CULL.hidden += mask ? -1 : 1; }
  }
}
// ---------- phones (low setting): glass and water without "transmission" ----------
// One see-through-with-refraction thing in view (the fish tank, a glass, the toilet water, a vial) makes three.js
// draw every solid thing in view a second time, into the picture seen behind the glass — on a phone that
// doubled the living room. On the low setting they're plain see-through instead (much the same at that size);
// medium and high keep the real thing.
const TRANS = { off: false, seen: new Map() };
function transmissionQ(off) {
  TRANS.off = off;
  scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m && !TRANS.seen.has(m) && m.transmission > 0) TRANS.seen.set(m, { t: m.transmission, tr: m.transparent, op: m.opacity, dw: m.depthWrite }); });
  for (const [m, o] of TRANS.seen) {
    if (off) { if (m.transmission === 0) continue; m.transmission = 0; m.transparent = true; m.opacity = o.tr ? o.op : clamp(1 - o.t * .7, .28, .85); m.depthWrite = false; }
    else { if (m.transmission === o.t) continue; m.transmission = o.t; m.transparent = o.tr; m.opacity = o.op; m.depthWrite = o.dw; }
    m.needsUpdate = true;
  }
}
