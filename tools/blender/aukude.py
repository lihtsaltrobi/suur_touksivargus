# B1884, B1904: the long low estate ('Aukude', the made-up "Aukude A6"), made in Blender from code, after a sheet of side, front and rear
# views of the best-known executive estate of 2005-2011: a low arched bonnet, one tall bright-framed opening that runs from the
# bonnet down through the bumper, square lamps with a row of light along their foot, a level roof with bright rails, three panes
# in one bright line, a strongly raked rear window, a crease from lamp to lamp, wide rear lamps parted by the gap of the lid,
# wheels of five broad spokes. No maker's name, badge, rings or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/aukude.py -- \
#       --out public/models/aukude.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.93 m long, 1.86 wide, 1.46 high, wheelbase 2.84. Here all of it times .985, much as with pemm.py: 4.86 long, wheelbase 2.80.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, patch, wrap, outline, rim, pane, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.325, TAIL=-2.385,                                # with the BULGE of both ends 4.83 m long, the frame of the grille on top
    TRACK=.800, AXLE=1.40, TYRE_R=.335, ARCH_R={'front': .380, 'rear': .380},   # public/tyres.js wheelSpots.Aukude
    COWL=.87, WS_TOP=.25, DLO_FRONT=.87, DLO_REAR=-2.00,
    T={
        'ZB': [(2.325, .215), (2.05, .178), (1.40, .165), (0, .165), (-1.40, .180), (-2.0, .212), (-2.385, .226)],
        'W': [(2.325, .872), (1.9, .902), (1.40, .912), (1.0, .904), (.4, .896), (-.5, .896), (-1.0, .904), (-1.40, .914), (-1.8, .908), (-2.385, .880)],
        'WS': [(2.325, .795), (1.9, .822), (1.40, .826), (1.0, .806), (.87, .790), (0, .782), (-1.0, .786), (-1.40, .790), (-1.9, .782), (-2.385, .762)],
        'ZS': [(2.325, .690), (2.1, .742), (1.9, .782), (1.40, .860), (1.0, .915), (.87, .935), (.3, .965), (0, .975), (-.4, .988), (-1.2, 1.0), (-1.9, 1.006), (-2.385, .968)],
        # the crest of the wing, the top of the side glass; behind its last corner it slides down the pillar and rises again to the rear window's top
        'XE': [(2.325, .752), (1.9, .780), (1.40, .782), (1.0, .776), (.87, .772), (.25, .612), (0, .574), (-.4, .552), (-.9, .552), (-1.4, .572), (-1.65, .606), (-1.82, .684), (-2.0, .764), (-2.2, .700), (-2.385, .580)],
        'ZE': [(2.325, .738), (2.1, .796), (1.9, .838), (1.40, .902), (1.0, .932), (.87, .946), (.25, 1.272), (.1, 1.314), (0, 1.332), (-.2, 1.352), (-.5, 1.360), (-.9, 1.352), (-1.2, 1.338), (-1.45, 1.312), (-1.65, 1.274), (-1.82, 1.166), (-2.0, 1.030), (-2.2, 1.120), (-2.385, 1.285)],
        'XC': [(2.325, .580), (1.9, .640), (1.40, .672), (1.0, .690), (.87, .700), (.25, .522), (-.35, .490), (-.9, .490), (-1.5, .494), (-2.0, .505), (-2.385, .528)],
        'ZC': [(2.325, .762), (2.1, .836), (1.9, .886), (1.40, .944), (1.0, .966), (.87, .974), (.25, 1.322), (0, 1.362), (-.2, 1.378), (-.6, 1.388), (-1.0, 1.382), (-1.4, 1.362), (-1.8, 1.338), (-2.385, 1.314)],
        'ZT': [(2.325, .778), (2.24, .812), (2.1, .862), (1.9, .914), (1.7, .948), (1.40, .982), (1.1, .998), (.87, 1.004), (.25, 1.362), (0, 1.398), (-.2, 1.412), (-.6, 1.421), (-1.0, 1.416), (-1.4, 1.398), (-1.8, 1.374), (-2.385, 1.350)],
    },
    FLANK=((.036, 0), (.012, .20), (0, .48), (.004, .70), (.044, .885)),       # a full flank under the crease that runs from lamp to lamp
    PLAN_NOSE=pchip([(0, .80), (.02, .85), (.06, .895), (.13, .935), (.25, .966), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .890), (.02, .925), (.06, .955), (.14, .980), (.3, .996), (.5, 1)]),
    BULGE={'nose': .070, 'tail': .035},
    NOSE_AT=pchip([(.18, .070), (.25, .012), (.32, 0), (.52, 0), (.62, .014), (.70, .044), (.77, .092), (.82, .14)]),
    TAIL_AT=pchip([(.20, .080), (.28, .050), (.36, .008), (.44, 0), (.565, 0), (.61, .034), (.80, .040), (.88, .058), (.94, .098), (1.0, .160), (1.345, .535), (1.42, .61)]),
    LEAN_FROM={'nose': 1.55, 'tail': .95})
