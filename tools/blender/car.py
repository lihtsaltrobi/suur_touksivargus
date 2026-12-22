# B1819: the ordinary car of the streets ('Car'), a compact five-door hatchback made in Blender from code. The
# proportions and lines are those of the best-known car of that class from about 2009-2016: a blunt front with plain
# lamps in two parts, one straight crease from lamp to lamp, a nearly upright tailgate and a broad rear pillar.
# No maker's name, badge or logo anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/car.py -- \
#       --out public/models/car.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# In the file: paint, glass ... the whole body; lod1_*, lod2_* the plainer ones for afar; wheel_* one wheel. The body, the
# projected pieces, the export and the renders are carkit.py's; here are the numbers and what only this car has.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, band, line, around, flat, mirrored, shrink, to_object, from_object, remove

# ----------------------------------------------------------------------------------------------------------- numbers
N = kit.Numbers(
    NOSE=2.10, TAIL=-2.01,                                  # with the BULGE of both ends 4.26 m long
    TRACK=.775, AXLE=1.32, TYRE_R=.325, ARCH_R={'front': .362, 'rear': .362},   # public/tyres.js wheelSpots.Car
    COWL=.92, WS_TOP=.17, DLO_FRONT=.92, DLO_REAR=-1.24,
    # (u, value), the front first; x are half widths
    T={
        'ZB': [(2.10, .21), (1.9, .175), (1.32, .165), (0, .165), (-1.32, .18), (-2.01, .27)],
        'W': [(2.10, .875), (1.75, .892), (1.32, .900), (.9, .893), (.5, .888), (-.5, .888), (-.95, .893), (-1.32, .900), (-1.7, .895), (-2.01, .880)],
        # belt line, ahead of the doors the outer shoulder of the wing
        'WS': [(2.10, .80), (1.75, .832), (1.32, .842), (.92, .835), (0, .826), (-.5, .824), (-1.24, .818), (-2.01, .800)],
        'ZS': [(2.10, .750), (1.97, .788), (1.75, .832), (1.32, .880), (1.05, .905), (.92, .918), (.4, .930), (0, .938), (-.5, .948), (-1.24, .964), (-2.01, .980)],
        # top of the side glass, ahead of it the crest of the wing
        'XE': [(2.10, .755), (1.75, .780), (1.32, .785), (1.05, .795), (.92, .818), (.17, .672), (-.25, .650), (-.6, .645), (-1.24, .636), (-2.01, .622)],
        'ZE': [(2.10, .793), (1.97, .834), (1.75, .878), (1.32, .918), (1.05, .932), (.92, .936), (.17, 1.300), (0, 1.335), (-.25, 1.352), (-.6, 1.354), (-1.24, 1.330), (-2.01, 1.290)],
        # side of the windscreen and of the roof, ahead of them the side of the bonnet
        'XC': [(2.10, .60), (1.75, .64), (1.32, .665), (1.05, .70), (.92, .738), (.17, .618), (-.25, .600), (-.6, .596), (-1.24, .586), (-2.01, .570)],
        'ZC': [(2.10, .824), (1.97, .866), (1.75, .905), (1.32, .940), (1.05, .956), (.92, .960), (.17, 1.370), (0, 1.398), (-.25, 1.412), (-.6, 1.413), (-1.24, 1.392), (-2.01, 1.348)],
        'ZT': [(2.10, .838), (1.97, .882), (1.75, .924), (1.32, .962), (1.05, .980), (.92, .986), (.17, 1.402), (0, 1.432), (-.25, 1.450), (-.6, 1.452), (-1.24, 1.430), (-2.01, 1.382)],
    },
    FLANK=((.026, 0), (.006, .22), (.008, .52), (.018, .785), (0, .828)),   # the straight crease under the door handles
    PLAN_NOSE=pchip([(0, .76), (.02, .82), (.06, .875), (.13, .92), (.25, .957), (.45, .987), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .875), (.02, .92), (.06, .955), (.14, .98), (.3, .996), (.5, 1)]),
    BULGE={'nose': .10, 'tail': .045},
    NOSE_AT=pchip([(.18, .060), (.28, .018), (.40, 0), (.56, 0), (.66, .010), (.74, .030), (.79, .062), (.84, .110)]),
    TAIL_AT=pchip([(.22, .09), (.32, .025), (.42, 0), (.60, 0), (.645, .012), (.68, .040), (.80, .046), (.92, .062), (.985, .080), (1.10, .140), (1.29, .262), (1.38, .325)]),
    LEAN_FROM={'nose': 1.5, 'tail': 1.5})
