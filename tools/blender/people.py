# B1823: the people made in Blender from code, after the sheets drawn for them: for now one figure, the young man in the hoodie, the
# cargo trousers and the trainers with the short messy hair. Flat facets, no textures.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/people.py -- --out public/models/people.glb
#
# In the file a mesh is <piece>_<colour>. public/person-model.js colours it and hangs it on the joints of person-art.js. Pieces:
#   head face hair high torso            in the frame of the body (its origin on the ground); face: brows, whites, mouth; high: the locks no hat covers
#   lids iris pupil                      lids: both eyes, shut; iris and pupil: one eye about the empty at_eye, the empty at_look: 1 cm further out
#   arm fore hand thigh shin shoe        his left ones, each about its own joint; the game mirrors them for the right
# Colours: skin coat hair low shoe white and their shades, one letter more (public/person-model.js `shades`).
#
# Frame here ("the sheet"): x to the reader's right in a front view (his left), y up, z towards the nose; the figure's units, crown 1.99,
# ground 0. Turned into Blender's (x right, +y forwards, z up) when written, so that the game gets its front towards -z.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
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

# --------------------------------------------------------------------------------------------------------------------- head
# Each row from the front middle round his left side: the middle, beside the nose, the outer corner of the eye, the edge from the
# cheekbone to the jaw, in front of the ear, behind it, the back of the skull.
SKULL = [
    [(0, 1.850, .130), (.040, 1.850, .118), (.074, 1.850, .086), (.096, 1.850, .045), (.100, 1.850, -.020), (.070, 1.850, -.110), (0, 1.850, -.140)],
    [(0, 1.812, .174), (.036, 1.812, .162), (.092, 1.812, .116), (.116, 1.812, .062), (.120, 1.812, -.020), (.085, 1.812, -.130), (0, 1.812, -.160)],
    [(0, 1.752, .190), (.036, 1.752, .177), (.110, 1.752, .128), (.133, 1.752, .064), (.135, 1.750, -.020), (.100, 1.750, -.140), (0, 1.750, -.175)],
    [(0, 1.645, .190), (.036, 1.645, .177), (.109, 1.648, .128), (.128, 1.645, .063), (.133, 1.645, -.010), (.098, 1.645, -.110), (0, 1.645, -.140)],
    [(0, 1.560, .189), (.034, 1.560, .177), (.080, 1.572, .148), (.092, 1.546, .072), (.110, 1.562, .024), (.088, 1.570, -.050), (0, 1.570, -.080)]]
CHIN = [(0, 1.509, .179), (.034, 1.509, .172), (.059, 1.521, .157), (.092, 1.546, .072)]     # the edge of the jaw, below
NECK = [(0, .094), (.052, .086), (.088, .036), (.089, -.035), (.055, -.083), (0, -.086)]
def head():
    g = Geo(); c = (0, 1.68, .02)
    rows = [both(r) for r in SKULL]
    sweep(g, rows, 'skin', ('skin', None))
    low = SKULL[-1]
    for m in (lambda p: p, lambda p: (-p[0], p[1], p[2])):
        S, B = [m(p) for p in low], [m(p) for p in CHIN]
        for i in range(3): facet(g, (S[i], S[i + 1], B[i + 1], B[i]), 'skin', c)
        # Under the jaw to the throat, darker.
        t = [m(p) for p in ((0, 1.474, .0960), (.050, 1.478, .0880), (.0890, 1.506, .038), (.0900, 1.556, -.034))]
        for q in ((B[0], B[1], t[1], t[0]), (B[1], B[2], t[1]), (B[2], B[3], t[2], t[1]), (B[3], S[4], t[3], t[2])): facet(g, q, 'skind', (0, 1.60, .06))
        u = [(x * .98, y, z - .003) for x, y, z in (S[4], (t[3][0], 1.574, t[3][2]), t[2], B[3])]
        for q in ((u[0], u[1], u[2]), (u[0], u[2], u[3])): poly(g, 'skind', q, out=(0, 0, -1))     # seen from behind
    b = SKULL[-1][4:]; poly(g, 'skind', b + [(-x, y, z) for x, y, z in reversed(b[:-1])], out=(0, -1, 0))
    sweep(g, [both([(x, y, z) for x, z in NECK]) for y in (1.575, 1.40)], 'skin')
    # The nose: a wedge with a narrow ridge and a darker triangle underneath.
    b, t, w, v = (.0062, 1.674, .1835), (.0068, 1.625, .2335), (.0240, 1.6205, .183), (0, 1.599, .194)
    n = lambda p: (-p[0], p[1], p[2]); o = (0, 1.63, .17)
    poly(g, 'skin', (b, t, n(t), n(b)), out=(0, 0, 1))
    for m in (lambda p: p, n): poly(g, 'skin', (m(b), m(t), m(w)), away=o); poly(g, 'skind', (m(t), m(w), v), away=o)
    poly(g, 'skind', (t, n(t), v), away=o)
    ear(g); return g
