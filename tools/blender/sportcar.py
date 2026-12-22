# B1884: the game's sports car is orkaan.py now; this one stays for the tools that lorry.py, van.py, patrol.py, cycles.py and
# machines.py import, and must not be written to models/sportcar.glb any more.
# B1619: the sports car ('Sport', "Tuulispask GT") as a 911-like rear-engined coupe, made in Blender from code so it can
# be made again and tweaked. No brand, badge or lettering anywhere: only the shape is 911-like.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python tools/blender/sportcar.py -- \
#       --out .debug/tuulispask.glb [--renders .debug/blender] [--old .debug/blender/old-sport.ply] [--blend x.blend]
#
# Always in the background (-b): no window. --old renders the game's current model (tools/blender/dump-model.mjs) in
# the same views for a comparison sheet (tools/blender/sheet.mjs).
#
# How the body is made: a loft. At every station along the car a cross-section (half of it, mirrored) of ten points is
# computed from smooth curves of the shape tables below (PCHIP, so no overshoot): bottom, sill, the widest point,
# shoulder, belt line, top of the side glass (or the crest of a front wing), the edge of the windscreen / roof / rear
# window / engine lid, and the centre line. The rows between those points carry the materials: the side glass between
# the belt and its top, the windscreen and the rear window between the edges and the centre, so the 911's side window
# shape (DLO) comes out of the curves. The ends are rounded (a circle profile), the wheel arches cut by an exact
# boolean with cylinders, and the details (round headlamps, the tail light bar, intakes, grille, door lines, handles,
# mirrors, exhausts, plate) are patches projected onto the surface with ray casts. The same tables, sampled coarser,
# give the two lower levels of detail for the parked cars (parked-cars.js).
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles. The glTF export
# turns that into the game's frame (x right, y up, the front towards -z, vehicles-art.js).
# The game's numbers for the Sport that this has to fit: hull 1.98 x 4.5 m, 1.2 high (thing-rules.js); wheels half
# track .91, axles at +-1.34, 0.69 m tyres (tyres.js); doors (acts.js), lamps (lamp-rules.js), the top one stands on
# (car-bodies.js) are set to this shape.
# For reference, a real 911 (992) is 4.52 x 1.85 x 1.30 m with a 2.45 m wheelbase and overhangs of .95 m and 1.12 m;
# the game's wheelbase is longer (2.68 m), so the overhangs are shorter and the shape is stretched between the wheels.
import math, sys, os, json
import bpy, bmesh
from mathutils import Vector, Matrix
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
# B1818: the shared tools; the other scripts take them by these names too.
from carkit import (options, PALETTE, pchip, refine, Geo, material, to_object, from_object, remove, cylinder_x, Surface, patch, surface_normal, disc_ring,
                    tri_count, objects_by_material, export, render_setup, collection, show_only, place_old, material_copy_colour)

# ----------------------------------------------------------------------------------------------------------- numbers
NOSE, TAIL = 2.26, -2.26          # y of the ends (hull 4.5 m, lamps at 2.27 before)
TRACK, AXLE, TYRE_R = .91, 1.34, .345
ARCH_R = {'front': .385, 'rear': .39}
ROUND = {'nose': .11, 'tail': .17}  # radius the ends are rounded with
# Where the materials change along the car (y): the foot of the windscreen (cowl), the top of the windscreen, the
# front tip of the side glass, its rear tip, the top and the foot of the rear window.
COWL, WS_TOP, DLO_FRONT, DLO_REAR, RW_TOP, RW_BOT = .60, -.18, .52, -1.40, -.75, -1.55
PEAK = -.45                       # the highest point of the roof
DOOR = (.56, -.73)                # front and rear edge of the doors (acts.js)

