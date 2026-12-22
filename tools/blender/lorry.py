# B1820: the lorries made in Blender from code: one modern European cab over the engine, low for the box lorry, high with a
# sleeping cabin for the articulated and the timber lorry, long with a second row of doors for the fire engine, and what
# stands on each frame behind it. No maker's name, badge or logo anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/lorry.py -- \
#       --out public/models/lorry.glb [--renders DIR] [--lod 1] [--only Rig] [--views side,front]
#
# In the file, by the first part of the name (public/trucks-art.js puts them together):
#   (none)                        the foot every cab has: bumper, lamps, steps, mudguards; its front at y 0
#   low_ high_ crew_              the cab on it
#   box_ boxedge_ tractor_ timber_ fire_    what is behind it, in the frame of the vehicle (thing-rules.js hulls)
#   semi_ semiedge_ pole_         the two trailers, the hitch at y 0; load_ the logs of a lorry, the trailer's are longer
#   lod1… of each                 plainer ones for afar
#   wheel_ dual_                  a steered wheel and a driven one, 1 m across
# *edge_paint is the second colour of a box.
#
# The bands thrown on the surface, the bars and the export are those of hatch.py and sportcar.py.
#
# Frame: Blender x to the right, +y forwards, z up, metres.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, pchip, tri_count
from hatch import Body, band, line, around, flat, mirrored, slab, shrink

# ------------------------------------------------------------------------------------------------------ small pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
def block(g, mat, x, y, z, w, d, h, slant=0.0):
    """A box round (x, y, z); slant: its top further back."""
    a, b = [[(x + sx * w / 2, y + sy * d / 2 - (slant if t > 0 else 0), z + t * h / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for t in (-1, 1)]
    slab(g, [a, b], mat)
def pair(f):
    for m in (1, -1): f(m)
def rod(g, mat, p, q, r0, r1=None, seg=8, cap=None):
    """A round bar from p to q."""
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u)
    ring = lambda c, r: [g.add(c + (u * math.cos(2 * math.pi * (i + .5) / seg) + v * math.sin(2 * math.pi * (i + .5) / seg)) * r) for i in range(seg)]
    a, b = ring(p, r0), ring(q, r1 or r0)
    for i in range(seg): g.face((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]), mat, away=(p + q) / 2)
    g.face(a, cap or mat, out=-d); g.face(b, cap or mat, out=d)
def wall(g, mat, m, pts, x):
    """A flat piece on a side wall: (y, z) points; m the side."""
    g.face([g.add((m * x, y, z)) for y, z in pts], mat, out=(m, 0, 0))
def rect(y0, y1, z0, z1, c=0): return [(y0, z0), (y1, z0), (y1, z1), (y0, z1)] if not c else [(y0 + c, z0), (y1 - c, z0), (y1, z0 + c), (y1, z1 - c), (y1 - c, z1), (y0 + c, z1), (y0, z1 - c), (y0, z0 + c)]
def guard(g, y, z, r, x0, x1, a0=8, a1=172, n=8, mat='black'):
    """A mudguard: an arc over a wheel from x0 to x1 on both sides."""
    def one(m):
        rows = []
        for i in range(n + 1):
            t = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(t), math.sin(t)
            rows.append([(m * x0, y + r * c, z + r * s), (m * x1, y + r * c, z + r * s), (m * x1, y + (r + .035) * c, z + (r + .035) * s), (m * x0, y + (r + .035) * c, z + (r + .035) * s)])
        slab(g, rows, mat)
    pair(one)

# -------------------------------------------------------------------------------------------------------------- cab
# Built with the front at y F, so that the bands reach it, and moved to y 0 at the end. b: metres behind the front.
F = 2.2
AXLE, ARCH = 1.10, .60                       # the steered axle behind the front (Truck 1.15, Rig 1.04, Timber 1.14)
FLOOR, FOOT = 1.08, 1.70                     # the edge of the cab over the wheel, the foot of the side windows
DOOR = (.27, 1.37)                           # acts.js doors.Truck
CABS = {'low': dict(long=1.95, screen=(1.64, 2.46), top=2.72), 'high': dict(long=2.22, screen=(1.80, 2.74), top=3.62), 'crew': dict(long=3.05, screen=(1.64, 2.46), top=2.72)}
# The plan of the front: x as a share of the half width, how far it is behind the middle.
PLAN = [(0, 0), (.42, .012), (.74, .045), (.88, .085), (.955, .145), (.99, .225), (1, .33)]
def levels(c):
    """Heights of the cab: (z, front behind the bumper, half width, rear in from the end)."""
    a, b, t = c['screen'][0], c['screen'][1], c['top']
    low = [(FLOOR, .0, 1.225, 0), (1.16, .0, 1.24, 0), (1.42, .006, 1.245, 0), (a, .030, 1.243, 0), (b, .165, 1.185, 0)]
    if t < 3: return low + [(b + .09, .20, 1.165, .01), (b + .18, .30, 1.10, .03), (t - .015, .50, .98, .10), (t, .72, .72, .25)]
    return low + [(b + .10, .165, 1.175, 0), (b + .30, .26, 1.160, 0), (b + .52, .43, 1.12, .01), (b + .70, .64, 1.04, .03), (t - .04, .86, .92, .08), (t, 1.10, .66, .20)]
def ring(z, front, w, rear, long, plan):
    r = [(p * w, F - front - y) for p, y in plan] + [(w, F - long * .62), (w, F - long + rear + .07), (w - .07, F - long + rear), (0, F - long + rear)]
    return [(x, y, z) for x, y in r] + [(-x, y, z) for x, y in reversed(r[1:-1])]
