# B1884: the pickup ('Hiiluks'), made in Blender from code, in the shape of the best-known double-cab pickup from 2015 on:
# high and square, a long level bonnet over a broad eight-cornered opening, four doors, an open bed with a tailgate, big tyres
# under dark flared arches, steps along the sills, a roll bar of our own shape behind the cab, upright lamps at the bed's corners.
# No maker's name, badge or lettering.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/hiiluks.py -- \
#       --out public/models/hiiluks.glb [--renders .debug/r] [--lod 1] [--views side,front]
#
# The real one: 5.33 m long, 1.855 wide, 1.815 high, wheelbase 3.085. Here 4.98 (two stand nose to nose in places of 5 m),
# 1.88, 1.81 and 2.96. The body is one closed loft like the others; the bed is cut out of it with a box, as the arches are.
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
WS, RW = .36, (-.74, -.83)                                  # top of the windscreen; the upright back wall of the cab
RAIL = 1.170                                                # the top of the bed's sides
T = {
    'ZB': [(2.42, .44), (2.15, .40), (1.48, .39), (0, .39), (-1.48, .40), (-2.47, .46)],
    'W': [(2.42, .905), (2.1, .920), (1.48, .926), (1.1, .914), (.5, .908), (-.7, .908), (-1.1, .912), (-1.48, .918), (-2.0, .912), (-2.47, .902)],
    'WS': [(2.42, .835), (2.1, .858), (1.48, .866), (1.1, .858), (0, .850), (-.7, .850), (-.9, .866), (-1.48, .870), (-2.47, .858)],
    'ZS': [(2.42, 1.000), (2.2, 1.028), (1.48, 1.066), (1.1, 1.082), (.5, 1.096), (0, 1.104), (-.7, 1.116), (-.9, 1.120), (-2.47, 1.120)],
    'XE': [(2.42, .790), (2.1, .816), (1.48, .826), (1.1, .834), (WS, .716), (0, .700), (-.74, .692), (-.83, .842), (-1.48, .846), (-2.47, .834)],
    'ZE': [(2.42, 1.040), (2.2, 1.074), (1.48, 1.112), (1.1, 1.122), (WS, 1.612), (.15, 1.656), (-.10, 1.676), (-.74, 1.662), (-.83, 1.160), (-1.48, 1.160), (-2.47, 1.160)],
    'XC': [(2.42, .640), (2.1, .690), (1.48, .712), (1.1, .770), (WS, .664), (0, .646), (-.74, .636), (-.83, .800), (-1.48, .806), (-2.47, .796)],
    'ZC': [(2.42, 1.066), (2.2, 1.104), (1.48, 1.140), (1.1, 1.152), (WS, 1.694), (.15, 1.738), (-.10, 1.758), (-.74, 1.742), (-.83, RAIL), (-1.48, RAIL), (-2.47, RAIL)],
    'ZT': [(2.42, 1.080), (2.2, 1.120), (1.48, 1.160), (1.1, 1.174), (WS, 1.726), (.15, 1.772), (-.10, 1.792), (-.74, 1.776), (-.83, RAIL + .002), (-1.48, RAIL + .002), (-2.47, RAIL + .002)],
}
T = {k: straight(t, *RW) if k in ('XE', 'ZE', 'XC', 'ZC', 'ZT') else t for k, t in T.items()}
N = kit.Numbers(
    NOSE=2.42, TAIL=-2.47,                                  # with the BULGE of both ends 4.98 m long
    TRACK=.815, AXLE=1.48, TYRE_R=.395, ARCH_R={'front': .446, 'rear': .446},   # public/tyres.js wheelSpots.Hiiluks
    COWL=1.10, WS_TOP=WS, DLO_FRONT=1.10, DLO_REAR=-.70, REAR_GLASS=RW, T=T,
    FLANK=((.030, 0), (.010, .20), (.016, .46), (.012, .66), (0, .86)),
    PLAN_NOSE=pchip([(0, .86), (.02, .895), (.06, .925), (.13, .950), (.25, .975), (.45, .993), (.7, 1)]),
    PLAN_TAIL=pchip([(0, .955), (.02, .975), (.06, .990), (.14, 1), (.3, 1), (.5, 1)]),
    BULGE={'nose': .055, 'tail': .010},
    NOSE_AT=pchip([(.40, .085), (.52, .018), (.62, 0), (.92, 0), (1.00, .012), (1.05, .040), (1.10, .085)]),
    TAIL_AT=pchip([(.44, .05), (.54, .012), (.62, 0), (1.10, 0), (1.18, .006), (1.8, .006)]),
    LEAN_FROM={'nose': 1.80, 'tail': .30})
