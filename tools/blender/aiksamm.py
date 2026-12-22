# B1884: the moped car ('Aiksamm', the made-up "Aiksamm 45"), made in Blender from code: 2.9 m of car with two seats and two
# doors. The cabin is all of it: a stub of a bonnet, a windscreen that goes on in the same slope, tall windows, an upright
# back, small wheels in the very corners, dark plastic round the arches and along the foot, big oval lamps. It is funny by its
# proportions and by nothing else. No maker's name, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/aiksamm.py -- \
#       --out public/models/aiksamm.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real ones: 2.76-2.95 m long, 1.45-1.50 wide, 1.45-1.52 high, wheelbase 1.75-1.85. Here 2.86, 1.49, 1.51 and 1.86.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, mirrored, patch, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
F, R = 1.385, -1.415
N = kit.Numbers(
    NOSE=F, TAIL=R, TRACK=.640, AXLE=.93, TYRE_R=.260, ARCH_R={'front': .300, 'rear': .300},   # public/tyres.js wheelSpots.Aiksamm
    COWL=.90, WS_TOP=.12, DLO_FRONT=.82, DLO_REAR=-1.12,
    T={
        'ZB': [(F, .205), (1.1, .185), (0, .185), (-1.1, .185), (R, .205)],
        'W': [(F, .690), (1.1, .728), (.93, .734), (.3, .722), (-.5, .724), (-.93, .736), (R, .712)],
        'WS': [(F, .610), (1.1, .668), (.90, .682), (.3, .690), (-.5, .692), (-.93, .690), (R, .655)],
        'ZS': [(F, .640), (1.15, .765), (.90, .850), (.4, .890), (0, .906), (-.6, .930), (-1.12, .952), (R, .960)],
        'XE': [(F, .560), (1.15, .622), (.90, .655), (.5, .610), (.12, .572), (-.2, .562), (-.8, .556), (R, .530)],
        'ZE': [(F, .690), (1.15, .815), (.90, .892), (.5, 1.180), (.12, 1.372), (-.2, 1.412), (-.8, 1.404), (-1.12, 1.386), (R, 1.360)],
        'XC': [(F, .430), (1.15, .500), (.90, .580), (.5, .548), (.12, .515), (-.2, .505), (-.8, .500), (R, .470)],
        'ZC': [(F, .712), (1.15, .848), (.90, .928), (.12, 1.440), (-.2, 1.478), (-.8, 1.468), (-1.12, 1.448), (R, 1.418)],
        'ZT': [(F, .722), (1.15, .866), (.90, .950), (.12, 1.470), (-.2, 1.506), (-.5, 1.508), (-.8, 1.498), (-1.12, 1.476), (R, 1.444)],
    },
    FLANK=((.020, 0), (.002, .25), (.004, .50), (.012, .74), (.018, .90)),
    PLAN_NOSE=pchip([(0, .80), (.02, .85), (.06, .90), (.14, .95), (.3, .99), (.45, 1)]), PLAN_TAIL=pchip([(0, .90), (.02, .93), (.06, .96), (.14, .985), (.3, 1)]),
    BULGE={'nose': .060, 'tail': .035},
    NOSE_AT=pchip([(.22, .040), (.32, 0), (.46, 0), (.60, .030), (.72, .090)]),
    TAIL_AT=pchip([(.25, .040), (.34, 0), (.52, 0), (.60, .020), (.92, .030), (1.10, .060), (1.42, .150)]),
    LEAN_FROM={'nose': 1.05, 'tail': .60})
DOOR = (.60, -.56)                                          # the only door on a side (public/acts.js doors)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
CORNER, REARCORNER = (.36, 1.00, 1, 45), (.40, -1.05, -1, 45)
STEP = .34
def flat(way, cols): return [((x, way * 2.9, lo), (x, way * 2.9, hi), (0, -way, 0)) for x, lo, hi in cols]    # carkit's, for so short a car
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, n.AXLE, -n.AXLE]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .03, .10, .22))

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 8, 'black', .250, .054)      # the broad plastic arches
    kit.mirrors(g, .715, .52, 1.000, .060, .070, ((.655, .58, .925), (.76, .56, .945)))
    return g

