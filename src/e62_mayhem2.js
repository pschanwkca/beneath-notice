// =====================================================================
//  意外 2 · the rest of the house gets its own ways to go wrong
//  · 洗衣機 (the utility room): the drum door stands open with a sweet inside. The panel counts down to the
//    next wash by itself, and anyone can press start (or stop) — the door swings shut on whoever's in the
//    drum: fill, spin, and out comes a toy. Standing on top while it spins shakes you off.
//  · 彩虹圈 on the landing: bump it (or wait — it's balanced on the edge) and it walks itself down the
//    stairs, step by step, knocking whoever's climbing back down to the bottom.
//  · 玩具火車 on her rug: a battery train going round and round. It throws you clean off the rug; its
//    switch box is by the track.
//  · 番梘 in the bathroom: one in the dish on the back of the sink, one on the floor on the way to the toilet.
//    Step on it and you're skating — off the sink's edge, or into the wall.
//  Online: the host runs the washer, the train and the slinky; whoever it happens to plays it out (e61).
// =====================================================================
const MH2 = { wash: null, slk: null, train: null, soaps: [], net: null };
const MH2_RISE = 300 / 16, MH2_RUN = 220 / 16;

// ---------- built with the kitchen (from mhZone) ----------
function mh2Zone(id) {
  if (id !== 'kitchen') return;
  mh2WashArm();
  mh2BuildSlinky();
  mh2BuildTrain();
  mh2BuildSoap(233, 84, -463.5, .6, true);  // the dish on the back corner of the sink
  mh2BuildSoap(322, 0, -372, 2.2, false);   // on the floor, on the way from the door to the toilet
}
const mh2Vol = p => clamp(1.2 - camera.position.distanceTo(p) / 420, .08, 1);

