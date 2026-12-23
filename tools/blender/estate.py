# B1819, B1904: the estate car ('Estate') and the tall seven-seater ('SUV') of the streets, made in Blender from code, after two sheets of side,
# front and rear views: the best-known estate and family SUV of the north from about 2000-2010, two cars of one family. Broad shoulders under a
# narrower cabin, tall red lamps up the rear pillars to the roof, a V in the bonnet that runs out of an upright bright-framed grille, roof rails;
# the estate long and level with an almost upright tail, the SUV high on dark sills, arches and bumpers, its rear pillars and lamps leaning in an S.
# No maker's name, badge, logo or grille mark anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/estate.py -- \
#       --body Estate --out public/models/estate.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#   ... --body SUV --out public/models/suv.glb
#
# A file for each, as their wheels differ. The tools are carkit.py's; here are the numbers and what only these two have.
# The Estate: 4.75 m long, 1.82 wide, 1.42 high without its rails, wheelbase 2.78 (the real one times 1.007); the SUV as the real one: 4.80, 1.90, 1.69 and 2.86.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, slab, wrap, tower, outline, rim, pane, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
# (u, value), the front first; x are half widths, as in saloon.py
ESTATE = kit.Numbers(
    NOSE=2.305, TAIL=-2.335,                                # with the BULGE of both ends 4.75 m long
    TRACK=.79, AXLE=1.39, TYRE_R=.325, ARCH_R={'front': .368, 'rear': .368},   # public/tyres.js wheelSpots.Estate
    COWL=.88, WS_TOP=.30, DLO_FRONT=.88, DLO_REAR=-2.15,
    T={
        'ZB': [(2.305, .210), (1.9, .190), (1.39, .183), (0, .183), (-1.39, .190), (-1.76, .205), (-2.335, .280)],
        'W': [(2.305, .885), (1.9, .902), (1.39, .912), (.88, .908), (0, .905), (-1.0, .908), (-1.39, .912), (-1.9, .908), (-2.335, .900)],
        # the belt line lies well inside the flank: the broad shoulder
        'WS': [(2.305, .805), (1.9, .818), (1.39, .820), (.88, .802), (.3, .788), (-1.0, .786), (-2.335, .772)],
        'ZS': [(2.305, .690), (2.1, .752), (1.9, .790), (1.6, .832), (1.39, .864), (.88, .924), (.6, .935), (0, .950), (-1.0, .967), (-2.15, .972), (-2.335, .950)],
        'XE': [(2.305, .770), (1.9, .782), (1.39, .782), (.88, .772), (.30, .646), (0, .616), (-1.0, .611), (-2.15, .620), (-2.335, .640)],
        'ZE': [(2.305, .730), (2.1, .802), (1.9, .838), (1.6, .885), (1.39, .912), (.88, .966), (.30, 1.280), (.12, 1.322), (-.1, 1.338), (-1.0, 1.340), (-2.15, 1.325), (-2.335, 1.350)],
        'XC': [(2.305, .600), (1.9, .650), (1.39, .690), (.88, .716), (.30, .562), (0, .536), (-1.0, .530), (-2.335, .580)],
        'ZC': [(2.305, .772), (2.1, .842), (1.9, .884), (1.6, .928), (1.39, .950), (.88, .996), (.30, 1.330), (.12, 1.366), (-.1, 1.384), (-1.0, 1.388), (-2.335, 1.374)],
        'ZT': [(2.305, .790), (2.2, .836), (2.05, .874), (1.9, .910), (1.7, .946), (1.5, .966), (1.39, .976), (1.2, .990), (.88, 1.012), (.30, 1.352), (.15, 1.390), (0, 1.406), (-.4, 1.420), (-1.2, 1.422), (-1.9, 1.412), (-2.335, 1.396)],
    },
    FLANK=((.034, 0), (.008, .24), (0, .52), (.004, .80), (.026, .93)),
    PLAN_NOSE=pchip([(0, .805), (.02, .850), (.06, .895), (.13, .934), (.25, .963), (.45, .988), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .925), (.02, .952), (.06, .974), (.14, .990), (.3, 1)]), BULGE={'nose': .080, 'tail': .028},
    NOSE_AT=pchip([(.21, .060), (.26, .010), (.33, 0), (.52, 0), (.60, .006), (.66, .014), (.75, .024), (.82, .040)]),
    TAIL_AT=pchip([(.25, .140), (.30, .060), (.36, .030), (.45, .012), (.58, 0), (.660, .006), (.690, .046), (.85, .052), (.95, .060), (1.1, .110), (1.2, .143), (1.3, .176), (1.36, .200), (1.42, .270)]),
    LEAN_FROM={'nose': 1.6, 'tail': .9}, DARK_FOOT=True)
