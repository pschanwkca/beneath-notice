// GPU allocation tracker (test only): sums bytes held in textures, buffers and renderbuffers.
(() => {
  const BPP = { 0x8058: 4, 0x881A: 8, 0x8814: 16, 0x8051: 4, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822E: 4, 0x822F: 4, 0x8230: 8, 0x88F0: 4, 0x81A6: 4, 0x8CAC: 4, 0x81A5: 2, 0x8C43: 4, 0x8D62: 2, 0x8C3A: 4, 0x8C41: 3 };
  const bppOf = (ifmt, type) => BPP[ifmt] || (type === 0x140B || type === 0x8D61 ? 8 : type === 0x1406 ? 16 : 4);
  const G = window.__GM = { tex: new Map(), buf: new Map(), rb: new Map(), peakMB: 0 };
  const total = () => { let t = 0; for (const m of [G.tex, G.buf, G.rb]) for (const v of m.values()) t += typeof v === 'number' ? v : Object.values(v).reduce((a, b) => a + b, 0); return t; };
  G.mb = () => { const t = total() / 1048576; if (t > G.peakMB) G.peakMB = t; return +t.toFixed(1); };
  G.split = () => { const s = m => { let t = 0; for (const v of m.values()) t += typeof v === 'number' ? v : Object.values(v).reduce((a, b) => a + b, 0); return +(t / 1048576).toFixed(1); }; return { tex: s(G.tex), buf: s(G.buf), rb: s(G.rb), nTex: G.tex.size, nBuf: G.buf.size }; };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype;
    const o = {}; for (const k of ['bindTexture', 'activeTexture', 'texImage2D', 'texStorage2D', 'texImage3D', 'texStorage3D', 'deleteTexture', 'bindBuffer', 'bufferData', 'deleteBuffer', 'bindRenderbuffer', 'renderbufferStorage', 'renderbufferStorageMultisample', 'deleteRenderbuffer', 'generateMipmap']) o[k] = P[k];
    const cur = (gl) => gl.__u || (gl.__u = { unit: 0, tex: {}, buf: {}, rb: null });
    P.activeTexture = function (u) { cur(this).unit = u; return o.activeTexture.call(this, u); };
    P.bindTexture = function (t, x) { cur(this).tex[cur(this).unit + ':' + t] = x; return o.bindTexture.call(this, t, x); };
    const texOf = (gl, target) => { const tt = (target >= 0x8515 && target <= 0x851A) ? 0x8513 : target; return cur(gl).tex[cur(gl).unit + ':' + tt]; };
    const setT = (gl, target, level, bytes) => { const t = texOf(gl, target); if (!t) return; const r = G.tex.get(t) || {}; r[target + ':' + level] = bytes; G.tex.set(t, r); };
    P.texImage2D = function (...a) { try { const [target, level, ifmt] = a; let w, h, type; if (a.length >= 8) { w = a[3]; h = a[4]; type = a[7]; } else { const s = a[5]; w = s.videoWidth || s.naturalWidth || s.width; h = s.videoHeight || s.naturalHeight || s.height; type = a[4]; } setT(this, target, level, w * h * bppOf(ifmt, type)); } catch (e) { } return o.texImage2D.apply(this, a); };
    P.texStorage2D = function (target, levels, ifmt, w, h) { try { let b = 0, W = w, H = h; for (let i = 0; i < levels; i++) { b += W * H * bppOf(ifmt); W = Math.max(1, W >> 1); H = Math.max(1, H >> 1); } const faces = target === 0x8513 ? 6 : 1; setT(this, target, 'S', b * faces); } catch (e) { } return o.texStorage2D.apply(this, arguments); };
    if (o.texStorage3D) P.texStorage3D = function (target, levels, ifmt, w, h, d) { try { setT(this, target, 'S3', w * h * d * bppOf(ifmt) * (levels > 1 ? 1.34 : 1)); } catch (e) { } return o.texStorage3D.apply(this, arguments); };
    if (o.texImage3D) P.texImage3D = function (target, level, ifmt, w, h, d) { try { setT(this, target, '3:' + level, w * h * d * bppOf(ifmt, arguments[8])); } catch (e) { } return o.texImage3D.apply(this, arguments); };
    P.generateMipmap = function (target) { try { const t = texOf(this, target); const r = t && G.tex.get(t); if (r && r[target + ':0']) r[target + ':mip'] = r[target + ':0'] / 3; } catch (e) { } return o.generateMipmap.call(this, target); };
    P.deleteTexture = function (t) { G.tex.delete(t); return o.deleteTexture.call(this, t); };
    P.bindBuffer = function (t, b) { cur(this).buf[t] = b; return o.bindBuffer.call(this, t, b); };
    P.bufferData = function (t, d, u) { try { const b = cur(this).buf[t]; if (b) G.buf.set(b, typeof d === 'number' ? d : (d ? d.byteLength : 0)); } catch (e) { } return o.bufferData.apply(this, arguments); };
    P.deleteBuffer = function (b) { G.buf.delete(b); return o.deleteBuffer.call(this, b); };
    P.bindRenderbuffer = function (t, r) { cur(this).rb = r; return o.bindRenderbuffer.call(this, t, r); };
    P.renderbufferStorage = function (t, f, w, h) { const r = cur(this).rb; if (r) G.rb.set(r, w * h * bppOf(f)); return o.renderbufferStorage.apply(this, arguments); };
    if (o.renderbufferStorageMultisample) P.renderbufferStorageMultisample = function (t, s, f, w, h) { const r = cur(this).rb; if (r) G.rb.set(r, w * h * bppOf(f) * Math.max(1, s)); return o.renderbufferStorageMultisample.apply(this, arguments); };
    P.deleteRenderbuffer = function (r) { G.rb.delete(r); return o.deleteRenderbuffer.call(this, r); };
  }
})();
