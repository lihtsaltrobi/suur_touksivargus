# B1884, B1904: the moped car ('Aiksamm', the made-up "Aiksamm 45"), made in Blender from code, after a sheet of side, front and rear
# views of the best-known one of about 2010-2016: 2.9 m of car with two seats. The cabin is all of it: a stub of a bonnet, a
# windscreen between black pillars that goes on in the same slope, one big door a side, a tiny pane that tapers to a point behind
# a thick black post, tear-drop lamps that climb the wings, small wheels with plain covers in the very corners, a low dark
# mouth. It is funny by its proportions and by nothing else. No maker's name, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/aiksamm.py -- \
#       --out public/models/aiksamm.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real ones: 2.76-2.95 m long, 1.45-1.50 wide, 1.45-1.52 high, wheelbase 1.75-1.85. Here 2.85, 1.56, 1.53 and 1.86.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, mirrored, patch, wrap, pane, slab, to_object, from_object, remove
from saloon import side

# ----------------------------------------------------------------------------------------------------------- numbers
F, R = 1.440, -1.350
N = kit.Numbers(
    NOSE=F, TAIL=R, TRACK=.675, AXLE=.93, TYRE_R=.260, ARCH_R={'front': .292, 'rear': .292},   # public/tyres.js wheelSpots.Aiksamm
    COWL=.72, WS_TOP=.22, DLO_FRONT=.70, DLO_REAR=-.98,
    T={
        'ZB': [(F, .175), (1.1, .165), (0, .150), (-.7, .160), (R, .215)],
        'W': [(F, .775), (1.1, .782), (.93, .782), (.3, .772), (-.5, .774), (-.93, .784), (R, .780)],
        # the belt climbs; at the rear it turns up to the point of the tiny pane
        'WS': [(F, .770), (1.30, .755), (1.15, .745), (1.0, .738), (.85, .730), (.70, .724), (.3, .718), (0, .708), (-.45, .696), (-.62, .692), (-.75, .684), (-.87, .662), (-.98, .632), (-1.10, .668), (R, .690)],
        'ZS': [(F, .540), (1.30, .600), (1.15, .690), (1.0, .770), (.85, .840), (.70, .876), (.3, .915), (0, .948), (-.45, .990), (-.62, 1.002), (-.75, 1.024), (-.87, 1.086), (-.98, 1.178), (-1.10, 1.060), (R, 1.010)],
        # the top of the side glass, ahead of it the outer edge of the lamps
        'XE': [(F, .715), (1.30, .690), (1.15, .698), (1.0, .708), (.85, .708), (.72, .706), (.22, .562), (.14, .544), (0, .530), (-.45, .528), (-.75, .534), (-.89, .548), (-.95, .564), (-.98, .622), (-1.10, .575), (R, .560)],
        'ZE': [(F, .595), (1.30, .672), (1.15, .762), (1.0, .830), (.85, .880), (.72, .900), (.22, 1.372), (.14, 1.406), (0, 1.432), (-.45, 1.444), (-.75, 1.424), (-.89, 1.392), (-.95, 1.348), (-.98, 1.202), (-1.10, 1.330), (R, 1.380)],
        'XC': [(F, .460), (1.30, .470), (1.15, .555), (1.0, .612), (.85, .640), (.72, .640), (.22, .480), (0, .472), (-.6, .470), (R, .466)],
        'ZC': [(F, .672), (1.30, .775), (1.15, .848), (1.0, .895), (.85, .925), (.72, .952), (.22, 1.425), (0, 1.488), (-.3, 1.500), (-.75, 1.482), (R, 1.442)],
        'ZT': [(F, .690), (1.39, .762), (1.30, .824), (1.15, .895), (1.0, .938), (.85, .966), (.72, .985), (.22, 1.462), (.08, 1.502), (-.1, 1.522), (-.35, 1.532), (-.6, 1.522), (-.9, 1.498), (R, 1.472)],
    },
    FLANK=((.034, 0), (.004, .22), (0, .46), (.024, .78), (.046, .92)),
    PLAN_NOSE=pchip([(0, .72), (.03, .795), (.10, .885), (.22, .960), (.4, 1), (.5, 1)]), PLAN_TAIL=pchip([(0, .865), (.03, .905), (.10, .95), (.22, .990), (.35, 1)]),
    BULGE={'nose': .050, 'tail': .020},
    NOSE_AT=pchip([(.18, .020), (.26, .010), (.40, 0), (.56, .008), (.70, .050)]),
    TAIL_AT=pchip([(.20, .070), (.32, .010), (.42, 0), (.60, 0), (.66, .022), (.95, .035), (1.01, .085), (1.40, .390), (1.50, .420)]),
    LEAN_FROM={'nose': 1.15, 'tail': .55})
