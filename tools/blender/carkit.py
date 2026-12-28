# B1818: what the car scripts of this folder share: body from sections, wheel arches, glass, bands and lines on the
# surface, mirrors, wheels, export, renders. A car is a table of numbers (n below) and its own details; car.py
# is the example to copy, docs/blender-models.md the way from here into the game.
#
# Taken as it was from sportcar.py (B1619) and hatch.py (B1616), which keep their names for the scripts that import them.
# Nothing here knows a car: what changes from car to car comes in as an argument. In the n of a car (Numbers):
#   NOSE, TAIL        u of the first and the last section (the BULGE of the faces comes on top)
#   TRACK, AXLE, TYRE_R, ARCH_R {'front', 'rear'}   the wheels, as in public/tyres.js wheelSpots
#   COWL, WS_TOP      foot and top of the windscreen; DLO_FRONT, DLO_REAR: the ends of the side glass
#   T                 the section tables {name: [(u, value) front first]}, see Shape.profile
#   FLANK             the flank between the sill and the belt line, where a crease goes (left out: the hatch's)
#   PLAN_NOSE, PLAN_TAIL   how much narrower a section is by its distance from the end; BULGE {'nose', 'tail'}
#   NOSE_AT, TAIL_AT  the profile of the ends: how far behind the foremost (ahead of the rearmost) point at a height
#   DARK_FOOT         the lowest edge is dark plastic, not paint: True all round, (front, rear) only ahead of and behind these (left out: paint)
#   LEAN_FROM {'nose', 'tail'}   from where on a section leans with that profile
#   REAR_GLASS        (top, foot) of a rear window that lies on the back of a saloon, ahead of its boot; the face of the
#                     tail is then all paint (left out: the window is in the face of the tail)
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles. The glTF export
# turns that into the game's frame (x right, y up, the front towards -z).
import bpy, bmesh, json, math, os, sys
from bisect import bisect_right
from types import SimpleNamespace as Numbers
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

# Colours (sRGB) of the parts in the renders and in the file; the game gives each part its own (sport-model.js).
PALETTE = {'paint': 0xe01f26, 'glass': 0x214065, 'head': 0xfff9e9, 'tail': 0xff3638, 'black': 0x202838,
           'chrome': 0xdce9f6, 'white': 0xfff9e9, 'amber': 0xffad29, 'well': 0x16171a,
           'tyre': 0x202838, 'rim': 0xdce9f6, 'hub': 0x444253, 'second': 0xd5dade}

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

def straight(table, a, b, e=.05):
    """Keeps a table a straight line between the points at a and b (a > b): the windscreen and its pillars are flat."""
    v = dict(table); out = [p for p in table if not b < p[0] < a]
    for u in (a - e, b + e): out.append((u, v[b] + (v[a] - v[b]) * (u - b) / (a - b)))
    return sorted(out, reverse=True)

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

def stations(nose, tail, step, keys, tips):
    fixed = set(keys) | {nose - e for e in tips} | {tail + e for e in tips}
    a, b = nose - tips[-1], tail + tips[-1]; n = max(1, round((a - b) / step))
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

def arches(body, axle, tyre_r, arch_r, seg=32):
    """Cuts the four wheel arches with an exact boolean; their walls take the dark of the wheel wells."""
    cut = Geo()
    for side in (-1, 1):
        for y, r in ((axle, arch_r['front']), (-axle, arch_r['rear'])):
            x0, x1 = (.56, 1.4) if side > 0 else (-1.4, -.56)
            cylinder_x(cut, 'well', x0, x1, y, tyre_r, r, seg)
    cutter = to_object(cut, 'cutter', ['well'], closed=True)
    for m in ('well',):
        if m not in [s.material.name for s in body.material_slots]: body.data.materials.append(material(m))
    mod = body.modifiers.new('arches', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'
    mod.object = cutter
    try: mod.material_mode = 'TRANSFER'
    except Exception: pass
    g = from_object(body); remove(cutter); return g

def cut(g, n, seg):
    """The body with its wheel arches cut out."""
    o = to_object(g, 'l', closed=True); r = arches(o, n.AXLE, n.TYRE_R, n.ARCH_R, seg); remove(o); return r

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

# ------------------------------------------------------------------------------------------------------- projections
def band(surf, out, mat, cols, lift=.004, rows=1, both=False):
    """A piece of the body's own surface, cut out by a strip seen along its directions and lifted a little off it, so it
    follows every facet. cols: [(low point, high point, direction)], the points on or before the body, the direction
    into it. both: also mirrored to the left."""
    c = Geo(); d = cols[0][2]; deep = 2.75 if max(abs(d[0]), abs(d[2])) > .99 else 2.15 if abs(d[1]) > .99 else .15; rings = []
    for lo, hi, d in cols:
        lo, hi, d = Vector(lo), Vector(hi), Vector(d).normalized()
        rings.append([c.add(v) for v in (lo - d * 2.5, hi - d * 2.5, hi + d * deep, lo + d * deep)])
    for a, b in zip(rings, rings[1:]):
        for k in range(4): c.face((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]), 'cut')
    c.face(rings[0], 'cut'); c.face(list(reversed(rings[-1])), 'cut')
    cutter = to_object(c, 'cutter', ['cut'], closed=True)
    o = surf.o.copy(); o.data = surf.o.data.copy(); bpy.context.scene.collection.objects.link(o)
    if 'cut' not in [m.name for m in o.data.materials]: o.data.materials.append(material('cut'))
    mod = o.modifiers.new('cut', 'BOOLEAN'); mod.operation = 'INTERSECT'; mod.solver = 'EXACT'; mod.object = cutter; mod.material_mode = 'TRANSFER'
    g = from_object(o); remove(o); remove(cutter)
    # what is left of the body itself, facing the eye
    way = sum((Vector(d) for _, _, d in cols), Vector()).normalized(); keep, normal = [], {}
    for f, m in g.faces:
        if m in ('cut', 'well') or surf.skip and m in surf.skip: continue
        n = sum(((g.verts[f[i]]).cross(g.verts[f[(i + 1) % len(f)]]) for i in range(len(f))), Vector())
        if n.length < 1e-10 or n.normalized().dot(way) > -.03: continue
        keep.append(f)
        for i in f: normal[i] = normal.get(i, Vector()) + n
    if not keep: print('nothing under a', mat, 'band', cols[0]); return
    for m in ((1, -1) if both else (1,)):
        idx = {}
        for i, n in normal.items():
            v = g.verts[i] + n.normalized() * lift; idx[i] = out.add((v.x * m, v.y, v.z))
        for f in keep: out.face([idx[i] for i in (f if m > 0 else reversed(f))], mat)

