# B1819: the family car in two bodies, made in Blender from code: the four-door saloon with a boot of its own ('Saloon')
# and its estate ('Wagon'), long level roof, rails and a large tailgate. The proportions and lines are those of the
# best-known cars of that class from about 2010-2018: a long bonnet, a low roof, a wide grille of bright bars between flat
# lamps, a bright line under the side glass. No maker's name, badge or logo anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/saloon.py -- \
#       --out public/models/saloon.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# In the file: Saloon_paint, Wagon_lod1_glass ... and one wheel for the two. Both are the same car ahead of the rear doors
# and differ behind them. The tools are carkit.py's; here are the numbers and what only this car has.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, around, flat, mirrored, shrink, slab, to_object, from_object, remove

# ----------------------------------------------------------------------------------------------------------- numbers
# (u, value), the front first; x are half widths. FRONT is shared, REAR per body.
FRONT = {
    'ZB': [(2.24, .205), (2.0, .170), (1.40, .160), (0, .160)],
    'W': [(2.24, .895), (1.9, .912), (1.40, .920), (1.0, .914), (.5, .908), (-.5, .908)],
    # belt line, ahead of the doors the outer shoulder of the wing
    'WS': [(2.24, .820), (1.9, .850), (1.40, .862), (.84, .852), (0, .842), (-.5, .840)],
    'ZS': [(2.24, .735), (2.10, .772), (1.9, .808), (1.40, .862), (1.0, .892), (.84, .904), (.3, .918), (0, .926), (-.5, .938)],
    # top of the side glass, ahead of it the crest of the wing
    'XE': [(2.24, .775), (1.9, .800), (1.40, .805), (1.0, .812), (.84, .836), (.02, .676), (-.35, .655), (-.7, .650)],
    'ZE': [(2.24, .778), (2.10, .815), (1.9, .850), (1.40, .898), (1.0, .918), (.84, .922), (.02, 1.272), (-.15, 1.302), (-.4, 1.318), (-.7, 1.318)],
    # side of the windscreen and of the roof, ahead of them the side of the bonnet
    'XC': [(2.24, .620), (1.9, .660), (1.40, .685), (1.0, .715), (.84, .752), (.02, .622), (-.35, .604), (-.7, .600)],
    'ZC': [(2.24, .808), (2.10, .846), (1.9, .878), (1.40, .920), (1.0, .940), (.84, .944), (.02, 1.340), (-.15, 1.366), (-.4, 1.380), (-.7, 1.380)],
    'ZT': [(2.24, .822), (2.10, .862), (1.9, .898), (1.40, .944), (1.0, .964), (.84, .970), (.02, 1.372), (-.15, 1.400), (-.4, 1.416), (-.7, 1.418)],
}
RW = (-1.12, -1.74)                                         # top and foot of the saloon's rear window
REAR = {
    'Saloon': {
        'ZB': [(-1.40, .175), (-2.315, .27)],
        'W': [(-1.0, .912), (-1.40, .920), (-1.8, .914), (-2.315, .892)],
        'WS': [(-1.0, .840), (-1.42, .846), (-1.74, .850), (-2.315, .822)],
        'ZS': [(-1.0, .948), (-1.42, .960), (-1.74, .966), (-2.0, .960), (-2.315, .935)],
        # the side glass ends ahead of the rear window, so the pillar between them is broad and leans
        'XE': [(-.95, .646), (-1.12, .660), (-1.42, .748), (-1.74, .790), (-2.0, .795), (-2.315, .775)],
        'ZE': [(-.95, 1.300), (-1.12, 1.240), (-1.42, 1.040), (-1.74, .992), (-2.0, .984), (-2.315, .958)],
        'XC': [(-.95, .594), (-1.12, .584), (-1.74, .672), (-2.0, .675), (-2.315, .655)],
        'ZC': [(-.95, 1.364), (-1.12, 1.340), (-1.74, 1.022), (-2.0, 1.012), (-2.315, .986)],
        'ZT': [(-.95, 1.404), (-1.12, 1.380), (-1.74, 1.046), (-2.0, 1.034), (-2.315, 1.006)],
    },
    'Wagon': {
        'ZB': [(-1.40, .175), (-2.385, .27)],
        'W': [(-1.0, .912), (-1.40, .920), (-1.8, .914), (-2.385, .892)],
        'WS': [(-1.0, .840), (-1.6, .838), (-2.385, .808)],
        'ZS': [(-1.0, .948), (-1.6, .964), (-2.385, .984)],
        'XE': [(-1.2, .647), (-1.8, .641), (-2.385, .624)],
        'ZE': [(-1.2, 1.316), (-1.8, 1.304), (-2.385, 1.280)],
        'XC': [(-1.2, .597), (-1.8, .591), (-2.385, .574)],
        'ZC': [(-1.2, 1.378), (-1.8, 1.368), (-2.385, 1.344)],
        'ZT': [(-1.2, 1.417), (-1.8, 1.408), (-2.385, 1.382)],
    },
}
TAIL_AT = {
    'Saloon': pchip([(.22, .09), (.32, .025), (.42, 0), (.60, 0), (.645, .014), (.68, .045), (.80, .050), (.90, .040), (1.0, .030), (1.4, .030)]),
    'Wagon': pchip([(.22, .09), (.32, .025), (.42, 0), (.60, 0), (.645, .012), (.68, .040), (.80, .046), (.92, .062), (.99, .082), (1.10, .140), (1.28, .262), (1.38, .330)]),
}
def numbers(body):
    saloon = body == 'Saloon'; T = {k: front + REAR[body][k] for k, front in FRONT.items()}
    if saloon: T = {k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()}
    return kit.Numbers(
        NOSE=2.24, TAIL=-2.315 if saloon else -2.385,       # with the BULGE of both ends 4.70 m and 4.77 m long
        TRACK=.80, AXLE=1.40, TYRE_R=.33, ARCH_R={'front': .370, 'rear': .370},   # public/tyres.js wheelSpots
        COWL=.84, WS_TOP=.02, DLO_FRONT=.84, DLO_REAR=-1.42 if saloon else -2.06, REAR_GLASS=RW if saloon else None, T=T,
        FLANK=((.026, 0), (.004, .24), (.010, .50), (.020, .765), (0, .815)),     # the straight crease through the door handles
        PLAN_NOSE=pchip([(0, .76), (.02, .82), (.06, .875), (.13, .92), (.25, .957), (.45, .987), (.7, 1)]),
        PLAN_TAIL=pchip([(0, .875), (.02, .92), (.06, .955), (.14, .98), (.3, .996), (.5, 1)]),
        BULGE={'nose': .10, 'tail': .045},
        NOSE_AT=pchip([(.18, .060), (.28, .018), (.40, 0), (.56, 0), (.66, .008), (.74, .026), (.79, .058), (.83, .105)]),
        TAIL_AT=TAIL_AT[body], LEAN_FROM={'nose': 1.5, 'tail': .45 if saloon else 1.3})
