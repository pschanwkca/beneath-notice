// =====================================================================
//  意外 · sudden, silly ends (the PEAK kind: a friend there one second, flying the next)
//  · hazards round the house, each one you can see coming once you know it:
//      the toaster on the counter — stand on it and it pops you to the ceiling
//      a desk fan sweeping the counter — it blows you off the edge
//      mousetraps along the walls (with a cube of cheese on the plate…)
//      the robot vacuum doing its rounds of the living room — it sucks you up and spits out a toy
//  · thrown by any of these and landing well below where you started: a toy. Land on your feet: seeing stars
//  · mystery sweets on the floors and counters: five colours, five effects (popping candy, chilli breath that
//    blasts whoever's in front, a burp the whole house hears, coffee, chocolate) — reshuffled every game
//  · every toy is announced (who, how, and a snapshot of the moment) and each chapter ends with an award
//    for the silliest one
//  Online: whoever it happens to plays it out for themselves and tells everyone; the host runs the vacuum
//  and owns the sweets (who ate which, the colours this game).
// =====================================================================
const MH = { fan: null, traps: [], vac: null, toastR: null, toastT: 0, toastOn: 0, toastCd: 0, slices: [], candy: [], seed: 0, cmap: null,
  deaths: [], pre: {}, chap: '', awarded: {}, snapQ: [], ui: false, feedN: 0, built: {} };
const MH_COL = [['紅', 0xe8463c], ['綠', 0x3aa856], ['黃', 0xf2c23a], ['紫', 0x8a4ad8], ['藍', 0x2f6fd8]];
const MH_EFF = ['pop', 'chili', 'burp', 'coffee', 'choc'];
const MH_EFF_NAME = { pop: '跳跳糖', chili: '辣椒糖', burp: '汽水糖', coffee: '咖啡糖', choc: '朱古力' };
const MH_FUN = { vac: 7, toaster: 7, chili: 8, pop: 7, burp: 7, trap: 6, fan: 6, fridge: 4, wash: 9, slinky: 8, train: 7, soap: 7, shake: 6, spray: 7, zap: 8, drain: 6, ball: 7, swing: 8, football: 8, plane: 8 };
const mhRng = sd => { let a = sd >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mhNow = () => performance.now() / 1000;
const MH_LATER = [];
function mhLater(sec, fn) { MH_LATER.push({ t: sec, fn }); }   // (game time, not the wall clock: pauses with the game, and steps with it)
function mhAuth() { return !NET.on || NET.host; }
function mhMap() { const rn = mhRng(MH.seed || 1), e = [...MH_EFF]; for (let i = e.length - 1; i > 0; i--) { const j = Math.floor(rn() * (i + 1)); [e[i], e[j]] = [e[j], e[i]]; } MH.cmap = e; MH.cmapSeed = MH.seed; }

// ---------- building (from each zone's build — e8_world) ----------
function mhZone(id) {
  if (window.__NOMAYHEM || MH.built[id]) return; MH.built[id] = true;
  if (!MH.seed) { MH.seed = 1 + Math.floor(Math.random() * 1e9); mhMap(); }
  if (id === 'kitchen') {
    // the fan: the first clear patch at the left end of the counter, blowing along it
    { let sp = null; for (let x = -288; x < -60 && !sp; x += 6) for (const z of [-214, -206, -198, -190]) { let ok = true; for (let k = 0; k < 9 && ok; k++) { const a = k / 8 * 6.283, rr = k === 8 ? 0 : 12; const [s0] = supportAt(x + Math.cos(a) * rr, z + Math.sin(a) * rr, .4, 130); if (Math.abs(s0 - 90) > 1.2 || solidAt(x + Math.cos(a) * rr, 97, z + Math.sin(a) * rr) || solidAt(x + Math.cos(a) * rr, 115, z + Math.sin(a) * rr)) ok = false; } if (ok) { sp = [x, z]; break; } }
      if (sp) mhBuildFan(sp[0], 90, sp[1], Math.PI / 2 - .45); }   // (sweeping from along the counter to out over its front edge)
    mhTrapsIn({ x0: -300, x1: 296, z0: -236, z1: 236, y: 0 }, 2, 51); mhTrapsIn({ x0: 316, x1: 900, z0: -236, z1: 240, y: 0 }, 1, 52);
    mhBuildVac({ x0: 330, x1: 890, z0: -225, z1: 235 });
    mhCandies([{ x0: -290, x1: 230, z0: -232, z1: -168, y: 90, n: 3 }, { x0: -300, x1: 296, z0: -236, z1: 236, y: 0, n: 3 }, { x0: 316, x1: 900, z0: -236, z1: 240, y: 0, n: 3 }, { x0: 316, x1: 900, z0: -240, z1: 240, y: 300, n: 2, any: true }], 61);
  }
  if (id === 'kitchen') mh2Zone(id);   // (the washer, the slinky, the train, the soap — e62)
  mh3Zone(id);   // (outdoors: yard, road, park, school — e63)
  if (id === 'garage') { mhTrapsIn({ x0: 924, x1: 1448, z0: -258, z1: 300, y: -20 }, 2, 53); mhCandies([{ x0: 924, x1: 1448, z0: -258, z1: 300, y: -20, n: 1 }], 62); }
}
// a clear patch of floor (nothing standing in it, the floor flat under it), near a wall or furniture if asked
function mhSpot(R, rn, r, near, avoid) {
  for (let t = 0; t < 400; t++) {
    const x = R.x0 + r + rn() * (R.x1 - R.x0 - 2 * r), z = R.z0 + r + rn() * (R.z1 - R.z0 - 2 * r);
    const [s] = supportAt(x, z, .4, R.y + 40); if (Math.abs(s - R.y) > (R.any ? 60 : 1)) continue; const y = s;
    let ok = true; for (let k = 0; k < 9 && ok; k++) { const a = k / 8 * 6.283, rr = k === 8 ? 0 : r, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; const [s2] = supportAt(px, pz, .4, y + 3); if (Math.abs(s2 - y) > .6 || solidAt(px, y + 2, pz) || solidAt(px, y + 8, pz)) ok = false; }
    if (!ok) continue;
    if (near) { let n = false; for (const a of [0, 1.57, 3.14, 4.71]) if (solidAt(x + Math.cos(a) * (r + 10), y + 4, z + Math.sin(a) * (r + 10))) n = true; if (!n) continue; }
    if (avoid.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2])) continue;
    return [x, y, z];
  }
  return null;
}
function mhAvoid() {   // (keep clear of the team's start, the toys already on the floor, and each other)
  const a = [[-288, -100, 90]]; LV.traverse(o => { if (o.name && o.name.startsWith('clutter-')) a.push([o.position.x, o.position.z, 16]); });
  for (const T0 of MH.traps) a.push([T0.x, T0.z, 60]); for (const c of MH.candy) a.push([c.x, c.z, 50]); return a;
}

