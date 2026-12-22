# B1883: the coupe ('Coupe', the made-up "Põrsas 119"), made in Blender from code, in the shape of the classic air-cooled
# rear-engined sports car of about 1974-1989: round lamps standing in the ends of the front wings, the bonnet lower than
# the wings, an upright windscreen, one line falling from the roof to the tail, broad haunches, bumpers of their own with
# bellows at the corners, a slatted engine lid with a ducktail, a red band across the back, wheels of five petals.
# No maker's name, badge, crest or lettering anywhere. (B1819 had made a car of three boxes of it.) The modern car of that
# kind was the Sport (sportcar.py) until B1884: longer, lower, wider, without bumpers.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/coupe.py -- \
#       --out public/models/coupe.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# The real one of those years, with the broad wings: 4.29 m long, 1.775 wide, 1.31 high, wheelbase 2.27, overhangs about
# .88 in front and 1.14 behind. Here 4.31, 1.77, 1.32 and 2.36 (motion.js counts 2.46), overhangs .94 and 1.01: the axles
# lie evenly about the origin and the collision size (thing-rules.js) is 4.38 m long.
#
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, patch, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.065, TAIL=-2.140,                                # with the bumpers 4.31 m long
    TRACK=.765, AXLE=1.18, TYRE_R=.315, ARCH_R={'front': .350, 'rear': .355},   # public/tyres.js wheelSpots.Coupe
    COWL=.53, WS_TOP=.10, DLO_FRONT=.53, DLO_REAR=-1.20, REAR_GLASS=(-.80, -1.42),
    T={
        'ZB': [(2.055, .22), (1.8, .180), (1.18, .160), (0, .155), (-1.18, .170), (-2.16, .27)],
        # narrow in the middle, the haunches over the rear wheels the widest
        'W': [(2.055, .795), (1.7, .834), (1.18, .858), (.75, .824), (.3, .806), (-.4, .808), (-.75, .836), (-1.0, .868), (-1.25, .886), (-1.6, .882), (-2.16, .840)],
        'WS': [(2.055, .725), (1.7, .748), (1.18, .760), (.53, .748), (0, .738), (-.6, .750), (-1.0, .786), (-1.3, .805), (-1.7, .788), (-2.16, .735)],
        'ZS': [(2.055, .600), (1.85, .668), (1.5, .728), (1.18, .764), (.85, .806), (.53, .850), (.3, .864), (0, .868), (-.6, .872), (-1.0, .884), (-1.2, .888), (-1.6, .850), (-1.9, .785), (-2.16, .700)],
        # the crest of the front wing; the side glass, run out to a round end behind; the top of the haunch
        'XE': [(2.055, .605), (1.5, .628), (1.18, .648), (.85, .682), (.53, .722), (.10, .588), (-.25, .570), (-.6, .580), (-.85, .626), (-1.05, .700), (-1.2, .768), (-1.4, .735), (-1.7, .690), (-2.16, .610)],
        'ZE': [(2.055, .752), (1.85, .797), (1.5, .833), (1.18, .855), (.85, .872), (.53, .884), (.10, 1.200), (-.12, 1.236), (-.35, 1.240), (-.6, 1.210), (-.85, 1.136), (-1.05, 1.036), (-1.15, .965), (-1.2, .908), (-1.4, .900), (-1.7, .846), (-1.95, .785), (-2.16, .722)],
        # the side of the bonnet between the wings, of the windscreen, the roof, the rear window and the engine lid
        'XC': [(2.055, .420), (1.5, .470), (1.18, .505), (.85, .565), (.53, .645), (.10, .535), (-.25, .510), (-.6, .490), (-.80, .475), (-1.05, .485), (-1.42, .500), (-1.7, .500), (-2.16, .450)],
        'ZC': [(2.055, .590), (1.85, .645), (1.5, .725), (1.18, .785), (.85, .842), (.53, .892), (.10, 1.252), (-.25, 1.294), (-.55, 1.276), (-.80, 1.218), (-1.05, 1.122), (-1.42, .962), (-1.7, .866), (-1.95, .795), (-2.16, .730)],
        'ZT': [(2.055, .602), (1.85, .660), (1.5, .744), (1.18, .806), (.85, .864), (.53, .908), (.10, 1.286), (-.25, 1.322), (-.55, 1.306), (-.80, 1.250), (-1.05, 1.156), (-1.42, .995), (-1.7, .892), (-1.95, .815), (-2.16, .742)],
    },
    FLANK=((.034, 0), (.006, .26), (0, .50), (.010, .72), (.036, .89)),
    PLAN_NOSE=pchip([(0, .84), (.02, .875), (.06, .91), (.14, .95), (.3, .985), (.5, 1)]), PLAN_TAIL=pchip([(0, .86), (.02, .895), (.06, .93), (.14, .965), (.3, .992), (.45, 1)]),
    BULGE={'nose': .035, 'tail': .025},
    NOSE_AT=pchip([(.20, .100), (.28, .030), (.35, 0), (.535, 0), (.565, .040), (.62, .062), (.70, .100), (.78, .165)]),
    TAIL_AT=pchip([(.25, .100), (.33, .025), (.40, 0), (.565, 0), (.595, .045), (.68, .055), (.74, .085), (1.4, .085)]),
    LEAN_FROM={'nose': 1.55, 'tail': .45})