def lamps(surf, g, far=False):
    """Big ovals that lean back in the corners, out of all proportion to the car."""
    for m in (1, -1):
        t, e = math.radians(28), math.radians(24); d = Vector((-math.sin(t) * math.cos(e) * m, -math.cos(t) * math.cos(e), -math.sin(e))); u = Vector((math.cos(t), -math.sin(t) * m, 0)); v = u.cross(d)
        if v.z < 0: v = -v
        c = surf.hit(Vector((.492 * m, 0, .605)) - d * 3 + Vector((0, 1.0, 0)), d)[0]; w, h = .250, .190
        if far:
            q = [c - d * .045 + u * (math.cos(a) * w / 2) + v * (math.sin(a) * h / 2) for a in (math.pi * (2 * i + 1) / 6 for i in range(6))]; g.face([g.add(p) for p in q], 'head', out=-d); continue
        patch(surf, g, 'black', c, u, v, w + .034, h + .034, d, .004, 2.2, 8, 3, .4); patch(surf, g, 'head', c, u, v, w, h, d, .017, 2.2, 8, 3, .4)

def front(s, surf, g):
    n = s.n
    lamps(surf, g)
    # a dark plastic foot of the bumper, a small mouth, the plate, indicators beside
    band(surf, g, 'black', flat(1, mirrored([(0, .215, .318), (.46, .215, .318)])), .008)
    band(surf, g, 'black', around(surf, CORNER, [(8, .215, .318), (34, .215, .318), (60, .222, .318)]), .008, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .505, .572), (.20, .505, .572), (.30, .528, .560)])), .005)
    band(surf, g, 'chrome', flat(1, [(-.22, .534, .544), (.22, .534, .544)]), .010)
    band(surf, g, 'white', flat(1, mirrored([(0, .355, .455), (.250, .355, .455)])), .012)
    band(surf, g, 'amber', around(surf, CORNER, [(20, .372, .414), (44, .372, .414)]), .008, 1, True)
    # the lid of the tiny bonnet, the cowl
    line(surf, g, [(-.27, n.NOSE - .150, 3), (.27, n.NOSE - .150, 3)], DOWN, .012, both=False); line(surf, g, [(.27, n.NOSE - .150, 3), (.38, 1.14, 3), (.50, n.COWL + .07, 3)], DOWN, .010)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .055), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.55, -.28, 0, .28, .55)], .004)

def flank(s, surf, g):
    n, (A, B) = s.n, DOOR; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(A, belt(A) - .004), (A, .52), (A - .05, .36), (A - .10, .300), (B + .06, .300), (B, .36), (B, belt(B) - .004)]), SIDE, .010)
    # the plastic sill, a broad protective strip across the door
    band(surf, g, 'black', [((3, y, .205), (3, y, .282), SIDE) for y in (.655, -.655)], .010, 1, True)
    band(surf, g, 'black', [((3, y, .515 + e), (3, y, .580 - e), SIDE) for y, e in ((A - .03, .012), (A - .08, 0), (B + .08, 0), (B + .03, .012))], .010, 1, True)
    band(surf, g, 'black', [((3, B + .12 + e, .790 - h), (3, B + .12 + e, .790 + h), SIDE) for e, h in ((-.075, .008), (-.06, .017), (.06, .017), (.075, .008))], .012, 1, True)
    kit.window_edge(s, g, stops(n), .014, .005, 'black')
    line(surf, g, side([(B - .02, belt(B)), (B - .02, 1.398)]), SIDE, .085, 'paint', .006)
    line(surf, g, side([(A - .11, belt(A) - .005), (A - .11, 1.075)]), SIDE, .020, 'black', .005)

