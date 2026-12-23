# B1821: the intercity coach made in Blender from code: a high floor over the luggage, so the windows are one dark band high
# up, a windscreen from the knee to the roof, mirrors like the feelers of an insect hanging ahead of it, hatches along the
# hold, two axles behind, round lamps in slanting hollows. The colours are those of the game's own companies
# (public/coach-art.js): paint and stripe. No maker's or operator's name.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/coach.py -- --out public/models/coach.glb
#
# In the file: Coach_*, Coach_lod1_*, Coach_lod2_* and wheel_*.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from transitkit import *
from bus import windows

H, R, ARCH = 6.8, .50, .60
AXLES = (4.10, -3.50, -4.75); DOOR = 5.55
LEVELS = [Level(z, w, (H - d, bow, r), (-H + e, .03, .22)) for z, w, d, bow, r, e in (
    (.26, 1.17, .16, .15, .26, .14), (.42, 1.255, .03, .15, .30, .03), (1.10, 1.275, .0, .15, .32, .0), (1.78, 1.272, .05, .15, .32, .02),
    (2.95, 1.262, .26, .13, .30, .12), (3.32, 1.235, .42, .11, .30, .20), (3.60, 1.10, .68, .09, .32, .38), (3.70, .88, 1.05, .06, .32, .66))]

def coach(detail):
    hull = Hull(LEVELS, detail); g = Geo()
    shell = hull.shell(lambda i, w: 'black' if i == 3 else 'paint', cap='paint')
    e = Ends(shell, g) if detail < 2 else None
    base = arches(shell, [(y, R) for y in AXLES], ARCH, seg=20 if not detail else 10) if detail < 2 else shell
    f = Flank(hull, g); fy, ry = H - .62, -H + .30; holes = [(y, R) for y in AXLES]
    # the long dark band, its foot running up behind in a sweep of the stripe's colour
    f.rect('black', fy, ry, 1.80, 3.14, .005)
    f.rect('stripe', fy, ry + 1.5, 1.72, 1.80, .007)
    f.poly('stripe', [(ry + 1.52, 1.72), (ry + 1.52, 1.80), (ry + .70, 3.14), (ry + .20, 3.14), (ry + 1.05, 1.72)], .012)
    f.poly('paint', [(ry, 1.78), (ry + .98, 1.78), (ry + .20, 3.14), (ry, 3.14)], .011)
    for s, a in ((1, DOOR - .60), (-1, fy - .05)):
        for p, q in windows([(a, ry + 1.72)], 1.72 if not detail else 99 if detail == 2 else 3.4):
            f.rect('glass', p - .02, q + .02, 1.90, 3.04, .011, r=.05 if not detail else 0, sides=(s,))
    if not detail: f.poly('glass', [(ry + 1.62, 1.92), (ry + 1.62, 3.04), (ry + .96, 3.04)], .0125)
    # the door, all glass, by the front axle
    s = (1,); f.rect('black', DOOR - .48, DOOR + .48, .42, 3.02, .012, sides=s); f.rect('glass', DOOR - .40, DOOR + .40, .62, 2.92, .017, r=.08 if not detail else 0, sides=s)
    if not detail:
        f.block('grey', DOOR - .30, 1.35, .04, .75, .05, s)
        # the hold: three hatches a side with a handle each, a seam round the engine and the tank
        for y0, y1 in ((3.35, 1.42), (1.38, -.55), (-.59, -2.75)):
            for y in (y0, y1): f.rect('seam', y - .007, y + .007, .50, 1.62, .008)
            f.rect('seam', y0, y1, 1.61, 1.625, .008); f.rect('seam', y0, y1, .495, .51, .008); f.block('black', (y0 + y1) / 2, .60, .24, .05, .012)
        f.rect('black', -5.50, -6.25, .72, 1.40, .008); [f.rect('grey', -5.55, -6.20, z, z + .025, .012) for z in (.80, .92, 1.04, 1.16, 1.28)]
        f.strip('dark', fy, ry, .40, .47, .006, holes, ARCH + .02)
        for y in (3.4, 1.4, -.6, -2.0): f.block('amber', y, .55, .12, .05, .012)
        n = 14; pts = [(math.cos(a), math.sin(a)) for a in (math.radians(-6 + 192 * i / n) for i in range(n + 1))]
        for y in AXLES:
            for (c0, s0), (c1, s1) in zip(pts, pts[1:]): f.poly('black', [(y + c0 * ARCH, R + s0 * ARCH), (y + c0 * (ARCH + .04), R + s0 * (ARCH + .04)), (y + c1 * (ARCH + .04), R + s1 * (ARCH + .04)), (y + c1 * ARCH, R + s1 * ARCH)], .012)
    front(e, g, detail); back(e, g, detail)
    # on the roof: the cooler ahead of the middle, two hatches
    if detail < 2:
        box(g, 'roof', 0, 1.0, 3.68, 1.62, 2.6, .17, .10); box(g, 'roof', 0, -2.6, 3.68, .9, .9, .07, .04); box(g, 'roof', 0, 3.9, 3.68, .8, .8, .07, .04)
        if not detail:
            for x in (-.4, .4):
                for y in (.5, 1.5): g.face([g.add((x + .26 * math.cos(math.pi * i / 5), y + .26 * math.sin(math.pi * i / 5), 3.855)) for i in range(10)], 'black', out=(0, 0, 1))
    if detail == 1: drum(g, AXLES, R, .31, 1.10)
    if detail == 2:
        for y in AXLES: f.poly('black', [(y - .5, .04), (y + .5, .04), (y + .5, .82), (y - .5, .82)], .02)
    if e: e.done()
    base.extend(g); return base