def shell(rows, long, plan, glass=None):
    """rows of levels as a closed surface; between the heights of glass the front is the windscreen."""
    g = Geo(); rings = [[g.add(v) for v in ring(*r, long, plan)] for r in rows]; n = len(rings[0]); k = sum(1 for p, _ in plan if p <= .9) - 1
    for a, b, r0, r1 in zip(rings, rings[1:], rows, rows[1:]):
        c = (0, F - long / 2, (r0[0] + r1[0]) / 2)
        for i in range(n):
            j = (i + 1) % n; front = i < k or i >= n - k
            g.face((a[i], a[j], b[j], b[i]), 'glass' if glass and front and r0[0] >= glass[0] - .01 and r1[0] <= glass[1] + .01 else 'paint', away=c)
    g.face(rings[0], 'black', out=(0, 0, -1)); g.face(rings[-1], 'paint', out=(0, 0, 1))
    return g
def sides(pts): return [(3, F - b, z) for b, z in pts]
def side(surf, g, mat, cols, lift=.004): band(surf, g, mat, [((3, F - b, lo), (3, F - b, hi), SIDE) for b, lo, hi in cols], lift, 1, True)
def front(surf, g, mat, cols, lift=.004): band(surf, g, mat, flat(1, mirrored(cols)), lift)

LAMP = (.60, F - .64, 1, 45.7)
def foot(far=False):
    """The bumper with the lamps, the steps before the wheel, the mudguards: under every cab."""
    plan = [PLAN[i] for i in (0, 2, 4, 6)] if far else PLAN
    rows = [(.36, .055, 1.17, 0), (.46, .0, 1.215, 0), (.80, -.012, 1.235, 0), (FLOOR, .0, 1.225, 0)]
    g = shell(rows if not far else rows[1:], .53, plan); surf = Body(g)
    g.faces = [(f, 'black' if all(g.verts[i].z < .47 for i in f) or all(g.verts[i].y < F - .52 for i in f) else m) for f, m in g.faces]
    cols = [(20, .70, .86), (31, .68, .90), (43, .68, .94), (55, .70, .97), (66, .74, .98)]
    if far:
        band(surf, g, 'head', flat(1, [(.80, .70, .88), (1.12, .70, .94)]), .012, 1, True); front(surf, g, 'black', [(0, .50, .92), (.60, .50, .92)], .010)
        block(g, 'black', 0, F - AXLE, .80, 2.0, 1.1, .45); return g
    # lamps: a dark edge, a grey bed, two lenses, the strip of daylight over them, the indicator at the outer end
    for mat, c, e in (('black', cols, .003), ('hub', shrink(cols, .010), .006)):       # in pieces: a cutter bent round the corner finds nothing
        for part in (c[:3], c[2:4]): band(surf, g, mat, around(surf, LAMP, part), e, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(23, .72, .83), (31, .71, .85), (38, .71, .86)]), .010, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(41, .71, .87), (47, .715, .88), (52, .725, .885)]), .010, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(24, .845, .860), (36, .880, .898), (48, .910, .930), (60, .935, .953)]), .012, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(55, .74, .90), (62, .76, .915)]), .010, 1, True)
    # the lower grille with bars, the plate, the fog lamps, the towing eye covers
    front(surf, g, 'black', [(0, .66, .97), (.52, .66, .97), (.60, .70, .95)], .004)
    for z in (.74, .81, .88): front(surf, g, 'hub', [(0, z, z + .014), (.55, z, z + .014)], .010)
    front(surf, g, 'white', [(0, .50, .61), (.26, .50, .61)], .010)
    band(surf, g, 'black', flat(1, [(.62, .50, .61), (.88, .50, .61)]), .004, 1, True); band(surf, g, 'head', flat(1, [(.68, .53, .585), (.80, .53, .585)]), .010, 1, True)
    front(surf, g, 'black', [(0, FLOOR - .055, FLOOR - .035), (.90, FLOOR - .055, FLOOR - .035)], .003)
    # two steps in a dark opening behind the bumper
    side(surf, g, 'black', [(.345, .47, 1.02), (.50, .47, 1.02)], .004)
    def one(m):
        for z in (.50, .78): block(g, 'chrome', m * 1.20, F - .43, z, .10, .17, .035)
    pair(one); guard(g, F - AXLE, .49, ARCH, .84, 1.225, 4, 176, 9)
    block(g, 'black', 0, F - 1.0, .92, 1.5, 1.7, .30)                # the engine under the floor
    return g

def mirrors(g, z, m):
    """Two mirrors in one dark housing on two arms at the front edge of the door."""
    x = m * 1.36; y = F - .16
    rows = [[(x - .09 * k, y - .10 * k, h), (x + .09 * k, y - .10 * k, h), (x + .09 * k, y + .07 * k, h), (x - .09 * k, y + .07 * k, h)] for h, k in ((z - .33, .75), (z - .29, 1), (z + .29, 1), (z + .33, .75))]
    slab(g, rows, 'black')
    g.face([g.add(v) for v in ((x - .07, y - .104, z - .26), (x + .07, y - .104, z - .26), (x + .07, y - .104, z + .26), (x - .07, y - .104, z + .26))], 'chrome', out=(0, -1, 0))
    for h in (z - .24, z + .24): slab(g, [[(m * 1.17, y - .13, h - .02), (m * 1.17, y - .06, h - .02), (m * 1.17, y - .06, h + .02), (m * 1.17, y - .13, h + .02)], [(x, y - .04, h - .02), (x, y + .02, h - .02), (x, y + .02, h + .02), (x, y - .04, h + .02)]], 'black')