SUV = kit.Numbers(
    NOSE=2.325, TAIL=-2.360,                                # 4.80 m long
    TRACK=.835, AXLE=1.43, TYRE_R=.37, ARCH_R={'front': .445, 'rear': .440},   # wheelSpots.SUV
    COWL=.92, WS_TOP=.32, DLO_FRONT=.92, DLO_REAR=-2.06,
    T={
        'ZB': [(2.325, .365), (2.1, .315), (1.43, .290), (0, .290), (-1.43, .290), (-1.9, .310), (-2.360, .390)],
        'W': [(2.325, .915), (1.9, .930), (1.43, .938), (.92, .932), (0, .928), (-1.0, .932), (-1.43, .938), (-2.360, .915)],
        'WS': [(2.325, .835), (1.9, .846), (1.43, .838), (.92, .814), (.32, .800), (-1.2, .798), (-2.06, .800), (-2.360, .785)],
        'ZS': [(2.325, .925), (2.1, .985), (1.9, 1.025), (1.43, 1.080), (.92, 1.148), (.32, 1.168), (-.2, 1.184), (-1.2, 1.200), (-2.06, 1.206), (-2.360, 1.205)],
        'XE': [(2.325, .795), (1.9, .800), (1.43, .795), (.92, .782), (.32, .655), (0, .614), (-1.0, .606), (-1.90, .616), (-2.0, .682), (-2.06, .772), (-2.2, .716), (-2.360, .655)],
        'ZE': [(2.325, .970), (2.1, 1.034), (1.9, 1.074), (1.43, 1.132), (.92, 1.196), (.32, 1.540), (.12, 1.598), (-.1, 1.622), (-1.0, 1.630), (-1.6, 1.624), (-1.90, 1.606), (-2.0, 1.492), (-2.06, 1.285), (-2.2, 1.410), (-2.360, 1.560)],
        'XC': [(2.325, .620), (1.9, .670), (1.43, .700), (.92, .722), (.32, .585), (0, .545), (-1.0, .535), (-2.06, .545), (-2.360, .600)],
        'ZC': [(2.325, 1.004), (2.1, 1.070), (1.9, 1.112), (1.43, 1.172), (.92, 1.224), (.32, 1.594), (.12, 1.632), (-.1, 1.652), (-1.0, 1.660), (-2.06, 1.642), (-2.360, 1.610)],
        'ZT': [(2.325, 1.022), (2.2, 1.064), (2.05, 1.110), (1.9, 1.142), (1.7, 1.174), (1.5, 1.198), (1.2, 1.226), (.92, 1.244), (.32, 1.616), (.12, 1.658), (-.1, 1.678), (-.7, 1.690), (-1.3, 1.690), (-2.06, 1.672), (-2.360, 1.636)],
    },
    FLANK=((.030, 0), (.006, .22), (0, .50), (.012, .78), (.046, .93)),
    PLAN_NOSE=pchip([(0, .83), (.02, .870), (.06, .908), (.13, .942), (.25, .968), (.45, .990), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .925), (.02, .952), (.06, .974), (.14, .990), (.3, 1)]), BULGE={'nose': .085, 'tail': .032},
    NOSE_AT=pchip([(.33, .110), (.38, .060), (.44, .018), (.52, 0), (.72, 0), (.775, .034), (.90, .046), (.97, .046), (1.03, .040)]),
    TAIL_AT=pchip([(.36, .110), (.42, .055), (.50, .028), (.58, .010), (.66, 0), (.765, 0), (.80, .046), (1.1, .048), (1.2, .062), (1.3, .122), (1.4, .197), (1.5, .280), (1.6, .372), (1.69, .460)]),
    LEAN_FROM={'nose': 1.6, 'tail': 1.2}, DARK_FOOT=True)
