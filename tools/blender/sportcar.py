# B1619: the sports car ('Sport', "Tuulispask GT") as a 911-like rear-engined coupe, made in Blender from code so it can
# be made again and tweaked. No brand, badge or lettering anywhere: only the shape is 911-like.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python tools/blender/sportcar.py -- \
#       --out public/models/sportcar.glb [--renders .debug/blender] [--old .debug/blender/old-sport.ply] [--blend x.blend]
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
import bpy, bmesh, math, sys, os, json
from bisect import bisect_right
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

# ------------------------------------------------------------------------------------------------------------- args
def options():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'out': None, 'renders': None, 'old': None, 'blend': None, 'size': '900x520', 'paint': 'e01f26'}
    i = 0
    while i < len(a):
        k = a[i].lstrip('-')
        if i + 1 < len(a) and not a[i + 1].startswith('--'):
            o[k] = a[i + 1]; i += 2
        else:
            o[k] = True; i += 1
    return o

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

# Colours (sRGB) of the parts in these renders and in the file; the game gives each part its own (sport-model.js).
PALETTE = {'paint': 0xe01f26, 'glass': 0x214065, 'head': 0xfff9e9, 'tail': 0xff3638, 'black': 0x202838,
           'chrome': 0xdce9f6, 'white': 0xfff9e9, 'amber': 0xffad29, 'well': 0x16171a,
           'tyre': 0x202838, 'rim': 0xdce9f6, 'hub': 0x444253}

def pchip(points):
    pts = sorted(points); xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; n = len(xs)
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]; d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n; m[0] = d[0]; m[-1] = d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] <= 0: m[i] = 0.0
        else:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    def f(x):
        if x <= xs[0]: return ys[0]
        if x >= xs[-1]: return ys[-1]
        i = min(bisect_right(xs, x) - 1, n - 2); t = (x - xs[i]) / h[i]; t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1]
                + (t3 - t2) * h[i] * m[i + 1])
    return f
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

def refine(points, segs, extra):
    """Catmull-Rom midpoints in the segments listed in extra. Returns the points and the original segment of each."""
    out, of = [points[0]], []
    for s in range(len(points) - 1):
        if s in extra:
            p0 = points[max(s - 1, 0)]; p1 = points[s]; p2 = points[s + 1]; p3 = points[min(s + 2, len(points) - 1)]
            mid = tuple((-a + 9 * b + 9 * c - d) / 16 for a, b, c, d in zip(p0, p1, p2, p3))
            out.append(mid); of.append(segs[s])
        out.append(points[s + 1]); of.append(segs[s])
    return out, of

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

def stations(step, keys, tips):
    fixed = set(keys) | {NOSE - e for e in tips} | {TAIL + e for e in tips}
    a, b = NOSE - tips[-1], TAIL + tips[-1]; n = max(1, round((a - b) / step))
    gap = min(.03, step * .35)
    ys = set(fixed)
    for i in range(n + 1):
        y = a - i * (a - b) / n
        if all(abs(y - f) > gap for f in fixed): ys.add(y)
    return sorted(ys, reverse=True)

class Geo:
    """Triangles and quads by material, in the Blender frame."""
    def __init__(self): self.verts, self.faces = [], []
    def add(self, v): self.verts.append(Vector(v)); return len(self.verts) - 1
    def face(self, idx, mat, out=None, away=None):
        """out: the way the face should look, or away: a point it should look away from (front faces only are drawn)."""
        idx = list(idx)
        if out is not None or away is not None:
            a, b, c = (self.verts[i] for i in idx[:3])
            n = (b - a).cross(c - a)
            if away is not None: out = sum((self.verts[i] for i in idx), Vector()) / len(idx) - Vector(away)
            if n.dot(Vector(out)) < 0: idx.reverse()
        self.faces.append((tuple(idx), mat))
    def extend(self, other):
        base = len(self.verts); self.verts += [v.copy() for v in other.verts]
        self.faces += [(tuple(i + base for i in f), m) for f, m in other.faces]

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

# ----------------------------------------------------------------------------------------------------- Blender bits
def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name)
    hexc = PALETTE.get(name, 0x808080)
    srgb = [(hexc >> 16 & 255) / 255, (hexc >> 8 & 255) / 255, (hexc & 255) / 255]
    lin = [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb]
    m.diffuse_color = (*lin, 1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (*lin, 1)
        bsdf.inputs['Roughness'].default_value = .3 if name in ('glass', 'paint', 'chrome') else .8
    return m

def to_object(g, name, mats=None, closed=False):
    mats = mats or sorted({m for _, m in g.faces})
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in g.verts], [], [list(f) for f, _ in g.faces])
    for m in mats: me.materials.append(material(m))
    me.polygons.foreach_set('material_index', [mats.index(m) for _, m in g.faces])
    me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    if closed: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)   # only a closed surface knows its outside
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    return o

