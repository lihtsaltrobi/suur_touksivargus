# B1884: the big rear-driven saloon ('Pemm', the made-up "Pemm 530 Uhke"), made in Blender from code, in the shape of the
# best-known sporting saloons of about 2003-2015: a long bonnet over a short front overhang, a low roof set far back, a side
# window that bends forwards again at its rear foot, two round lamps behind one glass, two upright intakes side by side in the
# nose (straight-cut boxes that lack a corner, a figure of their own), lamps in an L behind, a tailpipe on each side, wheels of twin spokes.
# No maker's name, badge or lettering and not the maker's grille.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/pemm.py -- \
#       --out public/models/pemm.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real ones: 4.84-4.90 m long, 1.85 wide, 1.46 high, wheelbase 2.89-2.97. Here 4.68, 1.84, 1.43 and 2.84: it has to stand in
# the places of the car parks, and the axles lie evenly about the origin.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, around, flat, mirrored, shrink, patch, to_object, from_object, remove
from saloon import plain, side, lamp

# ----------------------------------------------------------------------------------------------------------- numbers
RW = (-1.06, -1.70)                                         # top and foot of the rear window
T = {
    'ZB': [(2.20, .200), (1.95, .165), (1.42, .155), (0, .155), (-1.42, .170), (-2.41, .27)],
    'W': [(2.20, .880), (1.9, .905), (1.42, .918), (1.0, .908), (.4, .900), (-.5, .902), (-1.0, .910), (-1.42, .920), (-1.8, .914), (-2.41, .880)],
    'WS': [(2.20, .800), (1.9, .838), (1.42, .858), (.74, .846), (0, .836), (-.6, .838), (-1.0, .846), (-1.42, .858), (-1.74, .856), (-2.41, .806)],
    'ZS': [(2.20, .705), (2.05, .748), (1.85, .786), (1.42, .842), (1.0, .876), (.74, .892), (.3, .904), (0, .912), (-.6, .930), (-1.0, .944), (-1.42, .956), (-1.74, .960), (-2.0, .954), (-2.41, .930)],
    # top of the side glass, ahead of it the crest of the wing, behind it the shoulder
    'XE': [(2.20, .750), (1.9, .790), (1.42, .800), (1.0, .806), (.74, .826), (-.08, .660), (-.40, .640), (-.75, .634), (-1.06, .650), (-1.42, .752), (-1.70, .796), (-2.0, .800), (-2.41, .756)],
    'ZE': [(2.20, .752), (2.05, .795), (1.85, .832), (1.42, .882), (1.0, .904), (.74, .910), (-.08, 1.272), (-.25, 1.304), (-.45, 1.322), (-.75, 1.314), (-1.06, 1.240), (-1.42, 1.040), (-1.70, .996), (-2.0, .988), (-2.41, .960)],
    # side of the bonnet, of the windscreen, the roof, the rear window and the boot
    'XC': [(2.20, .590), (1.9, .645), (1.42, .670), (1.0, .700), (.74, .738), (-.08, .604), (-.40, .588), (-.75, .582), (-1.06, .574), (-1.70, .672), (-2.0, .672), (-2.41, .630)],
    'ZC': [(2.20, .790), (2.05, .834), (1.85, .868), (1.42, .914), (1.0, .934), (.74, .938), (-.08, 1.344), (-.25, 1.370), (-.45, 1.384), (-.75, 1.380), (-1.06, 1.334), (-1.70, 1.028), (-2.0, 1.022), (-2.41, 1.000)],
    'ZT': [(2.20, .806), (2.05, .854), (1.85, .890), (1.42, .940), (1.0, .960), (.74, .966), (-.08, 1.378), (-.25, 1.406), (-.45, 1.424), (-.75, 1.420), (-1.06, 1.374), (-1.70, 1.052), (-2.0, 1.046), (-2.41, 1.024)],
}
T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.20, TAIL=-2.41,                                  # with the BULGE of both ends 4.70 m long
    TRACK=.795, AXLE=1.42, TYRE_R=.335, ARCH_R={'front': .374, 'rear': .374},   # public/tyres.js wheelSpots.Pemm
    COWL=.74, WS_TOP=-.08, DLO_FRONT=.74, DLO_REAR=-1.42, REAR_GLASS=RW, T=T,
    FLANK=((.034, 0), (.010, .22), (.020, .50), (.030, .755), (0, .83)),      # a hollow flank under a sharp crease at the handles
    PLAN_NOSE=pchip([(0, .80), (.02, .85), (.06, .895), (.13, .935), (.25, .966), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .885), (.02, .925), (.06, .957), (.14, .98), (.3, .996), (.5, 1)]),
    BULGE={'nose': .075, 'tail': .035},
    # the nose leans back a little from the bumper up; the boot ends in a lip over a hollow face
    NOSE_AT=pchip([(.18, .070), (.27, .020), (.38, 0), (.54, 0), (.62, .010), (.72, .038), (.80, .085)]),
    TAIL_AT=pchip([(.22, .10), (.32, .030), (.42, 0), (.60, 0), (.64, .018), (.70, .050), (.82, .046), (.92, .026), (1.0, .010), (1.4, .010)]),
    LEAN_FROM={'nose': 1.55, 'tail': .45})
