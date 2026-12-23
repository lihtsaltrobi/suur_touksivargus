# B1884, B1904: the square little saloon of the eighties ('Laada', the made-up "Laada 2107"), made in Blender from code, after a sheet of side,
# front and rear views of the best-known saloon of the Soviet roads: three plain boxes with thin pillars and tall windows, a bright framed
# grille of level bars that stands above the lamps, a raised middle of the bonnet behind it, one square lamp a side with the indicator outside,
# bright bumpers with a rubber strip round the corners, wide square rear lamps in fields, narrow tyres on small perforated steel wheels,
# daylight under the sills and mud flaps. No maker's name, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/laada.py -- \
#       --out public/models/laada.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# As the real one: 4.15 m long, 1.62 wide, 1.44 high, wheelbase 2.42.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, flat, slab, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
RW = (-1.02, -1.42)                                         # top and foot of the rear window
F, R = 1.868, -2.136                                        # the flat faces of the ends; the bumpers stand out of them
T = {
    'ZB': [(F, .290), (1.5, .275), (-1.5, .275), (R, .305)],
    'W': [(F, .790), (1.6, .792), (1.21, .792), (0, .786), (-1.21, .792), (-1.7, .792), (R, .790)],
    'WS': [(F, .776), (1.6, .768), (1.21, .752), (.76, .716), (.64, .692), (0, .690), (-1.04, .694), (-1.42, .728), (-1.8, .752), (R, .774)],
    'ZS': [(F, .838), (1.21, .892), (.76, .940), (.64, .966), (0, .974), (-1.04, .980), (-1.42, .930), (R, .896)],
    # the side glass is tall and ends in a leaning edge behind, the pillar after it is broad
    'XE': [(F, .748), (1.21, .722), (.76, .690), (.64, .684), (.604, .680), (.40, .601), (.323, .584), (-.2, .580), (-.76, .582), (-.845, .594), (-1.04, .682), (-1.42, .706), (R, .746)],
    'ZE': [(F, .862), (1.21, .930), (.76, .962), (.64, .974), (.604, .996), (.40, 1.302), (.323, 1.368), (-.2, 1.376), (-.76, 1.364), (-.845, 1.326), (-1.04, 1.004), (-1.42, .962), (R, .926)],
    'XC': [(F, .600), (1.21, .620), (.76, .652), (.40, .556), (0, .546), (-.7, .544), (-1.02, .540), (-1.42, .626), (R, .640)],
    'ZC': [(F, .860), (1.72, .902), (1.21, .954), (.76, .982), (.40, 1.384), (.2, 1.410), (-.7, 1.408), (-1.02, 1.378), (-1.42, .992), (-2.0, .950), (R, .930)],
    'ZT': [(F, .868), (1.77, .900), (1.61, .926), (1.30, .954), (.76, .990), (.40, 1.412), (.26, 1.432), (-.1, 1.444), (-.5, 1.442), (-.80, 1.430), (-1.02, 1.404), (-1.42, 1.002), (-1.75, .982), (-2.03, .960), (R, .942)],
}
T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=F, TAIL=R, TRACK=.690, AXLE=1.21, TYRE_R=.305, ARCH_R={'front': .362, 'rear': .355},   # public/tyres.js wheelSpots.Laada
    COWL=.76, WS_TOP=.40, DLO_FRONT=.64, DLO_REAR=-1.04, REAR_GLASS=RW, T=T,
    FLANK=((.030, 0), (.002, .22), (0, .50), (.006, .74), (.018, .945)),
    PLAN_NOSE=pchip([(0, .975), (.03, .99), (.12, 1), (.5, 1)]), PLAN_TAIL=pchip([(0, .97), (.03, .988), (.12, 1), (.5, 1)]),
    BULGE={'nose': .010, 'tail': .008},
    NOSE_AT=pchip([(.29, .070), (.36, .045), (.46, .005), (.55, 0), (.82, 0), (.90, .012)]),
    TAIL_AT=pchip([(.30, .110), (.38, .060), (.48, .006), (.60, 0), (.83, 0), (.90, .014), (.95, .040)]),
    LEAN_FROM={'nose': 1.75, 'tail': .20})