def from_object(o):
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh()
    g = Geo(); g.verts = [o.matrix_world @ v.co for v in me.vertices]
    names = [m.name if m else 'paint' for m in me.materials] or [s.material.name for s in o.material_slots]
    g.faces = [(tuple(p.vertices), names[p.material_index] if names else 'paint') for p in me.polygons]
    ev.to_mesh_clear(); return g

def remove(o):
    me = o.data; bpy.data.objects.remove(o, do_unlink=True)
    if me and me.users == 0: bpy.data.meshes.remove(me)

def cylinder_x(g, mat, x0, x1, y, z, r, seg):
    """A closed cylinder along x."""
    a = [g.add((x0, y + r * math.cos(2 * math.pi * i / seg), z + r * math.sin(2 * math.pi * i / seg))) for i in range(seg)]
    b = [g.add((x1, y + r * math.cos(2 * math.pi * i / seg), z + r * math.sin(2 * math.pi * i / seg))) for i in range(seg)]
    mid = ((x0 + x1) / 2, y, z)
    for i in range(seg):
        g.face((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]), mat, away=mid)
    g.face(tuple(reversed(a)), mat, away=mid); g.face(tuple(b), mat, away=mid)

def arches(body, seg=32):
    """Cuts the four wheel arches with an exact boolean; their walls take the dark of the wheel wells."""
    cut = Geo()
    for side in (-1, 1):
        for y, r in ((AXLE, ARCH_R['front']), (-AXLE, ARCH_R['rear'])):
            x0, x1 = (.56, 1.4) if side > 0 else (-1.4, -.56)
            cylinder_x(cut, 'well', x0, x1, y, TYRE_R, r, seg)
    cutter = to_object(cut, 'cutter', ['well'], closed=True)
    for m in ('well',):
        if m not in [s.material.name for s in body.material_slots]: body.data.materials.append(material(m))
    mod = body.modifiers.new('arches', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'
    mod.object = cutter
    try: mod.material_mode = 'TRANSFER'
    except Exception: pass
    g = from_object(body); remove(cutter); return g

# --------------------------------------------------------------------------------------------- projected patches
class Surface:
    def __init__(self, g):
        self.bvh = BVHTree.FromPolygons([tuple(v) for v in g.verts], [f for f, _ in g.faces], epsilon=0.0)
    def hit(self, origin, direction, far=6.0):
        loc, nor, _, _ = self.bvh.ray_cast(Vector(origin), Vector(direction).normalized(), far)
        return (loc, nor) if loc is not None else (None, None)

def patch(surf, out, mat, centre, u, v, w, h, direction, lift=.004, p=4.0, nu=12, rows=2, back=2.0):
    """A superellipse patch w by h round centre in the plane (u, v), cast along direction onto the surface and lifted
    off it. Its faces look against direction (outwards)."""
    centre, u, v, d = Vector(centre), Vector(u).normalized(), Vector(v).normalized(), Vector(direction).normalized()
    grid = []
    for r in range(rows + 1):
        t = -1 + 2 * r / rows; row = []
        for i in range(nu + 1):
            s = -math.cos(math.pi * i / nu)                  # closer together at the ends, where a round end bends
            f = 1.0 if p is None else (1 - min(1.0, abs(s)) ** p) ** (1 / p)
            q = centre + u * (s * w / 2) + v * (t * f * h / 2)
            loc, nor = surf.hit(q - d * back, d)
            if loc is None: return False
            if nor.dot(d) > 0: nor = -nor
            row.append(out.add(loc + nor * lift))
        grid.append(row)
    for r in range(rows):
        for i in range(nu):
            f = [grid[r][i], grid[r][i + 1], grid[r + 1][i + 1], grid[r + 1][i]]
            a, b, c = (out.verts[k] for k in f[:3])
            if (b - a).cross(c - a).dot(d) > 0: f.reverse()
            out.face(f, mat)
    return True

def surface_normal(surf, point, direction):
    loc, nor = surf.hit(Vector(point) - Vector(direction).normalized() * 2, direction)
    if nor is not None and nor.dot(Vector(direction)) > 0: nor = -nor
    return loc, nor

def disc_ring(g, centre, u, v, r, seg):
    return [g.add(centre + (u * math.cos(2 * math.pi * i / seg) + v * math.sin(2 * math.pi * i / seg)) * r) for i in range(seg)]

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

# -------------------------------------------------------------------------------------------------------- build
def tri_count(g):
    return sum(len(f) - 2 for f, _ in g.faces)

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

def objects_by_material(groups):
    made = []
    for prefix, g in groups.items():
        for mat in sorted({m for _, m in g.faces}):
            sub = Geo(); keep = {}
            for f, m in g.faces:
                if m != mat: continue
                idx = []
                for i in f:
                    if i not in keep: keep[i] = sub.add(g.verts[i])
                    idx.append(keep[i])
                sub.face(idx, m)
            o = to_object(sub, prefix + mat, [mat]); made.append(o)
    return made

def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    known = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    want = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_texcoords=False,
                export_normals=False, export_materials='EXPORT', export_yup=True, export_animations=False,
                export_skins=False, export_morph=False, export_cameras=False, export_lights=False,
                export_extras=False, export_vertex_color='NONE', export_attributes=False)
    bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in known})