DOOR, REAR_END = (.895, -.205), -1.205                      # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
HEADLAMP = [('x', .464, .600, .612), ('x', .502, .603, .734), ('x', .62, .611, .748), ('x', .74, .621, .762), ('u', 2.10, .636, .774), ('u', 1.94, .652, .780), ('u', 1.84, .766, .782)]
CORNER = [(.262, .203), (.302, .236), (.316, .31), (.329, .385), (.343, .46), (.357, .54), (.370, .615), (.384, .690), (.372, .732), (.330, .755), (.17, .757)]; FRAME = CORNER + [(-x, z) for x, z in reversed(CORNER)]
INTAKE = [('x', .400, .250, .366), ('x', .62, .250, .380), ('x', .76, .262, .388), ('u', 2.14, .276, .392), ('u', 2.00, .292, .382)]
TAILLAMP = [('x', .392, .786, .802), ('x', .440, .780, .902), ('x', .655, .752, .908), ('x', .770, .752, .910), ('u', -2.30, .756, .912), ('u', -2.17, .766, .914), ('u', -2.06, .896, .914)]
CLEAR = [[('x', .418, .790, .812), ('x', .636, .768, .812)], [('x', .672, .766, .812), ('x', .770, .768, .814), ('u', -2.29, .772, .816)]]
STEP = .25
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, -1.65, -1.82, -2.2]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))
def grow(cols, e): return [(k, a, lo - e, hi + e) for k, a, lo, hi in cols]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); rails(surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .280, .034)
    kit.mirrors(g, .762, .615, 1.040, .066, .062, ((.735, .700, .950), (.850, .650, .985)))
    kit.spoiler(s, g, .085, .034, .47); kit.aerial(surf, g, -1.55)
    return g

