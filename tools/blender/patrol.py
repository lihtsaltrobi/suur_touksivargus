# B1820: the police car ('Patrol'), a modern large European estate made in Blender from code, and the MUPO car on the same
# body. The proportions are those of an estate of the kind the Estonian police drive (4.7 m long; here 4.6 m, wheelbase
# 2.70 as the game's Car has). No maker's name, badge or logo anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/patrol.py -- \
#       --out public/models/patrol.glb [--renders DIR] [--lod 1] [--only mupo] [--views side,front]
#
# In the file: paint, glass … the body with the bar of blue lamps on its roof; police_* the blue doors, bonnet and
# tailgate; lod1_* the plainer body for afar, lod1police_* and lod1mupo_* what each wears there; wheel_* one wheel. The
# lettering is public/patrol-rules.js plates.
#
# The loft, the faces at the ends, the arches, the wheel and the projected bands are the ride-hailing hatch's (hatch.py)
# with this file's tables in place of its own (borrow()); the bar is the van's (van.py), the tools sportcar.py's.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
import hatch as hb
from sportcar import Geo, pchip, tri_count
from hatch import Body, band, line, around, flat, mirrored, slab
from van import lightbar, shrink

# ----------------------------------------------------------------------------------------------------------- numbers
NOSE, TAIL, TRACK, AXLE, TYRE_R = 2.21, -2.25, .79, 1.35, .325   # the wheels: public/tyres.js wheelSpots.Patrol
COWL, WS_TOP, DLO_FRONT, DLO_REAR = .90, .04, .84, -2.00
DOOR = (.72, -.40)                                               # front door (acts.js doors.Patrol)
# (u, value), the front first; x are half widths. The names are hatch.py's.
FRONT = {
    'ZB': [(2.21, .20), (1.95, .165), (1.35, .16), (0, .16)],
    'W': [(2.21, .885), (1.8, .900), (1.35, .905), (.9, .902), (.5, .900), (-.4, .900)],
    'WS': [(2.21, .825), (1.85, .845), (1.35, .852), (.84, .846), (0, .840), (-.5, .838)],
    'ZS': [(2.21, .690), (2.08, .728), (1.85, .782), (1.35, .850), (1.05, .878), (.84, .892), (.4, .905), (0, .916), (-.5, .927)],
    'XE': [(2.21, .770), (1.85, .795), (1.35, .800), (1.05, .812), (.90, .826), (.04, .672), (-.3, .656), (-.6, .652)],
    'ZE': [(2.21, .735), (2.08, .778), (1.85, .834), (1.35, .894), (1.05, .908), (.90, .914), (.04, 1.306), (-.15, 1.338), (-.35, 1.350), (-.6, 1.353)],
    'XC': [(2.21, .59), (1.85, .63), (1.35, .655), (1.05, .700), (.90, .755), (.04, .620), (-.3, .604), (-.6, .600)],
    'ZC': [(2.21, .770), (2.08, .814), (1.85, .866), (1.35, .922), (1.05, .938), (.90, .946), (.04, 1.378), (-.15, 1.404), (-.35, 1.414), (-.6, 1.415)],
    'ZT': [(2.21, .786), (2.08, .832), (1.85, .886), (1.35, .945), (1.05, .962), (.90, .972), (.04, 1.412), (-.15, 1.442), (-.4, 1.455), (-.6, 1.456)],
}
REAR = {
    'ZB': [(-1.35, .175), (-2.25, .27)],
    'W': [(-.9, .902), (-1.35, .908), (-1.75, .902), (-2.25, .885)],
    'WS': [(-1.0, .838), (-1.6, .836), (-2.25, .815)],
    'ZS': [(-1.0, .938), (-1.6, .956), (-2.0, .972), (-2.25, .976)],
    'XE': [(-1.0, .649), (-1.6, .642), (-2.25, .626)],
    'ZE': [(-1.0, 1.350), (-1.6, 1.334), (-2.25, 1.306)],
    'XC': [(-1.0, .597), (-1.6, .590), (-2.25, .574)],
    'ZC': [(-1.0, 1.413), (-1.6, 1.398), (-2.25, 1.362)],
    'ZT': [(-1.0, 1.454), (-1.6, 1.438), (-2.25, 1.396)],
}
OWN = dict(NOSE=NOSE, TRACK=TRACK, AXLE=AXLE, TYRE_R=TYRE_R, ARCH_R={'front': .362, 'rear': .362}, COWL=COWL, WS_TOP=WS_TOP, DLO_FRONT=DLO_FRONT,
           TAILS={'Patrol': TAIL}, DLO_REARS={'Patrol': DLO_REAR}, FRONT=FRONT, REAR={'Patrol': REAR}, DOOR=DOOR, BULGE={'nose': .10, 'tail': .05},
           PLAN_NOSE=pchip([(0, .72), (.02, .785), (.06, .850), (.13, .905), (.25, .950), (.45, .985), (.7, 1)]),
           NOSE_AT=pchip([(.16, .070), (.26, .020), (.38, .0), (.55, .004), (.64, .022), (.70, .048), (.75, .080), (.80, .120)]),
           TAIL_AT={'Patrol': pchip([(.20, .09), (.30, .025), (.42, 0), (.56, 0), (.615, .012), (.655, .045), (.80, .055), (.90, .070), (.976, .100),
                                     (1.08, .170), (1.31, .335), (1.396, .385)])},
           LEAN_FROM={'nose': 1.55, 'tail': 1.2})
