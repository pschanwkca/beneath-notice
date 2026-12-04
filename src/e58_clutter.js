// =====================================================================
//  生活感 · the floors of a lived-in home, seen from 4 cm up (think Toy Story)
//  Every room gets the small things that end up on its floor: blocks and crayons by the sofa,
//  a sock under the bed, a rubber duck by the bath, nuts and a tennis ball in the garage…
//  Placed on clear floor near the furniture (where things really collect), never on a path
//  that's needed, and the same on every machine (seeded, no Math.random).
//  Each loose thing is its own little group, so e33_solid's autoProps turns the ones big
//  enough into real objects: Dad's gun grows and shrinks them, the bear shoves them, they
//  give cover from the grown-ups and something to climb.
// =====================================================================
const CLUT = { mats: null, n: 0 };
function clutMats() {
  if (CLUT.mats) return CLUT.mats;
  const P = (c, r = .35, cc = .6) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: cc, clearcoatRoughness: .2 });
  const S = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  return (CLUT.mats = {
    toy: [P(0xe8463c), P(0x2f6fd8), P(0xf2c23a), P(0x3aa856), P(0xf28a2a), P(0x8a4ad8)],
    crayon: [S(0xd8342a, .6), S(0x2a5ad8, .6), S(0x2aa84a, .6), S(0xf2c22a, .6), S(0x8a3ad8, .6), S(0xf2782a, .6)],
    paper: S(0xf2eee4, .95), cream: S(0xe8dcc0, .9), black: P(0x1c1c1e, .4, .3), steel: new THREE.MeshStandardMaterial({ color: 0xd0d4d8, metalness: .9, roughness: .3 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: .3 }), glass: [0x6ac8f2, 0xf26a8a, 0x8af26a].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .05, transmission: .4, thickness: 1, clearcoat: 1 })),
    sock: [S(0xf2f0ea, .95), S(0x3a5a8a, .95), S(0xd85a7a, .95)], duck: P(0xf6d02a, .3), beak: P(0xf28a2a, .3), wood: new THREE.MeshStandardMaterial({ ...genWood([210, 170, 120], [160, 120, 80], 591), roughness: .6 }),
    fuzz: S(0xd8e83a, .95), tape: P(0xf2c22a, .4), grey: S(0x8a8a8e, .7), cable: P(0xf4f4f2, .4, .2), rubber: S(0x2a2a2a, .9), onion: S(0xc89a5a, .7), plush: S(0xf2d8e0, .95), pink: S(0xf2a0b4, .8)
  });
}
// ---------- the things ----------
const CLUT_ITEMS = {
  block(K, g, rn) { const m = K.toy[Math.floor(rn() * 6)]; const b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.2, 5.2), K.wood); b.position.y = 2.6; g.add(b);
    for (const [x, y, z, rx, ry] of [[2.62, 2.6, 0, 0, 1.5708], [-2.62, 2.6, 0, 0, 1.5708], [0, 2.6, 2.62, 0, 0], [0, 2.6, -2.62, 0, 0], [0, 5.22, 0, 1.5708, 0]]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), m); f.position.set(x, y, z); f.rotation.set(rx ? -rx : 0, ry, 0); g.add(f); }
    g.rotation.y = rn() * 1.5; return 4; },
  brick(K, g, rn) { const m = K.toy[Math.floor(rn() * 6)]; const b = new THREE.Mesh(new THREE.BoxGeometry(8, 3.6, 4), m); b.position.y = 1.8; g.add(b);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .8, 12), m); s.position.set(-3 + i * 2, 4, -1 + j * 2); g.add(s); } g.rotation.y = rn() * 3; return 5; },
  crayon(K, g, rn) { const m = K.crayon[Math.floor(rn() * 6)]; const c = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 10, 10), m); c.rotation.z = 1.5708; c.position.y = .6; g.add(c);
    const t = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.6, 10), m); t.rotation.z = -1.5708; t.position.set(5.8, .6, 0); g.add(t); const w = new THREE.Mesh(new THREE.CylinderGeometry(.64, .64, 6, 10, 1, true), K.paper); w.rotation.z = 1.5708; w.position.set(-1, .6, 0); g.add(w);
    g.rotation.y = rn() * 6.28; return 6; },
  pencil(K, g, rn) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 18, 6), K.toy[2]); c.rotation.z = 1.5708; c.position.y = .5; g.add(c); const t = new THREE.Mesh(new THREE.ConeGeometry(.5, 2, 6), K.cream); t.rotation.z = -1.5708; t.position.set(10, .5, 0); g.add(t);
    const e = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1.6, 10), K.pink); e.rotation.z = 1.5708; e.position.set(-9.8, .5, 0); g.add(e); g.rotation.y = rn() * 6.28; return 10; },
  sock(K, g, rn) { const m = K.sock[Math.floor(rn() * 3)]; const cv = new THREE.CatmullRomCurve3([V3(-11, 1.4, 0), V3(-2, 1.6, 1), V3(5, 1.6, 0), V3(9, 1.4, 4), V3(9, 1.4, 9)]);
    const s = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, 2.2, 10), m); s.scale.y = .55; g.add(s); const top = new THREE.Mesh(new THREE.TorusGeometry(2.2, .5, 6, 16), m); top.position.set(-11, 1, 0); top.rotation.y = 1.5708; top.scale.set(1, .6, 1); g.add(top);
    g.rotation.y = rn() * 6.28; return 12; },
  car(K, g, rn) { const m = K.toy[Math.floor(rn() * 6)]; const b = new THREE.Mesh(new THREE.BoxGeometry(11, 2.8, 5), m); b.position.y = 2.6; g.add(b); const cab = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.4, 4.4), m); cab.position.set(-.6, 5.1, 0); g.add(cab);
    const win = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.6, 4.5), K.black); win.position.set(-.6, 5.1, 0); win.scale.set(1.01, .8, 1.01); g.add(win);
    for (const [x, z] of [[-3.6, 2.6], [3.6, 2.6], [-3.6, -2.6], [3.6, -2.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.2, 14), K.rubber); w.rotation.x = 1.5708; w.position.set(x, 1.4, z); g.add(w); }
    g.rotation.y = rn() * 6.28; return 7; },
  marble(K, g, rn) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), K.glass[Math.floor(rn() * 3)]); s.position.y = 1.1; g.add(s); return 2; },
  coin(K, g, rn) { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, .25, 20), rn() < .5 ? K.brass : K.steel); s.position.y = .13; g.add(s); return 2.5; },
  remote(K, g, rn) { const b = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.8, 19), K.black); b.position.y = .9; g.add(b);
    for (let i = 0; i < 8; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(1, .5, 1), i === 0 ? K.toy[0] : K.grey); k.position.set(-1.4 + (i % 3) * 1.4, 1.9, -6 + Math.floor(i / 3) * 2.4); g.add(k); } g.rotation.y = rn() * 6.28; return 11; },
  book(K, g, rn) { const m = K.toy[Math.floor(rn() * 6)]; const b = new THREE.Mesh(new THREE.BoxGeometry(17, 2.6, 23), m); b.position.y = 1.3; g.add(b); const p = new THREE.Mesh(new THREE.BoxGeometry(16, 2, 22.4), K.paper); p.position.set(.6, 1.3, 0); g.add(p); g.rotation.y = rn() * 6.28; return 14; },
  duck(K, g, rn) { const b = new THREE.Mesh(new THREE.SphereGeometry(4, 18, 12), K.duck); b.scale.set(1.2, .8, 1); b.position.y = 3.2; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), K.duck); h.position.set(2.8, 7, 0); g.add(h);
    const k = new THREE.Mesh(new THREE.ConeGeometry(1, 2.4, 10), K.beak); k.rotation.z = -1.5708; k.position.set(5.6, 6.8, 0); g.add(k); for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.4, 8, 6), K.black); e.position.set(4.3, 7.8, z * 1.2); g.add(e); } g.rotation.y = rn() * 6.28; return 6; },
  spoon(K, g, rn) { const h = new THREE.Mesh(new THREE.BoxGeometry(13, .5, 1.6), K.steel); h.position.set(-3, .5, 0); g.add(h); const b = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 8, 0, 6.283, 0, 1.4), K.steel); b.scale.set(1.3, .3, .9); b.position.set(5.8, .6, 0); b.rotation.x = Math.PI; g.add(b); g.rotation.y = rn() * 6.28; return 9; },
  cap(K, g, rn) { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, .9, 16), K.toy[Math.floor(rn() * 3)]); s.position.y = .45; g.add(s); return 2.5; },
  tissue(K, g, rn) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), K.paper); s.position.y = 2.6; s.scale.set(1, .8, 1.1); s.rotation.set(rn(), rn(), rn()); g.add(s); return 4.5; },
  onion(K, g, rn) { const s = new THREE.Mesh(new THREE.SphereGeometry(4.2, 18, 14), K.onion); s.position.y = 4; s.scale.y = .92; g.add(s); const t = new THREE.Mesh(new THREE.ConeGeometry(1, 2.4, 8), K.onion); t.position.y = 8.6; g.add(t); return 5; },
  catmouse(K, g, rn) { const b = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), K.grey); b.scale.set(1.5, .9, 1); b.position.y = 2.6; g.add(b); for (const z of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), K.pink); e.position.set(2.6, 4.6, z * 1.3); g.add(e); }
    const tl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-4.4, 1.6, 0), V3(-8, .4, 2), V3(-12, .4, -1)]), 12, .3, 6), K.pink); g.add(tl); g.rotation.y = rn() * 6.28; return 7; },
  hairtie(K, g, rn) { const s = new THREE.Mesh(new THREE.TorusGeometry(1.8, .4, 8, 20), K.toy[Math.floor(rn() * 6)]); s.rotation.x = 1.5708; s.position.y = .4; g.add(s); return 2.4; },
  bunny(K, g, rn) { const b = new THREE.Mesh(new THREE.SphereGeometry(5, 18, 14), K.plush); b.scale.set(1, 1.1, .9); b.position.y = 5; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(3.6, 16, 12), K.plush); h.position.y = 11.4; g.add(h);
    for (const x of [-1.4, 1.4]) { const e = new THREE.Mesh(new THREE.CapsuleGeometry(.9, 5, 4, 8), K.plush); e.position.set(x, 16.4, 0); e.rotation.z = x * -.15; g.add(e); const ei = new THREE.Mesh(new THREE.CapsuleGeometry(.5, 4, 4, 8), K.pink); ei.position.set(x, 16.4, .5); ei.rotation.z = x * -.15; g.add(ei); }
    for (const x of [-1.3, 1.3]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), K.black); e.position.set(x, 12, 3.2); g.add(e); } g.rotation.set(-.35, rn() * 6.28, 0); g.position.y = 0; return 7; },
  ball(K, g, rn) { const s = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 16), K.fuzz); s.position.y = 4.2; g.add(s); const l = new THREE.Mesh(new THREE.TorusGeometry(4.25, .22, 6, 32), K.paper); l.position.y = 4.2; l.rotation.set(.6, .3, 0); g.add(l); return 5; },
  tapem(K, g, rn) { const s = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 3.4, 22), K.tape); s.rotation.x = 1.5708; s.position.y = 4.4; g.add(s); const t = new THREE.Mesh(new THREE.BoxGeometry(14, .2, 1.8), K.duck); t.position.set(10, .2, 0); g.add(t); g.rotation.y = rn() * 6.28; return 9; },
  nut(K, g, rn) { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.3, 6), K.steel); s.position.y = .65; g.add(s); return 2; },
  rag(K, g, rn) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(5, 1), K.grey); s.position.y = 2.2; s.scale.set(1.4, .45, 1.1); s.rotation.y = rn() * 6; g.add(s); return 7; },
  cable(K, g, rn) { const pts = []; let x = 0, z = 0, a = rn() * 6.28; for (let i = 0; i < 9; i++) { pts.push(V3(x, .5, z)); a += (rn() - .5) * 1.6; x += Math.cos(a) * 7; z += Math.sin(a) * 7; }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .45, 6), K.cable)); const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 3.6), K.cable); p.position.copy(pts[8]); p.position.y = .8; g.add(p); return 8; },
  // little scenes rather than single things — that's what a lived-in floor really looks like
  tower(K, g, rn) { const n = 2 + Math.floor(rn() * 2); for (let i = 0; i < n; i++) { const s = new THREE.Group(); CLUT_ITEMS.block(K, s, rn); s.position.y = i * 5.2; s.rotation.y = (rn() - .5) * .5; g.add(s); } return 6; },
  spill(K, g, rn) { const bx = new THREE.Mesh(new THREE.BoxGeometry(12, 3.2, 9), K.toy[Math.floor(rn() * 6)]); bx.position.set(-4, 1.6, 0); bx.rotation.y = .2; g.add(bx);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(.3, 3, 9), K.paper); lid.position.set(2.2, 1.5, 0); g.add(lid);
    for (let i = 0; i < 5; i++) { const c = new THREE.Group(); CLUT_ITEMS.crayon(K, c, rn); c.position.set(4 + rn() * 6, 0, -6 + i * 3 + rn()); c.rotation.y = (rn() - .5) * 1.4; g.add(c); } g.rotation.y = rn() * 6.28; return 12; },
  books(K, g, rn) { for (let i = 0; i < 3; i++) { const s = new THREE.Group(); CLUT_ITEMS.book(K, s, rn); s.position.y = i * 2.6; s.rotation.y = (rn() - .5) * .6; g.add(s); } return 15; },
};
// what ends up on each floor: [item, how many]
const CLUT_ROOMS = [
  { zone: 'kitchen', id: 'living', x0: 316, x1: 900, z0: -228, z1: 240, ylo: -5, yhi: 60, kit: [['tower', 1], ['spill', 1], ['block', 3], ['brick', 5], ['car', 2], ['crayon', 2], ['sock', 1], ['remote', 1], ['marble', 3], ['coin', 2], ['book', 1], ['cable', 1], ['bunny', 1]] },
  { zone: 'kitchen', id: 'kitchen', x0: -300, x1: 296, z0: -228, z1: 240, ylo: -5, yhi: 60, kit: [['spoon', 1], ['cap', 3], ['coin', 2], ['tissue', 2], ['marble', 1], ['onion', 1], ['catmouse', 1], ['crayon', 1]] },
  { zone: 'kitchen', id: 'bath', x0: 150, x1: 465, z0: -475, z1: -246, ylo: -5, yhi: 60, kit: [['duck', 1], ['hairtie', 3], ['tissue', 1], ['cap', 2], ['sock', 1]] },
  { zone: 'kitchen', id: 'upstairs', x0: 316, x1: 900, z0: -240, z1: 240, ylo: 240, yhi: 330, kit: [['spill', 1], ['tower', 1], ['books', 1], ['crayon', 3], ['pencil', 2], ['block', 2], ['brick', 6], ['sock', 2], ['book', 1], ['hairtie', 2], ['marble', 3], ['car', 1], ['bunny', 1], ['remote', 0]] },
  { zone: 'garage', id: 'garage', x0: 924, x1: 1448, z0: -258, z1: 300, ylo: -25, yhi: 40, kit: [['ball', 1], ['tapem', 1], ['nut', 5], ['coin', 1], ['rag', 1], ['cap', 2], ['cable', 1]] },
];
function clutRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// a spot is clear if the floor runs flat under a ring round it and nothing stands in it
function clutFree(x, z, y, r) {
  for (let k = 0; k < 9; k++) { const a = k / 8 * 6.283, rr = k === 8 ? 0 : r, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
    const [s] = supportAt(px, pz, .4, y + 3); if (Math.abs(s - y) > .6) return false;
    if (solidAt(px, y + 2, pz) || solidAt(px, y + 7, pz)) return false; }
  return true;
}
// near furniture (things collect against things) — but not right in the way of a doorway or a hole
function clutNearSomething(x, z, y) { for (const a of [0, 1.57, 3.14, 4.71]) for (const d of [16, 30]) if (solidAt(x + Math.cos(a) * d, y + 4, z + Math.sin(a) * d)) return true; return false; }
function buildClutter(zoneId) {
  if (window.__NOCLUTTER) return; const K = clutMats();
  for (const Rm of CLUT_ROOMS) {
    if (Rm.zone !== zoneId) continue; const rn = clutRng(9001 + Rm.id.length * 977 + Rm.x0 * 3 + Rm.z0);
    // the room's floor height: the most common support found in it
    const hs = {}; for (let i = 0; i < 40; i++) { const x = lerp(Rm.x0, Rm.x1, rn()), z = lerp(Rm.z0, Rm.z1, rn()); const [s] = supportAt(x, z, .4, Rm.yhi); if (s >= Rm.ylo && s <= Rm.yhi) { const k = Math.round(s * 2) / 2; hs[k] = (hs[k] || 0) + 1; } }
    const fy = +Object.keys(hs).sort((a, b) => hs[b] - hs[a])[0]; if (!isFinite(fy)) continue;
    // things already standing on that floor that have no collider yet (pots, bins, toys…): keep clear of those too
    const mb = []; LV.updateMatrixWorld(true); LV.traverse(q => { if (!q.isMesh || q.isInstancedMesh) return; const bb = new THREE.Box3().setFromObject(q); if (bb.max.y < fy + .6 || bb.min.y > fy + 9 || bb.max.x < Rm.x0 || bb.min.x > Rm.x1 || bb.max.z < Rm.z0 || bb.min.z > Rm.z1) return; if (bb.max.x - bb.min.x > 400 && bb.max.z - bb.min.z > 400) return; mb.push(bb); });
    const clearOfMeshes = (x, z) => mb.every(bb => x < bb.min.x - 10 || x > bb.max.x + 10 || z < bb.min.z - 10 || z > bb.max.z + 10);
    // candidate spots: clear floor, most of them near furniture
    const spots = []; for (let x = Rm.x0 + 10; x < Rm.x1 - 10; x += 11) for (let z = Rm.z0 + 10; z < Rm.z1 - 10; z += 11) { const jx = x + (rn() - .5) * 8, jz = z + (rn() - .5) * 8; if (clutFree(jx, jz, fy, 9) && clearOfMeshes(jx, jz)) spots.push([jx, jz, clutNearSomething(jx, jz, fy)]); }
    if (!spots.length) continue;
    const used = [];
    const take = near => { for (let t = 0; t < 40; t++) { const pool = spots.filter(s => s[2] === near); const P = (pool.length ? pool : spots)[Math.floor(rn() * (pool.length || spots.length))];
      if (used.every(u => Math.hypot(u[0] - P[0], u[1] - P[1]) > 26) && Math.hypot(P[0] + 288, P[1] + 100) > 70) { used.push(P); return P; } } return null; };
    for (const [kind, n] of Rm.kit) for (let i = 0; i < n; i++) {
      const P = take(rn() < .75); if (!P) break; const g = new THREE.Group(); g.position.set(P[0], fy, P[1]); g.name = 'clutter-' + kind;
      CLUT_ITEMS[kind](K, g, rn); g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
      g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g); if (bb.min.y < fy) g.position.y += fy - bb.min.y + .02;   // (nothing dipping under the floor: as a prop it would drop straight through it)
      LV.add(g); CLUT.n++;
    }
  }
}
