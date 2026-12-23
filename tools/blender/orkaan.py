# B1884, B1904: the supercar ('Sport', the made-up "Lambaorgini Orkaan"), made in Blender from code, after a sheet of side, front and
# rear views of the best-known ten-cylinder mid-engined wedge of 2014-2019: one line from the nose to the roof, a pointed nose over
# a wide dark mouth with a blade in each end, slanting lamps with lying Ys of light, a side window that ends in a point over the
# haunch, a hollow with a dark intake ahead of each rear wheel, dark louvres over the engine, thin forked lamps in a dark band, a
# deep dark diffuser with four round pipes. No maker's name, badge or lettering. It took the place of the body of sportcar.py
# (B1619), whose tools other scripts still import.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/orkaan.py -- \
#       --out public/models/sportcar.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.46 m long, 1.92 wide, 1.165 high, wheelbase 2.62; the model has the same. Its nose is 15 cm shorter and its tail
# as much longer than theirs, because the game's collision box stands evenly round the axles.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, wrap, pane, slab, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.23, TAIL=-2.16,                                  # with the BULGE of the nose and the diffuser 4.48 m long
    TRACK=.830, AXLE=1.31, TYRE_R=.360, ARCH_R={'front': .388, 'rear': .388},   # public/tyres.js wheelSpots.Sport
    COWL=1.23, WS_TOP=.475, DLO_FRONT=.5, DLO_REAR=.5, REAR_GLASS=(-9, -9),    # no glass of the loft's own at the sides: see WINDOW
    T={
        'ZB': [(2.23, .158), (1.95, .135), (1.31, .120), (-1.31, .120), (-1.65, .150), (-2.16, .26)],
        # a waist between the arches
        'W': [(2.23, .890), (1.9, .925), (1.31, .955), (.9, .940), (.35, .925), (-.3, .925), (-.8, .945), (-1.31, .958), (-1.7, .950), (-2.16, .925)],
        # the shoulder: the edge of the nose, the foot of the glass, the edge of the haunch
        'WS': [(2.23, .860), (2.05, .895), (1.9, .912), (1.6, .926), (1.31, .925), (.885, .876), (.5, .862), (0, .826), (-.3, .812), (-.6, .862), (-.97, .912), (-1.31, .930), (-1.7, .920), (-2.16, .885)],
        'ZS': [(2.23, .395), (2.05, .455), (1.9, .530), (1.6, .690), (1.31, .748), (.885, .772), (.5, .800), (0, .842), (-.3, .862), (-.6, .828), (-.97, .792), (-1.31, .776), (-1.7, .755), (-2.16, .720)],
        # the top of the side glass, ahead of it the outer end of the lamps, behind it the line over the haunch
        'XE': [(2.23, .820), (2.05, .860), (1.9, .880), (1.73, .845), (1.55, .830), (1.31, .820), (1.23, .806), (.8, .718), (.475, .632), (.2, .592), (-.25, .588), (-.55, .610), (-.96, .744), (-1.31, .776), (-1.9, .792), (-2.16, .780)],
        'ZE': [(2.23, .405), (2.05, .475), (1.9, .580), (1.73, .698), (1.55, .772), (1.31, .826), (1.23, .838), (.8, .966), (.475, 1.066), (.2, 1.106), (-.25, 1.108), (-.55, 1.084), (-.96, .940), (-1.31, .925), (-1.9, .888), (-2.16, .872)],
        # the edge of the windscreen and of the roof, the buttress beside the engine; ahead of them the edge of the bonnet
        'XC': [(2.23, .520), (2.05, .555), (1.9, .560), (1.73, .590), (1.55, .650), (1.31, .716), (1.23, .726), (.475, .566), (0, .500), (-.55, .465), (-1.0, .452), (-1.45, .430), (-2.16, .440)],
        'ZC': [(2.23, .428), (2.05, .578), (1.9, .676), (1.73, .762), (1.55, .822), (1.31, .860), (1.23, .864), (.475, 1.100), (0, 1.148), (-.3, 1.142), (-.55, 1.122), (-1.0, 1.060), (-1.45, .985), (-2.02, .920), (-2.16, .914)],
        'ZT': [(2.23, .432), (2.17, .548), (2.05, .630), (1.9, .706), (1.73, .776), (1.55, .818), (1.31, .842), (1.23, .850), (.475, 1.128), (.2, 1.162), (0, 1.172), (-.3, 1.164), (-.6, 1.130), (-1.0, 1.048), (-1.45, .955), (-2.02, .920), (-2.16, .914)],
    },
    FLANK=((.090, 0), (.030, .16), (.004, .40), (0, .78), (.020, .93)),
    PLAN_NOSE=pchip([(0, .42), (.02, .47), (.06, .56), (.13, .69), (.25, .85), (.40, .945), (.6, 1)]),     # pointed like an arrow
    PLAN_TAIL=pchip([(0, .860), (.02, .876), (.06, .905), (.14, .942), (.3, .984), (.5, 1)]),
    BULGE={'nose': .050, 'tail': .012},
    NOSE_AT=pchip([(.15, .010), (.18, 0), (.24, .050), (.36, .055), (.39, .010), (.43, .010), (.50, .050)]),
    TAIL_AT=pchip([(.24, .20), (.32, .12), (.50, .070), (.64, .010), (.68, 0), (.72, .040), (.84, .075), (.885, .035), (1.2, .035)]),
    LEAN_FROM={'nose': 1.80, 'tail': .40})