def rear(s, surf, g):
    # upright lamps beside the window's foot, a glass hatch, the plate, the plastic bumper
    L = [(26, .690, .905), (44, .690, .915), (60, .700, .905)]
    band(surf, g, 'black', around(surf, REARCORNER, [(d + e, lo - .010, hi + .010) for (d, lo, hi), e in zip(L, (-2, 0, 2))]), .004, 1, True)
    band(surf, g, 'tail', around(surf, REARCORNER, [(d, .765, hi) for d, lo, hi in L]), .010, 1, True)
    band(surf, g, 'amber', around(surf, REARCORNER, [(d, lo, .758) for d, lo, hi in L[1:]]), .010, 1, True)
    band(surf, g, 'white', around(surf, REARCORNER, [(d, lo, .758) for d, lo, hi in ((26, .690, 0), (42, .690, 0))]), .010, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .595, .722), (.275, .595, .722)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .608, .708), (.250, .608, .708)])), .010)
    line(surf, g, [(.500, -2.9, .940), (.500, -2.9, .600), (.455, -2.9, .540), (0, -2.9, .540)], BACK, .010)
    band(surf, g, 'black', flat(-1, mirrored([(0, .225, .400), (.50, .225, .400)])), .012)
    band(surf, g, 'black', around(surf, REARCORNER, [(12, .225, .400), (36, .225, .400), (62, .225, .380)]), .012, 1, True)
    band(surf, g, 'tail', flat(-1, [(.38, .335, .368), (.50, .335, .368)]), .018, 1, True)
    kit.slab(g, [[(x, s.n.TAIL + .115, 1.452), (x, s.n.TAIL + .025, 1.446), (x, s.n.TAIL + .028, 1.424), (x, s.n.TAIL + .12, 1.410)] for x in (-.40, .40)], 'paint')
    band(surf, g, 'black', flat(-1, [(-.06, 1.012, 1.034), (.30, 1.006, 1.020)]), .010)      # the wiper, at rest along the foot of the window
    kit.cylinder_x(g, 'hub', -.40, -.36, s.n.TAIL + .03, .225, .026, 6)

def wheel(n):
    """A small wheel with six plain spokes in one piece."""
    g, seg, rim = Geo(), 12, .165; circle = kit.tyre(g, n.TYRE_R, rim, .222, seg)
    lip, inner, well = circle(.090, rim + .004), circle(.082, rim - .020), circle(.040, rim - .020)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0)); g.face((inner[i], inner[j], well[j], well[i]), 'hub', out=(0, -math.cos(t), -math.sin(t)))
    g.face(well, 'hub', out=(1, 0, 0))
    for k in range(6):
        b = math.pi * k / 3 + math.pi / 6; d, o = Vector((0, math.cos(b), math.sin(b))), Vector((0, -math.sin(b), math.cos(b)))
        g.face([g.add(d * r + o * w + Vector((x, 0, 0))) for r, w, x in ((.02, -.022, .090), (rim - .012, -.016, .080), (rim - .012, .016, .080), (.02, .022, .090))], 'rim', out=(1, 0, 0))
    a = circle(.094, .044, 6); g.face(a, 'rim', out=(1, 0, 0))
    for v in g.verts: v.x *= .74
    return g

def far(surf, lod):
    g, n = Geo(), N; lamps(surf, g, True)
    y = n.TAIL - .012
    for m in (1, -1):
        for a, b in (((.455 * m, y + .012, 0), (.640 * m, y + .012, 0)), ((.640 * m, y + .012, 0), (.712 * m, y + .125, 0))):
            g.face([g.add(v) for v in ((a[0], a[1], .700), (b[0], b[1], .700), (b[0], b[1], .910), (a[0], a[1], .910))], 'tail', out=(m * .5, -1, 0))
    for way, y in ((1, n.NOSE + .012), (-1, n.TAIL - .012)):    # the plastic foot of both ends and of the sides
        g.face([g.add(v) for v in ((-.56, y, .225), (.56, y, .225), (.56, y, .345), (-.56, y, .345))], 'black', out=(0, way, 0))
        if lod == 1: g.face([g.add(v) for v in ((-.250, y + way * .012, .36 if way > 0 else .608), (.250, y + way * .012, .36 if way > 0 else .608), (.250, y + way * .012, .46 if way > 0 else .708), (-.250, y + way * .012, .46 if way > 0 else .708))], 'white', out=(0, way, 0))
    if lod == 1:
        line(surf, g, side([(.62, .245), (-.62, .245)]), SIDE, .075, lift=.010); line(surf, g, side([(.55, .548), (-.50, .548)]), SIDE, .060, lift=.010)
    kit.floor(g, .66, n.NOSE - .12, n.TAIL + .12, .21); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), extra=(), tips=(0, .03, .10, .22)), n, 18); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .015}}); keys = [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 3, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .08), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys = [n.COWL, n.WS_TOP, n.DLO_REAR]; q.DLO_FRONT = n.COWL
    o = to_object(kit.loft(q, s, 3, pick=[0, 2, 7, 8, 11], tips=(0, .08), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': wheel(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
