// =====================================================================
//  屋企內 · polish — the house's own surfaces, made to read right from 4 cm up
//  · the floorboards: straight, quiet grain down each board, boards of different lengths with
//    staggered joints, a hairline gap between rows, each board a shade of its own (the old wood
//    texture's rings swirled like water once you were lying on it)
// =====================================================================
function genPlankFloor(base, dark, sd, planks = 8) {
  const W = 1024, H = 512, PH = H / planks, rn = (() => { let a = sd >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const fine = noiseField(512, 512, 4, 48, sd + 7), slow = noiseField(512, 512, 3, 3, sd + 9);
  // each row of boards: where its joints fall, and a shade per board
  const rows = []; for (let p = 0; p < planks; p++) { const js = []; let x = -rn() * 500; while (x < W) { js.push([x, .9 + rn() * .2, (rn() - .5) * .08]); x += 300 + rn() * 420; } rows.push(js); }
  const hgt = new Float32Array(W * H), ro = new Float32Array(W * H);
  const c = fromFn(W, H, (x, y, i, o) => {
    const p = Math.floor(y / PH), ly = y - p * PH, js = rows[p]; let b = js[0];
    for (const j of js) if (x >= j[0]) b = j;
    const jx = x - b[0];
    // the grain: long fine streaks down the board, a gentle figure that drifts across it
    const g = fine[((y * 7 + p * 37) % 512) * 512 + ((x >> 3) + p * 61) % 512];
    const fig = .5 + .5 * Math.sin((ly / PH * 2.2 + slow[((y >> 1) % 512) * 512 + ((x >> 4) + p * 29) % 512] * 1.6 + p * 1.3) * Math.PI * 2);
    let t = clamp(.55 + (g - .5) * .55 + (fig - .5) * .22, 0, 1) * b[1];
    // the gaps: between rows, and where one board ends and the next begins
    const gap = ly < 1.6 || jx < 1.4;
    if (gap) t *= .35; else if (ly < 3 || jx < 3) t *= .85;
    o[0] = clamp(lerp(dark[0], base[0], t) * (1 + b[2]), 0, 255); o[1] = clamp(lerp(dark[1], base[1], t) * (1 + b[2] * .9), 0, 255); o[2] = clamp(lerp(dark[2], base[2], t) * (1 + b[2] * .8), 0, 255);
    hgt[i] = gap ? -.6 : (g - .5) * .25; ro[i] = gap ? .8 : .4 + (1 - t) * .12;
  });
  return { map: tex(c), roughnessMap: grayTex(ro, W, H), normalMap: normalTex(hgt, W, H, 1.4) };
}

// ---------- the walls and floors: pictures, a clock and a calendar, rugs, a big plant ----------
// (from 4 cm up these are what make a room somebody's: a rug's pile underfoot, the frames far overhead)
const HD = { clock: null };
const hdRng = sd => { let a = sd >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function hdArt(kind, sd) {
  const W = 256, H = 320, [c, x] = cnv(W, H), rn = hdRng(sd), pick = a => a[Math.floor(rn() * a.length)];
  if (kind === 'land') {   // hills under an evening sky, a lake
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pick(['#7fa6c8', '#e8b48a', '#a8c4d8'])); g.addColorStop(.55, pick(['#f2d8b0', '#f4c8a0', '#e8eee8'])); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,240,210,.9)'; x.beginPath(); x.arc(60 + rn() * 140, 90 + rn() * 40, 18, 0, 7); x.fill();
    const hills = ['#8aa07a', '#6a845e', '#4e6a48']; hills.forEach((col, k) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 8) x.lineTo(px, 150 + k * 32 + Math.sin(px / (40 + k * 12) + rn() * 6) * (18 - k * 3)); x.lineTo(W, H); x.fill(); });
    x.fillStyle = 'rgba(160,196,214,.85)'; x.fillRect(0, 262, W, 22); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(30, 268, 80, 2);
  } else if (kind === 'abstract') {   // mid-century circles and arcs
    x.fillStyle = '#efe6d4'; x.fillRect(0, 0, W, H); const cols = ['#d8794a', '#2f6f74', '#e8b84a', '#3a3a44', '#c84a3a'];
    for (let i = 0; i < 5; i++) { x.fillStyle = pick(cols); x.beginPath(); x.arc(rn() * W, rn() * H, 30 + rn() * 70, 0, rn() < .5 ? Math.PI : 7); x.fill(); }
    x.strokeStyle = '#3a3a44'; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(rn() * W, rn() * H); x.lineTo(rn() * W, rn() * H); x.stroke(); }
  } else if (kind === 'family') {   // a family snapshot: warm light, four smiling shapes (no one in particular)
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f0d8b0'); g.addColorStop(1, '#c8a078'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(120,170,120,.5)'; x.fillRect(0, 210, W, 110);
    [[70, 150, 34, '#5a6a8a'], [130, 140, 36, '#c86a5a'], [190, 160, 30, '#e8c070'], [105, 205, 22, '#e89aa8']].forEach(([cx, cy, r, sh]) => {
      x.fillStyle = sh; x.beginPath(); x.ellipse(cx, cy + r * 2.2, r * 1.3, r * 1.4, 0, Math.PI, 0); x.fill(); x.fillRect(cx - r * 1.3, cy + r * 2.2, r * 2.6, H);
      x.fillStyle = '#f2d2b4'; x.beginPath(); x.arc(cx, cy + r * .6, r * .8, 0, 7); x.fill(); x.fillStyle = '#3a2a22'; x.beginPath(); x.arc(cx, cy + r * .4, r * .82, Math.PI * 1.05, Math.PI * 1.95); x.fill();
      x.strokeStyle = '#7a4a3a'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy + r * .7, r * .3, .2, Math.PI - .2); x.stroke(); });
    x.fillStyle = 'rgba(255,250,240,.12)'; x.fillRect(0, 0, W, H);
  } else if (kind === 'leaf') {   // a botanical print
    x.fillStyle = '#f2ede2'; x.fillRect(0, 0, W, H); x.fillStyle = pick(['#4a6a4a', '#5a7a52', '#3e5e4e']);
    x.beginPath(); x.moveTo(128, 280); x.bezierCurveTo(30, 200, 40, 70, 128, 40); x.bezierCurveTo(216, 70, 226, 200, 128, 280); x.fill();
    x.strokeStyle = '#f2ede2'; x.lineWidth = 3; x.beginPath(); x.moveTo(128, 290); x.lineTo(128, 50); x.stroke(); for (let k = 0; k < 7; k++) { const y = 80 + k * 28; x.beginPath(); x.moveTo(128, y + 14); x.lineTo(70 + k * 2, y - 8); x.moveTo(128, y + 14); x.lineTo(186 - k * 2, y - 8); x.stroke(); }
    x.fillStyle = '#6a6458'; x.font = 'italic 16px serif'; x.textAlign = 'center'; x.fillText('Monstera', 128, 308);
  } else if (kind === 'kid') {   // a crayon drawing: the house, the sun, the family — Dad in his glasses
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H); x.lineCap = 'round'; x.lineJoin = 'round';
    const cr = (col, w) => { x.strokeStyle = col; x.lineWidth = w; };
    cr('#f2b51e', 6); x.beginPath(); x.arc(205, 50, 22, 0, 7); x.stroke(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; x.beginPath(); x.moveTo(205 + Math.cos(a) * 30, 50 + Math.sin(a) * 30); x.lineTo(205 + Math.cos(a) * 44, 50 + Math.sin(a) * 44); x.stroke(); }
    ['#e8463c', '#f28a2a', '#f2c23a', '#3aa856', '#2f6fd8'].forEach((col, k) => { cr(col, 5); x.beginPath(); x.arc(70, 120, 70 - k * 6, Math.PI, 0); x.stroke(); });
    cr('#c84a3a', 5); x.beginPath(); x.moveTo(30, 200); x.lineTo(90, 150); x.lineTo(150, 200); x.closePath(); x.stroke(); cr('#5a7ad8', 5); x.strokeRect(40, 200, 100, 70); cr('#7a4a2a', 4); x.strokeRect(78, 230, 24, 40);
    const stick = (sx, sy, s, col, glasses) => { cr(col, 4); x.beginPath(); x.arc(sx, sy, 11 * s, 0, 7); x.stroke(); x.beginPath(); x.moveTo(sx, sy + 11 * s); x.lineTo(sx, sy + 45 * s); x.moveTo(sx - 16 * s, sy + 25 * s); x.lineTo(sx + 16 * s, sy + 25 * s); x.moveTo(sx, sy + 45 * s); x.lineTo(sx - 12 * s, sy + 66 * s); x.moveTo(sx, sy + 45 * s); x.lineTo(sx + 12 * s, sy + 66 * s); x.stroke();
      if (glasses) { cr('#333', 2.5); x.beginPath(); x.arc(sx - 5 * s, sy - 1, 4 * s, 0, 7); x.arc(sx + 5 * s, sy - 1, 4 * s, 0, 7); x.stroke(); } };
    stick(178, 196, 1.05, '#2f6fd8', true); stick(212, 200, 1, '#e8463c'); stick(240, 222, .7, '#d85aa8');
    x.fillStyle = '#2f6fd8'; x.font = '700 18px "Noto Sans TC", sans-serif'; x.fillText('爸爸', 160, 300); x.fillStyle = '#d85aa8'; x.fillText('我', 236, 300);
    cr('#3aa856', 5); x.beginPath(); for (let px = 0; px < W; px += 10) { x.moveTo(px, 300); x.lineTo(px + 4, 286); } x.stroke();
  }
  return tex(c);
}
function hdCalendar() { const W = 256, H = 360, [c, x] = cnv(W, H); x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#9ac0d8'); g.addColorStop(1, '#e8eef0'); x.fillStyle = g; x.fillRect(12, 18, W - 24, 132);
  x.fillStyle = '#6a8a5a'; x.beginPath(); x.moveTo(12, 150); x.lineTo(80, 96); x.lineTo(130, 130); x.lineTo(190, 80); x.lineTo(244, 150); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(170, 98); x.lineTo(190, 80); x.lineTo(206, 98); x.fill();
  x.fillStyle = '#c8312a'; x.font = '900 30px "Noto Sans TC", sans-serif'; x.textAlign = 'center'; x.fillText('12月', 128, 186);
  x.font = '700 13px sans-serif'; x.fillStyle = '#555'; ['日', '一', '二', '三', '四', '五', '六'].forEach((d, i) => { x.fillStyle = i === 0 ? '#c8312a' : '#555'; x.fillText(d, 26 + i * 34, 210); });
  x.font = '600 14px sans-serif'; for (let d = 1; d <= 31; d++) { const k = d + 1, col = k % 7, row = Math.floor(k / 7); x.fillStyle = col === 0 ? '#c8312a' : '#333'; x.fillText(String(d), 26 + col * 34, 234 + row * 24); }
  x.fillStyle = '#c8312a'; x.fillRect(116, 0, 24, 12); x.fillStyle = '#888'; x.beginPath(); x.arc(128, 8, 4, 0, 7); x.fill();
  return tex(c); }
