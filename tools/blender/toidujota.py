# B1884, B1904: the angular all-wheel hybrid ('Toidujota', the made-up "Toidujota Raev"), made in Blender from code, after a sheet of side,
# front and rear views of the best-selling town off-roader of 2019-2025: a dark roof that floats over a painted wedge behind the
# last side window, a broad dark trapezoid in the nose over a dark bumper, lamps pinched to a point inwards that rise outwards,
# arches with a flat top and cut corners in thick dark edges, dark sills, pointed dark rear lamps with a red bracket.
# No maker's name, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/toidujota.py -- \
#       --out public/models/toidujota.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# As the real one: 4.60 m long, 1.86 wide, 1.69 high, wheelbase 2.70.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, wrap, outline, pane, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.24, TAIL=-2.25,                                  # with the BULGE of both ends 4.58 m long
    TRACK=.815, AXLE=1.35, TYRE_R=.37, ARCH_R={'front': .425, 'rear': .425},   # public/tyres.js wheelSpots.Toidujota
    COWL=.82, WS_TOP=.22, DLO_FRONT=.82, DLO_REAR=-1.62,
    T={
        'ZB': [(2.24, .290), (1.95, .255), (1.35, .245), (0, .250), (-1.35, .265), (-1.9, .305), (-2.25, .345)],
        'W': [(2.24, .885), (1.9, .905), (1.35, .915), (1.0, .908), (.4, .902), (-.5, .902), (-1.0, .908), (-1.35, .916), (-1.8, .912), (-2.25, .893)],
        'WS': [(2.24, .800), (1.9, .845), (1.35, .858), (1.0, .830), (.82, .800), (.3, .786), (0, .778), (-.5, .770), (-1.0, .764), (-1.46, .758), (-1.62, .728), (-1.85, .752), (-2.25, .748)],
        # the foot of the side glass kicks up at its end to meet the falling top in a point
        'ZS': [(2.24, .900), (2.05, .945), (1.9, .980), (1.65, 1.022), (1.35, 1.072), (1.0, 1.136), (.82, 1.172), (.6, 1.160), (.3, 1.162), (0, 1.174), (-.5, 1.194), (-1.0, 1.213), (-1.46, 1.230), (-1.62, 1.285), (-1.85, 1.222), (-2.25, 1.205)],
        'XE': [(2.24, .740), (1.9, .800), (1.35, .822), (1.0, .794), (.82, .776), (.22, .640), (0, .606), (-.3, .592), (-.7, .588), (-1.1, .592), (-1.22, .616), (-1.40, .660), (-1.62, .708), (-1.85, .672), (-2.25, .640)],
        'ZE': [(2.24, .975), (2.05, 1.030), (1.9, 1.062), (1.65, 1.100), (1.35, 1.136), (1.0, 1.172), (.82, 1.186), (.22, 1.510), (.1, 1.552), (0, 1.572), (-.2, 1.588), (-.6, 1.597), (-1.1, 1.592), (-1.22, 1.564), (-1.40, 1.470), (-1.62, 1.350), (-1.85, 1.450), (-2.25, 1.515)],
        'XC': [(2.24, .600), (1.9, .660), (1.35, .690), (1.0, .710), (.82, .716), (.22, .560), (-.3, .540), (-1.0, .538), (-1.6, .540), (-2.25, .550)],
        'ZC': [(2.24, .992), (2.05, 1.058), (1.9, 1.092), (1.65, 1.132), (1.35, 1.160), (1.0, 1.186), (.82, 1.194), (.22, 1.552), (.05, 1.588), (-.2, 1.612), (-.6, 1.622), (-1.0, 1.620), (-1.4, 1.606), (-1.8, 1.582), (-2.25, 1.555)],
        'ZT': [(2.24, 1.000), (2.12, 1.058), (2.0, 1.106), (1.85, 1.138), (1.6, 1.166), (1.35, 1.186), (1.0, 1.203), (.82, 1.208), (.22, 1.588), (.05, 1.626), (-.2, 1.650), (-.6, 1.658), (-1.0, 1.655), (-1.4, 1.642), (-1.8, 1.614), (-2.25, 1.586)],
    },
    FLANK=((.030, 0), (0, .20), (.026, .48), (.004, .74), (.018, .905)),       # doors hollowed between two edges
    PLAN_NOSE=pchip([(0, .84), (.02, .88), (.06, .915), (.13, .945), (.25, .970), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .905), (.02, .935), (.06, .960), (.14, .982), (.3, .996), (.5, 1)]),
    BULGE={'nose': .055, 'tail': .030},
    NOSE_AT=pchip([(.26, .10), (.32, .030), (.38, 0), (.47, .012), (.56, .008), (.63, 0), (.67, .014), (.93, .022), (.98, .048), (1.02, .085)]),
    TAIL_AT=pchip([(.32, .085), (.38, .045), (.46, .012), (.55, 0), (.68, 0), (.78, .022), (.90, .046), (1.05, .038), (1.18, .042), (1.215, .085), (1.50, .395), (1.60, .490)]),
    LEAN_FROM={'nose': 1.55, 'tail': 1.0})
