# B1828: what furniture.py draws with: boxes with soft edges, cushions, turned legs, rods, the shade in every corner and
# the small file. The numbers are in the GAME's frame (x right, y up, z towards the viewer, metres); only the renders
# turn them into Blender's.
#
# Every corner has its own normal, so a soft box costs 24 corners, as many as a sharp one: its six faces stay flat and
# the light runs round the edge between them. The shade (how much of the half sphere over a corner is free of the piece
# itself and of the floor) is worked out with Blender's ray tree and written beside the normal.
import bpy, math, json, struct, random
from contextlib import contextmanager
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

UNIT = .0001          # a step of the corners in the file: .1 mm, so a piece reaches 3.2 m from its origin at most
AXES = ((1, 0, 0), (0, 1, 0), (0, 0, 1))
SIDES = {'l': (0, -1), 'r': (0, 1), 'b': (1, -1), 't': (1, 1), 'k': (2, -1), 'f': (2, 1)}   # left right bottom top back front

class Piece:
    def __init__(self): self.areas, self.m = {}, Matrix()
    @contextmanager
    def at(self, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
        """What is drawn inside stands at (x, y, z), turned by rx, ry, rz (radians, as three.js does it: XYZ)."""
        was = self.m
        k = (s, s, s) if isinstance(s, (int, float)) else s
        self.m = was @ Matrix.Translation((x, y, z)) @ (Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z')) @ Matrix.Diagonal((*k, 1))
        try: yield self
        finally: self.m = was
    def mesh(self, area, corners, faces):
        """corners [(place, normal)], faces: rows of three or four numbers of them, turned to look along the normals."""
        v, f = self.areas.setdefault(area, ([], [])); base = len(v); turn = self.m.to_3x3().inverted().transposed()
        pts = [self.m @ Vector(p) for p, _ in corners]; way = [(turn @ Vector(n)).normalized() for _, n in corners]
        v += list(zip(pts, way))
        for q in faces:
            for t in ([q] if len(q) == 3 else [(q[0], q[1], q[2]), (q[0], q[2], q[3])]):
                a, b, c = (pts[i] for i in t); n = (b - a).cross(c - a)
                if n.length < 1e-10: continue
                if n.dot(way[t[0]] + way[t[1]] + way[t[2]]) < 0: t = (t[0], t[2], t[1])
                f.append(tuple(base + i for i in t))
    def box(self, area, x, y, z, w, h, d, r=.012, skip='', **own):
        """A box round (x, y, z) with its edges cut r deep. skip: sides left out (l r b t k f); own: another area for a side."""
        half, at = (w / 2, h / 2, d / 2), (x, y, z); r = min(r, *(v * .49 for v in half)); gone = {SIDES[s] for s in skip}
        cut = lambda a, s: 0 if (a, s) in gone else r
        spot = {}     # (axis, side, the corner) -> its number, by the area of its face
        verts = {}
        def corner(a, s, c):
            p = [at[k] + c[k] * (half[k] if k == a else half[k] - cut(k, c[k])) for k in range(3)]
            n = [0, 0, 0]; n[a] = s; return tuple(p), tuple(n)
        name = {v: k for k, v in SIDES.items()}
        for a in range(3):
            for s in (-1, 1):
                if (a, s) in gone: continue
                b, c = [k for k in range(3) if k != a]; ring = []
                for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    q = [0, 0, 0]; q[a], q[b], q[c] = s, u, v; ring.append(corner(a, s, q))
                self.mesh(own.get(name[(a, s)], area), ring, [(0, 1, 2, 3)])
        if r < 1e-5: return
        # The cut edges between two faces and the corners between three share the faces' normals. They need the numbers of
        # the faces' corners, so the whole goes in once more as one mesh when no side has an area of its own.
        for a in range(3):
            for b in range(a + 1, 3):
                c = 3 - a - b
                for s in (-1, 1):
                    for t in (-1, 1):
                        if (a, s) in gone or (b, t) in gone: continue
                        q = []
                        for e in (-1, 1):
                            k = [0, 0, 0]; k[a], k[b], k[c] = s, t, e; q.append((corner(a, s, k), corner(b, t, k)))
                        self.mesh(area, [q[0][0], q[0][1], q[1][1], q[1][0]], [(0, 1, 2, 3)])
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    if any((k, v) in gone for k, v in enumerate((sx, sy, sz))): continue
                    c = (sx, sy, sz); self.mesh(area, [corner(k, c[k], c) for k in range(3)], [(0, 1, 2)])
    def plain(self, area, x, y, z, w, h, d, skip='', **own): self.box(area, x, y, z, w, h, d, 0, skip, **own)
    def cushion(self, area, x, y, z, w, h, d, r=.05, puff=0, skip=''):
        """A stuffed box: its edges are round, its faces bulge by puff in the middle."""
        half, r = (w / 2, h / 2, d / 2), min(r, w / 2.02, h / 2.02, d / 2.02); steps = [(-1, -1), (-1, 0), (0, 0), (1, 0), (1, 1)] if puff else [(-1, -1), (-1, 0), (1, 0), (1, 1)]
        k = len(steps)
        for side, (a, s) in SIDES.items():
            if side in skip: continue
            b, c = [q for q in range(3) if q != a]; ring = []
            for i, (u, du) in enumerate(steps):
                for j, (v, dv) in enumerate(steps):
                    n = [0, 0, 0]; n[a], n[b], n[c] = s, du, dv; l = math.sqrt(sum(q * q for q in n)); n = [q / l for q in n]
                    p = [0, 0, 0]; p[a], p[b], p[c] = s * (half[a] - r), u * (half[b] - r), v * (half[c] - r)
                    p = [p[q] + r * n[q] for q in range(3)]
                    if puff: p[a] += s * puff * (1 - abs(u) * .75) * (1 - abs(v) * .75)
                    ring.append(((x + p[0], y + p[1], z + p[2]), n))
            self.mesh(area, ring, [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(k - 1) for j in range(k - 1)])
    def turned(self, area, rows, n=8, x=0, z=0, top=None, bottom=None, turn=.5, flat=False):
        """A body turned about the upright line through (x, z): rows (y, radius[, area of the strip above it])."""
        ring = lambda y, r: [(x + r * math.sin(2 * math.pi * (i + turn) / n), y, z + r * math.cos(2 * math.pi * (i + turn) / n)) for i in range(n + 1)]
        for row, nxt in zip(rows, rows[1:]):
            y0, r0, y1, r1 = row[0], row[1], nxt[0], nxt[1]; mat = row[2] if len(row) > 2 else area
            if mat is None: continue
            l = math.hypot(y1 - y0, r0 - r1) or 1; out, up = (y1 - y0) / l, (r0 - r1) / l
            if abs(y1 - y0) < 1e-6: out, up = 0, 1 if r1 < r0 else -1
            a, b = ring(y0, r0), ring(y1, r1); way = [(math.sin(2 * math.pi * (i + turn) / n) * out, up, math.cos(2 * math.pi * (i + turn) / n) * out) for i in range(n + 1)]
            if r1 < 1e-5: self.mesh(mat, [*zip(a, way), *zip(b, way)], [(i, i + 1, n + 1 + i) for i in range(n)])
            elif r0 < 1e-5: self.mesh(mat, [*zip(a, way), *zip(b, way)], [(i, n + 1 + i, n + 2 + i) for i in range(n)])
            else: self.mesh(mat, [*zip(a, way), *zip(b, way)], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)])
        for mat, row, s in ((top, rows[-1], 1), (bottom, rows[0], -1)):
            if mat: self.flat(mat, ring(row[0], row[1])[:n], (0, s, 0))
    def rod(self, area, a, b, r, n=6, ends=False, r2=None):
        """A bar from a to b."""
        a, b = Vector(a), Vector(b); d = b - a; l = d.length; q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        was = self.m; self.m = was @ Matrix.Translation(a) @ q
        self.turned(area, [(0, r), (l, r if r2 is None else r2)], n, top=area if ends else None, bottom=area if ends else None); self.m = was
    def flat(self, area, pts, out): self.mesh(area, [(p, out) for p in pts], [(0, i, i + 1) for i in range(1, len(pts) - 1)])
    def sheet(self, area, x, y, z, w, h, out='f'):
        """A flat plate w x h, seen from one side: f front, k back, t from above."""
        p = [(x + a * w / 2, y + b * h / 2, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] if out in 'fk' else [(x + a * w / 2, y, z + b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.flat(area, p, {'f': (0, 0, 1), 'k': (0, 0, -1), 't': (0, 1, 0)}[out])
    def leaf(self, area, root, tip, w, bend=.12):
        """A leaf from root to tip, w wide, bent, seen from above and from below."""
        a, b = Vector(root), Vector(tip); d = b - a; side = d.cross(Vector((0, 1, 0)));
        if side.length < 1e-4: side = Vector((1, 0, 0))
        side = side.normalized() * w / 2; mid = a + d * .55 + Vector((0, bend, 0)); up = side.cross(d).normalized()
        if up.y < 0: up = -up
        for s in (1, -1):
            e = up * .002 * s; c = [a + e, mid - side + e, mid + side + e, b + e]
            self.mesh(area, [(c[0], up * s), (c[1], (up * s - side.normalized() * .4)), (c[2], (up * s + side.normalized() * .4)), (c[3], up * s)], [(0, 1, 2), (1, 3, 2)])
    def finish(self, floor=True, rays=48, reach=.6):
        """Welds equal corners and works out the shade of each: [(area, [(place, normal, shade)], faces)]."""
        out = []; allv, allf = [], []
        for area, (v, f) in self.areas.items():
            seen, verts, num = {}, [], []
            for p, n in v:
                k = tuple(round(c / UNIT) for c in p) + tuple(round(c * 60) for c in n)
                if k not in seen: seen[k] = len(verts); verts.append((p, n))
                num.append(seen[k])
            faces = [t for t in (tuple(num[i] for i in q) for q in f) if len(set(t)) == 3]
            out.append((area, verts, faces)); base = len(allv); allv += [p for p, _ in verts]; allf += [tuple(base + i for i in t) for t in faces]
        tree = BVHTree.FromPolygons(allv, allf); rnd = random.Random(7); ball = []
        while len(ball) < rays:
            q = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
            if .1 < q.length < 1: ball.append(q.normalized())
        done = []
        for area, verts, faces in out:
            # A corner is looked at from a little inside its faces: right on an edge half the rays would start in the neighbour.
            mid = {}
            for t in faces:
                c = (verts[t[0]][0] + verts[t[1]][0] + verts[t[2]][0]) / 3
                for i in t: mid.setdefault(i, []).append(c)
            row = []
            for i, (p, n) in enumerate(verts):
                c = sum(mid.get(i, [p]), Vector()) / max(1, len(mid.get(i, [p]))); d = c - p; d -= n * d.dot(n); q = p + (d.normalized() * min(.03, d.length * .4) if d.length > 1e-6 else d) + n * .004
                free = total = 0
                for way in ball:
                    e = way if way.dot(n) > 0 else -way; k = e.dot(n); total += k; hit = tree.ray_cast(q, e, reach)[3]; lost = 0
                    if hit is not None: lost = 1 - hit / reach
                    if floor and e.y < 0 and q.y + e.y * reach < 0: lost = max(lost, .75 * (1 - q.y / -e.y / reach))
                    free += k * (1 - lost)
                row.append((p, n, max(.42, min(1, .30 + .76 * free / total))))
            done.append((area, row, faces))
        return done

def write(path, pieces):
    """pieces {name: finish()}: one mesh a piece; a corner is 12 bytes (place, normal, shade), extras.areas are its colour
    areas in the order of the corners, with the number of each."""
    pos, idx, acc, nodes, meshes = b'', b'', [], [], []
    for name, areas in pieces.items():
        v = [c for _, row, _ in areas for c in row]; f, base = [], 0
        for _, row, faces in areas: f += [base + i for t in faces for i in t]; base += len(row)
        p = [[round(c / UNIT) for c in q[0]] for q in v]; assert max(abs(c) for q in p for c in q) < 32767 and len(v) < 65536, name
        acc += [dict(bufferView=0, byteOffset=len(pos), componentType=5122, count=len(v), type='VEC3', min=[min(q[k] for q in p) for k in range(3)], max=[max(q[k] for q in p) for k in range(3)]),
                dict(bufferView=0, byteOffset=len(pos) + 8, componentType=5120, normalized=True, count=len(v), type='VEC4'),
                dict(bufferView=1, byteOffset=len(idx), componentType=5123, count=len(f), type='SCALAR')]
        for q, (_, n, s) in zip(p, v): pos += struct.pack('<4h4b', *q, 0, *(round(c * 127) for c in n), round(s * 127))
        idx += struct.pack('<%dH' % len(f), *f)
        nodes.append(dict(mesh=len(meshes), name=name, extras=dict(areas=[[a, len(row)] for a, row, _ in areas])))
        meshes.append(dict(primitives=[dict(attributes=dict(POSITION=len(acc) - 3, _WAY=len(acc) - 2), indices=len(acc) - 1)]))
    idx += b'\0' * (-len(idx) % 4); nodes.append(dict(children=list(range(len(nodes))), scale=[UNIT] * 3)); ext = ['KHR_mesh_quantization']
    out = dict(asset=dict(version='2.0'), extensionsUsed=ext, extensionsRequired=ext, scene=0, scenes=[dict(nodes=[len(nodes) - 1])], nodes=nodes, meshes=meshes, accessors=acc,
               bufferViews=[dict(buffer=0, byteLength=len(pos), byteStride=12, target=34962), dict(buffer=0, byteOffset=len(pos), byteLength=len(idx), target=34963)], buffers=[dict(byteLength=len(pos + idx))])
    t = json.dumps(out, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); w = pos + idx
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(w)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(w), b'BIN\0') + w)

# ------------------------------------------------------------------------------------------------------------- pictures
def sheet(path, pieces, colours, cols=9, size=(1800, 1500), title=None):
    """All the pieces side by side on one picture, each scaled to its cell, coloured by corner (shade times colour)."""
    s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = *size, 100
    s.display_settings.display_device = 'sRGB'; s.view_settings.view_transform = 'Standard'; sh = s.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_cavity = False; sh.show_shadows = True; sh.shadow_intensity = .25; sh.background_type = 'VIEWPORT'; sh.background_color = (.72, .76, .79)
    lin = lambda h: [((c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in (h >> 16 & 255, h >> 8 & 255, h & 255)]
    rows = math.ceil(len(pieces) / cols); W = 1.0
    turn = Euler((math.radians(24), math.radians(-32), 0)).to_matrix()
    for k, (name, areas) in enumerate(pieces.items()):
        pts = [turn @ Vector(c[0]) for _, row, _ in areas for c in row]; lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
        f = .82 * W / max(hi[0] - lo[0], hi[1] - lo[1]); cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
        X, Y = (k % cols + .5) * W, -(k // cols + .5) * W; verts, faces, tint = [], [], []
        for area, row, fs in areas:
            c = lin(colours(name, area)); base = len(verts)
            for p, n, q in row: v = turn @ Vector(p); verts.append(((v.x - cx) * f + X, (v.y - cy) * f + Y, v.z * f)); tint.append((*(min(1, e * q * q * 1.7) for e in c), 1))
            faces += [tuple(base + i for i in t) for t in fs]
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, t in enumerate(tint): a.data[i].color = t
        me.color_attributes.active_color = a; s.collection.objects.link(bpy.data.objects.new(name, me))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'
    cam.data.ortho_scale = max(cols * W, rows * W * size[0] / size[1]); cam.location = (cols * W / 2, -rows * W / 2, 20); cam.data.clip_end = 100
    s.render.filepath = path; bpy.ops.render.render(write_still=True)
