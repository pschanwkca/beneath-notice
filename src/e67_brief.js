// =====================================================================
//  出發之前 · the briefing — the film that opens the game proper
//  Everyone has been shrunk, and turned into small animals. In the machine's field, before anyone moves,
//  they gather round Dad. He is grave: what being seen does to you, what a Prototype is for, and that each of
//  them carries one, only one. (Where to find another is for the player to discover.)
//  · plays in the prep area at the start of every game, alone or online, with whoever is in the party
//  · the first time it can't be skipped; once it has been watched to the end on this device, Space (or the button) skips it
//  · nobody is really moved: C.film is a pose laid over the character for the camera (applied last in animChar),
//    so online the others' positions are left alone, and those who skip can walk about while the rest watch
// =====================================================================
const BRIEF_KEY = 'bn_brief_v1', BRIEF = { au: null, cast: [], ch: -1, beat: -1, seenMem: false };
function briefSeen() { if (BRIEF.seenMem) return true; try { return localStorage.getItem(BRIEF_KEY) === '1'; } catch (e) { return false; } }
function briefStart() {
  if (window.__NOBRIEF || LEVEL !== 'portal' || !chars.dad || (NET.on && (NET.late || NET.resume))) return false;   // (joining half-way, or carrying on from a save: straight in)
  return filmPlay(FILM_BRIEF);
}
const BP = (x, y, z) => V3(x, y, z).add(PO), BD = [0, 0, 14];   // Dad stands in front of the ring, which burns behind him
function briefBegin() {
  const L = IDS.map(id => chars[id]).filter(C => party.includes(C) && C.id !== 'dad'), n = L.length, r = n <= 3 ? 7.6 : n <= 6 ? 9.5 : 12, sp = n <= 3 ? .72 : n <= 6 ? .55 : .36;
  BRIEF.r = r; BRIEF.cast = [chars.dad, ...L];
  L.forEach((C, i) => { const a = (i - (n - 1) / 2) * sp; briefPut(C, Math.sin(a) * r, BD[2] - Math.cos(a) * r, Math.atan2(-Math.sin(a), Math.cos(a))); });
  briefPut(chars.dad, 0, BD[2], Math.PI); briefBrows(true); WC.filmExpo = .74;
  BRIEF.ch = -1; BRIEF.beat = -1; briefAudio();
}
// a level, heavy brow and a set mouth: grave, not angry (his own face is a cheerful one)
function briefBrows(on) {
  const D = chars.dad, k = D.k; if (!BRIEF.brows) { const m = new THREE.MeshStandardMaterial({ color: 0x8b7f76, roughness: .95 }); BRIEF.brows = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.075 * k, .42 * k, 6, 12), m); b.position.set(s * .5 * k, .5 * k, 1.24 * k); b.rotation.set(-.3, 0, Math.PI / 2 + s * .07); D.head.add(b); return b; });
    const w = new THREE.Mesh(new THREE.TorusGeometry(.34 * k, .032 * k, 8, 20, Math.PI * .3), new THREE.MeshStandardMaterial({ color: 0x4a332e, roughness: .8 })); w.position.set(0, -.8 * k, 1.5 * k); w.rotation.set(.12, 0, Math.PI * .35); D.head.add(w); BRIEF.brows.push(w); }   // (and a mouth set hard)
  for (const b of BRIEF.brows) b.visible = on;
}
function briefPut(C, x, z, yaw) { if (!C.pvHand) C.pvHand = pvMake(C.arms[1], C.k, true); C.film = { p: BP(x, 0, z), yaw, yT: yaw, look: 0, nod: 0, arm: 0, lT: 0, nT: 0, aT: 0, rate: 3 }; }
function briefEnd(skipped) {
  for (const C of BRIEF.cast) { C.film = null; if (C.pvHand) C.pvHand.visible = false; } BRIEF.cast = [];
  briefBrows(false); WC.filmExpo = 1; briefHush(); if (!skipped) { BRIEF.seenMem = true; try { localStorage.setItem(BRIEF_KEY, '1'); } catch (e) { } }
  PORT.flare = 0; if (PORT.field) PORT.field.material.uniforms.uK.value = .7;
}
// everybody's pose, eased toward what the shot asks of them
function briefPose(dt, f) {
  BRIEF.cast.forEach((C, i) => { const F = C.film; if (!F) return; f(C, F, i); const k = 1 - Math.exp(-F.rate * dt);
    F.look += (F.lT - F.look) * k; F.nod += (F.nT - F.nod) * k; F.arm += (F.aT - F.arm) * k; F.yaw = angDamp(F.yaw, F.yT, F.rate * .8, dt); if (C.pvHand) C.pvHand.visible = F.arm > .12; });
}
const briefRing = (k, dt) => { const u = PORT.field && PORT.field.material.uniforms.uK; if (u) u.value = damp(u.value, k + Math.sin(T * 2.1) * .04, 2, dt); };
const BRIEF_SHOTS = [
  // 1 · the platform in the tunnel of light, very small; they come together
  { t0: 0, fov: 42, set() { }, run(u, dt) { const k = sstep(0, 8, u); briefRing(.55, dt); briefPose(dt, (C, F, i) => { F.lT = i ? Math.sin(u * .8 + i * 2) * .3 * (1 - sstep(3, 5, u)) : 0; F.nT = i ? .1 : .28; });
    return [BP(7, 30, -25).lerp(BP(2.6, 14.5, -11.5), k), BP(0, 5, 14).lerp(BP(0, 3.4, 11), k), BP(0, 3, 12)]; } },
  // 2 · low, from among them: Dad against the ring
  { t0: 7.5, fov: 34, set() { }, run(u, dt) { const k = sstep(0, 7, u); briefRing(.5, dt); briefPose(dt, (C, F, i) => { F.lT = i ? 0 : u > 3.2 ? 0 : .16; F.nT = i ? .02 : u < 2.8 ? .2 : -.04; });
    return [BP(1.1, 1.5, BD[2] - BRIEF.r - 7).lerp(BP(.5, 1.8, BD[2] - BRIEF.r - 4.4), k), BP(0, 4.6, 14), BP(0, 3.6, 13)]; } },
  // 3 · what he sees: their faces
  { t0: 14.5, fov: 44, set() { }, run(u, dt) { const k = sstep(0, 6.5, u), w = BRIEF.cast.length > 4 ? 6 : 1.1; briefRing(.6, dt); briefPose(dt, (C, F, i) => { F.lT = i ? (u > 3.3 && i % 2 ? .45 : u > 3.8 ? -.35 : 0) : 0; F.nT = i ? .02 + (i % 3) * .05 : 0; });
    return [BP(-w * .5, 4, 12.7).lerp(BP(w * .5, 3.6, 12.3), k), BP(-w, 3, BD[2] - BRIEF.r).lerp(BP(w, 3, BD[2] - BRIEF.r), k), BP(0, 2.8, BD[2] - BRIEF.r)]; } },
  // 4 · close on him: being seen
  { t0: 21, fov: 38, set() { }, run(u, dt) { const k = sstep(0, 9.5, u); briefRing(.36, dt); briefPose(dt, (C, F, i) => { if (!i) { F.rate = 2; F.lT = u > 1 && u < 4.4 ? -.18 : u > 5 && u < 7.4 ? .22 : 0; F.nT = u > 7.6 ? .24 : .03; } else { F.lT = 0; F.nT = u > 5 ? .2 : .04; } });
    return [BP(1.7, 3, 8.6).lerp(BP(1, 3.3, 9.6), k), BP(0, 3.5, 14), BP(0, 3.4, 12.9)]; } },
  // 5 · the Prototype, held up between them
  { t0: 30.5, fov: 40, set() { }, run(u, dt) { const k = sstep(0, 9, u); briefRing(.42, dt); briefPose(dt, (C, F, i) => { if (!i) { F.rate = 2.6; F.aT = 1; F.lT = u < 4.6 ? .2 : 0; F.nT = u < 4.6 ? -.06 : .08; } else { F.lT = 0; F.nT = -.04; } });
    return [BP(.5, 2.7, 8.2).lerp(BP(.1, 2.9, 9.2), k), BP(-.7, 3.2, 13.4), BP(-.95, 3.4, 12.8)]; } },
  // 6 · each of them looks at their own
  { t0: 39.5, fov: 33, set() { }, run(u, dt) { const k = sstep(0, 6.5, u), A = BRIEF.cast[1] ? BRIEF.cast[1].film.p : BP(0, 0, 8), Z = BRIEF.cast.length > 1 ? BRIEF.cast[BRIEF.cast.length - 1].film.p : A, q = V3().lerpVectors(A, Z, sstep(1.6, 5.4, u)).add(V3(0, 2.8, 0)); briefRing(.5, dt); briefPose(dt, (C, F, i) => { if (!i) { F.aT = 0; F.lT = 0; F.nT = .12; } else { F.rate = 2.4; F.aT = u > .25 + i * .22 ? .82 : 0; F.nT = u > .5 + i * .22 ? .22 : 0; F.lT = -.12; } });
    return [BP(-.9, 3.7, 13).lerp(BP(.9, 3.5, 12.7), k), q, q]; } },
  // 7 · he turns to the way out; the ring wakes
  { t0: 46, fov: 42, set() { }, run(u, dt) { const k = sstep(0, 9, u); briefRing(.5 + sstep(3, 8, u) * .75, dt); briefPose(dt, (C, F, i) => { F.rate = 2; F.aT = 0; F.lT = 0; F.nT = u > 4.4 ? -.16 : 0; if (!i) F.yT = u > 4 ? .02 : Math.PI; });
    return [BP(-1.2, 2.6, BD[2] - BRIEF.r - 7).lerp(BP(0, 5.4, BD[2] - BRIEF.r - 13.5), k), BP(0, 5, 20).lerp(BP(0, 12, 38), k), BP(0, 3.4, 12)]; } }
];
const briefSay = (x, d) => cineSay('爸爸', x, '#f5f0e6', d);
const FILM_BRIEF = { id: 'brief', len: 55, mus: 0, breath: .1, shots: BRIEF_SHOTS, begin: briefBegin, end: briefEnd, canSkip: briefSeen, audio: briefScore,
  black: t => t < 3 ? 1 - sstep(1.3, 3, t) : t > 53.6 ? sstep(53.6, 54.8, t) : 0,
  ev: [[3.4, () => briefSay('都過來。站近一點。', 2.8)],
    [8.2, () => briefSay('我們都縮小了，還變成了這副模樣。', 3.1)],
    [11.7, () => briefSay('機器是我造的。這個責任，我來負。', 2.7)],
    [15.3, () => briefSay('外面仍是我們熟悉的地方。但現在，每一步都可能回不了頭。', 5)],
    [21.8, () => briefSay('記住：被人看見，縮小狀態就會定型。', 3.8)],
    [26.2, () => briefSay('你會變成一件玩具。動不了，也叫不出聲。', 3.9)],
    [31.3, () => briefSay('這是 Prototype。只有它，能救回變成玩具、被人收走的同伴。', 5)],
    [36.7, () => briefSay('每人身上，只有一支。', 2.6)],
    [40.8, () => briefSay('所以，想清楚才用。', 3)],
    [46.8, () => briefSay('我會帶大家回家。一個都不能少。', 3.5)],
    [50.8, () => briefSay('……準備好，就出發。', 2.6)]] };

