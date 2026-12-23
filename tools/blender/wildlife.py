# B1824: the other animals of the game, made in Blender from code in the flat facets of the dogs and the cat (animals.py): the hare
# and the squirrel of the streets, the pigeon (standing and flying), the five fish of the ponds, the cow, the sheep and the hen.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/wildlife.py -- --out public/models/wildlife.glb
#
# In the file a mesh is <shape>_<piece>_<area>; public/wildlife-model.js gives each area its colour. Pieces, all in metres:
#   hare, squirrel   body sit (the trunk standing; sitting up, with its haunches and hind feet), head, ear (the right one), fore hind (the right
#                    leg round its shoulder or hip), tail
#   pigeon           body (standing), fly (legs tucked, no wings), wing (the right one, stretched to the side round its shoulder)
#   roach perch tench pike carp      body, tail (with the tail stock, round where it bends)
#   cow sheep hen    body, all of it
# and an empty at_<shape>_<joint> for each joint: head headsit ear tail tailsit fore foresit hind wing, a pose's turn in its rotation.
#
# The mammals and birds are measured on their reference sheets in pixels: a View turns a pixel into metres, a section is given by its
# top and bottom point there and its half width. Frame: Blender x to the right, +y forwards, z up, the ground at z = 0; the game has
# -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector, Matrix
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from machines import hull
from animals import ring, ball, side, tilted
from hand import pack

class View:
    """A side view on a sheet, looking left: the pixel of the middle, of the ground, metres a pixel."""
    def __init__(self, middle, ground, m): self.c, self.g, self.m = middle, ground, m
    def __call__(self, px, py): return (self.c - px) * self.m, (self.g - py) * self.m
    def at(self, px, py, x=0): y, z = self(px, py); return (x * self.m, y, z)

def shell(g, rows, mats, caps, ends='ab'):
    """hull() without the ends that are hidden inside something else: ends names those that are kept, a the first, b the last."""
    hull(g, rows, mats, caps); b, a = g.faces.pop(), g.faces.pop(); g.faces += [f for f, n in ((a, 'a'), (b, 'b')) if n in ends]
BODY = ((0, 1), (.66, .70), (1, .02), (.72, -.72), (0, -1))                      # half a section, from the back to the belly
FLAT = ((0, 1), (.70, .84), (1, .05), (.74, -.80), (0, -1))                      # the same for a cow: a flatter back and belly
def section(v, top, low, w, shape=BODY, jog=None):
    """The corners of the section between two points of the side view; jog: how far each corner is moved forwards (pixels)."""
    a, b = v(*top), v(*low); out = []
    for i, (x, t) in enumerate(shape):
        k = (1 + t) / 2; j = jog[i] * v.m if jog else 0; out.append((x * w * v.m, b[0] + (a[0] - b[0]) * k + j, b[1] + (a[1] - b[1]) * k))
    return out + [(-x, y, z) for x, y, z in out[-2:0:-1]]
def loft(g, v, rows, mats, caps=('fur', 'fur'), shape=BODY, ends='ab'):
    n = 2 * len(shape) - 3; pick = (lambda k, i: mats(k, min(i, n - i))) if callable(mats) else mats
    shell(g, [section(v, *r[:3], shape, *r[3:]) for r in rows], pick, caps, ends)
def limb(g, v, joint, rows, mats, caps, flat=.55, ends=''):
    """A leg through level sections: pixel of its middle, height, half depth, half width, how far out."""
    jy, jz = v(*joint); out = []
    for r in rows:
        y, z = v(r[0], r[1]); d, w = r[2] * v.m, r[3] * v.m; o = (r[4] if len(r) > 4 else 0) * v.m
        out.append([(o + x * w, y - jy + t * d, z - jz) for x, t in ((flat, 1), (1, 0), (flat, -1), (-flat, -1), (-1, 0), (-flat, 1))])
    shell(g, out, mats, caps, ends)
def paw(g, v, joint, rows, mat):
    """A foot on the floor along its length: pixel, height of its top, half width, how far out."""
    jy, jz = v(*joint); out = []
    for px, top, w, o in rows:
        y, z = v(px, top); f = -jz; w *= v.m; o *= v.m
        out.append([(o - w, y - jy, f), (o + w, y - jy, f), (o + w * .92, y - jy, f + z * .6), (o + w * .5, y - jy, f + z), (o - w * .5, y - jy, f + z), (o - w * .92, y - jy, f + z * .6)])
    hull(g, out, mat, (mat, mat))
def eye(g, c, r, out=(1, .25, .1), tall=1.0, iris=None):
    """A low dark dome on the side of a head and its glint; the other side too."""
    for m in (1, -1):
        n = Vector((m * out[0], out[1], out[2])).normalized(); c0 = Vector((m * c[0], c[1], c[2])); u = Vector((0, 0, 1)); u = (u - n * u.dot(n)).normalized(); s = n.cross(u)
        def disc(k, h): return [c0 + n * h * r + (s * math.cos(a) + u * math.sin(a) * tall) * r * k for a in (math.pi / 3 * i + math.pi / 6 for i in range(6))]
        if iris: hull(g, [disc(1.45, -.5), disc(1.35, .16)], iris, (iris, iris))
        rows = [disc(1.04, -.4), disc(.66, .42)]; idx = [[g.add(p) for p in q] for q in rows]
        for a, b in zip(idx, idx[1:]):
            for i in range(6): j = (i + 1) % 6; g.face((a[i], a[j], b[j], b[i]), 'ink', away=c0 - n * r)
        g.face(idx[-1], 'ink', out=n)
        q = c0 + n * r * .47 + u * r * .26 * tall + Vector((0, r * .20, 0)); e = r * .26
        g.face([g.add(p) for p in (q + u * e, q + s * e, q - u * e, q - s * e)], 'glint', out=n)
