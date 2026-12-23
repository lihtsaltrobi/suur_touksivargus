# B1827: what ships.py and planes.py share. The numbers are in the GAME's frame (x right, y up, bow or nose towards -z, metres).
# In the file a thing is one mesh; its extras say how many corners of its faces each colour area has, in their order (a mesh an
# area was 80 kB of names and numbers). The colour of an area is the game's (public/ships-art.js, ferry-art.js, airport-art.js,
# boats.js, vessel-model.js looks). An area whose name ends in + is only the right half: the game mirrors it at x = 0. Panes are pieces of exactly two triangles each: vessel-model.js lights() makes the lit windows from them.
import math, sys, os, json, struct
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import carkit as kit
from hand import Thing

lerp = lambda a, b, f: tuple(p + (q - p) * f for p, q in zip(a, b))
flip = lambda p: (-p[0], p[1], p[2])
mid0 = lambda p: (0, p[1], p[2])

class Vessel(Thing):
    def face_(self, mat, pts, out=None, away=None):
        """A flat piece; corners that fall together are dropped, so a strip may end in a point."""
        keep = [p for i, p in enumerate(pts) if math.dist(p, pts[i - 1]) > 2e-3]
        if len(keep) > 2: self.poly(mat, keep, out=out, away=away)
    def rows(self, lines, mats):
        """The right side between lines of as many points each (stern to bow); mats: the area between two lines, None for a gap.
        Which way a piece looks follows from its place in the plan, so a side may lean in or out."""
        for a, b, mat in zip(lines, lines[1:], mats):
            if not mat: continue
            for i in range(len(a) - 1): dx, dz = (a[i + 1][k] - a[i][k] + b[i + 1][k] - b[i][k] for k in (0, 2)); self.face_(mat + '+', [a[i], a[i + 1], b[i + 1], b[i]], out=(-dz, 0, dx))
    def end(self, a, b, mat, out):
        """The flat end across the ship between the points a and b of the right side."""
        self.face_(mat, [a, b, flip(b), flip(a)], out=out)
    def deck(self, mat, line, y=None, up=1):
        """A level deck inside the line of the right side."""
        q = [(p[0], p[1] if y is None else y, p[2]) for p in line]; self.face_(mat + '+', [mid0(q[0])] + q + ([mid0(q[-1])] if q[-1][0] > .01 else []), out=(0, up, 0))
    def across(self, mat, line, inner=None):
        """A deck that follows the sheer: from the line to the middle, or to x = inner."""
        for a, b in zip(line, line[1:]):
            i = lambda p: (inner or 0, p[1], p[2]); self.face_(mat + '+', [a, b, i(b), i(a)], out=(0, 1, 0))
    def pane(self, mat, a, b, c, d, u0=0, u1=1, v0=0, v1=1, lift=.08, out=(1, 0, 0)):
        """A pane on the piece a b (its foot) c d (its top), from u0 to u1 along and v0 to v1 up, `lift` metres in front of it."""
        at = lambda u, v: lerp(lerp(a, b, u), lerp(d, c, u), v); q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]
        u, v = [q[1][k] - q[0][k] for k in range(3)], [q[3][k] - q[0][k] for k in range(3)]; n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        l = math.hypot(*n); s = lift / l * (1 if sum(p * o for p, o in zip(n, out)) > 0 else -1); self.poly(mat, [tuple(p[k] + n[k] * s for k in range(3)) for p in q], out=out)
    def windows(self, x, ys, z0, z1, step, w=1.5, h=1.05, mat='pane+', skip=None):
        """Rows of panes on the flat right side at x."""
        for y in ys:
            n = int((z1 - z0) / step)
            for i in range(n + 1):
                z = z0 + i * step
                if not (skip and skip(y, z)): self.poly(mat, [(x, y - h / 2, z - w / 2), (x, y - h / 2, z + w / 2), (x, y + h / 2, z + w / 2), (x, y + h / 2, z - w / 2)], out=(1, 0, 0))
    def block(self, mat, low, high, top=None, bottom=None, skip=()):
        """A block between two outlines of as many corners, seen from above, each [(x, y, z)]; skip: the sides left out."""
        c = tuple(sum(p[k] for p in low + high) / (2 * len(low)) for k in range(3)); n = len(low)
        for i in range(n):
            if i not in skip: j = (i + 1) % n; self.face_(mat, [low[i], low[j], high[j], high[i]], away=c)
        if top: self.face_(top, high, out=(0, 1, 0))
        if bottom: self.face_(bottom, low, out=(0, -1, 0))