// =====================================================================
//  洗衣機 — built with the utility room (e44), whether or not there's any mayhem
// =====================================================================
function mh2BuildWasher() {
  const X0 = 474, X1 = 546, Z0 = -474, Z1 = -404, H = 84, cz = -439, cy = 40, R0 = 13;
  const g = new THREE.Group(); g.userData.noSolid = true; LV.add(g);
  const en = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, roughness: .32, clearcoat: .8, clearcoatRoughness: .2 });
  const top = new THREE.MeshPhysicalMaterial({ color: 0xe6e6e0, roughness: .45, clearcoat: .4 });
  const grey = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: .6, roughness: .32 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: .5 });
  const bx = (x0, x1, y0, y1, z0, z1, m, col = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; g.add(b); if (col) cols.push({ t: 'b', x0, x1, y0, y1, z0, z1 }); return b; };
  // the body, round a square hole for the drum
  const hy0 = cy - R0, hy1 = cy + R0, hz0 = cz - R0, hz1 = cz + R0;
  bx(X0, 500, 0, H, Z0, Z1, en); bx(500, X1, 0, hy0, Z0, Z1, en); bx(500, X1, hy1, H, Z0, Z1, en);
  bx(500, X1, hy0, hy1, Z0, hz0, en); bx(500, X1, hy0, hy1, hz1, Z1, en);
  bx(X0 - .2, X1 + .2, H, H + 2, Z0 - .2, Z1 + .2, top);
  // the round front round the hole (its corners are solid too)
  { const s = new THREE.Shape(); s.moveTo(-R0, -R0); s.lineTo(R0, -R0); s.lineTo(R0, R0); s.lineTo(-R0, R0); s.lineTo(-R0, -R0);
    const h = new THREE.Path(); h.absarc(0, 0, R0 - .3, 0, Math.PI * 2, true); s.holes.push(h);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(s, 32), en); f.rotation.y = Math.PI / 2; f.position.set(X1 + .02, cy, cz); g.add(f);
    for (const [sy, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) cols.push({ t: 'b', x0: X1 - 6, x1: X1, y0: sy < 0 ? hy0 : hy1 - 3.6, y1: sy < 0 ? hy0 + 3.6 : hy1, z0: sz < 0 ? hz0 : hz1 - 3.6, z1: sz < 0 ? hz0 + 3.6 : hz1, noRay: true }); }
  // a grey gasket ring round the opening
  { const gk = new THREE.Mesh(new THREE.TorusGeometry(R0 - .2, 1.1, 10, 40), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: .7 })); gk.rotation.y = Math.PI / 2; gk.position.set(X1 - .6, cy, cz); g.add(gk); }
  // the drum: perforated steel, turning about the machine's depth
  const [dc, dx] = cnv(128, 128); dx.fillStyle = '#c9ced3'; dx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const px = i * 16 + 8 + (j % 2) * 8, py = j * 16 + 8; dx.fillStyle = '#5a6068'; dx.beginPath(); dx.arc(px % 128, py, 2.4, 0, 7); dx.fill(); dx.fillStyle = 'rgba(255,255,255,.45)'; dx.beginPath(); dx.arc(px % 128 - .8, py - .8, 1, 0, 7); dx.fill(); }
  const dtex = tex(dc); dtex.repeat.set(6, 3);
  const dm = new THREE.MeshStandardMaterial({ map: dtex, metalness: .75, roughness: .34, side: THREE.DoubleSide });
  const drum = new THREE.Group(); drum.position.set(523, cy, cz); g.add(drum);
  { const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R0 - .4, R0 - .4, 44, 36, 1, true), dm); cyl.rotation.z = Math.PI / 2; drum.add(cyl);
    const back = new THREE.Mesh(new THREE.CircleGeometry(R0 - .4, 36), dm); back.rotation.y = Math.PI / 2; back.position.x = -21.6; drum.add(back);
    for (let k = 0; k < 3; k++) { const p = new THREE.Group(); p.rotation.x = k * 2.094; drum.add(p); const pd = new THREE.Mesh(new THREE.BoxGeometry(40, 2.2, 3.2), grey); pd.position.y = -(R0 - 1.6); p.add(pd); } }
  // the water (seen through the glass)
  const wm = new THREE.MeshPhysicalMaterial({ color: 0x8ec8e8, roughness: .08, transparent: true, opacity: .55, clearcoat: 1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wm); water.rotation.x = -Math.PI / 2; water.visible = false; g.add(water);
  const fm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .6, transparent: true, opacity: .92, sheen: .5 }), foam = []; for (let i = 0; i < 16; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(R(.8, 1.7), 10, 8), fm); f.scale.y = .7; f.visible = false; g.add(f); foam.push(f); }
  // the door: hinged on its left, glass bulging out of a chrome ring
  const door = new THREE.Group(); door.position.set(X1 + 1.6, cy, cz - R0 - 2.6); g.add(door);
  const leaf = new THREE.Group(); leaf.position.z = R0 + 2.6; door.add(leaf);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(R0 + .9, 2.1, 12, 48), new THREE.MeshPhysicalMaterial({ color: 0xdfe3e6, metalness: .55, roughness: .25, clearcoat: .8 })); ring.rotation.y = Math.PI / 2; leaf.add(ring);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R0 - .9, .9, 8, 40), dark); inner.rotation.y = Math.PI / 2; inner.position.x = .4; leaf.add(inner);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 10, 0, Math.PI * 2, 0, .63), new THREE.MeshPhysicalMaterial({ color: 0xa8c4d4, roughness: .04, metalness: .1, transparent: true, opacity: .32, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
    gl.rotation.z = -Math.PI / 2; gl.position.x = -22 * Math.cos(.63) + .6; gl.renderOrder = 2; leaf.add(gl);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9, 3), new THREE.MeshPhysicalMaterial({ color: 0xc8ccd0, metalness: .7, roughness: .25 })); hd.position.set(1.4, 0, R0 + 1.6); leaf.add(hd); }
  const dcol = { t: 'b', x0: X1, x1: X1 + 3.5, y0: hy0 - 1, y1: hy1 + 1, z0: hz0 - 1, z1: hz1 + 1 }; cols.push(dcol);
  // the panel along the top front: soap drawer, the programme dial, the clock, start
  bx(X1 - 1, X1 + .5, 72, 82.5, Z0 + 2, Z0 + 22, top, false);   // the detergent drawer
  bx(X1 + .4, X1 + .9, 76, 78, Z0 + 8, Z0 + 16, grey, false);
  const dial = new THREE.Group(); dial.position.set(X1 + .2, 77, -446); g.add(dial);
  { const k = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 2.2, 32), new THREE.MeshPhysicalMaterial({ color: 0xf8f8f6, roughness: .25, clearcoat: .8 })); k.rotation.z = Math.PI / 2; k.position.x = 1.1; dial.add(k);
    const n = new THREE.Mesh(new THREE.BoxGeometry(.6, 1, 4.6), grey); n.position.x = 2.3; n.position.z = 1.6; dial.add(n);
    for (let i = 0; i < 10; i++) { const a = -2.4 + i * .53, d = new THREE.Mesh(new THREE.CircleGeometry(.36, 8), new THREE.MeshStandardMaterial({ color: i % 3 ? 0x9aa0a8 : 0x2f6fd8 })); d.rotation.y = Math.PI / 2; d.position.set(X1 + .05, 77 + Math.sin(a) * 6.2, -446 + Math.cos(a) * 6.2); g.add(d); } }
  const [lc, lx] = cnv(128, 48); const ltex = tex(lc); ltex.anisotropy = 4;
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(13, 5), new THREE.MeshStandardMaterial({ map: ltex, emissive: 0xffffff, emissiveMap: ltex, emissiveIntensity: .9, roughness: .3 })); lcd.rotation.y = Math.PI / 2; lcd.position.set(X1 + .08, 77.4, -428); g.add(lcd);
  bx(X1 - .2, X1 + .06, 74.4, 80.4, -435.4, -420.6, dark, false);
  const start = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.2, 24), new THREE.MeshPhysicalMaterial({ color: 0xf2f2ee, roughness: .3, clearcoat: .6 })); start.rotation.z = Math.PI / 2; start.position.set(X1 + .5, 77, -413.5); g.add(start);
  const sled = new THREE.Mesh(new THREE.TorusGeometry(2.3, .3, 6, 24), new THREE.MeshStandardMaterial({ color: 0x40d070, emissive: 0x40d070, emissiveIntensity: 0 })); sled.rotation.y = Math.PI / 2; sled.position.set(X1 + .3, 77, -413.5); g.add(sled);
  for (const z of [-418.5, -408.5]) bx(X1 - .2, X1 + .6, 76, 78, z - 1.4, z + 1.4, grey, false);
  // feet, and the detergent bottle that lives on top
  for (const [x, z] of [[X0 + 5, Z0 + 5], [X0 + 5, Z1 - 5], [X1 - 5, Z0 + 5], [X1 - 5, Z1 - 5]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 1.4, 14), dark); f.position.set(x, .3, z); g.add(f); }
  cyl(530, -416, 4.5, 86, 104, new THREE.MeshPhysicalMaterial({ color: 0x3a8ad8, roughness: .3, clearcoat: .6 }));
  { const cap = mesh(new THREE.CylinderGeometry(2.6, 2.8, 3, 16), new THREE.MeshPhysicalMaterial({ color: 0xf2f2f2, roughness: .35, clearcoat: .5 }), 530, 105.5, -416); cap.userData.noSolid = true; }
  g.traverse(q => { if (q.isMesh) { if (q !== water && !foam.includes(q)) q.castShadow = true; q.receiveShadow = true; } });
  MH2.wash = { g, door, drum, water, foam, dcol, dial, lcd: { c: lc, x: lx, t: ltex, last: '' }, start: sled, X0, X1, Z0, Z1, H, cz, cy, R0,
    st: 'idle', t: 0, cd: 95, spin: 0, doorA: 1.9, shakeT: 0, hum: 0, o: null, by: null, armed: false };
  door.rotation.y = 1.9; dcol.y0 = -999; dcol.y1 = -998;
  mh2WashClock(true);
}
// the hazard half: its switch, and a sweet in the drum (only with the rest of the mayhem)
function mh2WashArm() {
  const W = MH2.wash; if (!W || W.armed) return; W.armed = true;
  W.o = hxAdd({ id: 'washer', name: '洗衣機', kind: 'mh2', lv: 'any', quiet: true, p: V3(W.X1 + 2, 80, -413.5), r: 15, on: false, verb: ['停洗衣機', '開動洗衣機'] });
  mhBuildCandy(518, W.cy - W.R0 + .4, W.cz, Math.floor(mhRng(63)() * MH_COL.length), .3);
}
const MH2_WASH = { close: .7, fill: 2.6, spin: 8.6, drain: 9.6, open: 10.4 };
function mh2Apply(o, quiet) {
  if (o.id === 'washer') { const W = MH2.wash; if (!W) return;
    if (o.on) { if (W.st !== 'run') { W.st = 'run'; W.t = 0; W.by = o.by || null; if (!quiet) { tone(1320, 1320, .07, .12 * mh2Vol(W.g.position.clone().set(546, 77, -430)), 'square'); tone(1760, 1760, .07, .1, 'square', .1); } } }
    else if (W.st === 'run') { W.st = 'stop'; W.t = Math.max(W.t, MH2_WASH.drain); W.by = null; } }
  if (o.id === 'train' && MH2.train) { MH2.train.on = o.on; MH2.train.by = o.on ? (o.by || null) : null; }
}
// (host) where the washer is in its cycle, and the clock on the panel
function mh2WashTick(dt, L) {
  const W = MH2.wash; if (!W || !W.armed || !ZONES.kitchen.near) return;
  const S = MH2_WASH, p0 = V3(530, 40, -439);
  if (W.st === 'idle') { if (mhAuth() && STATE === 'play') { W.cd -= dt; if (W.cd <= 0) { W.cd = R(80, 120); hxSet(W.o, true, 'timer'); } } }
  else {
    W.t += dt;
    if (W.st === 'run' && W.t >= S.open && mhAuth()) { hxSet(W.o, false, 'auto'); W.st = 'idle'; }
    if (W.st === 'stop' && W.t >= S.open) W.st = 'idle';
  }
  const run = W.st !== 'idle', t = W.t;
  // the door: shut from close until drain, then open again
  const shut = run && t > .05 && t < (W.st === 'stop' ? S.drain + .2 : S.drain + .4);
  const want = shut ? 0 : 1.9; const was = W.doorA; W.doorA = damp(W.doorA, want, shut ? 9 : 4, dt); W.door.rotation.y = W.doorA;
  if (was > .3 && W.doorA <= .3) { nz(.08, 500, 1, .25 * mh2Vol(p0), 'lowpass'); SND.thud(.3 * mh2Vol(p0)); }
  const closed = W.doorA < .5; W.dcol.y0 = closed ? W.cy - W.R0 - 1 : -999; W.dcol.y1 = closed ? W.cy + W.R0 + 1 : -998;
  // water and spin
  const fill = !run ? 0 : t < S.close ? 0 : t < S.fill ? (t - S.close) / (S.fill - S.close) : t < S.spin ? 1 : t < S.drain ? 1 - (t - S.spin) / (S.drain - S.spin) : 0;
  const spin = !run || W.st === 'stop' ? 0 : t < S.fill ? 1.2 : t < S.fill + 1.4 ? lerp(1.2, 16, (t - S.fill) / 1.4) : t < S.spin - .8 ? 16 + Math.sin(t * 2) * 1.5 : t < S.spin ? 16 * (S.spin - t) / .8 : 0;
  W.spin = damp(W.spin, spin, 3, dt); W.drum.rotation.x += W.spin * dt;
  const wy = W.cy - W.R0 + .5 + fill * 9.5, hw = Math.sqrt(Math.max(0, W.R0 * W.R0 - (wy - W.cy) ** 2)) - .6;
  W.water.visible = fill > .02; if (W.water.visible) { W.water.scale.set(42, hw * 2, 1); W.water.position.set(523 + Math.sin(T * 7) * .3, wy + Math.sin(T * 9) * .25 * (W.spin / 16), W.cz); }
  W.foam.forEach((f, i) => { f.visible = fill > .3; if (!f.visible) return; const a = T * (1 + W.spin * .25) + i * 1.7; f.position.set(533 + (i % 4) * 3.4, wy + .4 + Math.abs(Math.sin(a)) * .6, W.cz + Math.sin(i * 2.3 + T * W.spin * .05) * hw * .75); });   // (suds, mostly by the glass)
  const sh = W.spin > 6 ? (W.spin - 6) / 10 : 0; W.g.position.set(Math.sin(T * 61) * .35 * sh, Math.abs(Math.sin(T * 47)) * .25 * sh, Math.sin(T * 53) * .3 * sh);
  W.dial.rotation.x = -(run ? Math.min(1, t / S.open) : 0) * 4.8; W.start.material.emissiveIntensity = run ? 1.4 + Math.sin(T * 6) * .6 : 0;
  if (run && (W.hum -= dt) < 0) { W.hum = .3; const v = mh2Vol(p0); nz(.32, 120 + W.spin * 30, .8, (.05 + W.spin * .012) * v, 'lowpass'); }
  mh2WashClock(false);
  if (!run) for (const C of party) if (C.mhWash && C !== leader) { C.mhWash = null; C.flRoll = 0; }   // (switched away from while shut in: let go once the cycle's over)
  if (!L || STATE !== 'play') return;
  // shut in the drum
  const inDrum = C => C.pos.x > 500 && C.pos.x < 547 && C.pos.y < W.cy + 6 && C.pos.y > W.cy - W.R0 - 2 && Math.abs(C.pos.z - W.cz) < W.R0;
  if (L.mhWash) {
    if (L.frozen) { L.mhWash = null; return; }
    if (!run || W.st === 'stop' || W.doorA > .6) { L.mhWash = null; L.flRoll = 0; L.pos.set(552, 0, W.cz + R(-4, 4)); L.vel.set(0, 0, 0); if (W.st === 'stop') toast('幸好！有人停了洗衣機', 2.2); return; }
    const a = (L.mhWash.a += dt * W.spin * .8); L.pos.set(523, W.cy - W.R0 + .6 + Math.max(0, Math.sin(a)) * 4 * Math.min(1, W.spin / 8), W.cz + Math.cos(a) * 3 * Math.min(1, W.spin / 8));
    L.vel.set(0, 0, 0); L.tumble = 1; L.climbing = false; L.mantle = null; L.flRoll = W.spin > 2 ? (L.flRoll || 0) + dt * W.spin * .7 : 0; cam.shake = Math.max(cam.shake || 0, .02 + .03 * sh);
    if (t >= S.spin - .25) { const by = L.mhWash.by; L.mhWash = null; mhPreSnap(L, 0); L.flRoll = 0; mhLater(.5, () => { if (L.frozen || L !== leader) return; L.pos.set(556, 0, W.cz + R(-5, 5)); L.vel.set(0, 0, 0); L.mhBy = by; toyFreeze('wash'); }); }
    return;
  }
  if (run && W.st === 'run' && W.doorA < .5 && t < S.spin - .5 && inDrum(L)) { L.mhWash = { a: 0, by: W.by && W.by !== L.id ? W.by : null }; toast('門關上了！！', 1.6); }
  // standing on top while it spins
  if (W.spin > 8 && L.grounded && !L.mhz && L.pos.x > W.X0 && L.pos.x < W.X1 && L.pos.z > W.Z0 && L.pos.z < W.Z1 && Math.abs(L.pos.y - W.H - 2) < 2.5) {
    W.shakeT -= dt; if (W.shakeT <= 0) { W.shakeT = R(.4, .75); let ox = L.pos.x - 510, oz = L.pos.z - W.cz; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol; const a = R(-.9, .9), c = Math.cos(a), s = Math.sin(a), sp = R(45, 70) * (W.spin / 16);   // (walked off it, a jolt at a time)
      mhThrow(L, V3((ox * c - oz * s) * sp, R(28, 42), (ox * s + oz * c) * sp), 'shake', W.by && W.by !== L.id ? W.by : null, { tumble: .45 }); }
  }
}
function mh2WashClock(force) {
  const W = MH2.wash, D = W.lcd, run = W.st !== 'idle';
  const sec = run ? Math.max(0, Math.ceil(MH2_WASH.open - W.t)) : Math.max(0, Math.ceil(W.cd)), txt = (W.armed ? '' : '-') + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  const key = txt + (run ? 'r' : 'i'); if (!force && key === D.last) return; D.last = key;
  const x = D.x; x.fillStyle = '#0c1612'; x.fillRect(0, 0, 128, 48);
  x.font = '700 27px "SF Mono",Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(80,255,170,.08)'; x.fillText('8:88', 68, 30);
  x.fillStyle = run ? '#ffb347' : '#5dffb0'; x.shadowColor = x.fillStyle; x.shadowBlur = 8; x.fillText(W.armed ? txt : '0:00', 68, 30); x.shadowBlur = 0;
  x.fillStyle = run ? '#ffb347' : 'rgba(93,255,176,.5)'; x.font = '700 8px system-ui,sans-serif'; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(run ? 'WASH' : 'DELAY', 7, 3);
  x.beginPath(); x.arc(118, 7, 2.2, 0, 7); x.fill();   // (a little status light)
  D.t.needsUpdate = true;
}