def material_of(n, s, seg, u):
    """As the kit's, but the pillars beside the windscreen are black."""
    return 'black' if seg == 8 and n.WS_TOP - .05 < u < n.COWL else plainly(n, s, seg, u)
plainly, kit.material_of = kit.material_of, material_of
DOOR = (.632, -.612)                                        # the only door on a side (public/acts.js doors)
LAMP = [(.325, .614, .640), (.380, .602, .712), (.500, .616, .824), (.600, .640, .886), (.655, .672, .914), (.698, .738, .806)]
TAILLAMP = [('x', .498, .718, .936), ('x', .540, .722, .966), ('x', .640, .748, .984), ('u', -1.240, .752, .966), ('u', -1.140, .846, .950), ('u', -1.058, .922, .936)]
MOUTH = [(0, .205, .418), (.385, .205, .418), (.440, .205, .388), (.515, .207, .240)]

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
STEP = .36
def flat(way, cols): return [((x, way * 2.9, lo), (x, way * 2.9, hi), (0, -way, 0)) for x, lo, hi in cols]    # carkit's, for so short a car
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, -.87, -.95, n.AXLE, -n.AXLE]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .03, .10, .22))

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 8, 'paint', .245, .040)
    kit.mirrors(g, .715, .480, 1.060, .088, .060, ((.690, .590, .925), (.790, .550, .975)), 'black')
    return g

def front(s, surf, g):
    n = s.n
    # tear-drop lamps: a black edge, bright inside, a big round lens, the indicator in the low corner
    band(surf, g, 'black', flat(1, LAMP), .004, 1, True)
    band(surf, g, 'white', flat(1, [(.352, .624, .652), (.392, .616, .704), (.500, .630, .802), (.600, .654, .862), (.648, .684, .886), (.684, .740, .800)]), .010, 1, True)
    for m in (1, -1):
        for x, z, w, mat, lift in ((.560, .738, .166, 'chrome', .018), (.560, .738, .128, 'head', .024), (.424, .664, .062, 'amber', .018)):
            t, e = .55, .45; d = Vector((-math.sin(t) * math.cos(e) * m, -math.cos(t) * math.cos(e), -math.sin(e))); u = Vector((math.cos(t), -math.sin(t) * m, 0)); v = u.cross(d); v = v if v.z > 0 else -v
            c = surf.hit((x * m, 2.9, z), BACK_ON)[0]; patch(surf, g, mat, c, u, v, w, w, d, lift, 2.0, 8, 1, .4)
    # the low dark mouth, small dark corners, the plate
    band(surf, g, 'black', flat(1, mirrored(MOUTH)), .006); kit.slats(surf, g, 1, [(.44, .270), (.42, .330)], 'hub', .005, .012)
    band(surf, g, 'black', flat(1, [(.575, .325, .366), (.622, .254, .392), (.672, .262, .404), (.698, .340, .404)]), .006, 1, True)
    band(surf, g, 'white', flat(1, mirrored([(0, .450, .550), (.250, .450, .550)])), .010)
    # the stub of a bonnet, the cowl
    line(surf, g, [(-.372, 2.9, .712), (0, 2.9, .716), (.372, 2.9, .712)], BACK_ON, .010, both=False); line(surf, g, [(.648, .870, 3), (.652, .760, 3)], DOWN, .010)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .055), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.62, -.30, 0, .30, .62)], .004)

