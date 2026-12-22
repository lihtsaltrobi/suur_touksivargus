# B1884: the great limousine ('Fantoom', the made-up "Rullis-Roiss Fantoom"), made in Blender from code, in the shape of the
# best-known English one from 2017 on: huge and upright, a long level bonnet, a tall flat front whose opening of upright slats
# stands out from the body, slim square lamps, big wheels, a very thick rear pillar, a boot that falls away. Two colours: the bonnet,
# the windscreen's frame and the roof are light (the part `second`, its shade by the paint in sport-model.js), the rest is the paint.
# The opening has an outline of our own (eight corners, no gable), no figure stands on it. No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/fantoom.py -- \
#       --out public/models/fantoom.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 5.76 m long, 2.02 wide, 1.65 high, wheelbase 3.55. Here 5.20 (the places of a car park are 5 m deep), 1.95, 1.65 and 3.30.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, around, flat, mirrored, shrink, to_object, from_object, remove
from saloon import plain, side, lamp

# ----------------------------------------------------------------------------------------------------------- numbers
WS, RW = .24, (-1.16, -1.62)                                # top of the windscreen; the flat part of the rear window
T = {
    'ZB': [(2.48, .270), (2.2, .220), (1.65, .205), (0, .205), (-1.65, .220), (-2.57, .32)],
    'W': [(2.48, .920), (2.1, .945), (1.65, .958), (1.1, .950), (0, .946), (-1.1, .950), (-1.65, .958), (-2.1, .945), (-2.57, .900)],
    'WS': [(2.48, .850), (2.1, .880), (1.65, .894), (.98, .882), (0, .872), (-1.1, .876), (-1.65, .886), (-2.1, .866), (-2.57, .800)],
    # an almost level belt that falls away over the boot
    'ZS': [(2.48, .955), (2.1, .990), (1.65, 1.012), (.98, 1.034), (0, 1.052), (-.8, 1.062), (-1.3, 1.058), (-1.65, 1.040), (-2.1, .985), (-2.57, .900)],
    'XE': [(2.48, .790), (2.1, .830), (1.65, .848), (.98, .858), (WS, .706), (-.2, .688), (-.8, .684), (-1.16, .690), (-1.45, .768), (-1.75, .826), (-2.1, .806), (-2.57, .735)],
    'ZE': [(2.48, .995), (2.1, 1.032), (1.65, 1.056), (.98, 1.078), (WS, 1.488), (0, 1.520), (-.35, 1.532), (-.8, 1.518), (-1.16, 1.462), (-1.45, 1.268), (-1.75, 1.082), (-2.1, 1.016), (-2.57, .928)],
    'XC': [(2.48, .610), (2.1, .670), (1.65, .705), (.98, .780), (WS, .650), (-.2, .630), (-.8, .622), (-1.16, .610), (-1.62, .700), (-2.1, .690), (-2.57, .620)],
    'ZC': [(2.48, 1.035), (2.1, 1.078), (1.65, 1.100), (.98, 1.120), (WS, 1.572), (0, 1.604), (-.35, 1.616), (-.8, 1.600), (-1.16, 1.540), (-1.62, 1.112), (-2.1, 1.046), (-2.57, .955)],
    'ZT': [(2.48, 1.050), (2.1, 1.096), (1.65, 1.120), (.98, 1.142), (WS, 1.602), (0, 1.636), (-.35, 1.650), (-.8, 1.634), (-1.16, 1.574), (-1.62, 1.136), (-2.1, 1.064), (-2.57, .970)],
}
T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.48, TAIL=-2.57,                                  # with the opening in front and the BULGE behind 5.20 m long
    TRACK=.860, AXLE=1.65, TYRE_R=.390, ARCH_R={'front': .428, 'rear': .428},   # public/tyres.js wheelSpots.Fantoom
    COWL=.98, WS_TOP=WS, DLO_FRONT=.98, DLO_REAR=-1.10, REAR_GLASS=RW, T=T,
    FLANK=((.034, 0), (.012, .20), (.006, .46), (0, .70), (.004, .88)),
    PLAN_NOSE=pchip([(0, .90), (.02, .930), (.06, .955), (.13, .975), (.25, .990), (.45, 1)]),
    PLAN_TAIL=pchip([(0, .900), (.02, .930), (.06, .958), (.14, .980), (.3, .996), (.5, 1)]),
    BULGE={'nose': .020, 'tail': .035},
    NOSE_AT=pchip([(.26, .050), (.36, .010), (.46, 0), (.96, 0), (1.01, .012), (1.06, .045)]),
    TAIL_AT=pchip([(.30, .10), (.42, .020), (.52, 0), (.72, 0), (.84, .030), (.93, .080), (1.5, .10)]),
    LEAN_FROM={'nose': 1.95, 'tail': .50})
