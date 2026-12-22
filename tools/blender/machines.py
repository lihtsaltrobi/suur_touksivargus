# B1820: the heavy machines made in Blender from code: the farm tractor with its trailer and cultivator, and the bulldozer.
# No maker's name, badge or logo anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/machines.py -- \
#       --out public/models/machines.glb [--renders DIR] [--only Dozer] [--views side,front]
#
# In the file, by the first part of the name (public/farm-machines-art.js and trucks-art.js put them together):
#   (none)               the tractor on no wheels, in the frame of the vehicle (thing-rules.js hulls)
#   dozer_               the bulldozer with its tracks, blade and ripper
#   haagis_ kult_        the trailer and the cultivator, the eye of the drawbar at y 0 (farm-machines-rules.js tools)
#   wheel_ sprocket_     a farm tyre with its lugs and the wheel in the end of a track, 1 m across
#
# The bars, slabs and tyres are those of lorry.py, the export and the renders those of sportcar.py.
#
# Frame: Blender x to the right, +y forwards, z up, metres.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from lorry import block, pair, rod, wall, rect, guard, slab

LOOKS = dict(red=0xd5262b, blue=0x1a5fb4, seam=0x8b939d, maize=0xe8c33a, bark2=0x8a6444)
def hull(g, rows, mats, caps=(None, None)):
    """A closed surface through rows of points of one count; mats: a material for each side, or a function (row, side)."""
    idx = [[g.add(v) for v in r] for r in rows]; n = len(rows[0]); mid = lambda r: sum((Vector(v) for v in r), Vector()) / len(r)
    for k, (a, b) in enumerate(zip(idx, idx[1:])):
        c = (mid(rows[k]) + mid(rows[k + 1])) / 2
        for i in range(n):
            j = (i + 1) % n; g.face((a[i], a[j], b[j], b[i]), mats(k, i) if callable(mats) else mats, away=c)
    for i, k in ((0, 1), (-1, -2)): g.face(idx[i], caps[i] or (mats if isinstance(mats, str) else 'paint'), out=mid(rows[i]) - mid(rows[k]))
def mirror(pts): return pts + [(-x, y, z) for x, y, z in reversed(pts) if abs(x) > 1e-6]
def pipe(g, mat, pts, r, seg=6):
    for p, q in zip(pts, pts[1:]): rod(g, mat, p, q, r, seg=seg)
def front(g, mat, x0, x1, z0, z1, y0, y1=None, both=True):
    """A flat piece facing forwards, its foot at y0, its top at y1."""
    for m in (1, -1) if both else (1,): g.face([g.add((m * x, y, z)) for x, y, z in ((x0, y0, z0), (x1, y0, z0), (x1, y0 if y1 is None else y1, z1), (x0, y0 if y1 is None else y1, z1))], mat, out=(0, 1, 0))
def cabin(g, plan, zs, roof, mat='paint', post=.035):
    """Glass all round between dark posts under an overhanging roof. plan: (x, y) of the right side from the front to the
    rear; zs: (height, how much wider than the plan); roof: (z, out, thick)."""
    ring = lambda z, e: mirror([(x + (e if x else 0), y, z) for x, y in plan])
    rows = [ring(z, e) for z, e in zs]
    hull(g, rows, lambda k, i: 'black' if k == 0 else 'glass', ('black', 'black'))
    for i in range(len(rows[0])):
        if not rows[0][i][0]: continue                               # one pane in front and one behind
        for a, b in zip(rows[1:], rows[2:]): rod(g, 'black', a[i], b[i], post, seg=5)
    y0, y1 = max(y for _, y in plan), min(y for _, y in plan); w = max(x for x, _ in plan); z, e, h = roof; c = .10
    top = lambda d, z: mirror([(w + e - c - d, y0 + e - d, z), (w + e - d, y0 + e - c - d, z), (w + e - d, y1 - e + c + d, z), (w + e - c - d, y1 - e + d, z)])
    hull(g, [top(.05, z - .02), top(0, z + .02), top(0, z + h * .65), top(.09, z + h)], mat, ('black', mat))

