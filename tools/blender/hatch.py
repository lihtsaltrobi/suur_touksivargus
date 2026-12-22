# B1616: the ride-hailing taxi: a compact five-door hatch ('Hatch') and its estate ('Touring'), made in Blender from code.
# The proportions are those of a 2013-2018 car of that class; no brand, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python tools/blender/hatch.py -- \
#       --out public/models/hatch.glb [--renders .debug/blender] [--old .debug/blender] [--lod 1] [--blend x.blend]
#
# Both bodies go into one file, their parts named Hatch_paint, Touring_lod1_glass …, with one wheel for the two.
# Always in the background (-b): no window. The tools (geometry, projection, export, renders) are sportcar.py's.
#
# How the body is made: a loft like the sports car's, from the section tables below, and two faces of its own, the nose
# and the tail, as grids welded to the first and the last section. Then the whole is sheared: a section leans back with
# the profile of the nose (NOSE_AT) and of the tail (tail_at: bumper, tailgate, rear window), more so the nearer it is to
# that end. So the tailgate, the rear pillars and the trailing edge of the side glass lean together, as on a real hatch.
# Both bodies have the same tables ahead of the rear doors and differ behind them.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, pchip, refine, to_object, from_object, remove, cylinder_x, Surface, tri_count

# ----------------------------------------------------------------------------------------------------------- numbers
NOSE, TRACK, AXLE, TYRE_R = 2.14, .765, 1.30, .318        # wheelbase 2.60, 205/55 R16 tyres
TAILS = {'Hatch': -2.03, 'Touring': -2.295}                # with the BULGE of both ends 4.33 m and 4.60 m long
ARCH_R = {'front': .352, 'rear': .352}
COWL, WS_TOP, DLO_FRONT = .88, .10, .88                    # foot and top of the windscreen, front tip of the side glass
DLO_REARS = {'Hatch': -1.39, 'Touring': -2.05}
DOOR = (.70, -.40)                                         # front door (acts.js doors.Hatch)

def straight(table, a, b, e=.05):
    """Keeps a table a straight line between the points at a and b (a > b): the windscreen and its pillars are flat."""
    v = dict(table); out = [p for p in table if not b < p[0] < a]
    for u in (a - e, b + e): out.append((u, v[b] + (v[a] - v[b]) * (u - b) / (a - b)))
    return sorted(out, reverse=True)