class Upright(Shape):
    def bow(self, u): return super().bow(u) * .55           # the glass is almost flat, as it was then
DOOR = (.50, -.64)                                          # the only door on a side (public/acts.js doors)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
CORNER, REARLAMP = (.40, 1.55, 1, 45), (.42, -1.70, -1, 45)
EYE = dict(x=.600, z=.655, w=.232, h=.236, tilt=25, turn=4)

STEP = .19
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *n.REAR_GLASS]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))   # where the full body has its corners

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .270, .032)
    kit.mirrors(g, .800, .42, .935, .050, .054, ((.752, .49, .872), (.86, .46, .885)))
    return g

def front(s, surf, g):
    n = s.n
    kit.eye(surf, g, **EYE)
    # the bumper stands out from the body: painted, a dark strip along it, bellows where it meets the wings
    B = [(8, .365, .525), (28, .365, .525), (50, .365, .525), (66, .365, .525)]
    band(surf, g, 'paint', around(surf, CORNER, B), .022, 1, True); band(surf, g, 'paint', flat(1, mirrored([(0, .365, .525), (.49, .365, .525)])), .022)
    band(surf, g, 'black', around(surf, CORNER, [(d, .478, .508) for d, _, _ in B]), .030, 1, True); band(surf, g, 'black', flat(1, mirrored([(0, .478, .508), (.49, .478, .508)])), .030)
    band(surf, g, 'black', around(surf, CORNER, [(d, .526, .556) for d in (8, 28, 50, 72)]), .006, 1, True); band(surf, g, 'black', flat(1, mirrored([(0, .526, .556), (.49, .526, .556)])), .006)
    for d in (69, 74, 79): band(surf, g, 'black', around(surf, CORNER, [(d, .365, .525), (d + 3.2, .365, .525)]), .018, 1, True)
    # indicators and the plate in the bumper, dark mouths under it, the dark lip
    band(surf, g, 'amber', around(surf, CORNER, [(22, .388, .452), (47, .388, .452)]), .030, 1, True)
    band(surf, g, 'white', flat(1, [(.40, .388, .452), (.50, .388, .452)]), .030, both=True)
    band(surf, g, 'white', flat(1, mirrored([(0, .368, .470), (.255, .368, .470)])), .034)
    band(surf, g, 'black', flat(1, mirrored([(0, .215, .300), (.46, .215, .300), (.60, .225, .290)])), .008)
    band(surf, g, 'black', flat(1, mirrored([(0, .318, .350), (.34, .318, .350)])), .004)
    # the bonnet's gaps inside the wings, the vent and the dark cowl before the windscreen
    line(surf, g, [(0, n.NOSE - .085, 3), (.300, n.NOSE - .095, 3), (.400, n.NOSE - .15, 3), (.455, 1.50, 3), (.500, 1.10, 3), (.570, n.COWL + .16, 3), (.40, n.COWL + .185, 3), (0, n.COWL + .215, 3)], DOWN, .010)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.62, -.42, -.2, 0, .2, .42, .62)], .004)