// =====================================================================
//  彩虹圈 — a rainbow slinky balanced on the top step
// =====================================================================
function mh2SlkStop(j, lane) {
  if (j <= 0) return V3(lane, 300, -482);
  if (j <= 16) { const i = 16 - j; return V3(lane, (i + 1) * MH2_RISE, -250 - i * MH2_RUN - MH2_RUN / 2); }
  return j === 17 ? V3(lane, 0, -241) : V3(lane, 0, -206);
}
function mh2BuildSlinky() {
  const N = 26, g = new THREE.Group(); g.userData.noSolid = true; LV.add(g); const rings = [];
  const geo = new THREE.TorusGeometry(3.6, .34, 6, 22);
  for (let i = 0; i < N; i++) { const c = new THREE.Color().setHSL(i / N * .86, .85, .56); const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: .9, clearcoatRoughness: .1 })); m.castShadow = true; m.userData.noSolid = true; g.add(m); rings.push(m); }
  MH2.slk = { g, rings, N, mode: 'rest', j: 0, ph: 0, lane: 790, by: null, t: 0, cd: 10, wob: 0, flip: 0, pts: rings.map(() => V3()), hitT: 0 };
  mh2SlkPose(0);
}
// the coil as a curve: one end fixed on its step, the other flipping over onto the next
function mh2SlkPose(dt) {
  const S = MH2.slk, N = S.N, h = 7.4, up = V3(0, 1, 0);
  let base, end, e;   // base: the end standing still; end: the moving one; e: 0 = upright stack, 1 = lying across
  const A = mh2SlkStop(S.j, S.lane), B = mh2SlkStop(S.j + 1, S.lane);
  if (S.mode === 'walk') {
    const p = S.ph;
    if (p < .5) { const u = mh2ss(p / .5); base = A; end = V3().lerpVectors(A.clone().addScaledVector(up, h), B, u).addScaledVector(up, Math.sin(u * Math.PI) * 9); e = Math.sin(Math.min(1, u * 1.25) * Math.PI / 2); }
    else { const u = mh2ss((p - .5) / .5); base = B; end = V3().lerpVectors(A, B.clone().addScaledVector(up, h), u).addScaledVector(up, Math.sin(u * Math.PI) * 7); e = 1 - u; }
  } else { base = A; end = A.clone().addScaledVector(up, h); e = 0; }
  const sep = Math.hypot(end.x - base.x, end.z - base.z), k = 4 + sep * .55;
  const P0 = base, P3 = end, P1 = base.clone().addScaledVector(up, lerp(h * .33, k, e)), P2 = end.clone().addScaledVector(up, lerp(-h * .33, k, e));
  const wob = S.mode === 'wob' ? Math.sin(S.t * 26) * .22 * Math.min(1, S.t * 2) : 0;
  const flip = (S.mode === 'walk' && S.ph >= .5) !== (S.j % 2 === 1);   // (the coil turns over every step: which end is at the bottom swaps)
  const q = new THREE.Quaternion(), z = V3(0, 0, 1), tg = V3();
  for (let i = 0; i < N; i++) {
    const u = (flip ? N - 1 - i : i) / (N - 1), a = 1 - u, b = u;
    const pt = S.pts[i].set(0, 0, 0).addScaledVector(P0, a * a * a).addScaledVector(P1, 3 * a * a * b).addScaledVector(P2, 3 * a * b * b).addScaledVector(P3, b * b * b);
    tg.set(0, 0, 0).addScaledVector(P0, -3 * a * a).addScaledVector(P1, 3 * a * a - 6 * a * b).addScaledVector(P2, 6 * a * b - 3 * b * b).addScaledVector(P3, 3 * b * b);
    if (tg.lengthSq() < 1e-6) tg.copy(up); tg.normalize();
    if (wob) { pt.x += Math.sin(wob) * (pt.y - base.y) * .6; pt.z += (1 - Math.cos(wob)) * (pt.y - base.y) * .4; tg.x += wob * .6; tg.normalize(); }
    const m = S.rings[i]; m.position.copy(pt); q.setFromUnitVectors(z, tg); m.quaternion.copy(q); m.position.y += .36;
  }
}
const mh2ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function mh2SlkStart(by) { const S = MH2.slk; if (!S || S.mode !== 'rest') return; S.mode = 'wob'; S.t = 0; S.by = by || null; S.lane = 772 + Math.random() * 36; }
function mh2SlkTick(dt, L) {
  const S = MH2.slk; if (!S || !ZONES.kitchen.near) return;
  S.t += dt;
  if (mhAuth()) {
    if (S.mode === 'rest') {
      S.cd -= dt;
      const climbing = playerChars().some(C => !C.frozen && C.pos.x > 744 && C.pos.x < 832 && C.pos.z > -462 && C.pos.z < -252 && C.pos.y > 24 && C.pos.y < 280);
      if (S.cd <= 0 && climbing && rnd() < dt * .2) mh2SlkStart(null);
    }
    if (S.mode === 'wob' && S.t > 1.1) { S.mode = 'walk'; S.j = 0; S.ph = 0; S.t = 0; }
    if (S.mode === 'end' && S.t > 16) { const P = mh2SlkStop(18, S.lane); const near = playerChars().some(C => C.pos.distanceTo(P) < 80 || C.pos.distanceTo(V3(790, 300, -482)) < 60); const v = P.clone().sub(camera.position); if (!near && (v.length() > 260 || v.normalize().dot(camera.getWorldDirection(V3())) < .2)) { S.mode = 'rest'; S.j = 0; S.ph = 0; S.cd = R(14, 24); S.lane = 790; } }
  } else if (MH2.net && MH2.net.s) { const [m, j, ph, lane, by] = MH2.net.s, md = ['rest', 'wob', 'walk', 'end'][m]; if (md !== S.mode || (md === 'walk' && Math.abs(j + ph - S.j - S.ph) > .9)) { S.mode = md; S.j = j; S.ph = ph; S.lane = lane; S.by = by || null; if (md === 'wob') S.t = 0; } MH2.net.s = null; }
  if (S.mode === 'walk' && !window.__MHHOLD) {
    const dur = S.j === 0 ? .55 : .4; const was = S.ph; S.ph += dt / dur;
    if (was < .5 && S.ph >= .5 || S.ph >= 1) { const P = mh2SlkStop(S.j + 1, S.lane), v = mh2Vol(P); nz(.035, 2400 + R(-300, 300), 2, .1 * v, 'bandpass'); tone(R(460, 560), 300, .07, .05 * v, 'triangle'); }
    if (S.ph >= 1) { S.ph = 0; S.j++; if (S.j >= 18) { S.mode = 'end'; S.j = 18; S.t = 0; } }
  }
  mh2SlkPose(dt);
  // running into the teammates, and into you
  if (S.mode !== 'walk') { if (S.mode === 'rest' && L && !L.frozen && STATE === 'play' && L.pos.distanceTo(V3(790, 300, -482)) < 7 && L.spd > .5) { if (mhAuth()) mh2SlkStart(L.id); else if (!S.asked || mhNow() - S.asked > 2) { S.asked = mhNow(); nsend({ t: 'mh', k: 'slk', by: L.id }, NET.hostId); } } return; }
  if (!NET.client) for (const C of party) if (C !== leader && !C.frozen && !(NET.on && NET.slots[C.id]) && !C.kb) for (const pt of S.pts) if (Math.hypot(C.pos.x - pt.x, C.pos.z - pt.z) < 5 && Math.abs(C.pos.y + C.h * .5 - pt.y) < C.h * .5 + 3) { folKnock(C, pt.clone(), 1); break; }
  if (!L || L.frozen || STATE !== 'play' || L.mhz) return;
  for (const pt of S.pts) if (Math.hypot(L.pos.x - pt.x, L.pos.z - pt.z) < 3.6 + L.r && Math.abs(L.pos.y + L.h * .5 - pt.y) < L.h * .5 + 3.2) {
    mhThrow(L, V3(R(-14, 14), 52, R(70, 86)), 'slinky', S.by && S.by !== L.id ? S.by : null); toast('彩虹圈撞過來了！', 1.4); break;
  }
}

