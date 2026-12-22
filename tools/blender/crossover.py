# B1819: the compact crossover ('Crossover'), made in Blender from code. The proportions and lines are those of the common
# family crossovers of about 2013-2018: high on its wheels but short, the belt line rising and the roof falling to a
# tail that leans forwards, slim lamps joined by a dark bar over a large dark intake, thick dark cladding all round the
# foot. No maker's name, badge, logo or grille mark anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/crossover.py -- \
#       --out public/models/crossover.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, shrink, to_object, from_object, remove
from saloon import lamp, plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
# (u, value), the front first; x are half widths, as in saloon.py
N = kit.Numbers(
    NOSE=2.20, TAIL=-2.27,                                  # with the BULGE of both ends 4.60 m long
    TRACK=.81, AXLE=1.38, TYRE_R=.35, ARCH_R={'front': .398, 'rear': .398},   # public/tyres.js wheelSpots.Crossover
    COWL=.90, WS_TOP=.10, DLO_FRONT=.90, DLO_REAR=-1.78,
    T={
        'ZB': [(2.20, .34), (1.95, .290), (1.38, .260), (0, .260), (-1.38, .280), (-2.27, .38)],
        'W': [(2.20, .900), (1.9, .918), (1.38, .930), (1.0, .922), (.5, .914), (-.5, .914), (-1.0, .922), (-1.38, .932), (-1.8, .925), (-2.27, .895)],
        'WS': [(2.20, .825), (1.9, .848), (1.38, .856), (.90, .846), (0, .832), (-1.0, .828), (-1.6, .822), (-2.27, .785)],
        # the belt line rises towards the back, the roof falls
        'ZS': [(2.20, .845), (2.06, .895), (1.9, .930), (1.38, .985), (1.0, 1.010), (.90, 1.017), (.3, 1.038), (0, 1.050), (-.5, 1.070), (-1.4, 1.110), (-2.27, 1.140)],
        'XE': [(2.20, .775), (1.9, .800), (1.38, .808), (1.0, .820), (.90, .834), (.10, .685), (-.25, .668), (-.7, .664), (-1.6, .640), (-2.27, .600)],
        'ZE': [(2.20, .888), (2.06, .938), (1.9, .972), (1.38, 1.022), (1.0, 1.036), (.90, 1.040), (.10, 1.505), (-.1, 1.535), (-.35, 1.545), (-.9, 1.530), (-1.6, 1.480), (-2.27, 1.410)],
        'XC': [(2.20, .610), (1.9, .660), (1.38, .690), (1.0, .720), (.90, .755), (.10, .625), (-.25, .612), (-.7, .608), (-1.6, .585), (-2.27, .545)],
        'ZC': [(2.20, .918), (2.06, .970), (1.9, 1.003), (1.38, 1.046), (1.0, 1.060), (.90, 1.064), (.10, 1.575), (-.1, 1.605), (-.35, 1.616), (-.9, 1.606), (-1.6, 1.558), (-2.27, 1.490)],
        'ZT': [(2.20, .932), (2.06, .986), (1.9, 1.022), (1.38, 1.070), (1.0, 1.084), (.90, 1.090), (.10, 1.608), (-.1, 1.640), (-.35, 1.655), (-.9, 1.648), (-1.6, 1.600), (-2.27, 1.530)],
    },
    FLANK=((.026, 0), (.006, .24), (.016, .52), (.004, .80), (.008, .875)),
    PLAN_NOSE=pchip([(0, .76), (.02, .82), (.06, .875), (.13, .92), (.25, .957), (.45, .987), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .89), (.02, .925), (.06, .955), (.14, .98), (.3, .996), (.5, 1)]),
    BULGE={'nose': .09, 'tail': .04},
    NOSE_AT=pchip([(.30, .080), (.42, .020), (.54, 0), (.72, 0), (.80, .010), (.87, .035), (.92, .075), (.95, .120)]),
    TAIL_AT=pchip([(.34, .08), (.44, .020), (.54, 0), (.76, 0), (.82, .014), (.88, .035), (1.06, .045), (1.14, .075), (1.25, .140), (1.41, .270), (1.54, .360)]),
    LEAN_FROM={'nose': 1.5, 'tail': 1.2})
