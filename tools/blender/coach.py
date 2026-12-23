# B1821: the intercity coach made in Blender from code: a high floor over the luggage, so the windows are one dark band high
# up, a raked windscreen from the knee to the roof, mirrors like the horns of an insect hanging ahead of it, a thin line that sweeps
# along under the windows, hatches along the hold, two axles close together behind, long lamps that taper inwards, tall red ones
# behind. After a sheet of side, front and rear views (13.6 m; its glass 2.33-3.35 high, lamps .75-1.26, tail lamps .98-2.27). The colours are those of the game's own companies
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
    (.26, 1.17, .14, .15, .26, .14), (.42, 1.255, .02, .15, .30, .03), (1.10, 1.275, .0, .15, .32, .0), (1.78, 1.272, .11, .15, .32, .03),
    (2.95, 1.255, .44, .13, .32, .16), (3.32, 1.22, .60, .11, .34, .24), (3.60, 1.07, .92, .09, .36, .44), (3.70, .86, 1.35, .06, .36, .72))]
# the sweeping line, read off the sheet: (y, height of its middle); it falls from the rear corner, rises to the middle and dips to the door
SWEEP = ((-6.42, 2.42), (-6.0, 2.24), (-5.5, 2.06), (-5.0, 1.95), (-4.3, 1.875), (-3.4, 1.86), (-2.0, 1.90), (-.2, 1.955), (1.6, 1.975), (3.0, 1.94), (4.0, 1.88), (5.0, 1.77), (6.2, 1.58))
def thick(y): return .034 + .030 * max(0, min(1, (-3.4 - y) / 2.6))