def line(surf, out, pts, d, w=.011, mat='black', lift=.003, both=True):
    """A narrow line along the points, projected along d."""
    d = Vector(d); P = [Vector(p) for p in pts]; cols = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = t.cross(d).normalized() * w / 2
        cols.append((p - s, p + s, d))
    band(surf, out, mat, cols, lift, 1, both)

def around(surf, axis, cols):
    """Columns of a piece that wraps round a corner: (degrees from straight ahead or back, low, high) about an axis,
    found on the body and all cut along one slanting direction, so the edges stay straight."""
    ax, ay, way, slant = axis; res = []
    e = math.radians(slant); d = (-math.sin(e), -way * math.cos(e), 0)
    for deg, lo, hi in cols:
        a = math.radians(deg); v = Vector((math.sin(a), way * math.cos(a), 0)); p = []
        for z in (lo, hi):
            q, r = surf.hit(Vector((ax, ay, z)) + v * 3, -v)[0], z
            while q is None:
                r -= .004; q = surf.hit(Vector((ax, ay, r)) + v * 3, -v)[0]
                if r < 0: raise ValueError('around: no body %s degrees round %s' % (deg, axis))
            p.append((q.x, q.y, z))
        res.append((p[0], p[1], d))
    return res
AHEAD = 3.7                                                 # where the strips of flat() start; nearer for a very short car, which band() would not reach
def flat(way, cols): return [((x, way * AHEAD, lo), (x, way * AHEAD, hi), (0, -way, 0)) for x, lo, hi in cols]
def mirrored(cols): return [(-x, lo, hi) for x, lo, hi in reversed(cols) if x > 0] + list(cols)
def shrink(cols, e, a=1.5): return [(d + (a if i == 0 else -a if i == len(cols) - 1 else 0), lo + e, hi - e) for i, (d, lo, hi) in enumerate(cols)]

def wrap(surf, way, slant, cols):
    """Columns of a lamp that runs round a corner, by where they are seen from: ('x', x, low, high) from straight ahead (way 1)
    or behind (-1), ('u', u, low, high) from the side; all cut along one direction, slant degrees from straight on (B1904)."""
    e = math.radians(slant); d = (-math.sin(e), -way * math.cos(e), 0); res = []
    for kind, at, lo, hi in cols:
        p = []
        for z in (lo, hi):
            q, r = None, z
            while q is None:
                q = surf.hit((at, way * 3.7, r), (0, -way, 0))[0] if kind == 'x' else surf.hit((3, at, r), (-1, 0, 0))[0]
                r -= .004
                if r < 0: raise ValueError('wrap: no body at %s %s' % (kind, at))
            p.append((q.x, q.y, z))
        res.append((p[0], p[1], d))
    return res
def around_end(surf, g, mat, way, slant, cols, lift=.005):
    """A dark foot, an intake or a strip across an end and round both its corners: the columns of wrap(), the first two of them from
    straight on: ('x', 0, low, high) in the middle (B1904)."""
    a, b = cols[0], cols[1]; e = b[1] + .012
    band(surf, g, mat, flat(way, mirrored([(0, *a[2:]), (e, *b[2:])])), lift); band(surf, g, mat, wrap(surf, way, slant, [('x', max(0, b[1] - .12), *b[2:]), *cols[1:]]), lift, 1, True)
def tower(surf, way, slant, rows):
    """A tall lamp up a corner, from the foot: (z, x of its inner edge seen from the end, u of its outer edge seen from the side), for band() (B1904)."""
    e = math.radians(slant); d = (-math.sin(e), -way * math.cos(e), 0); res = []
    for z, x, u in rows:
        a, b = surf.hit((x, way * 3.7, z), (0, -way, 0))[0], surf.hit((3, u, z), (-1, 0, 0))[0]
        if a is None or b is None: raise ValueError('tower: no body at %s %s %s' % (z, x, u))
        res.append((tuple(a), tuple(b), d))
    return res