# The shape tables: (y, value), front first. x are half widths. Put next to a 911 the cabin sits as far back between
# the axles: cowl .77 m, top of the windscreen 1.53 m, roof peak 1.8 m behind the front axle (the real distances
# times 2.68 / 2.45).
T = {
    # bottom of the body
    'ZB': [(2.26, .22), (2.15, .20), (1.9, .17), (1.34, .16), (0, .15), (-1.34, .17), (-2.0, .22), (-2.26, .29)],
    # the widest point of the section and its height: narrow nose, front wings, waist at the doors, broad haunches
    'W': [(2.26, .60), (2.2, .75), (2.1, .855), (1.95, .905), (1.7, .94), (1.34, .952), (1.0, .945), (0.6, .93),
          (0.0, .925), (-0.5, .935), (-0.9, .965), (-1.34, .993), (-1.75, .99), (-2.0, .965), (-2.15, .92), (-2.26, .84)],
    'ZM': [(2.26, .40), (1.34, .45), (0, .47), (-1.34, .53), (-2.26, .52)],
    # the belt line (the foot of the side glass), at the front the outer shoulder of the wing
    'WS': [(2.26, .56), (2.15, .74), (2.0, .82), (1.7, .86), (1.34, .875), (1.0, .865), (0.52, .85), (0.0, .842),
           (-0.5, .85), (-1.0, .885), (-1.40, .915), (-1.75, .915), (-2.0, .885), (-2.15, .84), (-2.26, .76)],
    'ZS': [(2.26, .51), (2.15, .56), (2.0, .615), (1.7, .69), (1.34, .745), (1.0, .765), (0.52, .80), (0.0, .815),
           (-0.5, .825), (-1.0, .84), (-1.40, .86), (-1.75, .85), (-2.0, .83), (-2.15, .80), (-2.26, .75)],
    # point 6: the crest of a front wing (the round lamp sits at its front), the top of the side glass (up the
    # A-pillar, along the roof, the long sweep down to the rear tip of the window), then the top of a rear haunch
    'XE': [(2.26, .46), (2.15, .59), (2.0, .625), (1.7, .645), (1.34, .665), (1.0, .70), (0.8, .76), (0.52, .836),
           (0.2, .68), (-0.18, .565), (-0.45, .55), (-0.75, .565), (-1.05, .64), (-1.25, .76), (-1.40, .90),
           (-1.6, .84), (-1.85, .79), (-2.05, .73), (-2.2, .64), (-2.26, .56)],
    'ZE': [(2.26, .56), (2.15, .665), (2.0, .72), (1.7, .78), (1.34, .815), (1.0, .812), (0.8, .81), (0.52, .812),
           (0.2, .99), (-0.18, 1.16), (-0.45, 1.195), (-0.75, 1.16), (-1.05, 1.07), (-1.25, .96), (-1.40, .872),
           (-1.6, .875), (-1.85, .865), (-2.05, .84), (-2.2, .80), (-2.26, .78)],
    # point 7: the inner edge of a wing (the side of the bonnet), the side of the windscreen (inside the A-pillar),
    # of the roof, of the rear window (the broad C-pillar lies between 6 and 7) and of the engine lid
    'XC': [(2.26, .36), (2.15, .44), (2.0, .48), (1.7, .50), (1.34, .52), (1.0, .56), (0.8, .59), (0.6, .62),
           (0.2, .57), (-0.18, .49), (-0.45, .47), (-0.75, .395), (-1.05, .37), (-1.34, .345), (-1.55, .34),
           (-1.8, .44), (-2.05, .48), (-2.2, .46), (-2.26, .40)],
    'ZC': [(2.26, .52), (2.15, .615), (2.0, .655), (1.7, .71), (1.34, .745), (1.0, .78), (0.8, .80), (0.6, .815),
           (0.2, 1.0), (-0.18, 1.175), (-0.45, 1.21), (-0.75, 1.18), (-1.05, 1.09), (-1.34, .98), (-1.55, .91),
           (-1.8, .865), (-2.05, .845), (-2.2, .81), (-2.26, .79)],
    # the centre line: the bonnet low between the wings, the windscreen, the roof arching over to the fastback and
    # the engine lid
    'ZT': [(2.26, .56), (2.2, .565), (2.1, .59), (1.9, .62), (1.6, .655), (1.34, .685), (1.0, .73), (0.8, .77),
           (0.6, .80), (0.2, .995), (-0.18, 1.195), (-0.45, 1.235), (-0.75, 1.205), (-1.05, 1.115), (-1.34, 1.0),
           (-1.55, .925), (-1.8, .878), (-2.0, .855), (-2.12, .84), (-2.2, .82), (-2.26, .79)],
}

C = {k: pchip(v) for k, v in T.items()}