def coach(detail):
    hull = Hull(LEVELS, detail); g = Geo()
    shell = hull.shell(lambda i, w: 'black' if i == 3 and w != 'rear' else 'paint', cap='paint')
    e = Ends(shell, g) if detail < 2 else None
    base = arches(shell, [(y, R) for y in AXLES], ARCH, seg=20 if not detail else 10) if detail < 2 else shell
    f = Flank(hull, g); fy, ry = H - .62, -H + .30; holes = [(y, R) for y in AXLES]
    # the long dark band whose foot is the sweep: black over it, the paint under it, the stripe's colour along it
    pts = [p for p in SWEEP if not detail or p[0] in (-6.42, -5.5, -4.3, -.2, 3.0, 6.2)]; end = fy
    f.rect('paint', fy, ry, 1.45, 1.80, .004)
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]):
        if y1 > end: z1 += (z0 - z1) * (y1 - end) / (y1 - y0); y1 = end
        f.poly('black', [(y0, z0), (y1, z1), (y1, 3.28), (y0, 3.28)], .008); f.poly('paint', [(y0, 1.44), (y1, 1.44), (y1, z1), (y0, z0)], .007)
        f.poly('stripe', [(y0, z0 - thick(y0)), (y1, z1 - thick(y1)), (y1, z1 + thick(y1)), (y0, z0 + thick(y0))], .013)
    f.poly('paint', [(-H + .3, 2.40), (-H + .42, 2.40), (-H + .62, 3.30), (-H + .3, 3.30)], .012)
    # high windows, close to one another
    for s, a in ((1, DOOR - .60), (-1, fy - .05)):
        for p, q in windows([(a, ry + .86)], 1.72 if not detail else 99 if detail == 2 else 3.4):
            f.rect('glass', p - .014, q + .014, 2.20, 3.16, .014, r=.04 if not detail else 0, sides=(s,))
    if not detail: f.poly('glass', [(ry + .83, 2.42), (ry + .83, 3.16), (ry + .42, 3.16), (ry + .30, 2.56)], .0145)
    # the door, all glass, by the front axle
    s = (1,); f.rect('black', DOOR - .48, DOOR + .48, .40, 3.02, .016, sides=s); f.rect('glass', DOOR - .40, DOOR + .40, .62, 2.92, .021, r=.08 if not detail else 0, sides=s)
    if not detail:
        f.block('grey', DOOR - .30, 1.35, .04, .75, .05, s)
        # the hold: three hatches a side with a handle each, a seam round the engine and the tank
        for y0, y1 in ((3.35, 1.90), (1.90, .42), (.42, -1.10), (-1.10, -2.75)):
            for y in (y0, y1): f.rect('seam', y - .007, y + .007, .50, 1.62, .008)
            f.rect('seam', y0, y1, 1.61, 1.625, .008); f.rect('seam', y0, y1, .495, .51, .008); f.block('black', (y0 + y1) / 2, .60, .24, .05, .012)
        f.rect('black', -5.50, -6.25, .72, 1.40, .008); [f.rect('grey', -5.55, -6.20, z, z + .025, .012) for z in (.80, .92, 1.04, 1.16, 1.28)]
        f.strip('dark', fy, ry, .40, .47, .006, holes, ARCH + .02)
        for y in (3.4, 1.4, -.6, -2.0): f.block('amber', y, .55, .12, .05, .012)
        n = 14; pts = [(math.cos(a), math.sin(a)) for a in (math.radians(-6 + 192 * i / n) for i in range(n + 1))]
        for y in AXLES:
            for (c0, s0), (c1, s1) in zip(pts, pts[1:]): f.poly('black', [(y + c0 * ARCH, R + s0 * ARCH), (y + c0 * (ARCH + .04), R + s0 * (ARCH + .04)), (y + c1 * (ARCH + .04), R + s1 * (ARCH + .04)), (y + c1 * ARCH, R + s1 * ARCH)], .012)
    front(e, g, detail); back(e, g, detail)
    # on the roof: two long covers, the front one rising out of the brow
    for a, b, n in ((5.2, 1.5, 1.3), (-1.4, -4.6, .35)):   # n: how long the cover's front slope is
        rows = [[g.add((x * (w / 2), y, z)) for x, z in ((1, lo), (.88, hi), (-.88, hi), (-1, lo))] for y, w, lo, hi in ((a, 1.5, 3.60, 3.62), (a - n, 1.78, 3.62, 3.84), (b + .35, 1.78, 3.62, 3.84), (b, 1.6, 3.62, 3.66))]
        for p, q in zip(rows, rows[1:]):
            for j in range(3): g.face((p[j], p[j + 1], q[j + 1], q[j]), 'paint', away=(0, (a + b) / 2, 3.0))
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
    # one tall raked pane from the knee to the box of the display, the black sweeping down in the middle under it
    e.end(1, Y, 'black', [(-1.27, 1.56, 3.42), (-.9, 1.36, 3.46), (0, 1.22, 3.48), (.9, 1.36, 3.46), (1.27, 1.56, 3.42)], .006, facing=.02)
    e.end(1, Y, 'screen', [(-1.19, 1.74, 2.92), (-1.06, 1.60, 2.94), (0, 1.52, 2.94), (1.06, 1.60, 2.94), (1.19, 1.74, 2.92)] if not detail else [(-1.14, 1.6, 2.94), (1.14, 1.6, 2.94)], .012)
    # the lamps: long hollows that taper inwards and down, two round lenses and a bright edge
    e.end(1, Y, 'black', [(.50, .66, .72), (.74, .70, .98), (1.27, .82, 1.26)], .010, True, facing=.02)
    if detail: e.end(1, Y, 'head', [(.62, .70, .80), (1.22, .86, 1.17)], .016, True); return
    e.end(1, Y, 'head', [(.56, .675, .70), (.76, .715, .755), (1.24, .83, .875)], .018, True, facing=.02)
    for x, z, r in ((.80, .855, .085), (1.03, .96, .105)): e.disc(1, Y, 'chrome', x, z, r + .02, .015); e.disc(1, Y, 'head', x, z, r, .020, n=10)
    e.end(1, Y, 'amber', [(1.17, 1.05, 1.17), (1.22, 1.07, 1.19)], .018, True, facing=.02)
    e.end(1, Y, 'stripe', [(-.95, 1.13, 1.18), (0, 1.02, 1.07), (.95, 1.13, 1.18)], .008)
    e.end(1, Y, 'black', [(.84, .42, .50), (.95, .40, .54), (1.18, .42, .58)], .010, True); e.end(1, Y, 'white', [(.94, .44, .50), (1.12, .45, .54)], .016, True)
    e.end(1, Y, 'black', [(-.72, .50, .62), (0, .46, .64), (.72, .50, .62)], .008); e.end(1, Y, 'white', [(-.26, .36, .45), (.26, .36, .45)], .015)
    e.end(1, Y, 'seam', [(-1.0, .32, .33), (1.0, .32, .33)], .009)
    for s in (.10, -.62): bar(g, 'black', (s + .30, H + .02, 1.36), (s - .34, H + .005, 1.56), .028)          # the wipers

