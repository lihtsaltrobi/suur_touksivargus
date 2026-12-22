# B1819: the estate car ('Estate') and the tall seven-seater ('SUV') of the streets, made in Blender from code: two cars of
# one family. The proportions and lines are those of the best-known estate and family SUV of the north from about
# 2000-2010: broad shoulders under a narrower cabin, an upright square tail with tall lamps up the rear pillars, an upright
# grille with the bonnet's creases running out of its corners; the SUV stands high, with dark sills and wheel arches.
# No maker's name, badge, logo or grille mark anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/estate.py -- \
#       --body Estate --out public/models/estate.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#   ... --body SUV --out public/models/suv.glb
#
# A file for each, as their wheels differ. The tools are carkit.py's; here are the numbers and what only these two have.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, shrink, slab, to_object, from_object, remove
from saloon import lamp, plain

# ----------------------------------------------------------------------------------------------------------- numbers
SQUARE_TAIL = pchip([(0, .925), (.02, .952), (.06, .974), (.14, .990), (.3, 1)])
BLUNT_NOSE = pchip([(0, .78), (.02, .84), (.06, .89), (.13, .93), (.25, .963), (.45, .988), (.7, 1)])
# (u, value), the front first; x are half widths, as in saloon.py
ESTATE = kit.Numbers(
    NOSE=2.225, TAIL=-2.355,                                # with the BULGE of both ends 4.70 m long
    TRACK=.79, AXLE=1.39, TYRE_R=.325, ARCH_R={'front': .365, 'rear': .365},   # public/tyres.js wheelSpots.Estate
    COWL=.86, WS_TOP=.14, DLO_FRONT=.86, DLO_REAR=-2.08,
    T={
        'ZB': [(2.225, .20), (1.95, .170), (1.39, .160), (0, .160), (-1.39, .175), (-2.355, .25)],
        'W': [(2.225, .885), (1.9, .900), (1.39, .908), (1.0, .904), (.5, .900), (-.5, .900), (-1.0, .903), (-1.39, .908), (-1.8, .905), (-2.355, .890)],
        # the belt line lies well inside the flank: the broad shoulder
        'WS': [(2.225, .790), (1.9, .812), (1.39, .818), (.86, .808), (0, .796), (-1.0, .794), (-2.355, .782)],
        'ZS': [(2.225, .750), (2.08, .790), (1.9, .818), (1.39, .872), (1.0, .905), (.86, .918), (.3, .932), (0, .938), (-.5, .946), (-1.4, .960), (-2.355, .972)],
        'XE': [(2.225, .750), (1.9, .770), (1.39, .772), (1.0, .782), (.86, .796), (.14, .672), (-.25, .658), (-.7, .655), (-1.6, .651), (-2.355, .644)],
        'ZE': [(2.225, .792), (2.08, .832), (1.9, .862), (1.39, .912), (1.0, .932), (.86, .938), (.14, 1.300), (0, 1.325), (-.3, 1.340), (-1.2, 1.342), (-2.355, 1.322)],
        'XC': [(2.225, .600), (1.9, .640), (1.39, .665), (1.0, .695), (.86, .730), (.14, .620), (-.25, .608), (-.7, .605), (-1.6, .602), (-2.355, .594)],
        'ZC': [(2.225, .822), (2.08, .864), (1.9, .893), (1.39, .936), (1.0, .956), (.86, .960), (.14, 1.368), (0, 1.392), (-.3, 1.404), (-1.2, 1.406), (-2.355, 1.384)],
        'ZT': [(2.225, .838), (2.08, .882), (1.9, .914), (1.39, .962), (1.0, .982), (.86, .988), (.14, 1.400), (0, 1.426), (-.3, 1.440), (-1.2, 1.443), (-2.355, 1.420)],
    },
    FLANK=((.026, 0), (.008, .22), (.006, .52), (0, .80), (.010, .875)),
    PLAN_NOSE=BLUNT_NOSE, PLAN_TAIL=SQUARE_TAIL, BULGE={'nose': .09, 'tail': .03},
    NOSE_AT=pchip([(.18, .060), (.28, .018), (.40, 0), (.60, 0), (.70, .006), (.76, .020), (.80, .045), (.845, .100)]),
    TAIL_AT=pchip([(.22, .08), (.32, .020), (.42, 0), (.55, 0), (.60, .012), (.64, .034), (.80, .038), (.92, .046), (1.0, .056), (1.32, .115), (1.42, .150)]),
    LEAN_FROM={'nose': 1.5, 'tail': .9})
