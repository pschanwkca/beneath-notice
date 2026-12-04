// =====================================================================
//  捉人迴旋揈 · grab a teammate (or a rival), swing them round and round, let go and they fly
//  Hold Z (or the right mouse button, when someone's right in front of you) — phone: hold 捉人.
//  Turn the movement keys / the stick in circles and the swing builds speed; it has momentum:
//  each circle adds to it, stop turning and it carries on, slowing down. Let go of the button
//  and they fly off the way they were going at that moment — the faster the spin, the further.
//  Held without spinning you just walk them along (to a glass jar, say — e53_jar).
//  The one being swung watches the one swinging them. Mash jump to wriggle free.
//  Online: the grabber's game spins and throws; whoever owns the one thrown flies them (g_net 'fling').
// =====================================================================
const PRK = { grab: null, mHold: false, tHold: false, was: false, told: false, noOne: 0 };
const GRAB_MAX = 22;                                   // (seconds anyone can be held)
const SW = { WMAX: 13, K: .8, FR: .5, FR_IDLE: .65, SPIN: 1.3, THROW: 2.2 };
const SW_MASS = { bear: 1.45, tort: 1.35, hog: 1.15, coon: 1.05, mole: 1, dad: 1, cham: .9, frog: .85, rab: .85, gecko: .75, sq: .8, bat: .7 };   // heavy ones spin slower and fly less far
const SW_POW = { bear: 1.3, hog: 1.1, coon: 1.05, tort: .85, bat: .8, gecko: .85 };   // and some arms are stronger
function prkWho(C) { return C ? partyName(C.id) : ''; }
function wrapPi(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
// who's right in front of you (and close enough to take hold of)
function swingTarget(C) {
  const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw); let best = null, bd = 1e9;
  for (const T of party) {
    if (T === C || T.frozen || T.dig || !T.root.visible || T.carried || T.jail || T.grabBy) continue;
    const dx = T.pos.x - C.pos.x, dz = T.pos.z - C.pos.z, d = Math.hypot(dx, dz);
    if (d > C.r + T.r + 6 || Math.abs(T.pos.y - C.pos.y) > Math.max(C.h, T.h) * .8) continue;
    if (d > .5 && (dx * fx + dz * fz) / d < .3) continue;
    if (d < bd) { bd = d; best = T; }
  }
  return best;
}
// the right mouse button grabs only when someone's right there; otherwise it's the character's own move
function swingTryMouse() { const C = leader; if (!C || PRK.grab || !swingCan(C) || C.jail || C.grabBy || !swingTarget(C)) return false; PRK.mHold = true; return true; }
function swingCan(C) { return C && mine(C) && STATE === 'play' && !C.frozen && !(typeof GHOST !== 'undefined' && GHOST.on) && !C.climbing && !C.mantle && !C.carried && !C.on && !(C.tumble > 0) && !EMO.open && !POUCH.open; }
// ---------- taking hold, letting go ----------
function swingGrab(C, T) {
  PRK.grab = { id: T.id, t: 0, w: 0, th: Math.atan2(T.pos.x - C.pos.x, T.pos.z - C.pos.z), phi: null }; C.grabbing = true; C.yaw = PRK.grab.th; T.heldBy = C.id; T.swTh = null;
  grabSet(T, C.id, true); SND.push(); impNote('grab', C.id, T.id); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
}
function prankRelease(C) { swingRelease(C, false); }   // (let go gently: the jar, a wriggle, a fall)
function swingRelease(C, fling) {
  const Gb = PRK.grab; if (!Gb) return; PRK.grab = null; PRK.mHold = PRK.tHold = false; swPathShow(false);
  if (C) { C.grabbing = false; C.swingLock = false; C.swW = 0; C.swTilt = 0; }
  const V = chars[Gb.id]; if (!V) return; if (V.heldBy === (C && C.id)) V.heldBy = null; if (!mine(V)) { V.swTilt = 0; V.swTh = null; }
  if (fling && Math.abs(Gb.w) > SW.THROW && C) { swingFling(C, V, Gb.w, Gb.th); return; }
  if (V.grabBy === (C && C.id)) grabSet(V, C.id, false); else if (NET.on && C) nsend({ t: 'grab', id: V.id, by: C.id, on: 0 });
}
function grabSet(T, by, on) { if (mine(T)) grabApply(T, on ? by : null); if (NET.on) nsend({ t: 'grab', id: T.id, by, on: on ? 1 : 0 }); }
function grabApply(T, by) {
  const was = T.grabBy; T.grabBy = by; T.heldBy = by; T.grabT = 0; T.struggle = 0; T.swTh = null;
  if (by && T === leader) toast(`${prkWho(chars[by])}捉住咗你！狂撳跳掣掙甩佢`, 2.4);
  if (!by) { T.swTilt = 0; if (was && T === leader) T.vel.y = Math.max(T.vel.y, 12); }
}
// ---------- the throw ----------
function swingVel(C, V, w, th) {
  const s = Math.sign(w) || 1, a = Math.min(Math.abs(w), SW.WMAX), m = SW_MASS[V.id] || 1, p = SW_POW[C.id] || 1, k = p / Math.sqrt(m);
  const tx = Math.cos(th) * s, tz = -Math.sin(th) * s;   // (the way they're going round at that moment)
  const vh = (22 + a * 9.5) * k, vy = (28 + a * 4.6) * Math.min(1.15, k);
  return V3(tx * vh, vy, tz * vh);
}
function swingFling(C, V, w, th) {
  const v = swingVel(C, V, w, th), p = V.pos.clone(); p.y += .6;
  flingApplyAny(V, p, v, C.id); if (NET.on) nsend({ t: 'fling', id: V.id, by: C.id, p: p.toArray().map(x => +x.toFixed(2)), v: v.toArray().map(x => +x.toFixed(1)) });
  impNote('sw', C.id, V.id); SND.swish(); cam.shake = Math.max(cam.shake, .18);
  if (C === leader) toast(`揈咗${prkWho(V)}出去！`, 1.4);
}
function flingApplyAny(V, p, v, by) {
  V.heldBy = null; V.swTh = null;
  if (!mine(V)) { V.grabBy = null; V.swTilt = 0; V.flSeen = { t: 0 }; return; }   // (someone else's player: their game flies them; we just tumble them on the way)
  V.grabBy = null; V.swTh = null; V.struggle = 0; V.pos.copy(p); V.climbing = false; V.mantle = null; V.on = null; V.hop = null; V.crouch = false;
  V.fling = { t: 0, by, x: p.x, z: p.z, roll: 0 };
  if (V === leader) { V.vel.copy(v); V.grounded = false; V.tumble = 1.6; toast(`${prkWho(chars[by])}揈咗你出去！`, 1.6); }
  else { V.kb = { vx: v.x, vz: v.z, vy: v.y, t: 1.6, fly: true }; V.tumble = 1.6; }
}
// landing: a puff of dust, a thud, and how far that was
function flingTick(C, dt) {
  const F = C.fling; if (!F) return; F.t += dt; F.roll += dt * 11;
  const ground = C === leader ? C.grounded : !!(C.kb && C.kb.gr);
  if ((ground && F.t > .15) || F.t > 3.5 || C.frozen || C.grabBy) {
    C.fling = null; C.swTilt = 0; C.flRoll = 0; if (C === leader) C.tumble = Math.min(C.tumble || 0, .35); else if (C.kb) C.kb.t = Math.min(C.kb.t, .2);
    if (ground) { const d = Math.hypot(C.pos.x - F.x, C.pos.z - F.z), cm = d * 4 / ((chars.dad && chars.dad.h) || 5);
      SND.thud(.22 * clamp(1.15 - camera.position.distanceTo(C.pos) / 520, .06, 1)); for (let i = 0; i < 10; i++) emit(V3(C.pos.x, C.pos.y + .4, C.pos.z), V3(R(-12, 12), R(3, 9), R(-12, 12)), new THREE.Color(.34, .31, .28), R(.3, .6), R(.4, .7), 30, 2);
      if (C === leader || chars[F.by] === leader) toast(`飛咗 ${cm >= 100 ? (cm / 100).toFixed(1) + ' 米' : Math.round(cm) + ' 厘米'}！`, 1.5); }
    return;
  }
  C.flRoll = F.roll;   // (tumbling head over heels on the way)
}
// a computer teammate knocked about: a short hop, kept on the level it's on (or, flung, wherever it lands)
function folKnock(F, from, pw) {
  const dx = F.pos.x - from.x, dz = F.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
  F.kb = { vx: dx / d * 30 * pw, vz: dz / d * 30 * pw, vy: 12 + 22 * pw, t: .3 + .4 * Math.min(1, pw) }; F.tumble = F.kb.t;
}
function folKbTick(F, dt) {
  const K = F.kb; K.t -= dt; K.vy = Math.max(TERM, K.vy - G * dt); K.gr = false;
  const nx = F.pos.x + K.vx * dt, nz = F.pos.z + K.vz * dt, [s0] = supportAt(F.pos.x, F.pos.z, F.r * .55, F.pos.y + 1), [s1] = supportAt(nx, nz, F.r * .55, F.pos.y + 1);
  const wall = solidAt(nx, F.pos.y + F.h * .5, nz) || (s1 > F.pos.y + 1.2);
  if (!wall && (K.fly || s1 > s0 - 3)) { F.pos.x = nx; F.pos.z = nz; } else { K.vx *= K.fly ? -.25 : -.2; K.vz *= K.fly ? -.25 : -.2; }
  const [sup] = supportAt(F.pos.x, F.pos.z, F.r * .55, F.pos.y + 1); F.pos.y += K.vy * dt; let gr = false;
  if (F.pos.y <= sup) { F.pos.y = sup; K.vy = 0; gr = true; const k = Math.max(0, 1 - 7 * dt); K.vx *= k; K.vz *= k; }
  const top = ceilAt ? ceilAt(F.pos.x, F.pos.z, F.pos.y)[0] : 1e9; if (F.pos.y + F.h > top && K.vy > 0) { K.vy = 0; F.pos.y = top - F.h; }
  K.gr = gr; F.tumble = Math.max(F.tumble || 0, .05); F.state = 'tumble'; F.spd = 0; flingTick(F, dt);
  if (K.t <= 0 && gr) { F.kb = null; F.tumble = 0; }
  return true;
}
// ---------- the swing: turning the stick round builds speed ----------
const _swF = V3(), _swR = V3();
function grabberTick(C, dt) {
  const Gb = PRK.grab, V = chars[Gb.id]; Gb.t += dt;
  if (!V || V.frozen || V.jail || V.dig || C.frozen || C.climbing || C.tumble > 0 || Gb.t > GRAB_MAX || V.pos.distanceTo(C.pos) > 40 || Math.abs(V.pos.y - C.pos.y) > 14) { swingRelease(C, false); return; }
  const mv = readMove(); let cranked = false;
  if (mv.m > .45) {
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const phi = Math.atan2(fx * mv.y + rx * mv.x, fz * mv.y + rz * mv.x);
    if (Gb.phi !== null) { const d = wrapPi(phi - Gb.phi);
      if (Math.abs(d) > .01 && Math.abs(d) < 2.4) { cranked = true;   // (each bit of a circle pushes the spin: the same way speeds it up, the other way brakes)
        const m = SW_MASS[V.id] || 1, p = SW_POW[C.id] || 1; Gb.w = clamp(Gb.w + d * SW.K * p / m, -SW.WMAX, SW.WMAX); } }
    Gb.phi = phi;
  } else Gb.phi = null;
  Gb.w *= Math.exp(-(cranked || mv.m > .45 ? SW.FR : SW.FR_IDLE) * dt);   // (momentum: it carries on, slowing down)
  const spin = Math.abs(Gb.w) > SW.SPIN; C.swingLock = spin;
  if (spin) { Gb.th += Gb.w * dt; C.yaw = Gb.th; } else { Gb.th = angDamp(Gb.th, C.yaw, 10, dt); if (Math.abs(Gb.w) < .05) Gb.w = 0; }
  C.swW = Gb.w; const lift = clamp((Math.abs(Gb.w) - 2) / 8, 0, 1); C.swTilt = -.18 * lift;   // (leaning back against the pull)
  if (spin) { C.state = 'swing'; C.spd = Math.abs(Gb.w); if (!Gb.snd || T - Gb.snd > Math.PI * 2 / Math.max(2, Math.abs(Gb.w))) { Gb.snd = T; SND.swish(); } }
  swPath(C, V, Gb);
}
// how far round, and how fast, as this machine sees it: the grabber's own game knows; anyone else spins
// it on locally from the grabber's speed and eases it back to the angle the grabber last sent
function swingSpin(V, Gc, dt) {
  if (Gc === leader && PRK.grab && PRK.grab.id === V.id) return [PRK.grab.th, PRK.grab.w];
  const w = Gc.state === 'swing' ? (Gc.swW || 0) : 0;
  if (V.swTh == null) V.swTh = Gc.yaw; V.swTh += w * dt; V.swTh = angDamp(V.swTh, Gc.yaw + (Math.abs(w) > SW.SPIN ? w * .05 : 0), Math.abs(w) > SW.SPIN ? 3 : 12, dt);
  return [V.swTh, w];
}
// players owned by another machine, held by someone: every screen swings them round itself
// (their own game does the same, so everyone sees them lifted and tipped — not standing still)
function heldShow(dt) {
  for (const V of party) {
    if (V.flSeen) { V.flSeen.t += dt; V.flRoll = V.flSeen.t * 11; if (V.flSeen.t > 1.1 || (V.flSeen.t > .25 && V.state !== 'tumble' && V.state !== 'air')) { V.flSeen = null; V.flRoll = 0; } }
    if (mine(V) || !V.heldBy) continue; const Gc = chars[V.heldBy];
    if (!Gc || V.frozen || V.jail || Gc.pos.distanceTo(V.pos) > 60) { V.heldBy = null; V.swTilt = 0; V.swTh = null; continue; }
    const [th, w] = swingSpin(V, Gc, dt), lift = clamp((Math.abs(w) - 2) / 8, 0, 1), d = Gc.r + V.r + .6 + lift * V.h * .55;
    const ax = Gc.pos.x + Math.sin(th) * d, az = Gc.pos.z + Math.cos(th) * d;
    if (!solidAt(ax, Gc.pos.y + V.h * .5, az)) { V.pos.x = ax; V.pos.z = az; } else if (Math.abs(w) > SW.SPIN && Gc === leader && PRK.grab) { PRK.grab.w *= .35; SND.thud(.12); }   // (swung into a wall)
    V.pos.y = Math.max(Gc.pos.y + lift * Gc.h * .55, supportAt(V.pos.x, V.pos.z, V.r * .5, Gc.pos.y + 1)[0]);
    V.yaw = th + Math.PI; V.swTilt = lift * 1.25; if (lift > .1) V.state = 'air'; if (V.disp) V.disp.copy(V.pos);
  }
}
// the one being swung (run by whoever owns them): round the grabber, lifted off their feet as it speeds up
function grabVictimTick(V, dt) {
  const Gc = chars[V.grabBy]; V.grabT = (V.grabT || 0) + dt;
  if (!Gc || Gc.frozen || V.frozen || V.jail || V.grabT > GRAB_MAX + 2 || Gc.pos.distanceTo(V.pos) > 44) { grabApply(V, null); return; }
  const [th, w] = swingSpin(V, Gc, dt);
  const lift = clamp((Math.abs(w) - 2) / 8, 0, 1), d = Gc.r + V.r + .6 + lift * V.h * .55;
  const ax = Gc.pos.x + Math.sin(th) * d, az = Gc.pos.z + Math.cos(th) * d, ay = Gc.pos.y + lift * Gc.h * .55;
  const k = 1 - Math.exp(-(Math.abs(w) > SW.SPIN ? 30 : 14) * dt), nx = lerp(V.pos.x, ax, k), nz = lerp(V.pos.z, az, k);
  if (!solidAt(nx, V.pos.y + V.h * .5, nz) && !solidAt(nx, V.pos.y + 1, nz)) { V.pos.x = nx; V.pos.z = nz; } else if (Math.abs(w) > SW.SPIN && Gc === leader && PRK.grab) { PRK.grab.w *= .35; SND.thud(.12); }   // (swung into a wall: thump, and the spin dies)
  V.pos.y = Math.max(lerp(V.pos.y, ay, k), supportAt(V.pos.x, V.pos.z, V.r * .5, V.pos.y + 1)[0]);
  V.vel.set(0, 0, 0); V.grounded = lift < .1; V.yaw = th + Math.PI; V.swTilt = lift * 1.25; V.state = lift > .1 ? 'air' : 'idle';
  const wr = V === leader ? pressed.Space : rnd() < dt * .25;   // (a computer teammate wriggles too, now and then)
  if (wr) { V.struggle = (V.struggle || 0) + (V === leader ? (Math.abs(w) > 6 ? .1 : .2) : .34); V.squash = -.35;   // (dizzy at speed: harder to get away)
    if (V.struggle >= 1) { grabApply(V, null); if (NET.on) nsend({ t: 'grab', id: V.id, by: Gc.id, on: 0, x: 1 }); if (Gc === leader && PRK.grab && PRK.grab.id === V.id) { PRK.grab = null; Gc.grabbing = false; Gc.swingLock = false; Gc.swTilt = 0; swPathShow(false); }
      if (V === leader) knock(V, Gc.pos, '掙甩咗！', .35); else folKnock(V, Gc.pos, .35); } }
}
// the one being held looks at whoever's holding them (the camera swings round with the spin)
function swingCam(dt) {
  const L = leader, Gc = L && L.grabBy && chars[L.grabBy]; if (!Gc) return false;
  const want = Math.atan2(L.pos.x - Gc.pos.x, L.pos.z - Gc.pos.z);
  cam.yaw = angDamp(cam.yaw, want, 26, dt); cam.pitch = damp(cam.pitch, .16, 4, dt); return true;
}
// ---------- where they'd land: a dotted arc that swings round with you ----------
let _swP = null; const SWP_N = 18;
function swPathMesh() {
  if (_swP) return _swP; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SWP_N * 3), 3));
  const a = new Float32Array(SWP_N); for (let i = 0; i < SWP_N; i++) a[i] = 1 - i / SWP_N; g.setAttribute('aA', new THREE.BufferAttribute(a, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, uniforms: { uS: { value: 1 }, uC: { value: new THREE.Color(1.5, 1.05, .5) } },
    vertexShader: 'attribute float aA; varying float vA; uniform float uS; void main(){ vA=aA; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uS*(.55+.45*aA)/-mv.z,2.5,8.); }',
    fragmentShader: 'varying float vA; uniform vec3 uC; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q); if(r>.5) discard; gl_FragColor=vec4(uC,(1.-smoothstep(.38,.5,r))*(.3+.55*vA)); }' });
  _swP = new THREE.Points(g, m); _swP.frustumCulled = false; _swP.visible = false; _swP.renderOrder = 5; fxGroup.add(_swP); return _swP;
}
function swPathShow(on) { if (_swP) _swP.visible = on; }
function swPath(C, V, Gb) {
  const P = swPathMesh(); if (Math.abs(Gb.w) < SW.THROW + .4) { P.visible = false; return; }
  const v = swingVel(C, V, Gb.w, Gb.th), p0 = V.pos, pos = P.geometry.attributes.position, dtS = .055; let x = p0.x, y = p0.y + .6, z = p0.z, vy = v.y, n = 0;
  for (let i = 0; i < SWP_N; i++) { pos.setXYZ(i, x, y, z); n++; x += v.x * dtS; z += v.z * dtS; y += vy * dtS; vy -= G * dtS;
    if (vy < 0 && y <= supportAt(x, z, .5, y + 2)[0]) { for (let j = i + 1; j < SWP_N; j++) pos.setXYZ(j, x, supportAt(x, z, .5, y + 2)[0] + .3, z); break; } }
  pos.needsUpdate = true; P.material.uniforms.uS.value = RS.h * renderer.getPixelRatio() * .9; P.visible = true;
}
// ---------- input, every frame ----------
function swingInput(dt) {
  const C = leader, held = !!keys.KeyZ || PRK.mHold || PRK.tHold;
  if (PRK.grab) grabberTick(C, dt);
  if (!swingCan(C) || C.jail || C.grabBy) { if (PRK.grab) swingRelease(C, false); PRK.was = held; return; }
  if (held && !PRK.was && !PRK.grab) { const tg = swingTarget(C); if (tg) swingGrab(C, tg); else if (!PRK.mHold && T - PRK.noOne > 6) { PRK.noOne = T; toast('前面冇人捉得到——行埋隊友身邊先', 1.6); } }
  if (!held && PRK.was && PRK.grab) swingRelease(C, true);
  PRK.was = held;
}
function prankTick(dt) {
  if (!PRK.told && STATE === 'play' && playT > 40 && party.length > 1) { PRK.told = true; toast(TOUCH ? '捉人：按住「捉人」捉住隊友，搖桿轉圈越轉越快，放手就揈佢出去' : '捉人：按住 Z（或右鍵）捉住隊友，方向鍵轉圈越轉越快，放手就揈佢出去', 5); }
  if (leader && leader.fling) flingTick(leader, dt);
}
// after the leader has moved: someone spinning shows (and sends) it
function swingPost() { const C = leader; if (C && C.swingLock && PRK.grab) { C.state = 'swing'; C.spd = Math.abs(C.swW || 0); } }