def ear(g):
    # (z, y) of the rim and the hollow, and how far each corner stands off the head.
    rim = [(-.011, 1.7000, .159), (-.047, 1.7045, .176), (-.066, 1.6870, .186), (-.074, 1.6600, .190), (-.060, 1.6230, .179), (-.032, 1.5970, .158), (.008, 1.5940, .124), (.016, 1.6600, .126)]
    hollow = [(-.021, 1.6780, .157), (-.044, 1.6800, .170), (-.053, 1.6640, .175), (-.044, 1.6370, .168), (-.018, 1.6230, .151), (-.008, 1.6260, .145), (-.012, 1.6440, .147), (-.006, 1.6610, .146)]
    for m in (1, -1):
        P = lambda q, d=0: [(m * (x + d), y, z) for z, y, x in q]; R, H, D = P(rim, .003), P(hollow, .004), P(hollow, -.005); c = (m * .10, 1.648, -.01)
        root = [(m * .098, 1.648 + (y - 1.648) * .72, .002 + z * .55) for z, y, x in rim]
        # The rim leans in to the hollow: the hollow's edge stands a hair lower than the rim.
        for i in range(8):
            j = (i + 1) % 8
            facet(g, (R[i], R[j], H[j], H[i]), 'skin', c); facet(g, (R[i], R[j], root[j], root[i]), 'skin', (m * .16, 1.648, -.012))
            poly(g, 'skine', (H[i], H[j], D[j], D[i]), out=Vector((m * .3, 1.652 - (H[i][1] + H[j][1]) / 2, -.03 - (H[i][2] + H[j][2]) / 2)))
        poly(g, 'skine', D, out=(m, 0, .3))

# The eye on the right of the sheet; the other is its mirror image, the brows and the grin are not.
EYE = [(.0430, 1.6985), (.0750, 1.7085), (.1070, 1.7075), (.1062, 1.6780), (.0990, 1.6570), (.0850, 1.6480), (.0660, 1.6480), (.0510, 1.6570), (.0440, 1.6760)]
LOOK = (.0705, 1.6765)
def oval(w, h, n=10, top=1.0):
    """An upright oval, its top cut flat where the lid lies over it."""
    full = lambda t: math.copysign(abs(t) ** .8, t)     # a little fuller than an ellipse
    pts = [(w * full(math.sin(2 * math.pi * (i + .5) / n)), h * full(math.cos(2 * math.pi * (i + .5) / n))) for i in range(n)]
    return [(x, min(y, h * top)) for x, y in pts]
def face(skin):
    out = ground(skin); g = Geo()
    a, b = (.043, out(.043, 1.677)), (.107, out(.107, 1.677)); slope = (b[1] - a[1]) / (b[0] - a[0])     # the eye lies flat, turned a little outwards
    flat = lambda x, y: a[1] + (abs(x) - a[0]) * slope
    n = Vector((-slope, 0, 1)).normalized(); lift = max(out(x, y) - flat(x, y) for x, y in EYE) + .0022
    for m in (1, -1):
        eye = [(m * x, y, flat(x, y) + lift) for x, y in EYE]; poly(g, 'eye', eye, out=(0, 0, 1))
        # The upper lid: a dark bar standing out over the iris.
        bar = [(.0400, 1.6930), (.0560, 1.7010), (.0755, 1.7045), (.1095, 1.7040)]; th = [.0060, .0070, .0072, .0062]; P = lambda x, y, d: (m * x, y, flat(x, y) + lift + d)
        for i in range(3):
            (x0, y0), (x1, y1) = bar[i:i + 2]; t0, t1 = th[i:i + 2]; c = Vector(P((x0 + x1) / 2, (y0 + y1) / 2, 0))
            for q in ((P(x0, y0, .009), P(x1, y1, .009), P(x1, y1 + t1, .008), P(x0, y0 + t0, .008)), (P(x0, y0, .009), P(x1, y1, .009), P(x1, y1, -.004), P(x0, y0, -.004)),
                      (P(x0, y0 + t0, .008), P(x1, y1 + t1, .008), P(x1, y1 + t1, -.004), P(x0, y0 + t0, -.004))): poly(g, 'lid', q, away=c + Vector((0, .003, -.004)))
    band(g, 'hairb', [(.0240, 1.7290), (.0650, 1.7480), (.1090, 1.7660), (.1265, 1.7390)], [(.0330, 1.7040), (.0700, 1.7210), (.1095, 1.7350), (.1240, 1.7355)], out, .009)
    band(g, 'hairb', [(-.0300, 1.7260), (-.0700, 1.7415), (-.1090, 1.7575), (-.1290, 1.7330)], [(-.0330, 1.7030), (-.0700, 1.7150), (-.1095, 1.7275), (-.1265, 1.7300)], out, .009)
    ribbon(g, 'mouth', [(-.0350, 1.5690), (0, 1.5695), (.0230, 1.5735), (.0460, 1.5810), (.0610, 1.5920), (.0685, 1.6020)], [.0050, .0074, .0080, .0080, .0078, .0060], out, .0032)
    # The lids of a blink cover the whole eye and carry the lashes at their foot.
    lids = Geo(); cx, cy = .0755, 1.6775
    # Its rim: round the eye and round the dark bar over it, the outermost points of both.
    rim = sorted([(cx + (x - cx) * 1.13, cy + (y - cy) * 1.10) for x, y in EYE] + [(.0375, 1.6890), (.0375, 1.7010), (.0550, 1.7110), (.0755, 1.7145), (.1120, 1.7130), (.1120, 1.7000)])
    def chain(pts):
        q = []
        for x, y in pts:
            while len(q) > 1 and (q[-1][0] - q[-2][0]) * (y - q[-2][1]) <= (q[-1][1] - q[-2][1]) * (x - q[-2][0]): q.pop()
            q.append((x, y))
        return q[:-1]
    rim = chain(rim) + chain(rim[::-1])
    for m in (1, -1):
        big = [(m * x, y, flat(x, y) + lift + .0105) for x, y in rim]
        poly(lids, 'skin', big, out=(0, 0, 1)); c = mid(big) - Vector((0, 0, .02))
        for i in range(len(big)): j = (i + 1) % len(big); p, q = big[i], big[j]; poly(lids, 'skin', (p, q, (q[0], q[1], q[2] - .014), (p[0], p[1], p[2] - .014)), away=c)
        lash = [(.0440, 1.6640), (.0600, 1.6560), (.0900, 1.6555), (.1060, 1.6630)]
        for (x0, y0), (x1, y1) in zip(lash, lash[1:]): poly(lids, 'lid', [(m * x, y, flat(x, y) + lift + .0125) for x, y in ((x0, y0 - .003), (x1, y1 - .003), (x1, y1 + .003), (x0, y0 + .003))], out=(0, 0, 1))
    disc = lambda pts, d: [(x, y, x * slope + d) for x, y in pts]
    iris, pupil = Geo(), Geo()
    poly(iris, 'iris', disc(oval(.0182, .0285, 12), .0022), out=(0, 0, 1)); poly(pupil, 'pupil', disc([(x, y + .0055) for x, y in oval(.0092, .0185, 8)], .0042), out=(0, 0, 1))
    at = Vector((LOOK[0], LOOK[1], flat(*LOOK) + lift))
    return g, lids, iris, pupil, {'eye': at, 'look': at + Vector((.01, 0, .01 * slope))}