# What differs in the pieces, all read off the sheets. DOOR: the front door's front and rear edge (public/acts.js doors); lamp, glass, amber: the
# head lamp from the grille outwards by x, then along the wing by u; lights: (x, z, across, turned) of the round lights in it; grille: its bright
# frame; towers: the lamps up the rear pillars from the foot: (part, [(z, inner x, outer u)]); gate: the tailgate's lower edge.
P = {
    'Estate': kit.Numbers(n=ESTATE, DOOR=(.866, -.198),
        lamp=[('x', .446, .612, .690), ('x', .474, .612, .758), ('x', .640, .614, .768), ('u', 2.08, .616, .768), ('u', 1.905, .620, .766), ('u', 1.85, .725, .758)],
        glass=[('x', .462, .624, .680), ('x', .486, .624, .746), ('x', .640, .626, .756), ('u', 2.00, .630, .756)], amber=[('u', 2.035, .630, .755), ('u', 1.918, .634, .754), ('u', 1.872, .724, .748)],
        lights=((.524, .688, .104, 14), (.672, .692, .130, 34)),
        grille=[(-.355, .712), (-.335, .742), (.335, .742), (.355, .712), (.325, .575), (.292, .553), (-.292, .553), (-.325, .575)], slats=(.056, .112, .168, .224, .280), levels=(),
        towers=[('white', [(.688, .692, -2.212), (.752, .691, -2.212)]), ('tail', [(.758, .690, -2.212), (.90, .686, -2.206), (.962, .682, -2.200)]),
                ('tail', [(.970, .680, -2.196), (1.068, .655, -2.172)]), ('white', [(1.074, .653, -2.171), (1.172, .626, -2.140)]), ('tail', [(1.178, .625, -2.139), (1.27, .592, -2.108), (1.362, .552, -2.062)])],
        gate=[(.676, .930), (.685, .800), (.684, .640), (.668, .592), (.630, .566)], plate=(.745, .850), wiper=((0, .985), (.44, .990)),
        rails=(.535, 'black', ((.05, 0), (-.10, .050), (-.6, .060), (-1.2, .062), (-1.82, .054), (-1.95, 0))),
        mirror=(.788, .585, 1.030, .080, .060, ((.750, .665, .945), (.865, .620, .980)))),
    'SUV': kit.Numbers(n=SUV, DOOR=(.888, -.166),
        lamp=[('x', .505, .800, .910), ('x', .545, .800, .985), ('x', .700, .804, 1.006), ('u', 2.10, .808, 1.018), ('u', 1.972, .815, 1.028), ('u', 1.916, .975, 1.026)],
        glass=[('x', .520, .813, .905), ('x', .556, .813, .972), ('x', .700, .817, .993), ('u', 2.10, .821, 1.004), ('u', 1.985, .828, 1.015), ('u', 1.940, .955, 1.012)], amber=[('u', 2.058, .822, .860), ('u', 1.984, .828, .985), ('u', 1.950, .910, .995)],
        lights=((.588, .900, .118, 16), (.728, .902, .150, 34)),
        grille=[(-.430, .966), (-.402, 1.005), (.402, 1.005), (.430, .966), (.392, .800), (.362, .776), (-.362, .776), (-.392, .800)], slats=(.066, .198, .325), levels=(.834, .886, .940),
        towers=[('tail', [(.938, .668, -2.130), (1.10, .672, -2.146), (1.165, .670, -2.160)]), ('tail', [(1.165, .670, -2.160), (1.205, .666, -2.205), (1.31, .638, -2.195), (1.40, .610, -2.146), (1.50, .574, -2.064), (1.60, .536, -1.955)])],
        gate=[(.655, 1.190), (.662, .930), (.648, .750), (.600, .690)], plate=(.805, .910), wiper=((0, 1.250), (.50, 1.236)),
        rails=(.530, 'chrome', ((.215, 0), (.03, .058), (-.6, .070), (-1.2, .070), (-1.66, .060), (-1.80, 0))),
        mirror=(.790, .610, 1.272, .088, .076, ((.752, .690, 1.180), (.870, .650, 1.215)))),
}

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
STEP, TIPS = .34, (0, .02, .06, .13, .25)
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *((-1.90, -2.0) if n is SUV else ())]
def grow(cols, e): return [(k, a, lo - e, hi + e) for k, a, lo, hi in cols]