def front(e, g, detail):
    Y = H + .3
    slab(g, [[(-1.06, y, 2.95), (1.06, y, 2.95), (1.06, y, 3.25), (-1.06, y, 3.25)] for y in (H - .70, H - .235)], 'black')
    ears(g, detail)
    if detail == 2:
        g.face([g.add((x, H + .02 - max(0, z - 1.7) * .19, z)) for x, z in ((-1.04, 1.32), (1.04, 1.32), (1.02, 2.95), (-1.02, 2.95))], 'screen', out=(0, 1, 0))
        for s in (1, -1): g.face([g.add((s * x, H - .04, z)) for x, z in ((.62, .66), (1.05, .74), (1.05, .98), (.62, .90))], 'head', out=(0, 1, 0))
        return
    # one pane from the knee to the box of the display, its lower corners cut round, the black running on to the side glass
    e.end(1, Y, 'black', [(-1.27, 1.50, 3.34), (-1.05, 1.24, 3.34), (0, 1.16, 3.34), (1.05, 1.24, 3.34), (1.27, 1.50, 3.34)], .006)
    e.end(1, Y, 'screen', [(-1.17, 1.66, 2.92), (-.98, 1.38, 2.94), (0, 1.29, 2.94), (.98, 1.38, 2.94), (1.17, 1.66, 2.92)] if not detail else [(-1.12, 1.45, 2.94), (1.12, 1.45, 2.94)], .012)
    e.end(1, Y, 'black', [(.46, .62, .72), (.66, .58, .90), (1.12, .64, 1.08), (1.24, .74, 1.10)], .009, True)
    if detail: e.end(1, Y, 'head', [(.66, .65, .86), (1.08, .70, 1.0)], .015, True); return
    for x, z, r in ((.72, .74, .092), (.95, .80, .112)): e.disc(1, Y, 'chrome', x, z, r + .02, .013); e.disc(1, Y, 'head', x, z, r, .018, n=10)
    e.end(1, Y, 'amber', [(1.10, .86, 1.03), (1.20, .90, 1.06)], .015, True)
    e.end(1, Y, 'stripe', [(-.95, 1.02, 1.08), (0, .92, .98), (.95, 1.02, 1.08)], .008)
    e.end(1, Y, 'black', [(-.40, .60, .80), (.40, .60, .80)], .008); [e.end(1, Y, 'grey', [(-.36, z, z + .02), (.36, z, z + .02)], .013) for z in (.65, .72)]
    e.end(1, Y, 'dark', [(-1.2, .28, .50), (0, .28, .50), (1.2, .28, .50)], .009); e.end(1, Y, 'white', [(-.26, .36, .47), (.26, .36, .47)], .015); e.disc(1, Y, 'chrome', .80, .40, .055, .015)

