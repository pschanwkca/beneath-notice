// =====================================================================
//  意外 3 · outdoors: every chapter after the house gets its own ways to go wrong
//  · 後園: close up, the sprinkler's jet blasts you clean off the lawn (further out it only knocks you
//    over, as before) — whoever turned the outside tap on gets the credit. And on 陳伯's deck, right by
//    the cat flap, a bug zapper: touch its grid and you're fried.
//  · 馬路: the storm drains in the gutter (one where you step down at the crossing): their gaps are
//    wider than you are.
//  · 公園: the dogs' tennis ball, thrown hard and caring nothing for who's in the way; and the girl on the
//    swing, feet skimming the ground at the bottom of every swing.
//  · 學校: the ball the children kick about at break; and in lessons, while the teacher's back is turned,
//    paper planes across the classroom — standing on a desk, one knocks you off.
//  Each player plays out what hits them; the planes are thrown by the host for everyone (mh 'pln').
// =====================================================================
const MH3 = { zap: null, drains: [], planes: [], planeT: 9, ankles: [V3(), V3()], ankPrev: [V3(), V3()], ballPrev: V3() };

function mh3Zone(id) {
  if (id === 'yard') mh3BuildZapper(2540, DECK, 98);
  if (id === 'road') { mh3BuildDrain(2096, 2142, false); MH3.drains.push({ x0: 2282, x1: 2328, z0: 803, z1: 826 }); }   // (the second is the one that was already there, further along)
  if (id === 'school') mh3BuildPlanes();
}
function mh3Tick(dt, L) {
  if (ZONES.yard && ZONES.yard.near) { mh3SprayTick(dt, L); mh3ZapTick(dt, L); }
  if (ZONES.road && ZONES.road.near) mh3DrainTick(dt, L);
  if (ZONES.park && ZONES.park.near) { mh3BallTick(dt, L); mh3SwingTick(dt, L); }
  if (ZONES.school && ZONES.school.near) { mh3FootTick(dt, L); mh3PlaneTick(dt, L); }
}
const mh3Ok = L => L && !L.frozen && STATE === 'play' && !L.mhz && !L.mhDrain;

// =====================================================================
//  後園 · the sprinkler, close up (the jet's handled for the rest in updSprinkler)
// =====================================================================
const MH3_SPRAY = 72;
function mh3SprayTick(dt, L) {
  const S = YS.spr, o = HX.id.otap; if (!S || (o && !o.on) || !mh3Ok(L) || L.pos.y > GY + 14) return;
  const dx = Math.sin(S.a), dz = Math.cos(S.a), rx = L.pos.x - S.p.x, rz = L.pos.z - S.p.z, d = Math.hypot(rx, rz);
  if (d < 16 || d > MH3_SPRAY || (rx * dx + rz * dz) / d < .985) return;
  for (let i = 0; i < 14; i++) emit(V3(L.pos.x, L.pos.y + 2, L.pos.z), V3(dx * R(40, 90) + R(-20, 20), R(20, 60), dz * R(40, 90) + R(-20, 20)), new THREE.Color(.6, .78, .95), R(.2, .4), R(.5, 1), 160, 0);
  nz(.3, 1400, .8, .16, 'bandpass');
  mhThrow(L, V3(dx * 95 + R(-8, 8), 88, dz * 95 + R(-8, 8)), 'spray', o && o.by && o.by !== L.id ? o.by : null, { kill: true }); toast('射中咗！', 1.2);
}

