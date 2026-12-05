window.__nh = {
  async run(n, until) { const b = window.__bn; for (let i = 0; i < n; i++) { b.step(6); if (until && until()) return i; } return -1; },
  last() { const d = window.__bn.MH.deaths; const e = d[d.length - 1]; return e ? { name: e.name, why: e.why, by: e.by } : null; },
  revive() { const b = window.__bn; for (const C of b.party) if (C.frozen) b.toyRevive(C, false, b.leader); },
  async fresh() { await new Promise(r => setTimeout(r, 3300)); const b = window.__bn; for (let i = 0; i < 120 && (b.state !== 'play' || b.leader.frozen); i++) { if (b.state === 'cine' && b.filmEnd) b.filmEnd(); b.step(6); } const L = b.leader; L.mhz = null; L.vel.set(0, 0, 0); L.tumble = 0; L.climbing = false; L.mantle = null; return L; }
};
1