class Flat(Shape):
    def bow(self, u): return super().bow(u) * .9
    def place(self, x, u, z, top=False, bulge=0.0):         # the bonnet lies lower than the wings: only the glass is bowed
        return super().place(x, u, z, top, bulge)
WINDOW = [(1.165, .843, .853), (.885, .782, .934), (.500, .806, 1.052), (.200, .832, 1.098), (-.200, .866, 1.102), (-.550, .918, 1.074), (-.950, .930, .944)]
INTAKE = [(-.365, .244, .300), (-.480, .226, .398), (-.670, .296, .312)]
LAMP = [(.468, .570, .582), (.545, .522, .610), (.640, .546, .642), (.735, .572, .678), (.812, .696, .708)]
MOUTH = [(0, .192, .372), (.31, .192, .375), (.55, .192, .414), (.735, .192, .445), (.800, .192, .368), (.858, .272, .288)]
BANDS = [(0, .662, .792), (.36, .662, .794), (.42, .654, .840), (.52, .648, .838), (.760, .652, .826), (.810, .656, .790)]
DOOR, LID = (.915, -.345), (-.62, -1.45)                    # the only door on a side (public/acts.js doors); the louvres

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
STEP = .24
def ends(n): return [n.COWL, n.WS_TOP, n.AXLE, -n.AXLE, -.55, -.96]
def grow(cols, e, a): return [(y + (a if i == 0 else -a if i == len(cols) - 1 else 0), lo - e, hi + e) for i, (y, lo, hi) in enumerate(cols)]
def sides(cols): return [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in cols]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); lid(surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .200, .036)
    # the mirrors: sharp housings on a stalk
    for m in (1, -1):
        slab(g, [[(m * x, y + a, z), (m * x, y + a * .2, z + b), (m * x, y - a, z + b * .8), (m * x, y - a * 1.1, z - b * .8), (m * x, y - a * .1, z - b)] for x, y, z, a, b in ((.815, .690, .880, .085, .048), (.870, .680, .895, .110, .068), (.965, .665, .900, .095, .062), (1.010, .650, .905, .050, .036))], 'paint')
        g.face([g.add((m * x, .590 - (x - .87) * .1, z)) for x, z in ((.875, .850), (.965, .848), (.985, .905), (.965, .945), (.880, .945))], 'glass', out=(0, -1, 0))
        slab(g, [[(m * x, y + .030, z), (m * x, y - .035, z), (m * x, y - .035, z + .022), (m * x, y + .030, z + .022)] for x, y, z in ((.840, .610, .770), (.900, .660, .845))], 'paint')
    return g

