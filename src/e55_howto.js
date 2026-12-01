// ---------- 點樣玩: the illustrated how-to-play card (like Overcooked's), shown when a game starts ----------
// Four pictures from the game itself, each with one rule, one line and its keys. Solo: it pauses until
// you're ready. Online: everyone sees it in the staging area (nothing can catch you there), then the
// role card. The pause menu opens it again any time.
const HOWTO = { on: false, auto: true, cb: null, t: 0 };
const HOW_EYE = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="rgba(10,13,18,.72)" stroke="#ff6a5c" stroke-width="3.5"/><path d="M14 32 Q32 16 50 32 Q32 48 14 32Z" fill="none" stroke="#f5f0e6" stroke-width="2.6"/><circle cx="32" cy="32" r="6" fill="#ff6a5c"/></svg>';
const HOW_VIAL = '<svg viewBox="0 0 24 24"><path d="M9 3h6"/><path d="M10 3v6.2l-4.4 8a2.4 2.4 0 0 0 2.1 3.6h8.6a2.4 2.4 0 0 0 2.1-3.6L14 9.2V3"/><path d="M7.6 15h8.8"/></svg>';
const HOW_UP = '<svg viewBox="0 0 24 24"><path d="M6 11l6-6 6 6"/><path d="M6 18l6-6 6 6" opacity=".55"/></svg>';
function howtoPanels() {
  const net = NET.on;
  return [
    { img: 'sneak', n: '唔好俾大人見到', d: '你哋得 4 厘米高。大人望到你，眼睛會轉紅；趁佢背住你先郁，或者匿喺嘢後面。',
      k: TOUCH ? [['', '潛行']] : [['C', '潛行'], ['Shift', '跑']], fx: `<i class="hfx heye">${HOW_EYE}</i>` },
    { img: 'climb', n: '爬、跳、執', d: '行埋櫃門或者牆邊就會爬上去，爬緊再跳可以彈高啲。細嘢可以執起帶走。',
      k: TOUCH ? [['', '跳'], ['', '用']] : [['Space', '跳'], ['E', '執']], fx: `<i class="hfx up">${HOW_UP}</i>` },
    { img: 'gun', n: '每隻角色有絕招', d: net ? '每人一隻角色：爸爸放大縮細、老友推重嘢、阿蛙熄電器。任務卡會話你知要搵邊個幫手。' : '爸爸放大縮細、老友推重嘢、阿蛙熄電器。發光嘅嘢就係用得着能力。',
      k: TOUCH ? (net ? [['', '能力掣']] : [['', '放大'], ['', '換人']]) : (net ? [['左／右鍵', '你嘅能力']] : [['左／右鍵', '能力'], ['Tab', '換人']]), fx: '<svg class="hbeam" viewBox="0 0 100 75" preserveAspectRatio="none"><line x1="69.5" y1="44" x2="30" y2="47"/><line class="c" x1="69.5" y1="44" x2="30" y2="47"/></svg><i class="hfx mark">尺</i>' },
    { img: 'toy', n: '變咗玩具？救返佢', d: '俾大人捉到就會變玩具。帶 Prototype 去佢身邊，或者大人收埋佢嘅玩具箱，就救得返。',
      k: TOUCH ? [['', '復活']] : [['R', '救人']], fx: `<i class="hfx vial">${HOW_VIAL}</i>` }];
}
function howtoKeys(k) { return k.map(([key, l]) => key ? `<span class="hk"><kbd>${key}</kbd>${l}</span>` : `<span class="hk"><i class="tbk">${l}</i></span>`).join(''); }
function howtoShow(cb) {
  let el = $('howto'); if (!el) { el = document.createElement('div'); el.id = 'howto'; document.body.appendChild(el); el.addEventListener('click', e => { if (e.target.closest('.hgo') || e.target === el) howtoOff(); }); }
  const net = NET.on, P = howtoPanels();
  el.innerHTML = `<div class="hc"><div class="hh"><div><small class="k">點樣玩</small><h2>細到冇人留意</h2></div><p>${net ? '一齊搵齊零件，變返大個。' : '帶住大家，搵方法變返大個。'}</p></div>
    <div class="hp">${P.map((p, i) => `<section style="--d:${(.12 + i * .09).toFixed(2)}s"><figure class="hi hi-${p.img}" style="background-image:url(${HOWTO_IMG[p.img] || ''})">${p.fx}<b class="hn">${i + 1}</b></figure>
      <h3>${p.n}</h3><p>${p.d}</p><div class="hks">${howtoKeys(p.k)}</div></section>`).join('')}</div>
    <div class="hf"><span class="hx">${net ? (TOUCH ? '多人：「惡搞」掣推人掟嘢，「我喺度」叫隊友過嚟' : '多人：<kbd>Z</kbd> 推人 <kbd>X</kbd> 掟嘢 <kbd>B</kbd> 大叫 <kbd>G</kbd> 叫隊友集合') : (TOUCH ? '暫停選單入面隨時睇返' : '<kbd>Esc</kbd> 暫停 · 暫停選單入面隨時睇返')}</span>
      <button class="hgo">${TOUCH ? '明白，開始' : '明白，開始'}${TOUCH ? '' : ' <kbd>Space</kbd>'}</button></div></div>`;
  HOWTO.on = true; HOWTO.cb = cb || null; HOWTO.t = performance.now();
  if (!net && STATE === 'play') { PAUSED = true; document.body.classList.add('howto-paused'); if (document.pointerLockElement) document.exitPointerLock(); }
  requestAnimationFrame(() => el.classList.add('on'));
}
function howtoOff() {
  const el = $('howto'); if (!el || !HOWTO.on) return; if (performance.now() - HOWTO.t < 450) return;   // (a held key or a stray tap can't skip it unread)
  HOWTO.on = false; el.classList.remove('on'); document.body.classList.remove('howto-paused');
  if (PAUSED && $('pause').hidden) resume();
  const cb = HOWTO.cb; HOWTO.cb = null; if (cb) setTimeout(cb, 380);
}
addEventListener('keydown', e => { if (HOWTO.on && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Escape')) { e.preventDefault(); e.stopPropagation(); howtoOff(); } }, true);
// when to show it: the first time play starts in a solo session; online, on reaching the staging area
const HOWTO_DEV = location.hash === '#dev';
function howtoTick() {
  if (!HOWTO.auto || HOWTO.on || (HOWTO_DEV && !window.__HOWTO)) return;
  if (NET.on || STATE !== 'play' || PAUSED || LEVEL === 'portal') return;
  HOWTO.auto = false; setTimeout(() => { if (STATE === 'play' && !PAUSED) howtoShow(); }, 700);
}
function howtoPrep(then) {   // online, in the staging area: the card first, then whatever comes next (the role card)
  if (!HOWTO.auto || (HOWTO_DEV && !window.__HOWTO)) { then(); return; }
  HOWTO.auto = false; setTimeout(() => { if (STATE === 'play' || STATE === 'intro') howtoShow(then); else then(); }, 1200);
}
$('pauseHowto').addEventListener('click', () => { if (NET.on) { resume(); setTimeout(() => howtoShow(), 80); } else { $('pause').hidden = true; document.body.classList.remove('paused'); howtoShow(); } });