class Square(Shape):
    def __init__(self, n):
        super().__init__(n)
        for k in ('XE', 'ZE'): self.c[k] = pchip(n.T[k])    # the front window has its own upright edge
    def bow(self, u): return super().bow(u) * .40           # almost flat glass
DOOR, REAR_END = (.675, -.213), -1.078                      # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
STEP = .42
TIPS = (0, .03, .12)
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, .604, .323, -.76, -.845, n.DLO_REAR, n.AXLE, -n.AXLE, *n.REAR_GLASS]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS)

def box(g, x0, x1, y0, y1, z0, z1, mat):
    slab(g, [[(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] for x in (x0, x1)], mat)

def bumper(g, way, y, back, z0, z1, wide=.812):
    """A bright bar carried round the corners, a rubber strip along its middle. y: its face, back: where its ends lie."""
    c = .055; right = [(wide - c * 1.4, y), (wide - .012, y - way * c), (wide, y - way * c * 2.0), (wide, back)]
    path = [(-a, b) for a, b in reversed(right)] + right; k0, k1 = z0 + (z1 - z0) * .30, z0 + (z1 - z0) * .64
    cut = [(-.080, z0 + .004, 'chrome'), (-.014, z0, 'chrome'), (0, k0, 'black'), (.010, k0 + .004, 'black'), (.010, k1 - .004, 'black'), (0, k1, 'chrome'), (0, z1 - .022, 'chrome'), (-.020, z1, 'chrome'), (-.090, z1 - .004, None)]
    rows = []
    for i, (x, v) in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]; t = Vector((b[0] - a[0], b[1] - a[1])).normalized(); o = Vector((t.y, -t.x)) * -way
        rows.append([(x + o.x * e, v + o.y * e, z) for e, z, _ in cut])
    idx = [[g.add(p) for p in r] for r in rows]
    for i in range(len(rows) - 1):
        mid = sum((Vector(p) for p in (rows[i][0], rows[i][-1], rows[i + 1][0], rows[i + 1][-1])), Vector()) / 4
        for j in range(len(cut) - 1): g.face((idx[i][j], idx[i + 1][j], idx[i + 1][j + 1], idx[i][j + 1]), cut[j][2], away=mid)
    for r in (idx[0], idx[-1]): g.face(r, 'chrome', out=(0, -way, 0))

def screen_edge(s, g, us, wide=.020, lift=.006):
    """The bright rubber along the sides of a windscreen or a rear window."""
    for m in (1, -1):
        rows = []
        for u in us:
            P = s.profile(u); a = Vector(s.place(P[9][0] * m, u, P[9][1], True)); b = Vector(s.place(P[10][0] * m, u, P[10][1], True)); o = Vector((m * lift * .5, lift * (1 if u > 0 else -1), lift))
            rows.append((g.add(a + o), g.add(a + (b - a).normalized() * wide + o)))
        for a, b in zip(rows, rows[1:]): g.face((a[0], b[0], b[1], a[1]), 'chrome', out=(0, 1 if us[0] > 0 else -1, 1))

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'paint', .345, .040)
    box(g, -.56, .56, -1.75, 1.62, .225, .285, 'black')     # what hangs under the floor: the car stands high
    for m in (1, -1):
        # square black mirrors on a short foot, mud flaps behind the wheels
        slab(g, [[(x * m, y - .032, .992 + e), (x * m, y + .030, .996 + e), (x * m, y + .022, 1.086 - e), (x * m, y - .032, 1.090 - e)] for x, y, e in ((.722, .530, .004), (.872, .500, .010))], 'black')
        slab(g, [[(x * m, .560, z), (x * m, .510, z), (x * m, .510, z + .03), (x * m, .560, z + .03)] for x, z in ((.670, .984), (.740, 1.005))], 'black')
        for y, z in ((.838, .175), (-1.575, .180)): box(g, .600 * m, .762 * m, y - .010, y + .010, z, .345, 'black')
    return g