def front(s, surf, g):
    n = s.n
    # square lamps: one glass, two round lights, the row of light along the foot
    band(surf, g, 'hub', wrap(surf, 1, 40, HEADLAMP), .005, 1, True)
    band(surf, g, 'head', wrap(surf, 1, 40, [(k, a, lo + .008, lo + .036) for k, a, lo, hi in HEADLAMP[1:-1]]), .012, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 40, [('u', 2.00, .706, .764), ('u', 1.93, .712, .768)]), .010, 1, True)
    for m in (1, -1):
        for x, z, a, w in ((.565, .690, 14, .088), (.680, .702, 26, .096)):
            t = math.radians(a); d = (-math.sin(t) * m, -math.cos(t), -.12); u = (math.cos(t), -math.sin(t) * m, 0)
            y = surf.hit((x * m, 3, z), (0, -1, 0))[0].y
            patch(surf, g, 'chrome', (x * m, y, z), u, (0, 0, 1), w, w, d, .011, 2.0, 8, 2, .3)
            patch(surf, g, 'head', (x * m, y, z), u, (0, 0, 1), w - .026, w - .026, d, .016, 2.0, 7, 2, .3)
    # the tall opening: dark, level bars, a broad bright frame that stands out, the plate across it
    band(surf, g, 'black', flat(1, outline(FRAME)), .005)
    edge = lambda z: .302 + .082 * (z - .236) / .454
    kit.slats(surf, g, 1, [(edge(z) - .024, z) for z in (.262, .304, .346, .472, .514, .556, .598, .640, .682, .718)], 'seam', .005)
    rim(surf, g, 1, FRAME, .026, .022, 'chrome', sides=(1,))
    band(surf, g, 'white', flat(1, [(-.255, .362, .456), (0, .362, .456), (.255, .362, .456)]), .022)
    # an intake with a fog lamp at each corner of the bumper under a crease, the dark foot
    band(surf, g, 'black', wrap(surf, 1, 40, INTAKE), .005, 1, True)
    for z in (.296, .340): band(surf, g, 'hub', wrap(surf, 1, 40, [('x', .425, z, z + .008), ('x', .60, z + .003, z + .011)]), .010, 1, True)
    for m in (1, -1): patch(surf, g, 'white', (.668 * m, 2.2, .322), (math.cos(.5), -math.sin(.5) * m, 0), (0, 0, 1), .072, .072, (-math.sin(.5) * m, -math.cos(.5), 0), .012, 2.0, 6, 2, .5)
    line(surf, g, [(.420, 3.7, .402), (.62, 3.7, .412), (.80, 3.7, .420)], BACK_ON, .008, 'seam')
    # the bonnet: gaps from the lamps to the pillars, creases that run out of the opening's corners; the cowl
    line(surf, g, [(.505, 2.20, 3), (.585, 1.95, 3), (.655, 1.55, 3), (.690, 1.15, 3), (.705, .92, 3)], DOWN)
    line(surf, g, [(.375, 2.20, 3), (.44, 1.75, 3), (.54, 1.05, 3)], DOWN, .008, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.67, -.5, -.25, 0, .25, .5, .67)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F - .030, belt(F) - .004), (F, .84), (F, .55), (F - .01, .262), (B + .035, .270), (B + .035, .62), (B + .012, .85), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B + .03, .270), (-.760, .276), (-.845, .310), (-.930, .420), (-1.050, .620), (-1.165, .810), (-1.218, .925), (E, belt(E) - .004)]), SIDE)
    line(surf, g, side([(.98, .330), (0, .368), (-.935, .410)]), SIDE, .014, 'seam')        # the bright edge low on the doors
    line(surf, g, side([(1.93, .640), (1.955, .560), (1.90, .545), (1.75, .542)]), SIDE, .009)         # the bumper's gaps
    line(surf, g, side([(-1.72, .568), (-2.12, .606), (-2.158, .645), (-2.162, .760)]), SIDE, .009)
    for y, z in ((-.045, .846), (-1.030, .862)):
        band(surf, g, 'black', [((3, y + e, z - .004 - h), (3, y + e, z - .004 + h), SIDE) for e, h in ((-.092, .010), (-.065, .026), (.065, .026), (.092, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, z - .004), (3, y + e, z + .016), SIDE) for e in (-.092, .092)], .022, 1, True)
    # one bright line round all the side glass; the pillars
    kit.window_edge(s, g, stops(n), .017, .007, 'chrome')
    line(surf, g, side([(B + .010, belt(B) + .012), (-.300, 1.346)]), SIDE, .115, lift=.004)
    line(surf, g, side([(-1.170, belt(-1.17) + .010), (-1.030, 1.338)]), SIDE, .060, lift=.004)
    line(surf, g, side([(.560, .985), (.545, 1.090)]), SIDE, .030, lift=.004)