class Upright(Shape):
    def bow(self, u): return super().bow(u) if u > 0 else .012   # the cab's back wall is flat
BED = dict(x=.735, front=-.885, rear=-2.400, floor=.870)    # public/car-bodies.js shapes.Hiiluks: one can stand in it
DOOR, REAR_END, SILL = (1.00, -.02), -.735, .47             # front door (public/acts.js doors), the rear door's end

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.40, 1.74, 1, 40), (.40, -1.90, -1, 46)
HEADLAMP = [(6, .880, .980), (24, .876, .996), (42, .884, 1.016), (57, .910, 1.030), (68, .960, 1.038)]
STEP = .28
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_REAR, n.AXLE, -n.AXLE, *RW, BED['front'], BED['rear']]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), (0, .02, .06, .13, .25))

def bed(g):
    """The bed cut out of the closed body: an open box with the dark of its lining."""
    o = to_object(g, 'l', closed=True); c = Geo(); b = BED
    lo, hi = ([(-x, b['rear'], z), (x, b['rear'], z), (x, b['front'], z), (-x, b['front'], z)] for x, z in ((b['x'] - .03, b['floor']), (b['x'], 1.6)))
    kit.slab(c, [lo, hi], 'well'); cutter = to_object(c, 'cutter', ['well'], closed=True)
    if 'well' not in [s.material.name for s in o.material_slots]: o.data.materials.append(kit.material('well'))
    m = o.modifiers.new('bed', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = cutter
    try: m.material_mode = 'TRANSFER'
    except Exception: pass
    r = from_object(o); remove(cutter); remove(o); return r

def details(s, surf):
    g, n = Geo(), s.n
    front(s, surf, g); flank(s, surf, g); rear(s, surf, g); load(surf, g); steps(g)
    kit.mirrors(g, .875, .92, 1.180, .070, .098, ((.825, 1.00, 1.100), (.940, .97, 1.110)))
    kit.aerial(surf, g, -.55)
    return g

def front(s, surf, g):
    n = s.n
    # lamps: a dark shell, two lenses, the day lamp under them like a tick, the indicator outside
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .004, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .010)), .008, 1, True)
    for a, b in ((14, 27), (31, 45)): band(surf, g, 'head', around(surf, LAMP, [(a, .912, .980), (b, .916, .992)]), .015, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(9, .885, .898), (42, .892, .905), (58, .922, .940)]), .016, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(49, .935, 1.008), (61, .955, 1.022)]), .014, 1, True)
    # the broad opening with cut corners in a bright frame that is thick above; two heavy bars; the plate low
    O = [(0, .640, .990), (.350, .640, .990), (.470, .700, .985), (.525, .800, .975)]
    band(surf, g, 'chrome', flat(1, mirrored(O)), .014)
    band(surf, g, 'black', flat(1, mirrored([(0, .664, .938), (.340, .664, .938), (.446, .718, .934), (.494, .806, .928)])), .021)
    for z in (.742, .812, .882):
        x = .455 if z > .78 else .420
        band(surf, g, 'hub', flat(1, [(-x, z - .014, z + .014), (x, z - .014, z + .014)]), .028)
    # the bumper: painted, dark corners with fog lamps, the plate, a bright guard under it
    band(surf, g, 'black', around(surf, LAMP, [(16, .600, .690), (30, .580, .800), (46, .585, .810), (58, .620, .770)]), .008, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(28, .650, .715), (42, .650, .715)]), .015, 1, True)
    band(surf, g, 'black', flat(1, mirrored([(0, .455, .625), (.42, .455, .625), (.60, .470, .580)])), .008)
    band(surf, g, 'white', flat(1, mirrored([(0, .530, .630), (.255, .530, .630)])), .030)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .455, .512), (.32, .455, .512), (.40, .460, .485)])), .018)
    band(surf, g, 'black', around(surf, LAMP, [(20, .455, .530), (44, .455, .530), (64, .460, .520)]), .008, 1, True)
    # the bonnet: gaps, a broad raised middle; the cowl
    line(surf, g, [(.60, 2.34, 3), (.715, 2.16, 3), (.768, 1.80, 3), (.782, 1.48, 3), (.800, 1.16, 3)], DOWN)
    line(surf, g, [(.40, 2.28, 3), (.47, 1.80, 3), (.53, 1.24, 3)], DOWN, .016, 'seam', .002)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x, f(x, n.COWL + .085), 0), (x, f(x, n.COWL), 0), DOWN) for x in (-.74, -.5, -.25, 0, .25, .5, .74)], .004)

