# B1819, B1904: the ordinary car of the streets ('Car'), a compact five-door hatchback made in Blender from code, after a sheet of side,
# front and rear views of the best-known car of that class from about 2003-2009: a short sloping bonnet with a crease from each lamp to the
# windscreen, two round lights in each rounded lamp, a plain black grille under the bonnet's edge, a broad rear pillar that leans forwards
# behind the last window, round red lamps of paired rings cut by the tailgate, a dark foot all round. No maker's name, badge or logo anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/car.py -- \
#       --out public/models/car.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# In the file: paint, glass ... the whole body; lod1_*, lod2_* the plainer ones for afar; wheel_* one wheel. The body, the
# projected pieces, the export and the renders are carkit.py's; here are the numbers and what only this car has.
#
# As the real one: 4.20 m long, 1.76 wide, 1.49 high, wheelbase 2.58.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, wrap, pane, to_object, from_object, remove

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.150, TAIL=-1.945,                                # with the BULGE of both ends 4.20 m long
    TRACK=.775, AXLE=1.29, TYRE_R=.33, ARCH_R={'front': .374, 'rear': .374},   # public/tyres.js wheelSpots.Car
    COWL=.89, WS_TOP=.31, DLO_FRONT=.89, DLO_REAR=-1.36,
    # (u, value), the front first; x are half widths
    T={
        'ZB': [(2.15, .205), (1.9, .190), (1.29, .185), (0, .185), (-1.29, .190), (-1.6, .205), (-1.945, .265)],
        'W': [(2.15, .872), (1.75, .886), (1.29, .890), (.89, .884), (0, .880), (-.9, .884), (-1.29, .890), (-1.7, .886), (-1.945, .880)],
        # belt line, ahead of the doors the outer shoulder of the wing
        'WS': [(2.15, .795), (1.9, .812), (1.6, .822), (1.29, .820), (.89, .803), (.3, .790), (-.5, .788), (-1.2, .800), (-1.6, .816), (-1.945, .800)],
        'ZS': [(2.15, .650), (2.05, .700), (1.9, .755), (1.6, .830), (1.29, .872), (.89, .914), (.6, .938), (.1, .968), (-.1, .985), (-.9, 1.018), (-1.36, 1.030), (-1.945, 1.052)],
        # top of the side glass, ahead of it the crest of the wing; behind the glass its line falls steeply and the pillar begins
        'XE': [(2.15, .765), (1.9, .775), (1.6, .772), (1.29, .765), (.89, .762), (.31, .592), (0, .552), (-.3, .540), (-.9, .540), (-1.25, .556), (-1.31, .610), (-1.36, .694), (-1.55, .640), (-1.945, .640)],
        'ZE': [(2.15, .700), (2.05, .762), (1.9, .832), (1.6, .905), (1.29, .950), (.89, .992), (.31, 1.352), (.15, 1.400), (0, 1.424), (-.3, 1.440), (-.9, 1.434), (-1.25, 1.412), (-1.31, 1.322), (-1.36, 1.180), (-1.55, 1.270), (-1.945, 1.392)],
        # side of the windscreen and of the roof, ahead of them the side of the bonnet
        'XC': [(2.15, .560), (1.9, .640), (1.6, .680), (1.29, .700), (.89, .708), (.31, .532), (0, .492), (-.3, .478), (-.9, .474), (-1.36, .484), (-1.945, .565)],
        'ZC': [(2.15, .742), (2.05, .806), (1.9, .866), (1.6, .940), (1.29, .982), (1.1, 1.004), (.89, 1.024), (.31, 1.380), (.15, 1.424), (0, 1.446), (-.3, 1.468), (-.9, 1.462), (-1.36, 1.440), (-1.945, 1.424)],
        'ZT': [(2.15, .762), (2.08, .812), (2.0, .856), (1.9, .894), (1.8, .924), (1.6, .966), (1.4, .994), (1.29, 1.006), (1.1, 1.026), (.89, 1.046), (.31, 1.402), (.15, 1.446), (0, 1.470), (-.2, 1.488), (-.45, 1.495), (-.9, 1.489), (-1.36, 1.472), (-1.945, 1.452)],
    },
    FLANK=((.045, 0), (.012, .25), (0, .50), (.004, .68), (.034, .86)),       # a soft shoulder, no crease
    PLAN_NOSE=pchip([(0, .835), (.02, .868), (.06, .902), (.13, .936), (.25, .966), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .865), (.02, .90), (.06, .938), (.14, .970), (.3, .992), (.5, 1)]),
    BULGE={'nose': .085, 'tail': .025},
    NOSE_AT=pchip([(.20, .080), (.25, .010), (.33, 0), (.56, 0), (.64, .012), (.70, .030), (.77, .045), (.85, .050)]),
    TAIL_AT=pchip([(.25, .140), (.30, .080), (.35, .045), (.42, .012), (.50, 0), (.61, 0), (.655, .014), (.70, .056), (.76, .072), (.90, .080), (1.0, .102), (1.05, .128), (1.1, .165), (1.2, .250), (1.3, .345), (1.4, .455), (1.47, .490)]),
    LEAN_FROM={'nose': 1.5, 'tail': 1.4}, DARK_FOOT=(1.29, -1.29))