// ---------- the desk fan on the counter ----------
function mhBuildFan(x, y, z, yaw0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.noSolid = true; LV.add(g);
  const white = new THREE.MeshPhysicalMaterial({ color: 0xeef0f0, roughness: .3, clearcoat: .7 }), grey = new THREE.MeshStandardMaterial({ color: 0x8a9098, metalness: .7, roughness: .3 }), blue = new THREE.MeshPhysicalMaterial({ color: 0x8ac8e0, roughness: .2, clearcoat: .8, transparent: true, opacity: .85 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 2.6, 32), white); base.position.y = 1.3; g.add(base);
  const btn = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 2), grey); btn.position.set(0, 2.9, 6); g.add(btn);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 22, 12), white); pole.position.y = 13; g.add(pole);
  const head = new THREE.Group(); head.position.y = 26; g.add(head);
  const motor = new THREE.Mesh(new THREE.CapsuleGeometry(4.2, 5, 6, 16), white); motor.rotation.x = Math.PI / 2; motor.position.z = -4; head.add(motor);
  const cage = new THREE.Group(); cage.position.z = 3.5; head.add(cage);
  for (const zz of [0, 4.5]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(11, .32, 6, 40), grey); ring.position.z = zz; cage.add(ring); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const sp = new THREE.Mesh(new THREE.BoxGeometry(.25, 10.6, .25), grey); sp.position.set(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 4.6); sp.rotation.z = a - Math.PI / 2; cage.add(sp); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 20), white); hub.rotation.x = Math.PI / 2; hub.position.z = 5; cage.add(hub);
  const blades = new THREE.Group(); blades.position.z = 2.2; cage.add(blades);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CircleGeometry(1, 20), blue); b.scale.set(4.2, 8.6, 1); b.position.set(Math.cos(i * 2.094) * 0, 0, 0); const piv = new THREE.Group(); piv.rotation.z = i * 2.094; b.position.y = 5; b.rotation.y = .35; piv.add(b); blades.add(piv); b.material.side = THREE.DoubleSide; }
  g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; q.userData.noSolid = true; } });
  cols.push({ t: 'b', x0: x - 9, x1: x + 9, y0: y, y1: y + 2.6, z0: z - 9, z1: z + 9 }); cols.push({ t: 'b', x0: x - 1.6, x1: x + 1.6, y0: y, y1: y + 30, z0: z - 1.6, z1: z + 1.6, slick: true });
  MH.fan = { g, head, blades, x, y, z, yaw0, amp: .62, per: 7.5, reach: 165, half: .34, puff: 0 };
}
function mhFanTick(dt, L) {
  const F = MH.fan; if (!F || !ZONES.kitchen.near) return;
  const yaw = F.yaw0 + F.amp * Math.sin(T / F.per * 6.283); F.head.rotation.y = yaw; F.blades.rotation.z += dt * 38;
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  if ((F.puff -= dt) < 0) { F.puff = .07; const o = V3(F.x + dx * 9, F.y + 26 + R(-6, 6), F.z + dz * 9); emit(o, V3(dx * 150 + R(-12, 12), R(-4, 4), dz * 150 + R(-12, 12)), new THREE.Color(1.2, 1.25, 1.3), R(.12, .22), R(.35, .55), 0, 1.2); }
  if (!L || L.frozen || STATE !== 'play') return;
  const vx = L.pos.x - F.x, vz = L.pos.z - F.z, d = Math.hypot(vx, vz); if (d > F.reach || d < 4 || Math.abs(L.pos.y - F.y) > 34) return;
  const c = (vx * dx + vz * dz) / d; if (c < Math.cos(F.half)) return;
  const s = Math.pow(1 - d / F.reach, .55) * clamp((c - Math.cos(F.half)) / (1 - Math.cos(F.half)) * 1.6, 0, 1); if (s < .2) return;
  // blown: no footing, carried with the air, and if that takes you off the edge…
  L.tumble = Math.max(L.tumble || 0, .14); L.climbing = false; L.mantle = null;
  const want = 60 + 150 * s, hv = Math.hypot(L.vel.x, L.vel.z); L.vel.x += dx * 900 * s * dt; L.vel.z += dz * 900 * s * dt;
  const nv = Math.hypot(L.vel.x, L.vel.z); if (nv > want && nv > hv) { L.vel.x *= want / nv; L.vel.z *= want / nv; }
  if (L.grounded) { L.mhz = { y0: L.pos.y, why: 'fan', t: 0, air: false, soft: true }; if (mhNow() - (L.mhFanT || 0) > 5) { SND.swish(); toast('風扇吹到你企唔穩！', 1.6); } L.mhFanT = mhNow(); }
}