def front(s, surf, g):
    n = s.n; y = n.NOSE
    # beside the grille a dark frame with the square lamp and the indicator outside it
    band(surf, g, 'black', flat(1, [(.325, .586, .832), (.738, .586, .832)]), .008, 1, True)
    band(surf, g, 'chrome', flat(1, [(.362, .606, .812), (.618, .606, .812)]), .014, 1, True)
    band(surf, g, 'head', flat(1, [(.374, .618, .800), (.606, .618, .800)]), .021, 1, True)
    band(surf, g, 'amber', flat(1, [(.630, .602, .816), (.724, .602, .816)]), .021, 1, True)
    # the grille: a broad bright frame that stands out and rises over the lamps and the bonnet's edge, a dark hollow, level bars
    a, b, X, lo, hi = y - .03, y + .044, .340, .546, .902
    for m in (1, -1): slab(g, [[(X * m, a, z), ((X - .006) * m, b, z), ((X - .040) * m, b + .003, z), ((X - .042) * m, a, z)] for z in (lo, hi - .010)], 'chrome')
    slab(g, [[(x, a - .07, hi - .040), (x, b, hi - .042), (x, b + .005, hi - .014), (x, b - .018, hi), (x, a - .10, hi + .002)] for x in (-X, X)], 'chrome')
    box(g, -X, X, a, b, lo, lo + .030, 'chrome')
    g.face([g.add(v) for v in ((-X, y + .016, lo), (X, y + .016, lo), (X, y + .016, hi - .02), (-X, y + .016, hi - .02))], 'black', out=(0, 1, 0))
    for i in range(7):
        z = lo + .062 + i * .0385; e = X - .040
        idx = [g.add(v) for v in ((-e, y + .017, z - .008), (e, y + .017, z - .008), (e, b - .006, z), (-e, b - .006, z), (-e, y + .017, z + .008), (e, y + .017, z + .008))]
        g.face(idx[:4], 'chrome', out=(0, 1, -.4)); g.face((idx[3], idx[2], idx[5], idx[4]), 'chrome', out=(0, 1, .4))
    # the raised middle of the bonnet behind the grille, the gaps, the cowl
    top = lambda x, u: surf.hit((x, u, 3), DOWN)[0].z
    rows = [[(-w, u, top(w, u) - .004), (-w + .030, u, top(0, u) + h), (w - .030, u, top(0, u) + h), (w, u, top(w, u) - .004)] for w, u, h in ((X - .006, y - .08, .028), (.325, 1.50, .024), (.305, .90, .013), (.300, .83, .002))]
    idx = [[g.add(p) for p in r] for r in rows]
    for p, q in zip(idx, idx[1:]):
        for k, way in enumerate(((-1, 0, .6), (0, 0, 1), (1, 0, .6))): g.face((p[k], q[k], q[k + 1], p[k + 1]), 'paint', out=way)
    line(surf, g, [(.690, y - .03, 3), (.690, 1.2, 3), (.680, .80, 3)], DOWN, .010)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .055), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.64, 0, .64)], .004)
    for u, w in ((n.COWL - .012, .640), (n.WS_TOP + .012, .552)): band(surf, g, 'chrome', [((x, f(x, u + .012), 0), (x, f(x, u - .012), 0), DOWN) for x in (-w, 0, w)], .007)
    screen_edge(s, g, [n.COWL, n.COWL - .12, n.WS_TOP + .12, n.WS_TOP])
    bumper(g, 1, 1.944, 1.646, .403, .537)
    g.face([g.add(v) for v in ((-.255, 1.962, .345), (.255, 1.962, .345), (.255, 1.962, .443), (-.255, 1.962, .443))], 'white', out=(0, 1, 0))

