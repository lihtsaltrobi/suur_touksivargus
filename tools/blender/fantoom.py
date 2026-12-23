# B1884, B1904: the great limousine ('Fantoom', the made-up "Rullis-Roiss Fantoom"), made in Blender from code, after a sheet of side,
# front and rear views of the best-known English one of 2003-2017: huge and upright, a long level bonnet, a bright front like a
# temple with upright bars that stands out of the body, oblong lamps over round ones, doors that open from the middle, big wheels
# with nine broad spokes, a very thick rear pillar behind a small rear window, upright red lamps in bright frames. Two colours: the
# bonnet is light (the part `second`, its shade by the paint in sport-model.js), the rest is the paint. No figure stands on the
# front. No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/fantoom.py -- \
#       --out public/models/fantoom.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 5.84 m long, 1.99 wide, 1.63 high, wheelbase 3.57. Here the length times .92 (the places of a car park are 5 m deep):
# 5.29 and 3.30; the width and the height times .95.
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
WS, RW = .31, (-1.55, -1.92)                                # top of the windscreen; the flat part of the rear window
T = {
    'ZB': [(2.50, .235), (2.0, .175), (1.65, .165), (-1.65, .165), (-2.0, .200), (-2.70, .262)],
    'W': [(2.50, .930), (2.0, .938), (1.65, .945), (1.1, .930), (0, .925), (-1.1, .930), (-1.65, .945), (-2.1, .936), (-2.70, .915)],
    'WS': [(2.50, .860), (2.0, .866), (1.65, .868), (1.2, .850), (.78, .800), (0, .790), (-1.375, .794), (-1.70, .838), (-1.92, .852), (-2.3, .848), (-2.70, .815)],
    # an almost level belt that falls away over the boot
    'ZS': [(2.50, .930), (2.0, .980), (1.65, 1.004), (1.2, 1.030), (.78, 1.060), (0, 1.068), (-1.375, 1.066), (-1.70, 1.040), (-1.92, 1.030), (-2.3, 1.000), (-2.70, .945)],
    # the side glass ends in a slope; behind it this edge is the crest of the rear wing
    'XE': [(2.50, .800), (2.0, .802), (1.65, .806), (1.2, .800), (.78, .784), (.58, .735), (.435, .680), (WS, .645), (.19, .628), (0, .620), (-.34, .612), (-.78, .624), (-1.07, .628), (-1.165, .636), (-1.22, .655), (-1.375, .784), (-1.92, .784), (-2.3, .778), (-2.70, .735)],
    'ZE': [(2.50, .965), (2.0, 1.002), (1.65, 1.022), (1.2, 1.046), (.78, 1.072), (.58, 1.200), (.435, 1.345), (WS, 1.428), (.19, 1.460), (0, 1.472), (-.34, 1.482), (-.78, 1.468), (-1.07, 1.450), (-1.165, 1.425), (-1.22, 1.360), (-1.375, 1.080), (-1.92, 1.086), (-2.3, 1.060), (-2.70, 1.005)],
    'XC': [(2.50, .610), (2.37, .560), (2.0, .580), (1.65, .640), (1.2, .682), (.78, .704), (WS, .585), (0, .562), (-.5, .556), (-1.0, .564), (-1.3, .598), (-1.55, .600), (-1.92, .665), (-2.3, .662), (-2.70, .640)],
    'ZC': [(2.50, .992), (2.37, 1.002), (2.0, 1.026), (1.65, 1.044), (1.2, 1.064), (.78, 1.090), (WS, 1.462), (0, 1.505), (-.5, 1.516), (-1.0, 1.502), (-1.3, 1.478), (-1.55, 1.420), (-1.92, 1.124), (-2.3, 1.094), (-2.70, 1.030)],
    'ZT': [(2.50, 1.060), (2.37, 1.080), (2.0, 1.104), (1.65, 1.122), (1.2, 1.142), (.78, 1.156), (WS, 1.505), (.2, 1.533), (0, 1.549), (-.5, 1.559), (-1.0, 1.545), (-1.3, 1.522), (-1.55, 1.456), (-1.92, 1.152), (-2.3, 1.116), (-2.70, 1.066)],
}
T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.50, TAIL=-2.70,                                 # with the bumper in front 5.29 m long
    TRACK=.805, AXLE=1.65, TYRE_R=.400, ARCH_R={'front': .438, 'rear': .438},   # public/tyres.js wheelSpots.Fantoom
    COWL=.78, WS_TOP=WS, DLO_FRONT=.74, DLO_REAR=-1.375, REAR_GLASS=RW, T=T,
    FLANK=((.036, 0), (.008, .20), (0, .52), (.006, .845), (.045, .960)),
    PLAN_NOSE=pchip([(0, .70), (.02, .745), (.06, .800), (.13, .865), (.25, .942), (.42, .985), (.6, 1)]),
    PLAN_TAIL=pchip([(0, .84), (.02, .868), (.06, .905), (.14, .950), (.3, .988), (.5, 1)]),
    BULGE={'nose': .006, 'tail': .014},
    NOSE_AT=pchip([(.22, .05), (.36, .010), (.50, 0), (.96, 0), (1.02, .008), (1.07, .030)]),
    TAIL_AT=pchip([(.28, .07), (.34, .03), (.42, 0), (.62, 0), (.655, .038), (.90, .048), (1.0, .060), (1.05, .10), (1.5, .11)]),
    LEAN_FROM={'nose': 1.95, 'tail': .45})
