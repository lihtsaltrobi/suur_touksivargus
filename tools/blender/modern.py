# B2131: what the electric, sports and luxury cars share (leht.py, taigen.py, kuubik.py ...). As in classic.py every table comes from the car
# itself, so that no two have the same roof, screen or bonnet; here the ends are round in plan, the lamps run round the corners, a roof may be black
# or of cloth, and wheels may be closed discs. A car's script makes a kit.Numbers and calls run(type, F), with the numbers of classic.py and:
#   round           how far a corner of the nose and of the tail is drawn in: (nose, tail), 0 square, .25 an egg
#   recolour        function (y, z, up, colour) -> colour of a face of the bare body, all of its plainer ones too: a black roof, a cloth top
#   far             function (f, lod, n) as in classic.py; besides its flat pieces f.lamp(way, columns of kit.wrap(), colour) lays a lamp round a corner
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import classic
from carkit import patch
from classic import *
from tall import skirt, shape, kick
from family import bonnet, foot, tall, pillar as up_rows, plate as laid_plate

kit.PALETTE.update(blue=0x1a5fb4, seam=0x8b939d)
SOFT = ((.040, 0), (.010, .24), (0, .50), (.010, .75), (.030, .92))      # a flank that bulges a little

def numbers(c, F):
    a, b = getattr(F, 'round', (.16, .12)); more = getattr(F, 'more', {}); curve = lambda e: pchip([(0, 1 - e), (.02, 1 - e * .74), (.06, 1 - e * .48), (.13, 1 - e * .26), (.25, 1 - e * .10), (.50, 1), (.9, 1)])
    F.more = {**dict(FLANK=SOFT, PLAN_NOSE=curve(a), PLAN_TAIL=curve(b), BULGE={'nose': .09, 'tail': .05}), **more}
    if not hasattr(F, 'bow'): F.bow = 1
    return classic.numbers(c, F)

# --------------------------------------------------------------------------------------------------------- the pieces
def sides(s, surf, g, n, c, rear=None, foot=None, handles=(), grip='paint', pillars=(), edge='black', over=None, wide=.018, arch='paint', lip=.034, low=None, creases=(), mirror=(0, 0, 0), size=(.077, .062), glass='paint', w=.010):
    """The doors by the row, rear: the rear door's edge from the sill to the belt, handles [(y, z)], dark pillars on the glass [((y, z), (y, z), width)], the edge
    round the side glass (over: another colour along its upper edge), the edges of the arches down to the height low, creases [(points, width, colour, lift)], the mirrors."""
    A, B = doors(s, surf, g, n, c, rear, foot, w); belt = s.c['ZS']
    for y, z in handles: kit.handle(surf, g, y, z, grip)
    for pts, a, mat, lift in creases: line(surf, g, side(pts), SIDE, a, mat, lift)
    for a, b, v in pillars: line(surf, g, side([a, b]), SIDE, v, 'black', .004)
    st = stops(n); kit.window_edge(s, g, st, wide, .007, over or edge, foot=False); kit.window_edge(s, g, st, wide, .007, edge, top=False)
    x = n.DLO_FRONT - .20; X = s.c['WS'](x); dx, dy, dz = mirror
    kit.mirrors(g, X - .035 + dx, x + dy, belt(x) + .085 + dz, *size, ((X - .075, x + .09 + dy, belt(x) - .01), (X + .045 + dx, x + .045 + dy, belt(x) + .03 + dz)), glass)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, arch, low or max(n.TYRE_R * .92, s.c['ZB'](n.AXLE) + .07), lip)
    return A, B
def strips(surf, g, way, cols, mat, lift=.006):
    """A piece across the middle of an end by its right half: (x, low, high) from the middle outwards."""
    band(surf, g, mat, flat(way, mirrored(cols)), lift)
def under(surf, way, cols, room=.012):
    """Columns kept off the edge of the bonnet or boot, over which a strip would run far: seen from ahead or the side those lie almost flat."""
    def low(kind, at, lo, hi):
        far = lambda z: surf.hit((at, way * 3.7, z), (0, -way, 0))[0] if kind == 'x' else surf.hit((3, at, z), SIDE)[0]
        top = hi
        while top > lo + .012 and ((a := far(top + room)) is None or (b := far(top)) is None or (a - b).to_2d().length > .028): top -= .004
        return kind, at, min(lo, top - .010), top
    return [low(*c) for c in cols]
def order(surf, way, slant, cols):
    """Only the columns whose feet and heads follow one another outwards along the cut: crossed ones would turn the cutter inside out."""
    e = math.radians(slant); at = lambda c: [q[0] * math.cos(e) - q[1] * way * math.sin(e) for q in c[:2]]; res, last = [], [-9, -9]
    for c, w in zip(cols, wrap(surf, way, slant, cols)):
        v = at(w)
        if min(p - q for p, q in zip(v, last)) > .006: res.append(c); last = v
        else: print('crossed, left out:', c, [round(p - q, 3) for p, q in zip(v, last)])
    return res
