# B1821: the trains made in Blender from code: the older orange ones after a sheet of side, front and rear views: a wedge of a
# nose, a dark screen between orange cheeks that narrows in a V to the pocket of the coupling, slanting lamps, orange doors in
# one dark band of windows, a grey roof with boxes (as electric trains and, with radiators and exhausts on the roof
# in place of the current collector, as diesel ones), and the new ones with a long sharp slope, a red panel under the
# windscreen and pale slashes across the black behind the cab. No operator's name, number or logo.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/train.py -- --out public/models/train.glb
#
# In the file: FlirtCab, FlirtMid, SkodaCab, SkodaMid (the names of the kinds in public/trains-rules.js); FlirtMid_elec and
# FlirtMid_dies stand on the roof; <cab>_lamp_* are the lenses, which trains-art.js draws white or red. lod1_ and lod2_ too.
# The flirt is 18.6 m long here; trains-art.js draws it out or in beyond 5.2 m from its middle, so nothing may span that.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from transitkit import *

LOOKS = {
    'Flirt': dict(L=18.6, doors=(4.3, -4.3), nose=2.6, bogie=6.9, win=(1.72, 2.72), band=(1.58, 2.88), door='paint',
                  rake=((.28, .36, .92), (.58, .05, 1.02), (1.10, .0, 1.08), (1.62, .05, 1.08), (2.30, .38, 1.04), (3.05, .84, .97), (3.55, 1.32, .88), (3.88, 1.92, .74), (4.0, 2.75, .5))),
    'Skoda': dict(L=26.4, doors=(5.4, -6.2), nose=3.4, bogie=8.98, win=(1.55, 2.75), band=(1.22, 3.14), door='door',
                  rake=((.28, .50, .88), (.58, .08, .98), (1.02, .0, 1.02), (1.62, .20, 1.0), (2.30, .92, .97), (3.05, 1.72, .92), (3.55, 2.26, .84), (3.88, 2.80, .68), (4.0, 3.4, .5)))}
WIDE = (1.28, 1.41, 1.41, 1.41, 1.41, 1.40, 1.33, 1.12, .84)

