# B1884: the supercar ('Sport', the made-up "Lambaorgini Orkaan"), made in Blender from code, in the shape of the best-known
# ten-cylinder mid-engined wedge from 2014 on: one line from the nose to the roof, slim lamps shaped like a lying Y, two big
# eight-cornered mouths, a six-cornered side window, a triangular intake before broad haunches, a slatted engine lid, a cut-off dark
# tail with a deep diffuser. No maker's name, badge or lettering. It took the place of the body of sportcar.py (B1619), whose
# tools other scripts still import.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/orkaan.py -- \
#       --out public/models/sportcar.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.46 m long, 1.92 wide, 1.165 high, wheelbase 2.62. Here 4.49, 1.94, 1.17 and 2.68: the axles, the wheels
# and the collision size stay those of the old body, so it drives as before.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.20, TAIL=-2.215,                                 # with the BULGE of both ends 4.49 m long
    TRACK=.845, AXLE=1.34, TYRE_R=.345, ARCH_R={'front': .382, 'rear': .386},   # public/tyres.js wheelSpots.Sport
    COWL=1.04, WS_TOP=.08, DLO_FRONT=.5, DLO_REAR=.5, REAR_GLASS=(-.34, -.66),   # no glass of the loft's own at the sides: see WINDOW
    T={
        'ZB': [(2.20, .165), (1.95, .125), (1.34, .115), (0, .115), (-1.34, .125), (-1.9, .16), (-2.215, .25)],
        # a waist between the arches, the haunches the widest
        'W': [(2.20, .900), (1.8, .938), (1.34, .952), (.9, .925), (.35, .905), (-.3, .915), (-.8, .952), (-1.34, .970), (-1.8, .955), (-2.215, .915)],
        'WS': [(2.20, .815), (1.8, .855), (1.34, .872), (.9, .836), (.3, .806), (-.3, .816), (-.8, .868), (-1.34, .900), (-1.8, .880), (-2.215, .840)],
        'ZS': [(2.20, .500), (1.9, .580), (1.6, .650), (1.34, .690), (1.0, .708), (.5, .730), (0, .756), (-.5, .794), (-1.0, .832), (-1.34, .846), (-1.8, .838), (-2.215, .812)],
        'XE': [(2.20, .740), (1.7, .770), (1.34, .775), (1.04, .765), (.08, .555), (-.2, .535), (-.5, .555), (-.9, .640), (-1.34, .735), (-1.8, .735), (-2.215, .700)],
        'ZE': [(2.20, .525), (1.9, .615), (1.6, .696), (1.34, .748), (1.04, .782), (.08, 1.062), (-.12, 1.092), (-.34, 1.086), (-.66, 1.024), (-1.0, .950), (-1.34, .896), (-1.8, .876), (-2.215, .852)],
        'XC': [(2.20, .480), (1.7, .560), (1.34, .600), (1.04, .690), (.08, .490), (-.2, .462), (-.5, .455), (-.9, .475), (-1.34, .520), (-1.8, .540), (-2.215, .520)],
        'ZC': [(2.20, .545), (1.9, .632), (1.6, .708), (1.34, .758), (1.04, .802), (.08, 1.118), (-.12, 1.142), (-.34, 1.134), (-.66, 1.064), (-1.0, .990), (-1.34, .932), (-1.8, .892), (-2.215, .866)],
        'ZT': [(2.20, .553), (1.9, .640), (1.6, .716), (1.34, .768), (1.04, .816), (.08, 1.146), (-.12, 1.168), (-.34, 1.158), (-.66, 1.086), (-1.0, 1.008), (-1.34, .946), (-1.8, .902), (-2.215, .874)],
    },
    FLANK=((.055, 0), (.020, .20), (0, .46), (.020, .70), (.045, .90)),
    PLAN_NOSE=pchip([(0, .865), (.03, .895), (.08, .925), (.18, .955), (.35, .980), (.6, 1)]),
    PLAN_TAIL=pchip([(0, .945), (.02, .960), (.06, .975), (.14, .990), (.3, 1), (.5, 1)]),
    BULGE={'nose': .055, 'tail': .020},
    NOSE_AT=pchip([(.12, .015), (.18, 0), (.30, 0), (.42, .035), (.50, .075), (.56, .125)]),
    TAIL_AT=pchip([(.16, .30), (.28, .16), (.42, .030), (.50, 0), (.80, 0), (.88, 0)]),
    LEAN_FROM={'nose': 1.75, 'tail': .45})
class Flat(Shape):
    def bow(self, u): return super().bow(u) * .9