# (u, value), the front first; x are half widths. FRONT is shared, REAR per body.
FRONT = {
    'ZB': [(2.14, .20), (1.9, .17), (1.3, .165), (0, .165)],
    'W': [(2.14, .860), (1.7, .876), (1.3, .880), (.9, .874), (.5, .868), (-.4, .868)],
    # belt line, ahead of the doors the outer shoulder of the wing
    'WS': [(2.14, .80), (1.75, .822), (1.3, .828), (.88, .818), (0, .808), (-.5, .805)],
    'ZS': [(2.14, .715), (2.01, .755), (1.75, .820), (1.3, .885), (1.05, .912), (.88, .928), (.4, .938), (0, .947), (-.5, .957)],
    # top of the side glass (up the A-pillar and along the roof), ahead of it the crest of the wing
    'XE': [(2.14, .745), (1.75, .768), (1.3, .770), (1.05, .780), (.88, .804), (.1, .660), (-.3, .640), (-.6, .636)],
    'ZE': [(2.14, .760), (2.01, .805), (1.75, .872), (1.3, .926), (1.05, .940), (.88, .944), (.1, 1.330), (-.1, 1.362), (-.3, 1.374), (-.6, 1.376)],
    # side of the windscreen and of the roof, ahead of them the side of the bonnet
    'XC': [(2.14, .57), (1.75, .61), (1.3, .635), (1.05, .675), (.88, .720), (.1, .606), (-.3, .588), (-.6, .584)],
    'ZC': [(2.14, .798), (2.01, .846), (1.75, .908), (1.3, .955), (1.05, .970), (.88, .972), (.1, 1.402), (-.1, 1.428), (-.3, 1.437), (-.6, 1.437)],
    'ZT': [(2.14, .818), (2.01, .868), (1.75, .930), (1.3, .980), (1.05, .994), (.88, .998), (.1, 1.436), (-.1, 1.464), (-.35, 1.476), (-.6, 1.476)],
}
REAR = {
    'Hatch': {
        'ZB': [(-1.3, .18), (-2.03, .27)],
        'W': [(-.9, .874), (-1.3, .882), (-1.7, .876), (-2.03, .862)],
        'WS': [(-1.0, .802), (-1.4, .796), (-2.03, .775)],
        'ZS': [(-1.0, .970), (-1.25, .988), (-1.4, 1.012), (-1.6, 1.018), (-2.03, 1.005)],
        'XE': [(-1.0, .630), (-1.4, .624), (-2.03, .610)],
        'ZE': [(-1.0, 1.362), (-1.4, 1.335), (-2.03, 1.318)],
        'XC': [(-1.0, .578), (-1.4, .572), (-2.03, .556)],
        'ZC': [(-1.0, 1.426), (-1.4, 1.398), (-2.03, 1.362)],
        'ZT': [(-1.0, 1.466), (-1.4, 1.440), (-2.03, 1.396)],
    },
    'Touring': {
        'ZB': [(-1.3, .18), (-2.295, .27)],
        'W': [(-.9, .874), (-1.3, .882), (-1.7, .876), (-2.295, .862)],
        'WS': [(-1.0, .803), (-1.6, .800), (-2.295, .780)],
        'ZS': [(-1.0, .967), (-1.6, .985), (-2.05, 1.004), (-2.295, 1.008)],
        'XE': [(-1.0, .632), (-1.6, .628), (-2.295, .612)],
        'ZE': [(-1.0, 1.374), (-1.6, 1.364), (-2.295, 1.340)],
        'XC': [(-1.0, .580), (-1.6, .576), (-2.295, .560)],
        'ZC': [(-1.0, 1.437), (-1.6, 1.428), (-2.295, 1.394)],
        'ZT': [(-1.0, 1.475), (-1.6, 1.466), (-2.295, 1.428)],
    },
}
# In plan: how much narrower the sections get, by the distance from the end. The face between the corners bulges.
PLAN_NOSE = pchip([(0, .70), (.02, .765), (.06, .835), (.13, .892), (.25, .942), (.45, .982), (.7, 1)])
PLAN_TAIL = pchip([(0, .855), (.02, .905), (.06, .945), (.14, .975), (.3, .995), (.5, 1)])
BULGE = {'nose': .105, 'tail': .055}
# In profile: how far behind the foremost point the nose is at a height, how far ahead of the rearmost the tail is.
NOSE_AT = pchip([(.18, .065), (.28, .020), (.40, .0), (.54, .003), (.63, .017), (.72, .046), (.78, .078), (.825, .115)])
TAIL_AT = {
    'Hatch': pchip([(.22, .09), (.32, .025), (.42, 0), (.56, 0), (.615, .012), (.66, .05), (.80, .068), (.92, .098), (1.0, .135),
                    (1.10, .205), (1.32, .385), (1.40, .445)]),
    'Touring': pchip([(.22, .09), (.32, .025), (.42, 0), (.56, 0), (.615, .012), (.66, .05), (.80, .062), (.92, .080), (1.0, .102),
                      (1.10, .148), (1.34, .275), (1.43, .32)]),
}
LEAN_FROM = {'nose': 1.5, 'tail': 1.2}                     # u ahead of which, and metres before the tail from which it leans