def car(kind, cab, detail):
    skoda = kind == 'Skoda'; k = LOOKS[kind]; H = k['L'] / 2; N = k['nose']; g, lamps = Geo(), Geo()
    lv = [Level(z, w, (H - d, .20, .36) if cab else (H - .3, 0, .04), (-H + .3, 0, .04), (H - N - max(0, d - N + .5), t) if cab else None) for (z, d, t), w in zip(k['rake'], WIDE)]
    hull = Hull(lv, detail)
    shell = hull.shell(lambda i, w: 'dark' if i == 0 or i == 1 and not skoda and w == 'side' else 'grey' if i >= (7 if skoda else 6) else 'paint', cap='grey')
    e = Ends(shell, g) if cab else None; bends = [H - N] if cab else []
    f = Flank(hull, g, bends); fy, ry = (H - N + .10 if cab else H - .36), -H + .36
    lo, hi = k['band']; f.rect('black', fy, ry, lo, hi, .005)
    if skoda: f.rect('black', fy, ry, .60, .66, .005)
    # wide panes between the doors, the doors of two leaves with a tall pane each
    y0, y1 = k['win']; stops = sorted([(d + .92, d - .92) for d in k['doors']], reverse=True); a = H - N - (.1 if not skoda else .9) if cab else H - .7; spans = []
    for d0, d1 in stops: spans.append((a, d0)); a = d1
    spans.append((a, -H + .7))
    for a, b in spans:
        if a - b < .5: continue
        cut = [5.24] if not skoda and a > 5.24 > b else [-5.24] if not skoda and a > -5.24 > b else []
        for p, q in ([(a, cut[0]), (cut[0], b)] if cut and min(a - cut[0], cut[0] - b) > .3 else [(a, b)]):
            n = max(1, round((p - q) / (1.72 if not detail else 99 if detail == 2 else 3.6))); w = (p - q) / n
            for i in range(n): f.rect('glass', p - i * w - .06, p - (i + 1) * w + .06, y0, y1, .011, r=.10 if not detail else 0)
    for y in k['doors']:
        f.rect('black', y - .84, y + .84, .58, 2.98, .009)
        for s in (1, -1):
            c = y + s * .39; f.rect(k['door'], c - .365, c + .365, .62, 2.90, .015, r=.04 if not detail else 0); f.rect('glass', c - .20, c + .20, 1.30, 2.66, .021, r=.07 if not detail else 0)
        if not detail: f.block('yellow', y, .56, 1.6, .06, .04); f.block('teal', y + 1.0 if skoda else y - 1.0, 1.35, .10, .10, .02)
        else: f.rect('yellow', y - .8, y + .8, .53, .59, .02)
    # under the floor: bogies in the open, boxes of gear between them
    for y in (k['bogie'], -k['bogie']):
        if detail < 2:
            for s in (1, -1):
                for u in (1.15, -1.15):
                    w = wheel(.42, .30, .12, seg=16, detail=1); i = len(g.verts); g.verts += [Vector((s * (p.x + 1.0), y + u + p.y, p.z + .42)) for p in w.verts]
                    g.faces += [(tuple(j + i for j in (t if s > 0 else reversed(t))), 'dark' if m == 'tyre' else 'grey') for t, m in w.faces]
                bar(g, 'dark', (s * 1.14, y - 1.45, .46), (s * 1.14, y + 1.45, .46), .10, .20)
        box(g, 'well', 0, y, .12, 1.7, 2.9, .40)
    for y in ((3.0, .2, -2.8) if not skoda else (5.4, 2.6, -.4, -3.4, -6.0)):
        slab(g, [[(q * (1.24 if z else 1.16), y + s, .16 + z * .16) for q, s in ((-1, -1.2), (1, -1.2), (1, 1.2), (-1, 1.2))] for z in (0, 1)], 'dark')
    # the gangways
    way = [(-1, -H + .3)] + ([] if cab else [(1, H - .3)])
    for s, y in way: bellows(g, hull, y, s, detail, long=.44, w=1.14, top=3.40, foot=.60, mats=('black', 'dark'))
    # the roof: long covers of the air conditioning along both kinds
    r = [(H - N - 1.2, 1.2), (-1.2, -H + 1.0)] if cab else [(-3.2, -H + 1.0)]
    if not skoda: r = [(4.9, 2.2), (1.9, .9), (-.6, -2.6), (-3.0, -4.9)] if cab else []
    for a, b in r: roofbox(g, a, b, 'grey', detail)
    if skoda and not cab: pantograph(g, 3.6, 4.0, min(detail, 1), 1.15); roofbox(g, 1.6, -1.8, 'dark', detail)
    if cab: (sharp if skoda else round_)(e, g, lamps, hull, f, H, N, detail)
    if e: e.done()
    shell.extend(g); return shell, lamps

def roofbox(g, a, b, mat, detail, w=.84, z=3.97, h=.24):
    rows = [[g.add((x, y, q)) for x, q in ((w, z), (w - .10, z + h * k), (-w + .10, z + h * k), (-w, z))] for y, k in ((a, .05), (a - .4, 1), (b + .4, 1), (b, .05))]
    for p, q in zip(rows, rows[1:]):
        for j in range(3): g.face((p[j], p[j + 1], q[j + 1], q[j]), mat, away=(0, (a + b) / 2, 3.4))
    if not detail:
        n = max(2, round((a - b) / 1.1))
        for i in range(n):
            y = a - .6 + (b - a + 1.2) * (i + .5) / n
            for s in (1, -1): slab(g, [[(s * (w - .115 + d), y + u, z + .04 + v) for u, v in ((-.22, 0), (.22, 0), (.22, .13), (-.22, .13))] for d in (0, .075)], 'black')

