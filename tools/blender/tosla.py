# B1884: the electric saloon ('Tosla', the made-up "Tõsla Mudel Kolm"), made in Blender from code, in the shape of the best-known
# electric saloon from 2017 on: a smooth closed nose, a short low bonnet, the cabin far forwards under one arc from the
# windscreen over a dark glass roof down to a short boot, slim swept lamps, handles level with the doors, closed broad-bladed wheels,
# red lamps like a bracket round the corners. No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/tosla.py -- \
#       --out public/models/tosla.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 4.69 m long, 1.85 wide, 1.44 high, wheelbase 2.875. Here 4.62, 1.84, 1.44 and 2.84.
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, around, flat, mirrored, shrink, to_object, from_object, remove
from saloon import plain, side, lamp

# ----------------------------------------------------------------------------------------------------------- numbers
WS, RW = .10, (-.66, -1.71)                                 # top of the windscreen; the flat part of the rear window
T = {
    'ZB': [(2.20, .195), (1.95, .160), (1.42, .150), (0, .150), (-1.42, .165), (-2.33, .26)],
    'W': [(2.20, .865), (1.9, .895), (1.42, .916), (1.0, .908), (.4, .900), (-.5, .902), (-1.0, .910), (-1.42, .920), (-1.8, .912), (-2.33, .872)],
    'WS': [(2.20, .770), (1.9, .826), (1.42, .856), (.98, .848), (0, .832), (-.6, .834), (-1.0, .844), (-1.42, .858), (-1.7, .852), (-2.33, .790)],
    'ZS': [(2.20, .620), (2.08, .680), (1.9, .740), (1.42, .834), (1.2, .862), (.98, .882), (.3, .908), (0, .916), (-.6, .934), (-1.0, .948), (-1.42, .964), (-1.7, .968), (-2.0, .964), (-2.33, .946)],
    # the crest of the wing stands over the bonnet; the top of the side glass is one arc
    'XE': [(2.20, .715), (1.9, .775), (1.42, .802), (1.2, .810), (.98, .826), (.10, .668), (-.3, .640), (-.66, .634), (-1.0, .652), (-1.42, .738), (-1.7, .796), (-2.0, .792), (-2.33, .735)],
    'ZE': [(2.20, .672), (2.08, .736), (1.9, .800), (1.42, .888), (1.2, .904), (.98, .912), (.10, 1.288), (-.1, 1.320), (-.35, 1.334), (-.66, 1.318), (-1.0, 1.236), (-1.42, 1.078), (-1.70, 1.004), (-2.0, .990), (-2.33, .972)],
    'XC': [(2.20, .540), (1.9, .625), (1.42, .672), (1.2, .705), (.98, .745), (.10, .612), (-.3, .588), (-.66, .578), (-1.71, .690), (-2.0, .680), (-2.33, .620)],
    'ZC': [(2.20, .698), (2.08, .764), (1.9, .826), (1.42, .908), (1.2, .930), (.98, .940), (.10, 1.360), (-.1, 1.390), (-.35, 1.402), (-.66, 1.384), (-1.71, 1.030), (-2.0, 1.026), (-2.33, 1.012)],
    'ZT': [(2.20, .714), (2.08, .784), (1.9, .848), (1.42, .932), (1.2, .954), (.98, .966), (.10, 1.396), (-.1, 1.426), (-.35, 1.440), (-.66, 1.422), (-1.71, 1.056), (-2.0, 1.052), (-2.33, 1.038)],
}
T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.20, TAIL=-2.33,                                  # with the BULGE of both ends 4.62 m long
    TRACK=.795, AXLE=1.42, TYRE_R=.335, ARCH_R={'front': .372, 'rear': .372},   # public/tyres.js wheelSpots.Tosla
    COWL=.98, WS_TOP=WS, DLO_FRONT=.98, DLO_REAR=-1.40, REAR_GLASS=(WS + .001, RW[1]), T=T,       # glass from the bonnet to the boot
    FLANK=((.034, 0), (.010, .22), (.012, .50), (.006, .74), (.004, .88)),
    PLAN_NOSE=pchip([(0, .74), (.02, .80), (.06, .862), (.13, .918), (.25, .960), (.45, .988), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .865), (.02, .905), (.06, .943), (.14, .973), (.3, .994), (.5, 1)]),
    BULGE={'nose': .090, 'tail': .040},
    NOSE_AT=pchip([(.18, .080), (.27, .020), (.36, 0), (.46, 0), (.56, .020), (.64, .070), (.72, .150)]),
    TAIL_AT=pchip([(.22, .12), (.32, .030), (.42, 0), (.58, 0), (.64, .012), (.72, .034), (.84, .034), (.94, .016), (1.0, 0), (1.4, 0)]),
    LEAN_FROM={'nose': 1.5, 'tail': .45})
