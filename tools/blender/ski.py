# B1888: everything that stands or moves on a ski slope, made in Blender from code: the lifts (chair, T-bar, button bar,
# their pylons, stations and the operator's cabin), the skiers, and what the pistes are dressed with. No maker's name,
# badge or logo anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/ski.py -- \
#       --out public/models/ski.glb [--renders DIR] [--only chair,sit] [--views front34,side]
#
# In the file each part is <piece>_<colour> (public/ski-model.js puts a piece together and colours it). accent is the
# colour of the ski area, top and low the jacket and the trousers of each skier. Where a piece has its origin:
#   chair tbar plate          the grip on the cable; it hangs down and faces forwards (ski-lift-rules.js hang)
#   tgear pgear               the bar in use, at the skis of whoever holds it; the cable's rope is made longer or shorter
#   chead dhead cmast dmast   the cross-arm of a pylon at the height of the cable; its mast 1 m high, stretched
#   cwheel dwheel             the wheel at the ends of a lift, turning about its middle
#   cdrive ddrive cend dend   the motor house and the frame at the top round that wheel's middle
#   the rest                  on the ground
#
# Frame: Blender x to the right, +y forwards, z up, metres.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from lorry import block, pair, rod, slab
from machines import hull, pipe

LOOKS = dict(accent=0x2f6fd0, steel=0x98a3ae, dark=0x2b323d, snow=0xf5fbff, wood=0x9c5a34, bark=0x5f3d28, glow=0xffce68, glass=0x2a4a5e, yellow=0xffc233,
             red=0xd23a2c, blue=0x2368c4, orange=0xff7a1e, spruce=0x2f5f49, spruce2=0x3b7257, skin=0xf0b48a, top=0x1f9e8f, low=0x39424f, concrete=0xb4bac2, carrot=0xff7a1e, board=0x35c3e8, fire=0xffa424)
GAUGE = {'c': 2.2, 'd': 1.3}          # half the distance between the two cables: the wheel's radius (ski-lift-rules.js)
SEAT = 2.75                           # the seat under the cable

def disc(g, mat, x, y, z, r, h, seg=12, r1=None): rod(g, mat, (x, y, z), (x, y, z + h), r, r1, seg=seg)
def lathe(g, rings, mats, x=0, y=0, seg=10, turn=0):
    """Rings (radius, z) one over the other, joined; mats a colour for each step."""
    idx = [[g.add((x + r * math.cos(2 * math.pi * (i + turn) / seg), y + r * math.sin(2 * math.pi * (i + turn) / seg), z)) for i in range(seg)] for r, z in rings]
    for k, (a, b) in enumerate(zip(idx, idx[1:])):
        c = (x, y, (rings[k][1] + rings[k + 1][1]) / 2); flat = abs(rings[k][1] - rings[k + 1][1]) < 1e-4
        for i in range(seg):
            j = (i + 1) % seg; m = mats[k] if isinstance(mats, (list, tuple)) else mats
            if flat: g.face((a[i], a[j], b[j], b[i]), m, out=(0, 0, 1 if rings[k][0] > rings[k + 1][0] else -1))
            else: g.face((a[i], a[j], b[j], b[i]), m, away=c)
def plane(g, mat, pts, out): g.face([g.add(p) for p in pts], mat, out=out)
def both(g, mat, pts, n):
    """A thin sheet seen from both sides."""
    plane(g, mat, pts, n); plane(g, mat, pts, tuple(-v for v in n))
def roof(g, w, d, z, rise, over=.35, thick=.12, y=0, snow=.16):
    """A gable roof along y: the dark edge, the snow on it with a soft edge."""
    s = w / 2 + over; e = d / 2 + over
    for a, b, mat, m in ((0, thick, 'bark', 0), (thick, thick + snow, 'snow', .05)):
        rows = [[(-s + m, y + q, z + a - over * rise / (w / 2)), (0, y + q, z + rise + a), (s - m, y + q, z + a - over * rise / (w / 2)), (s - m, y + q, z + b - over * rise / (w / 2)), (0, y + q, z + rise + b + (.03 if m else 0)), (-s + m, y + q, z + b - over * rise / (w / 2))] for q in (-e + m, e - m)]
        ia, ib = [[g.add(v) for v in r] for r in rows]
        for i, out in enumerate(((0, 0, -1), (0, 0, -1), (1, 0, 0), (0, 0, 1), (0, 0, 1), (-1, 0, 0))): j = (i + 1) % 6; g.face((ia[i], ia[j], ib[j], ib[i]), mat, out=out)
        for r, o in ((ia, -1), (ib, 1)):
            g.face((r[0], r[1], r[4], r[5]), mat, out=(0, o, 0)); g.face((r[1], r[2], r[3], r[4]), mat, out=(0, o, 0))
def gable(g, mat, w, d, z, rise, y=0):
    for o in (-1, 1): plane(g, mat, [(-w / 2, y + o * d / 2, z), (w / 2, y + o * d / 2, z), (0, y + o * d / 2, z + rise)], (0, o, 0))