def ears(g, detail):
    """The mirrors: horns that arch out from the upper corners and hang down ahead of the windscreen."""
    for s in (1, -1):
        arm = [(s * 1.02, H - .75, 3.30), (s * 1.26, H - .30, 3.38), (s * 1.43, H + .02, 3.30), (s * 1.48, H + .18, 3.06)]
        if detail == 2: arm = [arm[0], arm[2]]
        for a, b in zip(arm, arm[1:]): bar(g, 'black', a, b, .11)
        x, y = s * 1.48, H + .12
        slab(g, [[(x - .15 * k, y + d, 3.12 - .92 * t), (x + .15 * k, y + d, 3.12 - .92 * t), (x + .15 * k, y + .17 + d, 3.12 - .92 * t), (x - .15 * k, y + .17 + d, 3.12 - .92 * t)] for t, k, d in ((0, .6, .02), (.12, 1, 0), (.85, 1, 0), (1, .7, .03))], 'black')
        if not detail: g.face([g.add((x + u * .12, y - .006, z)) for u, z in ((-1, 2.36), (1, 2.36), (1, 2.96), (-1, 2.96))], 'chrome', out=(0, -1, 0))

def back(e, g, detail):
    Y = H + .3
    slab(g, [[(-1.04, y, 2.95), (1.04, y, 2.95), (1.04, y, 3.25), (-1.04, y, 3.25)] for y in (-H + .4, -H + .055)], 'black')
    if detail == 2:
        g.face([g.add((x, -H - .01 + max(0, z - 1.8) * .13, z)) for x, z in ((-1.0, 2.2), (1.0, 2.2), (1.0, 3.2), (-1.0, 3.2))], 'screen', out=(0, -1, 0))
        for s in (1, -1): g.face([g.add((s * x, -H - .012, z)) for x, z in ((.95, .92), (1.14, 1.1), (1.14, 2.0), (1.05, 1.9))], 'tail', out=(0, -1, 0))
        return
    e.end(-1, Y, 'black', [(-1.12, 2.18, 3.22), (-1.0, 2.08, 3.32), (1.0, 2.08, 3.32), (1.12, 2.18, 3.22)], .006, facing=.02)
    e.end(-1, Y, 'screen', [(-1.06, 2.24, 2.88), (-.95, 2.15, 2.94), (.95, 2.15, 2.94), (1.06, 2.24, 2.88)], .012)
    # tall red lamps that hang from the corners and come in towards their foot
    e.end(-1, Y, 'black', [(.90, .88, .96), (.99, .90, 1.66), (1.07, .94, 2.06), (1.27, 1.08, 2.26)], .010, True, facing=.02)
    if detail: e.end(-1, Y, 'tail', [(.95, .93, 1.0), (1.01, .95, 1.6), (1.10, 1.0, 2.0), (1.24, 1.12, 2.18)], .015, True); return
    e.end(-1, Y, 'tail', [(.935, .93, .98), (1.01, .95, 1.62), (1.09, 1.0, 2.02), (1.255, 1.12, 2.20)], .016, True, facing=.02)
    e.end(-1, Y, 'white', [(1.02, 1.02, 1.16), (1.11, 1.06, 1.20)], .022, True); e.end(-1, Y, 'amber', [(1.05, 1.24, 1.42), (1.14, 1.28, 1.46)], .022, True)
    e.end(-1, Y, 'seam', [(-.88, .80, 1.90), (.88, .80, 1.90)], .007); e.end(-1, Y, 'paint', [(-.868, .812, 1.888), (.868, .812, 1.888)], .009)
    for z in (1.12, 1.21, 1.30, 1.39, 1.48, 1.57): e.end(-1, Y, 'black', [(.44, z, z + .045), (.80, z, z + .045)], .014, True)
    e.end(-1, Y, 'stripe', [(-.84, 1.74, 1.79), (.84, 1.74, 1.79)], .012); e.end(-1, Y, 'white', [(-.26, .90, 1.02), (.26, .90, 1.02)], .014)
    e.end(-1, Y, 'tail', [(.90, .56, .65), (1.12, .56, .65)], .012, True); e.end(-1, Y, 'dark', [(-1.2, .28, .46), (1.2, .28, .46)], .009); e.end(-1, Y, 'tail', [(-.30, 3.30, 3.34), (.30, 3.30, 3.34)], .014)

if __name__ == '__main__':
    clear(); write('B1821', {**{'Coach_' + ('', 'lod1_', 'lod2_')[d]: coach(d) for d in (0, 1, 2)}, 'wheel_': wheel(R, .31, holes=10)})
