# B2130: what the old square cars share (kopikas.py, volang.py, kroket.py ...). family.py bends the soft bodies of the 2000s to a car; an old one
# has upright flat glass, thin pillars, a cabin that stands on a shoulder, bumpers that are bars of their own and small steel wheels, so here
# every table comes from the car itself, as in laada.py, and the pieces are bars, round lamps, bright edges and pressed discs.
#
# A car's script makes a kit.Numbers and calls run(type, F). True metres, y forwards, z up, as one reads them off a side view:
#   nose, tail      the faces of the body (the bumpers stand out of them)
#   screen          foot and top of the windscreen; back: top and foot of a saloon's rear window (left out: the window is in the face of the tail)
#   window          the ends of the side glass
#   top, belt, glass   the lines [(y, z)] front first: the middle of bonnet, roof and boot; the shoulder and foot of the glass; the upper edge of the
#                   side glass with its upright ends (ahead of and behind it: the crest of the wings)
#   half            [(y, half width)] of the body, shoulder [(y, how far the belt line lies inside it)], tumble: how far the glass leans in, by its height
#   flat            [(y, half width)] of the flat top: bonnet, foot and top of the screen, roof, rear window, boot; drop [(y, how far its edge lies under its middle)]
#   edge            [(y, half width)] of the crest of the wings, where it does not lie .02 inside the shoulder
#   nose_at, tail_at, lean   as in family.py; bow: how much of the usual curve the windscreen has; keys: more stations; more: other Numbers of carkit.py
#   front, rear, flank   functions (s, surf, g, n, c); far(put, lod, n): what the plainer bodies show; wheel(R): the wheel
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import carkit as kit
import template
from carkit import Geo, Body, Shape, pchip, straight, band, line, flat, mirrored, wrap, outline, rim, slab, to_object, from_object, remove
from template import SIDE, DOWN, BACK, BACK_ON, side, plain
from family import true_line, lens, field, face, mirror_pts, bar, across

STEP, TIPS = .42, (0, .03, .12)
BOX = ((.030, 0), (.004, .22), (0, .50), (.006, .74), (.018, .945))      # an almost flat flank

class Upright(Shape):
    """A cabin whose side glass has upright ends of its own, behind an almost flat windscreen."""
    def __init__(self, n):
        self.n, self.tail, self.dlo_rear = n, n.TAIL, n.DLO_REAR
        self.c = {k: pchip(straight(t, n.COWL, n.WS_TOP) if k in ('XC', 'ZC', 'ZT') else t) for k, t in n.T.items()}
    def bow(self, u): return super().bow(u) * self.n.BOW

