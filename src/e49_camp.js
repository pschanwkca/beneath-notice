// =====================================================================
//  營火點 — where everyone comes back (like PEAK's campfires)
//  · Dad's little LED tealights on bottle caps, left round the place: a warm glow with a faint column of light over
//    it, seen from a way off.
//  · Anyone still on their feet who reaches a lit one brings back EVERY teammate who's been turned into a toy — out of
//    the toy box, the bin, wherever — standing round the candle, stamina full. Then it burns low for a while
//    (CAMP_COOL) before it works again.
//  · While someone's a toy, the nearest lit one shows on everyone's screen.
//  (the host decides online; single player too — the AI teammates who got caught come back the same way)
// =====================================================================
const CAMP = { list: [], said: {}, g: null, v: null };
const CAMP_COOL = 75, CAMP_R = 20;
// [zone, x, y, z, name]
const CAMP_SPOTS = [
  ['kitchen', -40, 0, -430, '儲物房'],
  ['kitchen', 760, 0, -170, '客廳'],
  ['kitchen', 540, 300, -150, '女兒房'],
  ['roof', 780, 552, 70, '閣樓'],
  ['garage', 1010, GY, -150, '車房'],
  ['garden', 330, GY, -800, '後花園'],
  ['garden', 260, GY, 430, '前院'],
  ['yard', 1900, GY, 150, '陳伯後園'],
  ['road', 2100, GY, 1150, '馬路'],          // (on the traffic island halfway across)
  ['park', 2060, GY, 2760, '公園'],
];
function campMats() {
  if (CAMP.M) return CAMP.M;
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(.35, 'rgba(255,170,80,.45)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const bc = document.createElement('canvas'); bc.width = 4; bc.height = 64; const bx = bc.getContext('2d'), bg = bx.createLinearGradient(0, 64, 0, 0);
  bg.addColorStop(0, 'rgba(255,190,110,0)'); bg.addColorStop(.06, 'rgba(255,190,110,.5)'); bg.addColorStop(.35, 'rgba(255,175,95,.16)'); bg.addColorStop(1, 'rgba(255,160,80,0)'); bx.fillStyle = bg; bx.fillRect(0, 0, 4, 64);
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  return CAMP.M = {
    cap: new THREE.MeshStandardMaterial({ color: 0xc23a2c, roughness: .35, metalness: .55 }),
    capIn: new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: .7 }),
    cup: new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: .25, metalness: .9 }),
    wax: new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: .6, emissive: 0xffb060, emissiveIntensity: .25 }),
    wick: new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 1 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffb54a, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }),
    core: new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: .95, depthWrite: false }),
    glow: new THREE.SpriteMaterial({ map: tex(gc), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    beam: new THREE.MeshBasicMaterial({ map: tex(bc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  };
}
function buildCamps() {
  const M = campMats();
  for (const [zid, x, y, z, name] of CAMP_SPOTS) {
    const Z = ZONES[zid]; if (!Z || !Z.lv) continue;
    const sp = supportAt(x, z, 3, y + 6), fy = Math.abs(sp[0] - y) < 6 ? sp[0] : y;   // (sat on the floor as it really is)
    const g = new THREE.Group(); g.position.set(x, fy, z); g.name = 'camp';
    const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = false; o.receiveShadow = true; o.userData.noSolid = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(5, 5.3, 1.6, 28), M.cap, 0, .8, 0);                  // the bottle cap
    add(new THREE.CylinderGeometry(4.4, 4.4, .1, 28), M.capIn, 0, 1.62, 0);
    add(new THREE.CylinderGeometry(3.7, 3.5, 2.4, 28, 1, true), M.cup, 0, 2.8, 0);      // the tealight's tin cup, the wax, the wick
    add(new THREE.CylinderGeometry(3.6, 3.6, .2, 28), M.wax, 0, 3.7, 0);
    add(new THREE.CylinderGeometry(.12, .12, .9, 6), M.wick, 0, 4.2, 0);
    // (the flame, its glow and the column of light are effects: they go with the zone's effects, which the shading
    //  pass leaves out — drawn in with the solid things they'd come out as black shapes)
    const gf = new THREE.Group(); gf.position.copy(g.position); gf.name = 'camp-fx';
    const fx = (geo, m, py) => { const o = new THREE.Mesh(geo, m); o.position.set(0, py, 0); o.castShadow = o.receiveShadow = false; gf.add(o); return o; };
    const fl = fx(new THREE.SphereGeometry(.7, 14, 10), M.flame, 5.2); fl.scale.set(1, 2.1, 1);
    const co = fx(new THREE.SphereGeometry(.32, 10, 8), M.core, 4.9); co.scale.set(1, 1.8, 1);
    const glow = new THREE.Sprite(M.glow.clone()); glow.scale.set(16, 16, 1); glow.position.set(0, 5, 0); gf.add(glow);
    const beam = fx(new THREE.CylinderGeometry(3.4, 1.8, 150, 20, 1, true), M.beam, 80);   // (a faint thread of warm light, seen from across a room or a garden)
    const L = new THREE.PointLight(0xffa860, 70, 0, 2); L.position.set(0, 7, 0); g.add(L);
    Z.lv.add(g); (Z.fx || Z.lv).add(gf);
    CAMP.list.push({ zid, name, p: V3(x, fy, z), g, fl, co, glow, beam, L, cool: 0, seed: rnd() * 10 });
  }
}
const campLit = c => c.cool <= 0;
function campNearest(P, lit = true) {
  const Z = zoneAt(P), here = Z ? Z.id : ''; let b = null, bd = 1e9;
  for (const c of CAMP.list) { if (lit && !campLit(c)) continue; const d = c.p.distanceTo(P) + (c.zid === here ? 0 : 2000); if (d < bd) { bd = d; b = c; } }   // (one in the same place first: no pointing out of the house when there's one indoors)
  return b;
}
// bring every toy back round this candle
function campRevive(c, by) {
  const fz = party.filter(C => C.frozen); if (!fz.length) return false;
  fz.forEach((C, i) => {
    const a = i / fz.length * Math.PI * 2 + c.seed, r = 9 + (i % 2) * 3; let p = null;
    for (const k of [0, .5, -.5, 1, -1]) { const x = c.p.x + Math.sin(a + k) * r, z = c.p.z + Math.cos(a + k) * r; if (standable(x, z, c.p.y, C)) { p = V3(x, supportAt(x, z, C.r * .6, c.p.y + 4)[0] + .05, z); break; } }
    C.pos.copy(p || V3(c.p.x + Math.sin(a) * 6, c.p.y + .1, c.p.z + Math.cos(a) * 6));
    toyRevive(C, false, by, 'camp'); C.stamina = C.stamMax || 100;
  });
  c.cool = CAMP_COOL; if (NET.host) nsend({ t: 'camp', i: CAMP.list.indexOf(c), c: c.cool });
  toastW(`${c.name}嘅營火：${fz.length > 1 ? `${fz.length} 個隊友全部` : fz[0].S.name}返嚟喇！`, 3.2);
  for (let i = 0; i < 40; i++) emit(V3(c.p.x, c.p.y + 5, c.p.z), V3(R(-12, 12), R(10, 34), R(-12, 12)), new THREE.Color(2.2, 1.3, .4), R(.2, .5), R(.6, 1.3), -8, 1);
  return true;
}
function campTick(dt) {
  if (!CAMP.list.length || !WORLD) return;
  for (const c of CAMP.list) {
    c.cool = Math.max(0, c.cool - dt);
    // the flame: flickers; burning low while it gets going again
    const k = campLit(c) ? 1 : .35, f = 1 + Math.sin(T * 17 + c.seed) * .06 + Math.sin(T * 29 + c.seed * 2) * .04;
    c.fl.scale.set(k * f, 2.1 * k * (2 - f), k * f); c.fl.position.x = Math.sin(T * 7 + c.seed) * .08 * k;
    c.co.visible = campLit(c); c.glow.material.opacity = (.55 + (f - 1) * 2) * k; c.L.intensity = 70 * k * f;
    c.beam.visible = campLit(c); c.beam.material.opacity = .42 + Math.sin(T * 1.3 + c.seed) * .08;
    if (campLit(c) && rnd() < dt * 1.5) emit(V3(c.p.x + R(-1, 1), c.p.y + 6, c.p.z + R(-1, 1)), V3(R(-2, 2), R(8, 16), R(-2, 2)), new THREE.Color(2, 1.1, .3), R(.1, .22), R(.8, 1.6), -2, 1);
  }
  if (STATE !== 'play' && STATE !== 'frozen') return;
  // who's standing by one (still on their feet): online, the people playing; alone, whoever you're playing
  const feet = NET.on ? party.filter(C => NET.slots[C.id] && !C.frozen) : (leader && !leader.frozen ? [leader] : []);
  for (const C of feet) for (const c of CAMP.list) {
    const dx = C.pos.x - c.p.x, dz = C.pos.z - c.p.z, near = dx * dx + dz * dz < CAMP_R * CAMP_R && Math.abs(C.pos.y - c.p.y) < 14;
    if (!near) continue;
    if (!CAMP.said[c.name] && (!NET.on || mine(C))) { CAMP.said[c.name] = 1; toast(`營火點（${c.name}）：有隊友變咗玩具，行到呢度就救返晒全部人`, 4); }
    if (!NET.client && campLit(c)) campRevive(c, C);
  }
}
// while someone's a toy: the nearest lit candle, on screen (edge-clamped like the quest marker)
function campHud() {
  const el = $('mkc'); if (!el) return; const L = leader;
  const anyToy = L && !L.frozen && (STATE === 'play') && party.some(C => C.frozen && (!NET.on || NET.slots[C.id] || C === L || true));
  const c = anyToy ? campNearest(L.pos) : null;
  if (!c || c.p.distanceTo(L.pos) < CAMP_R) { el.classList.remove('on'); return; }
  const on = project(V3(c.p.x, c.p.y + 12, c.p.z), el, 0, -14, true); el.classList.toggle('on', !!on);
  $('mkcd').textContent = `${c.name} · ${(c.p.distanceTo(L.pos) / 100).toFixed(1)} m`;
}
