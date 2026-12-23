# B1884, B1904: the pickup ('Hiiluks'), made in Blender from code, after a sheet of side, front and rear views of the best-known double-cab
# pickup of 2015-2024: four doors and a separate open bed, a black trapezoid with cut corners in a heavy bright frame that joins
# the lamps, a bright guard under it, big tyres under dark flared arches, steps below the sills, a bright tube over the bed with
# braces down to its rails, stacked upright lamps, a bright stepped bumper. No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/hiiluks.py -- \
#       --out public/models/hiiluks.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 5.33 m long, 1.855 wide, 1.815 high, wheelbase 3.09. Here the length times .958 (two stand nose to nose in places of
# 5 m): 5.10 and 2.96, the width and the height times .98, which makes it a little stockier.
# The body is one closed loft like the others; the bed is cut out of it with a box, as the arches are.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, flat, mirrored, patch, wrap, pane, slab, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
WS, RW = .42, (-.965, -1.030)                               # top of the windscreen; the upright back wall of the cab
RAIL = 1.322                                                # the top of the bed's sides
T = {
    'ZB': [(2.405, .455), (2.0, .460), (1.48, .470), (0, .500), (-1.48, .490), (-2.0, .500), (-2.555, .540)],
    'W': [(2.405, .868), (2.1, .885), (1.48, .905), (1.0, .895), (.4, .890), (-.7, .890), (-1.03, .892), (-1.48, .905), (-2.0, .898), (-2.555, .880)],
    'WS': [(2.405, .800), (2.1, .846), (1.48, .860), (1.2, .836), (.95, .790), (.5, .780), (-.7, .775), (-.965, .790), (-1.03, .832), (-1.48, .836), (-2.555, .820)],
    'ZS': [(2.405, 1.045), (2.1, 1.100), (1.48, 1.156), (1.2, 1.196), (.95, 1.252), (.75, 1.265), (0, 1.286), (-.7, 1.304), (-.965, 1.290), (-1.03, 1.270), (-2.555, 1.262)],
    'XE': [(2.405, .735), (2.1, .790), (1.77, .806), (1.48, .812), (1.2, .790), (.95, .745), (WS, .612), (.3, .594), (.1, .580), (-.3, .574), (-.72, .576), (-.84, .628), (-.965, .610), (-1.03, .806), (-1.48, .810), (-2.555, .796)],
    'ZE': [(2.405, 1.125), (2.1, 1.168), (1.77, 1.190), (1.48, 1.218), (1.2, 1.256), (.95, 1.335), (WS, 1.645), (.3, 1.682), (.1, 1.704), (-.3, 1.716), (-.72, 1.702), (-.84, 1.610), (-.965, 1.640), (-1.03, 1.306), (-1.48, 1.306), (-2.555, 1.300)],
    'XC': [(2.405, .600), (2.1, .660), (1.48, .690), (1.2, .700), (.95, .688), (WS, .520), (0, .500), (-.8, .500), (-.965, .496), (-1.03, .775), (-1.48, .778), (-2.555, .766)],
    'ZC': [(2.405, 1.142), (2.19, 1.206), (2.0, 1.236), (1.48, 1.288), (1.2, 1.318), (.95, 1.345), (WS, 1.705), (.2, 1.738), (-.2, 1.758), (-.7, 1.750), (-.965, 1.722), (-1.03, RAIL), (-1.48, RAIL), (-2.555, RAIL)],
    'ZT': [(2.405, 1.155), (2.3, 1.204), (2.19, 1.238), (2.07, 1.262), (1.89, 1.288), (1.6, 1.316), (1.3, 1.336), (.95, 1.356), (WS, 1.738), (.2, 1.770), (-.1, 1.786), (-.4, 1.790), (-.7, 1.784), (-.965, 1.752), (-1.03, RAIL + .002), (-1.48, RAIL + .002), (-2.555, RAIL + .002)],
}
T = {k: straight(t, *RW) if k in ('XE', 'ZE', 'XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.405, TAIL=-2.555,                                # with the BULGE of the nose and the bumper behind 5.08 m long
    TRACK=.785, AXLE=1.48, TYRE_R=.40, ARCH_R={'front': .485, 'rear': .485},   # public/tyres.js wheelSpots.Hiiluks
    COWL=.95, WS_TOP=WS, DLO_FRONT=.80, DLO_REAR=-.84, REAR_GLASS=RW, T=T,
    FLANK=((.030, 0), (.006, .18), (.020, .42), (0, .64), (.012, .86)),
    PLAN_NOSE=pchip([(0, .84), (.02, .88), (.06, .915), (.13, .945), (.25, .975), (.45, .993), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .965), (.02, .982), (.06, .994), (.14, 1), (.3, 1), (.5, 1)]),
    BULGE={'nose': .055, 'tail': .008},
    NOSE_AT=pchip([(.44, .16), (.50, .10), (.57, .022), (.62, 0), (.70, 0), (.74, .014), (1.06, .020), (1.13, .046), (1.19, .10)]),
    TAIL_AT=pchip([(.50, .06), (.57, .015), (.64, 0), (1.20, 0), (1.32, .012), (1.8, .012)]),
    LEAN_FROM={'nose': 1.75, 'tail': .30})
