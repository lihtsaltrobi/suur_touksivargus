# B1819: the coupe ('Coupe'), made in Blender from code: a two-door car of three plain boxes as the small sporting
# saloons of the 1980s and early 1990s were: low belt line, tall upright glass on thin pillars, twin round lamps in a dark
# panel across the whole front, dark bumpers standing out from the body, a small dark spoiler on the boot. The dark panel
# has plain level bars. No maker's name, badge, logo or grille mark anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/coupe.py -- \
#       --out public/models/coupe.glb [--renders .debug/r] [--old .debug/old] [--lod 1] [--views side,front]
#
# The tools are carkit.py's; here are the numbers and what only this car has.
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, pchip, straight, band, line, around, flat, mirrored, patch, slab, to_object, from_object, remove
from saloon import lamp, plain, side

# ----------------------------------------------------------------------------------------------------------- numbers
RW = (-1.02, -1.50)                                         # top and foot of the rear window
T = {
    'ZB': [(2.10, .20), (1.9, .170), (1.28, .155), (0, .155), (-1.28, .170), (-2.16, .24)],
    'W': [(2.10, .850), (1.28, .866), (.6, .863), (-.6, .863), (-1.28, .866), (-2.16, .848)],
    'WS': [(2.10, .795), (1.28, .815), (.72, .808), (0, .800), (-1.22, .800), (-1.50, .802), (-2.16, .785)],
    'ZS': [(2.10, .705), (1.9, .745), (1.28, .815), (.72, .868), (0, .885), (-1.22, .898), (-1.50, .900), (-2.16, .885)],
    # the side glass ends ahead of the rear window in a pillar that leans
    'XE': [(2.10, .750), (1.28, .770), (.72, .790), (.04, .650), (-.4, .634), (-.9, .632), (-1.02, .640), (-1.22, .700), (-1.50, .752), (-2.16, .745)],
    'ZE': [(2.10, .735), (1.9, .777), (1.28, .845), (.72, .884), (.04, 1.225), (-.15, 1.252), (-.4, 1.265), (-.9, 1.258), (-1.02, 1.225), (-1.22, 1.060), (-1.50, .925), (-2.16, .910)],
    'XC': [(2.10, .600), (1.28, .655), (.72, .715), (.04, .600), (-.4, .584), (-.9, .578), (-1.02, .572), (-1.50, .632), (-1.8, .634), (-2.16, .618)],
    'ZC': [(2.10, .757), (1.9, .800), (1.28, .866), (.72, .904), (.04, 1.286), (-.15, 1.312), (-.4, 1.322), (-.9, 1.312), (-1.02, 1.296), (-1.50, .955), (-1.8, .945), (-2.16, .925)],
    'ZT': [(2.10, .768), (1.9, .813), (1.28, .882), (.72, .924), (.04, 1.312), (-.15, 1.336), (-.4, 1.346), (-.9, 1.336), (-1.02, 1.320), (-1.50, .975), (-1.8, .965), (-2.16, .942)],
}
N = kit.Numbers(
    NOSE=2.10, TAIL=-2.16,                                  # with the BULGE of both ends 4.31 m long
    TRACK=.755, AXLE=1.28, TYRE_R=.31, ARCH_R={'front': .345, 'rear': .345},   # public/tyres.js wheelSpots.Coupe
    COWL=.72, WS_TOP=.04, DLO_FRONT=.72, DLO_REAR=-1.23, REAR_GLASS=RW,
    T={k: straight(t, *RW) if k in ('XC', 'ZC', 'ZT') else t for k, t in T.items()},
    # the edges of the bumper fall on the rows at .53 and .63; a sharp line under the belt
    FLANK=((.022, 0), (.004, .20), (.002, .53), (.002, .63), (.004, .86)),
    PLAN_NOSE=pchip([(0, .90), (.02, .935), (.06, .965), (.14, .987), (.3, 1)]), PLAN_TAIL=pchip([(0, .925), (.02, .952), (.06, .974), (.14, .990), (.3, 1)]),
    BULGE={'nose': .035, 'tail': .015},
    NOSE_AT=pchip([(.20, .090), (.28, .030), (.33, 0), (.50, 0), (.545, .050), (.70, .055), (.735, .070), (.77, .100)]),
    TAIL_AT=pchip([(.24, .080), (.32, .020), (.40, 0), (.605, 0), (.665, .045), (.84, .050), (.90, .055), (.94, .070), (1.3, .070)]),
    LEAN_FROM={'nose': 1.6, 'tail': .45})
DOOR = (.60, -.66)                                          # the only door on a side (public/acts.js doors)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.40, 1.60, 1, 45), (.40, -1.66, -1, 45)
ROUND = ((.625, .643, .118), (.470, .643, .104))            # the lamps: x, z, across
TAILLAMP = [(.415, .690, .838), (.770, .690, .838)]

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .270, .030)
    kit.mirrors(g, .822, .50, .945, .052, .054, ((.785, .57, .885), (.88, .54, .895)))
    kit.aerial(surf, g, -1.72)
    return g