DOOR, REAR_END = (.58, -.50), -1.32                         # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.34, 1.52, 1, 40), (.36, -1.74, -1, 48)
HEADLAMP = [(5, .640, .738), (16, .628, .752), (28, .624, .764), (40, .634, .778), (52, .664, .794), (63, .712, .808), (71, .764, .816)]
# the L: tall on the wing, on the lid only its upper part
TAILLAMP = [(23, .730, .912), (36, .726, .916), (48, .730, .916), (60, .762, .912), (74, .822, .900)]
ON_LID = [(.330, .822, .884), (.470, .816, .894), (.600, .808, .902)]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .280, .036)
    kit.mirrors(g, .865, .50, .955, .058, .060, ((.82, .56, .895), (.93, .53, .905)))
    kit.aerial(surf, g, -.94)
    return g

def front(s, surf, g):
    n = s.n
    # one dark glass over two round lamps, a bright brow above them, the indicator at the outer end
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .009)), .006, 1, True)
    for m in (1, -1):
        for x, z, a, w in ((.470, .691, 14, .104), (.640, .706, 30, .112)):
            t = math.radians(a); d = (-math.sin(t) * m, -math.cos(t), -.10); u = (math.cos(t), -math.sin(t) * m, 0)
            y = surf.hit((x * m, 3, z), (0, -1, 0))[0].y
            patch(surf, g, 'chrome', (x * m, y, z), u, (0, 0, 1), w + .018, w + .018, d, .010, 2.0, 7, 2, .3)
            patch(surf, g, 'head', (x * m, y, z), u, (0, 0, 1), w, w, d, .015, 2.0, 7, 2, .3)
    band(surf, g, 'amber', around(surf, LAMP, [(54, .690, .778), (62, .728, .792), (68, .764, .800)]), .010, 1, True)
    # the two upright intakes: straight-cut boxes with the outer foot cut off, a bright frame, upright bars
    band(surf, g, 'chrome', flat(1, [(.016, .578, .796), (.158, .578, .796), (.258, .672, .790)]), .008, 1, True)
    band(surf, g, 'black', flat(1, [(.030, .592, .782), (.152, .592, .782), (.240, .676, .776)]), .014, 1, True)
    for x, lo in ((.066, .594), (.104, .594), (.142, .594), (.180, .624)): band(surf, g, 'seam', flat(1, [(x - .005, lo, .780), (x + .005, lo, .779)]), .018, 1, True)
    # the bumper: the plate, a wide low intake with round fog lamps at its ends
    band(surf, g, 'white', flat(1, mirrored([(0, .440, .545), (.255, .440, .545)])), .012)
    band(surf, g, 'black', flat(1, mirrored([(0, .250, .395), (.34, .250, .395), (.44, .270, .370)])), .005)
    band(surf, g, 'hub', flat(1, [(-.38, .318, .330), (.38, .318, .330)]), .009)
    band(surf, g, 'black', around(surf, LAMP, [(25, .285, .400), (36, .270, .415), (48, .290, .405), (58, .335, .380)]), .005, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(33, .325, .362), (38, .310, .378), (43, .325, .362)]), .010, 1, True)
    # the bonnet: its gaps run from the intakes back to the pillars, two creases between; the dark cowl
    line(surf, g, [(.42, 2.150, 3), (.56, 2.02, 3), (.690, 1.70, 3), (.735, 1.30, 3), (.768, .82, 3)], DOWN)
    for m in (1, -1): line(surf, g, [(.235 * m, 2.10, 3), (.33 * m, 1.65, 3), (.44 * m, .95, 3)], DOWN, .008, 'seam', .002, False)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .070), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .006), (F, .55), (F - .02, .36), (F - .09, .262), (B + .05, .262), (B, .33), (B, .62), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, .264), (-.90, .264), (-1.00, .37), (-1.055, .53), (-1.135, .665), (-1.24, .745), (E, .84), (E - .01, belt(E) - .006)]), SIDE)
    line(surf, g, side([(1.03, .235), (-1.03, .238)]), SIDE, .026)
    for y in (B + .14, E + .16):
        band(surf, g, 'black', [((3, y + e, .800 - h), (3, y + e, .800 + h), SIDE) for e, h in ((-.095, .010), (-.075, .020), (.075, .020), (.095, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, .796), (3, y + e, .812), SIDE) for e in (-.10, .10)], .022, 1, True)
    # the side window: its rear foot bends forwards (paint over the last corner of the glass), a bright line all along the foot and up the bend
    K = [(-1.120, belt(-1.120)), (-1.290, 1.084)]
    band(surf, g, 'paint', [((3, y, belt(y) - .008), (3, y, z + .002), SIDE) for y, z in ((K[0][0] + .002, K[0][1] - .004), (K[1][0], K[1][1]), (-1.34, 1.105), (-1.425, 1.10))], .006, 1, True)
    us = [n.DLO_FRONT - .05, .4, 0, -.5, -.9, K[0][0] + .01]
    P = [(y, belt(y) + .001) for y in us] + [(-1.150, .968), (K[1][0], K[1][1])]
    line(surf, g, side(P), SIDE, .024, 'chrome', .010)
    line(surf, g, side([(F - .03, .900), (F - .03, .985)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, .925), (B - .03, 1.13), (B - .03, 1.322)]), SIDE, .095, lift=.004)
    line(surf, g, side([(-1.045, .948), (-1.035, 1.05), (-1.015, 1.245)]), SIDE, .030, lift=.004)
    line(surf, g, side([(-1.75, .70), (-1.76, .69), (-1.89, .69), (-1.90, .70), (-1.90, .81), (-1.89, .82), (-1.76, .82), (-1.75, .81), (-1.75, .71)]), SIDE, .008, both=False)