# ------------------------------------------------------------------------------------------------- cross-sections
def half_profile(y):
    zb, w, zm, ws, zs = C['ZB'](y), C['W'](y), C['ZM'](y), C['WS'](y), C['ZS'](y)
    xe, ze, xc, zc, zt = C['XE'](y), C['ZE'](y), C['XC'](y), C['ZC'](y), C['ZT'](y)
    return [(0.0, zb), (w - .17, zb), (w - .035, zb + .075), (w, zm), (ws + (w - ws) * .8, zm + (zs - zm) * .62),
            (ws, zs), (xe, ze), (xc, zc), (xc * .5, zt - (zt - zc) * .22), (0.0, zt)]

def material_of(seg, y):
    """Material of the row between profile points seg and seg+1 at y."""
    if seg == 0: return 'black'
    if seg == 5: return 'glass' if DLO_REAR < y < DLO_FRONT else 'paint'
    if seg in (7, 8): return 'glass' if WS_TOP < y < COWL or RW_BOT < y < RW_TOP else 'paint'
    return 'paint'

def rounded(points, y):
    """Pulls a section in towards its middle near the ends, so they are round with radius ROUND."""
    r = ROUND['nose'] if y > 0 else ROUND['tail']
    squash = .55 if y > 0 else .7          # less round from top to bottom: the bumpers' faces stay upright
    e = min(NOSE - y, y - TAIL)
    if e >= r: return points
    d = r - math.sqrt(max(0.0, r * r - (r - e) ** 2))
    zc = (points[0][1] + points[-1][1]) / 2
    out = []
    for x, z in points:
        dx, dz = -x, zc - z; l = math.hypot(dx, dz)
        k = min(d, .8 * l) / l if l > 1e-6 else 0
        out.append((x + dx * k, z + dz * k * squash))
    return out

# The shared tools with the numbers above (another script may put its own in their place: patrol.py).
def stations(step, keys, tips): return kit.stations(NOSE, TAIL, step, keys, tips)
def arches(body, seg=32): return kit.arches(body, AXLE, TYRE_R, ARCH_R, seg)
def place_new(glb, col): kit.place_new(glb, col, TRACK, AXLE, TYRE_R)
def render_views(cam, prefix, folder): kit.render_views(cam, prefix, folder, VIEWS)

FULL_KEYS = [COWL, WS_TOP, DLO_FRONT, DLO_REAR, RW_TOP, RW_BOT, PEAK, AXLE, -AXLE]
def loft(step, pick=None, extra=(2, 3, 4, 7, 8), keys=FULL_KEYS, tips=(0, .012, .035, .07, .12, .17)):
    """The body as one closed surface. pick: indices of the profile points to keep (coarser levels of detail)."""
    ys = stations(step, keys, tips)
    g, rings = Geo(), []
    for y in ys:
        pts = half_profile(y); segs = list(range(len(pts) - 1))
        if pick is not None:
            pts = [pts[i] for i in pick]
            # a row that skips from the top of the side glass to the centre line takes the glass of the windscreen
            segs = [7 if (pick[i], pick[i + 1]) == (6, 9) else pick[i] for i in range(len(pick) - 1)]
        else:
            pts, segs = refine(pts, segs, extra)
        pts = rounded(pts, y)
        k = len(pts) - 1
        ring = [g.add((x, y, z)) for x, z in pts]                       # right side, bottom to top
        ring += [g.add((-x, y, z)) for x, z in reversed(pts[1:-1])]     # left side, top to bottom
        rings.append((y, ring, segs, k))
    for (y0, a, segs, k), (y1, b, _, _) in zip(rings, rings[1:]):
        ym, n = (y0 + y1) / 2, len(a)
        for j in range(n):
            seg = segs[j] if j < k else segs[2 * k - 1 - j]
            g.face((a[j], b[j], b[(j + 1) % n], a[(j + 1) % n]), material_of(seg, ym))
    # Caps: a fan from the middle of the first and the last section.
    for (y, ring, _, _), out in ((rings[0], 1), (rings[-1], -1)):
        c = sum((g.verts[i] for i in ring), Vector()) / len(ring); c.y += .006 * out
        ci = g.add(c)
        for j in range(len(ring)):
            f = (ci, ring[j], ring[(j + 1) % len(ring)])
            g.face(f if out < 0 else tuple(reversed(f)), 'paint')
    return g