def material_of(n, s, seg, u):
    """As the kit's, but the bonnet, the frame of the windscreen and the roof take the second colour."""
    m = plainly(n, s, seg, u)
    return 'second' if m == 'paint' and seg >= 8 and u > RW[0] else m
plainly, kit.material_of = kit.material_of, material_of
DOOR, REAR_END, SILL = (.80, -.24), -1.17, .335             # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.42, 1.86, 1, 38), (.40, -1.92, -1, 46)
HEADLAMP = [(6, .770, .880), (24, .770, .886), (44, .772, .890), (60, .778, .890)]
GRILLE = [(-.355, .500), (-.285, .420), (.285, .420), (.355, .500), (.355, .930), (.285, 1.010), (-.285, 1.010), (-.355, .930)]     # its eight corners
STEP = .27
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *RW]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))

def opening(g, y, seg=True):
    """The tall opening: a bright box that stands out from the nose, dark inside, with upright slats."""
    mid = Vector((0, y, .715)); ring = lambda k, yy: [g.add((x * k, yy, .715 + (z - .715) * (1 - (1 - k) * 1.2))) for x, z in GRILLE]
    a, b, c, d = ring(1, y - .10), ring(1, y), ring(.90, y), ring(.90, y - .035)
    for i in range(8):
        j = (i + 1) % 8
        g.face((a[i], a[j], b[j], b[i]), 'chrome', away=mid); g.face((b[i], b[j], c[j], c[i]), 'chrome', out=(0, 1, 0))
        q = [Vector(g.verts[k]) for k in (c[i], c[j])]; m = (q[0] + q[1]) / 2; g.face((c[i], c[j], d[j], d[i]), 'chrome', out=tuple(mid - m))
    g.face(d, 'black', out=(0, 1, 0))
    for i in range(-5, 6):
        x = i * .0545; h = .245 if abs(i) < 5 else .215
        v = lambda x, y, z: g.add((x, y, z)); q = [(x - .011, y - .034), (x, y - .006), (x + .011, y - .034)]
        for (x0, y0), (x1, y1), way in ((q[0], q[1], -1), (q[1], q[2], 1)): g.face((v(x0, y0, .715 - h), v(x1, y1, .715 - h), v(x1, y1, .715 + h), v(x0, y0, .715 + h)), 'rim', out=(way, 1, 0))

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); opening(g, 2.578)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .310, .034)
    kit.mirrors(g, .905, .74, 1.110, .064, .072, ((.845, .82, 1.040), (.965, .79, 1.050)))
    return g