def rails(surf, g, edge, mat, pts):
    """Raised roof rails at x = edge, pts: (y, height over the roof), with a foot in the middle (B1904)."""
    for m in (1, -1):
        rows = []
        for y, h in pts:
            x = m * edge; z = surf.hit((x, y, 3), (0, 0, -1))[0].z + h
            rows.append([(x - .020, y, z - .010), (x + .020, y, z - .010), (x + .015, y, z + .022), (x - .015, y, z + .022)])
        slab(g, rows, mat)
        y = -1.14; z = surf.hit((m * edge, y, 3), (0, 0, -1))[0].z; pane_ = [(m * edge + e * m, y + o, h) for e, o, h in ((.012, .045, z - .02), (.012, -.045, z - .02), (.012, -.035, z + .06), (.012, .035, z + .06))]
        g.face([g.add(v) for v in pane_], 'black', out=(m, 0, 0)); g.face([g.add((x - m * .024, y, z)) for x, y, z in pane_], 'black', out=(-m, 0, 0))
def across(g, y, way, a, b, lo, hi, mat):
    """One flat piece across an end of a plainer body: half widths a at lo and b at hi (B1904)."""
    g.face([g.add(v) for v in ((-a, y, lo), (a, y, lo), (b, y, hi), (-b, y, hi))], mat, out=(0, way, 0))
def pipes(surf, g, xs, z, w, y):
    """Round tailpipes side by side: a short bright tube with a dark end each, y: their ends (B1904)."""
    for x in xs:
        for r, mat, e in ((w / 2, 'chrome', 0), (w / 2 - .010, 'black', .004)):
            c = Vector((x, y - e, z)); a = disc_ring(g, c, Vector((1, 0, 0)), Vector((0, 0, 1)), r, 10); g.face(a, mat, out=(0, -1, 0))
            if mat == 'chrome':
                b = disc_ring(g, c + Vector((0, .16, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)), r, 10)
                for i in range(10): g.face((a[i], a[(i + 1) % 10], b[(i + 1) % 10], b[i]), mat, away=c + Vector((0, .08, 0)))
def round_light(surf, g, way, x, z, w, turn, ring=.015, mats=('chrome', 'head'), lift=.011, seg=8, h=None):
    """A round light w across under the glass of a lamp, or on a tail (way -1), on both sides: a ring and the lens in it, turned
    outwards turn degrees (B1904)."""
    t = math.radians(turn)
    for m in (1, -1):
        d = (-math.sin(t) * m, -way * math.cos(t), -.12); u = (math.cos(t), -way * math.sin(t) * m, 0); y = surf.hit((x * m, 3 * way, z), (0, -way, 0))[0].y
        for mat, e, l in zip(mats, (0, ring * 2), (0, .005)): patch(surf, g, mat, (x * m, y, z), u, (0, 0, 1), w - e, (h or w) - e, d, lift + l, 2.0, seg, 2, .3)
def handle(surf, g, y, z, mat='paint', deep=.020, long=.10):
    """A door handle over a dark round hollow (B1904)."""
    side = (-1, 0, 0)
    band(surf, g, 'black', [((3, y + e, z - h), (3, y + e, z + h), side) for e, h in ((-.065, .014), (-.035, .032), (.035, .032), (.065, .014))], .004, 1, True)
    band(surf, g, mat, [((3, y + e, z - .011), (3, y + e, z + .011), side) for e in (-long, long)], deep, 1, True)
def outline(pts):
    """Columns (x, low, high) of a closed convex outline of points (x, z)."""
    res = []
    for x in sorted({p[0] for p in pts}):
        zs = [p[1] for p in pts if p[0] == x]
        for (a, b), (c, d) in zip(pts, pts[1:] + pts[:1]):
            if min(a, c) < x < max(a, c): zs.append(b + (d - b) * (x - a) / (c - a))
        res.append((x, min(zs), max(zs)))
    return res
def rim(surf, g, way, pts, wide, high, mat, foot=.002, both=True):
    """A bright frame round the outline pts (x, z) on the face of an end, standing high out of it, wide broad, on both sides
    (both False: one opening across the middle)."""
    n = len(pts); cx, cz = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n; rows = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[i - 1], pts[(i + 1) % n]; t = Vector((b[0] - a[0], b[1] - a[1])).normalized(); o = Vector((-t.y, t.x))
        if o.dot(Vector((cx - x, cz - z))) < 0: o = -o
        y = lambda k: surf.hit((x + o.x * k, way * 3.7, z + o.y * k), (0, -way, 0))[0].y
        q, r = y(0), y(wide); top = max(q * way, r * way) * way + way * high
        rows.append(((x, q + way * foot, z), (x + o.x * wide * .25, top, z + o.y * wide * .25), (x + o.x * wide, top, z + o.y * wide), (x + o.x * wide, r + way * foot, z + o.y * wide)))
    for m in (1, -1) if both else (1,):
        idx = [[g.add((x * m, y, z)) for x, y, z in r] for r in rows]
        for i in range(n):
            j = (i + 1) % n; mid = Vector(((rows[i][0][0] + rows[j][3][0]) / 2 * m, rows[i][0][1] - way * .02, (rows[i][0][2] + rows[j][3][2]) / 2))
            for k in range(3): g.face((idx[i][k], idx[j][k], idx[j][k + 1], idx[i][k + 1]), mat, away=mid)