WINDOW = [(.900, .752, .764), (.120, .776, 1.018), (-.240, .796, 1.052), (-.660, .922, .944)]    # six corners
INTAKE = [(-.520, .470, .490), (-.800, .330, .650), (-.925, .330, .700)]
DOOR = (.86, -.52)                                          # the only door on a side (public/acts.js doors)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
CORNER, REARLAMP = (.42, 1.62, 1, 38), (.44, -1.72, -1, 40)
STEP = .19
def ends(n): return [n.COWL, n.WS_TOP, n.AXLE, -n.AXLE, *n.REAR_GLASS]
def grow(cols, e, a): return [(y + (a if i == 0 else -a if i == len(cols) - 1 else 0), lo - e, hi + e) for i, (y, lo, hi) in enumerate(cols)]
def sides(cols): return [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in cols]
def lids(cols): return [((x, a, 0), (x, b, 0), DOWN) for x, a, b in cols]
SHELL = [(.470, 2.110, 2.070), (.600, 2.095, 1.900), (.715, 2.010, 1.660), (.785, 1.900, 1.480)]
def fork(surf, g, w, lift):
    """The front lamp: a Y that lies on its side, its stem towards the nose's middle."""
    line(surf, g, [(.500, 2.085, 3), (.640, 1.985, 3), (.765, 1.880, 3)], DOWN, w, 'head', lift)
    line(surf, g, [(.640, 1.985, 3), (.695, 1.800, 3), (.768, 1.560, 3)], DOWN, w, 'head', lift)

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); lid(surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .240, .030)
    kit.mirrors(g, .850, .56, .868, .078, .044, ((.760, .66, .792), (.900, .60, .842)))
    return g

def front(s, surf, g):
    n = s.n
    band(surf, g, 'black', lids(SHELL), .004, 2, True); fork(surf, g, .032, .010)
    # two mouths with cut corners from the plate to the corner, a painted blade in each; the dark edge of the floor
    band(surf, g, 'black', flat(1, [(.215, .235, .285), (.330, .185, .405), (.560, .185, .430)]), .006, 1, True)
    band(surf, g, 'black', around(surf, CORNER, [(14, .185, .430), (36, .195, .430), (50, .240, .400)]), .006, 1, True)
    line(surf, g, [(.330, 3.7, .392), (.445, 3.7, .300), (.560, 3.7, .286)], (0, -1, 0), .026, 'paint', .016)
    line(surf, g, [(.445, 3.7, .300), (.400, 3.7, .200)], (0, -1, 0), .022, 'paint', .016)
    band(surf, g, 'black', flat(1, mirrored([(0, .135, .175), (.60, .135, .175)])), .022)
    band(surf, g, 'black', flat(1, mirrored([(0, .285, .400), (.150, .285, .400), (.262, .300, .400)])), .008); band(surf, g, 'white', flat(1, mirrored([(0, .295, .390), (.235, .295, .390)])), .020)
    # the bonnet: two folds that open towards the windscreen, the gaps of the lid; the cowl
    line(surf, g, [(.200, 2.13, 3), (.310, 1.70, 3), (.470, 1.14, 3)], DOWN, .014, 'seam', .002)
    line(surf, g, [(0, 1.98, 3), (.380, 1.96, 3), (.500, 1.66, 3), (.590, 1.16, 3)], DOWN, .009)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .055), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.66, -.45, -.22, 0, .22, .45, .66)], .004)

def flank(s, surf, g):
    n, (F, B), a = s.n, DOOR, s.n.AXLE - s.n.ARCH_R['front']
    # the window's six corners in a dark edge, the pillar in it
    band(surf, g, 'black', sides(grow(WINDOW, .016, .045)), .005, 3, True); band(surf, g, 'glass', sides(WINDOW), .011, 3, True)
    line(surf, g, side([(-.200, .800), (-.235, 1.045)]), SIDE, .022, lift=.015)
    # the door: down from the window's front point, back along the sill, up before the intake
    line(surf, g, side([(F, .742), (F + .010, .52), (F - .06, .26), (B + .10, .235), (B + .02, .34), (B, .48), (B - .04, .70), (B - .06, .860)]), SIDE, .010)
    # the intake before the haunch, a painted blade across it; a fold from the front arch rises to it
    band(surf, g, 'black', sides(INTAKE), .005, 2, True); line(surf, g, side([(-.690, .370), (-.900, .610)]), SIDE, .026, 'paint', .014)
    line(surf, g, side([(.92, .330), (.40, .385), (-.10, .440), (-.50, .478)]), SIDE, .012, 'seam', .002)
    line(surf, g, side([(a - .02, .178), (0, .172), (-a + .02, .178)]), SIDE, .060, lift=.006)
    # a dark slot behind the window leads air over the haunch
    band(surf, g, 'black', sides([(-.700, .900, .924), (-.800, .876, .946), (-.950, .890, .908)]), .005, 1, True)
    line(surf, g, side([(B + .10, .690), (B + .24, .684)]), SIDE, .018, lift=.006)

