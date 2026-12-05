// =====================================================================
//  失物認領箱 · the lost-and-found box in the school guard's booth
//  A teammate who turns into a toy anywhere out in the school grounds (the playground, the covered
//  walkway, the planters, the benches) doesn't stay there: 保安伯伯 puts down his paper, walks out of
//  his booth, picks the toy up and drops it in the lost-and-found box beside his chair, then sits back
//  down. To get them back, sneak into the booth — through the door at the back, while he reads or
//  while he's out — and use a Prototype there (e3_toy: only inside the booth; through the wall won't do).
//  The drain and the building are out of his way: a toy there stays where it fell.
// =====================================================================
const LF = { box: { x0: 2280, x1: 2316, z0: 4350, z1: 4386, h: 26 }, chair: [2264, 4396], door: [[2300, 4428], [2300, 4472]] };
function buildLostFound() {
  const B = LF.box, W = 1.1;
  // kraft cardboard, a strip of brown tape, the guard's marker-pen label
  const [c, x] = cnv(512, 256), n = noiseField(128, 64, 3, 5, 8807);
  const id = x.createImageData(512, 256), d = id.data;
  for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const k = (j * 512 + i) * 4, v = .92 + (n[(j >> 2) * 128 + (i >> 2)] - .5) * .16 + (hashI(j * 512 + i) - .5) * .05 + (j % 9 === 0 ? -.025 : 0); d[k] = 196 * v; d[k + 1] = 154 * v; d[k + 2] = 104 * v; d[k + 3] = 255; }
  x.putImageData(id, 0, 0);
  const kraft = new THREE.MeshStandardMaterial({ map: tex(c), roughness: .95 });
  const [lc, lx] = cnv(512, 256); lx.drawImage(c, 0, 0);
  lx.fillStyle = 'rgba(150,104,58,.85)'; lx.fillRect(0, 0, 512, 34);   // the tape along the top edge
  lx.fillStyle = 'rgba(255,255,255,.08)'; lx.fillRect(0, 6, 512, 5);
  lx.save(); lx.translate(256, 132); lx.rotate(-.04); lx.textAlign = 'center'; lx.fillStyle = '#1c1c22';
  lx.font = `700 96px ${HAND}`; lx.fillText('失物認領', 0, 18); lx.font = `700 40px "Fredoka", sans-serif`; lx.fillStyle = '#2a3a8a'; lx.fillText('LOST & FOUND', 0, 76); lx.restore();
  lx.strokeStyle = '#c03a2a'; lx.lineWidth = 6; lx.lineCap = 'round'; lx.beginPath(); lx.moveTo(110, 228); lx.lineTo(402, 222); lx.stroke();
  const label = new THREE.MeshStandardMaterial({ map: tex(lc), roughness: .92 });
  const y0 = GY, y1 = GY + B.h;
  box(B.x0, B.x1, y0, y0 + 1.2, B.z0, B.z1, kraft, { cast: false });
  box(B.x0, B.x1, y0, y1, B.z0, B.z0 + W, kraft); box(B.x0, B.x0 + W, y0, y1, B.z0 + W, B.z1 - W, kraft); box(B.x1 - W, B.x1, y0, y1, B.z0 + W, B.z1 - W, kraft);
  box(B.x0, B.x1, y0, y1, B.z1 - W, B.z1, kraft);
  { const s = mesh(new THREE.PlaneGeometry(B.x1 - B.x0 - 1, (B.x1 - B.x0 - 1) / 2), label, (B.x0 + B.x1) / 2, y0 + B.h * .52, B.z1 + .06, { cast: false }); s.scale.y = B.h * .9 / ((B.x1 - B.x0 - 1) / 2); }
  // the flaps, hinged at the rim: the back one standing, the sides sagging (each its own droop)
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const flap = (w, l, hx, hz, axis, sign, droop) => { const g = new THREE.Group(); g.position.set(hx, y1 - .2, hz); LV.add(g);
    const f = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? w : l, .7, axis === 'x' ? l : w), kraft); f.castShadow = true; f.receiveShadow = true; g.add(f);
    if (axis === 'x') { f.position.z = sign * l / 2; g.rotation.x = sign * droop; } else { f.position.x = sign * l / 2; g.rotation.z = -sign * droop; } return g; };
  flap(B.x1 - B.x0, 13, cx, B.z0, 'x', -1, -.35);   // (the front flap's long gone: the label shows)
  flap(B.z1 - B.z0, 11, B.x0, cz, 'z', -1, .75); flap(B.z1 - B.z0, 11, B.x1, cz, 'z', 1, -.12);
  // what's in it already: a water bottle on its side, a pencil case, one glove
  const blue = new THREE.MeshPhysicalMaterial({ color: 0x3a7ad0, roughness: .25, clearcoat: .8 }), capM = new THREE.MeshStandardMaterial({ color: 0xf0eee6, roughness: .5 });
  resGroup(cmGroup(22, 7, 7, ({ part }) => { part(new THREE.CylinderGeometry(3.5, 3.5, 18, 20), blue, -2, 0, 0, { r: [0, 0, Math.PI / 2] }); part(new THREE.CylinderGeometry(2.2, 2.4, 4, 16), capM, 9, 0, 0, { r: [0, 0, Math.PI / 2] }); }, [blue, capM]), cx - 6, B.z0 + 9, y0 + 1.2, 22, 7, 7, .4, 4, '水樽', true);
  const red = new THREE.MeshStandardMaterial({ color: 0xc8403a, roughness: .7 }), zip = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: .4, metalness: .4 });
  resGroup(cmGroup(16, 4.5, 6, ({ part }) => { part(new THREE.CapsuleGeometry(2.25, 11.5, 6, 14), red, 0, 0, 0, { r: [0, 0, Math.PI / 2], s: [1, 1, 1.3] }); part(new THREE.BoxGeometry(13, .5, .6), zip, 0, 2.2, 0); }, [red, zip]), cx + 8, B.z1 - 9, y0 + 1.2, 16, 4.5, 6, .4, 4, '筆袋', true);
  { const g = mesh(new THREE.BoxGeometry(9, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0xe0a040, roughness: 1 }), cx - 9, y0 + 1.9, cz + 7, { cast: false }); g.rotation.y = .5; }
}