# ---------------------------------------------------------------------------------------------------------- tractor
def tractor():
    g = Geo()
    # the bonnet: falling towards the nose, its edges cut, a dark grille with the lamps in it
    def sect(y, w, z0, z1): return mirror([(w - .03, y, z0), (w, y, z0 + .08), (w, y, z1 - .16), (w - .07, y, z1 - .045), (w - .20, y, z1)])
    hull(g, [sect(1.99, .27, .84, 1.24), sect(1.93, .315, .80, 1.31), sect(1.55, .335, .80, 1.385), sect(.8, .35, .82, 1.47), sect(-.04, .37, .84, 1.54)], 'paint')
    front(g, 'black', 0, .235, .87, 1.20, 1.995); front(g, 'head', .10, .225, 1.09, 1.18, 2.004); front(g, 'white', .10, .225, 1.05, 1.07, 2.004)
    for i in range(4): front(g, 'seam', 0, .22, .89 + i * .038, .902 + i * .038, 2.002)
    def one(m):
        # louvres and the panel gaps of the side, a pale line under the edge
        wall(g, 'black', m, [(1.40, .86), (.62, .86), (.62, 1.15), (1.40, 1.09)], .352)
        for i in range(5): y = 1.32 - i * .15; wall(g, 'seam', m, [(y, .89), (y - .05, .89), (y - .05, 1.07), (y, 1.07)], .355)
        edge = [(.321, 1.92, 1.09), (.341, 1.55, 1.165), (.356, .8, 1.255), (.376, -.03, 1.32)]
        for (x0, y0, h0), (x1, y1, h1) in zip(edge, edge[1:]): g.face([g.add(v) for v in ((m * x0, y0, h0), (m * x1, y1, h1), (m * x1, y1, h1 + .035), (m * x0, y0, h0 + .035))], 'white', out=(m, 0, 0))
    pair(one)
    # the engine and gearbox, the front axle with its hubs, the weights on the nose, the tank under the cab
    block(g, 'well', 0, .95, .68, .46, 1.9, .34); block(g, 'well', 0, -.65, .80, .56, 1.7, .50); block(g, 'seam', 0, .35, .60, .36, .5, .30)
    block(g, 'well', 0, 1.25, .46, 1.10, .17, .15); block(g, 'well', 0, 1.62, .66, .30, .70, .16)
    pair(lambda m: (block(g, 'paint', m * .50, 1.25, .46, .12, .24, .26), rod(g, 'chrome', (m * .14, 1.10, .50), (m * .52, 1.10, .50), .022, seg=5)))
    for i in range(7): block(g, 'hub', -.27 + i * .09, 1.96, .62, .07, .15, .34)
    block(g, 'black', -.62, .10, .74, .30, .62, .42); rod(g, 'black', (-.72, .32, .92), (-.72, .32, 1.0), .05)
    # the rear axle, the fenders round the big wheels, a flat ledge outside, the lamps on them
    rod(g, 'well', (-.62, -.95, .80), (.62, -.95, .80), .17, seg=8)
    guard(g, -.95, .80, .845, .56, 1.05, 14, 152, 9, 'paint')
    def lamps(m):
        block(g, 'black', m * .84, -1.70, 1.34, .34, .05, .15); block(g, 'tail', m * .90, -1.73, 1.34, .17, .03, .10); block(g, 'amber', m * .755, -1.73, 1.34, .09, .03, .10)
        block(g, 'amber', m * 1.0, -.10, 1.36, .06, .05, .10)
        for z in (.45, .74, 1.03): block(g, 'black', m * .70, -.02, z, .30, .24, .035)
        pair(lambda s: rod(g, 'black', (m * .70 + s * .14, .06, 1.10), (m * .70 + s * .14, .06, .44), .016, seg=4))
        rod(g, 'chrome', (m * .74, .02, 1.25), (m * .74, .02, 1.95), .015, seg=5)
        # the mirrors on their arms
        rod(g, 'black', (m * .62, -.02, 2.42), (m * .92, .10, 2.36), .014, seg=4); block(g, 'black', m * .93, .10, 2.18, .19, .06, .36); g.face([g.add((m * x, .068, z)) for x, z in ((.85, 2.03), (1.01, 2.03), (1.01, 2.33), (.85, 2.33))], 'chrome', out=(0, -1, 0))
        # work lamps under the edge of the roof, forwards and backwards
        block(g, 'black', m * .50, .02, 2.60, .17, .06, .11); block(g, 'white', m * .50, .055, 2.60, .13, .02, .075); block(g, 'black', m * .50, -1.80, 2.60, .17, .06, .11); block(g, 'white', m * .50, -1.835, 2.60, .13, .02, .075)
    pair(lamps)
    # the cab, its floor over the gearbox, the beacon, the exhaust up the right post
    cabin(g, [(0, -.03), (.46, -.05), (.68, -.20), (.70, -1.0), (.64, -1.72), (0, -1.76)], [(1.10, -.05), (1.42, 0), (2.0, .01), (2.62, -.05)], (2.64, .06, .15), 'white')
    pair(lambda m: rod(g, 'black', (m * .70, -.98, 1.40), (m * .66, -.98, 2.64), .035, seg=5))
    rod(g, 'black', (.50, -1.30, 2.76), (.50, -1.30, 2.80), .07, seg=8); rod(g, 'amber', (.50, -1.30, 2.80), (.50, -1.30, 2.90), .055, .045, seg=8)
    pipe(g, 'hub', [(.34, .22, 1.20), (.50, .20, 1.34)], .045); rod(g, 'hub', (.50, .20, 1.34), (.50, .16, 2.05), .075, seg=8); pipe(g, 'chrome', [(.50, .16, 2.05), (.50, .14, 2.60), (.58, .10, 2.72)], .04, 7)
    # behind: the linkage with its arms and rods, the shaft in its guard, the drawbar
    def link(m):
        pipe(g, 'seam', [(m * .24, -1.55, .60), (m * .36, -2.06, .56)], .035); rod(g, 'chrome', (m * .30, -1.80, .58), (m * .24, -1.62, 1.12), .022, seg=5); block(g, 'red', m * .36, -2.06, .56, .05, .08, .09)
    pair(link); block(g, 'well', 0, -1.58, 1.05, .56, .24, .20); rod(g, 'seam', (0, -1.62, .98), (0, -1.95, .84), .028, seg=5)
    block(g, 'black', 0, -1.62, .74, .24, .22, .05); rod(g, 'chrome', (0, -1.50, .66), (0, -1.70, .66), .035); block(g, 'well', 0, -1.80, .47, .14, .60, .06); rod(g, 'chrome', (0, -2.06, .44), (0, -2.06, .58), .03)
    block(g, 'white', .48, -1.745, 1.22, .26, .02, .09)
    return g

