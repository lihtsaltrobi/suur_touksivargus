# B1883, B1904: the crossover ('Crossover', the made-up "Põrsas Tšilli"), made in Blender from code after a sheet of side, front and rear views, in the
# shape of the sporting off-roader of about 2010-2014: a rounded nose with three dark mouths, one broad in the middle and one with bright bars at
# each corner, oval lamps that lie back in the wings, a roof that falls to a raked rear window under a spoiler, a side window that ends in a round,
# long oval rear lamps round the corners, dark sills, arches and bumper feet, four tailpipes. No maker's name, badge, crest or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/crossover.py -- \
#       --out public/models/crossover.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# The real one times .952: 4.61 m long, 1.85 wide, 1.61 high without its rails, wheelbase 2.76.
#
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, flat, mirrored, wrap, to_object, from_object, remove
from saloon import plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
# (u, value), the front first; x are half widths, as in saloon.py
N = kit.Numbers(
    NOSE=2.270, TAIL=-2.228,                                # with the BULGE of both ends 4.61 m long
    TRACK=.805, AXLE=1.38, TYRE_R=.37, ARCH_R={'front': .432, 'rear': .428},   # public/tyres.js wheelSpots.Crossover
    COWL=.80, WS_TOP=.20, DLO_FRONT=.78, DLO_REAR=-1.56,
    T={
        'ZB': [(2.270, .305), (2.1, .262), (1.86, .235), (1.38, .226), (0, .228), (-1.38, .232), (-1.85, .248), (-2.228, .325)],
        'W': [(2.270, .905), (1.9, .920), (1.38, .930), (.80, .924), (0, .920), (-1.0, .924), (-1.38, .932), (-1.8, .928), (-2.228, .905)],
        'WS': [(2.270, .830), (1.9, .858), (1.38, .858), (.80, .812), (.2, .795), (-1.0, .798), (-1.5, .808), (-2.228, .765)],
        'ZS': [(2.270, .800), (2.1, .870), (1.9, .932), (1.6, .986), (1.38, 1.012), (1.0, 1.046), (.80, 1.080), (.3, 1.098), (-.3, 1.120), (-1.0, 1.137), (-1.5, 1.148), (-2.228, 1.165)],
        # the crest of the wing; the side glass, that ends in a round behind; the pillar
        'XE': [(2.270, .735), (1.9, .765), (1.38, .772), (1.0, .775), (.80, .770), (.6, .722), (.4, .672), (.20, .628), (0, .600), (-.3, .588), (-1.0, .588), (-1.2, .602), (-1.36, .630), (-1.48, .672), (-1.56, .745), (-1.70, .706), (-2.228, .600)],
        'ZE': [(2.270, .882), (2.15, .946), (2.0, .998), (1.9, 1.022), (1.75, 1.046), (1.38, 1.080), (1.0, 1.102), (.80, 1.116), (.6, 1.216), (.4, 1.336), (.20, 1.436), (0, 1.490), (-.3, 1.514), (-.7, 1.514), (-1.0, 1.503), (-1.2, 1.468), (-1.36, 1.400), (-1.48, 1.315), (-1.56, 1.205), (-1.70, 1.290), (-2.228, 1.415)],
        'XC': [(2.270, .500), (1.9, .560), (1.38, .620), (1.0, .685), (.80, .715), (.20, .560), (0, .540), (-.6, .530), (-1.4, .530), (-2.228, .555)],
        'ZC': [(2.270, .905), (2.15, .978), (2.0, 1.028), (1.9, 1.050), (1.75, 1.072), (1.38, 1.112), (1.0, 1.126), (.80, 1.134), (.20, 1.488), (0, 1.536), (-.3, 1.566), (-1.0, 1.566), (-1.5, 1.528), (-2.228, 1.445)],
        'ZT': [(2.270, .922), (2.15, .996), (2.0, 1.046), (1.9, 1.068), (1.75, 1.090), (1.6, 1.112), (1.4, 1.132), (1.2, 1.141), (1.0, 1.146), (.80, 1.152), (.20, 1.514), (.1, 1.540), (0, 1.560), (-.2, 1.594), (-.6, 1.607), (-1.0, 1.597), (-1.4, 1.565), (-1.7, 1.525), (-2.228, 1.470)],
    },
    FLANK=((.028, 0), (.004, .22), (0, .50), (.006, .72), (.030, .87)),
    PLAN_NOSE=pchip([(0, .78), (.02, .83), (.06, .88), (.13, .925), (.25, .962), (.45, .989), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .87), (.02, .905), (.06, .94), (.14, .970), (.3, .993), (.5, 1)]), BULGE={'nose': .075, 'tail': .038},
    NOSE_AT=pchip([(.30, .090), (.35, .030), (.40, .008), (.45, 0), (.50, .024), (.65, .014), (.75, .002), (.80, .002), (.85, .022), (.90, .062), (.95, .130), (1.0, .215)]),
    TAIL_AT=pchip([(.32, .100), (.36, .050), (.42, .020), (.50, 0), (.55, .006), (.65, .004), (.70, .030), (.75, .056), (.85, .062), (.95, .052), (1.05, .062), (1.1, .088), (1.17, .150), (1.42, .490), (1.47, .560)]),
    LEAN_FROM={'nose': 1.6, 'tail': 1.10}, DARK_FOOT=True)