def front(s, surf, g):
    n = s.n
    # the dark panel, the twin lamps in bright rings, level bars between them
    band(surf, g, 'black', flat(1, mirrored([(0, .570, .716), (.712, .570, .716)])), .004)
    for m in (1, -1):
        for x, z, d in ROUND:
            patch(surf, g, 'chrome', (m * x, 3, z), (1, 0, 0), (0, 0, 1), d + .016, d + .016, (0, -1, 0), .010, 2.0, 10, 2)
            patch(surf, g, 'head', (m * x, 3, z), (1, 0, 0), (0, 0, 1), d, d, (0, -1, 0), .018, 2.0, 10, 2)
    for z in (.592, .620, .648, .676): band(surf, g, 'hub', flat(1, [(-.375, z, z + .012), (.375, z, z + .012)]), .010)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .712, .724), (.712, .712, .724)])), .010)
    # the bumper: dark with a bright line on top, the indicators in its corners, the plate; the dark lip under it
    B = [(12, .345, .500), (34, .345, .500), (56, .345, .500), (74, .345, .500)]
    band(surf, g, 'black', around(surf, LAMP, B), .008, 1, True); band(surf, g, 'black', flat(1, mirrored([(0, .345, .500), (.56, .345, .500)])), .008)
    band(surf, g, 'chrome', around(surf, LAMP, [(d, .482, .494) for d, _, _ in B]), .013, 1, True); band(surf, g, 'chrome', flat(1, mirrored([(0, .482, .494), (.56, .482, .494)])), .013)
    band(surf, g, 'amber', around(surf, LAMP, [(24, .400, .452), (46, .400, .452)]), .013, 1, True)
    band(surf, g, 'white', flat(1, mirrored([(0, .366, .468), (.255, .366, .468)])), .015)
    band(surf, g, 'black', flat(1, mirrored([(0, .225, .315), (.42, .225, .315), (.50, .235, .305)])), .005)
    # the bonnet opens between two straight gaps; the dark cowl
    line(surf, g, [(.690, n.NOSE - .09, 3), (.722, 1.60, 3), (.742, 1.20, 3), (.752, n.COWL + .05, 3)], DOWN)
    line(surf, g, [(.300, n.NOSE - .09, 3), (.340, 1.50, 3), (.380, n.COWL + .16, 3)], DOWN, .012)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .07), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.68, -.45, -.2, 0, .2, .45, .68)], .004)

def flank(s, surf, g):
    n, (F, B), a = s.n, DOOR, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda y: s.c['ZS'](y)
    line(surf, g, side([(F, belt(F) - .005), (F, .50), (F - .02, .33), (F - .10, .262), (B + .05, .262), (B, .32), (B, .60), (B, belt(B))]), SIDE)
    line(surf, g, side([(a - .01, .232), (-a + .01, .234)]), SIDE, .030)
    # the dark strip at the height of the bumpers, broken at the door
    for y0, y1 in ((a - .06, F + .02), (F - .02, B + .02), (B - .02, -a + .06)):
        band(surf, g, 'black', [((3, y, .425), (3, y, .485), SIDE) for y in (y0, y1)], .012, 1, True)
    line(surf, g, side([(n.NOSE - .22, .735), (1.28, .780), (.4, .800), (-.6, .806), (-1.5, .808), (n.TAIL + .16, .800)]), SIDE, .008)
    y = B + .15; band(surf, g, 'black', [((3, y + e, .838 - h), (3, y + e, .838 + h), SIDE) for e, h in ((-.10, .010), (-.085, .019), (.085, .019), (.10, .010))], .012, 1, True)
    # on the glass: the corner behind the mirror, the thin B pillar; the dark foot of the glass
    line(surf, g, side([(F - .03, belt(F) - .005), (F - .03, belt(F) + .08)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .02, belt(B) - .005), (B - .02, 1.10), (B - .02, 1.272)]), SIDE, .060, lift=.004)
    band(surf, g, 'black', [((3, u, belt(u) - .010), (3, u, belt(u) + .010), SIDE) for u in (n.DLO_FRONT - .06, .3, 0, -.5, -.9, n.DLO_REAR + .02)], .004, 1, True)
    y, z = -1.50, .60
    line(surf, g, side([(y, z), (y - .01, z - .01), (y - .13, z - .01), (y - .14, z), (y - .14, z + .11), (y - .13, z + .12), (y - .01, z + .12), (y, z + .11), (y, z + .01)]), SIDE, .008, both=False)