DOOR = (.74, -.36)                                          # front door (public/acts.js doors.Car)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.30, 1.36, 1, 40), (.35, -1.36, -1, 48)
HEADLAMP = [(8, .655, .738), (16, .650, .748), (26, .650, .762), (36, .655, .778), (46, .668, .796), (56, .692, .812), (64, .725, .818)]
TAILLAMP = [(23, .786, .943), (34, .786, .948), (46, .788, .952), (58, .797, .953), (71, .818, .951)]      # on the wing; the other part is on the tailgate
TAILGATE = [(.41, .800, .930), (.585, .790, .940)]
def side(pts): return [(3, y, z) for y, z in pts]

def details(s, surf):
    g = Geo()
    front(s, surf, g); flank(s, surf, g); rear(surf, g)
    kit.lips(surf, g, N.AXLE, N.TYRE_R, N.ARCH_R, 12); kit.spoiler(s, g, .115, .030, .50); kit.aerial(surf, g, s.tail + .60)
    kit.mirrors(g, .855, .66, .975, .060, .068, ((.81, .72, .915), (.92, .69, .925)))
    return g

def front(s, surf, g):
    # head lamps: a dark edge, a grey housing, two plain lenses side by side and the indicator at the corner
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .008)), .006, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(11, .672, .726), (17, .666, .736), (23.5, .666, .746)]), .012, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(27, .667, .750), (34, .669, .762), (41, .677, .775)]), .012, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(46, .684, .708), (57.5, .710, .734)]), .009, 1, True)
    # the slim grille from lamp to lamp with one bright bar
    band(surf, g, 'black', flat(1, mirrored([(0, .660, .735), (.30, .660, .734), (.40, .660, .730)])), .004)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .690, .701), (.38, .690, .700)])), .008)
    # the bumper in the paint: a wide low intake, a pocket with the fog lamp at each corner, the plate
    band(surf, g, 'black', flat(1, mirrored([(0, .262, .400), (.44, .262, .400), (.52, .275, .380)])), .005)
    band(surf, g, 'hub', flat(1, [(-.46, .326, .338), (.46, .326, .338)]), .009)
    band(surf, g, 'black', around(surf, LAMP, [(34, .285, .395), (40, .275, .400), (53, .285, .390)]), .005, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(39, .312, .365), (45.5, .312, .365)]), .010, 1, True)
    band(surf, g, 'white', flat(1, mirrored([(0, .455, .562), (.255, .455, .562)])), .012)
    # the bonnet's gaps, the dark cowl under the windscreen
    line(surf, g, [(.46, 2.02, 3), (.60, 1.86, 3), (.700, 1.55, 3), (.735, 1.25, 3), (.765, .97, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, N.COWL + .075), 0), (x, f(x, N.COWL), 0), DOWN) for x in (-.70, -.5, -.25, 0, .25, .5, .70)], .004)

def flank(s, surf, g):
    F, B = DOOR
    line(surf, g, side([(F, .905), (F, .55), (F - .02, .36), (.64, .272), (B + .05, .270), (B, .33), (B, .62), (B, .932)]), SIDE)
    line(surf, g, side([(B - .01, .272), (-.79, .272), (-.90, .37), (-.955, .53), (-1.04, .665), (-1.15, .745), (-1.215, .84), (-1.22, .950)]), SIDE)
    line(surf, g, side([(.95, .242), (-.95, .244)]), SIDE, .022)
    # door handles in the paint over a dark hollow
    for y in (B + .14, -1.07):
        band(surf, g, 'black', [((3, y + e, .845 - h), (3, y + e, .845 + h), SIDE) for e, h in ((-.095, .010), (-.075, .021), (.075, .021), (.095, .010))], .004, 1, True)
        band(surf, g, 'paint', [((3, y + e, .840), (3, y + e, .860), SIDE) for e in (-.10, .10)], .020, 1, True)
    # on the glass: the corner behind the mirror, the B pillar, the end of the rear door's window; the dark foot of the glass
    line(surf, g, side([(F - .03, .925), (F - .03, 1.03)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, .935), (B - .03, 1.15), (B - .03, 1.355)]), SIDE, .10, lift=.004)
    us = [N.DLO_FRONT - .06, .4, 0, -.5, -1.0, N.DLO_REAR + .02]
    band(surf, g, 'black', [((3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) - .012), (3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) + .012), SIDE) for u in us], .004, 1, True)
    line(surf, g, side([(-1.56, .70), (-1.57, .69), (-1.70, .69), (-1.71, .70), (-1.71, .81), (-1.70, .82), (-1.57, .82), (-1.56, .81), (-1.56, .71)]), SIDE, .008, both=False)