def flank(s, surf, g):
    n, (F, B), E, a = s.n, DOOR, REAR_END, s.n.AXLE - s.n.ARCH_R['front']; belt = lambda u: s.c['ZS'](u)
    line(surf, g, side([(F, belt(F) - .006), (F, .72), (F - .02, .54), (F - .06, SILL), (B + .05, SILL), (B, SILL + .06), (B, .80), (B, belt(B) - .006)]), SIDE)
    line(surf, g, side([(B - .01, SILL), (REAR_END + .10, SILL), (REAR_END + .02, SILL + .08), (E, .80), (E, belt(E) - .006)]), SIDE)
    line(surf, g, side([(-.800, .43), (-.800, 1.155)]), SIDE, .022)          # the gap between the cab and the bed
    line(surf, g, side([(F - .06, .905), (B, .925), (E - .01, .935)]), SIDE, .010, 'seam', .002)
    # broad dark arches
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'black', .475, .078)
    for y in (B + .15, E + .16):
        band(surf, g, 'chrome', [((3, y + e, .985 - h), (3, y + e, .985 + h), SIDE) for e, h in ((-.105, .012), (-.08, .021), (.08, .021), (.105, .012))], .020, 1, True)
    # the side glass: its dark edge, the corner behind the mirror, the pillars
    kit.window_edge(s, g, stops(n), .016, .006)
    line(surf, g, side([(F - .06, belt(F)), (F - .06, belt(F) + .115)]), SIDE, .05, lift=.004)
    line(surf, g, side([(B - .03, belt(B)), (B - .03, 1.4), (B - .03, 1.665)]), SIDE, .09, lift=.004)
    line(surf, g, side([(-1.70, 1.00), (-1.71, .985), (-1.86, .985), (-1.87, 1.00), (-1.87, 1.075), (-1.86, 1.09), (-1.71, 1.09), (-1.70, 1.075), (-1.70, 1.01)]), SIDE, .008, both=False)

