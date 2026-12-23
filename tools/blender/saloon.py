# B1819, B1904: two family cars in one manner, made in Blender from code after two sheets of side, front and rear views: the big four-door saloon
# ('Saloon') and the estate of the smaller one ('Wagon'), the cars of the north's taxi ranks and company yards from about 2005-2013. Both are known by
# an upright grille of bright ribs in a bright frame that stands on its own in the paint, two creases from its corners up the bonnet, and rear lamps
# of a red C round a white field. The Saloon has a bright line all round its side glass, that ends in a round, and a long low boot; the Wagon black
# strips along its doors and round its bumpers, black roof rails and a rear window that leans. No maker's name, badge or logo anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/saloon.py -- \
#       --body Saloon --out public/models/saloon.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#   ... --body Wagon --out public/models/wagon.glb
#
# A file for each, as their wheels differ. The tools are carkit.py's; here are the numbers and what only these two have.
# The Saloon: 4.78 m long, wheelbase 2.72 (the real one times .986); the Wagon as the real one: 4.57 and 2.58.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, around, flat, mirrored, wrap, tower, outline, rim, pane, to_object, from_object, remove

# ----------------------------------------------------------------------------------------------------------- numbers
# (u, value), the front first; x are half widths
RW = (-1.19, -1.84)                                         # top and foot of the Saloon's rear window
SALOON = kit.Numbers(
    NOSE=2.315, TAIL=-2.350,                                # with the BULGE of both ends 4.78 m long
    TRACK=.79, AXLE=1.36, TYRE_R=.335, ARCH_R={'front': .372, 'rear': .372},   # public/tyres.js wheelSpots.Saloon
    COWL=.87, WS_TOP=.30, DLO_FRONT=.87, DLO_REAR=-1.30, REAR_GLASS=RW,
    T={
        'ZB': [(2.315, .245), (2.0, .205), (1.36, .185), (0, .180), (-1.36, .190), (-1.75, .212), (-2.350, .262)],
        'W': [(2.315, .888), (1.9, .900), (1.36, .907), (.87, .904), (0, .902), (-1.0, .904), (-1.36, .907), (-1.9, .902), (-2.350, .890)],
        'WS': [(2.315, .808), (1.9, .822), (1.36, .820), (.87, .792), (.3, .780), (-1.0, .782), (-1.30, .790), (-1.84, .806), (-2.350, .790)],
        'ZS': [(2.315, .715), (2.1, .770), (1.9, .810), (1.36, .866), (1.1, .894), (.87, .942), (.4, .962), (-.2, .984), (-1.0, .996), (-1.30, .998), (-1.84, .975), (-2.350, .930)],
        'XE': [(2.315, .765), (1.9, .780), (1.36, .785), (.87, .772), (.30, .634), (0, .606), (-.6, .600), (-1.0, .618), (-1.22, .670), (-1.30, .712), (-1.5, .752), (-1.84, .782), (-2.350, .765)],
        'ZE': [(2.315, .755), (2.1, .808), (1.9, .848), (1.36, .902), (1.1, .930), (.87, .982), (.30, 1.300), (.10, 1.346), (-.2, 1.366), (-.6, 1.360), (-1.0, 1.315), (-1.12, 1.272), (-1.22, 1.205), (-1.30, 1.090), (-1.5, 1.050), (-1.84, 1.012), (-2.350, .962)],
        'XC': [(2.315, .600), (1.9, .650), (1.36, .690), (.87, .716), (.30, .545), (0, .520), (-.6, .515), (-1.0, .525), (-1.19, .540), (-1.84, .648), (-2.350, .640)],
        'ZC': [(2.315, .782), (2.1, .846), (1.9, .888), (1.36, .954), (.87, 1.008), (.30, 1.350), (.12, 1.384), (-.2, 1.406), (-.7, 1.404), (-1.0, 1.384), (-1.19, 1.340), (-1.84, 1.058), (-2.1, 1.036), (-2.350, 1.014)],
        'ZT': [(2.315, .796), (2.25, .814), (2.15, .850), (2.05, .880), (1.9, .912), (1.7, .944), (1.5, .968), (1.2, .998), (.87, 1.030), (.30, 1.374), (.15, 1.406), (0, 1.424), (-.4, 1.440), (-.8, 1.430), (-1.0, 1.410), (-1.19, 1.368), (-1.84, 1.090), (-2.0, 1.072), (-2.15, 1.062), (-2.350, 1.046)],
    },
    FLANK=((.030, 0), (.004, .22), (0, .52), (.007, .70), (.028, .84)),        # a crease high along the doors
    PLAN_NOSE=pchip([(0, .775), (.02, .825), (.06, .876), (.13, .920), (.25, .956), (.45, .986), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .900), (.02, .932), (.06, .960), (.14, .982), (.3, .996), (.5, 1)]), BULGE={'nose': .080, 'tail': .040},
    NOSE_AT=pchip([(.20, .140), (.25, .036), (.30, .008), (.35, .020), (.42, .016), (.45, 0), (.55, 0), (.575, .022), (.65, .040), (.70, .058), (.75, .086), (.80, .124)]),
    TAIL_AT=pchip([(.27, .120), (.31, .070), (.36, .044), (.42, .018), (.50, .006), (.60, 0), (.66, .042), (.72, .056), (.80, .062), (.90, .068), (1.0, .084), (1.05, .100)]),
    LEAN_FROM={'nose': 1.6, 'tail': .45})
