// =====================================================================
//  陳伯's house — behind his sunroom, a whole old Hong Kong-style home you can wander through
//  (before: one sheet of siding standing alone in the fog).
//    Living room (behind the sunroom door): rosewood sofa set, the TV cabinet and an old set,
//      the red altar shelf, a fish tank, a standing fan that turns, a birdcage — the bird
//      squawks when you creep past, and 陳伯 looks round to see what set it off.
//    Kitchen: mosaic splashback, two burners and a clay pot, a rice cooker, a folding round table.
//    Bedroom: flowered quilt, a camphor chest, the wardrobe, a radio by the bed.
//    Entry hall: shoe cabinet up to the letterbox slot in the front door — out onto the porch.
//  Outside: real walls, windows and a tiled gable roof, a side lawn with a clothesline and his
//  bicycle, fences round it, and the next house over so the world doesn't stop.
// =====================================================================
const CH = { fan: null, bird: null, birdT: 0, tank: null, slot: V3(2895, -8 + 44, 592), tv: null, soft: [] };   // (soft: trim that mustn't turn solid — e33_solid)
function genChTerrazzo(sd) {
  const W = 512, n = noiseField(W, W, 4, 8, sd);
  const c = fromFn(W, W, (x, y, i, o) => { const h = hashI(i * 7 + sd), v = .84 + (n[i] - .5) * .14; let r = 188 * v, g = 184 * v, b = 176 * v;
    if (h > .86) { const k = hashI(i + 11); if (k < .4) { r = 120; g = 112; b = 104; } else if (k < .7) { r = 168; g = 92; b = 70; } else { r = 236; g = 232; b = 222; } }
    o[0] = r; o[1] = g; o[2] = b; });
  const t = tex(c); t.repeat.set(1 / 48, 1 / 48); return t;
}
function genChMosaic() {   // little square tiles, a cool green, grout lines
  const W = 256; const c = fromFn(W, W, (x, y, i, o) => { const gx = x % 16, gy = y % 16, line = gx < 1.5 || gy < 1.5, h = hashI(((x >> 4) * 31 + (y >> 4)) * 13), v = .82 + h * .2;
    if (line) { o[0] = o[1] = o[2] = 214; } else { o[0] = 92 * v; o[1] = 168 * v; o[2] = 150 * v; } });
  return tex(c);
}
function genChQuilt() {   // a flowered quilt: red ground, big pink and white flowers
  const [c, x] = cnv(256, 256); x.fillStyle = '#b8323a'; x.fillRect(0, 0, 256, 256); let r = 7;
  const rn = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26; i++) { const px = rn() * 256, py = rn() * 256, s = 10 + rn() * 12, col = rn() < .5 ? '#f2a6b4' : '#f6ece0';
    x.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; x.beginPath(); x.ellipse(px + Math.cos(a) * s * .55, py + Math.sin(a) * s * .55, s * .45, s * .3, a, 0, 6.283); x.fill(); }
    x.fillStyle = '#f2c23a'; x.beginPath(); x.arc(px, py, s * .22, 0, 6.283); x.fill();
    x.strokeStyle = '#3f6a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(px + s * .6, py + s * .2); x.quadraticCurveTo(px + s, py + s * .9, px + s * .4, py + s * 1.2); x.stroke(); }
  return tex(c);
}
function genChCalendar() {   // a tear-off calendar: big red number, small lines
  const [c, x] = cnv(128, 160); x.fillStyle = '#f6f0e2'; x.fillRect(0, 0, 128, 160); x.fillStyle = '#c42a2a'; x.fillRect(0, 0, 128, 34);
  x.fillStyle = '#fff'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText('12', 64, 26);
  x.fillStyle = '#c42a2a'; x.font = 'bold 72px sans-serif'; x.fillText('4', 64, 112); x.fillStyle = '#6a5a4a'; for (let i = 0; i < 3; i++) x.fillRect(22, 124 + i * 10, 84, 3);
  return tex(c);
}
function genChTv() { const [c, x] = cnv(128, 96); const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, '#f2a06a'); g.addColorStop(.55, '#e8c890'); g.addColorStop(1, '#5a7a5a'); x.fillStyle = g; x.fillRect(0, 0, 128, 96);
  x.fillStyle = '#fff4d8'; x.beginPath(); x.arc(84, 46, 12, 0, 6.283); x.fill(); x.fillStyle = '#4a6a4a'; x.beginPath(); x.moveTo(0, 70); x.quadraticCurveTo(30, 40, 64, 66); x.quadraticCurveTo(96, 50, 128, 64); x.lineTo(128, 96); x.lineTo(0, 96); x.fill();
  x.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < 96; y += 3) x.fillRect(0, y, 128, 1); const v = x.createRadialGradient(64, 48, 30, 64, 48, 80); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = v; x.fillRect(0, 0, 128, 96); return tex(c); }

// a wall running along x (thickness z0..z1) with openings [a, b, y0, y1, glass?] in x
function chWallX(x0, x1, z0, z1, y0, y1, holes, mat, o = {}) {
  let x = x0; const hs = holes.slice().sort((p, q) => p[0] - q[0]);
  for (const [a, b, hy0, hy1, gl] of hs) {
    if (a > x) box(x, a, y0, y1, z0, z1, mat, o);
    if (hy0 > y0) box(a, b, y0, hy0, z0, z1, mat, o);
    if (hy1 < y1) box(a, b, hy1, y1, z0, z1, mat, o);
    if (gl && !o.lining) { box(a, b, hy0, hy1, (z0 + z1) / 2 - .4, (z0 + z1) / 2 + .4, CH.glass, { cast: false }); noRay(); chFrame(a, b, hy0, hy1, (z0 + z1) / 2, 'x'); }
    x = b;
  }
  if (x < x1) box(x, x1, y0, y1, z0, z1, mat, o);
}
function chWallZ(x0, x1, z0, z1, y0, y1, holes, mat, o = {}) {
  let z = z0; const hs = holes.slice().sort((p, q) => p[0] - q[0]);
  for (const [a, b, hy0, hy1, gl] of hs) {
    if (a > z) box(x0, x1, y0, y1, z, a, mat, o);
    if (hy0 > y0) box(x0, x1, y0, hy0, a, b, mat, o);
    if (hy1 < y1) box(x0, x1, hy1, y1, a, b, mat, o);
    if (gl && !o.lining) { box((x0 + x1) / 2 - .4, (x0 + x1) / 2 + .4, hy0, hy1, a, b, CH.glass, { cast: false }); noRay(); chFrame(a, b, hy0, hy1, (x0 + x1) / 2, 'z'); }
    z = b;
  }
  if (z < z1) box(x0, x1, y0, y1, z, z1, mat, o);
}
// white window frame with a cross bar (no collision)
function chFrame(a, b, y0, y1, w, ax) {
  const F = CH.trim, t = 2.2, mid = (a + b) / 2, ym = (y0 + y1) / 2;
  const bx = (p0, p1, q0, q1) => ax === 'x' ? box(p0, p1, q0, q1, w - 1.6, w + 1.6, F, { col: false, cast: false }) : box(w - 1.6, w + 1.6, q0, q1, p0, p1, F, { col: false, cast: false });
  bx(a, b, y0, y0 + t); bx(a, b, y1 - t, y1); bx(a, a + t, y0, y1); bx(b - t, b, y0, y1); bx(mid - 1, mid + 1, y0, y1); bx(a, b, ym - 1, ym + 1);
}

