# B1825: the street furniture made in Blender from code, after astra's sheets of what stands in Tallinn's streets: the street
# lamp, the park's lamp, bench, bins, bollard, bus shelter and stop post, the traffic light and the walkers' light, the pole of
# the road signs, the distribution cabinet, the advertising pillar, the lit advert box and the two boards on legs.
# No maker's name, badge or lettering anywhere.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/street.py -- \
#       --out public/models/street.glb [--renders DIR] [--only lamp,bench] [--views front34]
#
# In the file a mesh is <thing>_<area>; public/street-model.js has the colour of each area, or the builder gives it (the
# paints of the benches and bins, repeat-rules.js). `glow` shines after dark, `glass` casts no shadow, `bolt` is bare metal
# (B1228: bolt heads and where the paint is worn off). A corner at the height
# 0 is a foot: on a slope the game draws it down to the ground, so give every leg its corners there and no bottom.
#
# The numbers here are in the GAME's frame, as the builders have them: x to the right, y up, z towards the viewer, metres,
# the origin on the ground in the middle; P() turns them into Blender's. Where each thing looks:
#   lamp       its head towards +z, the light at z 1, y 5.13        bench      its back at +x, its length along z, the seat .555 up
#   shelter    open towards the street at +z                       stop       the pole at z .2, its plates before and behind it
#   signal walk  the lamps towards +z                              cabinet    the doors towards +z
#   signpole   1 m high, stretched to the sign's height            others     round or the same both ways
# What stands in the way (props-rules.js), the seats (bench-rules.js) and the lamps' places stay in the builders: keep the
# outer measures.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit

# Only for the pictures of --renders; the game's are in street-model.js.
LOOKS = dict(steel=0x35424b, lip=0x202a31, socket=0x273138, glow=0xfff1c9, band=0xe5edf2, seat=0xcd8748, back=0xcd8748, top=0xd89a5c,
             frame=0x35424b, shell=0x414d55, rib=0x515e67, lid=0x414d55, toe=0x252e35, hole=0x10171b, ash=0xbfc7ca, slat=0xd48b49, roof=0x303d46,
             teal=0x00a98a, glass=0x9bd3e3, timber=0xd48b49, paper=0xfff9ec, print=0x7f919f, blue=0x216ba5, field=0xf8faf9, black=0x191d22,
             white=0xf4f6f5, button=0xffca10, pole=0x929ea8, case=0x838f89, cover=0x929e98, dark=0x39434a, vent=0x202629, warn=0xf2c230,
             bolt=0xb4bcc4, neck=0x263038, drum=0xf5f0e7, face=0xfff9f0)
P = lambda x, y, z: (x, -z, y)

