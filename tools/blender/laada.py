# B1884: the square little saloon of the eighties ('Laada', the made-up "Laada 2107"), made in Blender from code: three plain
# boxes with thin pillars and tall windows, a tall upright radiator grille of bright bars that stands above the bonnet's edge,
# square lamps with the indicators beside them, bright bumpers with rubber ends, a bright line along the flank, tall square
# rear lamps, narrow wheels with small bright caps. No maker's name, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/laada.py -- \
#       --out public/models/laada.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.13-4.15 m long, 1.62 wide, 1.45 high, wheelbase 2.42. Here 4.14, 1.63, 1.45 and 2.46.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, flat, mirrored, slab, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
RW = (-.98, -1.30)                                          # top and foot of the rear window
F, R = 1.935, -2.035                                        # the flat faces of the ends; the bumpers stand out of them
T = {
    'ZB': [(F, .250), (1.6, .205), (1.23, .190), (-1.23, .190), (-1.7, .235), (R, .300)],
    'W': [(F, .790), (1.5, .806), (0, .812), (-1.5, .808), (R, .794)],
    'WS': [(F, .765), (1.5, .780), (.62, .786), (-1.5, .782), (R, .768)],
    'ZS': [(F, .772), (1.23, .824), (.62, .866), (0, .872), (-1.30, .872), (R, .846)],
    'XE': [(F, .735), (1.23, .742), (.62, .762), (.14, .620), (-.2, .606), (-.8, .606), (-.98, .620), (-1.30, .742), (R, .735)],
    'ZE': [(F, .792), (1.23, .846), (.62, .888), (.14, 1.338), (-.1, 1.362), (-.8, 1.358), (-.98, 1.326), (-1.30, .898), (R, .872)],
    'XC': [(F, .600), (1.23, .610), (.62, .700), (.14, .578), (-.2, .566), (-.8, .566), (-.98, .570), (-1.30, .690), (R, .660)],
    'ZC': [(F, .800), (1.23, .858), (.62, .900), (.14, 1.392), (-.1, 1.418), (-.8, 1.414), (-.98, 1.384), (-1.30, .910), (R, .884)],
    'ZT': [(F, .806), (1.23, .868), (.62, .910), (.14, 1.412), (-.1, 1.442), (-.45, 1.450), (-.8, 1.438), (-.98, 1.406), (-1.30, .918), (R, .892)],
}
T = {k: straight(t, *RW) if k in ('XE', 'ZE', 'XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=F, TAIL=R, TRACK=.685, AXLE=1.23, TYRE_R=.295, ARCH_R={'front': .335, 'rear': .325},   # public/tyres.js wheelSpots.Laada
    COWL=.62, WS_TOP=.14, DLO_FRONT=.62, DLO_REAR=-1.20, REAR_GLASS=RW, T=T,
    FLANK=((.022, 0), (.004, .28), (0, .55), (.004, .80), (.012, .93)),
    PLAN_NOSE=pchip([(0, .975), (.03, .99), (.12, 1), (.5, 1)]), PLAN_TAIL=pchip([(0, .97), (.03, .988), (.12, 1), (.5, 1)]),
    BULGE={'nose': .012, 'tail': .010},
    NOSE_AT=pchip([(.25, .050), (.33, .010), (.42, 0), (.70, 0), (.80, .018), (.90, .040)]),
    TAIL_AT=pchip([(.29, .050), (.37, .010), (.46, 0), (.60, 0), (.84, .030), (.90, .046)]),
    LEAN_FROM={'nose': 1.75, 'tail': .20})
class Square(Shape):
    def bow(self, u): return super().bow(u) * .40           # almost flat glass
DOOR, REAR_END = (.52, -.40), -1.12                         # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
STEP = .42
TIPS = (0, .03, .12)
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *n.REAR_GLASS]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS)

