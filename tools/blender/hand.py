# B1826: what a hand holds, made in Blender from code after astra's sheets: the four weapons, the grenade, the drone with its
# bomb and remote, and the food. Made-up designs; no maker's name, badge or lettering anywhere.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/hand.py -- --out public/models/hand.glb
#
# In the file a mesh is <thing>_<area>; public/hand-model.js has the colour of each area, says which pieces go with each bite
# and cuts the bitten end. The numbers are in the GAME's frame (x right, y up, z towards the viewer, metres); P() turns them
# into Blender's. Where each thing lies:
#   weapons   as in guns.js holdGun(): the barrel along -y, the sights to -z; gun() takes (metres behind the muzzle, metres
#             over the bore) and puts the muzzle on guns.js muzzles. Keep MUZZLE the same as there.
#   food      its middle in the palm, upright; the ring, the donut and the pasty stand, their top towards -z
#   grenade   its middle at the origin      bomb   its nose down      drone   its front towards -z, a rotor round its own hub
import math, sys, os, json
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import carkit as kit
from street import Shape

TAU = 2 * math.pi
def ring(n, r, turn=.5): return [(r * math.sin(TAU * (i + turn) / n), r * math.cos(TAU * (i + turn) / n)) for i in range(n)]
def inset(pts, b):
    """The outline moved in by b."""
    area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1])); s = 1 if area > 0 else -1; out = []
    for i, p in enumerate(pts):
        a, c = pts[i - 1], pts[(i + 1) % len(pts)]
        u, v = (p[0] - a[0], p[1] - a[1]), (c[0] - p[0], c[1] - p[1]); lu, lv = math.hypot(*u), math.hypot(*v)
        m, n = (-u[1] / lu * s, u[0] / lu * s), (-v[1] / lv * s, v[0] / lv * s); k = 1 + m[0] * n[0] + m[1] * n[1]
        k = b / max(k, .5); out.append((p[0] + (m[0] + n[0]) * k, p[1] + (m[1] + n[1]) * k))
    return out

class Thing(Shape):
    def poly(self, mat, pts, out=None, away=None):
        """As Shape.poly, but the way round is found from the whole outline: the first corner of a stock is a hollow one."""
        n = [0, 0, 0]; c = [sum(p[k] for p in pts) / len(pts) for k in range(3)]
        for p, q in zip(pts, pts[1:] + pts[:1]):
            for k in range(3): i, j = (k + 1) % 3, (k + 2) % 3; n[k] += (p[i] - c[i]) * (q[j] - c[j]) - (p[j] - c[j]) * (q[i] - c[i])
        if away is not None: out = [a - b for a, b in zip(c, away)]
        if sum(a * b for a, b in zip(n, out)) < 0: pts = list(reversed(pts))
        self.face([self.add((x, -z, y)) for x, y, z in pts], mat)
    def slab(self, mat, pts, w, at, b=0, skip=(), side=None, only=0):
        """The outline pts (u, v) as a plate w thick, its edges cut by b. at(u, v, t) places a point; skip: sides left out;
        side: {number of a side: another material}; only: 1 or -1 draws just the half looking there."""
        n = len(pts); c = tuple(sum(p[k] for p in pts) / n for k in (0, 1)); face = inset(pts, b) if b else pts; rims = []
        e = (lambda *q: [a - o for a, o in zip(at(*q), at(0, 0, 0))])
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
        for s in ((only,) if only else (-1, 1)):
            self.poly(mat, [at(*p, s * w / 2) for p in face], out=e(0, 0, s))
        for i in range(n):
            if i in skip: continue
            j = (i + 1) % n; p, q = pts[i], pts[j]; m = (q[1] - p[1], p[0] - q[0]) if area > 0 else (p[1] - q[1], q[0] - p[0]); l = math.hypot(*m); m = (m[0] / l, m[1] / l)
            own = (side or {}).get(i, mat); a, z = (-w / 2 + b, w / 2 - b)
            if only: a, z = (0, w / 2 - b) if only > 0 else (-w / 2 + b, 0)
            self.poly(own, [at(*p, a), at(*q, a), at(*q, z), at(*p, z)], out=e(m[0], m[1], 0))
            if b:
                for s in ((only,) if only else (-1, 1)):
                    self.poly(mat, [at(*p, s * (w / 2 - b)), at(*q, s * (w / 2 - b)), at(*face[j], s * w / 2), at(*face[i], s * w / 2)], out=e(m[0], m[1], s))
    def tube(self, mat, path, n, r, ends=(0, 0), turn=.5, flat=1):
        """A bar of n sides along the points path; r: its radius, or one for each point; flat: how thin it is across."""
        import mathutils
        V = mathutils.Vector; pts = [V(p) for p in path]; rows = []; ref = None
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            if ref is None: ref = V((0, 0, 1)) if abs(d.z) < .8 else V((1, 0, 0))
            u = d.cross(ref).normalized(); v = u.cross(d).normalized(); k = r[i] if isinstance(r, (list, tuple)) else r
            rows.append([tuple(p + u * a * k + v * b * k * flat) for a, b in ring(n, 1, turn)])
        for i in range(len(rows) - 1): self.strip(mat, rows[i], rows[i + 1], tuple((pts[i] + pts[i + 1]) / 2))
        for on, row, d in ((ends[0], rows[0], pts[0] - pts[1]), (ends[1], rows[-1], pts[-1] - pts[-2])):
            if on: self.poly(on if isinstance(on, str) else mat, row, out=tuple(d))
    def flat(self, mat, pts, out): self.poly(mat, pts, out=out)
    def scaled(self, k, move=(0, 0, 0)):
        """Every point k times as far from the origin, then moved (game's frame)."""
        x, y, z = P0(*move)
        for v in self.verts: v.x, v.y, v.z = v.x * k + x, v.y * k + y, v.z * k + z
        return self
P0 = lambda x, y, z: (x, -z, y)

# ----------------------------------------------------------------------------------------------------------- the weapons
MUZZLE = [(-.32, -.05), (-.68, -.05), (-.89, -.07), (-1.1, -.06)]   # y and z in guns.js
def gun(i, k=1):
    y, z = MUZZLE[i]; return lambda u, v, t: (t, y + u * k, z - v * k)
def barrel(g, at, r, u1, t=0, n=8, mat='ink', nose=.05, rn=None, k=1):
    """An open barrel: a thicker nose with a dark hole in it, then the bar to u1."""
    rn = rn or r * 1.3; o = lambda u, q: [at(u, y, t + x) for x, y in ring(n, q)]; hole = rn * .62; mid = lambda u: at(u, 0, t)
    g.strip(mat, o(0, rn), o(nose, rn if nose < .1 else r), mid(nose / 2)); g.strip(mat, o(0, rn), o(0, hole), mid(.1))
    a, b = o(0, hole), o(.016, hole)                       # the inner wall looks to the axis
    for i in range(n):
        j = (i + 1) % n; m = [(a[i][q] + a[j][q]) / 2 - mid(0)[q] for q in range(3)]; g.poly('hole', [a[i], a[j], b[j], b[i]], out=[-v for v in m])
    g.poly('hole', b, out=[p - q for p, q in zip(mid(0), mid(1))])
    if u1 is not None: g.strip(mat, o(nose, r), o(u1, r), mid((nose + u1) / 2)); g.strip(mat, o(nose, rn), o(nose, r), mid(nose - .1))