class Shape(kit.Geo):
    def poly(self, mat, pts, out=None, away=None):
        """A flat piece through pts; out: the way it looks, or away: a point it looks away from."""
        self.face([self.add(P(*p)) for p in pts], mat, out=None if out is None else P(*out), away=None if away is None else P(*away))
    def strip(self, mat, a, b, away, open=False):
        """The quads between two rows of as many points."""
        n = len(a)
        for i in range(n - 1 if open else n):
            j = (i + 1) % n; self.poly(mat, [a[i], a[j], b[j], b[i]], away=away)
    def lathe(self, rows, n, x=0, z=0, turn=.5, top=None, bottom=None):
        """A turned body: rows (y, r, material of the strip up to the next row), from the foot up."""
        ring = lambda y, r: [(x + r * math.sin(2 * math.pi * (i + turn) / n), y, z + r * math.cos(2 * math.pi * (i + turn) / n)) for i in range(n)]
        for (y0, r0, mat), (y1, r1, _) in zip(rows, rows[1:]):
            if mat is None: continue
            a, b = ring(y0, r0), ring(y1, r1)
            for i in range(n):
                j = (i + 1) % n; m = [(a[i][k] + b[j][k]) / 2 - (x, 0, z)[k] for k in range(3)]
                slope = (m[0], (r0 - r1) / (abs(y1 - y0) + 1e-9) * math.hypot(m[0], m[2]), m[2]) if abs(y1 - y0) > 1e-6 else (0, 1 if r1 < r0 else -1, 0)
                self.poly(mat, [a[i], a[j], b[j], b[i]], out=slope)
        if top: self.poly(top, ring(rows[-1][0], rows[-1][1]), out=(0, 1, 0))
        if bottom: self.poly(bottom, ring(rows[0][0], rows[0][1]), out=(0, -1, 0))
    def box(self, mat, x, y, z, w, h, d, skip='', **own):
        """A box round (x, y, z); skip: the sides left out (l r b t k f: left, right, bottom, top, back, front); own: another material for a side."""
        X, Y, Z = (x - w / 2, x + w / 2), (y - h / 2, y + h / 2), (z - d / 2, z + d / 2)
        for s, pts, out in (('l', [(X[0], Y[a], Z[b]) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))], (-1, 0, 0)), ('r', [(X[1], Y[a], Z[b]) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))], (1, 0, 0)),
                            ('b', [(X[a], Y[0], Z[b]) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))], (0, -1, 0)), ('t', [(X[a], Y[1], Z[b]) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))], (0, 1, 0)),
                            ('k', [(X[a], Y[b], Z[0]) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))], (0, 0, -1)), ('f', [(X[a], Y[b], Z[1]) for a, b in ((0, 0), (0, 1), (1, 1), (1, 0))], (0, 0, 1))):
            if s not in skip: self.poly(own.get(s, mat), pts, out=out)
    def bar(self, mat, side, z0, z1, ends=(0, 0)):
        """A bar of four sides whose section `side` [(x, y) × 4] lies across z, from z0 to z1. ends: whether each of the four sides ends in (0, 1) are drawn."""
        c = [sum(p[k] for p in side) / len(side) for k in (0, 1)]
        for i in range(len(side)):
            a, b = side[i], side[(i + 1) % len(side)]
            if a[1] == b[1] == 0: continue                          # on the ground
            self.poly(mat, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], away=(*c, (z0 + z1) / 2))
        for on, z, s in ((ends[0], z0, -1), (ends[1], z1, 1)):
            if on: self.poly(mat, [(*p, z) for p in side], out=(0, 0, s))
    def sheet(self, mat, pts, out):
        """A pane or a thin panel, seen from both sides."""
        self.poly(mat, pts, out=out)     # the other side 4 mm behind: two faces on the same corners would be welded into one
        self.poly(mat, [tuple(p[k] - .004 * out[k] for k in range(3)) for p in pts], out=tuple(-v for v in out))

def heads(g, spots, y, r=.013, h=.012):
    """B1228: square bolt heads standing on the height y at the spots (x, z)."""
    for x, z in spots: g.box('bolt', x, y + h / 2, z, 2 * r, h, 2 * r, skip='b')
def bevelled(w, d, c, y, x=0, z=0):
    """B1233: the outline of a box w x d with its upright edges cut off by c, at the height y."""
    w, d = w / 2, d / 2; return [(x + a, y, z + b) for a, b in ((-w + c, d), (w - c, d), (w, d - c), (w, -d + c), (w - c, -d), (-w + c, -d), (-w, -d + c), (-w, d - c))]
def octagon(w, h, c, y, z):
    """The outline of a plate w x h with cut corners, middle at height y, in the plane z."""
    a, b = w / 2, h / 2
    return [(-a + c, y - b, z), (a - c, y - b, z), (a, y - b + c, z), (a, y + b - c, z), (a - c, y + b, z), (-a + c, y + b, z), (-a, y + b - c, z), (-a, y - b + c, z)]

