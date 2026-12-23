# B1821: what the buses, trams, coaches and trains share (bus.py, tram.py, coach.py, train.py). A long vehicle is not lofted
# along its length like a car: its outline in plan (a rounded rectangle, or one that narrows towards its nose) is given at
# some heights and joined from each to the next, so a flank is one flat strip however long it is, and what lies on it
# (doors, windows, stripes) is a polygon in the plane of the flank. Only what lies on the curved ends is cut out of the
# body itself, as on the cars (carkit.py band).
#
# Frame: Blender x to the right (the doors' side), +y forwards, z up, metres, origin on the ground under the middle of the
# section. The export turns the front towards -z, as buses.js wants it. detail: 0 near, 1 and 2 the plainer bodies for afar.
import bpy, json, math, os, sys
from mathutils import Vector
from carkit import Geo, Surface, PALETTE, material, to_object, from_object, remove, cylinder_x, slab, tri_count, objects_by_material, export, options

PALETTE.update(trim=0xf3efe2, roof=0xf3efe2, stripe=0xb6e03a, screen=0x1b2735, grey=0x8d949c, dark=0x3a4048, yellow=0xffcb32,
               fold=0x5f666e, fold2=0x959ba2, door=0xd8dad6, red=0xd3202c, teal=0x2fa9a8, pane=0x305477, lamp=0xffffff)

class Level:
    """The outline at the height z: half width w; front and rear: (y of its middle, how far its corners lie behind it, the
    radius of the corners); nose: (y where it starts to narrow, half width at the front) or None, tail likewise."""
    def __init__(self, z, w, front, rear, nose=None, tail=None):
        self.z, self.w, self.front, self.rear, self.nose, self.tail = z, w, front, rear, nose, tail
    def half(self, detail):
        """The right half from the middle of the front to the middle of the rear: (x, y)."""
        out = []
        for (y, bow, r), taper, way in ((self.front, self.nose, 1), (self.rear, self.tail, -1)):
            w = taper[1] if taper else self.w; pts = [(0, y)]; flat_ = w - r
            for t in ((.5,) if detail == 0 and bow > .04 else ()): pts.append((flat_ * t, y - way * bow * t * t))
            y1 = y - way * bow; start = taper[0] if taper else None
            # the corner turns from the front to the flank, or to the slanting side of a nose
            dx, dy = (self.w - w, start - (y1 - way * r)) if taper else (0, -way)
            turn = math.pi / 2 - (math.atan2(dx, abs(dy)) if taper else 0); n = (3, 1, 1)[detail] if r > .05 else 1
            if detail == 2 or r <= .05: pts += [(flat_, y1), (w, y1 - way * r)] if r > .001 else [(w, y1)]
            else:
                for i in range(n + 1): a = turn * i / n; pts.append((flat_ + r * math.sin(a), y1 - way * r * (1 - math.cos(a))))
            if taper: pts.append((self.w, start))
            out.append(pts)
        return out[0] + list(reversed(out[1]))

