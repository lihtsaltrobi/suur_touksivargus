# B1883: the crossover ('Crossover', the made-up "Põrsas Tšilli"), made in Blender from code, in the shape of the compact
# sporting crossover of about 2014-2023 by the maker whose rear-engined coupe coupe.py follows: the same face with
# round-oval lamps up on the wings, a low broad bonnet that wraps over them, large mouths at the corners and no grille
# above the bumper, a roof that falls towards a strongly raked rear window, broad rear shoulders, one red band across
# the whole back, dark sills and arches, large wheels. No maker's name, badge, crest or lettering anywhere. (B1819 had
# made a common family crossover of it.)
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/crossover.py -- \
#       --out public/models/crossover.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# The real one: 4.68-4.70 m long, 1.92 wide, 1.60-1.62 high, wheelbase 2.81, overhangs about .88 in front and 1.00 behind,
# wheels .73 across. Here 4.60, 1.89, 1.60, 2.76, .90, .94 and .74, inside the collision size (thing-rules.js) of 4.66 m.
#
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, patch, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
# (u, value), the front first; x are half widths, as in saloon.py
N = kit.Numbers(
    NOSE=2.225, TAIL=-2.270,                                # with the BULGE of both ends 4.60 m long
    TRACK=.825, AXLE=1.38, TYRE_R=.37, ARCH_R={'front': .412, 'rear': .412},   # public/tyres.js wheelSpots.Crossover
    COWL=.86, WS_TOP=.08, DLO_FRONT=.86, DLO_REAR=-1.73,
    T={
        'ZB': [(2.225, .32), (1.95, .275), (1.38, .245), (0, .245), (-1.38, .260), (-2.27, .37)],
        'W': [(2.225, .895), (1.9, .920), (1.38, .936), (1.0, .920), (.5, .906), (-.4, .906), (-.8, .920), (-1.38, .943), (-1.8, .934), (-2.27, .895)],
        # the shoulder stands out over the rear wheels, the glass draws in above it
        'WS': [(2.225, .815), (1.9, .838), (1.38, .848), (.86, .838), (0, .824), (-.7, .822), (-1.3, .836), (-1.75, .822), (-2.27, .770)],
        'ZS': [(2.225, .770), (2.06, .826), (1.9, .866), (1.38, .935), (.86, .988), (.3, 1.008), (0, 1.018), (-.5, 1.038), (-1.2, 1.070), (-1.7, 1.090), (-2.27, 1.090)],
        # the crest of the wing; the top of the side glass (pillar() cuts it down to a narrow end behind)
        'XE': [(2.225, .720), (1.9, .745), (1.38, .765), (1.0, .795), (.86, .822), (.08, .672), (-.3, .650), (-.7, .642), (-1.3, .636), (-1.8, .622), (-2.27, .590)],
        'ZE': [(2.225, .900), (2.06, .940), (1.9, .966), (1.38, 1.014), (1.0, 1.024), (.86, 1.028), (.08, 1.455), (-.1, 1.488), (-.35, 1.502), (-.85, 1.490), (-1.3, 1.462), (-1.7, 1.430), (-2.27, 1.385)],
        # the bonnet, a little lower than the wings; the windscreen, the roof, the rear window's sides
        'XC': [(2.225, .520), (1.9, .570), (1.38, .620), (1.0, .690), (.86, .745), (.08, .612), (-.3, .592), (-.8, .584), (-1.4, .575), (-1.9, .560), (-2.27, .535)],
        'ZC': [(2.225, .848), (2.06, .892), (1.9, .922), (1.38, .992), (1.0, 1.032), (.86, 1.044), (.08, 1.520), (-.15, 1.552), (-.42, 1.562), (-.9, 1.548), (-1.3, 1.522), (-1.7, 1.482), (-2.27, 1.425)],
        'ZT': [(2.225, .860), (2.06, .905), (1.9, .938), (1.38, 1.012), (1.0, 1.058), (.86, 1.070), (.08, 1.556), (-.15, 1.590), (-.42, 1.602), (-.9, 1.590), (-1.3, 1.562), (-1.7, 1.520), (-2.27, 1.460)],
    },
    FLANK=((.030, 0), (.010, .24), (.020, .50), (.004, .74), (.012, .88)),
    PLAN_NOSE=pchip([(0, .80), (.02, .85), (.06, .895), (.13, .935), (.25, .967), (.45, .990), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .87), (.02, .905), (.06, .94), (.14, .970), (.3, .993), (.5, 1)]),
    BULGE={'nose': .075, 'tail': .040},
    NOSE_AT=pchip([(.28, .080), (.40, .020), (.50, 0), (.66, 0), (.76, .020), (.83, .055), (.90, .110), (.96, .180)]),
    TAIL_AT=pchip([(.34, .08), (.44, .020), (.54, 0), (.68, 0), (.77, .010), (.92, .040), (1.02, .050), (1.09, .080), (1.16, .150), (1.40, .430), (1.47, .500)]),
    LEAN_FROM={'nose': 1.6, 'tail': 1.15})