class Upright(Shape):
    def bow(self, u): return super().bow(u) if u > 0 else .012   # the cab's back wall is flat
BED = dict(x=.722, front=-1.075, rear=-2.500, floor=.880)   # public/car-bodies.js shapes.Hiiluks: one can stand in it
DOOR, REAR_END = (.995, -.030), -.930                       # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
HEADLAMP = [('x', .492, 1.138, 1.158), ('x', .566, 1.036, 1.166), ('x', .720, 1.024, 1.178), ('u', 2.16, 1.016, 1.178), ('u', 1.95, 1.016, 1.182), ('u', 1.86, 1.070, 1.184), ('u', 1.765, 1.168, 1.186)]
FRAME = [(0, .706, 1.135), (.375, .706, 1.135), (.410, .706, 1.160), (.462, .706, 1.160), (.510, .710, 1.080), (.596, .926, .940)]
HOLE = [(0, .728, 1.076), (.396, .728, 1.076), (.474, .730, .988), (.526, .922, .934)]
TAILLAMP = [('x', .702, .892, 1.250), ('x', .800, .892, 1.248), ('u', -2.505, .888, 1.236), ('u', -2.43, .886, 1.120), ('u', -2.34, .900, .950)]
STEP = .40
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, -.72, n.AXLE, -n.AXLE, *RW, BED['front'], BED['rear']]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))

