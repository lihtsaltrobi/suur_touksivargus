# B1884, B1904: the electric saloon ('Tosla', the made-up "Tõsla Mudel Kolm"), made in Blender from code, after a sheet of side, front and
# rear views of the best-known electric saloon of 2017-2023: a smooth closed nose, a short low bonnet between higher wings, one glass arc
# from the bonnet over a black roof down to a short high boot with a lip, slim lamps that point down inwards, a black edge round
# side windows that end in a point, handles level with the doors, dark closed wheels with five slots, red brackets in dark lamps behind.
# No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/tosla.py -- \
#       --out public/models/tosla.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.69 m long, 1.85 wide, 1.44 high, wheelbase 2.88. Here all of it times .986, so that the wheelbase is 2.84: 4.62 long.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, wrap, pane, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
WS, RW = .42, (-1.00, -1.95)                                # top of the flat part of the windscreen; the rear window: from the black roof to its foot
T = {
    'ZB': [(2.22, .160), (2.0, .155), (1.42, .150), (0, .150), (-1.42, .160), (-1.9, .195), (-2.275, .275)],
    'W': [(2.22, .862), (1.9, .894), (1.42, .915), (1.0, .900), (.4, .886), (-.5, .886), (-1.0, .899), (-1.42, .915), (-1.8, .906), (-2.275, .868)],
    'WS': [(2.22, .770), (1.9, .822), (1.42, .836), (1.0, .806), (.84, .794), (0, .776), (-.6, .772), (-1.16, .768), (-1.36, .758), (-1.46, .738), (-1.56, .706), (-1.75, .756), (-1.95, .786), (-2.275, .772)],
    # the foot of the side glass rises at its end, where it meets the arc in a point
    'ZS': [(2.22, .580), (2.08, .650), (1.9, .714), (1.42, .826), (1.0, .886), (.84, .905), (.5, .940), (0, .972), (-.43, .990), (-1.0, 1.024), (-1.16, 1.034), (-1.36, 1.052), (-1.46, 1.082), (-1.56, 1.134), (-1.75, 1.030), (-1.95, .985), (-2.275, .944)],
    # the crest of the wing stands over the bonnet; the top of the side glass is one arc
    'XE': [(2.22, .715), (1.9, .772), (1.42, .784), (.97, .782), (.84, .782), (.62, .726), (.42, .690), (.196, .650), (-.084, .616), (-.355, .600), (-.78, .602), (-1.15, .636), (-1.36, .664), (-1.56, .696), (-1.75, .716), (-1.95, .728), (-2.275, .716)],
    'ZE': [(2.22, .656), (2.08, .732), (1.92, .800), (1.72, .862), (1.51, .904), (1.25, .926), (.97, .922), (.84, .924), (.768, .962), (.537, 1.092), (.42, 1.150), (.196, 1.247), (-.084, 1.314), (-.355, 1.341), (-.50, 1.340), (-.781, 1.319), (-1.15, 1.250), (-1.36, 1.200), (-1.56, 1.146), (-1.75, 1.086), (-1.95, 1.036), (-2.275, .976)],
    'XC': [(2.22, .540), (1.9, .625), (1.42, .668), (1.2, .690), (.97, .706), (.42, .622), (.10, .576), (-.3, .548), (-.7, .544), (-1.1, .556), (-1.55, .570), (-1.95, .556), (-2.1, .590), (-2.275, .600)],
    'ZC': [(2.22, .664), (2.08, .730), (1.92, .792), (1.72, .850), (1.51, .896), (1.25, .924), (.97, .930), (.42, 1.204), (.196, 1.298), (0, 1.346), (-.3, 1.386), (-.5, 1.390), (-.8, 1.374), (-1.1, 1.330), (-1.55, 1.218), (-1.95, 1.084), (-2.1, 1.046), (-2.275, 1.018)],
    'ZT': [(2.22, .668), (2.13, .706), (2.03, .746), (1.92, .782), (1.82, .812), (1.72, .838), (1.61, .864), (1.51, .886), (1.40, .904), (1.25, .922), (1.10, .934), (.97, .938), (.42, 1.254), (.31, 1.304), (.10, 1.368), (-.10, 1.404), (-.31, 1.420), (-.47, 1.424), (-.62, 1.420), (-.78, 1.409), (-.94, 1.392), (-1.25, 1.335), (-1.56, 1.247), (-1.95, 1.102), (-2.08, 1.064), (-2.18, 1.046), (-2.275, 1.040)],
}
N = kit.Numbers(
    NOSE=2.22, TAIL=-2.275,                                 # with the BULGE of both ends 4.62 m long
    TRACK=.795, AXLE=1.42, TYRE_R=.335, ARCH_R={'front': .368, 'rear': .368},   # public/tyres.js wheelSpots.Tosla
    COWL=.97, WS_TOP=WS, DLO_FRONT=.84, DLO_REAR=-1.56, REAR_GLASS=(WS + .001, RW[1]), T=T,       # glass from the bonnet to the boot
    FLANK=((.042, 0), (.008, .22), (0, .44), (.016, .72), (.040, .90)),
    PLAN_NOSE=pchip([(0, .74), (.02, .80), (.06, .862), (.13, .918), (.25, .960), (.45, .988), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .880), (.02, .915), (.06, .948), (.14, .976), (.3, .994), (.5, 1)]),
    BULGE={'nose': .095, 'tail': .034},
    NOSE_AT=pchip([(.17, .110), (.23, .010), (.30, .012), (.40, .004), (.50, 0), (.58, .004), (.66, .012), (.75, .030)]),
    # under the lip the boot's face falls inwards, the bumper stands out again
    TAIL_AT=pchip([(.25, .085), (.33, .035), (.44, .004), (.55, 0), (.65, .004), (.70, .022), (.79, .068), (.92, .064), (.99, .036), (1.04, .010), (1.4, .010)]),
    LEAN_FROM={'nose': 1.5, 'tail': .40})