def cut(surf, g, way, cols, mat, lift, slant):
    """A piece round a corner; the exact cut now and then finds nothing or all of the body, then it is tried a hair aside."""
    for e in (0, .0015, -.0015, .003, -.004, .006):
        had, v = len(g.faces), len(g.verts); field(surf, g, way, [(q, a + e, lo + e, hi + e) for q, a, lo, hi in cols], mat, lift, slant); new = g.verts[v:]
        if new and max(abs(p.x) for p in new) - min(abs(p.x) for p in new) < .75 and max(p.y for p in new) - min(p.y for p in new) < 1.4 and max(p.z for p in new) < max(c[3] for c in cols) + .05: return
        del g.faces[had:], g.verts[v:]
    print('no cut for', mat, cols)
def blade(surf, g, way, cols, mat, lift=.013, slant=None, room=.012):
    """A strip in a lamp or round a corner."""
    slant = slant or (38 if way > 0 else 42); cut(surf, g, way, order(surf, way, slant, under(surf, way, cols, room)), mat, lift, slant)
def lens(surf, g, way, cols, mat, edge='black', lift=.007, slant=None, e=.010):
    """A lamp round a corner with a dark edge, kept off the bonnet."""
    slant = slant or (38 if way > 0 else 42); cols = order(surf, way, slant, under(surf, way, cols)); k = len(cols) - 1
    if edge: cut(surf, g, way, [(q, a + (0 if 0 < i < k else -e if (i == 0) == (q == 'x') else e), lo - e, hi + e * .8) for i, (q, a, lo, hi) in enumerate(cols)], edge, lift * .45, slant)
    cut(surf, g, way, cols, mat, lift, slant)
class Eye:
    """A piece as a slanting eye sees it, for a corner that leans back too far to be drawn from straight ahead or from the side: at, a point of the body seen from an
    end ('x', x, z), from the side ('u', y, z) or from above ('top', x, y); turn: how far outwards, tilt: how far from above it is looked at. The pieces are given in metres
    from that point: (outwards, up)."""
    def __init__(self, surf, g, way, at, turn, tilt):
        self.surf, self.g, (k, p, q) = surf, g, at; a, b = math.radians(turn), math.radians(tilt)
        self.c = surf.hit(*{'x': ((p, way * 3.7, q), (0, -way, 0)), 'u': ((3, p, q), SIDE), 'top': ((p, q, 3), DOWN)}[k])[0]; self.d = Vector((-math.sin(a) * math.cos(b), -way * math.cos(a) * math.cos(b), -math.sin(b)))
        self.r = Vector((math.cos(a), -way * math.sin(a), 0)); self.u = self.r.cross(self.d); self.u = self.u if self.u.z > 0 else -self.u
    def at(self, r, u): return self.c + self.r * r + self.u * u
    def cols(self, cols, mat, lift=.008):
        """By its columns (outwards, low, high)."""
        for e in (0, .0012, -.0012, .003):
            had, v = len(self.g.faces), len(self.g.verts); band(self.surf, self.g, mat, [(self.at(r + e, lo + e), self.at(r + e, hi + e), self.d) for r, lo, hi in cols], lift, 1, True); new = self.g.verts[v:]
            if new and max((p - self.c).length for p in new if p.x > 0) < .75: return
            del self.g.faces[had:], self.g.verts[v:]
        print('no cut for', mat, cols)
    def piece(self, pts, mat, lift=.008, edge=None, e=.012):
        """By its convex outline, with a dark edge."""
        if edge: m = Vector((sum(p[0] for p in pts), sum(p[1] for p in pts))) / len(pts); self.cols(outline([tuple(Vector(p) + (Vector(p) - m).normalized() * e * 1.3) for p in pts]), edge, lift * .45)
        self.cols(outline(pts), mat, lift)
    def round(self, r, u, w, mats=('chrome', 'head'), ring=.012, lift=.013, h=None, seg=10):
        """A round light in it."""
        for m in (1, -1):
            f = lambda v: Vector((v.x * m, v.y, v.z)); c = self.at(r, u)
            for mat, e, l in zip(mats, (0, ring * 2), (0, .005)): patch(self.surf, self.g, mat, f(c), f(self.r), f(self.u), w - e, (h or w) - e, f(self.d), lift + l, 2.0, seg, 2, .3)
def tray(surf, g, way, x, lo, hi, u, side_lo=None, mat='black', lift=.006):
    """The dark lower edge of an end from the middle to x, round the corner to u beside the wheel."""
    kit.around_end(surf, g, mat, way, 38 if way > 0 else 42, [('x', 0, lo, hi), ('x', x, lo, hi), ('u', u, side_lo or lo + .02, hi)], lift)