def notches(g, at, w, u, v0, v1, n=3, gap=.036, wide=.015, lean=0):
    for s in (-1, 1):
        for i in range(n):
            a = u + i * gap; g.poly('ink', [at(a, v0, s * (w / 2 + .0025)), at(a + wide, v0, s * (w / 2 + .0025)), at(a + wide + lean, v1, s * (w / 2 + .0025)), at(a + lean, v1, s * (w / 2 + .0025))], out=(s, 0, 0))
def sight(g, at, u, v, w=.026, l=.045, h=.028):
    """The amber front sight: a tab with its front corner cut."""
    g.slab('amber', [(u, v), (u + l * .22, v + h), (u + l, v + h), (u + l, v)], w, at, skip=(3,))
def guard(g, at, path, rim=.012, w=.024):
    """The bow round the trigger along path, both ends in the body."""
    a = inset_line(path, rim)
    for i in range(len(path) - 1):
        p, q, r, s = path[i], path[i + 1], a[i + 1], a[i]
        for t in (-1, 1): g.poly('ink', [at(*c, t * w / 2) for c in (p, q, r, s)], out=(t, 0, 0))
        m = ((p[0] + q[0] + r[0] + s[0]) / 4, (p[1] + q[1] + r[1] + s[1]) / 4)
        for c, d in ((p, q), (s, r)): g.poly('ink', [at(*c, -w / 2), at(*d, -w / 2), at(*d, w / 2), at(*c, w / 2)], away=at(*m, 0))
def inset_line(p, b):
    out = []
    for i in range(len(p)):
        a, c = p[max(i - 1, 0)], p[min(i + 1, len(p) - 1)]; d = (c[0] - a[0], c[1] - a[1]); l = math.hypot(*d); out.append((p[i][0] - d[1] / l * b, p[i][1] + d[0] / l * b))
    return out
def trigger(g, at, p, w=.014): g.slab('ink', p, w, at, skip=(len(p) - 1,))
def grip(g, at, pts, w, panel):
    g.slab('ink', pts, w, at, .007, skip=(0,))
    for s in (-1, 1): g.slab('grip', panel, w + .014, at, .004, only=s)

def pistol():
    g = Thing(); at = gun(0, .84)
    barrel(g, at, .036, None, rn=.036, nose=.03)
    g.slab('steel', [(.022, .034), (.040, .050), (.238, .050), (.262, .060), (.418, .060), (.446, .040), (.446, -.034), (.022, -.040)], .100, at, .010)
    sight(g, at, .055, .048); notches(g, at, .100, .305, -.026, .042, lean=.010)
    g.slab('ink', [(.418, .030), (.462, .018), (.476, -.016), (.462, -.042), (.418, -.046)], .070, at)
    grip(g, at, [(.312, -.016), (.440, -.016), (.478, -.196), (.462, -.216), (.386, -.216), (.372, -.200)], .060, [(.350, -.066), (.428, -.066), (.453, -.190), (.392, -.190)])
    guard(g, at, [(.196, -.036), (.196, -.100), (.222, -.124), (.350, -.124)]); trigger(g, at, [(.300, -.038), (.284, -.038), (.276, -.078), (.292, -.096)]); return g