def lamp():
    """5.36 m, the mast tapering in one line, one soft bend, a flat head with the lit pane under it."""
    g = Shape(); g.lathe([(0, .115, 'steel'), (.105, .115, 'steel'), (.135, .078, 'steel'), (4.94, .036, None)], 8)
    heads(g, [(.092 * math.sin(a), .092 * math.cos(a)) for a in (.4, 2.5, 4.6)], .118, h=.016)
    line = [(0, 4.94, .036), (.036, 5.10, .036), (.135, 5.24, .036), (.295, 5.33, .036), (.475, 5.364, .036), (.625, 5.32, .035), (.755, 5.255, .034)]
    rows = []
    for k, (z, y, r) in enumerate(line):
        a, b = line[max(0, k - 1)], line[min(len(line) - 1, k + 1)]; dz, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dz, dy) or 1
        if k == 0: dz, dy, l = 0, 1, 1
        # across the bar: x, and in its plane the way up from it
        rows.append([(r * math.sin(t), y + r * math.cos(t) * dz / l, z - r * math.cos(t) * dy / l) for t in [2 * math.pi * (i + .5) / 6 for i in range(6)]])
    for (p, q), (a, b) in zip(zip(line, line[1:]), zip(rows, rows[1:])): g.strip('steel', a, b, (0, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2))
    plan = lambda y, i: [(x, y, 1 + v) for x, v in [(-.17 + i + .045, -.32 + i), (.17 - i - .045, -.32 + i), (.17 - i, -.32 + i + .045), (.17 - i, .32 - i - .045), (.17 - i - .045, .32 - i), (-.17 + i + .045, .32 - i), (-.17 + i, .32 - i - .045), (-.17 + i, -.32 + i + .045)]]
    mid = (0, 5.22, 1); low, wide, high, crown = plan(5.15, .025), plan(5.185, 0), plan(5.262, 0), plan(5.295, .04)
    g.strip('lip', low, wide, mid); g.strip('steel', wide, high, mid); g.strip('steel', high, crown, mid)
    g.poly('steel', crown, out=(0, 1, 0)); g.poly('lip', low, out=(0, -1, 0)); g.box('glow', 0, 5.143, 1, .265, .018, .515, skip='t'); return g

def parklamp():
    """3.93 m: a slim post, a short flared socket, the lit cylinder and a broad shallow hat. Its light at 3.7 m."""
    g = Shape(); g.lathe([(0, .095, 'steel'), (.10, .095, 'steel'), (.15, .055, 'steel'), (3.18, .055, None)], 6)
    g.lathe([(3.16, .068, 'socket'), (3.29, .098, 'socket'), (3.35, .195, None)], 8); g.lathe([(3.35, .19, 'glow'), (3.83, .19, None)], 8)
    g.lathe([(3.83, .185, 'steel'), (3.8301, .365, 'steel'), (3.858, .365, 'steel'), (3.935, .08, None)], 8, top='steel'); return g

def bollard():
    g = Shape(); g.lathe([(0, .065, 'steel'), (.72, .065, 'band'), (.78, .065, 'steel'), (.87, .065, 'steel'), (.90, .045, None)], 6, top='steel')
    # worn bare where bumpers and bicycles lean on it
    for turn, y, h in ((0, .43, .05), (3, .52, .035)):
        t, q = math.pi * turn / 3, .0585; c, s = math.cos(t), math.sin(t)
        g.poly('bolt', [(a * c + q * s, y + b, -a * s + q * c) for a, b in ((-.022, -h * .6), (.006, -h), (.026, -h * .2), (.018, h * .8), (-.012, h))], out=(s, 0, c))
    return g

