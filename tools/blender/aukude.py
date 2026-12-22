# B1884: the long low estate ('Aukude', the made-up "Aukude A6"), made in Blender from code, in the shape of the best-known
# sporting estates of about 2005-2018: a long nose ahead of the wheels, a sharp shoulder line from lamp to lamp, a roof that
# sinks towards a strongly raked rear window, bright roof rails, slim lamps with a row of small day lamps along their foot,
# one tall dark opening in the nose with level bars (upright sides, the foot cut off slantwise: an outline of its own).
# No maker's name, badge, rings or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/aukude.py -- \
#       --out public/models/aukude.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real ones: 4.93 m long, 1.86 wide, 1.46 high, wheelbase 2.84-2.91. Here 4.73, 1.84, 1.42 and 2.84: it has to stand in the
# places of the car parks. The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, shrink, to_object, from_object, remove
from saloon import plain, side, lamp

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.28, TAIL=-2.35,                                  # with the BULGE of both ends 4.73 m long
    TRACK=.795, AXLE=1.42, TYRE_R=.335, ARCH_R={'front': .374, 'rear': .374},   # public/tyres.js wheelSpots.Aukude
    COWL=.80, WS_TOP=0, DLO_FRONT=.80, DLO_REAR=-1.86,
    T={
        'ZB': [(2.28, .200), (1.95, .165), (1.42, .155), (0, .155), (-1.42, .170), (-2.35, .26)],
        'W': [(2.28, .885), (1.9, .905), (1.42, .918), (1.0, .910), (.5, .904), (-.5, .904), (-1.0, .910), (-1.42, .920), (-1.8, .914), (-2.35, .885)],
        'WS': [(2.28, .800), (1.9, .832), (1.42, .846), (.80, .832), (0, .816), (-1.0, .820), (-1.42, .830), (-1.8, .818), (-2.35, .784)],
        'ZS': [(2.28, .715), (2.1, .765), (1.9, .800), (1.42, .856), (1.0, .886), (.80, .898), (.3, .910), (0, .918), (-.5, .930), (-1.4, .950), (-2.0, .960), (-2.35, .960)],
        # the crest of the wing, the top of the side glass: it sinks and draws in towards the tail
        'XE': [(2.28, .750), (1.9, .785), (1.42, .795), (1.0, .802), (.80, .816), (0, .660), (-.35, .640), (-.8, .634), (-1.5, .622), (-2.0, .598), (-2.35, .575)],
        'ZE': [(2.28, .760), (2.1, .808), (1.9, .844), (1.42, .896), (1.0, .912), (.80, .918), (0, 1.274), (-.15, 1.298), (-.4, 1.312), (-.9, 1.304), (-1.5, 1.268), (-2.0, 1.222), (-2.35, 1.185)],
        'XC': [(2.28, .600), (1.9, .650), (1.42, .675), (1.0, .702), (.80, .738), (0, .608), (-.35, .590), (-.8, .584), (-1.5, .572), (-2.0, .550), (-2.35, .528)],
        'ZC': [(2.28, .796), (2.1, .846), (1.9, .880), (1.42, .926), (1.0, .944), (.80, .948), (0, 1.344), (-.15, 1.367), (-.4, 1.380), (-.9, 1.374), (-1.5, 1.340), (-2.0, 1.292), (-2.35, 1.252)],
        'ZT': [(2.28, .812), (2.1, .864), (1.9, .900), (1.42, .950), (1.0, .970), (.80, .976), (0, 1.378), (-.15, 1.403), (-.4, 1.418), (-.9, 1.412), (-1.5, 1.376), (-2.0, 1.326), (-2.35, 1.285)],
    },
    FLANK=((.036, 0), (.012, .22), (.022, .50), (.030, .74), (0, .83)),       # a hollow flank under the sharp shoulder line
    PLAN_NOSE=pchip([(0, .79), (.02, .845), (.06, .895), (.13, .935), (.25, .966), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .875), (.02, .915), (.06, .950), (.14, .976), (.3, .995), (.5, 1)]),
    BULGE={'nose': .075, 'tail': .035},
    NOSE_AT=pchip([(.18, .070), (.27, .018), (.38, 0), (.58, 0), (.68, .012), (.75, .040), (.82, .090)]),
    TAIL_AT=pchip([(.22, .10), (.32, .025), (.42, 0), (.60, 0), (.64, .016), (.72, .040), (.90, .050), (.955, .070), (1.0, .110), (1.19, .330), (1.29, .440)]),
    LEAN_FROM={'nose': 1.55, 'tail': .85})
