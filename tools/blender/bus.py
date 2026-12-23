# B1821: the city's buses made in Blender from code: the 12 m low-floor bus, the trolleybus (the same body with its own
# roof) and the 18 m bus with a joint. The shape is that of the low-floor buses one meets in Tallinn: the great windscreen
# whose foot slants down towards the door, round lamps in dark hollows, "ears" of mirrors, the black band of windows, the
# hump of gas bottles on the roof, a column of round lamps behind. No maker's name or badge.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/bus.py -- --out public/models/bus.glb
#
# In the file: Bus_*, Bus_gas_* and Bus_troll_* (what stands on the roof), Long0_*, Long1_* (the two halves of the long
# one), each with lod1_ and lod2_ after the name for afar, and wheel_*. public/transit-model.js colours them.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from transitkit import *

R, RIM, ARCH, TRACK = .48, .30, .575, 1.10
BELT, TOP, SILL = 1.06, 2.56, .33                 # the black band of the windows, the foot of the doors

def levels(L, front, rear):
    h = L / 2
    F = (lambda d, bow, r: (h - d, bow, r)) if front else lambda d, bow, r: (h - .22, 0, .04)
    B = (lambda d, bow, r: (-h + d, bow, r)) if rear else lambda d, bow, r: (-h + .22, 0, .04)
    return [Level(z, w, F(df, bow, cr), B(db, bb, rb)) for z, w, df, bow, cr, db, bb, rb in (
        (.28, 1.19, .16, .13, .28, .12, .03, .16), (.40, 1.255, .05, .13, .32, .04, .03, .18), (.98, 1.270, .0, .13, .34, .0, .03, .18),
        (1.52, 1.265, .035, .13, .34, .01, .03, .18), (2.40, 1.250, .17, .11, .32, .06, .03, .18), (2.72, 1.225, .27, .10, .32, .10, .03, .20),
        (2.90, 1.13, .42, .09, .34, .19, .03, .24), (2.99, .93, .72, .06, .34, .42, .03, .24))]

def windows(spans, wide=1.5):
    """Splits the free stretches of a flank into panes."""
    out = []
    for a, b in spans:
        n = max(1, round((a - b) / wide)); w = (a - b) / n; out += [(a - i * w, a - (i + 1) * w) for i in range(n)]
    return out

def door(f, g, y, w, detail):
    """Two leaves, nearly all glass, in a black frame, with a yellow rail each and a yellow edge on the sill."""
    s = (1,); f.rect('black', y - w / 2, y + w / 2, SILL, 2.50, .010, sides=s)
    for d in (1, -1):
        c = y + d * w * .25; f.rect('glass', c - w * .205, c + w * .205, .50, 2.36, .016, r=.05 if not detail else 0, sides=s)
        if not detail: f.block('yellow', y + d * w * .075, 1.32, .035, .62, .05, s)
    if not detail: f.block('yellow', y, SILL - .02, w, .05, .035, s)