SEAT = .555   # the top of the seat (verges.js seat())
def bench():
    """Along z, 1.82 m: four boards to sit on, three to lean on, and a cast frame with an arm at each end."""
    g = Shape()
    for x in (-.205, -.095, .015, .125): g.box('seat', x, SEAT - .02, 0, .10, .04, 1.70)
    for x in (-.205, -.095, .015, .125):
        for m in (-1, 1): g.poly('bolt', [(x + a * .011, SEAT + .003, m * .80 + b * .011) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], out=(0, 1, 0))
    for x, y, mat in ((.170, .70, 'back'), (.195, .83, 'back'), (.220, .955, 'top')):
        t, s, h = .0175, .0115, .0575                                # leaning back as the frame does
        g.bar(mat, [(x - s - t, y - h), (x - s + t, y - h), (x + s + t, y + h), (x + s - t, y + h)], -.85, .85, (1, 1))
    for m in (-1, 1):
        z0, z1 = m * .88 - .03, m * .88 + .03; e = (1, 1)
        for d in (-1, 1): g.bar('frame', [(d * .215, 0), (d * .275, 0), (d * .2125, .49), (d * .1375, .49)], z0, z1, e)
        g.bar('frame', [(-.215, .455), (.215, .455), (.215, .514), (-.215, .514)], z0, z1, e)
        g.bar('frame', [(.155, .51), (.215, .51), (.262, 1.012), (.212, 1.012)], z0, z1, e)
        g.bar('frame', [(-.2, .51), (-.145, .51), (-.145, .76), (-.2, .76)], z0, z1, e)
        g.bar('frame', [(-.2, .755), (.19, .755), (.19, .805), (-.2, .805)], z0, z1, e)
    return g

def binround():
    """1 m high, ten sides: a recessed toe, the body, an open slot under a thin lid with the ashtray in it."""
    g = Shape(); g.lathe([(0, .27, 'toe'), (.055, .27, None)], 10); g.lathe([(.055, .31, 'shell'), (.77, .31, 'rib'), (.7701, .255, None)], 10); g.lathe([(.74, .275, None), (.7501, .275, None)], 10, top='hole')
    for x in (-.255, .255): g.box('toe', x, .862, 0, .05, .19, .06, skip='tb')
    g.lathe([(.955, .31, 'lid'), (.99, .31, None)], 10, top='lid', bottom='toe')
    g.lathe([(.99, .075, 'ash'), (1.0, .075, 'ash'), (1.0001, .053, None)], 8); g.lathe([(.99, .053, None), (.993, .053, None)], 8, top='hole'); return g

def bintimber():
    """The same height, square: five boards on each side of a dark box under a flat roof. .56 m wide, as it is solid as a round one."""
    g = Shape(); k = .56 / .62; g.box('toe', 0, .0275, 0, .48, .055, .48, skip='tb'); g.box('frame', 0, .415, 0, .59 * k, .72, .59 * k, skip='b', t='hole')
    for s in (-1, 1):
        for t in (-1, 1): g.box('frame', s * .265 * k, .867, t * .265 * k, .045, .186, .045, skip='tb')
    g.box('lid', 0, .98, 0, .56, .04, .56)
    for side in range(4):
        c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[side]
        for i in range(-2, 3):
            u, w, d = i * .103 * k, .0475 * k, .307 * k
            g.poly('slat', [(a * c + d * s, y, -a * s + d * c) for a, y in ((u - w, .085), (u + w, .085), (u + w, .745), (u - w, .745))], out=(s, 0, c))
    return g