// ---------- mousetraps ----------
function mhTrapsIn(R, n, sd) {
  const rn = mhRng(sd);
  for (let i = 0; i < n; i++) { const p = mhSpot(R, rn, 15, true, mhAvoid()); if (p) mhBuildTrap(p[0], p[1], p[2], rn() * 6.283); }
}
let _mhWood = null, _mhPleat = null;
function mhBuildTrap(x, y, z, rot) {
  if (!_mhWood) _mhWood = new THREE.MeshStandardMaterial({ ...genWood([214, 178, 128], [168, 128, 84], 717, 1), roughness: .7 });
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; g.userData.noSolid = true; LV.add(g);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: .9, roughness: .28 }), brass = new THREE.MeshStandardMaterial({ color: 0xd8b060, metalness: .85, roughness: .3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(11, 1.4, 26), _mhWood); base.position.y = .7; g.add(base);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(5.2, .35, 6.4), brass); plate.position.set(0, 1.6, 6.5); g.add(plate);
  const cheese = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), new THREE.MeshPhysicalMaterial({ color: 0xf2c84a, roughness: .45, clearcoat: .3 })); cheese.position.set(0, 2.9, 6.5); cheese.rotation.y = .4; g.add(cheese);
  for (const s of [-1, 1]) { const coil = new THREE.Mesh(new THREE.TorusGeometry(1.1, .28, 6, 14), steel); coil.position.set(s * 4.2, 2.4, 0); coil.rotation.y = Math.PI / 2; g.add(coil); }
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 12, 6), steel); lock.rotation.x = Math.PI / 2; lock.position.set(0, 1.9, 1.5); g.add(lock);
  const piv = new THREE.Group(); piv.position.set(0, 2.4, 0); g.add(piv);   // the killing bar, hinged across the middle; armed it lies back over the far end
  for (const s of [-1, 1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 11.4, 6), steel); rod.rotation.x = Math.PI / 2; rod.position.set(s * 4.2, 0, -5.7); piv.add(rod); }
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 8.4, 6), steel); cross.rotation.z = Math.PI / 2; cross.position.set(0, 0, -11.4); piv.add(cross);
  g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; q.userData.noSolid = true; } });
  // (no collider: you walk straight onto it — that's the point)
  const pw = new THREE.Vector3(0, 0, 6.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  MH.traps.push({ g, piv, cheese, x, y, z, px: x + pw.x, pz: z + pw.z, armed: true, a: 0, t: 0, zone: zoneAt(V3(x, y + 2, z), 4) });
}
function mhTrapSnap(T0, local) {
  if (!T0.armed) return; T0.armed = false; T0.t = 0; T0.cheese.visible = false;
  const near = camera.position.distanceTo(V3(T0.x, T0.y, T0.z)), v = clamp(1.2 - near / 400, .1, 1);
  nz(.05, 3200, 2, .5 * v, 'highpass'); tone(320, 70, .18, .35 * v, 'square'); SND.thud(.3 * v);
  for (let i = 0; i < 12; i++) emit(V3(T0.px, T0.y + 2, T0.pz), V3(R(-18, 18), R(6, 22), R(-18, 18)), new THREE.Color(.95, .8, .35), R(.25, .5), R(.3, .6), 300, 1);
  if (local && NET.on) nsend({ t: 'mh', k: 'trap', i: MH.traps.indexOf(T0) });
}
function mhTrapTick(dt, L) {
  for (const T0 of MH.traps) {
    if (!T0.armed) { T0.a = Math.min(Math.PI, T0.a + dt * 30); T0.t += dt; if (T0.t > 30) { T0.armed = true; T0.a = 0; T0.cheese.visible = true; } }
    T0.piv.rotation.x = -T0.a;
    if (!T0.armed || !L || L.frozen || STATE !== 'play') continue;
    if (Math.hypot(L.pos.x - T0.px, L.pos.z - T0.pz) < 5.5 && Math.abs(L.pos.y - T0.y) < 3.5) {
      mhTrapSnap(T0, true); L.vel.set(0, 0, 0); L.mhBy = null; L.pos.y = T0.y + 1.8; mhPreSnap(L, .05); mhLater(.12, () => { if (!L.frozen && L === leader) toyFreeze('trap'); });
    }
  }
}

// ---------- the robot vacuum (the host drives it; everyone else follows) ----------
function mhBuildVac(R) {
  // its round: the open floor of the room, found once — a loop of clear points round the middle
  const pts = [], cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
  const clear = (x, z) => { const [s] = supportAt(x, z, .4, 30); if (Math.abs(s) > .8) return false; for (let k = 0; k < 9; k++) { const a = k / 8 * 6.283, rr = k === 8 ? 0 : 22; if (solidAt(x + Math.cos(a) * rr, 4, z + Math.sin(a) * rr)) return false; } return true; };
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; for (const f of [.85, .7, .55, .4]) { const x = cx + Math.cos(a) * (R.x1 - R.x0) / 2 * f, z = cz + Math.sin(a) * (R.z1 - R.z0) / 2 * f; if (clear(x, z)) { pts.push([x, z]); break; } } }
  const path = []; for (const p of pts) { const q = path[path.length - 1]; if (q) { let ok = true; for (let u = .2; u < 1; u += .2) if (!clear(lerp(q[0], p[0], u), lerp(q[1], p[1], u))) ok = false; if (!ok) continue; } path.push(p); }
  if (path.length < 3) return;
  const g = new THREE.Group(); g.userData.noSolid = true; LV.add(g);
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x2c2f35, roughness: .3, clearcoat: .9, clearcoatRoughness: .15 }), dark = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: .6 }), lite = new THREE.MeshStandardMaterial({ color: 0x5a5f68, metalness: .5, roughness: .3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 7, 48), shell); body.position.y = 4.4; g.add(body);
  const bump = new THREE.Mesh(new THREE.CylinderGeometry(17.4, 17.4, 4.6, 48, 1, true, -1.2, 2.4), dark); bump.position.y = 3.6; g.add(bump);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.5, .6, 40), lite); top.position.y = 8.2; g.add(top);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, .5, 20), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .4 })); btn.position.set(0, 8.6, 6); g.add(btn);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0x40ff80, emissive: 0x40ff80, emissiveIntensity: 2 })); led.position.set(0, 8.7, 9.5); g.add(led);
  { const band = new THREE.Mesh(new THREE.TorusGeometry(16.9, .35, 6, 64), new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .85, roughness: .25 })); band.rotation.x = Math.PI / 2; band.position.y = 7.9; g.add(band);
    const tur = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 2.2, 28), new THREE.MeshPhysicalMaterial({ color: 0x1c1e22, roughness: .25, clearcoat: 1 })); tur.position.set(0, 9.4, -6.5); g.add(tur);
    const tt = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, .4, 28), new THREE.MeshStandardMaterial({ color: 0x6a7078, metalness: .7, roughness: .3 })); tt.position.set(0, 10.6, -6.5); g.add(tt);
    const win = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, 2.2, 40, 1, true, -.5, 1), new THREE.MeshPhysicalMaterial({ color: 0x0a0c10, roughness: .05, clearcoat: 1, side: THREE.DoubleSide })); win.position.y = 5.2; g.add(win); }
  const brushes = []; for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * 11, .5, 11); g.add(b); for (let i = 0; i < 3; i++) { const br = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, 7), dark); br.position.z = 3.5; const p = new THREE.Group(); p.rotation.y = i * 2.094; p.add(br); b.add(p); } brushes.push(b); }
  g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; q.userData.noSolid = true; } });
  MH.vac = { g, brushes, led, path, i: 0, x: path[0][0], z: path[0][1], yaw: 0, pause: 0, net: null, hum: 0 };
  g.position.set(MH.vac.x, 0, MH.vac.z);
}
function mhVacTick(dt, L) {
  const V = MH.vac; if (!V || !ZONES.kitchen.near) return;
  if (mhAuth()) {
    const P = V.path, nx = P[(V.i + 1) % P.length], dx = nx[0] - V.x, dz = nx[1] - V.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
    if (V.pause > 0) { V.pause -= dt; V.yaw = angDamp(V.yaw, want, 5, dt); }
    else if (d < 2) { V.i = (V.i + 1) % P.length; V.pause = .7; }
    else { V.yaw = angDamp(V.yaw, want, 6, dt); const dy = Math.atan2(Math.sin(want - V.yaw), Math.cos(want - V.yaw)), sp = 26 * clamp(1 - Math.abs(dy) * 1.5, 0, 1), st = Math.min(d, sp * dt); V.x += dx / d * st; V.z += dz / d * st; }
  } else if (V.net) { const k = 1 - Math.exp(-6 * dt); V.x += (V.net[0] - V.x) * k; V.z += (V.net[1] - V.z) * k; V.yaw = angDamp(V.yaw, V.net[2], 6, dt); }
  V.g.position.set(V.x, 0, V.z); V.g.rotation.y = V.yaw; for (const b of V.brushes) b.rotation.y += dt * 14; V.led.material.emissiveIntensity = 1.4 + Math.sin(mhNow() * 3) * .8;
  if ((V.hum -= dt) < 0) { V.hum = .32; const dd = camera.position.distanceTo(V.g.position); if (dd < 260) nz(.3, 900 + R(-60, 60), 1.4, .05 * (1 - dd / 260), 'bandpass'); }
  // the AI teammates get bumped out of the way; a player it runs over is gone
  if (!NET.client) for (const C of party) if (C !== leader && !C.frozen && !(NET.on && NET.slots[C.id]) && Math.hypot(C.pos.x - V.x, C.pos.z - V.z) < 20 && C.pos.y < 4 && !C.kb) folKnock(C, V3(V.x, 0, V.z), .8);
  if (!L || L.frozen || STATE !== 'play' || L.pos.y > 4) return;
  if (Math.hypot(L.pos.x - V.x, L.pos.z - V.z) < 18.5) {
    mhVacSuck(true); mhPreSnap(L, 0); L.vel.set(0, 0, 0); L.mhBy = null;
    L.pos.set(V.x - Math.sin(V.yaw) * 26, 0, V.z - Math.cos(V.yaw) * 26); mhLater(.06, () => { if (!L.frozen && L === leader) toyFreeze('vac'); });
  }
}
function mhVacSuck(local) {
  const V = MH.vac; if (!V) return; const v = clamp(1.2 - camera.position.distanceTo(V.g.position) / 400, .1, 1);
  tone(260, 1300, .45, .25 * v, 'sawtooth'); nz(.5, 2400, 1, .25 * v, 'bandpass');
  for (let i = 0; i < 18; i++) emit(V3(V.x + R(-14, 14), 2, V.z + R(-14, 14)), V3(R(-8, 8), R(4, 14), R(-8, 8)), new THREE.Color(.55, .5, .45), R(.3, .6), R(.4, .7), 120, 2);
  if (local && NET.on) nsend({ t: 'mh', k: 'vac' });
}