def plate(g, mat, pts, t):
    """A thin plate, both faces and its edge, through a flat outline in any direction."""
    p = [Vector(q) for q in pts]; n = Vector()
    for a, b in zip(p, p[1:] + p[:1]): n += a.cross(b)
    n.normalize(); a = [g.add(q + n * t / 2) for q in p]; b = [g.add(q - n * t / 2) for q in p]
    g.face(a, mat); g.face(b[::-1], mat)
    for i in range(len(p)): j = (i + 1) % len(p); g.face((a[i], b[i], b[j], a[j]), mat)
def spike(g, mat, a, b, r, seg=3, flat=1.0):
    """A cone from a to b without its base."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((1, 0, 0)) if abs(d.x) < .9 else Vector((0, 0, 1))).normalized(); s = d.cross(u); m = (a + b) / 2
    i = [g.add(a + (u * math.cos(k * 2 * math.pi / seg + .5) * flat + s * math.sin(k * 2 * math.pi / seg + .5)) * r) for k in range(seg)]; t = g.add(b)
    for k in range(seg): g.face((i[k], i[(k + 1) % seg], t), mat, away=m)
def leaf(g, v, pts, root, tip, wide, mats, thick):
    """An ear: five corners round, the hollow side forwards; rows (share of the length, share of the width). mats: back, hollow, tip."""
    a, b = Vector(root), Vector(tip); rows = []
    for t, k in pts:
        c = a.lerp(b, t); w = wide * k; d = thick * min(1, k + .15)
        rows.append([c + Vector(q) for q in ((-w, 0, 0), (-w * .62, d * .30, 0), (w * .62, d * .30, 0), (w, 0, 0), (0, -d, 0))])
    n = len(rows) - 2; hull(g, rows, lambda k, i: mats[2] if k == n else mats[1] if i == 1 else mats[0], (mats[0], mats[2]))

# ------------------------------------------------------------------------------------------------- the hare and the squirrel
def turned(g, a, axis='Z'):
    m = Matrix.Rotation(a, 4, axis); g.verts = [m @ p for p in g.verts]; return g
def moved(g, d):
    d = Vector(d); g.verts = [p - d for p in g.verts]; return g
def haunch(g, x, y, z, r, foot):
    """A folded hind leg of one that sits, its long foot flat ahead of it. foot: from, to, half width, height."""
    for m in (1, -1):
        ball(g, 'fur', (m * x, y, z), r, 7, 5); a, b, w, h = foot
        hull(g, [[(m * x * 1.12 + q * w, p, s * h * k) for q, s in ((-1, 0), (1, 0), (.9, .6), (.5, 1), (-.5, 1), (-.9, .6))] for p, k in ((a, .9), (a + (b - a) * .7, 1), (b, .55))], 'sock', ('sock', 'sock'))
def hare():
    v = View(308, 463, .70 / 441); p = {}; at = {}
    coat = lambda k, s: 'bib' if s == 3 or k >= 6 and s == 2 else 'fur'
    g = p['body'] = Geo()
    loft(g, v, [((499, 268), (497, 298), 16), ((468, 219), (466, 325), 46), ((400, 197), (402, 334), 56), ((338, 212), (338, 339), 55), ((284, 227), (284, 350), 53),
                ((232, 214), (238, 347), 50), ((214, 196), (196, 318), 42), ((208, 178), (172, 262), 34)], coat)
    j = (214, 214); at['head'] = (v.at(*j), 0); h = p['head'] = Geo()
    loft(h, v, [((226, 192), (222, 236), 28), ((205, 172), (205, 252), 39), ((176, 168), (176, 262), 41), ((142, 187), (142, 262), 33), ((112, 212), (112, 259), 22), ((97, 223), (98, 249), 13)],
         lambda k, s: 'bib' if s == 3 or k >= 3 and s == 2 else 'fur', ('fur', 'bib'))
    ball(h, 'ink', v.at(95, 229), (.0195, .0160, .0160), 5, 3); eye(h, v.at(154, 205, 35.5), .0150, (1, .36, .12), 1.12); moved(h, at['head'][0])
    # Broader and higher than drawn, or it is the head of a small deer in the game.
    big = Vector((1.26, 1.04, 1.18)); h.verts = [Vector(a * b for a, b in zip(q, big)) for q in h.verts]
    at['ear'] = (tuple((a - b) * c for a, b, c in zip(v.at(192, 172, 15), at['head'][0], big)), 0)
    for m, n in ((1, 'ear'),):
        e = p[n] = Geo(); leaf(e, v, ((-.05, .42), (.10, .60), (.50, 1), (.74, .92), (.90, .55), (1.0, .10)), (0, 0, 0), (m * .012, 0, .226), .0345, ('fur', 'inner', 'tip'), .024)
        turned(e, -m * .55)
    f = (258, 288); at['fore'] = (v.at(*f, 37), 0); g = p['fore'] = Geo()
    limb(g, v, f, [(262, 252, 12, 10, -14), (264, 290, 33, 21, -1), (258, 325, 36, 20), (245, 368, 21, 15), (236, 412, 14, 13), (231, 446, 14, 14)], 'fur', ('fur', 'sock'))
    paw(g, v, f, [(248, 446, 14, 0), (228, 434, 18, 0), (204, 437, 18, 0), (188, 452, 14, 0)], 'sock')
    f = (428, 276); at['hind'] = (v.at(*f, 55), 0); g = p['hind'] = Geo()
    limb(g, v, f, [(412, 236, 10, 10, -24), (424, 268, 64, 28, -4), (416, 306, 80, 31), (394, 342, 52, 24), (413, 374, 31, 15), (438, 410, 26, 13), (434, 448, 18, 14)], 'fur', ('fur', 'sock'))
    paw(g, v, f, [(436, 440, 13, 0), (404, 429, 18, 0), (346, 432, 20, 0), (322, 450, 15, 0)], 'sock')
    at['tail'] = (v.at(494, 285), 0); g = p['tail'] = Geo(); ball(g, 'bib', (0, -.018, .010), (.027, .029, .038), 6, 4)
    # Sitting: the rump down, the back steep, the forelegs straight under the chest.
    g = p['sit'] = Geo(); rows = tilted([(-.205, .060, None, .040, .040, .040), (-.186, .092, None, .078, .072, .070), (-.135, .160, None, .092, .088, .086), (-.066, .240, None, .088, .086, .088),
                                         (.000, .312, None, .076, .076, .080), (.040, .372, None, .060, .062, .062), (.064, .412, 74, .042, .040, .046)])
    hull(g, [ring(*r) for r in rows], lambda k, i: 'bib' if side(i) == 3 or k >= 4 and side(i) == 2 else 'fur', ('fur', 'fur'))
    haunch(g, .076, -.100, .100, (.042, .112, .098), (-.120, .078, .029, .044))
    at['headsit'] = ((0, .066, .446), 0); at['foresit'] = ((at['fore'][0][0], .034, at['fore'][0][2]), 0); at['tailsit'] = ((0, -.212, .070), .5); return p, at
def squirrel():
    v = View(303, 966, .45 / 379); p = {}; at = {}
    g = p['body'] = Geo()
    loft(g, v, [((432, 836), (428, 872), 20), ((402, 806), (402, 892), 45), ((358, 784), (358, 899), 54), ((300, 793), (300, 902), 50), ((255, 798), (256, 900), 48),
                ((228, 796), (224, 884), 42), ((222, 782), (190, 842), 34)], lambda k, s: 'bib' if s == 3 or k >= 4 and s == 2 else 'fur')
    j = (212, 798); at['head'] = (v.at(*j), 0); h = p['head'] = Geo()
    loft(h, v, [((226, 778), (220, 818), 27), ((206, 752), (206, 834), 41), ((172, 747), (174, 840), 44), ((146, 765), (146, 837), 36), ((120, 793), (121, 831), 21), ((108, 803), (109, 824), 12)],
         lambda k, s: 'bib' if s == 3 or k >= 3 and s == 2 else 'fur', ('fur', 'bib'))
    ball(h, 'ink', v.at(107, 808), (.0140, .0120, .0120), 5, 3); eye(h, v.at(158, 787, 38), .0128, (1, .40, .12), 1.08); moved(h, at['head'][0])
    at['ear'] = (tuple(a - b for a, b in zip(v.at(186, 757, 26), at['head'][0])), 0)
    for m, n in ((1, 'ear'),):
        e = p[n] = Geo(); leaf(e, v, ((-.10, .75), (.12, .95), (.36, 1), (.56, .60)), (0, 0, 0), (m * .006, 0, .084), .0185, ('fur', 'inner', 'fur'), .018)
        hull(e, [[(m * .006 * t + x * w, y * w, .084 * t) for x, y in ((1, 0), (0, .8), (-1, 0), (0, -.8))] for t, w in ((.52, .0105), (.80, .0125), (1.02, .003))], 'tip', ('tip', 'tip')); turned(e, -m * .45)
    f = (252, 862); at['fore'] = (v.at(*f, 34), 0); g = p['fore'] = Geo()
    limb(g, v, f, [(254, 828, 14, 9, -10), (256, 862, 32, 21, -1), (250, 894, 27, 19), (241, 925, 15, 13), (237, 952, 13, 13)], 'fur', ('fur', 'sock'))
    paw(g, v, f, [(252, 950, 13, 0), (232, 944, 17, 0), (213, 948, 17, 0), (202, 958, 12, 0)], 'sock')
    f = (384, 858); at['hind'] = (v.at(*f, 50), 0); g = p['hind'] = Geo()
    limb(g, v, f, [(372, 818, 12, 8, -22), (384, 850, 46, 23, -5), (376, 878, 50, 26), (372, 902, 38, 21), (386, 926, 22, 16), (395, 953, 14, 14)], 'fur', ('fur', 'sock'))
    paw(g, v, f, [(405, 950, 13, 0), (382, 943, 18, 0), (345, 947, 18, 0), (330, 958, 13, 0)], 'sock')
    # The plume: up from the rump, wide, and forwards over the back.
    r = (416, 840); at['tail'] = (v.at(*r), 0); g = p['tail'] = Geo(); rows = []
    for a, b, w in (((398, 818), (424, 856), 20), ((396, 776), (470, 826), 34), ((388, 742), (502, 758), 48), ((374, 718), (496, 670), 62), ((350, 710), (450, 612), 68), ((314, 706), (370, 587), 68), ((284, 696), (290, 628), 54), ((272, 684), (276, 660), 24)):
        i, o = v(*a), v(*b); w *= v.m; q = lambda x, t: (x * w, i[0] + (o[0] - i[0]) * t, i[1] + (o[1] - i[1]) * t)
        rows.append([q(0, 1), q(.72, .86), q(1, .42), q(.55, 0), q(-.55, 0), q(-1, .42), q(-.72, .86)])
    hull(g, rows, lambda k, i: 'shade' if i in (2, 3, 4) or k == 0 else 'fur', ('shade', 'fur')); moved(g, at['tail'][0])
    g = p['sit'] = Geo(); rows = tilted([(-.092, .040, None, .030, .030, .030), (-.080, .064, None, .056, .050, .048), (-.056, .110, None, .066, .062, .060), (-.026, .166, None, .060, .058, .058),
                                         (.000, .218, None, .050, .048, .050), (.018, .252, 72, .034, .030, .036)])
    hull(g, [ring(*r) for r in rows], lambda k, i: 'bib' if side(i) == 3 or k >= 1 and side(i) == 2 else 'fur', ('fur', 'fur'))
    haunch(g, .054, -.030, .062, (.030, .066, .060), (-.045, .070, .020, .026))
    at['headsit'] = ((0, .014, .280), 0); at['foresit'] = ((.036, -.012, .196), 1.02); at['tailsit'] = ((0, -.100, .052), .42); return p, at

# --------------------------------------------------------------------------------------------------------------------- birds
def toes(g, v, mat, x, top, foot, r, long, back):
    """A thin leg and its four toes. top, foot: pixels in the side view."""
    a, b = v.at(*top, x), v.at(*foot, x)
    for m in (1, -1):
        s = lambda c, k: [(m * c[0] + q * r * k, c[1] + w * r * k, c[2]) for q, w in ((1, .6), (-1, .6), (0, -1))]; shell(g, [s(a, 1.25), s((b[0], b[1], r * 1.2), 1)], mat, (mat, mat), '')
        for t, l in ((0, long), (.62, long * .88), (-.62, long * .88), (math.pi, back)):
            d = Vector((math.sin(t), math.cos(t), 0)); q = d.cross(Vector((0, 0, 1))); o = Vector((m * b[0], b[1], 0)) - d * r * .6; z = Vector((0, 0, r * 2.0))
            i = [g.add(w) for w in (o + q * r * 1.1, o - q * r * 1.1, o + z, o + d * l)]; c = o + d * l * .3 + z * .3
            for f in ((0, 3, 2), (1, 2, 3)): g.face([i[k] for k in f], mat, away=c)
def pigeon():
    v = View(170, 285, .305 / 212); p = {}; at = {}
    def trunk(g):
        loft(g, v, [((238, 184), (232, 208), 12), ((206, 164), (200, 226), 34), ((176, 148), (172, 236), 48), ((150, 134), (140, 234), 51), ((140, 124), (102, 212), 47), ((139, 136), (80, 186), 41), ((134, 110), (81, 146), 31), ((130, 94), (78, 118), 25)],
             lambda k, s: 'green' if k == 6 or k == 5 and s == 0 else 'violet' if k == 5 or k == 4 and s == 3 else 'fur', ('dark', 'head'))
        loft(g, v, [((130, 97), (78, 119), 24.5), ((129, 84), (71, 106), 26), ((116, 74), (72, 88), 21), ((104, 72), (82, 77), 10)], 'head', ('head', 'head'))
        k = [v.at(79, 92, 0), v.at(79, 104, 9), v.at(80, 113, 0), v.at(79, 104, -9)]; m = [v.at(63, 99, 0), v.at(64, 107, 6), v.at(66, 114, 0), v.at(64, 107, -6)]
        hull(g, [k, m, [v.at(47, 119, 0), v.at(48, 121, 1.5), v.at(49, 123, 0), v.at(48, 121, -1.5)]], lambda k, i: 'cere' if k == 0 and i in (0, 3) else 'dark', ('dark', 'dark'))
        eye(g, v.at(89, 95, 24), .0092, (1, .35, .1))
        hull(g, [[v.at(x, y + h * t, s * w) for s, t in ((-1, 0), (1, 0), (.8, 1), (-.8, 1))] for x, y, w, h in ((214, 180, 17, 30), (262, 196, 20, 18), (293, 210, 21, 11))], 'dark', ('dark', 'dark'))
    g = p['body'] = Geo(); trunk(g); low, size = .026, 1.09   # its legs are short, and it is as high as the one of balls was
    # A folded wing: strips along it, each with its edge in the body; two of them are the bars.
    cols = [((112, 168), (112, 178), (116, 190), 38), ((136, 136), (134, 172), (138, 206), 55), ((166, 144), (158, 180), (160, 216), 57), ((180, 149), (172, 184), (174, 219), 56), ((192, 154), (186, 188), (190, 221), 53),
            ((206, 162), (201, 193), (206, 223), 49), ((224, 175), (220, 200), (226, 223), 41), ((247, 200), (246, 209), (246, 218), 26)]
    for m in (1, -1):
        idx = [[g.add(v.at(*a, m * w * .50)), g.add(v.at(*b, m * w)), g.add(v.at(*c, m * w * .70))] for a, b, c, w in cols]; mid = v.at(170, 190)
        for k, (a, b) in enumerate(zip(idx, idx[1:])):
            for i in (0, 1): g.face((a[i], a[i + 1], b[i + 1], b[i]), 'dark' if k in (2, 4) else 'wing', away=mid)
    g.verts = [Vector((x, y, z - low)) for x, y, z in g.verts]; toes(g, v, 'foot', 25, (152, 238), (146, 285), .0056, .046, .026)
    # Flying: the same bird leaning forwards, its feet away; it turns round its middle, so it flies where it stood.
    g = p['fly'] = Geo(); trunk(g); c = Vector(v.at(165, 188)); m = Matrix.Translation(c) @ Matrix.Rotation(-.42, 4, 'X') @ Matrix.Translation(-c); g.verts = [m @ q for q in g.verts]
    at['wing'] = (tuple(m @ Vector(v.at(140, 158, 30))), 0); g = p['wing'] = Geo(); rows = []
    for x, f, b, z in ((-.01, .050, -.085, 0), (.085, .066, -.088, .006), (.112, .064, -.088, .006), (.132, .061, -.086, .005), (.152, .058, -.083, .004), (.172, .054, -.079, .003), (.235, .026, -.062, 0), (.300, -.030, -.052, 0)):
        rows.append([(x, f, z), (x, (f + b) / 2 + .012, z + .010), (x, b, z), (x, (f + b) / 2 + .012, z - .004)])
    hull(g, rows, lambda k, i: 'dark' if k in (2, 4) else 'wing', ('wing', 'wing'))
    for q in p.values(): q.verts = [w * size for w in q.verts]
    at['wing'] = (tuple(w * size for w in at['wing'][0]), 0); return p, at
def hen():
    v = View(176, 1160, .68 / 245); g = Geo(); m_ = v.m
    loft(g, v, [((252, 1030), (246, 1062), 16), ((210, 1002), (206, 1096), 44), ((160, 992), (154, 1106), 53), ((128, 982), (98, 1080), 45), ((123, 962), (79, 1030), 31), ((122, 936), (75, 966), 24), ((106, 921), (82, 928), 13)], 'fur')
    # The tail: a broad leaf of feathers, thick in its middle.
    for pts, t, mat in ((((206, 1026), (219, 966), (253, 948), (282, 966), (283, 1012), (240, 1066)), 26, 'dark'),):
        a = [v.at(*q) for q in pts]; c = Vector(v.at(238, 1012)); i = [g.add(q) for q in a]
        for m in (1, -1):
            k = [g.add(c + (Vector(q) - c) * .52 + Vector((m * t * m_ * .5, 0, 0))) for q in a]
            for n in range(len(a)): j = (n + 1) % len(a); g.face((i[n], i[j], k[j], k[n]), mat, out=(m, 0, 0))
            g.face(k, mat, out=(m, 0, 0))
    # A wing: a thick upper part over a longer lower one.
    for m in (1, -1):
        for pts, w, mat in ((((117, 1024), (150, 1006), (236, 1034), (228, 1062), (176, 1078), (134, 1064)), (40, 56), 'dark'), (((114, 1022), (148, 1002), (200, 1006), (232, 1036), (186, 1047), (128, 1048)), (43, 61), 'wing')):
            c = Vector(v.at(sum(q[0] for q in pts) / len(pts), sum(q[1] for q in pts) / len(pts), m * w[1])); i = [g.add(v.at(*q, m * w[0])) for q in pts]; t = g.add(c)
            inner = v.at(170, 1040)
            for n in range(len(i)): g.face((i[n], i[(n + 1) % len(i)], t), mat, out=(m, 0, 0))
    plate(g, 'comb', [v.at(*q) for q in ((67, 944), (66, 926), (75, 930), (81, 916), (88, 925), (97, 914), (103, 924), (113, 922), (110, 940))], 6 * m_)
    for m in (1, -1): plate(g, 'comb', [(x + m * 7 * m_, y, z) for x, y, z in (v.at(*q) for q in ((72, 964), (86, 964), (87, 984), (78, 991)))], 5 * m_)
    shell(g, [[v.at(80, 948, 0), v.at(80, 960, 10), v.at(80, 971, 0), v.at(80, 960, -10)], [v.at(66, 954, 0), v.at(66, 962, 6), v.at(68, 969, 0), v.at(66, 962, -6)], [v.at(51, 967, 0), v.at(51, 968, 1), v.at(52, 970, 0), v.at(51, 968, -1)]], 'beak', ('beak', 'beak'), '')
    eye(g, v.at(90, 951, 23.2), .0150, (1, .30, .05)); toes(g, v, 'beak', 28, (156, 1090), (150, 1160), .0100, .075, .042)
    # The ring on each leg has the colour of its owner's plot, as the ear tags have.
    for m in (1, -1):
        c = v.at(152, 1132, 28); q = lambda z, r: [(m * c[0] + a * r, c[1] + b * r, c[2] + z) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; shell(g, [q(-.012, .015), q(.014, .015)], 'tag', ('tag', 'tag'), 'b')
    return {'body': g}, {}

# --------------------------------------------------------------------------------------------------------------- cow and sheep
def tagged(g, c, s):
    x, y, z = c; plate(g, 'tag', [(x + a * s, y, z + b * s) for a, b in ((-.5, -.62), (.5, -.62), (.5, .25), (.22, .55), (-.22, .55), (-.5, .25))], s * .14)
def droop(g, v, root, tip, m, mat):
    """An ear that hangs to the side."""
    r, t = Vector(v.at(*root)), Vector(v.at(*tip)); rows = []; s = v.m
    for k, h, d in ((0, 5, 5), (.45, 12, 7), (1, 4, 2)): c = r.lerp(t, k); rows.append([c + Vector((0, 0, h * s)), c + Vector((0, d * s * .6, 0)), c - Vector((0, 0, h * s)), c - Vector((0, d * s, 0))])
    shell(g, rows, mat, (mat, mat), 'b')
def hoofed(g, v, joint, rows, x, hoof, mat='leg'):
    """Two legs of a hoofed animal down to the hoof (its top, half depth, half width, pixel), which has a toe forwards."""
    top, d, w, px = hoof
    for m in (1, -1):
        l = Geo(); limb(l, v, joint, rows + [(px, top, d * .86, w * .86)], mat, (mat, 'hoof')); limb(l, v, joint, [(px, top, d, w), (px - 3, v.g, d * 1.14, w * 1.14)], 'hoof', ('hoof', 'hoof'), .75, 'ab')
        jy, jz = v(*joint); l.verts = [q + Vector((m * x * v.m, jy, jz)) for q in l.verts]; g.extend(l)
def cow():
    v = View(272, 348, 1.65 / 300); g = Geo(); s = v.m
    def coat(k, i):
        if i == 3: return 'white'
        return 'black' if k in (2, 3) or k == 5 and i < 2 or k >= 6 else 'white'
    # The edges of the patches run along the sections, so those are not straight.
    loft(g, v, [((464, 112), (462, 190), 24), ((450, 97), (444, 226), 50), ((404, 95), (412, 238), 62, (24, -16, 6, -6, 0)), ((350, 99), (352, 250), 68), ((298, 103), (302, 252), 68, (4, -6, 12, -18, 0)), ((248, 103), (250, 246), 64, (-22, -30, 14, 34, 0)),
                ((206, 99), (200, 222), 46, (0, 0, 6, 10, 0)), ((176, 86), (150, 166), 24)], coat, ('white', 'black'), FLAT, 'a')
    # The head, with the white blaze along its top.
    loft(g, v, [((190, 80), (180, 136), 21), ((168, 66), (166, 142), 29), ((148, 66), (146, 146), 30), ((122, 92), (122, 153), 24), ((110, 112), (112, 156), 20)], lambda k, i: 'white' if i == 0 and k > 0 else 'black', ('black', 'pink'), ends='a')
    loft(g, v, [((117, 119), (118, 157), 21.5), ((98, 124), (102, 159), 23), ((82, 130), (86, 155), 20)], 'pink', ('pink', 'pink'), FLAT, 'b')
    for m in (1, -1):
        f = lambda a, b: (m * (9 + a) * s, v(81.0 + b * .16, 0)[0], v(0, 141 + b)[1]); g.face([g.add(f(*q)) for q in ((-2.4, -6), (2.6, -6), (2.2, 4), (-2, 4))], 'nostril', out=(0, 1, 0))
        a, b, c = (Vector(v.at(*q)) for q in ((160, 74, m * 16), (163, 62, m * 32), (156, 47, m * 33))); q = lambda c, r, d: [c + Vector(p) * r for p in ((1, 0, d), (-.5, .9, -d * .5), (-.5, -.9, -d * .5))]
        shell(g, [q(a, .040, -m * .8), q(b, .032, -m * .5), q(c, .007, 0)], 'horn', ('horn', 'horn'), 'b'); droop(g, v, (172, 80, m * 24), (176, 90, m * 74), m, 'black')
    tagged(g, v.at(170, 101, -52), .125); eye(g, v.at(146, 100, 29.5), .046, (1, .30, .10))
    hoofed(g, v, (236, 230), [(236, 178, 20, 12), (236, 226, 23, 17), (234, 266, 13.5, 12), (232, 308, 10.5, 9.5)], 31, (331, 15, 12.5, 231))
    hoofed(g, v, (440, 220), [(434, 150, 22, 9), (434, 208, 27, 17), (443, 274, 13.5, 11.5), (441, 308, 10.5, 9.5)], 32, (331, 15, 12.5, 439))
    loft(g, v, [((428, 224), (424, 246), 12), ((400, 222), (400, 264), 23), ((356, 230), (358, 248), 12)], 'pink', ('pink', 'pink'), ends='')
    for x in (1, -1):
        for px in (376, 402): spike(g, 'pink', v.at(px, 255, x * 10), v.at(px, 280, x * 11), .034, 3)
    loft(g, v, [((452, 100), (456, 112), 6), ((476, 122), (468, 128), 6), ((484, 208), (475, 210), 5), ((495, 236), (472, 238), 9), ((488, 266), (478, 267), 5)], 'black', ('black', 'black'), ((0, 1), (1, 0), (0, -1)), 'b')
    return {'body': g}, {}
def sheep():
    v = View(286, 707, 1.06 / 255); g = Geo(); s = v.m
    # The fleece: every other section turned by half a corner and each corner a little in or out, so the facets do not line up.
    rows = []
    for k, (px, top, low, w, lean) in enumerate(((441, 535, 588, 26, 0), (424, 502, 614, 54, 0), (374, 483, 633, 72, 0), (312, 489, 639, 77, 0), (250, 487, 634, 73, 0), (204, 492, 612, 60, 14), (178, 526, 590, 36, 14))):
        q = []
        for i in range(8):
            a = 2 * math.pi * (i + (k % 2) * .5) / 8; j = 1 + .045 * math.sin(k * 7.3 + i * 4.1 + 1); c, h = (top + low) / 2, (low - top) / 2; e = .82
            x, z = math.sin(a), math.cos(a); x, z = (math.copysign(abs(t) ** e, t) for t in (x, z)); y, zz = v(px + z * lean + 3 * math.sin(i * 2.7 + k * 3.1) * (0 < k < 6), c - z * h * j); q.append((x * w * j * s, y, zz))
        rows.append(q)
    hull(g, rows, 'wool', ('wool', 'wool'))
    loft(g, v, [((262, 494), (222, 600), 44), ((240, 470), (190, 556), 40), ((212, 456), (178, 534), 36), ((186, 452), (170, 500), 32), ((160, 456), (152, 474), 22)], 'wool', ('wool', 'wool'))
    loft(g, v, [((190, 470), (186, 534), 25), ((160, 466), (166, 537), 28), ((140, 474), (140, 538), 25), ((118, 500), (118, 537), 17), ((109, 512), (112, 532), 12)], 'face', ('face', 'face'))
    for m in (1, -1):
        droop(g, v, (176, 484, m * 24), (184, 492, m * 74), m, 'face')
    tagged(g, v.at(176, 504, -50), .072); eye(g, v.at(155, 491, 27.5), .030, (1, .35, .10))
    hoofed(g, v, (230, 640), [(230, 596, 21, 14), (230, 652, 17, 13), (230, 680, 12, 10)], 32, (691, 14, 11.5, 229), 'face')
    hoofed(g, v, (388, 640), [(386, 596, 24, 14), (388, 640, 21, 14), (396, 662, 14, 12), (392, 680, 12, 10)], 32, (691, 14, 11.5, 389), 'face')
    return {'body': g}, {}

# ---------------------------------------------------------------------------------------------------------------------- fish
# In the measures of the sheet's notes, .450 long: sections (z from the nose, height, half width, half height), the outlines of the fins
# as (z, height), the paired ones as (x, height, z). long: how much bigger they are in the game. back: the lower edge of the back's colour.
FISH = {
    'roach': dict(long=1.147, rows=[(-.225, .098, .006, .009), (-.195, .102, .021, .029), (-.129, .102, .036, .050), (-.045, .103, .042, .067), (.044, .101, .037, .056), (.122, .099, .021, .028), (.158, .100, .012, .016)], eye=(.115, -.183, .0088),
                  dorsal=[(-.045, .160), (.026, .213), (.039, .150)], anal=[(.046, .050), (.098, .023), (.116, .074)], caudal=[(.150, .114), (.225, .161), (.194, .101), (.225, .043), (.150, .086)],
                  pectoral=[(.034, .086, -.127), (.063, .063, -.068), (.047, .063, -.057), (.034, .078, -.109)], pelvic=[(.020, .048, -.031), (.039, .014, .010), (.023, .022, .024), (.014, .041, -.012)]),
    'perch': dict(long=1.147, rows=[(-.225, .096, .010, .012), (-.184, .103, .032, .040), (-.130, .110, .045, .068), (-.052, .110, .050, .082), (.026, .104, .041, .067), (.111, .101, .024, .035), (.162, .099, .014, .018)], eye=(.122, -.181, .0092),
                  dorsal=[(-.122, .168), (-.100, .235), (-.083, .219), (-.063, .248), (-.049, .223), (-.029, .242), (-.019, .216), (.002, .230), (.012, .165)], second=[(.016, .163), (.051, .204), (.092, .190), (.108, .130)],
                  anal=[(.060, .054), (.102, .019), (.118, .073)], caudal=[(.150, .115), (.225, .157), (.203, .099), (.225, .041), (.150, .083)],
                  pectoral=[(.043, .100, -.122), (.071, .079, -.068), (.057, .062, -.055), (.042, .084, -.107)], pelvic=[(.024, .048, -.093), (.043, .006, -.051), (.026, .010, -.034), (.016, .039, -.074)], bars=(-.102, -.034, .032, .089)),
    'tench': dict(long=1.147, rows=[(-.225, .093, .009, .010), (-.191, .101, .030, .038), (-.132, .104, .046, .061), (-.050, .104, .054, .073), (.042, .102, .048, .066), (.126, .099, .028, .037), (.162, .100, .021, .026)], eye=(.115, -.185, .0084),
                  dorsal=[(-.030, .166), (.005, .209), (.038, .210), (.053, .194), (.063, .150)], anal=[(.065, .050), (.095, .023), (.113, .029), (.123, .066)], caudal=[(.150, .123), (.198, .154), (.219, .147), (.225, .123), (.223, .079), (.215, .058), (.195, .052), (.150, .077)],
                  pectoral=[(.046, .094, -.126), (.073, .075, -.077), (.068, .063, -.056), (.053, .059, -.054), (.043, .078, -.107)], pelvic=[(.025, .048, -.025), (.046, .017, .008), (.038, .011, .029), (.026, .016, .036), (.017, .037, -.003)]),
    'pike': dict(long=1.264, rows=[(-.225, .094, .014, .006), (-.180, .096, .021, .012), (-.132, .100, .027, .024), (-.092, .101, .031, .032), (.030, .100, .029, .031), (.112, .100, .024, .025), (.160, .100, .015, .014)], eye=(.110, -.147, .0074), gill=3,
                 dorsal=[(.056, .124), (.074, .145), (.115, .161), (.130, .146), (.136, .112)], anal=[(.076, .078), (.122, .049), (.138, .063), (.133, .086)], caudal=[(.150, .112), (.197, .140), (.225, .143), (.216, .119), (.203, .100), (.221, .077), (.225, .056), (.193, .061), (.150, .088)],
                 pectoral=[(.028, .093, -.105), (.051, .069, -.070), (.045, .066, -.055), (.027, .082, -.087)], pelvic=[(.016, .074, -.009), (.029, .048, .019), (.019, .046, .027), (.011, .072, .021)], spots=(-.071, -.022, .022, .061, .104)),
    'carp': dict(long=1.147, rows=[(-.225, .083, .012, .012), (-.194, .097, .031, .033), (-.128, .108, .046, .060), (-.069, .112, .053, .078), (-.002, .111, .054, .080), (.067, .104, .041, .059), (.132, .099, .023, .025)], eye=(.111, -.178, .0088),
                 dorsal=[(-.063, .180), (-.029, .217), (.004, .207), (.098, .166), (.110, .148), (.102, .128)], anal=[(.043, .044), (.090, .010), (.102, .046), (.092, .066)], caudal=[(.122, .122), (.185, .161), (.225, .164), (.211, .131), (.181, .099), (.211, .071), (.219, .030), (.181, .037), (.122, .076)],
                 pectoral=[(.042, .075, -.123), (.073, .047, -.080), (.068, .030, -.063), (.052, .027, -.073), (.039, .063, -.111)], pelvic=[(.025, .042, -.035), (.040, .012, -.008), (.028, .003, .012), (.016, .035, .006)], lip='lip',
                 barbels=[((.013, .083, -.218), (.024, .050, -.213)), ((.019, .081, -.205), (.030, .045, -.195))]),
}
SCALE = ((0, 1), (.60, .74), (1, .12), (.74, -.60), (0, -1))
def fish(name):
    n = FISH[name]; f = n['long']; put = lambda x, y, z: (x * f, -z * f, (y - .1) * f); rows = n['rows']; gill = n.get('gill', 2); g = Geo(); t = Geo()
    cut = lambda r, k=1.0, dz=0: [put(x * r[2] * k, r[1] + q * r[3] * k, r[0] + dz) for x, q in SCALE]
    whole = lambda h: h + [(-x, y, z) for x, y, z in h[-2:0:-1]]
    mats = lambda k, i: 'belly' if side(i) == 3 else 'back' if side(i) == 0 or side(i) == 1 and name == 'pike' else 'flank'
    lips = n.get('lip', 'flank')
    # The head ends in the gill plate, a little wider than the trunk behind it; the trunk ends where the tail bends.
    head = [cut(r) for r in rows[:gill]] + [cut(rows[gill], 1.09, .004), cut(rows[gill], .90, .012)]; bend = len(rows) - 2
    hull(g, [whole(h) for h in head], lambda k, i: lips if k == 0 and side(i) == 3 else mats(k, i), (lips, 'flank'))
    hull(g, [whole(cut(r)) for r in rows[gill:bend + 1]], mats, ('flank', 'back'))
    a = rows[bend]; hull(t, [whole(cut(a, .90, -.016)), whole(cut(a, .97, .002)), whole(cut(rows[-1]))], mats, ('back', 'back'))
    def on(z, c, lift=.0022):
        """A point of the trunk's side at z, c corners down from the back, a hair off it."""
        k = max(gill, min(bend - 1, max(i for i, r in enumerate(rows) if r[0] <= z or i == gill))); p, q = rows[k], rows[k + 1]; u = (z - p[0]) / (q[0] - p[0]); r = [i + (j - i) * u for i, j in zip(p, q)]
        i = min(int(c), 3); e = c - i; x, h = (SCALE[i][m] + (SCALE[i + 1][m] - SCALE[i][m]) * e for m in (0, 1)); y = r[1] + h * r[3]; x *= r[2]; l = math.hypot(x / r[2], (h or .001)) or 1
        return Vector(put(x + lift * x / r[2] / l, y + lift * h / l, z))
    thin = .0045
    flat = lambda k: [put(0, y, z) for z, y in n[k]]
    plate(g, 'dorsal' if name == 'perch' else 'fin', flat('dorsal'), thin * f); plate(g, 'fin', flat('anal'), thin * f)
    if 'second' in n: plate(g, 'flank', flat('second'), thin * f)
    plate(t, 'fin', flat('caudal'), thin * f)
    for m in (1, -1):
        # The front pair stands on edge, leaning out, so that its face shows from the side.
        q = [Vector(put(*c)) for c in n['pectoral']]; a = (max(q, key=lambda c: (c - q[0]).length) - q[0]).normalized(); e = max((c - q[0] - a * a.dot(c - q[0]) for c in q), key=lambda c: c.length).normalized(); u = Vector((0, 0, 1)) - a * a.z; w = (u.normalized() * .85 + a.cross(u).normalized() * .53).normalized(); q = [q[0] + a * a.dot(c - q[0]) - w * e.dot(c - q[0]) for c in q]
        plate(g, 'fin', [(m * c.x, c.y, c.z) for c in q], thin * f); plate(g, 'fin', [put(m * x, y, z) for x, y, z in n['pelvic']], thin * f)
        for z in n.get('bars', ()):
            cols = [(0, .0125), (1, .0110), (2, .0085), (2.72, .0040)]; q = [(on(z - w, c), on(z + w, c)) for c, w in cols]
            for (a, b), (c, d) in zip(q, q[1:]): g.face([g.add((m * p.x, p.y, p.z)) for p in (a, b, d, c)], 'bar', out=(m, 0, .4))
        for k, z in enumerate(n.get('spots', ())):
            c, e = (1.72, .24) if k % 2 == 0 else (2.42, .20); g.face([g.add((m * p.x, p.y, p.z)) for p in (on(z - .008, c), on(z - .003, c - e), on(z + .004, c - e), on(z + .008, c), on(z + .003, c + e), on(z - .004, c + e))], 'spot', out=(m, 0, .1))
        for a, b in n.get('barbels', ()): spike(g, 'lip', put(m * a[0], *a[1:]), put(m * b[0], *b[1:]), .0036 * f)
    y, z, r = n['eye']; k = max(i for i, q in enumerate(rows) if q[0] <= z); p, q = rows[k], rows[k + 1]; u = (z - p[0]) / (q[0] - p[0]); w, h, c = (p[i] + (q[i] - p[i]) * u for i in (2, 3, 1))
    d = (y - c) / h; x = w * (1 - .40 * max(0, (d - .12) / .62)); eye(g, put(x, y, z), r * f * 1.22, (1, .20, .28), 1.0, 'iris' if name == 'pike' else None)
    at = {'tail': (put(0, a_[1], a_[0]) if (a_ := rows[bend]) else None, 0)}; moved(t, at['tail'][0]); return {'body': g, 'tail': t}, at

def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    made = {'hare': hare(), 'squirrel': squirrel(), 'pigeon': pigeon(), 'cow': cow(), 'sheep': sheep(), 'hen': hen(), **{k: fish(k) for k in FISH}}
    # The colours are the game's: no material in the file.
    objs = lib.objects_by_material({f'{k}_{piece}_': g for k, (p, _) in made.items() for piece, g in p.items()})
    for ob in objs: ob.data.materials.clear()
    for k, (_, at) in made.items():
        for joint, (v, turn) in at.items():
            e = bpy.data.objects.new(f'at_{k}_{joint}', None); e.location = v; e.rotation_euler = (turn, 0, 0); bpy.context.scene.collection.objects.link(e); objs.append(e)
    lib.export(objs, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']))
    print('B1824 STATS', json.dumps({**{k: {q: tri_count(g) for q, g in p.items()} for k, (p, _) in made.items()}, 'bytes': os.path.getsize(o['out'])}))

if __name__ == '__main__': main()
