(()=>{ const b=window.__bn, T=b.THREE, r=b.renderer, s=b.scene; const P=window.__TOP;
for (const Z of b.ZL) if (Z.id!=='basement') { Z.lv.visible=true; if(Z.fx) Z.fx.visible=true; }
const fog=s.fog; s.fog=null; const W=1600, H=Math.round(1600*(P.z1-P.z0)/(P.x1-P.x0)); r.setSize(W,H,false);
const oc=new T.OrthographicCamera(P.x0,P.x1,-P.z0,-P.z1,1,30000); oc.position.set(0,12000,0); oc.up.set(0,0,-1); oc.lookAt(0,0,0);
// (look down with -z up: screen x = world x, screen y = -world z... use a matrix: just set rotation)
oc.rotation.set(-Math.PI/2,0,0); oc.updateMatrixWorld(); oc.left=P.x0; oc.right=P.x1; oc.top=-P.z0; oc.bottom=-P.z1; oc.updateProjectionMatrix();
const amb=new T.AmbientLight(0xffffff,1.2); s.add(amb); const exp=r.toneMappingExposure; r.toneMappingExposure=1;
r.render(s,oc); const url=r.domElement.toDataURL('image/png'); s.remove(amb); s.fog=fog; r.toneMappingExposure=exp; return url; })()