DOOR, REAR_END = (.80, -.32), -1.20                         # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.32, 1.46, 1, 42), (.36, -1.66, -1, 48)
HEADLAMP = [(14, .598, .634), (30, .600, .680), (43, .616, .716), (55, .652, .752), (66, .706, .784), (74, .762, .802)]
TAILLAMP = [(21, .748, .892), (34, .736, .902), (48, .736, .906), (62, .770, .906), (76, .826, .900)]
STEP = .25
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *RW]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .280, .032)
    kit.mirrors(g, .858, .72, .950, .058, .058, ((.815, .78, .880), (.925, .75, .890)))
    return g

def front(s, surf, g):
    n = s.n
    # slim lamps that sweep up the wings: dark glass, two lenses, a bright line along the inner foot
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .008)), .006, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(21, .620, .646), (40, .638, .696)]), .012, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(45, .652, .710), (58, .690, .750)]), .012, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(17, .605, .617), (43, .622, .634), (56, .660, .672)]), .013, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(61, .706, .760), (70, .748, .786)]), .010, 1, True)
    # the closed nose: only the edge of the bonnet and a soft crease; low down a flat slot, an upright cut at each corner
    line(surf, g, [(-.60, 3.7, .655), (-.36, 3.7, .672), (0, 3.7, .678), (.36, 3.7, .672), (.60, 3.7, .655)], (0, -1, 0), .009, 'seam', .003, False)
    band(surf, g, 'black', flat(1, mirrored([(0, .380, .502), (.262, .380, .502)])), .006)
    band(surf, g, 'white', flat(1, mirrored([(0, .390, .492), (.250, .390, .492)])), .012)
    band(surf, g, 'black', flat(1, mirrored([(0, .248, .328), (.42, .248, .328), (.52, .262, .312)])), .005)
    band(surf, g, 'hub', flat(1, [(-.43, .284, .294), (.43, .284, .294)]), .009)
    band(surf, g, 'black', around(surf, LAMP, [(35, .300, .330), (45, .292, .440), (56, .330, .470)]), .005, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(44, .325, .362), (52, .345, .380)]), .010, 1, True)
    # the bonnet's gaps, the cowl
    line(surf, g, [(.60, 2.02, 3), (.695, 1.80, 3), (.745, 1.45, 3), (.785, 1.06, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .060), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.71, -.5, -.25, 0, .25, .5, .71)], .004)
    # the glass above: a dark bar where the windscreen ends and one over the rear seats
    for a, b in ((WS + .020, WS - .050), (-.62, -.70)): band(surf, g, 'black', [((x, f(x, a), 0), (x, f(x, b), 0), DOWN) for x in (-.60, -.3, 0, .3, .60)], .004)

def flank(s, surf, g):
    n, (F, B), E = s.n, DOOR, REAR_END; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .006), (F, .55), (F - .02, .36), (F - .09, .262), (B + .05, .262), (B, .33), (B, .62), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, .264), (-.90, .264), (-1.00, .37), (-1.05, .53), (-1.12, .665), (E + .02, .76), (E, .85), (E, belt(E) - .006)]), SIDE)
    line(surf, g, side([(1.03, .228), (-1.03, .231)]), SIDE, .030)
    for y in (B + .13, E + .15): band(surf, g, 'chrome', [((3, y + e, .800 - h), (3, y + e, .800 + h), SIDE) for e, h in ((-.095, .010), (.095, .010))], .004, 1, True)
    # the side glass: a bright line along its foot and over its arc, the pillars; its point ends well before the lamp
    us = [n.DLO_FRONT - .05, .4, 0, -.5, -1.0, -1.39]
    line(surf, g, side([(y, belt(y) + .001) for y in us]), SIDE, .018, 'chrome', .010)
    kit.window_edge(s, g, kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25)), .014, .006, 'black')
    line(surf, g, side([(F - .02, belt(F) + .004), (F - .02, belt(F) + .080)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, belt(B) + .004), (B - .03, 1.13), (B - .03, 1.318)]), SIDE, .085, lift=.004)
    line(surf, g, side([(-1.02, belt(-1.02) + .004), (-1.005, 1.08), (-.985, 1.235)]), SIDE, .035, lift=.004)