def material_of(n, s, seg, u):
    """As the kit's, but the bonnet takes the second colour."""
    m = plainly(n, s, seg, u)
    return 'second' if m == 'paint' and seg >= 9 and u > n.COWL else m
plainly, kit.material_of = kit.material_of, material_of
DOOR, REAR_END, SILL = (.825, -.315), -1.150, .322          # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
TEMPLE = [(-.402, .505), (.402, .505), (.408, .985), (.31, 1.018), (.16, 1.038), (-.16, 1.038), (-.31, 1.018), (-.408, .985)]
FACE, STEP = 2.592, .36                                     # how far the temple stands out
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, -1.07, -1.165, -1.22, n.AXLE, -n.AXLE, *RW]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))

def temple(g, y=FACE, bars=16):
    """The bright front: a frame that stands out of the nose under a low gable, dark inside, with upright bars."""
    mid = Vector((0, y - .06, .76)); a, b = ([g.add((x * k, yy, z + e)) for x, z in TEMPLE] for k, yy, e in ((1, y - .16, .018), (1, y, 0)))
    for i in range(8): j = (i + 1) % 8; g.face((a[i], a[j], b[j], b[i]), 'chrome', away=mid)
    X, z0, z1 = .368, .522, .950; v = lambda x, z, d=0: g.add((x, y - d, z))
    g.face((b[0], b[1], v(X, z0), v(-X, z0)), 'chrome', out=(0, 1, 0)); g.face((b[1], b[2], v(X, z1), v(X, z0)), 'chrome', out=(0, 1, 0)); g.face((b[7], b[0], v(-X, z0), v(-X, z1)), 'chrome', out=(0, 1, 0))
    g.face((b[2], b[3], b[4], b[5], b[6], b[7], v(-X, z1), v(X, z1)), 'chrome', out=(0, 1, 0))
    g.face((v(-X, z0, .045), v(X, z0, .045), v(X, z1, .045), v(-X, z1, .045)), 'black', out=(0, 1, 0))
    for p, q, w in (((-X, z1), (X, z1), (0, 0, -1)), ((-X, z0), (-X, z1), (1, 0, 0)), ((X, z0), (X, z1), (-1, 0, 0))): g.face((v(*p), v(*q), v(*q, .045), v(*p, .045)), 'black', out=w)
    for i in range(bars):
        x = (i - (bars - 1) / 2) * 2 * X / (bars + .6)
        for e in (-1, 1): g.face((v(x + e * .0115, z0, .040), v(x, z0, .010), v(x, z1, .010), v(x + e * .0115, z1, .040)), 'rim', out=(e, 1, 0))

def bumper(g):
    """The front bumper stands out like a step under the lamps."""
    P = [(0, 2.632), (.45, 2.624), (.66, 2.600), (.765, 2.550), (.812, 2.460)]
    for m in (1, -1): slab(g, [[(m * x, y - .16, .222), (m * x, y - .050, .232), (m * x, y - .012, .365), (m * x, y, .385), (m * x, y, .510), (m * x, y - .014, .528), (m * x, y - .16, .540)] for x, y in P], 'paint')