# -------------------------------------------------------------------------------------------------------- bulldozer
WHEEL, HALF = 1.35, .455      # trucks-art.js bodies.Dozer: the wheels in the ends of a track at y ±1.35, z .48
def belt(step):
    """Points of the track round its two ends: (y, z, out y, out z)."""
    out = []; r = HALF; z = .485; arc = math.pi * r; run = 2 * WHEEL; n = round((2 * arc + 2 * run) / step)
    for i in range(n):
        s = (2 * arc + 2 * run) * i / n
        if s < run: out.append((-WHEEL + s, z + r, 0, 1))
        elif s < run + arc: t = (s - run) / r; out.append((WHEEL + r * math.sin(t), z + r * math.cos(t), math.sin(t), math.cos(t)))
        elif s < 2 * run + arc: out.append((WHEEL - (s - run - arc), z - r, 0, -1))
        else: t = (s - 2 * run - arc) / r; out.append((-WHEEL - r * math.sin(t), z - r * math.cos(t), -math.sin(t), -math.cos(t)))
    return out
def dozer():
    g = Geo(); path = belt(.262); n = len(path)
    def track(m):
        x0, x1, t = m * .92, m * 1.44, .055
        rows = [[(x0, y, z), (x1, y, z), (x1, y - Y * t, z - Z * t), (x0, y - Y * t, z - Z * t)] for y, z, Y, Z in path]
        idx = [[g.add(v) for v in r] for r in rows]
        for i in range(n):
            a, b = idx[i], idx[(i + 1) % n]; y, z, Y, Z = path[i]
            g.face((a[0], a[1], b[1], b[0]), 'well', out=(0, Y, Z)); g.face((a[2], a[3], b[3], b[2]), 'hub', out=(0, -Y, -Z)); g.face((a[1], a[2], b[2], b[1]), 'hub', out=(m, 0, 0)); g.face((a[3], a[0], b[0], b[3]), 'hub', out=(-m, 0, 0))
            # a bar across each shoe
            h, w = .035, .035; T = (Z, -Y); at = lambda x, s, u: (x, y + T[0] * s + Y * u, z + T[1] * s + Z * u)
            slab(g, [[at(x, -w, -.004), at(x, w, -.004), at(x, w * .5, h), at(x, -w * .5, h)] for x in (x0, x1)], 'hub')
        # the frame between the runs with its rollers and the guard over them, the push arm outside
        block(g, 'paint', m * 1.18, 0, .56, .34, 1.72, .30); block(g, 'black', m * 1.36, 0, .33, .05, 1.62, .13)
        for i in range(5): rod(g, 'seam', (m * 1.02, -.72 + i * .36, .20), (m * 1.40, -.72 + i * .36, .20), .125, seg=8)
        rod(g, 'seam', (m * 1.02, .25, .82), (m * 1.36, .25, .82), .07, seg=7)
        block(g, 'paint', m * 1.535, 1.05, .50, .11, 2.50, .24); rod(g, 'seam', (m * 1.44, -.16, .50), (m * 1.61, -.16, .50), .13, seg=10); block(g, 'black', m * 1.535, 1.2, .50, .125, .10, .26)
        rod(g, 'paint', (m * 1.50, 1.10, .62), (m * 1.42, 1.78, .84), .06, seg=7); rod(g, 'chrome', (m * 1.42, 1.78, .84), (m * 1.38, 2.34, .98), .032, seg=6)
        # the rams that lift the blade
        rod(g, 'black', (m * .66, 1.02, 1.50), (m * .66, 1.46, 1.24), .062, seg=8); rod(g, 'chrome', (m * .66, 1.46, 1.24), (m * .66, 2.26, .80), .034, seg=6); block(g, 'paint', m * .64, 1.10, 1.44, .10, .26, .28)
        # the ledge over the track with its step and rail, the box behind it
        block(g, 'paint', m * 1.13, -.42, 1.06, .62, 2.0, .06); block(g, 'black', m * 1.13, -.42, 1.095, .54, 1.7, .012); block(g, 'black', m * 1.40, .32, .78, .08, .34, .04)
        block(g, 'paint', m * 1.13, -1.18, 1.27, .50, .46, .36); block(g, 'black', m * 1.13, -1.18, 1.46, .40, .30, .02)
        pipe(g, 'black', [(m * 1.38, .20, 1.08), (m * 1.38, .16, 1.62), (m * 1.38, -.10, 1.62)], .018, 5)
    pair(track)
    # the belly and the bonnet: high at the cab, falling to the nose, cut edges, the grille in a dark frame
    hull(g, [mirror([(.40, y, .34 + e), (.62, y, .52 + e), (.62, y, 1.05), (.40, y, 1.10)]) for y, e in ((1.72, .12), (1.5, 0), (-1.5, 0), (-1.66, .1))], 'well')
    def sect(y, w, z1): return mirror([(w, y, .92), (w, y, z1 - .15), (w - .09, y, z1 - .035), (w - .26, y, z1)])
    hull(g, [sect(1.86, .50, 1.56), sect(1.80, .56, 1.62), sect(1.0, .60, 1.68), sect(.16, .64, 1.75)], 'paint')
    front(g, 'black', 0, .44, .97, 1.44, 1.866); front(g, 'seam', 0, .018, .98, 1.43, 1.874)
    for i in range(7): front(g, 'hub', .03, .42, 1.0 + i * .062, 1.03 + i * .062, 1.872)
    def flank(m):
        for i in range(6):
            y0 = 1.58 - i * .19; x = lambda y: m * (.56 + (1.80 - y) * .05 + .006)
            g.face([g.add(v) for v in ((x(y0), y0, 1.06), (x(y0 - .11), y0 - .11, 1.06), (x(y0 - .11), y0 - .11, 1.42), (x(y0), y0, 1.42))], 'black', out=(m, 0, 0))
    pair(flank)
    rod(g, 'hub', (.34, .95, 1.62), (.34, .95, 2.10), .085, seg=9); pipe(g, 'chrome', [(.34, .95, 2.10), (.34, .95, 2.40), (.34, .84, 2.50)], .05, 8)
    rod(g, 'black', (-.32, .98, 1.62), (-.32, .98, 1.86), .055, seg=7); rod(g, 'black', (-.32, .98, 1.86), (-.32, .98, 2.02), .11, .09, seg=9)
    # the cab on its floor, the frame that holds it when it rolls, lamps under the roof, the beacon
    block(g, 'paint', 0, -.55, 1.18, 1.56, 1.50, .24); block(g, 'black', 0, -.55, 1.31, 1.5, 1.44, .03)
    cabin(g, [(0, .14), (.50, .12), (.76, -.10), (.78, -.72), (.72, -1.24), (0, -1.28)], [(1.30, 0), (1.62, 0), (2.62, -.06)], (2.63, .07, .15))
    pair(lambda m: (rod(g, 'black', (m * .78, -.98, 1.30), (m * .72, -.98, 2.64), .04, seg=5), rod(g, 'chrome', (m * .83, -.06, 1.55), (m * .83, -.06, 2.05), .015, seg=5)))
    def lamps(m):
        block(g, 'black', m * .55, .22, 2.71, .24, .08, .14); block(g, 'white', m * .55, .265, 2.71, .18, .02, .09)
        block(g, 'black', m * .74, 1.12, 1.62, .22, .14, .17); block(g, 'black', m * .72, 1.12, 1.52, .06, .06, .10); block(g, 'head', m * .74, 1.195, 1.62, .18, .02, .13)   # the head lamps over the rams
        block(g, 'black', m * .50, -1.36, 2.71, .24, .08, .12); block(g, 'white', m * .57, -1.405, 2.71, .08, .02, .08); block(g, 'tail', m * .45, -1.405, 2.71, .10, .02, .08)
    pair(lamps); rod(g, 'black', (.45, -.95, 2.76), (.45, -.95, 2.80), .09, seg=8); rod(g, 'amber', (.45, -.95, 2.80), (.45, -.95, 2.93), .07, .055, seg=8)
    # the blade: hollow in front, thicker behind, cheeks at the ends, the edge of steel, ribs on the back
    prof = [(2.66, .05), (2.50, .24), (2.40, .48), (2.38, .72), (2.44, .95), (2.58, 1.14)]
    for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
        for d, mat, o in ((0, 'paint', 1), (-.07, 'paint', -1)): g.face([g.add(v) for v in ((-1.73, y0 + d, z0), (1.73, y0 + d, z0), (1.73, y1 + d, z1), (-1.73, y1 + d, z1))], mat, out=(0, o, .1))
    g.face([g.add(v) for v in ((-1.73, 2.58, 1.14), (1.73, 2.58, 1.14), (1.73, 2.51, 1.14), (-1.73, 2.51, 1.14))], 'paint', out=(0, 0, 1))
    slab(g, [[(x, 2.70, .03), (x, 2.665, .02), (x, 2.50, .22), (x, 2.53, .25)] for x in (-1.735, 1.735)], 'seam')
    def cheek(m):
        slab(g, [[(m * x, 2.70, .03), (m * x, 2.40, .08), (m * x, 2.30, .72), (m * x, 2.62, 1.16)] for x in (1.70, 1.75)], 'paint')
        block(g, 'paint', m * .62, 2.24, .62, .14, .12, .60); block(g, 'paint', m * 1.45, 2.24, .62, .20, .12, .66)
        for x in (.30, 1.05): block(g, 'black', m * x, 2.28, .62, .05, .05, .60)
    pair(cheek); block(g, 'paint', 0, 2.31, .92, 2.9, .10, .10); block(g, 'paint', 0, 2.33, .34, 2.9, .10, .10)
    # the tank behind the cab, the ripper with three teeth on its frame and rams
    hull(g, [mirror([(.60, y, 1.04), (.60, y, z - .08), (.52, y, z)]) for y, z in ((-1.28, 1.56), (-1.62, 1.50), (-1.70, 1.42))], 'paint')
    block(g, 'paint', 0, -2.38, .92, 1.55, .20, .24)
    def rip(m):
        block(g, 'paint', m * .52, -1.99, .80, .11, .76, .16); rod(g, 'black', (m * .30, -1.62, 1.24), (m * .30, -2.02, 1.08), .055, seg=7); rod(g, 'chrome', (m * .30, -2.02, 1.08), (m * .30, -2.32, .98), .03, seg=6)
    pair(rip)
    for x in (-.55, 0, .55): slab(g, [[(x + s, y0, z), (x + s, y1, z), (x - s, y1, z), (x - s, y0, z)] for y0, y1, z, s in ((-2.40, -2.62, 1.16, .04), (-2.40, -2.62, .55, .04), (-2.33, -2.53, .32, .04), (-2.17, -2.23, .16, .02))], 'seam')
    return g