# The shelter's feet, for contact-rules.js shelterPosts: both posts behind, the one in front of the side pane, the two mullions.
BACK, SIDE = -1.82, -1.55
def shelter():
    """3.3 x 1.6 m, open to the street and at the right end; the roof carried from behind, with a teal edge all round."""
    g = Shape(); y0, y1 = .15, 2.36
    g.box('roof', 0, 2.532, -1.1, 3.3, .075, 1.6, skip='b'); g.box('teal', 0, 2.4475, -1.1, 3.3, .095, 1.6, skip='t', b='roof')
    for x, z in ((SIDE, -1.8), (1.55, -1.8), (SIDE, -.62)): g.box('steel', x, 1.2, z, .075, 2.4, .075, skip='tb')
    for x in (-.5, .5): g.box('steel', x, 1.2, BACK, .055, 2.4, .055, skip='tb')
    for a, b in ((-1.5125, -.5275), (-.4725, .4725), (.5275, 1.5125)): g.sheet('glass', [(a, y0, BACK), (b, y0, BACK), (b, y1, BACK), (a, y1, BACK)], (0, 0, 1))
    g.sheet('glass', [(SIDE, y0, -1.7625), (SIDE, y0, -.6575), (SIDE, y1, -.6575), (SIDE, y1, -1.7625)], (1, 0, 0))
    for y, h, d in ((.1275, .045, .035), (2.35, .065, .05)): g.box('steel', 0, y, BACK, 3.04, h, d, skip='lr'); g.box('steel', SIDE, y, -1.21, d, h, 1.12, skip='kf')
    # A row of dots on the glass, so that nobody walks into it.
    for i in range(-7, 8):
        if i % 5: g.poly('white', [(i * .19 + a, y, BACK + .012) for a, y in ((-.05, 1.165), (.05, 1.165), (.05, 1.215), (-.05, 1.215))], out=(0, 0, 1))
    for z in (-1.7, -1.59, -1.48, -1.37): g.box('timber', 0, .4975, z, 2.2, .045, .095)
    for x in (-.8, .8): bracket(g, x)
    g.box('steel', 0, .44, -1.775, 2.2, .07, .05)
    g.box('steel', -1.05, 1.55, -1.755, .56, .92, .065, skip='k'); g.poly('paper', [(-1.05 + a, 1.55 + b, -1.7165) for a, b in ((-.24, -.42), (.24, -.42), (.24, .42), (-.24, .42))], out=(0, 0, 1))
    for y, h, w, mat in ((1.90, .035, .20, 'blue'), (1.78, .012, .20, 'print'), (1.68, .012, .20, 'print'), (1.58, .012, .15, 'print'), (1.36, .10, .20, 'print')): g.poly(mat, [(-1.05 - .20 + a, y + b, -1.711) for a, b in ((0, -h), (2 * w, -h), (2 * w, h), (0, h))], out=(0, 0, 1))
    return g
def bracket(g, x):
    """A triangle of steel under the seat, from the wall."""
    tri = [(.23, -1.79), (.475, -1.79), (.475, -1.36)]
    for s in (-.03, .03): g.poly('steel', [(x + s, y, z) for y, z in tri], out=(s, 0, 0))
    g.poly('steel', [(x - .03, .23, -1.79), (x + .03, .23, -1.79), (x + .03, .475, -1.36), (x - .03, .475, -1.36)], out=(0, -1, 1))

def stop():
    """3.03 m: the round post at z .2, a blue square with its white field before and behind, the frame of the name's board."""
    g = Shape(); g.lathe([(0, .09, 'steel'), (.14, .05, 'steel'), (2.98, .05, None)], 6, z=.2, top='steel')
    g.box('blue', 0, 2.78, .2, .5, .5, .115)
    for s in (-1, 1): g.poly('field', [(a, 2.78 + b, .2 + s * .0625) for a, b in ((-.21, -.21), (.21, -.21), (.21, .21), (-.21, .21))], out=(0, 0, s))
    g.box('steel', 0, 2.3, .2, 1.54, .36, .115); return g

def post(g, height):
    g.lathe([(0, .085, 'steel'), (.27, .085, 'steel'), (.30, .06, 'steel'), (height, .06, None)], 6, top='steel')
    a, b, y, h, z0, z1 = .0525, .0405, 1.16, .0925, .05, .1325
    side = [(-a, z0), (-a, z1 - .012), (-b, z1), (b, z1), (a, z1 - .012), (a, z0)]
    for (x, z), (u, v) in zip(side, side[1:]): g.poly('button', [(x, y - h, z), (u, y - h, v), (u, y + h, v), (x, y + h, z)], away=(0, y, z0))
    for s in (-1, 1): g.poly('button', [(x, y + s * h, z) for x, z in side], out=(0, s, 0))