def cab(kind, far=False):
    c = CABS[kind]; a, b = c['screen']; long = c['long']; rows = levels(c); high = kind == 'high'
    if far: rows = [r for i, r in enumerate(rows) if i in ((0, 3, 4, 6, 8, 10) if high else (0, 3, 4, 6, 8))]
    g = shell(rows, long, [PLAN[i] for i in (0, 2, 3, 5, 6)] if far else PLAN, (a, b)); surf = Body(g); d0, d1 = DOOR; roof = c['top']
    glass = lambda z: .36 + (z - FOOT) * .10                         # the front edge of the side window
    if far:
        side(surf, g, 'glass', [(.38, FOOT, b - .10), (d1 - .10, FOOT, b - .06)], .012); front(surf, g, 'black', [(0, 1.16, a - .08), (.80, 1.16, a - .08)], .012)
        pair(lambda m: block(g, 'black', m * 1.345, F - .17, 2.10 if not high else 2.28, .20, .17, .64))
        if kind == 'crew': side(surf, g, 'glass', [(1.6, FOOT, b - .06), (2.5, FOOT, b - .06)], .012)
        return g
    # the panel under the windscreen: a tapering grille with bars, the edge of the panel, the dark cowl
    front(surf, g, 'black', [(0, 1.15, a - .20), (.72, 1.15, a - .20), (.86, 1.20, a - .24)], .004)
    for i in range(3 if high else 2): z = 1.21 + i * .105; front(surf, g, 'chrome' if i == (2 if high else 1) else 'hub', [(0, z, z + .022), (.70, z, z + .022), (.80, z + .01, z + .022)], .011)
    front(surf, g, 'black', [(0, a - .085, a + .012), (.80, a - .085, a + .012), (1.02, a - .070, a + .012)], .005)
    line(surf, g, [(x, 3.7, z) for x, z in ((1.03, 1.10), (1.03, a - .09))], (0, -1, 0), .012)
    # the frame of the windscreen
    line(surf, g, [(1.055, 3.7, a), (1.025, 3.7, (a + b) / 2), (.985, 3.7, b)], (0, -1, 0), .05, lift=.005); front(surf, g, 'black', [(0, b - .02, b + .012), (.98, b - .02, b + .012)], .005)
    # the door: gaps, window with a dark frame, handle, the lower edge
    line(surf, g, sides([(d0, FLOOR + .01), (d0, FOOT), (d0 + .02, 2.0), (d0 + .13, b - .03), (d1, b + .02), (d1, 1.9), (d1, FLOOR + .01)]), SIDE, .013)
    side(surf, g, 'black', [(.335, FOOT - .03, FOOT + .25), (.40, FOOT - .03, b - .07), (d1 - .05, FOOT - .03, b - .03)], .005)
    side(surf, g, 'glass', [(.375, FOOT + .015, FOOT + .27), (.44, FOOT + .015, b - .11), (d1 - .10, FOOT + .015, b - .075)], .010)
    side(surf, g, 'black', [(d1 - .27, 1.50, 1.56), (d1 - .06, 1.50, 1.56)], .012)
    side(surf, g, 'black', [(d0, FLOOR + .005, FLOOR + .06), (long - .06, FLOOR + .005, FLOOR + .06)], .005)
    if kind == 'crew':
        e0, e1 = 1.47, 2.62
        line(surf, g, sides([(e0, FLOOR + .01), (e0, b + .02), (e1, b + .02), (e1, 1.9), (e1, FLOOR + .01)]), SIDE, .013)
        side(surf, g, 'black', [(e0 + .05, FOOT - .03, b - .03), (e1 - .05, FOOT - .03, b - .03)], .005); side(surf, g, 'glass', [(e0 + .10, FOOT + .015, b - .075), (e1 - .10, FOOT + .015, b - .075)], .010)
        side(surf, g, 'black', [(e1 - .27, 1.50, 1.56), (e1 - .06, 1.50, 1.56)], .012)
        pair(lambda m: (block(g, 'black', m * 1.02, F - 2.10, .72, .40, .92, .66), block(g, 'chrome', m * 1.215, F - 2.10, .52, .05, .7, .04), block(g, 'chrome', m * 1.215, F - 2.10, .80, .05, .7, .04)))
    pair(lambda m: mirrors(g, 2.10 if not high else 2.28, m)); pair(lambda m: rod(g, 'chrome', (m * 1.262, F - d1 - .07, 1.25), (m * 1.225, F - d1 - .07, 2.15), .014, seg=5))
    if high:
        # the visor over the windscreen, lamps in the roof, a small window of the sleeping cabin, the fins behind it
        z = b + .07; slab(g, [[(x, F - y, z), (x, F - y + .17, z - .10), (x, F - y + .18, z - .07), (x, F - y, z + .05)] for x, y in ((-1.10, .35), (-.86, .24), (0, .17), (.86, .24), (1.10, .35))], 'black')
        band(surf, g, 'white', flat(1, [(.52, b + .27, b + .35), (.80, b + .27, b + .35)]), .010, 1, True)
        side(surf, g, 'black', [(1.55, 2.02, 2.42), (1.95, 2.02, 2.42)], .005); side(surf, g, 'glass', [(1.59, 2.06, 2.38), (1.91, 2.06, 2.38)], .010)
        pair(lambda m: slab(g, [[(m * 1.16, F - long - y, z0), (m * 1.225, F - long - y, z0), (m * (1.225 if z1 < 3 else 1.14), F - long - y, z1), (m * 1.10, F - long - y, z1)] for y, z0, z1 in ((-.02, 1.15, 3.30), (.36, 1.15, 3.22))], 'paint'))
    return g