// =====================================================================
//  後園 · 陳伯's bug zapper, on the deck by the cat flap
// =====================================================================
function mh3BuildZapper(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.noSolid = true; LV.add(g);
  const blk = new THREE.MeshPhysicalMaterial({ color: 0x1e2024, roughness: .35, clearcoat: .6 }), steel = new THREE.MeshStandardMaterial({ color: 0x9aa2aa, metalness: .85, roughness: .3 });
  const add = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.castShadow = true; q.receiveShadow = true; g.add(q); return q; };
  add(new THREE.CylinderGeometry(7.6, 8.2, 2.4, 32), blk, 0, 1.2, 0);                                  // the tray (with its dead bugs)
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = R(1, 5.5); const b = add(new THREE.SphereGeometry(R(.3, .55), 6, 5), new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: .9 }), Math.cos(a) * r, 2.5, Math.sin(a) * r); b.scale.y = .5; }
  add(new THREE.CylinderGeometry(7.6, 7.6, 2.6, 32), blk, 0, 27.3, 0);                                  // the cap, a dome, the hanging ring
  { const d = add(new THREE.SphereGeometry(7.6, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), blk, 0, 28.6, 0); d.scale.y = .42; }
  { const r = add(new THREE.TorusGeometry(2.4, .45, 8, 24), steel, 0, 33.2, 0); r.rotation.y = .4; }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.BoxGeometry(1, 24, 1), blk, Math.cos(a) * 7.1, 14, Math.sin(a) * 7.1); }
  // the grid: a fine mesh of wires (drawn), round the glowing tube
  const [gc, gx] = cnv(128, 128); gx.clearRect(0, 0, 128, 128); gx.strokeStyle = 'rgba(205,212,220,1)'; gx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 8) { gx.beginPath(); gx.moveTo(i, 0); gx.lineTo(i, 128); gx.stroke(); } for (let j = 0; j <= 128; j += 16) { gx.beginPath(); gx.moveTo(0, j); gx.lineTo(128, j); gx.stroke(); }
  const gt = tex(gc); gt.repeat.set(10, 3);
  add(new THREE.CylinderGeometry(6.4, 6.4, 24, 40, 1, true), new THREE.MeshStandardMaterial({ map: gt, alphaMap: gt, transparent: true, alphaTest: .35, metalness: .8, roughness: .35, side: THREE.DoubleSide }), 0, 14, 0).castShadow = false;
  const tube = add(new THREE.CylinderGeometry(2.6, 2.6, 22, 24), new THREE.MeshStandardMaterial({ color: 0x7a80ff, emissive: 0x4a4cff, emissiveIntensity: 1.5, roughness: .2 }), 0, 14, 0); tube.castShadow = false;
  cols.push({ t: 'c', x, z, r: 7.8, y0: y, y1: y + 29.5 });
  MH3.zap = { g, p: V3(x, y, z), tube, nextZ: R(2, 5), flick: 0 };
}
function mh3ZapFx(p, big) {
  const n = big ? 34 : 10; for (let i = 0; i < n; i++) emit(p.clone(), V3(R(-30, 30), R(-10, 40), R(-30, 30)).multiplyScalar(big ? 1.4 : .7), new THREE.Color(R(1.4, 2.2), R(1.6, 2.4), 3.2), R(.12, .3), R(.15, .45), 60, 2);
  const v = clamp(1.2 - camera.position.distanceTo(p) / 380, .1, 1); nz(big ? .32 : .07, 3600, 1.2, (big ? .3 : .12) * v, 'bandpass'); tone(big ? 220 : 1800, big ? 90 : 900, big ? .3 : .05, (big ? .12 : .05) * v, 'sawtooth');
}
function mh3ZapTick(dt, L) {
  const Z = MH3.zap; if (!Z) return;
  // now and then a bug flies in: a crackle and a flash
  Z.flick = Math.max(0, Z.flick - dt * 6); Z.tube.material.emissiveIntensity = 1.5 + Z.flick * 3 + Math.sin(T * 50) * .06;
  if ((Z.nextZ -= dt) <= 0) { Z.nextZ = R(3, 8); Z.flick = 1; const a = R(0, 6.28); mh3ZapFx(V3(Z.p.x + Math.cos(a) * 6.6, Z.p.y + R(6, 24), Z.p.z + Math.sin(a) * 6.6), false); }
  if (!mh3Ok(L)) return;
  const d = Math.hypot(L.pos.x - Z.p.x, L.pos.z - Z.p.z);
  if (d < 7.8 + L.r + .7 && L.pos.y < Z.p.y + 27 && L.pos.y + L.h > Z.p.y + 2.5) {
    Z.flick = 1; const at = V3(L.pos.x, L.pos.y + L.h * .5, L.pos.z); mh3ZapFx(at, true); mh3ZapFx(at, true); cam.shake = Math.max(cam.shake || 0, .35);
    for (let i = 0; i < 12; i++) emit(at.clone(), V3(R(-6, 6), R(10, 22), R(-6, 6)), new THREE.Color(.25, .24, .23), R(.6, 1.1), R(1, 2), -8, 1.2);   // (smoke)
    mhPreSnap(L, 0); L.vel.set((L.pos.x - Z.p.x) / d * 30, 20, (L.pos.z - Z.p.z) / d * 30); toyFreeze('zap');
  }
}