def numbers(c, F):
    track, front, rear, tyre = c['wheels'][:4]; axle = (rear - front) / 2; back = getattr(F, 'back', None)
    b = dict(BULGE={'nose': .012, 'tail': .010}, PLAN_NOSE=pchip([(0, .972), (.03, .99), (.12, 1), (.5, 1)]), PLAN_TAIL=pchip([(0, .968), (.03, .988), (.12, 1), (.5, 1)]),
        FLANK=BOX, BOW=getattr(F, 'bow', .4), ZB=[(F.nose, .29), (F.nose - .4, .27), (F.tail + .4, .27), (F.tail, .30)], ARCH={'front': .045, 'rear': .042}); b.update(getattr(F, 'more', {}))
    nose, tail = F.nose - b['BULGE']['nose'], F.tail + b['BULGE']['tail']
    n = kit.Numbers(**b, NOSE=nose, TAIL=tail, TRACK=track, AXLE=axle, TYRE_R=tyre / 2, ARCH_R={k: tyre / 2 + v for k, v in b['ARCH'].items()}, COWL=F.screen[0], WS_TOP=F.screen[1], DLO_FRONT=F.window[0],
        DLO_REAR=F.window[1], NOSE_AT=pchip(F.nose_at), TAIL_AT=pchip(F.tail_at), LEAN_FROM={'nose': nose - getattr(F, 'dip', .25), 'tail': F.lean}, T={})
    if back: n.REAR_GLASS = tuple(back)
    s = Upright(n); ZT, ZS, ZE = true_line(s, F.top, True), true_line(s, F.belt), true_line(s, F.glass); fix = [n.COWL, n.WS_TOP, *(back or ())]
    if not back:                                             # where the side glass of a leaning tail ends: by where one sees it
        n.DLO_REAR = min((u for u, _ in ZE), key=lambda u: abs(s.place(0, u, F.window[2] if len(F.window) > 2 else 1.1)[1] - F.window[1]))
    n.CORNERS = [u for u, _ in ZE if n.DLO_REAR < u < n.DLO_FRONT] + list(getattr(F, 'keys', ()))
    us = sorted({u for t in (ZT, ZS, ZE) for u, _ in t} | {u for t in (F.half, F.shoulder, F.flat, F.drop) for u, _ in t if tail <= u <= nose} | set(fix) | {nose, tail}, reverse=True)
    zt, zs, ze, w, sh, xc, dr = (pchip(t) for t in (ZT, ZS, ZE, F.half, F.shoulder, F.flat, F.drop)); hold = lambda f, a, b: pchip(straight([(u, f(u)) for u in us], a, b))
    if back: zt, xc, dr = (hold(f, *back) for f in (zt, xc, dr))
    zt, xc, dr = (hold(f, n.COWL, n.WS_TOP) for f in (zt, xc, dr)); ws = lambda u: w(u) - sh(u); own = pchip(F.edge) if hasattr(F, 'edge') else None
    inside = lambda u: n.DLO_REAR - .001 <= u <= n.DLO_FRONT + .001 or u < n.DLO_REAR and not back
    n.T = {'ZB': b['ZB'], 'W': [(u, w(u)) for u in us], 'WS': [(u, ws(u)) for u in us], 'ZS': ZS, 'ZE': ZE, 'ZT': [(u, zt(u)) for u in us], 'ZC': [(u, zt(u) - dr(u)) for u in us], 'XC': [(u, xc(u)) for u in us],
        'XE': [(u, ws(u) - (max(.012, F.tumble * (ze(u) - zs(u))) if inside(u) or not own else ws(u) - own(u))) for u in us]}
    for k, v in getattr(F, 'tables', {}).items(): n.T[k] = v
    return n, Upright(n)

def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, n.AXLE, -n.AXLE, *n.CORNERS, *(getattr(n, 'REAR_GLASS', None) or ())]
def stops(n): return kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS)

# --------------------------------------------------------------------------------------------------------- the pieces
def box(g, x0, x1, y0, y1, z0, z1, mat): slab(g, [[(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] for x in (x0, x1)], mat)

BLADE = [(-.050, 0, 0), (-.012, .04, 0), (0, .30, 0), (0, .70, 0), (-.012, .96, 0), (-.055, 1, 0)]           # a plain bright bar
RUBBER = [(-.080, .03, 0), (-.014, 0, 0), (0, .30, 1), (.010, .33, 1), (.010, .61, 1), (0, .64, 0), (0, .84, 0), (-.020, 1, 0), (-.090, .97, 0)]   # with a dark strip along its middle
def bumper(g, way, right, z0, z1, mats=('chrome', 'black'), cut=BLADE):
    """A bar carried round the corners. right: its face from above from the middle to its end on the flank [(x, y)] (the first one not at 0); cut: its section
    [(how far out, share of the height, which of mats from there on)]."""
    path = [(-a, b) for a, b in reversed(right)] + list(right); rows = []
    for i, (x, v) in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]; t = Vector((b[0] - a[0], b[1] - a[1])).normalized(); o = Vector((t.y, -t.x)) * -way
        rows.append([(x + o.x * e, v + o.y * e, z0 + (z1 - z0) * f) for e, f, _ in cut])
    idx = [[g.add(p) for p in r] for r in rows]
    for i in range(len(rows) - 1):
        mid = sum((Vector(p) for p in (rows[i][0], rows[i][-1], rows[i + 1][0], rows[i + 1][-1])), Vector()) / 4
        for j in range(len(cut) - 1): g.face((idx[i][j], idx[i + 1][j], idx[i + 1][j + 1], idx[i][j + 1]), mats[cut[j][2]], away=mid)
    for r in (idx[0], idx[-1]): g.face(r, mats[0], out=(0, -way, 0))