// ---------- the toaster: stand on it and it goes off ----------
function mhToastTick(dt, L) {
  if (!MH.toastR) MH.toastR = resizables.find(r => r.name === '多士爐') || null;
  const r = MH.toastR; if (!r || r.gone || !ZONES.kitchen.near) return; const c = r.c;
  MH.toastCd = Math.max(0, MH.toastCd - dt);
  const on = C => C && !C.frozen && C.grounded && C.pos.x > c.x0 && C.pos.x < c.x1 && C.pos.z > c.z0 && C.pos.z < c.z1 && Math.abs(C.pos.y - c.y1) < 1.6;
  if (MH.toastT > 0) {
    const was = MH.toastT; MH.toastT -= dt; if (Math.floor(was * 6) !== Math.floor(MH.toastT * 6)) nz(.02, 4200, 3, .06, 'highpass');   // tick, tick, tick
    if (MH.toastT <= 0) mhToastPop(L && on(L) ? L : null);
    return;
  }
  if (MH.toastCd > 0 || !L || STATE !== 'play') return;
  if (on(L)) { MH.toastOn += dt; if (MH.toastOn > .45) { MH.toastOn = 0; mhToastStart(true); } } else MH.toastOn = 0;
}
function mhToastStart(local) { if (MH.toastT > 0 || MH.toastCd > 0) return; MH.toastT = 1.3; tone(180, 120, .08, .2, 'square'); if (local && NET.on) nsend({ t: 'mh', k: 'toast' }); if (local) toast('多士爐開咗！快啲落嚟！', 1.4); }
function mhToastPop(L) {
  const r = MH.toastR; MH.toastCd = 5; const c = r.c, x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, v = clamp(1.2 - camera.position.distanceTo(V3(x, c.y1, z)) / 400, .1, 1);
  tone(2093, 2093, .5, .22 * v, 'sine'); tone(2637, 2637, .45, .12 * v, 'sine', .02); tone(140, 420, .12, .3 * v, 'square');
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(9 * r.s, 1.2 * r.s, 9.5 * r.s), new THREE.MeshStandardMaterial({ color: 0xd8a060, roughness: .9 })); m.position.set(x + s * 6 * r.s, c.y1 + 2, z); LV.add(m); MH.slices.push({ m, v: V3(R(-14, 14), R(120, 150), R(-14, 14)), sp: V3(R(-6, 6), R(-6, 6), R(-6, 6)), t: 0 }); }
  if (L) { const a = R(0, 6.283), h = R(55, 80); mhThrow(L, V3(Math.cos(a) * h, 160, Math.sin(a) * h + 25), 'toaster'); toast('叮！', 1); }
}
function mhSlices(dt) {
  for (let i = MH.slices.length - 1; i >= 0; i--) { const S = MH.slices[i]; S.t += dt; S.v.y = Math.max(-200, S.v.y - 250 * dt); S.m.position.addScaledVector(S.v, dt); S.m.rotation.x += S.sp.x * dt; S.m.rotation.z += S.sp.z * dt;
    const [s] = supportAt(S.m.position.x, S.m.position.z, .4, S.m.position.y + 1); if (S.m.position.y < s + .6 && S.v.y < 0) { S.m.position.y = s + .6; S.v.set(0, 0, 0); S.sp.set(0, 0, 0); S.m.rotation.x = 0; S.m.rotation.z = 0; }
    if (S.t > 8) { S.m.parent && S.m.parent.remove(S.m); S.m.geometry.dispose(); MH.slices.splice(i, 1); } }
}

