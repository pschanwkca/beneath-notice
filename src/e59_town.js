// =====================================================================
//  圍籬外 · the town round us — what's past the fences, the road works and the park railings
//  The places you can go are a strip: our house and garden, the yard and 陳伯's, the street, the park,
//  the school. Round them now a whole neighbourhood, so the world doesn't stop at the fence:
//  streets that carry on past the road works, houses in their gardens, hedges, trees, street lamps —
//  and, from up on the roof at sunset, windows lighting up as far as you can see.
//  · cheap: one instanced mesh per kind of thing, no shadows, no colliders (nobody gets out there:
//    the edges of every place are walled — townZone, below — with something you can see doing it:
//    railings, water barriers, hoardings)
//  · the places themselves, seen from far off while they aren't loaded (the park from the roof, our
//    house from the park) stand in as simple shapes (TOWN.prox)
//  · far things melt into the haze (one shared uniform, so the edge of the drawn world never shows)
// =====================================================================
const TOWN = { g: null, U: null, prox: {}, dusk: 0, glow: null, heads: null, winMats: [], vis: false };
// the places (and what's built round them already): no town here
const TOWN_EXCL = [
  [-2250, 3000, -2350, 700],    // our garden, the neighbours behind and beside it, the line of trees beyond
  [3000, 3506, -460, 700],      // the yard and 陳伯's
  [3500, 4300, -660, 680],      // the side lawn of the house past his
  [-1600, 3500, 630, 1700],     // the street (and the lawn of the house at its dead end)
  [-340, 3500, 1664, 6300],     // the park, the school's street, the school
];
const TOWN_BOX = [-5200, 7600, -4800, 9400];
// streets: [x0, x1, z0, z1, pavement] — the asphalt, with a pavement that wide down each side
const TOWN_ST = [
  [3500, 7600, 800, 1500, 164],      // our street, on past the road works
  [3500, 7600, 3900, 4180, 140, 1],  // the school's street, east… (the 1: some blocks of flats along it)
  [-5200, -340, 3900, 4180, 140],    // …and west (no flats: that's where the city is, seen from the roof)
  [-5200, 7600, 7180, 7480, 150, 1], // the next street south
  [-5200, 7600, -3290, -2990, 150],  // the street behind ours
  [3610, 3870, 1664, 9400, 110],     // down the park's east side
  [-710, -450, 1700, 9400, 110],     // down its west side
  [5650, 5950, -4800, 9400, 150],    // further out
  [-3150, -2850, -4800, 9400, 150],
  [950, 1250, -4800, -2990, 150],    // a lane off the street behind ours
  // and the streets between them, so every block is two gardens deep
  [3000, 7600, -1620, -1380, 120],
  [-5200, -340, 5580, 5820, 120, 1], [3500, 7600, 5580, 5820, 120, 1], [-5200, 7600, 8480, 8720, 120],
];
const TY = { lawn: GY - 8, asph: GY - 4, pave: GY + 1 };   // (well apart: seen from the roof, miles off, near-equal heights would flicker)
const tRect = (a, b, m = 0) => a[0] < b[1] + m && a[1] > b[0] - m && a[2] < b[3] + m && a[3] > b[2] - m;
function townRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- textures ----------
// a house front: two floors of windows, a door, a plinth — the wall white, so each house's own colour tints it.
// The lit version (for the evening): some windows glowing warm, the rest dark
function townFacade(kind, lit, seed) {
  const W = 256, H = 256, [c, x] = cnv(W, H), rn = townRng(seed);
  if (lit) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
  else {
    x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, W, H);
    if (kind === 0) for (let y = 0; y < H; y += 9) { x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(0, y + 7, W, 2); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(0, y, W, 1); }   // siding
    if (kind === 1) for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(0,0,0,${rn() * .05})`; x.fillRect(rn() * W, rn() * H, 2, 2); }                                                  // render
    if (kind === 2) for (let y = 0; y < H; y += 8) for (let k = 0; k < W; k += 18) { x.fillStyle = `rgba(${90 + rn() * 30},${30 + rn() * 14},${18 + rn() * 10},${.18 + rn() * .1})`; x.fillRect(k + (y / 8 % 2) * 9, y, 17, 7); }   // brick
    x.fillStyle = 'rgba(40,36,32,.55)'; x.fillRect(0, H - 22, W, 22);                                                  // plinth
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, H * .5 - 4, W, 5);                                            // the band between the floors
  }
  if (kind === 3) {   // a block of flats: 4 floors of 5 windows, a balcony rail along each
    if (!lit) { x.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 900; i++) x.fillRect(rn() * W, rn() * H, 2, 2); }
    for (let fl = 0; fl < 4; fl++) for (let k = 0; k < 5; k++) { const wx = 10 + k * 49, wy = 12 + fl * 62, ww = 34, wh = 40;
      if (lit) { if (rn() < .45) { x.fillStyle = rn() < .8 ? '#ffcf88' : '#dde8ff'; x.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); } continue; }
      const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#5f7890'); g.addColorStop(1, '#2a3440'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
      x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(wx + 3, wy + 3, ww * .3, wh - 6); }
    if (!lit) for (let fl = 0; fl < 4; fl++) { x.fillStyle = 'rgba(70,70,74,.55)'; x.fillRect(0, 54 + fl * 62, W, 4); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 52 + fl * 62, W, 2); }
    return tex(c, { srgb: !lit });
  }
  // windows: 3 a floor (the door in the middle downstairs)
  for (let fl = 0; fl < 2; fl++) for (let k = 0; k < 3; k++) {
    const down = fl === 1, door = down && k === 1, wx = 22 + k * 78, wy = down ? 150 : 34, ww = door ? 40 : 56, wh = door ? 84 : 66, dx = door ? wx + 8 : wx;
    if (lit) { if (door) continue; const on = rn() < .5; if (!on) continue; const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, rn() < .8 ? '#ffcf88' : '#dde8ff'); g.addColorStop(1, '#f0a050'); x.fillStyle = g; x.fillRect(dx + 3, wy + 3, ww - 6, wh - 6); continue; }
    x.fillStyle = '#e8e4da'; x.fillRect(dx - 4, wy - 4, ww + 8, wh + 8);
    if (door) { x.fillStyle = ['#5a3a2a', '#2f4a5a', '#7a2a24'][Math.floor(rn() * 3)]; x.fillRect(dx, wy, ww, wh); x.fillStyle = '#d8b060'; x.fillRect(dx + ww - 10, wy + wh * .55, 4, 4); continue; }
    const g = x.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#5f7890'); g.addColorStop(1, '#2a3440'); x.fillStyle = g; x.fillRect(dx, wy, ww, wh);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(dx + 4, wy + 4, ww * .35, wh - 8);
    x.fillStyle = '#e8e4da'; x.fillRect(dx + ww / 2 - 2, wy, 4, wh); x.fillRect(dx, wy + wh * .45, ww, 3);
    if (rn() < .5) { x.fillStyle = 'rgba(240,236,226,.85)'; x.fillRect(dx, wy, ww, wh * (.2 + rn() * .4)); }   // a blind half down
  }
  return tex(c, { srgb: !lit });
}
function townShingle() { const W = 128, H = 256, [c, x] = cnv(W, H); x.fillStyle = '#d8d4cc'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 16) for (let k = -16; k < W; k += 24) { const v = 180 + hashI(y * 7 + k) * 60; x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; x.fillRect(k + (y / 16 % 2) * 12, y, 22, 14); }
  return tex(c); }
function townGlowTex() { const [c, x] = cnv(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(.18, 'rgba(255,196,120,.75)'); g.addColorStop(.5, 'rgba(255,150,70,.18)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return tex(c); }

// far things fade into the haze of wherever you're looking from (so the end of the drawn world never shows)
// …and up on the roof, nothing past the painted rings of far roofs and towers (it would stand up in front of them)
const TOWN_VS = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 tw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n tw = instanceMatrix * tw;\n#endif\n vTW = (modelMatrix * tw).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; uniform vec3 tCull;').replace('void main() {', 'void main() {\n if (tCull.z > 0. && length(vTW.xz - tCull.xy) > tCull.z) discard;'); };
function townHaze(m) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, TOWN.U); TOWN_VS(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 tHazeC; uniform float tHazeN, tHazeF, tHazeK;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, tHazeC, smoothstep(tHazeN, tHazeF, vFogDepth) * tHazeK * (1. - clamp(dot(gl_FragColor.rgb, vec3(.3, .55, .15)) * 1.6 - .9, 0., .75)));\n#endif'); };
  m.customProgramCacheKey = () => 'town-haze';
  return m;
}
function townCullOnly(m) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, TOWN.U); TOWN_VS(sh); }; m.customProgramCacheKey = () => 'town-cull'; return m; }

// ---------- geometry ----------
// a roof, unit-sized: eaves at y 0 on a 1×1 base, the ridge (along x) at y 1. Gable ends (hip = false) or hipped
function townRoofGeo(hip) {
  const h = hip ? .3 : 0, P = [], U = [];
  const tri = (a, b, c, ua, ub, uc) => { P.push(...a, ...b, ...c); U.push(...ua, ...ub, ...uc); };
  const A = [-.5, 0, -.5], B = [.5, 0, -.5], C = [.5, 0, .5], D = [-.5, 0, .5], E = [-.5 + h, 1, 0], F = [.5 - h, 1, 0];
  // the two long slopes
  tri(D, C, F, [0, 0], [1, 0], [1 - h, 1]); tri(D, F, E, [0, 0], [1 - h, 1], [h, 1]);
  tri(B, A, E, [0, 0], [1, 0], [1 - h, 1]); tri(B, E, F, [0, 0], [1 - h, 1], [h, 1]);
  // the ends: hipped slopes, or upright gables
  tri(C, B, F, [0, 0], [1, 0], [.5, 1]); tri(A, D, E, [0, 0], [1, 0], [.5, 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
// one instanced mesh from a list of [x, y, z, sx, sy, sz, rotY, colour]
function townInst(geo, mat, list, o = {}) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((L, i) => { q.position.set(L[0], L[1], L[2]); q.rotation.set(0, L[6] || 0, 0); q.scale.set(L[3], L[4], L[5]); q.updateMatrix(); im.setMatrixAt(i, q.matrix); if (L[7] !== undefined) im.setColorAt(i, col.setHex(L[7])); });
  im.castShadow = false; im.receiveShadow = !!o.recv; im.computeBoundingSphere(); im.userData.noSolid = true; im.raycast = () => {}; return im;
}
// many axis-aligned boxes as one mesh: [x0, x1, y0, y1, z0, z1]
function townBoxes(list, mat, uvS = 0) {
  if (!list.length) return null;
  const gs = list.map(([x0, x1, y0, y1, z0, z1]) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (uvS) { const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const ny = Math.abs(n.getY(i)) > .5, nx = Math.abs(n.getX(i)) > .5; uv.setXY(i, (ny || !nx ? p.getX(i) : p.getZ(i)) / uvS, (ny ? p.getZ(i) : p.getY(i)) / uvS); } }
    return g; });
  const m = new THREE.Mesh(mergeGeometries(gs), mat); gs.forEach(g => g.dispose()); m.castShadow = false; m.receiveShadow = false; m.userData.noSolid = true; m.raycast = () => {}; return m;
}

// ---------- the town ----------
function buildTown() {
  if (TOWN.g || window.__NOTOWN) return; const rn = townRng(7731), RR = (a, b) => a + (b - a) * rn();
  TOWN.U = { tHazeC: { value: new THREE.Color(0xbcd0e2) }, tHazeN: { value: 1200 }, tHazeF: { value: 2350 }, tHazeK: { value: .92 }, tCull: { value: new THREE.Vector3(600, 0, 0) } };
  const G = TOWN.g = new THREE.Group(); G.name = 'town'; scene.add(G); G.visible = false;
  const std = o => townHaze(new THREE.MeshStandardMaterial(o));
  // ---- the ground: lawn everywhere the places aren't (cut round them) ----
  { const xs = new Set([TOWN_BOX[0], TOWN_BOX[1]]), zs = new Set([TOWN_BOX[2], TOWN_BOX[3]]);
    for (const e of TOWN_EXCL) { xs.add(e[0]); xs.add(e[1]); zs.add(e[2]); zs.add(e[3]); }
    const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b), cells = [];
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2; if (TOWN_EXCL.some(e => cx > e[0] && cx < e[1] && cz > e[2] && cz < e[3])) continue; cells.push([X[i], X[i + 1], TY.lawn - 4, TY.lawn, Z[j], Z[j + 1]]); }
    const gr = genGrass(); gr.map.repeat.set(1, 1); const lawn = std({ map: gr.map, color: 0x9aae84, roughness: 1 });
    G.add(townBoxes(cells, lawn, 420)); }
  // ---- streets: asphalt, pavements cut where another street crosses ----
  const asphR = TOWN_ST.map(s => [s[0], s[1], s[2], s[3]]), paveR = [], kerbs = [];
  TOWN_ST.forEach((s, si) => {
    const [x0, x1, z0, z1, pw] = s, alongX = x1 - x0 > z1 - z0;
    const sides = alongX ? [[x0, x1, z0 - pw, z0], [x0, x1, z1, z1 + pw]] : [[x0 - pw, x0, z0, z1], [x1, x1 + pw, z0, z1]];
    for (const P of sides) {
      // cut out every other street's asphalt that crosses this strip
      let runs = [[alongX ? P[0] : P[2], alongX ? P[1] : P[3]]];
      asphR.forEach((a, ai) => { if (ai === si || !tRect(P, a)) return; const c0 = alongX ? a[0] : a[2], c1 = alongX ? a[1] : a[3]; runs = runs.flatMap(([r0, r1]) => c1 <= r0 || c0 >= r1 ? [[r0, r1]] : [[r0, c0], [c1, r1]].filter(([u, v]) => v - u > 20)); });
      for (const [r0, r1] of runs) { const Q = alongX ? [r0, r1, P[2], P[3]] : [P[0], P[1], r0, r1]; if (TOWN_EXCL.some(e => tRect(Q, e, -2))) continue; paveR.push(Q); }
    }
  });
  const asphM = std({ color: 0x45474c, roughness: .92 }), paveM = std({ color: 0xa8a49a, roughness: .95 });
  G.add(townBoxes(asphR.map(([a, b, c, d]) => [a, b, TY.lawn - 2, TY.asph, c, d]), asphM));
  G.add(townBoxes(paveR.map(([a, b, c, d]) => [a, b, TY.lawn - 2, TY.pave, c, d]), paveM));
  // the white line down the middle, in dashes
  { const dash = []; asphR.forEach(([x0, x1, z0, z1], si) => { const alongX = x1 - x0 > z1 - z0, L = alongX ? x1 - x0 : z1 - z0, mid = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
      for (let t = 60; t < L - 60; t += 150) { const a = (alongX ? x0 : z0) + t, D = alongX ? [a, a + 70, mid - 3, mid + 3] : [mid - 3, mid + 3, a, a + 70]; if (asphR.some((o, oi) => oi !== si && tRect(D, o, 30))) continue;
        dash.push(alongX ? [a, a + 70, TY.asph, TY.asph + .6, mid - 3, mid + 3] : [mid - 3, mid + 3, TY.asph, TY.asph + .6, a, a + 70]); } });
    G.add(townBoxes(dash, std({ color: 0xe8e4d6, roughness: .8 }))); }
  // ---- houses, one plot at a time down both sides of every street ----
  const plots = [], bodies = [[], [], [], []], roofs = [[], []], chim = [], hedges = [], fences = [], trees = [], lamps = [];
  const free = Q => Q[0] > TOWN_BOX[0] && Q[1] < TOWN_BOX[1] && Q[2] > TOWN_BOX[2] && Q[3] < TOWN_BOX[3] && !TOWN_EXCL.some(e => tRect(Q, e, 40)) && !asphR.some(a => tRect(Q, a, 8)) && !paveR.some(a => tRect(Q, a, 0)) && !plots.some(p => tRect(Q, p, 16));
  const wallC = [0xf4f0e6, 0xe8dcc4, 0xd8e2e6, 0xe6d2c2, 0xd6dcc6, 0xf0e2c8, 0xcfd6dc, 0xeae6e0], brickC = [0xd8a890, 0xc89480, 0xe0b8a0], roofC = [0x5a3e34, 0x8a4c36, 0x44474e, 0x6a5848, 0x34404c, 0x7a3a2e];
  const house = (fx, fz, nx, nz, w, hd, h) => {
    // fx,fz: the middle of its front wall; (nx,nz): which way it faces (toward the street)
    const cx = fx - nx * hd / 2, cz = fz - nz * hd / 2, rotY = Math.atan2(nx, nz), kind = rn() < .2 ? 2 : rn() < .55 ? 0 : 1;
    const col = kind === 2 ? brickC[Math.floor(rn() * 3)] : wallC[Math.floor(rn() * wallC.length)];
    bodies[kind].push([cx, TY.lawn, cz, w, h, hd, rotY, col]);
    // the roof: its ridge runs along the front; a little overhang all round
    const ov = 22, rh = (hd / 2 + ov) * RR(.42, .62), hip = rn() < .4;
    roofs[hip ? 1 : 0].push([cx, TY.lawn + h, cz, w + ov * 2, rh, hd + ov * 2, rotY, roofC[Math.floor(rn() * roofC.length)]]);
    if (rn() < .55) { const s = rn() < .5 ? -1 : 1, ax = Math.cos(rotY) * s * w * .3, az = -Math.sin(rotY) * s * w * .3; chim.push([cx + ax - nx * hd * .15, TY.lawn + h + rh * .5, cz + az - nz * hd * .15, 34, rh * .7 + 40, 34, rotY, 0x7a5a4a]); }
  };
  TOWN_ST.forEach(s => {
    const [x0, x1, z0, z1, pw] = s, alongX = x1 - x0 > z1 - z0;
    for (const side of [-1, 1]) {
      const edge = alongX ? (side < 0 ? z0 - pw : z1 + pw) : (side < 0 ? x0 - pw : x1 + pw);   // the back of the pavement
      const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, nx = alongX ? 0 : -side, nz = alongX ? -side : 0;
      for (let a = a0 + RR(20, 200); a < a1 - 300;) {
        const w = RR(460, 700), D = RR(580, 700), e1 = edge + side * 6, Q = alongX ? [a, a + w + 80, side < 0 ? e1 - D : e1, side < 0 ? e1 : e1 + D] : [side < 0 ? e1 - D : e1, side < 0 ? e1 : e1 + D, a, a + w + 80];
        if (!free(Q)) { a += 120; continue; }
        plots.push(Q); const set = RR(110, 190), hd = RR(360, 460), mid = a + (w + 80) / 2, h = RR(440, 560);
        const fx = alongX ? mid : edge + side * set, fz = alongX ? edge + side * set : mid;
        if (s[5] && rn() < .45) {   // a low block of flats instead: flat roof, a parapet
          const fh = RR(620, 820), cx = fx - nx * hd / 2, cz = fz - nz * hd / 2, rotY = Math.atan2(nx, nz);
          bodies[3].push([cx, TY.lawn, cz, w + 40, fh, hd + 60, rotY, [0xece6da, 0xe2d8c8, 0xd8dcd8, 0xe8dccc][Math.floor(rn() * 4)]]);
          chim.push([cx, TY.lawn + fh, cz, w + 40, 18, hd + 60, rotY, 0x8a8680]);
        } else house(fx, fz, nx, nz, w, hd, h);
        // the front: a low hedge or a little white fence, a gap for the path to the door
        const lo = alongX ? [a + 10, mid - 40] : [a + 10, mid - 40], hi = [mid + 40, a + w + 70], line = edge + side * 14, list = rn() < .6 ? hedges : fences, hh = list === hedges ? RR(60, 95) : 52;
        for (const [u0, u1] of [lo, hi]) list.push(alongX ? [(u0 + u1) / 2, TY.lawn, line, u1 - u0, hh, list === hedges ? 34 : 4, 0, list === hedges ? [0x3e6a34, 0x4a7a3a, 0x355e2e][Math.floor(rn() * 3)] : 0xf0eee6] : [line, TY.lawn, (u0 + u1) / 2, list === hedges ? 34 : 4, hh, u1 - u0, 0, list === hedges ? [0x3e6a34, 0x4a7a3a, 0x355e2e][Math.floor(rn() * 3)] : 0xf0eee6]);
        // a tree in the garden (behind or beside the house), now and then two
        for (let k = 0; k < (rn() < .3 ? 2 : rn() < .75 ? 1 : 0); k++) { const back = RR(set + hd + 60, D - 40), sideOff = RR(-w / 2, w / 2), tx = alongX ? mid + sideOff : edge + side * back, tz = alongX ? edge + side * back : mid + sideOff; trees.push([tx, tz, RR(100, 170)]); }
        a += w + 80 + RR(30, 130);
      }
    }
  });
  // the house past 陳伯's: only its face was built (beyond his fence) — give it a body
  bodies[1].push([3700, TY.lawn, 90, 940, 318, 160, Math.PI / 2, 0xd8c8a8]);
  // ---- street trees and lamps, down the pavements ----
  for (const P of paveR) { const alongX = P[1] - P[0] > P[3] - P[2], a0 = alongX ? P[0] : P[2], a1 = alongX ? P[1] : P[3], c = alongX ? (P[2] + P[3]) / 2 : (P[0] + P[1]) / 2;
    if (a1 - a0 < 260) continue;
    for (let a = a0 + 130; a < a1 - 130; a += 440) { lamps.push(alongX ? [a, c] : [c, a]); const t = a + 220; if (t < a1 - 120 && rn() < .8) trees.push(alongX ? [t, c, RR(70, 105), 1] : [c, t, RR(70, 105), 1]); } }
  // ---- the meshes ----
  for (let k = 0; k < 4; k++) {
    const day = townFacade(k, false, 900 + k), lit = townFacade(k, true, 950 + k);
    const m = std({ map: day, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85 }); TOWN.winMats.push(m);
    const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0); G.add(townInst(bg, m, bodies[k]));
  }
  const shM = std({ map: townShingle(), roughness: .9 }); for (let k = 0; k < 2; k++) G.add(townInst(townRoofGeo(k === 1), shM, roofs[k]));
  { const cg = new THREE.BoxGeometry(1, 1, 1); cg.translate(0, .5, 0); G.add(townInst(cg, std({ color: 0xffffff, roughness: .9 }), chim));
    const hg = new THREE.BoxGeometry(1, 1, 1); hg.translate(0, .5, 0); G.add(townInst(hg, std({ color: 0xffffff, roughness: 1 }), hedges)); G.add(townInst(hg, std({ color: 0xffffff, roughness: .7 }), fences)); }
  // trees: a trunk and one or two round crowns
  { const tr = [], cr = [], greens = [0x4f7a3a, 0x5a8640, 0x46703a, 0x648a44, 0x3e6634, 0x6e8e48];
    for (const [x, z, r, street] of trees) { const th = street ? RR(200, 260) : RR(220, 320); tr.push([x, TY.lawn, z, 9 + r * .06, th, 9 + r * .06, 0, 0x4a3a2e]);
      const c = greens[Math.floor(rn() * greens.length)]; cr.push([x, TY.lawn + th + r * .55, z, r, r * RR(.85, 1.1), r, rn() * 6, c]);
      if (rn() < .55) cr.push([x + RR(-.5, .5) * r, TY.lawn + th + r * RR(.1, .5), z + RR(-.5, .5) * r, r * .7, r * .62, r * .7, rn() * 6, greens[Math.floor(rn() * greens.length)]]); }
    const tg = new THREE.CylinderGeometry(.7, 1, 1, 7); tg.translate(0, .5, 0); G.add(townInst(tg, std({ color: 0xffffff, roughness: .95 }), tr));
    G.add(townInst(new THREE.IcosahedronGeometry(1, 1), std({ color: 0xffffff, roughness: .95, flatShading: true }), cr)); }
  // street lamps: a pole, a head that lights up in the evening, and its glow
  { const pole = [], head = [], gp = [];
    for (const [x, z] of lamps) { pole.push([x, TY.lawn, z, 4, 340, 4, 0, 0x30343a]); head.push([x, TY.lawn + 336, z, 22, 10, 22, 0, 0xffffff]); gp.push(x, TY.lawn + 326, z); }
    const pg = new THREE.CylinderGeometry(1, 1, 1, 6); pg.translate(0, .5, 0); G.add(townInst(pg, std({ color: 0xffffff, roughness: .6, metalness: .4 }), pole));
    const hm = std({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .4 }); TOWN.heads = hm; G.add(townInst(new THREE.BoxGeometry(1, 1, 1), hm, head));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    TOWN.glow = new THREE.Points(g, townCullOnly(new THREE.PointsMaterial({ map: townGlowTex(), size: 130, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })));
    TOWN.glow.visible = false; TOWN.glow.raycast = () => {}; G.add(TOWN.glow); }
  for (const ch of G.children) { ch.userData.noSolid = true; ch.matrixAutoUpdate = false; ch.updateMatrix(); }
  buildTownProxies(std);
  TOWN.n = { plots: plots.length, trees: trees.length, lamps: lamps.length };
}

// ---------- the places themselves, seen from afar while they aren't loaded ----------
function buildTownProxies(std) {
  const P = TOWN.prox, body = (list, col) => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); return townInst(g, std({ color: col || 0xffffff, roughness: .9 }), list); };
  const roof = (list, hip) => townInst(townRoofGeo(hip), std({ map: townShingle(), roughness: .9 }), list);
  const mk = (name, kids) => { const g = new THREE.Group(); g.name = 'prox-' + name; for (const k of kids) if (k) { k.matrixAutoUpdate = false; k.updateMatrix(); g.add(k); } g.visible = false; TOWN.g.add(g); P[name] = g; };
  // our house, the garage and the neighbours round the garden
  { const W = 0xe8e2d4, b = [[290, GY, 0, 1240, 572, 524, 0, W], [227, GY, -451, 1074, 302, 378, 0, W], [824, GY, -390, 176, 720, 256, 0, W], [1186, GY, 21, 548, 310, 582, 0, 0xe4ded0]];
    const nb = [[-1360, -790, -560, 440, 510], [-700, 380, -1660, -1260, 500], [520, 1500, -1700, -1300, 520], [1700, 2700, -1560, -1160, 500], [-1400, -800, 760, 1500, 500]];
    const r = [[291, 552, 0, 1298, 128, 580, 0, 0x4a4442], [1186, GY + 310, 21, 600, 150, 630, Math.PI / 2, 0x4a4442]];
    for (const [x0, x1, z0, z1, top] of nb) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, along = w >= d; b.push([cx, GY, cz, w, top - GY, d, 0, 0xddd4c2]); r.push([cx, top, cz, (along ? w : d) + 52, (Math.min(w, d) / 2 + 26) * .48, (along ? d : w) + 52, along ? 0 : Math.PI / 2, 0x5a4a44]); }
    mk('garden', [body(b), roof(r, true)]); }
  // 陳伯's house, and the roof of the one past it
  mk('yard', [body([[2992, -8, 150, 480, 242, 900, 0, 0xeee6d2]]), roof([[2992, 234, 150, 960, 120, 540, Math.PI / 2, 0x5c3a2c], [3700, 300, 90, 980, 86, 200, Math.PI / 2, 0x5c3a2c]], false)]);
  // the park: its lawn, the loop path, the trees, the playground, railings all round
  { const gr = genGrass(); const lawn = std({ map: gr.map, color: 0xb4c69a, roughness: 1 });
    const L = townBoxes([[-340, 3500, GY - 10, GY, 1664, 3740]], lawn, 420);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64), std({ color: 0xb8a88c, roughness: 1 })); ring.rotation.x = -Math.PI / 2; ring.scale.set(837, 587, 1); ring.position.set(2062, GY + .6, 2762);
    const T = [[725, 1950], [1675, 1875], [2075, 2025], [2500, 1925], [3350, 2000], [1150, 2425], [2950, 2575], [625, 3000], [3325, 3050], [1500, 3150], [1200, 3500], [2725, 3250], [2975, 3525], [1250, 2300], [3150, 2200]];
    const tr = [], cr = []; for (const [x, z] of T) { tr.push([x, GY, z, 16, 300, 16, 0, 0x4a3a2e]); cr.push([x, GY + 360, z, 190, 160, 190, x, 0x6a9a48]); cr.push([x + 60, GY + 300, z - 40, 130, 110, 130, z, 0x5a8a3e]); }
    const tg = new THREE.CylinderGeometry(.7, 1, 1, 7); tg.translate(0, .5, 0);
    const rail = townBoxes([[-340, 3500, GY + 110, GY + 116, 1657, 1663], [-340, 3500, GY + 110, GY + 116, 3726, 3732], [-342, -336, GY + 110, GY + 116, 1664, 3732], [3494, 3500, GY + 110, GY + 116, 1664, 3732]], std({ color: 0x1c2420, roughness: .5, metalness: .5 }));
    mk('park', [L, ring, townInst(tg, std({ color: 0xffffff, roughness: .95 }), tr), townInst(new THREE.IcosahedronGeometry(1, 1), std({ color: 0xffffff, roughness: .95, flatShading: true }), cr),
      body([[2030, GY, 2955, 250, 120, 170, 0, 0xc84a3a], [2210, GY, 2700, 180, 60, 120, 0, 0x9aa0a8]]), rail]); }
  // the school: its street, the grounds, the main building, the blocks of flats either side
  {
    const st = townBoxes([[-340, 3500, GY - 22, GY - 12, 3900, 4180]], std({ color: 0x45474c, roughness: .92 }));
    const pv = townBoxes([[-340, 3500, GY - 10, GY, 3740, 3900], [-340, 3500, GY - 10, GY, 4180, 4300], [900, 3220, GY - 10, GY, 4320, 6200]], std({ color: 0xb8b4aa, roughness: .95 }));
    const fl = []; for (const [x0, x1] of [[-300, 860], [3250, 3480]]) for (const [z0, z1] of [[4380, 4960], [5080, 5640], [5760, 6240]]) fl.push([(x0 + x1) / 2, GY, (z0 + z1) / 2, x1 - x0, 400 + ((x0 + z0) % 3) * 20, z1 - z0, 0, 0xe4dccc]);   // (low: from the roof they'd stand up in front of the city)
    const blocks = townInst((() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); return g; })(), TOWN.winMats[3], fl);
    const mainB = townBoxes([[900, 3220, GY, GY + 600, 5000, 5820]], std({ color: 0xece6d8, roughness: .9 }));
    const court = townBoxes([[920, 3200, GY, GY + 1, 4320, 4868]], std({ color: 0x3a8a84, roughness: .8 }));
    mk('school', [st, pv, blocks, mainB, court]); }
}

// ---------- per frame: shown whenever you're outside (or can see out), the evening when it's evening ----------
const TOWN_OUT = ['garden', 'yard', 'road', 'park', 'school', 'roof'];
function townTick(dt) {
  if (!TOWN.g) return;
  const vis = !window.__NOTOWNV && (TOWN_OUT.some(id => ZONES[id] && ZONES[id].near) || (typeof TTL !== 'undefined' && TTL.on)); TOWN.g.visible = TOWN.vis = vis; if (!vis) return;
  for (const id in TOWN.prox) TOWN.prox[id].visible = !(ZONES[id] && ZONES[id].near);
  // the evening (up on the roof at sunset, and the title): windows light up, lamps come on
  const want = RF_ON() ? 1 : 0; TOWN.dusk = TOWN.dusk + (want - TOWN.dusk) * Math.min(1, dt * 2.5); const k = TOWN.dusk;
  for (const m of TOWN.winMats) m.emissiveIntensity = k * 1.25; if (TOWN.heads) TOWN.heads.emissiveIntensity = k * 3;
  if (TOWN.glow) { TOWN.glow.visible = k > .02; TOWN.glow.material.opacity = k * .85; }
  // the haze: from about halfway to the edge of what's drawn, everything melts into the air's own colour
  const U = TOWN.U, roof = RF_ON(); U.tHazeC.value.copy(scene.fog.color);
  U.tHazeN.value = roof ? 2400 : 1150; U.tHazeF.value = roof ? 5400 : camera.far - 60; U.tHazeK.value = roof ? .66 : .92;
  U.tCull.value.z = roof ? 4540 : 0;   // (up there: the painted far roofs stand at 4600 — e43_roof)
}

// ---------- the edges of each place: walls you can't get over, and something there you can see doing it ----------
const TOWN_WALL = (x0, x1, z0, z1) => cols.push({ t: 'b', x0, x1, y0: GY - 80, y1: 2400, z0, z1, noRay: true, slick: true, noCam: true });
// a row of red and white water-filled barriers (水馬) with a road works sign
function townBarriers(x, z0, z1, face) {
  const red = new THREE.MeshStandardMaterial({ color: 0xd8342a, roughness: .55 }), white = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .55 });
  for (let z = z0, i = 0; z < z1 - 10; z += 118, i++) {
    const g = new THREE.Group(); g.position.set(x, GY, z + 58); LV.add(g); const m = i % 2 ? white : red;
    const prof = new THREE.Shape([[-27, 0], [27, 0], [27, 8], [21, 14], [19, 54], [14, 64], [14, 78], [-14, 78], [-14, 64], [-19, 54], [-21, 14], [-27, 8]].map(([u, v]) => new THREE.Vector2(u, v)));
    const bg = new THREE.ExtrudeGeometry(prof, { depth: 112, bevelEnabled: true, bevelSize: 2.5, bevelThickness: 2.5, bevelSegments: 2 }); bg.translate(0, 0, -56); bg.computeVertexNormals();
    const b = new THREE.Mesh(bg, m); g.add(b);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 4, 14), m); cap.position.set(0, 80, -30); g.add(cap);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(29, 9, 30), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .9 })); hole.position.set(0, 70, 22); g.add(hole);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(41, 5, 112.4), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd8342a : 0xf4f2ec, roughness: .3, metalness: .2 })); strip.position.y = 40; g.add(strip);
    g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); g.userData.noSolid = true; g.traverse(q => q.userData.noSolid = true);
  }
  cols.push({ t: 'b', x0: x - 27, x1: x + 27, y0: GY - 30, y1: GY + 80, z0, z1, slick: true });
  // the sign on a stand, in the middle
  const zc = (z0 + z1) / 2, c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#c8312a'; g.fillRect(0, 0, 512, 70); g.fillStyle = '#fff'; g.font = '900 46px "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s1 = '前面修路', s2 = '請勿進入'; g.fillText(s1, 256, 37); g.fillStyle = '#1e2a22'; g.font = '700 40px "Noto Sans TC", sans-serif'; g.fillText(s2, 256, 128);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1e1e1e' : '#f2c23a'; g.fillRect(i * 64, 200, 64, 56); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = MAXANI;
  const sm = new THREE.MeshStandardMaterial({ map: tx, roughness: .6 }), legM = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: .5, metalness: .5 });
  const sg = mesh(new THREE.PlaneGeometry(150, 75), sm, x + face * 30, GY + 150, zc, { cast: false }); sg.rotation.y = face < 0 ? Math.PI / 2 : -Math.PI / 2;   // (facing back in, at whoever walks up to it)
  for (const dz of [-66, 66]) box(x + face * 26, x + face * 34, GY, GY + 116, zc + dz - 3, zc + dz + 3, legM, { col: false });
}
// a park railing like the one along the street (bars, two rails) down one side
function townRailing(x, z0, z1) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x1c2420, metalness: .6, roughness: .45 });
  const n = Math.floor((z1 - z0) / 14), bars = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 120, 2.2), metal, n), m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(x, GY + 60, z0 + 7 + i * 14); bars.setMatrixAt(i, m4); } bars.castShadow = true; bars.userData.noSolid = true; LV.add(bars);
  box(x - 2, x + 2, GY + 112, GY + 116, z0, z1, metal, { col: false }); box(x - 2, x + 2, GY + 8, GY + 11, z0, z1, metal, { col: false });
}
function townZone(id) {
  if (id === 'park') {
    // the park's sides: railings (they had only an invisible wall, and nothing past it)
    townRailing(-336, 1664, 3726); townRailing(3496, 1664, 3726);
    TOWN_WALL(-346, -336, 1600, 3760); TOWN_WALL(3496, 3506, 1600, 3760);
  }
  if (id === 'school') {
    // the school's street, at both ends: water barriers across it, and the town carrying on past them
    townBarriers(-310, 3740, 4300, -1); townBarriers(3470, 3740, 4300, 1);
    TOWN_WALL(-346, -337, 3700, 4330); TOWN_WALL(3497, 3506, 3700, 4330);
    // the street carries on a little at its own level before the town's begins
    const asph = new THREE.MeshStandardMaterial({ color: 0x45474c, roughness: .92 }), pave = new THREE.MeshStandardMaterial({ color: 0xb0aca4, roughness: .9 });
    for (const [a, b] of [[-560, -340], [3500, 3610]]) { box(a, b, GY - 22, GY - 12, 3900, 4180, asph, { col: false, cast: false }); box(a, b, GY - 10, GY, 3740, 3900, pave, { col: false, cast: false }); box(a, b, GY - 10, GY, 4180, 4300, pave, { col: false, cast: false }); }
  }
  if (id === 'road') { TOWN_WALL(-340, -320, 646, 1700); TOWN_WALL(3433, 3445, 646, 1700); }
  if (id === 'yard') { TOWN_WALL(3506, 3516, -480, 700); TOWN_WALL(1460, 3516, -476, -466); }
}