class Shape:
    def __init__(self, body):
        self.body, self.tail, self.dlo_rear = body, TAILS[body], DLO_REARS[body]
        self.c = {}
        for k, front in FRONT.items():
            t = front + REAR[body][k]
            if k in ('XE', 'ZE', 'XC', 'ZC', 'ZT'): t = straight(t, COWL, WS_TOP)
            self.c[k] = pchip(t)
    def profile(self, u):
        """Half a section at u: (x, z) from the middle of the floor out, up the side and over to the middle of the top."""
        c = {k: f(u) for k, f in self.c.items()}
        zb, w, ws, zs = c['ZB'], c['W'], c['WS'], c['ZS']
        lo = zb + .075; h = zs - lo
        k = min(PLAN_NOSE(NOSE - u), PLAN_TAIL(u - self.tail))
        pts = [(0, zb), (w - .13, zb), (w - .024, lo), (w - .013, lo + h * .27), (w - .004, lo + h * .50), (w - .011, lo + h * .72), (w - .001, lo + h * .845),
               (ws, zs), (c['XE'], c['ZE']), (c['XC'], c['ZC']), (c['XC'] * .5, c['ZT'] - (c['ZT'] - c['ZC']) * .24), (0, c['ZT'])]
        return [(x * k, z) for x, z in pts]
    def bow(self, u):
        """The windscreen is curved in plan: how far its middle is ahead of its sides."""
        if u >= COWL: return .13 * max(0, 1 - (u - COWL) / .7) ** 2
        if u >= WS_TOP: return .05 + .08 * (u - WS_TOP) / (COWL - WS_TOP)
        return .05 * max(0, 1 - (WS_TOP - u) / .6) ** 2
    def place(self, x, u, z, top=False, bulge=0.0):
        y = u + bulge
        if u > LEAN_FROM['nose']:
            t = (u - LEAN_FROM['nose']) / (NOSE - LEAN_FROM['nose']); y -= t * t * NOSE_AT(z)
        back = self.tail + LEAN_FROM['tail']
        if u < back: y += ((back - u) / LEAN_FROM['tail']) ** 1.4 * TAIL_AT[self.body](z)
        if top: y += self.bow(u) * (1 - min(1, abs(x) / .66) ** 2)
        return (x, y, z)

class Body(Surface):
    def __init__(self, g):
        super().__init__(g); self.o = to_object(g, 'surface', closed=False); self.skip = (); self.o.hide_render = True

def material_of(s, seg, u):
    if seg == 0: return 'black'
    if seg == 7: return 'glass' if s.dlo_rear < u < DLO_FRONT else 'paint'
    if seg >= 9: return 'glass' if WS_TOP < u < COWL else 'paint'
    return 'paint'

def stations(s, step, keys, tips):
    lib.NOSE, lib.TAIL = NOSE, s.tail
    return lib.stations(step, keys, tips)

def stitch(g, a, b, mat, out):
    """Triangles between two rows of points (index, position along the row 0..1) with different counts."""
    i = j = 0
    while i < len(a) - 1 or j < len(b) - 1:
        if j == len(b) - 1 or i < len(a) - 1 and a[i + 1][1] <= b[j + 1][1] + 1e-9: f = (a[i][0], a[i + 1][0], b[j][0]); i += 1
        else: f = (a[i][0], b[j + 1][0], b[j][0]); j += 1
        g.face(f, mat, out=out)

def loft(s, step, pick=None, extra=(4, 6, 7, 9), tips=(0, .02, .06, .13, .25), keys=None):
    keys = keys or [COWL, WS_TOP, DLO_FRONT, s.dlo_rear, AXLE, -AXLE]
    g, rings = Geo(), []
    for u in stations(s, step, keys, tips):
        pts = s.profile(u); segs = list(range(len(pts) - 1))
        if pick is not None:
            pts = [pts[i] for i in pick]; segs = [9 if pick[i + 1] == 11 else pick[i] for i in range(len(pick) - 1)]
        else: pts, segs = refine(pts, segs, extra)
        k, top = len(pts) - 1, segs.index(9) if 9 in segs else len(segs)
        ring = [g.add(s.place(x, u, z, i >= top)) for i, (x, z) in enumerate(pts)]
        ring += [g.add(s.place(-x, u, z, k - 1 - i >= top)) for i, (x, z) in enumerate(reversed(pts[1:-1]))]
        rings.append((u, ring, segs, k, pts))
    for (u0, a, segs, k, _), (u1, b, _, _, _) in zip(rings, rings[1:]):
        n = len(a)
        for j in range(n):
            seg = segs[j] if j < k else segs[2 * k - 1 - j]
            g.face((a[j], b[j], b[(j + 1) % n], a[(j + 1) % n]), material_of(s, seg, (u0 + u1) / 2))
    for (u, ring, segs, k, pts), end in ((rings[0], 'nose'), (rings[-1], 'tail')): face_grid(s, g, u, ring, segs, k, pts, end)
    return g

