// =====================================================================
//  惡搞 · tricks anyone can play on anyone — friendly fire is always on
//  Z  推人  tap: shove whoever's right in front of you: they tumble (off a ledge, if they were standing
//          at one; into someone's sight, if they're looking). 老友 shoves twice as hard. A computer
//          teammate just stumbles a step (it won't go over an edge).
//     捉人  hold Z: grab them and drag them along (you walk slower) till you let go — or they mash
//          jump and wriggle free. Drag the one you suspect into a glass jar (e53_jar).
//  X  掟嘢  flick a pea / a paper ball / a bead where the crosshair points: a hit knocks them off
//          their feet for a moment. Silent to the humans (that's 阿浣's slingshot's job).
//  B  大叫  shout: everyone close by jumps, and the humans come to see what that was — the way to
//          get a friend caught, or to pull the grown-ups off somewhere.
//  Phone: 惡搞 — tap: shove if someone's in reach, otherwise throw · hold: grab whoever's in reach, else shout.
//  Online: the one doing it decides who got hit; whoever owns the one hit applies it (g_net 'knock').
// =====================================================================
const PRK = { cd: { shove: 0, throw: 0, yell: 0 }, items: [], n: 0, yb: {}, tdown: 0, tYell: false, zDown: 0, grab: null };
const GRAB_HOLD = .22, GRAB_MAX = 14;
const PRK_CD = { shove: 1.1, throw: 1.3, yell: 8 };
const PRK_PITCH = { dad: 1, sq: 1.35, bear: .78, cham: 1.15, hog: 1.25, rab: 1.3, coon: 1.08, frog: 1.18, bat: 1.5, tort: .88, mole: 1.05 };
const PRK_YELL = ['喂！！', '嘩——！', '喂喂喂！', '呀——！', '睇住呀！'];
let _prkG = null;
function prkItems() {
  if (_prkG) return _prkG;
  return (_prkG = [
    { g: new THREE.SphereGeometry(.55, 12, 9), m: new THREE.MeshStandardMaterial({ color: 0x74c24e, roughness: .45 }) },                                  // a pea
    { g: new THREE.IcosahedronGeometry(.8, 0), m: new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: .95, flatShading: true }) },               // a paper ball
    { g: new THREE.CylinderGeometry(.5, .5, .62, 12), m: new THREE.MeshPhysicalMaterial({ color: 0xe8463c, roughness: .3, clearcoat: .7 }) }            // a bead
  ]);
}
function prkVol(p) { return clamp(1.15 - camera.position.distanceTo(p) / 520, .06, 1); }
function prkWho(C) { return C ? partyName(C.id) : ''; }
// who's right in front of you (and close enough to touch)
function prankTarget(C) {
  const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw); let best = null, bd = 1e9;
  for (const T of party) {
    if (T === C || T.frozen || T.dig || !T.root.visible || T.carried || T.jail) continue;
    const dx = T.pos.x - C.pos.x, dz = T.pos.z - C.pos.z, d = Math.hypot(dx, dz);
    if (d > C.r + T.r + 6 || Math.abs(T.pos.y - C.pos.y) > Math.max(C.h, T.h) * .8) continue;
    if (d > .5 && (dx * fx + dz * fz) / d < .3) continue;
    if (d < bd) { bd = d; best = T; }
  }
  return best;
}
// knocked about: a player's own character tumbles (e_game knock); a computer teammate stumbles
function prankApply(C, from, msg, pw) { if (C === leader) knock(C, from, msg, pw); else folKnock(C, from, pw); }
function prankHit(T, from, pw, msg, fx, th, by) {
  prankFx(T, fx); impNote(fx === 'hit' ? 'hit' : 'sh', by, T.id); if (mine(T)) prankApply(T, from, mine(T) && T === leader ? msg : null, pw);
  if (NET.on) nsend({ t: 'knock', id: T.id, x: from.x, z: from.z, m: msg, pw, fx, th, by });
}
function prankFx(T, fx) {
  const head = V3(T.pos.x, T.pos.y + T.h * .95, T.pos.z), v = prkVol(head);
  if (fx === 'hit') { tone(620, 190, .13, .09 * v, 'square'); nz(.06, 2600, 2, .12 * v);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; emit(head, V3(Math.cos(a) * 9, R(6, 12), Math.sin(a) * 9), new THREE.Color(2.4, 2, .5), R(.25, .4), R(.5, .8), 60, 2); } }
  else if (fx === 'shove') { SND.thud(.16 * v); for (let i = 0; i < 7; i++) emit(V3(T.pos.x, T.pos.y + .4, T.pos.z), V3(R(-9, 9), R(2, 7), R(-9, 9)), new THREE.Color(.32, .29, .26), R(.25, .5), R(.35, .6), 30, 2); }
}
// a computer teammate: a short stumble, kept on the level it's on
function folKnock(F, from, pw) {
  const dx = F.pos.x - from.x, dz = F.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
  F.kb = { vx: dx / d * 30 * pw, vz: dz / d * 30 * pw, vy: 12 + 22 * pw, t: .3 + .4 * Math.min(1, pw) }; F.tumble = F.kb.t;
}
function folKbTick(F, dt) {
  const K = F.kb; K.t -= dt; K.vy = Math.max(TERM, K.vy - G * dt);
  const nx = F.pos.x + K.vx * dt, nz = F.pos.z + K.vz * dt, [s0] = supportAt(F.pos.x, F.pos.z, F.r * .55, F.pos.y + 1), [s1] = supportAt(nx, nz, F.r * .55, F.pos.y + 1);
  if (s1 > s0 - 3 && s1 < F.pos.y + 1.2 && !solidAt(nx, F.pos.y + F.h * .5, nz)) { F.pos.x = nx; F.pos.z = nz; } else { K.vx *= -.2; K.vz *= -.2; }
  const [sup] = supportAt(F.pos.x, F.pos.z, F.r * .55, F.pos.y + 1); F.pos.y += K.vy * dt; let gr = false;
  if (F.pos.y <= sup) { F.pos.y = sup; K.vy = 0; gr = true; const k = Math.max(0, 1 - 7 * dt); K.vx *= k; K.vz *= k; }
  F.tumble = Math.max(F.tumble || 0, .05); F.state = 'tumble'; F.spd = 0;
  if (K.t <= 0 && gr) { F.kb = null; F.tumble = 0; }
  return true;
}
// ---------- Z: shove ----------
function prankShove(C) {
  C.shoveT = .38; SND.push(); const T = prankTarget(C); if (!T) { SND.swish(); return; }
  const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw);
  prankHit(T, V3(T.pos.x - fx * 4, T.pos.y, T.pos.z - fz * 4), C.id === 'bear' ? 1.3 : .72, `${prkWho(C)}推咗你一下！`, 'shove', null, C.id);
  cam.shake = Math.max(cam.shake, .1);
}
// ---------- X: throw ----------
function prankThrow(C) {
  ray.setFromCamera(_sc, camera); const o = ray.ray.origin.clone(), dir = ray.ray.direction.clone();
  const [t] = rayHit(o, dir, 340); const to = o.addScaledVector(dir, Math.min(t, 340) - .3);
  const from = V3(C.pos.x + Math.sin(C.yaw) * 1.2, C.pos.y + C.h * .8, C.pos.z + Math.cos(C.yaw) * 1.2);
  if (from.distanceTo(to) > 280) to.copy(from).addScaledVector(V3().subVectors(to, from).normalize(), 280);
  C.yaw = Math.atan2(to.x - from.x, to.z - from.z);
  const k = Math.floor(rnd() * 3), id = `${NET.my || 'me'}:${++PRK.n}`, dur = clamp(from.distanceTo(to) / 150, .22, 1.7);
  prankLaunch(from, to, dur, k, id, C.id, true); if (NET.on) nsend({ t: 'thr', a: from.toArray(), b: to.toArray(), d: dur, k, id, by: C.id });
  C.thrT = .32; SND.swish();
}
function prankLaunch(a, b, dur, k, id, by, mineOne) {
  const I = prkItems()[k] || prkItems()[0], m = new THREE.Mesh(I.g, I.m); m.castShadow = true; m.position.copy(a); fxGroup.add(m);
  PRK.items.push({ m, a: a.clone(), b: b.clone(), t: 0, dur, h: Math.min(30, a.distanceTo(b) * .2) + 3, id, by, mine: mineOne, rest: 0, fall: 0 });
}
function prankDrop(id) { const i = PRK.items.findIndex(P => P.id === id); if (i >= 0) { const P = PRK.items[i]; fxGroup.remove(P.m); PRK.items.splice(i, 1); } }
function prankItemsTick(dt) {
  for (let i = PRK.items.length - 1; i >= 0; i--) {
    const P = PRK.items[i], M = P.m;
    if (P.rest) { if ((P.rest -= dt) <= 0) { fxGroup.remove(M); PRK.items.splice(i, 1); } continue; }   // (lies there a moment, then it's gone)
    P.t += dt; const u = Math.min(1, P.t / P.dur);
    if (u < 1) { M.position.lerpVectors(P.a, P.b, u); M.position.y += Math.sin(u * Math.PI) * P.h; }
    else { const [s] = supportAt(M.position.x, M.position.z, .3, M.position.y + .5); if (M.position.y - s > .7) { P.fall = Math.max(TERM, P.fall - G * dt); M.position.y = Math.max(s + .55, M.position.y + P.fall * dt); } }
    M.rotation.x += dt * 13; M.rotation.z += dt * 8;
    if (P.mine) for (const T of party) {   // (only the thrower's game decides who it hit)
      if (T.id === P.by || T.frozen || T.dig || !T.root.visible) continue; const p = M.position;
      if (Math.hypot(p.x - T.pos.x, p.z - T.pos.z) < T.r + .9 && p.y > T.pos.y - .4 && p.y < T.pos.y + T.h + .6) {
        prankHit(T, V3(p.x - (P.b.x - P.a.x) * .05, T.pos.y, p.z - (P.b.z - P.a.z) * .05), .42, `${prkWho(chars[P.by])}掟中你！`, 'hit', P.id, P.by);
        fxGroup.remove(M); PRK.items.splice(i, 1); break;
      }
    }
    if (PRK.items[i] !== P) continue;
    const [s] = supportAt(M.position.x, M.position.z, .3, M.position.y + .5);
    if (u >= 1 && M.position.y - s <= .75) { P.rest = 3; M.rotation.set(R(0, 3), R(0, 6), 0); nz(.05, 3400, 2, .05 * prkVol(M.position));
      for (let k = 0; k < 5; k++) emit(M.position.clone(), V3(R(-6, 6), R(3, 8), R(-6, 6)), new THREE.Color(.45, .42, .38), R(.12, .25), R(.25, .45), 200, 1); }
  }
}
// ---------- B: shout ----------
function prankYell(C) {
  const w = Math.floor(rnd() * PRK_YELL.length); prankYellFx(C, w); impNote('yell', C.id); if (NET.on) nsend({ t: 'yell', id: C.id, w });
  if (!NET.client) noise(V3(C.pos.x, C.pos.y + 1, C.pos.z), 1.3);   // (a shout: the cooker hood doesn't drown it)
}
function prankYellFx(C, w) {
  if (!C) return; PRK.yb[C.id] = { t: 0, x: PRK_YELL[w] || PRK_YELL[0] };
  prankShoutSnd(PRK_PITCH[C.id] || 1, prkVol(C.pos));
  // whoever's close jumps out of their skin (each game does its own)
  for (const T of party) { if (T === C || T.frozen || !mine(T) || T.dig) continue; if (Math.hypot(T.pos.x - C.pos.x, T.pos.z - C.pos.z) > 34 || Math.abs(T.pos.y - C.pos.y) > 8) continue;
    if (T === leader) { if (T.grounded && !T.climbing && !T.mantle && !T.on) { T.vel.y = Math.max(T.vel.y, 30); T.grounded = false; T.squash = -.6; } }
    else if (!T.kb && !T.on && !T.hop) T.kb = { vx: 0, vz: 0, vy: 22, t: .25 }; }
}
function prankShoutSnd(pitch, vol) {
  const A = AU.ctx; if (!A || vol < .02) return; const t = A.currentTime, f0 = 300 * pitch;
  const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * .85, t); o.frequency.linearRampToValueAtTime(f0 * 1.3, t + .08); o.frequency.exponentialRampToValueAtTime(f0 * .78, t + .46);
  const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5 * vol, t + .035); g.gain.setValueAtTime(.5 * vol, t + .3); g.gain.exponentialRampToValueAtTime(.0001, t + .55);
  const f1 = A.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4; f1.frequency.setValueAtTime(640 * pitch, t); f1.frequency.linearRampToValueAtTime(520 * pitch, t + .45);
  const f2 = A.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 6; f2.frequency.setValueAtTime(1850 * pitch, t); f2.frequency.linearRampToValueAtTime(2250 * pitch, t + .45);
  o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(AU.out); o.start(t); o.stop(t + .6);
  nz(.07, 2800, .9, .07 * vol);
}
// ---------- input + every frame ----------
// ---------- hold Z: grab and drag ----------
// The grabber's game keeps the hold; the one grabbed is moved by whoever owns them (grabVictimTick).
function prankGrab(C, T) {
  PRK.grab = { id: T.id, t: 0 }; C.grabbing = true; grabSet(T, C.id, true); SND.push(); impNote('grab', C.id, T.id);
}
function prankRelease(C) { const G = PRK.grab; if (!G) return; PRK.grab = null; PRK.tGrab = false; if (C) C.grabbing = false; const T = chars[G.id]; if (T && T.grabBy === (C && C.id)) grabSet(T, C.id, false); else if (T && NET.on) nsend({ t: 'grab', id: T.id, by: C.id, on: 0 }); }
function grabSet(T, by, on) { if (mine(T)) grabApply(T, on ? by : null); if (NET.on) nsend({ t: 'grab', id: T.id, by, on: on ? 1 : 0 }); }
function grabApply(T, by) {
  const was = T.grabBy; T.grabBy = by; T.grabT = 0; T.struggle = 0;
  if (by && T === leader) toast(`${prkWho(chars[by])}捉住咗你！狂撳跳掣掙甩佢`, 2.4);
  if (!by && was && T === leader) T.vel.y = Math.max(T.vel.y, 12);
}
function grabberTick(C) {   // (let go when it stops making sense)
  const G = PRK.grab, V = chars[G.id]; G.t += 1 / 60;
  if (!V || V.frozen || V.jail || V.dig || C.frozen || C.climbing || C.tumble > 0 || G.t > GRAB_MAX || V.pos.distanceTo(C.pos) > 40 || Math.abs(V.pos.y - C.pos.y) > 12) prankRelease(C);
}
// the one being dragged (run by their owner): pulled to just in front of the grabber; mash jump to get away
function grabVictimTick(C, dt) {
  const G = chars[C.grabBy]; C.grabT = (C.grabT || 0) + dt;
  if (!G || G.frozen || C.frozen || C.jail || C.grabT > GRAB_MAX + 2 || G.pos.distanceTo(C.pos) > 44) { grabApply(C, null); return; }
  const fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), d = G.r + C.r + .6, ax = G.pos.x + fx * d, az = G.pos.z + fz * d;
  const k = 1 - Math.exp(-14 * dt), nx = lerp(C.pos.x, ax, k), nz = lerp(C.pos.z, az, k);
  if (!solidAt(nx, C.pos.y + C.h * .5, nz) && !solidAt(nx, C.pos.y + 1, nz)) { C.pos.x = nx; C.pos.z = nz; }
  C.vel.x = 0; C.vel.z = 0; C.yaw = angDamp(C.yaw, G.yaw + Math.PI, 10, dt);
  const wr = C === leader ? pressed.Space : rnd() < dt * .25;   // (a computer teammate wriggles too, now and then)
  if (wr) { C.struggle = (C.struggle || 0) + (C === leader ? .2 : 1); C.squash = -.35;
    if (C.struggle >= 1) { grabApply(C, null); if (NET.on) nsend({ t: 'grab', id: C.id, by: G.id, on: 0, x: 1 }); if (G === leader && PRK.grab && PRK.grab.id === C.id) { PRK.grab = null; G.grabbing = false; }
      if (C === leader) { knock(C, G.pos, '掙甩咗！', .35); } else folKnock(C, G.pos, .35); } }
}
function prankReady(k) { if (PRK.cd[k] > T) return false; PRK.cd[k] = T + PRK_CD[k]; return true; }
function prankInput() {
  const C = leader; const can = C && mine(C) && !C.frozen && !(typeof GHOST !== 'undefined' && GHOST.on) && !C.climbing && !C.mantle && !C.carried && !C.on && !(C.tumble > 0) && !EMO.open && !POUCH.open;
  if (PRK.tdown && !PRK.tYell && T - PRK.tdown > .45) { PRK.tYell = true; const tg = C && can && !C.jail ? prankTarget(C) : null; if (tg) { PRK.tGrab = true; prankGrab(C, tg); } else pressed.KeyB = true; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { } }
  if (PRK.tRel) { PRK.tRel = false; prankRelease(C); }
  if (PRK.grab) grabberTick(C);
  if (!can || C.jail || C.grabBy) { PRK.zDown = 0; if (PRK.grab && (!can || C.jail || C.grabBy)) prankRelease(C); return; }
  if (pressed.PrankTap) { if (prankTarget(C)) { if (prankReady('shove')) prankShove(C); } else pressed.KeyX = true; }
  // Z: a tap shoves; held, it grabs (and lets go when you do)
  const z = !!keys.KeyZ;
  if (z && !PRK.zDown) { PRK.zDown = T; PRK.zTried = false; const t0 = prankTarget(C); PRK.zTarget = t0 && t0.id; }   // (who was in front when you pressed it)
  if (z && !PRK.grab && !PRK.zTried && T - PRK.zDown >= GRAB_HOLD) { PRK.zTried = true;
    const t0 = PRK.zTarget && chars[PRK.zTarget], ok = t0 && !t0.frozen && !t0.jail && !t0.dig && Math.hypot(t0.pos.x - C.pos.x, t0.pos.z - C.pos.z) < C.r + t0.r + 9 && Math.abs(t0.pos.y - C.pos.y) < 8;
    const tg = ok ? t0 : prankTarget(C); if (tg) prankGrab(C, tg); }
  if (!z && PRK.zDown) { const held = T - PRK.zDown; PRK.zDown = 0; if (PRK.grab && !PRK.tGrab) prankRelease(C); else if (held < GRAB_HOLD && prankReady('shove')) prankShove(C); }
  if (pressed.KeyX && prankReady('throw')) prankThrow(C);
  if (pressed.KeyB) { if (PRK.cd.yell > T) toast(`把聲仲未返（${Math.ceil(PRK.cd.yell - T)} 秒）`, 1.4); else if (prankReady('yell')) prankYell(C); }
}
function prankTick(dt) {
  prankItemsTick(dt);
  if (!PRK.told && STATE === 'play' && playT > 40) { PRK.told = true; toast(TOUCH ? '惡搞：撳「惡搞」推人／掟嘢 · 按住捉人（冇人就大叫）' : '惡搞：Z 推人（按住捉人）· X 掟嘢 · B 大叫（會引人過嚟）', 4.5); }
  for (const id of IDS) {
    const B = PRK.yb[id]; let el = $('yb-' + id);
    if (!B) { if (el) el.classList.remove('on'); continue; }
    B.t += dt; if (!el) { el = document.createElement('div'); el.id = 'yb-' + id; el.className = 'ybub'; el.innerHTML = '<span></span>'; $('hud').appendChild(el); }
    if (el._x !== B.x) { el._x = B.x; el.firstChild.textContent = B.x; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    const C = chars[id], p = V3(C.pos.x, C.pos.y + C.h * 1.25, C.pos.z);
    const on = B.t < 1.5 && party.includes(C) && project(p, el, 0, -10) && camera.position.distanceTo(p) < 700;
    el.classList.toggle('on', on); if (B.t > 1.7) { delete PRK.yb[id]; el._x = null; }
  }
}