# ------------------------------------------------------------------------------------------------------- renders
VIEWS = {  # camera position, the point it looks at, lens mm
    'front34': ((5.2, 6.4, 2.6), (0, .1, .55), 50),
    'side': ((9.5, 0, .9), (0, 0, .6), 50),
    'front': ((0, 9.0, 1.0), (0, 0, .6), 50),
    'rear': ((0, -9.0, 1.3), (0, 0, .6), 50),
    'rear34': ((-5.0, -6.2, 2.8), (0, -.2, .55), 50),
    'top': ((0, 0, 11), (0, 0, 0), 50),
}

def render_setup(size):
    s = bpy.context.scene
    s.render.engine = 'BLENDER_WORKBENCH'
    w, h = (int(v) for v in size.split('x'))
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.display_settings.display_device = 'sRGB'; s.view_settings.view_transform = 'Standard'
    sh = s.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_shadows = True; sh.shadow_intensity = .35
    sh.show_cavity = True; sh.cavity_type = 'WORLD'; sh.show_object_outline = True
    sh.background_type = 'VIEWPORT'; sh.background_color = (.80, .83, .86)
    s.render.film_transparent = False
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if cam.name not in s.collection.objects: s.collection.objects.link(cam)
    s.camera = cam
    # a ground plane for the shadows
    if not bpy.data.objects.get('ground'):
        g = Geo(); a = [g.add(v) for v in ((-12, -12, 0), (12, -12, 0), (12, 12, 0), (-12, 12, 0))]; g.face(a, 'ground')
        PALETTE['ground'] = 0xb9bec4; to_object(g, 'ground', ['ground'])
    return cam

def render_views(cam, prefix, folder):
    for name, (pos, at, lens) in VIEWS.items():
        cam.location = pos; cam.data.lens = lens
        d = Vector(at) - Vector(pos); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        if name == 'top': cam.rotation_euler = (0, 0, 0)
        bpy.context.scene.render.filepath = os.path.join(folder, f'{prefix}-{name}.png')
        bpy.ops.render.render(write_still=True)

def collection(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c

def show_only(col):
    for c in bpy.context.scene.collection.children:
        c.hide_render = c is not col

def place_new(glb, col):
    """Imports the exported file again (it checks the export) and puts its wheel at the four corners."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in o.users_collection: c.objects.unlink(o)
        col.objects.link(o)
        base = o.name.split('.')[0]
        if base.startswith('lod'): o.hide_render = True
        for slot in o.material_slots:
            nm = base.split('_')[-1]
            slot.material = material(nm)
        if o.type == 'MESH':
            for p in o.data.polygons: p.use_smooth = False
    wheels = [o for o in new if o.name.startswith('wheel_')]
    for sx in (-1, 1):
        for y in (AXLE, -AXLE):
            for w in wheels:
                c = w.copy(); col.objects.link(c)
                c.matrix_world = Matrix.Translation((sx * TRACK, y, TYRE_R)) @ (Matrix.Rotation(math.pi, 4, 'Z') if sx < 0 else Matrix())
    for w in wheels: w.hide_render = True

def place_old(ply, col):
    """The game's current model from dump-model.mjs: an ASCII PLY with a colour on every vertex."""
    with open(ply) as f: lines = f.read().split('\n')
    nv = int(next(l for l in lines if l.startswith('element vertex')).split()[2])
    start = lines.index('end_header') + 1
    vs = [list(map(float, l.split()[:3])) for l in lines[start:start + nv]]
    cs = [tuple(map(int, l.split()[3:6])) for l in lines[start:start + nv]]
    g = Geo(); g.verts = [Vector(v) for v in vs]
    for i in range(0, nv, 3):
        hexc = cs[i][0] << 16 | cs[i][1] << 8 | cs[i][2]
        name = 'old%06x' % hexc; PALETTE[name] = hexc
        g.faces.append(((i, i + 1, i + 2), name))
    o = to_object(g, 'old');
    for c in o.users_collection: c.objects.unlink(o)
    col.objects.link(o)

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

def material_copy_colour(hexc):
    srgb = [(hexc >> 16 & 255) / 255, (hexc >> 8 & 255) / 255, (hexc & 255) / 255]
    return (*[c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb], 1)

if __name__ == '__main__': main()   # hatch.py (B1616) takes the tools of this file as a module