DOOR, REAR_END = (.845, -.205), -1.250                      # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
HEADLAMP = [('x', .425, .990, 1.002), ('x', .50, .945, 1.020), ('x', .58, .892, 1.040), ('x', .70, .910, 1.058), ('u', 2.02, .926, 1.064), ('u', 1.87, .972, 1.077), ('u', 1.74, 1.030, 1.087), ('u', 1.64, 1.084, 1.094)]
GRILLE = [(0, .665), (.525, .665), (.542, .700), (.542, .765), (.405, .925), (.365, .945), (0, .945)]
TAILLAMP = [('x', .350, 1.176, 1.190), ('x', .49, 1.074, 1.200), ('x', .70, 1.066, 1.206), ('u', -2.17, 1.064, 1.210), ('u', -1.96, 1.060, 1.210), ('u', -1.79, 1.056, 1.068)]
RED = [('x', .385, 1.158, 1.188), ('x', .52, 1.150, 1.192), ('x', .735, 1.146, 1.196), ('u', -2.21, 1.078, 1.198), ('u', -2.11, 1.080, 1.200), ('u', -2.04, 1.118, 1.198), ('u', -1.95, 1.122, 1.140)]
STEP = .27
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, -1.22, -1.46, -1.85]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))
def dark_roof(g, far=False):
    """The roof, the pillars of the windscreen and what frames the side glass on top are dark, down to the painted wedge behind."""
    def over(P): return all(v.z > 1.183 for v in P) and all(v.y < .97 for v in P) and all(v.y > -1.30 for v in P) or all(v.z > 1.50 for v in P) or far and sum(v.z for v in P) / len(P) > 1.5
    g.faces = [(f, 'black' if m == 'paint' and over([g.verts[i] for i in f]) else m) for f, m in g.faces]; return g

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); rails(surf, g)
    kit.mirrors(g, .800, .555, 1.255, .080, .076, ((.775, .660, 1.150), (.870, .600, 1.185)), 'black')
    kit.spoiler(s, g, .115, .030, .53, 'black'); kit.aerial(surf, g, -1.42)
    return g