// ---------- 保安伯伯 fetches it ----------
function lfEligible(p) {
  if (!SC.grd || !SC.booth) return false;
  const inGrounds = p.x > 940 && p.x < 3180 && p.z > SC_YARD.z0 + 4 && p.z < SC_WALK.z1 - 4;
  return inGrounds && p.y > GY - 4 && p.y < GY + 66 && !(p.x > SC.booth.x0 - 4 && p.x < SC.booth.x1 + 4 && p.z > SC.booth.z0 - 4 && p.z < SC.booth.z1 + 4);
}
// straight lines, round the planters, the fountain, the walkway's pillars and his own booth
function lfRects() {
  if (LF.rects) return LF.rects; const r = [];
  for (const B of SC.bush) r.push([B.x0 - 8, B.x1 + 8, B.z0 - 8, B.z1 + 8]);
  r.push([1480, 1540, 4960, 4994]); r.push([SC.booth.x0, SC.booth.x1, SC.booth.z0, SC.booth.z1]);
  for (let x = 1000; x < 3200; x += 300) if (Math.abs(x - 2060) >= 80) r.push([x - 12, x + 12, 4888, 4912]);
  return (LF.rects = r);
}
function lfSegHit(a, b, r, pad) {   // does a → b cross rect r (grown by pad)?
  const x0 = r[0] - pad, x1 = r[1] + pad, z0 = r[2] - pad, z1 = r[3] + pad; let t0 = 0, t1 = 1; const dx = b[0] - a[0], dz = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dz, a[1] - z0], [dz, z1 - a[1]]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; } const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } }
  return t1 - t0 > 1e-4;
}
function lfRoute(a, b, depth = 0) {
  const inR = (p, r) => p[0] > r[0] - 18 && p[0] < r[1] + 18 && p[1] > r[2] - 18 && p[1] < r[3] + 18;   // (a toy up on a planter: he just walks up to it)
  if (depth < 5) for (const r of lfRects()) if (!inR(a, r) && !inR(b, r) && lfSegHit(a, b, r, 18)) {
    let best = null, bl = 1e9;
    for (const c of [[r[0] - 26, r[2] - 26], [r[1] + 26, r[2] - 26], [r[0] - 26, r[3] + 26], [r[1] + 26, r[3] + 26]]) { if (lfSegHit(a, c, r, 18) || lfSegHit(c, b, r, 18)) continue; const l = Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1]); if (l < bl) { bl = l; best = c; } }
    if (best) return [best, ...lfRoute(best, b, depth + 1)];
  }
  return [b];
}
function lfStart(J) {
  const G = SC.grd, P = G.H.pos; G.f = { J, st: 'stand', t: 0, sit: 1, wps: [] }; G.mode = 'fetch'; G.paper.visible = false;
  if (!SC.said.lf || T - SC.said.lf > 25) { SC.said.lf = T; sayW(G.name, '……誰家孩子掉了玩具？', G.col, 2.4); }
  P.y = GY;
}
function lfGo(G, wps, sp, dt) {   // walks the waypoints; true when there
  const H = G.H, P = H.pos; const w = wps[0]; if (!w) return [true, 0];
  const dx = w[0] - P.x, dz = w[1] - P.z, d = Math.hypot(dx, dz), s = sp * dt;
  if (d < s + .5) { P.x = w[0]; P.z = w[1]; wps.shift(); return [!wps.length, d]; }
  P.x += dx / d * s; P.z += dz / d * s; H.yaw = angDamp(H.yaw, Math.atan2(dx, dz), 6, dt); return [false, s];
}
function lfTick(G, dt) {
  const F = G.f, H = G.H, P = H.pos, J = F.J, C = J && J.C; F.t += dt; let moveD = 0, bend = 0, armK = 0;
  const lost = J !== TAKE.job;   // (rescued before he got there, or the chapter ended)
  if (F.st === 'stand') { F.sit = Math.max(0, 1 - F.t / .6); if (F.t > .65) { F.st = 'out'; F.t = 0; F.wps = LF.door.map(p => p.slice()); } }
  else if (F.st === 'out') { const [ok, d] = lfGo(G, F.wps, 70, dt); moveD = d; H.aimT.set(P.x + Math.sin(H.yaw) * 100, GY + 20, P.z + Math.cos(H.yaw) * 100);
    if (lost) { F.st = 'home'; F.wps = lfHomeWps(P); } else if (ok) { F.st = 'go'; const a = takeApproach(P, C.pos, 20); F.wps = lfRoute([P.x, P.z], [a.x, a.z]); } }
  else if (F.st === 'go') { const [ok, d] = lfGo(G, F.wps, 72, dt); moveD = d; H.aimT.copy(C.pos);
    if (lost) { F.st = 'home'; F.wps = lfHomeWps(P); } else if (ok || Math.hypot(C.pos.x - P.x, C.pos.z - P.z) < 24) { F.st = 'grab'; F.t = 0; F.from = C.pos.clone(); } }
  else if (F.st === 'grab') {
    if (lost && C.toyAt !== 'hand') { F.st = 'home'; F.wps = lfHomeWps(P); }
    else { H.yaw = angDamp(H.yaw, Math.atan2(F.from.x - P.x, F.from.z - P.z), 6, dt); H.aimT.copy(F.from); armK = 1;
      const k = clamp((F.t - .55) / .45, 0, 1); if (k > 0) { if (C.toyAt !== 'hand') { C.toyAt = 'hand'; refreshPartyHUD(); } C.pos.lerpVectors(F.from, handW(H, 0).add(V3(0, -C.h * .45, 0)), easeIO(k)); }
      bend = sstep(.05, .55, F.t) * (1 - sstep(.95, 1.35, F.t));
      if (F.t > 1.35) { F.st = 'carry'; F.wps = [...lfRoute([P.x, P.z], LF.door[1]), LF.door[0].slice(), [2298, 4410]]; if (!SC.said.lf2 || T - SC.said.lf2 > 25) { SC.said.lf2 = T; sayW(G.name, '……先放到失物認領處，等他自己來拿。', G.col, 2.6); } } } }
  else if (F.st === 'carry') { const [ok, d] = lfGo(G, F.wps, 64, dt); moveD = d; armK = 1; takeHold(C, handW(H, 0)); H.aimT.set(P.x + Math.sin(H.yaw) * 100, GY + 30, P.z + Math.cos(H.yaw) * 100); if (ok) { F.st = 'drop'; F.t = 0; } }
  else if (F.st === 'drop') { const bx = (LF.box.x0 + LF.box.x1) / 2, bz = (LF.box.z0 + LF.box.z1) / 2; H.yaw = angDamp(H.yaw, Math.atan2(bx - P.x, bz - P.z), 6, dt); H.aimT.set(bx, GY, bz); armK = 1;
    bend = sstep(0, .45, F.t) * (1 - sstep(.8, 1.1, F.t)) * .7;
    if (F.t < .7) takeHold(C, V3(bx, GY + 44, bz).lerp(handW(H, 0), 1 - F.t / .7));
    else if (C.toyAt === 'hand') takeDrop(J, V3(R(LF.box.x0 + 6, LF.box.x1 - 6), GY + 14, R(LF.box.z0 + 6, LF.box.z1 - 6)));
    if (F.t > 1.15) { F.st = 'home'; F.wps = [LF.chair.slice()]; } }
  else if (F.st === 'home') { const [ok, d] = lfGo(G, F.wps, 70, dt); moveD = d; H.aimT.set(P.x + Math.sin(H.yaw) * 100, GY + 20, P.z + Math.cos(H.yaw) * 100); if (ok) { F.st = 'sit'; F.t = 0; } }
  else if (F.st === 'sit') { H.yaw = angDamp(H.yaw, -Math.PI / 2 - .3, 6, dt); F.sit = Math.min(1, F.t / .6); if (F.t > .65) { G.f = null; lfSeat(G); G.mode = 'news'; G.t = R(7, 11); return; } }
  lfPose(G, moveD, F.sit, dt);
  if (bend > 0 || armK > 0) takeBend(H, bend, armK);
  if (F.st === 'drop') { const A = H.arms[0]; A.sh.rotation.set(-1.5, 0, 0); A.el.rotation.x = -.3; }
}
function lfHomeWps(P) { const out = P.z > SC.booth.z1 - 8 || P.x > SC.booth.x1 || P.x < SC.booth.x0; return out ? [...lfRoute([P.x, P.z], LF.door[1]), LF.door[0].slice(), LF.chair.slice()] : [LF.chair.slice()]; }
// walking / standing, blended back towards his seated pose by sit (1 = in the chair)
function lfPose(G, moveD, sit, dt) {
  const H = G.H; H.pos.y = GY + 10 * sit;
  H.aim.lerp(H.aimT, 1 - Math.exp(-3 * dt)); humanAnim(H, moveD, dt); humanAimArm(H, 0, dt);
  if (sit > 0) { humanSettle(H, sit); H.pelvis.position.y = lerp(H.pelvis.position.y, 44, sit); for (const L of H.legs) { L.hip.rotation.x = lerp(L.hip.rotation.x, -1.45, sit); L.knee.rotation.x = lerp(L.knee.rotation.x, 1.5, sit); L.ankle.rotation.x = lerp(L.ankle.rotation.x, 0, sit); } }
}
function lfSeat(G) {
  const H = G.H, B = SC.booth; H.pos.set(B.x0 + 64, GY + 10, B.z0 + 60); H.yaw = -Math.PI / 2 - .3; humanSettle(H, 1); H.pelvis.position.set(0, 44, 0);
  for (const L of H.legs) { L.hip.rotation.set(-1.45, 0, 0); L.knee.rotation.x = 1.5; L.ankle.rotation.set(0, 0, 0); }
  H.root.position.copy(H.pos); H.root.rotation.y = H.yaw; G.paper.visible = true;
}
// online: everyone but the host just follows where he is
function lfNet(G, x, z, yaw, sit, dt) {
  const H = G.H; if (!G.netF) { G.netF = true; G.paper.visible = false; }
  const moveD = scNetMove(H, x, z, yaw, dt); H.aimT.set(H.pos.x + Math.sin(H.yaw) * 100, GY + 20, H.pos.z + Math.cos(H.yaw) * 100);
  lfPose(G, moveD > .02 ? moveD : 0, sit, dt);
}