def rear(s, surf, g):
    # upright lamps on the corners of the bed: red, a white and an amber field in the middle
    U = [(24, .770, 1.115), (46, .765, 1.120), (68, .770, 1.120), (82, .790, 1.110)]; F = [(.735, .770, 1.115), (.842, .770, 1.115)]
    band(surf, g, 'black', flat(-1, [(.722, .758, 1.127), (.850, .758, 1.127)]), .004, 1, True)
    band(surf, g, 'tail', flat(-1, F), .012, 1, True)
    band(surf, g, 'amber', flat(-1, [(.748, .925, .990), (.832, .925, .990)]), .018, 1, True); band(surf, g, 'white', flat(-1, [(.748, .850, .912), (.832, .850, .912)]), .018, 1, True)
    band(surf, g, 'black', [((3, y, .758), (3, y, 1.127), SIDE) for y in (-2.330, -2.445)], .004, 1, True); band(surf, g, 'tail', [((3, y, .770), (3, y, 1.115), SIDE) for y in (-2.342, -2.440)], .012, 1, True)
    # the tailgate: its gaps, the handle in a dark hollow, a pressed field
    line(surf, g, [(.695, -3.7, 1.165), (.695, -3.7, .700), (0, -3.7, .700)], BACK, .014)
    band(surf, g, 'black', flat(-1, [(-.155, 1.010, 1.090), (.155, 1.010, 1.090)]), .005); band(surf, g, 'chrome', flat(-1, [(-.115, 1.035, 1.068), (.115, 1.035, 1.068)]), .016)
    line(surf, g, [(0, -3.7, .965), (.52, -3.7, .965), (.56, -3.7, .945), (.56, -3.7, .790), (.52, -3.7, .770), (0, -3.7, .770)], BACK, .012, 'seam', .003)
    # the stepped dark bumper with the plate, reflectors
    y = surf.hit((0, -3.7, .60), BACK)[0].y
    for m in (1, -1): kit.slab(g, [[(m * x, y + .06, .48), (m * x, y - d, .50), (m * x, y - d, .655), (m * x, y + .06, .675)] for x, d in ((.28, .030), (.80, .030), (.895, -.030))], 'black')
    kit.slab(g, [[(x, y + .06, .48), (x, y - .012, .49), (x, y - .012, .640), (x, y + .06, .650)] for x in (-.28, .28)], 'black')
    band(surf, g, 'white', flat(-1, [(-.255, .520, .622), (.255, .520, .622)]), .034)
    for m in (1, -1): g.face([g.add(v) for v in ((m * .60, y - .034, .560), (m * .76, y - .034, .560), (m * .76, y - .034, .592), (m * .60, y - .034, .592))], 'tail', out=(0, -1, 0))
    # the cab's back wall: painted corners and a dark edge round its window, the high brake lamp
    yy = lambda z: surf.hit((0, -1.2, z), BACK)[0].y
    for z0, z1 in ((1.175, 1.225), (1.640, 1.690)): g.face([g.add((x, yy(z) - .008, z)) for x, z in ((-.62, z0), (.62, z0), (.60, z1), (-.60, z1))], 'black', out=(0, -1, 0))
    for m in (1, -1):
        g.face([g.add((m * x, yy(z) - .010, z)) for x, z in ((.60, 1.180), (.79, 1.180), (.632, 1.735), (.57, 1.735))], 'paint', out=(0, -1, 0))
        g.face([g.add((m * x, yy(z) - .012, z)) for x, z in ((.585, 1.180), (.605, 1.180), (.575, 1.690), (.555, 1.690))], 'black', out=(0, -1, 0))
    g.face([g.add((x, yy(1.705) - .012, z)) for x, z in ((-.12, 1.698), (.12, 1.698), (.12, 1.716), (-.12, 1.716))], 'tail', out=(0, -1, .2))

def load(surf, g):
    """The roll bar: two broad blades that lean forwards from the rails, a bar across, a brace down to the rail; dark caps on the rails."""
    b = BED; z = RAIL
    for m in (1, -1):
        x = m * .770
        kit.slab(g, [[(x - .030, y, h), (x + .030, y, h), (x + .030, y - w, h), (x - .030, y - w, h)] for y, w, h in ((-1.02, .32, z), (-.965, .18, z + .24), (-.920, .10, z + .50))], 'black')
        kit.slab(g, [[(x - .022, y, h - .03), (x + .022, y, h - .03), (x + .022, y, h + .03), (x - .022, y, h + .03)] for y, h in ((-1.06, z + .27), (-1.70, z + .035))], 'black')
        kit.slab(g, [[(m * .728, y, z - .004), (m * .845, y, z - .004), (m * .838, y, z + .016), (m * .735, y, z + .016)] for y in (b['front'] + .02, -2.44)], 'black')
    kit.slab(g, [[(x, -.915, z + .435), (x, -1.025, z + .435), (x, -1.020, z + .505), (x, -.920, z + .505)] for x in (-.80, .80)], 'black')
    for y in (-1.20, -1.55, -1.90, -2.22): kit.slab(g, [[(x, y + .05, b['floor'] - .002), (x, y - .05, b['floor'] - .002), (x, y - .04, b['floor'] + .012), (x, y + .04, b['floor'] + .012)] for x in (-.64, .64)], 'hub')

