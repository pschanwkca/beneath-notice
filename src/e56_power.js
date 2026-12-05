// ---------- 省電: less heat and battery on phones, with the picture kept the same ----------
// 1) Frames: phones are held to 60 a second (many Androids would draw 90–120, doubling the work);
//    "省電" holds 30. On "自動" a phone that can't keep 60 (it's getting hot) or is low on battery
//    drops to a steady 30 by itself: the same picture, just fewer frames.
// 2) Menus and the paused game: nothing moves, so nothing is drawn again.
// 3) Fur: the plush fur is drawn as many layers; characters off-screen draw none, far ones fewer.
// 4) In the background the sound stops (solo).
const POW = { last: 0, dirty: true, saver: false, lowN: 0, told: false, own: new WeakMap() };
function powCap() {
  if (SET.fps === 30 || POW.saver && SET.fps !== 60) return 30;
  if (SET.fps === 60 || TOUCH) return (TOUCH && STATE !== 'play' && STATE !== 'cine' && STATE !== 'intro') ? 30 : 60;   // (a phone's title screen and menus: 30)
  return 0;   // a computer, on 自動: as many as the screen shows
}
function powSkip(now) {
  const cap = powCap(); if (!cap || window.__NR) { POW.last = now; return false; }
  const step = 1000 / cap; if (now - POW.last < step - 3) return true;   // (3 ms early is fine: vsync jitter)
  POW.last = now - step > POW.last + step ? now : POW.last + step; return false;
}
// nothing on screen moves: the last picture stays up (until a resize or a setting asks for a new one)
function powStatic() { return !NET.on && (PAUSED || (typeof HOWTO !== 'undefined' && HOWTO.on)) && STATE !== 'cine'; }
function powDraw() { if (powStatic() && !POW.dirty) return false; POW.dirty = false; return true; }
// called every couple of seconds with the frames we managed: a phone that can't hold 60 goes to a steady 30
function powFps(fps) {
  if (!TOUCH || SET.fps || POW.saver || STATE !== 'play' || PAUSED) { POW.lowN = 0; return; }
  if (fps < 45) { if (++POW.lowN >= 3) powSaver('手機有點熱，已轉為省電模式（每秒 30 格，畫質不變）'); } else POW.lowN = 0;
}
function powSaver(why) { if (POW.saver) return; POW.saver = true; fpsSelSync(); if (why) toast(why + '——可在設定中改回', 4.2); }
// battery (Android shows it to web pages): at 20% and not charging, 自動 saves power
try { if (navigator.getBattery) navigator.getBattery().then(B => { const chk = () => { if (TOUCH && !SET.fps && !B.charging && B.level <= .2) powSaver('電量低，已轉為省電模式（畫質不變）'); }; chk(); B.addEventListener('levelchange', chk); B.addEventListener('chargingchange', chk); }).catch(() => { }); } catch (e) { }
// ---------- fur by distance ----------
const _pwf = new THREE.Frustum(), _pwm = new THREE.Matrix4(), _pws = new THREE.Sphere(), _pwv = new THREE.Vector3(), _pwb = new THREE.Box3();
function powOwner(m) {
  let o = POW.own.get(m); if (o) return o;
  let r = m; while (r.parent && r.parent !== scene) r = r.parent;
  let h = 8; try { _pwb.setFromObject(r); const s = _pwb.getSize(_pwv); if (isFinite(s.y) && s.y > .5 && s.y < 600) h = s.y; } catch (e) { }
  o = { r, h }; POW.own.set(m, o); return o;
}
function furLod() {
  if (!furMeshes.length || window.__NOFURLOD) return;
  camera.updateMatrixWorld(); _pwm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _pwf.setFromProjectionMatrix(_pwm);
  const mid = Math.max(2, Math.ceil(SHELLS * .6)), far = Math.min(SHELLS, 2);
  for (const m of furMeshes) {
    if (m.userData.toy) continue;
    const O = powOwner(m); O.r.getWorldPosition(_pwv); _pwv.y += O.h * .5;
    _pws.center.copy(_pwv); _pws.radius = O.h * .8 + 2;
    if (!_pwf.intersectsSphere(_pws)) { m.count = 0; continue; }
    const k = camera.position.distanceTo(_pwv) / O.h;
    m.count = k < 12 ? SHELLS : k < 26 ? Math.min(SHELLS, mid) : far;
  }
}
// ---------- the sound sleeps while the game is in the background (solo; online keeps talking) ----------
document.addEventListener('visibilitychange', () => {
  const C = typeof AU !== 'undefined' && AU.ctx; if (!C || NET.on) return;
  try { if (document.hidden) C.suspend(); else if (C.state === 'suspended') C.resume(); } catch (e) { }
});
// ---------- the setting: 自動 / 60 流暢 / 30 省電 ----------
function fpsSelSync() {
  const v = SET.fps ? String(SET.fps) : 'auto';
  document.querySelectorAll('.fsel button').forEach(b => b.classList.toggle('on', b.dataset.f === v));
  const n = $('fpsNote'); if (n) n.textContent = !SET.fps && POW.saver ? '目前：省電（每秒 30 格）' : '';
}
document.querySelectorAll('.fsel button').forEach(b => b.addEventListener('click', () => {
  const f = b.dataset.f; SET.fps = f === 'auto' ? undefined : +f; if (f !== 'auto') POW.saver = false; POW.lowN = 0; saveSet(); fpsSelSync();
}));
fpsSelSync();