def rear(s, surf, g):
    n = s.n; edge = grow(TAILLAMP, .008); edge[0] = ('x', .380, .780, .806)
    band(surf, g, 'black', wrap(surf, -1, 42, edge), .003, 1, True); band(surf, g, 'tail', wrap(surf, -1, 42, TAILLAMP), .008, 1, True)
    for c in CLEAR: band(surf, g, 'white', wrap(surf, -1, 42, c), .014, 1, True)
    # the lid: its gap runs through the lamps, two creases across, the plate
    line(surf, g, [(.660, -3.7, .980), (.668, -3.7, .905), (.645, -3.7, .752), (.600, -3.7, .604), (.555, -3.7, .566), (0, -3.7, .564)], BACK, .010, lift=.018)
    line(surf, g, [(-.44, -3.7, .905), (.44, -3.7, .905)], BACK, .008, both=False); line(surf, g, [(-.39, -3.7, .786), (.39, -3.7, .786)], BACK, .014, both=False)
    band(surf, g, 'white', flat(-1, mirrored([(0, .650, .750), (.255, .650, .750)])), .010)
    line(surf, g, [(0, -3.7, 1.030), (.22, -3.7, 1.030), (.50, -3.7, 1.014)], BACK, .022, lift=.012, both=False)
    # the bumper: a crease, reflectors, the dark foot, one round tailpipe at each side
    line(surf, g, [(-.66, -3.7, .366), (.66, -3.7, .366)], BACK, .010, 'seam', both=False)
    band(surf, g, 'tail', flat(-1, [(.555, .336, .356), (.740, .334, .350)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .222, .322), (.60, .222, .322), (.68, .226, .290)])), .004)
    for x in (-.560, .560): kit.pipe(surf.hit((x, -3.7, .258), BACK)[0].y, g, x, .256, .050, deep=.05)

RAILS = ((.075, 0), (-.05, .032), (-.5, .034), (-1.0, .034), (-1.42, .030), (-1.60, 0))
def rails(surf, g):
    for m in (1, -1):
        rows = []
        for y, h in RAILS:
            x = m * .474; z = surf.hit((x, y, 3), DOWN)[0].z + h
            rows.append([(x - .016, y, z - .010), (x + .016, y, z - .010), (x + .012, y, z + .014), (x - .012, y, z + .014)])
        kit.slab(g, rows, 'chrome')

def far(s, surf, lod):
    g, n = Geo(), N; f = surf.hit((.20, 3, .50), BACK_ON)[0].y
    # the tall framed opening, the square lamps, the wide red ones behind
    for e, mat, gap in ((0, 'chrome', .010), (.030, 'black', .020)):
        pane(g, [(0, f, .203 + e), (.275 - e * .6, f, .203 + e), (.384 - e, f, .70 - e * .3), (.345 - e, f, .755 - e), (0, f, .755 - e)] if lod == 1 else [(0, f, .203 + e), (.285 - e * .6, f, .203 + e), (.380 - e, f, .75 - e), (0, f, .75 - e)], mat, (0, 1, 0), surf, gap)
    xn, xt = (s.place(s.profile(u)[7][0], u, .8)[0] - .012 for u in (n.NOSE, n.TAIL))
    kit.corner(surf, g, 1, [('x', .485, .604, .730), ('x', xn, .620, .750), ('u', n.NOSE - .12, .640, .760), ('u', 1.90, .680, .776)] if lod == 1 else [('x', .485, .604, .730), ('x', xn, .620, .750), ('u', 1.95, .665, .772)], 'head')
    kit.corner(surf, g, -1, [('x', .41, .776, .896), ('x', xt, .754, .908), ('u', n.TAIL + .12, .758, .910), ('u', -2.12, .820, .912)] if lod == 1 else [('x', .41, .776, .896), ('x', xt, .754, .908), ('u', -2.14, .800, .912)], 'tail')
    if lod == 1:
        r = surf.hit((.1, -3, .70), BACK)[0].y; pane(g, [(0, r, .650), (.255, r, .650), (.255, r, .750), (0, r, .750)], 'white', (0, -1, 0), surf)
        for m in (1, -1):
            x, z = m * .480, 1.390
            g.face([g.add(v) for v in ((x, .02, z - .016), (x, -1.55, z - .034), (x, -1.48, z + .014), (x, -.6, z + .044), (x, -.06, z + .034))], 'chrome', out=(m, 0, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .055, 'tail': .015}}); keys = [n.COWL, n.WS_TOP, -1.65, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(s, Body(l1), 1))
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .258, None, (.050, .040), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