def details(s, surf):
    g, n = Geo(), s.n
    temple(g); bumper(g); front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .300, .044)
    kit.mirrors(g, .775, .470, 1.168, .088, .072, ((.760, .560, 1.060), (.840, .520, 1.085)))
    return g

def front(s, surf, g):
    n = s.n
    # oblong lamps in a bright edge, sunk in a dark field, with a lens in the middle; round ones under them
    L = lambda e, b: [('x', .452 - e, .776 - b, .900 + e), ('x', .56, .774 - b, .902 + e), ('x', .67, .772 - b, .902 + e), ('x', .755 + e, .772 - b, .900 + e)]
    band(surf, g, 'black', wrap(surf, 1, 40, L(.022, .030)), .004, 1, True); band(surf, g, 'chrome', wrap(surf, 1, 40, L(0, 0)), .010, 1, True)
    band(surf, g, 'black', wrap(surf, 1, 40, [('x', .470, .794, .884), ('x', .60, .792, .886), ('x', .738, .790, .884)]), .014, 1, True)
    band(surf, g, 'head', wrap(surf, 1, 40, [('x', .480, .802, .876), ('x', .550, .802, .877)]), .018, 1, True); band(surf, g, 'head', wrap(surf, 1, 40, [('x', .655, .800, .877), ('x', .728, .799, .876)]), .018, 1, True)
    for m in (1, -1):
        t = .42; d = (-math.sin(t) * m, -math.cos(t), 0); u = (math.cos(t), -math.sin(t) * m, 0)
        for x, z, w, mat, off in ((.603, .839, .084, 'head', .020), (.600, .640, .152, 'chrome', .008), (.600, .640, .108, 'black', .013), (.600, .640, .082, 'head', .018)):
            y = surf.hit((x * m, 3, z), BACK_ON)[0].y; patch(surf, g, mat, (x * m, y, z), u, (0, 0, 1), w, w, d, off, 2.0, 10, 2, .3)
    # a long low mouth in the bumper, the plate
    q = lambda x, y, z: g.add((x, y, z))
    for m in (1, -1):
        for (x0, y0), (x1, y1) in (((.0, 2.632), (.355, 2.6255)), ((.40, 2.6245), (.655, 2.598))): g.face((q(m * x0, y0 - .036, .250), q(m * x1, y1 - .036, .250), q(m * x1, y1 - .008, .356), q(m * x0, y0 - .008, .356)), 'black', out=(0, 1, 0))
        line(surf, g, [(m * .30, 2.40, 3), (m * .345, 1.75, 3), (m * .43, .98, 3)], DOWN, .012, 'seam', .002, False)
    pane(g, [(0, 2.640, .394), (.250, 2.638, .394), (.250, 2.638, .494), (0, 2.640, .494)], 'white', (0, 1, 0))
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.66, -.5, -.25, 0, .25, .5, .66)], .004)

def flank(s, surf, g):
    n, (F, B), E, a = s.n, DOOR, REAR_END, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F - .060, belt(F) - .008), (F - .012, .945), (F, .70), (F, SILL)]), SIDE); line(surf, g, side([(B, SILL), (B, .70), (B, .940), (B - .008, belt(B) - .008)]), SIDE)
    line(surf, g, side([(E + .020, SILL), (E, .72), (E + .004, .935), (E + .040, belt(E) - .008)]), SIDE)
    # a bright bar low on the doors and behind the rear wheel, small side lamps
    line(surf, g, side([(a - .02, .312), (0, .312), (-a + .02, .312)]), SIDE, .016, 'chrome', .010); line(surf, g, side([(-2.10, .392), (-2.50, .424)]), SIDE, .013, 'chrome', .008)
    line(surf, g, side([(2.34, .418), (2.10, .418)]), SIDE, .008)
    for y, z in ((2.160, .818), (-2.415, .804)):
        band(surf, g, 'chrome', [((3, y + e, z - .020), (3, y + e, z + .020), SIDE) for e in (-.060, .060)], .006, 1, True); band(surf, g, 'amber', [((3, y + e, z - .011), (3, y + e, z + .011), SIDE) for e in (-.050, .050)], .010, 1, True)
    # the two doors open from the middle: their handles meet there
    for y0, y1 in ((-.060, -.296), (-.334, -.560)):
        band(surf, g, 'black', [((3, y, .948), (3, y, .998), SIDE) for y in (y0, y1)], .003, 1, True); band(surf, g, 'chrome', [((3, y, .960), (3, y, .990), SIDE) for y in (y0, y1)], .024, 1, True)
    # the side glass in a broad bright edge, the pillars; the rear pillar behind it is as thick as a door
    kit.window_edge(s, g, stops(n), .028, .008, 'chrome')
    line(surf, g, side([(.560, belt(.56) + .020), (.555, 1.200)]), SIDE, .055, lift=.004)
    line(surf, g, side([(B - .012, belt(B) + .024), (B - .035, 1.458)]), SIDE, .135, lift=.004)
    line(surf, g, side([(-1.065, belt(-1.06) + .024), (-1.005, 1.428)]), SIDE, .075, lift=.004)