SALOON.T.update({k: straight(SALOON.T[k], *RW) for k in ('XC', 'ZC', 'ZT')})
WAGON = kit.Numbers(
    NOSE=2.210, TAIL=-2.255,                                # 4.57 m long
    TRACK=.775, AXLE=1.29, TYRE_R=.32, ARCH_R={'front': .372, 'rear': .372},   # wheelSpots.Wagon
    COWL=.87, WS_TOP=.29, DLO_FRONT=.76, DLO_REAR=-2.0,
    T={
        'ZB': [(2.210, .230), (1.9, .200), (1.29, .180), (0, .180), (-1.29, .190), (-1.67, .206), (-2.255, .238)],
        'W': [(2.210, .876), (1.9, .888), (1.29, .896), (.87, .893), (0, .891), (-1.0, .893), (-1.29, .896), (-1.9, .891), (-2.255, .878)],
        'WS': [(2.210, .800), (1.9, .812), (1.29, .806), (.76, .786), (.3, .776), (-1.0, .776), (-2.0, .778), (-2.255, .766)],
        'ZS': [(2.210, .690), (2.0, .770), (1.8, .800), (1.29, .862), (1.0, .905), (.76, .936), (.4, .954), (0, .968), (-1.0, .990), (-2.0, 1.000), (-2.255, .992)],
        'XE': [(2.210, .755), (1.9, .772), (1.29, .775), (.87, .765), (.76, .742), (.29, .612), (0, .586), (-1.0, .582), (-1.78, .600), (-1.93, .682), (-2.0, .744), (-2.12, .700), (-2.255, .622)],
        'ZE': [(2.210, .735), (2.0, .806), (1.8, .838), (1.29, .900), (1.0, .940), (.87, .962), (.76, .985), (.6, 1.080), (.29, 1.262), (.12, 1.322), (-.1, 1.342), (-1.0, 1.350), (-1.5, 1.338), (-1.78, 1.316), (-1.93, 1.150), (-2.0, 1.040), (-2.12, 1.180), (-2.255, 1.330)],
        'XC': [(2.210, .580), (1.9, .630), (1.29, .675), (.87, .700), (.29, .530), (0, .508), (-1.0, .502), (-2.255, .540)],
        'ZC': [(2.210, .775), (2.0, .846), (1.8, .882), (1.29, .940), (.87, .976), (.29, 1.318), (.12, 1.356), (-.1, 1.382), (-1.0, 1.392), (-1.8, 1.376), (-2.255, 1.356)],
        'ZT': [(2.210, .790), (2.1, .826), (2.0, .862), (1.8, .902), (1.6, .930), (1.4, .954), (1.2, .970), (.87, .994), (.29, 1.342), (.12, 1.386), (0, 1.406), (-.4, 1.430), (-1.2, 1.430), (-1.8, 1.410), (-2.255, 1.386)],
    },
    FLANK=((.028, 0), (.004, .20), (0, .50), (.012, .72), (.034, .87)),
    PLAN_NOSE=pchip([(0, .80), (.02, .845), (.06, .890), (.13, .930), (.25, .962), (.45, .988), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .915), (.02, .944), (.06, .968), (.14, .986), (.3, .997), (.5, 1)]), BULGE={'nose': .078, 'tail': .032},
    NOSE_AT=pchip([(.20, .130), (.25, .054), (.30, .016), (.40, .020), (.45, .004), (.54, 0), (.60, .042), (.65, .054), (.70, .082), (.75, .112), (.80, .150)]),
    TAIL_AT=pchip([(.25, .110), (.30, .060), (.35, .036), (.45, .014), (.55, 0), (.60, .014), (.66, .040), (.80, .050), (.95, .062), (1.0, .080), (1.1, .140), (1.2, .212), (1.3, .296), (1.35, .345)]),
    LEAN_FROM={'nose': 1.6, 'tail': 1.0})