def flank(s, surf, g):
    n, (A, B) = s.n, DOOR; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(A - .012, belt(A) - .004), (A + .006, .70), (A - .010, .42), (A - .036, .262), (B + .080, .284), (B + .040, .320), (B + .010, .56), (B, .80), (B + .004, belt(B) - .004)]), SIDE, .010)
    # a fold that climbs from the lamp to the rear lamp, a soft one low on the door, the dark foot of the sill
    line(surf, g, side([(.60, .722), (0, .796), (-.50, .868), (-1.02, .930)]), SIDE, .012, 'seam', .002)
    line(surf, g, side([(.52, .312), (-.10, .372), (-.46, .440)]), SIDE, .010, 'seam', .002)
    line(surf, g, side([(.64, .165), (-.64, .172)]), SIDE, .030, lift=.006)
    band(surf, g, 'seam', [((3, y, .858 - h), (3, y, .858 + h), SIDE) for y, h in ((-.310, .014), (-.345, .036), (-.415, .038), (-.450, .014))], .003, 1, True)
    band(surf, g, 'paint', [((3, y, z - .015), (3, y, z + .015), SIDE) for y, z in ((-.258, .846), (-.510, .872))], .022, 1, True)
    # a dark edge round the glass, the thick black post behind the door, the tiny pane in its dark field
    kit.window_edge(s, g, stops(n), .024, .006, 'black')
    band(surf, g, 'black', [((3, y, belt(y) - .002), (3, y, 1.450), SIDE) for y in (-.408, -.610)], .005, 1, True)
    band(surf, g, 'black', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in ((-.605, .998, 1.440), (-.700, 1.010, 1.436), (-.840, 1.080, 1.406), (-.880, 1.110, 1.375), (-.938, 1.172, 1.200))], .005, 1, True)
    band(surf, g, 'glass', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in ((-.660, 1.050, 1.372), (-.705, 1.062, 1.374), (-.778, 1.110, 1.350), (-.840, 1.170, 1.215))], .011, 1, True)
    line(surf, g, side([(.575, belt(.575)), (.470, 1.150)]), SIDE, .022, lift=.005)

def rear(s, surf, g):
    # red lamps that wrap round the corner to a point, a clear field above; the hatch with its gaps
    band(surf, g, 'black', wrap(surf, -1, 40, [(k, a, lo - .010, hi + .010) for k, a, lo, hi in TAILLAMP]), .004, 1, True); band(surf, g, 'tail', wrap(surf, -1, 40, TAILLAMP), .010, 1, True)
    band(surf, g, 'white', wrap(surf, -1, 40, [('x', .520, .872, .934), ('x', .600, .884, .954), ('x', .660, .902, .954)]), .016, 1, True)
    line(surf, g, [(.488, -2.9, .712), (.470, -2.9, .656), (.405, -2.9, .612), (0, -2.9, .606)], BACK, .010); line(surf, g, [(.600, -2.9, .990), (.572, -2.9, 1.070)], BACK, .009)
    band(surf, g, 'black', flat(-1, [(-.275, .722, .842), (.275, .722, .842)]), .004); band(surf, g, 'white', flat(-1, [(-.250, .732, .832), (.250, .732, .832)]), .010)
    band(surf, g, 'black', flat(-1, mirrored([(0, .214, .358), (.400, .214, .358), (.475, .214, .310), (.550, .214, .224)])), .006)
    band(surf, g, 'tail', flat(-1, [(.512, .352, .368), (.545, .334, .368), (.655, .342, .366)]), .010, 1, True)
    band(surf, g, 'black', flat(-1, [(.415, 1.006, 1.392), (.500, 1.034, 1.386), (.562, 1.078, 1.110)]), .004, 1, True)      # the dark edge that makes the window as wide as the car
    band(surf, g, 'black', flat(-1, [(-.06, 1.040, 1.060), (.34, 1.046, 1.058)]), .010)      # the wiper, at rest along the foot of the window
    # the lip of the roof over the window with the high brake lamp in it
    slab(g, [[(x, -.880, 1.498 - d), (x, -1.018 + abs(x) * .06, 1.472 - d), (x, -1.012 + abs(x) * .06, 1.446 - d), (x, -.900, 1.430 - d)] for x, d in ((-.490, .034), (-.25, .006), (.25, .006), (.490, .034))], 'paint')
    g.face([g.add((x, -1.021 + .006, z)) for x, z in ((-.09, 1.452), (.09, 1.452), (.09, 1.466), (-.09, 1.466))], 'tail', out=(0, -1, 0))