DOOR, REAR_END = (.866, -.265), -1.290                      # front door (public/acts.js doors), the rear door's end
class Arc(Shape):
    """The windscreen is flat, but the side glass below it follows its own arc."""
    def __init__(self, n):
        super().__init__(n)
        for k in ('XE', 'ZE'): self.c[k] = pchip(n.T[k])

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
HEADLAMP = [('x', .435, .646, .662), ('x', .505, .632, .714), ('x', .600, .626, .758), ('x', .700, .634, .792), ('u', 1.93, .672, .812), ('u', 1.80, .748, .842), ('u', 1.66, .834, .862)]
TAILLAMP = [('x', .362, .848, .858), ('x', .400, .846, .922), ('x', .455, .846, .950), ('x', .556, .842, .958), ('x', .606, .806, .962), ('x', .735, .806, .966), ('u', -2.17, .806, .962), ('u', -2.08, .848, .958), ('u', -1.87, .940, .952)]
STEP, TIPS = .25, (0, .02, .06, .13, .25)
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, n.AXLE, -n.AXLE, .62, .10, -1.70, *RW]
def black_roof(g):
    """Between the windscreen and the rear window the glass is a black roof."""
    v = g.verts; up = lambda f: abs((v[f[1]] - v[f[0]]).cross(v[f[2]] - v[f[0]]).normalized().z) > .6
    g.faces = [(f, 'black' if m == 'glass' and all(RW[0] - .01 < v[i].y < .36 for i in f) and up(f) else m) for f, m in g.faces]
    return g

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'paint', .280, .034)
    kit.mirrors(g, .772, .620, 1.012, .060, .050, ((.735, .690, .940), (.870, .640, .955)))
    return g