# What differs in the pieces, all read off the sheets. DOOR: the front door's front and rear edge (public/acts.js doors); lamp, glass, amber: the
# head lamp from the grille outwards by x, then along the wing by u; lights: (x, z, across, turned) of its round lights; grille: its bright frame,
# ribs: where its bars stand; tail, white: the rear lamp from the foot (z, inner x, outer u) and its white field; gate: the lid's edge down the back.
P = {
    'Saloon': kit.Numbers(n=SALOON, DOOR=(.935, -.162),
        lamp=[('x', .458, .643, .664), ('x', .508, .636, .786), ('x', .660, .627, .802), ('u', 2.10, .630, .806), ('u', 1.96, .660, .808), ('u', 1.835, .768, .800)],
        glass=[('x', .474, .654, .668), ('x', .516, .648, .774), ('x', .660, .639, .790), ('u', 2.10, .642, .794), ('u', 1.97, .672, .796), ('u', 1.865, .752, .790)], amber=[('u', 2.030, .690, .782), ('u', 1.950, .706, .784)],
        lights=((.556, .722, .092, 14), (.672, .728, .134, 30)),
        grille=[(-.424, .770), (-.396, .806), (.396, .806), (.424, .770), (.368, .625), (.290, .565), (-.290, .565), (-.368, .625)], ribs=(.023, .069, .115, .161, .207, .253, .299, .345),
        tail=[(.755, .566, -2.114), (.850, .592, -2.110), (.905, .604, -2.122), (.940, .612, -2.155), (.968, .620, -2.225)], white=[(.592, .812, .890), (.700, .812, .894), (.732, .832, .876)],
        gate=[(.640, 1.045), (.622, .985), (.592, .860), (.556, .730), (.528, .678), (.470, .654)], plate=(.735, .840),
        mirror=(.752, .610, 1.074, .078, .060, ((.725, .690, .980), (.835, .645, 1.018)))),
    'Wagon': kit.Numbers(n=WAGON, DOOR=(.870, -.197),
        lamp=[('x', .394, .612, .638), ('x', .456, .612, .764), ('x', .640, .617, .768), ('u', 2.03, .624, .776), ('u', 1.880, .628, .768), ('u', 1.775, .631, .652)],
        glass=[('x', .412, .623, .640), ('x', .466, .623, .752), ('x', .640, .628, .756), ('u', 2.03, .635, .764), ('u', 1.888, .639, .756), ('u', 1.798, .642, .656)], amber=[('u', 1.935, .650, .752), ('u', 1.882, .652, .748), ('u', 1.822, .654, .686)],
        lights=((.514, .690, .104, 10), (.650, .694, .122, 28)),
        grille=[(-.384, .756), (-.362, .790), (.362, .790), (.384, .756), (.338, .616), (.304, .588), (-.304, .588), (-.338, .616)], ribs=(.022, .066, .110, .154, .198, .242, .286, .322),
        tail=[(.680, .612, -2.112), (.800, .620, -2.105), (.910, .626, -2.105), (.955, .630, -2.124), (.992, .634, -2.168)], white=[(.640, .776, .908), (.725, .778, .906), (.746, .792, .880)],
        gate=[(.636, 1.004), (.632, .890), (.616, .710), (.600, .645), (.560, .610)], plate=(.755, .860),
        mirror=(.752, .580, 1.046, .076, .058, ((.728, .660, .952), (.835, .615, .990)))),
}

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
STEP, TIPS = .34, (0, .02, .06, .13, .25)
def side(pts): return [(3, y, z) for y, z in pts]
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *((*RW, -1.12, -1.22) if n is SALOON else (n.DLO_FRONT, -1.78, -1.93))]