def corner(surf, g, way, cols, mat, least=.012, most=.09):
    """A lamp of the plainest body: one flat pane between each two columns of wrap(), lifted off the corner until the body
    does not come through (at least and at most so far)."""
    def low(kind, at, lo, hi):                              # not over the edge of the bonnet or the wing
        far = lambda z: surf.hit((at, way * 3.7, z), (0, -way, 0))[0] if kind == 'x' else surf.hit((3, at, z), (-1, 0, 0))[0]
        while hi > lo + .02 and (far(hi) is None or (far(hi) - far(lo)).to_2d().length > .10): hi -= .006
        return kind, at, lo, hi
    cols = [low(*c) for c in cols]
    o, at, lift = Vector((.7, .7 * way, .15)).normalized(), [[Vector(p) for p in c[:2]] for c in wrap(surf, way, 40, cols)], least
    def buried():
        for (a, b), (c, d) in zip(at, at[1:]):
            for i in range(7):
                for j in range(5):
                    q = a.lerp(c, i / 6).lerp(b.lerp(d, i / 6), j / 4) + o * lift; h = surf.hit(q + o, -o, 1.5)[0]
                    if h is not None and (h - q).dot(o) > -.004: return True
    while lift < most and buried(): lift += .006
    rows = [[p + o * lift for p in r] for r in at]
    for (a, b), (c, d) in zip(rows, rows[1:]): pane(g, [a, c, d, b], mat, (.6, way, .2))
def slats(surf, g, way, bars, mat, high=.004, off=.012, n=4):
    """Level bars across a grille, each a strip that follows the bulge of the face: bars: (half its length, height of its middle)."""
    for w, z in bars:
        rows = []
        for i in range(n + 1):
            x = w * (2 * i / n - 1); q = surf.hit((x, way * 3.7, z), (0, -way, 0))[0]
            rows.append([g.add((x, q.y + way * off, z + e)) for e in (-high, high)])
        for a, b in zip(rows, rows[1:]): g.face((a[0], b[0], b[1], a[1]), mat, out=(0, way, 0))
def pipe(surf_y, g, x, z, r, way=-1, out=.03, deep=.16, seg=10, flat=1.0, ring=.010):
    """A tailpipe: a bright tube standing out of the face at surf_y, dark inside; flat: its height by its width."""
    c = Vector((x, surf_y + way * out, z)); u, v = Vector((1, 0, 0)), Vector((0, 0, flat)); a = disc_ring(g, c, u, v, r, seg); b = disc_ring(g, c - Vector((0, way * deep, 0)), u, v, r, seg)
    g.face(a, 'chrome', out=(0, way, 0))
    for i in range(seg): g.face((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]), 'chrome', away=c - Vector((0, way * deep / 2, 0)))
    g.face(disc_ring(g, c + Vector((0, way * .004, 0)), u, v, r - ring, seg), 'black', out=(0, way, 0))
def pane(g, pts, mat, out, surf=None, gap=.010):
    """A flat piece of a plainer body on both sides: its corners (x, y, z) on the right. surf: moved along out until all of it
    lies gap off that surface."""
    if surf:
        o = Vector(out).normalized(); P = [Vector(p) for p in pts]; far = -1.0
        for i in range(6):
            for j in range(6):
                a, b = P[0].lerp(P[1], i / 5), P[-1].lerp(P[-2], i / 5); q = a.lerp(b, j / 5); h = surf.hit(q + o, -o, 1.6)[0]
                if h is not None: far = max(far, (h - q).dot(o))
        pts = [p + o * (max(far, -.2) + gap) for p in P]
    for m in (1, -1): g.face([g.add((x * m, y, z)) for x, y, z in pts], mat, out=(out[0] * m, out[1], out[2]))

# ------------------------------------------------------------------------------------------------- the body from sections
# From the sill up: how far inside the widest point, at which share of the height from the sill to the belt line.
FLANK = ((.024, 0), (.013, .27), (.004, .50), (.011, .72), (.001, .845))
class Shape:
    """The sections of a car of the hatch's kind, from its tables n.T."""
    def __init__(self, n):
        self.n, self.tail, self.dlo_rear = n, n.TAIL, n.DLO_REAR
        self.c = {k: pchip(straight(t, n.COWL, n.WS_TOP) if k in ('XE', 'ZE', 'XC', 'ZC', 'ZT') else t) for k, t in n.T.items()}
    def profile(self, u):
        """Half a section at u: (x, z) from the middle of the floor out, up the side and over to the middle of the top."""
        c = {k: f(u) for k, f in self.c.items()}
        zb, w, ws, zs = c['ZB'], c['W'], c['WS'], c['ZS']
        lo = zb + .075; h = zs - lo
        k = min(self.n.PLAN_NOSE(self.n.NOSE - u), self.n.PLAN_TAIL(u - self.tail))
        pts = [(0, zb), (w - .13, zb), *((w - e, lo + h * f) for e, f in getattr(self.n, 'FLANK', FLANK)),
               (ws, zs), (c['XE'], c['ZE']), (c['XC'], c['ZC']), (c['XC'] * .5, c['ZT'] - (c['ZT'] - c['ZC']) * .24), (0, c['ZT'])]
        return [(x * k, z) for x, z in pts]
    def bow(self, u):
        """The windscreen is curved in plan: how far its middle is ahead of its sides."""
        COWL, WS_TOP = self.n.COWL, self.n.WS_TOP
        if u >= COWL: return .13 * max(0, 1 - (u - COWL) / .7) ** 2
        if u >= WS_TOP: return .05 + .08 * (u - WS_TOP) / (COWL - WS_TOP)
        return .05 * max(0, 1 - (WS_TOP - u) / .6) ** 2
    def place(self, x, u, z, top=False, bulge=0.0):
        y, n = u + bulge, self.n
        if u > n.LEAN_FROM['nose']:
            t = (u - n.LEAN_FROM['nose']) / (n.NOSE - n.LEAN_FROM['nose']); y -= t * t * n.NOSE_AT(z)
        back = self.tail + n.LEAN_FROM['tail']
        if u < back: y += ((back - u) / n.LEAN_FROM['tail']) ** 1.4 * n.TAIL_AT(z)
        if top: y += self.bow(u) * (1 - min(1, abs(x) / .66) ** 2)
        return (x, y, z)