def lid(surf, g):
    """The engine lid behind the rear window: a dark field that narrows, five painted slats stand over it; the buttresses beside it."""
    n = N; a, b = n.REAR_GLASS[1] - .02, -1.720
    half = lambda y: .405 - .10 * (a - y) / (a - b)
    band(surf, g, 'black', [((-half(y) * t, y, 0), (half(y) * t, y, 0), DOWN) for y, t in ((a, 1), (-1.0, 1), (-1.34, 1), (b, 1))], .004, 4)
    for i in range(6):
        y = -.735 - i * .165; w = half(y) - .012; z = lambda x, yy: surf.hit((x, yy, 3), DOWN)[0].z
        kit.slab(g, [[(x, y + .012 - abs(x) * .10, z(x, y) + .004), (x, y - .108 - abs(x) * .10, z(x, y - .10) + .030), (x, y - .116 - abs(x) * .10, z(x, y - .10) + .020), (x, y, z(x, y) - .004)] for x in (-w, 0, w)], 'paint')
    for m in (1, -1): line(surf, g, [(m * .420, a, 3), (m * .400, -1.10, 3), (m * .330, b - .02, 3)], DOWN, .012, 'seam', .003, False)
    band(surf, g, 'black', lids([(-.44, a + .035, a - .012), (0, a + .035, a - .012), (.44, a + .035, a - .012)]), .006)

def rear(s, surf, g):
    # the dark tail: a mesh from side to side, in it lying Ys, the lip over it
    band(surf, g, 'black', flat(-1, mirrored([(0, .610, .800), (.50, .610, .800), (.700, .590, .810)])), .004)
    band(surf, g, 'black', around(surf, REARLAMP, [(20, .600, .806), (38, .610, .806), (54, .660, .800)]), .004, 1, True)
    for z in (.650, .705, .760): band(surf, g, 'hub', flat(-1, [(-.44, z - .006, z + .006), (.44, z - .006, z + .006)]), .009)
    Y = lambda pts, w: line(surf, g, [(x, -3.7, z) for x, z in pts], BACK, w, 'tail', .012)
    Y([(.460, .706), (.600, .706), (.745, .768)], .024); Y([(.600, .706), (.745, .640)], .024)
    band(surf, g, 'tail', around(surf, REARLAMP, [(27, .752, .776), (52, .762, .784)]), .012, 1, True)
    band(surf, g, 'amber', flat(-1, [(.660, .694, .718), (.735, .690, .722)]), .012, 1, True)
    rows = []
    for x in (-.80, -.50, 0, .50, .80):
        z = surf.hit((x, -2.13, 3), DOWN)[0].z; y = surf.hit((x, -3.7, .780), BACK)[0].y
        rows.append([(x, y + .20, z - .002), (x, y - .030, z + .034), (x, y - .030, z + .016), (x, y + .10, z - .030)])
    kit.slab(g, rows, 'paint'); y = rows[2][1][1]; z = rows[2][1][2]
    g.face([g.add(v) for v in ((-.13, y - .003, z - .016), (.13, y - .003, z - .016), (.13, y - .003, z - .004), (-.13, y - .003, z - .004))], 'tail', out=(0, -1, 0))
    # the painted bumper with the plate; the deep dark foot with fins, two six-cornered pipes
    band(surf, g, 'black', flat(-1, mirrored([(0, .470, .585), (.262, .470, .585)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, .480, .575), (.245, .480, .575)])), .010)
    band(surf, g, 'black', flat(-1, mirrored([(0, .270, .455), (.440, .270, .455), (.620, .270, .400), (.740, .300, .330)])), .005)
    band(surf, g, 'black', flat(-1, [(.660, .440, .460), (.735, .410, .560), (.800, .430, .570)]), .005, 1, True)
    # the diffuser: a dark floor that rises to the back, four fins under it
    kit.slab(g, [[(x, -1.86, .135), (x, y0, .235), (x, y0, .275), (x, -1.86, .20)] for x, y0 in ((-.66, -2.13), (-.52, -2.235), (.52, -2.235), (.66, -2.13))], 'black')
    for x in (-.40, -.135, .135, .40): kit.slab(g, [[(x + e, -1.90, .125), (x + e, -2.225, .150), (x + e, -2.245, .262), (x + e, -1.90, .16)] for e in (-.008, .008)], 'hub')
    for m in (1, -1):
        for r, mat, e in ((.062, 'chrome', 0), (.046, 'black', .004)):
            P = [(m * .245 + r * 1.35 * c, .385 + r * d) for c, d in ((-1, 0), (-.55, -1), (.55, -1), (1, 0), (.55, 1), (-.55, 1))]
            y = -2.250 - e; idx = [g.add((x, y, z)) for x, z in P]; g.face(idx, mat, out=(0, -1, 0))
            if mat == 'chrome':
                back = [g.add((x, y + .14, z)) for x, z in P]
                for i in range(6): g.face((idx[i], idx[(i + 1) % 6], back[(i + 1) % 6], back[i]), mat, away=(m * .245, y, .385))