def details(s, surf, p):
    g, n = Geo(), p.n; saloon = n is SALOON
    front(s, surf, g, p, saloon); flank(s, surf, g, p, saloon); rear(s, surf, g, p, saloon)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .310, .034); kit.mirrors(g, *p.mirror)
    if not saloon: kit.spoiler(s, g, .085, .020, .46); kit.rails(surf, g, .478, 'black', ((.02, 0), (-.16, .046), (-.6, .052), (-1.2, .052), (-1.55, .046), (-1.76, 0)))
    return g

def front(s, surf, g, p, saloon):
    n = s.n
    # head lamps: a dark edge, a bright bowl with two round lights, the indicator at the corner
    band(surf, g, 'black', wrap(surf, 1, 38, p.lamp), .003, 1, True); band(surf, g, 'chrome', wrap(surf, 1, 38, p.glass), .007, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 38, p.amber), .012, 1, True)
    for x, z, w, a in p.lights: kit.round_light(surf, g, 1, x, z, w, a, .010, ('hub', 'head'), .012)
    # the grille: a dark hollow, bright upright ribs, a bright frame that stands out, thickest at the top
    G = p.grille; band(surf, g, 'black', flat(1, outline(G)), .004); lo, hi = G[5][1] + .012, G[1][1] - .020
    for x in (m * x for x in p.ribs for m in (1, -1)):       # three flat pieces each, not laid on the body: there are many
        foot = lo + max(0, (abs(x) - G[5][0] + .01) / (G[3][0] - G[5][0])) * (hi - lo); Q = [(surf.hit((x, 3, z), BACK_ON)[0].y + .015, z) for z in (foot, (2 * foot + hi) / 3, (foot + 2 * hi) / 3, hi)]
        for (y0, z0), (y1, z1) in zip(Q, Q[1:]): g.face([g.add(v) for v in ((x - .005, y0, z0), (x + .005, y0, z0), (x + .005, y1, z1), (x - .005, y1, z1))], 'chrome', out=(0, 1, 0))
    rim(surf, g, 1, G, .024, .026, 'chrome', both=False); band(surf, g, 'chrome', flat(1, [(-G[1][0] + .01, G[1][1] - .034, G[1][1] - .010), (G[1][0] - .01, G[1][1] - .034, G[1][1] - .010)]), .024)
    if saloon:
        # a broad low intake, a fog lamp in a dark hollow at each corner
        band(surf, g, 'black', flat(1, mirrored([(0, .282, .424), (.500, .284, .424), (.530, .400, .424)])), .005)
        for z in (.318, .352, .386): band(surf, g, 'hub', flat(1, [(-.50, z, z + .009), (.50, z, z + .009)]), .010)
        band(surf, g, 'black', wrap(surf, 1, 38, [('x', .585, .300, .414), ('x', .700, .302, .414), ('u', 2.10, .312, .410), ('u', 2.015, .322, .372)]), .005, 1, True)
        band(surf, g, 'white', wrap(surf, 1, 38, [('x', .602, .312, .402), ('x', .700, .314, .402), ('u', 2.12, .322, .398)]), .010, 1, True); q = .448
    else:
        # the black strip round the bumper, the intake with the fog lamps in its ends
        kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .464, .520), ('x', .60, .468, .526), ('u', 2.05, .480, .545), ('u', 1.775, .488, .545)], .013)
        kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .268, .394), ('x', .50, .270, .395), ('x', .66, .288, .398), ('u', 2.085, .320, .402)], .005)
        for z in (.306, .346): band(surf, g, 'hub', flat(1, [(-.49, z, z + .010), (.49, z, z + .010)]), .010)
        band(surf, g, 'white', wrap(surf, 1, 38, [('x', .532, .284, .384), ('x', .620, .290, .386), ('x', .686, .318, .388)]), .010, 1, True); q = .432
    band(surf, g, 'white', flat(1, mirrored([(0, q, q + .100), (.255, q, q + .100)])), .020)
    # the bonnet: creases from the grille's corners to the windscreen, a fold on each side of the middle, its gap over the wing, the dark cowl
    x = G[3][0]; line(surf, g, [(x + .01, n.NOSE - .06, 3), (x + .07, 1.95, 3), (.565, 1.45, 3), (.672, n.COWL + .08, 3)], DOWN, .012)
    line(surf, g, [(.085, n.NOSE - .10, 3), (.140, n.COWL + .16, 3)], DOWN, .008)
    if saloon: line(surf, g, side([(1.97, .808), (1.80, .848), (1.50, .884), (1.10, .914), (.985, .968)]), SIDE, .009)
    else: line(surf, g, [(.700, 1.93, 3), (.722, 1.50, 3), (.732, 1.15, 3), (.722, .96, 3)], DOWN, .009)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .065), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)