def lamp(surf, out, x, z, size, lod=False):
    """A round headlamp at the front of a wing. Near: a short pod in the paint standing a little out of the wing and
    looking forwards and up, with a dark bezel, the lens and a bright centre (the 911's frog eyes). Far: a round
    patch on the surface."""
    if lod:
        loc, nor = surface_normal(surf, (x, 3.0, z), (0, -1, 0))
        if loc is None: return
        u = Vector((1, 0, 0)); u = (u - nor * u.dot(nor)).normalized(); v = nor.cross(u).normalized()
        if v.z < 0: v = -v
        patch(surf, out, 'head', loc, u, v, size, size, -nor, lift=.01, p=2, nu=4, rows=2, back=.3)
        return
    side = 1 if x > 0 else -1
    axis = Vector((side * .08, math.cos(math.radians(22)), math.sin(math.radians(22)))).normalized()
    u = Vector((1, 0, 0)); u = (u - axis * u.dot(axis)).normalized(); v = axis.cross(u).normalized()
    if v.z < 0: v = -v
    hit, _ = surf.hit(Vector((x, 2.0, z)) + axis * 2, -axis)
    if hit is None: return
    r, seg = size / 2, 16
    # how far the wing comes forwards round the rim: the lens stands just clear of it
    lift = 0.0
    for i in range(seg):
        q = hit + (u * math.cos(2 * math.pi * i / seg) + v * math.sin(2 * math.pi * i / seg)) * r
        h, _ = surf.hit(q + axis * 1.0, -axis, 2.0)
        if h is not None: lift = max(lift, (h - q).dot(axis))
    c = hit + axis * (min(lift, .05) + .012)
    back = disc_ring(out, c - axis * (.3 + lift), u, v, r * 1.04, seg)
    rim = disc_ring(out, c, u, v, r * 1.04, seg)
    bez = disc_ring(out, c + axis * .004, u, v, r * .84, seg)
    lens = disc_ring(out, c + axis * .012, u, v, r * .80, seg)
    mid = c - axis * (.15 + lift / 2)
    for i in range(seg):
        j = (i + 1) % seg
        out.face((back[i], back[j], rim[j], rim[i]), 'paint', away=mid)
        out.face((rim[i], rim[j], bez[j], bez[i]), 'black', out=axis)
        out.face((bez[i], bez[j], lens[j], lens[i]), 'black', away=mid)
    ci = out.add(c + axis * .02)
    for i in range(seg):
        out.face((ci, lens[i], lens[(i + 1) % seg]), 'head', out=axis)
    out.face(tuple(back), 'paint', out=-axis)