DOOR, REAR_END = (.66, -.44), -1.30                         # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP = (.32, 1.50, 1, 40); REARLAMP = {'Saloon': (.37, -1.66, -1, 48), 'Wagon': (.37, -1.73, -1, 48)}
HEADLAMP = [(6, .668, .748), (16, .662, .757), (27, .662, .770), (38, .668, .786), (49, .684, .802), (60, .716, .812), (67, .748, .812)]
TAILLAMP = {'Saloon': [(24, .742, .880), (36, .740, .886), (48, .742, .890), (60, .756, .890), (73, .790, .884)],
            'Wagon': [(24, .770, .930), (36, .768, .936), (48, .770, .940), (60, .784, .940), (73, .818, .932)]}
ON_LID = {'Saloon': [(.36, .760, .862), (.605, .748, .872)], 'Wagon': [(.40, .785, .915), (.605, .776, .924)]}
def side(pts): return [(3, y, z) for y, z in pts]
def raised(cols, e): return [(x, lo + e, hi - e) for x, lo, hi in cols]

def details(s, surf, body):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g, body); rear(s, surf, g, body)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12)
    kit.mirrors(g, .875, .58, .965, .060, .064, ((.83, .64, .905), (.94, .61, .915)))
    if body == 'Wagon': kit.spoiler(s, g, .10, .026, .49); rails(surf, g)
    kit.aerial(surf, g, -.98 if body == 'Saloon' else s.tail + .60)
    return g

def front(s, surf, g):
    n = s.n
    # head lamps: a dark edge, a grey housing, a long lens and a short one, the indicator along the foot
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .008)), .006, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(8.5, .690, .738), (17, .686, .746), (25, .686, .756)]), .012, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(28.5, .688, .760), (38, .692, .774), (47, .706, .788)]), .012, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(51, .714, .742), (60, .738, .766)]), .009, 1, True)
    # the wide grille between them: a bright frame at the top and the foot, two bars
    band(surf, g, 'black', flat(1, mirrored([(0, .606, .762), (.30, .608, .760), (.420, .645, .752)])), .004)
    for z, x in ((.749, .400), (.706, .408), (.663, .395), (.614, .310)): band(surf, g, 'chrome', flat(1, [(-x, z, z + .011), (x, z, z + .011)]), .009)
    # the bumper in the paint: the plate, a full-width intake under it, a slim fog lamp in each corner
    band(surf, g, 'white', flat(1, mirrored([(0, .470, .578), (.255, .470, .578)])), .012)
    band(surf, g, 'black', flat(1, mirrored([(0, .270, .420), (.46, .270, .420), (.56, .285, .395)])), .005)
    for z in (.318, .366): band(surf, g, 'hub', flat(1, [(-.48, z, z + .011), (.48, z, z + .011)]), .009)
    band(surf, g, 'black', around(surf, LAMP, [(34, .300, .405), (42, .295, .410), (54, .315, .390)]), .005, 1, True)
    band(surf, g, 'chrome', around(surf, LAMP, [(35, .402, .413), (43, .407, .418), (54, .388, .398)]), .009, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(39, .330, .372), (48, .332, .370)]), .010, 1, True)
    # the bonnet's gaps, two creases along it, the dark cowl under the windscreen
    line(surf, g, [(.50, 2.17, 3), (.63, 2.00, 3), (.722, 1.62, 3), (.752, 1.25, 3), (.782, .90, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .075), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.71, -.5, -.25, 0, .25, .5, .71)], .004)

