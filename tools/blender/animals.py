# B1770: the dogs and the cat of the streets, the walkers' leashes and the players' pets, made in Blender from code: a shepherd
# (pricked ears), a retriever (hanging ears), a small terrier, a dachshund and a cat, in flat facets like the people.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/animals.py -- \
#       --out public/models/animals.glb [--renders DIR] [--only shepherd,cat] [--views side,front34]
#
# In the file a mesh is <shape>_<piece>_<part of the coat>; public/animal-model.js gives each part its colour by breed.
# Pieces, all in metres:
#   body sit sniff     the trunk with its neck (and collar), standing, sitting (haunches and hind feet too) and, dogs only, nose down
#   head               round its joint with the neck, looking along +y; eye, tongue: round their own points on the head
#   earl earr small…   round the root of the ear (smalll, smallr: the cat's short ones)
#   fore hind          one leg round its shoulder or hip; the same for both sides
#   tail               round its root, straight back
# and an empty at_<shape>_<joint> for every joint, so that no number stands in two files: fore hind tail tailsit head headdown
# (with its turn) on the animal, eye ear mouth on the head, collar where a leash ends, girth = (width, length, height of the back),
# belly = the height of the lowest part of the trunk.
#
# Frame: Blender x to the right, +y forwards, z up, metres, the ground at z = 0; the game has -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector, Matrix
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from machines import hull

# Only for the pictures of --renders.
LOOKS = dict(fur=0xb07a42, saddle=0x3a3230, mask=0x3a3230, bib=0xdcb988, sock=0xc99a62, ear=0x3a3230, inner=0xd99a86, tip=0x3a3230, ink=0x1b1a22,
             glint=0xffffff, tongue=0xf0707a, collar=0xcd3832, tag=0xffbc2c)

# ------------------------------------------------------------------------------------------------------ the numbers
# The trunk along the spine, rump first: y, z of its middle against the back line, tilt in degrees, half width, up, down.
DOG = [(-.335, -.010, -25, .030, .028, .040), (-.300, -.003, -12, .070, .066, .080), (-.205, .004, 0, .092, .086, .098), (-.075, .008, 0, .082, .082, .080),
       (.055, -.006, 0, .102, .104, .136), (.170, -.010, 8, .106, .122, .160), (.250, .012, 26, .092, .112, .130),
       (.312, .072, 46, .074, .086, .094), (.356, .140, 56, .060, .066, .072), (.388, .205, 60, .052, .056, .060)]
CAT = [(-.215, .000, -25, .020, .020, .026), (-.190, .004, -10, .046, .046, .052), (-.125, .012, 0, .062, .064, .072), (-.035, .020, 0, .058, .062, .062),
       (.055, .006, 0, .060, .064, .078), (.120, .000, 8, .058, .070, .080), (.168, .020, 30, .050, .062, .066), (.200, .058, 48, .042, .046, .048), (.216, .086, 55, .038, .040, .040)]
# The head from the back of the skull to the lips: y, z, half width, up, down.
DOGHEAD = [(-.050, .022, .044, .038, .048), (-.018, .036, .074, .060, .072), (.034, .044, .084, .068, .080), (.078, .038, .076, .060, .076), (.102, .016, .056, .034, .058),
           (.156, .006, .047, .031, .048), (.206, .001, .042, .028, .040), (.230, -.001, .031, .019, .027)]
