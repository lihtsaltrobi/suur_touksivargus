# B1821: the city's buses made in Blender from code: the 12 m low-floor bus, the trolleybus (the same body with its own
# roof) and the 18 m bus with a joint. The shape follows a sheet of side, front and rear views of the low-floor buses one meets
# in Tallinn: a white roof with covers on it, the black band of windows, one great black windscreen that ends in a white line
# with a V towards the door's side, slanting lamps, "ears" of mirrors, a tall red lamp on each corner behind. No maker's name
# or badge. The doors stand where the game has them, not where the sheet does.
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
BELT, TOP, SILL = 1.17, 2.56, .33                 # the black band of the windows, the foot of the doors

def levels(L, front, rear):
    h = L / 2
    F = (lambda d, bow, r: (h - d, bow, r)) if front else lambda d, bow, r: (h - .22, 0, .04)
    B = (lambda d, bow, r: (-h + d, bow, r)) if rear else lambda d, bow, r: (-h + .22, 0, .04)
    return [Level(z, w, F(df, bow, cr), B(db, bb, rb)) for z, w, df, bow, cr, db, bb, rb in (
        (.26, 1.19, .13, .13, .28, .12, .03, .16), (.40, 1.255, .03, .13, .32, .04, .03, .18), (1.12, 1.270, .0, .13, .34, .0, .03, .18),
        (1.52, 1.265, .025, .13, .34, .01, .03, .18), (2.56, 1.245, .17, .11, .32, .05, .03, .18), (2.80, 1.215, .25, .10, .32, .10, .03, .20),
        (2.93, 1.12, .40, .09, .34, .19, .03, .24), (2.99, .93, .72, .06, .34, .42, .03, .24))]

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
    shell = hull.shell(lambda i, w: 'roof' if i >= 4 or i == 3 and w == 'rear' and rear else 'paint' if i < 2 or w == 'rear' and rear else 'black')
    ends = Ends(shell, g) if detail < 2 else None
    base = arches(shell, [(y, R) for y in axles], ARCH, seg=20 if not detail else 10) if detail < 2 else shell
    f = Flank(hull, g); fy, ry = h - .52 if front else h - .28, -h + .24 if rear else -h + .28
    # the flanks: the line's colour, one white line over it, the black band of glass, all above it white
    f.rect('black', fy, ry, BELT, TOP, .005); f.rect('trim', fy, ry, BELT - .10, BELT, .007)
    if not detail:
        f.strip('dark', fy, ry, .40, .47, .004, [(y, R) for y in axles], ARCH + .02)
        for y in ([h - 1.0] if front else []) + [-1.05 if L > 10 else 0]: f.rect('seam', y - .006, y + .006, .47, BELT - .1, .008, sides=(-1,))
        # small amber reflectors low down, seams in the white over the windows, the grille of the engine behind
        for y in [q + s * .85 for q in axles for s in (1, -1)]:
            if all(abs(y - d) > .66 for d in doors): f.block('amber', y, .56, .13, .05, .012)
        for y in [h - 2.2, -.9, -h + 1.4]: f.rect('seam', y - .006, y + .006, TOP, 2.80, .006)
        if rear:
            f.rect('black', ry + .10, ry + .46, .66, 1.0, .010)
            for z in (.70, .78, .86, .94): f.rect('grey', ry + .12, ry + .44, z, z + .018, .014)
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
                f.poly('glass', [(a - .02, 1.14), (b + .02, 1.22), (b + .02, 2.42), (a - .10, 2.42)], .011, s); f.rect('black', (a + b) / 2 - .015, (a + b) / 2 + .015, 1.20, 2.42, .014, sides=s); continue
            f.rect('glass', a - .022, b + .022, 1.26, 2.42, .011, r=.05 if not detail else 0, sides=s)
            if not detail and a - b > .9: f.rect('black', a - .022, b + .022, 2.10, 2.13, .014, sides=s)      # the edge of the tilting pane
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
    """After the sheet: one black pane from the roof to a white line that dips in a V towards the door's side, slanting lamps
    whose inner ends point down, the line's colour as a bumper under it."""
    Y = h + .3; V = .62                                   # where the V has its point, to the right of the middle
    top = lambda x: 1.19 - .32 * (x + 1.27) / (V + 1.27) if x < V else .87 + .22 * (x - V) / (1.27 - V)
    low = lambda x: .96 - .32 * (x + 1.27) / (V + 1.27) if x < V else .64 + .27 * (x - V) / (1.27 - V)
    if detail == 2:                                       # flat panes just ahead of the body
        at = lambda x, z, k=0: g.add((x, h + .03 + k - max(0, z - 1.5) * .13, z))
        g.face([at(x, z) for x, z in ((-1.12, top(-1.12)), (V, top(V)), (1.12, top(1.12)), (1.06, 2.80), (-1.06, 2.80))], 'black', out=(0, 1, 0))
        g.face([at(x, z, .02) for x, z in ((-1.02, 1.36), (V, 1.04), (1.02, 1.20), (.98, 2.36), (-.98, 2.36))], 'screen', out=(0, 1, 0))
        for a, b in ((-1.12, V), (V, 1.12)): g.face([at(a, low(a), .01), at(b, low(b), .01), at(b, top(b), .01), at(a, top(a), .01)], 'trim', out=(0, 1, 0))
        for s in (1, -1): g.face([at(s * x, z, .03) for x, z in ((.66, .58), (.84, .56), (1.12, .68), (1.12, .90), (.84, .74))], 'head', out=(0, 1, 0))
        return
    xs = (-1.29, V, 1.29)
    e.end(1, Y, 'black', [(-1.29, top(-1.29) - .02, 1.60), (V, top(V) - .02, 1.60), (1.29, top(1.29) - .02, 1.60)], .005)
    e.end(1, Y, 'black', [(-1.17, 2.50, 2.72), (-1.06, 2.50, 2.82), (0, 2.50, 2.85), (1.06, 2.50, 2.82), (1.17, 2.50, 2.72)], .005, facing=.02)
    e.end(1, Y, 'trim', [(x, low(x), top(x)) for x in xs], .009)
    e.end(1, Y, 'screen', [(-1.17, 1.44, 2.30), (-1.08, 1.32, 2.38), (V, 1.02, 2.40), (1.08, 1.14, 2.38), (1.17, 1.24, 2.30)] if not detail else [(-1.12, 1.36, 2.38), (V, 1.04, 2.38), (1.12, 1.18, 2.38)], .012)
    # the lamps: a dark hollow that hangs from the corner, a bright lens parted in two, the lit edge under it
    e.end(1, Y, 'black', [(.58, .54, .60), (.80, .50, .74), (1.28, .66, .97)], .012, True)
    if detail: e.end(1, Y, 'head', [(.68, .56, .62), (.84, .55, .71), (1.22, .69, .90)], .018, True)
    else:
        e.end(1, Y, 'head', [(.66, .555, .60), (.82, .54, .695), (.94, .575, .755)], .018, True)
        e.end(1, Y, 'head', [(.98, .59, .775), (1.17, .665, .875)], .018, True)
        e.end(1, Y, 'amber', [(1.20, .69, .88), (1.235, .70, .90)], .018, True)
        e.end(1, Y, 'dark', [(-1.18, .27, .40), (0, .27, .40), (1.18, .27, .40)], .008)
        e.end(1, Y, 'white', [(-.26, .42, .53), (.26, .42, .53)], .012)
        e.end(1, Y, 'seam', [(-1.0, .40, .41), (0, .40, .41), (1.0, .40, .41)], .008)
    # the box of the line's number over the windscreen: flat, the lit letters lie on it (buses.js)
    slab(g, [[(-1.03, y, 2.43), (1.03, y, 2.43), (1.03, y, 2.79), (-1.03, y, 2.79)] for y in (h - .60, h - .155)], 'black')
    # the mirrors hang like ears from thin arms at the corners of the windscreen
    for s, out in ((1, .20), (-1, .16)):
        x = s * (1.26 + out)
        if not detail:
            for z in (2.56, 2.46): bar(g, 'black', (s * 1.16, h - .30, z), (x, h + .10, z - .03), .035)
        else: bar(g, 'black', (s * 1.16, h - .30, 2.52), (x, h + .10, 2.48), .06)
        slab(g, [[(x - .125 * k, h + .04 + y, 2.52 - .62 * t), (x + .125 * k, h + .04 + y, 2.52 - .62 * t), (x + .125 * k, h + .17 + y, 2.52 - .62 * t), (x - .125 * k, h + .17 + y, 2.52 - .62 * t)] for t, k, y in ((0, .6, 0), (.12, 1, 0), (.88, 1, .01), (1, .7, .02))], 'black')
        if not detail: g.face([g.add((x + a * .10, h + .034, z)) for a, z in ((-1, 2.0), (1, 2.0), (1, 2.44), (-1, 2.44))], 'chrome', out=(0, -1, 0))