// ---------- thrown by something: flying, and what the landing does ----------
function mhThrow(C, v, why, by, o = {}) {
  if (!C || C.frozen) return;
  C.on = null; C.hop = null; C.climbing = false; C.mantle = null; C.crouch = false; C.grabBy = null; C.shell = false;
  C.vel.copy(v); C.grounded = false; C.tumble = o.tumble || 1.4;
  C.fling = { t: 0, by: C.id, x: C.pos.x, z: C.pos.z, roll: 0 };
  C.mhz = { y0: C.pos.y, why, by: by || null, t: 0, air: true, kill: !!o.kill };
  SND.swish(); if (NET.on) nsend({ t: 'mh', k: 'spin', id: C.id });
  mhPreSnap(C, .22);
}
function mhLandTick(dt, L) {
  const H = L && L.mhz; if (!H) return; H.t += dt; if (!L.grounded) H.air = true;
  if (L.frozen) { L.mhz = null; return; }
  if (L.grounded && H.air && H.t > .2) {
    const drop = H.y0 - L.pos.y; L.mhz = null;
    if (H.kill || drop > 32) { L.mhBy = H.by; toyFreeze(H.why); }
    else if (!H.soft) { for (let i = 0; i < 6; i++) emit(V3(L.pos.x, L.pos.y + L.h + 1, L.pos.z), V3(R(-6, 6), R(2, 6), R(-6, 6)), new THREE.Color(2, 1.8, .4), R(.25, .4), R(.6, 1), -20, 2); toast('暈暈地……', 1.2); }
  } else if (H.t > 7) L.mhz = null;
}

// ---------- mystery sweets ----------
function mhCandies(rooms, sd) {
  const rn = mhRng(sd);
  for (const R0 of rooms) for (let i = 0; i < R0.n; i++) { const p = mhSpot(R0, rn, 6, false, mhAvoid()); if (!p) continue; mhBuildCandy(p[0], p[1], p[2], Math.floor(rn() * MH_COL.length), rn() * 6.283); }
}
function mhBuildCandy(x, y, z, col, rot) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; g.userData.noSolid = true; LV.add(g);
  const C0 = new THREE.Color(MH_COL[col][1]), m = new THREE.MeshPhysicalMaterial({ color: C0, roughness: .15, clearcoat: 1, clearcoatRoughness: .05, sheen: .3 });
  if (!_mhPleat) { const [c, x] = cnv(64, 8); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#c8c8c8'; x.fillRect(i * 4, 0, 4, 8); } _mhPleat = tex(c); }   // (the paper's pleats)
  const end = new THREE.MeshPhysicalMaterial({ color: C0.clone().lerp(new THREE.Color(1, 1, 1), .3), map: _mhPleat, roughness: .25, clearcoat: .9, transparent: true, opacity: .88, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m); b.scale.set(2.3, 1.7, 1.7); b.position.y = 1.7; g.add(b);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.2, 16, 1, true), end); e.rotation.z = s * Math.PI / 2; e.scale.x = .32; e.position.set(s * 3.3, 1.7, 0); g.add(e); }   // (twisted ends fanned out flat, like a real wrapper)
  for (const s of [-1, 1]) { const tw = new THREE.Mesh(new THREE.TorusGeometry(.62, .26, 6, 14), end); tw.rotation.y = Math.PI / 2; tw.position.set(s * 2.25, 1.7, 0); g.add(tw); }   // (the twists of the wrapper)
  g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.userData.noSolid = true; } });
  MH.candy.push({ g, x, y, z, col, got: false, t: 0 });
}
function mhCandyTick(dt, L) {
  for (const c of MH.candy) { if (c.got && mhAuth()) { c.t += dt; if (c.t > 100) { c.got = false; c.g.visible = true; } } if (!c.got) c.g.rotation.y += dt * .4; }
  if (!L || L.frozen || STATE !== 'play') return;
  for (let i = 0; i < MH.candy.length; i++) { const c = MH.candy[i]; if (c.got) continue; if (Math.hypot(L.pos.x - c.x, L.pos.z - c.z) < 4.6 && Math.abs(L.pos.y - c.y) < 4) { mhEat(L, i); break; } }
}
function mhEat(L, i) {
  if (!MH.cmap || MH.cmapSeed !== MH.seed) mhMap();
  const c = MH.candy[i]; c.got = true; c.t = 0; c.g.visible = false; const e = MH.cmap[c.col];
  tone(900, 1300, .08, .12, 'sine'); toast(MH_COL[c.col][0] + '色糖：' + MH_EFF_NAME[e] + '！', 2.2);
  if (NET.on) nsend({ t: 'mh', k: 'eat', i, id: L.id, e });
  mhEffect(L, e, true);
}
function mhEffect(C, e, local) {
  if (!C) return; const p = C.pos, v = clamp(1.2 - camera.position.distanceTo(p) / 400, .1, 1);
  if (e === 'pop') { for (let k = 0; k < 14; k++) nz(.02, 5000 + R(-800, 800), 4, .1 * v, 'highpass', k * .07 + R(0, .05)); for (let i = 0; i < 20; i++) emit(V3(p.x, p.y + C.h * .6, p.z), V3(R(-25, 25), R(10, 40), R(-25, 25)), new THREE.Color(2, 1.4, 1.9), R(.15, .3), R(.3, .6), 200, 1);
    if (local) { mhThrow(C, V3(R(-45, 45), 125, R(-45, 45)), 'pop'); C.mhPop = 2; } }
  if (e === 'chili') { C.mhFire = 2.6; C.mhHit = {}; nz(.4, 900, .8, .2 * v, 'lowpass'); if (local) say(C.S.name, '好辣好辣好辣——！', '#ff8a5a', 2); }
  if (e === 'burp') { C.mhBurp = 1.1; if (local) say(C.S.name, '……（肚入面咕嚕咕嚕）', '#9ec4e8', 1.4); }
  if (e === 'coffee') { C.mhJit = 9; if (local) { C.sugarT = T + 9; C.stamina = C.stamMax || 100; say(C.S.name, '我好精神！！我好精神！！', '#c8a080', 2); } }
  if (e === 'choc') { for (let i = 0; i < 10; i++) emit(V3(p.x, p.y + C.h, p.z), V3(R(-8, 8), R(8, 18), R(-8, 8)), new THREE.Color(2, .8, 1.1), R(.3, .45), R(.6, 1), -10, 1.5); if (local) { C.stamina = C.stamMax || 100; if (C.stamCap !== undefined) C.stamCap = Math.min(1, (C.stamCap || 0) + .2); say(C.S.name, '嗯～好食！', '#e8a060', 1.6); } }
}
// what the sweets do over the next few seconds, to anyone who ate one (seen on every screen)
function mhFxTick(dt) {
  for (const C of party) {
    if (C.mhSpin > 0) { C.mhSpin -= dt; if (C !== leader) C.flRoll = C.mhSpin > 0 ? (C.flRoll || 0) + dt * 11 : 0; }
    if (C.mhPop > 0 && C === leader) { C.mhPop -= dt; if (C.grounded && C.mhPop > .3 && !C.frozen && !C.mhz) { mhThrow(C, V3(R(-35, 35), 85, R(-35, 35)), 'pop'); } }
    if (C.mhJit > 0) { C.mhJit -= dt; if (C === leader) cam.shake = Math.max(cam.shake || 0, .035); }
    if (C.mhFire > 0) {
      C.mhFire -= dt; if (C.frozen) { C.mhFire = 0; continue; }
      const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw), m = V3(C.pos.x + fx * C.r, C.pos.y + C.h * .62, C.pos.z + fz * C.r);
      for (let i = 0; i < 3; i++) emit(m, V3(fx * R(60, 90) + R(-10, 10), R(-2, 8), fz * R(60, 90) + R(-10, 10)), new THREE.Color(2.4, R(.6, 1.2), .2), R(.35, .7), R(.25, .45), -40, 2.5);
      if (C === leader) for (const D of party) {
        if (D === C || D.frozen || C.mhHit[D.id]) continue; const dx = D.pos.x - C.pos.x, dz = D.pos.z - C.pos.z, d = Math.hypot(dx, dz);
        if (d > 34 || d < .5 || (dx * fx + dz * fz) / d < .78 || Math.abs(D.pos.y - C.pos.y) > 10) continue;
        C.mhHit[D.id] = 1; mhHitOther(D, C, dx / d, dz / d, 'chili');
      }
    }
    if (C.mhBurp > 0) { C.mhBurp -= dt; if (C.mhBurp <= 0) mhBurp(C); }
  }
}
function mhHitOther(D, by, ux, uz, why) {
  const pw = why === 'burp' ? .6 : 1;
  if (NET.on && NET.slots[D.id] && D !== leader) { nsend({ t: 'mh', k: 'hit', id: D.id, by: by.id, d: [+ux.toFixed(3), +uz.toFixed(3)], w: why }); return; }
  if (D === leader) { mhThrow(D, V3(ux * 90 * pw, 70 * pw + 20, uz * 90 * pw), why, by.id); return; }
  folKnock(D, V3(D.pos.x - ux * 10, D.pos.y, D.pos.z - uz * 10), 1.2 * pw);
}
function mhBurp(C) {
  const p = C.pos, v = clamp(1.3 - camera.position.distanceTo(p) / 500, .15, 1);
  tone(115, 68, .75, .55 * v, 'sawtooth'); tone(230, 120, .7, .18 * v, 'square', .02); nz(.7, 300, .7, .3 * v, 'lowpass');
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; emit(V3(p.x, p.y + C.h * .6, p.z), V3(Math.cos(a) * 60, R(0, 6), Math.sin(a) * 60), new THREE.Color(1.6, 1.8, 2), R(.3, .5), R(.3, .5), 0, 3); }
  if (C === leader) { say(C.S.name, '呃————！', '#9ec4e8', 1.6);
    if (NET.on && !NET.host) nsend({ t: 'mh', k: 'noise', p: [p.x, p.y, p.z] }, NET.hostId); else noise(V3(p.x, p.y, p.z), 1, 1.4);
    for (const D of party) { if (D === C || D.frozen) continue; const dx = D.pos.x - p.x, dz = D.pos.z - p.z, d = Math.hypot(dx, dz); if (d < 26 && d > .5 && Math.abs(D.pos.y - p.y) < 10) mhHitOther(D, C, dx / d, dz / d, 'burp'); } }
}

