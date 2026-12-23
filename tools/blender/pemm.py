# B1884, B1904: the big rear-driven saloon ('Pemm', the made-up "Pemm 530 Uhke"), made in Blender from code, after a sheet of side, front and
# rear views of the best-known sporting saloon of 2003-2010: a long bonnet over a short front overhang, a tall cabin, a side window
# that bends forwards again at its rear foot, two upright rounded grille openings in bright frames, lamps with two round lights
# under a bright brow that sweep up the wings, a high boot with a raised lid, wide L lamps behind with a clear stripe, two
# tailpipes on the left, wheels of twin spokes. No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/pemm.py -- \
#       --out public/models/pemm.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.84 m long, 1.85 wide, 1.47 high, wheelbase 2.89. Here all of it times .983, so that the wheelbase is 2.84: 4.76 long.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, flat, mirrored, patch, wrap, outline, rim, pane, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
RW = (-1.15, -1.80)                                         # top and foot of the rear window
T = {
    'ZB': [(2.245, .225), (2.05, .175), (1.42, .160), (0, .160), (-1.42, .175), (-2.0, .215), (-2.40, .262)],
    'W': [(2.245, .872), (1.9, .900), (1.42, .914), (1.0, .900), (.4, .888), (-.5, .888), (-1.0, .899), (-1.42, .914), (-1.8, .908), (-2.40, .876)],
    'WS': [(2.245, .800), (1.9, .832), (1.42, .846), (1.0, .830), (.70, .806), (0, .792), (-.6, .790), (-1.0, .792), (-1.42, .806), (-1.8, .814), (-2.40, .790)],
    'ZS': [(2.245, .668), (2.05, .716), (1.85, .764), (1.42, .848), (1.0, .905), (.70, .954), (.3, .982), (0, .997), (-.387, 1.014), (-.95, 1.031), (-1.24, 1.036), (-1.5, 1.018), (-1.80, .980), (-2.1, .956), (-2.40, .930)],
    # top of the side glass, ahead of it the crest of the wing, behind it the shoulder
    'XE': [(2.245, .745), (1.9, .778), (1.42, .786), (1.0, .782), (.70, .782), (.14, .592), (-.33, .560), (-.75, .556), (-1.0, .570), (-1.233, .622), (-1.335, .672), (-1.55, .712), (-1.80, .752), (-2.1, .764), (-2.40, .745)],
    'ZE': [(2.245, .728), (2.05, .782), (1.85, .836), (1.42, .910), (1.0, .950), (.70, .966), (.14, 1.306), (0, 1.340), (-.33, 1.369), (-.66, 1.365), (-.965, 1.328), (-1.12, 1.290), (-1.233, 1.246), (-1.29, 1.200), (-1.335, 1.140), (-1.55, 1.072), (-1.80, 1.020), (-2.1, .992), (-2.40, .968)],
    # side of the bonnet, of the windscreen, the roof, the rear window and the boot
    'XC': [(2.245, .575), (1.9, .640), (1.42, .675), (1.0, .700), (.70, .716), (.14, .528), (-.33, .502), (-.75, .496), (-1.15, .498), (-1.80, .640), (-2.1, .652), (-2.40, .628)],
    'ZC': [(2.245, .752), (2.13, .806), (1.9, .878), (1.66, .926), (1.42, .952), (1.0, .986), (.70, .996), (.14, 1.352), (0, 1.380), (-.33, 1.414), (-.66, 1.412), (-.95, 1.388), (-1.15, 1.352), (-1.80, 1.076), (-2.1, 1.052), (-2.40, 1.034)],
    'ZT': [(2.245, .766), (2.18, .796), (2.08, .846), (1.92, .896), (1.72, .940), (1.51, .968), (1.30, .992), (1.0, 1.016), (.70, 1.034), (.14, 1.374), (0, 1.410), (-.21, 1.438), (-.47, 1.448), (-.78, 1.438), (-.99, 1.418), (-1.15, 1.390), (-1.80, 1.100), (-2.0, 1.076), (-2.20, 1.064), (-2.40, 1.058)],
}
T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.245, TAIL=-2.40,                                 # with the BULGE of both ends 4.76 m long
    TRACK=.795, AXLE=1.42, TYRE_R=.335, ARCH_R={'front': .370, 'rear': .370},   # public/tyres.js wheelSpots.Pemm
    COWL=.70, WS_TOP=.14, DLO_FRONT=.70, DLO_REAR=-1.335, REAR_GLASS=RW, T=T,
    FLANK=((.036, 0), (.012, .24), (0, .50), (.027, .77), (.029, .86)),       # a hollow flank under a sharp crease at the handles
    PLAN_NOSE=pchip([(0, .80), (.02, .845), (.06, .888), (.13, .928), (.25, .962), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .905), (.02, .935), (.06, .962), (.14, .982), (.3, .996), (.5, 1)]),
    BULGE={'nose': .080, 'tail': .035},
    NOSE_AT=pchip([(.20, .085), (.27, .030), (.36, .006), (.44, 0), (.56, 0), (.66, .012), (.75, .018), (.85, .030)]),
    # the boot's face is upright and stands ahead of the bumper, its lid ends in a lip
    TAIL_AT=pchip([(.24, .045), (.32, .010), (.42, 0), (.62, 0), (.68, .010), (.75, .070), (.88, .080), (.98, .066), (1.05, .040), (1.4, .040)]),
    LEAN_FROM={'nose': 1.55, 'tail': .40})