def rear(s, surf, g):
    n = s.n
    edge = [(d + (-1.5 if i == 0 else 1.5 if i == 4 else 0), lo - .010, hi + .010) for i, (d, lo, hi) in enumerate(TAILLAMP)]
    band(surf, g, 'black', around(surf, REARLAMP, edge), .003, 1, True); band(surf, g, 'black', flat(-1, [(x + e, lo - .010, hi + .010) for (x, lo, hi), e in zip(ON_LID, (-.010, 0, .006))]), .003, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .008, 1, True); band(surf, g, 'tail', flat(-1, ON_LID), .008, 1, True)
    # the white light in the short arm, the indicator low in the tall part
    band(surf, g, 'white', flat(-1, [(.350, .838, .866), (.590, .832, .864)]), .013, 1, True)
    band(surf, g, 'amber', around(surf, REARLAMP, [(26, .745, .785), (46, .745, .785)]), .013, 1, True)
    # the lid: gaps, the plate under a bright bar, a lip along its end
    line(surf, g, [(.60, -1.78, 3), (.625, -1.95, 3), (.625, -2.33, 3)], DOWN)
    x = .612; line(surf, g, [(x, -3.7, .945), (x + .003, -3.7, .74), (x - .03, -3.7, .672), (.45, -3.7, .662), (0, -3.7, .662)], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, .694, .826), (.285, .694, .826), (.305, .706, .816)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .704, .806), (.255, .704, .806)])), .009)
    band(surf, g, 'chrome', flat(-1, [(-.29, .832, .848), (.29, .832, .848)]), .010)
    kit.slab(g, [[(x, y + .10, z - .004), (x, y - .006, z + h), (x, y - .012, z + h - .014), (x, y + .02, z - .03)] for x, y, z, h in
                 ((x, surf.hit((x, -3.7, .985), BACK)[0].y, surf.hit((x, -2.36, 3), DOWN)[0].z, .020 * (1 - (abs(x) / .66) ** 4) + .002) for x in (-.62, -.40, 0, .40, .62))], 'paint')
    band(surf, g, 'tail', [((x, -1.125, 0), (x, -1.092, 0), DOWN) for x in (-.13, .13)], .006)
    band(surf, g, 'black', [((x, RW[1] - .010, 0), (x, RW[1] + .030, 0), DOWN) for x in (-.64, -.3, 0, .3, .64)], .004)
    # the bumper: reflectors, the dark foot, a round tailpipe on each side
    band(surf, g, 'tail', flat(-1, [(.52, .455, .478), (.72, .455, .476)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .265, .385), (.58, .265, .385), (.70, .290, .355)])), .004)
    for m in (1, -1):
        for r, mat, e in ((.050, 'chrome', .050), (.038, 'black', .054)):
            y = n.TAIL - e; c = Vector((.485 * m, y, .312)); a = kit.disc_ring(g, c, Vector((1, 0, 0)), Vector((0, 0, 1)), r, 10); g.face(a, mat, out=(0, -1, 0))
            if mat == 'chrome':
                b = kit.disc_ring(g, c + Vector((0, .12, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)), r, 10)
                for i in range(10): g.face((a[i], a[(i + 1) % 10], b[(i + 1) % 10], b[i]), mat, away=c + Vector((0, .06, 0)))