def corner(y, back, wide, way, c=.055, bowed=0, seat=0):
    """The usual path of a bumper: straight, round the corner, back along the flank to y back. bowed: how far its middle is ahead of its corners."""
    path = [(wide - c * 1.4, y - way * bowed), (wide - .012, y - way * (c + bowed)), (wide, y - way * (c * 2 + bowed)), (wide - seat, back)]
    return ([(wide * .45, y - way * bowed * .25)] if bowed else []) + path
def horns(g, way, y, x, z0, z1, mat='chrome', w=.026, deep=.030):
    """Upright horns on a bumper."""
    for m in (1, -1):
        slab(g, [[((x + e) * m, y - way * .02, z), ((x + e) * m, y + way * d, z), ((x - e) * m, y + way * d, z), ((x - e) * m, y - way * .02, z)] for z, e, d in ((z0, w * .7, deep * .5), (z0 + .03, w, deep), (z1 - .03, w, deep), (z1, w * .6, deep * .4))], mat)

def glass_edge(s, g, us, wide=.018, lift=.006, mat='chrome'):
    """The bright rubber along the sides of a windscreen or a rear window (us: its stations)."""
    for m in (1, -1):
        rows = []
        for u in us:
            P = s.profile(u); a, b = (Vector(s.place(P[i][0] * m, u, P[i][1], True)) for i in (9, 10)); o = Vector((m * lift * .5, lift * (1 if u > 0 else -1), lift)); rows.append((g.add(a + o), g.add(a + (b - a).normalized() * wide + o)))
        for a, b in zip(rows, rows[1:]): g.face((a[0], b[0], b[1], a[1]), mat, out=(0, 1 if us[0] > 0 else -1, 1))
def screens(s, surf, g, n, mat='chrome', w=.012):
    """Bright (or dark) rubber all round the windscreen and a saloon's rear window, the dark air inlet at its foot, two wipers' rests."""
    f, xc = (lambda x, u: s.place(x, u, 1, True)[1]), s.c['XC']; W = xc(n.COWL) * .985
    band(surf, g, 'black', [((x, f(x, n.COWL + .050), 0), (x, f(x, n.COWL + .004), 0), DOWN) for x in (-W, 0, W)], .004)
    if not mat: return
    at = [(n.COWL - .014, 1), (n.WS_TOP + .014, 1)] + ([(b + e, -1) for b, e in zip(n.REAR_GLASS, (-.014, .014))] if hasattr(n, 'REAR_GLASS') else [])
    for u, _ in at: k = xc(u) * .985; band(surf, g, mat, [((x, f(x, u + w), 0), (x, f(x, u - w), 0), DOWN) for x in (-k, 0, k)], .007)
    glass_edge(s, g, [n.COWL, n.COWL - .10, n.WS_TOP + .10, n.WS_TOP], mat=mat)
    if hasattr(n, 'REAR_GLASS'): a, b = n.REAR_GLASS; glass_edge(s, g, [a, a - .10, b + .10, b], mat=mat)
def tail_window(surf, g, inner, outer, mat='black', w=.018, wiper=True):
    """The window in the face of a steep tail, whose glass otherwise runs to the edge of the roof: inner, its right half from the middle of its foot to the
    middle of its head [(x, z)], outer: as many points on the edge of the body; between the two the tail is painted, and dark rubber lies on the edge."""
    for (a, b), (c, d) in zip(zip(inner, outer), zip(inner[1:], outer[1:])): face(surf, g, -1, [a, c, d, b], 'paint', .005, both=True)
    rim(surf, g, -1, mirror_pts(inner[1:-1]), w, .014, mat, both=False)
    if wiper: x, z = inner[1][0], inner[0][1]; across(surf, g, -1, [(-.02, z + .02), (x * .3, z + .055), (x * .62, z + .115)], .016, 'hub', .014)