def aero(R, rim=.74, slots=5, at=(.24, .66), wide=(.030, .085), face='rim', dish='hub', slot='black', cap=(.14, 'hub'), seg=20, dome=.012, twist=0, ring=True):
    """A closed wheel cover, its measures as shares of the tyre's radius: a bright edge, a disc a little domed, slots that widen outwards (twist: how far they lean), a cap."""
    g = Geo(); r = R * rim; circle = kit.tyre(g, R, r, R * .885, seg); q = lambda v: .090 + dome * math.sin(math.pi * min(1, max(0, 1 - v / rim)) * .75)
    rows = [(circle(.090, r + .004), 'rim' if ring else face), (circle(.088, r - .012), dish), (circle(q(.62) , R * .60), face), (circle(q(.36), R * .36), face), (circle(q(.1), R * cap[0]), None)]
    if not ring: rows = [rows[0], *rows[2:]]
    for (a, mat), (b, _) in zip(rows, rows[1:]):
        for i in range(seg): j = (i + 1) % seg; g.face((a[i], a[j], b[j], b[i]), mat if mat != dish or ring else face, out=(1, 0, 0))
    g.face(circle(q(.1) + .004, R * cap[0]), cap[1], out=(1, 0, 0))
    for k in range(slots):
        t = math.pi / 2 + 2 * math.pi * (k + .5) / slots; v = []
        for f, w, e in ((at[0], wide[0], 0), (at[1], wide[1], twist)):
            d, o = Vector((0, math.cos(t + e), math.sin(t + e))), Vector((0, -math.sin(t + e), math.cos(t + e))); v.append([g.add(d * R * f + o * R * w * m + Vector((q(f) + .007, 0, 0))) for m in (-1, 1)])
        g.face((v[0][0], v[0][1], v[1][1], v[1][0]), slot, out=(1, 0, 0))
    return g
def spokes(R, rim=.74, n=5, pair=None, wide=(.030, .040), cap=.045, face=None):
    """The open wheel of carkit.py by shares of the tyre; face: another colour of its spokes."""
    g = kit.wheel(R, R * rim, pair, wide, R * .885, n, cap)
    if face:
        lip = R * rim - .021; mid = lambda f: sum((g.verts[i] for i in f), Vector()) / len(f); g.faces = [(f, face if m == 'rim' and mid(f).yz.length < lip - .006 else m) for f, m in g.faces]
    return g

# ------------------------------------------------------------------------------------------------------------- build
class Far(classic.Far):
    def lamp(self, way, cols, mat, least=.012, most=.12): kit.corner(self.surf, self.g, way, cols, mat, least, most)

def over(g, F):
    """The colours of the bare body by the car's own rule."""
    f = getattr(F, 'recolour', None)
    if f:
        res = []
        for q, m in g.faces:
            P = [g.verts[i] for i in q]; k = sum(((P[i]).cross(P[(i + 1) % len(P)]) for i in range(len(P))), Vector()).normalized(); c = sum(P, Vector()) / len(P); res.append((q, f(c.y, c.z, k.z, m)))
        g.faces = res
    return g

def far(s, surf, lod, n, F):
    g = Geo(); F.far(Far(g, surf, n), lod, n); kit.floor(g, n.TRACK, n.NOSE - .15, n.TAIL + .15, min(.26, s.c['ZB'](0) + .01)); return g

def build(c, F):
    n, s = numbers(c, F); kit.AHEAD = min(3.7, n.NOSE + 1.3); back = getattr(n, 'REAR_GLASS', None)
    full = over(kit.cut(kit.loft(n, s, STEP, keys=ends(n), extra=getattr(F, 'extra', (6, 9)), tips=getattr(F, 'tips', (0, .02, .06, .13, .25))), n, 20), F); surf, g = Body(full), Geo()
    F.front(s, surf, g, n, c); F.flank(s, surf, g, n, c); F.rear(s, surf, g, n, c); full.extend(g)
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .04, 'tail': .02}}); high = max(s.c['ZE'](u) for u in n.CORNERS) - .10; few = getattr(F, 'few', None) or [n.COWL, n.WS_TOP, *(back or ()), n.DLO_REAR, min(u for u in n.CORNERS if s.c['ZE'](u) > high)]
    l1 = over(plain(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 9, 11], tips=getattr(F, 'far_tips', (0, .10)), keys=few), n, 6)), F); l1.extend(far(s, Body(l1), 1, n, F))
    q.DLO_FRONT = n.COWL; o = to_object(kit.loft(q, s, 4, pick=[0, 2, 7, 8, 9, 11], tips=(0,), keys=getattr(F, 'fewer', few)), 'l2', closed=True); l2 = over(plain(from_object(o)), F); remove(o)
    l2.extend(far(s, Body(l2), 2, n, F))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': F.wheel(n.TYRE_R)}, n

def run(name, F):
    o = kit.options(); os.makedirs(os.path.dirname(os.path.abspath(o['out'])), exist_ok=True); rows = template.rows_of()
    if name not in rows: raise SystemExit(name + ' has no row in public/car-types.js')
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups, n = build(rows[name], F); kit.run(o, 'B2131', groups, [''], n, '%06x' % getattr(F, 'show', 0xc3c9cf))