class Body(Surface):
    def __init__(self, g):
        super().__init__(g); self.o = to_object(g, 'surface', closed=False); self.skip = (); self.o.hide_render = True

def dark_foot(n, u):
    f = getattr(n, 'DARK_FOOT', False); return f if isinstance(f, bool) else not f[1] < u < f[0]

def material_of(n, s, seg, u):
    if seg == 0 or seg == 1 and dark_foot(n, u): return 'black'
    if seg == 7: return 'glass' if s.dlo_rear < u < n.DLO_FRONT else 'paint'
    if seg >= 9:
        top, foot = getattr(n, 'REAR_GLASS', None) or (0, 0)
        return 'glass' if n.WS_TOP < u < n.COWL or foot < u < top else 'paint'
    return 'paint'

def stitch(g, a, b, mat, out):
    """Triangles between two rows of points (index, position along the row 0..1) with different counts."""
    i = j = 0
    while i < len(a) - 1 or j < len(b) - 1:
        if j == len(b) - 1 or i < len(a) - 1 and a[i + 1][1] <= b[j + 1][1] + 1e-9: f = (a[i][0], a[i + 1][0], b[j][0]); i += 1
        else: f = (a[i][0], b[j + 1][0], b[j][0]); j += 1
        g.face(f, mat, out=out)

def loft(n, s, step, pick=None, extra=(4, 6, 7, 9), tips=(0, .02, .06, .13, .25), keys=None):
    """The body of the shape s as one closed surface. pick: the points of the section to keep (the plainer bodies)."""
    keys = keys or [n.COWL, n.WS_TOP, n.DLO_FRONT, s.dlo_rear, n.AXLE, -n.AXLE]
    g, rings = Geo(), []
    for u in stations(n.NOSE, s.tail, step, keys, tips):
        pts = s.profile(u); segs = list(range(len(pts) - 1))
        if pick is not None:
            pts = [pts[i] for i in pick]; segs = [9 if pick[i + 1] == 11 else pick[i] for i in range(len(pick) - 1)]
        else: pts, segs = refine(pts, segs, extra)
        k, top = len(pts) - 1, segs.index(9) if 9 in segs else len(segs)
        ring = [g.add(s.place(x, u, z, i >= top)) for i, (x, z) in enumerate(pts)]
        ring += [g.add(s.place(-x, u, z, k - 1 - i >= top)) for i, (x, z) in enumerate(reversed(pts[1:-1]))]
        rings.append((u, ring, segs, k, pts))
    for (u0, a, segs, k, _), (u1, b, _, _, _) in zip(rings, rings[1:]):
        m = len(a)
        for j in range(m):
            seg = segs[j] if j < k else segs[2 * k - 1 - j]
            g.face((a[j], b[j], b[(j + 1) % m], a[(j + 1) % m]), material_of(n, s, seg, (u0 + u1) / 2))
    for (u, ring, segs, k, pts), end in ((rings[0], 'nose'), (rings[-1], 'tail')): face_grid(n, s, g, u, ring, segs, k, pts, end)
    return g

def face_grid(num, s, g, u, ring, segs, k, pts, end):
    """The face at an end: rows from the floor up to the edge under the top, columns under the points of the top."""
    n, out = len(ring), (0, 1, 0) if end == 'nose' else (0, -1, 0)
    at = lambda i, side: ring[i] if side > 0 or i in (0, k) else ring[n - i]
    m = segs.index(8) if 8 in segs else segs.index(9)      # the row the top starts from
    xm, zm = pts[m]; cols = [(pts[i][0] / xm, pts[i][1] - zm) for i in range(m, k + 1)]      # 1 .. 0
    z0 = pts[1][1]; rows = []
    for i in range(1, m + 1):
        x, z = pts[i]; f = (z - z0) / (zm - z0); row = []
        for side in (1, -1):
            half = []
            for j, (t, dz) in enumerate(cols):
                if i == m: half.append(at(m + j, side)); continue
                if j == 0: half.append(at(i, side)); continue
                if i == 1: continue
                if j == len(cols) - 1 and side < 0: half.append(None); continue
                b = num.BULGE[end] * (1 - t * t) * math.sin(math.pi * min(1, f * 1.0)) ** .5 * (1 if end == 'nose' else -1)
                p = s.place(x * t * side, u, z + dz * f * f, bulge=b); half.append(g.add(p))
            row.append(half)
        rows.append((i, row))
    # the floor's row has its two corners and the middle only
    def line(i, row):
        right, left = row
        if i == 1: return [(right[0], 0.0), (ring[0], .5), (left[0], 1.0)]
        r = list(right); l = [right[-1] if v is None else v for v in left]
        idx = r + l[-2::-1]; ts = [(1 - t) / 2 for t, _ in cols] + [(1 + t) / 2 for t, _ in cols[-2::-1]]
        return list(zip(idx, ts))
    lines = [(i, line(i, row)) for i, row in rows]
    glassy = cols[1][0] if len(cols) > 2 else .9
    for (i, a), (i1, b) in zip(lines, lines[1:]):
        seg = segs[i]
        if len(a) != len(b): stitch(g, a, b, 'black' if seg == 1 and dark_foot(num, u) else 'paint', out); continue
        for j in range(len(a) - 1):
            mid = abs(1 - (a[j][1] + a[j + 1][1]))
            mat = 'black' if seg == 1 and dark_foot(num, u) else 'glass' if end == 'tail' and seg == 7 and mid < glassy and not getattr(num, 'REAR_GLASS', None) else 'paint'
            g.face((a[j][0], a[j + 1][0], b[j + 1][0], b[j][0]), mat, out=out)