def bed(g):
    """The bed cut out of the closed body: an open box with the dark of its lining."""
    o = to_object(g, 'l', closed=True); c = Geo(); b = BED
    lo, hi = ([(-x, b['rear'], z), (x, b['rear'], z), (x, b['front'], z), (-x, b['front'], z)] for x, z in ((b['x'] - .03, b['floor']), (b['x'], 1.6)))
    kit.slab(c, [lo, hi], 'well'); cutter = to_object(c, 'cutter', ['well'], closed=True)
    if 'well' not in [s.material.name for s in o.material_slots]: o.data.materials.append(kit.material('well'))
    m = o.modifiers.new('bed', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = cutter
    try: m.material_mode = 'TRANSFER'
    except Exception: pass
    r = from_object(o); remove(cutter); remove(o); return r

def tube(g, pts, r, mat, seg=6):
    """A bent tube through the points."""
    P = [Vector(p) for p in pts]; rings = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = t.cross(Vector((.13, 1, .21))).normalized(); v = t.cross(u)
        rings.append([g.add(p + (u * math.cos(2 * math.pi * k / seg) + v * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for a, b, p, q in zip(rings, rings[1:], P, P[1:]):
        for k in range(seg): g.face((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]), mat, away=(p + q) / 2)

def flare(surf, g, n, seg=10, wide=.118, foot=.600):
    """The broad dark flares over the wheels: they stand out of the flank with an edge of their own."""
    for y, r in ((n.AXLE, n.ARCH_R['front']), (-n.AXLE, n.ARCH_R['rear'])):
        a0 = math.asin((foot - n.TYRE_R) / r); rows = []
        for i in range(seg + 1):
            t = a0 + (math.pi - 2 * a0) * i / seg; e = .55 + .45 * min(1, i / 2, (seg - i) / 2); w = wide * e; c, k = math.cos(t), math.sin(t)
            hit = [surf.hit((3, y + c * (r + d), n.TYRE_R + k * (r + d)), (-1, 0, 0))[0].x for d in (w, w * .5, .012)]; x = max(hit[0], hit[1] - .004, hit[2] - .008)
            rows.append([(v, y + c * (r + d), n.TYRE_R + k * (r + d)) for v, d in ((hit[0] - .004, w + .004), (x + .015, w), (max(x, hit[2]) + .022, 0), (x - .03, -.004))])
        for m in (1, -1):
            idx = [[g.add((x * m, yy, z)) for x, yy, z in row] for row in rows]
            for i in range(seg):
                t = a0 + (math.pi - 2 * a0) * (i + .5) / seg; o = (0, math.cos(t), math.sin(t))
                for j, way in enumerate((o, (m, 0, 0), (0, -o[1], -o[2]))): g.face((idx[i][j], idx[i + 1][j], idx[i + 1][j + 1], idx[i][j + 1]), 'black', out=way)

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); load(surf, g); under(g)
    kit.mirrors(g, .790, .810, 1.400, .088, .066, ((.760, .900, 1.300), (.880, .860, 1.320)), 'chrome')
    x = .30; z = surf.hit((0, x, 3), DOWN)[0].z; slab(g, [[(e, x + .02, z - .01), (e, x - .04, z - .01), (e, x - .15, z + .085), (e, x - .13, z + .095)] for e in (-.006, .006)], 'black')
    return g

def front(s, surf, g):
    n = s.n
    # lamps: grey glass, a bright line above, the tick of light along the foot, two round lenses, the indicator outside
    band(surf, g, 'black', wrap(surf, 1, 40, HEADLAMP), .004, 1, True)
    band(surf, g, 'chrome', wrap(surf, 1, 40, [(k, a, hi - .030, hi - .008) for k, a, lo, hi in HEADLAMP[1:-1]]), .012, 1, True)
    band(surf, g, 'head', wrap(surf, 1, 40, [('x', .580, 1.040, 1.058), ('x', .720, 1.030, 1.050), ('u', 2.16, 1.022, 1.044), ('u', 1.96, 1.022, 1.046), ('u', 1.87, 1.076, 1.106)]), .012, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 40, [('u', 2.10, 1.064, 1.130), ('u', 1.96, 1.070, 1.136)]), .011, 1, True)
    for m in (1, -1):
        for x, z, a, w in ((.616, 1.096, 12, .078), (.716, 1.104, 24, .092)):
            t = math.radians(a); d = (-math.sin(t) * m, -math.cos(t), -.12); u = (math.cos(t), -math.sin(t) * m, 0); y = surf.hit((x * m, 3, z), BACK_ON)[0].y
            patch(surf, g, 'head', (x * m, y, z), u, (0, 0, 1), w - .012, w - .012, d, .012, 2.0, 7, 2, .3)
    # the black trapezoid in its heavy bright frame that reaches the lamps, a thin bright line under the bonnet's edge
    band(surf, g, 'chrome', flat(1, mirrored(FRAME)), .020); band(surf, g, 'black', flat(1, mirrored(HOLE)), .026)
    kit.slats(surf, g, 1, [(.400, .770), (.425, .820), (.450, .870), (.475, .920), (.440, .970), (.395, 1.020)], 'hub', .009, .034)
    band(surf, g, 'black', flat(1, [(-.375, 1.135, 1.172), (0, 1.135, 1.172), (.375, 1.135, 1.172)]), .004)
    line(surf, g, [(-.44, 3.7, 1.180), (0, 3.7, 1.182), (.44, 3.7, 1.180)], BACK_ON, .014, 'chrome', .010, False)
    # the bumper: painted, dark corners with fog lamps, a slot, the plate, a bright guard under it
    band(surf, g, 'black', wrap(surf, 1, 40, [('x', .685, .690, .738), ('x', .732, .622, .846), ('u', 2.21, .620, .846), ('u', 2.10, .626, .838)]), .008, 1, True)
    for m in (1, -1): patch(surf, g, 'white', (.752 * m, 2.3, .734), (math.cos(.5), -math.sin(.5) * m, 0), (0, 0, 1), .062, .066, (-math.sin(.5) * m, -math.cos(.5), 0), .014, 3.0, 5, 2, .5)
    band(surf, g, 'black', flat(1, mirrored([(0, .585, .646), (.420, .585, .646), (.470, .585, .600)])), .006)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .458, .580), (.440, .458, .580), (.545, .458, .476)])), .014)
    band(surf, g, 'white', flat(1, [(-.255, .596, .692), (0, .596, .692), (.255, .596, .692)]), .020)
    # the bonnet: its gap runs over the wing to the pillar, a broad raised middle; the cowl
    line(surf, g, side([(1.775, 1.186), (1.50, 1.206), (1.34, 1.228), (1.22, 1.286), (1.12, 1.330)]), SIDE, .010); line(surf, g, side([(1.93, 1.012), (1.80, .930)]), SIDE, .009)
    line(surf, g, [(.42, 2.25, 3), (.47, 1.90, 3), (.55, 1.12, 3)], DOWN, .014, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.66, -.5, -.25, 0, .25, .5, .66)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F - .055, belt(F) + .070), (F - .005, belt(F) - .06), (F, 1.00), (F - .015, .75), (F - .050, .590), (F - .100, .556), (B - .015, .558), (B + .003, .72), (B, 1.02), (B - .015, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .02, .558), (-.700, .562), (-.780, .590), (-.835, .680), (-.890, .92), (E, 1.200), (E - .002, 1.290)]), SIDE)
    line(surf, g, side([(-.868, .500), (-1.012, 1.290)]), SIDE, .026)         # the gap between the cab and the bed
    flare(surf, g, n)
    for y, z in ((.130, 1.148), (-.735, 1.164)):
        band(surf, g, 'black', [((3, y + e, z - h), (3, y + e, z + h), SIDE) for e, h in ((-.055, .018), (-.035, .042), (.035, .042), (.055, .018))], .003, 1, True)
        band(surf, g, 'paint', [((3, y + e, z - .015), (3, y + e, z + .015), SIDE) for e in (-.122, .122)], .024, 1, True)
    # the side glass: its rear end is round (paint over the low corner), a dark edge, the pillars
    K = [(-.690, belt(-.69)), (-.836, 1.570)]
    band(surf, g, 'paint', [((3, y, belt(y) - .010), (3, y, z), SIDE) for y, z in (K[0], K[1], (-.862, 1.590))], .006, 1, True)
    st = stops(n); kit.window_edge(s, g, st, .018, .006, foot=False); kit.window_edge(s, g, [u for u in st if u > -.7], .018, .006, top=False)
    line(surf, g, side([(-.60, belt(-.6) + .008), (K[0][0], K[0][1] + .008), (-.770, 1.440), (K[1][0], K[1][1])]), SIDE, .020, lift=.010)
    line(surf, g, side([(.800, belt(.8)), (.755, 1.432)]), SIDE, .040, lift=.004)
    line(surf, g, side([(B - .015, belt(B) + .006), (-.065, 1.706)]), SIDE, .135, lift=.004)
    line(surf, g, side([(-.672, belt(-.67) + .006), (-.672, 1.700)]), SIDE, .028, lift=.004)