DOOR, REAR_END = (.765, -.229), -1.275                      # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
# from the grille outwards by x, then up the wing by u; its top is the bright brow
HEADLAMP = [('x', .448, .622, .640), ('x', .490, .618, .700), ('x', .535, .616, .744), ('x', .620, .616, .768), ('x', .715, .622, .792),
            ('u', 1.98, .650, .800), ('u', 1.86, .716, .822), ('u', 1.75, .786, .842), ('u', 1.70, .828, .850)]
KIDNEY = [(.018, .700), (.026, .748), (.062, .768), (.335, .760), (.378, .738), (.384, .700), (.345, .612), (.262, .566), (.050, .566), (.024, .600)]
# the L: tall on the wing, its foot runs inwards under the lid; the upper third is clear
FOOT = [(.400, .754, .792), (.482, .752, .812)]
TAILLAMP = [('x', .484, .752, .886), ('x', .530, .752, .922), ('x', .660, .752, .952), ('u', -2.30, .762, .964), ('u', -2.20, .796, .968), ('u', -2.08, .888, .968), ('u', -2.03, .940, .966)]
CLEAR = [('x', .492, .866, .880), ('x', .530, .874, .916), ('x', .660, .896, .946), ('u', -2.30, .908, .958), ('u', -2.20, .916, .962), ('u', -2.10, .926, .962)]
def grow(cols, e): return [(k, a, lo - e, hi + e) for k, a, lo, hi in cols]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .280, .036)
    kit.mirrors(g, .782, .50, 1.045, .056, .060, ((.750, .575, .955), (.860, .535, 1.000)))
    kit.aerial(surf, g, -1.04)
    return g