def details(surf, lod=0):
    """Everything on the body: lamps, intakes, grille, lines, handles, exhausts, plate. lod 1 and 2 keep the lamps."""
    g = Geo()
    X, FRONT, BACK, UP, DOWN = (1, 0, 0), (0, -1, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1)
    for s in (-1, 1):
        lamp(surf, g, s * .605, .615, .225 if not lod else .2, lod > 0)
    # the light bar across the tail and the lamp clusters at its ends
    if lod < 2:
        if not lod:
            patch(surf, g, 'black', (0, -3, .725), X, UP, 1.70, .085, BACK, lift=.003, p=8, nu=18, rows=1)
        patch(surf, g, 'tail', (0, -3, .725), X, UP, 1.62, .04, BACK, lift=.006, p=8, nu=18 if not lod else 4, rows=1)
    else:
        patch(surf, g, 'tail', (0, -3, .725), X, UP, 1.5, .06, BACK, lift=.006, p=8, nu=2, rows=1)
    if lod: return g
    for s in (-1, 1):
        patch(surf, g, 'tail', (s * .69, -3, .715), X, UP, .30, .075, BACK, lift=.009, p=6, nu=6, rows=1)
        patch(surf, g, 'tail', (s * .76, -3, .43), X, UP, .12, .025, BACK, lift=.005, p=6, nu=3, rows=1)
    # front: a slot in the middle and the big side intakes with a lamp strip over each
    patch(surf, g, 'black', (0, 3, .355), X, UP, .50, .085, FRONT, lift=.004, p=5, nu=10, rows=1)
    for s in (-1, 1):
        patch(surf, g, 'black', (s * .58, 3, .365), X, UP, .34, .14, FRONT, lift=.004, p=5, nu=8, rows=2)
        patch(surf, g, 'head', (s * .58, 3, .465), X, UP, .30, .022, FRONT, lift=.006, p=8, nu=6, rows=1)
        patch(surf, g, 'amber', (s * .79, 3, .465), X, UP, .07, .03, FRONT, lift=.006, p=6, nu=3, rows=1)
    # the cowl in front of the windscreen
    patch(surf, g, 'black', (0, COWL + .035, 3), X, (0, 1, 0), 1.22, .055, DOWN, lift=.004, p=8, nu=16, rows=1)
    # the grille on the engine lid
    for i in range(5):
        patch(surf, g, 'black', (0, -1.66 - i * .062, 3), X, (0, 1, 0), .70 - i * .035, .024, DOWN, lift=.004, p=8, nu=8, rows=1)
    # rear: diffuser, the two oval tailpipes in the middle, the plate
    patch(surf, g, 'black', (0, -3, .35), X, UP, 1.34, .12, BACK, lift=.004, p=6, nu=14, rows=1)
    for s in (-1, 1):
        patch(surf, g, 'chrome', (s * .14, -3, .345), X, UP, .16, .085, BACK, lift=.012, p=2.4, nu=8, rows=2)
        patch(surf, g, 'black', (s * .14, -3, .345), X, UP, .115, .052, BACK, lift=.016, p=2.4, nu=8, rows=2)
    patch(surf, g, 'white', (0, -3, .52), X, UP, .50, .11, BACK, lift=.005, p=None, nu=4, rows=1)
    # the sides: door lines, the B-pillar on the glass, door handles
    for s in (-1, 1):
        side = (-s, 0, 0)
        for y, z0, z1 in ((DOOR[0], .24, .79), (DOOR[1], .26, .83)):
            patch(surf, g, 'black', (s * 3, y, (z0 + z1) / 2), UP, (0, 1, 0), z1 - z0, .012, side, lift=.003, p=12, nu=8, rows=1)
        patch(surf, g, 'black', (s * 3, DOOR[1], .99), UP, (0, 1, 0), .32, .04, side, lift=.004, p=12, nu=5, rows=1)
        patch(surf, g, 'black', (s * 3, DOOR[1] + .2, .765), (0, 1, 0), UP, .17, .028, side, lift=.006, p=6, nu=4, rows=1)
        # the sill line under the doors
        patch(surf, g, 'black', (s * 3, -.02, .27), (0, 1, 0), UP, 1.8, .018, side, lift=.003, p=12, nu=14, rows=1)
    mirrors(g)
    return g

def mirrors(g):
    """Door mirrors: a black foot on the door and a housing in the paint, sticking out past the belt."""
    for s in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=.5,
                                  matrix=Matrix.Translation((s * .975, .43, .885)) @ Matrix.Diagonal((.17, .11, .085, 1)))
        base = len(g.verts)
        for v in bm.verts: g.add(v.co)
        for f in bm.faces: g.face([base + v.index for v in f.verts], 'paint', away=(s * .975, .43, .885))
        bm.free()
        foot = Geo(); cylinder_x(foot, 'black', min(s * .84, s * .92), max(s * .84, s * .92), .45, .86, .025, 6)
        g.extend(foot)

# ---------------------------------------------------------------------------------------------------------- wheel
def wheel():
    """One right-hand wheel round the origin, its axle along x and its face towards +x: a low tyre, a bright rim with
    five broad spokes over a dark well, and a cap."""
    g, seg = Geo(), 16
    prof = [(.252, -.112), (.322, -.117), (.345, -.08), (.345, .08), (.322, .117), (.252, .112)]
    rings = []
    for r, x in prof:
        rings.append([g.add((x, r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg))) for i in range(seg)])
    rings.append(rings[0])
    tube = lambda i: (0, .30 * math.cos(2 * math.pi * (i + .5) / seg), .30 * math.sin(2 * math.pi * (i + .5) / seg))
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            g.face((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]), 'tyre', away=tube(i))
    ring = lambda x, r: [g.add((x, r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg))) for i in range(seg)]
    lip_o, lip_i, well = ring(.108, .252), ring(.112, .214), ring(.05, .214)
    for i in range(seg):
        j = (i + 1) % seg
        g.face((lip_o[i], lip_o[j], lip_i[j], lip_i[i]), 'rim', out=(1, 0, 0))
        a = 2 * math.pi * (i + .5) / seg
        g.face((lip_i[i], lip_i[j], well[j], well[i]), 'hub', out=(0, -math.cos(a), -math.sin(a)))  # the barrel, seen inside
    c = g.add((.05, 0, 0))
    for i in range(seg):
        g.face((c, well[(i + 1) % seg], well[i]), 'hub', out=(1, 0, 0))
    for k in range(5):
        b = 2 * math.pi * k / 5 + math.pi / 2
        d = Vector((0, math.cos(b), math.sin(b))); n = Vector((0, -math.sin(b), math.cos(b)))
        # a spoke broad at the hub, narrower at the rim
        q = [Vector((x, 0, 0)) + d * r + n * (o * (.045 if r < .1 else .03)) for r in (.05, .215) for o in (-1, 1) for x in (.09, .12)]
        idx = [g.add(v) for v in q]
        mid = sum(q, Vector()) / len(q)
        for f in ((0, 2, 6, 4), (1, 5, 7, 3), (0, 1, 3, 2), (4, 6, 7, 5), (2, 3, 7, 6), (0, 4, 5, 1)):
            g.face([idx[i] for i in f], 'rim', away=mid)
    cap = Geo(); cylinder_x(cap, 'chrome', .10, .13, 0, 0, .058, 8); g.extend(cap)
    return g