def lid(surf, g, *lines, w=.009):
    """The gaps of bonnet and boot seen from above, on both sides: [(x, y)] each."""
    for q in lines: line(surf, g, [(x, y, 3) for x, y in q], DOWN, w)
def ridge(surf, g, rows, mat='paint'):
    """A raised middle of the bonnet: [(y, half width, height, how broad its slope is)] from the front."""
    top = lambda x, u: surf.hit((x, u, 3), DOWN)[0].z
    idx = [[g.add(p) for p in ((-w, u, top(w, u) - .004), (-w + e, u, top(0, u) + h), (w - e, u, top(0, u) + h), (w, u, top(w, u) - .004))] for u, w, h, e in rows]
    for p, q in zip(idx, idx[1:]):
        for k, way in enumerate(((-1, 0, .6), (0, 0, 1), (1, 0, .6))): g.face((p[k], q[k], q[k + 1], p[k + 1]), mat, out=way)
    g.face(idx[0], mat, out=(0, 1, .2))

def plate(g, y, way, z, half=.255, high=.100, back='black'):
    """A number plate that stands free at y."""
    if back: g.face([g.add(v) for v in ((-half - .012, y - way * .004, z - .010), (half + .012, y - way * .004, z - .010), (half + .012, y - way * .004, z + high + .010), (-half - .012, y - way * .004, z + high + .010))], back, out=(0, way, 0))
    g.face([g.add(v) for v in ((-half, y, z), (half, y, z), (half, y, z + high), (-half, y, z + high))], 'white', out=(0, way, 0))
def disc_at(g, x, y, z, r, way, mat, seg=10, dome=0, ring=None, both=True, deep=0):
    """A round thing standing on a flat face at y: a lens, a ring's inside, a horn. ring: (radius, colour) of a bright ring round it, deep: how far back its wall goes."""
    for m in (1, -1) if both else (1,):
        P = lambda rr, yy: [g.add((x * m + rr * math.cos(2 * math.pi * (i + .5) / seg), yy, z + rr * math.sin(2 * math.pi * (i + .5) / seg))) for i in range(seg)]
        a = P(r, y); t = g.add((x * m, y + way * dome, z))
        for i in range(seg): g.face((t, a[i], a[(i + 1) % seg]), mat, out=(0, way, 0))
        if ring:
            b = P(ring[0], y + way * .003)
            for i in range(seg): g.face((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]), ring[1], out=(0, way, 0))
            if deep:
                d = P(ring[0], y - way * deep)
                for i in range(seg): g.face((b[i], b[(i + 1) % seg], d[(i + 1) % seg], d[i]), ring[1], away=(x * m, y - way * deep / 2, z))
def grid(g, half, z0, z1, y, bars=0, ribs=0, mat='chrome', w=.006, deep=.012, back='black', taper=1):
    """A flat grille at y: a dark ground with level bars and upright ribs that stand out of it; taper: how wide its foot is."""
    if back: g.face([g.add(v) for v in ((-half * taper, y, z0), (half * taper, y, z0), (half, y, z1), (-half, y, z1))], back, out=(0, 1, 0))
    for i in range(bars):
        t = (i + 1) / (bars + 1); z = z0 + (z1 - z0) * t; e = half * (taper + (1 - taper) * t); q = [g.add(v) for v in ((-e, y + deep, z - w), (e, y + deep, z - w), (e, y + deep, z + w), (-e, y + deep, z + w))]; g.face(q, mat, out=(0, 1, 0))
    for i in range(ribs):
        x = -half + 2 * half * (i + 1) / (ribs + 1); g.face([g.add(v) for v in ((x * taper - w, y + deep, z0), (x * taper + w, y + deep, z0), (x + w, y + deep, z1), (x - w, y + deep, z1))], mat, out=(0, 1, 0))