SUV = kit.Numbers(
    NOSE=2.285, TAIL=-2.365,                                # 4.77 m long
    TRACK=.835, AXLE=1.43, TYRE_R=.37, ARCH_R={'front': .418, 'rear': .418},   # wheelSpots.SUV
    COWL=.95, WS_TOP=.30, DLO_FRONT=.95, DLO_REAR=-2.10,
    T={
        'ZB': [(2.285, .34), (2.0, .290), (1.43, .270), (0, .270), (-1.43, .290), (-2.365, .38)],
        'W': [(2.285, .925), (1.95, .945), (1.43, .955), (1.0, .950), (.5, .946), (-.5, .946), (-1.0, .950), (-1.43, .955), (-1.8, .950), (-2.365, .932)],
        'WS': [(2.285, .835), (1.95, .860), (1.43, .866), (.95, .858), (0, .846), (-1.0, .844), (-2.365, .830)],
        'ZS': [(2.285, .930), (2.14, .970), (1.95, 1.000), (1.43, 1.045), (1.1, 1.070), (.95, 1.080), (.3, 1.096), (0, 1.104), (-.5, 1.114), (-1.4, 1.130), (-2.365, 1.146)],
        'XE': [(2.285, .800), (1.95, .820), (1.43, .822), (1.1, .832), (.95, .846), (.30, .722), (-.2, .704), (-.7, .701), (-1.6, .696), (-2.365, .686)],
        'ZE': [(2.285, .972), (2.14, 1.012), (1.95, 1.042), (1.43, 1.085), (1.1, 1.100), (.95, 1.104), (.30, 1.585), (.1, 1.630), (-.2, 1.654), (-1.2, 1.656), (-2.365, 1.628)],
        'XC': [(2.285, .640), (1.95, .690), (1.43, .715), (1.1, .740), (.95, .775), (.30, .666), (-.2, .648), (-.7, .645), (-1.6, .641), (-2.365, .630)],
        'ZC': [(2.285, 1.002), (2.14, 1.044), (1.95, 1.073), (1.43, 1.110), (1.1, 1.124), (.95, 1.128), (.30, 1.660), (.1, 1.702), (-.2, 1.724), (-1.2, 1.726), (-2.365, 1.696)],
        'ZT': [(2.285, 1.018), (2.14, 1.062), (1.95, 1.094), (1.43, 1.136), (1.1, 1.150), (.95, 1.156), (.30, 1.694), (.1, 1.738), (-.2, 1.762), (-1.2, 1.765), (-2.365, 1.734)],
    },
    FLANK=((.026, 0), (.008, .22), (.006, .52), (0, .80), (.010, .875)),
    PLAN_NOSE=BLUNT_NOSE, PLAN_TAIL=SQUARE_TAIL, BULGE={'nose': .09, 'tail': .035},
    NOSE_AT=pchip([(.30, .080), (.42, .020), (.54, 0), (.78, 0), (.88, .008), (.95, .024), (.985, .048), (1.025, .100)]),
    TAIL_AT=pchip([(.34, .09), (.44, .025), (.54, 0), (.67, 0), (.72, .014), (.76, .038), (.98, .044), (1.10, .056), (1.18, .070), (1.63, .160), (1.75, .205)]),
    LEAN_FROM={'nose': 1.5, 'tail': .9})