def details(s, surf, p):
    g, n = Geo(), p.n; tough = n is SUV
    front(s, surf, g, p, tough); flank(s, surf, g, p, tough); rear(s, surf, g, p, tough)
    if tough: kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'black', .345, .070)
    else: kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .310, .034)
    kit.mirrors(g, *p.mirror); kit.spoiler(s, g, .085 if not tough else .13, .020, .50); rails(surf, g, *p.rails)
    return g

def front(s, surf, g, p, tough):
    n = s.n
    # square head lamps: a dark edge, a bright bowl with two round lights, the indicator round the corner
    band(surf, g, 'black', wrap(surf, 1, 38, p.lamp), .003, 1, True); band(surf, g, 'seam' if tough else 'chrome', wrap(surf, 1, 38, p.glass), .007, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 38, p.amber), .012, 1, True)
    for x, z, w, a in p.lights: kit.round_light(surf, g, 1, x, z, w, a, .010, ('hub', 'head'), .012)
    # the upright grille on its own in the paint: a dark hollow, slats, a bright frame that stands out
    band(surf, g, 'black', flat(1, outline(p.grille)), .004); lo, hi = p.grille[4][1] - .010, p.grille[1][1] - .012; half = lambda z: p.grille[5][0] + (p.grille[3][0] - p.grille[5][0]) * (z - lo) / (hi - lo)
    for x in p.slats: band(surf, g, 'seam', flat(1, [(x - .006, lo + .010, hi), (x + .006, lo + .010, hi)]), .010, 1, True)
    for z in p.levels: x = half(z) - .02; band(surf, g, 'seam', flat(1, [(-x, z - .005, z + .005), (x, z - .005, z + .005)]), .010)
    rim(surf, g, 1, p.grille, .024, .024, 'chrome', both=False)
    if tough:
        # the dark bumper, higher at the corners, a slot over it, the intake and round fog lamps in it
        kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .33, .588), ('x', .405, .33, .588), ('x', .445, .33, .628), ('x', .70, .33, .632), ('u', 2.075, .345, .630), ('u', 1.995, .34, .522), ('u', 1.885, .32, .512)], .010)
        band(surf, g, 'black', flat(1, mirrored([(0, .640, .700), (.330, .640, .700), (.365, .668, .700)])), .005)
        for z in (.400, .436, .472): band(surf, g, 'hub', flat(1, [(-.44, z, z + .012), (.44, z, z + .012)]), .015)
        kit.round_light(surf, g, 1, .632, .448, .100, 22, .008, ('seam', 'white'), .015); q = .505
    else:
        # the bumper: a raised strip at each corner, a low intake with a square fog lamp beside it, the dark foot
        band(surf, g, 'paint', wrap(surf, 1, 38, [('x', .360, .508, .552), ('x', .640, .512, .556), ('u', 2.10, .518, .566), ('u', 1.84, .526, .568)]), .014, 1, True)
        band(surf, g, 'black', flat(1, mirrored([(0, .268, .388), (.415, .268, .388), (.460, .300, .386)])), .005)
        for z in (.302, .342): band(surf, g, 'hub', flat(1, [(-.43, z, z + .010), (.43, z, z + .010)]), .009)
        band(surf, g, 'black', wrap(surf, 1, 38, [('x', .545, .285, .388), ('x', .640, .285, .388), ('x', .715, .300, .384)]), .005, 1, True)
        band(surf, g, 'white', wrap(surf, 1, 38, [('x', .575, .302, .372), ('x', .690, .306, .372)]), .010, 1, True)
        kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .21, .258), ('x', .60, .21, .262), ('u', 2.12, .22, .300), ('u', 1.785, .20, .302)], .007); q = .408
    band(surf, g, 'white', flat(1, mirrored([(0, q, q + .100), (.255, q, q + .100)])), .020)
    # the bonnet: its V runs from the corners of the grille to the feet of the windscreen; its gap over the wing, the dark cowl
    x = p.grille[3][0] + .02; line(surf, g, [(x, n.NOSE - .05, 3), (x + .07, 1.95, 3), (.575, 1.45, 3), (.690, n.COWL + .08, 3)], DOWN, .016, 'seam' if tough else 'black')
    line(surf, g, side([(1.99, .772), (1.80, .828), (1.50, .878), (1.12, .908), (1.0, .962)] if not tough else [(1.91, 1.040), (1.70, 1.082), (1.45, 1.114), (1.04, 1.142), (.985, 1.225)]), SIDE, .009)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .065), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g, p, tough):
    n, (F, B) = s.n, p.DOOR; belt = lambda u: s.c['ZS'](u); a = n.AXLE - n.ARCH_R['front']; r = -n.AXLE + n.ARCH_R['rear']
    if tough:
        line(surf, g, side([(.815, belt(.8) - .004), (.868, 1.05), (F, .75), (F - .002, .50)]), SIDE); line(surf, g, side([(B - .046, belt(B) - .004), (B - .012, .90), (B, .70), (B, .50)]), SIDE)
        line(surf, g, side([(-1.213, belt(-1.2) - .004), (-1.196, 1.02), (-1.184, .87)]), SIDE)
        for y0, y1, z0, z1 in ((.855, B + .012, .748, .762), (B - .022, -.955, .764, .772)): line(surf, g, side([(y0, z0), (y1, z1)]), SIDE, .058, lift=.014)
        line(surf, g, side([(a + .02, .396), (0, .396), (r - .02, .396)]), SIDE, .190, lift=.008); line(surf, g, side([(F, .418), (B, .418), (-.90, .420)]), SIDE, .008, 'hub', .012)
        for y, z in ((-.022, 1.040), (-1.022, 1.056)): kit.handle(surf, g, y, z, long=.115)
        PIL = (((-.268, 1.190), (-.312, 1.628), .118), ((-.930, 1.202), (-.945, 1.628), .042), ((-1.225, 1.206), (-1.120, 1.628), .165))
    else:
        line(surf, g, side([(.828, belt(.8) - .004), (.862, .80), (F, .60), (F, .42), (F - .016, .262)]), SIDE); line(surf, g, side([(B - .047, belt(B) - .004), (B - .010, .78), (B, .62), (B - .002, .40), (B - .012, .262)]), SIDE)
        line(surf, g, side([(-1.180, belt(-1.2) - .004), (-1.186, .90), (-1.150, .765), (-1.090, .650), (-1.020, .500), (-.985, .390), (-.972, .285), (-.940, .262)]), SIDE)
        for y0, y1, z0, z1 in ((1.0, F + .010, .570, .572), (F - .010, B + .010, .572, .580), (B - .010, -1.0, .580, .592)):
            line(surf, g, side([(y0, z0), (y1, z1)]), SIDE, .050, 'paint', .014)
        line(surf, g, side([(a + .02, .248), (r - .02, .248)]), SIDE, .108, lift=.006); line(surf, g, side([(F - .02, .258), (-.94, .258)]), SIDE, .008, 'hub', .010)
        line(surf, g, side([(1.80, .610), (1.70, .612)]), SIDE, .009); line(surf, g, side([(-1.56, .660), (-2.19, .676)]), SIDE, .009)
        for y, z in ((-.066, .832), (-1.012, .842)):
            band(surf, g, 'black', [((3, y + e, z - h), (3, y + e, z + h), SIDE) for e, h in ((-.090, .022), (-.070, .036), (.070, .036), (.090, .022))], .004, 1, True)
            band(surf, g, 'paint', [((3, y + e, z + .002), (3, y + e, z + .026), SIDE) for e in (-.080, .074)], .018, 1, True)
        PIL = (((-.268, .954), (-.330, 1.335), .118), ((-.905, .966), (-.945, 1.335), .036), ((-1.172, .970), (-1.135, 1.335), .135))
    # on the glass: the dark pillars, a dark edge all round it (bright on the SUV), the corner behind the mirror
    for q0, q1, w in PIL: line(surf, g, side([q0, q1]), SIDE, w, lift=.004)
    stops = kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS); mat = 'chrome' if tough else 'black'; w = .015 if tough else .020
    kit.window_edge(s, g, stops, w, .007, mat); kit.window_edge(s, g, [u for u in stops if not tough or u > -1.95], w, .007, mat, top=False)
    if tough:                                                # its last corner bends forwards at the foot
        band(surf, g, 'paint', [((3, y, 1.180), (3, y, z), SIDE) for y, z in ((-1.950, 1.200), (-1.995, 1.262), (-2.004, 1.290), (-2.050, 1.296))], .006, 1, True)
        line(surf, g, side([(-1.88, 1.210), (-1.945, 1.212), (-1.990, 1.250), (-2.000, 1.290)]), SIDE, .017, 'chrome', .012)
    else: line(surf, g, side([(-2.105, .975), (-2.060, 1.15), (-2.006, 1.322)]), SIDE, .040, lift=.006)
    x = .60; line(surf, g, side([(x, belt(x)), (x - .02, belt(x) + .15)]), SIDE, .03, lift=.004)