// =====================================================================
//  馬路 · storm drains: the gaps in the grating are wider than you are
// =====================================================================
function mh3BuildDrain(x0, x1, existing) {
  const z0 = 801, z1 = 828, dark = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .9 }), metal = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: .7, roughness: .55 });
  if (!existing) {
    box(x0, x1, RY, RY + .3, z0, z1, dark, { col: false, cast: false });
    box(x0 - 1.5, x1 + 1.5, RY + .3, RY + .55, z0 - 1.5, z0, metal, { col: false, cast: false }); box(x0 - 1.5, x1 + 1.5, RY + .3, RY + .55, z1, z1 + 1.5, metal, { col: false, cast: false });
    for (let x = x0 + 4; x < x1 - 1; x += 6) box(x, x + 2, RY + .3, RY + .55, z0 + 1, z1 - 1, metal, { col: false, cast: false });
    for (const x of [x0 - 1.5, x1]) box(x, x + 1.5, RY + .3, RY + .55, z0, z1, metal, { col: false, cast: false });
  }
  MH3.drains.push({ x0: x0 + 1, x1: x1 - 1, z0: z0 + 2, z1: z1 - 2 });
}
function mh3DrainTick(dt, L) {
  if (L && L.mhDrain) {   // sinking through the gap
    const D = L.mhDrain; D.t += dt; L.vel.set(0, 0, 0); L.climbing = false; L.mantle = null; L.pos.set(D.x, RY - D.t * D.t * 140, D.z);
    if (D.t > .55) { L.mhDrain = null; L.pos.set(D.x, RY + .6, D.z); toyFreeze('drain'); }
    return;
  }
  if (!mh3Ok(L) || L.pos.y > RY + 2.5) return;
  for (const D of MH3.drains) if (L.pos.x > D.x0 && L.pos.x < D.x1 && L.pos.z > D.z0 && L.pos.z < D.z1) {
    const x = D.x0 + Math.round((L.pos.x - D.x0 - 3) / 6) * 6 + 3.5;   // (into the nearest gap)
    mhPreSnap(L, 0); L.mhDrain = { t: 0, x: clamp(x, D.x0 + 2, D.x1 - 2), z: L.pos.z }; tone(300, 120, .3, .08, 'sine'); toast('跌咗落坑渠！', 1.4); return;
  }
}

// =====================================================================
//  公園 · the dogs' ball in flight, and the girl's feet on the swing
// =====================================================================
function mh3BallTick(dt, L) {
  const B = PK.ball; if (!B || !B.air || !mh3Ok(L)) return;
  const sp = B.v.length(); if (sp < 60) return;
  const c = V3(L.pos.x, L.pos.y + L.h * .5, L.pos.z); if (c.distanceTo(B.p) > 3.3 + L.r + L.h * .35) return;
  const hx = B.v.x / sp, hz = B.v.z / sp, hl = Math.hypot(hx, hz) || 1;
  nz(.06, 700, 1, .2, 'lowpass'); SND.thud(.5); mhThrow(L, V3(hx / hl * 85, 92, hz / hl * 85), 'ball', null, { kill: true }); toast('嘭！', 1);
}
function mh3SwingTick(dt, L) {
  const g = PK.kids && PK.kids[0]; if (!g || g.mode !== 'swing' || !g.H.legs) return;
  const A = MH3.ankles, P = MH3.ankPrev;
  g.H.legs.forEach((lg, i) => { if (i > 1) return; P[i].copy(A[i]); (lg.ankle || lg.knee).getWorldPosition(A[i]); });
  if (!mh3Ok(L) || dt <= 0) return;
  for (let i = 0; i < 2; i++) {
    const a = A[i], vz = (a.z - P[i].z) / dt; if (Math.abs(vz) < 50 || P[i].lengthSq() === 0) continue;
    if (Math.abs(L.pos.x - a.x) < 7 + L.r && Math.abs(L.pos.z - a.z) < 6 + L.r && L.pos.y < a.y + 3 && L.pos.y + L.h > a.y - 6) {
      SND.thud(.6); mhThrow(L, V3(R(-14, 14), 96, Math.sign(vz) * 115), 'swing', null, { kill: true }); toast('俾佢一腳踢飛！', 1.3); return;
    }
  }
}

// =====================================================================
//  學校 · the ball at break
// =====================================================================
function mh3FootTick(dt, L) {
  const B = SC.ball; if (!B || !B.m) return;
  const p = B.m.position, v = p.clone().sub(MH3.ballPrev).divideScalar(Math.max(dt, 1e-3)); MH3.ballPrev.copy(p);
  if (SC.phase !== 'recess' || !mh3Ok(L)) return;
  const sp = Math.hypot(v.x, v.z); if (sp < 40 || sp > 2000) return;
  const c = V3(L.pos.x, L.pos.y + L.h * .5, L.pos.z); if (c.distanceTo(p) > 10 + L.r + 1) return;
  SND.thud(.6); mhThrow(L, V3(v.x / sp * 90, 95, v.z / sp * 90), 'football', null, { kill: true }); toast('嘭——！', 1.2);
}