def frame(g, pts, y, wide, deep, mat='chrome'):
    """A bright frame inside the outline pts [(x, z)] of a flat face, standing out from y by deep."""
    n = len(pts); cx, cz = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n; rows = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[i - 1], pts[(i + 1) % n]; e1, e2 = Vector((x - a[0], z - a[1])).normalized(), Vector((b[0] - x, b[1] - z)).normalized(); o = Vector((-e1.y - e2.y, e1.x + e2.x)); o = o / max(.5, o.length) ** 2 * 2
        if o.dot(Vector((cx - x, cz - z))) < 0: o = -o
        rows.append([g.add(v) for v in ((x, y - .02, z), (x, y + deep, z), (x + o.x * wide, y + deep, z + o.y * wide), (x + o.x * wide, y - .004, z + o.y * wide))])
    for i in range(n):
        j = (i + 1) % n; mid = (Vector(g.verts[rows[i][0]]) + g.verts[rows[j][3]]) / 2 - Vector((0, .02, 0))
        for k in range(3): g.face((rows[i][k], rows[j][k], rows[j][k + 1], rows[i][k + 1]), mat, away=mid)

def doors(s, surf, g, n, c, rear=None, foot=None, w=.010):
    """The gaps of the doors by the row's own door (public/car-types.js), rear: the rear door's edge [(y, z)] from the sill to the belt."""
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; sill = foot or max(d['sill'], s.c['ZB'](0) + .05)
    line(surf, g, side([(A, belt(A) - .004), (A, sill), (B + .02, sill), (B, sill + .014), (B, belt(B) - .004)]), SIDE, w)
    if rear: line(surf, g, side([(B - .01, sill), *rear]), SIDE, w)
    return A, B
def catch(surf, g, ys, z, mat='chrome', half=.075, high=.010, lift=.018):
    """Bright handles: a bar over a small dark hollow; z: a height or one each."""
    for i, y in enumerate(ys):
        h = z[i] if isinstance(z, (tuple, list)) else z
        band(surf, g, 'black', [((3, y + e, h - .016), (3, y + e, h + .016), SIDE) for e in (-half * .7, half * .7)], .004, 1, True); band(surf, g, mat, [((3, y + e, h - high), (3, y + e, h + high), SIDE) for e in (-half, half)], lift, 1, True)
def strip(surf, g, pts, w=.014, mat='chrome', lift=.008): line(surf, g, side(pts), SIDE, w, mat, lift)
def pillar(surf, g, a, b, w, mat='paint', lift=.005): line(surf, g, side([a, b]), SIDE, w, mat, lift)
def mirror(g, x, y, z, mat='chrome', w=.13, h=.082, foot=.05, stalk='chrome'):
    """A small square mirror on a stalk, x: the skin of the door."""
    for m in (1, -1):
        a, b = x + foot, x + foot + w; slab(g, [[(q * m, y - .030, z + e), (q * m, y + .022, z + e + .006), (q * m, y + .022, z + h - e - .006), (q * m, y - .030, z + h - e)] for q, e in ((a, .003), (b, .010))], mat)
        slab(g, [[(q * m, y + .014, k), (q * m, y - .012, k), (q * m, y - .012, k + .018), (q * m, y + .014, k + .018)] for q, k in ((x - .03, z - .022), (a + .025, z + .012))], stalk)
def under(g, half, a, b, z0, z1): box(g, -half, half, b, a, z0, z1, 'black')   # what hangs under the floor: these stand high
def flaps(g, x, ys, low=.17, high=.34):
    """Mud flaps behind the wheels."""
    for m in (1, -1):
        for y in ys: g.face([g.add(v) for v in (((x - .07) * m, y, low), ((x + .07) * m, y, low), ((x + .07) * m, y, high), ((x - .07) * m, y, high))], 'black', out=(0, -1, 0)); g.face([g.add(v) for v in (((x - .07) * m, y + .012, low), ((x + .07) * m, y + .012, low), ((x + .07) * m, y + .012, high), ((x - .07) * m, y + .012, high))], 'black', out=(0, 1, 0))