// ---------- the music: low strings, a heartbeat under the warning, one cold note for the vial ----------
const BRIEF_CH = [[1.2, 7.4, [38, 45, 50, 53]], [7.6, 7, [34, 41, 50, 53]], [14.5, 6.6, [31, 38, 46, 50]], [21, 9.6, [33, 40, 45, 52]], [30.5, 5.6, [34, 41, 46, 57]], [36, 5, [36, 43, 48, 55]], [41, 5.2, [33, 40, 49, 52]], [46, 9, [38, 45, 50, 57, 62]]];
function briefAudio() {
  briefHush(); const C = AU.ctx; if (!C) return; const bus = C.createGain(), lp = C.createBiquadFilter(), dl = C.createDelay(1), fb = C.createGain(), wet = C.createGain();
  bus.gain.value = .95 * clamp((SET.mus ?? .6) / .6, 0, 1.6); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .6; dl.delayTime.value = .37; fb.gain.value = .42; wet.gain.value = .35;
  lp.connect(bus); lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(bus); bus.connect(AU.out); BRIEF.au = { bus, lp, all: [bus, lp, dl, fb, wet] };
}
function briefHush() { const A = BRIEF.au; if (!A) return; BRIEF.au = null; const n = AU.ctx.currentTime; A.bus.gain.cancelScheduledValues(n); A.bus.gain.setTargetAtTime(0, n, .35); setTimeout(() => { for (const x of A.all) try { x.disconnect(); } catch (e) { } }, 2600); }
function briefNote(m, d, vel, type, to, cents = 0, att = 1.5) {
  const C = AU.ctx, n = C.currentTime, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = cents;
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vel, n + Math.min(att, d * .4)); g.gain.setValueAtTime(vel, n + d * .7); g.gain.linearRampToValueAtTime(0, n + d + 1.2); o.connect(g); g.connect(to); o.start(n); o.stop(n + d + 1.3);
}
function briefScore(t) {
  const A = BRIEF.au; if (!A) return; let i = -1; for (let k = 0; k < BRIEF_CH.length; k++) if (t >= BRIEF_CH[k][0]) i = k;
  if (i > BRIEF.ch) { BRIEF.ch = i; const [, d, N] = BRIEF_CH[i]; N.forEach((m, k) => { for (const c of [-7, 6]) briefNote(m, d, k ? .034 : .06, 'sawtooth', A.lp, c); }); briefNote(N[0] - 12, d, .1, 'sine', A.bus); if (i === 4) { briefNote(81, 4.5, .02, 'sine', A.bus, 0, .6); briefNote(88, 4.5, .011, 'sine', A.bus, 4, 1.2); } A.lp.frequency.setTargetAtTime(i === 7 ? 1100 : i === 3 ? 380 : 560, AU.ctx.currentTime, 1.5); }
  const b = t > 21 && t < 30.4 ? Math.floor((t - 21) / 1.35) : -1; if (b > BRIEF.beat) { BRIEF.beat = b; tone(62, 36, .22, .3, 'sine'); tone(56, 34, .2, .2, 'sine', .24); }
}