# ------------------------------------------------------------------------------------------------- behind the cab
def frame(g, y0, y1, z=.86, cross=1.5):
    pair(lambda m: block(g, 'well', m * .42, (y0 + y1) / 2, z, .13, abs(y1 - y0), .25)); n = max(2, round(abs(y1 - y0) / cross))
    for i in range(n): block(g, 'well', 0, y0 + (y1 - y0) * (i + .5) / n, z, .74, .14, .12)
def tail(g, y, z=.86):
    """The rear lamps in dark housings on a bar, the plate, the underrun bar."""
    block(g, 'well', 0, y + .05, z, 2.3, .10, .15)
    def one(m):
        block(g, 'black', m * .99, y - .01, z, .46, .06, .20); block(g, 'tail', m * 1.08, y - .045, z, .20, .03, .14); block(g, 'amber', m * .93, y - .045, z, .08, .03, .14); block(g, 'white', m * .84, y - .045, z, .07, .03, .14)
        block(g, 'well', m * .5, y + .10, z - .20, .09, .10, .34)
    pair(one); block(g, 'white', 0, y - .01, z, .52, .02, .11); block(g, 'black', 0, y + .06, z - .36, 2.3, .08, .13)
def rails(g, y0, y1, z0=.52, z1=.78, x=1.17):
    """The side guard between the axles."""
    def one(m):
        for z in (z0, z1): block(g, 'chrome', m * x, (y0 + y1) / 2, z, .04, abs(y1 - y0), .11)
        for i in range(3): block(g, 'well', m * (x - .05), y0 + (y1 - y0) * (.08 + .42 * i), (z0 + z1) / 2 + .10, .05, .06, .55)
    pair(one)
def tank(g, m, y, l, r=.31, z=.76, x=.88, mat='chrome'):
    rows = [[(m * x + sx * r, y - l / 2, 0) for sx in (1,)]]; pts = [(math.cos(t) * r * 1.0, math.sin(t) * r) for t in (math.radians(22.5 + 45 * i) for i in range(8))]
    a = [g.add((m * x + u * 1.05, y - l / 2, z + v)) for u, v in pts]; b = [g.add((m * x + u * 1.05, y + l / 2, z + v)) for u, v in pts]
    for i in range(8): g.face((a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]), mat, away=(m * x, y, z))
    g.face(a, mat, out=(0, -1, 0)); g.face(b, mat, out=(0, 1, 0))
    for e in (-.3, .3): block(g, 'black', m * x, y + e * l, z, r * 2.02, .05, r * 2.0)
def body(g, e, y0, y1, z0, z1, far=False, w=1.25):
    """A box body: walls in g's paint between bright rails with cut corners, posts, two rear doors with their bars; e gets
    the stripe in the second colour."""
    c = .05; r = [(-w + c, z0), (w - c, z0), (w, z0 + c), (w, z1 - c), (w - c, z1), (-w + c, z1), (-w, z1 - c), (-w, z0 + c)]
    a, b = ([g.add((x, y, z)) for x, z in r] for y in (y0, y1)); mid = (0, (y0 + y1) / 2, (z0 + z1) / 2)
    for i in range(8): g.face((a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]), 'paint' if i in (2, 6) else 'black' if i == 0 else 'seam' if i == 4 else 'chrome', away=mid)
    g.face(a, 'paint', out=(0, 1, 0)); g.face(b, 'paint', out=(0, -1, 0))
    pair(lambda m: wall(e, 'paint', m, rect(y1 + .06, y0 - .06, z0 + .16, z0 + .50), w + .006))
    if far: return
    def one(m):
        for y in (y0 - .02, y1 + .02): block(g, 'chrome', m * (w - .02), y, (z0 + z1) / 2, .07, .09, z1 - z0 - .02)
        for z in (z0 + .06, z1 - .06): block(g, 'chrome', m * (w - .01), (y0 + y1) / 2, z, .05, y0 - y1 - .06, .10)
        n = round((y0 - y1) / 1.25)
        for i in range(1, n): y = y0 + (y1 - y0) * i / n; wall(g, 'seam', m, rect(y - .008, y + .008, z0 + .11, z1 - .11), w + .003)
        for x in (.32, .86):
            rod(g, 'chrome', (m * x, y1 - .035, z0 + .08), (m * x, y1 - .035, z1 - .08), .016, seg=5); block(g, 'chrome', m * x, y1 - .05, z0 + .55, .05, .04, .16)
        for z in (z0 + .25, (z0 + z1) / 2, z1 - .25): block(g, 'chrome', m * (w - .10), y1 - .02, z, .20, .04, .06)
        block(g, 'tail', m * (w - .12), y1 - .03, z1 - .055, .12, .03, .04); block(g, 'amber', m * (w + .01), y0 - .3, z0 + .02, .02, .10, .04)
    pair(one); block(g, 'black', 0, y1 - .012, (z0 + z1) / 2, .02, .02, z1 - z0 - .1); block(g, 'chrome', 0, y1 - .015, z1 - .05, 2.36, .05, .09); block(g, 'chrome', 0, y1 - .015, z0 + .04, 2.36, .05, .07)