def automatic():
    g = Thing(); at = gun(1); barrel(g, at, .024, .30, rn=.036, nose=.048); sight(g, at, .064, .020, h=.038)
    g.slab('steel', [(.262, .030), (.292, .054), (.735, .054), (.786, .034), (.792, -.040), (.770, -.056), (.284, -.056), (.262, -.034)], .098, at, .011)
    g.slab('cover', [(.312, .040), (.352, .082), (.548, .082), (.596, .040)], .072, at, .008, skip=(3,))
    notches(g, at, .098, .625, -.030, .034, lean=.012)
    g.slab('ink', [(.780, .034), (.850, .026), (.884, .058), (.985, .058), (1.004, .034), (1.004, -.090), (.980, -.110), (.900, -.110), (.862, -.058), (.780, -.050)], .078, at, .010, skip=(9,), side={4: 'steel'})
    grip(g, at, [(.626, -.026), (.732, -.026), (.778, -.180), (.764, -.202), (.690, -.202), (.676, -.186)], .056, [(.660, -.074), (.724, -.074), (.754, -.176), (.696, -.176)])
    guard(g, at, [(.548, -.050), (.548, -.108), (.572, -.130), (.668, -.130)]); trigger(g, at, [(.628, -.054), (.612, -.054), (.604, -.090), (.618, -.108)])
    rows = [[(.420, -.050), (.530, -.050)], [(.412, -.120), (.522, -.128)], [(.388, -.186), (.496, -.206)], [(.352, -.246), (.452, -.276)]]
    sec = lambda p, q, w: [at(*p, -w / 2), at(*q, -w / 2), at(*q, w / 2), at(*p, w / 2)]
    for (a, b), (c, d) in zip(rows, rows[1:]): g.strip('ink', sec(a, b, .058), sec(c, d, .058), at((a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 0))
    g.slab('steel', [(.340, -.240), (.460, -.276), (.453, -.302), (.332, -.266)], .070, at); return g

def shotgun():
    g = Thing(); at = gun(2)
    for t in (-.028, .028): barrel(g, at, .0255, None, t=t, rn=.0275, nose=.69)
    g.slab('ink', [(.045, .012), (.045, .026), (.70, .026), (.70, .012)], .014, at, skip=(0, 2, 3)); sight(g, at, .040, .024, h=.030)
    # the fore-end: three cushions with a shallow valley between them
    sec = lambda q, d: [at(q, -.010, -.050 + d), at(q, -.052, -.053 + d), at(q, -.076 + d, -.034), at(q, -.076 + d, .034), at(q, -.052, .053 - d), at(q, -.010, .050 - d)]
    cuts = [(.40, 0), (.494, 0), (.504, .011), (.514, 0), (.606, 0), (.616, .011), (.626, 0), (.730, 0)]
    rows = [sec(*c) for c in cuts]
    for (c, d), a, b in zip(zip(cuts, cuts[1:]), rows, rows[1:]): g.strip('groove' if c[1] or d[1] else 'wood', a, b, at((c[0] + d[0]) / 2, -.03, 0), open=True)
    g.poly('wood', rows[0], out=(0, -1, 0))
    g.slab('steel', [(.660, .030), (.690, .054), (.862, .054), (.905, .030), (.912, -.052), (.888, -.076), (.690, -.076), (.660, -.050)], .108, at, .012)
    notches(g, at, .108, .745, -.040, .026, lean=.010)
    g.slab('wood', [(.880, .022), (.965, -.018), (1.080, .022), (1.222, .022), (1.240, .000), (1.240, -.150), (1.216, -.172), (1.090, -.160), (.980, -.112), (.885, -.074)], .080, at, .012, skip=(9,), side={4: 'ink'})
    guard(g, at, [(.752, -.070), (.752, -.142), (.890, -.142), (.903, -.070)]); trigger(g, at, [(.838, -.074), (.822, -.074), (.814, -.104), (.828, -.122)]); return g

def sniper():
    g = Thing(); at = gun(3, .935); barrel(g, at, .024, .80, rn=.036, nose=.062); sight(g, at, .068, .020, h=.042)
    g.slab('olive', [(.752, .024), (.778, .052), (1.110, .052), (1.160, .030), (1.170, -.062), (1.140, -.078), (.752, -.060)], .100, at, .010)
    notches(g, at, .100, .985, -.036, .030, lean=.010)
    g.slab('wood', [(.700, -.048), (.722, -.028), (.965, -.040), (.985, -.056), (.985, -.092), (.962, -.112), (.728, -.108), (.700, -.090)], .096, at, .010, skip=(1,))
    g.slab('olive', [(1.140, .022), (1.232, -.014), (1.282, .012), (1.318, .050), (1.500, .050), (1.540, .030), (1.540, -.160), (1.505, -.184), (1.385, -.170), (1.270, -.112), (1.140, -.074)], .082, at, .012, skip=(10,), side={5: 'ink'})
    guard(g, at, [(1.010, -.074), (1.010, -.118), (1.034, -.138), (1.140, -.138), (1.152, -.074)]); trigger(g, at, [(1.098, -.074), (1.082, -.074), (1.074, -.104), (1.088, -.122)])
    o = lambda u, r: [at(u, .150 + y, x) for x, y in ring(8, r)]; m = lambda u: at(u, .150, 0)
    for u0, u1, r, mat in ((.790, .850, .066, 'steel'), (.850, 1.110, .046, 'ink'), (1.110, 1.170, .062, 'steel')): g.strip(mat, o(u0, r), o(u1, r), m((u0 + u1) / 2))
    g.strip('steel', o(.790, .066), o(.794, .050), m(.9)); g.poly('lens', o(.794, .050), out=(0, -1, 0)); g.strip('steel', o(.850, .066), o(.850, .046), m(.7)); g.strip('steel', o(1.110, .062), o(1.110, .046), m(1.3)); g.poly('ink', o(1.170, .062), out=(0, 1, 0))
    for u in (.880, 1.045): g.slab('steel', [(u, .046), (u, .114), (u + .040, .114), (u + .040, .046)], .034, at, skip=(1, 3))
    return g

# ------------------------------------------------------------------------------------------ the grenade, the drone and its things
def grenade():
    g = Thing()
    g.lathe([(0, .058, 'dark'), (.062, .100, 'belt'), (.112, .100, 'green'), (.121, .089, 'green'), (.150, .089, 'green'), (.190, .058, 'collar'), (.212, .046, None)], 8, bottom='dark', top='collar')
    at = lambda u, v, t: (u, v, t)
    g.slab('lever', [(-.046, .206), (-.046, .232), (.052, .232), (.112, .168), (.124, .055), (.090, .168)], .036, at)
    o = [ring(8, r) for r in (.046, .033)]; q = lambda p, z: (p[0] - .012, .150 + p[1], z + .02 * (p[1] / .046))
    for z, s in ((.100, 1), (.090, -1)):
        for i in range(8): j = (i + 1) % 8; g.poly('ring', [q(o[0][i], z), q(o[0][j], z), q(o[1][j], z), q(o[1][i], z)], out=(0, 0, s))
    return g.scaled(1, (0, -.105, 0))
def bomb():
    g = Thing(); g.lathe([(0, .033, 'ink'), (.043, .075, 'ink'), (.106, .095, 'ink'), (.156, .095, 'red'), (.211, .095, 'ink'), (.320, .046, 'ink'), (.403, .034, None)], 8, bottom='ink', top='ink')
    for k in range(4):
        c, s = math.cos(TAU * (k + .5) / 4), math.sin(TAU * (k + .5) / 4); at = lambda u, v, t: (u * c - t * s, v, u * s + t * c)
        g.slab('fin', [(.040, .286), (.120, .344), (.120, .420), (.030, .400)], .012, at, skip=(3,))
    return g.scaled(1.12, (0, -.24, 0))
def drone():
    """1.46 m across with its rotors, as large as the one before; the hubs at (+-.46, .17, +-.43), drone.js rotors."""
    g = Thing(); oct = lambda w, l, y, c=.24: [(x, y, z) for x, z in ((-w / 2 + c * w, -l / 2), (w / 2 - c * w, -l / 2), (w / 2, -l / 2 + c * l), (w / 2, l / 2 - c * l), (w / 2 - c * w, l / 2), (-w / 2 + c * w, l / 2), (-w / 2, l / 2 - c * l), (-w / 2, -l / 2 + c * l))]
    rows = [oct(.246, .290, .138), oct(.365, .412, .191), oct(.365, .412, .246), oct(.286, .343, .316), oct(.164, .219, .348)]
    for a, b, mat in zip(rows, rows[1:], ('belly', 'belly', 'shell', 'shell')): g.strip(mat, a, b, (0, .23, 0))
    g.poly('shell', rows[-1], out=(0, 1, 0)); g.poly('belly', rows[0], out=(0, -1, 0))
    e = .003; band = [(-.206 - e, .200), (-.206 - e, .247), (-.1715 - e, .317), (-.1095, .348 + e), (-.060, .348 + e)]
    for (z0, y0), (z1, y1) in zip(band, band[1:]): g.poly('amber', [(-.022, y0, z0), (.022, y0, z0), (.022, y1, z1), (-.022, y1, z1)], away=(0, .2, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            h = (sx * .354, sz * .331); d = (h[0] * .30, h[1] * .30); l = math.hypot(*h); n = (-h[1] / l, h[0] / l)
            sec = lambda p, w, y0, y1: [(p[0] + n[0] * a, y, p[1] + n[1] * a) for a, y in ((-w, y0), (w, y0), (w, y1), (-w, y1))]
            g.strip('belly', sec(d, .044, .182, .236), sec(h, .031, .196, .236), ((d[0] + h[0]) / 2, .21, (d[1] + h[1]) / 2))
            g.lathe([(.190, .044, 'belly'), (.202, .055, 'belly'), (.268, .055, 'belly'), (.276, .040, None)], 6, x=h[0], z=h[1], top='belly', bottom='belly')
        # a skid: a runner and its two legs, each a bar of four sides
        x0, x1 = sx * .120, sx * .205; run = [(x0, .175, -.090), (x1, .020, -.158), (x1, .008, -.135), (x1, .008, .135), (x1, .020, .158), (x0, .175, .090)]
        g.tube('belly', [run[0], run[1], run[4], run[5]], 4, .017)
    g.box('belly', 0, .098, -.115, .100, .080, .090); cz = -.160; cy = .098
    g.lathe_z = None; o = lambda r, z: [(x, cy + y, z) for x, y in ring(8, r)]
    g.strip('ink', o(.034, cz), o(.031, cz - .016), (0, cy, cz)); g.poly('ink', o(.031, cz - .016), out=(0, 0, -1)); g.poly('lens', o(.021, cz - .019), out=(0, 0, -1))
    return g.scaled(1.3, (0, -.22, 0))
def rotor():
    """One two-bladed rotor round its hub, turned by the game."""
    g = Thing(); pts = [(.034, -.016), (.075, -.033), (.166, -.027), (.166, .027), (.075, .033), (.034, .016)]
    for s in (-1, 1):
        at = lambda u, v, t: (s * u, .010 + t + v * .10, v)
        g.slab('blade', pts, .010, at, skip=(2, 5)); g.slab('amber', [(.166, -.027), (.203, -.014), (.203, .018), (.166, .027)], .010, at, skip=(3,))
    g.lathe([(-.012, .043, 'shell'), (.024, .043, 'shell'), (.034, .028, None)], 6, top='shell'); return g.scaled(1.3)
def remote():
    g = Thing(); at = lambda u, v, t: (u, t, v)
    half = [(.080, -.086), (.116, -.066), (.134, .070), (.112, .092), (.086, .086), (.058, .024)]
    pts = half + [(-x, z) for x, z in reversed(half)]
    g.slab('shell', pts, .050, at, .011)
    for s in (-1, 1):
        g.poly('ink', [(s * .076 + a, .0275, -.022 + b) for a, b in ring(8, .032)], out=(0, 1, 0)); g.lathe([(.027, .009, 'ink'), (.052, .010, 'amber'), (.060, .018, 'amber'), (.069, .013, None)], 5, x=s * .076, z=-.022, top='amber')
    scr = lambda w, d, y: [(a * w / 2, y, -.044 + b * d / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    g.poly('ink', scr(.080, .050, .027), out=(0, 1, 0)); g.poly('screen', scr(.066, .037, .029), out=(0, 1, 0)); return g.scaled(1.3)

# ------------------------------------------------------------------------------------------------------------------- the food
def seeds(g, mat, spots, l, w, h):
    """Low bricks lying on a surface: (point, way up, way along)."""
    import mathutils
    V = mathutils.Vector
    for p, up, along in spots:
        p, u = V(p), V(up).normalized(); a = (V(along) - u * V(along).dot(u)).normalized(); b = u.cross(a)
        low, top = ([tuple(p + a * s * l * k + b * t * w * k + u * y) for s, t in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))] for k, y in ((1, -.002), (.72, h)))
        g.strip(mat, low, top, tuple(p)); g.poly(mat, top, out=tuple(u))
def stack(patties):
    g = Thing(); n = 9
    g.lathe([(0, .078, 'bun'), (.020, .089, 'bun'), (.032, .086, None)], n, bottom='bun'); y = .031
    for k in range(patties):
        g.lathe([(y, .086, 'patty'), (y + .034, .087, None)], n)
        c, d = ([(q * math.sin(TAU * (i + .5) / n), q * math.cos(TAU * (i + .5) / n)) for i in range(n)] for q in (.0895, .083))
        g.strip('cheese', [(x, y + .033, z) for x, z in c], [(x, y + .042, z) for x, z in d], (0, y, 0))
        for i in ((0, 2, 4, 6) if k else (1, 3, 5, 8)):              # its four corners hang down
            a, b = c[i], c[(i + 1) % n]; m = ((a[0] + b[0]) / 2 * 1.12, (a[1] + b[1]) / 2 * 1.12); g.poly('cheese', [(a[0], y + .035, a[1]), (b[0], y + .035, b[1]), (m[0], y + .007, m[1])], out=(m[0], 0, m[1]))
        y += .041
    g.lathe([(y, .084, 'tomato'), (y + .018, .083, None)], n); y += .018
    a = [(.079 * math.sin(TAU * i / n), y + .012, .079 * math.cos(TAU * i / n)) for i in range(n)]; low = [(p[0], y - .001, p[2]) for p in a]
    o = [((.086 if i % 2 else .102) * math.sin(TAU * i / (2 * n)), y + (.012 if i % 2 else -.004), (.086 if i % 2 else .102) * math.cos(TAU * i / (2 * n))) for i in range(2 * n)]
    for i in range(n):
        p, q, r, s = o[2 * i], o[2 * i + 1], o[(2 * i + 2) % (2 * n)], (i + 1) % n
        for edge, up in ((a, 1), (low, -1)):
            for t in ([edge[i], p, q], [edge[i], q, edge[s]], [edge[s], q, r]): g.poly('lettuce', t, out=(0, up, 0))
    y += .010; g.lathe([(y, .085, 'bun'), (y + .026, .083, 'bun'), (y + .048, .064, 'bun'), (y + .058, .036, None)], n, top='bun')
    seeds(g, 'seed', [((0, y + .057, .012), (0, 1, 0), (1, 0, .4))] + [((.057 * math.sin(a), y + .0515, .057 * math.cos(a)), (.5 * math.sin(a), 1, .5 * math.cos(a)), (math.cos(a + .5), 0, -math.sin(a + .5))) for a in ((.75, 2.0, 3.6, 5.1) if patties > 1 else (.9, 3.0, 5.1))], .017, .011, .005)
    return g
def burger(): return stack(1).scaled(1.36, (0, -.10, 0))
def double(): return stack(2).scaled(1.32, (0, -.12, 0))
def rect(w, d, c, y, z=0): return [(x, y, z + v) for x, v in ((-w / 2 + c, -d / 2), (w / 2 - c, -d / 2), (w / 2, -d / 2 + c), (w / 2, d / 2 - c), (w / 2 - c, d / 2), (-w / 2 + c, d / 2), (-w / 2, d / 2 - c), (-w / 2, -d / 2 + c))]
def tilted(g, mat, x, z, y0, y1, w, lean, top=None):
    """A stick w x w from y0 to y1, leaning (x, z) a metre."""
    a, b = ([(x + lean[0] * (y - y0) + s * w / 2, y, z + lean[1] * (y - y0) + t * w / 2) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y in (y0, y1))
    g.strip(mat, a, b, (x + lean[0] * (y1 - y0) / 2, (y0 + y1) / 2, z + lean[1] * (y1 - y0) / 2)); g.poly(top or mat, b, out=(0, 1, 0))
def fries():
    g = Thing(); f = lambda w, d, y: [(-w / 2, y, -d / 2), (w / 2, y, -d / 2), (w / 2, y, d / 2), (-w / 2, y, d / 2)]
    a = f(.142, .078, 0); m = .100
    for s in (-1, 1):                                                # the front and the back, their lips dipped in the middle
        z0, z1 = s * .039, s * .0505; lip = [(-.090, .147), (-.034, m), (.034, m), (.090, .147)]; zz = lambda y: z0 + (z1 - z0) * y / .147
        g.poly('carton', [(-.071, 0, z0), (.071, 0, z0)] + [(x, y, zz(y)) for x, y in reversed(lip)], out=(0, 0, s)); g.poly('inside', [(-.074, .02, zz(.02) - s * .004), (.074, .02, zz(.02) - s * .004)] + [(x, y, zz(y) - s * .004) for x, y in reversed(lip)], out=(0, 0, -s))
        g.poly('carton', [(s * .071, 0, -.039), (s * .071, 0, .039), (s * .090, .147, .0505), (s * .090, .147, -.0505)], out=(s, 0, 0)); g.poly('inside', [(s * .072, .02, -.037), (s * .072, .02, .037), (s * .087, .147, .0465), (s * .087, .147, -.0465)], out=(-s, 0, 0))
    g.poly('carton', a, out=(0, -1, 0)); g.poly('inside', f(.150, .080, .062), out=(0, 1, 0))
    for x, z, h, lx, lz in FRIES: tilted(g, 'fry', x, z, .060, h, .0235, (lx, lz), 'tip')
    return g.scaled(1.25, (0, -.115, 0))
# From the first one eaten to the last: x, z, its top, how it leans. hand-model.js has the same order (eaten).
FRIES = [(.004, -.018, .224, .02, -.02), (-.024, -.020, .207, -.06, -.05), (.036, -.019, .212, .09, -.05), (-.047, .004, .194, -.16, 0), (.052, .006, .186, .18, .02), (.022, .016, .179, .05, .08), (-.022, .018, .172, -.05, .08), (0, .020, .150, 0, .10), (.030, .000, .164, .10, 0)]
def cup():
    """The lid is there until the first sip; the drink and the inside show then, and sink (hand-model.js level)."""
    g = Thing(); n = 10; g.lathe([(0, .052, 'paper'), (.049, .0595, None)], n, bottom='paper'); g.lathe([(.049, .063, 'sleeve'), (.116, .0735, None)], n); g.lathe([(.116, .0733, 'paper'), (.157, .077, None)], n)
    g.lathe([(.157, .0845, 'lid'), (.178, .081, 'lid'), (.181, .069, 'lid'), (.206, .063, None)], n, top='lid'); g.flat('slot', [(-.015, .2075, .038), (.015, .2075, .038), (.015, .2075, .048), (-.015, .2075, .048)], (0, 1, 0)); inside(g, n, .157, .077, .0715, .130)
    return g.scaled(1.05, (0, -.105, 0))
def inside(g, n, y, r0, r1, low):
    """The rim, the wall down to the drink and the drink, whose edge the game lowers."""
    o = lambda yy, r: [(r * math.sin(TAU * (i + .5) / n), yy, r * math.cos(TAU * (i + .5) / n)) for i in range(n)]; a, b, c = o(y, r0), o(y, r1), o(low, r1 - .002)
    for i in range(n):
        j = (i + 1) % n; g.poly('rim', [a[i], a[j], b[j], b[i]], out=(0, 1, 0)); g.poly('inside', [b[i], b[j], c[j], c[i]], out=(-b[i][0] - b[j][0], 0, -b[i][2] - b[j][2]))
    g.poly('drink', c, out=(0, 1, 0))
def soda():
    g = Thing(); n = 10; g.lathe([(0, .051, 'berry'), (.147, .072, None)], n, bottom='berry'); g.lathe([(.147, .079, 'lid'), (.166, .076, 'lid'), (.172, .066, None)], n, top='lid'); inside(g, n, .147, .072, .067, .125)
    g.tube('straw', [(.004, .02, 0), (.022, .226, 0), (.078, .250, 0)], 6, .0085, ends=(0, 'berry')); return g.scaled(1.2, (0, -.115, 0))
def bottle(g, n, rows, cap, high):
    """rows with the areas low, label, mid and high: the game pales mid and high as the bottle empties. An open neck under the cap."""
    g.lathe(rows, n, bottom='low'); y, r = rows[-1][:2]; g.lathe([(y - .003, r * .72, None), (y - .0029, r, None)], n, top='mouth'); g.lathe(cap, n, top='cap'); return g
def icetea(): return bottle(Thing(), 9, [(0, .059, 'low'), (.018, .072, 'low'), (.052, .0725, 'label'), (.122, .0725, 'mid'), (.158, .072, 'high'), (.199, .039, 'high'), (.212, .036, None)], [(.209, .045, 'cap'), (.239, .045, 'cap'), (.244, .039, None)], 0).scaled(1.3, (0, -.15, 0))
def beer(): return bottle(Thing(), 9, [(0, .049, 'low'), (.014, .059, 'low'), (.054, .0595, 'label'), (.143, .0595, 'mid'), (.184, .059, 'high'), (.215, .035, 'high'), (.291, .026, None)], [(.288, .032, 'cap'), (.306, .032, 'cap'), (.310, .027, None)], 0).scaled(1.3, (0, -.17, 0))
def handle(g, mat, x, y0, y1, out, w, d, c):
    """An open handle of a cup at its right: a strap w thick, d wide, its outer corners cut by c."""
    path = [(x, y1), (x + out - c, y1), (x + out, y1 - c), (x + out, y0 + c), (x + out - c, y0), (x, y0)]; at = lambda u, v, t: (u, v, t); a = inset_line(path, -w)
    a[0], a[-1] = (x, y1 - w), (x, y0 + w)
    for i in range(5):
        p, q, r, s = path[i], path[i + 1], a[i + 1], a[i]; m = (sum(k[0] for k in (p, q, r, s)) / 4, sum(k[1] for k in (p, q, r, s)) / 4, 0)
        for t in (-1, 1): g.poly(mat, [(*k, t * d / 2) for k in (p, q, r, s)], out=(0, 0, t))
        for k, l in ((p, q), (s, r)): g.poly(mat, [(*k, -d / 2), (*l, -d / 2), (*l, d / 2), (*k, d / 2)], away=m)
def glass():
    g = Thing(); n = 9; g.lathe([(0, .079, 'metal'), (.008, .079, 'metal'), (.024, .066, 'metal'), (.096, .0725, None)], n, bottom='metal')
    g.lathe([(.096, .0705, 'tea'), (.174, .0742, 'glass'), (.206, .0757, None)], n); inside(g, n, .206, .0757, .0705, .174)
    handle(g, 'metal', .070, .045, .150, .058, .014, .020, .014); return g.scaled(1.0, (0, -.10, 0))
def pasty():
    """Standing on its straight edge, its top towards -z."""
    g = Thing(); r, n = .130, 10; p = lambda q, rr, z: (rr * math.cos(q), rr * math.sin(q), -z)
    f = [math.pi * i / (2 * n) for i in range(2 * n + 1)]; rim = [r if i % 2 else r - .009 for i in range(2 * n + 1)]
    low, up = [p(a, k, 0) for a, k in zip(f, rim)], [p(a, k, .030 if i % 2 else .022) for i, (a, k) in enumerate(zip(f, rim))]; inn = [p(a, r - .028, .022) for a in f[::2]]; mid = [p(a, .066, .066) for a in f[::2]]
    c = (0, .04, -.01); g.strip('crimp', low, up, c, open=True)
    for i in range(n):
        a, b, d = up[2 * i], up[2 * i + 1], up[2 * i + 2]; e, h = inn[i], inn[i + 1]
        for t in ([a, b, e], [b, h, e], [b, d, h]): g.poly('crimp', t, out=(0, 0, -1))
    g.strip('dough', inn, mid, c, open=True)
    g.poly('dough', [mid[0], mid[1], mid[2], mid[3], (.030, .040, -.080)], out=(0, 0, -1)); g.poly('dough', [*mid[3:8], (-.030, .040, -.080), (.030, .040, -.080)], out=(0, 0, -1)); g.poly('dough', [*mid[7:11], (-.030, .040, -.080)], out=(0, 0, -1)); g.poly('dough', [mid[0], (.030, .040, -.080), (-.030, .040, -.080), mid[10]], out=(0, 0, -1))
    edge = [low[0], up[0], inn[0], mid[0], mid[10], inn[10], up[20], low[20]]; g.poly('dough', edge, out=(0, -1, 0)); g.poly('dough', low, out=(0, 0, 1))
    for x in (-.024, .024):
        d, e = (math.cos(math.radians(52)), math.sin(math.radians(52))), .006; m = (x, .048); z = -.0855
        g.poly('vent', [(m[0] - d[0] * .021, m[1] - d[1] * .021, z), (m[0] + d[1] * e, m[1] - d[0] * e, z), (m[0] + d[0] * .021, m[1] + d[1] * .021, z), (m[0] - d[1] * e, m[1] + d[0] * e, z)], out=(0, 0, -1))
    return g.scaled(1.4, (0, -.085, .04))
def fishes(g, x, y, z, turn, l, w, h, up, down, eye=None, fin=None, pitch=0):
    """A fish lying nose left: four stations of a four-sided section and a fork. up and down: the areas of its back and belly."""
    c, s = math.cos(turn), math.sin(turn); at = lambda u, v, t: (x + (u - l / 2) * c + t * s, y + v + (u - l / 2) * pitch, z - (u - l / 2) * s + t * c)
    st = [(0, .10, .12), (.10, .55, .60), (.30, 1, 1), (.62, .80, .80), (.84, .20, .24)]; rows = [[at(u * l, h / 2 + h * k / 2, 0), at(u * l, h / 2, w * q / 2), at(u * l, h / 2 - h * k / 2, 0), at(u * l, h / 2, -w * q / 2)] for u, q, k in st]
    for i in range(len(st) - 1):
        m = at((st[i][0] + st[i + 1][0]) / 2 * l, h / 2, 0)
        for j in range(4): k = (j + 1) % 4; g.poly(up if j in (0, 3) else down, [rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]], away=m)
    g.poly(down, rows[0], out=(-c, 0, s)); fin = fin or up
    a, b, d = at(.82 * l, h / 2 + .003, 0), at(l, h * .75, w * .5), at(l, h * .75, -w * .5); m = at(.93 * l, h * .62, 0)
    for t in ([a, b, m], [a, m, d]): g.poly(fin, t, out=(0, 1, 0)); g.poly(fin, [(p[0], p[1] - .003, p[2]) for p in t], out=(0, -1, 0))
    if eye:
        e = lambda u, v, t: at(u * l, h / 2 + v * h, t * w); g.poly(eye, [e(.105, .10, .30), e(.150, .10, .37), e(.150, .27, .22), e(.105, .27, .15)], away=at(.12 * l, 0, -.01))
def sandwich():
    g = Thing(); a, b = rect(.228, .158, .020, 0), rect(.228, .158, .020, .030); g.strip('rye', a, b, (0, .015, 0)); g.poly('rye', b, out=(0, 1, 0)); g.poly('rye', a, out=(0, -1, 0))
    fishes(g, -.006, .031, .008, .10, .190, .036, .028, 'back', 'belly', 'eye'); fishes(g, .010, .031, .050, .10, .190, .036, .028, 'back', 'belly', 'eye')
    for x, z in ((-.052, -.036), (.024, -.040)):                    # leaning on the fish
        q = lambda r, y: [(x + r * math.sin(TAU * (i + .5) / 8), y - .30 * r * math.cos(TAU * (i + .5) / 8), z + r * math.cos(TAU * (i + .5) / 8)) for i in range(8)]
        g.strip('egg', q(.036, .036), q(.036, .050), (x, .04, z)); g.poly('egg', q(.036, .050), out=(0, 1, 0)); g.poly('yolk', q(.021, .052), out=(0, 1, 0))
    leaf = lambda p, q, w: g.poly('dill', [p, (p[0] + (q[0] - p[0]) * .5 + w, p[1] + .007, p[2] + (q[2] - p[2]) * .5), q, (p[0] + (q[0] - p[0]) * .5 - w, p[1] + .007, p[2] + (q[2] - p[2]) * .5 + .004)], out=(0, 1, 0))
    for k in range(3):
        z = -.052 + k * .016; x = -.012 + k * .004
        for s in (-1, 1): leaf((x, .068, z), (x + s * (.034 - k * .005), .078, z + .020), .003)
    leaf((-.014, .066, -.062), (.002, .072, .022), .003); return g.scaled(1.22, (0, -.045, 0))
def sweets():
    g = Thing(); r = lambda w, d, y: [(-w / 2, y, -d / 2), (w / 2, y, -d / 2), (w / 2, y, d / 2), (-w / 2, y, d / 2)]; rows = [r(.166, .098, 0), r(.136, .081, .078), r(.158, .098, .092), r(.154, .094, .109)]
    for a, b, y in zip(rows, rows[1:], (.04, .085, .1)): g.strip('paper', a, b, (0, y, 0))
    g.poly('paper', rows[0], out=(0, -1, 0)); g.poly('fold', [(-.0835, .001, .0500), (.030, .001, .0500), (-.066, .072, .0428)], out=(0, 0, 1))
    a, b = r(.146, .086, .109), r(.134, .076, .080); g.strip('paper', rows[3], a, (0, .0, 0))
    for i in range(4): j = (i + 1) % 4; g.poly('fold', [a[i], a[j], b[j], b[i]], out=(-a[i][0] - a[j][0], 0, -a[i][2] - a[j][2]))
    g.poly('fold', b, out=(0, 1, 0))
    for (x, z, y, lean, dz), mat in zip(SWEETS, ('red', 'blue', 'yellow', 'blue', 'red')):
        k = math.sqrt(1 + lean * lean + dz * dz); at = lambda u: (x + lean * u / k, y + u / k, z + dz * u / k)
        g.tube(mat, [at(0), at(.024), at(.044)], 6, [.021, .0215, .008]); w = [(at(.043)[0], at(.043)[1], at(.043)[2])]
        # the twist: a fan, seen from both sides
        p, q = at(.040), at(.074); s = .020; fan = [(p[0] - .005, p[1], p[2]), (p[0] + .005, p[1], p[2]), (q[0] + s, q[1] - lean * s, q[2]), (q[0] - s, q[1] + lean * s, q[2])]; top = [fan[3], (q[0], q[1] - .008, q[2] + .010), fan[2]]
        g.poly(mat, [fan[0], fan[1], fan[2], top[1], fan[3]], out=(0, 0, 1)); g.poly(mat, [(v[0], v[1], v[2] - .005) for v in fan], out=(0, 0, -1)); g.poly(mat, [fan[3], top[1], fan[2], (fan[2][0], fan[2][1], fan[2][2] - .005), (fan[3][0], fan[3][1], fan[3][2] - .005)], out=(0, 1, 0))
    return g.scaled(1.25, (0, -.115, 0))
# Red, blue, yellow, blue, red, from the first one eaten: x, z, foot, how they lean.
SWEETS = [(-.046, -.012, .092, -.30, -.1), (.022, -.020, .096, .12, -.2), (.000, .020, .078, .02, .1), (-.018, -.018, .090, -.10, -.2), (.046, .000, .090, .32, 0)]
def icecream():
    g = Thing(); n = 8; g.lathe([(0, .004, 'cone'), (.140, .052, None)], n)
    for i, (y, r, h, mat) in enumerate(((.161, .064, .052, 'vanilla'), (.223, .060, .052, 'berry'), (.286, .054, .050, 'mint'))):
        g.lathe([(y - .030, r * .72, mat), (y - .010, r, mat), (y + .020, r * .90, mat), (y + h * .84, r * .48, None)], n, x=(-.004, .004, 0)[i], turn=.5 * i, top=mat, bottom=mat)
    return g.scaled(1.3, (0, -.17, 0))
def tyre(g, n, section, mats):
    """A ring standing in the plane x y: section [(z, r)] and the area of each strip after it (None: left out)."""
    rows = [[(r * math.sin(TAU * i / n), r * math.cos(TAU * i / n), -z) for i in range(n)] for z, r in section]
    m = (sum(z for z, _ in section) / len(section), sum(r for _, r in section) / len(section))
    for k, mat in enumerate(mats):
        a, b = rows[k], rows[(k + 1) % len(rows)]
        for i in range(n):
            j = (i + 1) % n; q = TAU * (i + .5) / n
            if mat: g.poly(mat, [a[i], a[j], b[j], b[i]], away=(m[1] * math.sin(q), m[1] * math.cos(q), -m[0]))
def ring_():
    g = Thing(); n = 12; tyre(g, n, [(0, .063), (0, .093), (.027, .106), (.054, .100), (.066, .078), (.046, .049)], ['crust'] * 6)
    seeds(g, 'seed', [((r * math.sin(a), r * math.cos(a), -(.0645 if r < .083 else .0605)), (.25 * math.sin(a), .25 * math.cos(a), -1), (math.cos(a + t), -math.sin(a + t), 0)) for a, r, t in ((.2, .078, .3), (.95, .088, -.4), (1.6, .076, .2), (2.35, .086, .5), (3.0, .077, -.2), (3.75, .088, .3), (4.4, .076, -.5), (5.1, .087, .1), (5.75, .077, .4))], .019, .011, .006)
    return g.scaled(1.36, (0, 0, .045))
def donut():
    g = Thing(); n = 12; tyre(g, n, [(.029, .034), (0, .045), (0, .077), (.018, .091), (.045, .098), (.070, .086)], ['dough', 'dough', 'dough', 'dough', None, None])
    at = lambda i, z, r: (r * math.sin(TAU * i / n), r * math.cos(TAU * i / n), -z); drip = [.050, .030, .046, .050, .026, .048, .034, .050, .044, .028, .050, .040]
    rows = [[at(i, drip[i], .1025 if drip[i] > .04 else .100) for i in range(n)], [at(i, .074, .090) for i in range(n)], [at(i, .092, .063) for i in range(n)], [at(i, .074, .037) for i in range(n)], [at(i, .029, .034) for i in range(n)]]
    for a, b in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % n; q = TAU * (i + .5) / n; g.poly('icing', [a[i], a[j], b[j], b[i]], away=(.068 * math.sin(q), .068 * math.cos(q), -.045))
    for k, (a, r, t) in enumerate(((.4, .068, .7), (1.5, .062, -.6), (2.7, .070, .4), (3.9, .062, 1.2), (5.2, .068, -.3))): seeds(g, ('gold', 'sky', 'cream')[k % 3], [((r * math.sin(a), r * math.cos(a), -.089), (.15 * math.sin(a), .15 * math.cos(a), -1), (math.cos(a + t), -math.sin(a + t), 0))], .027, .009, .007)
    return g.scaled(1.36, (0, 0, .062))
def roll():
    g = Thing(); g.lathe([(0, .082, 'dough'), (.014, .092, 'dough'), (.061, .092, 'dough'), (.078, .078, 'dough'), (.092, .012, None)], 10, bottom='dough', top='dough')
    n = 20; hill = lambda r: .096 - .014 * (r / .078) if r < .078 else .082 - .020 * (r - .078) / .012; pts = []
    for i in range(n + 1):
        t = i / n; r = .008 + .076 * t ** .9; a = .6 + TAU * 2.25 * t ** .8; pts.append((r, a, .011 - .004 * t))
    q = lambda r, a, y: (r * math.sin(a), y, r * math.cos(a)); w = .0085
    for (r, a, h), (s, b, k) in zip(pts, pts[1:]):
        A, B, C, D = q(r - w * .8, a, hill(max(0, r - w)) + h), q(r + w, a, hill(r + w) + h * .8), q(s + w, b, hill(s + w) + k * .8), q(max(0, s - w * .8), b, hill(max(0, s - w)) + k)
        low = lambda p: (p[0], p[1] - .015, p[2]); m = ((A[0] + C[0]) / 2, A[1] - .01, (A[2] + C[2]) / 2)
        g.poly('cinnamon', [A, B, C, D], out=(0, 1, 0)); g.poly('cinnamon', [B, C, low(C), low(B)], away=m); g.poly('cinnamon', [A, D, low(D), low(A)], away=m)
    return g.scaled(1.2, (0, -.055, 0))
def tray(g, w0, d0, w1, d1, y, c, floor, rim, areas):
    a, b, i, f = rect(w0, d0, c, 0), rect(w1, d1, c * 1.1, y), rect(w1 - 2 * rim, d1 - 2 * rim, c, y), rect(w0 - rim, d0 - rim, c * .9, floor); wall, inn = areas
    g.strip(wall, a, b, (0, y / 2, 0)); g.poly(wall, a, out=(0, -1, 0))
    for k in range(8):
        j = (k + 1) % 8; g.poly(wall, [b[k], b[j], i[j], i[k]], out=(0, 1, 0)); g.poly(inn, [i[k], i[j], f[j], f[k]], out=(-i[k][0] - i[j][0], .0, -i[k][2] - i[j][2]))
    g.poly(inn, f, out=(0, 1, 0))
def fish():
    """Three fish on their paper and a wedge of lemon, which goes first (hand-model.js eaten)."""
    g = Thing(); tray(g, .274, .175, .316, .217, .050, .033, .006, .005, ('paper', 'fold'))
    for x, y, z, t in FISH: fishes(g, x, y, z, t, .262, .058, .046, 'fish', 'fish', 'eye', 'fin')
    n = 6; q = [(math.pi * i / n) for i in range(n + 1)]; at = lambda r, a, t: (.092 + r * math.cos(a) * .94 + t * .30, .016 + r * math.sin(a) * .9 + t * .45, .070 - r * math.cos(a) * .34 + t * .84 - r * math.sin(a) * .42)
    a, b = [at(.050, k, -.009) for k in q], [at(.050, k, .009) for k in q]; g.strip('rind', a, b, at(0, 1.5, 0), open=True); g.poly('rind', b, out=(.3, .45, .84)); g.poly('rind', a, out=(-.3, -.45, -.84))
    for k in range(3): m = math.pi * (k + .5) / 3; g.poly('pith', [at(.008, m, .0115), at(.040, m - .42, .0115), at(.040, m + .42, .0115)], out=(.3, .45, .84))
    return g.scaled(1.1, (0, -.055, 0))
FISH = [(-.010, .034, -.004, .26), (-.008, .008, .044, .20), (.004, .010, -.052, .14)]
def bowl():
    g = Thing(); n = 10; g.lathe([(0, .064, 'blue'), (.051, .106, 'blue'), (.110, .124, None)], n, bottom='blue'); inside(g, n, .110, .124, .114, .097)
    for (x, z, w), mat, a in zip(LUMPS, ('salmon', 'potato', 'salmon', 'potato'), (.4, .9, 1.2, .2)):
        c, s = math.cos(a), math.sin(a); lo, hi = ([(x + (u * c - v * s) * k * w / 2, y, z + (u * s + v * c) * k * w / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for k, y in ((1, .092), (.9, .114))); g.strip(mat, lo, hi, (x, .1, z)); g.poly(mat, hi, out=(0, 1, 0))
    for x, z, a in ((-.052, .038, .5), (.036, .062, 2.2), (.002, -.058, 3.9)):
        for t in (-.6, 0, .6): d = (math.sin(a + t), math.cos(a + t)); g.poly('dill', [(x - d[1] * .003, .0995, z + d[0] * .003), (x + d[0] * .034, .103, z + d[1] * .034), (x + d[1] * .003, .0995, z - d[0] * .003)], out=(0, 1, 0))
    g.tube('spoon', [(.040, .045, -.026), (.132, .205, -.046), (.140, .216, -.048)], 4, [.013, .015, .008], ends=(0, 1), flat=.55); return g.scaled(1.1, (0, -.065, 0))
LUMPS = [(-.040, -.028, .040), (.030, -.012, .033), (.008, .038, .040), (-.022, .010, .030)]
def pizza():
    g = Thing(); L, W, n = .258, .097, 4; arc = [(-W + 2 * W * i / n) for i in range(n + 1)]; back = lambda x: -.116 - .018 * (1 - (x / W) ** 2); tip = L - .134 - .0
    edge = [(x, back(x)) for x in arc]; T = (0, tip); y0, y1, y2 = 0, .022, .030
    g.poly('crust', [(x, y0, z) for x, z in edge] + [(T[0], y0, T[1])], out=(0, -1, 0)); g.poly('cheese', [(x, y2, z) for x, z in edge] + [(T[0], y2, T[1])], out=(0, 1, 0))
    for s, p in ((-1, edge[0]), (1, edge[-1])):                     # the cheese runs over the cut in two folds
        o = lambda t, y: (p[0] + (T[0] - p[0]) * t, y, p[1] + (T[1] - p[1]) * t); lows = [(0, .022), (.22, .012), (.45, .021), (.70, .010), (1, .021)]; out = (s, 0, .35)
        g.poly('crust', [o(0, y0), o(1, y0)] + [o(t, y) for t, y in reversed(lows)], out=out); g.poly('cheese', [o(0, y2)] + [o(t, y) for t, y in lows] + [o(1, y2)], out=out)
    sec = [(-.024, 0), (-.030, .030), (-.012, .056), (.012, .056), (.026, .030)]; rows = [[(x * (1 + (0 if a > 0 else .06)), y, z + a) for a, y in sec] for x, z in edge]
    for a, b, i in zip(rows, rows[1:], range(n)): g.strip('rim', a, b, ((edge[i][0] + edge[i + 1][0]) / 2, .028, (edge[i][1] + edge[i + 1][1]) / 2), open=True)
    g.poly('rim', rows[0], out=(-1, 0, 0)); g.poly('rim', rows[-1], out=(1, 0, 0))
    for x, z in ((-.042, -.055), (.038, -.040), (-.004, .030)): g.lathe([(.029, .0275, 'pepperoni'), (.037, .026, None)], 6, x=x, z=z, top='pepperoni')
    return g.scaled(1.18, (0, -.03, 0))
def sushi():
    g = Thing(); tray(g, .283, .179, .312, .208, .040, .025, .012, .009, ('tray', 'tray'))
    for k, (x, z) in enumerate(ROLLS):
        n, t = 8, .5 + .12 * (k % 3); q = lambda r, y: [(x + r * math.sin(TAU * (i + t) / n), y, z + r * math.cos(TAU * (i + t) / n)) for i in range(n)]
        g.strip('nori', q(.041, .013), q(.041, .096), (x, .05, z)); g.strip('nori', q(.041, .096), q(.0365, .100), (x, -.05, z)); g.strip('rice', q(.0365, .100), q(.018, .102), (x, -9, z)); g.poly('salmon', q(.018, .102), out=(0, 1, 0))
    return g.scaled(1.1, (0, -.055, 0))
ROLLS = [(-.092, .046), (0, .046), (.092, .046), (-.092, -.046), (0, -.046), (.092, -.046)]

MADE = dict(pistol=pistol, automatic=automatic, shotgun=shotgun, sniper=sniper, grenade=grenade, bomb=bomb, drone=drone, rotor=rotor, remote=remote, burger=burger, double=double, fries=fries, cup=cup, soda=soda, icetea=icetea,
            beer=beer, glass=glass, pasty=pasty, sandwich=sandwich, sweets=sweets, icecream=icecream, ring=ring_, donut=donut, roll=roll, fish=fish, bowl=bowl, pizza=pizza, sushi=sushi)
UNIT = 1 / 16384
def pack(path, unit=UNIT):
    """The file written again with its corners in steps of .06 mm (KHR_mesh_quantization, one node scales them all back) and
    one view for all corners and one for all faces: 144 small meshes were half names and numbers of the file. A node without a
    mesh (a joint of wildlife.py, a place of people.py) stays as it is."""
    import struct
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    def read(a):
        a = j['accessors'][a]; v = j['bufferViews'][a['bufferView']]; k, f = (3, 'f') if a['type'] == 'VEC3' else (1, {5123: 'H', 5125: 'I', 5121: 'B'}[a['componentType']])
        return struct.unpack_from('<%d%s' % (a['count'] * k, f), data, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    pos, idx, acc, meshes, nodes = b'', b'', [], [], []; joints = [v for v in j['nodes'] if 'mesh' not in v]
    for node in j['nodes']:
        if 'mesh' not in node: continue
        assert not set(node) - {'mesh', 'name'}, node
        q = j['meshes'][node['mesh']]['primitives'][0]; p = [round(v / unit) for v in read(q['attributes']['POSITION'])]; f = read(q['indices']); c = [p[i:i + 3] for i in range(0, len(p), 3)]
        acc.append(dict(bufferView=0, byteOffset=len(pos), componentType=5122, count=len(c), type='VEC3', min=[min(v[k] for v in c) for k in range(3)], max=[max(v[k] for v in c) for k in range(3)]))
        acc.append(dict(bufferView=1, byteOffset=len(idx), componentType=5123, count=len(f), type='SCALAR'))
        pos += b''.join(struct.pack('<4h', *v, 0) for v in c); idx += struct.pack('<%dH' % len(f), *f)
        nodes.append(dict(mesh=len(meshes), name=node['name'])); meshes.append(dict(primitives=[dict(attributes=dict(POSITION=len(acc) - 2), indices=len(acc) - 1)]))
    idx += b'\0' * (-len(idx) % 4); nodes.append(dict(children=list(range(len(nodes))), scale=[unit] * 3)); top = len(nodes) - 1; nodes += joints; ext = ['KHR_mesh_quantization']
    out = dict(asset=dict(version='2.0'), extensionsUsed=ext, extensionsRequired=ext, scene=0, scenes=[dict(nodes=list(range(top, len(nodes))))], nodes=nodes, meshes=meshes, accessors=acc,
               bufferViews=[dict(buffer=0, byteLength=len(pos), byteStride=8, target=34962), dict(buffer=0, byteOffset=len(pos), byteLength=len(idx), target=34963)], buffers=[dict(byteLength=len(pos + idx))])
    t = json.dumps(out, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); w = pos + idx
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(w)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(w), b'BIN\0') + w)
def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups = {k + '_': f() for k, f in MADE.items() if not o.get('only') or k in o['only'].split(',')}; made = kit.objects_by_material(groups)
    for ob in made: ob.data.materials.clear()                        # the colours are the game's: no material in the file
    kit.export(made, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']))
    print('B1826 STATS', json.dumps({**{k[:-1]: kit.tri_count(g) for k, g in groups.items()}, 'meshes': len(made), 'bytes': os.path.getsize(o['out'])}))
if __name__ == '__main__': main()