DOOR, REAR_END, SILL = (.74, -.40), -1.22, .40              # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.30, 1.46, 1, 40), (.35, -1.40, -1, 50)
HEADLAMP = [(9, .792, .838), (22, .786, .850), (38, .792, .868), (54, .808, .886), (69, .846, .900)]
TAILLAMP = [(23, .930, 1.046), (34, .926, 1.052), (46, .930, 1.056), (60, .950, 1.056), (72, .985, 1.048)]
ON_GATE = [(.34, .962, 1.030), (.595, .936, 1.046)]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'black', .375, .066)
    kit.mirrors(g, .870, .66, 1.105, .068, .078, ((.815, .73, 1.025), (.935, .70, 1.035)))
    kit.spoiler(s, g, .17, .030, .47); kit.aerial(surf, g, s.tail + .72)
    return g

def front(s, surf, g):
    n = s.n
    # slim lamps with a dark bar between them, a bright line along the foot of the bar
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'head', around(surf, LAMP, shrink(HEADLAMP[:4], .010, 1.8)), .011, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(57, .826, .878), (66, .848, .888)]), .010, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .776, .838), (.42, .786, .842)])), .004)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .800, .814), (.36, .804, .818)])), .009)
    # the large intake, wider at the foot, with the plate over it; fog lamps in dark corners; the foot all dark
    band(surf, g, 'black', flat(1, mirrored([(0, .475, .650), (.36, .475, .650), (.50, .475, .560)])), .005)
    for z, x in ((.600, .40), (.556, .44), (.512, .46)): band(surf, g, 'hub', flat(1, [(-x, z, z + .012), (x, z, z + .012)]), .009)
    band(surf, g, 'white', flat(1, mirrored([(0, .655, .760), (.255, .655, .760)])), .012)
    band(surf, g, 'black', around(surf, LAMP, [(30, .480, .610), (40, .480, .640), (54, .480, .640)]), .005, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(36, .545, .590), (46, .545, .592)]), .010, 1, True)
    band(surf, g, 'black', around(surf, LAMP, [(20, .400, .478), (34, .400, .478), (55, .400, .478)]), .006, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .390, .478), (.40, .390, .478), (.62, .400, .478)])), .006)
    band(surf, g, 'chrome', flat(1, [(-.33, .392, .432), (.33, .392, .432)]), .012)
    # the bonnet: two creases, its gaps, the dark cowl
    line(surf, g, [(.44, n.NOSE - .10, 3), (.52, n.NOSE - .38, 3), (.60, n.COWL + .14, 3)], DOWN, .014)
    line(surf, g, [(.63, n.NOSE - .16, 3), (.725, n.NOSE - .42, 3), (.760, 1.50, 3), (.780, n.COWL + .06, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .075), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.72, -.5, -.25, 0, .25, .5, .72)], .004)

def flank(s, surf, g):
    n, (F, B), E, a = s.n, DOOR, REAR_END, s.n.AXLE - s.n.ARCH_R['front']
    belt = lambda y: s.c['ZS'](y); shut = n.TYRE_R + n.ARCH_R['rear']
    line(surf, g, side([(F, belt(F) - .01), (F, .68), (F - .02, .47), (F - .09, SILL), (B + .05, SILL), (B, SILL + .06), (B, .80), (B, belt(B))]), SIDE)
    line(surf, g, side([(B - .01, SILL), (-a + .10, SILL), (-a - .005, SILL + .09), (-a - .06, shut - .17), (-a - .14, shut - .03), (E + .03, shut + .06), (E, shut + .16), (E, belt(E))]), SIDE)
    # the thick dark foot of the doors, and a crease that rises over it
    line(surf, g, side([(a + .02, .385), (0, .385), (-a - .02, .388)]), SIDE, .205, lift=.010)
    line(surf, g, side([(F - .06, .600), (B, .622), (-a + .05, .650)]), SIDE, .010, lift=.004)
    for y, z in ((B + .14, .925), (E + .17, .950)):
        band(surf, g, 'black', [((3, y + e, z - h), (3, y + e, z + h), SIDE) for e, h in ((-.095, .010), (-.075, .022), (.075, .022), (.095, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, z - .006), (3, y + e, z + .014), SIDE) for e in (-.10, .10)], .020, 1, True)
    # on the glass: the corner behind the mirror, the B pillar, the end of the rear door's window; the dark foot of the glass
    line(surf, g, side([(F - .03, belt(F) - .01), (F - .03, belt(F) + .10)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, belt(B) - .01), (B - .03, 1.30), (B - .03, 1.555)]), SIDE, .10, lift=.004)
    line(surf, g, side([(E - .05, belt(E) - .01), (E - .02, 1.30), (E + .02, 1.520)]), SIDE, .08, lift=.004)
    band(surf, g, 'black', [((3, s.place(0, u, belt(u))[1], belt(u) - .012), (3, s.place(0, u, belt(u))[1], belt(u) + .012), SIDE) for u in (n.DLO_FRONT - .06, .4, 0, -.5, -1.0, -1.4, n.DLO_REAR + .02)], .004, 1, True)
    y, z = -1.60, .84
    line(surf, g, side([(y, z), (y - .01, z - .01), (y - .15, z - .01), (y - .16, z), (y - .16, z + .12), (y - .15, z + .13), (y - .01, z + .13), (y, z + .12), (y, z + .01)]), SIDE, .008, both=False)