def rear(s, surf, g, p, tough):
    for mat, rows in p.towers: band(surf, g, mat, tower(surf, -1, 42, rows), .009, 1, True)
    rows = [r for _, q in p.towers for r in q]; band(surf, g, 'black', tower(surf, -1, 42, [(z + (-.010 if i == 0 else .008 if i == len(rows) - 1 else 0), x - .012, u + .012) for i, (z, x, u) in enumerate(rows) if i == 0 or z > rows[i - 1][0] + .02]), .003, 1, True)
    if tough: band(surf, g, 'white', flat(-1, [(.684, .958, 1.098), (.798, .958, 1.092)]), .015, 1, True)
    # the tailgate: its edge inside the lamps, the plate under a bar, the wiper
    line(surf, g, [(x, -3.7, z) for x, z in p.gate] + [(0, -3.7, p.gate[-1][1])], BACK); lo, hi = p.plate
    band(surf, g, 'black', flat(-1, mirrored([(0, lo - .012, hi + .012), (.275, lo - .012, hi + .012)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, lo, hi), (.255, lo, hi)])), .009)
    line(surf, g, [(x, -3.7, z) for x, z in ((-.66, .925), (.66, .925))] if tough else [(-.68, -3.7, .664), (.68, -3.7, .664)], BACK, .008, both=False)
    line(surf, g, [(x, -3.7, z) for x, z in p.wiper], BACK, .020, lift=.012, both=False)
    if tough:                                                # the dark bumper steps up under the lamps
        kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .40, .660), ('x', .600, .40, .660), ('x', .655, .40, .796), ('x', .780, .41, .798), ('u', -2.265, .43, .796), ('u', -2.115, .40, .784), ('u', -2.092, .39, .600), ('u', -1.90, .345, .545)], .010)
        band(surf, g, 'tail', flat(-1, [(.680, .664, .714), (.840, .664, .712)]), .016, 1, True); line(surf, g, [(-.69, -3.7, .40), (-.66, -3.7, .505), (.66, -3.7, .505), (.69, -3.7, .40)], BACK, .010, 'hub', .013, False)
        kit.pipes(surf, g, (-.520, -.426), .400, .082, s.n.TAIL + .02)
    else:
        kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .285, .384), ('x', .66, .285, .384), ('u', -2.20, .275, .376), ('u', -1.765, .225, .332)], .007)
        kit.pipes(surf, g, (-.588, -.508), .292, .070, s.n.TAIL + .02)

