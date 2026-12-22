# B1884: the angular family crossover ('Toidujota', the made-up "Toidujota Rada 4"), made in Blender from code, in the shape of
# the best-known hybrid crossover from 2019 on: a high flat bonnet and a blunt nose, squared dark wheel arches with their corners
# cut off, slim lamps joined by a dark strip, one eight-cornered dark opening under it, a broad painted pillar that leans
# forwards behind the rear doors and a dark corner over it, so that the roof seems to float. No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/toidujota.py -- \
#       --out public/models/toidujota.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.60 m long, 1.855 wide, 1.685 high, wheelbase 2.69. Here 4.55, 1.86, 1.68 and 2.72.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, shrink, to_object, from_object, remove
from saloon import plain, side, lamp

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.20, TAIL=-2.25,                                  # with the BULGE of both ends 4.55 m long
    TRACK=.815, AXLE=1.36, TYRE_R=.36, ARCH_R={'front': .404, 'rear': .404},   # public/tyres.js wheelSpots.Toidujota
    COWL=.92, WS_TOP=.22, DLO_FRONT=.92, DLO_REAR=-1.52,
    T={
        'ZB': [(2.20, .33), (1.95, .275), (1.36, .250), (0, .250), (-1.36, .265), (-2.25, .37)],
        'W': [(2.20, .900), (1.9, .918), (1.36, .928), (1.0, .916), (.5, .908), (-.5, .908), (-1.0, .918), (-1.36, .930), (-1.8, .922), (-2.25, .896)],
        'WS': [(2.20, .830), (1.9, .852), (1.36, .858), (.92, .846), (0, .832), (-1.0, .834), (-1.36, .842), (-1.8, .832), (-2.25, .806)],
        # a level belt that kicks up towards the pillar
        'ZS': [(2.20, .890), (2.05, .930), (1.9, .955), (1.36, .998), (.92, 1.020), (.3, 1.030), (0, 1.036), (-.5, 1.048), (-1.0, 1.066), (-1.36, 1.092), (-1.7, 1.112), (-2.25, 1.118)],
        'XE': [(2.20, .785), (1.9, .808), (1.36, .818), (1.1, .822), (.92, .832), (.22, .702), (-.2, .684), (-.7, .680), (-1.6, .670), (-2.25, .652)],
        'ZE': [(2.20, .930), (2.05, .972), (1.9, .998), (1.36, 1.038), (1.1, 1.049), (.92, 1.053), (.22, 1.500), (.05, 1.540), (-.25, 1.562), (-1.0, 1.560), (-1.7, 1.538), (-2.25, 1.505)],
        'XC': [(2.20, .630), (1.9, .675), (1.36, .700), (1.1, .730), (.92, .765), (.22, .650), (-.2, .632), (-.7, .628), (-1.6, .618), (-2.25, .600)],
        'ZC': [(2.20, .962), (2.05, 1.006), (1.9, 1.033), (1.36, 1.068), (1.1, 1.081), (.92, 1.085), (.22, 1.580), (.05, 1.618), (-.25, 1.640), (-1.0, 1.638), (-1.7, 1.614), (-2.25, 1.580)],
        'ZT': [(2.20, .974), (2.05, 1.020), (1.9, 1.048), (1.36, 1.088), (1.1, 1.104), (.92, 1.111), (.22, 1.614), (.05, 1.654), (-.25, 1.678), (-1.0, 1.677), (-1.7, 1.652), (-2.25, 1.617)],
    },
    FLANK=((.034, 0), (.008, .22), (.026, .48), (.024, .66), (0, .84)),       # hollow doors under a broad edge
    PLAN_NOSE=pchip([(0, .83), (.02, .875), (.06, .91), (.13, .942), (.25, .968), (.45, .99), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .90), (.02, .932), (.06, .958), (.14, .980), (.3, .996), (.5, 1)]),
    BULGE={'nose': .060, 'tail': .035},
    NOSE_AT=pchip([(.30, .075), (.42, .018), (.52, 0), (.80, 0), (.88, .010), (.93, .030), (.985, .085)]),
    TAIL_AT=pchip([(.34, .08), (.44, .020), (.54, 0), (.70, 0), (.75, .016), (.84, .048), (1.02, .052), (1.12, .075), (1.50, .235), (1.62, .300)]),
    LEAN_FROM={'nose': 1.55, 'tail': .95})
DOOR, REAR_END, SILL = (.76, -.36), -1.18, .40              # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.36, 1.50, 1, 40), (.36, -1.36, -1, 50)
HEADLAMP = [(9, .822, .892), (24, .812, .912), (42, .818, .936), (57, .846, .954), (70, .902, .964)]
TAILLAMP = [(16, .930, 1.040), (30, .918, 1.050), (46, .922, 1.054), (60, .946, 1.054), (74, .996, 1.050)]
STEP = .26
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); rails(surf, g)
    kit.mirrors(g, .868, .68, 1.095, .068, .080, ((.815, .76, 1.020), (.935, .73, 1.030)))
    kit.spoiler(s, g, .13, .016, .52); kit.aerial(surf, g, -1.45)
    return g