DOOR, REAR_END, SILL = (.72, -.40), -1.20, .39              # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.32, 1.50, 1, 42), (.38, -1.44, -1, 50)
EYE = dict(x=.690, z=.830, w=.300, h=.200, tilt=36, turn=18)
BAR = (.940, 1.000)                                         # the red band, low and high edge
STEP = .24
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))   # where the full body has its corners

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'black', .345, .046)
    kit.mirrors(g, .862, .62, 1.062, .066, .074, ((.805, .70, .985), (.925, .67, .995)))
    kit.spoiler(s, g, .15, .012, .50); kit.aerial(surf, g, -1.15)
    return g

def front(s, surf, g):
    n = s.n
    kit.eye(surf, g, ring='black', out=.008, **EYE)
    # a broad mouth in the middle with the plate in it, and one at each corner with bars and a slim light over it
    band(surf, g, 'black', flat(1, mirrored([(0, .420, .655), (.40, .420, .655), (.470, .420, .610)])), .005)
    band(surf, g, 'black', around(surf, LAMP, [(24, .420, .600), (31, .420, .668), (50, .425, .674), (63, .455, .644)]), .005, 1, True)
    for z in (.468, .520, .572, .624): band(surf, g, 'hub', flat(1, [(-.41, z, z + .014), (.41, z, z + .014)]), .010)
    for z in (.476, .530, .584): band(surf, g, 'hub', around(surf, LAMP, [(31, z, z + .013), (58, z, z + .013)]), .010, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(31, .624, .646), (54, .630, .654)]), .012, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(56, .626, .650), (66, .632, .654)]), .012, 1, True)
    band(surf, g, 'white', flat(1, mirrored([(0, .505, .610), (.255, .505, .610)])), .014)
    band(surf, g, 'black', flat(1, mirrored([(0, .310, .385), (.40, .310, .385), (.62, .325, .385)])), .006)
    band(surf, g, 'chrome', flat(1, [(-.36, .352, .376), (.36, .352, .376)]), .012)
    # the bonnet wraps over the wings: its gap runs from the lamp back along the flank to the foot of the pillar, and across the nose
    line(surf, g, side([(1.98, .832), (1.80, .868), (1.38, .910), (1.0, .944), (.80, .964)]), SIDE, .010)
    line(surf, g, flat_line([(0, .752), (.38, .752), (.535, .768)]), (0, -1, 0), .010)
    line(surf, g, [(.40, n.NOSE - .16, 3), (.47, n.NOSE - .45, 3), (.56, n.COWL + .16, 3)], DOWN, .012)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .070), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.72, -.5, -.25, 0, .25, .5, .72)], .004)

def flat_line(pts): return [(x, 3.7, z) for x, z in pts]

def flank(s, surf, g):
    n, (F, B), E, a = s.n, DOOR, REAR_END, s.n.AXLE - s.n.ARCH_R['front']
    belt = lambda y: s.c['ZS'](y); shut = n.TYRE_R + n.ARCH_R['rear']
    line(surf, g, side([(F, belt(F) - .01), (F, .66), (F - .02, .46), (F - .08, SILL), (B + .05, SILL), (B, SILL + .06), (B, .80), (B, belt(B))]), SIDE)
    line(surf, g, side([(B - .01, SILL), (-a + .10, SILL), (-a - .005, SILL + .09), (-a - .06, shut - .17), (-a - .14, shut - .03), (E + .03, shut + .05), (E, shut + .13), (E, belt(E))]), SIDE)
    # the dark sill, a broad dark blade along the foot of the doors
    line(surf, g, side([(a + .02, .300), (0, .300), (-a - .02, .305)]), SIDE, .120, lift=.010)
    band(surf, g, 'black', [((3, a - .06, .440), (3, a - .06, .530), SIDE), ((3, 0, .440), (3, 0, .515), SIDE), ((3, -a + .10, .440), (3, -a + .16, .500), SIDE)], .014, 1, True)
    for y, z in ((B + .15, .905), (E + .20, .945)):
        band(surf, g, 'black', [((3, y + e, z - h), (3, y + e, z + h), SIDE) for e, h in ((-.095, .010), (-.075, .020), (.075, .020), (.095, .010))], .010, 1, True)
    # on the glass: its dark edge, the corner behind the mirror, the B pillar, the end of the rear door's window
    kit.window_edge(s, g, [u for u in stops(n) if u > TIP[0][0]]); kit.window_edge(s, g, stops(n), top=False)
    line(surf, g, side([(F - .03, belt(F) - .01), (F - .03, belt(F) + .085)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, belt(B) - .01), (B - .035, 1.25), (B - .045, 1.500)]), SIDE, .09, lift=.004)
    line(surf, g, side([(E - .05, belt(E) - .01), (E + .02, 1.25), (E + .06, 1.440)]), SIDE, .06, lift=.004)
    pillar(s, surf, g)