def face_grid(s, g, u, ring, segs, k, pts, end):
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
                b = BULGE[end] * (1 - t * t) * math.sin(math.pi * min(1, f * 1.0)) ** .5 * (1 if end == 'nose' else -1)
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
        if len(a) != len(b): stitch(g, a, b, 'paint', out); continue
        for j in range(len(a) - 1):
            mid = abs(1 - (a[j][1] + a[j + 1][1]))
            mat = 'glass' if end == 'tail' and seg == 7 and mid < glassy else 'paint'
            g.face((a[j][0], a[j + 1][0], b[j + 1][0], b[j][0]), mat, out=out)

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
    if 'cut' not in [m.name for m in o.data.materials]: o.data.materials.append(lib.material('cut'))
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
    if not keep: print('B1616 nothing under a', mat, 'band', cols[0]); return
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
            while q is None: r -= .004; q = surf.hit(Vector((ax, ay, r)) + v * 3, -v)[0]
            p.append((q.x, q.y, z))
        res.append((p[0], p[1], d))
    return res
def flat(way, cols): return [((x, way * 3.7, lo), (x, way * 3.7, hi), (0, -way, 0)) for x, lo, hi in cols]
def mirrored(cols): return [(-x, lo, hi) for x, lo, hi in reversed(cols) if x > 0] + list(cols)

LAMP = (.30, 1.36, 1, 40); REARLAMP = {'Hatch': (.35, -1.36, -1, 48), 'Touring': (.35, -1.62, -1, 48)}
HEADLAMP = [(5, .688, .722), (12, .672, .742), (22, .660, .772), (32, .668, .798), (44, .698, .828), (55, .744, .850), (66, .800, .862)]
TAILLAMP = {'Hatch': [(20, .850, .950), (32, .832, .966), (45, .822, .978), (57, .832, .980), (69, .866, .974), (80, .915, .960)],
            'Touring': [(20, .855, .955), (32, .838, .972), (45, .826, 1.000), (57, .834, 1.02), (69, .866, 1.01), (80, .915, .975)]}
def shrink(cols, e, a=1.5): return [(d + (a if i == 0 else -a if i == len(cols) - 1 else 0), lo + e, hi - e) for i, (d, lo, hi) in enumerate(cols)]