// =====================================================================
//  學校 · paper planes in lessons (the host throws them; everyone flies them the same way)
// =====================================================================
function mh3BuildPlanes() {
  // a dart: two wings either side of a keel, folded from lined paper
  const [pc, px] = cnv(64, 64); px.fillStyle = '#fbfaf5'; px.fillRect(0, 0, 64, 64); px.strokeStyle = 'rgba(90,130,200,.35)'; px.lineWidth = 1; for (let y = 6; y < 64; y += 8) { px.beginPath(); px.moveTo(0, y); px.lineTo(64, y); px.stroke(); }
  px.strokeStyle = 'rgba(220,90,90,.4)'; px.beginPath(); px.moveTo(12, 0); px.lineTo(12, 64); px.stroke();
  const pm = new THREE.MeshStandardMaterial({ map: tex(pc), roughness: .85, side: THREE.DoubleSide });
  const geo = new THREE.BufferGeometry(), L = 20, W = 8.5, K = 3;
  const v = [0, 0, L / 2, -W, .9, -L / 2, 0, 0, -L / 2,   0, 0, L / 2, 0, 0, -L / 2, W, .9, -L / 2,   0, 0, L / 2, 0, -K, -L / 2 + 1, 0, 0, -L / 2];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([.5, 1, 0, 0, .5, 0, .5, 1, .5, 0, 1, 0, .5, 1, .3, .1, .5, 0], 2)); geo.computeVertexNormals();
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, pm); m.castShadow = true; m.visible = false; m.userData.noSolid = true; LV.add(m); MH3.planes.push({ m, on: false, t: 0, dur: 1, a: V3(), b: V3(), rest: 0, near: false }); }
}
function mh3PlaneLaunch(a, b, dur) {
  const P = MH3.planes.find(q => !q.on && q.rest <= 0) || MH3.planes.reduce((x, y) => (x.rest < y.rest ? x : y));
  P.on = true; P.t = 0; P.dur = dur; P.a.set(...a); P.b.set(...b); P.rest = 0; P.near = false; P.m.visible = true;
}
function mh3PlaneTick(dt, L) {
  if (!MH3.planes.length) return;
  // (host) throw one now and then, while the teacher writes on the board and one of us is in the room
  if (mhAuth() && SC.phase === 'class' && SC.tch && SC.tch.mode === 'write' && STATE === 'play') {
    const inRoom = playerChars().some(C => C.pos.x > SC_CLASS.x0 && C.pos.x < SC_CLASS.x1 && C.pos.z > SC_CLASS.z0 && C.pos.z < SC_CLASS.z1);
    if (inRoom && (MH3.planeT -= dt) <= 0 && SC.seats && SC.seats.length > 2) {
      MH3.planeT = R(7, 13);
      const s0 = SC.seats[Math.floor(rnd() * SC.seats.length)]; let s1 = s0; for (let k = 0; k < 8 && Math.hypot(s1.x - s0.x, s1.z - s0.z) < 150; k++) s1 = SC.seats[Math.floor(rnd() * SC.seats.length)];
      if (s1 !== s0) { const a = [s0.x - 6, GY + 100, s0.z + R(-8, 8)], b = [s1.x - 40 + R(-10, 10), GY + 68.5, s1.z + R(-14, 14)], dur = +(Math.hypot(b[0] - a[0], b[2] - a[2]) / 165).toFixed(2);
        mh3PlaneThrow(a, b, dur); }
    }
  }
  const q = new THREE.Quaternion(), fw = V3(0, 0, 1);
  for (const P of MH3.planes) {
    if (!P.on) { if (P.rest > 0 && (P.rest -= dt) <= 0) P.m.visible = false; continue; }
    P.t += dt / P.dur; const t = Math.min(1, P.t), p = V3().lerpVectors(P.a, P.b, t); p.y = lerp(P.a.y, P.b.y, 1 - (1 - t) * (1 - t) * (1 - t));   // (drops fast, then skims the desks for the last part of its glide)
    const dir = P.b.clone().sub(P.a).normalize(); dir.y = -.55 * (1 - t) * (1 - t) - .04; dir.normalize();
    P.m.position.copy(p); q.setFromUnitVectors(fw, dir); P.m.quaternion.copy(q); P.m.rotateZ(Math.sin(t * 9) * .25 * (1 - t));
    if (!P.near && camera.position.distanceTo(p) < 120) { P.near = true; nz(.5, 2600, .7, .05, 'highpass'); }
    if (t >= 1) { P.on = false; P.rest = 9; P.m.position.copy(P.b).y += .4; P.m.rotation.set(.02, Math.atan2(dir.x, dir.z), .35); continue; }
    if (mh3Ok(L) && V3(L.pos.x, L.pos.y + L.h * .5, L.pos.z).distanceTo(p) < 7 + L.r) {
      mhThrow(L, V3(dir.x * 75, 55, dir.z * 75), 'plane', null, { tumble: .6 }); toast('紙飛機！', 1.2);
    }
  }
}
function mh3PlaneThrow(a, b, dur) { mh3PlaneLaunch(a, b, dur); if (NET.on) nsend({ t: 'mh', k: 'pln', a: a.map(v => +v.toFixed(1)), b: b.map(v => +v.toFixed(1)), d: dur }); }
function mh3Net(d) { if (d.k === 'pln') mh3PlaneLaunch(d.a, d.b, d.d); }