def on(surf, g, mat, pts, d, lift, level=False):
    """One flat field through points of the surface seen along d, on both sides: the plainer bodies have it instead of a band.
    level: square to d, as far out as its outermost point."""
    d = Vector(d); P = []
    for p in map(Vector, pts):
        for _ in range(20):                                   # a point just past the edge of the plainer body moves in
            if surf.hit(p, d)[0] is None: p = Vector((p.x * .985, p.y * .985 if d.z else p.y, p.z + .004 * (d.y != 0)))
        P.append(surf.hit(p, d)[0] - d * lift)
    if level: far = min(p.dot(d) for p in P); P = [p + d * (far - p.dot(d)) for p in P]
    for m in (1, -1): g.face([g.add((p.x * m, p.y, p.z)) for p in P], mat, out=(-d.x * m, -d.y, -d.z))
def ring(cols): return [(3, y, lo) for y, lo, _ in cols] + [(3, y, hi) for y, lo, hi in reversed(cols) if hi - lo > .03]

def far(surf, lod):
    g, n = Geo(), N; pane = lambda q, mat, out: g.face([g.add(v) for v in q], mat, out=out)
    on(surf, g, 'glass', ring(WINDOW), SIDE, .020); on(surf, g, 'black', ring(INTAKE), SIDE, .010, True)
    if lod == 1:
        on(surf, g, 'black', [(x, a, 3) for x, a, _ in SHELL] + [(x, b, 3) for x, _, b in reversed(SHELL)], DOWN, .014)
        for q in ([(.50, 2.095), (.64, 2.005), (.765, 1.905), (.765, 1.860), (.64, 1.965), (.50, 2.055)], [(.625, 1.985), (.755, 1.560), (.785, 1.560), (.66, 1.985)]): on(surf, g, 'head', [(x, y, 3) for x, y in q], DOWN, .024)
    else: on(surf, g, 'head', [(x, y, 3) for x, y in ((.55, 2.05), (.74, 1.90), (.74, 1.62), (.55, 1.98))], DOWN, .020)
    on(surf, g, 'black', [(x, 3.7, z) for x, z in ((.215, .285), (.330, .185), (.620, .190), (.620, .420), (.330, .405))], (0, -1, 0), .012, True)
    z = lambda y: surf.hit((0, y, 3), DOWN)[0].z + .014; Y = (n.REAR_GLASS[1] - .02, -1.18, -1.72); W = (.40, .36, .31)
    for i in (0, 1): pane([(-W[i], Y[i], z(Y[i])), (W[i], Y[i], z(Y[i])), (W[i + 1], Y[i + 1], z(Y[i + 1])), (-W[i + 1], Y[i + 1], z(Y[i + 1]))], 'black', (0, 0, 1))
    if lod == 1:
        for y in (-.88, -1.16, -1.44): w = .39 - (-.68 - y) * .09; pane([(-w, y, z(y) + .004), (w, y, z(y) + .004), (w, y - .10, z(y - .10) + .024), (-w, y - .10, z(y - .10) + .024)], 'paint', (0, 0, 1))
    y = n.TAIL - .022
    pane([(-.84, y, .60), (.84, y, .60), (.84, y, .805), (-.84, y, .805)], 'black', (0, -1, 0))
    pane([(-.60, y + .03, .27), (.60, y + .03, .27), (.60, y, .45), (-.60, y, .45)], 'black', (0, -1, 0))
    for m in (1, -1):
        for q in ([(.46, .694), (.60, .694), (.60, .720), (.46, .720)], [(.60, .706), (.80, .745), (.80, .782), (.60, .722)], [(.60, .692), (.80, .628), (.80, .662), (.60, .710)]):
            pane([(m * x, y - .006, z) for x, z in q], 'tail', (0, -1, 0))
    if lod == 1: pane([(-.245, y - .004, .48), (.245, y - .004, .48), (.245, y - .004, .575), (-.245, y - .004, .575)], 'white', (0, -1, 0))
    kit.floor(g, .84, n.NOSE - .2, n.TAIL + .25, .15); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Flat(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 24); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .005}}); keys = [n.COWL, n.WS_TOP, *n.REAR_GLASS]
    l1 = plain(kit.cut(kit.loft(q, s, 1.6, pick=[0, 2, 4, 7, 8, 9, 11], tips=(0, .10), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 4, 7, 8, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .262, (.10, .24), (.020, .014), .315)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