def details(s, surf, lod=0):
    g, SIDE, DOWN, hatch = Geo(), (-1, 0, 0), (0, 0, -1), s.body == 'Hatch'
    pickof = (lambda c: c) if not lod else (lambda c: [c[0], c[len(c) // 2], c[-1]] if lod == 1 else [c[0], c[-2]])
    # a head lamp: a dark edge, a grey housing, in it the lens and a strip along the foot out to the wing
    if lod: band(surf, g, 'head', around(surf, LAMP, pickof(shrink(HEADLAMP, .010))), .012, 1, True)
    else:
        band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
        band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .008)), .006, 1, True)
        band(surf, g, 'head', around(surf, LAMP, [(11, .698, .728), (16, .690, .744), (24, .686, .760), (32, .694, .776), (39, .708, .790), (42, .725, .792)]), .009, 1, True)
        band(surf, g, 'head', around(surf, LAMP, [(43, .708, .722), (54, .754, .767), (63, .797, .808)]), .009, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP[s.body], pickof(TAILLAMP[s.body])), .006 if not lod else .012, 2 if not lod else 1, True)
    if not lod: band(surf, g, 'white', around(surf, REARLAMP[s.body], [(27, .882, .902), (45, .868, .892), (52, .872, .892)]), .009, 1, True)
    # the slim grille between the lamps and the wide one in the bumper
    slim = [(0, .672, .738), (.18, .672, .737), (.30, .676, .732), (.40, .688, .724)]
    wide = [(0, .262, .548), (.22, .262, .546), (.40, .264, .534), (.50, .270, .470), (.60, .284, .340)]
    if lod:
        if lod == 1: band(surf, g, 'black', flat(1, [(-.5, .27, .47), (.5, .27, .47)]), .010)
        # one flat floor for the underside, so that the car's shadow has no hole and it does not seem to float
        front, back = NOSE - .2, TAILS[s.body] + .2
        g.face([g.add(Vector(p)) for p in ((-.80, front, .20), (.80, front, .20), (.80, back, .20), (-.80, back, .20))], 'black', out=(0, 0, -1))
        return g
    band(surf, g, 'black', flat(1, mirrored(slim)), .004)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .656, .670), (.18, .656, .670), (.30, .661, .674), (.40, .676, .686)])), .007)
    band(surf, g, 'black', flat(1, mirrored(wide)), .006)
    for z in (.300, .345): band(surf, g, 'hub', flat(1, [(-.45, z, z + .010), (.45, z, z + .010)]), .010)
    band(surf, g, 'white', flat(1, mirrored([(0, .412, .520), (.255, .412, .520)])), .012)
    # fog lamps in the corners of the bumper
    band(surf, g, 'black', around(surf, LAMP, [(35, .350, .385), (40, .325, .465), (50, .325, .485), (57, .350, .470)]), .004, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(42.5, .372, .425), (49, .372, .425)]), .009, 1, True)
    # wing edge, bonnet lines, the dark cowl under the windscreen
    line(surf, g, [(.40, 1.96, 3), (.56, 1.80, 3), (.665, 1.52, 3), (.70, 1.2, 3), (.735, .93, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)
    band(surf, g, 'black', [((x, f(x, COWL + .075)[1], 0), (x, f(x, COWL)[1], 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)
    # doors
    B = DOOR[1]
    line(surf, g, [(3, DOOR[0], .915), (3, DOOR[0], .55), (3, DOOR[0] - .02, .36), (3, .60, .275), (3, 0, .272), (3, B + .05, .272), (3, B, .33), (3, B, .62), (3, B, .945)], SIDE)
    line(surf, g, [(3, B - .01, .275), (3, -.78, .275), (3, -.89, .37), (3, -.945, .53), (3, -1.03, .67), (3, -1.14, .745), (3, -1.215, .84), (3, -1.22, .965)], SIDE)
    line(surf, g, [(3, .93, .245), (3, 0, .240), (3, -.93, .245)], SIDE, .022)
    for y in (B + .13, -1.08): band(surf, g, 'black', [((3, y + e, .838 - h), (3, y + e, .838 + h), SIDE) for e, h in ((-.095, .006), (-.08, .017), (.08, .017), (.095, .006))], .008, 1, True)
    line(surf, g, [(3, DOOR[0] - .02, .935), (3, DOOR[0] - .02, 1.035)], SIDE, .03, lift=.004)
    # the pillars on the glass: B, the end of the rear door's window
    line(surf, g, [(3, B - .03, .945), (3, B - .03, 1.16), (3, B - .03, 1.375)], SIDE, .10, lift=.004)
    line(surf, g, [(3, -1.13, .97), (3, -1.10, 1.16), (3, -1.06, 1.37)], SIDE, .035 if hatch else .07, lift=.004)
    # the black strip at the foot of the side glass
    us = [DLO_FRONT - .06, .4, 0, -.5, -1.0, s.dlo_rear + .02]
    band(surf, g, 'black', [((3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) - .014), (3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) + .012), SIDE) for u in us], .004, 1, True)
    if hatch: line(surf, g, [(3, -1.61, .69), (3, -1.62, .68), (3, -1.74, .68), (3, -1.75, .69), (3, -1.75, .79), (3, -1.74, .80), (3, -1.62, .80), (3, -1.61, .79), (3, -1.61, .70)], SIDE, .008, both=False)
    lips(surf, g); rear(s, surf, g, hatch); top(s, surf, g, hatch); mirrors(g)
    return g

def lips(surf, g, seg=14):
    """A thin flared edge round each wheel arch."""
    for y, r in ((AXLE, ARCH_R['front']), (-AXLE, ARCH_R['rear'])):
        a0 = math.asin((.285 - TYRE_R) / r); rows = []
        for i in range(seg + 1):
            t = a0 + (math.pi - 2 * a0) * i / seg; e = min(1, i / 2, (seg - i) / 2); row = []
            for dr, lift in ((.045, .001), (.012, .012), (-.007, .010), (-.007, -.03)):
                p = (3, y + math.cos(t) * (r + dr), TYRE_R + math.sin(t) * (r + dr)); q = (3, y + math.cos(t) * (r + .012), TYRE_R + math.sin(t) * (r + .012))
                hit = surf.hit(p if dr > .02 else q, (-1, 0, 0))[0]
                row.append((hit.x + (lift * (.3 + .7 * e) if lift > 0 else lift), p[1], p[2]))
            rows.append(row)
        for m in (1, -1):
            idx = [[g.add((x * m, yy, z)) for x, yy, z in row] for row in rows]
            for i in range(seg):
                t = a0 + (math.pi - 2 * a0) * (i + .5) / seg
                for k, way in enumerate(((m, 0, 0), (m, 0, 0), (0, -math.cos(t), -math.sin(t)))):
                    g.face((idx[i][k], idx[i + 1][k], idx[i + 1][k + 1], idx[i][k + 1]), 'paint', out=way)

def rear(s, surf, g, hatch):
    BACK = (0, 1, 0)
    band(surf, g, 'black', flat(-1, mirrored([(0, .27, .375), (.35, .27, .375), (.55, .275, .37), (.64, .29, .345)])), .004)
    # the plate in its recess on the tailgate, a bright strip over it
    band(surf, g, 'black', flat(-1, mirrored([(0, .690, .845), (.29, .690, .845), (.33, .705, .83)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .705, .812), (.255, .705, .812)])), .009)
    band(surf, g, 'chrome', flat(-1, mirrored([(0, .845, .868), (.35, .845, .868)])), .007)
    band(surf, g, 'tail', flat(-1, [(.50, .405, .430), (.60, .405, .430), (.68, .408, .427)]), .006, 1, True)
    # the tailgate's edge
    x = .605
    line(surf, g, [(x - .02, -3.7, .985), (x, -3.7, .90), (x - .005, -3.7, .72), (x - .03, -3.7, .655), (.45, -3.7, .640), (0, -3.7, .640)], BACK)
    # the wiper
    line(surf, g, [(.0, -3.7, 1.055), (.16, -3.7, 1.075), (.34, -3.7, 1.12)], BACK, .018, lift=.012, both=False)

def slab(g, rows, mat):
    """A closed bar through quads given as four corners each, in order."""
    idx = [[g.add(v) for v in r] for r in rows]; mid = lambda a, b: sum((Vector(v) for v in a + b), Vector()) / 8
    for r0, r1, i0, i1 in zip(rows, rows[1:], idx, idx[1:]):
        c = mid(list(r0), list(r1))
        for k in range(4): g.face((i0[k], i0[(k + 1) % 4], i1[(k + 1) % 4], i1[k]), mat, away=c)
    g.face(idx[0], mat, away=mid(list(rows[0]), list(rows[1]))); g.face(idx[-1], mat, away=mid(list(rows[-1]), list(rows[-2])))

def top(s, surf, g, hatch):
    # the spoiler over the rear window with the high brake lamp in its edge
    u = s.tail; long, drop = (.135, .035) if hatch else (.085, .022)
    rows = []
    for t in (-1, -.8, -.4, 0, .4, .8, 1):
        x = t * .49; k = abs(t); z = s.c['ZT'](u) - .030 * t * t; y = s.place(x, u, z, True)[1]; l = long * (1 - .35 * k ** 4)
        rows.append([(x, y + .10, z + .010), (x, y - l, z - drop), (x, y - l, z - drop - .022), (x, y + .05, z - .05)])
    slab(g, rows, 'paint')
    y = min(r[1][1] for r in rows) - .003; z = s.c['ZT'](u) - drop - .011
    v = [g.add(q) for q in ((-.14, y, z - .007), (.14, y, z - .007), (.14, y, z + .007), (-.14, y, z + .007))]; g.face(v, 'tail', out=(0, -1, 0))
    # the aerial
    y = s.tail + (.62 if hatch else .55); z = surf.hit((0, y, 3), (0, 0, -1))[0].z
    slab(g, [[(-.02, y + .07, z), (.02, y + .07, z), (.004, y + .06, z + .008), (-.004, y + .06, z + .008)],
             [(-.016, y - .05, z - .01), (.016, y - .05, z - .01), (.004, y - .05, z + .055), (-.004, y - .05, z + .055)]], 'black')
    if hatch: return
    # the estate's roof rails
    for m in (1, -1):
        rows = []
        for y, h in ((.02, .0), (-.06, .035), (-.5, .045), (-1.0, .046), (-1.5, .044), (-1.86, .035), (-1.95, .0)):
            x = m * .555; z = surf.hit((x, y, 3), (0, 0, -1))[0].z + h
            rows.append([(x - .017, y, z - .006), (x + .017, y, z - .006), (x + .013, y, z + .018), (x - .013, y, z + .018)])
        slab(g, rows, 'chrome')

def mirrors(g):
    """Door mirrors: a dark foot on the corner of the door and a rounded housing in the paint."""
    for m in (1, -1):
        rings = []
        for x, r in ((.835, .55), (.87, .92), (.935, 1.0), (.985, .90), (1.012, .55)):
            c, a, b = (.61 - (x - .835) * .28, .985), .062 * r, .066 * r; ring = []
            for i in range(8):
                t = 2 * math.pi * i / 8 + math.pi / 8
                q = abs(math.cos(t)) ** .7 * math.copysign(1, math.cos(t)), abs(math.sin(t)) ** .7 * math.copysign(1, math.sin(t))
                ring.append(g.add((m * x, c[0] + a * q[0], c[1] + b * q[1])))
            rings.append((ring, Vector((m * x, c[0], c[1]))))
        for (a, ca), (b, cb) in zip(rings, rings[1:]):
            for i in range(8): g.face((a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]), 'paint', away=(ca + cb) / 2)
        g.face(rings[0][0], 'paint', out=(-m, 0, 0)); g.face(rings[-1][0], 'paint', out=(m, 0, 0))
        slab(g, [[(m * .79, .67, .925), (m * .79, .57, .925), (m * .79, .58, .955), (m * .79, .66, .955)],
                 [(m * .90, .64, .935), (m * .90, .56, .935), (m * .90, .57, .965), (m * .90, .63, .965)]], 'black')

# ------------------------------------------------------------------------------------------------------------- wheel
def wheel():
    """One right-hand wheel round the origin, its axle along x, its face towards +x: ten thin spokes in five pairs."""
    g, seg, R, rim = Geo(), 18, TYRE_R, .216
    circle = lambda x, r, n=seg: [g.add((x, r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n))) for i in range(n)]
    rings = [circle(x, r) for r, x in ((rim + .004, -.09), (.29, -.102), (R, -.076), (R, .076), (.29, .102), (rim + .004, .09))]
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(seg):
            t = 2 * math.pi * (i + .5) / seg
            g.face((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]), 'tyre', away=(0, .26 * math.cos(t), .26 * math.sin(t)))
    lip, inner, well = circle(.090, rim + .004), circle(.086, rim - .020), circle(.03, rim - .020)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0))
        g.face((inner[i], inner[j], well[j], well[i]), 'hub', out=(0, -math.cos(t), -math.sin(t)))
    g.face(well, 'hub', out=(1, 0, 0))
    for k in range(5):
        for e in (-1, 1):
            b = 2 * math.pi * k / 5 + math.pi / 2; d0 = b + e * .30; d1 = b + e * .20; q = []
            for r, t in ((.04, d0), (rim - .012, d1)):
                d = Vector((0, math.cos(t), math.sin(t))); n = Vector((0, -math.sin(t), math.cos(t))); w = .017 if r < .1 else .013
                for o in (-1, 1): q.append(d * r + n * o * w)
            f = [g.add(v + Vector((.088 if i < 2 else .080, 0, 0))) for i, v in enumerate(q)]; b0 = [g.add(v + Vector((.05, 0, 0))) for v in q]
            g.face((f[0], f[1], f[3], f[2]), 'rim', out=(1, 0, 0)); c = sum(q, Vector()) / 4 + Vector((.07, 0, 0))
            g.face((f[0], f[2], b0[2], b0[0]), 'rim', away=c); g.face((f[1], f[3], b0[3], b0[1]), 'rim', away=c)
    cap = Geo(); cylinder_x(cap, 'rim', .05, .094, 0, 0, .042, 8); g.extend(cap)
    return g