def rear(s, surf, g):
    # stacked upright lamps on the corners of the bed: red, a clear field above, an amber and a clear one below
    e = [(k, a, lo - .010, hi + .010) for k, a, lo, hi in TAILLAMP]; e[0] = ('x', .692, .882, 1.260)
    band(surf, g, 'black', wrap(surf, -1, 40, e), .004, 1, True); band(surf, g, 'tail', wrap(surf, -1, 40, TAILLAMP), .012, 1, True)
    for z0, z1, mat in ((1.130, 1.212, 'white'), (.990, 1.025, 'amber'), (.926, .984, 'white')): band(surf, g, mat, flat(-1, [(.720, z0, z1), (.805, z0, z1)]), .018, 1, True)
    # the plain tailgate: its gaps, the handle in a hollow, a dark cap on its top
    line(surf, g, [(.688, -3.7, 1.300), (.688, -3.7, .795), (0, -3.7, .795)], BACK, .014)
    band(surf, g, 'black', flat(-1, [(-.190, 1.262, 1.276), (-.150, 1.196, 1.276), (.150, 1.196, 1.276), (.190, 1.262, 1.276)]), .005); band(surf, g, 'paint', flat(-1, [(-.120, 1.236, 1.268), (.120, 1.236, 1.268)]), .016)
    slab(g, [[(x, -2.490, 1.300), (x, -2.572, 1.300), (x, -2.566, 1.350), (x, -2.494, 1.350)] for x in (-.700, .700)], 'black')
    # the stepped bumper: bright round the corners under a dark step, dark in the middle with the plate
    y = surf.hit((0, -3.7, .70), BACK)[0].y
    for m in (1, -1):
        C = [(.350, .058, .510, .530), (.392, .058, .510, .722), (.520, .058, .512, .724), (.600, .058, .545, .726), (.800, .054, .550, .728), (.880, -.010, .556, .728), (.915, -.140, .562, .728)]
        slab(g, [[(m * x, y + .05, a), (m * x, y - d, a), (m * x, y - d, b), (m * x, y + .05, b)] if d > -.1 else [(m * (x - .09), y + .14, a), (m * x, y + .14, a), (m * x, y + .14, b), (m * (x - .09), y + .14, b)] for x, d, a, b in C], 'chrome')
        slab(g, [[(m * x, y + .04, .726), (m * x, y - d, .726), (m * x, y - d + .012, .784), (m * x, y + .04, .784)] for x, d in ((.360, .050), (.800, .046), (.890, -.030))], 'black')
    slab(g, [[(x, y + .05, .505), (x, y - .040, .505), (x, y - .030, .780), (x, y + .05, .780)] for x in (-.365, .365)], 'black')
    kit.pane(g, [(0, y - .046, .612), (.255, y - .046, .612), (.255, y - .042, .712), (0, y - .042, .712)], 'white', (0, -1, 0))
    # the cab's back wall: painted corners and a dark edge round its window, the high brake lamp
    yy = lambda z: surf.hit((0, -1.5, z), BACK)[0].y
    for z0, z1 in ((1.325, 1.385), (1.676, 1.716)): g.face([g.add((x, yy(z) - .008, z)) for x, z in ((-.60, z0), (.60, z0), (.52, z1), (-.52, z1))], 'black', out=(0, -1, 0))
    for m in (1, -1):
        g.face([g.add((m * x, yy(z) - .010, z)) for x, z in ((.590, 1.330), (.745, 1.330), (.560, 1.715), (.490, 1.715))], 'paint', out=(0, -1, 0))
        g.face([g.add((m * x, yy(z) - .012, z)) for x, z in ((.572, 1.330), (.596, 1.330), (.500, 1.690), (.478, 1.690))], 'black', out=(0, -1, 0))
    g.face([g.add((x, yy(1.70) - .014, z)) for x, z in ((-.12, 1.692), (.12, 1.692), (.12, 1.708), (-.12, 1.708))], 'tail', out=(0, -1, .2))