DOOR, REAR_END = (.64, -.46), -1.30                         # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.34, 1.58, 1, 40), (.36, -1.45, -1, 50)
HEADLAMP = [(3, .652, .716), (15, .640, .738), (30, .636, .762), (45, .650, .786), (59, .688, .808), (71, .752, .824)]
TAILLAMP = [(18, .752, .888), (32, .744, .898), (46, .746, .900), (60, .768, .898), (74, .820, .890)]
ON_LID = [(.360, .806, .868), (.470, .782, .880), (.655, .756, .887)]
STEP = .25
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))
def at(cols, a):
    """Low and high edge of a lamp's columns at an angle between them."""
    for (p, l0, h0), (q, l1, h1) in zip(cols, cols[1:]):
        if p <= a <= q: t = (a - p) / (q - p); return l0 + (l1 - l0) * t, h0 + (h1 - h0) * t

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); rails(surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .280, .034)
    kit.mirrors(g, .862, .56, .955, .058, .060, ((.815, .62, .890), (.925, .59, .900)))
    kit.spoiler(s, g, .12, .020, .46); kit.aerial(surf, g, -1.35)
    return g

def front(s, surf, g):
    n = s.n
    # slim lamps: dark glass, two square lenses, the row of day lamps along the foot, the indicator at the outer end
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .008)), .006, 1, True)
    for a, b in ((8, 24), (30, 46)):
        band(surf, g, 'head', around(surf, LAMP, [(d, at(HEADLAMP, d)[0] + .034, at(HEADLAMP, d)[1] - .014) for d in (a, b)]), .012, 1, True)
    for a in (9, 17, 25, 33, 41, 49, 57):
        band(surf, g, 'head', around(surf, LAMP, [(d, at(HEADLAMP, d)[0] + .010, at(HEADLAMP, d)[0] + .026) for d in (a, a + 5)]), .013, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(54, .712, .790), (65, .744, .808)]), .010, 1, True)
    # the tall opening: a bright frame, dark, level bars, the plate across it
    F = [(0, .318, .786), (.205, .318, .786), (.330, .530, .780)]
    band(surf, g, 'chrome', flat(1, mirrored(F)), .008)
    band(surf, g, 'black', flat(1, mirrored([(0, .332, .772), (.196, .332, .772), (.316, .536, .767)])), .014)
    for z in (.372, .420, .560, .608, .656, .704, .742):
        x = .196 + (.120 * min(1, (z - .332) / .204)) - .012
        band(surf, g, 'chrome' if z > .55 else 'hub', flat(1, [(-x, z, z + .009), (x, z, z + .009)]), .018)
    band(surf, g, 'white', flat(1, mirrored([(0, .444, .545), (.250, .444, .545)])), .022)
    # an intake with a bar at each corner of the bumper, the dark foot
    I = [(20, .300, .420), (32, .286, .470), (46, .292, .486), (60, .340, .470)]
    band(surf, g, 'black', around(surf, LAMP, I), .005, 1, True)
    for z in (.340, .392): band(surf, g, 'hub', around(surf, LAMP, [(24, z, z + .012), (56, z + .004, z + .016)]), .010, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .225, .285), (.45, .225, .285), (.60, .240, .280)])), .006)
    # the bonnet: gaps from the lamps to the pillars, creases that run out of the opening's corners; the cowl
    line(surf, g, [(.44, 2.225, 3), (.57, 2.08, 3), (.690, 1.75, 3), (.735, 1.30, 3), (.768, .88, 3)], DOWN)
    line(surf, g, [(.30, 2.17, 3), (.40, 1.75, 3), (.52, 1.02, 3)], DOWN, .010, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .070), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .006), (F, .55), (F - .02, .36), (F - .09, .262), (B + .05, .262), (B, .33), (B, .62), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, .264), (-.90, .264), (-1.00, .37), (-1.055, .53), (-1.135, .665), (-1.23, .745), (E, .84), (E - .01, belt(E) - .006)]), SIDE)
    line(surf, g, side([(1.03, .235), (-1.03, .238)]), SIDE, .026)
    for y in (B + .14, E + .16):
        band(surf, g, 'chrome', [((3, y + e, .776 - h), (3, y + e, .776 + h), SIDE) for e, h in ((-.095, .009), (.095, .009))], .020, 1, True)
    # a bright line round the side glass; the pillars
    kit.window_edge(s, g, stops(n), .016, .006, 'chrome')
    line(surf, g, side([(F - .03, .895), (F - .03, .985)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, belt(B) + .004), (B - .03, 1.13), (B - .03, 1.296)]), SIDE, .09, lift=.004)
    line(surf, g, side([(E, belt(E) + .004), (E + .02, 1.10), (E + .05, 1.268)]), SIDE, .075, lift=.004)
    line(surf, g, side([(-1.72, .70), (-1.73, .69), (-1.86, .69), (-1.87, .70), (-1.87, .81), (-1.86, .82), (-1.73, .82), (-1.72, .81), (-1.72, .71)]), SIDE, .008, both=False)