function hdClockFace() { const S = 256, [c, x] = cnv(S, S); x.fillStyle = '#fbf8f0'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = '#2a2a2c'; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, L = i % 5 ? 6 : 16, w = i % 5 ? 2 : 5; x.save(); x.translate(128, 128); x.rotate(a); x.fillRect(-w / 2, -118, w, L); x.restore(); }
  x.font = '600 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let h = 1; h <= 12; h++) { const a = h / 12 * 6.283; x.fillText(String(h), 128 + Math.sin(a) * 86, 128 - Math.cos(a) * 86); }
  return tex(c); }
function hdRugTex(kind) { const W = 512, H = kind === 'round' ? 512 : 352, [c, x] = cnv(W, H), rn = hdRng(kind.length * 77);
  if (kind === 'round') {   // her round rug: soft rings of pink and cream, a fluffy edge
    // cream, a scalloped pink border, a little ring of hearts — not a target
    x.fillStyle = '#f2c8d2'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill();
    x.fillStyle = '#fbf1ee'; for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; x.beginPath(); x.arc(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214, 26, 0, 7); x.fill(); } x.beginPath(); x.arc(256, 256, 214, 0, 7); x.fill();
    x.fillStyle = '#f2b8c6'; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, hx = 256 + Math.cos(a) * 150, hy = 256 + Math.sin(a) * 150; x.beginPath(); x.arc(hx - 7, hy - 3, 8, 0, 7); x.arc(hx + 7, hy - 3, 8, 0, 7); x.moveTo(hx - 15, hy); x.lineTo(hx, hy + 17); x.lineTo(hx + 15, hy); x.fill(); }
    for (let i = 0; i < 9000; i++) { const a = rn() * 6.283, r = Math.sqrt(rn()) * 250; x.fillStyle = `rgba(255,255,255,${rn() * .25})`; x.fillRect(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2, 2); }
  } else {   // the living room's: a worn patterned wool rug, a border, a medallion, fringes
    x.fillStyle = '#8a2e2a'; x.fillRect(0, 0, W, H); x.fillStyle = '#1e2c48'; x.fillRect(16, 16, W - 32, H - 32); x.fillStyle = '#c8a46a'; x.fillRect(30, 30, W - 60, H - 60); x.fillStyle = '#7a2a28'; x.fillRect(44, 44, W - 88, H - 88);
    for (let i = 0; i < 26; i++) { const px = 22 + i * 18.6; x.fillStyle = i % 2 ? '#c8a46a' : '#e8d8b0'; x.beginPath(); x.moveTo(px, 23); x.lineTo(px + 6, 17); x.lineTo(px + 12, 23); x.lineTo(px + 6, 29); x.fill(); x.beginPath(); x.moveTo(px, H - 23); x.lineTo(px + 6, H - 29); x.lineTo(px + 12, H - 23); x.lineTo(px + 6, H - 17); x.fill(); }
    x.fillStyle = '#1e2c48'; x.beginPath(); x.moveTo(256, 80); x.lineTo(380, 176); x.lineTo(256, 272); x.lineTo(132, 176); x.fill(); x.fillStyle = '#e8d8b0'; x.beginPath(); x.moveTo(256, 112); x.lineTo(338, 176); x.lineTo(256, 240); x.lineTo(174, 176); x.fill();
    x.fillStyle = '#8a2e2a'; x.beginPath(); x.arc(256, 176, 34, 0, 7); x.fill(); x.fillStyle = '#c8a46a'; x.beginPath(); x.arc(256, 176, 14, 0, 7); x.fill();
    for (const [cx, cy] of [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]]) { x.fillStyle = '#1e2c48'; x.beginPath(); x.arc(cx, cy, 18, 0, 7); x.fill(); }
    for (let i = 0; i < 14000; i++) { x.fillStyle = `rgba(${rn() < .5 ? '0,0,0' : '255,240,220'},${rn() * .09})`; x.fillRect(rn() * W, rn() * H, 2, 1); }   // the pile, the wear
  }
  return tex(c); }