def build_all():
    full = loft(.085)
    body_o = to_object(full, 'body_loft', closed=True); body = arches(body_o); remove(body_o)
    surf = Surface(body)
    parts = Geo(); parts.extend(body); parts.extend(details(surf))
    # parked cars: near (lod1) with arches, far (lod2) without
    l1 = loft(.6, pick=[0, 3, 5, 6, 7, 9], keys=[COWL, WS_TOP, DLO_FRONT, DLO_REAR, RW_TOP, RW_BOT], tips=(0, .1))
    l1o = to_object(l1, 'l1', closed=True); l1 = arches(l1o, seg=8); remove(l1o)
    # a parked car is never seen from below: no underbody
    l1.faces = [f for f in l1.faces if f[1] != 'black']
    l1.extend(details(Surface(l1), lod=1))
    l2 = loft(1.0, pick=[0, 3, 5, 6, 9], keys=[COWL, WS_TOP, RW_TOP, DLO_REAR], tips=(0, .1))
    l2o = to_object(l2, 'l2', closed=True); l2 = from_object(l2o); remove(l2o)   # the outside out
    l2.faces = [f for f in l2.faces if f[1] != 'black']
    l2.extend(details(Surface(l2), lod=2))
    return {'': parts, 'wheel_': wheel(), 'lod1_': l1, 'lod2_': l2}

# ------------------------------------------------------------------------------------------------------- renders
VIEWS = {  # camera position, the point it looks at, lens mm
    'front34': ((5.2, 6.4, 2.6), (0, .1, .55), 50),
    'side': ((9.5, 0, .9), (0, 0, .6), 50),
    'front': ((0, 9.0, 1.0), (0, 0, .6), 50),
    'rear': ((0, -9.0, 1.3), (0, 0, .6), 50),
    'rear34': ((-5.0, -6.2, 2.8), (0, -.2, .55), 50),
    'top': ((0, 0, 11), (0, 0, 0), 50),
}

def main():
    o = options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups = build_all()
    stats = {k or 'body': {'triangles': tri_count(g)} for k, g in groups.items()}
    made = objects_by_material(groups)
    for ob in made:
        stats.setdefault('parts', {})[ob.name] = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if o['out']:
        os.makedirs(os.path.dirname(os.path.abspath(o['out'])), exist_ok=True)
        export(made, os.path.abspath(o['out'])); stats['bytes'] = os.path.getsize(o['out'])
    print('B1619 STATS', json.dumps(stats))
    if o['blend']: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(o['blend']))
    if o['renders'] and o['out']:
        folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
        PALETTE['paint'] = int(o['paint'], 16)
        bpy.data.materials['paint'].diffuse_color = material_copy_colour(PALETTE['paint'])
        for ob in made: ob.hide_render = True
        cam = render_setup(o['size'])
        new = collection('new'); place_new(os.path.abspath(o['out']), new)
        old = None
        if o['old']: old = collection('old'); place_old(os.path.abspath(o['old']), old)
        show_only(new); render_views(cam, 'new', folder)
        if old: show_only(old); render_views(cam, 'old', folder)

if __name__ == '__main__': main()   # hatch.py (B1616) takes the tools of this file as a module