def borrow():
    for k, v in OWN.items(): setattr(hb, k, v)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK = (-1, 0, 0), (0, 0, -1), (0, 1, 0)
LAMP, REARLAMP = (.32, 1.42, 1, 40), (.40, -1.60, -1, 46)
HEADLAMP = [(9, .640, .706), (18, .632, .722), (28, .636, .742), (38, .646, .764), (48, .668, .784), (58, .704, .800), (67, .746, .806)]
TAILLAMP = [(21, .800, .925), (33, .792, .935), (46, .790, .944), (58, .800, .950), (69, .826, .946), (79, .866, .928)]
def side(pts): return [(3, y, z) for y, z in pts]

def details(s, surf):
    g = Geo()
    # head lamps: a dark edge, a grey housing, two lenses and the strip of the daytime light along the foot
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .007)), .006, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(13, .666, .700), (20, .664, .712), (28, .667, .724)]), .009, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(32, .670, .732), (39, .680, .746), (46, .694, .760)]), .009, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(12, .648, .657), (28, .645, .655), (42, .660, .671), (54, .694, .706), (62, .728, .738)]), .010, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(51, .712, .772), (57, .728, .782)]), .009, 1, True)
    # the six-cornered grille with thin bars, its bright upper edge
    band(surf, g, 'black', flat(1, mirrored([(0, .455, .690), (.30, .455, .688), (.40, .490, .682), (.475, .590, .668)])), .005)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .688, .702), (.30, .686, .700), (.42, .676, .689), (.50, .662, .672)])), .008)
    for z in (.500, .545, .590, .635): band(surf, g, 'hub', flat(1, mirrored([(0, z, z + .010), (.30, z, z + .010), (.385 + (z - .5) * .5, z, z + .010)])), .009)
    # the bumper: a wide low intake, dark corners with the fog lamps, the plate over the grille's foot
    band(surf, g, 'black', flat(1, mirrored([(0, .245, .355), (.42, .245, .355), (.60, .260, .345), (.68, .285, .325)])), .005)
    for z in (.280, .315): band(surf, g, 'hub', flat(1, [(-.48, z, z + .009), (.48, z, z + .009)]), .009)
    band(surf, g, 'white', flat(1, mirrored([(0, .380, .485), (.255, .380, .485)])), .013)
    band(surf, g, 'black', around(surf, LAMP, [(33, .360, .400), (38, .335, .470), (48, .335, .490), (55, .360, .470)]), .004, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(40.5, .378, .425), (47, .378, .425)]), .009, 1, True)
    # bonnet gaps, two creases, the dark cowl under the windscreen
    line(surf, g, [(.42, 2.05, 3), (.58, 1.88, 3), (.685, 1.58, 3), (.725, 1.25, 3), (.765, .95, 3)], DOWN)
    line(surf, g, [(.30, 1.95, 3), (.36, 1.5, 3), (.44, 1.08, 3)], DOWN, .012, 'seam', .003)
    f = lambda x, u: s.place(x, u, 1, True)
    band(surf, g, 'black', [((x, f(x, COWL + .075)[1], 0), (x, f(x, COWL)[1], 0), DOWN) for x in (-.71, -.5, -.25, 0, .25, .5, .71)], .004)
    # doors, the sill
    F, B = DOOR
    line(surf, g, side([(F, .885), (F, .54), (F - .02, .35), (.62, .265), (0, .262), (B + .05, .262), (B, .32), (B, .62), (B, .920)]), SIDE, lift=.006)
    line(surf, g, side([(B - .01, .265), (-.82, .265), (-.93, .36), (-.985, .52), (-1.07, .665), (-1.18, .745), (-1.255, .84), (-1.26, .945)]), SIDE, lift=.006)
    line(surf, g, side([(.97, .236), (0, .232), (-.97, .238)]), SIDE, .026)
    for y in (B + .14, -1.10): band(surf, g, 'black', [((3, y + e, .815 - h), (3, y + e, .815 + h), SIDE) for e, h in ((-.10, .006), (-.085, .017), (.085, .017), (.10, .006))], .011, 1, True)
    # on the glass: the corner behind the mirror, the B pillar, the end of the rear door's window; the dark foot of the glass
    line(surf, g, side([(F - .02, .905), (F - .02, 1.02)]), SIDE, .03, lift=.004)
    line(surf, g, side([(B - .03, .915), (B - .03, 1.14), (B - .03, 1.352)]), SIDE, .10, lift=.004)
    line(surf, g, side([(-1.22, .94), (-1.19, 1.14), (-1.14, 1.35)]), SIDE, .07, lift=.004)
    band(surf, g, 'chrome', [((3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) - .012), (3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) + .006), SIDE) for u in (DLO_FRONT - .05, .4, 0, -.5, -1.0, -1.5, DLO_REAR + .02)], .005, 1, True)
    line(surf, g, side([(-1.68, .67), (-1.69, .66), (-1.81, .66), (-1.82, .67), (-1.82, .77), (-1.81, .78), (-1.69, .78), (-1.68, .77), (-1.68, .68)]), SIDE, .008, both=False)
    hb.lips(surf, g); rear(surf, g); hb.top(s, surf, g, True); rails(surf, g); lightbar(surf, g, -.20, .58); mirrors(g)
    return g