def wheel(n):
    """A small wheel with a plain cover: a bright disc with six dark holes."""
    g, seg, rim = Geo(), 12, .196; circle = kit.tyre(g, n.TYRE_R, rim, .222, seg)
    lip, inner, well = circle(.090, rim + .003), circle(.084, rim - .014), circle(.052, rim - .014)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0))
    g.face(well, 'hub', out=(1, 0, 0))
    for k in range(6):
        b = math.pi * k / 3 + math.pi / 6; d, o = Vector((0, math.cos(b), math.sin(b))), Vector((0, -math.sin(b), math.cos(b)))
        g.face([g.add(d * r + o * w + Vector((x, 0, 0))) for r, w, x in ((.08, -.036, .092), (rim - .010, -.058, .084), (rim - .010, .058, .084), (.08, .036, .092))], 'rim', out=(1, 0, 0))
    a = circle(.095, .104, 12); g.face(a, 'rim', out=(1, 0, 0))
    for v in g.verts: v.x *= .74
    return g

def plain(g):
    """A plainer body without its underside (the flat floor stands in); the black pillars stay."""
    g.faces = [f for f in g.faces if f[1] != 'black' or max(g.verts[i].z for i in f[0]) > .6]; return g

def far(surf, lod):
    g, n = Geo(), N; f = surf.hit((.2, 3, .40), BACK_ON)[0].y; r = surf.hit((.2, -3, .50), BACK)[0].y
    if lod == 1: band(surf, g, 'head', flat(1, [(.335, .612, .648), (.500, .626, .815), (.655, .680, .906), (.694, .745, .800)]), .014, 1, True)
    else: pane(g, [surf.hit((x, 2.9, z), BACK_ON)[0] for x, z in ((.345, .620), (.640, .660), (.680, .780), (.640, .890))], 'head', (.55, .6, .6), surf)
    kit.corner(surf, g, -1, [('x', .500, .722, .945), ('x', .660, .740, .975), ('u', -1.10, .880, .945)] if lod == 1 else [('x', .500, .722, .950), ('u', -1.24, .752, .960)], 'tail')
    pane(g, [(0, f + .020, .205), (.505, f + .020, .205), (.400, f + .020, .418), (0, f + .020, .418)], 'black', (0, 1, 0))
    pane(g, [(0, r - .012, .214), (.540, r - .012, .214), (.420, r - .012, .358), (0, r - .012, .358)], 'black', (0, -1, 0), surf)
    if lod == 1:
        for y, z, way in ((f + .020, .450, 1), (r - .014, .732, -1)): pane(g, [(0, y, z), (.250, y, z), (.250, y, z + .100), (0, y, z + .100)], 'white', (0, way, 0), surf)
        band(surf, g, 'black', [((3, y, lo), (3, y, 1.434), SIDE) for y, lo in ((-.408, .992), (-.610, 1.006))], .010, 1, True)
        for m in (1, -1): slab(g, [[(m * x, .57, 1.06), (m * x, .42, 1.005), (m * x, .42, 1.12)] for x in (.70, .89)], 'black')
    slab(g, [[(x, -.88, 1.49), (x, -1.01, 1.465), (x, -.90, 1.42)] for x in (-.48, .48)], 'paint')
    kit.floor(g, .70, n.NOSE - .12, n.TAIL + .12, .18); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), extra=(), tips=(0, .03, .10, .22)), n, 18); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .015}}); keys = [n.COWL, n.WS_TOP, -.60, -.90, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 3, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .12), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    slim = Shape(kit.Numbers(**{**vars(q), 'DLO_FRONT': n.COWL, 'T': {**n.T, 'W': [(u, w - .035) for u, w in n.T['W']]}}))
    o = to_object(kit.loft(slim.n, slim, 3, pick=[0, 2, 7, 8, 9, 11], tips=(0, .12), keys=[n.COWL, n.WS_TOP, -.60, n.DLO_REAR]), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': wheel(n)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