DOOR = (.850, -.218)                                        # front door (public/acts.js doors.Car)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
HEADLAMP = [('x', .414, .700, .762), ('x', .450, .656, .786), ('x', .560, .645, .818), ('x', .660, .652, .838), ('u', 1.95, .660, .850), ('u', 1.86, .690, .856), ('u', 1.80, .795, .846)]
TAILLAMP = [('x', .418, .862, .935), ('x', .445, .824, .964), ('x', .500, .802, .988), ('x', .600, .800, 1.012), ('x', .690, .800, 1.026), ('u', -1.76, .800, 1.030), ('u', -1.700, .800, 1.032), ('u', -1.662, .800, .822)]
DARK = .275                                                 # the dark foot of the front and its height behind
def side(pts): return [(3, y, z) for y, z in pts]
def grow(cols, e): return [(k, a + (0 if 0 < i < len(cols) - 1 else -e if (i == 0) == (k == 'x') else e), lo - e, hi + e) for i, (k, a, lo, hi) in enumerate(cols)]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .285, .036); kit.spoiler(s, g, .10, .030, .50)
    kit.mirrors(g, .765, .665, 1.056, .078, .062, ((.725, .760, .960), (.835, .720, 1.000)))
    return g

def front(s, surf, g):
    n = s.n
    # one rounded glass over two round lights in bright rings, the larger one outside; a pale strip along its foot
    band(surf, g, 'black', wrap(surf, 1, 38, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', wrap(surf, 1, 38, [('x', .426, .706, .756), ('x', .456, .668, .776), ('x', .560, .656, .807), ('x', .660, .662, .827), ('u', 1.95, .670, .839), ('u', 1.87, .698, .845), ('u', 1.812, .795, .836)]), .006, 1, True)
    band(surf, g, 'seam', wrap(surf, 1, 38, [('x', .470, .664, .678), ('x', .660, .662, .680), ('u', 1.93, .678, .696)]), .009, 1, True)
    kit.round_light(surf, g, 1, .513, .738, .128, 18, .014); kit.round_light(surf, g, 1, .672, .760, .162, 38, .016)
    # the plain grille between them: black, level bars, a painted edge under the bonnet
    band(surf, g, 'black', flat(1, mirrored([(0, .632, .768), (.310, .632, .768), (.352, .652, .768), (.398, .744, .768)])), .004)
    for z, x in ((.728, .372), (.690, .352)): band(surf, g, 'hub', flat(1, [(-x, z, z + .013), (x, z, z + .013)]), .012)
    line(surf, g, [(-.415, 3.7, .778), (0, 3.7, .778), (.415, 3.7, .778)], BACK_ON, .008, both=False)
    # the bumper: a strip at each corner, one wide low intake with a round fog lamp in each end, the plate, the dark foot
    for z in (.560, .604): line(surf, g, [(.42, 3.7, z), (.72, 3.7, z + .010)], BACK_ON, .006, 'seam')
    kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .284, .438), ('x', .56, .284, .438), ('x', .665, .296, .436), ('u', 1.972, .322, .420)])
    for z in (.322, .360, .398): band(surf, g, 'hub', flat(1, [(-.55, z, z + .010), (.55, z, z + .010)]), .009)
    kit.round_light(surf, g, 1, .630, .360, .092, 34, .010, ('seam', 'white'))
    band(surf, g, 'white', flat(1, mirrored([(0, .462, .562), (.255, .462, .562)])), .012)
    kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .20, .262), ('x', .60, .20, .264), ('u', 1.98, .20, DARK), ('u', 1.67, .19, DARK)], .006)
    # the bonnet: its gaps run from the lamps to the pillars, a crease from each lamp's inner end widens towards the windscreen
    line(surf, g, [(.690, 1.88, 3), (.722, 1.60, 3), (.730, 1.29, 3), (.722, .93, 3)], DOWN)
    line(surf, g, [(.425, 2.02, 3), (.470, 1.75, 3), (.560, 1.40, 3), (.670, 1.02, 3)], DOWN, .014, 'seam')
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .065), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)