def front(s, surf, g):
    n = s.n
    # slim square lamps in a bright edge: dark glass, two lenses, a line of light round them
    edge = [(d + (-2 if i == 0 else 2 if i == 3 else 0), lo - .014, hi + .014) for i, (d, lo, hi) in enumerate(HEADLAMP)]
    band(surf, g, 'chrome', around(surf, LAMP, edge), .003, 1, True); band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .008, 1, True)
    for a, b in ((12, 26), (31, 46)): band(surf, g, 'head', around(surf, LAMP, [(a, .802, .858), (b, .802, .858)]), .014, 1, True)
    for lo, hi in ((.776, .788), (.870, .882)): band(surf, g, 'head', around(surf, LAMP, [(8, lo, hi), (30, lo, hi), (57, lo + .002, hi + .002)]), .013, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(50, .802, .856), (58, .804, .856)]), .014, 1, True)
    # the bumper: a bright line across, a broad low mouth with cut corners, small round-cornered lamps at its ends, the plate
    band(surf, g, 'black', flat(1, mirrored([(0, .285, .372), (.52, .285, .372), (.64, .300, .355)])), .006)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .376, .390), (.64, .376, .390)])), .012); band(surf, g, 'chrome', around(surf, LAMP, [(20, .376, .390), (42, .376, .390), (64, .378, .392)]), .012, 1, True)
    band(surf, g, 'white', flat(1, mirrored([(0, .290, .388), (.250, .290, .388)])), .034)
    band(surf, g, 'head', around(surf, LAMP, [(18, .460, .500), (34, .460, .500)]), .012, 1, True); band(surf, g, 'chrome', around(surf, LAMP, [(16, .450, .510), (36, .450, .510)]), .006, 1, True)
    # the bonnet: its gaps, the raised middle in line with the opening; the cowl
    line(surf, g, [(.660, 2.40, 3), (.700, 2.05, 3), (.735, 1.65, 3), (.800, 1.03, 3)], DOWN)
    line(surf, g, [(.300, 2.44, 3), (.320, 1.80, 3), (.420, 1.07, 3)], DOWN, .016, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .070), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.74, -.5, -.25, 0, .25, .5, .74)], .004)

def flank(s, surf, g):
    n, (F, B), E, a = s.n, DOOR, REAR_END, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .006), (F, .60), (F - .02, .42), (F - .07, SILL), (B + .05, SILL), (B, SILL + .07), (B, .70), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, SILL), (-1.06, SILL), (-1.10, .50), (E - .02, .72), (E - .04, .86), (E, belt(E) - .006)]), SIDE)
    # the line where the two colours meet, a bright bar low on the doors, the dark sill
    line(surf, g, side([(2.36, s.c['ZS'](2.36) + .012), (1.65, belt(1.65) + .014), (1.02, belt(1.02) + .014)]), SIDE, .012, 'chrome', .006)
    line(surf, g, side([(a - .10, .395), (0, .395), (-a + .10, .398)]), SIDE, .026, 'chrome', .008)
    line(surf, g, side([(a - .03, .262), (0, .262), (-a + .03, .264)]), SIDE, .060, lift=.004)
    for y in (B + .17, B - .17): band(surf, g, 'chrome', [((3, y + e, .925 - h), (3, y + e, .925 + h), SIDE) for e, h in ((-.12, .010), (.12, .010))], .022, 1, True)
    # the side glass in a broad bright edge, the pillars; the rear pillar behind it is as thick as a door
    us = [n.DLO_FRONT - .04, .5, 0, -.5, n.DLO_REAR]; line(surf, g, side([(y, belt(y) + .002) for y in us]), SIDE, .026, 'chrome', .010)
    kit.window_edge(s, g, stops(n), .024, .007, 'chrome')
    line(surf, g, side([(n.DLO_REAR + .01, belt(-1.1)), (n.DLO_REAR + .01, 1.28), (n.DLO_REAR + .01, 1.460)]), SIDE, .026, 'chrome', .008)
    line(surf, g, side([(F - .02, belt(F)), (F - .02, belt(F) + .100)]), SIDE, .035, lift=.004)
    line(surf, g, side([(B - .01, belt(B)), (B - .01, 1.3), (B - .01, 1.520)]), SIDE, .085, lift=.004)
    line(surf, g, side([(-.94, belt(-.94)), (-.94, 1.3), (-.94, 1.490)]), SIDE, .022, lift=.004)