def head(g, y, w, h, clip, lights, r, crown, cheek, panels):
    """The plate with its white edge before the post, the housing on it, and a hood over each light. The lamps' own faces are the
    game's (jams-art.js), 1.5 cm before the housing at z .165."""
    front, back = octagon(w, h, clip, y, .085), octagon(w, h, clip, y, .06); g.poly('white', front, out=(0, 0, 1)); g.poly('black', back, out=(0, 0, -1)); g.strip('black', back, front, (0, y, .0725))
    a, b = octagon(w - .036, h - .036, clip - .01, y, .085), octagon(w - .046, h - .046, clip - .01, y, .15); g.strip('black', a, b, (0, y, .11)); g.poly('black', b, out=(0, 0, 1))
    for c in lights:
        arc = [math.pi * i / panels for i in range(panels + 1)]
        root, tip = [(r * math.cos(t), c + r * math.sin(t), .15) for t in arc], [(r * math.cos(t), c + r * math.sin(t), .15 + cheek + (crown - cheek) * math.sin(t)) for t in arc]
        for i in range(panels): g.sheet('black', [root[i], root[i + 1], tip[i + 1], tip[i]], (math.cos((arc[i] + arc[i + 1]) / 2), math.sin((arc[i] + arc[i + 1]) / 2), 0))
def signal():
    g = Shape(); post(g, 3.5); head(g, 3.05, .43, 1.02, .05, (3.37, 3.05, 2.73), .148, .235, .06, 6); return g
def walk():
    g = Shape(); post(g, 2.7); head(g, 2.45, .36, .62, .045, (2.6, 2.31), .136, .22, .055, 4); return g
def signpole():
    g = Shape(); g.lathe([(0, .042, 'pole'), (1, .042, None)], 6, top='pole'); return g

def cabinet():
    """1.05 x .38 x 1.33 m over the lid (utility-rules.js CABINET.grey), stretched to the other sizes. The doors look towards +z."""
    g = Shape(); w, d, f = 1.05, .38, .19
    g.box('dark', 0, .05, 0, w - .03, .1, d - .03, skip='tb'); 
    # B1233: the upright edges cut off, a lighter line where the light meets them; the lid's too. B1228: their feet scuffed.
    foot, scuff, top = (bevelled(w, d, .016, y) for y in (.09, .21, 1.27)); mid = (0, .7, 0)
    for i in range(8):
        j = (i + 1) % 8
        if i in (1, 7): g.poly('bolt', [foot[i], foot[j], scuff[j], (scuff[i][0], .26, scuff[i][2])], away=(0, .15, 0)); g.poly('case', [(scuff[i][0], .26, scuff[i][2]), scuff[j], top[j], top[i]], away=mid)
        else: g.poly('case', [foot[i], foot[j], top[j], top[i]], away=mid)
    a, b, c = bevelled(w + .06, d + .06, .022, 1.26), bevelled(w + .06, d + .06, .022, 1.312), bevelled(w + .02, d + .02, .016, 1.345)
    g.strip('cover', a, b, (0, 1.28, 0)); g.strip('cover', b, c, (0, 1.2, 0)); g.poly('cover', c, out=(0, 1, 0))
    flat = lambda mat, x, y, w, h, z: g.poly(mat, [(x + s * w / 2, y + t * h / 2, z) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))], out=(0, 0, 1))
    flat('vent', 0, .68, .014, 1.10, f + .008)
    for s in (-1, 1):
        g.box('dark', s * .075, .72, f + .012, .035, .11, .024, skip='k'); flat('bolt', s * .075, .685, .016, .03, f + .0255)
        for y in (.36, 1.02): g.box('bolt', s * .487, y, f + .006, .02, .085, .012, skip='k')
        for y in (.27, .32, .37): flat('vent', s * .27, y, .22, .02, f + .008)
    flat('warn', -.27, .98, .15, .15, f + .008); return g

def pillar():
    """2.75 m of drum r .62 (ad-sites-rules.js column) on a foot, under a low cap. The posters are the game's, 1.2 cm off the drum."""
    g = Shape(); g.lathe([(0, .70, 'steel'), (.24, .70, 'steel'), (.29, .645, 'neck'), (.40, .62, 'drum'), (2.74, .62, 'neck'), (2.82, .72, 'steel'), (2.93, .72, 'steel'), (3.08, .20, None)], 12, turn=0, top='steel'); return g