// a spot on a wall: march from inside the room toward the wall at that height; the wall must be solid behind the
// whole picture (no window, no door) and nothing standing in front of it
function hdWallSpots(R, yc, w, h, step = 24) {
  const out = [], probe = (x, y, z) => !!solidAt(x, y, z);
  const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  for (const [nx, nz] of sides) {
    const along = nx === 0, a0 = along ? R.x0 : R.z0, a1 = along ? R.x1 : R.z1;
    for (let a = a0 + w / 2 + 8; a < a1 - w / 2 - 8; a += step) {
      const sx = along ? a : (R.x0 + R.x1) / 2, sz = along ? (R.z0 + R.z1) / 2 : a; let f = null;
      // march out from the middle line toward this side's wall
      const maxD = along ? (R.z1 - R.z0) / 2 + 40 : (R.x1 - R.x0) / 2 + 40;
      for (let d = 0; d < maxD; d += 2) { const px = sx + nx * d, pz = sz + nz * d; if (probe(px, yc, pz)) { f = d; break; } }
      if (f !== null) { let lo = f - 2, hi = f; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (probe(sx + nx * m, yc, sz + nz * m)) hi = m; else lo = m; } f = lo; }   // (the face itself, to a fraction of a unit)
      if (f === null || f < maxD - 120) continue;   // (hit furniture or a partition well before the wall)
      const fx = sx + nx * f, fz = sz + nz * f, tx = along ? 1 : 0, tz = along ? 0 : 1; let ok = true;
      for (const u of [-w / 2, 0, w / 2]) for (const v of [-h / 2, 0, h / 2]) {
        const px = fx + tx * u, pz = fz + tz * u, y = yc + v;
        if (!probe(px + nx * 3, y, pz + nz * 3)) { ok = false; break; }             // wall right behind
        if (probe(px - nx * 4, y, pz - nz * 4) || probe(px - nx * 14, y, pz - nz * 14)) { ok = false; break; }   // nothing in front
      }
      if (ok) out.push({ x: fx - nx * .4, z: fz - nz * .4, nx: -nx, nz: -nz, a });
    }
  }
  return out;
}
function hdFrame(S, w, h, map, frameCol, y) {
  const g = new THREE.Group(); g.position.set(S.x, y, S.z); g.rotation.y = Math.atan2(S.nx, S.nz); LV.add(g);
  const fm = new THREE.MeshStandardMaterial({ color: frameCol, roughness: .45, metalness: frameCol === 0xc8a050 ? .8 : 0 });
  const t = 2.4, d = 3; for (const [x0, x1, y0, y1] of [[-w / 2 - t, w / 2 + t, h / 2, h / 2 + t], [-w / 2 - t, w / 2 + t, -h / 2 - t, -h / 2], [-w / 2 - t, -w / 2, -h / 2, h / 2], [w / 2, w / 2 + t, -h / 2, h / 2]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, d), fm); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, d / 2); m.castShadow = true; g.add(m); }
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: .9 })); mat.position.z = .6; g.add(mat);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, h * .8), new THREE.MeshStandardMaterial({ map, roughness: .7 })); art.position.z = .8; g.add(art);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .08, depthWrite: false })); glass.position.z = 1.6; g.add(glass);
  return g;
}
const HD_ROOMS = [
  { id: 'living', x0: 316, x1: 900, z0: -240, z1: 240, y0: 0, art: ['family', 'land', 'abstract', 'leaf'], frame: [0x2a2420, 0xc8a050, 0xf2efe6], rug: [600, 30, 300, 200], plant: true },
  { id: 'kitchen', x0: -300, x1: 296, z0: -240, z1: 240, y0: 0, art: ['kid', 'leaf'], frame: [0xf2efe6, 0x7a5a3a], clock: true, calendar: true },
  { id: 'upstairs', x0: 316, x1: 900, z0: -240, z1: 240, y0: 300, art: ['kid', 'kid', 'land'], frame: [0xf2a0b4, 0xf2efe6, 0x8ac8e8] },   // (her room has its own rug already)
];
function homeDecor(zoneId) {
  if (zoneId !== 'kitchen' || window.__NODECOR) return;
  for (const R of HD_ROOMS) {
    const rn = hdRng(4400 + R.x0 + R.y0), y0 = R.y0;
    // pictures at eye height (a grown-up's), not too close to each other
    const spots = hdWallSpots(R, y0 + 160, 76, 96); const used = []; let n = 0;
    for (const S of spots.sort(() => rn() - .5)) {
      if (n >= (R.id === 'living' ? 5 : 3)) break; if (used.some(u => Math.hypot(u.x - S.x, u.z - S.z) < 140)) continue;
      const big = rn() < .45, w = big ? 72 : 52, h = big ? 92 : 66, kind = R.art[n % R.art.length];
      hdFrame(S, w, h, hdArt(kind, 900 + n * 13 + R.x0), R.frame[n % R.frame.length], y0 + 150 + rn() * 24); used.push(S); n++;
    }
    // the kitchen clock (its hands keep the real time) and the calendar
    if (R.clock) { const S = spots.find(s => used.every(u => Math.hypot(u.x - s.x, u.z - s.z) > 110)); if (S) { used.push(S);
      const g = new THREE.Group(); g.position.set(S.x, y0 + 205, S.z); g.rotation.y = Math.atan2(S.nx, S.nz); LV.add(g);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 4, 40), new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: .4, metalness: .3 })); rim.rotation.x = Math.PI / 2; rim.position.z = 2; g.add(rim);
      const face = new THREE.Mesh(new THREE.CircleGeometry(15.4, 40), new THREE.MeshStandardMaterial({ map: hdClockFace(), roughness: .6 })); face.position.z = 4.1; g.add(face);
      const hand = (L, wd, col, z) => { const p = new THREE.Group(); p.position.z = z; g.add(p); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, L, .4), new THREE.MeshStandardMaterial({ color: col, roughness: .5 })); m.position.y = L / 2 - 1.5; p.add(m); return p; };
      HD.clock = { h: hand(8.5, 1.4, 0x1e1e1e, 4.4), m: hand(12.5, 1, 0x1e1e1e, 4.7), s: hand(13, .4, 0xc8312a, 5) }; } }
    if (R.calendar) { const S = spots.find(s => used.every(u => Math.hypot(u.x - s.x, u.z - s.z) > 90)); if (S) { used.push(S);
      const m = mesh(new THREE.PlaneGeometry(30, 42), new THREE.MeshStandardMaterial({ map: hdCalendar(), roughness: .8, side: THREE.DoubleSide }), S.x + S.nx * .6, y0 + 140, S.z + S.nz * .6, { cast: false }); m.rotation.y = Math.atan2(S.nx, S.nz); m.userData.noSolid = true; } }
    // rugs (flat: no step, nothing to trip on)
    if (R.rug) { const [x, z, w, d] = R.rug; const m = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d), [0, 0, new THREE.MeshStandardMaterial({ map: hdRugTex('rect'), roughness: .95 }), 0, 0, 0].map(q => q || new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 1 }))); m.position.set(x, y0 + .25, z); m.receiveShadow = true; m.userData.noSolid = true; LV.add(m); }
    if (R.rugRound) { const [x, z, r] = R.rugRound; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .6, 48), [new THREE.MeshStandardMaterial({ color: 0xf6e6ea, roughness: 1 }), new THREE.MeshStandardMaterial({ map: hdRugTex('round'), roughness: 1 }), new THREE.MeshStandardMaterial({ color: 0xf6e6ea })]); m.position.set(x, y0 + .3, z); m.receiveShadow = true; m.userData.noSolid = true; LV.add(m); }
    // a big leafy plant in a free corner
    if (R.plant) for (const [cx, cz] of [[R.x0 + 40, R.z1 - 40], [R.x1 - 40, R.z1 - 40], [R.x0 + 40, R.z0 + 40], [R.x1 - 40, R.z0 + 40]]) {
      let ok = true; for (let dx = -26; dx <= 26 && ok; dx += 13) for (let dz = -26; dz <= 26 && ok; dz += 13) for (const y of [y0 + 5, y0 + 60, y0 + 120]) if (solidAt(cx + dx, y, cz + dz)) ok = false;
      if (!ok) continue;
      const pot = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: .6 }), leafM = new THREE.MeshStandardMaterial({ color: 0x3f6e3a, roughness: .6, side: THREE.DoubleSide });
      cyl(cx, cz, 17, y0, y0 + 34, pot, { seg: 24, rt: 20 }); cyl(cx, cz, 16, y0 + 31, y0 + 32, new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 1 }), { seg: 20, col: false });
      const lg = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); lg.scale(1, .12, 1);
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + rn() * .4, up = 40 + rn() * 70, out = 10 + rn() * 24;
        const st = tubeM ? null : null; const stem = new THREE.Mesh(new THREE.CylinderGeometry(.5, .7, up, 6), leafM); stem.position.set(cx + Math.cos(a) * out * .45, y0 + 32 + up / 2, cz + Math.sin(a) * out * .45); stem.rotation.set(Math.sin(a) * out / up * .9, 0, -Math.cos(a) * out / up * .9); LV.add(stem);
        const lf = new THREE.Mesh(lg, leafM); lf.scale.set(14 + rn() * 6, 14, 11 + rn() * 5); lf.position.set(cx + Math.cos(a) * out, y0 + 32 + up, cz + Math.sin(a) * out); lf.rotation.set(Math.sin(a) * .6, -a, -Math.cos(a) * .6 * 0); lf.castShadow = true; LV.add(lf); }
      break;
    }
  }
}
// per frame: the kitchen clock shows the real time
function homeTick() { const C = HD.clock; if (!C || !C.h.parent.parent || !ZONES.kitchen.near) return; const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  C.s.rotation.z = -s / 60 * 6.283; C.m.rotation.z = -m / 60 * 6.283; C.h.rotation.z = -h / 12 * 6.283; }