def rear(surf, g):
    # the lamps in two parts, each with its white light
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .007, 1, True); band(surf, g, 'tail', flat(-1, TAILGATE), .007, 1, True)
    band(surf, g, 'white', flat(-1, [(.44, .828, .852), (.565, .826, .852)]), .011, 1, True)
    # the tailgate's edge and its handle, the wiper
    x = .605
    line(surf, g, [(x - .005, -3.7, .965), (x, -3.7, .88), (x - .005, -3.7, .74), (x - .03, -3.7, .685), (.45, -3.7, .675), (0, -3.7, .675)], BACK)
    band(surf, g, 'black', flat(-1, [(-.09, .775, .797), (.09, .775, .797)]), .004)
    line(surf, g, [(0, -3.7, 1.025), (.17, -3.7, 1.045), (.36, -3.7, 1.09)], BACK, .018, lift=.012, both=False)
    # the bumper: the plate in it, reflectors, the dark foot, the tailpipes
    band(surf, g, 'black', flat(-1, mirrored([(0, .485, .625), (.285, .485, .625), (.31, .500, .610)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .500, .607), (.255, .500, .607)])), .009)
    band(surf, g, 'tail', flat(-1, [(.50, .420, .445), (.70, .420, .443)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .27, .365), (.50, .27, .365), (.62, .29, .340)])), .004)
    for x in (-.52, -.44): band(surf, g, 'chrome', flat(-1, [(x, .292, .335), (x + .06, .292, .335)]), .012)

def lamp(surf, g, mat, axis, cols, lift=.055):
    """A lamp of a plainer body: flat panes just over the corner, not a piece of its surface, in a tenth of the triangles."""
    rows = []
    for lo, hi, d in around(surf, axis, cols):
        off = Vector(d) * -lift; rows.append((Vector(lo) + off, Vector(hi) + off))
    for m in (1, -1):
        for (a, b), (c, e) in zip(rows, rows[1:]):
            g.face([g.add((v.x * m, v.y, v.z)) for v in (a, c, e, b)], mat, out=(m * .5, axis[2], 0))

def far(surf, lod):
    g = Geo()
    lamp(surf, g, 'head', LAMP, [(8, .655, .738), (31, .652, .768), (39, .658, .784), (64, .725, .818)]); lamp(surf, g, 'tail', REARLAMP, [(6, .795, .940), (33, .788, .948), (42, .788, .950), (71, .815, .950)])
    if lod == 1: band(surf, g, 'black', flat(1, [(-.36, .660, .735), (.36, .660, .735)]), .010); band(surf, g, 'black', flat(1, [(-.5, .27, .40), (.5, .27, .40)]), .010)
    kit.floor(g, .80, N.NOSE - .2, N.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def plain(g):
    """A plainer body as made, without the underside (the flat floor stands in)."""
    g.faces = [f for f in g.faces if f[1] != 'black']; return g

def build():
    s = Shape(N)
    full = kit.cut(kit.loft(N, s, .17), N, 24); full.extend(details(s, Body(full)))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    n = kit.Numbers(**{**vars(N), 'BULGE': {'nose': .05, 'tail': .02}})
    l1 = plain(kit.cut(kit.loft(n, s, 1.3, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=[N.COWL, N.WS_TOP, N.DLO_REAR]), N, 6)); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(n, s, 1.6, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=[N.COWL, N.WS_TOP, N.DLO_REAR]), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(N.TYRE_R, .222, None, (.044, .031))}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(), [''], N)

if __name__ == '__main__': main()