# What differs in the pieces. up: how much higher the front of the SUV sits. DOOR: front door front and rear edge, the rear
# door's end (public/acts.js doors); sill, belt, top: of the doors and the glass; tall: the lamps up the rear pillars, from
# the foot: the red one, the white one, the red one beside the window: [(degrees, low, high)].
P = {
    'Estate': kit.Numbers(n=ESTATE, up=0, DOOR=(.70, -.42, -1.27), sill=.272, belt=.945, top=1.342, handle=.795, strip=(.50, .055),
        mirror=(.855, .62, .985, .060, .068, ((.80, .68, .925), (.92, .65, .935))),
        lamp=(.30, 1.46, 1, 40), rearlamp=(.35, -1.40, -1, 50),
        tall=[('tail', [(17.5, .610, .800), (26, .606, .802), (34, .608, .800), (41, .625, .790)]),
              ('white', [(17, .812, .872), (26, .814, .874), (38, .810, .868)]),
              ('tail', [(15.5, .884, 1.310), (21, .886, 1.312), (26.5, .884, 1.290)])],
        gate=(.56, .560, .985), plate=.640, bumper=(.27, .345), rails=((.0, .0), (-.08, .045), (-.6, .055), (-1.2, .055), (-1.86, .045), (-1.96, .0))),
    'SUV': kit.Numbers(n=SUV, up=.205, DOOR=(.79, -.36, -1.26), sill=.400, belt=1.112, top=1.656, handle=.955, strip=(.62, .050),
        mirror=(.895, .70, 1.165, .072, .088, ((.84, .77, 1.085), (.96, .74, 1.095))),
        lamp=(.33, 1.50, 1, 40), rearlamp=(.35, -1.40, -1, 50),
        tall=[('tail', [(18, .790, .985), (27, .786, .987), (35, .788, .985), (42, .805, .975)]),
              ('white', [(17.5, .997, 1.060), (27, .999, 1.062), (39, .995, 1.056)]),
              ('tail', [(16.5, 1.072, 1.612), (22, 1.074, 1.614), (28, 1.072, 1.590)])],
        gate=(.60, .690, 1.160), plate=.800, bumper=(.40, .560), rails=((.10, .0), (.02, .045), (-.55, .058), (-1.2, .058), (-1.88, .046), (-1.98, .0))),
}

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, AHEAD = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
HEADLAMP = [(7, .655, .770), (20, .650, .780), (36, .652, .791), (52, .668, .805), (65, .705, .816)]
def side(pts): return [(3, y, z) for y, z in pts]
def lift(cols, up): return [(d, lo + up, hi + up) for d, lo, hi in cols]
def wider(cols, e, a=1.2): return [(d + (-a if i == 0 else a if i == len(cols) - 1 else 0), lo - e, hi + e) for i, (d, lo, hi) in enumerate(cols)]

def details(s, surf, p):
    g, n = Geo(), p.n; tough = p is P['SUV']
    front(s, surf, g, p, tough); flank(s, surf, g, p, tough); rear(s, surf, g, p, tough)
    if tough: kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'black', .385, .062)
    else: kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12)
    kit.mirrors(g, *p.mirror); kit.spoiler(s, g, .085, .024, .50 if not tough else .53); kit.aerial(surf, g, s.tail + .50)
    rails(surf, g, p, 'black' if not tough else 'chrome')
    return g

