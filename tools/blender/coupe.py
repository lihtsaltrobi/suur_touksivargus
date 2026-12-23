# B1883, B1904: the coupe ('Coupe', the made-up "Põrsas 119"), made in Blender from code after a sheet of side, front and rear views, in the shape of
# the classic air-cooled rear-engined sports car of about 1974-1989: round lamps standing in the ends of the front wings, the bonnet lower than the
# wings, an upright windscreen, one line falling from the roof to the tail, broad haunches, bumpers of their own with black strips and bellows at the
# corners, a great black tray of a spoiler over the engine lid, a red band across the back, black petals in bright rims.
# No maker's name, badge, crest or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/coupe.py -- \
#       --out public/models/coupe.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# The real one times 1.013: 4.34 m long, 1.72 wide, 1.34 high, wheelbase 2.30.
#
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, slab, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.045, TAIL=-2.093,                                # with the bumpers 4.34 m long
    TRACK=.735, AXLE=1.15, TYRE_R=.33, ARCH_R={'front': .372, 'rear': .372},   # public/tyres.js wheelSpots.Coupe
    COWL=.45, WS_TOP=.03, DLO_FRONT=.36, DLO_REAR=-1.20, REAR_GLASS=(-.90, -1.44),
    T={
        'ZB': [(2.045, .165), (1.6, .155), (1.15, .160), (0, .165), (-1.15, .180), (-1.55, .210), (-2.093, .235)],
        # narrow in the middle, the haunches over the rear wheels the widest
        'W': [(2.045, .795), (1.7, .822), (1.15, .840), (.75, .815), (.3, .800), (-.4, .800), (-.7, .822), (-.95, .846), (-1.15, .857), (-1.6, .853), (-2.093, .805)],
        'WS': [(2.045, .725), (1.7, .755), (1.15, .765), (.45, .738), (.03, .715), (-.6, .712), (-1.0, .748), (-1.2, .772), (-1.5, .776), (-2.093, .720)],
        'ZS': [(2.045, .620), (1.85, .700), (1.5, .757), (1.15, .790), (.85, .830), (.45, .885), (.36, .897), (-.6, .896), (-1.0, .900), (-1.2, .912), (-1.4, .855), (-1.6, .795), (-1.85, .705), (-2.093, .600)],
        # the crest of the front wing; the side glass, run out to a round end behind; the top of the haunch
        'XE': [(2.045, .615), (1.5, .640), (1.15, .660), (.85, .675), (.45, .700), (.36, .682), (.03, .515), (-.25, .500), (-.5, .505), (-.7, .530), (-.9, .575), (-1.05, .630), (-1.2, .705), (-1.4, .690), (-1.7, .665), (-2.093, .610)],
        'ZE': [(2.045, .790), (1.95, .832), (1.85, .855), (1.7, .866), (1.5, .874), (1.15, .888), (.8, .900), (.45, .920), (.36, .960), (.2, 1.105), (.03, 1.245), (-.1, 1.272), (-.25, 1.275), (-.5, 1.245), (-.7, 1.200), (-.9, 1.130), (-1.05, 1.050), (-1.14, .985), (-1.2, .932), (-1.4, .892), (-1.6, .842), (-1.85, .748), (-2.093, .640)],
        # the side of the bonnet between the wings, of the windscreen, the roof, the rear window and the engine lid
        'XC': [(2.045, .380), (1.5, .440), (1.15, .475), (.85, .530), (.60, .585), (.45, .625), (.03, .475), (-.25, .465), (-.5, .460), (-.9, .450), (-1.44, .475), (-1.7, .480), (-2.093, .450)],
        'ZC': [(2.045, .562), (1.9, .622), (1.7, .688), (1.5, .742), (1.15, .820), (.85, .872), (.65, .905), (.45, .935), (.03, 1.285), (-.1, 1.306), (-.25, 1.308), (-.5, 1.287), (-.9, 1.188), (-1.44, .962), (-1.6, .895), (-1.85, .778), (-2.093, .652)],
        'ZT': [(2.045, .575), (1.9, .636), (1.7, .704), (1.5, .760), (1.15, .838), (.85, .890), (.65, .924), (.45, .955), (.03, 1.316), (-.1, 1.336), (-.25, 1.342), (-.5, 1.324), (-.7, 1.292), (-.9, 1.230), (-1.15, 1.128), (-1.44, 1.002), (-1.6, .922), (-1.85, .796), (-2.093, .664)],
    },
    FLANK=((.030, 0), (.004, .24), (0, .50), (.004, .76), (.022, .87)),
    PLAN_NOSE=pchip([(0, .86), (.02, .89), (.06, .92), (.14, .955), (.3, .985), (.5, 1)]), PLAN_TAIL=pchip([(0, .87), (.02, .90), (.06, .93), (.14, .965), (.3, .992), (.45, 1)]),
    BULGE={'nose': .035, 'tail': .025},
    NOSE_AT=pchip([(.16, .070), (.25, .075), (.32, .040), (.37, 0), (.530, 0), (.572, .120), (.62, .176), (.65, .194), (.70, .206), (.75, .224), (.80, .256), (.86, .330)]),
    TAIL_AT=pchip([(.20, .080), (.26, .050), (.31, .010), (.34, 0), (.485, 0), (.515, .064), (.60, .070), (.65, .100), (.70, .130), (1.4, .130)]),
    LEAN_FROM={'nose': 1.55, 'tail': .45})