def eyes(surf, g, x, z, r, ring=.018, tilt=3, turn=4, out=.016, hood='paint', bezel='chrome', seg=14, back=.16):
    """A round lamp on both sides of a front: a short tube (hood) that the body holds, a bright ring, a thin dark one, a domed lens."""
    a, b = math.radians(tilt), math.radians(turn); axis = Vector((math.sin(b) * math.cos(a), math.cos(b) * math.cos(a), math.sin(a))); u = Vector((math.cos(b), -math.sin(b), 0)); v = u.cross(axis); v = v if v.z > 0 else -v
    at = lambda i, k: u * (math.cos(2 * math.pi * (i + .5) / seg) * k) + v * (math.sin(2 * math.pi * (i + .5) / seg) * k); hit = surf.hit((x, 3, z), (0, -1, 0))[0]; lift = 0
    for i in range(seg):
        q = surf.hit(hit + at(i, r) + axis, -axis, 2.0)[0]
        if q is not None: lift = max(lift, (q - hit - at(i, r)).dot(axis))
    c = hit + axis * (min(lift, .09) + out)
    for m in (1, -1):
        put = lambda p: g.add((p.x * m, p.y, p.z)); rows = [[put(c + axis * e + at(i, k)) for i in range(seg)] for e, k in ((-back, r), (0, r), (.005, r - ring * .3), (.004, r - ring), (-.004, r - ring - .007))]; top = put(c + axis * .024)
        o = Vector((axis.x * m, axis.y, axis.z)); mid = c - axis * .1; mid = Vector((mid.x * m, mid.y, mid.z)); lens_ = [put(c + axis * .010 + at(i, (r - ring) * .62)) for i in range(seg)]
        for i in range(seg):
            j = (i + 1) % seg; g.face((rows[0][i], rows[0][j], rows[1][j], rows[1][i]), hood, away=mid)
            for k, mat in ((1, bezel), (2, bezel), (3, 'hub')): g.face((rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]), mat, out=o)
            g.face((rows[4][i], rows[4][j], lens_[j], lens_[i]), 'head', out=o); g.face((lens_[i], lens_[j], top), 'head', out=o)
def exhaust(g, x, y, z, r=.024, long=.45):
    p = Geo(); kit.cylinder_x(p, 'hub', -long, 0, 0, 0, r, 8)
    for v in p.verts: v.x, v.y, v.z = x + v.y, y - v.x, z + v.z
    g.extend(p)

def disc(R, rim=.60, narrow=.84, face='rim', dish='seam', ring=True, cap=(.22, 'rim', .014), holes=(10, .43, .052, 'black'), white=0, seg=18, wall=None):
    """A pressed steel wheel on a narrow tyre, its measures as shares of the tyre's radius: the rim, a bright trim ring or none, a dish in shade, the raised
    middle, a cap (radius, colour, how far it is domed), holes (how many, on which circle, half their size, colour), white: how far out a white ring on the tyre reaches."""
    g = Geo(); r = R * rim; circle = kit.tyre(g, R, r, wall or R * .87, seg); c = R * cap[0]; mid = max(r * .74, c + .02)
    rows = [(circle(.092, r + .004), 'rim' if ring else face), (circle(.076, r - .016), dish), (circle(.080, mid), face), (circle(.092, c), None)]
    for (a, mat), (b, _) in zip(rows, rows[1:]):
        for i in range(seg): j = (i + 1) % seg; g.face((a[i], a[j], b[j], b[i]), mat, out=(1, 0, 0))
    if white:
        a, b = circle(.0935, r + .010), circle(.1035, R * white)
        for i in range(seg): j = (i + 1) % seg; g.face((a[i], a[j], b[j], b[i]), 'white', out=(1, 0, 0))
    k = circle(.096, c); m = circle(.096 + cap[2], c * .55); t = g.add((.098 + cap[2] * 1.15, 0, 0))
    for i in range(seg): j = (i + 1) % seg; g.face((k[i], k[j], m[j], m[i]), cap[1], out=(1, 0, 0)); g.face((m[i], m[j], t), cap[1], out=(1, 0, 0))
    if holes:
        num, at, size, mat = holes; at, size = at * R, size * R; x = .086
        for i in range(num):
            a = 2 * math.pi * (i + .5) / num; o = Vector((x, at * math.cos(a), at * math.sin(a))); u, v = Vector((0, math.cos(a), math.sin(a))) * size, Vector((0, -math.sin(a), math.cos(a))) * size
            g.face([g.add(o + u * p + v * q) for p, q in ((1, 0), (.5, .86), (-.5, .86), (-1, 0), (-.5, -.86), (.5, -.86))], mat, out=(1, 0, 0))
    for v in g.verts: v.x *= narrow
    return g