# ------------------------------------------------------------------------------------------------------- implements
def eye(g, z=.55): rod(g, 'chrome', (0, 0, z - .06), (0, 0, z + .06), .07, seg=8)
def trailer():
    """tools.Haagis: the axle at 3.6, the box from 1.1 to 5.7, 2.2 wide, its edge 1.35 up."""
    g = Geo(); y0, y1, w = -1.1, -5.7, 1.1; eye(g)
    pair(lambda m: slab(g, [[(m * x - .04, y, z - .05), (m * x + .04, y, z - .05), (m * x + .04, y, z + .05), (m * x - .04, y, z + .05)] for x, y, z in ((.05, -.04, .55), (.43, -1.35, .71))], 'well'))
    rod(g, 'chrome', (-.16, -.62, .02), (-.16, -.62, .78), .035); block(g, 'black', -.16, -.62, .02, .18, .18, .03)
    pair(lambda m: block(g, 'well', m * .45, -3.4, .72, .09, 4.5, .16))
    for i in range(6): block(g, 'well', 0, -1.4 - i * .8, .83, 1.45, .07, .07)
    rod(g, 'well', (-.9, -3.6, .42), (.9, -3.6, .42), .05); pair(lambda m: block(g, 'well', m * .45, -3.6, .55, .09, .7, .18))
    # the floor of boards, sides of pressed steel between posts, a tailboard with its hooks
    block(g, 'bark2', 0, -3.4, .89, 2.16, 4.58, .05)
    for i in range(1, 7): x = -1.05 + i * .3; g.face([g.add(v) for v in ((x - .008, y0 - .04, .918), (x + .008, y0 - .04, .918), (x + .008, y1 + .04, .918), (x - .008, y1 + .04, .918))], 'well', out=(0, 0, 1))
    def one(m):
        block(g, 'paint', m * (w - .03), -3.4, 1.13, .05, 4.6, .44)
        for z in (1.03, 1.17): block(g, 'paint', m * (w + .005), -3.4, z, .03, 4.4, .06)
        for i in range(5): block(g, 'paint', m * (w - .005), y0 - .05 - i * 1.125, 1.10, .07, .08, .50)
        block(g, 'white', m * (w + .024), -1.5, 1.10, .008, .22, .05); block(g, 'white', m * (w + .024), -5.3, 1.10, .008, .22, .05)
        block(g, 'black', m * .92, y1 - .03, .70, .30, .05, .13); block(g, 'red', m * .98, y1 - .06, .70, .14, .02, .09); block(g, 'amber', m * .85, y1 - .06, .70, .07, .02, .09)
        block(g, 'chrome', m * .97, y1 - .015, 1.22, .10, .05, .06)
    pair(one); pair(lambda m: block(g, 'black', m * .92, -4.10, .62, .34, .02, .48))
    for y in (y0, y1): block(g, 'paint', 0, y, 1.13, 2.12, .05, .44); block(g, 'paint', 0, y + (.03 if y == y0 else -.03), 1.12, 2.0, .03, .07)
    block(g, 'well', 0, y1, .70, 2.1, .06, .08); block(g, 'white', 0, y1 - .04, .70, .44, .02, .10)
    return g