def rear(s, surf, g):
    # upright red lamps in bright frames
    F = [('x', .642, .660, .940), ('x', .690, .660, .952), ('x', .762, .660, .940), ('x', .806, .660, .800)]
    band(surf, g, 'chrome', wrap(surf, -1, 40, F), .006, 1, True); band(surf, g, 'tail', wrap(surf, -1, 40, [('x', .664, .688, .910), ('x', .700, .688, .916), ('x', .756, .688, .904), ('x', .782, .688, .800)]), .013, 1, True)
    band(surf, g, 'white', wrap(surf, -1, 40, [('x', .676, .778, .820), ('x', .768, .778, .820)]), .018, 1, True)
    # the boot: gaps, a fold under its edge, the plate in a hollow under a bright bar
    line(surf, g, [(.650, -1.98, 3), (.652, -2.30, 3), (.640, -2.50, 3)], DOWN, .010); line(surf, g, [(.622, -3.7, 1.000), (.614, -3.7, .820), (.604, -3.7, .652)], BACK, .010)
    line(surf, g, [(-.60, -3.7, .992), (0, -3.7, .998), (.60, -3.7, .992)], BACK, .010, 'seam', .002, False)
    band(surf, g, 'chrome', flat(-1, [(-.34, .866, .888), (.34, .866, .888)]), .012); band(surf, g, 'black', flat(-1, [(-.29, .742, .862), (.29, .742, .862)]), .004); band(surf, g, 'white', flat(-1, [(-.255, .750, .850), (.255, .750, .850)]), .010)
    # the bumper: its upper edge, a line low down, two broad bright pipes
    line(surf, g, [(-.80, -3.7, .648), (0, -3.7, .648), (.80, -3.7, .648)], BACK, .012, both=False); line(surf, g, [(-.80, -3.7, .400), (0, -3.7, .400), (.80, -3.7, .400)], BACK, .008, both=False)
    band(surf, g, 'chrome', flat(-1, [(.498, .283, .352), (.670, .283, .352)]), .012, 1, True); band(surf, g, 'black', flat(-1, [(.512, .296, .339), (.656, .296, .339)]), .016, 1, True)
    band(surf, g, 'black', [((x, RW[1] - .010, 0), (x, RW[1] + .026, 0), DOWN) for x in (-.64, -.3, 0, .3, .64)], .004); band(surf, g, 'black', [((x, RW[0] - .020, 0), (x, RW[0] + .006, 0), DOWN) for x in (-.56, -.3, 0, .3, .56)], .004)
    for m in (1, -1): line(surf, g, [(m * .580, RW[0], 3), (m * .652, RW[1], 3)], DOWN, .030, lift=.004, both=False)