def front(s, surf, g, p, tough):
    n, up, L = s.n, p.up, p.lamp
    # square head lamps: a dark edge, a grey housing, a long lens and a short one, the indicator at the corner
    H = lift(HEADLAMP, up); band(surf, g, 'black', around(surf, L, H), .003, 1, True)
    band(surf, g, 'hub', around(surf, L, shrink(H, .008)), .006, 1, True)
    band(surf, g, 'head', around(surf, L, lift([(10, .672, .757), (20, .668, .765), (31, .668, .772)], up)), .012, 1, True)
    band(surf, g, 'head', around(surf, L, lift([(35, .670, .776), (47, .680, .786)], up)), .012, 1, True)
    band(surf, g, 'amber', around(surf, L, lift([(50.5, .686, .784), (62, .712, .794)], up)), .009, 1, True)
    # the upright grille on its own in the paint: a bright frame round dark upright slats
    lo, hi, w = .575 + up * .93, .788 + up, .30
    band(surf, g, 'black', flat(1, mirrored([(0, lo, hi), (w - .05, lo, hi), (w, lo + .035, hi)])), .004)
    line(surf, g, [(-w, 3.7, hi), (-w, 3.7, lo + .035), (-w + .05, 3.7, lo), (0, 3.7, lo), (w - .05, 3.7, lo), (w, 3.7, lo + .035), (w, 3.7, hi)], AHEAD, .018, 'chrome', .010, False)
    band(surf, g, 'chrome', flat(1, [(-w - .008, hi - .010, hi + .010), (0, hi - .010, hi + .010), (w + .008, hi - .010, hi + .010)]), .010)
    for x in (.055, .115, .175, .235): band(surf, g, 'hub', flat(1, [(x - .009, lo + .02, hi - .018), (x + .009, lo + .02, hi - .018)]), .009, 1, True)
    # the bumper: a dark strip with the plate on it, the intake, a fog lamp in each corner; the SUV's foot is dark all round
    b = p.strip[0]
    band(surf, g, 'black', around(surf, L, [(16, b - .03, b + .03), (34, b - .03, b + .03), (52, b - .03, b + .03), (66, b - .028, b + .028)]), .006, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, b - .03, b + .03), (.57, b - .03, b + .03)])), .006)
    band(surf, g, 'white', flat(1, mirrored([(0, b - .055, b + .050), (.255, b - .055, b + .050)])), .014)
    if tough:
        band(surf, g, 'black', around(surf, L, [(20, .415, .550), (34, .415, .550), (56, .415, .550)]), .005, 1, True)
        band(surf, g, 'black', flat(1, mirrored([(0, .39, .55), (.40, .39, .55), (.635, .415, .55)])), .005)
        band(surf, g, 'chrome', flat(1, [(-.36, .400, .440), (.36, .400, .440)]), .012)
        band(surf, g, 'head', around(surf, L, [(36, .455, .510), (45, .455, .510)]), .012, 1, True)
    else:
        band(surf, g, 'black', flat(1, mirrored([(0, .275, .415), (.42, .275, .415), (.50, .290, .400)])), .005)
        for z in (.318, .364): band(surf, g, 'hub', flat(1, [(-.44, z, z + .011), (.44, z, z + .011)]), .009)
        band(surf, g, 'black', around(surf, L, [(33, .300, .400), (40, .295, .405), (52, .305, .395)]), .005, 1, True)
        band(surf, g, 'head', around(surf, L, [(37, .325, .375), (46, .325, .375)]), .010, 1, True)
    # the bonnet: its creases run from the corners of the grille to the feet of the windscreen; its gaps, the dark cowl
    line(surf, g, [(.32, n.NOSE - .03, 3), (.40, n.NOSE - .30, 3), (.50, 1.55, 3), (.60, n.COWL + .16, 3)], DOWN, .016)
    line(surf, g, [(.60, n.NOSE - .13, 3), (.70, n.NOSE - .38, 3), (.735, 1.50, 3), (.755, n.COWL + .06, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .075), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g, p, tough):
    n, (F, B, E), lo, belt, a = s.n, p.DOOR, p.sill, p.belt, s.n.AXLE - s.n.ARCH_R['front']
    shut = n.TYRE_R + n.ARCH_R['rear']                         # the rear door's edge goes round the wheel arch
    line(surf, g, side([(F, belt - .03), (F, lo + .28), (F - .02, lo + .09), (F - .09, lo), (B + .05, lo), (B, lo + .06), (B, belt - .25), (B, belt - .02)]), SIDE)
    line(surf, g, side([(B - .01, lo), (-a + .10, lo), (-a - .005, lo + .10), (-a - .06, shut - .16), (-a - .14, shut - .03), (E + .04, shut + .06), (E, shut + .15), (E, belt - .01)]), SIDE)
    z, h = p.strip                                              # the dark strip along the doors at the height of the bumpers'
    for y0, y1 in ((a - .10, F + .02), (F - .02, B + .02), (B - .02, -a + .10)):
        if y0 - y1 > .06: band(surf, g, 'black', [((3, y, z - h / 2), (3, y, z + h / 2), SIDE) for y in (y0, y1)], .010, 1, True)
    if tough: line(surf, g, side([(a + .01, .345), (0, .345), (-a - .01, .347)]), SIDE, .115, lift=.008)
    else: line(surf, g, side([(a - .01, .240), (-a + .01, .242)]), SIDE, .024)
    for y in (B + .14, E + .17):
        band(surf, g, 'black', [((3, y + e, p.handle - h), (3, y + e, p.handle + h), SIDE) for e, h in ((-.095, .010), (-.075, .022), (.075, .022), (.095, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, p.handle - .006), (3, y + e, p.handle + .014), SIDE) for e in (-.10, .10)], .020, 1, True)
    # on the glass: the corner behind the mirror, the B pillar, the end of the rear door's window; the dark foot of the glass
    line(surf, g, side([(F - .03, belt - .02), (F - .03, belt + .09)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, belt - .01), (B - .03, belt + .2), (B - .03, p.top)]), SIDE, .10, lift=.004)
    line(surf, g, side([(E - .01, belt), (E, belt + .2), (E + .02, p.top)]), SIDE, .09, lift=.004)
    us = [n.DLO_FRONT - .06, .4, 0, -.5, -1.0, -1.55, n.DLO_REAR + .02]
    band(surf, g, 'black', [((3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) - .012), (3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) + .012), SIDE) for u in us], .004, 1, True)
    y, z = -n.AXLE - .30, belt - .24
    line(surf, g, side([(y, z), (y - .01, z - .01), (y - .15, z - .01), (y - .16, z), (y - .16, z + .12), (y - .15, z + .13), (y - .01, z + .13), (y, z + .12), (y, z + .01)]), SIDE, .008, both=False)