def ears(g, detail):
    """The mirrors on their long arms ahead of the windscreen."""
    for s in (1, -1):
        a, b, c = (s * 1.02, H - .55, 3.36), (s * 1.30, H + .02, 3.30), (s * 1.40, H + .34, 3.06)
        bar(g, 'paint', a, b, .11)
        if detail < 2: bar(g, 'paint', b, c, .10)
        x, y = s * 1.42, H + .30
        slab(g, [[(x - .13 * k, y + d, 3.10 - .86 * t), (x + .13 * k, y + d, 3.10 - .86 * t), (x + .13 * k, y + .15 + d, 3.10 - .86 * t), (x - .13 * k, y + .15 + d, 3.10 - .86 * t)] for t, k, d in ((0, .7, .02), (.15, 1, 0), (.85, 1, 0), (1, .7, .03))], 'black')
        if not detail: g.face([g.add((x + u * .10, y - .006, z)) for u, z in ((-1, 2.40), (1, 2.40), (1, 2.94), (-1, 2.94))], 'chrome', out=(0, -1, 0))

def back(e, g, detail):
    Y = H + .3
    slab(g, [[(-1.04, y, 2.95), (1.04, y, 2.95), (1.04, y, 3.25), (-1.04, y, 3.25)] for y in (-H + .4, -H + .055)], 'black')
    if detail == 2:
        g.face([g.add((x, -H - .01 + max(0, z - 1.8) * .11, z)) for x, z in ((-1.0, 2.05), (1.0, 2.05), (1.0, 2.9), (-1.0, 2.9))], 'screen', out=(0, -1, 0))
        for s in (1, -1): g.face([g.add((s * x, -H - .012, z)) for x, z in ((.98, .80), (1.14, .80), (1.14, 1.62), (.98, 1.62))], 'tail', out=(0, -1, 0))
        return
    e.end(-1, Y, 'paint', [(-1.27, 1.5, 3.34), (1.27, 1.5, 3.34)], .005)
    e.end(-1, Y, 'screen', [(-1.02, 2.14, 2.86), (-.92, 2.04, 2.93), (.92, 2.04, 2.93), (1.02, 2.14, 2.86)], .012)
    e.end(-1, Y, 'black', [(.94, .74, 1.60), (1.06, .74, 1.72), (1.18, .80, 1.72)], .010, True)
    if detail: e.end(-1, Y, 'tail', [(.97, .80, 1.60), (1.14, .84, 1.64)], .015, True); return
    for z, mat in ((.86, 'tail'), (1.04, 'white'), (1.22, 'amber'), (1.40, 'tail'), (1.58, 'tail')): e.disc(-1, Y, mat, 1.06, z, .08, .016)
    e.end(-1, Y, 'seam', [(-.84, .56, 1.86), (.84, .56, 1.86)], .007); e.end(-1, Y, 'paint', [(-.825, .575, 1.845), (.825, .575, 1.845)], .009)
    e.end(-1, Y, 'black', [(-.66, 1.24, 1.70), (.66, 1.24, 1.70)], .012); [e.end(-1, Y, 'grey', [(-.62, z, z + .025), (.62, z, z + .025)], .016) for z in (1.29, 1.38, 1.47, 1.56, 1.65)]
    e.end(-1, Y, 'stripe', [(-.82, 1.10, 1.16), (.82, 1.10, 1.16)], .012); e.end(-1, Y, 'white', [(-.26, .74, .86), (.26, .74, .86)], .014); e.end(-1, Y, 'dark', [(-1.2, .28, .50), (1.2, .28, .50)], .009)

if __name__ == '__main__':
    clear(); write('B1821', {**{'Coach_' + ('', 'lod1_', 'lod2_')[d]: coach(d) for d in (0, 1, 2)}, 'wheel_': wheel(R, .31, holes=10)})