def front(s, surf, g):
    n = s.n
    # slanting dark lamps with two lying Ys of light
    band(surf, g, 'black', flat(1, LAMP), .005, 1, True)
    P = lambda pts, w: line(surf, g, [(x, 3.7, z) for x, z in pts], BACK_ON, w, 'head', .014)
    P([(.560, .540), (.618, .606)], .024); P([(.606, .612), (.640, .582), (.672, .560)], .022); P([(.672, .562), (.730, .606), (.768, .676)], .026)
    # one wide dark mouth with a painted blade in each end, the dark edge of the floor, level bars, the plate
    band(surf, g, 'black', flat(1, mirrored(MOUTH)), .014, 3)
    line(surf, g, [(.310, 3.7, .292), (.420, 3.7, .236), (.540, 3.7, .176)], BACK_ON, .036, 'paint', .030)
    kit.slats(surf, g, 1, [(.40, .250), (.62, .300), (.72, .345)], 'hub', .004, .020, 8)
    band(surf, g, 'black', flat(1, mirrored([(0, .130, .164), (.62, .130, .164)])), .016, 2)
    pane(g, [(0, 2.2, .206), (.235, 2.2, .206), (.235, 2.2, .300), (0, 2.2, .300)], 'white', (0, 1, 0), surf, .024)
    # the bonnet: its gap in the shape of a V, two folds that open towards the windscreen; the cowl; small side lamps
    line(surf, g, [(0, 3.7, .545), (.20, 3.7, .545), (.44, 3.7, .582)], BACK_ON, .010, 'black', .003)
    line(surf, g, [(.440, 2.075, 3), (.560, 1.75, 3), (.700, 1.30, 3)], DOWN, .010, 'black', .003); line(surf, g, [(.405, 1.92, 3), (.385, 1.75, 3), (.320, 1.38, 3)], DOWN, .014, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .050), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)
    band(surf, g, 'white', sides([(1.740, .528, .540), (1.700, .520, .546), (1.640, .530, .556)]), .006, 1, True)

def flank(s, surf, g):
    n, (F, B), a = s.n, DOOR, s.n.AXLE - s.n.ARCH_R['front']
    # the window in a dark edge, the pillars in it; its rear end is a dark hollow that runs out in a point
    band(surf, g, 'black', sides(grow(WINDOW, .014, .030)), .005, 1, True); band(surf, g, 'glass', sides(WINDOW[:5] + [(-.420, .902, 1.072), (-.560, .932, .990)]), .011, 1, True)
    line(surf, g, side([(.800, .795), (.790, .952)]), SIDE, .030, lift=.015); line(surf, g, side([(-.300, .872), (-.200, 1.094)]), SIDE, .070, lift=.015)
    # the door: down from the window's front corner, back along the sill, up to a corner in the haunch
    line(surf, g, side([(.890, .770), (.925, .650), (.930, .50), (F - .010, .215), (.40, .246), (-.150, .286), (-.225, .315), (B, .55), (-.480, .782), (-.310, .862)]), SIDE, .010)
    band(surf, g, 'black', sides([(-.170, .690, .728), (-.400, .708, .746)]), .003, 1, True); band(surf, g, 'paint', sides([(-.185, .702, .722), (-.385, .718, .738)]), .010, 1, True)
    # folds: over the door to the haunch, up from the front wheel to the hollow, back from it to the rear wheel
    line(surf, g, side([(a - .06, .610), (.40, .676), (-.02, .736), (-.44, .786)]), SIDE, .012, 'seam', .002)
    line(surf, g, side([(a - .05, .235), (.40, .345), (-.05, .418), (-.36, .436)]), SIDE, .014, 'seam', .002)
    # the hollow with the dark intake in it, a sharp painted edge over it
    band(surf, g, 'seam', sides([(-.225, .300, .322), (-.370, .238, .426), (-.500, .215, .424), (-.700, .292, .330)]), .003, 1, True)
    band(surf, g, 'black', sides(INTAKE), .007, 1, True)
    line(surf, g, side([(-.310, .438), (-.480, .430), (-.900, .345)]), SIDE, .024, 'paint', .016)
    line(surf, g, side([(a - .02, .158), (0, .150), (-a + .02, .158)]), SIDE, .040, lift=.008)

def lid(surf, g):
    """The dark louvres that stand in steps over the engine, between the buttresses."""
    a, b = LID; half = lambda y: .425 - .065 * (a - y) / (a - b); z = lambda x, y: surf.hit((x, y, 3), DOWN)[0].z
    band(surf, g, 'black', [((x * half(a), a, 0), (x * half(b), b, 0), DOWN) for x in (-1, -.5, 0, .5, 1)], .006, 5)
    for i in range(5):
        y = a - .01 - i * .160; w = half(y) - .020; bend = lambda x: -max(0, abs(x) - .2) * .22
        slab(g, [[(x, y + bend(x), z(x, y) + .012), (x, y - .125 + bend(x), z(x, y - .125) + .036), (x, y - .150 + bend(x), z(x, y - .15) + .028), (x, y - .03 + bend(x), z(x, y - .03) + .004)] for x in (-w, -.2, .2, w)], 'hub')
    line(surf, g, [(-.30, b - .060, 3), (.30, b - .060, 3)], DOWN, .010, both=False)