def back(e, g, h, detail):
    """White round one great dark window, the line's colour under it, a tall red lamp on each corner."""
    Y = h + .3
    if detail == 2:
        g.face([g.add((x, -h - .012 + max(0, z - 1.5) * .06, z)) for x, z in ((-1.06, 1.60), (1.06, 1.60), (1.06, 2.76), (-1.06, 2.76))], 'screen', out=(0, -1, 0))
        for s in (1, -1): g.face([g.add((s * x, -h - .012, z)) for x, z in ((1.0, .66), (1.14, .66), (1.14, 1.56), (1.0, 1.56))], 'tail', out=(0, -1, 0))
        return
    e.end(-1, Y, 'black', [(-1.13, 1.66, 2.70), (-1.05, 1.58, 2.79), (1.05, 1.58, 2.79), (1.13, 1.66, 2.70)], .006)
    e.end(-1, Y, 'screen', [(-1.07, 1.70, 2.36), (-1.0, 1.64, 2.40), (1.0, 1.64, 2.40), (1.07, 1.70, 2.36)], .012)
    e.end(-1, Y, 'black', [(1.02, .62, 1.62), (1.26, .62, 1.62)], .009, True); e.end(-1, Y, 'tail', [(1.055, .67, 1.57), (1.23, .67, 1.57)], .016, True)
    e.end(-1, Y, 'black', [(-.66, .84, 1.28), (.66, .84, 1.28)], .012)
    if detail: return
    for z in (.90, .98, 1.06, 1.14, 1.22): e.end(-1, Y, 'grey', [(-.62, z - .010, z + .010), (.62, z - .010, z + .010)], .016)
    for z in (.93, 1.12): e.end(-1, Y, 'white' if z < 1 else 'amber', [(1.075, z, z + .11), (1.21, z, z + .11)], .022, True)
    e.end(-1, Y, 'seam', [(-1.0, .60, .612), (1.0, .60, .612)], .008); e.end(-1, Y, 'seam', [(-1.0, 1.44, 1.452), (1.0, 1.44, 1.452)], .008)
    e.end(-1, Y, 'white', [(-.26, .66, .77), (.26, .66, .77)], .014); e.end(-1, Y, 'amber', [(.78, .47, .52), (1.02, .47, .52)], .012, True)
    e.end(-1, Y, 'dark', [(-1.18, .28, .40), (1.18, .28, .40)], .008); e.end(-1, Y, 'tail', [(-.16, 2.70, 2.74), (.16, 2.70, 2.74)], .014)