def far(surf, lod):
    g, n = Geo(), N; y = FACE if lod == 1 else FACE - .04; f = surf.hit((.6, 3, .70), BACK_ON)[0].y
    # the temple: a bright box with dark fields between the bars, the step of the bumper
    if lod == 1: slab(g, [[(x, y - .16, .505), (x, y, .505), (x, y, .985), (x, y - .16, 1.0)] for x in (-.405, .405)], 'chrome'); g.face([g.add(p) for p in ((-.405, y, .985), (.405, y, .985), (.2, y, 1.038), (-.2, y, 1.038))], 'chrome', out=(0, 1, 0)); g.face([g.add(p) for p in ((-.405, y, .985), (.405, y, .985), (.2, y, 1.038), (-.2, y, 1.038))][::-1], 'chrome', out=(0, 1, .01))
    else: pane(g, [(0, y, .505), (.405, y, .505), (.405, y, .985), (.2, y, 1.035), (0, y, 1.035)], 'chrome', (0, 1, 0))
    k = 6 if lod == 1 else 3
    for i in range(k):
        x0, x1 = (-.37 + (i + e) * .74 / k + o for e, o in ((0, .012), (1, -.012))); g.face([g.add(p) for p in ((x0, y + .010, .53), (x1, y + .010, .53), (x1, y + .010, .945), (x0, y + .010, .945))], 'black', out=(0, 1, 0))
    if lod == 1: slab(g, [[(x, yy - .14, .23), (x, yy, .24), (x, yy, .515), (x, yy - .14, .535)] for x, yy in ((-.81, 2.50), (-.68, 2.61), (.68, 2.61), (.81, 2.50))], 'paint')
    else: slab(g, [[(x, 2.42, .24), (x, 2.61, .24), (x, 2.61, .525)] for x in (-.76, .76)], 'paint')
    if lod == 1: pane(g, [(0, 2.622, .25), (.62, 2.622, .25), (.62, 2.622, .355), (0, 2.622, .355)], 'black', (0, 1, 0))
    if lod == 1: kit.corner(surf, g, 1, [('x', .452, .776, .900), ('x', .640, .774, .900), ('x', .770, .772, .898)], 'head')
    else: pane(g, [(.452, f, .774), (.740, f - .02, .774), (.740, f - .02, .900), (.452, f, .900)], 'head', (.07, 1, 0), surf)
    if lod == 1:
        for m in (1, -1): g.face([g.add((m * (.60 + .070 * c), f + .035 - .02 * c, .640 + .070 * e)) for c, e in ((1, 0), (.5, .9), (-.5, .9), (-1, 0), (-.5, -.9), (.5, -.9))], 'head', out=(m * .4, 1, 0))
    r = surf.hit((.5, -3, .80), BACK)[0].y; q = surf.hit((.3, -3, .5), BACK)[0].y
    if lod == 1: kit.corner(surf, g, -1, [('x', .650, .670, .935), ('x', .800, .670, .890)], 'tail')
    else: pane(g, [(.650, r, .670), (.810, r + .02, .670), (.810, r + .02, .930), (.650, r, .930)], 'tail', (.12, -1, 0), surf)
    a = n.AXLE - n.ARCH_R['front']; lod == 1 and pane(g, [(.940, a, .298), (.940, -a, .298), (.940, -a, .328), (.940, a, .328)], 'chrome', (1, 0, 0))
    if lod == 1:
        pane(g, [(0, r, .750), (.255, r, .750), (.255, r, .850), (0, r, .850)], 'white', (0, -1, 0), surf); pane(g, [(.50, q, .283), (.67, q, .283), (.67, q, .352), (.50, q, .352)], 'chrome', (0, -1, 0), surf)
        us = [.70, .50, WS, 0, -.5, -1.07, -1.19, -1.375]; P = [(s_x, u, z) for u in us for s_x, z in ((T_at('XE', u) + .012, T_at('ZE', u)),)]
        for (x, u, z), (x1, u1, z1) in zip(P, P[1:]): pane(g, [(x, u, z), (x1, u1, z1), (x1 + .008, u1, z1 - .034), (x + .008, u, z - .034)], 'chrome', (1, 0, .3))
        pane(g, [(.812, .70, 1.052), (.812, -1.375, 1.052), (.804, -1.375, 1.088), (.804, .70, 1.088)], 'chrome', (1, 0, .3))
    kit.floor(g, .84, n.NOSE - .2, n.TAIL + .2, .19); return g
def T_at(k, u): return pchip(sorted(T[k]))(u)

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .004, 'tail': .006}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, -1.19, *RW]
    l1 = plain(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .13), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    slim = Shape(kit.Numbers(**{**vars(n), 'T': {**T, 'W': [(u, w - .018) for u, w in T['W']]}, 'PLAN_NOSE': pchip([(0, .87), (.5, 1), (.6, 1)]), 'PLAN_TAIL': pchip([(0, .90), (.5, 1), (.6, 1)])})); o = to_object(kit.loft(q, slim, 5, pick=[0, 2, 7, 8, 9, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .286, None, (.034, .042), .33, 9, .095)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N, '2a1015')

if __name__ == '__main__': main()