def load(surf, g):
    """The bright tube over the bed with its braces, on dark feet; dark caps on the rails; ribs on the floor."""
    b = BED; z = RAIL
    P = [(.728, -1.160, z), (.612, -1.130, 1.620), (.548, -1.112, 1.722), (.440, -1.100, 1.756)]
    tube(g, P + [(-x, y, h) for x, y, h in reversed(P)], .037, 'chrome')
    for m in (1, -1):
        tube(g, [(m * .630, -1.145, 1.610), (m * .695, -1.480, 1.478), (m * .725, -1.545, 1.425), (m * .735, -1.598, z)], .033, 'chrome')
        tube(g, [(m * .700, -1.052, z), (m * .565, -1.060, 1.690)], .020, 'chrome', 4)
        slab(g, [[(m * .705, y, z - .040), (m * .838 + (0 if y > -2 else -m * .006), y, z - .042), (m * .826, y, z + .010), (m * .712, y, z + .014)] for y in (b['front'] + .025, -2.545)], 'black')
        for y in (-1.160, -1.590): slab(g, [[(m * .690, y + e, z), (m * .790, y + e, z), (m * .780, y + e, z + .026), (m * .700, y + e, z + .026)] for e in (.065, -.065)], 'black')
    for y in (-1.40, -1.75, -2.10, -2.36): slab(g, [[(x, y + .05, b['floor'] - .002), (x, y - .05, b['floor'] - .002), (x, y - .04, b['floor'] + .012), (x, y + .04, b['floor'] + .012)] for x in (-.62, .62)], 'hub')

