// =====================================================================
//  GUIDE — what's going on, what to do next, and who can do what (from the 10-player playtest:
//  nobody knew where to go, or how their character differed from anyone else's)
//  · 還原清單 (online): tumbling out of the machine, everyone sees what it needs to make them big again,
//    and where — three parts in the kitchen, the remote's battery in the living room, the control chip
//    next door, sunlight in the park, the backup password at school. It ticks itself off; the pause
//    menu shows it any time.
//  · Into the kitchen (online): a 16-second flyover — where the three parts are — then the chapter's goal.
//  · Every online chapter: a banner with one line of goal when you reach it; the quest card's header
//    keeps it.
//  · 角色卡: in the prep area, what only your character can do and where it helps.
//  · 需要: the characters the current task calls for, on the quest card (and who's playing them).
//  · Ability marks: little marks on the nearest things your ability works on — 爸爸: anything his gun
//    can resize; 老友: anything he can shove along; 阿蛙: lights and plugs he can short.
// =====================================================================
const GUIDE = { ch: -1, jT: 0, rT: 0, spots: [], spotT: 0, needK: '', told: {} };
const MP_CH = [
  { q: 0, n: '第一章', t: '家', s: '找零件修好縮小機', g: '在太太煮好晚飯前，找齊三件零件和遙控器電池，再從車庫狗門出去' },
  { q: 8, n: '第二章', t: '後園與鄰居家', s: '拿控制晶片', g: '潛入陳伯的陽光房，拿走書枱上的控制晶片' },
  { q: 12, n: '第三章', t: '馬路', s: '過馬路去公園', g: '按過路燈，全隊安全過馬路去公園' },
  { q: 'park', n: '第四章', t: '公園', s: '幫晶片充電', g: '爬上滑梯塔頂，讓晶片曬太陽充電' },
  { q: 'school', n: '第五章', t: '學校', s: '找備份密碼', g: '趁小息溜進課室，在女兒的儲物格找備份密碼' }
];
function mpChStart(c) { return c.q === 'park' ? MPQ_PARK : c.q === 'school' ? MPQ_SCHOOL : c.q; }
function mpChOf(q) { let i = 0; for (let k = 0; k < MP_CH.length; k++) if (q >= mpChStart(MP_CH[k])) i = k; return i; }
const JOURNEY = [
  { t: '三件零件', w: '廚房', done: () => LIV.parts.length > 0 && LIV.parts.every(p => p.got) },
  { t: '遙控器電池', w: '客廳', done: q => q >= 4 },
  { t: '控制晶片', w: '陳伯陽光房', done: q => q >= 11 },
  { t: '陽光充電', w: '公園滑梯塔', done: q => q >= MPQ_PARK + 3 },
  { t: '備份密碼', w: '學校', done: q => q >= MPQ_SCHOOL + 6 }
];
// ---------- 還原清單 ----------
function journeyHTML() {
  const q = QUESTS === MP_QUESTS ? quest : -1; let next = true;
  return `<ol class="jr">${JOURNEY.map((J, i) => { const d = q >= 0 && J.done(q), now = !d && next; if (!d) next = false;
    return `<li class="${d ? 'done' : now ? 'now' : ''}"><i>${d ? '✓' : i + 1}</i><b>${J.t}</b><span>${J.w}</span></li>`; }).join('')}</ol>`;
}
function journeyCard(first) {
  const el = $('jcard'); if (!el) return;
  el.innerHTML = `<div class="ic"><small class="k">${first ? '縮小機故障' : '還原清單'}</small><h2>${first ? '變回原狀需要 5 樣東西' : '還差甚麼才能變回原狀'}</h2>
    ${first ? '<p>機器還原失敗，大家仍只有 4 厘米高。前拍檔在牆腳等你們——跟他上廚房。</p>' : ''}${journeyHTML()}
    <p class="x">${first ? '可隨時在暫停選單查看這張清單 · ' : ''}${TOUCH ? '點一下關閉' : '點一下或稍等關閉'}</p></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); GUIDE.jT = first ? 11 : 8;
}
function journeyOff() { const el = $('jcard'); if (el) el.classList.remove('on'); GUIDE.jT = 0; }
// (online: out of the machine onto the bench — the moment it sinks in)
function guideLanded() { if (!NET.on || PORT.resumed) return; setTimeout(() => { if (STATE === 'play' || STATE === 'intro') journeyCard(true); }, 1600); }
// ---------- the kitchen flyover ----------
function flabs(on) {
  for (let i = 0; i < 3; i++) { let el = $('flab' + i); if (!el) { el = document.createElement('div'); el.id = 'flab' + i; el.className = 'flab'; document.body.appendChild(el); } if (!on) el.classList.remove('on'); }
}
const FLAB = [['spring', '彈簧', '爐頭旁邊'], ['cap', '電容', '洗手盆下面個櫃'], ['lens', '鏡片', '廁所鏡櫃']];
function flabTick(show) {
  FLAB.forEach(([kind, n, w], i) => { const el = $('flab' + i), P = LIV.parts.find(p => p.kind === kind); if (!el || !P) return;
    if (!show.includes(i)) { el.classList.remove('on'); return; }
    if (!el._s) { el._s = 1; el.innerHTML = `<i>${i + 1}</i><b>${n}</b><span>${w}</span>`; }
    project(V3(P.x, P.y + 4, P.z), el, 0, -6, true); el.classList.add('on'); });
}
const FILM_MPKIT = { id: 'mpkit', len: 16.5, mus: .6,
  begin() { flabs(true); FLAB.forEach((_, i) => { const el = $('flab' + i); if (el) el._s = 0; }); },
  end() { flabs(false); guideChapterBanner(0); },
  shots: [
    // across the kitchen from the dining side: Mom at the stove, the counters, how big it all is
    { t0: 0, fov: 40, set() { }, run(u) { const k = sstep(0, 6, u); flabTick(u > 1.6 ? [0, 1] : []); return [V3(-276, 119, 200).lerp(V3(-236, 104, 150), k), V3(-10, 70, -170), V3(0, 80, -170)]; } },
    // lower, along the counters: the stove, the sink cupboard; the bathroom off past them
    { t0: 6, fov: 44, set() { }, run(u) { const k = sstep(0, 5, u); flabTick([0, 1, 2]); return [V3(-170, 46, -30).lerp(V3(-90, 40, -50), k), V3(-20, 46, -200).lerp(V3(40, 60, -230), k), V3(-30, 40, -200)]; } },
    // down at their height, by the mouse hole: the team, and the whole kitchen ahead of them
    { t0: 11.2, fov: 46, set() { }, run(u) { flabTick([]); const k = sstep(0, 5, u), c = V3(-288, 3, -100); return [V3(-246, 8 + k * 3, -72 + k * 4), V3(-300, 6 + k * 4, -104), c]; } }
  ],
  ev: [[.5, () => cineSay('縮小機', '警告：還原失敗。所有人仍然只有 4 厘米高。', '#9fd3ff', 3.4)],
    [4.2, () => cineSay('縮小機', '還原需要三件零件。', '#9fd3ff', 2)],
    [6.4, () => cineSay('縮小機', '① 彈簧：爐頭旁。② 電容：洗手盆下的櫃。③ 鏡片：廁所鏡櫃。', '#9fd3ff', 4.6)],
    [11.6, () => cineSay('前拍檔', '太太在煮晚飯……要在她煮好前完成。別被任何人看見。', '#b5d38a', 4.4)]]
};
SC_FILMS.mpkit = FILM_MPKIT;   // (the host plays it for everyone — e41 'film')
function guideKitchenFilm() {
  if (!NET.on || NET.client || PRO.skipped) { guideChapterBanner(0); if (NET.on && !NET.client) nsend({ t: 'chb', i: 0 }); return; }
  nsend({ t: 'film', id: 'mpkit' }); filmPlay(FILM_MPKIT);
}
// ---------- each chapter's goal ----------
function guideChapterBanner(i) {
  const C = MP_CH[i]; if (!C) return; chapterBanner(C.n, C.t, C.g); GUIDE.ch = i; guideHeader();
  if (i > 0) setTimeout(() => { if (STATE === 'play') journeyCard(false); }, 7000);
}
function guideHeader() {
  const h = $('quest') && $('quest').querySelector('.qh span'); if (!h) return;
  const mp = NET.on && QUESTS === MP_QUESTS, C = mp ? MP_CH[mpChOf(quest)] : null;
  const txt = C ? `${C.n} · ${C.s}` : QUESTS === MP_PRO ? '序章 · 上去廚房' : '主線'; if (h.textContent !== txt) h.textContent = txt;
}
// ---------- 角色卡 ----------
const ROLE = {
  dad: ['放大或縮小物件——隊友也可以', '擋路的門擋、太小的洞、墊腳的箱；縮小隊友可鑽洞，放大則容易被發現'],
  sq: ['從高處滑翔，還能抱着隊友一起飛', '枱面、雪櫃頂、屋頂之間的大距離'],
  bear: ['推得動重物，甩人也甩得最遠', '門擋、木箱、監視鏡頭'],
  cham: ['站着不動就會變色隱形；伸舌頭拿遠處的小東西', '大人望過來時、拿不到的零件'],
  hog: ['縮成球衝出去，撞倒擋路的東西', '架上的東西、監視鏡頭、小型障礙物'],
  rab: ['跳到好高；育兒袋袋住幾件道具', '高處的開關、門扣；放彈簧墊幫隊友上去'],
  coon: ['遠距離彈石子製造聲響，引開大人', '大人盯着你們要經過的地方'],
  frog: ['關燈、關電器，大人會走過去查看', '客廳電視、燈掣、插蘇'],
  bat: ['在枱底倒吊躲藏；回聲能看到牆後', '找零件、看大人在哪'],
  tort: ['縮進殼就不會被看見，隊友可踩着你上高處', '開揚的地方、墊腳'],
  mole: ['在草地和沙裡鑽進地底，沒人看得到', '後園、公園、學校花槽']
};
function roleCard(C) {
  const el = $('rcard'), R = C && ROLE[C.id]; if (!el || !R) return; const S = C.S;
  el.innerHTML = `<div class="ic"><div class="rh">${PORTRAITS[C.id] ? `<img alt="" src="${PORTRAITS[C.id]}">` : ''}<div><small class="k">你的角色</small><h3>${S.name}<em>${S.role || ''}</em></h3></div></div>
    <p class="only"><b>只有你：</b>${R[0]}</p><p><b>用途：</b>${R[1]}</p><p class="how">${S.abil || ''}${TOUCH ? '' : ' · ' + (S.desc || '')}</p></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); GUIDE.rT = 9;
}
function guidePrep() { howtoPrep(() => setTimeout(() => { if (leader && (STATE === 'play' || STATE === 'intro')) roleCard(leader); }, 500)); }
// ---------- who the current task calls for ----------
const NEED_ALIAS = { bear: ['熊', '老友'] };
function guideNeed() {
  const el = $('qneed'); if (!el) return; const Q = QUESTS && QUESTS[quest], s = Q ? Q.t + ' ' + Q.s : '';
  const ids = IDS.filter(id => SP[id] && [SP[id].name, ...(NEED_ALIAS[id] || [])].some(n => n && s.includes(n)));
  const key = ids.join(',') + '|' + ids.map(id => partyName(id)).join(',') + '|' + ids.map(id => !!(chars[id] && party.includes(chars[id]))).join(',');
  if (key === GUIDE.needK) return; GUIDE.needK = key;
  if (!ids.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<span class="l">用得着</span>${ids.map(id => { const here = chars[id] && party.includes(chars[id]), who = NET.on && NET.slots[id] ? nameOf(NET.slots[id]) : here ? '' : '沒人選';
    return `<span class="c${here ? '' : ' off'}">${PORTRAITS[id] ? `<img alt="" src="${PORTRAITS[id]}">` : ''}${SP[id].name}${who ? `<em>${who}</em>` : ''}</span>`; }).join('')}`;
}
// ---------- marks where your ability works ----------
function abSpotsFind(L) {
  const out = [], fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), add = (p, g, d) => { const dx = p.x - L.pos.x, dz = p.z - L.pos.z; if ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) < -.2) return; out.push({ p, g, d }); };
  if (L.id === 'dad' || L.id === 'bear') for (const r of resizables) {
    if (r.gone || !r.c || (L.id === 'bear' && !r.c.push)) continue; const c = r.c, p = V3((c.x0 + c.x1) / 2, c.y1 + 2, (c.z0 + c.z1) / 2);
    const d = p.distanceTo(L.pos); if (d < 110 && d > 4 && Math.abs(p.y - L.pos.y) < 50) add(p, L.id === 'dad' ? '尺' : '推', d);
  }
  if (L.id === 'frog') for (const s of CREW.sw) { const d = s.p.distanceTo(L.pos); if (d < 130 && d > 3) add(s.p.clone().add(V3(0, 3, 0)), '電', d); }
  return out.sort((a, b) => a.d - b.d).slice(0, 2);
}
function abSpotsTick(dt) {
  const L = leader, on = L && STATE === 'play' && !L.frozen && !CINE.on && !(typeof GHOST !== 'undefined' && GHOST.on) && ['dad', 'bear', 'frog'].includes(L.id);
  if ((GUIDE.spotT -= dt) <= 0) { GUIDE.spotT = .3; GUIDE.spots = on ? abSpotsFind(L) : []; }
  for (let i = 0; i < 2; i++) {
    let el = $('abs' + i); if (!el) { el = document.createElement('div'); el.id = 'abs' + i; el.className = 'abspot'; $('hud').appendChild(el); }
    const S = GUIDE.spots[i]; if (!on || !S) { el.classList.remove('on'); continue; }
    if (el.textContent !== S.g) el.textContent = S.g; el.style.setProperty('--c', L.S.col || '#f4bb72');
    const vis = project(S.p, el, 0, 0); el.classList.toggle('on', vis); el.classList.toggle('far', S.d > 70);
  }
}
// ---------- every frame ----------
function guideTick(dt) {
  if (LEVEL === 'portal' && !GUIDE.told.prep && STATE === 'play') { GUIDE.told.prep = true; guidePrep(); }
  if (GUIDE.jT > 0 && (GUIDE.jT -= dt) <= 0) journeyOff();
  if (GUIDE.rT > 0 && (GUIDE.rT -= dt) <= 0) { const el = $('rcard'); if (el) el.classList.remove('on'); }
  if (NET.on && QUESTS === MP_QUESTS && STATE === 'play') {   // (reaching a new chapter: its banner and its goal)
    const ch = mpChOf(quest); if (GUIDE.ch === -1) { GUIDE.ch = ch; } else if (ch > GUIDE.ch) { guideChapterBanner(ch); protoChapter(ch); }
  }
  guideHeader(); guideNeed(); abSpotsTick(dt);
}
$('jcard') && $('jcard').addEventListener('pointerdown', journeyOff);
$('rcard') && $('rcard').addEventListener('pointerdown', () => { $('rcard').classList.remove('on'); GUIDE.rT = 0; });
