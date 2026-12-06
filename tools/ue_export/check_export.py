"""Check an export: counts, bounds of every .glb against the colliders, and a top-down / side picture.

    python3 tools/ue_export/check_export.py <exportDir> [out.png]
"""
import json, os, struct, sys

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle

D = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(D, 'check.png')
W = json.load(open(os.path.join(D, 'BN_World.json')))


def glb_meshes(path):
    """name -> (min xyz, max xyz) for every mesh's POSITION accessor (glTF min/max)."""
    b = open(path, 'rb').read()
    magic, ver, length = struct.unpack_from('<III', b, 0)
    assert magic == 0x46546C67, 'not a glb'
    jl, jt = struct.unpack_from('<II', b, 12)
    J = json.loads(b[20:20 + jl])
    out = {}
    nodes = {n.get('mesh'): n.get('name', '') for n in J.get('nodes', []) if 'mesh' in n}
    for i, m in enumerate(J.get('meshes', [])):
        lo, hi = [1e18] * 3, [-1e18] * 3
        for p in m['primitives']:
            a = J['accessors'][p['attributes']['POSITION']]
            lo = [min(lo[k], a['min'][k]) for k in range(3)]
            hi = [max(hi[k], a['max'][k]) for k in range(3)]
        out[nodes.get(i) or m.get('name', str(i))] = (lo, hi)
    return out, J


print('export of prototype', W['commit'], W['exported'])
print('counts', json.dumps(W['counts']))
# 1) every .glb: the marker where it should be, and the meshes inside the world's bounds
cols = W['colliders']
wb = [min(c['b'][0] if c['t'] == 'b' else c['x'] - c['r'] for c in cols), max(c['b'][1] if c['t'] == 'b' else c['x'] + c['r'] for c in cols),
      min(c['b'][2] if c['t'] == 'b' else c['y0'] for c in cols), max(c['b'][3] if c['t'] == 'b' else c['y1'] for c in cols),
      min(c['b'][4] if c['t'] == 'b' else c['zc'] - c['r'] for c in cols), max(c['b'][5] if c['t'] == 'b' else c['zc'] + c['r'] for c in cols)]
print('collider bounds x %.0f..%.0f  y %.0f..%.0f  z %.0f..%.0f' % tuple(wb))
problems = 0
files = [('slopes', os.path.join(D, 'BN_World_Slopes.glb'))] + [(r['part'], os.path.join(D, r['file'])) for r in W['refs']]
look = {}
for part, f in files:
    ms, J = glb_meshes(f)
    mk = [v for k, v in ms.items() if 'marker' in k.lower()]
    ok = len(mk) == 1 and all(abs((mk[0][0][k] + mk[0][1][k]) / 2 - (100, 50, 200)[k]) < .01 for k in range(3))
    lo = [min(v[0][k] for k, _ in enumerate(range(3)) for v in [x]) for x in []]
    real = {k: v for k, v in ms.items() if 'marker' not in k.lower()}
    lo = [min(v[0][k] for v in real.values()) for k in range(3)] if real else [0, 0, 0]
    hi = [max(v[1][k] for v in real.values()) for k in range(3)] if real else [0, 0, 0]
    imgs = len(J.get('images', []))
    look[part] = (lo, hi)
    flag = '' if ok else '  <-- MARKER WRONG'
    if not ok:
        problems += 1
    print('%-11s %5.1f MB  %3d meshes  %3d images  x %6.0f..%6.0f  y %5.0f..%5.0f  z %6.0f..%6.0f%s' % (part, os.path.getsize(f) / 1048576, len(real), imgs, lo[0], hi[0], lo[1], hi[1], lo[2], hi[2], flag))

# 2) colliders per place, and the ones that sit outside every place
from collections import Counter
print('colliders per place', dict(Counter(c['z'] for c in cols)))
print('lights per place', dict(Counter(L['z'] for L in W['lights'])), 'kinds', dict(Counter(L['type'] for L in W['lights'])))
print('sun', W.get('sun'))
print('problems:', problems)

# 3) picture: colliders from above (coloured by place) with each look's bounds dashed, and a side view of the house
ZC = {'kitchen': '#e8b86d', 'wall': '#d0805a', 'garage': '#8fa3b8', 'yard': '#6fa86a', 'road': '#5d5e66', 'park': '#8cc062', 'school': '#c98282', 'basement': '#9a7bb5', 'portal': '#5fc8c8', 'roof': '#b5876b', 'garden': '#a9c98c'}
bg = '#101318'
fig = plt.figure(figsize=(16, 10), facecolor=bg)
ax = fig.add_axes([.03, .05, .52, .9], facecolor=bg)
ax2 = fig.add_axes([.58, .45, .4, .5], facecolor=bg)
for c in sorted(cols, key=lambda c: c['b'][3] if c['t'] == 'b' else c['y1']):
    colr = ZC.get(c['z'], '#999')
    if c['t'] == 'b':
        x0, x1, y0, y1, z0, z1 = c['b']
        ax.add_patch(Rectangle((x0 / 100, z0 / 100), (x1 - x0) / 100, (z1 - z0) / 100, fc=colr, ec='none', alpha=.55))
        if -400 < z0 < 400 and z1 > -400:
            ax2.add_patch(Rectangle((x0 / 100, y0 / 100), (x1 - x0) / 100, (y1 - y0) / 100, fc=colr, ec='none', alpha=.35))
    else:
        ax.add_patch(Circle((c['x'] / 100, c['zc'] / 100), c['r'] / 100, fc=colr, ec='none', alpha=.55))
for part, (lo, hi) in look.items():
    ax.add_patch(Rectangle((lo[0] / 100, lo[2] / 100), (hi[0] - lo[0]) / 100, (hi[2] - lo[2]) / 100, fc='none', ec='#ffffff', lw=.6, ls='--', alpha=.5))
for L in W['lights']:
    ax.plot(L['p'][0] / 100, L['p'][2] / 100, '.', color='#fff3a0', ms=3)
for s in W['warps']:
    ax.plot(s['p'][0] / 100, s['p'][2] / 100, 'x', color='#ff5fa0', ms=5)
ax.set_xlim(wb[0] / 100 - 1, wb[1] / 100 + 1); ax.set_ylim(wb[5] / 100 + 1, wb[4] / 100 - 1); ax.set_aspect('equal')
ax.tick_params(colors='#8a8f99', labelsize=8)
ax.set_title('Export check: %d colliders (top view, m), lights = dots, named spots = x, look bounds dashed' % len(cols), color='#eae6dc', fontsize=10, loc='left')
ax2.set_xlim(-7, 16); ax2.set_ylim(-4.2, 8.5); ax2.set_aspect('equal'); ax2.tick_params(colors='#8a8f99', labelsize=8)
ax2.set_title('House side view (colliders with z in -4..4 m)', color='#eae6dc', fontsize=10, loc='left')
fig.savefig(OUT, dpi=110, facecolor=bg)
print('picture', OUT)