def far(surf, lod):
    g, n = Geo(), N; lo, hi = TAILLAMP[1][1], TAILLAMP[1][2]
    lamp(surf, g, 'head', LAMP, [(8, .640, .738), (30, .632, .760), (44, .646, .780), (68, .752, .806)])
    y = n.TAIL - .014
    for m in (1, -1):                                       # flat panes round the corner, the short arm on the lid
        for (a, b, p, q), (c, d, r, t) in (((.330, y, .816, .888), (.610, y, .810, .900)), ((.610, y, lo, .900), (.806, y, lo, hi)), ((.806, y, lo, hi), (.922, y + .235, lo + .05, hi))):
            g.face([g.add(v) for v in ((a * m, b, p), (c * m, d, r), (c * m, d, t), (a * m, b, q))], 'tail', out=((c - a) * m * (d != b), -1, 0))
    if lod == 1:
        for m in (1, -1): band(surf, g, 'black', flat(1, [(.020, .585, .790), (.245, .640, .784)] if m > 0 else [(-.245, .640, .784), (-.020, .585, .790)]), .012)
        band(surf, g, 'black', flat(1, [(-.44, .26, .39), (.44, .26, .39)]), .010); band(surf, g, 'white', flat(-1, [(-.255, .704, .806), (.255, .704, .806)]), .010)
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n); ends = list(RW)
    full = kit.cut(kit.loft(n, s, .245, keys=[n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *ends]), n, 24); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .04, 'tail': .015}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *ends]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys.remove(n.DLO_REAR); q.DLO_REAR = s.dlo_rear = -1.45       # its side glass runs out to a point under the pillar
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .238, (.10, .17), (.018, .014), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