class Upright(Shape):
    def bow(self, u): return super().bow(u) * .55           # the glass is almost flat, as it was then
DOOR = (.62, -.60)                                          # the only door on a side (public/acts.js doors)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
CORNER, REARLAMP = (.40, 1.55, 1, 45), (.42, -1.70, -1, 45)
EYE = dict(x=.612, z=.732, w=.236, h=.246, tilt=24, turn=5, out=.0)

STEP = .30
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, n.AXLE, -n.AXLE, *n.REAR_GLASS, -1.05]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))   # where the full body has its corners

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); tray(g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .270, .032)
    kit.mirrors(g, .682, .352, .988, .064, .062, ((.660, .430, .885), (.750, .390, .912)))
    return g

def bumper(surf, g, axis, way, x, lo, hi, a, b):
    """A bumper that stands out from the body, painted, a broad black strip along it, black bellows where it meets the wings."""
    B = (8, 30, 50, 65)
    band(surf, g, 'paint', around(surf, axis, [(d, lo, hi) for d in B]), .022, 1, True); band(surf, g, 'paint', flat(way, mirrored([(0, lo, hi), (x, lo, hi)])), .022)
    band(surf, g, 'black', around(surf, axis, [(d, a, b) for d in B]), .040, 1, True)
    bellows(surf, g, axis, lo, hi)
def bellows(surf, g, axis, lo, hi):
    for d in (65.5, 70, 74.5, 79): band(surf, g, 'black', around(surf, axis, [(d, lo - .012, hi + .006), (d + 3.4, lo - .012, hi + .006)]), .024, 1, True)

def front(s, surf, g):
    n = s.n
    kit.eye(surf, g, ring='chrome', seg=12, **EYE)
    shelf(surf, g); bellows(surf, g, CORNER, .372, .528)
    # the intake under it, the black lip
    band(surf, g, 'black', flat(1, mirrored([(0, .236, .356), (.49, .236, .356)])), .005)
    for z in (.264, .294, .324): band(surf, g, 'hub', flat(1, [(-.47, z, z + .009), (.47, z, z + .009)]), .009)
    kit.around_end(surf, g, 'black', 1, 45, [('x', 0, .166, .224), ('x', .55, .168, .226), ('u', 1.80, .166, .224), ('u', 1.60, .166, .250)], .016)
    # the bonnet's gaps inside the wings, the vent and the dark cowl before the windscreen
    line(surf, g, [(.352, 1.905, 3), (.374, 1.75, 3), (.408, 1.45, 3), (.458, 1.05, 3), (.530, .645, 3), (.40, .655, 3), (0, .685, 3)], DOWN, .012, lift=.007)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .055), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.60, -.42, -.2, 0, .2, .42, .60)], .004)
    band(surf, g, 'black', [((x, .640, 0), (x, .600, 0), DOWN) for x in (-.24, 0, .24)], .010)