def flank(s, surf, g, p, saloon):
    n, (F, B) = s.n, p.DOOR; belt = lambda u: s.c['ZS'](u); a = n.AXLE - n.ARCH_R['front']; r = -n.AXLE + n.ARCH_R['rear']
    if saloon:
        line(surf, g, side([(.855, belt(.855) - .004), (.906, .870), (.930, .720), (F, .500), (.914, .304)]), SIDE); line(surf, g, side([(-.214, belt(-.2) - .004), (-.190, .860), (B, .640), (B, .480), (-.170, .304)]), SIDE)
        line(surf, g, side([(-1.268, .990), (-1.200, .880), (-1.100, .690), (-1.000, .500), (-.930, .370), (-.870, .316), (-.790, .302)]), SIDE)
        line(surf, g, side([(a + .02, .288), (-.80, .290), (r - .02, .312)]), SIDE, .016, 'hub', .010); line(surf, g, side([(a + .02, .214), (r - .02, .214)]), SIDE, .046, lift=.006)
        line(surf, g, side([(.925, .464), (-.155, .474)]), SIDE, .014, 'paint', .012); line(surf, g, side([(-.170, .474), (-.945, .486)]), SIDE, .014, 'paint', .012)
        line(surf, g, side([(1.86, .716), (1.62, .642)]), SIDE, .009); line(surf, g, side([(-1.600, .672), (-1.70, .682), (-2.03, .697), (-2.095, .745)]), SIDE, .009)
        PIL = (((-.226, .986), (-.284, 1.366), .150), ((-.918, .996), (-.958, 1.330), .070)); Hs = ((-.036, .836), (-1.004, .850))
    else:
        line(surf, g, side([(.812, .945), (.855, .865), (F, .700), (.864, .500), (.832, .288)]), SIDE); line(surf, g, side([(-.234, belt(-.2) - .004), (-.210, .860), (B, .690), (B, .480), (-.206, .288)]), SIDE)
        line(surf, g, side([(-1.176, belt(-1.2) - .004), (-1.182, .920), (-1.155, .825), (-1.070, .700), (-.980, .585), (-.900, .450), (-.840, .350), (-.780, .300), (-.700, .288)]), SIDE)
        line(surf, g, side([(a + .02, .284), (r - .02, .284)]), SIDE, .009); line(surf, g, side([(a + .02, .200), (r - .02, .200)]), SIDE, .030, lift=.006)
        for y0, y1, z0, z1 in ((.832, B + .010, .537, .546), (B - .010, -.925, .546, .553)): line(surf, g, side([(y0, z0), (y1, z1)]), SIDE, .056, lift=.014)
        line(surf, g, side([(1.77, .632), (1.56, .632)]), SIDE, .009); line(surf, g, side([(-1.500, .655), (-2.10, .667)]), SIDE, .009)
        PIL = (((-.232, .972), (-.294, 1.345), .135), ((-.888, .990), (-.922, 1.350), .072), ((-1.196, .992), (-1.122, 1.350), .115)); Hs = ((-.066, .840), (-1.008, .862))
    for y, z in Hs: kit.handle(surf, g, y, z, 'paint')
    # on the glass: the dark pillars, the corner behind the mirror, the edge all round it, bright on the Saloon
    for q0, q1, w in PIL: line(surf, g, side([q0, q1]), SIDE, w, lift=.004)
    stops = kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS); kit.window_edge(s, g, stops, .021, .007, 'chrome' if saloon else 'black')
    if saloon:                                               # the last corner of the glass is round: it bends forwards at the foot
        line(surf, g, side([(-1.292, 1.090), (-1.284, 1.045), (-1.258, .998)]), SIDE, .022, 'chrome', .012)
        band(surf, g, 'paint', [((3, y, .985), (3, y, z), SIDE) for y, z in ((-1.264, 1.000), (-1.290, 1.045), (-1.312, 1.090))], .006, 1, True)
    x = .60; line(surf, g, side([(x, belt(x)), (x - .02, belt(x) + .13)]), SIDE, .03, lift=.004)