def body(L, doors, axles, front, rear, detail, driver=None):
    h = L / 2; hull = Hull(levels(L, front, rear), detail); g = Geo()
    shell = hull.shell(lambda i, w: 'black' if i in (3, 4) or i == 2 and (w != 'rear' or not rear) else 'roof' if i >= 5 else 'paint')
    ends = Ends(shell, g) if detail < 2 else None
    base = arches(shell, [(y, R) for y in axles], ARCH, seg=20 if not detail else 10) if detail < 2 else shell
    f = Flank(hull, g); fy, ry = h - .52 if front else h - .28, -h + .24 if rear else -h + .28
    # the flanks: a cream belt with the line's colour under it, the black band of glass over it
    f.strip('trim', fy, ry, .78, BELT, .004, [(y, R) for y in axles], ARCH + .02 if detail < 2 else 0)
    f.rect('black', fy, ry, BELT, TOP, .005)
    if rear and detail < 2: f.poly('paint', [(ry, .78), (ry + 1.5, .78), (ry + .55, BELT), (ry, BELT)], .0065)      # the colour sweeps up at the back
    if not detail:
        f.strip('dark', fy, ry, .40, .47, .004, [(y, R) for y in axles], ARCH + .02)
        for y in ([h - 1.0] if front else []) + [-1.05 if L > 10 else 0]: f.rect('seam', y - .006, y + .006, .47, BELT, .008, sides=(-1,))
    for y in doors: door(f, g, y, 1.13, detail)
    cuts = sorted(doors, reverse=True); edge, right = fy - .03, []
    for y in cuts:
        if edge - (y + .60) > .3: right.append((edge, y + .60))
        edge = y - .60
    if edge - (ry + .05) > .22: right.append((edge, ry + .05))
    left = [((h - .62 if front else fy - .05), ry + .06)]
    if detail == 2: right, left = [(a - .06, b + .06) for a, b in right], [(a - .06, b + .06) for a, b in left]
    for spans, s in ((right, (1,)), (left, (-1,))):
        for a, b in windows(spans, 1.5 if not detail else 99 if detail == 2 else 3):
            if s == (-1,) and front and a > h - .7 and not detail:      # the driver's own window goes down further
                f.poly('glass', [(a - .02, 1.02), (b + .02, 1.12), (b + .02, 2.42), (a - .10, 2.42)], .011, s); f.rect('black', (a + b) / 2 - .015, (a + b) / 2 + .015, 1.07, 2.42, .014, sides=s); continue
            f.rect('glass', a - .022, b + .022, 1.16, 2.42, .011, r=.05 if not detail else 0, sides=s)
            if not detail and a - b > .9: f.rect('black', a - .022, b + .022, 2.02, 2.05, .014, sides=s)      # the edge of the tilting pane
    for y in axles:                                       # a dark edge round the arches
        if detail: continue
        n = 14; pts = [(math.cos(a), math.sin(a)) for a in (math.radians(-8 + 196 * i / n) for i in range(n + 1))]
        for (c0, s0), (c1, s1) in zip(pts, pts[1:]):
            f.poly('black', [(y + c0 * ARCH, R + s0 * ARCH), (y + c0 * (ARCH + .05), R + s0 * (ARCH + .05)), (y + c1 * (ARCH + .05), R + s1 * (ARCH + .05)), (y + c1 * ARCH, R + s1 * ARCH)], .010)
    if front: face(ends, g, h, detail)
    else: bellows(g, hull, h - .22, 1, detail)
    if rear: back(ends, g, h, detail)
    else: bellows(g, hull, -h + .22, -1, detail)
    if detail == 1: drum(g, axles, R, RIM, TRACK)
    if detail == 2:
        for y in axles: f.poly('black', [(y - .48, .05), (y + .48, .05), (y + .48, .75), (y - .48, .75)], .02)
    if ends: ends.done()
    base.extend(g); return base

def face(e, g, h, detail):
    Y = h + .3
    if detail == 2:                                       # flat panes just ahead of the body
        for mat, pts in (('screen', [(-1.02, 1.26), (1.02, 1.02), (.98, 2.36), (-.98, 2.36)]),):
            g.face([g.add((x, h + .05 - max(0, z - 1.2) * .13, z)) for x, z in pts], mat, out=(0, 1, 0))
        for s in (1, -1): g.face([g.add((s * x, h - .02, z)) for x, z in ((.62, .62), (1.02, .62), (1.02, .84), (.62, .84))], 'head', out=(0, 1, 0))
        return
    # the paint under the windscreen, whose foot slants down towards the door; the black goes round the corners as pillars
    e.end(1, Y, 'paint', [(-1.27, .9, 1.40), (-.9, .9, 1.33), (.9, .9, 1.07), (1.27, .9, 1.02)], .006)
    e.end(1, Y, 'screen', [(-1.17, 1.60, 2.30), (-1.10, 1.47, 2.36), (-.6, 1.36, 2.40), (.6, 1.18, 2.40), (1.10, 1.11, 2.36), (1.17, 1.18, 2.30)] if not detail else [(-1.12, 1.46, 2.36), (1.12, 1.11, 2.36)], .012)
    # the lamps: a slanting dark hollow each side, two round lenses in it, the amber one outside
    e.end(1, Y, 'black', [(.44, .70, .80), (.60, .62, .92), (1.10, .60, 1.0), (1.21, .68, 1.0)], .008, True)
    if detail: e.end(1, Y, 'head', [(.62, .66, .88), (1.05, .66, .92)], .014, True)
    else:
        for x, r in ((.70, .105), (.95, .12)):
            e.disc(1, Y, 'chrome', x, .79, r + .022, .012); e.disc(1, Y, 'head', x, .79, r, .017, n=10)
        e.end(1, Y, 'amber', [(1.12, .72, .92), (1.19, .72, .92)], .014, True)
        e.end(1, Y, 'dark', [(-1.18, .30, .52), (0, .30, .52), (1.18, .30, .52)], .008)
        e.end(1, Y, 'black', [(-.42, .60, .74), (.42, .60, .74)], .008)
        e.end(1, Y, 'white', [(-.26, .37, .48), (.26, .37, .48)], .014)
        e.disc(1, Y, 'grey', .86, .41, .055, .014)
        # the frame of the windscreen's middle is one pane: only the line of the sun blind
        e.end(1, Y, 'black', [(-1.1, 2.22, 2.25), (1.1, 2.22, 2.25)], .016)
    # the box of the line's number over the windscreen: flat, the lit letters lie on it (buses.js)
    slab(g, [[(-1.03, y, 2.43), (1.03, y, 2.43), (1.03, y, 2.79), (-1.03, y, 2.79)] for y in (h - .60, h - .155)], 'black')
    # the mirrors hang like ears from the corners of the roof
    for s, out in ((1, .16), (-1, .12)):
        bar(g, 'black', (s * 1.10, h - .42, 2.70), (s * (1.23 + out), h - .02, 2.66), .07)
        if not detail: bar(g, 'black', (s * (1.23 + out), h - .02, 2.68), (s * (1.23 + out), h + .02, 2.42), .06)
        x = s * (1.25 + out); slab(g, [[(x - .115 * k, h - .02 + y, 2.42 - .52 * t), (x + .115 * k, h - .02 + y, 2.42 - .52 * t), (x + .115 * k, h + .10 + y, 2.42 - .52 * t), (x - .115 * k, h + .10 + y, 2.42 - .52 * t)] for t, k, y in ((0, .8, 0), (.2, 1, 0), (.85, 1, .01), (1, .75, .02))], 'black')
        if not detail: g.face([g.add((x + a * .09, h - .026, z)) for a, z in ((-1, 2.02), (1, 2.02), (1, 2.34), (-1, 2.34))], 'chrome', out=(0, -1, 0))