def rear(s, surf, g):
    n = s.n
    # brackets round the corners, their middle dark
    edge = [(d + (-1.5 if i == 0 else 1.5 if i == 4 else 0), lo - .010, hi + .010) for i, (d, lo, hi) in enumerate(TAILLAMP)]
    LID = [(.470, .772, .868), (.655, .752, .890)]
    band(surf, g, 'black', around(surf, REARLAMP, edge), .003, 1, True); band(surf, g, 'black', flat(-1, [(.460, .764, .876), (.665, .742, .900)]), .003, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .008, 1, True); band(surf, g, 'tail', flat(-1, LID), .008, 1, True)
    band(surf, g, 'white', flat(-1, [(.490, .796, .830), (.645, .790, .832)]), .013, 1, True)
    band(surf, g, 'amber', around(surf, REARLAMP, [(25, .790, .828), (45, .790, .830)]), .013, 1, True)
    # the lid: gaps, a sharp edge to the boot, a bright bar over the plate's hollow
    line(surf, g, [(.64, -1.78, 3), (.655, -1.98, 3), (.650, -2.27, 3)], DOWN)
    x = .660; line(surf, g, [(x - .01, -3.7, .945), (x, -3.7, .74), (x - .03, -3.7, .660), (.45, -3.7, .636), (0, -3.7, .636)], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, .676, .812), (.285, .676, .812), (.315, .690, .800)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .688, .790), (.255, .688, .790)])), .009)
    band(surf, g, 'chrome', flat(-1, [(-.36, .826, .842), (.36, .826, .842)]), .010)
    kit.slab(g, [[(x, y + .09, z - .004), (x, y - .004, z + h), (x, y - .010, z + h - .014), (x, y + .02, z - .03)] for x, y, z, h in
                 ((x, surf.hit((x, -3.7, .990), BACK)[0].y, surf.hit((x, -2.29, 3), DOWN)[0].z, .016 * (1 - (abs(x) / .66) ** 4) + .002) for x in (-.62, -.40, 0, .40, .62))], 'paint')
    band(surf, g, 'tail', [((x, -1.20, 0), (x, -1.17, 0), DOWN) for x in (-.13, .13)], .006)
    band(surf, g, 'black', [((x, RW[1] - .012, 0), (x, RW[1] + .030, 0), DOWN) for x in (-.66, -.3, 0, .3, .66)], .004)
    # the foot: dark, with fins and no tailpipes, reflectors at its ends
    band(surf, g, 'black', flat(-1, mirrored([(0, .262, .420), (.52, .262, .420), (.70, .300, .372)])), .004)
    for x in (.12, .30): band(surf, g, 'hub', flat(-1, [(x - .007, .268, .350), (x + .007, .268, .350)]), .016, 1, True)
    band(surf, g, 'tail', flat(-1, [(.56, .385, .406), (.72, .392, .410)]), .008, 1, True)

def far(surf, lod):
    g, n = Geo(), N
    lamp(surf, g, 'head', LAMP, [(15, .598, .638), (43, .612, .718), (57, .656, .758), (72, .752, .800)])
    y = n.TAIL - .012
    for m in (1, -1):
        for (a, b, p, q), (c, d, r, t) in (((.47, y, .772, .868), (.79, y, .740, .900)), ((.79, y, .740, .900), (.920, y + .26, .790, .902))):
            g.face([g.add(v) for v in ((a * m, b, p), (c * m, d, r), (c * m, d, t), (a * m, b, q))], 'tail', out=((c - a) * m * (d != b), -1, 0))
    if lod == 1:
        band(surf, g, 'black', flat(1, [(-.50, .250, .328), (.50, .250, .328)]), .010); band(surf, g, 'white', flat(-1, [(-.255, .688, .790), (.255, .688, .790)]), .010)
        band(surf, g, 'black', flat(-1, [(-.62, .27, .41), (.62, .27, .41)]), .010)
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .05, 'tail': .015}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *RW]
    l1 = plain(kit.cut(kit.loft(q, s, 1.2, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .10), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys.remove(n.DLO_REAR); q.DLO_REAR = s.dlo_rear = -1.45
    o = to_object(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 11], tips=(0, .12), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .240, None, (.034, .092), .30)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
