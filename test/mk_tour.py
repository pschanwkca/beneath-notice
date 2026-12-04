import json, sys
# a tour of every chapter: at each checkpoint a player's-eye view (behind, low) and a wider one
GY = -20
T = {
 'basement': [[-22, 92, -192], [0, 21, -206], [125, 0, -150], [236, 0, 232], [-282, 0, 226]],
 'kitchen': [[-286, 0, -100], [-100, 13, -192], [-130, 0, 86], [191, 0, -190], [260, 0, 190], [340, 0, -10], [640, 0, 60], [600, 300, 60], [300, 0, -400]],
 'garage': [[978, GY, -196], [1172, GY + 80, -232], [1400, GY, 100], [1200, GY, 200]],
 'yard': [[1480, GY, 105], [1900, GY, 112], [2420, -8, 100], [2900, -8, 300], [2600, -8, 140], [3300, GY, -200]],
 'road': [[2620, GY, 690], [1940, GY, 740], [2060, -35, 1150], [2060, GY, 1580], [600, GY, 1580], [3300, GY, 700]],
 'park': [[2060, GY, 1760], [1880, GY, 2300], [2060, GY, 2760], [2120, GY + 121, 2990], [2060, GY, 3560], [400, GY, 2600], [3200, GY, 3200]],
 'school': [[2060, GY, 3800], [2060, GY, 4345], [2380, GY, 5040], [2470, GY, 5240], [1500, GY, 4600], [3000, GY, 4100]],
 'roof': [[820, 552, 30], [564, 585.5, -151], [300, 683, 0], [880, 568, 0], [1100, 393, 60]],
 'garden': [[690, 0, -650], [-412, GY, -300], [-412, GY, 450], [300, GY, -760], [1200, GY, -800], [400, GY, 500]],
}
lv = sys.argv[1]
steps = [{"eval": "(async()=>{ const b=window.__bn; window.__NODET=true; document.getElementById('chaps').hidden=true; await b.startChapter('%s'); for(let i=0;i<160 && b.state!=='play';i++) await new Promise(r=>setTimeout(r,250)); b.step(10); for (const el of document.body.children) if (!el.querySelector('canvas') && el.tagName!=='CANVAS') el.style.visibility='hidden'; return 1; })()" % lv}]
cps = T[lv]
for i, p in enumerate(cps):
    q = cps[(i + 1) % len(cps)]
    dx, dz = q[0] - p[0], q[2] - p[2]; L = max(1, (dx * dx + dz * dz) ** .5); dx, dz = dx / L, dz / L
    steps.append({"eval": "(()=>{ const b=window.__bn, C=b.leaderC; C.pos.set(%s); C.vel.set(0,0,0); b.step(25); return 1; })()" % ','.join(map(str, p))})
    cam = [p[0] - dx * 48, p[1] + 16, p[2] - dz * 48]; tg = [p[0] + dx * 120, p[1] + 6, p[2] + dz * 120]
    steps.append({"eval": "(()=>{ window.__CAMO={p:[%s],t:[%s]}; return 1; })()" % (','.join(f'{v:.0f}' for v in cam), ','.join(f'{v:.0f}' for v in tg))})
    steps += [{"frame": 1}, {"frame": 1}, {"shot": f"tour_{lv}_{i}a"}]
    cam = [p[0] - dx * 160 + dz * 60, p[1] + 90, p[2] - dz * 160 - dx * 60]; tg = [p[0] + dx * 100, p[1], p[2] + dz * 100]
    steps.append({"eval": "(()=>{ window.__CAMO={p:[%s],t:[%s]}; return 1; })()" % (','.join(f'{v:.0f}' for v in cam), ','.join(f'{v:.0f}' for v in tg))})
    steps += [{"frame": 1}, {"frame": 1}, {"shot": f"tour_{lv}_{i}b"}]
json.dump(steps, open(f'test/steps_tour_{lv}.json', 'w'))
print(len(cps))