# ------------------------------------------------------------------------------------------------------ pieces of a car
def lips(surf, g, axle, tyre_r, arch_r, seg=14, mat='paint', foot=.285, wide=.045):
    """A thin flared edge round each wheel arch: down to the height foot, wide metres broad."""
    for y, r in ((axle, arch_r['front']), (-axle, arch_r['rear'])):
        a0 = math.asin((foot - tyre_r) / r); rows = []
        for i in range(seg + 1):
            t = a0 + (math.pi - 2 * a0) * i / seg; e = min(1, i / 2, (seg - i) / 2); row = []
            for dr, lift in ((wide, .001), (.012, .012), (-.007, .010), (-.007, -.03)):
                p = (3, y + math.cos(t) * (r + dr), tyre_r + math.sin(t) * (r + dr)); q = (3, y + math.cos(t) * (r + .012), tyre_r + math.sin(t) * (r + .012))
                hit = surf.hit(p if dr > .02 else q, (-1, 0, 0))[0]
                row.append((hit.x + (lift * (.3 + .7 * e) if lift > 0 else lift), p[1], p[2]))
            rows.append(row)
        for m in (1, -1):
            idx = [[g.add((x * m, yy, z)) for x, yy, z in row] for row in rows]
            for i in range(seg):
                t = a0 + (math.pi - 2 * a0) * (i + .5) / seg
                for k, way in enumerate(((m, 0, 0), (m, 0, 0), (0, -math.cos(t), -math.sin(t)))):
                    g.face((idx[i][k], idx[i + 1][k], idx[i + 1][k + 1], idx[i][k + 1]), mat, out=way)

def slab(g, rows, mat):
    """A closed bar through sections given as their corners (four or more) in order."""
    idx = [[g.add(v) for v in r] for r in rows]; mid = lambda a, b: sum((Vector(v) for v in a + b), Vector()) / len(a + b)
    for r0, r1, i0, i1 in zip(rows, rows[1:], idx, idx[1:]):
        c = mid(list(r0), list(r1))
        e = len(i0)
        for k in range(e): g.face((i0[k], i0[(k + 1) % e], i1[(k + 1) % e], i1[k]), mat, away=c)
    g.face(idx[0], mat, away=mid(list(rows[0]), list(rows[1]))); g.face(idx[-1], mat, away=mid(list(rows[-1]), list(rows[-2])))

def spoiler(s, g, long, drop, half=.49, mat='paint'):
    """The spoiler over the rear window with the high brake lamp in its edge."""
    u = s.tail; rows = []
    for t in (-1, -.8, -.4, 0, .4, .8, 1):
        x = t * half; k = abs(t); z = s.c['ZT'](u) - .030 * t * t; y = s.place(x, u, z, True)[1]; l = long * (1 - .35 * k ** 4)
        rows.append([(x, y + .10, z + .010), (x, y - l, z - drop), (x, y - l, z - drop - .022), (x, y + .05, z - .05)])
    slab(g, rows, mat)
    y = min(r[1][1] for r in rows) - .003; z = s.c['ZT'](u) - drop - .011
    v = [g.add(q) for q in ((-.14, y, z - .007), (.14, y, z - .007), (.14, y, z + .007), (-.14, y, z + .007))]; g.face(v, 'tail', out=(0, -1, 0))
def aerial(surf, g, y):
    z = surf.hit((0, y, 3), (0, 0, -1))[0].z
    slab(g, [[(-.02, y + .07, z), (.02, y + .07, z), (.004, y + .06, z + .008), (-.004, y + .06, z + .008)],
             [(-.016, y - .05, z - .01), (.016, y - .05, z - .01), (.004, y - .05, z + .055), (-.004, y - .05, z + .055)]], 'black')