// ---------- the network ----------
function mhNet(d) {
  const C = d.id ? chars[d.id] : null;
  if (d.k === 'spin' && C && C !== leader) C.mhSpin = 1.5;
  if (d.k === 'toast') mhToastStart(false);
  if (d.k === 'trap') { const T0 = MH.traps[d.i]; if (T0) mhTrapSnap(T0, false); }
  if (d.k === 'vac') mhVacSuck(false);
  if (d.k === 'eat') { const c = MH.candy[d.i]; if (c) { c.got = true; c.t = 0; c.g.visible = false; } if (C && C !== leader) mhEffect(C, d.e, false); }
  if (d.k === 'hit' && C === leader && chars[d.by]) mhThrow(leader, V3(d.d[0] * 90 * (d.w === 'burp' ? .6 : 1), d.w === 'burp' ? 62 : 90, d.d[1] * 90 * (d.w === 'burp' ? .6 : 1)), d.w, d.by);
  if (d.k === 'noise' && NET.host && d.p) noise(V3(...d.p), d.v || 1, d.c === undefined ? 1.4 : d.c);
  if (d.k === 'dth' && C) mhDeath(C, d.why, d.by, true);
  if (d.k === 'slk' || d.k === 'soap') mh2Net(d);
  if (d.k === 'pln') mh3Net(d);
}
function mhNetOut(w) { const V = MH.vac; w.mh = [V ? +V.x.toFixed(1) : 0, V ? +V.z.toFixed(1) : 0, V ? +V.yaw.toFixed(3) : 0, MH.seed, MH.candy.map(c => c.got ? 1 : 0).join('')]; mh2NetOut(w); }
function mhNetIn(w) {
  const m = w.mh; if (!m) return; if (MH.vac) MH.vac.net = [m[0], m[1], m[2]];
  if (m[3] && m[3] !== MH.seed) { MH.seed = m[3]; mhMap(); }
  [...(m[4] || '')].forEach((b, i) => { const c = MH.candy[i]; if (!c) return; const g = b === '1'; if (g !== c.got) { c.got = g; c.g.visible = !g; } });
  mh2NetIn(w);
}