// ---------- the board fences round the yards: upright boards a hand wide, straight grain, gaps between ----------
// (they were the furniture wood laid sideways: 6 cm planks lying flat, the grain swirling)
function genFenceBoards(base, dark, sd) {
  const W = 512, H = 1024, NB = 10, BW = W / NB, rn = hdRng(sd), fine = noiseField(512, 512, 4, 40, sd + 3);
  const shade = Array.from({ length: NB }, () => .86 + rn() * .2), knots = Array.from({ length: 14 }, () => [rn() * W, rn() * H, 3 + rn() * 5]);
  const hgt = new Float32Array(W * H), ro = new Float32Array(W * H);
  const c = fromFn(W, H, (x, y, i, o) => {
    const b = Math.floor(x / BW), lx = x - b * BW;
    const g = fine[((y >> 2) + b * 41) % 512 * 512 + ((x * 3) + b * 67) % 512];
    let t = clamp(.6 + (g - .5) * .7, 0, 1) * shade[b];
    for (const [kx, ky, kr] of knots) { const d = Math.hypot((x - kx) * 1.4, (y - ky) * .5); if (d < kr * 2.2) t *= .7 + .3 * clamp(d / (kr * 2.2), 0, 1); }
    const gap = lx < 2.2 || lx > BW - 1.2; if (gap) t *= .28; else if (lx < 4 || lx > BW - 3) t *= .82;
    o[0] = lerp(dark[0], base[0], t); o[1] = lerp(dark[1], base[1], t); o[2] = lerp(dark[2], base[2], t);
    hgt[i] = gap ? -.8 : (g - .5) * .3; ro[i] = gap ? .95 : .78 + (1 - t) * .1;
  });
  return { map: tex(c), roughnessMap: grayTex(ro, W, H), normalMap: normalTex(hgt, W, H, 1.5) };
}