def rear(s, surf, g, p, saloon):
    # the lamps: a dark edge, a red C open to the middle, a white field in it
    t = p.tail; band(surf, g, 'black', tower(surf, -1, 42, [(z + (-.010 if i == 0 else .009 if i == len(t) - 1 else 0), x - .010, u + .011) for i, (z, x, u) in enumerate(t)]), .003, 1, True)
    band(surf, g, 'tail', tower(surf, -1, 42, t), .008, 1, True); band(surf, g, 'white', flat(-1, p.white), .013, 1, True)
    # the lid between them: its edge, the plate
    line(surf, g, [(x, -3.7, z) for x, z in p.gate] + [(0, -3.7, p.gate[-1][1])], BACK); lo, hi = p.plate
    band(surf, g, 'black', flat(-1, mirrored([(0, lo - .012, hi + .012), (.272, lo - .012, hi + .012)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, lo, hi), (.255, lo, hi)])), .009)
    if saloon:
        line(surf, g, [(.648, RW[1] - .03, 3), (.652, -2.00, 3), (.646, -2.24, 3)], DOWN); line(surf, g, [(-.62, -3.7, .938), (.62, -3.7, .938)], BACK, .007, both=False)
        band(surf, g, 'tail', [((x, RW[0] - .065, 0), (x, RW[0] - .030, 0), DOWN) for x in (-.13, .13)], .006)
        band(surf, g, 'black', [((x, RW[1] - .010, 0), (x, RW[1] + .024, 0), DOWN) for x in (-.62, -.3, 0, .3, .62)], .004)
        band(surf, g, 'tail', wrap(surf, -1, 42, [('x', .515, .380, .404), ('x', .700, .378, .404), ('x', .755, .384, .404)]), .006, 1, True)
        kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .268, .298), ('x', .60, .268, .298), ('u', -2.10, .250, .282), ('u', -1.755, .222, .250)], .006)
        kit.pipes(surf, g, (-.575, -.488), .272, .074, s.n.TAIL + .055)
    else:
        kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .516, .573), ('x', .66, .516, .573), ('u', -2.17, .512, .578), ('u', -1.765, .508, .570)], .013)
        band(surf, g, 'tail', flat(-1, [(.462, .288, .318), (.685, .288, .316)]), .006, 1, True)
        kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .244, .272), ('x', .60, .244, .272), ('u', -2.02, .236, .262), ('u', -1.690, .214, .238)], .006)
        kit.pipes(surf, g, (-.575, -.497), .250, .068, s.n.TAIL + .075)