class Hull:
    def __init__(self, levels, detail=0): self.levels, self.detail = levels, detail
    def at(self, y, z):
        """Half the width at y and z, up the flank."""
        L = self.levels; z = max(L[0].z, min(L[-1].z, z))
        i = max(0, min(len(L) - 2, next((k for k in range(len(L) - 1) if z <= L[k + 1].z), len(L) - 2))); a, b = L[i], L[i + 1]
        def x(l):
            p = [q for q in l.half(self.detail)]
            for (x0, y0), (x1, y1) in zip(p, p[1:]):
                if y1 <= y <= y0 and max(x0, x1) > l.w * .5: return x0 + (x1 - x0) * ((y0 - y) / (y0 - y1) if y0 - y1 > 1e-6 else 1)
            return l.w
        t = (z - a.z) / (b.z - a.z); return x(a) + (x(b) - x(a)) * t
    def shell(self, mat, floor='well', cap='roof'):
        """mat(i, where): the colour of the strip between the levels i and i+1, where 'side', 'front', 'rear' or 'nose'."""
        g, rings = Geo(), []
        for l in self.levels:
            h = l.half(self.detail); rings.append(([(x, y, l.z) for x, y in h] + [(-x, y, l.z) for x, y in reversed(h[1:-1])], l))
        n = len(rings[0][0]); m = n // 2; idx = [[g.add(p) for p in r] for r, _ in rings]
        for i in range(len(rings) - 1):
            for j in range(n):
                k = (j + 1) % n; p, q = rings[i][0][j], rings[i][0][k]
                flat_ = abs(p[0] - q[0]) < .012 and abs(p[1] - q[1]) > .8
                where = 'side' if flat_ else 'front' if (p[1] + q[1]) > 0 else 'rear'
                if not flat_ and abs(p[1] - q[1]) > .8: where = 'nose' if p[1] + q[1] > 0 else 'tail'
                far = (0, (p[1] + q[1]) / 2 * .9, (rings[i][1].z + rings[i + 1][1].z) / 2); a, b, c, d = idx[i][j], idx[i][k], idx[i + 1][k], idx[i + 1][j]
                u, v, w, x = (g.verts[t] for t in (a, b, c, d)); r = (v - u).cross(w - u)
                if where == 'side' or r.length < 1e-9 or abs(r.normalized().dot(x - u)) < 2e-4: g.face((a, b, c, d), mat(i, where), away=far); continue
                # a bent strip in two flat halves, both sides and ends alike, so that what is cut out of it lies on it exactly
                for t in (((a, b, c), (a, c, d)) if (j < m) == (p[1] + q[1] > 0) else ((a, b, d), (b, c, d))): g.face(t, mat(i, where), away=far)
        # floor and top as strips across, so that no long fan of slivers lies there
        for ring, colour, out in ((idx[0], floor, (0, 0, -1)), (idx[-1], cap, (0, 0, 1))):
            for j in range(m):
                a, b, c, d = ring[j], ring[j + 1], ring[(n - j - 1) % n], ring[(n - j) % n]
                f = [v for k, v in enumerate((a, b, c, d)) if v not in (a, b, c, d)[:k]]
                if len(f) > 2: g.face(f, colour, out=out)
        return g

def arches(g, spots, r, depth=.80, seg=20, mat='well'):
    """Cuts a round arch over each axle (y, tyre radius) into both flanks."""
    c = Geo()
    for s in (1, -1):
        for y, z in spots: cylinder_x(c, mat, min(s * depth, s * 1.6), max(s * depth, s * 1.6), y, z, r, seg)
    body = to_object(g, 'body', closed=True); cutter = to_object(c, 'cutter', [mat], closed=True)
    if mat not in [s.material.name for s in body.material_slots]: body.data.materials.append(material(mat))
    m = body.modifiers.new('a', 'BOOLEAN'); m.operation, m.solver, m.object, m.material_mode = 'DIFFERENCE', 'EXACT', cutter, 'TRANSFER'
    out = from_object(body); remove(cutter); remove(body); return out

def clip(poly, axis, at, sign):
    out = []
    for i, p in enumerate(poly):
        q = poly[(i + 1) % len(poly)]; a, b = sign * (p[axis] - at), sign * (q[axis] - at)
        if a >= 0: out.append(p)
        if a * b < 0: k = a / (a - b); out.append(tuple(p[j] + (q[j] - p[j]) * k for j in (0, 1)))
    return out