TIP = ((-1.12, 1.480), (-1.28, 1.432), (-1.45, 1.345), (-1.58, 1.245), (-1.66, 1.145), (-1.70, 1.075))
def pillar(s, surf, g):
    """The broad pillar behind the side glass: paint over its upper rear corner, along a falling curve with a dark edge."""
    band(surf, g, 'paint', [((3, y, z), (3, y, max(s.c['ZE'](y) + .006, z + .004)), SIDE) for y, z in TIP], .009, 1, True)
    line(surf, g, side(TIP), SIDE, .016, lift=.011)

def rear(s, surf, g):
    lo, hi = BAR
    # one red band from wheel arch to wheel arch, higher at its ends, in a dark edge
    cols = [(9, lo, hi), (32, lo - .008, hi + .004), (46, lo - .014, hi + .010), (60, lo - .006, hi + .014), (72, lo + .022, hi + .014)]
    band(surf, g, 'black', around(surf, REARLAMP, [(d + (1.5 if i == 4 else 0), a - .012, b + .012) for i, (d, a, b) in enumerate(cols)]), .003, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, lo - .012, hi + .012), (.55, lo - .012, hi + .012)])), .003)
    band(surf, g, 'tail', around(surf, REARLAMP, cols), .011, 1, True); band(surf, g, 'tail', flat(-1, mirrored([(0, lo + .012, hi - .010), (.55, lo, hi)])), .010)
    band(surf, g, 'white', around(surf, REARLAMP, [(33, lo - .002, lo + .016), (46, lo - .006, lo + .014)]), .015, 1, True)
    # the tailgate's gap, the wiper
    line(surf, g, [(.585, -3.7, 1.12), (.640, -3.7, .92), (.615, -3.7, .778), (.56, -3.7, .744), (0, -3.7, .740)], BACK)
    line(surf, g, [(0, -3.7, 1.125), (.17, -3.7, 1.140), (.38, -3.7, 1.185)], BACK, .018, lift=.012, both=False)
    # the foot: the plate low between two creases, dark foot with reflectors, two pairs of tailpipes
    band(surf, g, 'white', flat(-1, mirrored([(0, .600, .705), (.255, .600, .705)])), .012); band(surf, g, 'black', flat(-1, [(-.27, .709, .726), (.27, .709, .726)]), .030)     # its lamp and frame: a step that keeps the stickers off it
    band(surf, g, 'black', flat(-1, [(.257, .598, .709), (.270, .598, .709)]), .030, 1, True)
    band(surf, g, 'black', around(surf, REARLAMP, [(22, .390, .540), (36, .390, .540), (54, .400, .540)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .375, .540), (.55, .380, .540), (.76, .390, .540)])), .006)
    band(surf, g, 'tail', around(surf, REARLAMP, [(24, .560, .584), (44, .560, .584)]), .008, 1, True)
    for x in (.455, .575):
        for m in (1, -1):
            patch(surf, g, 'chrome', (m * x, -3, .440), (1, 0, 0), (0, 0, 1), .108, .088, BACK, .034, 2.4, 8, 2); patch(surf, g, 'tyre', (m * x, -3, .440), (1, 0, 0), (0, 0, 1), .080, .062, BACK, .038, 2.4, 6, 2)
    band(surf, g, 'chrome', flat(-1, [(-.34, .385, .425), (.34, .385, .425)]), .013)

def far(surf, lod):
    g, n = Geo(), N; X, UP = (1, 0, 0), (0, 0, 1)
    kit.eye(surf, g, far=True, **EYE)
    kit.tail_band(g, ((.775, n.TAIL + .026), (.852, n.TAIL + .128), (.930, n.TAIL + .550)), BAR[0] - .006, BAR[1] + .006)
    if lod == 1:
        patch(surf, g, 'black', (0, 3, .520), X, UP, .74, .17, (0, -1, 0), .010, None, 2, 1)
        for m in (1, -1): patch(surf, g, 'black', (m * .585, 3, .545), X, UP, .25, .22, (0, -1, 0), .012, None, 2, 1)
    def pane(q, out): g.face([g.add(v) for v in q], 'black', out=out)
    a = n.AXLE - n.ARCH_R['front']
    for m in (1, -1): x = m * .945; pane(((x, a, .25), (x, -a, .25), (x, -a, .40), (x, a, .40)), (m, 0, 0))
    y = n.TAIL - .014; pane(((-.74, y, .39), (.74, y, .39), (.74, y, .54), (-.74, y, .54)), (0, -1, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .26); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    s.dlo_rear = -1.55       # no pillar over the glass there
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .01}, 'DLO_REAR': s.dlo_rear}); keys = [n.COWL, n.WS_TOP, s.dlo_rear]
    l1 = plain(kit.cut(kit.loft(q, s, 1.1, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .268, (.10, .22), (.022, .017), .322)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1883', build(), [''], N)

if __name__ == '__main__': main()