def round_(e, g, lamps, hull, f, H, N, detail):
    """The older train after its sheet: a dark screen between bright cheeks, wide at the roof, narrowing in a V down to a black
    pocket with the coupling, slanting lamps beside its foot, a charcoal plough, a side window that leans with the nose."""
    Y = H + .3
    if detail == 2:                                       # only the mask, the pane and the lamps
        e.end(1, Y, 'black', [(-1.04, 2.9, 3.8), (-.56, 1.16, 3.9), (.56, 1.16, 3.9), (1.04, 2.9, 3.8)], .02, deep=3.4, facing=.1)
        e.end(1, Y, 'screen', [(-.94, 2.8, 3.36), (-.74, 2.06, 3.36), (.74, 2.06, 3.36), (.94, 2.8, 3.36)], .04, deep=3.4, facing=.1)
        lens = Ends(e.src, lamps); lens.end(1, Y, 'lamp', [(.63, 1.30, 1.50), (1.18, 1.50, 1.72)], .04, True, deep=3); lens.done(); return
    e.end(1, Y, 'black', [(-1.12, 3.18, 3.60), (-1.0, 2.68, 3.84), (-.56, 1.16, 3.95), (.56, 1.16, 3.95), (1.0, 2.68, 3.84), (1.12, 3.18, 3.60)], .010, deep=3.4, facing=.02)
    e.end(1, Y, 'screen', [(-.98, 2.94, 3.30), (-.90, 2.60, 3.36), (-.74, 2.06, 3.38), (.74, 2.06, 3.38), (.90, 2.60, 3.36), (.98, 2.94, 3.30)] if not detail else [(-.95, 2.8, 3.36), (-.74, 2.06, 3.36), (.74, 2.06, 3.36), (.95, 2.8, 3.36)], .017, deep=3.4, facing=.1)
    # the cab's side window: a black shape that leans with the nose and runs into the band
    b = H - N
    e.side('black', [(b - .1, 1.58, 2.88), (b + .20, 1.80, 3.00), (b + .95, 1.86, 3.04), (b + 1.45, 1.90, 2.62), (b + 1.98, 1.93, 2.02)], .010, deep=1.6, facing=.02)
    e.side('dark', [(b - .12, .28, 1.10), (b + .10, .28, 1.09), (b + .75, .28, .82), (H - .30, .28, .80)], .008, deep=1.6, facing=.02)
    e.side('glass', [(b + .36, 1.94, 2.90), (b + .92, 1.96, 2.92), (b + 1.36, 1.98, 2.56), (b + 1.74, 1.99, 2.12)] if not detail else [(b + .3, 1.94, 2.9), (b + 1.0, 1.96, 2.86), (b + 1.7, 1.99, 2.14)], .017, deep=1.6)
    lens = Ends(e.src, lamps)
    lens.end(1, Y, 'lamp', [(.63, 1.30, 1.42), (.74, 1.31, 1.60), (1.02, 1.42, 1.66), (1.20, 1.60, 1.70)], .022, True, deep=3, facing=.02)
    lens.done()
    e.end(1, Y, 'black', [(.54, 1.20, 1.36), (.68, 1.22, 1.68), (1.06, 1.34, 1.74), (1.34, 1.62, 1.78)], .014, True, facing=.02)
    e.end(1, Y, 'dark', [(-1.36, .28, .80), (-.5, .28, .72), (.5, .28, .72), (1.36, .28, .80)], .008, deep=3.4, facing=.02)
    e.end(1, Y, 'well', [(-.50, .46, 1.18), (.50, .46, 1.18)], .014)
    box(g, 'grey', 0, H + .05, .70, .40, .34, .30, .03); box(g, 'dark', 0, H + .16, .78, .22, .30, .14, .02)
    if detail: return
    e.end(1, Y, 'dark', [(-.96, 3.42, 3.45), (.96, 3.42, 3.45)], .022, deep=3.4)
    bar(g, 'black', (.10, H - .10, 1.98), (-.52, H - .22, 2.22), .03)
    for s in (1, -1): bar(g, 'dark', (s * .30, H + .06, .84), (s * .42, H - .02, .62), .05)
    # low plough under the bumper
    slab(g, [[(-1.05, H - 1.3, z), (1.05, H - 1.3, z), (.80, y, z), (-.80, y, z)] for z, y in ((.14, H - .62), (.32, H - .40))], 'dark')