def front(s, surf, g):
    n = s.n
    # one glass over two round lamps in bright rings, a bright brow along its top that runs up the wing
    band(surf, g, 'hub', wrap(surf, 1, 40, HEADLAMP), .005, 1, True)
    band(surf, g, 'white', wrap(surf, 1, 40, [(k, a, hi - w, hi) for (k, a, lo, hi), w in zip(HEADLAMP[2:], (.012, .017, .024, .034, .040, .036, .018))]), .011, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 40, [('u', 1.99, .664, .738), ('u', 1.88, .716, .770)]), .010, 1, True)
    for m in (1, -1):
        for x, z, a, w in ((.560, .684, 16, .108), (.688, .692, 34, .132)):
            t = math.radians(a); d = (-math.sin(t) * m, -math.cos(t), -.12); u = (math.cos(t), -math.sin(t) * m, 0)
            y = surf.hit((x * m, 3, z), (0, -1, 0))[0].y
            patch(surf, g, 'chrome', (x * m, y, z), u, (0, 0, 1), w, w, d, .011, 2.0, 8, 2, .3)
            patch(surf, g, 'head', (x * m, y, z), u, (0, 0, 1), w - .030, w - .030, d, .016, 2.0, 7, 2, .3)
    # the two upright openings: a dark hollow, upright bars, a bright frame that stands out
    band(surf, g, 'black', flat(1, outline(KIDNEY)), .005, 1, True)
    for i in range(7):
        x = .072 + i * .043; lo = .580 if x < .27 else .580 + (x - .27) * .62; zs = (lo, .68, .752)
        P = [[(v, surf.hit((x, 3.7, z), BACK_ON)[0].y + .013, z) for v in (x - .005, x + .005)] for z in zs]
        for (a, b), (c, d) in zip(P, P[1:]): pane(g, [a, b, d, c], 'seam', (0, 1, 0))
    rim(surf, g, 1, KIDNEY, .020, .022, 'chrome')
    # the bumper: the plate, one wide low intake with round fog lamps in its ends, posts between
    band(surf, g, 'white', flat(1, mirrored([(0, .432, .532), (.255, .432, .532)])), .012)
    band(surf, g, 'black', flat(1, mirrored([(0, .276, .394), (.58, .276, .394), (.69, .296, .382)])), .005)
    for x in (.250, .500): band(surf, g, 'paint', flat(1, [(x - .010, .272, .398), (x + .010, .272, .398)]), .012, 1, True)
    for m in (1, -1): patch(surf, g, 'white', (.612 * m, 2.1, .336), (math.cos(.5), -math.sin(.5) * m, 0), (0, 0, 1), .068, .068, (-math.sin(.5) * m, -math.cos(.5), 0), .012, 2.0, 6, 2, .5)
    # the bonnet: its gaps run from the lamps back to the pillars, its front edge lies over the lamps and the grille, two creases between
    line(surf, g, [(.665, 1.98, 3), (.720, 1.78, 3), (.748, 1.50, 3), (.755, 1.15, 3), (.758, .76, 3)], DOWN)
    line(surf, g, [(-.500, 3.7, .748), (-.40, 3.7, .770), (.40, 3.7, .770), (.500, 3.7, .748)], (0, -1, 0), .008, 'black', .003, False)
    for m in (1, -1): line(surf, g, [(.400 * m, 2.12, 3), (.45 * m, 1.65, 3), (.56 * m, .90, 3)], DOWN, .008, 'seam', .002, False)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .004), (F, .55), (F, .36), (F - .03, .302), (B + .03, .302), (B, .34), (B, .62), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, .304), (-.96, .304), (-1.02, .37), (-1.075, .50), (-1.148, .684), (-1.215, .800), (E, .925), (E - .005, belt(E) - .004)]), SIDE)
    line(surf, g, side([(1.02, .240), (-1.02, .243)]), SIDE, .010, 'seam')
    line(surf, g, side([(1.78, .712), (1.70, .616), (1.665, .612)]), SIDE, .009)          # the bumper's gap, from the lamp to the arch
    for y in (-.125, -1.030):
        band(surf, g, 'black', [((3, y + e, .848 - h), (3, y + e, .848 + h), SIDE) for e, h in ((-.095, .010), (-.070, .021), (.070, .021), (.095, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, .844), (3, y + e, .862), SIDE) for e in (-.10, .10)], .022, 1, True)
    # the side window: its rear foot bends forwards (paint over the last corner of the glass), a bright line all round it and up the bend
    K = [(-1.195, belt(-1.195)), (-1.330, 1.142)]
    band(surf, g, 'paint', [((3, y, belt(y) - .010), (3, y, z), SIDE) for y, z in (K[0], K[1], (-1.350, 1.150))], .006, 1, True)
    stops = kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS)
    kit.window_edge(s, g, stops, .017, .007, 'chrome', foot=False); kit.window_edge(s, g, [u for u in stops if u > -1.1], .017, .007, 'chrome', top=False)
    line(surf, g, side([(-.95, belt(-.95) + .006), (K[0][0], K[0][1] + .006), (K[1][0] + .004, K[1][1])]), SIDE, .022, 'chrome', .010)
    line(surf, g, side([(-.302, belt(-.30) + .010), (-.387, 1.356)]), SIDE, .115, lift=.004)
    line(surf, g, side([(-.950, belt(-.95) + .010), (-.982, 1.312)]), SIDE, .034, lift=.004)
    line(surf, g, side([(.560, .975), (.560, 1.040)]), SIDE, .03, lift=.004)