CATHEAD = [(-.045, .022, .042, .036, .040), (-.018, .034, .070, .056, .056), (.020, .036, .082, .062, .064), (.052, .032, .076, .052, .060), (.072, .024, .052, .032, .048), (.082, .010, .032, .010, .030)]
# A leg from its top inside the body to the floor: y, share of the leg's length (0 the joint, 1 the floor), half width, half depth.
FORE = [(.000, -.16, .030, .050), (.000, .06, .036, .058), (-.018, .30, .027, .038), (.000, .58, .020, .023), (.000, .82, .021, .023), (.014, .91, .028, .040), (.018, 1, .030, .046)]
HIND = [(.000, -.14, .030, .066), (.006, .10, .040, .078), (.034, .38, .030, .050), (-.040, .63, .018, .025), (-.036, .84, .018, .021), (-.018, .92, .027, .040), (-.012, 1, .029, .045)]
SHAPES = {
    # line: the back line's middle; long, wide, deep: of the trunk; neck: how much of the neck is left; leg: shoulder and hip heights;
    # skull: size of the head; muzzle: length and thickness; thick: of the legs
    'shepherd': dict(line=.480, long=1.0, wide=1.12, deep=1.06, neck=.84, leg=(.350, .370), thick=1.14, skull=1.30, muzzle=(.90, 1.06), ears='up', tail='brush'),
    'retriever': dict(line=.475, long=.98, wide=1.28, deep=1.12, neck=.76, leg=(.345, .360), thick=1.26, skull=1.34, muzzle=(.72, 1.24), ears='hang', tail='otter'),
    'terrier': dict(line=.300, long=.62, wide=.82, deep=.74, neck=.62, leg=(.218, .228), thick=.84, skull=1.06, muzzle=(.74, 1.12), ears='fold', tail='stick'),
    'dachshund': dict(line=.235, long=.96, wide=.90, deep=.76, neck=.62, leg=(.170, .180), thick=.94, skull=1.02, muzzle=(1.02, .98), ears='hang', tail='whip'),
    'cat': dict(line=.285, long=1.0, wide=1.26, deep=1.22, neck=.76, leg=(.208, .222), thick=1.0, skull=1.36, muzzle=(1, 1), ears='cat', tail='cat'),
}

# ------------------------------------------------------------------------------------------------------- the pieces
def ring(y, z, tilt, w, up, dn):
    """Eight corners of a section across the spine: the back, shoulder, side, lower side, belly and back up."""
    a = math.radians(tilt); c, s = math.cos(a), math.sin(a)
    out = [(0, up), (w * .70, up * .66), (w, -.08 * dn), (w * .70, -dn * .74), (0, -dn), (-w * .70, -dn * .74), (-w, -.08 * dn), (-w * .70, up * .66)]
    return [(x, y - h * s, z + h * c) for x, h in out]
def ball(g, mat, c, r, seg=6, rings=4):
    rx, ry, rz = (r, r, r) if isinstance(r, (int, float)) else r; rows = []
    for k in range(1, rings):
        a = math.pi * k / rings
        rows.append([(c[0] + rx * math.sin(a) * math.cos(2 * math.pi * (i + .5) / seg), c[1] + ry * math.sin(a) * math.sin(2 * math.pi * (i + .5) / seg), c[2] - rz * math.cos(a)) for i in range(seg)])
    hull(g, rows, mat, (mat, mat))
def side(i): return min(i, 7 - i)     # 0 the back, 1 upper side, 2 lower side, 3 belly
def tilted(rows):
    """Fills in the tilt of the stations that have none from the way the spine runs there."""
    out = []
    for k, r in enumerate(rows):
        if r[2] is None:
            a, b = rows[max(k - 1, 0)], rows[min(k + 1, len(rows) - 1)]; r = (r[0], r[1], math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])), *r[3:])
        out.append(r)
    return out