def cultivator():
    """tools.Kultivaator: the tines about 2 behind the eye, 3 m wide, the frame from .6 to 2.6."""
    g = Geo(); eye(g, .52)
    pair(lambda m: slab(g, [[(m * x - .04, y, z - .05), (m * x + .04, y, z - .05), (m * x + .04, y, z + .05), (m * x - .04, y, z + .05)] for x, y, z in ((.05, -.02, .52), (.45, -1.3, .60))], 'paint'))
    for y in (-1.30, -1.75, -2.15): block(g, 'paint', 0, y, .62, 2.96, .09, .09)
    for x in (-1.2, -.45, .45, 1.2): block(g, 'paint', x, -1.75, .69, .08, 1.0, .06)
    # the mast with the strut and its ram
    pair(lambda m: rod(g, 'paint', (m * .30, -1.32, .66), (m * .06, -1.36, 1.0), .035, seg=6)); rod(g, 'paint', (0, -1.38, .98), (0, -2.15, .68), .03, seg=6); rod(g, 'chrome', (0, -.30, .60), (0, -1.34, .96), .025, seg=6)
    # spring tines in three rows, each a bent leaf with a point
    for i in range(12):
        x = -1.40 + i * 2.8 / 11; y = (-1.30, -2.15, -1.75)[i % 3]
        slab(g, [[(x - .022, a, z), (x + .022, a, z), (x + .022, a - t, z), (x - .022, a - t, z)] for a, z, t in ((y + .03, .57, .02), (y - .17, .50, .02), (y - .20, .32, .02), (y - .04, .12, .02))], 'red')
        slab(g, [[(x - s, a, z), (x + s, a, z), (x + s, a - .012, z + .02), (x - s, a - .012, z + .02)] for a, z, s in ((y - .10, .19, .03), (y - .02, .09, .06), (y + .07, .02, .008))], 'chrome')
    # the crumbler roller of bars behind it on two arms
    pair(lambda m: (slab(g, [[(m * 1.30 - .03, y, z - .04), (m * 1.30 + .03, y, z - .04), (m * 1.30 + .03, y, z + .04), (m * 1.30 - .03, y, z + .04)] for y, z in ((-2.10, .62), (-2.44, .22))], 'paint'), rod(g, 'seam', (m * 1.25, -2.44, .20), (m * 1.27, -2.44, .20), .18, seg=10)))
    for i in range(8): t = 2 * math.pi * i / 8; y, z = -2.44 + .165 * math.cos(t), .20 + .165 * math.sin(t); rod(g, 'seam', (-1.25, y, z), (1.25, y, z), .016, seg=4)
    pair(lambda m: (block(g, 'amber', m * 1.44, -1.245, .62, .08, .02, .08), block(g, 'red', m * 1.44, -2.20, .62, .08, .02, .08)))
    return g