def front(s, surf, g):
    n = s.n
    # slim lamps, a dark strip between them, two lenses, a day lamp along the foot, the indicator
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .004, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .845, .888), (.42, .830, .894), (.56, .820, .894)])), .004)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .010)), .007, 1, True)
    for a, b in ((14, 26), (30, 44)): band(surf, g, 'head', around(surf, LAMP, [(a, .840, .892), (b, .844, .906)]), .013, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(12, .823, .834), (42, .823, .835), (56, .852, .864)]), .014, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(49, .866, .932), (62, .892, .950)]), .012, 1, True)
    # the eight-cornered opening: a thick dark edge, level bars, the plate low in it
    O = [(0, .470, .790), (.300, .470, .790), (.430, .555, .725)]
    band(surf, g, 'black', flat(1, mirrored(O)), .016)
    for z in (.592, .634, .676, .718, .756):
        x = .400 if z < .72 else .335
        band(surf, g, 'hub', flat(1, [(-x, z, z + .012), (x, z, z + .012)]), .021)
    band(surf, g, 'white', flat(1, mirrored([(0, .484, .582), (.250, .484, .582)])), .026)
    # upright dark corners with a fog lamp, the dark foot with a bright guard under it
    band(surf, g, 'black', around(surf, LAMP, [(23, .470, .560), (33, .462, .720), (46, .466, .744), (56, .500, .700)]), .006, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(34, .500, .552), (44, .502, .554)]), .012, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .340, .430), (.45, .340, .430), (.66, .355, .430)])), .006)
    band(surf, g, 'black', around(surf, LAMP, [(24, .355, .430), (40, .355, .430), (62, .360, .430)]), .006, 1, True)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .345, .392), (.30, .345, .392), (.36, .345, .372)])), .013)
    # the bonnet: gaps, two broad edges; the cowl
    line(surf, g, [(.53, 2.12, 3), (.655, 2.00, 3), (.735, 1.70, 3), (.765, 1.36, 3), (.790, 1.00, 3)], DOWN)
    line(surf, g, [(.42, 2.08, 3), (.50, 1.70, 3), (.57, 1.10, 3)], DOWN, .014, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .075), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.73, -.5, -.25, 0, .25, .5, .73)], .004)

def flank(s, surf, g):
    n, (F, B), E, a = s.n, DOOR, REAR_END, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .006), (F, .66), (F - .02, .47), (F - .07, SILL), (B + .05, SILL), (B, SILL + .07), (B, .75), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, SILL), (-.84, SILL), (-.86, .72), (-.98, .86), (E + .03, .90), (E, .98), (E, belt(E) - .006)]), SIDE)
    # the arches: dark, square, their corners cut off
    for y in (n.AXLE, -n.AXLE):
        band(surf, g, 'black', [((3, y + e, .30), (3, y + e, hi), SIDE) for e, hi in ((-.500, .62), (-.330, .838), (.330, .838), (.500, .62))], .014, 1, True)
    line(surf, g, side([(a - .04, .335), (0, .335), (-a + .04, .338)]), SIDE, .130, lift=.012)
    for y in (B + .15, E + .17):
        band(surf, g, 'black', [((3, y + e, .915 - h), (3, y + e, .915 + h), SIDE) for e, h in ((-.095, .010), (-.075, .022), (.075, .022), (.095, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, .909), (3, y + e, .929), SIDE) for e in (-.10, .10)], .022, 1, True)
    # the side glass: its dark edge, the corner behind the mirror, the pillars; behind it the painted pillar leans forwards
    # and the corner of the roof over it is dark
    kit.window_edge(s, g, stops(n), .016, .006)
    line(surf, g, side([(F - .03, belt(F)), (F - .03, belt(F) + .095)]), SIDE, .035, lift=.004)
    line(surf, g, side([(B - .03, belt(B)), (B - .03, 1.3), (B - .03, 1.55)]), SIDE, .10, lift=.004)
    line(surf, g, side([(E, belt(E)), (E, 1.3), (E, 1.55)]), SIDE, .06, lift=.004)
    band(surf, g, 'paint', [((3, -1.24, belt(-1.24) - .004), (3, -1.24, belt(-1.24) + .004), SIDE), ((3, -1.54, belt(-1.54) - .004), (3, -1.54, 1.420), SIDE)], .009, 1, True)
    band(surf, g, 'black', [((3, -1.50, 1.515), (3, -1.50, 1.550), SIDE), ((3, -1.62, 1.415), (3, -1.62, 1.548), SIDE), ((3, -1.80, 1.260), (3, -1.80, 1.538), SIDE), ((3, -1.94, 1.150), (3, -1.94, 1.530), SIDE), ((3, -2.16, 1.150), (3, -2.16, 1.520), SIDE)], .006, 1, True)
    line(surf, g, side([(-1.68, .90), (-1.69, .89), (-1.82, .89), (-1.83, .90), (-1.83, 1.01), (-1.82, 1.02), (-1.69, 1.02), (-1.68, 1.01), (-1.68, .91)]), SIDE, .008, both=False)