def logs(g, w, d, z0, z1, n, mat='wood', y=0):
    """A log wall all round, its courses in and out."""
    h = (z1 - z0) / n; rows = []
    for i in range(n):
        for f, e in ((0, .0), (.5, .06), (1, .0)): rows.append([(sx * (w / 2 + e), y + sy * (d / 2 + e), z0 + h * (i + f)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    hull(g, rows, mat)

# ------------------------------------------------------------------------------------------------------------- lifts
def chair():
    g = Geo(); S = -SEAT
    block(g, 'dark', 0, 0, 0, .12, .34, .16); block(g, 'steel', 0, -.02, -.16, .09, .16, .22)
    pipe(g, 'steel', [(0, -.02, -.2), (0, -.16, -.42), (0, -.46, -1.0), (0, -.46, S + .72)], .042, 6)
    # the frame round the back, the arms, the seat of slats with its cushion, the bar over the lap
    pipe(g, 'steel', [(-.68, -.44, S + .72), (.68, -.44, S + .72)], .04, 6)
    def side(m): pipe(g, 'steel', [(m * .68, -.44, S + .72), (m * .68, -.36, S + .02), (m * .68, .26, S - .04)], .034, 5); pipe(g, 'steel', [(m * .68, -.40, S + .36), (m * .66, .34, S + .40), (m * .1, .42, S + .40)], .026, 5)
    pair(side)
    rows = [(-.34, .02), (-.30, .10), (.20, .07), (.30, .0), (.24, -.05), (-.30, -.05)]
    hull(g, [[(x, y, S + z - .07) for y, z in rows] for x in (-.63, .63)], 'accent')
    back = [(-.40, .16), (-.34, .16), (-.42, .66), (-.50, .66)]
    for x0, x1 in ((-.62, -.22), (-.19, .19), (.22, .62)): hull(g, [[(x, y, S + z) for y, z in back] for x in (x0, x1)], 'accent')
    return g
def hung(drum=True):
    """The grip of a drag lift with the spring box that winds its rope."""
    g = Geo(); block(g, 'dark', 0, 0, 0, .09, .26, .13); rod(g, 'steel', (0, 0, 0), (0, 0, -.28), .025, seg=5)
    rod(g, 'accent', (-.07, 0, -.40), (.07, 0, -.40), .16, seg=10); return g
def tbar():
    g = hung(); rod(g, 'dark', (0, 0, -.5), (0, 0, -1.1), .014, seg=4); rod(g, 'steel', (0, 0, -1.1), (0, 0, -2.0), .024, seg=6); crossbar(g, 0, 0, -2.03); return g
def crossbar(g, x, y, z):
    rows = [(-.52, .025, .05), (-.44, .04, .015), (0, .045, 0), (.44, .04, .015), (.52, .025, .05)]
    hull(g, [[(x + a, y - r, z + h - r), (x + a, y + r, z + h - r), (x + a, y + r, z + h + r), (x + a, y - r, z + h + r)] for a, r, h in rows], 'accent')
def button(g, p, q):
    """The plate at the end of its rod from q to p."""
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); rod(g, 'accent', p - d * .035, p + d * .035, .17, .13, seg=12); rod(g, 'dark', p + d * .03, p + d * .12, .05, seg=6); rod(g, 'steel', p + d * .1, q, .02, seg=6)
def plate():
    g = hung(); rod(g, 'dark', (0, 0, -.5), (0, 0, -1.05), .014, seg=4); button(g, (0, 0, -2.05), (0, 0, -1.05)); return g
ROPE = (0, .74, 2.02)                 # where the rope to the cable starts from the bar in use
def tgear():
    g = Geo(); rod(g, 'steel', (.30, -.22, .84), (.30, .36, 1.62), .024, seg=6); rod(g, 'dark', (.30, .36, 1.62), ROPE, .014, seg=4)
    n = len(g.verts); crossbar(g, .30, -.23, .80); return g
def pgear():
    g = Geo(); button(g, (0, -.20, .80), (0, .44, 1.62)); rod(g, 'dark', (0, .44, 1.62), ROPE, .014, seg=4); return g

def head(kind):
    """The cross-arm of a pylon with a row of wheels under each cable and a gangway beside them; the cable at z 0."""
    g = Geo(); r = GAUGE[kind]; big = kind == 'c'; n = 4 if big else 2; w = .15 if big else .12; z = -.42 if big else -.34
    arm = .13 if big else .09
    hull(g, [[(x, -a, z - a * 1.3), (x, a, z - a * 1.3), (x, a, z + a * 1.1), (x, -a, z + a * 1.1)] for x, a in ((-r - .2, arm * .6), (-.35, arm * 1.2), (.35, arm * 1.2), (r + .2, arm * .6))], 'steel')
    def line(m):
        l = (n - 1) * .36 / 2
        for i in range(n): y = -l + i * .36; rod(g, 'dark', (m * r - .05, y, -w - .03), (m * r + .05, y, -w - .03), w, seg=9); rod(g, 'yellow', (m * r - .058, y, -w - .03), (m * r + .058, y, -w - .03), w * .45, seg=6)
        block(g, 'accent', m * (r + .10), 0, -w - .05, .05, 2 * l + .30, .16); block(g, 'accent', m * (r - .10), 0, -w - .05, .05, 2 * l + .30, .16)
        if big:                          # the gangway and its rail
            block(g, 'steel', m * (r - .55), 0, z + .10, .42, 1.7, .04)
            for y in (-.8, .8): rod(g, 'yellow', (m * (r - .74), y, z + .1), (m * (r - .74), y, z + 1.0), .02, seg=4)
            rod(g, 'yellow', (m * (r - .74), -.8, z + 1.0), (m * (r - .74), .8, z + 1.0), .02, seg=4)
    pair(line); disc(g, 'snow', 0, 0, z + arm * 1.1, .24 if big else .17, .06, 8, .12); return g
def mast(kind):
    g = Geo(); r = .24 if kind == 'c' else .16; rod(g, 'steel', (0, 0, 0), (0, 0, 1), r, r * .72, seg=10)
    if kind == 'c': pair(lambda m: rod(g, 'dark', (m * .14, -r - .06, 0), (m * .14, -r * .72 - .06, 1), .018, seg=4))
    return g
def foot(kind):
    """The concrete under a mast, the padded cushion round it in stripes."""
    g = Geo(); r = .24 if kind == 'c' else .16; c = r + .13
    lathe(g, [(r + .38, -.9), (r + .34, .10), (r + .1, .16), (0, .16)], 'concrete', seg=8)
    lathe(g, [(c, .16), (c + .03, .2), (c + .03, .62), (c + .03, .62), (c + .03, 1.06), (c + .03, 1.06), (c + .03, 1.5), (c - .04, 1.62), (0, 1.62)], ['accent', 'accent', 'accent', 'snow', 'snow', 'accent', 'accent', 'snow'], seg=10)
    return g
def bullwheel(kind):
    g = Geo(); r = GAUGE[kind]; seg = 24 if kind == 'c' else 18; idx = []
    for a, z in ((r - .16, -.07), (r - .02, -.09), (r - .05, 0), (r - .02, .09), (r - .16, .07)): idx.append([g.add((a * math.cos(2 * math.pi * i / seg), a * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    for k in range(5):
        a, b = idx[k], idx[(k + 1) % 5]
        for i in range(seg): j = (i + 1) % seg; t = 2 * math.pi * (i + .5) / seg; g.face((a[i], a[j], b[j], b[i]), 'yellow' if k in (1, 2) else 'accent', away=((r - .09) * math.cos(t), (r - .09) * math.sin(t), 0))
    for i in range(6): t = 2 * math.pi * i / 6; rod(g, 'steel' if i % 3 else 'red', (.2 * math.cos(t), .2 * math.sin(t), 0), ((r - .12) * math.cos(t), (r - .12) * math.sin(t), 0), .05, seg=5)
    rod(g, 'dark', (0, 0, -.16), (0, 0, .16), .26, seg=10); return g
def station(kind, drive):
    """Over the wheel's middle: the drive at the bottom under its hood, or the plain frame at the top. The mast is the pylon's."""
    g = Geo(); r = GAUGE[kind]; k = 1 if kind == 'c' else .72
    disc(g, 'steel', 0, 0, -.55, .30 * k, .36, 10); disc(g, 'dark', 0, 0, .16, .34 * k, .16, 10)
    if not drive:                         # two arms over the wheel, a cap of snow, the number plate of the lift is put on in the game
        hull(g, [[(-w, y, z0), (w, y, z0), (w, y, z1), (-w, y, z1)] for y, w, z0, z1 in ((-r - .25, .10, .34, .5), (0, .17, .30, .62), (r + .25, .10, .34, .5))], 'accent')
        hull(g, [[(-w, y, z0), (w, y, z0), (w, y, z0 + .1), (-w, y, z0 + .1)] for y, w, z0 in ((-r - .2, .08, .5), (0, .15, .62), (r + .2, .08, .5))], 'snow'); return g
    w, l0, l1, h = r * .62, -r * .95, r * 1.15, 1.15 * k
    plan = lambda e, a, b: [(-w + e, a + .3), (-w + .3 + e, a), (w - .3 - e, a), (w - e, a + .3), (w - e, b - .5), (w - .45 - e, b), (-w + .45 + e, b), (-w + e, b - .5)]
    at = lambda e, a, b, z: [(x, y, z) for x, y in plan(e, a, b)]
    hull(g, [at(.05, l0 + .05, l1 - .05, .30), at(0, l0, l1, .40), at(0, l0, l1, .40 + h * .62), at(.06, l0 + .06, l1 - .1, .40 + h)], lambda i, j: 'accent' if i else 'dark', ('dark', 'dark'))
    hull(g, [at(-.12, l0 - .12, l1 + .10, .40 + h), at(-.12, l0 - .12, l1 + .10, .40 + h + .12), at(.12, l0 + .15, l1 - .22, .40 + h + .26)], 'snow')
    def flank(m):
        for i in range(4): block(g, 'dark', m * (w + .002), l0 + .55 + i * .28 * k, .40 + h * .36, .02, .16 * k, h * .34)
        block(g, 'glass', m * (w + .002), l1 - .95 * k, .40 + h * .40, .02, .62 * k, h * .34)
    pair(flank); plane(g, 'snow', [(-w * .55, l1 + .004, .40 + h * .16), (w * .55, l1 + .004, .40 + h * .16), (w * .55, l1 + .004, .40 + h * .52), (-w * .55, l1 + .004, .40 + h * .52)], (0, 1, 0))
    return g
def cabin():
    """The operator's cabin: its window side to +x, 2 m wide and 2.2 m long, 2.5 m high."""
    g = Geo(); w, d = 1.0, 1.1
    block(g, 'concrete', 0, 0, -.35, 2.1, 2.3, .8); hull(g, [[(x * w, y * d, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (.05, .95)], 'accent')
    hull(g, [[(x * (w - .05), y * (d - .05), z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (.95, 2.15)], 'glass')
    for x in (-1, 1):
        for y in (-1, 1): rod(g, 'snow', (x * (w - .03), y * (d - .03), .95), (x * (w - .03), y * (d - .03), 2.15), .06, seg=4)
    block(g, 'snow', w - .02, 0, .97, .12, 2.24, .07); block(g, 'snow', w - .03, 0, 1.55, .05, .05, 1.2); block(g, 'accent', -w + .03, 0, 1.55, .04, 2.1, 1.2)
    block(g, 'dark', -.2, -d - .02, 1.05, .8, .05, 1.95); block(g, 'glass', -.2, -d - .05, 1.5, .56, .02, .72); block(g, 'yellow', .10, -d - .07, 1.02, .05, .05, .16); block(g, 'steel', -.2, -d - .35, .06, 1.0, .6, .08)
    hull(g, [[(x * (w + e), y * (d + e), z + (s if x > 0 else 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, e, s in ((2.15, .26, .14), (2.27, .26, .14))], 'dark')
    hull(g, [[(x * (w + e), y * (d + e), z + (s if x > 0 else 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, e, s in ((2.27, .28, .14), (2.40, .25, .14), (2.47, .02, .1))], 'snow')
    rod(g, 'steel', (-.6, .6, 2.3), (-.6, .6, 3.0), .05, seg=6); return g
def queue():
    """A length of the queue's fence, 2 m along y: posts in pads, two bands."""
    g = Geo()
    for y in (-1, 1): rod(g, 'accent', (0, y, 0), (0, y, 1.02), .045, seg=6); disc(g, 'snow', 0, y, 1.02, .06, .05, 6); disc(g, 'dark', 0, y, -.02, .16, .08, 8)
    for z in (.55, .92): block(g, 'yellow', 0, 0, z, .02, 1.94, .07)
    return g
def turnstile():
    """The arch the queue leads to, 2.6 m wide, over the way to the lift."""
    g = Geo(); pair(lambda m: (block(g, 'accent', m * 1.25, 0, 1.2, .22, .22, 2.6), block(g, 'snow', m * 1.25, 0, .75, .24, .24, .3))); block(g, 'accent', 0, 0, 2.55, 2.9, .26, .5); block(g, 'snow', 0, 0, 2.85, 3.0, .36, .1); return g
def portal():
    """An end of a carpet lift: the roller's box with its comb, a rail on each side and the red stop button."""
    g = Geo(); hull(g, [[(-.62, y, z0), (.62, y, z0), (.62, y, z1), (-.62, y, z1)] for y, z0, z1 in ((-.75, -.3, .10), (-.55, -.3, .27), (.45, -.3, .27), (.55, -.3, .24))], 'accent'); block(g, 'dark', 0, .50, .275, .96, .12, .02)
    def one(m): pipe(g, 'yellow', [(m * .72, -.7, 0), (m * .72, -.7, .95), (m * .72, 1.1, .95), (m * .72, 1.1, 0)], .035, 6); block(g, 'dark', m * .72, -.7, .75, .12, .12, .26)
    pair(one); rod(g, 'red', (.72, -.78, .80), (.72, -.84, .80), .05, seg=8); return g
def rail():
    """A metre of the carpet lift's low sides."""
    g = Geo(); pair(lambda m: (block(g, 'steel', m * .60, 0, .10, .10, 1.02, .34), block(g, 'snow', m * .72, 0, .04, .16, 1.02, .24))); return g
def cleat(): g = Geo(); block(g, 'steel', 0, 0, .012, .96, .07, .024); return g

# ------------------------------------------------------------------------------------------------------------ skiers
def limb(g, mat, a, b, r0, r1): rod(g, mat, a, b, r0, r1, seg=6)
def figure(hip, chest, face, knee, ankle, elbow, hand, ski=None, poles=None, thigh=.12, tip=0):
    """One skier: middle of the hips, of the shoulders and of the head; the right-hand joints, the left ones mirrored
    unless a pair is given (right, left). ski: the height of the skis, None for none; poles: where their baskets are."""
    g = Geo(); two = lambda p: (Vector(p[0]), Vector(p[1])) if isinstance(p[0], (tuple, list)) else (Vector(p), Vector((-p[0], p[1], p[2])))
    hip, chest, face = Vector(hip), Vector(chest), Vector(face); up = (chest - hip).normalized(); fw = Vector((1, 0, 0)).cross(up) * -1
    if fw.y < 0 and abs(fw.y) > abs(fw.z): fw = -fw
    ring = lambda c, w, d: [tuple(c + Vector((x * w, 0, 0)) + fw * (y * d)) for x, y in ((-1, -.6), (-.6, -1), (.6, -1), (1, -.6), (1, .6), (.6, 1), (-.6, 1), (-1, .6))]
    hull(g, [ring(hip - up * .10, .17, .13), ring(hip + up * .06, .205, .155)], 'low'); hull(g, [ring(hip + up * .02, .215, .165), ring(hip + (chest - hip) * .55, .225, .17), ring(chest - up * .02, .25, .16), ring(chest + up * .09, .13, .11)], 'top')
    knees, feet, elbows, hands = two(knee), two(ankle), two(elbow), two(hand)
    for i, m in enumerate((1, -1)):
        h = hip + Vector((m * .11, 0, -.02)); s = chest + Vector((m * .27, 0, 0)) - up * .02
        limb(g, 'low', h, knees[i], .115, .095); limb(g, 'low', knees[i], feet[i] + (knees[i] - feet[i]) * .25, .098, .082)
        f = feet[i]; hull(g, [[(f.x + x * w, f.y + y0, f.z + z), (f.x + x * w, f.y + y1, f.z + z), (f.x - x * w, f.y + y1, f.z + z), (f.x - x * w, f.y + y0, f.z + z)] for x, w, z, y0, y1 in ((1, .065, -.12, -.12, .19), (1, .07, -.02, -.12, .14), (1, .075, .20, -.10, .07))], 'dark')
        limb(g, 'top', s, elbows[i], .085, .07); limb(g, 'top', elbows[i], hands[i], .07, .055); block(g, 'dark', *hands[i], .11, .12, .12)
        if ski is not None:
            z = f.z - .145; t = tip
            hull(g, [[(f.x - w, f.y + y, z + h0 + y * t), (f.x + w, f.y + y, z + h0 + y * t), (f.x + w, f.y + y, z + h0 + .025 + y * t), (f.x - w, f.y + y, z + h0 + .025 + y * t)] for y, w, h0 in ((-.72, .045, 0), (.55, .042, 0), (.80, .05, .03), (.95, .02, .12))], 'orange')
        if poles: b = two(poles)[i]; rod(g, 'steel', hands[i] + (hands[i] - b).normalized() * .08, b, .012, seg=4); rod(g, 'dark', b + (hands[i] - b).normalized() * .08, b + (hands[i] - b).normalized() * .1, .05, seg=6)
    n = Vector((0, 0, 1)); lathe_at(g, face)
    return g
def lathe_at(g, c):
    """The head: a chin, goggles all across, a helmet."""
    ring = lambda z, w, d, y=0: [(c.x + x * w, c.y + y + k * d, c.z + z) for x, k in ((-1, -.5), (-.5, -1), (.5, -1), (1, -.5), (1, .5), (.5, 1), (-.5, 1), (-1, .5))]
    hull(g, [ring(-.17, .075, .08, .02), ring(-.06, .115, .13, .01), ring(.0, .12, .135)], 'skin')
    hull(g, [ring(-.075, .09, .12, -.03), ring(-.02, .145, .150, -.02), ring(.08, .15, .165), ring(.17, .10, .115, -.01), ring(.20, .04, .05, -.01)], 'top2')
    hull(g, [[(x * .118, c.y + y, c.z + z) for x, y in ((-1, .06), (1, .06), (.62, .165), (-.62, .165))] for z in (-.035, .055)], 'glass')
def ride(): return figure((0, -.20, .80), (0, .10, 1.24), (0, .20, 1.50), (.13, .20, .54), (.13, .02, .17), (.40, .16, 1.0), (.38, .46, .96), 0, (.52, -.42, .14))
def stand(): return figure((0, 0, .92), (0, .0, 1.40), (0, .02, 1.68), (.13, .05, .52), (.13, 0, .17), (.36, .02, 1.10), (.34, .28, 1.0), 0, (.36, .34, .03))
def sit(): return figure((0, -.06, .12), (0, -.14, .60), (0, -.10, .88), (.12, .40, .10), (.12, .46, -.32), (.36, .04, .34), (.24, .32, .40), 0, None, tip=.12)
def tow(t): return figure((0, -.06, .90), (0, -.10, 1.38), (0, -.05, 1.66), (.13, .06, .52), (.13, .02, .17), ((.38, .10, 1.10), (-.36, .02, 1.12)) if t else (.30, .14, 1.14), ((.30, .16, 1.36), (-.34, .22, .98)) if t else ((.05, .24, 1.38), (-.05, .14, 1.24)), 0, None)
def person():
    """Someone standing about in winter clothes, without skis, a mug in the hand."""
    g = figure((0, 0, .92), (0, 0, 1.40), (0, .02, 1.68), (.12, .02, .50), (.12, 0, .12), ((.36, .06, 1.12), (-.34, 0, 1.12)), ((.24, .30, 1.20), (-.36, .06, .86)), None); disc(g, 'red', .24, .36, 1.18, .045, .11, 7); return g

# ---------------------------------------------------------------------------------------------------- on the pistes
def edge():
    """The pole at the edge of a piste; its top takes the colour of the difficulty."""
    g = Geo(); rod(g, 'snow', (0, 0, -.2), (0, 0, 1.1), .035, seg=6); rod(g, 'accent', (0, 0, 1.1), (0, 0, 1.75), .05, seg=6); return g
def net():
    """3 m of safety net along y between two poles."""
    g = Geo()
    for y in (-1.5, 1.5): rod(g, 'yellow', (0, y, -.2), (0, y, 1.55), .03, seg=5)
    for i in range(6): z = .12 + i * .25; both(g, 'red', [(0, -1.5, z), (0, 1.5, z), (0, 1.5, z + (.055 if i in (0, 5) else .03)), (0, -1.5, z + (.055 if i in (0, 5) else .03))], (1, 0, 0))
    for i in range(9): y = -1.2 + i * .3; both(g, 'red', [(0, y, .12), (0, y + .025, .12), (0, y + .025, 1.4), (0, y, 1.4)], (1, 0, 0))
    return g
def gate():
    """Half of a slalom gate: two bendy poles with a cloth between them, 0.75 m wide."""
    g = Geo(); pair(lambda m: (rod(g, 'accent', (m * .36, 0, -.1), (m * .36, 0, 1.75), .028, seg=6), disc(g, 'dark', m * .36, 0, -.02, .06, .06, 6)))
    both(g, 'accent', [(-.36, 0, .85), (.36, 0, .85), (.36, 0, 1.45), (-.36, 0, 1.45)], (0, 1, 0)); both(g, 'snow', [(-.36, .003, 1.10), (.36, .003, 1.10), (.36, .003, 1.20), (-.36, .003, 1.20)], (0, 1, 0)); return g
def cannon():
    """A snow gun: a fan in a drum on a post, its blue hose, a ring of nozzles."""
    g = Geo(); block(g, 'dark', 0, 0, .12, 1.3, 1.5, .16); pair(lambda m: rod(g, 'dark', (m * .62, -.5, .16), (m * .72, -.5, .16), .2, seg=8)); rod(g, 'steel', (0, 0, .2), (0, 0, 1.35), .11, seg=8)
    pair(lambda m: block(g, 'steel', m * .52, 0, 1.75, .07, .22, .9)); block(g, 'steel', 0, 0, 1.33, 1.1, .22, .08)
    a = math.radians(28); at = lambda t: Vector((0, math.cos(a) * t, 1.95 + math.sin(a) * t))
    rod(g, 'accent', at(-.55), at(.50), .40, .46, seg=14); rod(g, 'steel', at(.50), at(.60), .50, .50, seg=14); rod(g, 'dark', at(.60), at(.605), .40, seg=14, cap='dark'); rod(g, 'dark', at(-.62), at(-.55), .34, .40, seg=14); rod(g, 'yellow', at(.606), at(.70), .12, .04, seg=8)
    block(g, 'yellow', -.35, -.45, .55, .35, .3, .7); pipe(g, 'blue', [(.3, -.7, .08), (.9, -1.3, .06), (1.4, -1.5, .05)], .05, 5); return g
def flood():
    """A floodlight mast, 9 m, its lamps looking to +x and down; the glow is put on in the game."""
    g = Geo(); rod(g, 'steel', (0, 0, -.5), (0, 0, 9), .13, .08, seg=8); lathe(g, [(.3, -.5), (.28, .15), (0, .15)], 'concrete', seg=8); block(g, 'steel', .1, 0, 8.9, .1, 1.5, .1)
    for y in (-.5, .5): hull(g, [[(.12 + x, y + s * .24, 8.72 + z) for x, z in ((0, -.12), (.30, -.24), (.36, .06), (.06, .20))] for s in (-1, 1)], 'dark')
    return g
def spruce():
    g = Geo(); rod(g, 'bark', (0, 0, -.4), (0, 0, .8), .12, .10, seg=6)
    for i, (z, r, h) in enumerate(((.55, 1.05, 1.15), (1.30, .82, 1.05), (2.0, .58, .95), (2.62, .36, .85))):
        lathe(g, [(r * .55, z + .10), (r, z), (r * .62, z + h * .42), (r * .10, z + h)], ['spruce', 'spruce2' if i % 2 else 'spruce', 'snow'], seg=8, turn=i * .5)
    return g
def snowman():
    g = Geo()
    for z, r in ((.30, .40), (.86, .29), (1.27, .20)): lathe(g, [(0, z - r), (r * .75, z - r * .7), (r, z), (r * .72, z + r * .7), (0, z + r)], 'snow', seg=9)
    rod(g, 'carrot', (0, .18, 1.28), (0, .46, 1.26), .035, .008, seg=5); pair(lambda m: (block(g, 'dark', m * .075, .185, 1.34, .04, .03, .04), rod(g, 'bark', (m * .24, 0, .95), (m * .62, .06, 1.22), .015, seg=4)))
    disc(g, 'dark', 0, 0, 1.42, .24, .03, 10); disc(g, 'dark', 0, 0, 1.45, .15, .22, 10); lathe(g, [(.24, 1.04), (.25, 1.12), (.17, 1.12)], 'red', seg=9); block(g, 'red', .12, .22, .92, .1, .05, .32); return g
def funbox():
    """A box to slide over, 6 m long and 1.6 m wide, 0.55 m high (ski-park.js boxes)."""
    g = Geo(); block(g, 'accent', 0, 0, .16, 1.6, 6, .72); block(g, 'snow', 0, 0, .30, 1.62, 6.01, .10); block(g, 'board', 0, 0, .535, 1.5, 5.98, .05); pair(lambda m: rod(g, 'steel', (m * .78, -3, .54), (m * .78, 3, .54), .035, seg=6)); return g
def arch():
    """A foam arch the children ski under, 2.6 m wide."""
    g = Geo(); r = 1.3; n = 9; c = ['red', 'yellow', 'blue', 'orange', 'accent']; pts = [(r * math.cos(math.pi * i / n), 0, .55 + 1.45 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for i, (p, q) in enumerate(zip(pts, pts[1:])): rod(g, c[i % 5], p, q, .17, seg=7)
    pair(lambda m: rod(g, 'yellow', (m * r, 0, -.2), (m * r, 0, .58), .18, seg=7)); return g
def hut(w, d, h, rise, kind):
    """A log hut, its counter and door to +y under the roof's edge."""
    g = Geo(); block(g, 'concrete', 0, 0, -.35, w + .3, d + .3, .7); logs(g, w, d, 0, h, 8 if kind == 'cafe' else 7); gable(g, 'bark', w, d, h, rise); f = d / 2 + .07
    roof(g, w, d, h, rise, .55, y=.15); block(g, 'concrete', w * .30, -d * .18, h + rise * .75, .55, .55, 1.5); block(g, 'snow', w * .30, -d * .18, h + rise * .75 + .8, .65, .65, .12)
    def window(x, y, ww, wh, side=0):
        z = 1.55; put = (lambda e, u, v, a, t, b: block(g, e, x + u, y + t, z + v, a, .06, b)) if not side else (lambda e, u, v, a, t, b: block(g, e, x + side * t, y + u, z + v, .06, a, b))
        put('snow', 0, 0, ww + .22, .0, wh + .22); put('glow', 0, 0, ww, .02, wh); put('snow', 0, 0, .06, .035, wh); put('snow', 0, -wh / 2 - .14, ww + .34, .08, .08)
    if kind == 'cafe':
        block(g, 'red', w * .5 - 1.1, f, 1.05, 1.0, .08, 2.1); block(g, 'glow', w * .5 - 1.1, f + .03, 1.5, .6, .06, .7); window(w * .5 - 2.75, f, 1.3, 1.1); counter = (-w * .5 + 1.55, 2.1)
        for s in (-1, 1): window(s * (w / 2 + .07), 0, 1.5, 1.1, s)
        block(g, 'wood', 0, d / 2 + 1.35, -.02, w + .2, 2.6, .24); pair(lambda m: rod(g, 'bark', (m * (w / 2 - .1), d / 2 + 2.4, 0), (m * (w / 2 - .1), d / 2 + 2.4, h - .1), .1, seg=7)); hull(g, [[(-w / 2 - .3, d / 2 + .1, h + .12 + q), (w / 2 + .3, d / 2 + .1, h + .12 + q), (w / 2 + .3, d / 2 + 2.75, h - .28 + q), (-w / 2 - .3, d / 2 + 2.75, h - .28 + q)] for q in (0, .1)], 'bark'); hull(g, [[(-w / 2 - .28, d / 2 + .1, h + .22 + q), (w / 2 + .28, d / 2 + .1, h + .22 + q), (w / 2 + .28, d / 2 + 2.72, h - .18 + q), (-w / 2 - .28, d / 2 + 2.72, h - .18 + q)] for q in (0, .16)], 'snow')
    else: counter = (0, w * .62)
    x, cw = counter; block(g, 'glow', x, f, 1.62, cw, .05, .95); block(g, 'snow', x, f + .16, 1.10, cw + .3, .42, .08); block(g, 'accent', x, f, .60, cw + .1, .06, .9)
    n = 6
    for i in range(n): u = x - (cw + .3) / 2 + (cw + .3) * (i + .5) / n; hull(g, [[(u + s * (cw + .3) / n / 2, f + a, z) for s in (-1, 1)] + [(u + s * (cw + .3) / n / 2, f + a, z + .04) for s in (1, -1)] for a, z in ((0, 2.42), (.62, 2.12))], 'red' if i % 2 else 'snow')
    return g
def kiosk(): return hut(3.0, 2.4, 2.5, .8, 'kiosk')
def cafe(): return hut(7.4, 4.8, 2.8, 1.6, 'cafe')
def table():
    g = Geo(); block(g, 'wood', 0, 0, .74, .85, 1.9, .06); block(g, 'snow', .05, .1, .79, .6, 1.5, .05); pair(lambda m: (block(g, 'wood', m * .72, 0, .44, .28, 1.9, .06), rod(g, 'bark', (m * .30, -.7, .72), (m * .62, -.7, 0), .04, seg=4), rod(g, 'bark', (m * .30, .7, .72), (m * .62, .7, 0), .04, seg=4)))
    for y in (-.7, .7): block(g, 'bark', 0, y, .40, 1.5, .07, .07)
    return g
def campfire():
    g = Geo()
    for i in range(9): t = 2 * math.pi * i / 9; block(g, 'concrete', .55 * math.cos(t), .55 * math.sin(t), .08, .24, .24, .22)
    for i in range(4): t = math.pi * i / 4 + .2; rod(g, 'bark', (.38 * math.cos(t), .38 * math.sin(t), .10), (-.12 * math.cos(t), -.12 * math.sin(t), .42), .06, seg=5)
    lathe(g, [(.24, .14), (.20, .40), (0, .95)], 'fire', seg=6); lathe(g, [(.13, .30), (.12, .5), (0, .78)], 'glow', seg=5, turn=.5)
    for t in (.9, 2.6, 4.4): c, s = math.cos(t), math.sin(t); rod(g, 'wood', (1.5 * c - .7 * s, 1.5 * s + .7 * c, .2), (1.5 * c + .7 * s, 1.5 * s - .7 * c, .2), .2, seg=7)
    return g
def groomer():
    """A piste basher: two wide tracks, a cab of glass, the blade in front, the tiller behind."""
    g = Geo()
    def track(m):
        pts = [(1.5, .85), (1.9, .55), (1.5, .08), (-1.6, .08), (-2.0, .55), (-1.6, .85)]
        hull(g, [[(m * x, y, z) for y, z in pts] for x in (.55, 1.75)], 'dark')
        for i in range(8): block(g, 'steel', m * 1.15, -1.45 + i * .42, .87, 1.2, .07, .06)
        for y in (-1.2, -.4, .4, 1.2): rod(g, 'yellow', (m * 1.74, y, .42), (m * 1.80, y, .42), .26, seg=9)
    pair(track); block(g, 'accent', 0, -.1, .95, 1.9, 3.5, .5); block(g, 'accent', 0, -1.35, 1.45, 1.8, 1.2, .6); block(g, 'dark', 0, -1.97, 1.45, 1.5, .05, .4)
    hull(g, [[(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)] for z, w, y0, y1 in ((1.2, .95, -.70, 1.35), (1.55, .98, -.70, 1.50), (2.45, .82, -.62, .95))], 'glass', ('accent', 'accent'))
    hull(g, [[(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)] for z, w, y0, y1 in ((2.45, .92, -.72, 1.08), (2.60, .86, -.64, .98))], 'accent'); hull(g, [[(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)] for z, w, y0, y1 in ((2.60, .84, -.62, .96), (2.70, .7, -.5, .8))], 'snow')
    pair(lambda m: (rod(g, 'accent', (m * .95, 1.42, 1.5), (m * .83, .93, 2.45), .05, seg=4), block(g, 'yellow', m * .6, 1.0, 2.68, .3, .1, .14), pipe(g, 'dark', [(m * .55, 1.6, .7), (m * .55, 2.35, .55)], .08, 6)))
    hull(g, [[(x, 2.5 + b + y, z) for y, z in ((0, .06), (.14, .02), (.02, .5), (.10, 1.0), (-.02, 1.0), (-.10, .5))] for x, b in ((-2.3, .45), (-1.5, 0), (1.5, 0), (2.3, .45))], 'yellow')
    block(g, 'yellow', 0, -2.75, .42, 3.9, .5, .4); block(g, 'dark', 0, -3.15, .16, 3.9, .5, .12); pipe(g, 'dark', [(0, -1.8, .7), (0, -2.6, .6)], .1, 6); return g
def board():
    """The map board at the foot: 3 m wide, its face to +y."""
    g = Geo(); pair(lambda m: rod(g, 'bark', (m * 1.45, 0, -.3), (m * 1.45, 0, 2.7), .08, seg=7)); block(g, 'accent', 0, 0, 1.75, 2.8, .08, 1.7); block(g, 'snow', 0, .045, 1.68, 2.66, .01, 1.42)
    hull(g, [[(-1.8, y, z), (1.8, y, z), (1.8, y, z + .08), (-1.8, y, z + .08)] for y, z in ((-.35, 2.62), (.45, 2.80))], 'bark'); hull(g, [[(-1.8, y, z), (1.8, y, z), (1.8, y, z + .12), (-1.8, y, z + .12)] for y, z in ((-.35, 2.70), (.45, 2.88))], 'snow'); return g
def marker():
    """The sign at the start of a piste: a round plate in the colour of the difficulty over a board for the name; faces +y."""
    g = Geo(); pair(lambda m: rod(g, 'steel', (m * .8, 0, -.3), (m * .8, 0, 1.75), .04, seg=6)); block(g, 'snow', 0, 0, 1.45, 1.9, .05, .72); rod(g, 'snow', (0, -.03, 2.15), (0, .03, 2.15), .42, seg=18); rod(g, 'accent', (0, -.035, 2.15), (0, .04, 2.15), .36, seg=18); return g
def fence():
    """3 m of a rough wooden fence along y."""
    g = Geo()
    for y in (-1.5, 0): rod(g, 'bark', (0, y, -.3), (.02, y, 1.15), .07, .06, seg=6)
    rod(g, 'wood', (.08, -1.65, .52), (.08, 1.6, .60), .055, seg=5); rod(g, 'wood', (.08, -1.6, .98), (.08, 1.65, .90), .055, seg=5); block(g, 'snow', .08, 0, 1.0, .08, 2.9, .05); return g
def rack():
    """Skis left standing against a rail."""
    g = Geo(); pipe(g, 'bark', [(-1.2, 0, 0), (-1.2, 0, .95), (1.2, 0, .95), (1.2, 0, 0)], .05, 6)
    for i, c in enumerate(('red', 'blue', 'yellow', 'accent', 'orange', 'snow')): x = -.95 + i * .38; pair(lambda m: slab(g, [[(x + m * .05 - .04, y, z), (x + m * .05 + .04, y, z), (x + m * .05 + .04, y + .03, z), (x + m * .05 - .04, y + .03, z)] for y, z in ((.36, 0), (.02, 1.45), (.03, 1.75))], c))
    return g

MADE = {'chair': chair, 'tbar': tbar, 'plate': plate, 'tgear': tgear, 'pgear': pgear, 'chead': lambda: head('c'), 'dhead': lambda: head('d'), 'cmast': lambda: mast('c'), 'dmast': lambda: mast('d'), 'cfoot': lambda: foot('c'), 'dfoot': lambda: foot('d'),
        'cwheel': lambda: bullwheel('c'), 'dwheel': lambda: bullwheel('d'), 'cdrive': lambda: station('c', True), 'ddrive': lambda: station('d', True), 'cend': lambda: station('c', False), 'dend': lambda: station('d', False),
        'cabin': cabin, 'queue': queue, 'turnstile': turnstile, 'portal': portal, 'rail': rail, 'cleat': cleat, 'ride': ride, 'stand': stand, 'sit': sit, 'ttow': lambda: tow(True), 'ptow': lambda: tow(False), 'person': person,
        'edge': edge, 'net': net, 'gate': gate, 'cannon': cannon, 'flood': flood, 'spruce': spruce, 'snowman': snowman, 'funbox': funbox, 'arch': arch, 'kiosk': kiosk, 'cafe': cafe, 'table': table, 'campfire': campfire, 'groomer': groomer, 'board': board, 'marker': marker, 'fence': fence, 'rack': rack}
LOOKS['top2'] = 0xf2f0e8              # the helmet
# What the pictures show together: (piece, place, stretch)
SCENES = {'chairlift': [('chair', (0, 0, 3.3)), ('sit', (0, 0, .55)), ('cwheel', (2.2, -2.4, 3.3)), ('cdrive', (2.2, -2.4, 3.3)), ('cmast', (2.2, -2.4, 0), 2.8), ('cabin', (-3.4, -.5, 0)), ('queue', (-1.3, -5, 0)), ('queue', (1.3, -5, 0)), ('turnstile', (0, -3.9, 0))],
          'pylon': [('chead', (0, 0, 5)), ('cmast', (0, 0, 0), 4.6), ('cfoot', (0, 0, 0)), ('dhead', (5, 0, 4)), ('dmast', (5, 0, 0), 3.7), ('dfoot', (5, 0, 0)), ('chair', (-2.2, 1.2, 5)), ('tbar', (3.7, 1, 4)), ('plate', (6.3, 1, 4))],
          'tows': [('ttow', (-1.5, 0, 0)), ('tgear', (-1.5, 0, 0)), ('ptow', (0, 0, 0)), ('pgear', (0, 0, 0)), ('ride', (1.5, 0, 0)), ('stand', (3, 0, 0)), ('person', (-3, 0, 0))],
          'dressing': [('cannon', (-5, 0, 0)), ('gate', (-3, 0, 0)), ('net', (-2, 0, 0)), ('edge', (-1, 0, 0)), ('snowman', (0, 0, 0)), ('arch', (2, 0, 0)), ('spruce', (5, -1, 0)), ('marker', (4.4, 2, 0)), ('fence', (-6.6, 0, 0)), ('rack', (0, 2.2, 0))],
          'huts': [('cafe', (-4, 0, 0)), ('kiosk', (3, 0, 0)), ('table', (3, 4, 0)), ('campfire', (0, 5, 0)), ('board', (6.5, 1, 0))], 'groomer': [('groomer', (0, 0, 0)), ('funbox', (4.5, 0, 0)), ('portal', (-4, 0, 0)), ('rail', (-4, 1, 0)), ('cleat', (-4, 1.5, .2)), ('ddrive', (-6.5, 0, 3)), ('dend', (-6.5, 4, 3)), ('dwheel', (-6.5, 4, 3))]}
VIEWS = {'front34': ((6.5, 9.5, 4.2), (0, 0, 1.6), 38), 'side': ((12, 0, 2.2), (0, 0, 1.6), 38), 'front': ((0, 12, 2.2), (0, 0, 1.6), 38), 'rear34': ((-7.5, -9.5, 4.5), (0, 0, 1.6), 38)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); groups = {k + '_': f() for k, f in MADE.items()}; made = lib.objects_by_material(groups); lib.export(made, os.path.abspath(o['out']))
    print('B1888 STATS', json.dumps({**{k[:-1]: tri_count(g) for k, g in groups.items()}, 'all': sum(tri_count(g) for g in groups.values()), 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup(o['size'])
    for name, list_ in SCENES.items():
        if o.get('only') and name not in o['only'].split(','): continue
        for ob in bpy.data.objects: ob.hide_render = ob.name not in ('ground', 'cam')
        col = []
        for piece, at, *k in list_:
            for ob in made:
                if ob.name.split('_')[0] != piece: continue
                q = ob.copy(); q.location = at; q.scale = (1, 1, k[0] if k else 1); q.hide_render = False; bpy.context.scene.collection.objects.link(q); col.append(q)
        lib.render_views(cam, name, folder)
        for q in col: bpy.data.objects.remove(q, do_unlink=True)

if __name__ == '__main__': main()
