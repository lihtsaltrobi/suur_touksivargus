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
from classic import *
from tall import lens, skirt, shape, kick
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
def blade(surf, g, way, cols, mat, lift=.013, slant=None, room=.012):
    """A strip in a lamp or round a corner; the exact cut now and then finds nothing, then it is tried a hair aside."""
    cols = under(surf, way, cols, room)
    for e in (0, .0015, -.0015, .003):
        had = len(g.faces); field(surf, g, way, [(q, a + e, lo + e, hi + e) for q, a, lo, hi in cols], mat, lift, slant)
        if len(g.faces) > had: return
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