# --------------------------------------------------------------------------------------------------------------------- hair
# A lock: stations of four points: the upper edge, the crease at its front, under the crease, inside the hair. Ends in a tip.
def lock(g, stations, tip=None, mats=('hair', 'hairs', 'hairs', 'hair'), base=None):
    rows = [list(s) for s in stations]
    if base: rows.insert(0, [base])
    if tip: rows.append([tip])
    sweep(g, rows, mats, (None if base else mats[1], None if tip else mats[1]))
def undercut(g):
    """The short sides and the nape, dark: from the front of the sideburn to the middle of the back."""
    cols = [[(.108, 1.822, .098), (.136, 1.757, .072), (.138, 1.724, .050), (.133, 1.650, .044)],
            [(.126, 1.835, .010), (.148, 1.757, .010), (.144, 1.712, .000), (.132, 1.654, .018)],
            [(.126, 1.840, -.080), (.150, 1.755, -.074), (.152, 1.690, -.082), (.116, 1.598, -.038)],
            [(.090, 1.840, -.140), (.108, 1.750, -.140), (.104, 1.672, -.150), (.066, 1.531, -.082)],
            [(0, 1.840, -.160), (0, 1.745, -.186), (0, 1.664, -.176), (0, 1.531, -.093)]]
    rows = [both([c[k] for c in cols]) for k in range(4)]
    c = (0, 1.72, -.02); n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for i in range(n - 1): facet(g, (a[i], a[i + 1], b[i + 1], b[i]), 'hairu', c)
    # The edges down to the skin: in front of the sideburn, below it, and across the nape.
    for m in (1, -1):
        f = [(m * x, y, z) for x, y, z in cols[0]]; q = [(m * (x - .012), y, z - .002) for x, y, z in cols[0]]
        for i in range(3): poly(g, 'hairu', (f[i], f[i + 1], q[i + 1], q[i]), out=(0, 0, 1))
    r = rows[-1]; inner = [(x * .86, y + .010, z * .86 + .004) for x, y, z in r]
    for i in range(n - 1): poly(g, 'hairu', (r[i], r[i + 1], inner[i + 1], inner[i]), out=(0, -1, 0))
def cap(g):
    """The hair under the locks, seen only between them."""
    a = both([(0, 1.808, .178), (.046, 1.812, .165), (.094, 1.814, .118), (.118, 1.814, .060), (.124, 1.825, -.020), (.090, 1.825, -.135), (0, 1.825, -.165)])
    b = [(x * .84, 1.862, z * .84) for x, y, z in a]; t = [(x * .50, 1.892, z * .50) for x, y, z in a]; sweep(g, [a, b, t], 'hairs', (None, 'hairs'))