def box(g, x0, x1, y0, y1, z0, z1, mat):
    slab(g, [[(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] for x in (x0, x1)], mat)

def bumper(g, way, y, z0, z1, wide=.700, back=.30):
    """A straight bright bar, its rubber ends carried round the corners, a rubber strip along its middle."""
    o = way * .105; m0, m1 = (z0 * .57 + z1 * .43), (z0 * .43 + z1 * .57)
    slab(g, [[(x, y + way * .015, z0 + .008), (x, y + o - way * .018, z0), (x, y + o, m0), (x, y + o, m1), (x, y + o - way * .018, z1), (x, y + way * .015, z1 - .008)] for x in (-wide, wide)], 'chrome')
    slab(g, [[(x, y + o - way * .01, m0 - .004), (x, y + o + way * .010, m0 - .004), (x, y + o + way * .010, m1 + .004), (x, y + o - way * .01, m1 + .004)] for x in (-wide, wide)], 'black')
    for m in (1, -1):
        P = [(wide - .01, y + way * .010, y + o + way * .006), (.795, y - way * .02, y + o - way * .016), (.842, y - way * .06, y + o - way * .065)]
        slab(g, [[(x * m, a, z0 - .006), (x * m, b, z0 - .006), (x * m, b, z1 + .006), (x * m, a, z1 + .006)] for x, a, b in P], 'black')
        slab(g, [[(x * m, u, z) for x, z in ((.800, z0 - .006), (.842, z0 + .004), (.842, z1 - .004), (.800, z1 + .006))] for u in (y - way * back, y - way * .062)], 'black')

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 8, 'paint', .270, .026)
    for m in (1, -1):                                       # square mirrors on a short foot
        slab(g, [[(x * m, y - .032, .925 + e), (x * m, y + .030, .930 + e), (x * m, y + .022, 1.030 - e), (x * m, y - .032, 1.034 - e)] for x, y, e in ((.830, .435, .004), (.985, .405, .010))], 'black')
        slab(g, [[(x * m, .445, z), (x * m, .400, z), (x * m, .400, z + .03), (x * m, .445, z + .03)] for x, z in ((.770, .890), (.850, .925))], 'black')
    return g

def front(s, surf, g):
    n = s.n; y = n.NOSE
    # a dark panel over the whole nose; in it the lamps, the grille in front of it
    band(surf, g, 'black', flat(1, [(-.762, .560, .772), (.762, .560, .772)]), .006)
    band(surf, g, 'chrome', flat(1, [(.262, .570, .764), (.590, .570, .764)]), .012, 1, True)
    band(surf, g, 'head', flat(1, [(.278, .584, .750), (.574, .584, .750)]), .020, 1, True)
    band(surf, g, 'amber', flat(1, [(.606, .572, .762), (.752, .572, .762)]), .014, 1, True)
    for m in (1, -1): box(g, .752 * m, .802 * m, y - .085, y + .006, .572, .760, 'amber')
    # the grille: a bright frame that stands out and rises over the bonnet's edge, a dark hollow, upright bars, one broad in the middle
    a, b, X, lo, hi = y - .03, y + .050, .235, .545, .836
    for m in (1, -1): slab(g, [[(X * m, a, z), (X * m, b, z), ((X - .030) * m, b, z), ((X - .030) * m, a, z)] for z in (lo, hi - .012)], 'chrome')
    slab(g, [[(x, a - .10, hi - .020), (x, b, hi - .034), (x, b + .004, hi - .006), (x, b - .03, hi), (x, a - .13, hi + .002)] for x in (-X, X)], 'chrome')
    box(g, -X, X, a, b, lo, lo + .018, 'chrome')
    g.face([g.add(v) for v in ((-X, y + .018, lo), (X, y + .018, lo), (X, y + .018, hi - .02), (-X, y + .018, hi - .02))], 'black', out=(0, 1, 0))
    for i in range(-4, 5):
        x = i * .044; w = .010 if i == 0 else .0065
        slab(g, [[(x - w, y + .018, z), (x, b - .004, z), (x + w, y + .018, z)] + [(x, y + .017, z)] for z in (lo + .016, hi - .030)], 'chrome')
    # the pressed dome of the bonnet behind the grille, the gaps, the cowl
    top = lambda x, u: surf.hit((x, u, 3), DOWN)[0].z
    rows = [[(-w, u, top(w, u) - .004), (-w + .035, u, top(0, u) + h), (w - .035, u, top(0, u) + h), (w, u, top(w, u) - .004)] for w, u, h in ((X - .010, y - .10, .026), (.250, 1.40, .022), (.270, .84, .004))]
    idx = [[g.add(p) for p in r] for r in rows]
    for p, q in zip(idx, idx[1:]):
        for k, way in enumerate(((-1, 0, .6), (0, 0, 1), (1, 0, .6))): g.face((p[k], q[k], q[k + 1], p[k + 1]), 'paint', out=way)
    line(surf, g, [(.672, y - .04, 3), (.690, 1.2, 3), (.715, .74, 3)], DOWN, .011)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .085), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.68, 0, .68)], .004)
    bumper(g, 1, y, .405, .525)
    # under it the plate and a dark mouth, hooks
    band(surf, g, 'black', flat(1, [(-.60, .275, .395), (.60, .275, .395)]), .005)
    g.face([g.add(v) for v in ((-.255, y + .118, .330), (.255, y + .118, .330), (.255, y + .122, .432), (-.255, y + .122, .432))], 'white', out=(0, 1, 0))