class Animal:
    def __init__(self, name):
        n = self.n = SHAPES[name]; self.name = name; self.cat = name == 'cat'; self.table = CAT if self.cat else DOG
        self.trunkend = len(self.table) - 3; self.size = n['long'] if not self.cat else 1
        t = self.table; root = t[self.trunkend - 1]; rows = []
        for k, (y, z, a, w, up, dn) in enumerate(t):
            y *= n['long']
            if k >= self.trunkend:     # the neck goes its own length from the withers
                r = rows[self.trunkend - 1]; y = r[0] + (t[k][0] - root[0]) * n['neck']; z = (root[1] * n['deep']) + (z - root[1]) * n['neck']
            else: z *= n['deep']
            rows.append((y, n['line'] + z, a, w * n['wide'], up * n['deep'], dn * n['deep']))
        self.stand = rows; e = rows[-1]; s = n['skull']
        self.fore = (.060 * n['wide'] if not self.cat else .036, (.185 if not self.cat else .112) * n['long'], n['leg'][0])
        self.hind = (.062 * n['wide'] if not self.cat else .040, (-.235 if not self.cat else -.142) * n['long'], n['leg'][1])
        self.head = (0, e[0] + .012 * s, e[1] + .018 * s)
        r = rows[1]; self.tail = (0, r[0] - .018 * n['long'], r[1] + r[4] * .55)
    # ---- the trunk
    def coat(self, k, i, rows):
        s = side(i); last = len(rows) - 2; neck = k >= self.trunkend - 1
        if self.cat:
            if s == 3: return 'bib'
            if neck and s == 2: return 'bib' if k >= last - 1 else 'fur'
            return 'saddle' if s <= 1 and k in (2, 4, 6) else 'fur'
        if s == 3 or neck and s == 2: return 'bib'
        if s == 0: return 'saddle'
        return 'saddle' if s == 1 and 1 <= k <= self.trunkend - 1 else 'fur'
    def trunk(self, rows):
        g = Geo(); hull(g, [ring(*r) for r in rows], lambda k, i: self.coat(k, i, rows), ('fur', 'fur'))
        if not self.cat: self.collar(g, rows)
        return g
    def collar(self, g, rows):
        a, b = rows[-3], rows[-2]; mix = lambda t, e: ring(*[p + (q - p) * t for p, q in zip(a, b)][:3], *[(p + (q - p) * t) + e for p, q in zip(a[3:], b[3:])])
        t0, t1 = .30, .30 + .030 / max(.03, math.dist(a[:2], b[:2])); e = .009 * self.n['skull']
        hull(g, [mix(t0, e), mix(t1, e)], 'collar', ('collar', 'collar'))
        m = [p + (q - p) * (t0 + t1) / 2 for p, q in zip(a, b)]; c = ring(*m[:3], m[3] + e, m[4] + e, m[5] + e)
        self.leash = c[0]; x, y, z = c[4]; ball(g, 'tag', (x, y + .006, z - .010), (.016, .008, .018), 6, 3)
    def body(self): return self.trunk(self.stand)
    def sit(self):
        """The rump on the ground under a steep back; the shoulders, the neck and the forelegs stay where they stand."""
        s = self.stand; e = self.trunkend; n = self.n; chest = s[e - 1]; low = .088 * n['deep'] if not self.cat else .062
        y0 = chest[0] - (.330 * n['long'] if not self.cat else .235); y0 = max(y0, s[0][0] + .02); y1, z1 = chest[0], chest[1]
        rows = []; round_ = ((.42, .46, .5), (.92, .98, .98), (1.12, 1.18, 1.06), (1.10, 1.10, 1.06), (1.0, 1.0, .92), (1, 1, .94))
        for k in range(e):
            t = k / (e - 1); bow = math.sin(t * math.pi) * (.022 if not self.cat else .030); y = y0 + (y1 - y0) * t - bow * .7; z = low + (z1 - low) * t ** .92 + bow
            m = min(max(k, 2), e - 1); f = round_[min(k, 5)] if k < e - 1 else (1, 1, .94)
            rows.append((y, z, None, s[m][3] * f[0], s[m][4] * f[1], min(s[m][5] * f[2], z + .004 if k > 1 else 9)))
        rows = tilted(rows + [s[e]])[:-1] + s[e:]; g = self.trunk(rows)
        w = s[2][3]; r = .098 * n['long'] if not self.cat else .072; hx = w * .92; hy = rows[1][0] + r * 1.05
        th = n['thick']; f = .040 * th
        for m in (1, -1):
            ball(g, 'fur', (m * hx, hy, r * .98), (w * .46, r * 1.08, r * .96), 8, 5)
            hull(g, [[(m * hx * 1.12 + x * f, y, z) for x, z in ((-.7, .002), (.7, .002), (.62, h), (-.62, h))] for y, h in ((hy - r * .2, .034 * th), (hy + r * 1.0, .036 * th), (hy + r * 1.42, .020 * th))], 'sock', ('sock', 'sock'))
        self.tailsit = (0, rows[1][0] - rows[1][4] * .75, max(.030, rows[1][1] - .030)); return g
    def sniff(self):
        """The neck reaches down and forwards; the head's joint and turn are chosen so that the nose just clears the ground."""
        s = self.stand; e = self.trunkend; n = self.n; rows = list(s[:e]); c = s[e - 1]; reach = n['neck'] * (.235 if n['line'] > .4 else .20 * n['line'] / .3)
        turn = math.radians(-46); tip = max(r[0] for r in self.headrows()) + .012; hz = .020 - math.sin(turn) * tip; hy = c[0] + reach * .92; z0 = c[1] - .012
        rows[-1] = (c[0], c[1], 0, *c[3:])
        for k, t in ((0, .42), (1, .74), (2, 1.0)):
            q = s[e + k]; rows.append((c[0] + (hy - c[0]) * math.sin(t * math.pi / 2) ** .9, z0 + (hz + .012 - z0) * (1 - math.cos(t * math.pi / 2)) ** .9, None, *q[3:]))
        rows = tilted(rows); g = self.trunk(rows); a = rows[-1]; d = math.radians(a[2])
        self.headdown = ((0, a[0] + .012 * math.cos(d), a[1] + .012 * math.sin(d)), turn); return g
    # ---- the head
    def headrows(self):
        s = self.n['skull']; ml, mt = self.n['muzzle']; t = CATHEAD if self.cat else DOGHEAD; stop = 4 if not self.cat else 9; base = t[4][0]; out = []
        for k, (y, z, w, up, dn) in enumerate(t):
            if k >= stop: y = base + (y - base) * ml; f = mt if k > stop else (1 + mt) / 2; w *= f; dn *= (1 + mt) / 2; up *= f
            out.append((y * s, z * s, w * s, up * s, dn * s))
        return out
    def skull(self):
        g = Geo(); rows = self.headrows(); s = self.n['skull']; stop = 3 if self.cat else 4
        def mats(k, i):
            d = side(i)
            if self.cat: return 'mask' if k >= stop and d > 1 or k > stop and d == 1 or d == 3 and k > 1 else 'saddle' if d == 0 and k in (1, 2) else 'fur'
            if k >= stop: return 'mask' if d < 3 or k > stop else 'bib'
            return 'bib' if d == 3 else 'saddle' if d == 0 and k < 3 else 'fur'
        hull(g, [ring(y, z, 0, w, up, dn) for y, z, w, up, dn in rows], mats, ('fur', 'mask'))
        y, z, w, up, dn = rows[-1]; q = rows[-2]
        if self.cat:     # the two pads of the whiskers under a pink nose
            for m in (1, -1): ball(g, 'mask', (m * .017 * s, .080 * s, -.004 * s), (.022 * s, .017 * s, .017 * s), 6, 4)
            ball(g, 'tongue', (0, .094 * s, .014 * s), (.011 * s, .008 * s, .008 * s), 5, 3); self.whiskers(g, s)
        else:
            ball(g, 'ink', (0, y + .002 * s, z + up * .55), (.0235 * s, .016 * s, .0170 * s), 6, 4)
            # The line of the mouth, laid a hair off the lower side of the muzzle.
            for m in (1, -1):
                top = []; low = []
                for ry, rz, rw, ru, rd in rows[stop + 1:]:
                    f = .52; x = rw * (1 - .30 * f); h = rz - rd * (.08 + .66 * f)
                    top.append((m * (x + .0028), ry, h + .0036 * s)); low.append((m * (x + .0010), ry, h - .0036 * s))
                top.append((0, y + .003, z - dn * .42 + .0036 * s)); low.append((0, y + .003, z - dn * .42 - .0036 * s))
                for k in range(len(top) - 1): g.face([g.add(v) for v in (top[k], top[k + 1], low[k + 1], low[k])], 'ink', out=(m, .5 if k == len(top) - 2 else .1, 0))
        # Where the eyes, the ears and the mouth sit.
        self.eye = (.036 * s, .066 * s, .040 * s) if self.cat else (.046 * s, .091 * s, .056 * s)
        c = rows[1 if not self.cat else 2]; up = self.n['ears'] in ('up', 'cat', 'fold')
        self.ear = ((c[2] * (.60 if up else .84)), c[0] + (.014 if not self.cat else -.020) * s, c[1] + c[3] * (.72 if up else .56))
        self.mouth = (0, .086 * s, -.022 * s) if self.cat else (0, y - .012 * s, z - dn * .66); return g
    def whiskers(self, g, s):
        for m in (1, -1):
            for up in (-.012, .006):
                a, b = Vector((m * .030, .088, -.003 + up * .3)) * s, Vector((m * .098, .074, -.003 + up)) * s; h = Vector((0, 0, .0013 * s))
                v = [a - h, b - h, b + h, a + h]; g.face([g.add(p) for p in v], 'glint', out=(0, 1, 0)); g.face([g.add(p) for p in v], 'glint', out=(0, -1, 0))
    def eyeball(self):
        g = Geo(); s = self.n['skull']
        if self.cat: ball(g, 'tag', (0, 0, 0), (.0195 * s, .0110 * s, .0200 * s), 6, 4); ball(g, 'ink', (0, .0060 * s, 0), (.0085 * s, .0072 * s, .0170 * s), 5, 4)
        else: ball(g, 'ink', (0, 0, 0), (.0185 * s, .0145 * s, .0205 * s), 6, 4)
        r = s; ball(g, 'glint', (.0035 * r, .0112 * r, .0066 * r), (.0040 * r, .0034 * r, .0040 * r), 4, 3); return g
    def lick(self):
        g = Geo(); s = self.n['skull']; w = .015 * s
        hull(g, [[(-w * f, y * s, z * s), (w * f, y * s, z * s), (w * f, y * s - .004, z * s - .005), (-w * f, y * s - .004, z * s - .005)] for f, y, z in ((.9, -.010, .006), (1, .014, .002), (1, .022, -.018), (.6, .020, -.036))], 'tongue', ('tongue', 'tongue')); return g
    def earpiece(self, m, small=1):
        g = Geo(); s = self.n['skull']; kind = self.n['ears']
        if kind in ('up', 'cat'):
            w, d, h, lean = (.032 * s, .026 * s, .080 * s, .010 * s) if kind == 'up' else (.034 * s, .021 * s, .066 * s * small, .012 * s); z0 = -.018 * s
            a = [(-w, -d * .2, z0), (w, -d * .2, z0 - .010 * s), (w * .55, d, z0), (-w * .55, d, z0 + .004)]; tip = (lean * .8, -d * .3, h); mid = (0, 0, h * .3)
            i = [g.add((m * x, y, z)) for x, y, z in a]; t = g.add((m * tip[0], tip[1], tip[2])); c = (m * mid[0], mid[1], mid[2])
            for p, q, mat in ((0, 1, 'ear'), (1, 2, 'ear'), (2, 3, 'ear'), (3, 0, 'ear')): g.face((i[p], i[q], t), mat, away=c)
            # The hollow of the ear, a hair before its front face.
            f = [Vector((m * x, y, z)) for x, y, z in (a[2], a[3], tip)]; c = sum(f, Vector()) / 3; g.face([g.add(c + (v - c) * .62 + Vector((0, .0022, 0))) for v in f], 'inner', out=(0, 1, 0))
        elif kind == 'hang':
            rows = []
            for x, z, d0, d1, t in ((-.012, .006, -.026, .024, .008), (.016, -.004, -.036, .032, .009), (.030, -.050, -.040, .036, .008), (.031, -.094, -.030, .030, .007), (.024, -.118, -.012, .014, .004)):
                rows.append([(m * (x + t) * s, d0 * .8 * s, z * s), (m * (x + t) * s, d1 * .8 * s, z * s), (m * (x - t) * s, d1 * s, (z - .002) * s), (m * (x - t) * s, d0 * s, (z - .002) * s)])
            hull(g, rows, 'ear', ('ear', 'ear'))
        else:     # a terrier's: up, and the tip folded over forwards
            rows = [[(m * (x - w) * s, y * s, z * s), (m * (x + w) * s, y * s, (z - .003) * s), (m * (x + w * .8) * s, (y - t) * s, z * s), (m * (x - w * .8) * s, (y - t) * s, z * s)]
                    for x, w, y, z, t in ((0, .032, .012, -.014, .026), (.008, .028, .010, .034, .016), (.013, .023, .024, .050, .010), (.017, .008, .052, .014, .006))]
            hull(g, rows, 'ear', ('ear', 'ear'))
        return g
    # ---- the legs and the tail
    def leg(self, table, length):
        g = Geo(); t = self.n['thick']; ys = min(1.0, length / .35) if not self.cat else .72; rows = []
        for y, share, w, d in table:
            z = -share * length; w *= t; d *= t if share > .5 else (t + self.n['long']) / 2 if not self.cat else .74; y *= ys
            rows.append([(x * w, y + v * d, z) for x, v in ((.55, 1), (1, .1), (.6, -1), (-.6, -1), (-1, .1), (-.55, 1))])
        hull(g, rows, lambda k, i: 'sock' if k >= 3 else 'fur', ('fur', 'sock')); return g
    def tailpiece(self):
        g = Geo(); kind = self.n['tail']; f = self.n['long'] if self.name != 'dachshund' else .8
        # From the root: length on, the way it goes (degrees over the level), half width, half height.
        path = {'brush': [(0, -4, .020, .022), (.050, -4, .032, .034), (.075, 0, .040, .044), (.075, 8, .040, .044), (.070, 18, .030, .033), (.060, 28, .008, .009)],
                'otter': [(0, 0, .030, .030), (.070, 2, .032, .036), (.085, 8, .027, .034), (.080, 14, .020, .026), (.055, 20, .007, .009)],
                'stick': [(0, 58, .020, .020), (.070, 62, .018, .019), (.080, 74, .014, .015), (.060, 92, .006, .006)],
                'whip': [(0, 8, .020, .020), (.080, 10, .018, .019), (.090, 16, .013, .014), (.080, 24, .005, .006)],
                'cat': [(0, 26, .019, .019), (.060, 34, .020, .020), (.070, 52, .020, .020), (.070, 70, .020, .020), (.065, 92, .019, .019), (.045, 122, .009, .009)]}[kind]
        y = z = 0; rows = []; tip = len(path) - 2
        for l, a, w, h in path:
            r = math.radians(a); y -= l * f * math.cos(r); z += l * f * math.sin(r); c, s = math.cos(r), math.sin(r)
            rows.append([(x * w, y + v * h * s, z + v * h * c) for x, v in ((0, 1), (.87, .5), (.87, -.5), (0, -1), (-.87, -.5), (-.87, .5))])
        hull(g, rows, lambda k, i: 'tip' if k >= tip else 'saddle' if (k % 2 if self.cat else i in (0, 5)) else 'fur', ('fur', 'tip')); return g
    def make(self):
        p = {'body': self.body(), 'sit': self.sit(), 'head': self.skull(), 'eye': self.eyeball(), 'earl': self.earpiece(-1), 'earr': self.earpiece(1),
             'fore': self.leg(FORE, self.fore[2]), 'hind': self.leg(HIND, self.hind[2]), 'tail': self.tailpiece()}
        if self.cat: p.update(smalll=self.earpiece(-1, .66), smallr=self.earpiece(1, .66))
        else: p.update(sniff=self.sniff(), tongue=self.lick()); self.body()   # the leash's end is the standing collar's
        back = max(r[1] + r[4] for r in self.stand[2:5]); w = max(r[3] for r in self.stand)
        long = (.72 * self.n['long']) if not self.cat else .5
        self.at = {'fore': (self.fore, 0), 'hind': (self.hind, 0), 'tail': (self.tail, 0), 'tailsit': (self.tailsit, 0), 'head': (self.head, math.radians(-7)), 'eye': (self.eye, 0), 'ear': (self.ear, 0),
                   'mouth': (self.mouth, 0), 'girth': ((2 * w, long, back), 0), 'belly': ((0, 0, min(r[1] - r[5] for r in self.stand[2:self.trunkend])), 0)}
        if not self.cat: self.at.update(headdown=self.headdown, collar=(self.leash, 0))
        return p