def box_lorry(far=False):
    g, e = Geo(), Geo(); body(g, e, 2.03, -4.04, 1.12, 3.40, far)
    if far: block(g, 'well', 0, -.1, .85, 1.0, 7.4, .30); block(g, 'tail', 1.0, -4.10, .86, .3, .04, .16); block(g, 'tail', -1.0, -4.10, .86, .3, .04, .16); return g, e
    frame(g, 3.4, -4.0); tail(g, -4.06); rails(g, 1.25, -1.55); guard(g, -2.35, .48, .56, .72, 1.23)
    block(g, 'black', -.95, 1.62, .78, .52, .5, .52); tank(g, 1, 1.45, .95, x=.90); block(g, 'black', 0, 2.12, 1.6, 1.3, .10, .8)
    # the stripes: three slanting bars, and a small box in a ring, the firm's sign
    def one(m):
        for i in range(3): y = -.7 - i * .55; wall(e, 'paint', m, [(y, 1.80), (y - .30, 1.80), (y - .95, 3.10), (y - .65, 3.10)], 1.257)
        hexa = lambda r: [(.75 + r * math.sin(math.radians(60 * i)), 2.42 + r * math.cos(math.radians(60 * i))) for i in range(6)]
        wall(e, 'paint', m, hexa(.62), 1.257); wall(g, 'paint', m, hexa(.47), 1.260); wall(e, 'paint', m, hexa(.33), 1.263)
    pair(one)
    return g, e
def deflector():
    """The air dam on the roof of the low cab, up to the box; in the frame of the cab."""
    g = Geo(); slab(g, [[(x, F - a, 2.66), (x, F - 1.86, 2.62), (x, F - 1.86, h), (x, F - b, h - .02)] for x, a, b, h in ((-1.06, 1.05, 1.70, 3.10), (-.88, .72, 1.55, 3.28), (0, .60, 1.48, 3.34), (.88, .72, 1.55, 3.28), (1.06, 1.05, 1.70, 3.10))], 'paint'); return g

def tractor(far=False):
    g = Geo()
    if far:
        block(g, 'well', 0, -.7, .86, 1.0, 4.4, .30); block(g, 'black', 0, .1, .80, 2.35, 1.15, .62); pair(lambda m: block(g, 'tail', m * .95, -3.05, .86, .3, .04, .16)); return g
    frame(g, 2.2, -2.98); tail(g, -3.0)
    # the coupling plate with its slot, the walkway, the air and light lines behind the cab
    block(g, 'black', 0, -1.45, 1.05, 1.0, .5, .10); pair(lambda m: slab(g, [[(m * x0, y, 1.10), (m * .46, y, 1.10), (m * .46, y, 1.15), (m * x0, y, 1.15)] for x0, y in ((.02, -1.15), (.02, -1.55), (.16, -2.0))], 'hub'))
    block(g, 'chrome', 0, .15, 1.03, 1.5, 1.0, .04)
    for x, m in ((-.25, 'red'), (0, 'black'), (.25, 'blue')): rod(g, m, (x, .78, 1.7), (x * .6, .30, 1.18), .022, seg=5)
    pair(lambda m: (tank(g, m, .08, 1.12, .32), block(g, 'paint', m * 1.205, .08, .74, .03, 1.16, .50), block(g, 'black', m * 1.205, .08, .45, .03, 1.16, .08)))
    guard(g, -1.75, .50, .57, .72, 1.23)
    return g

BARK = ('bark', 'bark2', 'bark')
def logs(y0, y1, far=False):
    """Logs piled between the stakes, the thin ends in turn at the front and the rear."""
    g = Geo(); k = 0
    if far:
        for i, (w, z0, z1) in enumerate(((1.0, 1.30, 1.95), (.86, 1.95, 2.62))): block(g, BARK[i], 0, (y0 + y1) / 2, (z0 + z1) / 2, 2 * w, y0 - y1, z1 - z0)
        for y in (y0 + .01, y1 - .01): block(g, 'wood', 0, y, 1.95, 1.8, .02, 1.2)
        return g
    for row in range(4):
        for i in range(5 - row % 2):
            s = 1 - ((k * 7) % 5) * .035; x = (i - (4 - row % 2) / 2) * .45; z = 1.53 + row * .385; end = ((k * 11) % 7) * .045; r = .218 * s; t = (k * 5 % 3) * .012
            rod(g, BARK[k % 3], (x, y0 - end, z), (x, y1 + (.27 - end), z), r - t, r - .024 + t, 7, 'wood'); k += 1
    return g
def stakes(g, ys):
    for y in ys:
        block(g, 'well', 0, y, 1.22, 2.44, .18, .16); pair(lambda m: (slab(g, [[(m * x - .05, y - .06, z), (m * x + .05, y - .06, z), (m * x + .05, y + .06, z), (m * x - .05, y + .06, z)] for x, z in ((1.16, 1.14), (1.19, 3.12))], 'chrome')))