def rear(s, surf, g):
    # slim lamps round the corners, a dark blade between them over the plate
    edge = [(d + (-1.5 if i == 0 else 1.5 if i == 4 else 0), lo - .011, hi + .011) for i, (d, lo, hi) in enumerate(TAILLAMP)]
    band(surf, g, 'black', around(surf, REARLAMP, edge), .003, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .009, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .960, 1.030), (.50, .960, 1.030), (.665, .925, 1.040)])), .003)
    band(surf, g, 'tail', flat(-1, [(.46, .975, 1.018), (.655, .942, 1.028)]), .009, 1, True)
    band(surf, g, 'chrome', flat(-1, [(-.36, .986, 1.004), (.36, .986, 1.004)]), .010)
    band(surf, g, 'white', around(surf, REARLAMP, [(20, .948, .978), (36, .944, .976)]), .014, 1, True)
    band(surf, g, 'amber', around(surf, REARLAMP, [(39, .944, .976), (54, .954, .980)]), .014, 1, True)
    # the gate: its gap, the plate in a hollow, the wiper
    line(surf, g, [(.630, -3.7, 1.110), (.672, -3.7, 1.04), (.672, -3.7, .76), (.63, -3.7, .700), (0, -3.7, .700)], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, .780, .930), (.290, .780, .930), (.325, .800, .910)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .800, .904), (.255, .800, .904)])), .010)
    line(surf, g, [(0, -3.7, 1.160), (.18, -3.7, 1.172), (.40, -3.7, 1.210)], BACK, .018, lift=.012, both=False)
    # the dark bumper with reflectors, the bright guard, two outlets
    band(surf, g, 'black', flat(-1, mirrored([(0, .385, .560), (.56, .385, .560), (.70, .395, .600)])), .006)
    band(surf, g, 'black', around(surf, REARLAMP, [(17, .395, .600), (36, .395, .604), (56, .400, .600)]), .006, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, [(20, .545, .572), (34, .545, .572)]), .012, 1, True)
    band(surf, g, 'chrome', flat(-1, mirrored([(0, .392, .440), (.34, .392, .440), (.40, .392, .415)])), .013)
    band(surf, g, 'chrome', flat(-1, [(.47, .398, .452), (.59, .398, .452)]), .013, 1, True); band(surf, g, 'tyre', flat(-1, [(.482, .408, .442), (.578, .408, .442)]), .017, 1, True)

RAILS = ((.06, 0), (-.03, .036), (-.6, .046), (-1.2, .046), (-1.72, .036), (-1.82, 0))
def rails(surf, g):
    for m in (1, -1):
        rows = []
        for y, h in RAILS:
            x = m * .600; z = surf.hit((x, y, 3), DOWN)[0].z + h
            rows.append([(x - .019, y, z - .008), (x + .019, y, z - .008), (x + .015, y, z + .020), (x - .015, y, z + .020)])
        kit.slab(g, rows, 'black')

def far(surf, lod):
    g, n = Geo(), N
    def pane(q, mat, out): g.face([g.add(v) for v in q], mat, out=out)
    lamp(surf, g, 'head', LAMP, [(10, .820, .890), (34, .816, .924), (48, .826, .944), (70, .902, .964)])
    band(surf, g, 'black', flat(1, mirrored([(0, .475, .785), (.30, .475, .785), (.42, .555, .725)] if lod == 1 else [(0, .49, .77), (.39, .49, .77)])), .014)
    y = n.TAIL + .020
    for m in (1, -1):
        for (a, b, p, q), (c, d, r, t) in (((.46, y, .960, 1.030), (.82, y, .918, 1.050)), ((.82, y, .918, 1.050), (.934, y + .27, .975, 1.052))):
            pane(((a * m, b, p), (c * m, d, r), (c * m, d, t), (a * m, b, q)), 'tail', ((c - a) * m * (d != b), -1, 0))
        # the dark sill and square arches, the dark corner of the roof
        x, a = m * .944, n.AXLE - n.ARCH_R['front']; pane(((x, a, .26), (x, -a, .26), (x, -a, .40), (x, a, .40)), 'black', (m, 0, 0))
        if lod == 1:
            for w in (n.AXLE, -n.AXLE):
                P = [(w + e, z) for e, z in ((-.50, .62), (-.33, .838), (.33, .838), (.50, .62))]; I = [(w + e, z) for e, z in ((-.41, .44), (-.25, .70), (.25, .70), (.41, .44))]
                for i in range(3): pane([(x, yy, z) for yy, z in (P[i], P[i + 1], I[i + 1], I[i])], 'black', (m, 0, 0))
    y = n.NOSE + .012; pane(((-.66, y, .35), (.66, y, .35), (.66, y, .43), (-.66, y, .43)), 'black', (0, 1, 0))
    y = n.TAIL - .024; pane(((-.72, y, .39), (.72, y, .39), (.72, y, .57), (-.72, y, .57)), 'black', (0, -1, 0))
    if lod == 1: band(surf, g, 'white', flat(-1, [(-.255, .800, .904), (.255, .800, .904)]), .010)
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .27); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .02, 'tail': .008}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .250, None, (.030, .058), .31)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
