// =====================================================================
//  內鬼 · the impostor (online only)
//  When the crew leaves the prep area, the host deals the roles in secret: 4–7 players → one impostor,
//  8–10 → two (3 or fewer: none). Any character can get it. Only the impostors are told — each
//  other's names too — everyone else just learns how many there are.
//  The ex-partner (the gecko in the wall) recruited them: keep the professor from fixing his machine.
//  · Q (phone: 破壞) — three charges, one back every 90 s, 20 s between uses:
//      next to a teammate while the team has a Prototype → pocket one (the team only hears it's gone,
//      a few seconds later, with no name);   anywhere else → knock something over: a crash that brings
//      whoever lives there over to look (the noise ring shows where — and who was standing there).
//  · Three secret jobs from the ex-partner: pocket 2 Prototypes, get 2 teammates turned into toys,
//    shove or hit teammates 4 times. All three done → the impostors win the round.
//  · Safeguards, so a game can always be finished: whatever was stolen comes back when a round ends;
//    wiped twice in the same stretch → no impostors till you're past it (前拍檔放過你哋); none at the
//    school, the last chapter; and the host can pick 純合作 in the lobby (no impostors at all).
//  · The impostors also win when every other player is a toy. The crew wins the round when they reach the
//    next chapter (the park, the school) or lock every impostor in a glass jar (e53_jar). Either way the
//    roles are shown with a few awards (神探, 最佳演員, 冤枉王…), and after a few seconds dealt again.
// =====================================================================
const IMP = { n: 0, ids: [], me: false, charge: 3, cd: 0, regen: 0, round: 0, host: [], stash: {}, lastQ: -1, dealT: 0, cardT: 0, st: {}, task: null, tp: null, caught: [], catcher: null };
const IMP_GOAL = { s: 2, y: 2, p: 4 };   // (steal · toys · pranks)
const IMP_MAX = 3, IMP_CD = 20, IMP_REGEN = 90, IMP_NEAR = 16;
function impCount(n) { if (window.__IMPN !== undefined) return window.__IMPN; return n >= 8 ? 2 : n >= 4 ? 1 : 0; }
function impPlayers() { return IDS.filter(id => NET.slots[id]); }
// ---------- the host deals ----------
function impDeal() {
  if (!NET.on || !NET.host || !NET.impOn) return;
  if (IMP.pauseCp !== null && IMP.pauseCp !== undefined && cp === IMP.pauseCp) return;   // (mercy: not on this stretch again)
  if (quest >= MPQ_SCHOOL) { if (!IMP.lastTold) { IMP.lastTold = 1; const x = '最後一章：大家齊心，冇內鬼'; nsend({ t: 'toast', x, d: 3.2 }); toast(x, 3.2); } return; }
  const ps = impPlayers(), k = Math.min(impCount(ps.length), Math.max(0, ps.length - 1));
  const sh = ps.slice(); for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
  IMP.host = sh.slice(0, k); IMP.stash = {}; IMP.round++; IMP.lastQ = quest; IMP.dealT = 0; IMP.st = {}; IMP.task = { s: 0, y: 0, p: 0 }; IMP.caught = []; IMP.catcher = null;
  for (const id of ps) { const peer = NET.slots[id], d = { t: 'imp', n: k, r: IMP.round }; if (IMP.host.includes(id)) { d.ids = IMP.host; d.tp = IMP.task; } if (peer === NET.me) impGot(d); else nsend(d, peer); }
  nlog(k ? `內鬼：今局 ${k} 個` : '內鬼：人數唔夠，今局冇');
}
// (somebody joining a game already going hears how many there are; an impostor coming back is told again)
function impTell(peer, id) { if (!NET.host || !IMP.round) return; const d = { t: 'imp', n: IMP.host.length, r: IMP.round, quiet: 1 }; if (IMP.host.includes(id)) d.ids = IMP.host; setTimeout(() => nsend(d, peer), 4000); }
// ---------- everyone: what they've been told ----------
function impGot(d) {
  IMP.n = d.n || 0; IMP.ids = d.ids || []; IMP.me = IMP.ids.includes(NET.my); IMP.round = d.r || IMP.round;
  IMP.charge = IMP_MAX; IMP.cd = 15; IMP.regen = 0; IMP.tp = d.tp || null; jarFreeAll();
  document.documentElement.classList.toggle('imp', IMP.me);
  if (IMP.n && !(d.quiet && !IMP.me)) setTimeout(() => impCard(IMP.me ? 'imp' : 'crew'), d.quiet ? 600 : 3400);
}
function impName(id) { const C = chars[id]; const who = nameOf(NET.slots[id]); return `${C ? C.S.name : id}${who ? `（${who}）` : ''}`; }
function impCard(kind, d) {
  const el = $('impCard'); if (!el) return; let h = '';
  if (kind === 'imp') {
    const mate = IMP.ids.filter(id => id !== NET.my);
    h = `<small class="k">你嘅身份</small><h2>內鬼</h2>
      <q>幫我拖住佢哋——唔好俾教授整好部機。<cite>—— 前拍檔（喺牆入面）</cite></q>
      <p>目標：令其他人<b>全部變晒玩具</b>，或者做完前拍檔三件事：偷 2 支 Prototype、令 2 個隊友變玩具、推或者掟中隊友 4 次。唔好俾人捉入玻璃樽。</p>
      ${mate.length ? `<p>另一個內鬼：<b>${impName(mate[0])}</b>（只有你哋兩個知）</p>` : ''}
      <div class="ik">${TOUCH ? '按「破壞」' : '<kbd>Q</kbd>'} 搞破壞：喺隊友身邊＝偷一支 Prototype · 其他地方＝整跌嘢、引人過嚟（3 次，慢慢回復）</div>`;
  } else if (kind === 'crew') {
    h = `<small class="k">你嘅身份</small><h2>隊員</h2>
      <p>呢局有 <b>${IMP.n} 個內鬼</b>扮成隊友。</p>
      <p>Prototype 無端端少咗、突然有嘢跌落地引人過嚟……可能就係佢做。</p>
      <p>懷疑邊個？${TOUCH ? '按住「惡搞」' : '按住 <kbd>Z</kbd>'} 捉住佢，拖入<b>玻璃樽</b>閂蓋就知。捉錯人：佢要關 30 秒，所有樽蓋卡住 90 秒。</p>
      <p>目標：一齊去到下一章，或者捉晒內鬼。</p>`;
  } else {
    const names = (d.ids || []).map(impName).join('、'), st = d.st || 0;
    const why = { wipe: '全隊變晒玩具', tasks: '前拍檔嘅三件事做完咗', chapter: '去到下一章', caught: '捉晒內鬼' }[d.why] || (d.w === 'imp' ? '全隊變晒玩具' : '去到下一章');
    const aw = (d.aw || []).map(([t, id]) => `<span><b>${impAwardName(t)}</b>${impName(id)}</span>`).join('');
    h = `<small class="k">${why}</small><h2>${d.w === 'imp' ? '內鬼贏咗' : '隊員贏咗'}</h2>
      <p>內鬼係：<b>${names || '——'}</b></p>${st ? `<p>佢哋偷咗嘅 <b>${st} 支</b> Prototype 已經還返隊伍。</p>` : ''}
      ${aw ? `<div class="aw">${aw}</div>` : ''}
      <p class="x">幾秒後重新抽內鬼</p>`;
  }
  el.className = kind === 'end' ? (d.w === 'imp' ? 'imp end' : 'end') : kind; el.innerHTML = `<div class="ic">${h}<p class="x">${TOUCH ? '撳一下' : '撳一下或者等一陣'}就收埋</p></div>`;
  void el.offsetWidth; el.classList.add('on'); IMP.cardT = kind === 'end' ? 9 : 10;
}
function impCardOff() { const el = $('impCard'); if (el) el.classList.remove('on'); IMP.cardT = 0; }
// ---------- the round ends ----------
function impEnd(w, why) {
  if (!NET.host || !IMP.host.length) return;
  const st = Object.values(IMP.stash).reduce((a, b) => a + b, 0), d = { t: 'impEnd', w, why: why || (w === 'imp' ? 'wipe' : 'chapter'), ids: IMP.host, st, aw: impAwards(w) };
  if (st) { PROTO += st; IMP.stash = {}; }   // (whatever was stolen comes back to the team, caught or not)
  if (d.why === 'wipe') { IMP.wipes = IMP.wipes || {}; IMP.wipes[cp] = (IMP.wipes[cp] || 0) + 1;   // (wiped twice on the same stretch: no impostors till it's behind you)
    if (IMP.wipes[cp] >= 2) { IMP.pauseCp = cp; setTimeout(() => { const x = '前拍檔今次放過你哋——呢段冇內鬼，行過咗先再抽'; nsend({ t: 'toast', x, d: 4 }); toast(x, 4); }, 9500); } }
  nsend(d); impShowEnd(d); IMP.host = []; IMP.dealT = 9;   // (dealt again in a few seconds)
}
function impShowEnd(d) { IMP.n = 0; IMP.ids = []; IMP.me = false; IMP.tp = null; document.documentElement.classList.remove('imp'); jarFreeAll(); impCard('end', d); }
// ---------- the host keeps score: for the impostors' three jobs, and for the awards ----------
function impSt(id) { return IMP.st[id] || (IMP.st[id] = { sh: 0, hit: 0, yell: 0, toy: 0, wrong: 0, caught: 0, grabbed: 0 }); }
function impNote(k, by, id) {
  if (!NET.on || !NET.host || !IMP.round) return; const live = IMP.host.length > 0;
  if (k === 'sh' || k === 'hit') { if (by && NET.slots[by]) impSt(by)[k]++; if (live && IMP.host.includes(by) && NET.slots[id] && !IMP.host.includes(id)) impTask('p'); }
  else if (k === 'yell') { if (NET.slots[by]) impSt(by).yell++; }
  else if (k === 'grab') { if (NET.slots[id]) impSt(id).grabbed++; }
  else if (k === 'toy') { if (NET.slots[id]) impSt(id).toy++; if (live && NET.slots[id] && !IMP.host.includes(id)) impTask('y'); }
  else if (k === 'steal') { if (live) impTask('s'); }
}
function impTask(k) {
  const t = IMP.task; if (!t || t[k] >= IMP_GOAL[k]) return; t[k]++;
  for (const id of IMP.host) { const peer = NET.slots[id], d = { t: 'impT', tp: t }; if (peer === NET.me) IMP.tp = { ...t }; else if (peer) nsend(d, peer); }
  if (t.s >= IMP_GOAL.s && t.y >= IMP_GOAL.y && t.p >= IMP_GOAL.p) setTimeout(() => impEnd('imp', 'tasks'), 600);
}
// somebody's been locked in a jar (host): an impostor gives the Prototypes back; all of them caught → the crew wins
function impJailed(id, by, imp) {
  if (imp) { if (!IMP.catcher && NET.slots[by]) IMP.catcher = by; if (!IMP.caught.includes(id)) IMP.caught.push(id);
    const back = IMP.stash[id] || 0; if (back) { PROTO += back; IMP.stash[id] = 0; const x = `${prkWho(chars[id])}偷咗嘅 ${back} 支 Prototype 拎返晒出嚟！`; nsend({ t: 'toast', x, d: 3 }); setTimeout(() => toast(x, 3), 1200); }
    if (IMP.host.every(h => IMP.caught.includes(h))) setTimeout(() => impEnd('crew', 'caught'), 2200); }
  else impSt(id).wrong++;
}
const IMP_AW = { det: '神探', act: '最佳演員', wrong: '冤枉王', push: '推人王', loud: '大聲公', toys: '玩具收藏家' };
function impAwardName(k) { return IMP_AW[k] || k; }
function impAwards(w) {
  const S = IMP.st, ids = Object.keys(S), aw = [];
  const top = (f, min) => { let b = null, bv = min - .5; for (const id of ids) { const v = f(S[id]); if (v >= min && v > bv) { bv = v; b = id; } } return b; };
  if (IMP.catcher) aw.push(['det', IMP.catcher]);
  if (w === 'imp') { const a = IMP.host.find(id => !(S[id] && S[id].grabbed) && !IMP.caught.includes(id)); if (a) aw.push(['act', a]); }
  let x; if ((x = top(s => s.wrong, 1))) aw.push(['wrong', x]);
  if ((x = top(s => s.sh + s.hit, 3))) aw.push(['push', x]);
  if (aw.length < 4 && (x = top(s => s.yell, 2))) aw.push(['loud', x]);
  if (aw.length < 4 && (x = top(s => s.toy, 2))) aw.push(['toys', x]);
  return aw.slice(0, 4);
}
// every other player a toy, with an impostor still standing?
function impCrewDown() {
  if (!IMP.host.length) return false; const crew = playerChars().filter(C => !IMP.host.includes(C.id));
  return crew.length > 0 && crew.every(C => C.frozen);
}
// ---------- sabotage ----------
function impNearCrew(L) { return party.some(C => C !== L && NET.slots[C.id] && !C.frozen && !IMP.ids.includes(C.id) && C.pos.distanceTo(L.pos) < IMP_NEAR); }
function impAction(L) { return PROTO > 0 && impNearCrew(L) ? 'steal' : 'noise'; }
function impPress() {
  const L = leader; if (!IMP.me || STATE !== 'play' || !L || L.frozen || L.jail || GHOST.on) return;
  if (IMP.charge <= 0) { toast(`破壞用晒——${Math.ceil(IMP_REGEN - IMP.regen)} 秒後回復一次`, 2); return; }
  if (IMP.cd > 0) { toast(`破壞冷卻緊（${Math.ceil(IMP.cd)} 秒）`, 1.6); return; }
  const k = impAction(L); IMP.charge--; IMP.cd = IMP_CD;
  const d = { t: 'sab', id: L.id, k, p: [L.pos.x, L.pos.y, L.pos.z] }; if (NET.host) impSab(d, null); else nsend(d, NET.hostId);
}
function impSab(d, from) {   // (host)
  if (!IMP.host.includes(d.id)) return; const C = chars[d.id]; const p = V3(...d.p);
  const back = x => { if (from) nsend({ t: 'toast', x, d: 2.4 }, from); else toast(x, 2.4); };
  if (d.k === 'steal') {
    if (PROTO <= 0) { back('隊伍冇 Prototype 偷'); return; }
    PROTO--; IMP.stash[d.id] = (IMP.stash[d.id] || 0) + 1; impNote('steal', d.id); back(`偷咗一支 Prototype，收埋咗（隊伍仲有 ${PROTO} 支）`);
    setTimeout(() => { const x = `咦？……Prototype 少咗一支（仲有 ${PROTO} 支）`; nsend({ t: 'toast', x, d: 3 }); toast(x, 3); }, R(2500, 6000));
  } else {
    noise(p, 1, 1.2); SND.clang(1.2); for (let i = 0; i < 16; i++) emit(V3(p.x, p.y + 1, p.z), V3(R(-30, 30), R(10, 40), R(-30, 30)), new THREE.Color(.5, .45, .4), R(.3, .8), R(.4, .9), 300, 1);
    back('乒——整跌咗嘢，有人會過嚟睇');
  }
}
// ---------- every frame ----------
function impTick(dt) {
  if (!NET.on) { if (IMP.round) Object.assign(IMP, { n: 0, ids: [], me: false, round: 0, host: [], stash: {} }); return; }
  if (IMP.cardT > 0 && (IMP.cardT -= dt) <= 0) impCardOff();
  if (NET.host) {
    if (IMP.dealT > 0 && (IMP.dealT -= dt) <= 0) { if (STATE === 'play') impDeal(); else IMP.dealT = 1; }   // (not mid-respawn: wait till everyone's back)
    if (IMP.pauseCp !== null && IMP.pauseCp !== undefined && cp !== IMP.pauseCp) { IMP.pauseCp = null; IMP.wipes = {}; if (!IMP.host.length) IMP.dealT = 3; }   // (past that stretch: deal again)
    // the crew reached the next chapter: they win the round
    if (IMP.host.length && quest !== IMP.lastQ) { if (quest === MPQ_PARK || quest === MPQ_SCHOOL) impEnd('crew'); IMP.lastQ = quest; }
  }
  const hud = $('imph'); if (!hud) return;
  if (!IMP.me) { hud.classList.remove('on'); return; }
  IMP.cd = Math.max(0, IMP.cd - dt); if (IMP.charge < IMP_MAX) { IMP.regen += dt; if (IMP.regen >= IMP_REGEN) { IMP.regen = 0; IMP.charge++; } } else IMP.regen = 0;
  if (STATE === 'play' && (pressed.KeyQ || pressed.ImpQ)) impPress();
  const L = leader, k = L && !L.frozen && !L.jail ? impAction(L) : null;
  const txt = L && L.jail ? '俾人捉咗入樽' : !k ? '變咗玩具——等隊友救' : IMP.charge <= 0 ? `用晒 · ${Math.ceil(IMP_REGEN - IMP.regen)} 秒回復` : IMP.cd > 0 ? `冷卻 ${Math.ceil(IMP.cd)} 秒` : k === 'steal' ? '偷 Prototype' : '整嘈引人';
  const tp = IMP.tp, key = `${txt}|${IMP.charge}|${tp ? tp.s + '' + tp.y + tp.p : ''}`;
  if (hud._k !== key) { hud._k = key; hud.querySelector('.it').textContent = txt; hud.querySelector('.ic').innerHTML = Array.from({ length: IMP_MAX }, (_, i) => `<i class="${i < IMP.charge ? 'f' : ''}"></i>`).join('');
    const tk = hud.querySelector('.tk'); if (tk) tk.innerHTML = tp ? [['s', '偷 Prototype'], ['y', '隊友變玩具'], ['p', '推／掟中隊友']].map(([k, n]) => `<span class="${tp[k] >= IMP_GOAL[k] ? 'ok' : ''}">${n} ${Math.min(tp[k], IMP_GOAL[k])}/${IMP_GOAL[k]}</span>`).join('') : ''; }
  hud.classList.add('on'); hud.classList.toggle('ready', !!k && IMP.charge > 0 && IMP.cd <= 0);
}

$('impCard') && $('impCard').addEventListener('pointerdown', impCardOff);