def pods(spans, detail, high=.19):
    """The white covers in a row over the gas bottles and the cooler."""
    g = Geo()
    for i, (a, b) in enumerate(spans): g.extend(hump(a, b, detail, high=high * (1.12 if i % 2 else 1)))
    return g
def hump(y0, y1, detail, mat='roof', w=1.96, high=.27):
    """A long rounded cover."""
    g = Geo(); rows = []
    prof = [(w / 2, 2.95), (w / 2 - .03, 2.98 + high * .45), (w / 2 - .20, 2.98 + high), (-w / 2 + .20, 2.98 + high), (-w / 2 + .03, 2.98 + high * .45), (-w / 2, 2.95)]
    for y, k in ((y0, .0), (y0 - .16, 1), (y1 + .16, 1), (y1, .0)): rows.append([g.add((x * (1 if k else .92), y, z if k else 2.95)) for x, z in prof])
    for a, b in zip(rows, rows[1:]):
        for j in range(5): g.face((a[j], a[j + 1], b[j + 1], b[j]), mat, away=(0, (y0 + y1) / 2, 2.4))
    if not detail:
        n = max(2, round((y0 - y1) / 1.4))
        for i in range(1, n):
            y = y0 - .16 + (y1 - y0 + .32) * i / n
            g.face([g.add((x, yy, 2.985 + high)) for x, yy in ((-w / 2 + .2, y - .01), (w / 2 - .2, y - .01), (w / 2 - .2, y + .01), (-w / 2 + .2, y + .01))], 'seam', out=(0, 0, 1))
    return g
def trolley(detail):
    """The trolleybus's roof: long covers in the line's colour along both edges, the electric gear between, the poles' foot."""
    g = Geo()
    for s in (1, -1):
        slab(g, [[(s * a, y, 2.90), (s * b, y, 2.90), (s * (b - .06), y, 3.22 if k else 2.96), (s * a, y, 3.22 if k else 2.96)] for y, k, a, b in ((4.3, 0, .84, 1.06), (3.9, 1, .84, 1.08), (-4.2, 1, .84, 1.08), (-4.6, 0, .84, 1.06))], 'roof')
        if not detail:
            for i in range(6): box(g, 'black', s * 1.055, -2.6 - i * .22, 3.02, .03, .12, .13)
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
        gas = pods(((4.3, 3.2), (1.4, -.36), (-.40, -2.0), (-2.04, -4.0)), min(d, 1))
        out['Bus_%sgas_' % p], out['Bus_%stroll_' % p] = gas, trolley(min(d, 1))
        a = body(8.8, LONG[0]['doors'], LONG[0]['axles'], True, False, d); a.extend(pods(((3.2, 1.9), (-.6, -2.6)), min(d, 1), .15))
        b = body(8.8, LONG[1]['doors'], LONG[1]['axles'], False, True, d); b.extend(pods(((1.2, -1.2),), min(d, 1), .15))
        out['Long0_' + p], out['Long1_' + p] = a, b
    out['wheel_'] = wheel(R, RIM)
    return out

if __name__ == '__main__':
    clear(); write('B1821', groups())
