(async()=>{ const b=window.__bn; const out={}; const P = window.__PROBES;
for (const [name,x,y,z,dx,dz] of P) { const C=b.leaderC; C.pos.set(x,y,z); C.vel.set(0,0,0); if (C.disp) C.disp.copy(C.pos); b.step(5);
  const yaw = Math.atan2(-dx,-dz); let mx=-1e9, last=null, jumps=0; b.keys.KeyW=true; b.keys.ShiftLeft=true;
  for (let i=0;i<900;i++){ b.camO.yaw=yaw; if (i%40===20) { b.keys.Space=true; } if (i%40===24) b.keys.Space=false; b.step(1); const p=C.pos.x*dx+C.pos.z*dz; if (last!==null && Math.abs(p-last)>60) jumps++; last=p; mx=Math.max(mx,p); }
  b.keys.KeyW=false; b.keys.ShiftLeft=false; out[name]=[C.pos.toArray().map(Math.round), Math.round(mx), jumps]; }
return out; })()
