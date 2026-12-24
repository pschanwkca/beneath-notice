// =====================================================================
//  救援陷阱 · little traps round wherever a teammate has been put away
//  · they only come out while somebody is in there, and go away once everyone's been freed
//  · always in plain sight, always a way past; none of them turns you into a toy. They make a noise (whoever
//    is about comes to look) or hold you for a few seconds
//      玩具箱 / 狗玩具桶 : squeaky ducks — sneak over them (C) and they keep quiet
//      證物箱           : a sensor beam sweeping round its post — jump it
//      狗屋             : dog biscuits that crunch (sneak), a string of bells across the door (jump)
//      書枱             : a glue board — go round; stuck, struggle with Jump or have a teammate pull you off
//      回收桶           : stacked empty cans — brush past at a run and they come down (sneak)
//      失物認領箱       : a string of bells and a glue board inside the booth
//  Every one can be passed alone. Teammates the computer moves never set them off.
//  Online: each player springs their own and tells the others (the picture and the sound); the host hears the noise.
// =====================================================================
const RT = { list: [], tip: {}, warn: {}, on: {} };
const rtTip = k => ({ duck: `玩具鴨踩到會叫——按${TOUCH ? '「潛行」' : ' C '}慢慢走過就沒聲`, bone: `狗餅乾踩到會響——按${TOUCH ? '「潛行」' : ' C '}慢慢走過就沒聲`, cans: `空罐疊得搖搖欲墜——按${TOUCH ? '「潛行」' : ' C '}慢慢走過`,
  bell: '繩上掛着鈴鐺——跳過去', beam: '感應光線——掃過來時跳起避開', glue: '黏鼠板——繞過去，別踩' })[k];