// ---------- every toy, announced: who, how, and a snapshot of the moment ----------
function mhWhy(why, by) {
  const n = by && chars[by] ? chars[by].S.name : '';
  switch (why) {
    case 'toaster': return '俾多士爐彈咗上天';
    case 'fan': return '俾風扇吹咗落地';
    case 'trap': return '踩中老鼠夾';
    case 'vac': return '俾掃地機械人吸咗入去';
    case 'pop': return '食咗跳跳糖，彈到飛起';
    case 'chili': return n ? `俾${n}噴火燒飛咗` : '俾辣椒火燒飛咗';
    case 'burp': return n ? `俾${n}個嗝震咗落地` : '俾個嗝震咗落地';
    case 'fridge': return '喺雪櫃入面凍僵咗';
    case 'wash': return n ? `俾${n}放咗入洗衣機洗咗一轉` : '喺洗衣機入面洗咗一轉';
    case 'shake': return n ? `企喺洗衣機頂，俾${n}開機震咗落地` : '企喺洗衣機頂，俾佢震咗落地';
    case 'slinky': return n ? `俾${n}推落樓梯嘅彩虹圈撞咗落樓` : '俾彩虹圈撞咗落樓梯';
    case 'train': return n ? `俾${n}開嘅玩具火車撞飛咗` : '俾玩具火車撞飛咗';
    case 'soap': return '踩中番梘，滑咗落地';
    case 'spray': return n ? `俾${n}開咗水喉，畀灑水器射飛咗` : '俾灑水器射飛咗';
    case 'zap': return '掂到捕蚊燈，電到焦晒';
    case 'drain': return '跌咗落坑渠';
    case 'ball': return '俾隻狗嘅網球擲中，飛咗出去';
    case 'swing': return '俾盪鞦韆嘅小朋友一腳踢飛';
    case 'football': return '俾小息踢波嘅波轟飛咗';
    case 'plane': return '俾紙飛機撞咗落枱';
  }
  const w = toyWho(why)[0]; return `俾${w}見到`;
}
function mhOnFreeze(C, who) { const by = C.mhBy || null; C.mhBy = null; mhDeath(C, who, by, false); }
function mhDeath(C, why, by, remote) {
  if (!C) return; const now = mhNow(); if (C.mhDeadT && now - C.mhDeadT < 3) return; C.mhDeadT = now;
  const e = { id: C.id, name: C.S.name, why: why || '', by: by || null, t: now, ch: mhChap(), img: null, k: MH.deaths.length,
    score: (MH_FUN[why] || 2) + (by && by !== C.id ? 3 : 0) + Math.random() };
  MH.deaths.push(e); if (!remote && NET.on) nsend({ t: 'mh', k: 'dth', id: C.id, why: e.why, by: e.by });
  const pre = MH.pre[C.id]; if (pre && now - pre.t < 4) { e.img = pre.img; delete MH.pre[C.id]; mhFeed(e); }
  else { mhFeed(e); mhSnapQ(C, img => { e.img = img; if (e.el) { const im = e.el.querySelector('img'); if (im) { im.src = img; im.classList.remove('face'); } } }); }
}
function mhPreSnap(C, delay) { mhLater(delay, () => mhSnapQ(C, img => { MH.pre[C.id] = { t: mhNow(), img }; const e = MH.deaths.find(q => q.id === C.id && !q.img && mhNow() - q.t < 4); if (e) { e.img = img; if (e.el) { const im = e.el.querySelector('img'); if (im) { im.src = img; im.classList.remove('face'); } } } })); }
function mhSnapQ(C, cb) { if (MH.snapQ.length < 4) MH.snapQ.push({ C, cb }); }
// (from the frame loop, just before the real frame is drawn over it — e_game)
function mhSnapRender() {
  if (!MH.snapQ.length || window.__NR) return; const J = MH.snapQ.shift(), C = J.C; if (!C || !C.root) return;
  if (!MH.cam) MH.cam = new THREE.PerspectiveCamera(46, 1, .4, 4000);
  const P = MH.cam, p = (C !== leader && C.disp ? C.disp : C.pos), tg = V3(p.x, p.y + C.h * .55, p.z);
  const a = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) + .6, d = Math.max(30, C.h * 7);
  const want = V3(p.x + Math.sin(a) * d, p.y + C.h * 2.4, p.z + Math.cos(a) * d), dir = want.clone().sub(tg), L = dir.length(); dir.normalize();
  let reach = L; for (let s = 4; s < L; s += 3) { const q = tg.clone().addScaledVector(dir, s); if (solidAt(q.x, q.y, q.z)) { reach = Math.max(8, s - 3); break; } }
  P.position.copy(tg).addScaledVector(dir, reach); P.lookAt(tg);
  const cv = renderer.domElement, W = cv.width, H = cv.height; P.aspect = W / H; P.updateProjectionMatrix();
  try {
    renderer.setRenderTarget(null); renderer.render(scene, P);
    const o = document.createElement('canvas'); o.width = 320; o.height = 240; const x = o.getContext('2d'), sw = Math.min(W, H * 4 / 3), sh = sw * 3 / 4;
    x.drawImage(cv, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, 320, 240); J.cb(o.toDataURL('image/jpeg', .82));
  } catch (e) { }
  POW.dirty = true;
}
function mhUI() {
  if (MH.ui) return; MH.ui = true;
  const st = document.createElement('style'); st.textContent = `
#mhFeed{position:fixed;right:18px;top:var(--mhTop,74px);transition:top .3s;display:flex;flex-direction:column;align-items:flex-end;gap:8px;z-index:40;pointer-events:none}
.mhf{display:flex;align-items:center;gap:10px;max-width:340px;background:rgba(20,19,24,.82);color:#f4f0e8;border-radius:12px;padding:6px 14px 6px 6px;font:600 14px/1.35 "Noto Sans TC",system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.28);transform:translateX(24px);opacity:0;transition:transform .35s cubic-bezier(.2,.9,.3,1.2),opacity .35s}
.mhf.on{transform:none;opacity:1}.mhf.off{opacity:0;transform:translateX(12px)}
.mhf img{width:60px;height:45px;flex:none;border-radius:7px;object-fit:cover;background:#3a3842;border:2px solid #fbf8f1}
.mhf img.face{object-fit:contain;object-position:50% 70%;background:radial-gradient(circle at 50% 38%,#5d5868,#2e2c36)}.mhf b{color:#ffd27a;font-weight:800}.mhf i{font-style:normal;opacity:.6;margin-right:2px}
html.touch #mhFeed{top:104px;right:10px;gap:6px;transition:top .3s}html.touch .mhf{font-size:11.5px;line-height:1.3;max-width:270px;padding:4px 12px 4px 4px;gap:8px;border-radius:10px}html.touch .mhf img{width:40px;height:30px;border-radius:6px;border-width:1.5px}
#mhAw{position:fixed;right:22px;bottom:132px;z-index:38;pointer-events:none;opacity:0;transform:translateX(40px);transition:opacity .4s,transform .5s cubic-bezier(.2,.9,.3,1.2)}
#mhAw.on{opacity:1;transform:none}
#mhAw .pol{pointer-events:auto;cursor:pointer;background:#fbf8f1;padding:10px 10px 12px;border-radius:4px;box-shadow:0 14px 36px rgba(0,0,0,.35);transform:rotate(-3deg);width:196px;text-align:center;color:#2a2622;font-family:"Noto Sans TC",system-ui,sans-serif}
#mhAw .k{font:800 10px/1 system-ui,sans-serif;letter-spacing:.22em;color:#c8312a;margin:1px 0 8px}
#mhAw img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#2a2830}
#mhAw img.face{object-fit:contain;object-position:50% 80%;background:radial-gradient(circle at 50% 35%,#efe6d6,#d9ccb6)}#mhAw .c{font:800 14px/1.35 "Noto Sans TC",system-ui,sans-serif;margin-top:9px}
#mhAw .c b{color:#c8312a}
#mhAw .s{font:500 11px/1.45 "Noto Sans TC",system-ui,sans-serif;color:#7a7066;margin-top:4px}
#mhAw .x{display:none}
html.touch #mhAw{right:auto;bottom:auto;left:10px;top:92px;transform:translateX(-40px)}html.touch #mhAw.on{transform:none}
html.touch #mhAw .pol{width:150px;padding:7px 7px 9px;transform:rotate(-2deg)}html.touch #mhAw .c{font-size:11px;margin-top:6px}html.touch #mhAw .s{font-size:9.5px}html.touch #mhAw .k{font-size:8.5px;margin-bottom:5px}`;
  document.head.appendChild(st);
  const f = document.createElement('div'); f.id = 'mhFeed'; document.body.appendChild(f);
  const a = document.createElement('div'); a.id = 'mhAw'; a.innerHTML = '<div class="pol"><div class="k"></div><img alt=""><div class="c"></div><div class="s"></div><div class="x"></div></div>'; document.body.appendChild(a);
  a.querySelector('.pol').addEventListener('pointerdown', e => { e.stopPropagation(); mhAwardHide(); });   // (a corner card: play carries on round it; a tap puts it away)
}
function mhFeed(e) {
  mhUI(); const f = document.getElementById('mhFeed'); const el = document.createElement('div'); el.className = 'mhf'; e.el = el;
  const im = document.createElement('img'); im.alt = ''; const pf = typeof PORTRAITS !== 'undefined' && PORTRAITS[e.id]; if (e.img) im.src = e.img; else if (pf) { im.src = pf; im.classList.add('face'); } el.appendChild(im);   // (no snapshot yet: their face until it lands)
  const sp = document.createElement('span'); sp.innerHTML = '<i>💀</i><b></b> '; sp.querySelector('b').textContent = e.name; sp.appendChild(document.createTextNode(mhWhy(e.why, e.by))); el.appendChild(sp);
  f.prepend(el); requestAnimationFrame(() => el.classList.add('on'));
  const max = document.documentElement.classList.contains('touch') ? 2 : 3; while (f.children.length > max) f.lastChild.remove(); mhFeedPos();
  setTimeout(() => { el.classList.add('off'); setTimeout(() => el.remove(), 400); }, 6500);
}
// (the feed drops below a hint while one is showing; on phones it also sits left of the button column)
function mhFeedPos() {
  const f = MH.ui && document.getElementById('mhFeed'); if (!f || !f.firstChild) return;
  const t = document.getElementById('toast'); let y = document.documentElement.classList.contains('touch') ? 96 : 74; if (t && t.classList.contains('on') && t.textContent) y = Math.max(y, Math.round(t.getBoundingClientRect().bottom) + 8);
  if (f._y !== y) { f._y = y; f.style.setProperty('--mhTop', y + 'px'); }
}
// ---------- each chapter's silliest end ----------
function mhChap() { return NET.on ? 'mp' + ((typeof GUIDE !== 'undefined' && GUIDE.ch) || 0) : LEVEL; }
function mhChapName(k) { if (k.startsWith('mp')) { const C = MP_CH[+k.slice(2)]; return C ? C.n + ' · ' + C.t : ''; } const D = LEVELS[k]; return D ? (D.chapter || '') + ' · ' + (D.title || '') : ''; }
function mhAward(k) {
  if (MH.awarded[k]) return; const L = MH.deaths.filter(e => e.ch === k); if (!L.length) return; MH.awarded[k] = true;
  const best = L.reduce((a, b) => b.score >= a.score ? b : a); const cnt = {}; for (const e of L) cnt[e.name] = (cnt[e.name] || 0) + 1;
  const most = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  mhUI(); const a = document.getElementById('mhAw');
  a.querySelector('.k').textContent = '最搞笑死法'; const aim = a.querySelector('img'), af = typeof PORTRAITS !== 'undefined' && PORTRAITS[best.id]; aim.src = best.img || af || ''; aim.classList.toggle('face', !best.img); aim.style.display = (best.img || af) ? '' : 'none';
  const c = a.querySelector('.c'); c.innerHTML = '<b></b> '; c.querySelector('b').textContent = best.name; c.appendChild(document.createTextNode(mhWhy(best.why, best.by)));
  a.querySelector('.s').textContent = mhChapName(k) + ' · ' + `成章死咗 ${L.length} 次` + (most && most[1] > 1 ? ' · ' + `死得最多：${most[0]}（${most[1]} 次）` : '');
  a.querySelector('.x').textContent = '撳一下關閉';
  a.classList.add('on'); clearTimeout(MH.awT); MH.awT = setTimeout(mhAwardHide, 9000); tone(660, 990, .25, .12, 'triangle'); tone(990, 1320, .3, .1, 'triangle', .12);
}
function mhAwardHide() { const a = document.getElementById('mhAw'); if (a) a.classList.remove('on'); }