def rear(s, surf, g):
    n = s.n
    # small upright lamps in a bright edge
    L = lambda e: [(20 - e, .665 - e / 100, .860 + e / 100), (32, .665 - e / 100, .864 + e / 100), (46 + e, .670 - e / 100, .864 + e / 100)]
    band(surf, g, 'chrome', around(surf, REARLAMP, L(1.4)), .004, 1, True); band(surf, g, 'tail', around(surf, REARLAMP, L(0)), .011, 1, True)
    band(surf, g, 'white', around(surf, REARLAMP, [(25, .690, .724), (41, .692, .726)]), .016, 1, True); band(surf, g, 'amber', around(surf, REARLAMP, [(25, .742, .776), (41, .744, .778)]), .016, 1, True)
    # the boot: gaps, a bright bar over the plate
    line(surf, g, [(.600, -1.74, 3), (.640, -2.05, 3), (.600, -2.50, 3)], DOWN); line(surf, g, [(.600, -3.7, .900), (.560, -3.7, .640), (.52, -3.7, .595), (0, -3.7, .595)], BACK)
    band(surf, g, 'chrome', flat(-1, [(-.42, .800, .822), (.42, .800, .822)]), .014)
    band(surf, g, 'black', flat(-1, mirrored([(0, .660, .785), (.285, .660, .785), (.320, .680, .775)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, .672, .772), (.255, .672, .772)])), .010)
    band(surf, g, 'black', [((x, RW[1] - .010, 0), (x, RW[1] + .032, 0), DOWN) for x in (-.68, -.3, 0, .3, .68)], .004)
    band(surf, g, 'tail', [((x, -1.235, 0), (x, -1.205, 0), DOWN) for x in (-.14, .14)], .006)
    # the bumper: a bright line round it, the dark foot, two broad bright pipes
    band(surf, g, 'chrome', flat(-1, mirrored([(0, .500, .516), (.62, .500, .516)])), .010); band(surf, g, 'chrome', around(surf, REARLAMP, [(18, .500, .516), (42, .500, .516), (66, .502, .518)]), .010, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .330, .425), (.56, .330, .425), (.70, .345, .405)])), .004)
    band(surf, g, 'chrome', flat(-1, [(.44, .338, .412), (.62, .338, .412)]), .016, 1, True); band(surf, g, 'black', flat(-1, [(.458, .352, .398), (.602, .352, .398)]), .021, 1, True)

def far(surf, lod):
    g, n = Geo(), N; pane = lambda q, mat, out: g.face([g.add(v) for v in q], mat, out=out)
    lamp(surf, g, 'head', LAMP, [(10, .775, .885), (34, .775, .888), (58, .780, .888)])
    # the opening: a bright eight-cornered face, dark fields between the slats
    y = n.NOSE + .085; pane([(x, y, z) for x, z in GRILLE], 'chrome', (0, 1, 0)); k = 3 if lod == 1 else 2
    for i in range(k):
        x0 = -.31 + i * .62 / k + .012; x1 = -.31 + (i + 1) * .62 / k - .012; pane([(x0, y + .012, .49), (x1, y + .012, .49), (x1, y + .012, .945), (x0, y + .012, .945)], 'black', (0, 1, 0))
    y = n.NOSE + .010; pane([(-.62, y, .285), (.62, y, .285), (.62, y, .37), (-.62, y, .37)], 'black', (0, 1, 0))
    y = n.TAIL - .012
    for m in (1, -1):
        for (a, b), (c, d) in (((.63, y), (.77, y + .015)), ((.77, y + .015), (.868, y + .15))): pane([(m * a, b, .665), (m * c, d, .665), (m * c, d, .862), (m * a, b, .862)], 'tail', ((c - a) * m * (d - b) * 8, -1, 0))
        a = n.AXLE - n.ARCH_R['front']; pane([(m * .962, yy, z) for yy, z in ((a, .235), (-a, .235), (-a, .295), (a, .295))], 'black', (m, 0, 0)); pane([(m * .962, yy, z) for yy, z in ((a, .38), (-a, .38), (-a, .41), (a, .41))], 'chrome', (m, 0, 0))
    pane([(-.60, y - .012, .335), (.60, y - .012, .335), (.60, y - .012, .42), (-.60, y - .012, .42)], 'black', (0, -1, 0))
    if lod == 1: band(surf, g, 'white', flat(-1, [(-.255, .672, .772), (.255, .672, .772)]), .012); band(surf, g, 'chrome', flat(-1, [(-.42, .800, .826), (.42, .800, .826)]), .012)
    kit.floor(g, .86, n.NOSE - .2, n.TAIL + .2, .23); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .01, 'tail': .010}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *RW]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 5, pick=[0, 2, 6, 7, 8, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .288, (.13, .24), (.026, .030), .345)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N, '2a1015')

if __name__ == '__main__': main()