def rear(s, surf, g):
    n = s.n
    edge = [(d + (-1.5 if i == 0 else 1.5 if i == 4 else 0), lo - .010, hi + .010) for i, (d, lo, hi) in enumerate(TAILLAMP)]
    band(surf, g, 'black', around(surf, REARLAMP, edge), .003, 1, True); band(surf, g, 'black', flat(-1, [(x - (.010 if i == 0 else 0), lo - .010, hi + .010) for i, (x, lo, hi) in enumerate(ON_LID)]), .003, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .008, 1, True); band(surf, g, 'tail', flat(-1, ON_LID), .008, 1, True)
    band(surf, g, 'white', flat(-1, [(.420, .812, .846), (.620, .798, .842)]), .013, 1, True)
    band(surf, g, 'amber', around(surf, REARLAMP, [(22, .796, .834), (46, .796, .836)]), .013, 1, True)
    # the gate's gap, a bright bar between the lamps, the plate, the wiper
    line(surf, g, [(.585, -3.7, .960), (.668, -3.7, .885), (.668, -3.7, .655), (.62, -3.7, .600), (0, -3.7, .600)], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, .652, .786), (.275, .652, .786), (.300, .664, .776)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .664, .768), (.255, .664, .768)])), .009)
    band(surf, g, 'chrome', flat(-1, [(-.33, .800, .818), (.33, .800, .818)]), .012)
    line(surf, g, [(0, -3.7, 1.000), (.18, -3.7, 1.010), (.38, -3.7, 1.040)], BACK, .018, lift=.012, both=False)
    # the bumper: reflectors, the dark foot with an outlet at each side
    band(surf, g, 'tail', flat(-1, [(.50, .452, .474), (.72, .452, .472)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .262, .392), (.60, .262, .392), (.72, .290, .360)])), .004)
    band(surf, g, 'chrome', flat(-1, [(.42, .285, .352), (.58, .285, .352)]), .012, 1, True); band(surf, g, 'tyre', flat(-1, [(.434, .297, .340), (.566, .297, .340)]), .016, 1, True)

RAILS = ((-.02, 0), (-.10, .030), (-.6, .038), (-1.2, .036), (-1.62, .028), (-1.74, 0))
def rails(surf, g):
    for m in (1, -1):
        rows = []
        for y, h in RAILS:
            x = m * (.562 + .02 * max(0, y + .6)); z = surf.hit((x, y, 3), DOWN)[0].z + h
            rows.append([(x - .017, y, z - .008), (x + .017, y, z - .008), (x + .013, y, z + .018), (x - .013, y, z + .018)])
        kit.slab(g, rows, 'chrome')

def far(surf, lod):
    g, n = Geo(), N
    lamp(surf, g, 'head', LAMP, [(5, .655, .716), (30, .640, .758), (46, .654, .784), (70, .752, .820)])
    y = n.TAIL + .016
    for m in (1, -1):                                       # flat panes round the corner
        for (a, b, p, q), (c, d, r, t) in (((.40, y, .800, .872), (.80, y, .746, .895)), ((.80, y, .746, .895), (.924, y + .27, .800, .895))):
            g.face([g.add(v) for v in ((a * m, b, p), (c * m, d, r), (c * m, d, t), (a * m, b, q))], 'tail', out=((c - a) * m * (d != b), -1, 0))
    if lod == 1:
        band(surf, g, 'black', flat(1, mirrored([(0, .325, .780), (.20, .325, .780), (.322, .536, .772)])), .014)
        band(surf, g, 'white', flat(-1, [(-.255, .664, .768), (.255, .664, .768)]), .010)
        for m in (1, -1):
            x, z = m * .562, n.T['ZC'][7][1] - .02
            g.face([g.add(v) for v in ((x, RAILS[1][0], z), (x, RAILS[4][0], z - .034), (x, RAILS[4][0], z + .022), (x, RAILS[1][0], z + .058))], 'chrome', out=(m, 0, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .01}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 1.1, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .240, (.20, .30), (.020, .017), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