def flank(s, surf, g):
    n, (A, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(A, belt(A) - .004), (A, .30), (B + .02, .268), (B, .30), (B, belt(B) - .004)]), SIDE)
    line(surf, g, side([(B - .01, .268), (-.84, .268), (-.90, .40), (-1.02, .555), (E, .62), (E, belt(E) - .004)]), SIDE)
    # the bright moulding over the dark one, all along the car
    line(surf, g, side([(1.90, .560), (1.58, .560)]), SIDE, .030, lift=.006); line(surf, g, side([(.88, .560), (-.90, .560)]), SIDE, .030, lift=.006)
    line(surf, g, side([(-1.57, .560), (-2.00, .560)]), SIDE, .030, lift=.006)
    line(surf, g, side([(.88, .560), (-.90, .560)]), SIDE, .016, 'chrome', .012)
    line(surf, g, side([(.88, .232), (-.88, .232)]), SIDE, .040)
    for y in (B + .13, E + .14): band(surf, g, 'chrome', [((3, y + e, .762), (3, y + e, .790), SIDE) for e in (-.075, .075)], .018, 1, True)
    # bright edge round the windows, thin pillars, the quarter lights in front and behind
    kit.window_edge(s, g, stops(n), .016, .006, 'chrome')
    line(surf, g, side([(B - .02, belt(B)), (B - .02, 1.355)]), SIDE, .062, 'paint', .005)
    line(surf, g, side([(A - .18, belt(A)), (A - .18, 1.160)]), SIDE, .018, 'black', .005)
    line(surf, g, side([(-1.0, belt(-1.0)), (-.965, 1.325)]), SIDE, .034, 'paint', .005)
    # the slots of the cabin's air on the rear pillar
    line(surf, g, side([(-1.19, 1.00), (-1.115, 1.115)]), SIDE, .036, 'black', .008)