def timber(far=False):
    g = Geo()
    if far:
        block(g, 'well', 0, -.4, .95, 1.0, 8.2, .32); stakes(g, (.8, -3.9)); block(g, 'chrome', 0, 2.12, 2.1, 2.3, .08, 1.8); block(g, 'paint', 0, 1.55, 2.6, .5, .5, 2.4)
        pair(lambda m: block(g, 'tail', m * .95, -4.6, .95, .3, .04, .16)); return g
    frame(g, 3.4, -4.52, .98); tail(g, -4.56, .95); stakes(g, (.55, -1.1, -2.4, -4.05))
    # the headboard of bars
    pair(lambda m: block(g, 'chrome', m * 1.12, 2.12, 2.12, .10, .10, 1.95))
    for z in (1.20, 2.10, 3.05): block(g, 'chrome', 0, 2.12, z, 2.2, .08, .10)
    for i in range(7): block(g, 'hub', -.9 + i * .3, 2.12, 2.1, .045, .045, 1.85)
    # the crane folded behind the cab: the pillar, two arms, the ram, the hanging grab, the feet
    block(g, 'black', 0, 1.55, 1.16, 1.9, .42, .24); rod(g, 'paint', (0, 1.55, 1.25), (0, 1.55, 1.85), .23, .19, 10); rod(g, 'paint', (0, 1.55, 1.85), (0, 1.55, 3.10), .13, seg=8)
    arm = lambda p, q, w, h0, h1, mat='paint': slab(g, [[(s * w + p_[0], p_[1], p_[2] + t * h) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p_, h in ((p, h0), (q, h1))], mat)
    arm((0, 1.62, 3.12), (0, -.95, 3.42), .10, .16, .10); arm((.0, -.95, 3.42), (.0, .95, 3.62), .075, .09, .07); rod(g, 'chrome', (0, 1.50, 2.45), (0, .75, 3.12), .045, seg=6)
    block(g, 'black', 0, -.93, 3.42, .20, .20, .26); block(g, 'black', 0, .98, 3.45, .16, .16, .30); pair(lambda m: slab(g, [[(m * .04, .80, 3.34), (m * .16, .80, 3.34), (m * .16, 1.16, 3.34), (m * .04, 1.16, 3.34)], [(m * .22, .84, 3.12), (m * .30, .84, 3.12), (m * .30, 1.12, 3.12), (m * .22, 1.12, 3.12)], [(m * .05, .90, 2.92), (m * .10, .90, 2.92), (m * .10, 1.06, 2.92), (m * .05, 1.06, 2.92)]], 'black'))
    pair(lambda m: (block(g, 'chrome', m * 1.10, 1.55, .92, .13, .13, .66), block(g, 'black', m * 1.10, 1.55, .57, .24, .24, .05)))
    pair(lambda m: tank(g, m, .55, 1.15, .32, .80)); guard(g, -1.75, .50, .57, .72, 1.23, 40, 172, 6); guard(g, -3.05, .50, .57, .72, 1.23, 8, 140, 6)
    block(g, 'well', 0, -4.62, .74, .20, .10, .18)
    return g

def semi(far=False):
    g, e = Geo(), Geo(); body(g, e, 1.23, -12.24, 1.24, 3.94)
    frame(g, .6, -12.1, 1.08, 1.6); tail(g, -12.27); rails(g, -3.0, -6.7)
    pair(lambda m: (block(g, 'chrome', m * .92, -2.05, .62, .13, .13, 1.0), block(g, 'black', m * .92, -2.05, .10, .30, .30, .05)))   # the legs
    for y in (-7.6, -8.9, -10.2): guard(g, y, .50, .56, .80, 1.23, 25, 155, 5)
    tank(g, 1, -11.35, .7, .24, .78, .85, 'black')
    return g, e
def pole():
    g = Geo(); block(g, 'well', 0, -1.0, .84, .18, 2.1, .18); pair(lambda m: slab(g, [[(m * x - .06, y, z - .08), (m * x + .06, y, z - .08), (m * x + .06, y, z + .08), (m * x - .06, y, z + .08)] for x, y, z in ((.06, -.55, .84), (.42, -1.9, .95))], 'well'))
    frame(g, -1.7, -8.7, .98); tail(g, -8.74, .95); stakes(g, (-2.3, -3.9, -5.4, -6.9, -8.3)); guard(g, -3.1, .50, .57, .72, 1.23, 20, 160, 6); guard(g, -4.75, .50, .57, .72, 1.23, 40, 172, 6); guard(g, -6.05, .50, .57, .72, 1.23, 8, 140, 6)
    return g

def fire():
    """The locker body of a fire engine: roller shutters, bands, the ladder and the suction hoses on the roof, the hose
    reel and the pump panel at the back."""
    g = Geo(); y0, y1, z0, z1, w, c = 1.02, -3.62, 1.02, 2.96, 1.25, .07
    r = [(-w, z0), (w, z0), (w, z1 - c), (w - c, z1), (-w + c, z1), (-w, z1 - c)]; a, b = ([g.add((x, y, z)) for x, z in r] for y in (y0, y1)); mid = (0, -1.3, 2)
    for i in range(6): g.face((a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]), 'black' if i == 0 else 'seam' if i == 3 else 'paint', away=mid)
    g.face(a, 'paint', out=(0, 1, 0)); g.face(b, 'paint', out=(0, -1, 0))
    def one(m):
        for y, l, foot in ((.22, 1.36, 1.50), (-2.92, 1.18, 1.50), (-1.35, 1.52, 1.62)):
            wall(g, 'black', m, rect(y + l / 2, y - l / 2, foot, 2.78), w + .004); wall(g, 'chrome', m, rect(y + l / 2 - .04, y - l / 2 + .04, foot + .04, 2.70), w + .008)
            for i in range(7): z = foot + .14 + i * .14; wall(g, 'seam', m, rect(y + l / 2 - .04, y - l / 2 + .04, z, z + .012), w + .011) if z < 2.66 else None
            block(g, 'black', m * (w + .015), y, foot + .09, .03, .30, .035)
        wall(g, 'white', m, rect(y0 - .02, y1 + .02, 1.24, 1.42), w + .005); wall(g, 'neon', m, rect(y0 - .02, y1 + .02, 1.16, 1.24), w + .005)
        # below: lockers between the axles, the gallery on the roof with work lamps
        block(g, 'paint', m * 1.03, .22, .76, .42, 1.40, .52); wall(g, 'chrome', m, rect(.86, -.42, .56, .96), 1.245); block(g, 'paint', m * 1.03, -3.32, .80, .42, .56, .44)
        block(g, 'chrome', m * 1.17, -1.3, 3.10, .04, 4.4, .05)
        for y in (.80, -.6, -2.0, -3.4): block(g, 'chrome', m * 1.17, y, 3.02, .04, .04, .16)
        for y in (.55, -3.15): block(g, 'black', m * 1.17, y, 3.20, .10, .22, .13)
        rod(g, 'black', (m * .82, .6, 3.06), (m * .82, -3.1, 3.06), .085, seg=7); block(g, 'chrome', m * .30, -.95, 3.17, .05, 5.0, .08); block(g, 'chrome', m * .22, -.75, 3.27, .045, 4.4, .07)
        block(g, 'beacon', m * 1.02, y1 - .05, 2.84, .26, .08, .12)
    pair(one)
    for i in range(13): block(g, 'chrome', 0, 1.30 - i * .375, 3.17, .56, .035, .035)
    for y in (.9, -3.0): block(g, 'black', 0, y, 3.06, .70, .12, .14)
    # the rear: a roller shutter over the pump, the reel, the rungs up to the roof, slanting warning stripes
    p = lambda mat, x0, x1, z, h, e: g.face([g.add(v) for v in ((x0, y1 - e, z), (x1, y1 - e, z), (x1, y1 - e, h), (x0, y1 - e, h))], mat, out=(0, -1, 0))
    p('black', -.78, .78, 1.42, 2.70, .006); p('hub', -.74, .74, 1.46, 2.66, .010)
    rod(g, 'red', (-.52, y1 - .10, 1.92), (.52, y1 - .10, 1.92), .30, seg=12); pair(lambda m: rod(g, 'chrome', (m * .50, y1 - .10, 1.92), (m * .55, y1 - .10, 1.92), .37, seg=12))
    for i, x in enumerate((-.45, -.15, .15, .45)): rod(g, 'chrome' if i % 2 else 'red', (x, y1, 2.42), (x, y1 - .09, 2.42), .075, seg=8)
    for x in (.90, 1.16): rod(g, 'chrome', (x, y1 - .09, 1.10), (x, y1 - .09, 3.05), .018, seg=5)
    for i in range(6): rod(g, 'chrome', (.90, y1 - .09, 1.25 + i * .30), (1.16, y1 - .09, 1.25 + i * .30), .014, seg=5)
    for i in range(8):
        x = -1.2 + i * .30; g.face([g.add(v) for v in ((x, y1 - .006, 1.06), (x + .15, y1 - .006, 1.06), (x + .30, y1 - .006, 1.34), (x + .15, y1 - .006, 1.34))], 'neon', out=(0, -1, 0))
    frame(g, 3.4, -3.5); tail(g, -3.64); guard(g, -2.35, .48, .56, .72, 1.25)
    return g