def rear(s, surf, g):
    # broad lamps low under the window, on the wing and on the tailgate, with a dark edge
    edge = [(d + (-1.3 if i == 0 else 1.5 if i == 4 else 0), lo - .010, hi + .010) for i, (d, lo, hi) in enumerate(TAILLAMP)]
    band(surf, g, 'black', around(surf, REARLAMP, edge), .003, 1, True); band(surf, g, 'black', flat(-1, [(x + e, lo - .010, hi + .010) for (x, lo, hi), e in zip(ON_GATE, (-.010, .007))]), .003, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .009, 1, True); band(surf, g, 'tail', flat(-1, ON_GATE), .009, 1, True)
    band(surf, g, 'white', flat(-1, [(.38, .980, 1.012), (.50, .974, 1.016)]), .013, 1, True)
    # the plate between them under a dark bar, the tailgate's gaps, the wiper
    band(surf, g, 'black', flat(-1, mirrored([(0, .806, .960), (.31, .806, .960)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .820, .925), (.255, .820, .925)])), .009)
    band(surf, g, 'chrome', flat(-1, [(-.31, .940, .958), (.31, .940, .958)]), .012)
    line(surf, g, [(.610, -3.7, 1.120), (.612, -3.7, .92), (.605, -3.7, .77), (.56, -3.7, .725), (0, -3.7, .720)], BACK)
    line(surf, g, [(0, -3.7, 1.190), (.17, -3.7, 1.205), (.35, -3.7, 1.250)], BACK, .018, lift=.012, both=False)
    # the foot: dark all round with reflectors, a bright plate in the middle, a tailpipe
    band(surf, g, 'black', around(surf, REARLAMP, [(22, .420, .640), (36, .420, .640), (50, .420, .640)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .405, .640), (.55, .405, .640), (.745, .420, .640)])), .006)
    band(surf, g, 'tail', flat(-1, [(.56, .575, .602), (.74, .575, .602)]), .012, 1, True)
    band(surf, g, 'chrome', flat(-1, [(-.32, .412, .470), (.32, .412, .470)]), .013)

def far(surf, lod):
    g, n = Geo(), N
    lamp(surf, g, 'head', LAMP, [(10, .782, .846), (34, .780, .870), (47, .790, .886), (69, .838, .904)])
    lamp(surf, g, 'tail', REARLAMP, [(12, .945, 1.040), (32, .922, 1.056), (46, .926, 1.060), (70, .970, 1.054)], .075)
    if lod == 1:
        band(surf, g, 'black', flat(1, [(-.44, .77, .84), (.44, .77, .84)]), .010); band(surf, g, 'black', flat(1, [(-.48, .48, .65), (.48, .48, .65)]), .010)
    def pane(q, out): g.face([g.add(v) for v in q], 'black', out=out)
    a = n.AXLE - n.ARCH_R['front']
    for m in (1, -1): x = m * .940; pane(((x, a, .29), (x, -a, .29), (x, -a, .485), (x, a, .485)), (m, 0, 0))
    y = n.NOSE + .035; pane(((-.62, y, .39), (.62, y, .39), (.62, y, .48), (-.62, y, .48)), (0, 1, 0))
    y = n.TAIL - .03; pane(((-.74, y, .41), (.74, y, .41), (.74, y, .64), (-.74, y, .64)), (0, -1, 0))
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2, .29); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, .27), n, 20); full.extend(details(s, Body(full)))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .01}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 5, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 5, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .240, (.10, .26), (.016, .014))}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(), [''], N)

if __name__ == '__main__': main()