def shelf(surf, g):
    """The front bumper, upright all the way round, not laid on the body: painted, a broad black strip along it with the indicators in its ends, and
    the black rubber between it and the wings and the bonnet, a flat shelf."""
    P = [Vector((x, surf.hit((x, 3, .45), (0, -1, 0))[0].y)) for x in (0, .28, .48, .57, .68, .74)] + [Vector((surf.hit((3, u, .45), SIDE)[0].x, u)) for u in (1.92, 1.83, 1.745)]
    N2 = []
    for i in range(len(P)): t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); N2.append(Vector((-t.y, t.x)) if i else Vector((0, 1)))
    def strip(m, i0, i1, a, za, b, zb, mat, way=0):          # from (outwards by a, height za) to (b, zb), along the points i0 .. i1
        rows = [[g.add(((P[i].x + N2[i].x * o) * m, P[i].y + N2[i].y * o, z)) for o, z in ((a, za), (b, zb))] for i in range(i0, i1 + 1)]
        for i, (q, r) in enumerate(zip(rows, rows[1:])): n = N2[i0 + i] + N2[i0 + i + 1]; g.face((q[0], r[0], r[1], q[1]), mat, out=(0, 0, way) if way else (n.x * m, n.y, 0))
    L = len(P) - 1
    for m in (1, -1):
        for z0, z1 in ((.372, .405), (.488, .532)): strip(m, 0, L, .022, z0, .022, z1, 'paint')
        strip(m, 0, L, -.05, .366, .022, .372, 'paint', -1); strip(m, 0, L, .038, .405, .038, .488, 'black')
        strip(m, 0, L, .022, .488, .038, .488, 'black', 1); strip(m, 0, L, .022, .405, .038, .405, 'black', -1); strip(m, 3, 6, .043, .412, .043, .481, 'amber')
        strip(m, 0, L, .022, .532, -.012, .540, 'black', 1); strip(m, 0, L, -.012, .540, -.125, .580, 'black', 1)
    kit.across(g, P[0].y + .044, 1, .255, .255, .390, .490, 'white')

def flank(s, surf, g):
    n, (F, B), a = s.n, DOOR, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda y: s.c['ZS'](y)
    line(surf, g, side([(.420, .884), (.530, .868), (.592, .815), (F, .720), (F, .540), (.606, .326), (-.330, .326), (-.400, .346), (-.450, .392), (-.500, .500), (-.552, .620), (-.586, .740), (B, .830), (B + .005, .892)]), SIDE)
    line(surf, g, side([(a - .01, .284), (-a + .01, .284)]), SIDE, .056, lift=.014)
    # a black handle
    y = -.455; band(surf, g, 'black', [((3, y + e, .772 - h), (3, y + e, .772 + h), SIDE) for e, h in ((-.105, .010), (-.080, .018), (.080, .014), (.095, .010))], .016, 1, True)
    # the round outline of the glass: a black edge all along it, the post of the quarter light, the pillar behind the door
    kit.window_edge(s, g, stops(n), .024, .006)
    line(surf, g, side([(.030, .905), (-.066, 1.262)]), SIDE, .026, lift=.004)
    line(surf, g, side([(-.606, .900), (-.690, 1.205)]), SIDE, .075, lift=.004)