rect = lambda w, y, z0, z1, x=0: [(x - w, y, z0), (x + w, y, z0), (x + w, y, z1), (x - w, y, z1)]
def octo(rx, rz, y, x=0, z=0, cut=.42): return [(x + rx * a, y, z + rz * b) for a, b in ((-1, -cut), (-cut, -1), (cut, -1), (1, -cut), (1, cut), (cut, 1), (-cut, 1), (-1, cut))]

def pack(path, unit):
    """The file of an ordinary export written again: a mesh a thing, corners in steps of `unit` metres (KHR_mesh_quantization)."""
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    def read(a):
        a = j['accessors'][a]; v = j['bufferViews'][a['bufferView']]; k, f = (3, 'f') if a['type'] == 'VEC3' else (1, {5123: 'H', 5125: 'I', 5121: 'B'}[a['componentType']])
        return struct.unpack_from('<%d%s' % (a['count'] * k, f), data, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    things = {}
    for node in j['nodes']:
        assert not set(node) - {'mesh', 'name'}, node
        name, area = node['name'].split('_'); q = j['meshes'][node['mesh']]['primitives'][0]; p = [round(v / unit) for v in read(q['attributes']['POSITION'])]
        assert max(map(abs, p)) < 32768, name
        c, f, areas = things.setdefault(name, ([], [], {})); at = len(c); c += [p[i:i + 3] for i in range(0, len(p), 3)]; own = [i + at for i in read(q['indices'])]; f += own; areas[area] = len(own)
    pos, idx, acc, meshes, nodes = b'', b'', [], [], []
    for name, (c, f, areas) in things.items():
        acc.append(dict(bufferView=0, byteOffset=len(pos), componentType=5122, count=len(c), type='VEC3', min=[min(v[k] for v in c) for k in range(3)], max=[max(v[k] for v in c) for k in range(3)]))
        acc.append(dict(bufferView=1, byteOffset=len(idx), componentType=5123, count=len(f), type='SCALAR'))
        pos += b''.join(struct.pack('<4h', *v, 0) for v in c); idx += struct.pack('<%dH' % len(f), *f)
        nodes.append(dict(mesh=len(meshes), name=name, extras=dict(areas=areas))); meshes.append(dict(primitives=[dict(attributes=dict(POSITION=len(acc) - 2), indices=len(acc) - 1)]))
    idx += b'\0' * (-len(idx) % 4); nodes.append(dict(children=list(range(len(nodes))), scale=[unit] * 3)); ext = ['KHR_mesh_quantization']
    out = dict(asset=dict(version='2.0'), extensionsUsed=ext, extensionsRequired=ext, scene=0, scenes=[dict(nodes=[len(nodes) - 1])], nodes=nodes, meshes=meshes, accessors=acc,
               bufferViews=[dict(buffer=0, byteLength=len(pos), byteStride=8, target=34962), dict(buffer=0, byteOffset=len(pos), byteLength=len(idx), target=34963)], buffers=[dict(byteLength=len(pos + idx))])
    t = json.dumps(out, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); w = pos + idx
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(w)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(w), b'BIN\0') + w)
def write(made, unit, tag):
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups = {k + '_': f() for k, f in made.items() if not o.get('only') or k in o['only'].split(',')}; objs = kit.objects_by_material(groups)
    for ob in objs: ob.data.materials.clear()                        # the colours are the game's: no material in the file
    out = os.path.abspath(o['out']); kit.export(objs, out); pack(out, unit)
    full = lambda g: sum((len(f) - 2) * (2 if m.endswith('+') else 1) for f, m in g.faces)
    print(tag, 'STATS', json.dumps({**{k[:-1]: full(g) for k, g in groups.items()}, 'bytes': os.path.getsize(out)}))