def crown(g):
    """The high quiff: from the crown forwards over his right brow. A ridge, a bright roof down to a rim, a dark side below it."""
    ridge = [(-.190, 1.9580, .198), (-.139, 1.9490, .135), (-.030, 1.9900, .022), (.070, 1.9560, -.030), (.058, 1.9480, -.098)]
    left = [(-.190, 1.9580, .198), (-.138, 1.9280, .198), (-.022, 1.9330, .152), (.050, 1.9240, .092), (.104, 1.9080, .010), (.106, 1.9180, -.070), (.058, 1.9480, -.098)]
    right = [(-.190, 1.9580, .198), (-.196, 1.9240, .140), (-.166, 1.9220, .040), (-.118, 1.9280, -.060), (-.030, 1.9260, -.128), (.058, 1.9480, -.098)]
    c = Vector((-.03, 1.90, .02))
    tri = lambda *p: poly(g, 'hair', p, away=c)
    R, L, K = ridge, left, right
    tri(R[0], R[1], L[1]); tri(R[1], L[1], L[2]); tri(R[1], R[2], L[2]); tri(R[2], L[2], L[3]); tri(R[2], L[3], L[4]); tri(R[2], R[3], L[4]); tri(R[3], L[4], L[5]); tri(R[3], R[4], L[5])
    tri(R[0], R[1], K[1]); tri(R[1], K[1], K[2]); tri(R[1], R[2], K[2]); tri(R[2], K[2], K[3]); tri(R[2], K[3], K[4]); tri(R[2], R[3], K[4]); tri(R[3], R[4], K[4])
    # The side: from the rim down into the hair; at the tip it juts out like a chin.
    foot = {0: (-.205, 1.9080, .230), 1: (-.150, 1.8750, .205), 2: (-.022, 1.8850, .135), 3: (.060, 1.8750, .080), 4: (.098, 1.8650, .008), 5: (.094, 1.8650, -.075), 6: (.052, 1.8800, -.110)}
    loop = [(L[i], foot[i]) for i in range(7)] + [(K[4], (-.028, 1.8800, -.120)), (K[3], (-.108, 1.8750, -.058)), (K[2], (-.148, 1.8700, .040)), (K[1], (-.182, 1.8800, .140)), (L[0], foot[0])]
    for (a, a1), (b, b1) in zip(loop, loop[1:]): facet(g, (a, b, b1, a1), 'hairs', (-.03, 1.90, .02))
    ch = [foot[0], foot[1], (-.182, 1.8800, .140)]; low = (-.192, 1.8780, .218)
    for a, b in ((ch[0], ch[1]), (ch[2], ch[0])): poly(g, 'hairs', (a, b, low), away=(-.15, 1.90, .16))
    poly(g, 'hairs', (ch[1], ch[2], low), out=(0, -1, 0))