# --------------------------------------------------------------------------------------------------------- pictures
def placed(g, at, turn=0, inner=None):
    out = Geo(); m = Matrix.Translation(Vector(at)) @ Matrix.Rotation(turn, 4, 'X')
    if inner: m = m @ inner
    out.verts = [m @ v for v in g.verts]; out.faces = list(g.faces); return out
def whole(a, p, pose):
    out = Geo(); at = a.at; head, turn = at['headdown'] if pose == 'sniff' else at['head']; h = Matrix.Translation(Vector(head)) @ Matrix.Rotation(turn, 4, 'X')
    def on(g, v): return placed(g, (0, 0, 0), 0, h @ Matrix.Translation(Vector(v)))
    out.extend(p[pose]); out.extend(on(p['head'], (0, 0, 0)))
    for m, e in ((-1, 'earl'), (1, 'earr')):
        ex, ey, ez = at['eye'][0]; out.extend(on(p['eye'], (m * ex, ey, ez))); ex, ey, ez = at['ear'][0]; out.extend(on(p[e], (m * ex, ey, ez)))
        x, y, z = at['fore'][0]; out.extend(placed(p['fore'], (m * x, y, z)))
        if pose != 'sit': x, y, z = at['hind'][0]; out.extend(placed(p['hind'], (m * x, y, z)))
    if 'tongue' in p: out.extend(on(p['tongue'], at['mouth'][0]))
    out.extend(placed(p['tail'], at['tailsit' if pose == 'sit' else 'tail'][0], math.radians(12) if pose == 'sit' else 0)); return out
