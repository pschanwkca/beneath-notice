// =====================================================================
//  玻璃樽 · the jam jars where you lock up who you think is the impostor (online, 內鬼 rounds only)
//  Big glass jam jars lie on their side about the place: the kitchen, the living room, the garage,
//  the park, the school playground. Grab someone (hold Z), drag them to the jar's mouth and press E:
//  the lid screws on, and everyone finds out —
//    · an impostor: caught. They stay in the jar till the round's over; the Prototypes they stole come
//      back to the team. Catch every impostor and the crew wins the round.
//    · not one: 冤枉! They're stuck in there for 30 s (a teammate can let them out sooner: E at the jar),
//      and every lid jams for 90 s — so you can't just test everybody.
//  The host decides (only it knows who's who); jars aren't there in single player.
// =====================================================================
const JAR = { list: [], cd: 0, built: false };
const JAR_SPOTS = [['kitchen', 120, 0, 40, '廚房'], ['kitchen', 760, 0, -170, '客廳'], ['garage', 1010, GY, -150, '車房'], ['park', 2060, GY, 2760, '公園'], ['school', 1800, GY, 4600, '操場']];
const JAR_WRONG = 30, JAR_JAM = 90;
function jarMats() {
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe4f2ee, roughness: .04, metalness: 0, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
  const thick = new THREE.MeshPhysicalMaterial({ color: 0xcfe6df, roughness: .06, transparent: true, opacity: .42, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a050, metalness: .9, roughness: .32 });
  // the gingham lid top and the paper label (somebody's crossed out the jam and written 內鬼樽 over it)
  const [gc, gx] = cnv(128, 128); gx.fillStyle = '#f6efe2'; gx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { gx.fillStyle = 'rgba(200,46,46,.55)'; gx.fillRect(i * 16, 0, 8, 128); gx.fillRect(0, i * 16, 128, 8); }
  const ging = new THREE.MeshStandardMaterial({ map: tex(gc), roughness: .9 });
  const [lc, lx] = cnv(512, 192); lx.fillStyle = '#f4ead4'; lx.fillRect(0, 0, 512, 192);
  lx.fillStyle = '#c23a32'; lx.fillRect(0, 0, 512, 22); lx.fillRect(0, 170, 512, 22);
  lx.fillStyle = '#5a3b26'; lx.textAlign = 'center'; lx.font = `600 26px "Noto Serif TC", serif`; lx.fillText('自家製 · 士多啤梨果醬', 256, 72);
  lx.font = `500 18px "Noto Serif TC", serif`; lx.fillStyle = '#8a6a50'; lx.fillText('HOMEMADE STRAWBERRY JAM', 256, 100);
  lx.strokeStyle = '#1c1c22'; lx.lineWidth = 5; lx.lineCap = 'round'; lx.beginPath(); lx.moveTo(110, 62); lx.lineTo(402, 70); lx.stroke();
  lx.save(); lx.translate(256, 150); lx.rotate(-.05); lx.fillStyle = '#d0201c'; lx.font = `700 52px ${HAND}`; lx.fillText('內鬼樽 →', 0, 12); lx.restore();
  const label = new THREE.MeshStandardMaterial({ map: tex(lc), roughness: .85, side: THREE.DoubleSide });
  return { glass, thick, brass, ging, label };
}
function jarFree(x, y, z, yaw) {   // a flat, clear patch of floor for the whole jar (and its lid beside it)?
  for (let u = -18; u <= 30; u += 6) for (let v = -14; v <= 22; v += 6) {
    const px = x + Math.cos(yaw) * u - Math.sin(yaw) * v, pz = z - Math.sin(yaw) * u - Math.cos(yaw) * v;
    const [s] = supportAt(px, pz, 2, y + 6); if (Math.abs(s - y) > 1.2) return false;
    if (solidAt(px, y + 3, pz) || solidAt(px, y + 14, pz) || solidAt(px, y + 26, pz)) return false;
  }
  return true;
}
function buildJars() {
  const M = jarMats();
  for (const [zid, x0, y0, z0, name] of JAR_SPOTS) {
    const Z = ZONES[zid]; if (!Z || !Z.lv) continue;
    // (look round the spot for a patch the jar fits on)
    let spot = null;
    for (let r = 0; r <= 150 && !spot; r += 15) for (let a = 0; a < 6.28 && !spot; a += r ? 12 / r : 7) for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, [s] = supportAt(x, z, 2, y0 + 6);
      if (Math.abs(s - y0) < 3 && jarFree(x, s, z, yaw)) { spot = [x, s, z, yaw]; break; }
    }
    if (!spot) continue;
    const [x, y, z, yaw] = spot, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; g.name = 'jar'; g.visible = false;
    const add = (geo, m, px, py, pz, rx = 0, ry = 0, rz = 0, sh = false) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.set(rx, ry, rz); o.castShadow = sh; o.receiveShadow = false; o.userData.noSolid = true; o.renderOrder = 2; g.add(o); return o; };
    const R0 = 13, cy = R0 + .2;
    add(new THREE.CylinderGeometry(R0, R0, 30, 44, 1, true), M.glass, 0, cy, 0, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(10.5, R0, 4, 44, 1, true), M.glass, 17, cy, 0, 0, 0, -Math.PI / 2);
    add(new THREE.CylinderGeometry(10.5, 10.5, 3.2, 44, 1, true), M.glass, 20.6, cy, 0, 0, 0, Math.PI / 2);
    add(new THREE.TorusGeometry(10.6, .4, 8, 44), M.thick, 19.8, cy, 0, 0, Math.PI / 2, 0); add(new THREE.TorusGeometry(10.55, .6, 8, 44), M.thick, 22.1, cy, 0, 0, Math.PI / 2, 0);
    add(new THREE.CircleGeometry(R0, 44), M.thick, -15, cy, 0, 0, -Math.PI / 2, 0); add(new THREE.TorusGeometry(R0 - .4, .7, 8, 44), M.thick, -15, cy, 0, 0, Math.PI / 2, 0);
    add(new THREE.CylinderGeometry(R0 + .15, R0 + .15, 13, 44, 1, true, Math.PI * .1, Math.PI * .95), M.label, -1, cy, 0, 0, 0, Math.PI / 2);   // (the label on the upper, visible side)
    // the lid: off and lying beside the mouth till it's needed
    const lid = new THREE.Group(); g.add(lid);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.6, 3.4, 44), M.brass); cap.castShadow = true; cap.userData.noSolid = true; lid.add(cap);
    const top = new THREE.Mesh(new THREE.CircleGeometry(11, 44), M.ging); top.rotation.x = -Math.PI / 2; top.position.y = 1.75; top.userData.noSolid = true; lid.add(top);
    Z.lv.add(g);
    const J = { g, lid, k: 0, occ: null, imp: false, until: 0, name, yaw, pos: new THREE.Vector3(x, y, z), cy };
    J.wp = (lx, ly, lz) => V3(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, y + ly, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz);
    J.mouth = J.wp(26, 0, 0); J.inside = J.wp(-3, 1.4, 0); jarLid(J); JAR.list.push(J);
  }
  JAR.built = true;
}
function jarLid(J) {   // k: 0 lying open beside the mouth → 1 screwed on
  const k = J.k, e = easeIO(k), L = J.lid;
  L.position.set(lerp(27, 23.4, e), lerp(1.7, J.cy, e) + Math.sin(k * Math.PI) * 12, lerp(17, 0, e));
  L.rotation.set(0, 0, lerp(0, -Math.PI / 2, e)); L.children[0].rotation.y = k * 6;
}
function jarNear(P, r = 34) { let best = null, bd = r; for (const J of JAR.list) { const d = Math.hypot(J.mouth.x - P.x, J.mouth.z - P.z); if (d < bd && Math.abs(J.pos.y - P.y) < 14) { bd = d; best = J; } } return best; }
function jarOn() { return NET.on && JAR.built && (IMP.n > 0 || IMP.host.length > 0); }
// ---------- what E does at a jar ----------
function jarInput(L) {
  if (!jarOn() || L.frozen || L.jail) return false; const J = jarNear(L.pos); if (!J) return false;
  const V = PRK.grab && chars[PRK.grab.id];
  if (V && !J.occ && NET.slots[V.id]) { if (JAR.cd > T) { toast(`樽蓋卡住咗（${Math.ceil(JAR.cd - T)} 秒）`, 1.8); return true; }
    const d = { t: 'jail', j: JAR.list.indexOf(J), id: V.id, by: L.id }; prankRelease(L); if (NET.host) jarJail(d); else nsend(d, NET.hostId); return true; }
  if (J.occ && !J.imp) { const d = { t: 'unjail', j: JAR.list.indexOf(J), by: L.id }; if (NET.host) jarUnjail(d); else nsend(d, NET.hostId); return true; }
  return false;
}
function jarHint(L) {
  if (!jarOn()) return '';
  if (L.jail) return L.jail.imp ? '你俾人捉到——你係內鬼！等呢局完' : `你被關咗入玻璃樽（冤枉！）——${Math.max(0, Math.ceil(L.jail.until - T))} 秒後放出嚟，或者等隊友開蓋`;
  const J = jarNear(L.pos); if (!J || L.frozen) return '';
  const V = PRK.grab && chars[PRK.grab.id], key = TOUCH ? '按「用」' : '<kbd>E</kbd>';
  if (V && !J.occ && NET.slots[V.id]) return JAR.cd > T ? `樽蓋卡住咗——${Math.ceil(JAR.cd - T)} 秒後先用得` : `${key} 閂蓋：將${prkWho(V)}關入玻璃樽，揭佢係咪內鬼`;
  if (J.occ && !J.imp) return `${key} 打開樽蓋放${prkWho(chars[J.occ])}出嚟`;
  if (!J.occ && !V) return `玻璃樽：${TOUCH ? '按住「惡搞」' : '按住 <kbd>Z</kbd>'} 捉住你懷疑嘅人，拖到樽口再 ${key} 閂蓋`;
  return '';
}
// ---------- the host decides ----------
function jarJail(d) {
  const J = JAR.list[d.j], C = chars[d.id]; if (!J || !C || J.occ || C.jail || C.frozen || !IMP.round) return;
  if (JAR.cd > T) return; const imp = IMP.host.includes(d.id);
  const r = { t: 'jailR', j: d.j, id: d.id, by: d.by, imp }; nsend(r); jarApply(r); impJailed(d.id, d.by, imp);
}
function jarUnjail(d) { const J = JAR.list[d.j]; if (!J || !J.occ || J.imp) return; const r = { t: 'freed', j: d.j, by: d.by }; nsend(r); jarFreed(r); }
// ---------- everyone ----------
function jarApply(r) {
  const J = JAR.list[r.j], C = chars[r.id]; if (!J || !C) return;
  J.occ = r.id; J.imp = r.imp; J.until = r.imp ? 1e9 : T + JAR_WRONG; if (!r.imp) JAR.cd = T + JAR_JAM;
  if (mine(C)) { C.jail = { j: r.j, imp: r.imp, until: J.until }; if (C.grabBy) grabApply(C, null); C.pos.copy(J.inside); C.vel.set(0, 0, 0); }
  if (PRK.grab && PRK.grab.id === r.id) prankRelease(leader);
  SND.clang(.6); tone(300, 520, .3, .06, 'triangle');
  if (r.imp) { toastW(`捉到內鬼！${prkWho(C)}係內鬼`, 4); sayW(C.S.name, '……俾你哋發現咗。', '#ff6c77', 2.6); }
  else toastW(`冤枉！${prkWho(C)}唔係內鬼——關佢 ${JAR_WRONG} 秒，所有樽蓋卡住 ${JAR_JAM} 秒`, 4.2);
}
function jarFreed(r) {
  const J = JAR.list[r.j]; if (!J || !J.occ) return; const C = chars[J.occ]; J.occ = null; J.imp = false; J.until = 0;
  if (C && mine(C) && C.jail) { C.jail = null; C.pos.copy(J.mouth); C.pos.y = J.pos.y + .5; C.vel.set(0, 18, 0); C.grounded = false; }
  if (C && r.by) toast(`${prkWho(chars[r.by])}打開樽蓋，放咗${prkWho(C)}出嚟`, 2.2);
  SND.tick && SND.tick();
}
function jarFreeAll() { for (let j = 0; j < JAR.list.length; j++) if (JAR.list[j].occ) jarFreed({ j }); for (const C of party) if (C.jail) C.jail = null; JAR.cd = 0; }
// the one in the jar (run by their owner): stays put inside the glass
function jailTick(C, dt) {
  const J = JAR.list[C.jail.j]; if (!J || J.occ !== C.id) { C.jail = null; return; }
  const p = J.inside, k = 1 - Math.exp(-8 * dt); C.pos.x = lerp(C.pos.x, p.x, k); C.pos.z = lerp(C.pos.z, p.z, k); C.pos.y = p.y; C.vel.set(0, 0, 0); C.grounded = true;
  if (C === leader) C.state = 'idle';
}
function jarTick(dt) {
  if (!JAR.built) return; const on = jarOn();
  for (let j = 0; j < JAR.list.length; j++) {
    const J = JAR.list[j]; J.g.visible = on;
    const want = J.occ ? 1 : 0; if (J.k !== want) { J.k = want ? Math.min(1, J.k + dt * 1.6) : Math.max(0, J.k - dt * 2); jarLid(J); }
    if (NET.host && J.occ && !J.imp && T > J.until) { const r = { t: 'freed', j }; nsend(r); jarFreed(r); }
  }
}