def front(s, surf, g):
    n = s.n
    # slim lamps that sweep up the wings and point down inwards: dark glass, a bright blade along the top, a thin line along the foot
    band(surf, g, 'black', wrap(surf, 1, 42, HEADLAMP), .004, 1, True)
    band(surf, g, 'head', wrap(surf, 1, 42, [('x', .540, .700, .718), ('x', .605, .706, .748), ('x', .700, .732, .782), ('u', 1.93, .762, .804), ('u', 1.80, .800, .834), ('u', 1.71, .834, .846)]), .010, 1, True)
    band(surf, g, 'chrome', wrap(surf, 1, 42, [('x', .465, .646, .656), ('x', .600, .636, .648), ('x', .700, .644, .656), ('u', 1.95, .674, .686)]), .010, 1, True)
    for a, b in ((.565, .615), (.640, .695)): band(surf, g, 'hub', flat(1, [(a, .662, .690), (b, .664, .700)]), .010, 1, True)
    band(surf, g, 'amber', wrap(surf, 1, 42, [('u', 1.90, .712, .742), ('u', 1.83, .752, .778)]), .009, 1, True)
    # the closed nose: only the edge of the bonnet, the plate, low down a flat slot
    line(surf, g, [(0, 2.185, 3), (.27, 2.150, 3), (.385, 2.075, 3), (.480, 1.90, 3), (.575, 1.55, 3), (.690, 1.02, 3)], DOWN, .009)
    band(surf, g, 'white', flat(1, mirrored([(0, .392, .488), (.250, .392, .488)])), .010)
    band(surf, g, 'black', flat(1, mirrored([(0, .236, .312), (.410, .236, .312), (.500, .236, .300), (.545, .238, .252)])), .005)
    for m in (1, -1): line(surf, g, [(.800 * m, 3.7, .470), (.775 * m, 3.7, .375), (.700 * m, 3.7, .335), (.560 * m, 3.7, .330)], (0, -1, 0), .012, 'seam', .003, False)
    # the dark foot of the windscreen
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .030), 0), (x, f(x, n.COWL - .02), 0), DOWN) for x in (-.69, -.5, -.25, 0, .25, .5, .69)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F - .01, belt(F) - .004), (F, .60), (F - .004, .36), (F - .03, .286), (B + .03, .286), (B, .32), (B, .62), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, .288), (-.86, .290), (-.97, .335), (-1.07, .430), (-1.18, .610), (-1.265, .790), (E - .01, .880), (E + .012, .960), (E + .03, belt(E) - .004)]), SIDE)
    line(surf, g, side([(1.03, .236), (-1.03, .240)]), SIDE, .010, 'seam'); line(surf, g, side([(1.03, .170), (-1.03, .172)]), SIDE, .036)
    for y in (-.115, -1.075):                               # handles level with the door: a slim dark hook
        band(surf, g, 'black', [((3, y + e, lo), (3, y + e, hi), SIDE) for e, lo, hi in ((-.098, .866, .884), (-.060, .858, .884), (-.030, .858, .872), (.098, .856, .866))], .005, 1, True)
    band(surf, g, 'black', [((3, u, lo), (3, u, hi), SIDE) for u, lo, hi in ((.935, .764, .776), (1.025, .722, .774), (1.085, .762, .772))], .006, 1, True)
    # the side glass: a broad black edge all round it, black pillars, the black corner that holds the mirror
    stops = kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS)
    kit.window_edge(s, g, stops, .026, .006, 'black')
    line(surf, g, side([(.875, belt(.875) + .004), (.55, belt(.55) - .006), (0, belt(0) - .006), (-.6, belt(-.6) - .006), (-1.16, belt(-1.16) - .006), (-1.37, belt(-1.37) - .006), (-1.47, belt(-1.47) - .004), (-1.575, 1.140)]), SIDE, .018, 'black', .007)
    band(surf, g, 'black', [((3, u, belt(u) + .002), (3, u, hi), SIDE) for u, hi in ((.85, .925), (.690, 1.004), (.610, .950))], .007, 1, True)
    line(surf, g, side([(-.345, belt(-.34) + .004), (-.418, 1.332)]), SIDE, .120, lift=.004)
    line(surf, g, side([(-1.174, belt(-1.17) + .004), (-1.170, 1.236)]), SIDE, .040, lift=.004)