def hair():
    g, high = Geo(), Geo(); undercut(g); cap(g); crown(high)
    # The long sweep from the parting over the brow to his right: a bright roof over a dark face.
    lock(high, [[(.070, 1.8640, .124), (.060, 1.8480, .166), (.058, 1.8260, .156), (.040, 1.835, .09)],
                [(.028, 1.8920, .150), (.012, 1.8570, .202), (.016, 1.8220, .176), (.010, 1.850, .08)],
                [(-.032, 1.9130, .166), (-.040, 1.8520, .216), (-.036, 1.8080, .180), (-.030, 1.850, .08)],
                [(-.096, 1.9030, .182), (-.115, 1.8180, .238), (-.110, 1.7860, .185), (-.080, 1.840, .09)],
                [(-.162, 1.8810, .192), (-.164, 1.8060, .238), (-.159, 1.7900, .188), (-.130, 1.840, .13)],
                [(-.220, 1.8690, .212), (-.214, 1.8330, .238), (-.207, 1.8180, .204), (-.195, 1.840, .18)]], tip=(-.2660, 1.8620, .240), base=(.092, 1.8330, .118))
    # The lower sweep, its tip under the other's with a notch between.
    lock(g, [[(-.040, 1.8180, .186), (-.040, 1.8000, .198), (-.044, 1.7860, .182), (-.040, 1.810, .15)],
             [(-.130, 1.8080, .208), (-.128, 1.7820, .216), (-.126, 1.7600, .182), (-.110, 1.790, .13)],
             [(-.210, 1.8120, .212), (-.206, 1.7800, .220), (-.190, 1.7430, .172), (-.162, 1.780, .15)]], tip=(-.2740, 1.7550, .232), mats=('hair', 'hairm', 'hairs', 'hairs'))
    # The point that almost touches the brow.
    lock(g, [[(.004, 1.8300, .182), (.022, 1.8260, .200), (.050, 1.8130, .172), (.020, 1.830, .15)],
             [(-.046, 1.8030, .194), (-.026, 1.7960, .212), (.006, 1.7830, .193), (-.02, 1.800, .17)]], tip=(-.0680, 1.7230, .212), mats=('hairm', 'hairm', 'hairs', 'hairs'))
    # The tucked end above his right ear.
    lock(g, [[(-.120, 1.8100, .150), (-.150, 1.7900, .175), (-.132, 1.7600, .130), (-.100, 1.790, .10)],
             [(-.185, 1.7900, .100), (-.232, 1.7360, .125), (-.150, 1.7220, .075), (-.130, 1.770, .06)]], tip=(-.2140, 1.6780, .072), mats=('hairm', 'hairs', 'hairs', 'hairs'))
    # Behind the parting: the low lock over the ear, and the broad one above it that runs to the back.
    lock(g, [[(.120, 1.8640, .032), (.146, 1.8000, .050), (.124, 1.7860, .045), (.090, 1.840, .02)],
             [(.160, 1.8320, -.035), (.186, 1.7800, -.022), (.146, 1.7560, -.022), (.110, 1.820, -.05)]], tip=(.2080, 1.7580, -.098), base=(.088, 1.8160, .098))
    lock(high, [[(.106, 1.8820, .058), (.124, 1.8560, .050), (.114, 1.8420, .040), (.060, 1.860, .02)],
                [(.128, 1.9040, -.050), (.192, 1.8360, -.045), (.150, 1.8140, -.040), (.060, 1.870, -.06)],
                [(.104, 1.8960, -.128), (.166, 1.8120, -.135), (.132, 1.7880, -.110), (.040, 1.860, -.11)],
                [(.070, 1.8620, -.172), (.110, 1.7980, -.186), (.092, 1.7760, -.160), (.030, 1.830, -.14)]], tip=(.030, 1.7820, -.206), base=(.092, 1.8380, .108), mats=('hair', 'hairs', 'hairs', 'hair'))
    # The two diagonals across the back.
    lock(high, [[(.074, 1.9060, -.112), (.074, 1.8460, -.166), (.066, 1.8200, -.160), (0, 1.860, -.10)],
                [(.022, 1.9100, -.126), (.016, 1.8260, -.194), (.016, 1.8000, -.172), (0, 1.860, -.10)],
                [(-.040, 1.9080, -.128), (-.034, 1.8180, -.202), (-.030, 1.7920, -.175), (-.020, 1.860, -.10)],
                [(-.118, 1.8800, -.100), (-.128, 1.7900, -.165), (-.112, 1.7680, -.140), (-.060, 1.850, -.08)]], tip=(-.1820, 1.7340, -.100))
    lock(g, [[(.140, 1.8060, -.110), (.170, 1.7460, -.112), (.130, 1.7260, -.105), (.080, 1.790, -.10)],
             [(.070, 1.8200, -.160), (.076, 1.7180, -.186), (.070, 1.6960, -.150), (.040, 1.790, -.13)],
             [(-.020, 1.8100, -.186), (-.026, 1.7040, -.208), (-.024, 1.6840, -.170), (-.010, 1.790, -.14)]], tip=(-.1160, 1.6860, -.150), base=(.130, 1.7900, -.045))
    # His right side, combed back over the ear.
    lock(g, [[(-.100, 1.8900, .120), (-.166, 1.8160, .130), (-.140, 1.7900, .120), (-.060, 1.850, .10)],
             [(-.136, 1.8940, .000), (-.198, 1.8100, .010), (-.154, 1.7800, .010), (-.070, 1.850, .00)],
             [(-.120, 1.8800, -.080), (-.182, 1.7860, -.070), (-.142, 1.7600, -.060), (-.060, 1.850, -.07)]], tip=(-.1680, 1.7420, -.128))
    return g, high

# ------------------------------------------------------------------------------------------------------------------- hoodie
TORSO = [ # front middle, front edge, side in front, side behind, back edge, back middle
    [(0, 1.422, .112), (.060, 1.440, .098), (.108, 1.478, .030), (.108, 1.486, -.040), (.070, 1.486, -.096), (0, 1.486, -.104)],
    [(0, 1.396, .126), (.100, 1.402, .114), (.218, 1.432, .040), (.218, 1.438, -.050), (.115, 1.438, -.122), (0, 1.438, -.130)],
    [(0, 1.310, .148), (.150, 1.308, .134), (.222, 1.350, .055), (.222, 1.350, -.070), (.150, 1.350, -.142), (0, 1.350, -.148)],
    [(0, 1.247, .160), (.112, 1.247, .152), (.186, 1.240, .072), (.186, 1.240, -.082), (.135, 1.240, -.150), (0, 1.240, -.158)],
    [(0, 1.072, .168), (.120, 1.072, .160), (.172, 1.072, .076), (.172, 1.072, -.080), (.128, 1.060, -.156), (0, 1.060, -.165)],
    [(0, .960, .180), (.146, .960, .168), (.220, .961, .080), (.220, .961, -.084), (.150, .960, -.176), (0, .960, -.186)],
    [(0, .940, .166), (.130, .940, .160), (.200, .938, .078), (.200, .938, -.080), (.140, .936, -.158), (0, .936, -.166)],
    [(0, .884, .165), (.128, .884, .158), (.198, .884, .078), (.198, .884, -.080), (.138, .884, -.156), (0, .884, -.164)]]