# ------------------------------------------------------------------------------------------------------------- build
def cut(g, seg):
    o = to_object(g, 'l', closed=True); lib.AXLE, lib.TYRE_R, lib.ARCH_R = AXLE, TYRE_R, ARCH_R
    r = lib.arches(o, seg=seg); remove(o); return r

def build(body):
    s = Shape(body)
    full = cut(loft(s, .125), 26); full.extend(details(s, Body(full)))
    l1 = cut(loft(s, .75, pick=[0, 2, 4, 7, 8, 9, 11], tips=(0, .06, .25), keys=[COWL, WS_TOP, s.dlo_rear]), 8)
    l1.faces = [f for f in l1.faces if f[1] != 'black']; l1.extend(details(s, Body(l1), 1))
    l2 = loft(s, 1.6, pick=[0, 4, 7, 8, 11], tips=(0, .13), keys=[COWL, WS_TOP])
    o = to_object(l2, 'l2', closed=True); l2 = from_object(o); remove(o)
    l2.faces = [f for f in l2.faces if f[1] != 'black']; l2.extend(details(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2}

VIEWS = {'front34': ((4.9, 6.3, 1.9), (0, .1, .66), 55), 'side': ((9.5, 0, 1.0), (0, 0, .7), 50), 'front': ((0, 8.0, 1.1), (0, 0, .7), 50),
         'rear': ((0, -8.0, 1.3), (0, 0, .7), 50), 'rear34': ((-4.6, -6.3, 2.1), (0, -.15, .66), 55), 'top': ((0, 0, 14.5), (0, 0, 0), 50)}

def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups, stats = {'wheel_': wheel()}, {}
    for body in TAILS: groups.update({body + '_' + k: g for k, g in build(body).items()})
    made = [ob for ob in lib.objects_by_material(groups)]
    lib.export(made, os.path.abspath(o['out'])); stats = {k: tri_count(g) for k, g in groups.items()}; stats['bytes'] = os.path.getsize(o['out'])
    print('B1616 STATS', json.dumps(stats))
    if o['blend']: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(o['blend']))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.PALETTE['paint'] = int(o['paint'] if '--paint' in sys.argv else 'c3c9cf', 16)
    bpy.data.materials['paint'].diffuse_color = lib.material_copy_colour(lib.PALETTE['paint'])
    for ob in bpy.data.objects: ob.hide_render = True
    lib.TRACK, lib.AXLE, lib.TYRE_R, lib.VIEWS = TRACK, AXLE, TYRE_R, VIEWS
    cam = lib.render_setup(o['size']); new = lib.collection('new'); lib.place_new(os.path.abspath(o['out']), new)
    lod = 'lod%s_' % o['lod'] if o.get('lod') else ''         # look at a plainer body instead: --lod 1
    lib.show_only(new); wheels = {ob: ob.hide_render for ob in new.objects if ob.name.startswith('wheel_')}
    for body in TAILS:
        for ob in new.objects:
            n = ob.name.split('.')[0]
            if not n.startswith('wheel_'): ob.hide_render = not n.startswith(body + '_' + lod) or not lod and '_lod' in n
        lib.render_views(cam, (lod or 'new-') + body, folder)
    if o['old']:                                              # --old DIR: old-Hatch.ply and old-Touring.ply there
        for body in TAILS:
            old = lib.collection('old-' + body); lib.place_old(os.path.join(o['old'], 'old-%s.ply' % body), old)
            lib.show_only(old); lib.render_views(cam, 'old-' + body, folder)

if __name__ == '__main__': main()