def rear(s, surf, g):
    # a dark band from side to side with thin forked lamps in its ends
    band(surf, g, 'black', flat(-1, mirrored(BANDS)), .005)
    band(surf, g, 'black', wrap(surf, -1, 40, [('x', .800, .655, .806), ('u', -2.010, .658, .770), ('u', -1.900, .660, .690)]), .005, 1, True)
    P = lambda pts, w: line(surf, g, [(x, -3.7, z) for x, z in pts], BACK, w, 'tail', .013)
    P([(.395, .796), (.560, .790), (.700, .778)], .026); P([(.690, .786), (.745, .726), (.790, .692)], .028); P([(.700, .778), (.745, .812)], .024)
    kit.slats(surf, g, -1, [(.62, .690), (.60, .725), (.40, .760)], 'hub', .004, .011)
    # the edge of the tail over it; the bumper with the plate
    line(surf, g, [(-.50, -3.7, .848), (0, -3.7, .850), (.50, -3.7, .848)], BACK, .010, both=False)
    band(surf, g, 'tail', flat(-1, [(-.15, .872, .884), (.15, .872, .884)]), .006)
    band(surf, g, 'black', flat(-1, mirrored([(0, .520, .630), (.262, .520, .630)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, .528, .622), (.245, .528, .622)])), .010)
    # the diffuser: a dark step round the foot of the tail, fins, four round pipes
    Q = [(0, -2.200, .495), (.50, -2.195, .488), (.74, -2.135, .458), (.860, -2.045, .430), (.935, -1.840, .392)]
    for m in (1, -1): slab(g, [[(m * x, y + .16, z - .02), (m * x, y, z), (m * x, y + .010, z - .035), (m * x, y + .060, z - .115), (m * x, y + .080, .262), (m * x, y + .26, .160)] for x, y, z in Q], 'black')
    line_z = .300; slab(g, [[(x, -2.160, line_z), (x, -2.137, line_z), (x, -2.137, line_z + .010), (x, -2.160, line_z + .010)] for x in (-.46, .46)], 'hub')
    for x in (-.285, .285): slab(g, [[(x + e, -1.90, .135), (x + e, -2.080, .175), (x + e, -2.170, .420), (x + e, -2.03, .420)] for e in (-.010, .010)], 'hub')
    for m in (1, -1):
        for x, y in ((.612, -2.125), (.735, -2.090)): kit.pipe(y, g, m * x, .335, .050, -1, .03, .08, 10)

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
    g, n = Geo(), N; one = lod == 1
    on(surf, g, 'black', ring(INTAKE), SIDE, .012, True) if one else None
    # the mouth from corner to corner, the slanting lamps
    q = [(0, .200, .372), (.370, .200, .376), (.725, .200, .432), (.835, .240, .340)] if one else [(0, .200, .372), (.370, .200, .376), (.705, .200, .420)]
    at = lambda x, z: next(p for p in (surf.hit((x * (1 - i * .01) + .002, 3, z + (.3 - z) * i * .01), BACK_ON)[0] for i in range(60)) if p is not None); ahead = lambda q, mat, out, gap=.030: pane(g, [at(x, z) + Vector(out).normalized() * gap for x, z in q], mat, out)
    for (x0, a0, b0), (x1, a1, b1), out in zip(q, q[1:], ((.05, 1, 0), (.5, .85, 0), (.8, .6, 0))): ahead([(x0, a0), (x1, a1), (x1, b1), (x0, b0)], 'black', out)
    if one:
        ahead([(.468, .576), (.545, .522), (.735, .570), (.812, .702)], 'black', (.35, .6, .7), .024)
        for q in ([(.548, .538), (.574, .532), (.628, .592), (.604, .606)], [(.662, .560), (.692, .556), (.784, .676), (.758, .672)]): ahead(q, 'head', (.35, .6, .7), .036)
    else: ahead([(.490, .546), (.740, .580), (.790, .680), (.500, .596)], 'head', (.35, .6, .7), .024)
    z = lambda y: max(surf.hit((x, y, 3), DOWN)[0].z for x in (0, .34)) + .012; Y = (LID[0], -1.05, LID[1]); H = (.41, .385, .355)
    for i in (0, 1): g.face([g.add(v) for v in ((-H[i], Y[i], z(Y[i])), (H[i], Y[i], z(Y[i])), (H[i + 1], Y[i + 1], z(Y[i + 1])), (-H[i + 1], Y[i + 1], z(Y[i + 1])))], 'black', out=(0, 0, 1))
    if one:
        for y in (-.72, -1.08): g.face([g.add(v) for v in ((-.36, y, z(y) + .004), (.36, y, z(y) + .004), (.35, y - .13, z(y - .13) + .030), (-.35, y - .13, z(y - .13) + .030))], 'hub', out=(0, 0, 1))
    # the dark band with the forked lamps, the diffuser with its pipes
    y = min(surf.hit((x, -3, z0), BACK)[0].y for x in (0, .5, .74) for z0 in (.665, .72, .80)); back = lambda q, mat, d: pane(g, [(x, y - d, z0) for x, z0 in q], mat, (0, -1, 0))
    back([(0, .662), (.40, .660), (.40, .794), (0, .794)], 'black', .008) if one else back([(0, .662), (.81, .655), (.77, .832), (0, .806)], 'black', .008)
    if one: back([(.40, .660), (.81, .655), (.77, .830), (.40, .838)], 'black', .008)
    for q in ([(.395, .784), (.700, .764), (.700, .792), (.395, .810)], [(.690, .770), (.780, .684), (.806, .692), (.716, .792)])[:2 if one else 0] or ([(.40, .774), (.790, .744), (.780, .790), (.40, .806)],): back(q, 'tail', .016)
    slab(g, [[(x, yy + .30, .17), (x, yy + .05, .25), (x, yy, .49 - (abs(x) > .7) * .05)] for x, yy in ((-.92, -1.93), (-.62, -2.19), (.62, -2.19), (.92, -1.93))], 'black') if one else pane(g, [(0, y - .03, .20), (.80, y - .03, .20), (.80, y - .03, .47), (0, y - .03, .49)], 'black', (0, -1, 0))
    if one:
        for x in (.612, .735): pane(g, [(x - .042, -2.19, .295), (x + .042, -2.19, .295), (x + .042, -2.19, .375), (x - .042, -2.19, .375)], 'chrome', (0, -1, 0))
        pane(g, [(0, y - .02, .528), (.245, y - .02, .528), (.245, y - .02, .622), (0, y - .02, .622)], 'white', (0, -1, 0), surf)
        for m in (1, -1): slab(g, [[(m * x, .78, .885), (m * x, .58, .85), (m * x, .58, .95)] for x in (.83, 1.0)], 'paint')
    kit.floor(g, .84, n.NOSE - .3, n.TAIL + .3, .14); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Flat(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 24); full.extend(details(s, Body(full)))
    # the plainer bodies: glass of the loft's own, so the shoulder keeps to its foot until it ends
    far_t = {**n.T, 'WS': [p for p in n.T['WS'] if not -.98 < p[0] < -.5] + [(-.6, .775), (-.90, .765)], 'ZS': [p for p in n.T['ZS'] if not -.98 < p[0] < -.5] + [(-.6, .910), (-.90, .932)]}
    q = kit.Numbers(**{**vars(n), 'T': far_t, 'BULGE': {'nose': .03, 'tail': .005}, 'DLO_FRONT': 1.08, 'DLO_REAR': -.90}); keys = [n.COWL, n.WS_TOP, -.55]
    l1 = plain(kit.cut(kit.loft(q, Flat(q), 5, pick=[0, 2, 4, 7, 8, 9, 11], tips=(0, .22), keys=[n.COWL, 1.08, n.WS_TOP, -.25, -.90]), n, 6)); l1.extend(far(Body(l1), 1))
    slim = Flat(kit.Numbers(**{**vars(q), 'DLO_FRONT': n.COWL, 'T': {**far_t, 'W': [(u, w - .045) for u, w in n.T['W']], 'WS': [(u, w - .03) for u, w in far_t['WS']]}}))
    o = to_object(kit.loft(q, slim, 5, pick=[0, 2, 4, 7, 8, 11], tips=(0, .22), keys=[n.COWL, n.WS_TOP, -.25, -.90]), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .284, (.10, .20), (.022, .016), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