def rails(surf, g):
    for m in (1, -1):
        rows = []
        for y, h in ((-.02, .0), (-.10, .030), (-.5, .040), (-1.0, .041), (-1.5, .038), (-1.70, .026), (-1.78, .0)):
            x = m * (.572 + y * .008); z = surf.hit((x, y, 3), DOWN)[0].z + h
            rows.append([(x - .016, y, z - .006), (x + .016, y, z - .006), (x + .012, y, z + .016), (x - .012, y, z + .016)])
        slab(g, rows, 'black')

def rear(surf, g):
    band(surf, g, 'tail', around(surf, REARLAMP, TAILLAMP), .006, 2, True)
    band(surf, g, 'white', around(surf, REARLAMP, [(28, .822, .846), (45, .820, .844), (54, .826, .848)]), .010, 1, True)
    band(surf, g, 'amber', around(surf, REARLAMP, [(28, .855, .872), (45, .854, .872), (56, .860, .876)]), .010, 1, True)
    # the dark foot of the bumper, reflectors, the plate in its recess on the tailgate, the tailgate's edge, the wiper
    band(surf, g, 'black', flat(-1, mirrored([(0, .27, .400), (.40, .27, .400), (.60, .275, .390), (.69, .30, .355)])), .004)
    for x in (-.46, .30): band(surf, g, 'chrome', flat(-1, [(x, .305, .345), (x + .16, .305, .345)]), .008)
    band(surf, g, 'tail', flat(-1, [(.52, .425, .450), (.62, .425, .450), (.71, .428, .447)]), .006, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .655, .785), (.285, .655, .785)])), .005)
    band(surf, g, 'white', flat(-1, mirrored([(0, .667, .772), (.255, .667, .772)])), .010)
    x = .640
    line(surf, g, [(x - .005, -3.7, .785), (x - .02, -3.7, .690), (x - .06, -3.7, .640), (.45, -3.7, .628), (0, -3.7, .628)], BACK, lift=.006)
    line(surf, g, [(.0, -3.7, 1.030), (.17, -3.7, 1.050), (.36, -3.7, 1.095)], BACK, .018, lift=.012, both=False)

