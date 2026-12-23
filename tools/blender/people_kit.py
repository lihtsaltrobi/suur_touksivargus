# B1823: what the scripts of the people share (people.py, people_hair.py, people_wear.py): the joints of person() and ways to
# make faceted surfaces from rows of points. The frame is that of people.py: x to his left, y up, z to the nose.
import math
from mathutils import Vector
from carkit import Geo, tri_count

# ------------------------------------------------------------------------------------------------------ the joints of person()
HIP, SHOULDER, THIGH, UPPER = (.116, .91), (.268, 1.455), .415, .31
LEG, ARM, BEND = .067, .129, .10        # how far a standing leg and arm lean out; the forearm hangs a little forwards, to the grip of `hand` in guns.js
on = lambda p, l, a: (p[0] + l * math.sin(a), p[1] - l * math.cos(a))
KNEE, ELBOW = on(HIP, THIGH, LEG), on(SHOULDER, UPPER, ARM)
def hang(g, joint, lean, bend=0):
    """From where a piece stands on the sheet into the frame of its joint."""
    c, s, cb, sb = math.cos(-lean), math.sin(-lean), math.cos(bend), math.sin(bend); out = []
    for x, y, z in g.verts:
        x -= joint[0]; y -= joint[1]; x, y = x * c - y * s, x * s + y * c
        out.append(Vector((x, y * cb + z * sb, z * cb - y * sb)))
    g.verts = out; return g

# ------------------------------------------------------------------------------------------------------------------ helpers
def mid(ps): return sum((Vector(p) for p in ps), Vector()) / len(ps)
def poly(g, mat, pts, out=None, away=None): g.face([g.add(p) for p in pts], mat, out=out, away=away)
def sweep(g, rows, mats, caps=(None, None), closed=True):
    """A surface through rows of points of one count (a row of one point is a tip). mats: a colour, one for each side, or f(row, side)."""
    pick = mats if callable(mats) else (lambda k, i: mats) if isinstance(mats, str) else lambda k, i: mats[i]
    n = max(len(r) for r in rows)
    for k, (a, b) in enumerate(zip(rows, rows[1:])):
        c = (mid(a) + mid(b)) / 2
        for i in range(n if closed else n - 1):
            j = (i + 1) % n; q = [a[i], a[j]] if len(a) > 1 else [a[0]]
            q += [b[j], b[i]] if len(b) > 1 else [b[0]]
            if len(q) > 2: facet(g, q, pick(k, i), away=c)
    for i, k, cap in ((0, 1, caps[0]), (-1, -2, caps[1])):
        if len(rows[i]) > 2 and cap: poly(g, cap, rows[i], out=mid(rows[i]) - mid(rows[k]))
def facet(g, q, mat, away):
    """Four corners that do not lie in a plane are split along the diagonal that makes the edge stand out."""
    q = [p for i, p in enumerate(q) if (Vector(p) - Vector(q[i - 1])).length > 1e-6]
    if len(q) < 3: return
    if len(q) == 4:
        a, b, c, d = (Vector(p) for p in q); n = (b - a).cross(c - a)
        if n.length > 1e-9 and abs((d - a).dot(n.normalized())) > 2e-4:
            o = Vector(away)
            if ((a + c) / 2 - o).length >= ((b + d) / 2 - o).length: tris = ((a, b, c), (a, c, d))
            else: tris = ((a, b, d), (b, c, d))
            for t in tris:
                if (t[1] - t[0]).cross(t[2] - t[0]).length > 1e-8: poly(g, mat, t, away=away)
            return
    poly(g, mat, q, away=away)
def both(half):
    """Points from the front middle round his left side to the back middle, and back up the other side."""
    return half + [(-x, y, z) for x, y, z in reversed(half) if abs(x) > 1e-6]
def flip(pts): return [(-x, y, z) for x, y, z in pts]
def ground(g):
    """The height z of a surface seen from the front, at x, y."""
    tris = [(f[0], f[i], f[i + 1]) for f, _ in g.faces for i in range(1, len(f) - 1)]
    def at(x, y):
        best = None
        for t in tris:
            (ax, ay, az), (bx, by, bz), (cx, cy, cz) = (g.verts[i] for i in t); d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(d) < 1e-12: continue
            u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d; v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; w = 1 - u - v
            if min(u, v, w) < -1e-6: continue
            z = u * az + v * bz + w * cz; best = z if best is None else max(best, z)
        return best if best is not None else 0
    return at