// =====================================================================
//  玩具火車 — round and round her rug
// =====================================================================
function mh2BuildTrain() {
  const Y = 300, cx = 640, cz = 20, r = 54, g = new THREE.Group(); g.userData.noSolid = true; LV.add(g);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: .85, roughness: .28 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: .75 });
  for (const rr of [r - 4, r + 4]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, .5, 6, 120), steel); t.rotation.x = Math.PI / 2; t.position.set(cx, Y + 1.5, cz); g.add(t); }
  { const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(12, .9, 2.4), wood, 44); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; q.setFromAxisAngle(V3(0, 1, 0), a + Math.PI / 2); m4.compose(V3(cx + Math.sin(a) * r, Y + .75, cz + Math.cos(a) * r), q, V3(1, 1, 1)); sl.setMatrixAt(i, m4); }
    sl.receiveShadow = true; sl.castShadow = true; g.add(sl); }
  const P = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, clearcoatRoughness: .15, ...o });
  const red = P(0xd8463c), blue = P(0x2f6fd8), blk = P(0x1e1f24, { roughness: .45 }), gold = new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: .8, roughness: .3 }), yel = P(0xf2c23a), grn = P(0x3aa856), wht = P(0xfaf7f0);
  const add = (p, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; p.add(q); return q; };
  const wheels = (p, zs) => { for (const z of zs) for (const s of [-1, 1]) { add(p, new THREE.CylinderGeometry(1.5, 1.5, .8, 16), blk, s * 3.4, 1.5, z, 0, 0, Math.PI / 2); add(p, new THREE.CylinderGeometry(.7, .7, .9, 10), red, s * 3.5, 1.5, z, 0, 0, Math.PI / 2); } };
  const cars = [];
  // the engine (local +z is forward)
  { const e = new THREE.Group(); g.add(e); cars.push(e);
    add(e, new THREE.BoxGeometry(7, 1.2, 13), blk, 0, 2.6, 0);
    add(e, new THREE.CylinderGeometry(2.7, 2.7, 8, 24), red, 0, 5.8, 2.2, Math.PI / 2);
    add(e, new THREE.CylinderGeometry(2.75, 2.75, .5, 24), gold, 0, 5.8, 4.2, Math.PI / 2); add(e, new THREE.CylinderGeometry(2.75, 2.75, .5, 24), gold, 0, 5.8, .8, Math.PI / 2);
    add(e, new THREE.CylinderGeometry(2.4, 2.4, .6, 24), blk, 0, 5.8, 6.3, Math.PI / 2);
    add(e, new THREE.CylinderGeometry(.9, .6, 3.4, 14), blk, 0, 9.6, 4.6); add(e, new THREE.CylinderGeometry(1.25, 1.25, .5, 14), gold, 0, 11.4, 4.6);
    add(e, new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 8.5, 1.8);
    add(e, new THREE.BoxGeometry(6.6, 6.4, 4.6), blue, 0, 6.4, -3.6); add(e, new THREE.BoxGeometry(7.6, .7, 5.8), blk, 0, 9.9, -3.6);
    for (const s of [-1, 1]) add(e, new THREE.BoxGeometry(.2, 2.2, 2.4), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffe0a0, emissiveIntensity: .25 }), s * 3.32, 7.2, -3.6);
    add(e, new THREE.ConeGeometry(2.6, 2.4, 4, 1), red, 0, 2.6, 7.4, Math.PI / 2, Math.PI / 4);
    const lamp = add(e, new THREE.SphereGeometry(.8, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff4c0, emissive: 0xffe680, emissiveIntensity: 1.6 }), 0, 5.8, 6.7);
    wheels(e, [4, 0, -4]); e.userData.lamp = lamp; }
  // a wagon of building blocks
  { const w = new THREE.Group(); g.add(w); cars.push(w);
    add(w, new THREE.BoxGeometry(6.6, 1, 10), blk, 0, 2.6, 0);
    add(w, new THREE.BoxGeometry(6.6, 3.4, .5), yel, 0, 4.6, 4.8); add(w, new THREE.BoxGeometry(6.6, 3.4, .5), yel, 0, 4.6, -4.8);
    for (const s of [-1, 1]) add(w, new THREE.BoxGeometry(.5, 3.4, 10), yel, s * 3.05, 4.6, 0);
    [[0xd8463c, -1.4, -2], [0x2f6fd8, 1.2, -1.5], [0x3aa856, 0, 1.8], [0xf2f2ee, -1.6, 2], [0x8a4ad8, 1.5, 2.2]].forEach(([c, x, z], i) => add(w, new THREE.BoxGeometry(2.4, 2.4, 2.4), P(c), x, 5 + (i % 2) * 1.2, z, 0, i * .5));
    wheels(w, [3, -3]); }
  // a carriage with windows
  { const c = new THREE.Group(); g.add(c); cars.push(c);
    add(c, new THREE.BoxGeometry(6.6, 1, 10.5), blk, 0, 2.6, 0);
    add(c, new THREE.BoxGeometry(6.4, 5, 10.2), grn, 0, 5.6, 0); add(c, new THREE.BoxGeometry(7.2, .7, 11.4), wht, 0, 8.4, 0);
    for (const s of [-1, 1]) for (const z of [-3, 0, 3]) add(c, new THREE.BoxGeometry(.2, 2, 2), new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe6b0, emissiveIntensity: .2 }), s * 3.22, 6.3, z);
    wheels(c, [3, -3]); }
  // the battery box with its switch, by the track
  const sw = new THREE.Group(); sw.position.set(cx + r + 16, Y, cz - 8); sw.rotation.y = -.5; g.add(sw);
  add(sw, new THREE.BoxGeometry(9, 4, 6), P(0x2f6fd8), 0, 2, 0); add(sw, new THREE.BoxGeometry(9.4, .6, 6.4), wht, 0, 4.2, 0);
  const lever = add(sw, new THREE.BoxGeometry(1, 4, 1), P(0xd8463c), 1.8, 5.6, 0); const led = add(sw, new THREE.SphereGeometry(.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0x40ff80, emissive: 0x40ff80, emissiveIntensity: 2 }), -2.4, 4.6, 1.6);
  cols.push({ t: 'b', x0: cx + r + 11, x1: cx + r + 21, y0: Y, y1: Y + 4.5, z0: cz - 13, z1: cz - 3 });
  MH2.train = { g, cars, cx, cz, r, Y, a: 1, w: .5, on: true, by: null, lever, led, chuff: 0, puff: 0, toot: 0, o: null, gaps: [0, 13.2, 25] };
  MH2.train.o = hxAdd({ id: 'train', name: '玩具火車開關', kind: 'mh2', lv: 'any', quiet: true, p: V3(cx + r + 16, Y + 5, cz - 8), r: 12, on: true, verb: ['熄火車', '開火車'] });
  mh2TrainPose();
}
function mh2TrainPose() {
  const R0 = MH2.train;
  R0.cars.forEach((c, i) => { const a = R0.a - R0.gaps[i] / R0.r; c.position.set(R0.cx + Math.sin(a) * R0.r, R0.Y, R0.cz + Math.cos(a) * R0.r); c.rotation.y = a + Math.PI / 2; });
  R0.lever.rotation.z = R0.on ? -.5 : .5; R0.led.material.emissiveIntensity = R0.on ? 2 : 0;
}
function mh2TrainTick(dt, L) {
  const R0 = MH2.train; if (!R0 || !ZONES.kitchen.near) return;
  const sp = R0.on ? R0.w : 0; R0.cur = damp(R0.cur || 0, sp, 2.5, dt); R0.a += R0.cur * dt;
  if (!mhAuth() && MH2.net && MH2.net.a !== undefined) { let d = MH2.net.a - R0.a; d = Math.atan2(Math.sin(d), Math.cos(d)); R0.a += d * Math.min(1, dt * 3); }
  mh2TrainPose();
  const E = R0.cars[0], p = E.position, v = mh2Vol(p), moving = R0.cur > .1;
  if (moving && (R0.chuff -= dt) < 0) { R0.chuff = .34 / Math.max(.4, R0.cur / R0.w); nz(.06, 1800, 1.2, .045 * v, 'bandpass'); }
  if (moving && (R0.puff -= dt) < 0) { R0.puff = .16; const f = V3(0, 11.8, 4.6).applyQuaternion(E.quaternion).add(p); emit(f, V3(R(-3, 3), R(10, 16), R(-3, 3)), new THREE.Color(1.5, 1.5, 1.55), R(.5, .9), R(.8, 1.3), -6, 1.4); }
  const lap = Math.floor(R0.a / (Math.PI * 2)); if (moving && lap !== R0.toot) { R0.toot = lap; tone(880, 880, .32, .08 * v, 'triangle'); tone(740, 740, .4, .07 * v, 'triangle', .34); }
  if (!moving) return;
  const hit = C => { for (const c of R0.cars) { const q = c.position, fx = Math.sin(c.rotation.y), fz = Math.cos(c.rotation.y), dx = C.pos.x - q.x, dz = C.pos.z - q.z, along = dx * fx + dz * fz, side = -dx * fz + dz * fx; if (Math.abs(along) < 6.5 + C.r && Math.abs(side) < 3.8 + C.r && C.pos.y - R0.Y < 7) return c; } return null; };
  if (!NET.client) for (const C of party) if (C !== leader && !C.frozen && !(NET.on && NET.slots[C.id]) && !C.kb && hit(C)) folKnock(C, R0.cars[0].position.clone(), 1);
  if (!L || L.frozen || STATE !== 'play' || L.mhz) return;
  const c = hit(L); if (!c) return;
  const fx = Math.sin(c.rotation.y), fz = Math.cos(c.rotation.y), ox = (L.pos.x - R0.cx) / R0.r, oz = (L.pos.z - R0.cz) / R0.r;
  mhThrow(L, V3(fx * 70 + ox * 45, 96, fz * 70 + oz * 45), 'train', R0.by && R0.by !== L.id ? R0.by : null, { kill: true }); tone(880, 880, .2, .1 * v, 'triangle'); toast('嗚嗚——！', 1.2);
}