def mirrors(g, lod=False):
    """Door mirrors: a dark foot on the corner of the door and a rounded housing in the paint."""
    n = 4 if lod else 8
    for m in (1, -1):
        rings = []
        for x, r in ((.875, .55), (.91, .92), (.975, 1.0), (1.025, .90), (1.052, .55)) if not lod else ((.89, .9), (1.04, .9)):
            c, a, b, ring = (.645 - (x - .875) * .28, .962), .060 * r, .062 * r, []
            for i in range(n):
                t = 2 * math.pi * i / n + math.pi / n; q = [abs(v) ** .7 * math.copysign(1, v) for v in (math.cos(t), math.sin(t))]
                ring.append(g.add((m * x, c[0] + a * q[0], c[1] + b * q[1])))
            rings.append((ring, Vector((m * x, *c))))
        for (a, ca), (b, cb) in zip(rings, rings[1:]):
            for i in range(n): g.face((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]), 'paint', away=(ca + cb) / 2)
        g.face(rings[0][0], 'paint', out=(-m, 0, 0)); g.face(rings[-1][0], 'paint', out=(m, 0, 0))
        if lod: continue
        slab(g, [[(m * .83, .70, .888), (m * .83, .60, .888), (m * .83, .61, .918), (m * .83, .69, .918)],
                 [(m * .94, .67, .905), (m * .94, .59, .905), (m * .94, .60, .940), (m * .94, .66, .940)]], 'black')

def police(surf):
    """The blue of the police: the doors, the bonnet, the tailgate."""
    g = Geo(); F, B = DOOR
    band(surf, g, 'blue', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in ((F - .008, .35, .882), (.60, .270, .886), (0, .268, .900), (B + .008, .268, .910))], .003, 1, True)
    band(surf, g, 'blue', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in ((B - .008, .272, .910), (-.82, .272, .920), (-.925, .365, .922), (-.98, .525, .923), (-1.065, .670, .925), (-1.175, .752, .927), (-1.25, .845, .930))], .003, 1, True)
    band(surf, g, 'blue', [((x, y, 0), (x, 1.0 + .11 * (1 - (x / .7) ** 2), 0), DOWN) for x, y in ((-.70, 1.32), (-.665, 1.60), (-.56, 1.87), (-.41, 2.04), (-.2, 2.09), (.2, 2.09), (.41, 2.04), (.56, 1.87), (.665, 1.60), (.70, 1.32))], .007)
    band(surf, g, 'blue', flat(-1, mirrored([(0, .640, .960), (.54, .640, .955), (.585, .665, .950)])), .003)
    return g