def steps(g):
    a = N.AXLE - N.ARCH_R['front'] - .09
    for m in (1, -1): kit.slab(g, [[(m * (.80 + e), y, .335), (m * (.945 - i), y, .345), (m * (.945 - i), y, .385), (m * (.80 + e), y, .405)] for y, e, i in ((a, 0, .06), (a - .12, 0, 0), (-a + .12, 0, 0), (-a, 0, .06))], 'black')

def far(surf, lod):
    g, n = Geo(), N; pane = lambda q, mat, out: g.face([g.add(v) for v in q], mat, out=out)
    lamp(surf, g, 'head', LAMP, [(8, .882, .980), (42, .886, 1.012), (66, .952, 1.036)])
    band(surf, g, 'black', flat(1, mirrored([(0, .650, .975), (.35, .650, .975), (.50, .760, .965)] if lod == 1 else [(0, .67, .96), (.47, .67, .96)])), .014)
    y = n.TAIL - .016
    pane([(-.88, y, .48), (.88, y, .48), (.88, y, .66), (-.88, y, .66)], 'black', (0, -1, 0))
    y = n.NOSE + .012; pane([(-.72, y, .455), (.72, y, .455), (.72, y, .56), (-.72, y, .56)], 'black', (0, 1, 0))
    for m in (1, -1):
        y = n.TAIL - .014; pane([(m * x, y, z) for x, z in ((.725, .77), (.862, .77), (.862, 1.12), (.725, 1.12))], 'tail', (0, -1, 0))
        if lod == 1: pane([(m * (.921 - (z > 1) * .035), yy, z) for yy, z in ((y, .77), (y + .14, .77), (y + .14, 1.12), (y, 1.12))], 'tail', (m, 0, 0))
        a = n.AXLE - n.ARCH_R['front']; pane([(m * .935, yy, z) for yy, z in ((a, .34), (-a, .34), (-a, .43), (a, .43))], 'black', (m, 0, 0))
        # the roll bar
        x = m * .77
        if lod == 1: kit.slab(g, [[(x - .03, -1.0, RAIL), (x + .03, -1.0, RAIL), (x + .03, -1.26, RAIL), (x - .03, -1.26, RAIL)], [(x - .03, -.92, RAIL + .50), (x + .03, -.92, RAIL + .50), (x + .03, -1.03, RAIL + .50), (x - .03, -1.03, RAIL + .50)]], 'black')
        if lod == 1:
            for w in (n.AXLE, -n.AXLE):
                P, I = ([(w + r * u, .395 + r * v) for u, v in ((-1, .10), (-.72, .70), (0, 1), (.72, .70), (1, .10))] for r in (.525, .43))
                for i in range(4): pane([(m * (.938 - (z > .75) * .004), yy, z) for yy, z in (P[i], P[i + 1], I[i + 1], I[i])], 'black', (m, 0, 0))
    kit.slab(g, [[(x, -.92, RAIL + .43), (x, -1.03, RAIL + .43), (x, -1.03, RAIL + .51), (x, -.92, RAIL + .51)] for x in (-.80, .80)], 'black')
    if lod == 2: b = BED; pane([(x, y, RAIL + .006) for x, y in ((-b['x'], b['rear']), (b['x'], b['rear']), (b['x'], b['front']), (-b['x'], b['front']))], 'well', (0, 0, 1))   # the bed only as a dark field
    if lod == 1: pane([(x, n.TAIL - .024, z) for x, z in ((-.255, .52), (.255, .52), (.255, .622), (-.255, .622))], 'white', (0, -1, 0))
    kit.floor(g, .80, n.NOSE - .2, n.TAIL + .2, .40); return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    n = N; s = Upright(n)
    full = bed(kit.cut(kit.loft(n, s, STEP, keys=ends(n)), n, 22)); full.extend(details(s, Body(full)))
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .03, 'tail': .004}}); keys = [n.COWL, n.WS_TOP, n.DLO_REAR, *RW]
    l1 = plain(bed(kit.cut(kit.loft(q, s, 1.6, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=keys), n, 6))); l1.extend(far(Body(l1), 1))
    o = to_object(kit.loft(q, s, 5, pick=[0, 2, 6, 7, 8, 11], tips=(0,), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, .245, None, (.036, .066), .32)}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.run(o, 'B1884', build(), [''], N)

if __name__ == '__main__': main()