DOOR = (.812, -.272)                                        # front door (public/acts.js doors)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
LAMP = [('x', .500, .850, .884), ('x', .572, .848, .966), ('x', .664, .850, 1.028), ('x', .745, .858, 1.040), ('u', 1.93, .885, 1.006), ('u', 1.85, .938, 1.017), ('u', 1.770, 1.000, 1.027)]
REARLAMP = [('x', .436, .975, 1.012), ('x', .490, .940, 1.048), ('x', .580, .925, 1.066), ('x', .700, .922, 1.076), ('u', -2.08, .942, 1.092), ('u', -1.94, .958, 1.078), ('u', -1.79, 1.000, 1.022)]
MOUTH = [('x', .492, .690, .768), ('x', .545, .545, .782), ('x', .640, .500, .786), ('u', 2.20, .500, .774), ('u', 2.08, .516, .768), ('u', 2.03, .600, .742)]
STEP, TIPS = .32, (0, .02, .06, .13, .25)
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, -1.2, -1.36, -1.48]
def raised(cols, e): return [(k, a, lo + e, hi - e) for k, a, lo, hi in cols]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'black', .330, .056)
    kit.mirrors(g, .782, .485, 1.196, .104, .070, ((.748, .600, 1.072), (.850, .560, 1.120)))
    kit.spoiler(s, g, .215, -.006, .55); kit.rails(surf, g, .478, 'black', ((.06, 0), (-.10, .040), (-.5, .048), (-1.0, .046), (-1.3, .032), (-1.48, 0)))
    return g