// ---------- shouting into your mic: the grown-ups hear it (and come to look where it came from) ----------
// (talking's fine; a shout held for a moment near the house's people is a noise like any other — f_levels noise())
function mhVoiceTick(dt) {
  if (!NET.on || typeof VC === 'undefined' || !VC.lvl || STATE !== 'play' || !leader || leader.frozen) { MH.loudT = 0; return; }
  const l = VC.lvl.me || 0; MH.loudT = l > .82 ? (MH.loudT || 0) + dt : Math.max(0, (MH.loudT || 0) - dt * 2);
  if (MH.loudT < .4 || mhNow() - (MH.loudAt || 0) < 3) return;
  MH.loudAt = mhNow(); MH.loudT = 0; const p = leader.pos, v = .75 + .25 * l;
  if (NET.host) noise(V3(p.x, p.y, p.z), v); else nsend({ t: 'mh', k: 'noise', p: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], v: +v.toFixed(2), c: 0 }, NET.hostId);
  if (mhNow() - (MH.loudSaid || 0) > 12) { MH.loudSaid = mhNow(); toast('太大聲喇！大人聽到你把聲……', 2.4); }
}
// ---------- per frame ----------
function mhTick(dt) {
  if (window.__NOMAYHEM) return;
  for (let i = MH_LATER.length - 1; i >= 0; i--) { const J = MH_LATER[i]; J.t -= dt; if (J.t <= 0) { MH_LATER.splice(i, 1); J.fn(); } }
  mhFeedPos();
  const L = leader && STATE === 'play' && !PAUSED ? leader : null;
  mhFanTick(dt, L); mhTrapTick(dt, L); mhVacTick(dt, L); mhToastTick(dt, L); mhSlices(dt); mhCandyTick(dt, L); mh2Tick(dt, L); mh3Tick(dt, L); mhFxTick(dt); if (L) mhLandTick(dt, L); mhVoiceTick(dt);
  const k = mhChap(); if (k !== MH.chap) { if (MH.chap && STATE === 'play') mhAward(MH.chap); MH.chap = k; }
}