def front(s, surf, g):
    n = s.n
    # pinched lamps: dark glass, a bright bar under the upper edge that bends down at its inner end, two small lenses, a thin line along the foot
    band(surf, g, 'black', wrap(surf, 1, 40, HEADLAMP), .005, 1, True)
    band(surf, g, 'head', wrap(surf, 1, 40, [(k, a, hi - w - .012, hi - .012) for (k, a, lo, hi), w in zip(HEADLAMP[1:-1], (.026, .036, .038, .036, .030, .016))]), .013, 1, True)
    band(surf, g, 'white', wrap(surf, 1, 40, [('x', .590, .906, .920), ('x', .70, .922, .936), ('u', 2.02, .940, .954), ('u', 1.90, .974, .986)]), .012, 1, True)
    for a, b in ((.595, .640), (.690, .735)): band(surf, g, 'head', wrap(surf, 1, 40, [('x', a, .936, .984), ('x', b, .944, .994)]), .012, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 40, [('u', 1.95, .992, 1.018), ('u', 1.86, 1.008, 1.030)]), .012, 1, True)
    # the broad dark opening with level bars, the dark bumper with a second opening, the plate, a grey guard under it
    band(surf, g, 'black', flat(1, mirrored(outline(GRILLE))), .006)
    kit.slats(surf, g, 1, [(w, z) for w, z in ((.508, .710), (.508, .760), (.468, .810), (.428, .860), (.385, .908))], 'hub', .008, .014)
    band(surf, g, 'black', flat(1, mirrored([(0, .275, .616), (.455, .275, .616), (.745, .290, .402)])), .012)
    band(surf, g, 'black', wrap(surf, 1, 40, [('x', .740, .290, .404), ('u', 2.10, .284, .408), ('u', 1.79, .270, .404)]), .012, 1, True)
    kit.slats(surf, g, 1, [(.462, .402), (.435, .438)], 'hub', .006, .018)
    line(surf, g, [(-.52, 3.7, .366), (-.445, 3.7, .474), (.445, 3.7, .474), (.52, 3.7, .366)], BACK_ON, .010, 'hub', .018, False)
    band(surf, g, 'white', flat(1, [(-.255, .496, .594), (0, .496, .594), (.255, .496, .594)]), .022)
    band(surf, g, 'seam', flat(1, mirrored([(0, .318, .352), (.60, .318, .352), (.665, .290, .306)])), .018)
    # an upright dark slot at each corner under a fold
    band(surf, g, 'black', wrap(surf, 1, 40, [('x', .760, .648, .704), ('x', .778, .612, .790), ('x', .822, .548, .790), ('x', .850, .524, .640)]), .006, 1, True)
    line(surf, g, [(.575, 3.7, .860), (.70, 3.7, .872), (.845, 3.7, .890)], BACK_ON, .008, 'seam', .002)
    # the bonnet: its gap runs over the lamps and up to the pillar, two broad folds; the cowl
    line(surf, g, [(.42, 3.7, 1.012), (.0, 3.7, 1.014)], BACK_ON, .010)
    line(surf, g, side([(1.66, 1.092), (1.40, 1.106), (1.20, 1.126), (1.06, 1.180)]), SIDE, .010)
    line(surf, g, [(.40, 2.12, 3), (.455, 1.95, 3), (.52, 1.05, 3)], DOWN, .010, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F - .030, belt(F) - .008), (F, 1.02), (F, .70), (F - .025, .400), (F - .040, .30)]), SIDE)
    line(surf, g, side([(B - .040, belt(B) - .006), (B - .020, 1.05), (B, .90), (B + .005, .50), (B - .005, .30)]), SIDE)
    line(surf, g, side([(-1.235, belt(-1.23) - .006), (-1.262, 1.150), (-1.262, 1.080), (-1.225, .915)]), SIDE)
    line(surf, g, side([(1.735, 1.026), (1.62, .920)]), SIDE, .009); line(surf, g, side([(-1.800, 1.052), (-1.660, .930)]), SIDE, .009)
    # the arches: thick dark edges with a flat top and cut corners; dark sills that step up between them
    for y, P in ((n.AXLE, ((-.475, .52, .585), (-.235, .30, .930), (.275, .30, .908), (.500, .50, .556))), (-n.AXLE, ((-.485, .54, .610), (-.295, .30, .925), (.145, .30, .915), (.285, .30, .885), (.480, .50, .560)))):
        band(surf, g, 'black', [((3, y + e, lo), (3, y + e, hi), SIDE) for e, lo, hi in P], .014, 1, True)
    band(surf, g, 'black', [((3, y, .262), (3, y, hi), SIDE) for y, hi in ((.96, .400), (.78, .400), (.60, .462), (-.57, .488), (-.75, .425), (-.95, .415))], .012, 1, True)
    # the fold that climbs over the doors to the rear arch
    line(surf, g, side([(.80, .560), (.20, .640), (-.42, .712), (-.80, .565)]), SIDE, .010, 'seam', .002)
    for y, z in ((-.060, 1.002), (-1.050, 1.068)):
        band(surf, g, 'hub', [((3, y + e, z - h), (3, y + e, z + h), SIDE) for e, h in ((-.055, .020), (-.035, .046), (.035, .046), (.055, .020))], .003, 1, True)
        band(surf, g, 'paint', [((3, y + e, z - .013 - e * .08), (3, y + e, z + .013 - e * .08), SIDE) for e in (-.128, .128)], .024, 1, True)
    # the side glass: a dark edge, a bright line along the top, the dark pillars, the corner behind the mirror
    kit.window_edge(s, g, stops(n), .020, .006, top=False); kit.window_edge(s, g, [u for u in stops(n) if u > -1.2], .013, .008, 'chrome', foot=False); kit.window_edge(s, g, [u for u in stops(n) if u < -1.1], .020, .006, foot=False)
    line(surf, g, side([(.520, belt(.52) + .004), (.510, 1.290)]), SIDE, .030, lift=.004)
    line(surf, g, side([(-.265, belt(-.27) + .010), (-.300, 1.580)]), SIDE, .115, lift=.004)
    line(surf, g, side([(-1.215, belt(-1.2) + .010), (-1.085, 1.580)]), SIDE, .085, lift=.004)
    line(surf, g, side([(-.840, belt(-.84) + .010), (-.880, 1.584)]), SIDE, .026, lift=.004)
    # the dark corner of the roof runs down along the rear window; under it the painted wedge
    surf.skip = ('glass',)
    band(surf, g, 'black', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in ((-1.20, 1.575, 1.70), (-1.38, 1.484, 1.70), (-1.72, 1.490, 1.70), (-1.90, 1.385, 1.70), (-2.15, 1.236, 1.36))], .012, 1, True)
    surf.skip = ()
    line(surf, g, side([(-1.46, 1.02), (-1.45, 1.145), (-1.655, 1.155), (-1.665, 1.015), (-1.46, 1.012)]), SIDE, .008, both=False)