def rear(s, surf, g):
    n = s.n; y = n.TAIL
    # tall square lamps: red inside, the indicator outside, a white light low down, all in a bright edge
    band(surf, g, 'chrome', flat(-1, [(.448, .570, .836), (.756, .570, .836)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, [(.458, .580, .826), (.746, .580, .826)]), .010, 1, True)
    band(surf, g, 'tail', flat(-1, [(.466, .664, .818), (.622, .664, .818)]), .016, 1, True)
    band(surf, g, 'white', flat(-1, [(.466, .588, .654), (.622, .588, .654)]), .016, 1, True)
    band(surf, g, 'amber', flat(-1, [(.632, .588, .818), (.738, .588, .818)]), .016, 1, True)
    # the boot lid with its plate, a bright strip over it
    line(surf, g, [(.425, -3.7, .850), (.425, -3.7, .575), (0, -3.7, .575)], BACK, .010)
    line(surf, g, [(.60, -1.36, 3), (.60, y + .06, 3)], DOWN, .010)
    band(surf, g, 'black', flat(-1, [(-.300, .612, .762), (.300, .612, .762)]), .005)
    band(surf, g, 'white', flat(-1, [(-.255, .628, .732), (.255, .628, .732)]), .012)
    band(surf, g, 'chrome', flat(-1, [(-.300, .748, .768), (.300, .748, .768)]), .016)
    band(surf, g, 'black', [((x, RW[1] - .008, 0), (x, RW[1] + .022, 0), DOWN) for x in (-.66, 0, .66)], .004)
    bumper(g, -1, y, .425, .545)
    box(g, .40, .46, y - .07, y + .12, .262, .312, 'hub')

def disc(n):
    """The wheel: a narrow tyre, a grey pressed disc with dark holes, a small bright cap."""
    g, seg, rim = Geo(), 16, .178; circle = kit.tyre(g, n.TYRE_R, rim, .245, seg)
    lip, inner, cone, cap = circle(.090, rim + .004), circle(.074, rim - .022), circle(.086, .096), circle(.092, .056)
    for i in range(seg):
        j = (i + 1) % seg
        for a, b, mat in ((lip, inner, 'rim'), (inner, cone, 'hub' if i % 2 else 'seam'), (cone, cap, 'seam')): g.face((a[i], a[j], b[j], b[i]), mat, out=(1, 0, 0))
    top = g.add((.108, 0, 0))
    for i in range(seg): g.face((cap[i], cap[(i + 1) % seg], top), 'rim', out=(1, 0, 0))
    for v in g.verts: v.x *= .82
    return g

def far(surf, lod):
    g, n = Geo(), N; f, r = n.NOSE + .016, n.TAIL - .016
    def pane(x0, x1, y, z0, z1, mat):
        for m in (1, -1): g.face([g.add(v) for v in ((x0 * m, y, z0), (x1 * m, y, z0), (x1 * m, y, z1), (x0 * m, y, z1))], mat, out=(0, y, 0))
    pane(.270, .585, f, .578, .756, 'head'); pane(.460, .625, r, .600, .822, 'tail')
    pane(.625, .745, r, .600, .822, 'amber'); pane(0, .225, f + .030, .550, .826, 'chrome')
    def bar(y, way, z0, z1):                                # the bumper: its face and its top
        a, b = y + way * .078, y
        for q, out in ((((-.83, a, z0), (.83, a, z0), (.83, a, z1), (-.83, a, z1)), (0, way, 0)), (((-.83, a, z1), (.83, a, z1), (.83, b, z1), (-.83, b, z1)), (0, 0, 1))): g.face([g.add(v) for v in q], 'chrome', out=out)
    bar(n.NOSE, 1, .405, .525); bar(n.TAIL, -1, .425, .545)
    if lod == 1:
        pane(.600, .752, f, .572, .760, 'amber'); pane(0, .205, f + .034, .566, .800, 'black'); pane(0, .255, r, .568, .658, 'white')          # low, so that a sticker has room over it
        line(surf, g, side([(.86, .560), (-.86, .560)]), SIDE, .032, lift=.008)
    kit.floor(g, .74, n.NOSE - .15, n.TAIL + .15, .22); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Square(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), extra=(), tips=TIPS), n, 18); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': 0, 'tail': 0}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *RW]
    l1 = plain(kit.cut(kit.loft(q, s, 3, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .06), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys.remove(n.DLO_REAR); q.DLO_REAR = s.dlo_rear = -1.29
    o = to_object(kit.loft(q, s, 3, pick=[0, 2, 7, 8, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': disc(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
