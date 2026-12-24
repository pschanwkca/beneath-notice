
// =====================================================================
//  定型 → 玩具: a teammate who is seen turns into a plastic toy. Mom tidies it into the toy box.
//  While it's still lying where it fell, a teammate can shake it awake (full strength). Once it's been
//  put away, bring a Prototype to the toy box (or wherever it is): one vial frees everyone in there
//  (stamina cap -20%). Away from the toys a Prototype does nothing.
//  Food crumbs restore the stamina cap.
// =====================================================================
const TOY = { box: null, fetchQ: [], fetch: null, focus: null };
const VIALS = [], CRUMBS = [];
// ---------- everyone carries one Prototype, and only one (C.pv) ----------
//  · one each at the start; used up when you free someone; a new chapter gives one back to whoever has none,
//    and there are some to find on the way. Never more than one on anybody
//  · a teammate the computer moves, close by, uses theirs when you have none — and picks one up for themselves when you're full
const PCH = { yard: 1, road: 2, park: 3, school: 4 }; let protoCh = 0;
function protoReset(lv) { for (const id in chars) chars[id].pv = 1; protoCh = PCH[lv] || 0; }
const protoAI = C => !NET.on || !NET.slots[C.id];
function protoNear(by, has, d) { let b = null; for (const C of party) { if (C === by || !!C.pv !== has || C.frozen || C.jail || !protoAI(C)) continue; const q = C.pos.distanceTo(by.pos); if (q < d) { d = q; b = C; } } return b; }
function protoFrom(by) { return by.pv ? by : protoNear(by, true, 40); }    // whose Prototype gets used
function protoTaker(by) { return by.pv ? protoNear(by, false, 60) : by; }   // who can take the one just found
function protoSet(C, v) { if (!!C.pv === !!v) return; C.pv = v ? 1 : 0; refreshPartyHUD(); }
function protoChapter(i) {   // a new chapter (host, or alone): everyone's back to one
  if (NET.client || i <= protoCh) return; protoCh = i; const none = party.filter(C => !C.pv); if (!none.length) return;
  for (const C of none) C.pv = 1; refreshPartyHUD(); setTimeout(() => { if (STATE === 'play') toastW('到達新一章：用掉 Prototype 的隊友，每人補回一支', 3.4); }, 5200);
}
// the vial itself: worn at the back of the hip, so you can see who still has theirs (in the hand for the briefing — e67)
let _pvM = null;
function pvMake(parent, k, hand) {
  if (!_pvM) _pvM = { glass: new THREE.MeshPhysicalMaterial({ color: 0xdff4f4, roughness: .06, transparent: true, opacity: .32, clearcoat: 1, depthWrite: false }), liq: new THREE.MeshStandardMaterial({ color: 0x5ff2e6, emissive: 0x2ad8cc, emissiveIntensity: 1.7, roughness: .2 }), cap: new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 1, roughness: .25 }),
    gG: new THREE.CapsuleGeometry(.3, 1.05, 6, 18), gL: new THREE.CapsuleGeometry(.235, .62, 6, 16), gC: new THREE.CylinderGeometry(.35, .35, .34, 18) };
  const g = new THREE.Group(), add = (geo, m, y) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.castShadow = m === _pvM.cap; g.add(q); };
  add(_pvM.gL, _pvM.liq, -.2); add(_pvM.gC, _pvM.cap, .82); add(_pvM.gG, _pvM.glass, 0); g.scale.setScalar(k * (hand ? .8 : .62)); g.visible = false; parent.add(g);
  if (!hand) { g.position.set(-.66 * k, .28 * k, -.92 * k); g.rotation.set(.18, 0, .5); }
  return g;
}
const PLASTIC = new Map();
function toyLook(C, on) {
  C.root.traverse(o => {
    if (!o.isMesh) return;
    if (on) {
      if (o.userData.orig) return; o.userData.orig = o.material;
      if (o.isInstancedMesh) { o.userData.toy = true; o.count = 1; }
      const col = o.material.color ? o.material.color.clone() : new THREE.Color(.8, .8, .8); const key = col.getHexString();
      let m = PLASTIC.get(key); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: col, roughness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.4 }); PLASTIC.set(key, m); }
      o.material = m;
    } else if (o.userData.orig) { o.material = o.userData.orig; o.userData.orig = null; if (o.isInstancedMesh) { o.userData.toy = false; o.count = SHELLS; } }
  });
}
function toyBurst(p) { for (let i = 0; i < 34; i++) emit(p, V3(R(-16, 16), R(4, 24), R(-16, 16)), new THREE.Color(.5, 2.2, 2.1), R(.15, .4), R(.4, 1), 40, 2); }
function toyReachable(C) {
  const p = C.pos; if (p.x < -300 || p.x > 300) return false;
  if (p.z < -480 || inStore(p)) return false;   // (round the back: nowhere she'd go to tidy up)
  if (p.y < 6 && p.x > 148 && p.x < 234 && p.z > -222 && p.z < -148) return false; // under the fridge
  if (inFridge(C)) return KS.doorA > .8;
  return true;
}
function toyFreeze(who) {
  if (!leader.frozen && !(NET.on && NET.pend.frz && T - NET.pend.frz < 2)) mhOnFreeze(leader, who);   // (announced, with a snapshot — e61_mayhem)
  if (NET.on) { const L = leader; if (L.frozen || (NET.pend.frz && T - NET.pend.frz < 2)) return; NET.pend.frz = T; meter = 0; if (NET.host) hostFreeze(L, who); else nsend({ t: 'frz', id: L.id, who, p: [L.pos.x, L.pos.y, L.pos.z], y: L.yaw }, NET.hostId); return; }
  const L = leader; const left = party.filter(C => !C.frozen && C !== L); TOY.lastWho = who;
  if (!left.length || !LVL.toys) { fail(); return; }
  L.on = null; L.hop = null;
  if (LEVEL === 'kitchen' && KS.carried) { KS.carried = false; KS.coreDrop = coreGround(L.pos); }
  L.frozen = true; L.toyAt = 'floor'; L.climbing = false; L.mantle = null; L.vel.set(0, 0, 0); L.tumble = 0; L.toyVy = 0; L.crouch = false; L.toyTilt = 0; L.toyRoll = 0;
  toyLook(L, true); meter = 0; STATE = 'frozen'; failT = 0; TOY.focus = L;
  SND.heart(1); tone(1800, 600, .8, .08, 'triangle'); nz(1.2, 4200, 1, .08, 'highpass'); toyBurst(V3(L.pos.x, L.pos.y + L.h * .5, L.pos.z));
  toySay(who, say);
  const zk = zoneAt(L.pos, 4); if (!zk || zk.id === 'kitchen') { if (KM.mode === 'sus') KM.mode = 'goto'; if (toyReachable(L)) TOY.fetchQ.push(L); } else takeQueue(L);
  refreshPartyHUD();
}
// what whoever saw it says when a teammate turns into a toy (park watchers come numbered: kid0, dog1, owner2…)
function toyWho(who) {
  const w = String(who || ''), park = LEVEL === 'park';
  if (w === 'kid' && !park) return ['女兒', '媽媽！那裡有隻玩具！', '#e8a0c0'];
  if (w === 'agent' || w === 'cam') return ['Origin Dynamics 職員', '……一隻玩具？剛才明明在動。', '#9fb3c8'];
  if (w === 'dog' && !park) return ['鄰居的狗', '汪！（叼着玩具搖尾巴）', '#d8a45a'];
  if (w === 'drone') return ['Origin Dynamics 無人機', '（嗶——）目標……是一隻玩具？', '#9fb3c8'];
  if (w === 'old') return ['陳伯', '咦，誰把玩具留在這裡？', '#c8b8a0'];
  if (w === 'pest') return [PEST_NAME, '咦……哪個孩子把玩具亂放？', PEST_COL];
  if (w === 'walker' || w === 'wdog') return ['行人', '……誰把玩具丟在行人路上？', '#9ec4e8'];
  if (w.startsWith('skid')) { const k = SC.kids[+w.slice(4)]; return [k ? k.name : '同學', rnd() < .5 ? '嘩！這老鼠公仔會動！' : '老師！有隻玩具老鼠！', k ? k.col : '#f0c070']; }
  if (w === 'tch') return ['陳老師', '……誰帶了公仔上學？先交給我。', '#b8d0b0'];
  if (w === 'grd') return ['保安伯伯', '咦？這是甚麼……玩具老鼠？', '#a8b4c8'];
  if (w === 'her') return ['女兒', '……老鼠公仔？', '#e8a0c0'];
  if (w.startsWith('kid')) return ['公園的小朋友', '哇！有隻玩具老鼠！我撿到的！', '#f0c070'];
  if (w.startsWith('dog')) return ['公園的狗', '汪汪！（叼着玩具跑回主人身邊）', '#d8a45a'];
  if (w.startsWith('owner') || w === 'par') return ['公園的家長', '咦？誰家小朋友的玩具掉了？', '#b8c8a0'];
  if (w === 'jog') return ['跑步的人', '……（停下來，撿起玩具放到長椅上）', '#a8c8e0'];
  if (w === 'sk') return ['滑板少年', '哈，誰的玩具？差點輾到。', '#e0a8c0'];
  if (w === 'phone') return ['講電話的人', '等等……地上有隻玩具。', '#c0b0d8'];
  if (w === 'fridge') return ['雪櫃裡', '……好冷……全身凍僵，變成了玩具', '#bfe3ff'];
  if (w === 'toaster') return ['多士爐', '叮！……（彈出一隻玩具）', '#f2c94c'];
  if (w === 'fan') return ['風扇', '呼——（把玩具吹到地上）', '#bfe3ff'];
  if (w === 'trap') return ['老鼠夾', '啪！', '#d8b07a'];
  if (w === 'vac') return ['掃地機械人', '嗶嗶……（吐出一隻玩具）', '#a8b4c8'];
  if (w === 'pop') return ['跳跳糖', '噼噼啪啪……', '#e8a0c0'];
  if (w === 'chili') return ['辣椒糖', '好辣好辣好辣——！', '#ff8a5a'];
  if (w === 'burp') return ['汽水糖', '呃————！', '#9ec4e8'];
  if (w === 'wash') return ['洗衣機', '嘀、嘀、嘀——（洗好了）', '#9ec4e8'];
  if (w === 'shake') return ['洗衣機', '轟隆轟隆轟隆……', '#c8ccd0'];
  if (w === 'slinky') return ['彩虹圈', '噠……噠……噠……', '#e8a0c0'];
  if (w === 'train') return ['玩具火車', '嗚嗚——！', '#e8463c'];
  if (w === 'soap') return ['肥皂', '吱————', '#f2c8d8'];
  if (w === 'spray') return ['灑水器', '嗤嗤嗤嗤——', '#9ec4e8'];
  if (w === 'zap') return ['捕蚊燈', '滋滋滋——啪！', '#8a9cff'];
  if (w === 'drain') return ['坑渠', '咕嚕咕嚕……', '#8a9098'];
  if (w === 'ball') return ['網球', '嘭！', '#d8e840'];
  if (w === 'swing') return ['小朋友', '飛高點！再高點！', '#f2c8a0'];
  if (w === 'football') return ['小朋友', '入波——！', '#f2c8a0'];
  if (w === 'plane') return ['紙飛機', '咻——', '#f2f0ea'];
  return ['太太', '咦？……哪來的玩具？', '#f4bb72'];
}
function toySay(who, fn) { const [n, t, c] = toyWho(who); fn(n, t, c, 2.6); TOY.lastWho = who; }
function toyHandOff() {
  const F = TOY.focus; const cand = party.filter(C => !C.frozen).sort((a, b) => a.pos.distanceTo(F.pos) - b.pos.distanceTo(F.pos)); const N = cand[0];
  if (!N) { fail(); return; }
  leader = N; N.vel.set(0, 0, 0); N.tumble = 0; N.queue = []; N.grounded = false; N.stk = false;
  if (N.state !== 'climb' && N.disp) N.pos.copy(N.disp);
  if (N.state === 'climb') { N.climbing = true; N.climbN.set(-Math.sin(N.yaw), 0, -Math.cos(N.yaw)); }
  for (const C of party) if (C !== N && !C.frozen) { C.queue = []; if (C.disp) C.disp.copy(C.pos); }
  trail = []; N.lastTrail.copy(N.pos); assignGaps(); STATE = 'play'; TOY.grace = 1.5; SND.sw(); refreshPartyHUD();
  toast(`${F.S.name}變成了玩具！現在操控：${N.S.name}`, 3.4);
}
function toyRevive(C, proto, by = leader, how = '') {
  TOY.fetchQ = TOY.fetchQ.filter(q => q !== C);
  if (TOY.fetch && TOY.fetch.C === C) { TOY.fetch = null; KM.mode = 'goto'; setTimeout(() => { if (LEVEL === 'kitchen') sayW('太太', '……咦？玩具呢？', '#f4bb72', 2.2); }, 300); }
  const L = by;
  if (proto) {
    let p = null; for (const [a, d] of [[1.2, 3.2], [-1.2, 3.2], [2.6, 3], [-2.6, 3], [3.14, 3]]) { const x = L.pos.x + Math.sin(L.yaw + a) * d, z = L.pos.z + Math.cos(L.yaw + a) * d; if (standable(x, z, L.pos.y, C)) { p = V3(x, L.pos.y, z); break; } }
    C.pos.copy(p || L.pos); C.stamMax = Math.max(60, (C.stamMax || 100) - 20); C.stamina = Math.min(C.stamina, C.stamMax);
  }
  C.frozen = false; C.toyAt = null; toyLook(C, false); C.root.rotation.set(0, C.yaw, 0);
  C.disp.copy(C.pos); C.queue = []; C.vel.set(0, 0, 0); C.state = 'idle'; C.qst = 'idle'; C.offK = 0; C.lastTrail = C.pos.clone();
  if (NET.on) { netUnlease([{ id: C.id, x: C.pos.x, y: C.pos.y, z: C.pos.z }]); nsend({ t: 'rev', id: C.id, x: C.pos.x, y: C.pos.y, z: C.pos.z, sm: C.stamMax, pr: proto ? 1 : 0 }); if (C === leader) { TOY.grace = 1.5; meter = 0; } }
  assignGaps(); refreshPartyHUD(); toyBurst(V3(C.pos.x, C.pos.y + C.h * .5, C.pos.z)); SND.pick();
  if (!how) toastW(proto ? `用 Prototype 救回了${C.S.name}！體力上限變成 ${C.stamMax}%` : `把${C.S.name}搖醒了！`, 3.2); C.toyPlace = null;
  if (!how || C === by) sayW(C.S.name, proto ? '……我回來了？身體好重。' : '謝了！差點就被收起來……', C.S.col, 2.4);
}
function useProto() {
  if (NET.on) { if (STATE !== 'play') return; if (leader.frozen) { toast('你變成了玩具——等隊友帶 Prototype 來救你', 3.2); return; } if (NET.host) hostProto(leader.id, null); else nsend({ t: 'proto', id: leader.id }, NET.hostId); return; }
  if (STATE !== 'play') return; const x = protoTry(leader); if (x) toast(x, 3.2);
}
// ---------- Prototype: only where the toys are ----------
// at the toy box (or the evidence box, the kennel, the bin… wherever one was put away), or right by a
// teammate still lying where they fell. One vial frees everyone there. Returns why not, or '' if it worked.
const PROTO_BOX = 44, PROTO_FLOOR = 18;
function protoReach(by, C) {
  if (!C.frozen || C === by || C.toyAt === 'hand') return false;
  const rm = C.toyAt === 'box' && C.toyPlace === PLACES[7] && SC.booth;   // (the lost-and-found box: from inside the guard's booth only, not through its wall)
  if (rm && !(by.pos.x > rm.x0 && by.pos.x < rm.x1 && by.pos.z > rm.z0 && by.pos.z < rm.z1)) return false;
  const d = Math.hypot(C.pos.x - by.pos.x, C.pos.z - by.pos.z), dy = Math.abs(C.pos.y - by.pos.y);
  return C.toyAt === 'box' ? d < PROTO_BOX && dy < 40 : d < PROTO_FLOOR && dy < 12;
}
function protoGroup(by) {
  const g = party.filter(C => protoReach(by, C)); if (!g.length) return g;
  // everyone put away in the same box comes out together, even the one in the far corner
  for (const C of party) if (!g.includes(C) && C.frozen && C !== by && C.toyAt === 'box' && g.some(q => q.toyAt === 'box' && q.toyPlace === C.toyPlace && q.pos.distanceTo(C.pos) < 70)) g.push(C);
  return g;
}
function protoNearest(by) { let best = null, bd = 1e9; for (const C of party) { if (!C.frozen || C === by || C.toyAt === 'hand') continue; const d = C.pos.distanceTo(by.pos); if (d < bd) { bd = d; best = C; } } return best; }
function protoTry(by) {
  const fz = party.filter(C => C.frozen && C !== by);
  const src = protoFrom(by); if (!fz.length) return src ? '隊友都沒事，Prototype 留着之後用' : '沒有 Prototype';
  const g = protoGroup(by);
  if (!src) return g.length && g.every(C => C.toyAt === 'floor') ? '沒有 Prototype——站在他旁邊一會就能搖醒他' : '沒有 Prototype——找一支，或到下一章補回';
  if (!g.length) {
    const n = protoNearest(by); if (!n) return `${fz[0].S.name}正被拿走——等放下了再救`;
    const m = (Math.hypot(n.pos.x - by.pos.x, n.pos.z - by.pos.z) / 100).toFixed(1);
    return n.toyAt === 'box' ? `Prototype 要在${n.toyPlace || '玩具箱'}才能用——帶過去（還有 ${m} m）` : `Prototype 要在${n.S.name}身邊才能用（還有 ${m} m）`;
  }
  protoSet(src, 0); protoAll(by, g); if (src !== by) sayW(src.S.name, '用我這支！', src.S.col, 2.4); return '';
}
function protoAll(by, fz = protoGroup(by)) {
  if (!fz.length) return 0; const place = fz[0].toyAt === 'box' ? fz[0].toyPlace : null;
  for (const C of fz) toyRevive(C, true, by, 'all');
  toastW(fz.length > 1 ? (place ? `在${place}救回全部 ${fz.length} 個隊友！（各自體力上限 -20%）` : `用 Prototype 救回全部 ${fz.length} 個隊友！（各自體力上限 -20%）`) : `用 Prototype 救回了${fz[0].S.name}！體力上限變成 ${fz[0].stamMax}%`, 3.4);
  sayW(fz[0].S.name, '……我回來了？身體好重。', fz[0].S.col, 2.4);
  return fz.length;
}
// where to bring the Prototype: the nearest teammate who's a toy (unless the quest marker already points there)
function protoHud(mkp) {
  const el = $('mkr'); if (!el) return; const L = leader;
  const n = L && !L.frozen && STATE === 'play' && !(typeof GHOST !== 'undefined' && GHOST.on) ? protoNearest(L) : null;
  if (!n || protoReach(L, n) || (mkp && mkp.distanceTo(n.pos) < 12)) { el.classList.remove('on'); return; }
  project(V3(n.pos.x, n.pos.y + n.h + 4, n.pos.z), el, 0, -16, true); el.classList.add('on');
  const box = n.toyAt === 'box', k = box ? party.filter(C => C.frozen && C !== L && C.toyAt === 'box' && C.toyPlace === n.toyPlace).length : 1;
  const need = box && !protoFrom(L); el.classList.toggle('no', need);
  $('mkrd').textContent = `${need ? '未有 Prototype · ' : ''}${box ? (n.toyPlace || '玩具箱') + ' · ' : ''}${k > 1 ? k + ' 人' : n.S.name} · ${(Math.hypot(n.pos.x - L.pos.x, n.pos.z - L.pos.z) / 100).toFixed(1)} m`;
}
function toyUnfreezeAll() { for (const C of party) if (C.frozen) { C.frozen = false; C.toyAt = null; toyLook(C, false); C.root.rotation.set(0, C.yaw, 0); } TOY.fetch = null; TOY.fetchQ = []; }
function toyHand() { const p = V3(); mom.arms[1].hand.getWorldPosition(p); return p; }
// Mom tidies the toy away (called from her kitchen brain; returns distance walked, or null if not busy)
function momFetch(dt) {
  let F = TOY.fetch;
  if (!F) {
    if (!TOY.fetchQ.length || KM.mode === 'fopen' || STATE === 'fail' || mom.pos.y > 1) return null;
    const C = TOY.fetchQ.shift(); if (!C.frozen || C.toyAt !== 'floor' || !toyReachable(C)) return null;
    F = TOY.fetch = { C, mode: 'walk', t: 0, ap: toyApproach(C.pos) }; KM.mode = 'fetch';
  }
  const P = mom.pos, C = F.C;
  if (!C.frozen) { TOY.fetch = null; KM.mode = 'goto'; return 0; }
  if (F.mode === 'walk') {
    const [ok, d] = momWalk(F.ap.x, F.ap.z, 84, dt); mom.aimT.copy(C.pos);
    if (ok) { F.mode = 'grab'; F.t = 0; F.from = C.pos.clone(); }
    return d;
  }
  if (F.mode === 'grab') {
    F.t += dt; mom.yaw = angDamp(mom.yaw, Math.atan2(C.pos.x - P.x, C.pos.z - P.z), 5, dt); mom.aimT.copy(F.from);
    const k = clamp((F.t - .45) / .5, 0, 1); if (k > 0) { if (C.toyAt !== 'hand') { C.toyAt = 'hand'; refreshPartyHUD(); } C.pos.lerpVectors(F.from, V3().copy(toyHand()).add(V3(0, -C.h * .4, 0)), easeIO(k)); }
    if (F.t > 1.15) { F.mode = 'carry'; F.wps = P.x < 40 && TOY.box.ap.x > 40 ? [V3(60, 0, 8), TOY.box.ap] : [TOY.box.ap]; sayW('太太', LEVEL === 'kitchen' && !KS.said.tidy ? '女兒的玩具又亂放……' : '玩具要收好。', '#f4bb72', 2.2); KS.said.tidy = 1; }
    return 0;
  }
  if (F.mode === 'carry') {
    const wp = F.wps[0]; const [ok, d] = momWalk(wp.x, wp.z, 74, dt); if (ok) { F.wps.shift(); if (!F.wps.length) { F.mode = 'drop'; F.t = 0; } }
    C.pos.copy(toyHand()).add(V3(0, -C.h * .4, 0)); C.toyTilt = .5; return d;
  }
  if (F.mode === 'drop') {
    F.t += dt; const B = TOY.box; mom.yaw = angDamp(mom.yaw, Math.atan2(B.cx - P.x, B.cz - P.z), 5, dt); mom.aimT.set(B.cx, 6, B.cz);
    if (F.t < .5) C.pos.copy(toyHand()).add(V3(0, -C.h * .4, 0));
    else if (C.toyAt === 'hand') { C.toyAt = 'box'; C.toyPlace = '玩具箱'; C.pos.set(R(B.x0 + 4, B.x1 - 4), 24, R(B.z0 + 4, B.z1 - 4)); C.toyVy = -20; C.yaw = R(0, 6.28); C.toyTilt = R(-1.3, 1.3); C.toyRoll = R(-.4, .4); refreshPartyHUD(); }
    if (F.t > 1.3) { TOY.fetch = null; KM.mode = 'goto'; }
    return 0;
  }
  return 0;
}
function toyApproach(p) {
  let x = clamp(p.x, -270, 270), z = clamp(p.z, -134, 200);
  if (x > -240 && x < -20 && z > 0 && z < 172) z = p.z < 86 ? -4 : 176; // keep out of the dining table
  const dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) < 16) { const ax = mom.pos.x - p.x, az = mom.pos.z - p.z, a = Math.hypot(ax, az) || 1; x = p.x + ax / a * 18; z = p.z + az / a * 18; }
  return V3(clamp(x, -270, 270), 0, clamp(z, -134, 200));
}
function updToys(dt) {
  const L = leader; TOY.rescuing = null; if (TOY.grace > 0) TOY.grace -= dt; takeTick();
  if (NET.client) { for (const C of party) if (C.frozen && C.rescueT > 0 && !L.frozen && Math.hypot(L.pos.x - C.pos.x, L.pos.z - C.pos.z) < 4.6) TOY.rescuing = C; }
  else for (const C of party) {
    if (!C.frozen) continue;
    if (C.toyAt !== 'hand') { // fall, rest on whatever is below
      const [s] = supportAt(C.pos.x, C.pos.z, C.r * .5, C.pos.y + .05);
      if (C.pos.y > s + .01 || C.toyVy > 0) { C.toyVy = (C.toyVy || 0) - G * dt; C.pos.y = Math.max(s, C.pos.y + C.toyVy * dt); if (C.pos.y <= s) { if (C.toyVy < -60) SND.land(.4); C.toyVy = 0; } }
    }
    const rs = STATE === 'play' && C.toyAt === 'floor' ? (NET.on ? playerChars() : [L]).find(q => q !== C && !q.frozen && Math.hypot(q.pos.x - C.pos.x, q.pos.z - C.pos.z) < 4.6 && Math.abs(q.pos.y - C.pos.y) < 4) : null;
    if (rs) {
      C.rescueT = (C.rescueT || 0) + dt; if (rs === L) TOY.rescuing = C; C.toyRoll = Math.sin(T * 34) * .12 * Math.min(1, C.rescueT * 2); if (rnd() < dt * 8) SND.step(.5);
      if (C.rescueT >= 1.4) { C.rescueT = 0; toyRevive(C, false, rs); }
    } else if (C.rescueT > 0) { C.rescueT = Math.max(0, C.rescueT - dt * 2); if (C.toyAt === 'floor') C.toyRoll = 0; }
  }
  // vials
  for (const v of VIALS) {
    if (v.got) continue; v.g.rotation.y += dt * 1.6; v.g.position.y = v.y + 1.6 + Math.sin(T * 2.2 + v.x) * .35; v.halo.position.set(v.x, v.g.position.y, v.z); v.halo.lookAt(camera.position);
    if (STATE === 'play' && !L.frozen && mine(L) && Math.hypot(L.pos.x - v.x, L.pos.y + 1 - v.y - 1.6, L.pos.z - v.z) < 3.6) {
      if (!protoTaker(L)) { if (!v.full || T - v.full > 6) { v.full = T; toast('每人只能帶一支 Prototype——留給用掉了的隊友', 3); } }
      else netGet('vial', VIALS.indexOf(v)); }
  }
  // crumbs restore the stamina cap
  for (const c of CRUMBS) {
    if (c.got) continue; c.g.rotation.y += dt * .8; c.halo.lookAt(camera.position);
    if (STATE !== 'play' || L.frozen || !mine(L) || Math.hypot(L.pos.x - c.x, L.pos.z - c.z) > 3.4 || Math.abs(L.pos.y - c.y) > 2.5) continue;
    const cap = L.stamMax || 100;
    if (cap >= 100) { if (!c.full || T - c.full > 8) { c.full = T; toast('還不餓——體力上限減少的隊友才需要吃'); } continue; }
    netGet('crumb', CRUMBS.indexOf(c));
  }
}
// ---------- props ----------
let _vialM = null;
function addVial(x, y, z) {
  if (!_vialM) _vialM = { glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, transmission: .9, thickness: .3, ior: 1.45, transparent: true, opacity: .55, depthWrite: false }), liq: new THREE.MeshStandardMaterial({ color: 0x5ff2e6, emissive: 0x2ad8cc, emissiveIntensity: 1.6, roughness: .2 }), cap: new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 1, roughness: .25 }) };
  const g = new THREE.Group(); g.position.set(x, y + 1.6, z); LV.add(g);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 2.4, 20, 1, true), _vialM.glass); g.add(tube);
  const bot = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 10, 0, 6.29, Math.PI / 2, Math.PI / 2), _vialM.glass); bot.position.y = -1.2; g.add(bot);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, 1.6, 16), _vialM.liq); liq.position.y = -.35; g.add(liq);
  const lb = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 8, 0, 6.29, Math.PI / 2, Math.PI / 2), _vialM.liq); lb.position.y = -1.15; g.add(lb);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .5, 20), _vialM.cap); cap.position.y = 1.4; g.add(cap);
  g.rotation.z = .18; g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.3, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ff2e6).multiplyScalar(2.4), transparent: true, opacity: .5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  LVFX.add(halo); halo.position.set(x, y + 1.6, z);
  const l = new THREE.PointLight(0x5ff2e6, 18, 0, 2); l.position.y = 0; g.add(l);
  VIALS.push({ g, halo, x, y, z, got: false });
}
let _crumbM = null;
function addCrumb(x, y, z, big, kind) {
  if (!_crumbM) _crumbM = new THREE.MeshStandardMaterial({ color: 0xc58a45, roughness: .85, map: null });
  const g = new THREE.Group(); g.position.set(x, y, z); LV.add(g);
  if (kind === 'cheese') {   // three cubes of cheese, a little sweaty from the fridge
    const cm = new THREE.MeshPhysicalMaterial({ color: 0xf2c84a, roughness: .45, clearcoat: .3 });
    for (const [dx, dz, s] of [[-.9, .2, 1.5], [.8, -.5, 1.3], [.2, .9, 1.1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), cm); m.position.set(dx, s / 2, dz); m.rotation.y = dx * 2; m.castShadow = true; g.add(m); }
  } else if (kind === 'ham') {   // a slice of ham, folded over
    const hm = new THREE.MeshPhysicalMaterial({ color: 0xe88a8a, roughness: .5, clearcoat: .25 });
    const a = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, .35, 24), hm); a.position.y = .2; a.castShadow = true; g.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, .35, 24, 1, false, 0, Math.PI), hm); b.position.set(0, .55, 0); b.rotation.x = .25; g.add(b);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.4, .14, 6, 28), new THREE.MeshStandardMaterial({ color: 0xf6e2d8, roughness: .6 })); rim.rotation.x = Math.PI / 2; rim.position.y = .38; g.add(rim);
  }
  const n = kind ? 0 : big ? 1 : 4;
  for (let i = 0; i < n; i++) { const geo = big ? new THREE.CylinderGeometry(2.2, 2.3, .8, 18) : new THREE.IcosahedronGeometry(R(.45, .8), 0); const m = new THREE.Mesh(geo, _crumbM); m.position.set(big ? 0 : R(-1, 1), big ? .4 : .35, big ? 0 : R(-1, 1)); m.rotation.set(R(0, 3), R(0, 3), big ? 0 : R(0, 3)); if (big) m.rotation.set(.1, 0, .06); m.castShadow = true; g.add(m); }
  if (big) for (let i = 0; i < 7; i++) { const ch = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a2214, roughness: .6 })); const a = R(0, 6.28), r = R(.3, 1.7); ch.position.set(Math.cos(a) * r, .82, Math.sin(a) * r); ch.scale.y = .5; g.add(ch); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf4bb72).multiplyScalar(1.6), transparent: true, opacity: .35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  LVFX.add(halo); halo.position.set(x, y + 1.5, z);
  CRUMBS.push({ g, halo, x, y, z, v: big ? 20 : 10, big, kind, got: false });
}
function buildToyBin() {
  const X0 = 226, X1 = 274, Z0 = 98, Z1 = 142, H = 26, W = 1.6;
  const pm = new THREE.MeshPhysicalMaterial({ color: 0x86b8dc, roughness: .38, clearcoat: .7, clearcoatRoughness: .2 });
  const rim = new THREE.MeshPhysicalMaterial({ color: 0xf2c94c, roughness: .35, clearcoat: .6 });
  box(X0, X1, 0, 1.2, Z0, Z1, pm); box(X0, X1, 0, H, Z0, Z0 + W, pm); box(X0, X1, 0, H, Z1 - W, Z1, pm); box(X0, X0 + W, 0, H, Z0 + W, Z1 - W, pm); box(X1 - W, X1, 0, H, Z0 + W, Z1 - W, pm);
  box(X0 - .6, X1 + .6, H, H + 1.4, Z0 - .6, Z0 + W + .2, rim, { col: false }); box(X0 - .6, X1 + .6, H, H + 1.4, Z1 - W - .2, Z1 + .6, rim, { col: false }); box(X0 - .6, X0 + W + .2, H, H + 1.4, Z0, Z1, rim, { col: false }); box(X1 - W - .2, X1 + .6, H, H + 1.4, Z0, Z1, rim, { col: false });
  const [c, x] = cnv(512, 200); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 512, 200); x.lineCap = 'round';
  x.font = `700 110px ${HAND}`; x.textAlign = 'center'; x.fillStyle = '#e0507a'; x.fillText('玩具', 190, 140); x.font = `700 64px ${HAND}`; x.fillStyle = '#3c78c8'; x.fillText('TOYS', 400, 132);
  crayon(x, [[40, 175], [470, 172]], '#f2c94c', 9);
  const lab = mesh(new THREE.PlaneGeometry(30, 11.7), new THREE.MeshStandardMaterial({ map: tex(c), roughness: .8 }), 250, 13, Z0 - .06, { cast: false }); lab.rotation.y = Math.PI;
  // things already inside
  const bred = new THREE.MeshPhysicalMaterial({ color: 0xe5483f, roughness: .3, clearcoat: .8 }); const bwh = new THREE.MeshPhysicalMaterial({ color: 0xf2f0e8, roughness: .3 });
  resGroup(cmGroup(12.8, 12.8, 12.8, ({ part }) => { part(new THREE.SphereGeometry(6.4, 32, 24), bred, 0, 0, 0); part(new THREE.TorusGeometry(6.42, .7, 10, 48), bwh, 0, 0, 0, { r: [1.1, 0, 0] }); }, [bred]), 238, 130, 1.2, 12.8, 12.8, 12.8, .3, 5, '波波', true);
  const bm = ['#e0507a', '#3c78c8', '#f2c94c'].map((col, i) => { const [bc, bx] = cnv(128, 128); bx.fillStyle = '#e9d6b4'; bx.fillRect(0, 0, 128, 128); bx.font = '900 92px "Fredoka",sans-serif'; bx.textAlign = 'center'; bx.fillStyle = col; bx.fillText('ABC'[i], 64, 98); return new THREE.MeshStandardMaterial({ map: tex(bc), roughness: .7 }); });
  [[259.5, 111.5, 1.2], [267, 111.5, 1.2], [263, 112, 8.2]].forEach(([x, z, y], i) => resGroup(cmGroup(7, 7, 7, ({ part }) => { part(new THREE.BoxGeometry(7, 7, 7), bm[i], 0, 0, 0); }, [bm[i]]), x, z, y, 7, 7, 7, .4, 5, '積木', true));
  TOY.box = { x0: X0 + W, x1: X1 - W, z0: Z0 + W, z1: Z1 - W, cx: 250, cz: 120, ap: V3(250, 0, 74) };
  STATIC.toyBox = V3(250, 30, 120);
}
function toyMarker() { const f = party.find(C => C.frozen && C.toyAt !== 'hand'); return f ? V3(f.pos.x, f.pos.y + f.h + 2, f.pos.z) : null; }