def flank(s, surf, g, body):
    n, (F, B), E = s.n, DOOR, REAR_END
    line(surf, g, side([(F, .890), (F, .55), (F - .02, .36), (.57, .272), (B + .05, .270), (B, .33), (B, .62), (B, .922)]), SIDE)
    line(surf, g, side([(B - .01, .272), (-.87, .272), (-.98, .37), (-1.035, .53), (-1.115, .665), (-1.22, .745), (E, .84), (E - .01, .940)]), SIDE)
    line(surf, g, side([(1.02, .240), (-1.02, .242)]), SIDE, .024)
    # door handles in the paint over a dark hollow
    for y in (B + .14, E + .16):
        band(surf, g, 'black', [((3, y + e, .828 - h), (3, y + e, .828 + h), SIDE) for e, h in ((-.095, .010), (-.075, .021), (.075, .021), (.095, .010))], .004, 1, True)
        band(surf, g, 'chrome', [((3, y + e, .826), (3, y + e, .840), SIDE) for e in (-.10, .10)], .020, 1, True)
    # on the glass: the corner behind the mirror, the B pillar, the end of the rear door's window
    line(surf, g, side([(F - .03, .912), (F - .03, 1.00)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, .925), (B - .03, 1.13), (B - .03, 1.322)]), SIDE, .10, lift=.004)
    if body == 'Saloon': line(surf, g, side([(-1.215, .95), (-1.195, 1.05), (-1.165, 1.20)]), SIDE, .035, lift=.004)
    else: line(surf, g, side([(-1.26, .95), (-1.24, 1.14), (-1.21, 1.316)]), SIDE, .08, lift=.004)
    # the bright line along the foot of the side glass
    us = [n.DLO_FRONT - .06, .4, 0, -.5, -1.0, n.DLO_REAR + .02] if body == 'Saloon' else [n.DLO_FRONT - .06, .4, 0, -.5, -1.0, -1.55, n.DLO_REAR + .02]
    band(surf, g, 'chrome', [((3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) - .010), (3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) + .010), SIDE) for u in us], .005, 1, True)
    line(surf, g, side([(-1.70, .70), (-1.71, .69), (-1.84, .69), (-1.85, .70), (-1.85, .81), (-1.84, .82), (-1.71, .82), (-1.70, .81), (-1.70, .71)]), SIDE, .008, both=False)