# ------------------------------------------------------------------------------------------------------------ afar
def far_details(s, surf):
    g = Geo()
    band(surf, g, 'head', around(surf, LAMP, [(10, .640, .706), (36, .645, .760), (62, .725, .802)]), .012, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, [(22, .795, .930), (50, .790, .945), (74, .845, .940)]), .012, 1, True)
    band(surf, g, 'black', flat(1, [(-.43, .46, .69), (.43, .46, .69)]), .010); band(surf, g, 'black', flat(1, [(-.60, .25, .35), (.60, .25, .35)]), .010)
    slab(g, [[(x, -.34, 1.49), (x, -.06, 1.49), (x, -.10, 1.60), (x, -.30, 1.60)] for x in (-.57, .57)], 'beacon'); mirrors(g, True)
    # one flat floor for the underside, so that the car's shadow has no hole
    g.face([g.add(p) for p in ((-.82, 2.0, .2), (.82, 2.0, .2), (.82, -2.05, .2), (-.82, -2.05, .2))], 'black', out=DOWN)
    return g

def far_police(surf):
    g = Geo()
    band(surf, g, 'blue', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in ((.71, .29, .87), (-.90, .29, .90), (-1.22, .80, .91))], .010, 1, True)
    band(surf, g, 'neon', [((3, y, .33), (3, y, .45), SIDE) for y in (.68, -.88)], .016, 1, True)
    band(surf, g, 'blue', [((x, 2.0, 0), (x, 1.12, 0), DOWN) for x in (-.55, .55)], .008)
    band(surf, g, 'blue', flat(-1, [(-.45, .65, .95), (.45, .65, .95)]), .008)
    return g

def far_mupo(surf):
    g = Geo()
    for mat, lo, hi in (('navy', .53, .72), ('sky', .33, .53)): band(surf, g, mat, [((3, y, lo), (3, y, hi), SIDE) for y in (.93, -.93)], .010, 1, True)
    return g

# ------------------------------------------------------------------------------------------------------------- build
def build():
    borrow(); s = hb.Shape('Patrol')
    full = hb.cut(hb.loft(s, .19, keys=[COWL, WS_TOP, DLO_FRONT, DLO_REAR, AXLE, -AXLE]), 26); surf = Body(full); full.extend(details(s, surf))
    l1 = hb.cut(hb.loft(s, .8, pick=[0, 2, 4, 7, 8, 9, 11], tips=(0, .06, .25), keys=[COWL, WS_TOP, DLO_REAR]), 8)
    l1.faces = [f for f in l1.faces if f[1] != 'black']; sl = Body(l1); l1.extend(far_details(s, sl))
    return {'': full, 'police_': police(surf), 'lod1_': l1, 'lod1police_': far_police(sl), 'lod1mupo_': far_mupo(sl), 'wheel_': hb.wheel()}

def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(blue=0x1a5fb4, neon=0xdcf01e, beacon=0x3d8bff, seam=0x8b939d, navy=0x1c2850, sky=0x4ea4e0)
    groups = build(); made = lib.objects_by_material(groups)
    lib.export(made, os.path.abspath(o['out']))
    print('B1820 STATS', json.dumps({**{k or 'body': tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    for ob in bpy.data.objects: ob.hide_render = True
    lib.TRACK, lib.AXLE, lib.TYRE_R, lib.VIEWS = TRACK, AXLE, TYRE_R, hb.VIEWS
    if o.get('views'): lib.VIEWS = {k: v for k, v in hb.VIEWS.items() if k in o['views'].split(',')}
    cam = lib.render_setup(o['size']); new = lib.collection('new'); lib.place_new(os.path.abspath(o['out']), new); lib.show_only(new)
    bpy.data.materials['paint'].diffuse_color = lib.material_copy_colour(0xf2f4f8)
    for dress in ('police', 'mupo'):
        if o.get('only') and dress != o['only']: continue
        for ob in new.objects:
            n = ob.name.split('.')[0]
            if n.startswith('wheel_'): continue
            pack = n.split('_')[0] if '_' in n else ''
            ob.hide_render = pack not in (('lod1', 'lod1' + dress) if o.get('lod') else ('', dress))
        lib.render_views(cam, ('lod1-' if o.get('lod') else 'new-') + 'car-' + dress, folder)

if __name__ == '__main__': main()