function buildChanHouse(X1, Z0, Z1, sidingN, fenceM, grassM) {
  const H0 = DECK, WH = 242, M = MAT;
  CH.glass = new THREE.MeshPhysicalMaterial({ color: 0xd6e8ee, roughness: .06, transparent: true, opacity: .16, depthWrite: false });
  CH.trim = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .5 });
  const plaster = new THREE.MeshStandardMaterial({ ...genPlaster(0xeee6d2, 581), roughness: .92 });
  const dado = new THREE.MeshStandardMaterial({ color: 0xa8c4b0, roughness: .7 });   // the pale green lower half of the walls
  const parquet = new THREE.MeshStandardMaterial({ ...genWood([150, 96, 58], [92, 56, 34], 582, 10), roughness: .45 });
  const terrazzo = new THREE.MeshStandardMaterial({ map: genChTerrazzo(583), color: 0xe4ded2, roughness: .6 });
  const rose = new THREE.MeshStandardMaterial({ ...genWood([96, 42, 30], [52, 20, 16], 584), roughness: .38 });   // rosewood
  const ceil = new THREE.MeshBasicMaterial({ color: 0xcdc6b8 });   // (unlit: the sky light's green ground colour turned lit ceilings olive)
  const shingle = soffitize(new THREE.MeshStandardMaterial({ ...genShingles(587), color: 0x9a6a58, roughness: .9 }));   // (real shingles, courses running along the ridge)
  const red = new THREE.MeshStandardMaterial({ color: 0xb02a24, roughness: .45 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: .7 });
  const XW0 = 2752, XW1 = 2768, XE0 = 3216, XE1 = 3232, ZN0 = -300, ZN1 = -284, ZS0 = 584, ZS1 = 600, XA0 = 2992, XA1 = 3000;
  // ---- ground round it: the side lawn, fences, the next house over ----
  box(X1, 3500, GY - 10, GY, Z0, Z1 + 20, grassM, { uv: 90, cast: false });
  box(3500, 4300, GY - 10, GY, Z0 - 200, Z1 + 20, grassM, { uv: 90, cast: false, col: false });
  box(X1, 3500, GY, GY + 170, Z0 - 6, Z0, fenceM, { uv: 140 }); box(3500, 3506, GY, GY + 170, Z0, Z1 + 6, fenceM, { uv: 140 });
  box(X1, 2876, GY, GY + 170, Z1, Z1 + 6, fenceM, { uv: 140 }); box(2914, 3500, GY, GY + 170, Z1, Z1 + 6, fenceM, { uv: 140 });
  box(2876, 2914, GY + 12, GY + 170, Z1, Z1 + 6, fenceM, { uv: 140 });   // (a gap under the boards by the front path: out to the street)
  for (let x = X1; x < 3500; x += 120) { box(x, x + 6, GY, GY + 176, Z0 - 8, Z0 - 2, fenceM, { col: false, uv: 140 }); box(x, x + 6, GY, GY + 176, Z1 + 2, Z1 + 8, fenceM, { col: false, uv: 140 }); }
  // the next house over (just its face, beyond the fence)
  { const sid2 = new THREE.MeshStandardMaterial({ ...genSiding(0xd8c8a8, 586), roughness: .85 });
    box(3600, 3620, GY, 300, -380, 560, sid2, { col: false, uv: 120 }); for (const z of [-260, -40, 200, 420]) { box(3598, 3600, 90, 210, z - 50, z + 50, new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: .1, metalness: .3 }), { col: false }); box(3597, 3600, 84, 90, z - 56, z + 56, CH.trim, { col: false }); }
    for (const s of [-1, 1]) { const gg = new THREE.BoxGeometry(190, 10, 980); boxUVWood(gg, 190, 10, 980, 230, 230, 1.2); const rf = mesh(gg, shingle, 3700 + s * 84, 342, 90, { cast: false }); rf.rotation.z = -s * .45; } }   // (shingles at their own size, not one tile stretched along the roof)
  // ---- the house shell: walls with their windows and doors, siding outside ----
  const D0 = H0 + 192;   // (door heads)
  chWallZ(XW0, XW1, ZN0, ZS1, H0, 250, [[-230, -130, H0 + 92, H0 + 200, true], [28, 92, H0, D0], [420, 520, H0 + 92, H0 + 200, true]], sidingN, { uv: 120 });
  chWallZ(XE0, XE1, ZN0, ZS1, H0, 250, [[-170, -70, H0 + 92, H0 + 200, true], [300, 420, H0 + 92, H0 + 200, true]], sidingN, { uv: 120 });
  chWallX(XW1, XE0, ZN0, ZN1, H0, 250, [[2830, 2930, H0 + 92, H0 + 200, true], [3080, 3170, H0 + 110, H0 + 200, true]], sidingN, { uv: 120 });
  chWallX(XW1, XE0, ZS0, ZS1, H0, 250, [[2860, 2930, H0, D0], [3080, 3160, H0 + 92, H0 + 200, true]], sidingN, { uv: 120 });
  // foundation band and the floors: parquet (living, bedroom), terrazzo (kitchen, hall)
  box(XW0 - 2, XE1 + 2, GY, H0, ZN0 - 2, ZS1 + 2, new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: .95 }), { uv: 60 });
  box(XW1, XA0, H0 - .2, H0 + .05, ZN1, 330, parquet, { uv: 60, col: false, cast: false }); box(XA1, XE0, H0 - .2, H0 + .05, 158, ZS0, parquet, { uv: 60, col: false, cast: false });
  box(XA1, XE0, H0 - .2, H0 + .05, ZN1, 150, terrazzo, { col: false, cast: false }); box(XW1, XA0, H0 - .2, H0 + .05, 338, ZS0, terrazzo, { col: false, cast: false });
  // inside: plaster above a pale green dado on every inner face
  const lin = (side, a0, a1, w, holes) => { const t = .8; for (const [y0, y1, m] of [[H0, H0 + 88, dado], [H0 + 88, WH, plaster]]) {
    const hs = holes.map(h => [h[0], h[1], Math.max(h[2], y0), Math.min(h[3], y1)]).filter(h => h[3] > h[2]).map(h => h[2] <= y0 && h[3] >= y1 ? [h[0], h[1], y0, y1] : h);
    if (side === 'z') chWallZ(w - t, w + t, a0, a1, y0, y1, hs, m, { col: false, cast: false, lining: true }); else chWallX(a0, a1, w - t, w + t, y0, y1, hs, m, { col: false, cast: false, lining: true }); }
    box(side === 'z' ? w - 1.6 : a0, side === 'z' ? w + 1.6 : a1, H0 + 87, H0 + 90, side === 'z' ? a0 : w - 1.6, side === 'z' ? a1 : w + 1.6, rose, { col: false, cast: false }); };   // (a dado rail)
  lin('z', ZN1, ZS0, XW1 + .9, [[-230, -130, H0 + 92, H0 + 200], [28, 92, H0, D0], [420, 520, H0 + 92, H0 + 200]]);
  lin('z', ZN1, ZS0, XE0 - .9, [[-170, -70, H0 + 92, H0 + 200], [300, 420, H0 + 92, H0 + 200]]);
  lin('x', XW1, XE0, ZN1 + .9, [[2830, 2930, H0 + 92, H0 + 200], [3080, 3170, H0 + 110, H0 + 200]]);
  lin('x', XW1, XE0, ZS0 - .9, [[2860, 2930, H0, D0], [3080, 3160, H0 + 92, H0 + 200]]);
  // inner walls: A splits west from east; B the living room from the hall; C the kitchen from the bedroom
  const inner = (ax, a0, a1, w0, w1, holes) => { for (const [y0, y1, m] of [[H0, H0 + 88, dado], [H0 + 88, WH, plaster]]) { const hs = holes.map(h => [h[0], h[1], Math.max(h[2], y0), Math.min(h[3], y1)]).filter(h => h[3] > h[2]);
    if (ax === 'z') chWallZ(w0, w1, a0, a1, y0, y1, hs, m); else chWallX(a0, a1, w0, w1, y0, y1, hs, m); } };
  inner('z', ZN1, ZS0, XA0, XA1, [[-40, 30, H0, D0], [440, 500, H0, D0]]);
  inner('x', XW1, XA0, 330, 338, [[2850, 2920, H0, D0]]);
  inner('x', XA1, XE0, 150, 158, [[3070, 3130, H0, D0]]);
  // door frames (rosewood) round the openings
  for (const [ax, a, b, w] of [['z', 28, 92, XW1], ['z', -40, 30, XA0 + 4], ['z', 440, 500, XA0 + 4], ['x', 2850, 2920, 334], ['x', 3070, 3130, 154], ['x', 2860, 2930, ZS0]]) {
    const f = (p0, p1, q0, q1) => ax === 'z' ? box(w - 3, w + 3, q0, q1, p0, p1, rose, { col: false, cast: false }) : box(p0, p1, q0, q1, w - 3, w + 3, rose, { col: false, cast: false });
    f(a - 3, a, H0, D0 + 3); f(b, b + 3, H0, D0 + 3); f(a - 3, b + 3, D0, D0 + 3); }
  // the sunroom door stands ajar
  { const g = new THREE.Group(); g.position.set(XW1 + 1, H0, 28); g.rotation.y = 1.1; LV.add(g); mesh(new THREE.BoxGeometry(3, 190, 62), rose, 1.5, 95, 31, { parent: g }); mesh(new THREE.SphereGeometry(2.2, 12, 8), M.brass || CH.trim, 4.5, 92, 56, { parent: g }); }
  // the front door, shut — a letterbox slot (big enough for you) and a step up to it inside
  { box(2860, 2930, H0, H0 + 40, ZS0 + 6, ZS0 + 10, rose); box(2860, 2930, H0 + 50, D0, ZS0 + 6, ZS0 + 10, rose); box(2860, 2884, H0 + 40, H0 + 50, ZS0 + 6, ZS0 + 10, rose); box(2906, 2930, H0 + 40, H0 + 50, ZS0 + 6, ZS0 + 10, rose);
    CH.soft.push(box(2883, 2907, H0 + 39, H0 + 40.5, ZS0 + 5, ZS0 + 11, M.brass || CH.trim, { col: false }), box(2883, 2907, H0 + 49.5, H0 + 51, ZS0 + 5, ZS0 + 11, M.brass || CH.trim, { col: false }));   // (the letterbox's brass lips: not solid, or the slot closes up)
    mesh(new THREE.SphereGeometry(2.4, 12, 8), M.brass || CH.trim, 2920, H0 + 95, ZS0 + 12); }
  // ceiling, and the roof: a tiled gable over the whole house, with gable ends and a chimney
  box(XW1, XE0, WH, WH + 4, ZN1, ZS0, ceil, { cast: false });
  { const mx = (XW0 + XE1) / 2, half = (XE1 - XW0) / 2 + 22, rise = 120, len = Math.hypot(half, rise), a = Math.atan2(rise, half);
    for (const s of [-1, 1]) { const gg = new THREE.BoxGeometry(len, 8, ZS1 - ZN0 + 44); boxUVWood(gg, len, 8, ZS1 - ZN0 + 44, 230, 230, 1.2); const r = mesh(gg, shingle, mx + s * half / 2, 250 + rise / 2 - 6, (ZN0 + ZS1) / 2); r.rotation.z = -s * a; }
    for (const z of [ZN0 + 8, ZS1 - 8]) { const sh = new THREE.Shape(); sh.moveTo(-(XE1 - XW0) / 2, 0); sh.lineTo((XE1 - XW0) / 2, 0); sh.lineTo(0, rise - 4); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false }); mesh(g, sidingN, mx, 250, z - 8); }
    box(3120, 3150, 300, 420, 380, 410, new THREE.MeshStandardMaterial({ color: 0x8a4a3a, roughness: .9 }), { col: false }); box(3116, 3154, 420, 426, 376, 414, M.dsteel || ceil, { col: false }); }
  // porch: a step, a mat, a pot, a lamp by the door
  box(2846, 2944, GY, H0, ZS1, ZS1 + 26, new THREE.MeshStandardMaterial({ color: 0xa8a29a, roughness: .9 }));
  box(2872, 2918, H0, H0 + .5, ZS1 + 2, ZS1 + 20, new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 1 }), { col: false, cast: false });
  cyl(2830, ZS1 + 14, 12, GY, GY + 26, new THREE.MeshStandardMaterial({ color: 0xb8643a, roughness: .9 }), { seg: 20, rt: 15 });
  { const lM = furMat({ color: 0x3a6a2e, len: 4, den: .4, droop: -.1, clump: .8, rimK: .12, root: .4 }); const f = furMesh(new THREE.SphereGeometry(16, 16, 12), lM); f.position.set(2830, GY + 40, ZS1 + 14); LV.add(f); }
  box(2950, 2958, H0 + 150, H0 + 170, ZS1, ZS1 + 6, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .5 }), { col: false });
  // path from the porch to the gap in the fence
  for (let i = 0; i < 3; i++) box(2880, 2910, GY, GY + .6, ZS1 + 28 + i * 8 + 2, ZS1 + 28 + i * 8 + 7, new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: .95 }), { col: false, cast: false });
  // ================= living room (x 2768–2992, z –284–330) =================
  // rosewood sofa set round a coffee table, facing the TV on the north wall
  const cush = new THREE.MeshPhysicalMaterial({ color: 0xc8a24a, roughness: .8, sheen: .5 });
  const sofa = (x0, x1, z0, z1, back) => { box(x0, x1, H0, H0 + 36, z0, z1, rose); box(x0 + 2, x1 - 2, H0 + 36, H0 + 41, z0 + 2, z1 - 2, cush, { uv: 0 });
    if (back === 's') box(x0, x1, H0 + 36, H0 + 88, z1 - 6, z1, rose); if (back === 'w') box(x0, x0 + 6, H0 + 36, H0 + 88, z0, z1, rose); if (back === 'e') box(x1 - 6, x1, H0 + 36, H0 + 88, z0, z1, rose);
    for (const [x, z] of [[x0 + 3, z0 + 3], [x1 - 3, z0 + 3], [x0 + 3, z1 - 3], [x1 - 3, z1 - 3]]) cyl(x, z, 2.4, H0 + 41, H0 + 60, rose, { col: false, seg: 8 }); };
  // (gathered round the TV in the north half; the sunroom door opens onto the clear south half)
  sofa(2810, 2950, -44, 8, 's');   // the long one
  sofa(2780, 2828, -200, -120, 'w'); sofa(2940, 2988, -200, -120, 'e');
  box(2840, 2920, H0, H0 + 34, -160, -110, rose); box(2842, 2918, H0 + 34, H0 + 36, -158, -112, new THREE.MeshPhysicalMaterial({ color: 0xe8e4dc, roughness: .15, clearcoat: .8 }));   // marble-topped coffee table
  // tea set on it: a teapot, three cups, the paper
  { const por = new THREE.MeshPhysicalMaterial({ color: 0xf4f0e6, roughness: .2, clearcoat: .8 }), blue = new THREE.MeshStandardMaterial({ color: 0x2e4a8a, roughness: .3 });
    mesh(new THREE.SphereGeometry(6, 18, 12), por, 2866, H0 + 41, -138); mesh(new THREE.CylinderGeometry(1, 1.6, 7, 8), por, 2873, H0 + 42, -138).rotation.z = -1; mesh(new THREE.TorusGeometry(3.4, .7, 6, 14), blue, 2859, H0 + 42, -138).rotation.y = 1.57;
    for (const [x, z] of [[2884, -144], [2892, -132], [2878, -126]]) cyl(x, z, 2.6, H0 + 36, H0 + 40, por, { col: false, seg: 14, rt: 3 });
    box(2896, 2914, H0 + 36, H0 + 36.6, -154, -140, new THREE.MeshStandardMaterial({ map: genNews(), roughness: .95 }), { col: false, cast: false });
    cols.push({ t: 'b', x0: 2860, x1: 2872, y0: H0 + 36, y1: H0 + 47, z0: -144, z1: -132 }); }
  // the TV cabinet and an old set; the screen flickers
  box(2830, 2950, H0, H0 + 46, ZN1 + 2, ZN1 + 40, rose); for (const x of [2858, 2890, 2922]) box(x - 1, x + 1, H0 + 6, H0 + 42, ZN1 + 40, ZN1 + 41, CH.trim, { col: false, cast: false });
  box(2856, 2924, H0 + 46, H0 + 104, ZN1 + 6, ZN1 + 54, new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: .5 }));
  CH.tv = mesh(new THREE.PlaneGeometry(56, 44), new THREE.MeshBasicMaterial({ map: genChTv(), color: 0xcfd8dc }), 2888, H0 + 76, ZN1 + 54.2, { cast: false });
  box(2900, 2916, H0 + 104, H0 + 106, ZN1 + 20, ZN1 + 36, M.dsteel || rose, { col: false }); for (const s of [-1, 1]) { const ant = mesh(new THREE.CylinderGeometry(.5, .5, 40, 6), M.steel || rose, 2908 + s * 6, H0 + 124, ZN1 + 28, { cast: false }); ant.rotation.z = s * .5; }
  // the altar shelf high on the west wall: red, two little lamps that glow
  { box(XW1 + 1, XW1 + 22, H0 + 150, H0 + 154, 160, 230, red); box(XW1 + 1, XW1 + 4, H0 + 154, H0 + 196, 160, 230, red);
    box(XW1 + 2, XW1 + 5, H0 + 160, H0 + 190, 176, 214, new THREE.MeshStandardMaterial({ color: 0xf2c23a, roughness: .4, metalness: .4 }), { col: false });
    const glowM = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff3a2a, emissiveIntensity: 2.4 });
    for (const z of [170, 220]) { cyl(XW1 + 14, z, 2.4, H0 + 154, H0 + 162, red, { col: false, seg: 10 }); mesh(new THREE.SphereGeometry(2.4, 10, 8), glowM, XW1 + 14, H0 + 164, z, { cast: false }); }
    cyl(XW1 + 13, 195, 4, H0 + 154, H0 + 160, new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: .7 }), { col: false, seg: 14 }); }
  // the fish tank on its stand, glowing blue, two goldfish going round
  { box(2780, 2830, H0, H0 + 60, 230, 300, rose); const tank = mesh(new THREE.BoxGeometry(46, 32, 66), new THREE.MeshPhysicalMaterial({ color: 0x9ad8ee, roughness: .05, transparent: true, opacity: .32, depthWrite: false, emissive: 0x2a6a8a, emissiveIntensity: .5 }), 2805, H0 + 76, 265, { cast: false });
    cols.push({ t: 'b', x0: 2782, x1: 2828, y0: H0 + 60, y1: H0 + 92, z0: 232, z1: 298 }); box(2782, 2828, H0 + 60, H0 + 62, 232, 298, new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 1 }), { col: false, cast: false });
    const fishM = new THREE.MeshStandardMaterial({ color: 0xff7a2a, roughness: .4, emissive: 0x3a1000 }); const fish = [];
    for (let i = 0; i < 2; i++) { const f = mesh(new THREE.SphereGeometry(2.4, 10, 8), fishM, 2805, H0 + 72 + i * 6, 265, { cast: false }); f.scale.set(.6, .8, 1.4); const tl = mesh(new THREE.ConeGeometry(1.6, 3, 6), fishM, 0, 0, -3.6, { parent: f, cast: false }); tl.rotation.x = -1.57; fish.push(f); }
    CH.tank = { fish, t: 0 }; }
  // the standing fan (it turns)
  { cyl(2960, 290, 12, H0, H0 + 3, M.dsteel || rose, { seg: 20 }); cyl(2960, 290, 1.6, H0 + 3, H0 + 110, M.steel || rose, { seg: 8 });
    const head = new THREE.Group(); head.position.set(2960, H0 + 116, 290); head.rotation.y = 2.4; LV.add(head);
    mesh(new THREE.CylinderGeometry(4, 5, 10, 12), new THREE.MeshStandardMaterial({ color: 0x5aa0b0, roughness: .4 }), 0, 0, -5, { parent: head }).rotation.x = 1.57;
    const cage = mesh(new THREE.TorusGeometry(17, .5, 6, 32), M.steel || CH.trim, 0, 0, 2, { parent: head, cast: false });
    const blades = new THREE.Group(); blades.position.set(0, 0, 1); head.add(blades); const bM = new THREE.MeshStandardMaterial({ color: 0x8ad0dc, roughness: .3, transparent: true, opacity: .85 });
    for (let i = 0; i < 3; i++) { const b = mesh(new THREE.BoxGeometry(5, 14, .6), bM, 0, 7, 0, { parent: blades, cast: false }); const p = new THREE.Group(); p.rotation.z = i * 2.094; blades.add(p); p.add(b); }
    CH.fan = { blades, head, t: 0 }; cols.push({ t: 'c', x: 2960, z: 290, r: 3, y0: H0, y1: H0 + 110 }); }
  // the birdcage on a hook-stand by the window — the bird squawks when someone creeps past
  { const bx = 2784, bz = -262, by = H0 + 120; cyl(bx, bz, 1.4, H0, by + 52, rose, { seg: 8 }); box(bx - 14, bx + 14, H0, H0 + 3, bz - 14, bz + 14, rose);
    const cg = new THREE.Group(); cg.position.set(bx + 16, by, bz); LV.add(cg); const bam = new THREE.MeshStandardMaterial({ color: 0xc8a060, roughness: .7 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const bar = mesh(new THREE.CylinderGeometry(.35, .35, 30, 4), bam, Math.cos(a) * 11, 0, Math.sin(a) * 11, { parent: cg, cast: false }); }
    mesh(new THREE.CylinderGeometry(12, 12, 1.6, 20), bam, 0, -15, 0, { parent: cg }); mesh(new THREE.SphereGeometry(11.5, 16, 8, 0, 6.283, 0, 1.2), bam, 0, 15, 0, { parent: cg, cast: false }).scale.y = .6;
    box(bx + 2, bx + 30, by + 51, by + 53, bz - 1, bz + 1, rose, { col: false });
    const bird = new THREE.Group(); bird.position.set(0, -6, 0); cg.add(bird); const fM = new THREE.MeshStandardMaterial({ color: 0x6ac04a, roughness: .5 }), yM = new THREE.MeshStandardMaterial({ color: 0xf2d23a, roughness: .5 });
    mesh(new THREE.SphereGeometry(3.2, 12, 10), fM, 0, 0, 0, { parent: bird }).scale.set(.9, 1.1, 1.2); mesh(new THREE.SphereGeometry(2.3, 12, 10), yM, 0, 3.6, 1.2, { parent: bird }); mesh(new THREE.ConeGeometry(.7, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0xe88a2a }), 0, 3.4, 3.6, { parent: bird }).rotation.x = 1.57;
    box(-6, 6, -3.4, -3, -.4, .4, rose, { parent: cg, col: false, cast: false });
    CH.bird = { g: bird, p: V3(bx + 16, by, bz), hop: 0 };
    cols.push({ t: 'c', x: bx + 16, z: bz, r: 12, y0: by - 16, y1: by + 22 }); }
  // wall clock, a calendar, two family photos, a rug, the ceiling lamp
  { cyl(2890, ZN1 + 2, 14, H0 + 170, H0 + 172, CH.trim, { col: false, seg: 24 }).rotation.x = 1.57;
    const hand = new THREE.MeshStandardMaterial({ color: 0x1a1a1a }); box(2889.5, 2890.5, H0 + 171, H0 + 181, ZN1 + 3.2, ZN1 + 4, hand, { col: false, cast: false }); box(2890, 2897, H0 + 170.5, H0 + 171.5, ZN1 + 3.2, ZN1 + 4, hand, { col: false, cast: false });
    const cal = mesh(new THREE.PlaneGeometry(20, 25), new THREE.MeshStandardMaterial({ map: genChCalendar(), roughness: .9 }), XA0 - 1, H0 + 140, -150, { cast: false }); cal.rotation.y = -Math.PI / 2;
    const ph = M.photo || CH.trim; for (const [z, w, h] of [[220, 26, 20], [262, 18, 24]]) { box(XA0 - 2, XA0, H0 + 130, H0 + 130 + h, z - w / 2, z + w / 2, rose, { col: false }); const p = mesh(new THREE.PlaneGeometry(w - 4, h - 4), ph, XA0 - 2.2, H0 + 130 + h / 2, z, { cast: false }); p.rotation.y = -Math.PI / 2; }
    const rg = new THREE.PlaneGeometry(130, 110); rg.rotateX(-Math.PI / 2); const rug = furMesh(rg, furMat({ color: 0x8a2a2a, len: .5, den: 2.6, droop: .1, clump: .45, rimK: .03, root: .6 })); rug.position.set(2880, H0 + .3, -130); LV.add(rug);
    cyl(2880, -110, 18, WH - 18, WH - 4, new THREE.MeshStandardMaterial({ color: 0xf6eedc, emissive: 0xffd9a0, emissiveIntensity: .9, roughness: .8 }), { col: false, seg: 24, rt: 10 });
    pointL(0xffd8a8, 9000, 2880, WH - 30, -40); }
  // ================= kitchen (x 3000–3216, z –284–150) =================
  { const mosaic = new THREE.MeshStandardMaterial({ map: genChMosaic(), roughness: .3 }); mosaic.map.repeat.set(1 / 30, 1 / 30);
    box(XA1 + 1, XE0, H0 + 70, H0 + 150, ZN1 + .5, ZN1 + 1.5, mosaic, { col: false, cast: false });   // splashback along the north wall
    // counter run: cupboards, a worktop, the sink under the window, two burners and a clay pot
    box(3010, XE0, H0, H0 + 66, ZN1, ZN1 + 46, new THREE.MeshStandardMaterial({ color: 0x9ab8a8, roughness: .55 }));
    box(3008, XE0, H0 + 66, H0 + 70, ZN1, ZN1 + 48, new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: .3 }));
    for (const x of [3040, 3080, 3120, 3160, 3200]) box(x - .6, x + .6, H0 + 4, H0 + 62, ZN1 + 46, ZN1 + 47, CH.trim, { col: false, cast: false });
    box(3100, 3150, H0 + 58, H0 + 70, ZN1 + 6, ZN1 + 40, M.steel || CH.trim, { col: false }); box(3102, 3148, H0 + 58, H0 + 59, ZN1 + 8, ZN1 + 38, new THREE.MeshStandardMaterial({ color: 0x444a50, roughness: .3 }), { col: false });
    cols.push({ t: 'b', x0: 3008, x1: 3100, y0: H0, y1: H0 + 70, z0: ZN1, z1: ZN1 + 48 }, { t: 'b', x0: 3150, x1: XE0, y0: H0, y1: H0 + 70, z0: ZN1, z1: ZN1 + 48 }, { t: 'b', x0: 3100, x1: 3150, y0: H0, y1: H0 + 58, z0: ZN1, z1: ZN1 + 48 });
    tubeM([[3125, H0 + 70, ZN1 + 4], [3125, H0 + 90, ZN1 + 4], [3125, H0 + 92, ZN1 + 14]], .9, M.steel || CH.trim, 12);
    box(3030, 3080, H0 + 70, H0 + 76, ZN1 + 6, ZN1 + 40, new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .4 }));
    for (const x of [3043, 3067]) cyl(x, ZN1 + 22, 7, H0 + 76, H0 + 77, new THREE.MeshStandardMaterial({ color: 0x111, roughness: .5 }), { col: false, seg: 18 });
    const clay = new THREE.MeshStandardMaterial({ color: 0x6a3a2a, roughness: .8 }); mesh(new THREE.SphereGeometry(9, 18, 12), clay, 3043, H0 + 84, ZN1 + 22).scale.y = .85; mesh(new THREE.CylinderGeometry(5, 7, 2, 14), clay, 3043, H0 + 92, ZN1 + 22);
    cols.push({ t: 'c', x: 3043, z: ZN1 + 22, r: 9, y0: H0 + 76, y1: H0 + 93 });
    mesh(new THREE.CylinderGeometry(7, 7, 14, 18), new THREE.MeshPhysicalMaterial({ color: 0xc8d0d4, roughness: .3, metalness: .7 }), 3067, H0 + 84, ZN1 + 22); cols.push({ t: 'c', x: 3067, z: ZN1 + 22, r: 7, y0: H0 + 77, y1: H0 + 91 });
    // rice cooker and a red thermos on the worktop
    cyl(3185, ZN1 + 22, 10, H0 + 70, H0 + 88, new THREE.MeshPhysicalMaterial({ color: 0xf2f0ea, roughness: .25, clearcoat: .6 }), { seg: 22 }); mesh(new THREE.SphereGeometry(10, 20, 8, 0, 6.283, 0, 1.2), new THREE.MeshPhysicalMaterial({ color: 0xe8e4da, roughness: .3 }), 3185, H0 + 86, ZN1 + 22).scale.y = .4;
    cyl(3208, ZN1 + 22, 4.6, H0 + 70, H0 + 100, red, { seg: 16 }); cyl(3208, ZN1 + 22, 3, H0 + 100, H0 + 105, new THREE.MeshStandardMaterial({ color: 0x2a2a2a }), { seg: 12 });
    // fridge in the corner by the bedroom wall, with magnets
    box(3160, XE0, H0, H0 + 150, 96, 150, new THREE.MeshPhysicalMaterial({ color: 0xe8ece6, roughness: .3, clearcoat: .4 })); box(3158.6, 3160, H0 + 60, H0 + 120, 100, 104, M.steel || CH.trim, { col: false });
    for (const [y, z, c] of [[H0 + 110, 120, 0xe84a3a], [H0 + 96, 132, 0x3a8ae8], [H0 + 128, 140, 0xf2c23a]]) box(3158.4, 3159.6, y, y + 5, z, z + 5, new THREE.MeshStandardMaterial({ color: c }), { col: false, cast: false });
    // the folding round table and four stools; bowls and chopsticks
    cyl(3080, 40, 46, H0 + 66, H0 + 69, new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: .5 }), { seg: 36 }); cyl(3080, 40, 3, H0, H0 + 66, M.dsteel || rose, { seg: 10 });
    box(3060, 3100, H0, H0 + 1.4, 38, 42, M.dsteel || rose, { col: false }); box(3078, 3082, H0, H0 + 1.4, 20, 60, M.dsteel || rose, { col: false });
    const stM = new THREE.MeshStandardMaterial({ color: 0xc83a3a, roughness: .4 });
    for (const [x, z] of [[3030, 40], [3130, 40], [3080, -10], [3080, 90]]) { cyl(x, z, 10, H0 + 40, H0 + 44, stM, { seg: 20 }); for (const a of [.6, 2.2, 3.8, 5.4]) cyl(x + Math.cos(a) * 7, z + Math.sin(a) * 7, .8, H0, H0 + 40, M.dsteel || rose, { col: false, seg: 6 }); cols.push({ t: 'c', x, z, r: 8, y0: H0, y1: H0 + 40 }); }
    const bowlM = new THREE.MeshPhysicalMaterial({ color: 0xf2f0ea, roughness: .2, clearcoat: .7 });
    for (const [x, z] of [[3062, 30], [3098, 52], [3076, 70]]) { mesh(new THREE.SphereGeometry(5, 16, 8, 0, 6.283, 1.6, 1.4), bowlM, x, H0 + 74, z).rotation.x = Math.PI; box(x + 6, x + 7, H0 + 69.4, H0 + 70.2, z - 6, z + 6, rose, { col: false, cast: false }); }
    // fruit: a bowl of oranges
    cyl(3086, 18, 9, H0 + 69, H0 + 73, new THREE.MeshStandardMaterial({ color: 0x5a8ac8, roughness: .4 }), { col: false, seg: 18, rt: 11 }); const orM = new THREE.MeshStandardMaterial({ color: 0xf28a2a, roughness: .55 });
    for (const [dx, dz, dy] of [[-3, -2, 0], [3, -1, 0], [0, 3, 0], [0, 0, 4]]) mesh(new THREE.SphereGeometry(3.4, 12, 10), orM, 3086 + dx, H0 + 76 + dy, 18 + dz);
    // a fluorescent tube on the ceiling (cool kitchen light)
    box(3060, 3140, WH - 4, WH - 1, -60, -54, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8f4ff, emissiveIntensity: 2.2 }), { col: false, cast: false });
    pointL(0xe8f2ff, 7000, 3100, WH - 30, -60); }
  // ================= bedroom (x 3000–3216, z 158–584) =================
  { const quilt = new THREE.MeshPhysicalMaterial({ map: genChQuilt(), roughness: .85, sheen: .6 }); quilt.map.repeat.set(1, 1);
    box(3060, 3216, H0, H0 + 30, 380, 580, rose); box(3062, XE0 - 2, H0 + 30, H0 + 42, 382, 578, cream);   // the bed and its mattress
    box(3064, XE0 - 4, H0 + 42, H0 + 47, 400, 576, quilt, { uv: 0 }); box(3200, XE0, H0 + 30, H0 + 96, 380, 580, rose);   // quilt; headboard against the east wall
    for (const z of [430, 530]) { const p = mesh(new THREE.BoxGeometry(18, 7, 34), new THREE.MeshPhysicalMaterial({ color: 0xf6f0e4, roughness: .8, sheen: .5 }), 3186, H0 + 50, z); p.rotation.z = .12; }
    // the camphor chest at the foot of the bed, a radio on the bedside cabinet
    box(3010, 3056, H0, H0 + 34, 420, 540, new THREE.MeshStandardMaterial({ ...genWood([160, 112, 70], [104, 70, 44], 587), roughness: .5 })); box(3009, 3057, H0 + 34, H0 + 36, 419, 541, rose);
    box(3170, 3214, H0, H0 + 48, 330, 376, rose); box(3176, 3208, H0 + 48, H0 + 64, 340, 366, new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: .5 }));
    cyl(3192, 341, 5, H0 + 52, H0 + 60, new THREE.MeshStandardMaterial({ color: 0xc8a878, roughness: .6 }), { col: false, seg: 14 }).rotation.x = 1.57;
    box(3180, 3181, H0 + 64, H0+ 86, 362, 363, M.steel || CH.trim, { col: false, cast: false });
    // the wardrobe on the bedroom side of the inner wall, slippers under the bed
    box(XA1 + 1, 3054, H0, H0 + 200, 190, 330, rose); box(3053.6, 3055, H0 + 90, H0 + 110, 258, 262, M.brass || CH.trim, { col: false, cast: false }); box(3053.6, 3055, H0 + 4, H0 + 196, 259.5, 260.5, new THREE.MeshStandardMaterial({ color: 0x2a1410 }), { col: false, cast: false });
    for (const [x, z] of [[3074, 370], [3090, 368]]) { const s = mesh(new THREE.BoxGeometry(9, 2, 5), new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: .7 }), x, H0 + 1, z); s.rotation.y = .2; }
    // a lamp on the chest of drawers by the window
    box(3110, 3160, H0, H0 + 70, ZS0 - 30, ZS0 - 2, rose); cyl(3135, ZS0 - 16, 3, H0 + 70, H0 + 90, rose, { col: false, seg: 10 });
    mesh(new THREE.CylinderGeometry(7, 11, 12, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2e6cc, emissive: 0xffb36a, emissiveIntensity: .9, roughness: .9, side: THREE.DoubleSide }), 3135, H0 + 96, ZS0 - 16, { cast: false }); }
  // ================= entry hall (x 2768–2992, z 338–584) =================
  { // the shoe cabinet — climb it, then the umbrella stand, to the letterbox in the front door
    box(2818, 2878, H0, H0 + 32, ZS0 - 30, ZS0 - 2, rose); box(2820, 2876, H0 + 32, H0 + 34, ZS0 - 28, ZS0 - 4, new THREE.MeshStandardMaterial({ color: 0xd8c8a8 }));
    for (const [x, c] of [[2830, 0x3a3a3a], [2846, 0x8a5a3a], [2862, 0xe8e0d0]]) { const s = mesh(new THREE.BoxGeometry(10, 4, 22), new THREE.MeshStandardMaterial({ color: c, roughness: .6 }), x, H0 + 36, ZS0 - 16); s.rotation.y = .1; }
    box(2880, 2910, H0, H0 + 40, ZS0 - 22, ZS0 + 6, new THREE.MeshStandardMaterial({ color: 0x4a6a8a, roughness: .5 }));   // the umbrella stand, right up against the door: a step to the slot
    cyl(2886, ZS0 - 12, .8, H0 + 40, H0 + 66, new THREE.MeshStandardMaterial({ color: 0x1a1a1a }), { col: false, seg: 6 });
    // coat hooks, a mirror, a little stool
    box(XW1 + 1, XW1 + 3, H0 + 150, H0 + 154, 380, 470, rose, { col: false }); for (const z of [395, 425, 455]) box(XW1 + 2, XW1 + 8, H0 + 146, H0 + 150, z - 1, z + 1, M.brass || CH.trim, { col: false, cast: false });
    { const c = mesh(new THREE.BoxGeometry(18, 46, 2), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: .7 }), XW1 + 10, H0 + 136, 410); c.rotation.set(0, 1.4, .08); }
    box(XA0 - 40, XA0 - 2, H0 + 100, H0 + 160, 360, 362, new THREE.MeshPhysicalMaterial({ color: 0xdfe8ec, roughness: .02, metalness: .9 }), { col: false });
    cyl(2950, 420, 12, H0 + 30, H0 + 33, rose, { seg: 18 }); for (const a of [.8, 2.4, 3.9, 5.5]) cyl(2950 + Math.cos(a) * 9, 420 + Math.sin(a) * 9, 1, H0, H0 + 30, rose, { col: false, seg: 6 }); cols.push({ t: 'c', x: 2950, z: 420, r: 10, y0: H0, y1: H0 + 33 });
    cyl(2880, 460, 10, WH - 10, WH - 4, new THREE.MeshStandardMaterial({ color: 0xf6eedc, emissive: 0xffd9a0, emissiveIntensity: .6 }), { col: false, seg: 18 }); }
  // ================= the side lawn: a clothesline, his bicycle, a planter =================
  { cyl(3300, -200, 2, GY, GY + 170, M.dsteel || rose, { seg: 8 }); cyl(3300, 300, 2, GY, GY + 170, M.dsteel || rose, { seg: 8 });
    tubeM([[3300, GY + 168, -200], [3300, GY + 160, 50], [3300, GY + 168, 300]], .4, new THREE.MeshStandardMaterial({ color: 0xe8e4d8 }), 20);
    for (const [z, c, w, h] of [[-120, 0xf2f0ea, 40, 50], [-60, 0x6a8ac8, 34, 44], [10, 0xe8c84a, 30, 30], [80, 0xc85a4a, 44, 56], [160, 0xf2f0ea, 26, 34]]) {
      const sh = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: .9, side: THREE.DoubleSide }), 3300, GY + 162 - h / 2 - (z > 0 ? 4 : 2), z, { cast: true }); sh.rotation.y = Math.PI / 2; }
    // the bicycle leaning on the house
    const fr = new THREE.MeshStandardMaterial({ color: 0x2a5a3a, roughness: .4, metalness: .5 }), ty = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .8 });
    for (const z of [-30, 50]) { const w = mesh(new THREE.TorusGeometry(26, 2, 8, 32), ty, XE1 + 8, GY + 28, z); w.rotation.y = Math.PI / 2; w.rotation.x = .1; }
    tubeM([[XE1 + 8, GY + 28, -30], [XE1 + 8, GY + 60, 10], [XE1 + 7, GY + 28, 50]], 1.4, fr, 16); tubeM([[XE1 + 8, GY + 60, 10], [XE1 + 7, GY + 72, 48], [XE1 + 6, GY + 80, 46]], 1.2, fr, 10);
    cols.push({ t: 'b', x0: XE1 + 2, x1: XE1 + 14, y0: GY, y1: GY + 60, z0: -56, z1: 76 });
    // a raised planter of spring onions and choi sum
    box(3360, 3460, GY, GY + 30, 380, 460, new THREE.MeshStandardMaterial({ ...genWood([140, 100, 70], [90, 62, 42], 588, 4), roughness: .9 }), { uv: 40 });
    const vg = new THREE.MeshStandardMaterial({ color: 0x4a8a3a, roughness: .7 }); for (let i = 0; i < 14; i++) cyl(3370 + (i % 7) * 13, 400 + Math.floor(i / 7) * 36, 1.4, GY + 30, GY + 30 + R(14, 26), vg, { col: false, seg: 6 }); }
  // ---- pickups to find in the house ----
  addBattery(2888, H0 + 106, ZN1 + 30);   // on top of the TV
  addBattery(3186, H0 + 92, ZN1 + 22);    // on the rice cooker
  addBattery(3032, H0 + 36.5, 480);       // on the camphor chest
  addBattery(2846, H0 + 35, ZS0 - 16);    // on the shoe cabinet
  addVial(2985, H0, 380); addCrumb(3086, H0 + 69, 30); addCrumb(2900, H0 + 36, -120);
}
// every frame (when the yard is near): the fan turns, the fish swim, the TV flickers, the bird keeps watch
function chanTick(dt) {
  if (!CH.fan) return;
  const F = CH.fan; F.t += dt; F.blades.rotation.z -= dt * 14; F.head.rotation.y = 2.4 + Math.sin(F.t * .45) * .7;
  if (CH.tank) { const K = CH.tank; K.t += dt; K.fish.forEach((f, i) => { const a = K.t * (.7 + i * .25) + i * 3; f.position.x = 2805 + Math.cos(a) * 14; f.position.z = 265 + Math.sin(a) * 24; f.rotation.y = -a; }); }
  if (CH.tv) CH.tv.material.color.setScalar(.72 + Math.sin(T * 7.3) * .05 + Math.sin(T * 19) * .04);
  const B = CH.bird; if (!B) return; B.hop = Math.max(0, B.hop - dt); B.g.position.y = -6 + Math.max(0, Math.sin(B.hop * 18)) * 1.6;
  CH.birdT = Math.max(0, CH.birdT - dt); if (CH.birdT > 0 || NET.client) return;
  for (const C of party) { if (C.frozen || C.dig || !C.root.visible) continue;
    if (Math.hypot(C.pos.x - B.p.x, C.pos.z - B.p.z) < 34 && Math.abs(C.pos.y - B.p.y) < 140 && !C.crouch) {   // (creep past crouched and it doesn't notice)
      CH.birdT = 9; B.hop = .6; chanSquawk(); noise(V3(B.p.x, B.p.y, B.p.z), .7); if (typeof oldManLook === 'function') oldManLook(V3(B.p.x, B.p.y, B.p.z), 4);
      if (NET.on) nsend({ t: 'chq' }); break; }
  }
}
function chanSquawk() {
  const B = CH.bird; if (B) B.hop = .6; const v = clamp(1.15 - camera.position.distanceTo(B ? B.p : camera.position) / 520, .06, 1);
  for (let i = 0; i < 3; i++) setTimeout(() => { tone(2400 + i * 300, 1500, .07, .07 * v, 'square'); tone(3100, 2200, .05, .05 * v, 'triangle'); }, i * 110);
  if (B && camera.position.distanceTo(B.p) < 260) sayW('小鳥', rnd() < .5 ? '吱吱！有人！' : '吱——！吱吱！', '#9ad86a', 1.4);
}