class Flank:
    """Draws on both flanks (or one) of a hull: polygons (y, z), cut where the flank bends."""
    def __init__(self, hull, g, bends=()): self.h, self.g, self.bends = hull, g, sorted(bends)
    def poly(self, mat, pts, lift=.006, sides=(1, -1)):
        zs = [l.z for l in self.h.levels]; pieces = [list(pts)]
        for axis, cuts in ((1, zs), (0, self.bends)):
            for c in cuts:
                nxt = []
                for p in pieces:
                    if min(q[axis] for q in p) < c - 1e-6 and max(q[axis] for q in p) > c + 1e-6: nxt += [clip(p, axis, c, 1), clip(p, axis, c, -1)]
                    else: nxt.append(p)
                pieces = nxt
        for p in pieces:
            if len(p) < 3: continue
            for s in sides: self.g.face([self.g.add((s * (self.h.at(y, z) + lift), y, z)) for y, z in p], mat, out=(s, 0, 0))
    def rect(self, mat, y0, y1, z0, z1, lift=.006, r=0, sides=(1, -1)):
        a, b = min(y0, y1), max(y0, y1)
        if r: pts = [(a + r, z0), (b - r, z0), (b, z0 + r), (b, z1 - r), (b - r, z1), (a + r, z1), (a, z1 - r), (a, z0 + r)]
        else: pts = [(a, z0), (b, z0), (b, z1), (a, z1)]
        self.poly(mat, pts, lift, sides)
    def strip(self, mat, y0, y1, z0, z1, lift, holes, r, sides=(1, -1), n=8):
        """A band along the flank that goes round the wheel arches (holes: (y, z) of the axles, r their radius)."""
        edge = max(y0, y1); end = min(y0, y1)
        for y, z in sorted(holes, reverse=True):
            if r <= 0 or z + r <= z0 or y + r <= end or y - r >= edge: continue
            if edge > y + r: self.rect(mat, edge, y + r, z0, z1, lift, sides=sides)
            pts = [(y + r * math.cos(math.pi * i / n), z + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
            for (a, h0), (b, h1) in zip(pts, pts[1:]):
                a, b = min(a, edge), max(b, end)
                if a - b > 1e-4 and min(h0, h1) < z1: self.poly(mat, [(b, max(z0, min(z1, h1))), (a, max(z0, min(z1, h0))), (a, z1), (b, z1)], lift, sides)
            edge = y - r
        if edge > end: self.rect(mat, edge, end, z0, z1, lift, sides=sides)
    def block(self, mat, y, z, ly, lz, out, sides=(1, -1)):
        """A box standing out of the flank."""
        for s in sides:
            x = self.h.at(y, z); a, b = s * (x - .02), s * (x + out)
            slab(self.g, [[(q, y - ly / 2, z - lz / 2), (q, y + ly / 2, z - lz / 2), (q, y + ly / 2, z + lz / 2), (q, y - ly / 2, z + lz / 2)] for q in (a, b)], mat)

class Ends:
    """Cuts pieces out of the body as seen from the front (way 1) or the rear (-1), or from a side, and lifts them off it."""
    def __init__(self, hull_geo, g): self.src = hull_geo; self.o = to_object(hull_geo, 'surface', closed=False); self.o.hide_render = True; self.g = g; self.bvh = Surface(hull_geo)
    def cut(self, mat, rows, d, lift, deep=2.2, back=.6, both=False, facing=.05):
        c, d = Geo(), Vector(d).normalized(); rings = []
        for lo, hi in rows:
            lo, hi = Vector(lo), Vector(hi); rings.append([c.add(v) for v in (lo - d * back, hi - d * back, hi + d * deep, lo + d * deep)])
        for a, b in zip(rings, rings[1:]):
            for k in range(4): c.face((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]), 'cut')
        c.face(rings[0], 'cut'); c.face(list(reversed(rings[-1])), 'cut')
        cutter = to_object(c, 'cutter', ['cut'], closed=True); o = self.o.copy(); o.data = self.o.data.copy(); bpy.context.scene.collection.objects.link(o)
        if 'cut' not in [m.name for m in o.data.materials]: o.data.materials.append(material('cut'))
        m = o.modifiers.new('cut', 'BOOLEAN'); m.operation, m.solver, m.object, m.material_mode = 'INTERSECT', 'EXACT', cutter, 'TRANSFER'
        g = from_object(o); remove(o); remove(cutter); keep, normal = [], {}
        for f, name in g.faces:
            if name == 'cut': continue
            n = sum(((g.verts[f[i]]).cross(g.verts[f[(i + 1) % len(f)]]) for i in range(len(f))), Vector())
            if n.length < 1e-10 or n.normalized().dot(d) > -facing: continue
            keep.append(f)
            for i in f: normal[i] = normal.get(i, Vector()) + n
        for s in ((1, -1) if both else (1,)):
            idx = {i: self.g.add(((v := g.verts[i] + n.normalized() * lift).x * s, v.y, v.z)) for i, n in normal.items()}
            for f in keep: self.g.face([idx[i] for i in (f if s > 0 else reversed(f))], mat)
    def end(self, way, y, mat, cols, lift=.008, both=False, deep=2.2, facing=.05):
        """cols: (x, low, high) from one side to the other, seen from the front (way 1) or the rear."""
        self.cut(mat, [((x, y * way, lo), (x, y * way, hi)) for x, lo, hi in cols], (0, -way, 0), lift, deep, both=both, facing=facing)
    def side(self, mat, cols, lift=.008, sides=(1, -1), deep=1.3, facing=.05):
        """cols: (y, low, high) along the flank, on a nose too."""
        for s in sides: self.cut(mat, [((s * 1.7, y, lo), (s * 1.7, y, hi)) for y, lo, hi in cols], (-s, 0, 0), lift, deep, facing=facing)
    def disc(self, way, y, mat, x, z, r, lift=.012, both=True, n=8, wide=1.0):
        cols = []
        for i in range(n // 2 + 1):
            a = math.pi * (i / (n // 2)); u, v = -math.cos(a) * r * wide, max(.004, math.sin(a) * r); cols.append((x + u, z - v, z + v))
        self.end(way, y, mat, cols, lift, both)
    def done(self): remove(self.o)

def bar(g, mat, a, b, w, h=None):
    """A square bar from a to b."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((0, 0, 1)))
    if u.length < .1: u = d.cross(Vector((0, 1, 0)))
    u = u.normalized() * w / 2; v = u.cross(d).normalized() * (h or w) / 2
    slab(g, [[p - u - v, p + u - v, p + u + v, p - u + v] for p in (a, b)], mat)
def box(g, mat, x, y, z, w, l, h, slope=0):
    """A box round (x, y) standing on z, its top smaller by slope all round."""
    e = slope
    slab(g, [[(x - w / 2 + k, y - l / 2 + k, q), (x + w / 2 - k, y - l / 2 + k, q), (x + w / 2 - k, y + l / 2 - k, q), (x - w / 2 + k, y + l / 2 - k, q)] for k, q in ((0, z), (e, z + h))], mat)

def bellows(g, hull, y, way, detail, long=.46, w=1.13, top=2.86, foot=.42, mats=('fold2', 'fold')):
    """The folds of the joint from the flat end of a section outwards; the next section brings the other half."""
    n = (6, 3, 1)[detail]; prev = None
    for i in range(n + 1):
        k = 0 if i % 2 == 0 else .085; a, b, t = w - k, foot + k * .6, top - k; yy = y + way * long * i / n
        r = [(a, yy, b), (a, yy, t - .22), (a - .22, yy, t), (-a + .22, yy, t), (-a, yy, t - .22), (-a, yy, b)]; idx = [g.add(p) for p in r]
        if prev:
            for j in range(6): g.face((prev[j], prev[(j + 1) % 6], idx[(j + 1) % 6], idx[j]), mats[i % 2], away=(0, yy, 1.6))
        prev = idx
    g.face(prev, mats[0], out=(0, way, 0))

def wheel(R, rim, wide=.30, seg=20, holes=8, detail=0, face='rim'):
    """A right-hand bus wheel round the origin: a tyre, a deep dished steel rim with round holes, a hub that stands out."""
    g = Geo(); seg = seg if not detail else 10; h = wide / 2
    circle = lambda x, r, n=seg: [g.add((x, r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n))) for i in range(n)]
    def band(a, b, mat, out):
        for i in range(seg): t = 2 * math.pi * (i + .5) / seg; g.face((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]), mat, out=out(math.cos(t), math.sin(t)))
    if detail:
        a, b, c = circle(-h, R), circle(h, R), circle(h + .004, rim); band(a, b, 'tyre', lambda u, v: (0, u, v)); g.face(b, 'tyre', out=(1, 0, 0)); g.face(c, face, out=(1, 0, 0)); return g
    a, b, c, d = circle(-h, R - .03), circle(h - .05, R), circle(h, R - .06), circle(h, rim)
    band(a, b, 'tyre', lambda u, v: (0, u, v)); band(b, c, 'tyre', lambda u, v: (.6, u, v)); band(c, d, 'tyre', lambda u, v: (1, 0, 0)); g.face(a, 'tyre', out=(-1, 0, 0))
    e, f, k = circle(h - .015, rim - .03), circle(h - .07, rim * .52), circle(h + .03, rim * .40)
    band(d, e, 'rim', lambda u, v: (1, 0, 0)); band(e, f, face, lambda u, v: (1, 0, 0)); band(f, k, 'hub', lambda u, v: (.3, u, v)); g.face(k, 'grey', out=(1, 0, 0))
    r0, x0 = rim * .74, h - .043
    for i in range(holes):
        t = 2 * math.pi * (i + .5) / holes; u, v = Vector((0, math.cos(t), math.sin(t))), Vector((0, -math.sin(t), math.cos(t))); s = rim * .115
        g.face([g.add(u * (r0 + s * math.cos(q)) + v * (s * math.sin(q)) + Vector((x0 + .004 + s * .5 * math.cos(q) * .22, 0, 0))) for q in (0, 1.05, 2.09, 3.14, 4.19, 5.24)], 'black', out=(1, 0, 0))
    return g
def drum(g, spots, R, rim, x=1.06, wide=.30):
    """Plain wheels in a plainer body."""
    for y in spots:
        for s in (1, -1):
            w = wheel(R, rim, wide, detail=1)
            i = len(g.verts); g.verts += [Vector((s * (p.x + x), y + p.y, p.z + R)) for p in w.verts]; g.faces += [(tuple(k + i for k in (f if s > 0 else reversed(f))), m) for f, m in w.faces]

def pantograph(g, y, z, detail=0, top=1.0):
    """The current collector: a frame on the roof, a lower and an upper arm bent at the knee, the two bows."""
    bar(g, 'dark', (-.5, y, z + .05), (.5, y, z + .05), .10); bar(g, 'dark', (0, y - .5, z + .08), (0, y + .5, z + .08), .30, .08)
    knee = (0, y - .85, z + .1 + top * .45); bar(g, 'grey', (0, y + .35, z + .12), knee, .07)
    for s in ((-.32, .32) if not detail else (0,)): bar(g, 'grey', (knee[0] + s * .2, knee[1], knee[2]), (s, y + .12, z + top), .04)
    for d in ((-.13, .13) if not detail else (0,)):
        bar(g, 'black', (-.62, y + .12 + d, z + top + .03), (.62, y + .12 + d, z + top + .03), .05)
        for s in (1, -1): bar(g, 'black', (s * .62, y + .12 + d, z + top + .03), (s * .84, y + .12 + d, z + top - .13), .045)

def write(tag, groups, o=None, limit=None):
    """Exports the groups {prefix: Geo} and prints the triangles of each and the size of the file."""
    o = o or options(); made = objects_by_material(groups); export(made, os.path.abspath(o['out']))
    print(tag, 'STATS', json.dumps({**{k: tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
def clear():
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