def torso():
    g = Geo(); sweep(g, [both(r) for r in TORSO], lambda k, i: 'coatd' if k == 6 else 'coat', (None, 'coatd')); skin = ground(g)
    pouch(g)
    for m in (1, -1):     # the cords
        pts = [(.0445, 1.400), (.0795, 1.400), (.0820, 1.300), (.0835, 1.194), (.0485, 1.194), (.0465, 1.300)]; P = lambda x, y, h: (m * x, y, skin(x, y) + h)
        for i in (0, 1):
            a, b, c, d = (pts[0], pts[1], pts[2], pts[5]) if not i else (pts[5], pts[2], pts[3], pts[4]); h = .013
            poly(g, 'white', [P(*p, h) for p in (a, b, c, d)], out=(0, 0, 1)); q = mid([P(*p, 0) for p in (a, b, c, d)])
            for e in ((a, d), (b, c)): poly(g, 'whited', (P(*e[0], h), P(*e[1], h), P(*e[1], -.004), P(*e[0], -.004)), away=q)
        for e in ((pts[0], pts[1]), (pts[3], pts[4])): poly(g, 'whited', (P(*e[0], h), P(*e[1], h), P(*e[1], -.004), P(*e[0], -.004)), out=(0, e[0][1] - 1.3, 0))
    hood(g); return g
def pouch(g):
    T, M, B = (.102, 1.134, .176), (.166, 1.020, .208), (.126, .944, .184); t, m, b = (.106, 1.138, .150), (.176, 1.020, .100), (.134, .942, .150); n = lambda p: (-p[0], p[1], p[2])
    poly(g, 'coat', (T, M, n(M), n(T)), out=(0, 0, 1)); poly(g, 'coat', (M, B, n(B), n(M)), out=(0, 0, 1)); poly(g, 'coat', (T, n(T), n(t), t), out=(0, 1, 0)); poly(g, 'coatd', (B, n(B), n(b), b), out=(0, -1, 0))
    for f in (lambda p: p, n):
        poly(g, 'coat', (f(T), f(M), f(m), f(t)), away=(0, 1.04, .1)); poly(g, 'coatd', (f(M), f(B), f(b), f(m)), away=(0, 1.04, .1))
def hood(g):
    """Laid open on the back. Sections from the cords round to the middle of the back: inside, the rim, its top, the fold, underneath."""
    side = [[(.082, 1.418, .080), (.112, 1.446, .070), (.136, 1.460, .056), (.180, 1.426, .062), (.150, 1.398, .082)],
            [(.092, 1.446, -.010), (.146, 1.484, -.020), (.176, 1.499, -.034), (.220, 1.450, -.020), (.216, 1.416, -.010)],
            [(.080, 1.440, -.092), (.128, 1.482, -.128), (.168, 1.490, -.160), (.244, 1.408, -.176), (.196, 1.350, -.140)]]
    back = [(0, 1.440, -.104), (0, 1.482, -.150), (0, 1.490, -.196), (.086, 1.342, -.262), (.104, 1.236, -.160)]
    rows = [[(.076, 1.392, .128)]] + side + [back] + [flip(r) for r in reversed(side)] + [[(-.076, 1.392, .128)]]
    sweep(g, rows, ('coatd', 'coat', 'coat', 'coatd', 'coatd'))
# Rings of six round a limb: front outer edge, outer side, back outer edge, back inner edge, inner side, front inner edge.
def arm():
    g = Geo()
    sweep(g, [[(.262, 1.432, .032), (.276, 1.424, -.012), (.260, 1.433, -.060), (.200, 1.452, -.060), (.170, 1.452, -.012), (.200, 1.448, .036)],
              [(.292, 1.372, .072), (.318, 1.362, -.015), (.286, 1.376, -.102), (.200, 1.390, -.112), (.150, 1.380, -.012), (.192, 1.372, .090)],
              [(.324, 1.216, .084), (.345, 1.222, -.025), (.308, 1.238, -.118), (.230, 1.225, -.116), (.188, 1.200, -.012), (.226, 1.166, .088)],
              [(.350, 1.142, .062), (.396, 1.146, -.036), (.346, 1.142, -.162), (.242, 1.142, -.146), (.198, 1.140, -.014), (.236, 1.138, .064)],
              [(.348, 1.112, .052), (.374, 1.092, -.030), (.326, 1.088, -.106), (.250, 1.092, -.102), (.212, 1.108, -.012), (.240, 1.126, .060)]], 'coat', ('coat', 'coatd'))
    return hang(g, SHOULDER, ARM)
CUFF = [[(.392, .962, .086), (.422, .962, -.005), (.378, .952, -.096), (.286, .936, -.090), (.238, .930, .000), (.276, .945, .096)],
        [(.378, .908, .066), (.402, .912, .000), (.368, .902, -.066), (.302, .888, -.064), (.268, .884, .000), (.300, .890, .068)],
        [(.374, .890, .062), (.396, .893, .000), (.364, .884, -.062), (.304, .871, -.060), (.272, .868, .000), (.302, .873, .064)]]