# ------------------------------------------------------------------------------------------------------------ wheels
def rings(g, prof, seg, mats):
    """Rings (x, r) round the axle joined one to the next; mats[i] of the piece after ring i."""
    c = [[g.add((x, r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg))) for i in range(seg)] for x, r in prof]
    for k, (a, b) in enumerate(zip(c, c[1:])):
        dx, dr = prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]                    # outside is to the left of the way along
        for i in range(seg): t = 2 * math.pi * (i + .5) / seg; g.face((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]), mats[k], out=(-dr, dx * math.cos(t), dx * math.sin(t)))
    return c
def farm_wheel():
    """1 m across and .275 wide, its face towards +x: a soft tyre with slanting lugs in two rows, a dished rim."""
    g = Geo(); W, R, seg, n = .1375, .462, 22, 11
    c = rings(g, [(-W, .28), (-W, .40), (-W + .03, .448), (0, R), (W - .03, .448), (W, .40), (W - .012, .30), (W - .03, .285), (.025, .25), (.02, .15), (.06, .13), (.06, .0001)], seg, ['tyre'] * 6 + ['maize'] * 3 + ['hub'] * 2)
    g.face(c[0], 'hub', out=(-1, 0, 0))
    for m in (1, -1):
        for i in range(n):
            t0 = 2 * math.pi * (i + (.5 if m < 0 else 0)) / n; at = lambda x, t, r: (m * x, r * math.cos(t), r * math.sin(t)); w = .050
            rows = [(-.008, t0 + .20, R - .012, .5), (.070, t0 + .09, .452, .496), (W - .004, t0, .418, .468)]
            slab(g, [[at(x, t - w, r0), at(x, t + w, r0), at(x, t + w * .75, r1), at(x, t - w * .75, r1)] for x, t, r0, r1 in rows], 'tyre')
    for i in range(8): t = 2 * math.pi * i / 8; f = lambda r, s: g.add((.027, r * math.cos(t) - s * math.sin(t), r * math.sin(t) + s * math.cos(t))); g.face([f(.185, -.016), f(.203, 0), f(.185, .016), f(.167, 0)], 'hub', out=(1, 0, 0))
    return g