def front(s, surf, g):
    n = s.n
    # the oval lamps: a dark edge, a bright bowl, a large and a small round light, the indicator in the lower corner
    band(surf, g, 'black', wrap(surf, 1, 34, LAMP), .003, 1, True); band(surf, g, 'chrome', wrap(surf, 1, 34, raised(LAMP, .010)), .008, 1, True)
    kit.round_light(surf, g, 1, .718, .972, .118, 32, .012, ('hub', 'head'), .014); kit.round_light(surf, g, 1, .602, .930, .084, 20, .010, ('hub', 'head'), .014)
    band(surf, g, 'amber', wrap(surf, 1, 34, [('x', .640, .866, .882), ('x', .745, .880, .902), ('x', .790, .908, .936)]), .014, 1, True)
    # three dark mouths: the broad one with a mesh, one at each corner with four bright bars
    band(surf, g, 'black', flat(1, mirrored([(0, .476, .736), (.372, .476, .736), (.488, .476, .524)])), .005)
    for z, x in ((.520, .455), (.572, .435), (.624, .410), (.676, .385)): band(surf, g, 'hub', flat(1, [(-x, z, z + .010), (x, z, z + .010)]), .010)
    for x in (.075, .225, .345): band(surf, g, 'hub', flat(1, [(x - .005, .484, .728), (x + .005, .484, .728)]), .009, 1, True)
    band(surf, g, 'black', wrap(surf, 1, 40, MOUTH), .005, 1, True)
    for z, x, u in ((.550, .575, 2.075), (.602, .555, 2.048), (.655, .530, 2.045), (.708, .515, 2.045)): band(surf, g, 'chrome', wrap(surf, 1, 40, [('x', x, z, z + .010), ('x', .68, z, z + .010), ('u', u, z, z + .010)]), .011, 1, True)
    # the foot: dark, higher in the middle, a round fog lamp in a hollow at each side; the plate
    kit.around_end(surf, g, 'black', 1, 38, [('x', 0, .315, .376), ('x', .47, .315, .376), ('x', .61, .312, .334), ('u', 2.10, .312, .340), ('u', 1.850, .266, .334)], .006)
    band(surf, g, 'black', wrap(surf, 1, 38, [('x', .590, .372, .400), ('x', .640, .348, .430), ('x', .745, .350, .430)]), .004, 1, True)
    kit.round_light(surf, g, 1, .700, .388, .082, 26, .008, ('chrome', 'white'), .010)
    band(surf, g, 'white', flat(1, mirrored([(0, .388, .488), (.255, .388, .488)])), .022)
    # the bonnet's gap across the nose and back to the windscreen, the seam of the bumper behind the lamp, the dark cowl
    line(surf, g, [(0, 3.7, .893), (.33, 3.7, .895), (.405, 3.7, .912)], BACK_ON, .010); line(surf, g, [(.405, 2.185, 3), (.430, 2.09, 3), (.500, 1.90, 3), (.590, 1.50, 3), (.680, n.COWL + .10, 3)], DOWN, .011)
    line(surf, g, side([(1.905, .862), (1.84, .832), (1.70, .828), (1.645, .806)]), SIDE, .009)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g):
    n, (F, B) = s.n, DOOR; belt = lambda y: s.c['ZS'](y); a, r = n.AXLE - n.ARCH_R['front'], -n.AXLE + n.ARCH_R['rear']
    line(surf, g, side([(.744, belt(.74) - .004), (.798, .985), (F, .800), (.808, .600), (.795, .395)]), SIDE); line(surf, g, side([(-.306, belt(-.3) - .004), (-.284, .940), (B, .750), (B, .560), (-.276, .400)]), SIDE)
    line(surf, g, side([(-1.206, belt(-1.2) - .004), (-1.250, 1.090), (-1.266, 1.020), (-1.255, .920), (-1.236, .835)]), SIDE)
    # the dark sill, a crease over it, a seam from the rear lamp to the arch
    line(surf, g, side([(a + .02, .306), (0, .310), (r - .02, .316)]), SIDE, .150, lift=.010); line(surf, g, side([(a, .310), (r, .320)]), SIDE, .008, 'hub', .014)
    line(surf, g, side([(.90, .506), (B, .522), (-.945, .534)]), SIDE, .012, 'paint', .012)
    line(surf, g, side([(-1.575, .858), (-1.65, .922), (-1.775, 1.000)]), SIDE, .008)
    for y, z in ((-.148, 1.000), (-1.096, 1.018)): kit.handle(surf, g, y, z, 'paint')
    # on the glass: its dark edge, the corner behind the mirror, the two pillars
    kit.window_edge(s, g, kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS), .024, .006)
    line(surf, g, side([(.520, belt(.5)), (.455, belt(.5) + .175)]), SIDE, .032, lift=.004)
    line(surf, g, side([(-.305, belt(-.3) - .004), (-.356, 1.512)]), SIDE, .140, lift=.004); line(surf, g, side([(-1.170, belt(-1.2) - .004), (-1.022, 1.498)]), SIDE, .125, lift=.004)