def fore():
    g = Geo()
    sweep(g, [[(.322, 1.188, .040), (.336, 1.188, -.010), (.318, 1.188, -.060), (.276, 1.188, -.060), (.258, 1.188, -.010), (.274, 1.188, .044)],
              [(.344, 1.132, .050), (.366, 1.132, -.026), (.322, 1.132, -.102), (.246, 1.132, -.100), (.210, 1.132, -.010), (.240, 1.132, .058)],
              [(.360, 1.084, .072), (.382, 1.086, -.022), (.338, 1.082, -.108), (.250, 1.078, -.106), (.212, 1.066, -.006), (.246, 1.050, .084)], CUFF[0]], 'coat', ('coat', None))
    sweep(g, CUFF, 'coatd', (None, 'coatd')); return hang(g, ELBOW, ARM, BEND)
def hand():
    """His left hand, the palm to the thigh: a palm, three wedges of fingers curled in, a thumb of its own in front."""
    g = Geo(); s = lambda k, i: 'skin'
    palm = [[(.372, .906, .034), (.384, .906, .004), (.368, .906, -.036), (.314, .902, -.036), (.300, .902, .000), (.316, .902, .036)],
            [(.392, .852, .056), (.408, .852, .008), (.392, .852, -.046), (.338, .848, -.046), (.324, .848, .000), (.334, .848, .056)],
            [(.410, .798, .070), (.420, .796, .012), (.408, .798, -.052), (.352, .800, -.048), (.344, .800, .008), (.350, .802, .064)]]
    sweep(g, palm, s, (None, 'skind'))
    # Each finger wedge: from the knuckle down, then in under the palm. front, back: its edges along z; drop: how far down it reaches.
    for front, back, drop in ((.0725, .0330, .006), (.0310, -.0110, .000), (-.0130, -.0520, .014)):
        q = lambda x, y, x1, y1, t: [(x, y + drop, front - t), (x, y + drop, back + t), (x1, y1 + drop, back + t), (x1, y1 + drop, front - t)]
        sweep(g, [[(.419, .806, front - .001), (.417, .806, back + .001), (.352, .806, back + .001), (.350, .806, front - .001)], q(.400, .744, .346, .770, .0020), q(.352, .706, .320, .746, .0040), q(.314, .712, .302, .738, .0080)],
              lambda k, i: 'skind' if i == 2 else 'skin', (None, 'skin'))
    # The thumb hangs in front, its tip turned to the fingers, with an open gap between.
    sweep(g, [[(.366, .876, .052), (.352, .866, .030), (.322, .872, .030), (.328, .884, .054)],
              [(.340, .826, .096), (.334, .822, .060), (.296, .832, .062), (.300, .838, .094)],
              [(.318, .782, .098), (.314, .780, .068), (.284, .786, .070), (.284, .792, .096)],
              [(.310, .764, .090), (.306, .764, .074), (.290, .768, .074), (.290, .770, .090)]], ('skin', 'skind', 'skin', 'skin'), (None, 'skin'))
    return hang(g, ELBOW, ARM, BEND)

# ----------------------------------------------------------------------------------------------------------------- trousers
def thigh():
    g = Geo()
    sweep(g, [[(.140, .965, .070), (.164, .965, .000), (.140, .965, -.080), (.060, .965, -.080), (.032, .965, .000), (.060, .965, .070)],
              [(.138, .885, .140), (.190, .885, .040), (.152, .885, -.138), (.040, .885, -.138), (-.008, .885, .000), (.002, .885, .140)],
              [(.140, .800, .143), (.206, .800, .040), (.158, .800, -.140), (.040, .800, -.139), (-.008, .790, .000), (.010, .800, .142)],
              [(.152, .575, .134), (.222, .590, .020), (.168, .590, -.136), (.062, .590, -.132), (.003, .612, .000), (.044, .552, .131)],
              [(.160, .495, .110), (.214, .506, -.005), (.168, .498, -.130), (.076, .496, -.126), (.028, .490, .000), (.072, .482, .106)],
              [(.150, .440, .070), (.184, .440, -.005), (.152, .440, -.080), (.092, .440, -.080), (.060, .440, .000), (.092, .440, .068)]], 'low', ('low', 'low'))
    # The cargo pocket and its flap, on the outside.
    for mat, z, rows in (('lowl', .093, ((.226, .765), (.236, .735), (.252, .612), (.244, .604))), ('lowh', .099, ((.224, .794), (.234, .788), (.258, .744), (.246, .734)))):
        sweep(g, [[(x, y, z), (x, y, -z), (.150, y, -z), (.150, y, z)] for x, y in rows], mat, (mat, 'lowd'))
    return hang(g, HIP, LEG)