def flank(s, surf, g):
    n, (A, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(A, belt(A) - .004), (A, .386), (B + .02, .386), (B, .40), (B, belt(B) - .004)]), SIDE, .010)
    line(surf, g, side([(B - .01, .386), (-.800, .386), (-.860, .430), (-.925, .560), (-1.010, .672), (E, .735), (E, belt(E) - .004)]), SIDE, .010)
    # the dark moulding with its bright edge, broken by the wheels
    for a, b in ((.835, -.850), (-1.575, -1.945)):
        line(surf, g, side([(a, .551), (b, .551)]), SIDE, .034, lift=.006); line(surf, g, side([(a, .560), (b, .560)]), SIDE, .010, 'chrome', .010)
    # black handles, the small indicator on the wing, the slots of the cabin's air on the rear pillar
    for y in (-.084, -.946):
        band(surf, g, 'black', [((3, y + e, .855), (3, y + e, .910), SIDE) for e in (-.080, .080)], .010, 1, True)
        band(surf, g, 'seam', [((3, y + e, .892), (3, y + e, .902), SIDE) for e in (-.060, .060)], .018, 1, True)
    band(surf, g, 'black', [((3, y, .712), (3, y, .772), SIDE) for y in (1.620, 1.730)], .006, 1, True)
    band(surf, g, 'amber', [((3, y, .720), (3, y, .764), SIDE) for y in (1.628, 1.722)], .014, 1, True)
    P = [surf.hit((3, u, z), SIDE)[0] for u, z in ((-1.105, 1.034), (-1.265, 1.034), (-1.228, 1.094), (-1.070, 1.094))]
    kit.pane(g, P, 'black', (1, 0, .35), surf, .006)
    # bright edge round the windows, thin pillars, the quarter light behind
    kit.window_edge(s, g, stops(n), .018, .007, 'chrome')
    line(surf, g, side([(-.206, belt(-.2)), (-.212, 1.372)]), SIDE, .062, 'paint', .005)
    line(surf, g, side([(-.719, belt(-.72) + .012), (-.719, 1.352)]), SIDE, .022, 'black', .005)
    line(surf, g, side([(.560, .985), (.345, 1.325)]), SIDE, .020, 'black', .005)

def rear(s, surf, g):
    n = s.n; y = n.TAIL
    # wide square lamps in a dark edge: amber outside, red within, a clear field low on the inside
    band(surf, g, 'black', flat(-1, [(.324, .607, .829), (.748, .607, .829)]), .008, 1, True)
    band(surf, g, 'amber', flat(-1, [(.622, .619, .817), (.736, .619, .817)]), .020, 1, True)
    band(surf, g, 'tail', flat(-1, [(.336, .721, .817), (.476, .721, .817), (.482, .619, .817), (.614, .619, .817)]), .020, 1, True)
    band(surf, g, 'white', flat(-1, [(.336, .619, .713), (.474, .619, .713)]), .020, 1, True)
    # the boot lid, the plate between the lamps
    line(surf, g, [(.690, -3.7, .905), (.690, -3.7, .842), (0, -3.7, .842)], BACK, .009)
    line(surf, g, [(.640, -1.47, 3), (.680, -1.60, 3), (.690, y + .05, 3)], DOWN, .009)
    band(surf, g, 'black', flat(-1, [(-.268, .632, .756), (.268, .632, .756)]), .005)
    band(surf, g, 'white', flat(-1, [(-.255, .644, .744), (.255, .644, .744)]), .012)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    for u, w in ((RW[0] - .012, .536), (RW[1] + .012, .620)): band(surf, g, 'chrome', [((x, f(x, u - .012), 0), (x, f(x, u + .012), 0), DOWN) for x in (-w, 0, w)], .007)
    screen_edge(s, g, [RW[0], RW[0] - .12, RW[1] + .12, RW[1]])
    bumper(g, -1, -2.184, -1.950, .414, .553)
    kit.cylinder_x(pipe := Geo(), 'hub', -.16, .045, 0, 0, .030, 8)
    for v in pipe.verts: v.x, v.y = .398 + v.y, y - v.x + .02
    for v in pipe.verts: v.z += .300
    g.extend(pipe)