let _rtM = null;
function rtMats() {
  return _rtM || (_rtM = { duck: new THREE.MeshPhysicalMaterial({ color: 0xf6c92c, roughness: .32, clearcoat: .7 }), beak: new THREE.MeshPhysicalMaterial({ color: 0xee7a22, roughness: .4, clearcoat: .5 }), eye: new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: .2 }),
    bone: new THREE.MeshStandardMaterial({ color: 0xc08a4c, roughness: .9 }), cord: new THREE.MeshStandardMaterial({ color: 0xc8362e, roughness: .8 }), gold: new THREE.MeshStandardMaterial({ color: 0xf0c050, metalness: .9, roughness: .25 }), pin: new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: .7 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc4c9ce, metalness: .9, roughness: .3 }), dark: new THREE.MeshStandardMaterial({ color: 0x22262c, metalness: .5, roughness: .4 }), red: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .22, .16) }),
    ray: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .16, .12), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }),
    tins: [0xc83a30, 0x2f7a4a, 0x2f62a8].map(c => new THREE.MeshPhysicalMaterial({ color: c, metalness: .55, roughness: .32, clearcoat: .5 })),
    card: new THREE.MeshStandardMaterial({ color: 0xe8d9b0, roughness: .8 }), glue: new THREE.MeshPhysicalMaterial({ color: 0xf2c93a, roughness: .08, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .9 }) });
}
// ---------- the pieces ----------
function rtAdd(k, place, x, y, z, o = {}) {
  const M = rtMats(), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.rot || 0; g.visible = false; g.userData.noSolid = true; LV.add(g);
  const P = (geo, mat, px, py, pz, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = mat !== M.ray && mat !== M.red; m.receiveShadow = true; m.userData.noSolid = true; par.add(m); return m; };
  const t = Object.assign({ k, place, g, x, y, z, cd: 0, a: 0, sq: 0, up: 0 }, o);
  if (k === 'duck') {
    P(ell(2.5, 1.9, 3.1, 28, 18), M.duck, 0, 1.9, 0); P(new THREE.SphereGeometry(1.65, 24, 18), M.duck, 0, 4.4, 1.5); P(ell(.8, .3, .9, 16, 10), M.beak, 0, 4.1, 3.2); const tl = P(new THREE.ConeGeometry(.9, 1.8, 14), M.duck, 0, 2.9, -2.8); tl.rotation.x = -.9;
    for (const s of [-1, 1]) { P(new THREE.SphereGeometry(.26, 10, 8), M.eye, s * .85, 4.9, 2.75); P(ell(.5, 1, 1.7, 16, 10), M.duck, s * 2.2, 2.2, -.2); }
  } else if (k === 'bone') {
    const b = P(new THREE.CapsuleGeometry(.75, 3.6, 6, 14), M.bone, 0, .75, 0); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const q of [-1, 1]) P(new THREE.SphereGeometry(1, 14, 10), M.bone, s * 2.3, .85, q * .75);
  } else if (k === 'bell') {   // (from its own spot along its own x axis, both ways: o.len is half the string)
    for (const s of [-1, 1]) { P(new THREE.CylinderGeometry(.35, .45, 3.4, 10), M.pin, s * o.len, 1.7, 0); P(new THREE.SphereGeometry(.6, 12, 10), M.cord, s * o.len, 3.4, 0); }
    const c = P(new THREE.CylinderGeometry(.13, .13, o.len * 2, 6), M.cord, 0, 2.7, 0); c.rotation.z = Math.PI / 2; t.bells = [];
    const n = Math.max(2, Math.round(o.len / 4)); for (let i = 0; i < n; i++) { const h = new THREE.Group(); h.position.set(-o.len + (i + .5) * o.len * 2 / n, 2.7, 0); g.add(h); P(new THREE.SphereGeometry(.72, 16, 12), M.gold, 0, -.75, 0, h); P(new THREE.TorusGeometry(.26, .08, 6, 12), M.gold, 0, .02, 0, h); P(new THREE.SphereGeometry(.16, 8, 6), M.eye, 0, -1.4, 0, h); t.bells.push(h); }
    t.dx = Math.cos(t.rot || 0); t.dz = -Math.sin(t.rot || 0);
  } else if (k === 'beam') {
    P(new THREE.CylinderGeometry(2, 2.6, 1.2, 24), M.dark, 0, .6, 0); P(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 18), M.steel, 0, 2, 0); t.arm = new THREE.Group(); t.arm.position.y = 2.1; g.add(t.arm);
    P(new THREE.BoxGeometry(1, .9, 1.6), M.dark, 0, 0, 1, t.arm); P(new THREE.SphereGeometry(.34, 12, 10), M.red, 0, 0, 1.9, t.arm); const r = P(new THREE.CylinderGeometry(.14, .14, o.len, 8, 1, true), M.ray, 0, 0, 2 + o.len / 2, t.arm); r.rotation.x = Math.PI / 2; t.dot = P(new THREE.SphereGeometry(.5, 12, 8), M.red, 0, 0, 2 + o.len, t.arm); t.dot.scale.set(1, .5, 1);
  } else if (k === 'cans') {
    t.tins = []; [[-3.5, 0, 0], [3.5, 0, 0], [0, 11.6, 0]].forEach((p, i) => { const c = new THREE.Group(); c.position.set(p[0], p[1], p[2]); g.add(c); P(new THREE.CylinderGeometry(3.3, 3.3, 10.4, 28), M.tins[i], 0, 5.8, 0, c); for (const q of [.35, 11.25]) P(new THREE.CylinderGeometry(q < 1 ? 2.7 : 3.2, q < 1 ? 3.2 : 2.7, .7, 28), M.steel, 0, q, 0, c); t.tins.push({ c, p }); });
    t.col = { t: 'b', x0: x - 5.6, x1: x + 5.6, y0: -999, y1: -998, z0: z - 3.2, z1: z + 3.2 }; cols.push(t.col);
  } else if (k === 'glue') { P(new THREE.BoxGeometry(14, .5, 10), M.card, 0, .25, 0); P(new THREE.BoxGeometry(12.6, .25, 8.6), M.glue, 0, .62, 0); }
  RT.list.push(t); return t;
}
// a clear spot in the region R (the same on every machine: its own seed), away from the ones already out
function rtSpot(place, k, R, rn, r, o) { const p = mhSpot(R, rn, r, false, RT.list.filter(q => q.place === place).map(q => [q.x, q.z, (q.len && q.k === 'bell' ? q.len : 5) + r + 3])); if (p) rtAdd(k, place, p[0], p[1], p[2], Object.assign({ rot: k === 'glue' ? 0 : rn() * 6.283 }, o)); return p; }
// ---------- where (from each zone's build, after the furniture — e8_world) ----------
function rtZone(id) {
  if (window.__NOMAYHEM || RT.list.some(t => t.zone === id)) return; const n0 = RT.list.length;
  if (id === 'kitchen') { const rn = mhRng(701), R = { x0: 196, x1: 286, z0: 50, z1: 96, y: 0 }; for (let i = 0; i < 4; i++) rtSpot(PLACES[1], 'duck', R, rn, 5); rtSpot(PLACES[1], 'duck', { x0: 186, x1: 224, z0: 92, z1: 150, y: 0 }, rn, 5); }
  if (id === 'garage' && GS.ev) { const B = GS.ev; rtAdd('beam', PLACES[2], B.cx, B.y, B.z0 - 8, { len: 40, sweep: 1.25, mid: Math.PI }); }
  if (id === 'yard') {
    const rn = mhRng(703); rtAdd('bell', PLACES[3], 2300, GY, 370, { len: 17, rot: 0 }); for (let i = 0; i < 3; i++) rtSpot(PLACES[3], 'bone', { x0: 2264, x1: 2336, z0: 336, z1: 366, y: GY }, rn, 3.4);
    rtSpot(PLACES[4], 'glue', { x0: 2691, x1: 2749, z0: 121, z1: 186, y: DECK + 66 }, rn, 6.5); }
  if (id === 'road' && ST.bin) { const rn = mhRng(704), B = ST.bin; for (let i = 0; i < 2; i++) rtSpot(PLACES[5], 'cans', { x0: B.cx - 38, x1: B.cx + 38, z0: 700, z1: 727, y: GY }, rn, 7, { rot: 0 }); }
  if (id === 'park' && PK.bucket) { const rn = mhRng(705), B = PK.bucket; for (const R of [{ x0: B.x - 34, x1: B.x + 34, z0: B.z + 17, z1: B.z + 42, y: GY }, { x0: B.x + 23, x1: B.x + 44, z0: B.z - 26, z1: B.z + 26, y: GY }, { x0: B.x - 34, x1: B.x + 34, z0: B.z - 42, z1: B.z - 17, y: GY }]) for (let i = 0; i < 2; i++) rtSpot(PLACES[6], 'duck', R, rn, 4.6); }
  if (id === 'school' && SC.booth) { const rn = mhRng(706), b = LF.box; rtAdd('bell', PLACES[7], 2301, GY, b.z1 + 32, { len: 18, rot: 0 }); rtSpot(PLACES[7], 'glue', { x0: b.x0 - 8, x1: b.x1 + 4, z0: b.z1 + 1, z1: b.z1 + 26, y: GY + .6 }, rn, 7); }
  for (let i = n0; i < RT.list.length; i++) RT.list[i].zone = id;
}