def framed(g, y, w, h, frame, depth, mat='frame'):
    """A case round two pictures w x h: a border `frame` wide, each blank face 1.5 cm in."""
    W, H, f = w + 2 * frame, h + 2 * frame, depth / 2; g.box(mat, 0, y, 0, W, H, depth, skip='kf')
    for s in (-1, 1):
        out, hole, deep = ([(a * x, y + b * v, s * z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for x, v, z in ((W / 2, H / 2, f), (w / 2, h / 2, f), (w / 2, h / 2, f - .015)))
        for i in range(4):
            j = (i + 1) % 4; g.poly(mat, [out[i], out[j], hole[j], hole[i]], out=(0, 0, s))
            m = [(hole[i][k] + hole[j][k]) / 2 for k in range(2)]; g.poly(mat, [hole[i], hole[j], deep[j], deep[i]], out=(-m[0], y - m[1], 0))
        g.poly('face', deep, out=(0, 0, s))
def board():
    """The lit advert box (ad-sites-rules.js light): 1.39 m wide, its picture 1.19 x 1.75 m from .5 m up."""
    g = Shape(); g.box('foot', 0, .2, 0, .98, .4, .18, skip='tb'); framed(g, 1.375, 1.19, 1.75, .1, .22); return g
def adbig():
    """The big board over the verge (ads.js formats.big), on two square legs."""
    g = Shape(); framed(g, 4.45, 6, 2.5, .11, .198)
    for x in (-1.9, 1.9): g.box('foot', x, 1.55, 0, .24, 3.1, .24, skip='tb'); g.box('foot', x, .06, 0, .5, .12, .44, skip='b')
    return g
def adsmall():
    """The pavement's board (ads.js formats.small)."""
    g = Shape(); framed(g, 1.75, 2.4, 1, .06, .108)
    for x in (-1.05, 1.05): g.box('foot', x, .6, 0, .08, 1.2, .08, skip='tb'); g.box('foot', x, .025, 0, .1, .05, .5, skip='b')
    return g

MADE = dict(lamp=lamp, parklamp=parklamp, bollard=bollard, bench=bench, binround=binround, bintimber=bintimber, shelter=shelter, stop=stop, signal=signal,
            walk=walk, signpole=signpole, cabinet=cabinet, pillar=pillar, board=board, adbig=adbig, adsmall=adsmall)
# The camera of each picture (Blender's frame): how high it aims and how wide it sees, metres.
SEES = dict(lamp=(2.8, 6), parklamp=(2, 4.6), bollard=(.45, 1.2), bench=(.5, 2.4), binround=(.5, 1.5), bintimber=(.5, 1.5), shelter=(1.3, 4.4), stop=(1.6, 3.6), signal=(1.8, 4), walk=(1.4, 3.2),
            signpole=(.5, 1.3), cabinet=(.7, 1.8), pillar=(1.6, 3.9), board=(1.2, 2.9), adbig=(3, 7.5), adsmall=(1.2, 3.2))
def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    kit.PALETTE.update(LOOKS); groups = {k + '_': f() for k, f in MADE.items()}; made = kit.objects_by_material(groups); kit.export(made, os.path.abspath(o['out']))
    print('B1825 STATS', json.dumps({**{k[:-1]: kit.tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True); cam = kit.render_setup(o['size'])
    for name, (high, wide) in SEES.items():
        if o.get('only') and name not in o['only'].split(','): continue
        for ob in bpy.data.objects: ob.hide_render = ob.name not in ('ground', 'cam') and ob.name.split('_')[0] != name
        s = wide * 1.55
        views = {'front34': ((.55 * s, -.85 * s, high + .35 * s), (0, 0, high), 50), 'side': ((s, 0, high), (0, 0, high), 50), 'front': ((0, -s, high), (0, 0, high), 50), 'rear34': ((-.55 * s, .85 * s, high + .25 * s), (0, 0, high), 50)}
        kit.render_views(cam, name, folder, {k: v for k, v in views.items() if not o.get('views') or k in o['views'].split(',')})

if __name__ == '__main__': main()