# ------------------------------------------------------------------------------------------------------------- build
class Far:
    """Flat pieces on the ends of a plainer body, by where they are seen from straight on."""
    def __init__(self, g, surf, n): self.g, self.surf, self.n = g, surf, n
    def put(self, way, pts, mat, both=True, y=None, gap=.012):
        if y is None: y = max((h.y * way for h in (self.surf.hit((x * k, way * 3.7, z), (0, -way, 0))[0] for x, z in pts for k in (1, .5)) if h), default=0) * way + way * gap
        for m in (1, -1) if both else (1,): self.g.face([self.g.add((x * m, y, z)) for x, z in pts], mat, out=(0, way, 0))
        return y
    def quad(self, way, x0, x1, z0, z1, mat, **k): return self.put(way, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], mat, x0 > -.001, **k)
    def round(self, way, x, z, r, mat, seg=6, **k): return self.put(way, [(x + r * math.cos(2 * math.pi * (i + .5) / seg), z + r * math.sin(2 * math.pi * (i + .5) / seg)) for i in range(seg)], mat, **k)
    def bar(self, way, y, back, half, z0, z1, mat='chrome', ends=True):
        for q, out in ((((-half, y, z0), (half, y, z0), (half, y, z1), (-half, y, z1)), (0, way, 0)), (((-half, y, z1), (half, y, z1), (half, y - way * .10, z1), (-half, y - way * .10, z1)), (0, 0, 1))): self.g.face([self.g.add(v) for v in q], mat, out=out)
        if ends: kit.pane(self.g, [(half, y, z0), (half, back, z0), (half, back, z1), (half, y, z1)], mat, (1, 0, 0))

def far(s, surf, lod, n, F):
    g = Geo(); F.far(Far(g, surf, n), lod, n); kit.floor(g, n.TRACK, n.NOSE - .15, n.TAIL + .15, min(.26, s.c['ZB'](0) + .01)); return g

def build(c, F):
    n, s = numbers(c, F); kit.AHEAD = min(3.7, n.NOSE + 1.3); back = getattr(n, 'REAR_GLASS', None)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), extra=getattr(F, 'extra', (6,)), tips=getattr(F, 'tips', TIPS)), n, 20); surf, g = Body(full), Geo()
    F.front(s, surf, g, n, c); F.flank(s, surf, g, n, c); F.rear(s, surf, g, n, c); full.extend(g)
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': 0, 'tail': 0}}); high = max(s.c['ZE'](u) for u in n.CORNERS) - .08; few = getattr(F, 'few', None) or [n.COWL, n.WS_TOP, *(back or ()), n.DLO_REAR, min(u for u in n.CORNERS if s.c['ZE'](u) > high)]
    l1 = plain(kit.cut(kit.loft(q, s, 4, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .06), keys=few), n, 6)); l1.extend(far(s, Body(l1), 1, n, F))
    q.DLO_FRONT = n.COWL; o = to_object(kit.loft(q, s, 4, pick=[0, 2, 7, 8, 9, 11], tips=(0,), keys=getattr(F, 'fewer', few)), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(s, Body(l2), 2, n, F))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': F.wheel(n.TYRE_R)}, n

def run(name, F):
    o = kit.options(); os.makedirs(os.path.dirname(os.path.abspath(o['out'])), exist_ok=True); rows = template.rows_of()
    if name not in rows: raise SystemExit(name + ' has no row in public/car-types.js')
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups, n = build(rows[name], F); kit.run(o, 'B2130', groups, [''], n, '%06x' % (getattr(F, 'show', None) or 0xc3c9cf))