def flank(s, surf, g):
    n, (F, B), a = s.n, DOOR, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda y: s.c['ZS'](y)
    line(surf, g, side([(F, belt(F) - .005), (F, .50), (F - .02, .33), (F - .09, .275), (B + .05, .275), (B, .33), (B, .60), (B + .02, belt(B))]), SIDE)
    line(surf, g, side([(a - .01, .238), (-a + .01, .240)]), SIDE, .036)
    y = B + .14; band(surf, g, 'black', [((3, y + e, .795 - h), (3, y + e, .795 + h), SIDE) for e, h in ((-.09, .008), (-.075, .015), (.075, .015), (.09, .008))], .012, 1, True)
    # the round outline of the glass: a dark edge all along it, the corner behind the mirror, the pillar behind the door
    kit.window_edge(s, g, stops(n))
    line(surf, g, side([(F - .09, belt(F) - .005), (F - .09, belt(F) + .075)]), SIDE, .014, lift=.004)
    line(surf, g, side([(B + .01, belt(B) - .005), (B - .02, 1.04), (B - .055, 1.190)]), SIDE, .042, lift=.004)

def rear(s, surf, g):
    n = s.n
    # the lamps wrap round the corners, a red band runs between them, all in a dark edge
    lo, hi = .598, .692
    band(surf, g, 'black', around(surf, REARLAMP, [(8, lo - .010, hi + .010), (30, lo - .010, hi + .010), (52, lo - .010, hi + .008), (75, lo - .008, hi)]), .004, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, lo - .010, hi + .010), (.505, lo - .010, hi + .010)])), .004)
    band(surf, g, 'tail', around(surf, REARLAMP, [(10, lo, hi), (32, lo, hi), (47, lo, hi - .002)]), .011, 1, True)
    band(surf, g, 'amber', around(surf, REARLAMP, [(49, lo, hi - .002), (62, lo + .002, hi - .006), (72, lo + .004, hi - .012)]), .011, 1, True)
    band(surf, g, 'white', flat(-1, [(.415, lo + .006, lo + .046), (.500, lo + .006, lo + .046)]), .016, 1, True)
    band(surf, g, 'tail', flat(-1, mirrored([(0, lo, hi), (.505, lo, hi)])), .010)
    # the bumper as in front, with two dark horns; the plate between them; the dark foot; the tailpipe on the left
    B = [(8, .400, .560), (28, .400, .560), (50, .400, .560), (66, .400, .560)]
    band(surf, g, 'paint', around(surf, REARLAMP, B), .022, 1, True); band(surf, g, 'paint', flat(-1, mirrored([(0, .400, .560), (.52, .400, .560)])), .022)
    band(surf, g, 'black', around(surf, REARLAMP, [(d, .510, .540) for d, _, _ in B]), .030, 1, True); band(surf, g, 'black', flat(-1, mirrored([(0, .510, .540), (.52, .510, .540)])), .030)
    for d in (69, 74, 79): band(surf, g, 'black', around(surf, REARLAMP, [(d, .400, .560), (d + 3.2, .400, .560)]), .018, 1, True)
    band(surf, g, 'black', flat(-1, [(.300, .392, .592), (.355, .392, .592)]), .048, 1, True)
    band(surf, g, 'white', flat(-1, mirrored([(0, .405, .505), (.255, .405, .505)])), .030)
    band(surf, g, 'black', flat(-1, mirrored([(0, .285, .385), (.60, .290, .385)])), .004)
    band(surf, g, 'chrome', flat(-1, [(-.60, .300, .366), (-.50, .300, .366)]), .030); band(surf, g, 'black', flat(-1, [(-.585, .312, .354), (-.515, .312, .354)]), .034)
    # the engine lid: its gaps, the dark slats under the rear window, the ducktail
    line(surf, g, [(.455, -1.50, 3), (.470, -1.75, 3), (.480, -2.02, 3)], DOWN, .010)
    band(surf, g, 'black', [((x, -1.735, 0), (x, -1.480, 0), DOWN) for x in (-.36, -.18, 0, .18, .36)], .004)
    for i in range(5): band(surf, g, 'hub', [((x, -1.520 - i * .046, 0), (x, -1.502 - i * .046, 0), DOWN) for x in (-.345, 0, .345)], .012)
    band(surf, g, 'black', [((x, n.REAR_GLASS[1] - .012, 0), (x, n.REAR_GLASS[1] + .014, 0), DOWN) for x in (-.49, -.25, 0, .25, .49)], .004)
    ducktail(surf, g)