def rear(s, surf, g):
    n = s.n
    band(surf, g, 'black', wrap(surf, -1, 42, raised(REARLAMP, -.009)), .003, 1, True); band(surf, g, 'tail', wrap(surf, -1, 42, REARLAMP), .009, 1, True)
    band(surf, g, 'white', wrap(surf, -1, 42, [('x', .470, .988, 1.002), ('x', .700, .994, 1.012), ('u', -2.08, 1.012, 1.032), ('u', -1.99, 1.016, 1.030)]), .014, 1, True)
    # the tailgate's gap through the lamps, a fold between them, the plate, the wiper
    line(surf, g, [(.622, -3.7, 1.160), (.650, -3.7, 1.080)], BACK); line(surf, g, [(.650, -3.7, 1.080), (.648, -3.7, .920)], BACK, .010, lift=.016)
    line(surf, g, [(.648, -3.7, .920), (.625, -3.7, .820), (.598, -3.7, .735), (.545, -3.7, .694), (0, -3.7, .686)], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, .754, .876), (.272, .754, .876)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, .765, .865), (.255, .765, .865)])), .009)
    line(surf, g, [(0, -3.7, 1.205), (.44, -3.7, 1.202)], BACK, .020, lift=.012, both=False)
    # the dark foot with reflectors and two pairs of tailpipes
    kit.around_end(surf, g, 'black', -1, 42, [('x', 0, .325, .506), ('x', .540, .325, .506), ('x', .585, .325, .472), ('u', -2.10, .318, .480), ('u', -1.845, .262, .468)], .008)
    band(surf, g, 'tail', wrap(surf, -1, 42, [('x', .570, .476, .502), ('x', .700, .476, .502), ('x', .800, .478, .500)]), .008, 1, True)
    kit.pipes(surf, g, (-.664, -.560, .560, .664), .352, .096, n.TAIL + .005)

def far(surf, lod):
    g, n = Geo(), N; f, r = max(surf.hit((x, 3, z), BACK_ON)[0].y for x in (.001, .1, .3, .45) for z in (.44, .52, .7)), min(surf.hit((x, -3, z), BACK)[0].y for x in (.001, .1, .3, .5, .7) for z in (.39, .42, .5))
    kit.corner(surf, g, 1, [('x', .530, .858, .930), ('x', .655, .860, 1.030), ('u', 2.02, .866, .980), ('u', 1.84, .940, 1.016)], 'head', .035, .12)
    kit.corner(surf, g, -1, [('x', .470, .935, 1.050), ('x', .720, .930, 1.070), ('u', -1.88, .965, 1.060)], 'tail', .02, .12)
    # the three mouths, the dark foot and sills
    kit.across(g, f + .010, 1, .480, .390, .478, .732, 'black'); kit.corner(surf, g, 1, [('x', .530, .520, .775), ('x', .730, .505, .780), *((('u', 2.06, .530, .760),) if lod == 1 else ())], 'black', .035 if lod == 1 else .06, .12)
    kit.across(g, r - .010, -1, .80, .80, .345, .500, 'black'); a = n.AXLE - n.ARCH_R['front']
    if lod == 1: kit.across(g, f - .01, 1, .62, .62, .315, .372, 'black')
    for m in (1, -1): x = m * .936; g.face([g.add(v) for v in ((x, a, .235), (x, -a, .235), (x, -a, .388), (x, a, .380))], 'black', out=(m, 0, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .25); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 20); full.extend(details(s, Body(full)))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    last = -1.42; q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .04, 'tail': .01}, 'DARK_FOOT': False}); keys = [n.COWL, n.WS_TOP, last]
    l1 = plain(kit.cut(kit.loft(q, s, 1.5, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=[*keys, n.DLO_REAR]), n, 6)); l1.extend(far(Body(l1), 1))
    s.dlo_rear = last
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .276, None, (.016, .022), .322, 10)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1883', build(), [''], N)

if __name__ == '__main__': main()