def mirrors(g, x0=.835, y=.61, z=.985, a=.062, b=.066, foot=((.79, .67, .925), (.90, .64, .935)), mat='paint'):
    """Door mirrors: a dark foot on the corner of the door and a rounded housing in the paint, x0 its inner end; foot:
    the front low corner of the foot's two ends."""
    for m in (1, -1):
        rings = []
        for x, r in ((x0, .55), (x0 + .035, .92), (x0 + .1, 1.0), (x0 + .15, .90), (x0 + .177, .55)):
            c, ra, rb = (y - (x - x0) * .28, z), a * r, b * r; ring = []
            for i in range(8):
                t = 2 * math.pi * i / 8 + math.pi / 8
                q = abs(math.cos(t)) ** .7 * math.copysign(1, math.cos(t)), abs(math.sin(t)) ** .7 * math.copysign(1, math.sin(t))
                ring.append(g.add((m * x, c[0] + ra * q[0], c[1] + rb * q[1])))
            rings.append((ring, Vector((m * x, c[0], c[1]))))
        for (p, cp), (q, cq) in zip(rings, rings[1:]):
            for i in range(8): g.face((p[i], p[(i + 1) % 8], q[(i + 1) % 8], q[i]), mat, away=(cp + cq) / 2)
        g.face(rings[0][0], mat, out=(-m, 0, 0)); g.face(rings[-1][0], mat, out=(m, 0, 0))
        slab(g, [[(m * fx, fy, fz), (m * fx, fy - .10 + e, fz), (m * fx, fy - .09 + e, fz + .03), (m * fx, fy - .01, fz + .03)] for (fx, fy, fz), e in zip(foot, (0, .02))], 'black')

def eye(surf, g, x, z, w, h, tilt, turn=5, ring='chrome', out=.012, seg=14, far=False):
    """A round lamp standing in the front end of a wing, on both sides: x, z of its middle, w by h, leaning back tilt and
    turned outwards turn degrees. Near: a short tube in the paint that the wing's end holds, a ring round the lens,
    the lens a little domed. far: six corners on the surface."""
    a, b = math.radians(tilt), math.radians(turn)
    axis = Vector((math.sin(b) * math.cos(a), math.cos(b) * math.cos(a), math.sin(a))); u = Vector((math.cos(b), -math.sin(b), 0)); v = u.cross(axis)
    if v.z < 0: v = -v
    hit = surf.hit(Vector((x, 3, z)), (0, -1, 0))[0]; n = 6 if far else seg
    at = lambda i, k: u * (math.cos(2 * math.pi * (i + .5) / n) * w / 2 * k) + v * (math.sin(2 * math.pi * (i + .5) / n) * h / 2 * k)
    lift = 0
    for i in range(n):                                       # how far the wing comes forwards round the rim: the lens clears it
        q = surf.hit(hit + at(i, 1) + axis, -axis, 2.0)[0]
        if q is not None: lift = max(lift, (q - hit - at(i, 1)).dot(axis))
    c = hit + axis * (min(lift, .07) + out)
    for m in (1, -1):
        put = lambda p: g.add((p.x * m, p.y, p.z)); circle = lambda e, k: [put(c + axis * e + at(i, k)) for i in range(n)]
        o = Vector((axis.x * m, axis.y, axis.z)); mid = c - axis * .1; mid = Vector((mid.x * m, mid.y, mid.z))
        lens = circle(.004, 1 if far else .86); top = put(c + axis * (.006 if far else .022))
        for i in range(n): g.face((top, lens[i], lens[(i + 1) % n]), 'head', out=o)
        if far: continue
        back, rim = circle(-.16, 1.04), circle(0, 1.04)
        for i in range(n):
            j = (i + 1) % n
            g.face((back[i], back[j], rim[j], rim[i]), 'paint', away=mid); g.face((rim[i], rim[j], lens[j], lens[i]), ring, out=o)

def window_edge(s, g, stops, wide=.014, lift=.005, mat='black', top=True, foot=True):
    """A narrow edge all round the side glass, laid along the corners of the body itself (stops: its stations, top, foot: which of its edges), so it stays
    clean where the glass turns into the pillar."""
    us = [u for u in stops if s.dlo_rear - 1e-6 <= u <= s.n.DLO_FRONT + 1e-6]
    for k, other in ((8, 7),) * top + ((7, 8),) * foot:
        for m in (1, -1):
            rows = []
            for u in us:
                P = s.profile(u); a, b = (Vector(s.place(P[i][0] * m, u, P[i][1])) for i in (k, other)); d = b - a
                e = d * min(.5, wide / max(d.length, 1e-6)); o = Vector((m * lift, 0, lift * .6)); rows.append((g.add(a + o), g.add(a + e + o)))
            for a, b in zip(rows, rows[1:]): g.face((a[0], b[0], b[1], a[1]), mat, out=(m, 0, .4))

def tail_band(g, pts, lo, hi):
    """The red band across a plainer body: flat panes from the middle of the back round its corners; pts: (x, y) outwards."""
    P = [(-x, y) for x, y in reversed(pts)] + list(pts)
    for (a, b), (c, d) in zip(P, P[1:]): g.face([g.add(v) for v in ((a, b, lo), (c, d, lo), (c, d, hi), (a, b, hi))], 'tail', out=(a + c, -1, 0))

def floor(g, x, front, back, z=.20):
    """One flat floor for the underside of a plainer body, so that the car's shadow has no hole and it does not seem to float."""
    g.face([g.add(Vector(p)) for p in ((-x, front, z), (x, front, z), (x, back, z), (-x, back, z))], 'black', out=(0, 0, -1))

def tyre(g, R, rim, wall=.29, seg=18):
    """The tyre of a wheel round the origin: rim, the radius of its hole, wall, where its side bulges most. Returns the maker
    of circles (x, radius)."""
    circle = lambda x, r, n=seg: [g.add((x, r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n))) for i in range(n)]
    rings = [circle(x, r) for r, x in ((rim + .004, -.09), (wall, -.102), (R, -.076), (R, .076), (wall, .102), (rim + .004, .09))]
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(seg):
            t = 2 * math.pi * (i + .5) / seg
            g.face((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]), 'tyre', away=(0, .26 * math.cos(t), .26 * math.sin(t)))
    return circle