def sprocket():
    """The wheel in the end of a track, 1 m across and .4 wide, its face towards +x: a disc with holes and a hub."""
    g = Geo(); c = rings(g, [(-.2, .40), (-.2, .5), (.2, .5), (.2, .40), (.15, .37), (.15, .20), (.24, .17), (.24, .0001)], 16, ['seam', 'seam', 'seam', 'hub', 'paint', 'hub', 'seam']); g.face(c[0], 'hub', out=(-1, 0, 0))
    for i in range(6): t = 2 * math.pi * i / 6; g.face([g.add((.154, .285 * math.cos(t) + .052 * math.cos(a), .285 * math.sin(t) + .052 * math.sin(a))) for a in (math.pi * k / 3 for k in range(6))], 'well', out=(1, 0, 0))
    return g

def build(): return {'': tractor(), 'dozer_': dozer(), 'haagis_': trailer(), 'kult_': cultivator(), 'wheel_': farm_wheel(), 'sprocket_': sprocket()}

# (pack, paint, wheels: (pack, x, y, z, across, width against the wheel's own), the middle of the picture), as the game has them
MADE = {'Tractor': ('', '3f8f3a', [('wheel', .83, -.95, .80, 1.6, 1), ('wheel', .72, 1.25, .46, .92, 1.186)], 0), 'Dozer': ('dozer', 'ffb21c', [('sprocket', 1.18, y, .485, .80, 1) for y in (1.35, -1.35)], 0),
        'Haagis': ('haagis', 'c8392f', [('wheel', .92, -3.6, .42, .84, 1.2)], 3.2), 'Kultivaator': ('kult', '2f6db3', [], 1.6)}