def flank(s, surf, g):
    F, B = DOOR; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F - .010, .930), (F + .006, .70), (F, .45), (F - .020, .276)]), SIDE)
    line(surf, g, side([(F - .020, .292), (B, .294)]), SIDE); line(surf, g, side([(B - .008, .294), (B, .62), (B - .036, belt(B) - .004)]), SIDE)
    line(surf, g, side([(B, .294), (-.640, .300), (-.755, .330), (-.835, .400), (-.930, .560), (-1.020, .720), (-1.130, .905), (-1.212, 1.030)]), SIDE)
    line(surf, g, side([(1.84, .672), (1.66, .672), (1.56, .655), (1.49, .632)]), SIDE, .009)    # the bumper's gap, from the lamp to the arch
    line(surf, g, side([(-1.655, .792), (-1.612, .706), (-1.515, .640)]), SIDE, .009)
    # the black rub strip across both doors, the handles over their round hollows
    for a, b, z0, z1 in ((.768, B + .012, .572, .606), (B - .014, -.880, .609, .632)): line(surf, g, side([(a, z0), (b, z1)]), SIDE, .048, lift=.012)
    kit.handle(surf, g, -.068, .860); kit.handle(surf, g, -.978, .902)
    # the side glass in its black frame; its last corner bends forwards at the foot under the broad pillar
    stops = kit.stations(s.n.NOSE, s.n.TAIL, STEP, KEYS, TIPS); kit.window_edge(s, g, stops, .020, .005)
    kit.window_edge(s, g, [u for u in stops if u > -1.20], .022, .005, top=False)
    foot = [(-1.196, 1.012), (-1.250, 1.110), (-1.262, 1.172)]
    band(surf, g, 'paint', [((3, y, 1.004), (3, y, z), SIDE) for y, z in ((-1.200, 1.012), (-1.250, 1.105), (-1.262, 1.170), (-1.320, 1.176))], .006, 1, True)
    line(surf, g, side(foot), SIDE, .020, lift=.010)
    line(surf, g, side([(-.262, .985), (-.300, 1.425)]), SIDE, .125, lift=.004)
    line(surf, g, side([(-.912, 1.030), (-.945, 1.415)]), SIDE, .045, lift=.004)
    line(surf, g, side([(.660, .950), (.635, 1.135)]), SIDE, .03, lift=.004)