def rear(s, surf, g):
    n = s.n; edge = grow(TAILLAMP, .008); edge[0] = ('x', .474, .744, .890)
    band(surf, g, 'black', wrap(surf, -1, 42, edge), .003, 1, True); band(surf, g, 'black', flat(-1, [(.390, .745, .800), (.482, .744, .822)]), .003, 1, True)
    band(surf, g, 'tail', wrap(surf, -1, 42, TAILLAMP), .008, 1, True); band(surf, g, 'tail', flat(-1, FOOT), .008, 1, True)
    band(surf, g, 'white', wrap(surf, -1, 42, CLEAR), .014, 1, True)
    # the lid: its gaps, the edge its lip hangs over, the plate in a hollow under a bright bar
    line(surf, g, [(.640, -1.84, 3), (.668, -2.0, 3), (.655, -2.30, 3)], DOWN)
    line(surf, g, [(.470, -3.7, .905), (.455, -3.7, .820), (.385, -3.7, .742), (.355, -3.7, .690), (.290, -3.7, .666), (0, -3.7, .666)], BACK)
    line(surf, g, [(-.455, -3.7, .868), (.455, -3.7, .868)], BACK, .010, both=False)
    band(surf, g, 'black', flat(-1, mirrored([(0, .700, .832), (.275, .700, .832), (.295, .712, .822)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .710, .810), (.255, .710, .810)])), .009)
    kit.slab(g, [[(x, y + .13, z - .004), (x, y - .012, z + h), (x, y - .020, z + h - .016), (x, y + .02, z - .034)] for x, y, z, h in
                 ((x, surf.hit((x, -3.7, 1.000), BACK)[0].y, surf.hit((x, -2.30, 3), DOWN)[0].z, .020 * (1 - (abs(x) / .66) ** 4) + .002) for x in (-.62, -.40, 0, .40, .62))], 'paint')
    band(surf, g, 'tail', [((x, -1.205, 0), (x, -1.175, 0), DOWN) for x in (-.13, .13)], .006)
    # the bumper: reflectors, the dark foot, two round tailpipes side by side on the left
    band(surf, g, 'tail', flat(-1, [(.530, .424, .446), (.720, .428, .446)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, [(-.660, .240, .300), (-.600, .240, .330), (-.385, .240, .330), (-.330, .240, .296), (.560, .240, .290), (.660, .240, .282)]), .004)
    for x in (-.546, -.438):
        for r, mat, e in ((.047, 'chrome', .030), (.036, 'black', .034)):
            c = Vector((x, n.TAIL - e, .268)); a = kit.disc_ring(g, c, Vector((1, 0, 0)), Vector((0, 0, 1)), r, 10); g.face(a, mat, out=(0, -1, 0))
            if mat == 'chrome':
                b = kit.disc_ring(g, c + Vector((0, .16, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)), r, 10)
                for i in range(10): g.face((a[i], a[(i + 1) % 10], b[(i + 1) % 10], b[i]), mat, away=c + Vector((0, .08, 0)))

def far(s, surf, lod):
    g, n = Geo(), N
    # the two dark openings side by side in their bright frames, lamps that run up the wings, the wide red ones behind with their clear stripe
    f = surf.hit((.20, 3, .66), BACK_ON)[0].y
    pane(g, [(.008, f, .552), (.285, f, .552), (.396, f, .735), (.350, f, .778), (.008, f, .778)] if lod == 1 else [(.008, f, .552), (.320, f, .552), (.390, f, .775), (.008, f, .775)], 'chrome', (0, 1, 0), surf)
    pane(g, [(.036, f, .584), (.280, f, .584), (.350, f, .746), (.036, f, .746)], 'black', (0, 1, 0), surf, .020)
    xn, xt = (s.place(s.profile(u)[7][0], u, .8)[0] - .012 for u in (n.NOSE, n.TAIL))      # the lamps bend with the corners of this body
    corner = n.NOSE - (.10 if lod == 2 else .09)
    kit.corner(surf, g, 1, [('x', .450, .620, .735), ('x', xn, .620, .748), ('u', corner - .02, .640, .752), ('u', 1.80, .742, .796)], 'head')
    if lod == 2: kit.corner(surf, g, -1, [('x', .420, .752, .915), ('x', xt, .752, .955), ('u', n.TAIL + .16, .790, .962)], 'tail')
    else:
        kit.corner(surf, g, -1, [('x', .420, .752, .890), ('x', xt, .752, .908), ('u', n.TAIL + .10, .764, .914), ('u', -2.08, .880, .930)], 'tail')
        kit.corner(surf, g, -1, [('x', .500, .892, .924), ('x', xt, .912, .956), ('u', n.TAIL + .10, .918, .962), ('u', -2.08, .932, .966)], 'white')
        r = surf.hit((.1, -3, .76), BACK)[0].y; pane(g, [(0, r, .710), (.255, r, .710), (.255, r, .810), (0, r, .810)], 'white', (0, -1, 0), surf)
        pane(g, [(0, f, .280), (.560, f, .280), (.620, f - .02, .392), (0, f, .392)], 'black', (0, 1, 0), surf)
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
STEP, TIPS = .25, (0, .02, .06, .13, .25)
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, -1.233, *RW]
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .055, 'tail': .015}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *RW]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(s, Body(l1), 1))
    keys.remove(n.DLO_REAR); q.DLO_REAR = s.dlo_rear = -1.45       # its side glass runs out to a point under the pillar
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .243, (.13, .16), (.020, .017), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