def shin():
    g = Geo()
    sweep(g, [[(.156, .556, .056), (.180, .556, -.005), (.156, .556, -.070), (.094, .556, -.070), (.064, .556, .000), (.094, .556, .054)],
              [(.160, .494, .104), (.208, .496, -.008), (.168, .496, -.126), (.078, .494, -.122), (.034, .490, -.004), (.074, .486, .101)],
              [(.176, .420, .127), (.243, .428, -.008), (.180, .424, -.157), (.074, .420, -.153), (.012, .414, -.010), (.066, .410, .124)],
              [(.166, .280, .096), (.220, .284, -.014), (.172, .280, -.135), (.084, .276, -.131), (.040, .270, -.018), (.090, .268, .093)],
              [(.174, .214, .100), (.234, .216, -.014), (.180, .212, -.141), (.080, .212, -.137), (.036, .212, -.018), (.084, .210, .098)],
              [(.162, .166, .056), (.206, .150, -.018), (.166, .150, -.112), (.100, .150, -.110), (.066, .150, -.018), (.100, .166, .054)],
              [(.158, .105, .030), (.190, .105, -.018), (.162, .105, -.100), (.106, .105, -.098), (.078, .105, -.018), (.106, .105, .030)]], 'low', ('low', None))
    return hang(g, KNEE, LEG)
def shoe():
    g = Geo(); cx = .143; at = lambda x, y, z: (cx + x, y, z)
    plan = [(.034, .2330), (.074, .2080), (.099, .1500), (.101, .0500), (.092, -.0800), (.060, -.1360)]; ring = lambda y, f=1: [at(x * f, y, z) for x, z in plan] + [at(-x * f, y, z) for x, z in reversed(plan)]
    sweep(g, [ring(0, .97), ring(.057)], 'whited', ('whited', 'white'))
    pair = lambda x0, y0, z0, x1, y1, z1: [at(x0, y0, z0), at(x1, y1, z1), at(-x1, y1, z1), at(-x0, y0, z0)]
    sweep(g, [pair(.088, .056, .152, .046, .108, .173), pair(.075, .056, .203, .038, .090, .209), pair(.036, .056, .229, .028, .066, .227)], 'white', (None, 'white'))
    sweep(g, [pair(.089, .056, .151, .047, .1085, .172), pair(.097, .056, .080, .041, .184, .074), pair(.097, .056, .020, .038, .180, .044), pair(.096, .056, .000, .070, .140, .006),
              pair(.090, .056, -.070, .064, .138, -.080), pair(.056, .056, -.132, .044, .140, -.114)], 'shoe', (None, 'shoed'))
    # Three bars of lace up the slope, and the tab at the heel.
    a, b = Vector((0, .1085, .172)), Vector((0, .182, .072)); d = (b - a).normalized(); up = Vector((0, d.z, d.y)) * -1; up = Vector((0, -d.z, d.y))
    for k, t in enumerate((.17, .40, .63)):
        m = a + (b - a) * t; w = .047 + (.040 - .047) * t + .006; q = []
        for s, h in ((-.0085, -.004), (-.0085, .0075), (.0085, .0075), (.0085, -.004)): v = m + d * s + up * h; q.append((v.y, v.z))
        # Each bar runs over the edge and a little down both sides.
        sweep(g, [[at(x, y - e, z) for y, z in q] for x, e in ((-w - .013, .021), (-w, 0), (w, 0), (w + .013, .021))], 'white', ('white', 'white'))
    sweep(g, [[at(x, y, z) for x in (-.027, .027)] + [at(x, y1, z1) for x in (.027, -.027)] for y, z, y1, z1 in ((.126, -.112, .122, -.128), (.160, -.118, .156, -.137), (.180, -.124, .184, -.136))], 'shoe', (None, 'shoe'))
    return hang(g, KNEE, LEG)

# ----------------------------------------------------------------------------------------------------------------- the file
def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    skin = head(); look, lids, iris, pupil, at = face(skin); low, high = hair()
    pieces = dict(head=skin, face=look, lids=lids, iris=iris, pupil=pupil, hair=low, high=high, torso=torso(), arm=arm(), fore=fore(), hand=hand(), thigh=thigh(), shin=shin(), shoe=shoe())
    turn = lambda v: Vector((-v[0], v[2], v[1]))
    for g in pieces.values(): g.verts = [turn(v) for v in g.verts]
    made = kit.objects_by_material({k + '_': g for k, g in pieces.items()})
    for k, v in at.items(): e = bpy.data.objects.new('at_' + k, None); e.location = turn(v); bpy.context.scene.collection.objects.link(e); made.append(e)
    kit.export(made, os.path.abspath(o['out']))
    n = {k: tri_count(g) for k, g in pieces.items()}; twice = ('arm', 'fore', 'hand', 'thigh', 'shin', 'shoe', 'iris', 'pupil')
    print('B1823 STATS', json.dumps({**n, 'whole': sum(v * (2 if k in twice else 1) for k, v in n.items() if k != 'lids'), 'bytes': os.path.getsize(o['out'])}))

if __name__ == '__main__': main()