def rear(s, surf, g):
    # the round lamps: a dark edge, red, two rings, the tailgate's gap through them
    band(surf, g, 'black', wrap(surf, -1, 42, grow(TAILLAMP, .009)), .003, 1, True)
    band(surf, g, 'tail', wrap(surf, -1, 42, TAILLAMP), .007, 1, True)
    kit.round_light(surf, g, -1, .505, .892, .130, 8, .010, ('white', 'tail'), .010); kit.round_light(surf, g, -1, .678, .902, .142, 34, .010, ('white', 'tail'), .010)
    for x, t in ((.505, 8), (.678, 34)): kit.round_light(surf, g, -1, x, .897, .050, t, .010, ('white',), .020, 6)
    line(surf, g, [(.600, -3.7, 1.018), (.592, -3.7, .90), (.586, -3.7, .790)], BACK, .008, lift=.022)
    line(surf, g, [(.586, -3.7, .800), (.570, -3.7, .700), (.545, -3.7, .656), (.490, -3.7, .637), (0, -3.7, .637)], BACK)
    line(surf, g, [(0, -3.7, 1.090), (.17, -3.7, 1.105), (.36, -3.7, 1.150)], BACK, .018, lift=.012, both=False)
    # the plate on the tailgate under a short edge; the bumper's dark foot runs round to the wheels
    band(surf, g, 'white', flat(-1, mirrored([(0, .672, .778), (.255, .672, .778)])), .009); band(surf, g, 'hub', flat(-1, [(-.275, .786, .800), (.275, .786, .800)]), .014)
    kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .250, .462), ('x', .58, .250, .462), ('u', -1.80, .285, .464), ('u', -1.675, .262, .466)], .006)
    band(surf, g, 'chrome', flat(-1, [(-.560, .262, .306), (-.470, .262, .306)]), .016)

def far(surf, lod):
    g, n = Geo(), N; r = surf.hit((.1, -3, .55), BACK)[0].y; f = surf.hit((.1, 3, .55), BACK_ON)[0].y; x = .72
    kit.corner(surf, g, 1, [('x', .430, .662, .776), ('x', .665, .660, .836), ('u', 1.95, .672, .850), ('u', 1.81, .760, .850)], 'head')
    kit.corner(surf, g, -1, [('x', .425, .815, .975), ('x', .665, .803, 1.020), ('u', -1.80, .803, 1.030), ('u', -1.68, .803, 1.030)], 'tail')
    # the black grille, the dark foot in front and behind
    pane(g, [(0, f, .636), (.330, f, .636), (.395, f, .768), (0, f, .768)], 'black', (0, 1, 0), surf)
    pane(g, [(0, r, .270), (x, r + .02, .270), (x, r + .02, .460), (0, r, .460)], 'black', (0, -1, 0), surf)
    if lod == 1:
        pane(g, [(0, f, .284), (.600, f, .284), (.640, f, .436), (0, f, .436)], 'black', (0, 1, 0), surf)
        pane(g, [(0, r, .672), (.255, r, .672), (.255, r, .778), (0, r, .778)], 'white', (0, -1, 0), surf)
        pane(g, [(surf.hit((3, y, z), SIDE)[0].x, y, z) for y, z in ((.768, .548), (-.880, .608), (-.880, .656), (.768, .596))], 'black', (1, 0, 0), surf, .008)
    kit.floor(g, .80, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
STEP, TIPS = .32, (0, .02, .06, .13, .25)
KEYS = [N.COWL, N.WS_TOP, N.DLO_REAR, -1.25, -1.31, N.AXLE, -N.AXLE]
def plain(g):
    """A plainer body as made, without the underside (the flat floor stands in)."""
    g.faces = [f for f in g.faces if f[1] != 'black']; return g

def build():
    s = Shape(N)
    full = kit.cut(kit.loft(N, s, STEP, keys=KEYS, tips=TIPS), N, 20); full.extend(details(s, Body(full)))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    n = kit.Numbers(**{**vars(N), 'BULGE': {'nose': .06, 'tail': .015}}); keys = [N.COWL, N.WS_TOP, -1.25, N.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(n, s, 1.3, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), N, 6)); l1.extend(far(Body(l1), 1))
    s.dlo_rear = -1.25
    o = to_object(kit.loft(n, s, 1.6, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=[N.COWL, N.WS_TOP, -1.25]), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(N.TYRE_R, .236, (.314, .314), (.024, .020), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(), [''], N)

if __name__ == '__main__': main()