def wheel(tyre_r, rim=.216, pair=(.30, .20), wide=(.017, .013), wall=.29, spokes=5, cap=.042):
    """One right-hand wheel round the origin, its axle along x, its face towards +x: ten thin spokes in five pairs
    (pair: how far each is turned from the middle of the two at the hub and at the rim; None: single ones), wide:
    half the width of a spoke at the hub and at the rim, spokes: how many (pairs), cap: the radius of the cap on the hub."""
    g, seg = Geo(), 18
    circle = tyre(g, tyre_r, rim, wall, seg)
    lip, inner, well = circle(.090, rim + .004), circle(.086, rim - .020), circle(.03, rim - .020)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0))
        g.face((inner[i], inner[j], well[j], well[i]), 'hub', out=(0, -math.cos(t), -math.sin(t)))
    g.face(well, 'hub', out=(1, 0, 0))
    for k in range(spokes):
        for e in (-1, 1) if pair else (0,):
            b = 2 * math.pi * k / spokes + math.pi / 2; d0, d1 = (b + e * v for v in pair or (0, 0)); q = []
            for r, t in ((.04, d0), (rim - .012, d1)):
                d = Vector((0, math.cos(t), math.sin(t))); a = Vector((0, -math.sin(t), math.cos(t))); w = wide[0] if r < .1 else wide[1]
                for o in (-1, 1): q.append(d * r + a * o * w)
            f = [g.add(v + Vector((.088 if i < 2 else .080, 0, 0))) for i, v in enumerate(q)]; b0 = [g.add(v + Vector((.05, 0, 0))) for v in q]
            g.face((f[0], f[1], f[3], f[2]), 'rim', out=(1, 0, 0)); c = sum(q, Vector()) / 4 + Vector((.07, 0, 0))
            g.face((f[0], f[2], b0[2], b0[0]), 'rim', away=c); g.face((f[1], f[3], b0[3], b0[1]), 'rim', away=c)
    c = Geo(); cylinder_x(c, 'rim', .05, .094, 0, 0, cap, 8 if cap < .06 else 12); g.extend(c)
    return g

# ----------------------------------------------------------------------------------------------------------- the file
def tri_count(g):
    return sum(len(f) - 2 for f, _ in g.faces)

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

# ------------------------------------------------------------------------------------------------------------ renders
VIEWS = {'front34': ((4.9, 6.3, 1.9), (0, .1, .66), 55), 'side': ((9.5, 0, 1.0), (0, 0, .7), 50), 'front': ((0, 8.0, 1.1), (0, 0, .7), 50),
         'rear': ((0, -8.0, 1.3), (0, 0, .7), 50), 'rear34': ((-4.6, -6.3, 2.1), (0, -.15, .66), 55), 'top': ((0, 0, 14.5), (0, 0, 0), 50)}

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

def render_views(cam, prefix, folder, views):
    for name, (pos, at, lens) in views.items():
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

def place_new(glb, col, track, axle, tyre_r):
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
        for y in (axle, -axle):
            for w in wheels:
                c = w.copy(); col.objects.link(c)
                c.matrix_world = Matrix.Translation((sx * track, y, tyre_r)) @ (Matrix.Rotation(math.pi, 4, 'Z') if sx < 0 else Matrix())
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

def material_copy_colour(hexc):
    srgb = [(hexc >> 16 & 255) / 255, (hexc >> 8 & 255) / 255, (hexc & 255) / 255]
    return (*[c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in srgb], 1)

def run(o, tag, groups, bodies, n, paint='c3c9cf'):
    """Writes the file of the groups {prefix: Geo} (options o), prints its numbers and renders each of its bodies (their
    prefixes, '' for the only one), and the game's current ones beside them (--old DIR: old-<body>.ply there)."""
    made = objects_by_material(groups); export(made, os.path.abspath(o['out']))
    stats = {k: tri_count(g) for k, g in groups.items()}; stats['bytes'] = os.path.getsize(o['out']); print(tag, 'STATS', json.dumps(stats))
    if o['blend']: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(o['blend']))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    PALETTE['paint'] = int(o['paint'] if '--paint' in sys.argv else paint, 16); material('paint').diffuse_color = material_copy_colour(PALETTE['paint'])
    for ob in bpy.data.objects: ob.hide_render = True
    views = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}
    cam = render_setup(o['size']); new = collection('new'); place_new(os.path.abspath(o['out']), new, n.TRACK, n.AXLE, n.TYRE_R)
    lod = 'lod%s_' % o['lod'] if o.get('lod') else ''         # look at a plainer body instead: --lod 1
    show_only(new)
    for body in bodies:
        own = body + '_' if body else ''
        for ob in new.objects:
            k = ob.name.split('.')[0]
            if not k.startswith('wheel_'): ob.hide_render = not k.startswith(own + lod) or not lod and 'lod' in k
        render_views(cam, (lod or 'new-') + body if body else lod.rstrip('_') or 'new', folder, views)
    if o['old']:
        for body in bodies:
            old = collection('old-' + body); place_old(os.path.join(o['old'], 'old-%s.ply' % body if body else 'old.ply'), old)
            show_only(old); render_views(cam, 'old-' + body if body else 'old', folder, views)