def rails(surf, g, edge, mat, pts):
    for m in (1, -1):
        rows = []
        for y, h in pts:
            x = m * edge; z = surf.hit((x, y, 3), DOWN)[0].z + h
            rows.append([(x - .020, y, z - .010), (x + .020, y, z - .010), (x + .015, y, z + .022), (x - .015, y, z + .022)])
        slab(g, rows, mat)
        y = -1.14; z = surf.hit((m * edge, y, 3), DOWN)[0].z; pane_ = [(m * edge + e * m, y + o, h) for e, o, h in ((.012, .045, z - .02), (.012, -.045, z - .02), (.012, -.035, z + .06), (.012, .035, z + .06))]
        g.face([g.add(v) for v in pane_], 'black', out=(m, 0, 0)); g.face([g.add((x - m * .024, y, z)) for x, y, z in pane_], 'black', out=(-m, 0, 0))

def far(surf, lod, p):
    g, n = Geo(), p.n; tough = n is SUV; f, r = surf.hit((.1, 3, .55), BACK_ON)[0].y, surf.hit((.1, -3, .60), BACK)[0].y
    L = p.lamp; lo, hi = L[2][2], L[2][3]
    kit.corner(surf, g, 1, [('x', L[0][1], lo, hi - .015), ('x', .69, lo, hi - .004), ('u', L[3][1] + .03, lo, hi)], 'head'); kit.corner(surf, g, 1, [('u', L[3][1] + .03, lo, hi), ('u', L[4][1] - .02, lo + .02, hi)], 'amber')
    # the lamps up the rear pillars: a broad foot and a narrow one beside the window
    rows = [q for _, k in p.towers for q in k]
    def on(x, z):                                            # the plainest body is a little narrower at the top
        while not (q := surf.hit((x, -3.7, z), BACK)[0]): x -= .01; z -= .004
        return tuple(q)
    def up(a, b, mat):
        P = [on(x, z) for z, x, _ in (a, b)]; O = [surf.hit((3, u, z), SIDE)[0] for z, _, u in (b, a)]
        P += [(max(o.x, q[0] + .05), o.y, o.z) for o, q in zip(O, (P[1], P[0]))]; pane(g, P, mat, (.62, -.72, .12), surf, .014)
    if tough: up(rows[0], (1.17, .670, -2.17), 'tail'); up((1.18, .668, -2.19), rows[-1], 'tail')
    else: up((.76, .690, -2.212), (.965, .682, -2.20), 'tail'); up((.975, .680, -2.196), rows[-1], 'tail')
    if lod == 1 and not tough: up(rows[0], (.752, .691, -2.212), 'white')
    # the bright grille with its dark hollow; the dark foot, high on the SUV; the rails
    G = p.grille
    def across(y, way, a, b, lo, hi, mat): g.face([g.add(v) for v in ((-a, y, lo), (a, y, lo), (b, y, hi), (-b, y, hi))], mat, out=(0, way, 0))
    for e, mat, gap in ((0, 'chrome', .010), (.028, 'black', .018)): across(f + gap, 1, G[5][0] - e, G[3][0] - e, G[5][1] + e, G[1][1] - e, mat)
    a, z0, z1 = n.AXLE - n.ARCH_R['front'], (.30 if tough else .19), (.49 if tough else .30)
    if tough: across(f + .012, 1, .74, .74, .35, .61, 'black'); across(r - .012, -1, .82, .82, .42, .70, 'black')
    elif lod == 1: pane(g, [(0, r, .29), (.80, r + .02, .29), (.80, r + .02, .384), (0, r, .384)], 'black', (0, -1, 0), surf); pane(g, [(0, f, .27), (.44, f, .27), (.44, f, .388), (0, f, .388)], 'black', (0, 1, 0), surf)
    if tough or lod == 1: pane(g, [(.94, a, z0), (.94, -a, z0), (.94, -a, z1), (.94, a, z1)], 'black', (1, 0, 0), surf, .006)
    if lod == 1:
        q, w = p.plate; pane(g, [(0, r, q), (.255, r, q), (.255, r, w), (0, r, w)], 'white', (0, -1, 0), surf)
        x, mat, pts = p.rails
        z = surf.hit((x, -.8, 3), DOWN)[0].z; y0, y1 = pts[1][0], pts[-2][0]
        for m in (1, -1): g.face([g.add(v) for v in ((m * x, y0 + .13, z - .02), (m * x, y1 - .12, z - .02), (m * x, y1, z + .075), (m * x, y0, z + .075))], mat, out=(m, 0, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .20 if not tough else .31); return g

# ------------------------------------------------------------------------------------------------------------- build
def build(p):
    if isinstance(p, str): p = P[p]
    n = p.n; s = Shape(n); tough = n is SUV
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 20); full.extend(details(s, Body(full), p))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .05, 'tail': .012}, 'DARK_FOOT': False}); last = -1.90 if tough else n.DLO_REAR; keys = [n.COWL, n.WS_TOP, last]
    l1 = plain(kit.cut(kit.loft(q, s, 1.5, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=[*keys, *((n.DLO_REAR,) if tough else ())]), n, 6)); l1.extend(far(Body(l1), 1, p))
    s.dlo_rear = last
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2, p))
    wheel = kit.wheel(n.TYRE_R, .238, None, (.028, .027), .295, 8) if not tough else kit.wheel(n.TYRE_R, .266, None, (.044, .040), .335, 6)
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': wheel}

def main():
    o = kit.options(); p = P[o.get('body', 'Estate')]
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(p), [''], p.n)

if __name__ == '__main__': main()