def back(e, g, h, detail):
    Y = h + .3
    if detail == 2:
        g.face([g.add((x, -h - .012 + max(0, z - 1.5) * .06, z)) for x, z in ((-.95, 1.55), (.95, 1.55), (.95, 2.36), (-.95, 2.36))], 'screen', out=(0, -1, 0))
        for s in (1, -1): g.face([g.add((s * x, -h - .012, z)) for x, z in ((.98, .75), (1.13, .75), (1.13, 1.4), (.98, 1.4))], 'tail', out=(0, -1, 0))
        return
    e.end(-1, Y, 'paint', [(-1.27, .9, 1.50), (1.27, .9, 1.50)], .005)
    e.end(-1, Y, 'screen', [(-1.02, 1.68, 2.32), (-.94, 1.60, 2.38), (.94, 1.60, 2.38), (1.02, 1.68, 2.32)], .012)
    # the engine's door with its grille; the column of round lamps at each corner
    if not detail:
        e.end(-1, Y, 'seam', [(-.80, .56, 1.44), (.80, .56, 1.44)], .007); e.end(-1, Y, 'paint', [(-.785, .575, 1.425), (.785, .575, 1.425)], .009)
        e.end(-1, Y, 'black', [(-.72, .92, 1.36), (-.10, .92, 1.36)], .012)
        for z in (1.0, 1.1, 1.2, 1.3): e.end(-1, Y, 'grey', [(-.68, z - .012, z + .012), (-.14, z - .012, z + .012)], .016)
        e.end(-1, Y, 'white', [(.10, .98, 1.10), (.62, .98, 1.10)], .014)
        e.end(-1, Y, 'dark', [(-1.18, .30, .50), (1.18, .30, .50)], .008)
        e.end(-1, Y, 'black', [(.90, .66, 1.46), (1.17, .66, 1.46)], .009, True)
        for z, mat in ((.79, 'tail'), (.99, 'white'), (1.17, 'amber'), (1.35, 'tail')): e.disc(-1, Y, mat, 1.035, z, .088, .016)
        e.end(-1, Y, 'tail', [(-.16, 2.46, 2.51), (.16, 2.46, 2.51)], .014)
    else:
        e.end(-1, Y, 'black', [(-.72, .92, 1.36), (-.10, .92, 1.36)], .012); e.end(-1, Y, 'tail', [(.96, .70, 1.42), (1.12, .70, 1.42)], .014, True)