def rear(s, surf, g, p, tough):
    R = p.rearlamp
    for i, (mat, cols) in enumerate(p.tall): band(surf, g, 'black', around(surf, R, wider(cols, .013, 1.8)), .003, 1, True); band(surf, g, mat, around(surf, R, cols), .008, 1, True)
    # the tailgate: its edge inside the lamps, the plate in a dark recess under a bar, the wiper
    x, lo, hi = p.gate; q = p.plate
    line(surf, g, [(x - .02, -3.7, hi), (x, -3.7, hi - .10), (x, -3.7, lo + .06), (x - .04, -3.7, lo), (0, -3.7, lo)], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, q - .014, q + .135), (.33, q - .014, q + .135)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, q, q + .107), (.255, q, q + .107)])), .009)
    band(surf, g, 'paint' if not tough else 'chrome', flat(-1, [(-.33, q + .118, q + .140), (.33, q + .118, q + .140)]), .016)
    top = p.belt + (.075 if not tough else .09)
    line(surf, g, [(0, -3.7, top), (.18, -3.7, top + .015), (.38, -3.7, top + .055)], BACK, .018, lift=.012, both=False)
    # the bumper: the dark strip round it, reflectors, the dark foot, the tailpipe
    b = p.strip[0]; h = .032
    band(surf, g, 'black', around(surf, R, [(24, b - h, b + h), (36, b - h, b + h), (47, b - h, b + h)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, b - h, b + h), (.76, b - h, b + h)])), .006)
    lo, hi = p.bumper
    band(surf, g, 'black', flat(-1, mirrored([(0, lo, hi), (.62, lo, hi), (.80, lo + .02, hi)])), .004)
    band(surf, g, 'tail', flat(-1, [(.56, hi - .060 if tough else .400, hi - .034 if tough else .426), (.76, hi - .060 if tough else .400, hi - .034 if tough else .426)]), .010, 1, True)
    if tough: band(surf, g, 'black', around(surf, R, [(22, lo + .02, hi), (36, lo + .02, hi), (49, lo + .02, hi)]), .004, 1, True)
    if tough: band(surf, g, 'chrome', flat(-1, [(-.34, lo + .015, lo + .055), (.34, lo + .015, lo + .055)]), .012)
    else: band(surf, g, 'chrome', flat(-1, [(-.56, .285, .332), (-.43, .285, .332)]), .012)