// =====================================================================
//  番梘 — step on it and you're skating
// =====================================================================
function mh2BuildSoap(x, y, z, rot, dish) {
  if (dish) { const d = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5, 1, 28), new THREE.MeshPhysicalMaterial({ color: 0xbfe0dc, roughness: .2, clearcoat: 1, transparent: true, opacity: .85 })); d.scale.z = .72; d.position.set(x, y + .45, z); d.rotation.y = rot; d.castShadow = d.receiveShadow = true; d.userData.noSolid = true; LV.add(d); }
  const hy = y + (dish ? .9 : 0), g = new THREE.Group(); g.position.set(x, hy, z); g.rotation.y = rot; g.userData.noSolid = true; LV.add(g);
  const sm = new THREE.MeshPhysicalMaterial({ color: dish ? 0xf6c8d4 : 0xf8f0d8, roughness: .22, clearcoat: .9, clearcoatRoughness: .1, sheen: .4 });
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 4.4, 6, 18), sm); bar.rotation.z = Math.PI / 2; bar.scale.set(1, 1.6, 1.15); bar.position.y = 1.5; g.add(bar);
  { const lb = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), new THREE.MeshStandardMaterial({ color: sm.color.clone().multiplyScalar(.86), roughness: .4, transparent: true, opacity: .7 })); lb.rotation.x = -Math.PI / 2; lb.position.y = 3.24; g.add(lb); }   // (the brand pressed into the top)
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(R(.35, .7), 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .55, clearcoat: 1 })); b.position.set(R(-3.4, 3.4), R(.3, 2.6), R(-1.8, 1.8)); g.add(b); }
  g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; q.userData.noSolid = true; } });
  MH2.soaps.push({ g, rot, home: V3(x, hy, z), p: V3(x, hy, z), v: V3(), out: false, t: 0, spin: 0 });
}
function mh2Kick(i, dx, dz, local) {
  const S = MH2.soaps[i]; if (!S || S.out) return; S.out = true; S.t = 0; S.v.set(dx * 120, 18, dz * 120); S.spin = R(-12, 12);
  const v = mh2Vol(S.p); nz(.22, 3200, 1.4, .12 * v, 'highpass'); tone(900, 1500, .18, .05 * v, 'sine');
  if (local && NET.on) nsend({ t: 'mh', k: 'soap', i, d: [+dx.toFixed(3), +dz.toFixed(3)] });
}
function mh2SoapTick(dt, L) {
  if (!MH2.soaps.length || !ZONES.kitchen.near) return;
  MH2.soaps.forEach((S, i) => {
    if (S.out) {
      S.t += dt; const p = S.p, ox = p.x, oz = p.z;
      S.v.y -= 250 * dt; p.addScaledVector(S.v, dt);
      if (solidAt(p.x, p.y + 1.2, p.z)) { p.x = ox; p.z = oz; S.v.x *= -.3; S.v.z *= -.3; }
      const [s] = supportAt(p.x, p.z, .4, p.y + 2); if (p.y < s) { p.y = s; S.v.y = 0; const f = Math.max(0, 1 - dt * 1.4); S.v.x *= f; S.v.z *= f; S.spin *= f; }
      S.g.rotation.y += S.spin * dt; S.g.position.copy(p);
      if (S.t > 22) { S.out = false; S.p.copy(S.home); S.v.set(0, 0, 0); S.g.position.copy(S.home); S.g.rotation.y = S.rot; }
      return;
    }
    if (!L || L.frozen || STATE !== 'play' || L.mhz || !L.grounded) return;
    if (Math.hypot(L.pos.x - S.p.x, L.pos.z - S.p.z) < 4 + L.r && Math.abs(L.pos.y - S.p.y) < 3.4) {
      const hv = Math.hypot(L.vel.x, L.vel.z), dx = hv > 4 ? L.vel.x / hv : Math.sin(L.yaw), dz = hv > 4 ? L.vel.z / hv : Math.cos(L.yaw);
      mh2Kick(i, -dx * .7 + R(-.3, .3), -dz * .7 + R(-.3, .3), true);
      mhThrow(L, V3(dx * 125, 20, dz * 125), 'soap', null, { tumble: .9 }); toast('吱——！踩中肥皂！', 1.4);
    }
  });
}

// =====================================================================
//  per frame (from mhTick) and the network
// =====================================================================
function mh2Tick(dt, L) { mh2WashTick(dt, L); mh2SlkTick(dt, L); mh2TrainTick(dt, L); mh2SoapTick(dt, L); }
function mh2Net(d) {
  if (d.k === 'slk' && mhAuth()) mh2SlkStart(d.by);
  if (d.k === 'soap') mh2Kick(d.i, d.d[0], d.d[1], false);
}
function mh2NetOut(w) {
  const S = MH2.slk, R0 = MH2.train, W = MH2.wash;
  w.m2 = { s: S ? [['rest', 'wob', 'walk', 'end'].indexOf(S.mode), S.j, +S.ph.toFixed(2), +S.lane.toFixed(1), S.by || 0] : null, a: R0 ? +R0.a.toFixed(3) : 0, w: W ? [+W.t.toFixed(2), +W.cd.toFixed(1)] : null };
}
function mh2NetIn(w) {
  const m = w.m2; if (!m) return; MH2.net = { s: m.s, a: m.a };
  const W = MH2.wash; if (W && m.w) { W.cd = m.w[1]; if (W.st !== 'idle' && Math.abs(W.t - m.w[0]) > .5) W.t = m.w[0]; }
}