def rear(s, surf, g):
    n = s.n; lo, hi = .508, .600
    # the lamps wrap round the corners, a red band runs between them, all in a dark edge
    band(surf, g, 'black', around(surf, REARLAMP, [(8, lo - .010, hi + .010), (30, lo - .010, hi + .010), (52, lo - .010, hi + .010), (77, lo - .008, hi + .006)]), .004, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, lo - .010, hi + .010), (.505, lo - .010, hi + .010)])), .004)
    band(surf, g, 'tail', around(surf, REARLAMP, [(10, lo, hi), (32, lo, hi), (50, lo, hi), (66, lo, hi), (74.5, lo, lo + .030)]), .011, 1, True)
    band(surf, g, 'white', flat(-1, [(.545, lo + .006, hi - .006), (.590, lo + .006, hi - .006)]), .016, 1, True)
    band(surf, g, 'tail', flat(-1, mirrored([(0, lo, hi), (.505, lo, hi)])), .010); band(surf, g, 'black', flat(-1, [(.452, lo, hi), (.464, lo, hi)]), .014, 1, True)
    # the bumper as in front, with two broad black horns; the plate between them; the dark foot; the tailpipe on the left
    bumper(surf, g, REARLAMP, -1, .52, .330, .486, .362, .448)
    for m in (1, -1): slab(g, [[(m * x, y, z) for y, z in ((-2.06, .250), (-2.06, .496), (-2.185, .490), (-2.205, .465), (-2.205, .340), (-2.125, .250))] for x in (.362, .476)], 'black')
    band(surf, g, 'white', flat(-1, mirrored([(0, .352, .456), (.255, .352, .456)])), .030)
    band(surf, g, 'black', flat(-1, mirrored([(0, .238, .284), (.42, .238, .284)])), .010)
    kit.pipes(surf, g, (-.580,), .246, .078, n.TAIL + .03)
    # the engine lid's gaps, the black seal under the rear window
    line(surf, g, [(.462, -1.50, 3), (.470, -1.75, 3), (.455, -2.00, 3)], DOWN, .010)
    band(surf, g, 'black', [((x, n.REAR_GLASS[1] - .012, 0), (x, n.REAR_GLASS[1] + .016, 0), DOWN) for x in (-.465, -.25, 0, .25, .465)], .004)
    band(surf, g, 'black', [((x, n.REAR_GLASS[0] - .016, 0), (x, n.REAR_GLASS[0] + .012, 0), DOWN) for x in (-.440, -.25, 0, .25, .440)], .004)
    line(surf, g, [(.442, -.905, 3), (.455, -1.15, 3), (.470, -1.44, 3)], DOWN, .022, lift=.004)

TOP = lambda y: .976 + (-1.50 - y) * .052                  # the tray's upper side
def tray(g):
    """The spoiler: a black tray over the engine lid, level, with thick round ends, on a painted neck; dark slats in its front part."""
    mid = [(-1.500, .925), (-1.500, TOP(-1.5)), (-2.085, TOP(-2.085)), (-2.140, .988), (-2.050, .900), (-1.850, .858), (-1.600, .850)]
    off = [(-1.585, .895), (-1.610, .934), (-2.050, .985), (-2.095, .966), (-2.010, .884), (-1.840, .856), (-1.620, .855)]
    end = [(-1.660, .872), (-1.670, .884), (-1.920, .902), (-1.945, .890), (-1.925, .872), (-1.840, .862), (-1.670, .864)]
    slab(g, [[(x, y, z) for y, z in q] for x, q in ((-.622, end), (-.560, off), (-.450, mid), (.450, mid), (.560, off), (.622, end))], 'black')
    slab(g, [[(x, y, z) for y, z in ((-1.55, .80), (-1.55, .880), (-2.020, .905), (-1.935, .835), (-1.895, .730))] for x in (-.462, .462)], 'paint')
    for i in range(4): y = -1.530 - i * .052; g.face([g.add(v) for v in ((-.40, y, TOP(y) + .004), (.40, y, TOP(y) + .004), (.40, y - .024, TOP(y) + .010), (-.40, y - .024, TOP(y) + .010))], 'hub', out=(0, 0, 1))