def rear(s, surf, g):
    n = s.n
    # pointed dark lamps with a red bracket: a bar on top that turns down round the corner; a clear field under it
    band(surf, g, 'black', wrap(surf, -1, 42, TAILLAMP), .004, 1, True); band(surf, g, 'tail', wrap(surf, -1, 42, RED), .012, 1, True)
    band(surf, g, 'white', wrap(surf, -1, 42, [('x', .455, 1.108, 1.138), ('x', .530, 1.086, 1.134), ('x', .640, 1.082, 1.132)]), .012, 1, True)
    line(surf, g, [(.700, -3.7, 1.214), (.672, -3.7, 1.33), (.612, -3.7, 1.490)], BACK, .050, lift=.004)
    # the gate: its gap, an edge between the lamps, the plate in a hollow, the wiper
    line(surf, g, [(.665, -3.7, 1.205), (.668, -3.7, .80), (.655, -3.7, .70), (.61, -3.7, .640), (0, -3.7, .636)], BACK, .010, lift=.016)
    line(surf, g, [(-.47, -3.7, 1.070), (.47, -3.7, 1.070)], BACK, .012, both=False)
    line(surf, g, [(.285, -3.7, 1.058), (.465, -3.7, .870), (.430, -3.7, .800)], BACK, .010, 'seam', .002)
    band(surf, g, 'white', flat(-1, mirrored([(0, .905, 1.005), (.255, .905, 1.005)])), .010)
    line(surf, g, [(-.03, -3.7, 1.245), (.20, -3.7, 1.250), (.42, -3.7, 1.262)], BACK, .024, lift=.012, both=False)
    # the dark bumper climbs to the corners; reflectors, a grey edge, the pipes
    band(surf, g, 'black', flat(-1, mirrored([(0, .372, .757), (.695, .372, .757), (.790, .362, .640)])), .008)
    band(surf, g, 'black', wrap(surf, -1, 42, [('x', .785, .362, .650), ('u', -2.17, .350, .650), ('u', -2.06, .330, .540), ('u', -1.79, .300, .462)]), .008, 1, True)
    line(surf, g, [(-.735, -3.7, .392), (-.645, -3.7, .548), (.645, -3.7, .548), (.735, -3.7, .392)], BACK, .014, 'hub', .014, False)
    band(surf, g, 'tail', flat(-1, [(.375, .584, .604), (.400, .572, .604), (.635, .574, .604)]), .018, 1, True)
    for x in (-.580, .580): kit.pipe(surf.hit((x, -3.7, .362), BACK)[0].y + .02, g, x, .322, .050, deep=.05)