def lamp(surf, g, mat, axis, cols, lift=.055):
    """A lamp of a plainer body: flat panes just over the corner, not a piece of its surface (as in car.py)."""
    rows = []
    for lo, hi, d in around(surf, axis, cols):
        off = Vector(d) * -lift; rows.append((Vector(lo) + off, Vector(hi) + off))
    for m in (1, -1):
        for (a, b), (c, e) in zip(rows, rows[1:]):
            g.face([g.add((v.x * m, v.y, v.z)) for v in (a, c, e, b)], mat, out=(m * .5, axis[2], 0))

def far(surf, lod, p):
    g, n = Geo(), p.n; saloon = n is SALOON; f, r = max(surf.hit((x, 3, z), BACK_ON)[0].y for x in (.001, .1, .2, .4) for z in (.48, .52, .58, .64)), min(surf.hit((x, -3, z), BACK)[0].y for x in (.001, .1, .2, .4) for z in (.52, .56))
    L, t = p.lamp, p.tail; lo, hi = L[2][2], L[2][3]
    kit.corner(surf, g, 1, [('x', L[0][1] + .02, lo, hi - .02), ('x', .68, lo, hi - .004), ('u', L[4][1] - .03, lo + .02, hi)], 'head', .035, .12)
    C = [('x', t[1][1], t[0][0], t[-1][0] - .012), ('x', .70, t[0][0], t[-1][0] - .012), ('u', t[1][2], t[0][0], t[3][0])]; kit.corner(surf, g, -1, C if lod == 1 or not saloon else C[::2], 'tail', most=.17)
    G = p.grille; kit.across(g, f + .010, 1, G[5][0], G[3][0], G[5][1], G[1][1], 'chrome'); kit.across(g, f + .018, 1, G[5][0] - .03, G[3][0] - .03, G[5][1] + .026, G[1][1] - .036, 'black')
    if lod == 1 or not saloon: kit.across(g, f + .012, 1, .50, .53, .285, .415, 'black') if saloon else kit.across(g, f + .012, 1, .74, .74, .465, .525, 'black')
    if not saloon:
        a = n.AXLE - n.ARCH_R['front']; pane(g, [(.94, a - .08, .515), (.94, -a, .525), (.94, -a, .580), (.94, a - .08, .565)], 'black', (1, 0, 0), surf, .006); kit.across(g, r - .012, -1, .78, .78, .515, .575, 'black')
    if lod == 1:
        q, w = p.plate; kit.across(g, r - .006, -1, .255, .255, q, w, 'white')
        if not saloon:
            z = surf.hit((.478, -.8, 3), DOWN)[0].z
            for m in (1, -1): g.face([g.add(v) for v in ((m * .478, -.05, z - .02), (m * .478, -1.62, z - .02), (m * .478, -1.50, z + .07), (m * .478, -.20, z + .07))], 'black', out=(m, 0, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def plain(g):
    """A plainer body as made, without the underside (the flat floor stands in)."""
    g.faces = [f for f in g.faces if f[1] != 'black']; return g

def build(p):
    if isinstance(p, str): p = P[p]
    n = p.n; s = Shape(n); saloon = n is SALOON
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 20); full.extend(details(s, Body(full), p))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .05, 'tail': .02}}); last = RW[0] if saloon else -1.80; keys = [n.COWL, n.WS_TOP, last, *(RW[1:] if saloon else ())]
    l1 = plain(kit.cut(kit.loft(q, s, 1.5, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=[*keys, n.DLO_REAR]), n, 6)); l1.extend(far(Body(l1), 1, p))
    s.dlo_rear = last
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2, p))
    wheel = kit.wheel(n.TYRE_R, .246, None, (.018, .030), .285, 10) if saloon else kit.wheel(n.TYRE_R, .234, None, (.028, .040), .30, 7)
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': wheel}

def main():
    o = kit.options(); p = P[o.get('body', 'Saloon')]
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(p), [''], p.n)

if __name__ == '__main__': main()