def disc(n):
    """The wheel: a narrow tyre with a deep side, a bright pressed disc with round holes, a small bright cap."""
    g, seg, rim = Geo(), 20, .186; circle = kit.tyre(g, n.TYRE_R, rim, .255, seg)
    lip, inner, cone, cap = circle(.092, rim + .004), circle(.074, rim - .020), circle(.086, .088), circle(.100, .062)
    for i in range(seg):
        j = (i + 1) % seg
        for a, b, mat in ((lip, inner, 'rim'), (inner, cone, 'seam'), (cone, cap, 'rim')): g.face((a[i], a[j], b[j], b[i]), mat, out=(1, 0, 0))
    top = g.add((.112, 0, 0))
    for i in range(seg): g.face((cap[i], cap[(i + 1) % seg], top), 'rim', out=(1, 0, 0))
    for k in range(10):
        t = 2 * math.pi * (k + .5) / 10; c = Vector((.0835, .130 * math.cos(t), .130 * math.sin(t))); u, v = Vector((0, math.cos(t), math.sin(t))) * .018, Vector((0, -math.sin(t), math.cos(t))) * .018
        g.face([g.add(c + p) for p in (u, v, -u, -v)], 'black', out=(1, 0, 0))
    for v in g.verts: v.x *= .82
    return g

def far(surf, lod):
    g, n = Geo(), N; f, r = n.NOSE + .018, n.TAIL - .018
    def pane(x0, x1, y, z0, z1, mat): kit.pane(g, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], mat, (0, y, 0))
    pane(.366, .612, f, .612, .806, 'head'); pane(.336, .614, r, .619, .817, 'tail')
    pane(.614, .740, r, .619, .817, 'amber'); pane(0, .340, f + .026, .546, .902, 'chrome'); pane(0, .290, f + .030, .590, .856, 'black')
    def bar(y, back, way, z0, z1):                          # the bumper: its face, its top and its ends
        for q, out in ((((-.80, y, z0), (.80, y, z0), (.80, y, z1), (-.80, y, z1)), (0, way, 0)), (((-.80, y, z1), (.80, y, z1), (.80, y - way * .10, z1), (-.80, y - way * .10, z1)), (0, 0, 1))): g.face([g.add(v) for v in q], 'chrome', out=out)
        if lod == 1:
            kit.pane(g, [(.806, y, z0), (.806, back, z0), (.806, back, z1), (.806, y, z1)], 'chrome', (1, 0, 0))
            k0, k1 = z0 + (z1 - z0) * .3, z0 + (z1 - z0) * .64; e = y + way * .006
            kit.pane(g, [(0, e, k0), (.806, e, k0), (.806, e, k1), (0, e, k1)], 'black', (0, way, 0))
    bar(1.946, 1.65, 1, .403, .537); bar(-2.186, -1.95, -1, .414, .553)
    if lod == 1:
        pane(.612, .738, f, .592, .826, 'amber'); pane(0, .255, r, .572, .660, 'white')          # low, so that a sticker has room over it
        line(surf, g, side([(.84, .551), (-.84, .551)]), SIDE, .034, lift=.008)
        top = surf.hit((0, 1.4, 3), DOWN)[0].z              # the raised middle of the bonnet
        g.face([g.add(v) for v in ((-.33, n.NOSE - .02, .898), (.33, n.NOSE - .02, .898), (.30, .84, top + .046), (-.30, .84, top + .046))], 'paint', out=(0, 0, 1))
    kit.floor(g, .74, n.NOSE - .15, n.TAIL + .15, .26); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Square(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), extra=(), tips=TIPS), n, 20); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': 0, 'tail': 0}}); keys = [n.COWL, n.WS_TOP, -.80, n.DLO_REAR, *RW]
    l1 = plain(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .06), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    q.DLO_FRONT, q.DLO_REAR = n.COWL, -1.04; s.dlo_rear = -1.04
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 7, 8, 9, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': disc(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