def hump(y0, y1, detail, mat='roof', w=1.72, high=.27):
    """The long rounded cover over the gas bottles."""
    g = Geo(); rows = []
    prof = [(w / 2, 2.95), (w / 2 - .03, 2.98 + high * .45), (w / 2 - .20, 2.98 + high), (-w / 2 + .20, 2.98 + high), (-w / 2 + .03, 2.98 + high * .45), (-w / 2, 2.95)]
    for y, k in ((y0, .0), (y0 - .5, 1), (y1 + .35, 1), (y1, .0)): rows.append([g.add((x * (1 if k else .92), y, z if k else 2.95)) for x, z in prof])
    for a, b in zip(rows, rows[1:]):
        for j in range(5): g.face((a[j], a[j + 1], b[j + 1], b[j]), mat, away=(0, (y0 + y1) / 2, 2.4))
    if not detail:
        n = max(2, round((y0 - y1) / 1.4))
        for i in range(1, n):
            y = y0 - .5 + (y1 - y0 + .85) * i / n
            g.face([g.add((x, yy, 2.985 + high)) for x, yy in ((-w / 2 + .2, y - .01), (w / 2 - .2, y - .01), (w / 2 - .2, y + .01), (-w / 2 + .2, y + .01))], 'seam', out=(0, 0, 1))
    return g
def cooler(g, y, detail, z=2.97):
    """The box of the air conditioning with its fans."""
    box(g, 'trim', 0, y, z, 1.5, 1.5, .20, .06)
    if not detail:
        for x in (-.38, .38):
            c = [g.add((x + .24 * math.cos(math.pi * i / 5), y + .24 * math.sin(math.pi * i / 5), z + .206)) for i in range(10)]; g.face(c, 'black', out=(0, 0, 1))
            c = [g.add((x + .09 * math.cos(math.pi * i / 3), y + .09 * math.sin(math.pi * i / 3), z + .212)) for i in range(6)]; g.face(c, 'grey', out=(0, 0, 1))
def trolley(detail):
    """The trolleybus's roof: long covers in the line's colour along both edges, the electric gear between, the poles' foot."""
    g = Geo()
    for s in (1, -1):
        slab(g, [[(s * a, y, 2.90), (s * b, y, 2.90), (s * (b - .06), y, 3.22 if k else 2.96), (s * a, y, 3.22 if k else 2.96)] for y, k, a, b in ((4.3, 0, .84, 1.10), (3.9, 1, .84, 1.12), (-4.2, 1, .84, 1.12), (-4.6, 0, .84, 1.10))], 'paint')
        if not detail:
            for i in range(6): box(g, 'black', s * 1.095, -2.6 - i * .22, 3.02, .03, .12, .13)
    box(g, 'dark', 0, 2.6, 2.95, 1.3, 1.9, .24, .05); box(g, 'grey', 0, .3, 2.95, 1.3, 1.6, .20, .05); box(g, 'dark', 0, -1.6, 2.95, .86, .7, .16, .08)
    if not detail:
        for i in range(5): box(g, 'black', 0, 1.95 + i * .32, 3.19, 1.05, .10, .012)
        # the hooks that hold the lowered poles
        for s in (1, -1): bar(g, 'grey', (s * .25, -4.7, 2.97), (s * .25, -4.7, 3.24), .05)
    return g

BUS = dict(L=12, doors=(4.61, 0, -4.61), axles=(3.30, -2.50))
LONG = (dict(L=8.8, doors=(3.0, -.55), axles=(1.70, -2.90)), dict(L=8.8, doors=(2.3, -3.0), axles=(-.95,)))
def groups():
    out = {}
    for d in (0, 1, 2):
        p = ('', 'lod1_', 'lod2_')[d]
        out['Bus_' + p] = body(BUS['L'], BUS['doors'], BUS['axles'], True, True, d)
        gas = hump(3.6, -1.9, d) if d < 2 else hump(3.6, -1.9, 1)
        if d < 2: cooler(gas, -3.3, d)
        out['Bus_%sgas_' % p], out['Bus_%stroll_' % p] = gas, trolley(min(d, 1))
        a = body(8.8, LONG[0]['doors'], LONG[0]['axles'], True, False, d); a.extend(hump(2.6, -2.9, min(d, 1)))
        b = body(8.8, LONG[1]['doors'], LONG[1]['axles'], False, True, d); b.extend(hump(2.9, -.9, min(d, 1)))
        if d < 2: cooler(b, -2.3, d)
        out['Long0_' + p], out['Long1_' + p] = a, b
    out['wheel_'] = wheel(R, RIM)
    return out

if __name__ == '__main__':
    clear(); write('B1821', groups())