def crewbar(surf_g):
    """The bar of blue lamps on the roof of the crew cab and the band along its doors."""
    g = Geo(); surf = Body(surf_g); y = F - .95; z = 2.72
    for x in (-.62, .62): block(g, 'black', x, y, z + .02, .10, .16, .08)
    block(g, 'black', 0, y, z + .08, 1.94, .34, .05); block(g, 'hub', 0, y, z + .16, .56, .30, .12)
    def one(m): slab(g, [[(m * x, y - d, z + .10), (m * x, y + d, z + .10), (m * x, y + d * .75, z + .10 + h), (m * x, y - d * .75, z + .10 + h)] for x, d, h in ((.29, .16, .14), (.84, .16, .14), (.96, .11, .10))], 'beacon')
    pair(one)
    side(surf, g, 'white', [(.10, 1.24, 1.415), (3.02, 1.24, 1.415)], .008); side(surf, g, 'neon', [(.10, 1.16, 1.24), (3.02, 1.16, 1.24)], .008)
    return g

# ------------------------------------------------------------------------------------------------------------ wheels
def wheel(dual=False):
    """1 m across, round the origin, its face towards +x: a steered one with a raised hub, a driven one, two tyres deep
    with a hollow rim; ten nuts and ten holes."""
    g, seg, R = Geo(), 18, .5; w0, w1 = (-.36, .16) if dual else (-.17, .16); circle = lambda x, r, n=seg: [g.add((x, r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n))) for i in range(n)]
    def join(a, b, mat, inward=False):
        n = len(a)
        for i in range(n):
            t = 2 * math.pi * (i + .5) / n; d = Vector((0, math.cos(t), math.sin(t))); A, B = g.verts[a[i]], g.verts[b[i]]
            o = Vector((abs(A.yz.length - B.yz.length) * 1.0, 0, 0)) + d * ((B.x - A.x) * (-1 if A.x > B.x else 1)) * (-1 if inward else 1); g.face((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]), mat, out=o)
    back = circle(w0, .30); prof = [(w0, .46), (w0 + .04, R)] + ([(-.13, R), (-.10, .45), (-.07, R)] if dual else []) + [(w1 - .04, R), (w1, .46), (w1, .30)]
    last = back
    for k, (x, r) in enumerate(prof):
        c = circle(x, r)
        if k == 0:
            for i in range(seg): g.face((last[i], last[(i + 1) % seg], c[(i + 1) % seg], c[i]), 'tyre', out=(-1, 0, 0))
        else: join(last, c, 'tyre')
        last = c
    lip, bed = circle(w1 + .004, .305), circle(w1 - .035, .275); join(lip, bed, 'rim', True)
    if dual: deep = circle(-.02, .24); join(bed, deep, 'hub', True); hub = circle(-.02, .15, 10); g.face(deep, 'rim', out=(1, 0, 0)); top = circle(.13, .10, 10); x = -.018
    else: deep = circle(w1 - .01, .20); join(bed, deep, 'rim'); g.face(deep, 'rim', out=(1, 0, 0)); hub = circle(w1 - .008, .10, 10); top = circle(w1 + .035, .085, 10); x = w1 - .008
    join(hub, top, 'hub'); g.face(top, 'hub', out=(1, 0, 0))
    for i in range(10):
        t = 2 * math.pi * i / 10; at = lambda r, s: g.add((x + .004 if dual else x + .004, r * math.cos(t) - s * math.sin(t), r * math.sin(t) + s * math.cos(t)))
        g.face([at(.185, -.022), at(.225 if dual else .188, 0), at(.185, .022), at(.150, 0)] if dual else [at(.165, -.014), at(.18, 0), at(.165, .014), at(.15, 0)], 'well', out=(1, 0, 0))
        if not dual:                                                 # the holes lie on the cone of the rim
            f = lambda r, s: g.add((w1 - .035 + (.275 - r) / .075 * .025 + .004, r * math.cos(t) - s * math.sin(t), r * math.sin(t) + s * math.cos(t))); g.face([f(.255, -.026), f(.262, 0), f(.255, .026), f(.218, .018), f(.218, -.018)], 'well', out=(1, 0, 0))
    return g