def ducktail(surf, g):
    """A lip that rises from the engine lid in a hollow curve and dies away towards the haunches."""
    rows = []
    for x in (-.600, -.540, -.40, -.20, 0, .20, .40, .540, .600):
        t = abs(x) / .600; h = .125 * (1 - t ** 4); back = .045 * t * t
        top = lambda y: surf.hit((x, y, 3), DOWN)[0].z
        a, b, c = -1.770, -1.925, -2.075 + back
        rows.append([(x, a, top(a) - .004), (x, b, top(b) + h * .34), (x, c, top(-2.02) + h + .002), (x, c - .012, top(-2.02) + h - .016), (x, c + .035, top(-2.02) - .03)])
    idx = [[g.add(p) for p in r] for r in rows]
    for a, b in zip(idx, idx[1:]):
        for k, way in enumerate(((0, .2, 1), (0, .5, 1), (0, -1, .3), (0, -1, -.3))): g.face((a[k], b[k], b[k + 1], a[k + 1]), 'paint', out=way)
    for r, m in ((idx[0], -1), (idx[-1], 1)): g.face(r, 'paint', out=(m, 0, 0))

def petals(n):
    """The wheel: a bright rim and five broad petals that widen outwards over a dark dish."""
    g, seg, rim = Geo(), 18, .216; circle = kit.tyre(g, n.TYRE_R, rim)
    lip, inner, well = circle(.090, rim + .004), circle(.084, rim - .014), circle(.03, rim - .014)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0)); g.face((inner[i], inner[j], well[j], well[i]), 'hub', out=(0, -math.cos(t), -math.sin(t)))
    g.face(well, 'tyre', out=(1, 0, 0))
    half = ((.040, .026, .078), (.095, .036, .092), (.158, .058, .090), (.188, .046, .082), (.198, .018, .078))      # radius, half width, how far out
    for k in range(5):
        b = 2 * math.pi * k / 5 + math.pi / 2; d, o = Vector((0, math.cos(b), math.sin(b))), Vector((0, -math.sin(b), math.cos(b)))
        L, R = ([g.add(d * r + o * w * m + Vector((x, 0, 0))) for r, w, x in half] for m in (-1, 1))
        for i in range(4): g.face((L[i], L[i + 1], R[i + 1], R[i]), 'rim', out=(1, 0, 0))
        for e, m in ((L, -1), (R, 1)):
            low = [g.add(g.verts[i] - Vector((.035, 0, 0))) for i in e[:4]]
            for i in range(3): g.face((e[i], e[i + 1], low[i + 1], low[i]), 'rim', out=o * m)
    cap = Geo(); kit.cylinder_x(cap, 'hub', .05, .096, 0, 0, .034, 8); g.extend(cap)
    return g

def far(surf, lod):
    g, n = Geo(), N
    def pane(q, mat, out): g.face([g.add(v) for v in q], mat, out=out)
    kit.eye(surf, g, far=True, **EYE)
    X, UP = (1, 0, 0), (0, 0, 1)
    kit.tail_band(g, ((.698, n.TAIL + .028), (.774, n.TAIL + .130)), .603, .692)
    # the dark strip along each bumper and the dark foot of the car
    for y, way, z in ((n.NOSE + .020, 1, .49), (n.TAIL - .016, -1, .52)):
        if lod == 1: patch(surf, g, 'black', (0, way * 3, z), X, UP, 1.28, .035, (0, -way, 0), .014, None, 4, 1)
    if lod == 1:
        patch(surf, g, 'black', (0, -1.62, 3), X, (0, 1, 0), .70, .23, DOWN, .008, None, 2, 1)
        idx = [[g.add(p) for p in ((x, -1.80, surf.hit((x, -1.80, 3), DOWN)[0].z - .004), (x, y, .905), (x, y + .03, .74))] for x, y in ((-.55, -2.04), (.55, -2.04))]
        for k, way in enumerate(((0, 0, 1), (0, -1, 0))): g.face((idx[0][k], idx[1][k], idx[1][k + 1], idx[0][k + 1]), 'paint', out=way)
        for r, m in zip(idx, (-1, 1)): g.face(r, 'paint', out=(m, 0, 0))
    kit.floor(g, .76, n.NOSE - .2, n.TAIL + .2, .20); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Upright(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 24); full.extend(details(s, Body(full)))
    # the plainer ones: flat faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .012, 'tail': .008}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *n.REAR_GLASS]
    l1 = plain(kit.cut(kit.loft(q, s, .9, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys = [n.COWL, n.WS_TOP, n.REAR_GLASS[0], -1.30]; q.DLO_REAR = s.dlo_rear = -1.30; q.REAR_GLASS = (n.REAR_GLASS[0], -1.30)      # both windows end in one place there
    o = to_object(kit.loft(q, s, 3, pick=[0, 2, 7, 8, 9, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': petals(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1883', build(), [''], N)

if __name__ == '__main__': main()
