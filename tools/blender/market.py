# B1688: the Christmas market of Raekoja plats, made in Blender from code: three kinds of wooden huts, the goods on their
# counters, the big spruce, the carousel, the stage, the little blue train, a pole for the garlands and a table to stand at.
# No maker's, shop's or market's name or badge anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/market.py -- \
#       --out public/models/market.glb [--renders DIR] [--only Long,Tree]
#
# Every mesh in the file is named <Model>_<look>: public/market-art.js knows the colour of each look and joins the whole
# market into a few meshes. Two looks are not drawn as they are: a triangle of `bulb` is one small lamp at its middle, one
# of `steam` a place where steam rises.
#   Long Gable Booth     the huts: 4.2 x 2.5 m with the ridge along the counter, 3.6 x 2.8 m with the gable over it, and
#                        the 2.3 x 1.9 m booth of striped canvas
#   Goods_<what>         what lies on and hangs over a counter, in heaps .55 m apart, so that a narrower hut drops the
#                        outer ones whole (market-art.js reach)
#   Tree Star  Carousel (stands) Spin (turns)  Stage  Loco Coach  Pole  Table
#
# Frame: Blender x to the right, +y to the front (over the counter, the way the train goes), z up, metres, the origin on the
# ground in the middle. The export makes that the game's x right, y up, front towards -z.
import bpy, math, os, random, sys
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix, noise
import carkit as kit
from carkit import Geo

COLOURS = dict(plank=0xb87a3f, plank2=0xa56a33, trim=0x5b3820, roof=0x5a2f27, roof2=0x4c2621, snow=0xf4f8ff, inside=0xd9a25c,
  counter=0xcf9a5b, fir=0x1f5a37, fir2=0x2b6e42, red=0xc3272f, white=0xfbf5e8, gold=0xf0b83c, copper=0xb8662f, orange=0xff8a1f,
  brown=0x8f4f22, dark=0x23272f, blue=0x1f59a8, blue2=0x17427f, grey=0x8b919a, green=0x3a8a48, cream=0xf6e6c4, glass=0x2b4766,
  glow=0xffd98a, flame=0xffd15a, wool=0xe9e2d4, purple=0x7d3f86, iron=0x3a3f47, bulb=0xffe2a0, steam=0xffffff)
kit.PALETTE.update(COLOURS)
R = random.Random(1688)
G = {}
def geo(name): return G.setdefault(name + '_', Geo())

# ---------------------------------------------------------------------------------------------------------- shapes
def hexa(g, mat, p, skip=()):
    """Eight corners, the lower four round and the upper four round; outward faces."""
    i = [g.add(v) for v in p]; c = sum((Vector(v) for v in p), Vector()) / 8
    for n, f in enumerate(((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))):
        if n not in skip: g.face([i[k] for k in f], mat, away=c)
def box(g, mat, x0, x1, y0, y1, z0, z1, skip=()):
    hexa(g, mat, [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], skip)