def band(g, mat, upper, lower, out, lift):
    """A bar between two lines (of as many points) drawn on a surface."""
    P = lambda p, h: (p[0], p[1], out(*p) + h); n = len(upper)
    for i in range(n - 1):
        q = [P(upper[i], lift), P(upper[i + 1], lift), P(lower[i + 1], lift), P(lower[i], lift)]; c = mid(q) - Vector((0, 0, .03)); facet(g, q, mat, c)
        for e in (upper, lower): poly(g, mat, (P(e[i], lift), P(e[i + 1], lift), P(e[i + 1], -.004), P(e[i], -.004)), away=mid([P(upper[i], 0), P(lower[i + 1], 0)]))
    for i, k in ((0, 1), (-1, -2)): poly(g, mat, (P(upper[i], lift), P(lower[i], lift), P(lower[i], -.004), P(upper[i], -.004)), away=P(upper[k], 0))
def ribbon(g, mat, line, width, out, lift):
    """A band along a line drawn on a surface."""
    up, dn = [], []
    for i, (x, y) in enumerate(line):
        a, b = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]; d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); w = width[i] / 2
        up.append((x - d.y * w, y + d.x * w)); dn.append((x + d.y * w, y - d.x * w))
    P = lambda p, h=0: (p[0], p[1], out(*p) + h)
    for i in range(len(line) - 1):
        c = mid([P(up[i]), P(dn[i + 1])]); c.z -= .02
        poly(g, mat, (P(up[i], lift), P(up[i + 1], lift), P(dn[i + 1], lift), P(dn[i], lift)), out=(0, 0, 1))
        for q in (up, dn): poly(g, mat, (P(q[i], lift), P(q[i + 1], lift), P(q[i + 1], -.003), P(q[i], -.003)), away=c)
def ball(g, mat, at, size, n=6, rings=2, turn=0, dark=None, lean=(0, 0)):
    """A chunky knot: a few rings between two tips, each turned half a side against the last. dark: the colour of its lowest band."""
    c = Vector(at); rows = []
    for k in range(rings + 2):
        a = math.pi * k / (rings + 1); r, y = math.sin(a), math.cos(a); w = Vector((lean[0] * y * size[1], y * size[1], lean[1] * y * size[1]))
        if k in (0, rings + 1): rows.append([c + w]); continue
        rows.append([c + w + Vector((size[0] * r * math.sin(t), 0, size[2] * r * math.cos(t))) for t in (2 * math.pi * (i + turn + k * .5) / n for i in range(n))])
    for k, (a, b) in enumerate(zip(rows, rows[1:])):
        m = dark if dark and k == rings else mat
        for i in range(n):
            j = (i + 1) % n
            if len(a) == 1: poly(g, m, (a[0], b[i], b[j]), away=c)
            elif len(b) == 1: poly(g, m, (a[i], a[j], b[0]), away=c)
            else: poly(g, m, (a[i], a[j], b[i]), away=c); poly(g, m, (a[j], b[j], b[i]), away=c)
def merge(g, other, names={}):
    """Adds another piece to g, its colours renamed."""
    n = len(g.verts); g.verts += other.verts; g.faces += [([n + i for i in f], names.get(m, m)) for f, m in other.faces]
def parted(g, at, up):
    """The two sides of a plane through `at`: (below, above it)."""
    at, up = Vector(at), Vector(up).normalized(); low, high = Geo(), Geo()
    for f, mat in g.faces:
        p = [g.verts[i] for i in f]; d = [(v - at).dot(up) for v in p]; d = [0 if abs(x) < 1e-4 else x for x in d]
        for side, to in ((-1, low), (1, high)):
            if all(x * side <= 0 for x in d) and any(x for x in d): continue
            q = []
            for i in range(len(p)):
                j = (i + 1) % len(p)
                if d[i] * side >= 0: q.append(p[i])
                if d[i] * d[j] < 0: q.append(p[i] + (p[j] - p[i]) * (d[i] / (d[i] - d[j])))
            if len(q) > 2 and (side < 0 or any(d)): to.face([to.add(v) for v in q], mat)
    return low, high