// ---------- sprung ----------
function rtFire(t, C) {
  const p = V3(t.k === 'bell' || t.k === 'beam' ? C.pos.x : t.x, t.y + 1, t.k === 'bell' || t.k === 'beam' ? C.pos.z : t.z);
  rtFx(t); if (NET.on) nsend({ t: 'rt', i: RT.list.indexOf(t) });
  if (t.k === 'glue') { C.rtGlue = { x: C.pos.x, z: C.pos.z, y: t.y, k: 1 }; C.vel.set(0, 0, 0); C.squash = .6; toast(NET.on || party.length > 1 ? '被黏住了！按「跳」掙扎，或等隊友來拉你' : '被黏住了！按「跳」掙扎', 3); return; }
  const v = t.k === 'beam' ? .95 : t.k === 'cans' ? .9 : .7;
  if (!NET.on || NET.host) noise(p, v, .3); else nsend({ t: 'mh', k: 'noise', p: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], v, c: .3 }, NET.hostId);
  toast({ duck: '吱——！玩具鴨叫了，有人會過來看', bone: '咔嚓！踩碎了狗餅乾，有人會過來看', bell: '叮鈴鈴！碰響了鈴鐺，有人會過來看', beam: '嗶嗶嗶！警報響了，有人會過來看', cans: '乒乒乓乓！空罐倒下了，有人會過來看' }[t.k], 2.6);
}
function rtFx(t) {
  if (!t) return; const v = clamp(1.25 - camera.position.distanceTo(t.g.position) / 420, .08, 1); t.cd = { duck: 1.8, bone: 2.2, bell: 2.6, beam: 3, cans: 26, glue: 0 }[t.k]; t.sq = 1;
  if (t.k === 'duck') { tone(620, 1500, .13, .22 * v, 'square'); tone(1500, 700, .2, .2 * v, 'square', .13); }
  else if (t.k === 'bone') { nz(.07, 2600, 1.2, .4 * v); nz(.05, 1500, 1.4, .3 * v); for (let i = 0; i < 8; i++) emit(V3(t.x, t.y + 1, t.z), V3(R(-10, 10), R(4, 14), R(-10, 10)), new THREE.Color(.5, .32, .16), R(.2, .4), R(.3, .6), 260, 1); }
  else if (t.k === 'bell') for (let i = 0; i < 6; i++) tone(2100 + (i * 7 % 5) * 260, 2050 + (i * 7 % 5) * 260, .4, .09 * v, 'sine', i * .09);
  else if (t.k === 'beam') for (let i = 0; i < 4; i++) tone(980, 980, .12, .16 * v, 'square', i * .2);
  else if (t.k === 'cans') { for (let i = 0; i < 7; i++) { tone(700 + (i * 5 % 7) * 190, 420, .16, .13 * v, 'triangle', i * .11); } SND.clang(.9 * v); t.fall = .001; if (t.col) { t.col.y0 = -999; t.col.y1 = -998; } }
}
// ---------- every frame ----------
function rtTick(dt) {
  if (!RT.list.length || !WORLD) return; const L = leader && STATE === 'play' && !PAUSED && !leader.frozen && mine(leader) && !leader.jail && !(typeof GHOST !== 'undefined' && GHOST.on) ? leader : null;
  for (const p of PLACES) if (p) RT.on[p] = party.some(C => C.frozen && C.toyAt === 'box' && C.toyPlace === p);
  for (const C of party) if (C.rtGlue) rtStuck(C, dt);
  for (const t of RT.list) {
    const on = RT.on[t.place]; t.up = clamp(t.up + dt * (on ? 2.6 : -3), 0, 1); const vis = t.up > 0; if (t.g.visible !== vis) t.g.visible = vis;
    if (!vis) { t.cd = 0; t.fall = 0; if (t.tins) { rtStack(t); if (t.col.y0 > -900) { t.col.y0 = -999; t.col.y1 = -998; } } continue; }
    if (t.cd > 0) t.cd -= dt; t.sq = Math.max(0, t.sq - dt * 2.4);
    const e = easeIO(t.up), sq = t.k === 'duck' ? Math.sin(t.sq * Math.PI) * .45 : 0; t.g.scale.set(e * (1 + sq * .4) || .001, e * (1 - sq) || .001, e * (1 + sq * .4) || .001);
    if (t.bells) t.bells.forEach((h, i) => { h.rotation.x = Math.sin(T * 26 + i) * t.sq * .9 + Math.sin(T * 1.6 + i) * .05; });
    if (t.arm) { t.ang = t.mid + Math.sin(rtClock() * .75) * t.sweep; t.arm.rotation.y = t.ang; const hot = t.cd > 0 && Math.sin(T * 22) > 0; t.arm.scale.y = hot ? 2.2 : 1; }
    if (t.tins) rtCans(t, dt, on);
    if (!on || t.up < 1 || !L) continue;
    const dx = L.pos.x - t.x, dz = L.pos.z - t.z, d = Math.hypot(dx, dz), dy = L.pos.y - t.y; if (d > 60 || Math.abs(dy) > 14) continue;
    if (!RT.warn[t.place]) { RT.warn[t.place] = 1; toast(`小心：${t.place}四周有陷阱`, 2.2); RT.tipT = T + 2.4; }
    else if (!RT.tip[t.k] && d < 34 && T > (RT.tipT || 0)) { RT.tip[t.k] = 1; RT.tipT = T + 3.6; toast(rtTip(t.k), 3.4); }
    if (t.cd > 0 || L.rtGlue) continue;
    let hit = false;
    if (t.k === 'duck' || t.k === 'bone') hit = d < (t.k === 'duck' ? 3.2 : 2.8) + L.r * .5 && dy > -1 && dy < 2.6 && !L.crouch;
    else if (t.k === 'cans') hit = !t.fall && d < 8.6 + L.r && dy < 12 && !L.crouch && Math.hypot(L.vel.x, L.vel.z) > 5;
    else if (t.k === 'glue') hit = Math.abs(dx) < 6.4 && Math.abs(dz) < 4.4 && dy < 1.1 && dy > -.6 && !(L.rtOff && T - L.rtOff < 3);
    else if (t.k === 'bell') { const u = dx * t.dx + dz * t.dz, w = dz * t.dx - dx * t.dz; hit = Math.abs(u) < t.len && Math.abs(w) < .5 + L.r * .5 && dy < 2.7; }
    else if (t.k === 'beam') { const sx = Math.sin(t.ang), sz = Math.cos(t.ang), u = dx * sx + dz * sz, w = dx * sz - dz * sx; hit = u > 2 && u < 2 + t.len && Math.abs(w) < L.r * .7 && dy < 2.1; }
    if (hit) rtFire(t, L);
  }
}
const rtClock = () => NET.on ? Date.now() / 1000 % 10000 : T;
function rtStack(t) { for (const q of t.tins) { q.c.position.set(...q.p); q.c.rotation.set(0, 0, 0); q.c.visible = true; } }
function rtCans(t, dt, on) {
  if (!t.fall) { if (on && t.up >= 1 && t.col.y0 < -900) { t.col.y0 = t.y; t.col.y1 = t.y + 22; } t.tins[2].c.rotation.z = Math.sin(T * 2.3) * .025; return; }
  t.fall += dt; const f = t.fall;
  t.tins.forEach((q, i) => { const s = i === 1 ? 1 : i === 0 ? -1 : .4, k = Math.min(1, f / .5), e = k * k, roll = Math.min(f, 1.6);
    q.c.rotation.z = -s * e * Math.PI / 2 * (i === 2 ? 2.5 : 1); q.c.position.set(q.p[0] + s * (e * 6 + roll * 5), lerp(q.p[1], 3.3, e), (i === 2 ? 1 : -.4) * roll * 7); q.c.visible = f < 2.4 || Math.floor(f * 12) % 2 === 0; if (f > 3) q.c.visible = false; });
  if (t.cd <= 0) { t.fall = 0; rtStack(t); }   // (whoever's about has stacked them up again)
}
function rtStuck(C, dt) {
  const G0 = C.rtGlue; if (C.frozen || !mine(C)) { C.rtGlue = null; return; }
  C.pos.x = G0.x; C.pos.z = G0.z; C.vel.x = C.vel.z = 0; C.climbing = false; C.leap = null;
  if (C.vel.y > 20) { C.vel.y = 0; C.pos.y = G0.y + .7; G0.k -= .2; C.squash = -.4; SND.swish(); for (let i = 0; i < 4; i++) emit(V3(G0.x, G0.y + .8, G0.z), V3(R(-6, 6), R(3, 8), R(-6, 6)), new THREE.Color(1.1, .9, .3), R(.12, .22), R(.3, .5), 120, 1); }
  if (C.pos.y > G0.y + 1) C.pos.y = G0.y + 1;
  G0.k -= dt * .12; if (party.some(F => F !== C && !F.frozen && !F.rtGlue && F.pos.distanceTo(C.pos) < 7 && (NET.on || !F.queue || F.queue.length < 3))) G0.k -= dt * .5;   // (a teammate beside you pulls)
  if (G0.k <= 0) { C.rtGlue = null; C.rtOff = T; if (C === leader) toast('掙脫了！', 1.2); }
}