def cube(g, mat, x, y, z, w, d, h, turn=0, skip=()):
    c, s = math.cos(turn), math.sin(turn)
    p = [(x + u * w / 2 * c - v * d / 2 * s, y + u * w / 2 * s + v * d / 2 * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    hexa(g, mat, [(a, b, z) for a, b in p] + [(a, b, z + h) for a, b in p], skip)
def beam(g, mat, a, b, w, h=None):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); h = h or w
    s = d.cross(Vector((0, 0, 1))) if abs(d.z) < .95 else Vector((1, 0, 0)); s.normalize(); u = s.cross(d)
    r = [s * (i * w / 2) + u * (j * h / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    hexa(g, mat, [a + q for q in r] + [b + q for q in r])
def lathe(g, mats, rings, seg=8, at=(0, 0, 0), axis='z', turn=0, caps=(True, True), squash=1):
    """rings: [(radius, along the axis)]; mats: one look or a list by side (a striped roof)."""
    at = Vector(at); cols = []
    def pt(r, h, k):
        a = turn + k * math.tau / seg; u, v = r * math.cos(a), r * math.sin(a) * squash
        return at + Vector({'z': (u, v, h), 'x': (h, u, v), 'y': (u, h, v)}[axis])
    for r, h in rings: cols.append([g.add(pt(r, h, k)) for k in range(seg)] if r > 1e-4 else [g.add(pt(0, h, 0))] * seg)
    mid = [at + Vector({'z': (0, 0, h), 'x': (h, 0, 0), 'y': (0, h, 0)}[axis]) for _, h in rings]
    ax = Vector({'z': (0, 0, 1), 'x': (1, 0, 0), 'y': (0, 1, 0)}[axis])
    for i in range(len(rings) - 1):
        r0, h0 = rings[i]; r1, h1 = rings[i + 1]
        for k in range(seg):
            n = (k + 1) % seg; f = [cols[i][k], cols[i][n], cols[i + 1][n], cols[i + 1][k]]
            f = [v for j, v in enumerate(f) if v not in f[:j]]
            if len(f) < 3: continue
            rad = (pt(1, 0, k + .5) - at); out = rad * (h1 - h0) + ax * (r0 - r1)
            m = mats if isinstance(mats, str) else mats[k % len(mats)]
            g.face(f, m, out=out if out.length > 1e-6 else rad)
    m = mats if isinstance(mats, str) else mats[0]
    if caps[0] and rings[0][0] > 1e-4: g.face(cols[0], m, out=-ax if rings[-1][1] > rings[0][1] else ax)
    if caps[1] and rings[-1][0] > 1e-4: g.face(cols[-1], m, out=ax if rings[-1][1] > rings[0][1] else -ax)
def tube(g, mat, x, y, z, r, h, seg=8, r2=None): lathe(g, mat, [(r, 0), (r if r2 is None else r2, h)], seg, (x, y, z))
PH = (1 + 5 ** .5) / 2
ICO = [Vector(v).normalized() for v in ((-1, PH, 0), (1, PH, 0), (-1, -PH, 0), (1, -PH, 0), (0, -1, PH), (0, 1, PH), (0, -1, -PH), (0, 1, -PH), (PH, 0, -1), (PH, 0, 1), (-PH, 0, -1), (-PH, 0, 1))]
ICOF = ((0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1))
OCT = [Vector(v) for v in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
OCTF = ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))
def ball(g, mat, x, y, z, a, b=None, c=None, small=False, turn=None):
    v, f = (OCT, OCTF) if small else (ICO, ICOF); o = Vector((x, y, z)); s = Vector((a, b or a, c or b or a)); m = turn or Matrix.Identity(3)
    i = [g.add(o + m @ Vector((q.x * s.x, q.y * s.y, q.z * s.z))) for q in v]
    for t in f: g.face([i[k] for k in t], mat, away=o)
def plate(g, mat, pts, thick, n):
    """A flat shape pts (in order round), thick along n: a gingerbread heart, a sock, a sign."""
    n = Vector(n).normalized() * thick / 2; a = [g.add(Vector(p) + n) for p in pts]; b = [g.add(Vector(p) - n) for p in pts]
    g.face(a, mat, out=n); g.face(b, mat, out=-n); c = sum((Vector(p) for p in pts), Vector()) / len(pts)
    for i in range(len(pts)):
        j = (i + 1) % len(pts); mid = (Vector(pts[i]) + Vector(pts[j])) / 2; g.face([a[i], a[j], b[j], b[i]], mat, out=mid - c)
def mark(g, look, x, y, z):
    i = [g.add((x + u, y + v, z)) for u, v in ((-.006, -.004), (.006, -.004), (0, .008))]; g.face(i, look, out=(0, 0, 1))
def bulbs(g, a, b, every=.3, ends=True, sag=0):
    a, b = Vector(a), Vector(b); n = max(1, round((b - a).length / every))
    for k in range(0 if ends else 1, n + 1 if ends else n):
        p = a.lerp(b, k / n); mark(g, 'bulb', p.x, p.y, p.z - sag * math.sin(math.pi * k / n))
def fir(g, a, b, r=.07, every=.12, bows=0):
    """A garland of spruce: tufts of two greens along a line, red bows on it."""
    a, b = Vector(a), Vector(b); n = max(1, round((b - a).length / every))
    for k in range(n + 1):
        p = a.lerp(b, k / n); q = r * R.uniform(.85, 1.25)
        way = (b - a).to_track_quat('X', 'Z').to_matrix() @ Matrix.Rotation(R.uniform(-.55, .55), 3, 'Z') @ Matrix.Rotation(R.uniform(-.5, .5), 3, 'Y') @ Matrix.Rotation(R.uniform(0, 3), 3, 'X')
        ball(g, 'fir' if k % 2 else 'fir2', p.x, p.y, p.z, q * 1.7, q * .85, q * .85, small=True, turn=way)
    for k in range(bows):
        p = a.lerp(b, (k + .5) / bows); ball(g, 'red', p.x, p.y + .05, p.z, .075, .05, .06, small=True)

# ------------------------------------------------------------------------------------------------------------ roofs
def slope(g, foot0, foot1, top1, top0, rows=5, thick=.07, seed=0, snow=.5):
    """One side of a gable roof: rows of tiles that lap, a closed board under them and snow that has slid and thawed in
    patches. foot0, foot1: the eave from left to right seen from outside; top1, top0: the ridge above them."""
    a, b, c, d = map(Vector, (foot0, foot1, top1, top0)); n = (b - a).cross(d - a).normalized()
    if n.z < 0: n = -n
    hexa(g, 'trim', [p - n * thick for p in (a, b, c, d)] + [a, b, c, d], skip=(1,))
    for r in range(rows):
        t0, t1 = r / rows, (r + 1) / rows; lap = n * .035
        p = [a.lerp(d, t0) + lap, b.lerp(c, t0) + lap, b.lerp(c, t1) + n * .008, a.lerp(d, t1) + n * .008]
        i = [g.add(q) for q in p]; g.face(i, 'roof' if r % 2 else 'roof2', out=n)
        j = [g.add(q) for q in (a.lerp(d, t0) - n * .01, b.lerp(c, t0) - n * .01)]; g.face([i[0], i[1], j[1], j[0]], 'roof2', out=a - d)
    nu, nv = max(6, round((b - a).length / .34)), max(5, round((d - a).length / .3)); h, i = {}, {}
    for u in range(nu + 1):
        for v in range(nv + 1):
            s, t = u / nu, v / nv; q = Vector((s * (b - a).length * .85, t * 2.1, seed * 7.3))
            f = noise.noise(q) * .9 + noise.noise(q * 2.3) * .35 + (snow - .5) * 1.4 + .28 * (1 - 2 * abs(t - .55))
            e = min(s, 1 - s) * nu; f = min(f, .05 + .2 * e)
            h[u, v] = max(-.05, min(.13, f * .22))
    def at(u, v):
        if (u, v) not in i: i[u, v] = g.add(a.lerp(b, u / nu).lerp(d.lerp(c, u / nu), v / nv) + n * (.035 + h[u, v]))
        return i[u, v]
    for u in range(nu):
        for v in range(nv):
            k = [(u, v), (u + 1, v), (u + 1, v + 1), (u, v + 1)]
            if max(h[q] for q in k) <= .004: continue
            for tri in ((k[0], k[1], k[2]), (k[0], k[2], k[3])):
                if max(h[q] for q in tri) > .004: g.face([at(*q) for q in tri], 'snow', out=n)

def planks(g, a, b, z0, z1, out, wide=.3, thick=.05, top=None):
    """A wall of upright boards from a to b (x, y), every other one a finger further out and of the second wood; top(t)
    gives the height where the wall goes up into a gable."""
    a, b, o = Vector((*a, 0)), Vector((*b, 0)), Vector((*out, 0)); n = max(1, round((b - a).length / wide))
    skin = [(a, z0), (b, z0), (b, top(1) if top else z1)] + ([((a + b) / 2, top(.5))] if top else []) + [(a, top(0) if top else z1)]   # dark behind the gaps
    for way in (1, -1): g.face([g.add(q - o * .015 + Vector((0, 0, h))) for q, h in skin], 'trim', out=o * way)
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n; p, q = a.lerp(b, t0 + .0012), a.lerp(b, t1 - .0012); off = o * (thick * (.5 if k % 2 else .3))
        h0, h1 = (top(t0), top(t1)) if top else (z1, z1); up = Vector((0, 0, 1))
        pts = [p - o * thick / 2, q - o * thick / 2, q + off, p + off]
        hexa(g, 'plank' if k % 2 else 'plank2', [v + up * z0 for v in pts] + [pts[0] + up * h0, pts[1] + up * h1, pts[2] + up * h1, pts[3] + up * h0])

def shelf(g, x0, x1, y, z, seed):
    box(g, 'counter', x0, x1, y, y + .24, z, z + .035); r = random.Random(seed); x = x0 + .12
    while x < x1 - .1:
        w = r.uniform(.09, .2); h = r.uniform(.1, .26); m = r.choice(('red', 'white', 'green', 'gold', 'copper', 'cream', 'blue', 'wool'))
        if r.random() < .3: ball(g, m, x + w / 2, y + .12, z + .035 + w / 2, w / 2, small=True)
        else: box(g, m, x, x + w * .85, y + .04, y + .2, z + .035, z + .035 + h, skip=(0,))
        x += w + .03
def lantern(g, x, y, z):
    beam(g, 'iron', (x, y, z + .17), (x, y, z + .3), .02)
    lathe(g, 'glow', [(.05, 0), (.085, .05), (.085, .13), (.03, .19)], 6, (x, y, z - .02))
def wreath(g, x, y, z, r, way=1, seg=10):
    for k in range(seg):
        a = k * math.tau / seg; ball(g, 'fir' if k % 2 else 'fir2', x + math.cos(a) * r, y, z + math.sin(a) * r, .1 * r / .3, .07, .1 * r / .3, small=True)
        if k % 2 == 0: ball(g, 'red' if k % 4 else 'gold', x + math.cos(a) * r, y + way * .07, z + math.sin(a) * r, .035, small=True)
    ball(g, 'red', x, y + way * .06, z - r, .1, .05, .06, small=True)

# ------------------------------------------------------------------------------------------------------------ huts
def front(g, w, y, top, lift):
    """The counter side: boards under the counter, the board of the counter, posts, a beam, the shutter held up."""
    x = w / 2
    for k in range(3): box(g, 'plank' if k % 2 else 'plank2', -x + .05, x - .05, y - .06, y - (.0 if k % 2 else .012), .12 + k * .29, .4 + k * .29)
    box(g, 'counter', -x - .06, x + .06, y - .42, y + .2, 1.0, 1.06)
    for s in (-1, 1):
        box(g, 'trim', s * x - .06, s * x + .06, y - .07, y + .05, 0, top)
        beam(g, 'trim', (s * (x - .02), y - .02, 1.75), (s * (x - .42), y - .02, top - .06), .06)
    box(g, 'trim', -x, x, y - .06, y + .05, top - .13, top)
    n = max(2, round(w / 1.5)); step = (w - .16) / n
    for k in range(n):   # the shutters, one board each, on struts
        x0 = -x + .08 + k * step + .02; x1 = x0 + step - .04; a, b = (y + .05, top - .1), (y + .48, top - .1 + lift)
        hexa(g, 'inside', [(x0, a[0], a[1]), (x1, a[0], a[1]), (x1, b[0], b[1]), (x0, b[0], b[1]), (x0, a[0], a[1] + .035), (x1, a[0], a[1] + .035), (x1, b[0], b[1] + .035), (x0, b[0], b[1] + .035)])
def room(g, w, d, seed):
    x, y = w / 2, d / 2
    box(g, 'trim', -x, x, -y, y, 0, .1)
    i = [g.add(v) for v in ((-x + .05, -y + .06, .1), (x - .05, -y + .06, .1), (x - .05, -y + .06, 2.3), (-x + .05, -y + .06, 2.3))]; g.face(i, 'inside', out=(0, 1, 0))
    for s in (-1, 1):
        i = [g.add(v) for v in ((s * (x - .06), -y + .05, .1), (s * (x - .06), y - .05, .1), (s * (x - .06), y - .05, 2.3), (s * (x - .06), -y + .05, 2.3))]; g.face(i, 'inside', out=(-s, 0, 0))
    for k, z in enumerate((1.05, 1.5, 1.95)): shelf(g, -x + .15, x - .15, -y + .08, z, seed + k)
    for s in ((-.9, .9) if w > 3 else (0,)): lantern(g, s, .15, 1.98)

def long_hut():
    g = geo('Long'); w, d, top, ridge = 4.2, 2.5, 2.42, 3.24; x, y = w / 2, d / 2; over, side = 1.78, 2.5
    room(g, w, d, 11); front(g, w, y, top, -.25)
    planks(g, (-x, -y), (x, -y), .06, top, (0, -1))
    rise = lambda t: top + (ridge - top - .08) * (1 - abs(2 * t - 1))
    for s in (-1, 1): planks(g, (s * x, -y), (s * x, y), .06, top, (s, 0), top=rise)
    for s in (-1, 1): box(g, 'trim', s * x - .06, s * x + .06, -y - .05, -y + .07, 0, top)
    e = ridge - (ridge - top + .02) * over / y
    slope(g, (-side, over, e), (side, over, e), (side, 0, ridge), (-side, 0, ridge), seed=1, snow=.42)
    slope(g, (side, -over, e), (-side, -over, e), (-side, 0, ridge), (side, 0, ridge), seed=2, snow=.52)
    beam(g, 'trim', (-side - .02, 0, ridge + .03), (side + .02, 0, ridge + .03), .14, .08)
    for s in (-1, 1):
        for f in (-1, 1): beam(g, 'counter', (s * (side + .015), f * (over + .03), e - .03), (s * (side + .015), 0, ridge - .02), .05, .17)
        bulbs(g, (s * (side + .03), over, e + .08), (s * (side + .03), 0, ridge + .12), .3); bulbs(g, (s * (side + .03), -over, e + .08), (s * (side + .03), 0, ridge + .12), .3)
    fir(g, (-side, over + .04, e - .02), (side, over + .04, e - .02), .075, bows=3)
    bulbs(g, (-side, over + .11, e + .03), (side, over + .11, e + .03), .26); bulbs(g, (-side, -over - .06, e + .04), (side, -over - .06, e + .04), .32)
    bulbs(g, (-side, 0, ridge + .12), (side, 0, ridge + .12), .3)
    for s in (-.84, .84):
        for f in (-1, 1): bulbs(g, (s, f * over, e + .14), (s, 0, ridge + .14), .32, ends=False)
    wreath(g, 0, -y - .09, 1.6, .3, -1)
    for s in (-1, 1):   # logs, a crate by the back wall
        for k in range(3): lathe(g, 'counter', [(.09, -.3), (.09, .3)], 6, (s * (x - .4) + (k - 1) * .19 * (k < 2) - (k == 2) * .095, -y - .2, .09 + (k == 2) * .16), axis='y')

def gable_hut():
    g = geo('Gable'); w, d, top, ridge = 3.6, 2.8, 2.35, 3.62; x, y = w / 2, d / 2; over, fr, bk = 2.2, y + .75, y + .35
    room(g, w, d, 23); front(g, w, y, top, .1)
    rise = lambda t: top + (ridge - top - .1) * (1 - abs(2 * t - 1))
    planks(g, (-x, -y), (x, -y), .06, top, (0, -1), top=rise); planks(g, (-x, y), (x, y), top - .02, top, (0, 1), top=rise)
    for s in (-1, 1): planks(g, (s * x, -y), (s * x, y), .06, top, (s, 0)); box(g, 'trim', s * x - .06, s * x + .06, -y - .05, -y + .07, 0, top)
    e = ridge - (ridge - top + .02) * over / x
    slope(g, (over, -bk, e), (over, fr, e), (0, fr, ridge), (0, -bk, ridge), seed=3, snow=.42)
    slope(g, (-over, fr, e), (-over, -bk, e), (0, -bk, ridge), (0, fr, ridge), seed=4, snow=.5)
    beam(g, 'trim', (0, -bk - .02, ridge + .03), (0, fr + .02, ridge + .03), .14, .08)
    for s in (-1, 1):
        beam(g, 'counter', (s * (over + .02), fr + .03, e - .03), (0, fr + .03, ridge - .01), .05, .18); beam(g, 'counter', (s * (over + .02), -bk - .03, e - .03), (0, -bk - .03, ridge - .01), .05, .16)
        fir(g, (s * over, fr + .09, e), (s * .1, fr + .09, ridge + .02), .075, bows=2)
        bulbs(g, (s * over, fr + .17, e + .05), (0, fr + .17, ridge + .06), .25); bulbs(g, (s * over, -bk - .05, e + .08), (0, -bk - .05, ridge + .1), .32)
        bulbs(g, (s * (over + .05), -bk, e + .05), (s * (over + .05), fr, e + .05), .3)
        bulbs(g, (s * over, .1, e + .14), (0, .1, ridge + .14), .32, ends=False)
        beam(g, 'trim', (s * (x - .1), y + .02, top), (s * (over - .75), fr - .06, e + .42), .07)
    beam(g, 'trim', (-1.25, fr - .04, ridge - .8), (1.25, fr - .04, ridge - .8), .09)       # the truss under the gable
    beam(g, 'trim', (0, fr - .04, ridge - .8), (0, fr - .04, ridge - .06), .09)
    bulbs(g, (0, -bk, ridge + .12), (0, fr, ridge + .12), .3)
    wreath(g, 0, -y - .09, 1.65, .32, -1)

def booth():
    g = geo('Booth'); w, d = 2.3, 1.9; x, y = w / 2, d / 2; ez, ap = 2.2, 3.1; ex, ey = x + .35, y + .35
    box(g, 'trim', -x, x, -y, y, 0, .07); box(g, 'counter', -x - .05, x + .05, y - .4, y + .16, 1.0, 1.05)
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): box(g, 'counter', a * x - .04, a * x + .04, b * y - .04, b * y + .04, 0, ez)
    def cloth(a, b, z0, z1, n, both=False):   # upright stripes of canvas from a to b (x, y), a little wavy
        for k in range(n):
            p, q = [Vector((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0)) for t in (k / n, (k + 1) / n)]
            o = Vector((p.y - q.y, q.x - p.x, 0)).normalized(); o = o if o.dot((p + q) / 2) > 0 else -o; p = p + o * (.03 if k % 2 else -.02); q = q + o * (-.02 if k % 2 else .03)
            for s in (1, -1):
                i = [g.add(v) for v in (p + Vector((0, 0, z0)), q + Vector((0, 0, z0)), q + Vector((0, 0, z1)), p + Vector((0, 0, z1)))]; g.face(i, 'white' if k % 2 else 'red', out=o * s)
    cloth((-x, y), (x, y), .05, 1.0, 10); cloth((-x, -y), (x, -y), .05, ez, 10)
    for s in (-1, 1): cloth((s * x, -y), (s * x, y - .5), .05, ez, 6); cloth((s * x, y - .5), (s * x, y), .05, 1.0, 2)
    c = [(ex, ey), (-ex, ey), (-ex, -ey), (ex, -ey)]
    for k in range(4):   # the four sides of the roof in stripes that meet at the short ridge, and the scalloped edge
        a, b = Vector((*c[k], ez)), Vector((*c[(k + 1) % 4], ez)); rx = .35
        ta, tb = Vector((math.copysign(rx, a.x), 0, ap)), Vector((math.copysign(rx, b.x), 0, ap)); n = 9 if k % 2 == 0 else 7; o = (a + b) / 2; o.z = 0
        for j in range(n):
            t0, t1 = j / n, (j + 1) / n; m = 'white' if j % 2 else 'red'; p, q, r, s = a.lerp(b, t0), a.lerp(b, t1), ta.lerp(tb, t1), ta.lerp(tb, t0)
            f = [p, q, r, s] if (r - s).length > 1e-3 else [p, q, r]; mid = (p + q) / 2
            up = o.normalized() + Vector((0, 0, 1))
            g.face([g.add(v) for v in f], m, out=up); g.face([g.add(v - Vector((0, 0, .02))) for v in f], m, out=-up)
            for w2 in (1, -1): g.face([g.add(v) for v in (p, q, q - Vector((0, 0, .14)), mid - Vector((0, 0, .24)), p - Vector((0, 0, .14)))], m, out=o * w2)
        bulbs(g, a + o.normalized() * .05, b + o.normalized() * .05, .2); bulbs(g, a, ta + Vector((0, 0, .05)), .25, ends=False)
        # snow along the lower part of two sides
        if k in (1, 2):
            up = (o.normalized() + Vector((0, 0, 1.4))).normalized() * .04; q = [a.lerp(ta, .08) + up, b.lerp(tb, .08) + up, b.lerp(tb, .55) + up, a.lerp(b, .5).lerp(ta.lerp(tb, .5), .72) + up, a.lerp(ta, .42) + up]
            g.face([g.add(v) for v in q], 'snow', out=o.normalized() + Vector((0, 0, 1)))
    ball(g, 'gold', 0, 0, ap + .1, .1); lantern(g, 0, .1, 1.85)
    shelf(g, -.9, .9, -y + .1, 1.2, 41)
    for s in (-1, 1): ball(g, 'fir2', s * (x + .28), y + .25, .3, .2, .2, .34); tube(g, 'copper', s * (x + .28), y + .25, 0, .15, .2, 7, .18)

# ------------------------------------------------------------------------------------------------------------ goods
# Seven heaps .55 m apart on the counter (its top at z 1.06, y .85 to 1.4 of the long hut; the game slides them for the others).
Y, Z = 1.12, 1.06
def heaps(): return [(k, k * .55) for k in range(-3, 4)]
def heart(g, mat, x, y, z, s, thick=.03, tilt=0):
    p = [(0, -1), (.75, -.15), (1, .45), (.6, .85), (0, .5), (-.6, .85), (-1, .45), (-.75, -.15)]
    plate(g, mat, [(x + u * s, y + tilt * v * s, z + v * s) for u, v in p], thick, (0, 1, -tilt))
def crate(g, x, y, w=.44, d=.36, h=.12):
    box(g, 'counter', x - w / 2, x + w / 2, y - d / 2, y + d / 2, Z, Z + h, skip=(0,))
def rail(g):
    for k, x in heaps(): beam(g, 'trim', (x - .275, 1.3, 2.02), (x + .275, 1.3, 2.02), .03)
def goods():
    g = geo('Goods_glogi')
    for k, x in heaps():
        if k in (-1, 1):   # the copper pots
            lathe(g, 'copper', [(.17, 0), (.23, .08), (.23, .3), (.25, .33)], 12, (x, Y - .08, Z), caps=(True, False)); lathe(g, 'purple', [(0, .27), (.225, .27)], 12, (x, Y - .08, Z)); mark(g, 'steam', x, Y - .08, Z + .35)
            beam(g, 'grey', (x + .1, Y - .1, Z + .25), (x + .2, Y - .3, Z + .62), .025)
        else:
            for u in (-.13, 0, .13):
                for v in (.02, .16): lathe(g, 'red' if (u > 0) ^ (v > .1) else 'white', [(.045, 0), (.05, .1)], 7, (x + u, Y + v, Z)); lathe(g, 'purple', [(0, .085), (.04, .085)], 7, (x + u, Y + v, Z + .017))
            if k in (0, 3): mark(g, 'steam', x, Y + .1, Z + .12)
            ball(g, 'orange', x, Y - .12, Z + .06, .06, small=True)
    g = geo('Goods_gingerbread'); rail(g)
    for k, x in heaps():
        for s, u in ((.12, -.12), (.1, .13)): z = 1.8 - .1 * (k % 2); heart(g, 'brown', x + u, 1.3, z, s); heart(g, 'white', x + u, 1.32, z, s * .72, .012); heart(g, 'brown', x + u, 1.328, z, s * .55, .012); beam(g, 'red', (x + u, 1.3, z + s * .6), (x + u, 1.3, 2.02), .012)
        if k == 0:   # a gingerbread house
            box(g, 'brown', x - .17, x + .17, Y - .13, Y + .13, Z, Z + .2)
            for s in (-1, 1): hexa(g, 'white', [(x, Y - .17, Z + .36), (x, Y + .17, Z + .36), (x + s * .24, Y + .17, Z + .15), (x + s * .24, Y - .17, Z + .15)] + [(x, Y - .17, Z + .39), (x, Y + .17, Z + .39), (x + s * .24, Y + .17, Z + .18), (x + s * .24, Y - .17, Z + .18)])
            box(g, 'gold', x - .05, x + .05, Y + .13, Y + .14, Z, Z + .12)
        else:
            box(g, 'white', x - .23, x + .23, Y - .16, Y + .18, Z, Z + .02)
            for u in (-.12, .0, .12):
                for v in (-.06, .08): lathe(g, 'brown', [(.055, 0), (.05, .025)], 7, (x + u, Y + v, Z + .02)); ball(g, 'white', x + u, Y + v, Z + .05, .018, small=True)
    g = geo('Goods_sausage')
    for k, x in heaps():
        if k % 2 == 0:
            lathe(g, 'iron', [(.2, 0), (.25, .07)], 10, (x, Y, Z)); lathe(g, 'dark', [(0, .055), (.23, .055)], 10, (x, Y, Z)); mark(g, 'steam', x, Y, Z + .15)
            for j in range(4): lathe(g, 'dark' if j % 2 else 'brown', [(.0, -.17), (.035, -.13), (.035, .13), (0, .17)], 6, (x - .12 + j * .08, Y, Z + .09), axis='y')
        else:
            lathe(g, 'white', [(.1, 0), (.17, .1)], 9, (x, Y, Z)); ball(g, 'cream', x, Y, Z + .11, .14, .14, .07)
            for u in (-.05, .05): ball(g, 'red', x + u, Y + .06, Z + .17, .025, small=True)
    g = geo('Goods_almonds')
    for k, x in heaps():
        if k in (-2, 1):
            lathe(g, 'copper', [(.12, 0), (.24, .14), (.26, .15)], 12, (x, Y - .04, Z)); ball(g, 'brown', x, Y - .04, Z + .13, .21, .21, .08); mark(g, 'steam', x, Y, Z + .22)
        else:
            for u in (-.15, 0, .15):
                for v in (-.06, .1): lathe(g, 'white' if u else 'red', [(.02, 0), (.065, .18)], 6, (x + u, Y + v, Z)); ball(g, 'brown', x + u, Y + v, Z + .19, .055, .055, .04, small=True)
    g = geo('Goods_mandarins')
    for k, x in heaps():
        crate(g, x, Y); r = random.Random(k)
        for u in range(4):
            for v in range(3): ball(g, 'orange', x - .155 + u * .103, Y - .11 + v * .11, Z + .13 + r.uniform(0, .025), .056)
        for u in range(2): ball(g, 'orange', x - .05 + u * .1, Y, Z + .215, .056); ball(g, 'green', x - .05 + u * .1, Y + .03, Z + .275, .03, .015, .01, small=True)
    g = geo('Goods_apples')
    for k, x in heaps():
        lathe(g, 'grey', [(.2, 0), (.24, .03)], 10, (x, Y, Z), squash=.8)
        for u, v in ((-.1, -.06), (.03, -.08), (.12, .02), (-.03, .07), (-.13, .05), (.0, 0)):
            z = Z + .09 + (.09 if (u, v) == (.0, 0) else 0); ball(g, 'red' if k % 2 else 'brown', x + u, Y + v, z, .065); ball(g, 'gold', x + u, Y + v, z + .06, .03, .03, .015, small=True)
        if k % 3 == 0: mark(g, 'steam', x, Y, Z + .25)
    g = geo('Goods_wool'); rail(g)
    tones = ('red', 'white', 'green', 'blue', 'wool', 'purple', 'gold')
    for k, x in heaps():
        for j in range(3): m = tones[(k + j * 2) % 7]; box(g, m, x - .2, x + .2, Y - .14, Y + .15, Z + j * .075, Z + .07 + j * .075); box(g, tones[(k + j * 2 + 3) % 7], x - .202, x + .202, Y + .15, Y + .153, Z + .025 + j * .075, Z + .05 + j * .075)
        for u in (-.13, .13):   # a sock or a mitten on the line, with a band of pattern
            m = tones[(k * 2 + (u > 0)) % 7]; n = tones[(k * 2 + (u > 0) + 3) % 7]; z = 1.98; sock = k % 2 == 0
            if sock: p = [(-.05, 0), (.05, 0), (.05, -.2), (.13, -.27), (.12, -.33), (-.02, -.33), (-.05, -.25)]
            else: p = [(-.055, 0), (.055, 0), (.065, -.1), (.11, -.12), (.11, -.17), (.065, -.18), (.06, -.27), (.0, -.31), (-.06, -.27)]
            plate(g, m, [(x + u + a, 1.3, z + b) for a, b in p], .04, (0, 1, 0)); box(g, n, x + u - .056, x + u + .056, 1.275, 1.325, z - .11, z - .06); box(g, 'white', x + u - .057, x + u + .057, 1.274, 1.326, z - .03, z)
    g = geo('Goods_candles')
    for k, x in heaps():
        for j, (u, v) in enumerate(((-.16, -.05), (-.05, .06), (.07, -.06), (.17, .07))):
            h = .1 + ((k * 3 + j * 5) % 5) * .055; tube(g, ('gold', 'white', 'red', 'cream', 'green')[(k + j) % 5], x + u, Y + v, Z, .042, h, 7)
            if (k + j) % 2 == 0: lathe(g, 'flame', [(0, 0), (.018, .025), (0, .075)], 5, (x + u, Y + v, Z + h + .01)); mark(g, 'bulb', x + u, Y + v, Z + h + .05)
    g = geo('Goods_baubles'); rail(g)
    tb = ('red', 'gold', 'blue', 'green', 'purple', 'white')
    for k, x in heaps():
        crate(g, x, Y, .46, .36, .07)
        for u in range(3):
            for v in range(2): ball(g, tb[(k + u + v * 2) % 6], x - .14 + u * .14, Y - .08 + v * .16, Z + .1, .066)
        for u, h in ((-.14, .3), (.02, .18), (.16, .36)): z = 1.98 - h; beam(g, 'gold', (x + u, 1.3, z), (x + u, 1.3, 2.02), .008); ball(g, tb[(k * 2 + round(u * 10)) % 6], x + u, 1.3, z - .06, .07)
    g = geo('Goods_toys')
    for k, x in heaps():
        if k % 3 == 0:   # a wooden horse on wheels
            m = ('red', 'counter', 'blue')[k // 3 % 3]; box(g, m, x - .15, x + .1, Y - .04, Y + .04, Z + .16, Z + .26); beam(g, m, (x + .08, Y, Z + .22), (x + .15, Y, Z + .38), .06); beam(g, m, (x + .13, Y, Z + .37), (x + .23, Y, Z + .33), .055)
            for u in (-.12, .07): box(g, m, x + u - .02, x + u + .02, Y - .04, Y + .04, Z + .05, Z + .17); lathe(g, 'gold', [(.045, -.06), (.045, .06)], 8, (x + u, Y, Z + .045), axis='y')
        elif k % 3 == 1:   # nutcrackers
            for u, m in ((-.11, 'red'), (.11, 'blue')): tube(g, 'dark', x + u, Y, Z, .045, .12, 6); tube(g, m, x + u, Y, Z + .12, .06, .14, 7); ball(g, 'cream', x + u, Y, Z + .31, .05); tube(g, 'dark', x + u, Y, Z + .34, .045, .09, 7)
        else:   # tops and a stack of rings
            for j, m in enumerate(('red', 'gold', 'green', 'blue')): lathe(g, m, [(.1 - j * .02, 0), (.1 - j * .02, .04)], 9, (x - .1, Y, Z + j * .045))
            for u, m in ((.08, 'gold'), (.19, 'red')): lathe(g, m, [(0, 0), (.06, .07), (.015, .09), (.01, .14)], 8, (x + u, Y + .05, Z))
    g = geo('Goods_honey')
    for k, x in heaps():
        for u in (-.15, 0, .15):
            for v in (-.08, .08):
                h = Z + (.17 if v < 0 and k % 2 else 0)
                for z in ({Z, h}): lathe(g, 'gold' if (k + round(u * 7)) % 3 else 'copper', [(.055, 0), (.055, .11)], 7, (x + u, Y + v, z)); lathe(g, 'white' if k % 2 else 'red', [(.05, .11), (.05, .14)], 7, (x + u, Y + v, z))
    g = geo('Goods_pottery')
    for k, x in heaps():
        lathe(g, ('blue', 'brown', 'green', 'copper')[k % 4], [(.07, 0), (.13, .1), (.12, .2), (.06, .27), (.08, .33)], 9, (x - .1, Y - .03, Z))
        for v in (-.08, .08): m = ('cream', 'blue', 'copper', 'white')[(k + (v > 0)) % 4]; lathe(g, m, [(.055, 0), (.06, .12)], 8, (x + .13, Y + v, Z)); box(g, m, x + .19, x + .22, Y + v - .012, Y + v + .012, Z + .03, Z + .09)
    g = geo('Goods_fleece'); rail(g)
    for k, x in heaps():
        m = ('wool', 'white', 'brown')[k % 3]
        for j in range(3): ball(g, ('white', 'wool', 'grey')[(k + j) % 3], x, Y, Z + .07 + j * .11, .24, .17, .07)
        if k % 2 == 0: plate(g, m, [(x - .22, 1.3, 2.0), (x - .1, 1.3, 1.95), (x + .1, 1.3, 1.95), (x + .22, 1.3, 2.0), (x + .17, 1.3, 1.75), (x + .22, 1.3, 1.5), (x, 1.3, 1.42), (x - .22, 1.3, 1.5), (x - .17, 1.3, 1.75)], .07, (0, 1, 0))

# ------------------------------------------------------------------------------------------------------------ tree
def tree():
    g = geo('Tree'); H = 13.2; tiers = 11; r = random.Random(7)
    lathe(g, 'trim', [(.32, 0), (.2, 3), (.05, H - .4)], 8)
    lathe(g, 'plank', [(1.25, 0), (1.3, .55)], 10); lathe(g, 'trim', [(1.36, .5), (1.36, .6)], 10); lathe(g, 'snow', [(1.3, .6), (.9, .72), (0, .8)], 10, caps=(False, False))
    def reach(z): return 3.15 * max(0, 1 - (z - 1.7) / (H - 1.5)) ** .86
    for t in range(tiers):
        z = 1.75 + (H - 3.0) * (t / (tiers - 1)) ** .94; R0 = reach(z) + .12; n = 17 - t if t < 9 else 8; rise = 1.75 - t * .075; turn = t * 1.3
        top = g.add((0, 0, z + rise)); low = g.add((0, 0, z + .42)); ring = []
        for k in range(2 * n):   # branch tips out and down, the gaps between them in and up
            a = turn + k * math.pi / n; tip = k % 2 == 0; q = R0 * (r.uniform(.93, 1.08) if tip else .73); h = z - (.0 if tip else -.3) * 1 + r.uniform(-.07, .07)
            ring.append(((q * math.cos(a), q * math.sin(a), h), tip, a, q, h))
        mid = [((v[3] * .52 * math.cos(v[2]), v[3] * .52 * math.sin(v[2]), v[4] + (rise * .5 if v[1] else rise * .34))) for v in ring]
        ir, im = [g.add(v[0]) for v in ring], [g.add(v) for v in mid]
        for k in range(2 * n):
            j = (k + 1) % (2 * n); m = 'fir' if (k // 2 + t) % 3 else 'fir2'; o = Vector((math.cos(ring[k][2]), math.sin(ring[k][2]), 1.2))
            g.face([ir[k], ir[j], im[j]], m, out=o); g.face([ir[k], im[j], im[k]], m, out=o); g.face([im[k], im[j], top], m, out=o); g.face([ir[k], ir[j], low], 'fir', out=(0, 0, -1))
        for k in range(0, 2 * n, 2):   # snow lies on the tips
            if r.random() < .62:
                p, a = Vector(ring[k][0]), ring[k][2]; q = Vector(mid[k]); up = Vector((0, 0, .035)); s = Vector((-math.sin(a), math.cos(a), 0)) * (.13 + .05 * R0)
                e = p.lerp(q, .5 + .3 * r.random()) + up * 1.6; c = p.lerp(q, .2) + up * 1.4
                g.face([g.add(v) for v in (p + up, c + s, e, c - s)], 'snow', out=(math.cos(a), math.sin(a), 2))
    n = 520; gold = math.pi * (3 - 5 ** .5)
    for k in range(n):   # lamps all over it
        s = (k + .5) / n; z = 1.75 + (H - 2.2) * (1 - math.sqrt(1 - s * .995)); a = k * gold; q = (reach(z) + .05) * (.97 - .1 * ((k * 7) % 3) / 2)
        mark(g, 'bulb', q * math.cos(a), q * math.sin(a), z + .22)
    for k in range(74):
        s = (k + .5) / 74; z = 1.8 + (H - 3) * (1 - math.sqrt(1 - s * .97)); a = k * gold + 1.1; q = reach(z) * .98 + .08
        ball(g, ('red', 'gold', 'red', 'white', 'gold')[k % 5], q * math.cos(a), q * math.sin(a), z + .05, .15 - .003 * z)
    g = geo('Star'); z = H + .15
    p = [(math.sin(i * math.pi / 5) * (.62 if i % 2 == 0 else .26), 0, z + math.cos(i * math.pi / 5) * (.62 if i % 2 == 0 else .26)) for i in range(10)]
    for s in (-1, 1):
        c = g.add((0, s * .16, z)); i = [g.add(v) for v in p]
        for k in range(10): g.face([i[k], i[(k + 1) % 10], c], 'glow', out=(0, s, 0))
    for v in p[::2]: mark(g, 'bulb', *v)

# -------------------------------------------------------------------------------------------------------- carousel
def horse(g, x, y, z, a, coat, mane):
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z'); h = Geo()   # looks along +y
    lathe(h, coat, [(0, -.44), (.15, -.38), (.17, -.15), (.155, .1), (.17, .3), (0, .42)], 7, (0, 0, 0), axis='y')
    beam(h, coat, (0, .28, .05), (0, .5, .42), .15, .19); beam(h, coat, (0, .44, .42), (0, .72, .3), .12, .13); beam(h, mane, (0, .2, .16), (0, .4, .52), .05, .12)
    for s in (-1, 1):
        beam(h, coat, (s * .045, .46, .45), (s * .05, .45, .55), .035)
        beam(h, coat, (s * .09, .3, -.08), (s * .09, .52, -.26), .075); beam(h, coat, (s * .09, .52, -.26), (s * .09, .42, -.46), .055)
        beam(h, coat, (s * .09, -.32, -.06), (s * .09, -.44, -.3), .085); beam(h, coat, (s * .09, -.44, -.3), (s * .09, -.62, -.44), .055)
        ball(h, 'dark', s * .062, .57, .4, .015, small=True)
    beam(h, mane, (0, -.42, .06), (0, -.66, -.2), .08); box(h, 'red', -.19, .19, -.13, .13, .02, .13); box(h, 'gold', -.195, .195, -.15, -.12, -.1, .14)
    beam(h, 'red', (0, .7, .24), (0, .7, .4), .135, .03)
    h.verts = [m @ v for v in h.verts]; g.extend(h)
def carousel():
    g = geo('Carousel'); lathe(g, ['red', 'white'], [(3.05, 0), (3.05, .3)], 24); r0 = 3.9; n = 60; gate = 3
    for k in range(n):   # the picket fence, open where one goes in
        a = math.tau * k / n
        if abs(k - n * .75) < gate: continue
        x, y = r0 * math.cos(a), r0 * math.sin(a); c, s = math.cos(a), math.sin(a)
        i = [Vector((x, y, 0)) + Vector((-s, c, 0)) * u + Vector((c, s, 0)) * v for u, v in ((-.07, -.02), (.07, -.02), (.07, .02), (-.07, .02))]
        lo, hi = [p + Vector((0, 0, .06)) for p in i], [p + Vector((0, 0, .82)) for p in i]; hexa(g, 'white', lo + hi, skip=(0,))
        t = [g.add(p) for p in hi]; q = g.add((x, y, .93))
        for j in range(4): g.face([t[j], t[(j + 1) % 4], q], 'white', out=(hi[j] + hi[(j + 1) % 4]) / 2 - Vector((x, y, .82)))
        b = math.tau * (k + 1) / n
        if abs(k + 1 - n * .75) >= gate:
            for z in (.28, .62): beam(g, 'white', ((r0 - .04) * c, (r0 - .04) * s, z), ((r0 - .04) * math.cos(b), (r0 - .04) * math.sin(b), z), .03, .07)
        if k % 10 == 5: box(g, 'red', x - .06, x + .06, y - .06, y + .06, 0, 1.05); ball(g, 'gold', x, y, 1.13, .085)
    for s in (-1, 1): a = math.tau * .75 + s * math.tau * gate / n; x, y = r0 * math.cos(a), r0 * math.sin(a); box(g, 'red', x - .07, x + .07, y - .07, y + .07, 0, 1.25); ball(g, 'gold', x, y, 1.35, .1); mark(g, 'bulb', x, y, 1.48)
    g = geo('Spin'); seg = 16
    lathe(g, 'counter', [(2.9, .3), (2.9, .38)], 24, caps=(False, True)); lathe(g, ['cream', 'gold'], [(.5, .38), (.42, 1.2), (.42, 2.3), (.62, 3.0)], 12, caps=(False, False))
    for k in range(6): a = k * math.tau / 6; ball(g, 'glow', .47 * math.cos(a), .47 * math.sin(a), 1.75, .12, .12, .2)
    e, ez, ap = 3.1, 2.95, 4.55
    lathe(g, ['red', 'white'], [(e, ez), (2.1, 3.42), (1.05, 3.95), (.28, ap)], seg, caps=(False, False)); lathe(g, 'cream', [(e, ez - .01), (.4, 3.25)], seg, caps=(False, False))
    for k in range(seg):   # boards round the edge, painted, scalloped, a lamp at every joint
        a, b = k * math.tau / seg, (k + 1) * math.tau / seg; p, q = Vector((e * math.cos(a), e * math.sin(a), ez)), Vector((e * math.cos(b), e * math.sin(b), ez)); m = (p + q) / 2; o = Vector((m.x, m.y, 0)).normalized(); up = Vector((0, 0, 1))
        for w in (1, -1): g.face([g.add(v) for v in (p + up * .1, q + up * .1, q - up * .22, m - up * .36, p - up * .22)], 'white' if k % 2 else 'red', out=o * w)
        c = m + o * .04 + up * (-.06); s = Vector((-o.y, o.x, 0)); g.face([g.add(c + s * (.24 * math.cos(t)) + up * (.12 * math.sin(t))) for t in [j * math.tau / 8 for j in range(8)]], 'gold', out=o)
        bulbs(g, p + o * .06 + up * .1, q + o * .06 + up * .1, .4); bulbs(g, p + up * .05, Vector((.3 * math.cos(a), .3 * math.sin(a), ap + .05)), .42, ends=False) if k % 2 == 0 else None
        mark(g, 'bulb', *(m - up * .4 + o * .05))
    lathe(g, 'gold', [(.3, ap - .02), (.16, ap + .12), (.34, ap + .5), (.0, ap + .42)], 8); ball(g, 'red', 0, 0, ap + .55, .13)
    for k in range(10):
        a = k * math.tau / 10; r = 2.35 if k % 2 == 0 else 1.62; x, y = r * math.cos(a), r * math.sin(a)
        lathe(g, 'gold', [(.025, .38), (.025, 3.15)], 6, (x, y, 0), caps=(False, False)); horse(g, x, y, 1.12 + .14 * math.sin(k * 2.2), a, ('white', 'cream', 'counter', 'white', 'grey')[k % 5], ('brown', 'gold', 'dark')[k % 3])

# ------------------------------------------------------------------------------------------------------------ stage
def stage():
    g = geo('Stage'); w, d = 7.4, 5.0; x, y = w / 2, d / 2; dz, top = 1.0, 4.7
    box(g, 'plank2', -x, x, -y, y, dz - .1, dz); box(g, 'dark', -x + .08, x - .08, -y + .08, y - .06, 0, dz - .1)
    fir(g, (-x, y + .04, dz - .12), (x, y + .04, dz - .12), .13, bows=7); bulbs(g, (-x, y + .16, dz - .02), (x, y + .16, dz - .02), .22)
    for s in (-1, 1):   # the wings of black cloth and the towers of lamps beside the opening
        box(g, 'dark', s * x - .05, s * x + .05, -y, y - .55, dz, top); box(g, 'dark', s * (x - .32) - .32, s * (x - .32) + .32, y - .6, y - .02, dz - .1, top)
        for i in range(4):
            for j in range(19): mark(g, 'bulb', s * (x - .07 - i * .17), y + .01 + .02 * ((i + j) % 2), dz + .06 + j * .19 + (i % 2) * .09)
        for j in range(12): mark(g, 'bulb', s * (x + .07), y - .1 - (j % 3) * .2, dz + .1 + j * .3)
        box(g, 'iron', s * (x - 1.0) - .26, s * (x - 1.0) + .26, y - .7, y - .25, dz, dz + 1.0); lathe(g, 'grey', [(0, 0), (.18, .01)], 10, (s * (x - 1.0), y - .24, dz + .68), axis='y', caps=(False, False)); lathe(g, 'grey', [(0, 0), (.13, .01)], 10, (s * (x - 1.0), y - .24, dz + .28), axis='y', caps=(False, False))
        for u, v in ((.0, 0), (.22, .12), (.1, -.16)): ball(g, 'red', s * (x - 1.75) + u, y - .5 + v, dz + .2, .16, .16, .13); tube(g, 'gold', s * (x - 1.75) + u, y - .5 + v, dz, .09, .14, 6)
    box(g, 'dark', -x, x, -y - .05, -y + .05, 0, top); box(g, 'dark', -x, x, y - .62, y - .02, top - .75, top)
    for i in range(4):
        for j in range(41): mark(g, 'bulb', -x + .1 + j * (w - .2) / 40 + (i % 2) * .08, y + .01 + .02 * ((i + j) % 2), top - .68 + i * .18)
    for j in range(28): h = .25 + .3 * ((j * 7) % 5) / 4; bulbs(g, (-x + .75 + j * (w - 1.5) / 27, y - .05, top - .78), (-x + .75 + j * (w - 1.5) / 27, y - .05, top - .78 - h), .16)   # icicles of light
    # the backcloth: a night blue sky with a moon, houses of the old town and stars
    b = -y + .07; box(g, 'blue2', -x + .3, x - .3, b, b + .02, dz + .1, top - .5)
    for u, wd, h, m in ((-2.6, .9, 1.3, 'red'), (-1.75, .7, 1.7, 'cream'), (-1.05, .6, 1.1, 'gold'), (1.0, .8, 1.5, 'cream'), (1.8, .75, 1.15, 'red'), (2.6, .8, 1.6, 'green')):
        box(g, m, u - wd / 2, u + wd / 2, b + .02, b + .06, dz + .1, dz + h); plate(g, 'roof', [(u - wd / 2 - .05, b + .05, dz + h), (u + wd / 2 + .05, b + .05, dz + h), (u, b + .05, dz + h + .55)], .06, (0, 1, 0))
        for q in (-.18, .18): box(g, 'glow', u + q - .07, u + q + .07, b + .06, b + .07, dz + h - .5, dz + h - .25)
    lathe(g, 'glow', [(0, .05), (.34, .05)], 14, (-.05, b, dz + 2.7), axis='y', caps=(False, False))
    for k in range(16): mark(g, 'bulb', -2.9 + k * .38, b + .08, dz + 2.2 + ((k * 5) % 7) * .17)
    beam(g, 'grey', (0, y - 1.3, dz), (0, y - 1.3, dz + 1.45), .03); ball(g, 'dark', 0, y - 1.27, dz + 1.5, .06); tube(g, 'dark', 0, y - 1.3, dz, .16, .03, 8)
    # the roof: a low gable of dark blue tin, snow on it
    ov, e, r = .45, top + .02, top + 1.15
    for s in (-1, 1):
        a = [(s * (x + ov), y + ov, e), (s * (x + ov), -y - .2, e), (0, -y - .2, r), (0, y + ov, r)]
        if s < 0: a = [a[1], a[0], a[3], a[2]]
        n0 = len(g.faces); slope(g, *a, rows=6, thick=.1, seed=9 + s, snow=.4)
        g.faces[n0:] = [(f, {'roof': 'blue2', 'roof2': 'glass'}.get(m, m)) for f, m in g.faces[n0:]]
        bulbs(g, (s * (x + ov), y + ov + .04, e + .06), (0, y + ov + .04, r + .08), .2); bulbs(g, (s * (x + ov), -y - .2, e + .06), (s * (x + ov), y + ov, e + .06), .3)
    for f in (y - .1, -y): plate(g, 'dark', [(-x, f, top), (x, f, top), (0, f, r - .12)], .1, (0, 1, 0))
    for a, b in [((s * (x + .09), -y, top - .35), (s * (x + .09), y - .6, top - .35)) for s in (-1, 1)] + [((x, -y - .09, top - .35), (-x, -y - .09, top - .35))]:   # swags of lamps on the black sides
        a, b = Vector(a), Vector(b); n = round((b - a).length / 1.5)
        for k in range(n): bulbs(g, a.lerp(b, k / n), a.lerp(b, (k + 1) / n), .17, ends=k == 0, sag=.6); q = a.lerp(b, k / n); bulbs(g, q, q - Vector((0, 0, 1.3)), .26, ends=False)
    for k in range(3): box(g, 'counter', x + .05, x + .85, -y + .3 + k * .32, -y + .62 + k * .32, 0, .3 + k * .3)   # steps up the side

# ------------------------------------------------------------------------------------------------------------ train
def wheel(g, x, y, r, w=.16):
    s = 1 if x > 0 else -1; lathe(g, 'dark', [(r, -w / 2), (r, w / 2)], 14, (x, y, r), axis='x'); o = x + s * (w / 2 + .012)
    lathe(g, 'gold', [(r * .72, 0), (r * .72, s * .02)], 14, (o, y, r), axis='x'); lathe(g, 'blue', [(r * .3, 0), (r * .3, s * .05)], 8, (o, y, r), axis='x')
def snowy_roof(g, x, y0, y1, z, rise=.2):
    n = 6; c = [(-x + 2 * x * k / n, z + rise * math.sin(math.pi * k / n)) for k in range(n + 1)]
    for lift, m, e in ((0, 'cream', 0), (.055, 'snow', .06)):
        a, b = [[g.add((u * (1 - e / x), yy, h + lift)) for u, h in c] for yy in (y0 + e, y1 - e)]
        for k in range(n): g.face([a[k], a[k + 1], b[k + 1], b[k]], m, out=(0, 0, 1)); g.face([g.add((c[k][0], y0, c[k][1])), g.add((c[k + 1][0], y0, c[k + 1][1])), g.add((c[k + 1][0], y1, c[k + 1][1])), g.add((c[k][0], y1, c[k][1]))], 'cream', out=(0, 0, -1)) if not lift else None
        for r, f in ((a, -1), (b, 1)): i = [g.add((-x * (1 - e / x), (y0 + e) if f < 0 else (y1 - e), z - .08 + lift * .5)), g.add((x * (1 - e / x), (y0 + e) if f < 0 else (y1 - e), z - .08 + lift * .5))]; g.face([*r, i[1], i[0]], m, out=(0, f, 0))
    for s in (-1, 1): box(g, 'cream', s * x - .02, s * x + .02, y0, y1, z - .09, z + .02); bulbs(g, (s * (x + .04), y0, z - .02), (s * (x + .04), y1, z - .02), .22)
    for y in (y0, y1): bulbs(g, (-x, y, z - .02), (x, y, z - .02), .22, ends=False)
def train():
    g = geo('Loco'); X = .78
    box(g, 'blue2', -X, X, -1.75, 1.5, .34, .5)
    lathe(g, 'blue', [(.5, -.35), (.5, 1.42)], 14, (0, 0, 1.02), axis='y')
    for y in (-.2, .35, .9, 1.4): lathe(g, 'cream', [(.515, 0), (.515, .06)], 14, (0, y, 1.02), axis='y')
    lathe(g, 'cream', [(.44, 0), (.4, .05)], 14, (0, 1.46, 1.02), axis='y')
    for k in range(-4, 5): h = math.sqrt(max(0, .36 ** 2 - (k * .08) ** 2)); beam(g, 'grey', (k * .08, 1.53, 1.02 - h), (k * .08, 1.53, 1.02 + h), .03)
    wreath(g, 0, 1.56, 1.02, .46, 1, 16); bulbs(g, (-.3, 1.62, 1.36), (.3, 1.62, 1.36), .15); wreath(g, 0, 1.6, .98, .17, 1, 6)
    for s in (-1, 1): lathe(g, 'glow', [(.0, .0), (.13, .02), (.13, -.12)], 9, (s * .55, 1.56, .72), axis='y'); lathe(g, 'gold', [(.15, -.13), (.15, 0)], 9, (s * .55, 1.55, .72), axis='y', caps=(True, False))
    lathe(g, 'blue', [(.12, 1.45), (.12, 2.2), (.24, 2.38), (.26, 2.5), (.2, 2.52)], 10, (0, 1.05, 0)); lathe(g, 'snow', [(.23, 2.5), (.17, 2.62), (0, 2.66)], 10, (0, 1.05, 0), caps=(False, False))
    for k in range(15): a = k * 1.25; mark(g, 'bulb', .15 * math.cos(a), 1.05 + .15 * math.sin(a), 1.55 + k * .05)
    fir(g, (.13, 1.12, 1.5), (-.13, 1.12, 2.25), .06); lathe(g, 'gold', [(.14, 1.48), (.16, 1.6), (.05, 1.75)], 10, (0, .3, 0))
    box(g, 'blue', -X, X, -1.7, -.35, .5, 1.25); box(g, 'cream', -X - .015, X + .015, -1.72, -.33, 1.22, 1.3)
    for a, b in ((-1, -1.66), (1, -1.66), (-1, -.4), (1, -.4)): box(g, 'blue', a * X - (.09 if a > 0 else 0), a * X + (0 if a > 0 else .09), b - .05, b + .05, 1.3, 2.25)
    for s in (-1, 1): i = [g.add(v) for v in ((s * (X - .04), -1.6, 1.3), (s * (X - .04), -.45, 1.3), (s * (X - .04), -.45, 2.2), (s * (X - .04), -1.6, 2.2))]; g.face(i, 'glass', out=(s, 0, 0))
    for y, f in ((-.4, 1), (-1.68, -1)): i = [g.add(v) for v in ((-X + .08, y, 1.3), (X - .08, y, 1.3), (X - .08, y, 2.2), (-X + .08, y, 2.2))]; g.face(i, 'glass', out=(0, f, 0))
    snowy_roof(g, X + .1, -1.85, -.2, 2.27, .22)
    for s in (-1, 1):
        wheel(g, s * .72, -1.1, .48); wheel(g, s * .72, .95, .32)
        n = 8
        for k in range(n):   # gold arches over the big wheels with lamps on them
            a, b = math.pi * k / n, math.pi * (k + 1) / n; beam(g, 'gold', (s * .84, -1.1 + .56 * math.cos(a), .5 + .56 * math.sin(a)), (s * .84, -1.1 + .56 * math.cos(b), .5 + .56 * math.sin(b)), .07, .2); mark(g, 'bulb', s * .95, -1.1 + .57 * math.cos(a), .5 + .57 * math.sin(a))
        fir(g, (s * .55, -.3, 1.25), (s * .55, 1.4, 1.12), .07, bows=3); bulbs(g, (s * .64, -.3, 1.3), (s * .64, 1.4, 1.17), .2); bulbs(g, (s * (X + .03), -1.7, .52), (s * (X + .03), 1.45, .52), .24)
    box(g, 'cream', -X, X, 1.5, 1.62, .3, .55)
    g = geo('Coach'); y0, y1 = -1.72, 1.72
    box(g, 'blue2', -X, X, y0, y1, .42, .52)
    for s in (-1, 1):
        box(g, 'blue', s * X - .03, s * X + .03, y0, y1, .5, 1.15); box(g, 'cream', s * X - .045, s * X + .045, y0, y1, 1.12, 1.2); box(g, 'cream', s * X - .045, s * X + .045, y0, y1, .46, .52)
        for k in range(8): y = y0 + (y1 - y0) * (k + .5) / 8; plate(g, 'cream', [(s * (X + .035), y - .15, .56), (s * (X + .035), y + .15, .56), (s * (X + .035), y + .15, .9), (s * (X + .035), y, 1.07), (s * (X + .035), y - .15, .9)], .02, (1, 0, 0)); plate(g, 'blue', [(s * (X + .045), y - .11, .6), (s * (X + .045), y + .11, .6), (s * (X + .045), y + .11, .88), (s * (X + .045), y, 1.01), (s * (X + .045), y - .11, .88)], .02, (1, 0, 0))
        for k in range(5): y = y0 + .04 + (y1 - y0 - .08) * k / 4; box(g, 'blue', s * X - .03, s * X + .03, y - .03, y + .03, 1.2, 2.2)
        fir(g, (s * (X + .1), y0, 2.12), (s * (X + .1), y1, 2.12), .075, bows=4); wheel(g, s * .7, 1.05, .32); wheel(g, s * .7, -1.05, .32); bulbs(g, (s * (X + .06), y0, 1.24), (s * (X + .06), y1, 1.24), .24)
        for y in (y0, y1): bulbs(g, (s * (X + .05), y, .55), (s * (X + .05), y, 2.1), .22, ends=False)
    for y in (y0, y1): box(g, 'blue', -X, X, y - .03, y + .03, .5, 1.15); box(g, 'cream', -X, X, y - .04, y + .04, 1.12, 1.2)
    for k in range(4): y = y0 + .45 + k * .85; box(g, 'counter', -X + .06, X - .06, y - .2, y + .2, .85, .92); box(g, 'red', -X + .06, X - .06, y - .24, y - .18, .85, 1.35)
    snowy_roof(g, X + .14, y0 - .1, y1 + .1, 2.24, .18); beam(g, 'iron', (0, y1, .5), (0, y1 + .45, .5), .07)

def small():
    g = geo('Pole'); lathe(g, 'iron', [(.055, 0), (.035, 5.2)], 6); ball(g, 'gold', 0, 0, 5.28, .09); r = random.Random(3)
    lathe(g, 'copper', [(.24, 0), (.3, .34)], 8)
    for z, q, h in ((.34, .52, .75), (.75, .4, .65), (1.15, .27, .55)):
        n = 7; top = g.add((0, 0, z + h)); ring = [g.add((q * (1 if k % 2 == 0 else .7) * math.cos(k * math.pi / n), q * (1 if k % 2 == 0 else .7) * math.sin(k * math.pi / n), z + (.08 if k % 2 else 0))) for k in range(2 * n)]
        for k in range(2 * n): a = (k + .5) * math.pi / n; g.face([ring[k], ring[(k + 1) % (2 * n)], top], 'fir' if k % 3 else 'fir2', out=(math.cos(a), math.sin(a), .5))
        g.face(ring, 'fir', out=(0, 0, -1))
        for k in range(8): a = k * 2.4 + z; mark(g, 'bulb', q * .8 * math.cos(a), q * .8 * math.sin(a), z + .16 + .05 * (k % 3))
    for k in range(4): a = k * 1.7; ball(g, 'red' if k % 2 else 'gold', .4 * math.cos(a), .4 * math.sin(a), .5 + .13 * k, .06, small=True)
    ball(g, 'snow', 0, 0, 1.62, .1, .1, .12)
    g = geo('Table'); lathe(g, 'iron', [(.25, 0), (.05, .05), (.04, 1.05)], 8); lathe(g, 'counter', [(.4, 1.05), (.4, 1.1)], 12); lathe(g, 'snow', [(.0, 1.115), (.16, 1.1)], 7, (.2, .12, 0), caps=(False, False))
    for x, y, m in ((-.2, .1, 'red'), (.12, -.2, 'white')): lathe(g, m, [(.045, 0), (.05, .1)], 7, (x, y, 1.1)); mark(g, 'steam', x, y, 1.22)
    lathe(g, 'red', [(.06, 0), (.06, .05)], 8, (0, .02, 1.1)); lathe(g, 'cream', [(.03, 0), (.03, .12)], 6, (0, .02, 1.15)); lathe(g, 'flame', [(0, 0), (.02, .03), (0, .08)], 5, (0, .02, 1.28)); mark(g, 'bulb', 0, .02, 1.33)

for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)   # the start-up cube, lamp and camera
long_hut(); gable_hut(); booth(); goods(); tree(); carousel(); stage(); train(); small()
o = kit.options()
made = kit.objects_by_material(G); kit.export(made, os.path.abspath(o['out']))
print('market STATS', {k[:-1]: (sum(len(f) - 2 for f, m in g.faces if m not in ('bulb', 'steam')), sum(m == 'bulb' for _, m in g.faces)) for k, g in G.items()}, os.path.getsize(o['out']))

if o['renders']:
    os.makedirs(o['renders'], exist_ok=True); cam = kit.render_setup('900x640'); only = o['only'].split(',') if o.get('only') else ['Long', 'Gable', 'Booth', 'Tree', 'Carousel', 'Stage', 'Loco', 'Coach', 'Pole']
    show = {'Carousel': ('Carousel', 'Spin'), 'Tree': ('Tree', 'Star'), 'Long': ('Long', 'Goods_wool'), 'Gable': ('Gable', 'Goods_gingerbread'), 'Booth': ('Booth',)}
    for name in only:
        own = show.get(name, (name,)); pts = [v for k in own for v in G[k + '_'].verts]; hi = max(v.z for v in pts); size = max(hi, max(max(abs(v.x), abs(v.y)) for v in pts) * 1.7)
        for ob in made: k, _, m = ob.name.rpartition('_'); ob.hide_render = k not in own or m == 'steam'
        for tag, way in (('front', (.55, 1, .42)), ('back', (-.7, -1, .8))): kit.render_views(cam, name, o['renders'], {tag: (tuple(Vector(way).normalized() * size * 1.9 + Vector((0, 0, hi * .45))), (0, 0, hi * .45), 50)})