// ---------- clipped hedges: a face of small leaves in light and shade, not a flat green block ----------
function genHedgeLeaves(sd) {
  const W = 256, [c, x] = cnv(W, W), rn = hdRng(sd), hgt = new Float32Array(W * W);
  x.fillStyle = '#1e3416'; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 2600; i++) {
    const px = rn() * W, py = rn() * W, r = 3 + rn() * 4, a = rn() * 6.283, l = .35 + rn() * .55;
    const g = Math.floor(70 + l * 90), rr = Math.floor(g * (.45 + rn() * .15)), bb = Math.floor(g * (.3 + rn() * .1));
    for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, W], [0, -W]]) { x.fillStyle = `rgb(${rr},${g},${bb})`; x.beginPath(); x.ellipse(px + ox, py + oy, r, r * .55, a, 0, 7); x.fill(); }
  }
  const d = x.getImageData(0, 0, W, W).data; for (let i = 0; i < W * W; i++) hgt[i] = d[i * 4 + 1] / 255;
  return { map: tex(c), normalMap: normalTex(hgt, W, W, 2.2) };
}

// ---------- painted render (the school's walls): soft mottling and speckle instead of a flat white that blew out in the sun ----------
function genRender(sd) {
  const W = 256, n1 = noiseField(W, W, 4, 6, sd), n2 = noiseField(W, W, 2, 40, sd + 5), hgt = new Float32Array(W * W);
  const c = fromFn(W, W, (x, y, i, o) => { const v = .9 + (n1[i] - .5) * .12 + (n2[i] - .5) * .07; o[0] = 255 * v; o[1] = 252 * v; o[2] = 244 * v; hgt[i] = n2[i] * .6 + n1[i] * .4; });
  const map = tex(c); map.userData.worldUV = 240;   // (box() maps it at 240 cm a tile, whatever the wall's size — c_world)
  return { map, normalMap: normalTex(hgt, W, W, .8) };
}
// ---------- the recycling bin by the kitchen cabinets: a tapered tub with a rim, the arrows on its front, the week's paper and a bottle in it ----------
function recycleBin(x0, x1, z0, z1) {
  cols.push({ t: 'b', x0, x1, y0: 0, y1: 26, z0, z1 });
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, blue = new THREE.MeshPhysicalMaterial({ color: 0x2f6fb5, roughness: .45, clearcoat: .4 });
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.userData.noSolid = true; LV.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * .9, 1, 4, 1, true), blue); body.rotation.y = Math.PI / 4; body.scale.set(w, 26, d); body.position.y = 13; body.material.side = THREE.DoubleSide; g.add(body);
  const base = new THREE.Mesh(new THREE.BoxGeometry(w * .9, .6, d * .9), blue); base.position.y = .3; g.add(base);
  const rimM = new THREE.MeshPhysicalMaterial({ color: 0x24589a, roughness: .4, clearcoat: .5 });
  for (const [sx, sz, px, pz] of [[w + 1.6, 1.6, 0, d / 2], [w + 1.6, 1.6, 0, -d / 2], [1.6, d, w / 2, 0], [1.6, d, -w / 2, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.8, sz), rimM); r.position.set(px, 26, pz); g.add(r); }
  // the three chasing arrows, white, on both faces you can see
  const [c, x] = cnv(128, 128); x.clearRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 10; x.lineCap = 'round';
  for (let k = 0; k < 3; k++) { const a0 = k * 2.094 - .3, a1 = a0 + 1.5; x.beginPath(); x.arc(64, 68, 34, a0, a1); x.stroke(); const ax = 64 + Math.cos(a1) * 34, ay = 68 + Math.sin(a1) * 34, t = a1 + Math.PI / 2; x.beginPath(); x.moveTo(ax + Math.cos(t) * 12, ay + Math.sin(t) * 12); x.lineTo(ax + Math.cos(t - 2.3) * 12, ay + Math.sin(t - 2.3) * 12); x.lineTo(ax + Math.cos(t + 2.3) * 12, ay + Math.sin(t + 2.3) * 12); x.fill(); }
  const sym = new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 });
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), sym); p1.position.set(0, 13, d / 2 * .96 + .2); p1.rotation.x = -.05; g.add(p1);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), sym); p2.position.set(w / 2 * .96 + .2, 13, 0); p2.rotation.set(0, Math.PI / 2, 0); g.add(p2);
  // what's in it: a folded newspaper, a crumpled sheet, a plastic bottle, a milk carton
  const paper = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: .95 });
  const np = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 10), paper); np.position.set(-2, 25.5, 1); np.rotation.set(.35, .2, .1); g.add(np);
  const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), paper); cr.position.set(5, 27, -3); cr.scale.set(1, .85, 1.1); g.add(cr);
  const bt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 14, 14), new THREE.MeshPhysicalMaterial({ color: 0xbfe0f0, roughness: .1, transmission: .5, thickness: 1, transparent: true, opacity: .85 })); bt.position.set(-5, 25, -3); bt.rotation.z = .5; g.add(bt);
  const ctn = new THREE.Mesh(new THREE.BoxGeometry(5, 11, 5), new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: .7 })); ctn.position.set(3, 26, 4); ctn.rotation.set(-.3, .5, .2); g.add(ctn);
  g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; q.userData.noSolid = true; } });
}
// ---------- the living-room coffee table: walnut, and a stack of books and a little plant beside what's already on it ----------
function coffeeTableTop() {
  const wal = new THREE.MeshPhysicalMaterial({ ...genWood([120, 84, 58], [64, 42, 28], 615, 1), roughness: .45, clearcoat: .4 });
  box(690, 790, 38, 42, 70, 170, wal); for (const [x, z] of [[694, 74], [786, 74], [694, 166], [786, 166]]) box(x - 2.5, x + 2.5, 0, 38, z - 2.5, z + 2.5, wal); box(694, 786, 10, 12, 74, 166, wal);
  // (already on it: her mug, the remote, a magazine — e7_living; these go round them)
  const books = new THREE.Group(); books.position.set(711, 42, 150); books.rotation.y = .25; LV.add(books);
  [[0x2a4a6a, 20, 27, 2.6], [0xc84a3a, 18, 24, 2.2], [0xe8d8b0, 16, 22, 1.8]].forEach(([col, w, d, h], k) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: col, roughness: .7 })); b.position.set(k * .8, [0, 2.6, 4.8][k] + h / 2, k * .6); b.rotation.y = (k - 1) * .12; books.add(b);
    const pg = new THREE.Mesh(new THREE.BoxGeometry(w - 1, h * .8, d - .6), new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: .9 })); pg.position.copy(b.position); pg.position.x += .5; pg.rotation.copy(b.rotation); books.add(pg); });
  const pot = new THREE.Group(); pot.position.set(770, 42, 92); LV.add(pot); const pm = new THREE.MeshStandardMaterial({ color: 0xd88a6a, roughness: .8 });
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.4, 7, 18), pm); pb.position.y = 3.5; pot.add(pb);
  const sc = new THREE.MeshStandardMaterial({ color: 0x6a9a6a, roughness: .7, flatShading: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, l = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6, 6), sc); l.position.set(Math.cos(a) * 1.6, 8.5, Math.sin(a) * 1.6); l.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); pot.add(l); }
  for (const g of [books, pot]) g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
}