VIEWS = {'side': ((2.6, 0.02, .55), (0, .02, .40), 62), 'front34': ((1.35, 1.9, .95), (0, .03, .40), 58), 'front': ((.10, 2.6, .60), (0, 0, .42), 62), 'rear34': ((1.5, -1.9, 1.2), (0, 0, .36), 58), 'top': ((0, 0, 3), (0, 0, 0), 60)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); animals = {k: Animal(k) for k in SHAPES}; pieces = {k: a.make() for k, a in animals.items()}
    made = lib.objects_by_material({f'{k}_{piece}_': g for k, p in pieces.items() for piece, g in p.items()})
    for k, a in animals.items():
        for joint, (v, turn) in a.at.items():
            e = bpy.data.objects.new(f'at_{k}_{joint}', None); e.location = v; e.rotation_euler = (turn, 0, 0); bpy.context.scene.collection.objects.link(e); made.append(e)
    lib.export(made, os.path.abspath(o['out']))
    print('B1770 STATS', json.dumps({**{k: {q: tri_count(g) for q, g in p.items()} | {'near': tri_count(whole(animals[k], p, 'body'))} for k, p in pieces.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    for ob in made: bpy.data.objects.remove(ob, do_unlink=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup('480x420')
    for k, a in animals.items():
        if o.get('only') and k not in o['only'].split(','): continue
        for pose in ('body', 'sit', 'sniff'):
            if pose not in pieces[k]: continue
            ob = lib.to_object(whole(a, pieces[k], pose), k + pose); lib.render_views(cam, f'{k}-{pose}', folder); bpy.data.objects.remove(ob, do_unlink=True)

if __name__ == '__main__': main()