def under(g):
    """The steps below the sills, the frame under the floor (daylight shows above the road), mud flaps."""
    for m in (1, -1):
        slab(g, [[(m * (.76 + e), y, .340), (m * (.928 - i), y, .345), (m * (.928 - i), y, .392), (m * (.76 + e), y, .420)] for y, e, i in ((.985, 0, .07), (.87, 0, 0), (-.82, 0, 0), (-.955, 0, .07))], 'black')
        slab(g, [[(m * .800, y, .398), (m * .915, y, .390), (m * .915, y, .400), (m * .800, y, .412)] for y in (.84, -.80)], 'hub')
        for y, z in ((.985, .270), (-1.945, .270)): slab(g, [[(m * x, y + .010, z), (m * x, y - .010, z), (m * x, y - .010 + .04, .56), (m * x, y + .010 + .04, .56)] for x in (.640, .880)], 'black')
    slab(g, [[(-.60, y, a), (.60, y, a), (.60, y, .52), (-.60, y, .52)] for y, a in ((2.15, .420), (1.95, .345), (-2.15, .380), (-2.40, .470))], 'black')

def far(s, surf, lod):
    g, n = Geo(), N; f, r = surf.hit((.2, 3, .80), BACK_ON)[0].y, surf.hit((.2, -3, .90), BACK)[0].y
    xn = s.place(s.profile(n.NOSE)[7][0], n.NOSE, .8)[0] - .012; q = r - .055
    # the black trapezoid in its bright frame, the lamps that join it, the bright guard
    pane(g, [(0, f, .706), (.506, f, .706), (.590, f, .935), (.455, f, 1.140), (0, f, 1.140)], 'chrome', (0, 1, 0), surf)
    pane(g, [(0, f, .730), (.470, f, .730), (.524, f, .930), (.400, f, 1.076), (0, f, 1.076)], 'black', (0, 1, 0), surf, .020)
    kit.corner(surf, g, 1, [('x', .52, 1.050, 1.156), ('x', xn, 1.024, 1.168), ('u', 2.10, 1.020, 1.172), ('u', 1.83, 1.100, 1.180)] if lod == 1 else [('x', .52, 1.046, 1.156), ('u', 2.08, 1.030, 1.172)], 'head')
    if lod == 1: pane(g, [(0, f, .462), (.52, f, .462), (.44, f, .580), (0, f, .580)], 'chrome', (0, 1, .2), surf)
    # upright lamps behind, the bright bumper
    pane(g, [(.704, r, .892), (.845, r, .892), (.835, r, 1.245), (.704, r, 1.245)], 'tail', (0, -1, 0), surf)
    if lod == 1:
        pane(g, [(.90, r - .012, .890), (.90, r + .20, .890), (.90, r + .20, .950), (.90, r + .05, 1.235), (.90, r - .012, 1.235)], 'tail', (1, 0, .15), surf)
        pane(g, [(.720, r, 1.130), (.815, r, 1.130), (.815, r, 1.212), (.720, r, 1.212)], 'white', (0, -1, 0), surf, .018)
    pane(g, [(0, q, .505), (.40, q, .505), (.40, q, .780), (0, q, .780)], 'black', (0, -1, 0))
    pane(g, [(.40, q, .512), (.90, q, .550), (.90, q, .728), (.40, q, .728)], 'chrome', (0, -1, 0)); None if lod == 2 else pane(g, [(.40, q, .728), (.90, q, .728), (.90, q + .06, .780), (.40, q + .06, .780)], 'black', (0, -1, 1))
    if lod == 1:
        pane(g, [(.90, q, .550), (.90, r + .12, .560), (.90, r + .12, .728), (.90, q, .728)], 'chrome', (1, 0, 0)); pane(g, [(0, q - .008, .612), (.255, q - .008, .612), (.255, q - .008, .712), (0, q - .008, .712)], 'white', (0, -1, 0))
    a = n.AXLE - n.ARCH_R['front']; lod == 1 and pane(g, [(.925, a - .02, .345), (.925, -a + .02, .345), (.925, -a + .02, .400), (.925, a - .02, .400)], 'black', (1, 0, 0))
    # the tube and its braces, the bed only as a dark field in the plainest
    bar = lambda P, w: [pane(g, [(x, y, z), (x2, y2, z2), (x2, y2 - w, z2), (x, y - w, z)], 'chrome', (1, 0, .1)) for (x, y, z), (x2, y2, z2) in zip(P, P[1:])]
    if lod == 1:
        for m in (1, -1): slab(g, [[(m * x - .035, -1.12, z), (m * x + .035, -1.12, z), (m * x + .035, -1.19, z), (m * x - .035, -1.19, z)] for x, z in ((.735, RAIL), (.585, 1.70))], 'chrome')
        bar([(.690, -1.12, 1.62), (.755, -1.48, 1.48), (.760, -1.56, RAIL)], .075)
        for w in (n.AXLE, -n.AXLE):
            P, I = ([(w + r * u, .40 + r * v) for u, v in ((-1, .30), (-.62, .80), (0, 1), (.62, .80), (1, .30))] for r in (.60, .485))
            for i in range(4): pane(g, [(.922, yy, z) for yy, z in (P[i], P[i + 1], I[i + 1], I[i])], 'black', (1, 0, 0))
    h = .03 if lod == 2 else 0; slab(g, [[(x, -1.07 + h * 1.6, 1.720 - h), (x, -1.14 + h, 1.720 - h), (x, -1.14 + h, 1.790 - h), (x, -1.07 + h * 1.6, 1.790 - h)] for x in (-.60, .60)], 'chrome')
    if lod == 2: b = BED; g.face([g.add((x, y, RAIL + .006)) for x, y in ((-b['x'], b['rear']), (b['x'], b['rear']), (b['x'], b['front']), (-b['x'], b['front']))], 'well', out=(0, 0, 1))
    kit.floor(g, .80, n.NOSE - .2, n.TAIL + .2, .42); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Upright(n)
    full = bed(kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22)); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .004}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *RW]
    l1 = plain(bed(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6))); l1.extend(far(s, Body(l1), 1))
    o = to_object(kit.loft(q, s, 5, pick=[0, 2, 5, 7, 8, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .252, (.20, .17), (.022, .026), .33)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