# ------------------------------------------------------------------------------------------------------------- build
def moved(g):
    for v in g.verts: v.y -= F
    return g
def build():
    crew = cab('crew'); out = {'': foot(), 'low_': cab('low'), 'dam_': deflector(), 'high_': cab('high'), 'crew_': crew, 'crewbar_': crewbar(crew),
        'lod1_': foot(True), 'lod1low_': cab('low', True), 'lod1dam_': deflector(), 'lod1high_': cab('high', True)}
    for g in out.values(): moved(g)
    for far, pre in ((False, ''), (True, 'lod1')): out[pre + 'box_'], out[pre + 'boxedge_'] = box_lorry(far); out[pre + 'tractor_'] = tractor(far); out[pre + 'timber_'] = timber(far); out[pre + 'load_'] = logs(1.0, -4.4, far)
    out['fire_'] = fire(); out['semi_'], out['semiedge_'] = semi(); out['pole_'] = pole(); out['wheel_'] = wheel(); out['dual_'] = wheel(True)
    return out

# (packs, cab at y, single wheels, driven wheels, their size, paint, second colour), as public/trucks-art.js has them
MADE = {'Truck': (['low', 'dam', 'box', 'boxedge'], 4.1, [2.95], [-2.35], .96, '2f6db3', '2f6db3'), 'Rig': (['high', 'tractor'], 3.04, [2.0], [-1.75], 1, 'd23b2e', ''),
        'Timber': (['high', 'timber', 'load'], 4.64, [3.5], [-1.75, -3.05], 1, '2f7d3c', ''), 'FireEngine': (['crew', 'crewbar', 'fire'], 4.1, [2.95], [-2.35], .96, 'c81d25', ''),
        'Trailer': (['semi', 'semiedge'], None, [-7.6, -8.9, -10.2], [], 1, 'f2f3f4', 'd23b2e')}
VIEWS = {'front34': ((9.5, 13.5, 3.6), (0, .2, 1.6), 55), 'side': ((21, 0, 2.0), (0, 0, 1.7), 60), 'front': ((0, 17, 1.9), (0, 0, 1.7), 60), 'rear34': ((-9.5, -13.5, 4.2), (0, -.2, 1.6), 55), 'near': ((4.6, 9.2, 2.3), (.2, 2.9, 1.65), 50), 'rear': ((0, -17, 1.9), (0, 0, 1.7), 60)}
CABBED = ('', 'low', 'dam', 'high', 'crew', 'crewbar')
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(red=0xd5262b, blue=0x1a5fb4, neon=0xdcf01e, beacon=0x3d8bff, seam=0x8b939d, bark=0x6d4a30, bark2=0x8a6444, wood=0xe0b27a)
    groups = build(); made = lib.objects_by_material(groups); lib.export(made, os.path.abspath(o['out']))
    print('B1820 STATS', json.dumps({**{k or 'foot': tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup(o['size'])
    for name, (packs, at, ones, twos, size, paint, edge) in MADE.items():
        if o.get('only') and name not in o['only'].split(','): continue
        for ob in bpy.data.objects: ob.hide_render = ob.name not in ('ground', 'cam')
        lod = 'lod1' if o.get('lod') else ''; col = []
        def put(ob, loc, scale=1, turn=0):
            q = ob.copy(); q.data = ob.data.copy(); q.location = loc; q.scale = (scale,) * 3; q.rotation_euler = (0, 0, turn); q.hide_render = False; bpy.context.scene.collection.objects.link(q); col.append(q); return q
        bpy.data.materials['paint'].diffuse_color = lib.material_copy_colour(int('f1f2ee' if name == 'x' else paint, 16)); lib.PALETTE['second'] = int(edge or paint, 16); lib.PALETTE['cargo'] = 0xf1f2ee
        for k in ('second', 'cargo'): lib.material(k).diffuse_color = lib.material_copy_colour(lib.PALETTE[k])
        for ob in made:
            pack = ob.name.rsplit('_', 1)[0] if '_' in ob.name else ''
            if pack not in [lod + p for p in ([''] if at is not None else []) + packs]: continue
            base = pack[len(lod):]; q = put(ob, (0, at if base in CABBED else 0, 0))
            if ob.name.endswith('paint') and base in ('box', 'boxedge', 'semiedge'): q.data.materials[0] = bpy.data.materials['cargo' if base == 'box' else 'second']
        for ys, k in ((ones, 'wheel'), (twos, 'dual')):
            for y in ys:
                for m in (1, -1):
                    for ob in made:
                        if ob.name.startswith(k + '_'): put(ob, (m * 1.06, y, size / 2), size, 0 if m > 0 else math.pi)
        if name == 'Trailer':
            for q in col: q.location.y += 5.5
        lib.render_views(cam, (lod + '-' if lod else 'new-') + name, folder)
        for q in col: bpy.data.objects.remove(q, do_unlink=True)

if __name__ == '__main__': main()