def sharp(e, g, lamps, hull, f, H, N, detail):
    """The new train: a long slope, black to the rails, a red panel, slashes across the flank."""
    Y = H + .3; b = H - N
    if detail == 2:
        e.end(1, Y, 'black', [(-1.02, .50, 3.62), (1.02, .50, 3.62)], .02, deep=3.8, facing=.1)
        e.end(1, Y, 'screen', [(-.84, 1.82, 3.4), (.84, 1.82, 3.4)], .04, deep=3.8, facing=.2); e.end(1, Y, 'red', [(-1.0, 1.36, 1.62), (1.0, 1.36, 1.62)], .04, facing=.3)
        e.side('black', [(b - .1, 1.22, 3.14), (b + 1.2, 1.22, 2.62), (H - .45, 1.22, 1.5)], .02, deep=1.6)
        lens = Ends(e.src, lamps); lens.end(1, Y, 'lamp', [(.60, 1.08, 1.18), (1.05, 1.12, 1.34)], .04, True, deep=3); lens.done(); return
    e.end(1, Y, 'black', [(-1.02, 1.62, 3.62), (0, 1.60, 3.70), (1.02, 1.62, 3.62)], .008, deep=3.8, facing=.1)
    e.end(1, Y, 'screen', [(-.88, 1.90, 3.30), (-.78, 1.80, 3.42), (0, 1.76, 3.46), (.78, 1.80, 3.42), (.88, 1.90, 3.30)] if not detail else [(-.84, 1.82, 3.4), (.84, 1.82, 3.4)], .015, deep=3.8, facing=.2)
    e.end(1, Y, 'red', [(-1.04, 1.36, 1.62), (0, 1.33, 1.60), (1.04, 1.36, 1.62)], .012, facing=.3)
    e.end(1, Y, 'black', [(-1.08, .50, 1.36), (1.08, .50, 1.36)], .008, facing=.3)
    lens = Ends(e.src, lamps); lens.end(1, Y, 'lamp', [(.60, 1.10, 1.17), (.80, 1.08, 1.26), (1.05, 1.14, 1.34)], .018, True, deep=3); lens.done()
    # the black of the windows runs out into a wedge towards the lamps, the slashes lie across it
    e.side('black', [(b - .1, 1.22, 3.14), (b + 1.2, 1.22, 2.62), (H - .55, 1.22, 1.62), (H - .35, 1.22, 1.30)], .008, deep=1.6)
    for mat, y, z, u, v, t in (('white', b - 3.4, 2.62, H - 1.0, 1.36, .46), ('white', b - 1.6, 2.86, H - 1.1, 1.92, .28), ('teal', b - 3.8, 2.10, b + 1.2, 1.34, .22)):
        e.side(mat, [(y, z, z + t), (u, v, v + .05)], .016, deep=1.6)
    if detail: return
    e.end(1, Y, 'dark', [(-.42, .56, .96), (.42, .56, .96)], .013); e.end(1, Y, 'grey', [(-.42, .74, .77), (.42, .74, .77)], .018)
    box(g, 'grey', 0, H - .02, .36, .30, .50, .24, .03)

def electric(detail):
    g = Geo(); pantograph(g, 1.6, 4.0, min(detail, 1), 1.15); roofbox(g, 5.0, 3.0, 'dark', detail); roofbox(g, -1.0, -5.0, 'grey', detail); return g
def diesel(detail):
    """Radiators with their fans, two exhausts, a tank."""
    g = Geo(); roofbox(g, 5.0, .9, 'dark', detail, .92, 3.95, .34); roofbox(g, -.9, -5.0, 'dark', detail, .92, 3.95, .34)
    if detail < 2:
        for y in (4.0, 2.95, 1.9, -1.9, -2.95, -4.0):
            c = [g.add((.40 * math.cos(math.pi * i / 6), y + .40 * math.sin(math.pi * i / 6), 4.30)) for i in range(12)]; g.face(c, 'black', out=(0, 0, 1))
            if not detail:
                for q in (0, math.pi / 2): bar(g, 'grey', (-.38 * math.cos(q), y - .38 * math.sin(q), 4.305), (.38 * math.cos(q), y + .38 * math.sin(q), 4.305), .05, .02)
        for x in (.45, -.45): box(g, 'grey', x, 0, 3.95, .24, .34, .52); box(g, 'black', x, 0, 4.47, .16, .26, .012)
    return g

if __name__ == '__main__':
    clear(); out = {}
    for d in (0, 1, 2):
        p = ('', 'lod1_', 'lod2_')[d]
        for kind in LOOKS:
            out['%sCab_%s' % (kind, p)], out['%sCab_%slamp_' % (kind, p)] = car(kind, True, d); out['%sMid_%s' % (kind, p)], _ = car(kind, False, d)
        out['FlirtMid_%selec_' % p], out['FlirtMid_%sdies_' % p] = electric(d), diesel(d)
    write('B1821', out)