VIEWS = {'front34': ((4.9, 7.6, 2.9), (0, .1, 1.15), 48), 'side': ((11, 0, 1.6), (0, 0, 1.25), 55), 'front': ((0, 10.5, 1.6), (0, 0, 1.3), 60), 'rear34': ((-4.9, -7.4, 3.2), (0, -.1, 1.1), 48), 'top': ((0, 0, 14), (0, 0, 0), 50)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); groups = build(); made = lib.objects_by_material(groups); lib.export(made, os.path.abspath(o['out']))
    print('B1820 STATS', json.dumps({**{k or 'tractor': tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup(o['size'])
    for name, (pack, paint, wheels, mid) in MADE.items():
        if o.get('only') and name not in o['only'].split(','): continue
        for ob in bpy.data.objects: ob.hide_render = ob.name not in ('ground', 'cam')
        bpy.data.materials['paint'].diffuse_color = lib.material_copy_colour(int(paint, 16)); col = []
        def put(ob, loc, scale=(1, 1, 1), turn=0):
            q = ob.copy(); q.data = ob.data.copy(); q.location = loc; q.scale = scale; q.rotation_euler = (0, 0, turn); q.hide_render = False; bpy.context.scene.collection.objects.link(q); col.append(q)
        for ob in made:
            p = ob.name.rsplit('_', 1)[0] if '_' in ob.name else ''
            if p == pack: put(ob, (0, mid, 0))
            for w, x, y, z, size, wide in wheels:
                if p == w:
                    for m in (1, -1): put(ob, (m * x, y + mid, z), (size * wide, size, size), 0 if m > 0 else math.pi)
        lib.render_views(cam, 'new-' + name, folder)
        for q in col: bpy.data.objects.remove(q, do_unlink=True)

if __name__ == '__main__': main()