def rear(s, surf, g, body):
    saloon = body == 'Saloon'; lid = ON_LID[body]
    # the lamps in two parts, the one on the wing and the one on the lid, each with its white light
    # and a dark edge, or they would be lost on a red car
    edge = [(d + (-1.5 if i == 0 else 1.5 if i == 4 else 0), lo - .009, hi + .009) for i, (d, lo, hi) in enumerate(TAILLAMP[body])]
    band(surf, g, 'black', around(surf, REARLAMP[body], edge), .003, 1, True); band(surf, g, 'black', flat(-1, [(x + e, lo - .009, hi + .009) for (x, lo, hi), e in zip(lid, (-.009, .006))]), .003, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP[body], TAILLAMP[body]), .007, 1, True); band(surf, g, 'tail', flat(-1, lid), .007, 1, True)
    z = (lid[0][1] + lid[0][2]) / 2; band(surf, g, 'white', flat(-1, [(.39, z - .012, z + .012), (.57, z - .013, z + .013)]), .011, 1, True)
    # the plate in the lid between them, under a bright bar
    p = .715 if saloon else .735
    band(surf, g, 'black', flat(-1, mirrored([(0, p - .012, p + .125), (.285, p - .012, p + .125), (.31, p, p + .115)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, p, p + .107), (.255, p, p + .107)])), .009)
    band(surf, g, 'chrome', flat(-1, [(-.33, p + .130, p + .148), (.33, p + .130, p + .148)]), .009)
    x = .615
    if saloon:
        # the boot lid's gaps, on the top and down the back; the high brake lamp behind the top of the window
        line(surf, g, [(.60, -1.80, 3), (.625, -1.95, 3), (.625, -2.24, 3)], DOWN)
        line(surf, g, [(x, -3.7, .925), (x + .003, -3.7, .74), (x - .03, -3.7, .690), (.45, -3.7, .682), (0, -3.7, .682)], BACK)
        band(surf, g, 'tail', [((x, -1.185, 0), (x, -1.150, 0), DOWN) for x in (-.13, .13)], .006)
        band(surf, g, 'black', [((x, RW[1] - .010, 0), (x, RW[1] + .030, 0), DOWN) for x in (-.64, -.3, 0, .3, .64)], .004)
    else:
        line(surf, g, [(x - .005, -3.7, .970), (x, -3.7, .88), (x - .005, -3.7, .74), (x - .03, -3.7, .690), (.45, -3.7, .680), (0, -3.7, .680)], BACK)
        line(surf, g, [(0, -3.7, 1.030), (.17, -3.7, 1.050), (.36, -3.7, 1.095)], BACK, .018, lift=.012, both=False)
    # the bumper: reflectors, a bright line, the dark foot, a tailpipe on each side
    band(surf, g, 'tail', flat(-1, [(.52, .425, .450), (.72, .425, .448)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .27, .375), (.52, .27, .375), (.66, .29, .350)])), .004)
    band(surf, g, 'chrome', flat(-1, [(.44, .288, .338), (.57, .290, .336)]), .012, 1, True)

def rails(surf, g):
    for m in (1, -1):
        rows = []
        for y, h in ((-.10, .0), (-.18, .036), (-.6, .046), (-1.1, .047), (-1.6, .045), (-1.92, .036), (-2.0, .0)):
            x = m * .562; z = surf.hit((x, y, 3), (0, 0, -1))[0].z + h
            rows.append([(x - .017, y, z - .006), (x + .017, y, z - .006), (x + .013, y, z + .018), (x - .013, y, z + .018)])
        slab(g, rows, 'chrome')

def lamp(surf, g, mat, axis, cols, lift=.055):
    """A lamp of a plainer body: flat panes just over the corner, not a piece of its surface (as in car.py)."""
    rows = []
    for lo, hi, d in around(surf, axis, cols):
        off = Vector(d) * -lift; rows.append((Vector(lo) + off, Vector(hi) + off))
    for m in (1, -1):
        for (a, b), (c, e) in zip(rows, rows[1:]):
            g.face([g.add((v.x * m, v.y, v.z)) for v in (a, c, e, b)], mat, out=(m * .5, axis[2], 0))

def far(surf, lod, body, n):
    g = Geo(); t = TAILLAMP[body]; lo, hi = t[1][1], t[1][2]
    lamp(surf, g, 'head', LAMP, [(6, .670, .748), (30, .664, .772), (42, .672, .790), (66, .740, .812)])
    lamp(surf, g, 'tail', REARLAMP[body], [(4, lo + .012, hi - .012), (33, lo, hi), (44, lo, hi), (72, lo + .045, hi)])
    if lod == 1:
        band(surf, g, 'black', flat(1, [(-.40, .640, .755), (.40, .640, .755)]), .010); band(surf, g, 'black', flat(1, [(-.53, .28, .41), (.53, .28, .41)]), .010)
        band(surf, g, 'chrome', flat(1, [(-.38, .690, .708), (.38, .690, .708)]), .016)
    kit.floor(g, .82, n.NOSE - .2, n.TAIL + .2); return g

# ------------------------------------------------------------------------------------------------------------- build
def plain(g):
    """A plainer body as made, without the underside (the flat floor stands in)."""
    g.faces = [f for f in g.faces if f[1] != 'black']; return g

def build(body):
    n = numbers(body); s = Shape(n); ends = list(RW) if body == 'Saloon' else []
    full = kit.cut(kit.loft(n, s, .20, keys=[n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *ends]), n, 24); full.extend(details(s, Body(full), body))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    p = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .05, 'tail': .02}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *ends]
    l1 = plain(kit.cut(kit.loft(p, s, 1.4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1, body, n))
    if ends: keys.remove(n.DLO_REAR); p.DLO_REAR = s.dlo_rear = -1.5       # its side glass runs out to a point under the pillar
    o = to_object(kit.loft(p, s, 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2, body, n))
    return {'': full, 'lod1_': l1, 'lod2_': l2}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    n = numbers('Saloon'); groups = {'wheel_': kit.wheel(n.TYRE_R, .228, (.13, .24), (.020, .015))}
    for body in REAR: groups.update({body + '_' + k: g for k, g in build(body).items()})
    kit.run(o, 'B1819', groups, list(REAR), n)

if __name__ == '__main__': main()