def rails(surf, g, p, mat):
    edge = .565 if p.up == 0 else .605
    for m in (1, -1):
        rows = []
        for y, h in p.rails:
            x = m * edge; z = surf.hit((x, y, 3), (0, 0, -1))[0].z + h
            rows.append([(x - .019, y, z - .008), (x + .019, y, z - .008), (x + .015, y, z + .020), (x - .015, y, z + .020)])
        slab(g, rows, mat)

def far(surf, lod, p):
    g, n, up, R = Geo(), p.n, p.up, p.rearlamp; tough = up > 0
    lamp(surf, g, 'head', p.lamp, lift([(8, .660, .766), (32, .655, .780), (44, .662, .792), (65, .706, .812)], up))
    (_, foot), _, (_, tall) = p.tall; lo, mid, hi = foot[1][1], foot[1][2], tall[1][2]
    lamp(surf, g, 'tail', R, [(18, lo, mid + .07), (29, lo, mid + .07), (41, lo + .01, mid + .06)], .085); lamp(surf, g, 'tail', R, [(15, mid + .08, hi - .01), (26, mid + .08, hi - .01)], .085)
    if lod == 1:
        band(surf, g, 'black', flat(1, [(-.30, .58 + up, .79 + up), (.30, .58 + up, .79 + up)]), .010)
        z = p.strip[0]; band(surf, g, 'black', flat(1, [(-.70, z - .03, z + .03), (.70, z - .03, z + .03)]), .012)
    # the dark foot of the SUV and the roof rails, each a pane
    def pane(q, mat, out): g.face([g.add(v) for v in q], mat, out=out)
    for m in (1, -1):
        if tough: x, a = m * .966, n.AXLE - n.ARCH_R['front']; pane(((x, a, .30), (x, -a, .30), (x, -a, .42), (x, a, .42)), 'black', (m, 0, 0))
        if lod == 1:
            x, z = m * (.565 if not tough else .605), n.T['ZC'][-2][1] - .015; y0, y1 = p.rails[1][0], p.rails[-2][0]
            pane(((x, y0, z), (x, y1, z), (x, y1, z + .075), (x, y0, z + .075)), 'black' if not tough else 'chrome', (m, 0, 0))
    if tough: y = n.NOSE + .035; pane(((-.62, y, .39), (.62, y, .39), (.62, y, .54), (-.62, y, .54)), 'black', (0, 1, 0)); y = n.TAIL - .03; pane(((-.74, y, .40), (.74, y, .40), (.74, y, .55), (-.74, y, .55)), 'black', (0, -1, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .20 + up * .5); return g

# ------------------------------------------------------------------------------------------------------------- build
def build(p):
    n = p.n; s = Shape(n)
    full = kit.cut(kit.loft(n, s, .27), n, 20); full.extend(details(s, Body(full), p))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .02, 'tail': .005}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1, p))
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2, p))
    wheel = kit.wheel(n.TYRE_R, .226, None, (.036, .040)) if p.up == 0 else kit.wheel(n.TYRE_R, .256, None, (.050, .030))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': wheel}

def main():
    o = kit.options(); p = P[o.get('body', 'Estate')]
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(p), [''], p.n)

if __name__ == '__main__': main()