def petals(n):
    """The wheel: a broad bright rim and five dark petals that widen outwards over a black dish."""
    g, seg, rim = Geo(), 18, .238; circle = kit.tyre(g, n.TYRE_R, rim)
    lip, inner, well = circle(.092, rim + .004), circle(.066, rim - .042), circle(.03, rim - .046)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0)); g.face((inner[i], inner[j], well[j], well[i]), 'hub', out=(0, -math.cos(t), -math.sin(t)))
    g.face(well, 'tyre', out=(1, 0, 0))
    half = ((.040, .024, .070), (.095, .034, .082), (.152, .054, .078), (.180, .046, .070), (.189, .018, .066))      # radius, half width, how far out
    for k in range(5):
        b = 2 * math.pi * k / 5 + math.pi / 2; d, o = Vector((0, math.cos(b), math.sin(b))), Vector((0, -math.sin(b), math.cos(b)))
        L, R = ([g.add(d * r + o * w * m + Vector((x, 0, 0))) for r, w, x in half] for m in (-1, 1))
        for i in range(4): g.face((L[i], L[i + 1], R[i + 1], R[i]), 'hub', out=(1, 0, 0))
        for e, m in ((L, -1), (R, 1)):
            low = [g.add(g.verts[i] - Vector((.035, 0, 0))) for i in e[:4]]
            for i in range(3): g.face((e[i], e[i + 1], low[i + 1], low[i]), 'hub', out=o * m)
    cap = Geo(); kit.cylinder_x(cap, 'hub', .05, .096, 0, 0, .034, 8); g.extend(cap)
    return g

def far(surf, lod):
    g, n = Geo(), N
    kit.eye(surf, g, far=True, **EYE)
    kit.tail_band(g, ((.660, n.TAIL + .010), (.768, n.TAIL + .150)), .508, .602)
    # the black strip along each bumper, the black lip in front, the tray over the tail with its thick edge
    kit.across(g, n.NOSE + .024, 1, .66, .66, .405, .488, 'black'); kit.across(g, n.TAIL - .024, -1, .66, .66, .215, .335, 'black')

    P = [[g.add((m * x, y, z)) for m in (-1, 1)] for x, y, z in ((.44, -1.50, .95), (.56, -2.11, 1.0), (.50, -1.88, .80))]
    for (a, b), (c, d), o in ((P[0], P[1], (0, 0, 1)), (P[1], P[2], (0, -1, -.6))): g.face((a, b, d, c), 'black', out=o)
    if lod == 1:
        for i, m in ((0, -1), (1, 1)): g.face((P[0][i], P[1][i], P[2][i]), 'black', out=(m, 0, 0))
        a = n.AXLE - n.ARCH_R['front']
        for m in (1, -1): x = m * .815; g.face([g.add(v) for v in ((x, a, .255), (x, -a, .255), (x, -a, .312), (x, a, .312))], 'black', out=(m, 0, 0))
    kit.floor(g, .76, n.NOSE - .2, n.TAIL + .2, .20); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Upright(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 20); full.extend(details(s, Body(full)))
    # the plainer ones: flat faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .012, 'tail': .008}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *n.REAR_GLASS]
    l1 = plain(kit.cut(kit.loft(q, s, .9, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys = [n.COWL, n.WS_TOP, n.REAR_GLASS[0], -1.30]; q.DLO_REAR = s.dlo_rear = -1.30; q.REAR_GLASS = (n.REAR_GLASS[0], -1.30)      # both windows end in one place there
    o = to_object(kit.loft(q, s, 3, pick=[0, 2, 7, 8, 9, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': petals(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1883', build(), [''], N)

if __name__ == '__main__': main()