RAILS = ((.18, 0), (.0, .026), (-.5, .034), (-1.05, .034), (-1.42, .024), (-1.58, 0))
def rails(surf, g):
    for m in (1, -1):
        rows = []
        for y, h in RAILS:
            x = m * .490; z = surf.hit((x, y, 3), DOWN)[0].z + h
            rows.append([(x - .020, y, z - .012), (x + .020, y, z - .012), (x + .014, y, z + .014), (x - .014, y, z + .014)])
        kit.slab(g, rows, 'black')

def far(s, surf, lod):
    g, n = Geo(), N; f, r = surf.hit((.2, 3, .60), BACK_ON)[0].y, surf.hit((.2, -3, .55), BACK)[0].y
    xn, xt = (s.place(s.profile(u)[7][0], u, .8)[0] - .012 for u in (n.NOSE, n.TAIL))
    kit.corner(surf, g, 1, [('x', .44, .982, 1.000), ('x', .60, .896, 1.030), ('u', n.NOSE - .16, .916, 1.046), ('u', 1.72, 1.020, 1.080)] if lod == 1 else [('x', .46, .955, 1.000), ('x', .66, .900, 1.030), ('u', 1.80, .980, 1.060)], 'head')
    # the broad dark trapezoid, the dark bumper below it, the pointed red lamps
    pane(g, [(0, f, .668), (.538, f, .668), (.538, f, .765), (.385, f, .942), (0, f, .942)] if lod == 1 else [(0, f, .668), (.545, f, .668), (.400, f, .942), (0, f, .942)], 'black', (0, 1, 0), surf)
    pane(g, [(0, f, .280), (.690, f, .280), (.690, f, .430), (.455, f, .610), (0, f, .610)] if lod == 1 else [(0, f, .280), (.70, f, .280), (.455, f, .610), (0, f, .610)], 'black', (0, 1, 0), surf)
    pane(g, [(0, r, .370), (.78, r, .370), (.70, r, .750), (0, r, .750)], 'black', (0, -1, 0), surf)
    kit.corner(surf, g, -1, [('x', .37, 1.150, 1.190), ('x', xt, 1.075, 1.198), ('u', n.TAIL + .14, 1.075, 1.202), ('u', -1.96, 1.100, 1.150)][:5 - lod], 'tail')
    x, a = .938, n.AXLE - n.ARCH_R['front']
    if lod == 1:
        pane(g, [(x, a, .26), (x, -a, .26), (x, -a, .46), (x, a, .46)], 'black', (1, 0, 0))
        for w in (n.AXLE, -n.AXLE):
            P = [(w + e, z) for e, z in ((-.48, .57), (-.27, .922), (.27, .915), (.49, .56))]; I = [(w + e, z) for e, z in ((-.40, .42), (-.24, .74), (.24, .74), (.40, .42))]
            for i in range(3): pane(g, [(x, yy, z) for yy, z in (P[i], P[i + 1], I[i + 1], I[i])], 'black', (1, 0, 0))
        q = surf.hit((.1, -3, .95), BACK)[0].y; pane(g, [(0, q, .905), (.255, q, .905), (.255, q, 1.005), (0, q, 1.005)], 'white', (0, -1, 0), surf)
    else: pane(g, [(x, a, .26), (x, -a, .26), (x, -a, .46), (x, a, .46)], 'black', (1, 0, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .27); return g

# ------------------------------------------------------------------------------------------------------------- build
def spokes(n):
    """Dark grey wheels of ten spokes in pairs with a small bright cap."""
    w = kit.wheel(n.TYRE_R, .272, (.26, .20), (.018, .024), .32); cap = {i for f, m in w.faces if m == 'rim' for i in f if w.verts[i].yz.length < .05}
    w.faces = [(f, 'seam' if m == 'rim' and not all(i in cap for i in f) else m) for f, m in w.faces]; return w
def build():
    n = N; s = Shape(n)
    full = dark_roof(kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22)); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .04, 'tail': .012}}); keys = [n.COWL, n.WS_TOP, -1.22, n.DLO_REAR]
    l1 = dark_roof(plain(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)), True);  l1.extend(far(s, Body(l1), 1))
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = dark_roof(plain(from_object(o)), True); remove(o)
    l2.extend(far(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': spokes(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