def rear(s, surf, g):
    n = s.n
    # dark lamps with a red bracket in them: along the top, down the corner and a little back along the foot
    band(surf, g, 'black', wrap(surf, -1, 42, TAILLAMP), .004, 1, True)
    band(surf, g, 'tail', wrap(surf, -1, 42, [('x', .392, .872, .908), ('x', .455, .908, .942), ('x', .556, .916, .950), ('x', .728, .922, .958)]), .010, 1, True)
    band(surf, g, 'tail', wrap(surf, -1, 42, [('x', .728, .814, .958), ('x', .775, .814, .958), ('u', -2.13, .818, .954)]), .010, 1, True)
    band(surf, g, 'tail', wrap(surf, -1, 42, [('x', .610, .814, .846), ('x', .728, .814, .848)]), .010, 1, True)
    band(surf, g, 'white', flat(-1, [(.470, .882, .892), (.715, .882, .892)]), .009, 1, True)
    # the lid: its edge from lamp to lamp, its gaps, the plate, a lip that kicks up at the end
    line(surf, g, [(-.385, -3.7, .850), (.385, -3.7, .850)], BACK, .010, both=False)
    line(surf, g, [(.584, -3.7, .806), (.580, -3.7, .700), (.545, -3.7, .646), (.460, -3.7, .626), (0, -3.7, .626)], BACK, .009)
    band(surf, g, 'black', flat(-1, mirrored([(0, .690, .806), (.268, .690, .806)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .698, .798), (.255, .698, .798)])), .009)

    kit.slab(g, [[(x, y + .15, z - .004), (x, y - .006, z + h), (x, y - .016, z + h - .012), (x, y + .03, z - .045)] for x, y, z, h in
                 ((x, surf.hit((x, -3.7, 1.000), BACK)[0].y, surf.hit((x, -2.18, 3), DOWN)[0].z, .026 * (1 - (abs(x) / .68) ** 4) + .002) for x in (-.64, -.40, 0, .40, .64))], 'paint')
    band(surf, g, 'tail', [((x, -1.09, 0), (x, -1.06, 0), DOWN) for x in (-.13, .13)], .006)
    # the foot: a broad dark tray without tailpipes, reflectors over its ends
    band(surf, g, 'black', flat(-1, mirrored([(0, .200, .292), (.545, .200, .292), (.690, .200, .222)])), .005)
    for x in (.14, .34): band(surf, g, 'hub', flat(-1, [(x - .007, .200, .270), (x + .007, .200, .270)]), .016, 1, True)
    band(surf, g, 'tail', flat(-1, [(.470, .386, .400), (.600, .372, .400), (.710, .374, .384)]), .008, 1, True)

def disc(n):
    """The wheel: a dark closed disc in a thin bright edge, five slots that widen outwards."""
    g, seg, rim = Geo(), 20, .252; circle = kit.tyre(g, n.TYRE_R, rim, .30, seg)
    lip, inner, mid, cap = circle(.090, rim + .004), circle(.090, rim - .010), circle(.098, .150), circle(.092, .040)
    for i in range(seg):
        j = (i + 1) % seg
        for a, b, mat in ((lip, inner, 'rim'), (inner, mid, 'hub'), (mid, cap, 'hub')): g.face((a[i], a[j], b[j], b[i]), mat, out=(1, 0, 0))
    g.face(cap, 'black', out=(1, 0, 0))
    for k in range(5):
        t = math.pi / 2 + math.pi / 5 + 2 * math.pi * k / 5; d, o = Vector((0, math.cos(t), math.sin(t))), Vector((0, -math.sin(t), math.cos(t)))
        P = [(.062, .012, .097), (.150, .036, .102), (.228, .060, .0955)]
        rows = [[g.add(d * r + o * w * m + Vector((x, 0, 0))) for m in (-1, 1)] for r, w, x in P]
        for a, b in zip(rows, rows[1:]): g.face((a[0], a[1], b[1], b[0]), 'black', out=(1, 0, 0))
    return g

def far(s, surf, lod):
    g, n = Geo(), N; xn, xt = (s.place(s.profile(u)[7][0], u, .8)[0] - .012 for u in (n.NOSE, n.TAIL))      # the lamps bend with the corners of this body
    f, r = surf.hit((.1, 3, .45), (0, -1, 0))[0].y, surf.hit((.1, -3, .74), BACK)[0].y
    kit.corner(surf, g, 1, [('x', .400, .612, .636), ('x', xn, .600, .652), ('u', n.NOSE - .12, .616, .712), ('u', 1.70, .766, .842)], 'head')
    kit.corner(surf, g, -1, [('x', .385, .850, .945), ('x', xt, .806, .958), ('u', n.TAIL + .12, .810, .958)][:4 - lod], 'tail')
    if lod == 1:
        kit.corner(surf, g, -1, [('x', .430, .860, .905), ('x', xt - .03, .846, .912)], 'black', .045)
        pane(g, [(0, f, .236), (.545, f, .236), (.470, f, .312), (0, f, .312)], 'black', (0, 1, 0), surf)
        pane(g, [(0, r, .698), (.255, r, .698), (.255, r, .798), (0, r, .798)], 'white', (0, -1, 0), surf)

    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Arc(n)
    full = black_roof(kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 20)); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .06, 'tail': .015}}); keys = [1.60, n.COWL, n.WS_TOP, .10, n.DLO_REAR, *RW]
    l1 = black_roof(plain(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .10), keys=keys), n, 6))); l1.extend(far(s, Body(l1), 1))
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 11], tips=(0, .12), keys=[1.60, n.COWL, .16, *RW]), 'l2', closed=True); l2 = black_roof(plain(from_object(o))); remove(o)
    l2.extend(far(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': disc(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