def rear(s, surf, g):
    # square lamps: red, amber at the outside, white at the inside, in a dark edge
    band(surf, g, 'black', flat(-1, [(x + e, lo - .011, hi + .011) for (x, lo, hi), e in zip(TAILLAMP, (-.011, .011))]), .003, 1, True)
    band(surf, g, 'tail', flat(-1, [(.500, .690, .838), (.770, .690, .838)]), .009, 1, True)
    band(surf, g, 'white', flat(-1, [(.415, .690, .762), (.488, .690, .762)]), .009, 1, True)
    band(surf, g, 'amber', flat(-1, [(.415, .774, .838), (.488, .774, .838)]), .009, 1, True)
    # the plate between them, the boot lid's gaps on the top and down the back
    band(surf, g, 'black', flat(-1, mirrored([(0, .690, .838), (.375, .690, .838)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .710, .815), (.255, .710, .815)])), .009)
    line(surf, g, [(.640, -1.56, 3), (.655, -1.75, 3), (.655, -2.10, 3)], DOWN)
    line(surf, g, [(.655, -3.7, .905), (.655, -3.7, .860), (0, -3.7, .860)], BACK)
    band(surf, g, 'black', [((x, RW[1] - .010, 0), (x, RW[1] + .026, 0), DOWN) for x in (-.60, -.3, 0, .3, .60)], .004)
    # the small dark spoiler on the end of the boot lid
    rows = []
    for x in (-.655, -.60, 0, .60, .655):
        z = surf.hit((x * .97, s.tail + .13, 3), (0, 0, -1))[0].z; up = .012 if abs(x) > .62 else .052; y = s.tail + .055
        rows.append([(x, y + .13, z - .004), (x, y - .012, z + up), (x, y - .034, z + up - .010), (x, y + .004, z - .02)])
    slab(g, rows, 'black')
    # the bumper as in front, the dark foot, two tailpipes on the left
    B = [(14, .400, .600), (34, .400, .600), (56, .400, .600), (72, .400, .600)]
    band(surf, g, 'black', around(surf, REARLAMP, B), .008, 1, True); band(surf, g, 'black', flat(-1, mirrored([(0, .400, .600), (.60, .400, .600)])), .008)
    band(surf, g, 'chrome', around(surf, REARLAMP, [(d, .580, .592) for d, _, _ in B]), .013, 1, True); band(surf, g, 'chrome', flat(-1, mirrored([(0, .580, .592), (.60, .580, .592)])), .013)
    band(surf, g, 'tail', flat(-1, [(.50, .470, .505), (.66, .470, .505)]), .014, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .27, .355), (.62, .27, .355)])), .004)
    for x in (-.56, -.47): band(surf, g, 'chrome', flat(-1, [(x - .034, .285, .340), (x + .034, .285, .340)]), .014)

def far(surf, lod):
    g, n = Geo(), N
    def pane(q, mat, out): g.face([g.add(v) for v in q], mat, out=out)
    yf, yr = n.NOSE + .02, n.TAIL - .012
    for m in (1, -1):
        x0, x1 = m * .40, m * .695; pane(((x0, yf - .045, .585), (x1, yf - .075, .585), (x1, yf - .075, .702), (x0, yf - .045, .702)), 'head', (0, 1, 0))
        x0, x1 = m * .43, m * .775; pane(((x0, yr + .03, .69), (x1, yr + .03, .69), (x1, yr + .03, .84), (x0, yr + .03, .84)), 'tail', (0, -1, 0))
    if lod == 1: band(surf, g, 'black', flat(1, [(-.38, .575, .712), (.38, .575, .712)]), .012); pane(((-.64, yr + .05, .930), (.64, yr + .05, .930), (.64, yr + .03, .985), (-.64, yr + .03, .985)), 'black', (0, -1, 0))
    # the bumpers, a pane across and one round each corner
    for y, way, lo, hi in ((yf + .012, 1, .345, .50), (yr - .008, -1, .40, .60)):
        pane(((-.76, y, lo), (.76, y, lo), (.76, y, hi), (-.76, y, hi)), 'black', (0, way, 0))
        for m in (1, -1) if lod == 1 or way < 0 else (): pane(((m * .76, y, lo), (m * .880, y - way * .13, lo), (m * .880, y - way * .13, hi), (m * .76, y, hi)), 'black', (m, way, 0))
    kit.floor(g, .78, n.NOSE - .2, n.TAIL + .2, .19); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Shape(n); ends = list(RW)
    full = kit.cut(kit.loft(n, s, .27, keys=[n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *ends]), n, 20); full.extend(details(s, Body(full)))
    # the plainer ones: flat faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .01, 'tail': .005}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *ends]
    l1 = plain(kit.cut(kit.loft(q, s, 1.4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6)); l1.extend(far(Body(l1), 1))
    keys.remove(n.DLO_REAR); q.DLO_REAR = s.dlo_rear = -1.3        # its side glass runs out to a point under the pillar
    o = to_object(kit.loft(q, s, 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .212, (.30, .16), (.014, .011))}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1819', build(), [''], N)

if __name__ == '__main__': main()
