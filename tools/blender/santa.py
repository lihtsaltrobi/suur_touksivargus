# B1937: Santa's sleigh, his reindeer and Santa himself, made in Blender from code: a plain classic Santa, nobody's brand or logo.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/santa.py -- \
#       --out public/models/santa.glb [--renders DIR] [--views side,front34]
#
# In the file a mesh is <piece>_<colour>; public/santa-art.js colours the pieces and moves them. Each lies about its own joint,
# an empty at_<piece> says where that joint stands on the deer, on Santa or in the sleigh:
#   sleigh           the middle of its floor plan on the ground; small wheels hide under its runners
#   deer foreu forel hindu hindl     the trunk with its head and harness, and a leg in two (the same on both sides)
#   santa head arm   sitting, about the seat; the head about the neck, an arm (hanging, its elbow a little bent) about the shoulder
# The colours glow and bulb shine after dark (a mesh of their own in the game).
# Frame: Blender x to the right, +y forwards, z up, metres; the game has -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from lorry import pair, rod
from machines import hull, mirror, pipe
from animals import ring, ball, side, tilted
from hand import pack

LOOKS = dict(red=0xc4202b, deep=0x8f1620, gold=0xe3ae3a, white=0xf7f3ea, wood=0x6d4527, black=0x201d20, skin=0xf2bd95, rosy=0xe58f78, sack=0xa9814f,
             green=0x23683f, blue=0x2f66a8, fur=0x8d5f3e, dark=0x5a3a28, cream=0xe0cdb0, antler=0xcbb088, hoof=0x2b2422, glow=0xffd98a, bulb=0xffc24d)
JOINTS = {'fore': (.13, .42, .80), 'forel': (0, .02, -.37), 'hind': (.14, -.50, .86), 'hindl': (0, -.12, -.39),
          'santa': (0, -.36, .84), 'head': (0, .02, .68), 'arm': (.31, .01, .54), 'deer': (0, 0, 0)}

def box(g, mat, x0, x1, y0, y1, z0, z1):
    hull(g, [[(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)] for y in (y0, y1)], mat, (mat, mat))
def plate(g, mat, pts, x0, x1, inner=None):
    """A flat board between x0 and x1 with the outline (y, z); its first three corners must turn the way the outline does."""
    c = Vector((0, sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)))
    for x, o in ((x0, -1), (x1, 1)):
        n = o * (1 if x1 > x0 else -1); g.face([g.add((x, y, z)) for y, z in pts], (inner or mat) if abs(x) < max(abs(x0), abs(x1)) else mat, out=(n, 0, 0))
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
    for a, b in zip(pts, pts[1:] + pts[:1]):
        out = (0, b[1] - a[1], a[0] - b[0]); out = out if area > 0 else (0, -out[1], -out[2])
        g.face([g.add(v) for v in ((x0, *a), (x1, *a), (x1, *b), (x0, *b))], mat, out=out)
def curtain(g, mat, line, w, thick):
    """A bent board across the sleigh along the line (y, z), `thick` metres to its left."""
    q = []
    for i, (y, z) in enumerate(line):
        a, b = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]; d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); q.append((y - d.y * thick, z + d.x * thick))
    for (a, b, c, d) in zip(line, line[1:], q[1:], q): hull(g, [[(x, *p) for p in (a, b, c, d)] for x in (-w, w)], mat, (mat, mat))
def disc(rows, n=10, y=0):
    """Rows of a round thing standing up: (z, half width, half depth, how far forwards)."""
    return [[(w * math.sin(2 * math.pi * i / n), f + d * math.cos(2 * math.pi * i / n), z) for i in range(n)] for z, w, d, f in rows]

# ------------------------------------------------------------------------------------------------------- the sleigh
TOP = [(1.24, 1.12), (1.04, .98), (.76, .89), (.36, .86), (0, .92), (-.34, 1.06), (-.68, 1.29), (-1.0, 1.47), (-1.30, 1.54)]
NOSE = [(.92, .40), (1.20, .52), (1.36, .74), (1.37, .96), (1.24, 1.12)]
BACK = [(-1.30, 1.54), (-1.31, 1.36), (-1.20, .94), (-1.12, .40)]
def sleigh():
    g = Geo(); line = NOSE + TOP[1:] + BACK[1:]
    pair(lambda m: plate(g, 'red', line, m * .54, m * .60, 'deep'))
    curtain(g, 'red', NOSE, .55, .05); curtain(g, 'red', BACK, .55, .05); box(g, 'deep', -.55, .55, -1.12, .92, .40, .47)
    def gold(m):
        pipe(g, 'gold', [(m * .57, y, z + .015) for y, z in TOP], .034); pipe(g, 'gold', [(m * .575, y, z) for y, z in [(-1.12, .42), (.92, .42)]], .03)
        # a swirl on the side
        pipe(g, 'gold', [(m * .607, y, z) for y, z in [(-1.02, .60), (-.55, .60), (-.10, .66), (.30, .74), (.62, .72), (.76, .62), (.66, .55), (.56, .60)]], .016, 4)
        pipe(g, 'gold', [(m * .607, y, z) for y, z in [(-1.06, 1.22), (-.86, 1.02), (-.60, .92), (-.36, .92), (-.26, .82), (-.36, .76), (-.44, .82)]], .016, 4)
        # the runner, its struts and the small wheels under it
        pipe(g, 'gold', [(m * .50, y, z) for y, z in [(-1.50, .16), (-1.30, .10), (1.05, .10), (1.40, .17), (1.66, .36), (1.74, .62), (1.62, .80), (1.46, .76)]], .034)
        for y in (-.85, 0, .82): rod(g, 'gold', (m * .50, y, .11), (m * .50, y, .42), .024, seg=6)
        for y in (-.95, .85): rod(g, 'black', (m * .47, y, .07), (m * .53, y, .07), .07, seg=8)
        # a lantern on each side of the nose, bulbs along the edge
        rod(g, 'gold', (m * .60, 1.10, .92), (m * .70, 1.10, 1.02), .016, seg=5); rod(g, 'gold', (m * .70, 1.10, 1.00), (m * .70, 1.10, 1.03), .05, seg=6); rod(g, 'glow', (m * .70, 1.10, 1.03), (m * .70, 1.10, 1.16), .042, seg=6); rod(g, 'gold', (m * .70, 1.10, 1.16), (m * .70, 1.10, 1.21), .055, .01, seg=6)
        for (a, b), (c, d) in zip(TOP, TOP[1:]):
            for k in (.25, .75): ball(g, 'bulb', (m * .62, a + (c - a) * k, b + (d - b) * k - .04), .024, 5, 3)
    pair(gold)
    pipe(g, 'gold', [(x, 1.25, 1.135) for x in (-.57, .57)], .034); pipe(g, 'gold', [(x, -1.305, 1.55) for x in (-.57, .57)], .034)
    box(g, 'green', -.53, .53, -.72, -.10, .47, .82); hull(g, [[(x, y, z) for x, y, z in ((-w, y - .07, z), (w, y - .07, z), (w, y + .07, z), (-w, y + .07, z))] for y, z, w in ((-.70, .80, .53), (-.76, 1.15, .52), (-.80, 1.26, .46))], 'green', ('green', 'green'))
    # the sack behind the seat, open at the top, and what looks out of it
    hull(g, [[(x, y - .97, z) for x, y, z in r] for r in disc([(.47, .34, .11, 0), (.75, .43, .14, 0), (1.15, .42, .17, 0), (1.42, .30, .16, 0), (1.52, .20, .12, 0), (1.62, .27, .17, 0)], 9)], 'sack', ('sack', 'deep'))
    hull(g, [[(x, y - .97, z) for x, y, z in r] for r in disc([(1.49, .22, .14, 0), (1.54, .22, .14, 0)], 9)], 'gold', ('gold', 'gold'))
    for x, y, z, s, a, b in ((-.12, -1.0, 1.70, .10, 'blue', 'white'), (.12, -.98, 1.68, .09, 'green', 'gold'), (.0, -1.05, 1.80, .08, 'white', 'red')):
        box(g, a, x - s, x + s, y - s, y + s, z - s, z + s); e = s + .006
        box(g, b, x - .018, x + .018, y - e, y + e, z - e, z + e); box(g, b, x - e, x + e, y - .018, y + .018, z - e, z + e)
    return g

# ------------------------------------------------------------------------------------------------------- a reindeer
TRUNK = tilted([(-.76, 1.02, 0, .07, .07, .08), (-.68, 1.02, None, .17, .15, .18), (-.46, 1.00, None, .225, .20, .24), (-.10, .96, None, .24, .21, .27), (.25, .97, None, .23, .22, .29),
                (.46, 1.03, None, .20, .22, .29), (.63, 1.17, None, .15, .17, .23), (.76, 1.34, None, .115, .13, .19), (.86, 1.50, None, .09, .10, .13)])
HEAD = [(.76, 1.58, -14, .07, .07, .07), (.85, 1.585, -20, .098, .092, .10), (.98, 1.53, -26, .088, .080, .092), (1.12, 1.455, -26, .064, .058, .068), (1.21, 1.41, -26, .062, .052, .060), (1.265, 1.385, -26, .04, .03, .036)]
def grown(rows, k0, k1, e):
    """A strap round the trunk between two places along its stations."""
    def at(t): k = min(int(t), len(rows) - 2); u = t - k; return [a + (b - a) * u for a, b in zip(rows[k], rows[k + 1])]
    out = []
    for t, x in ((k0, 0), (k0, e), (k1, e), (k1, 0)): r = at(t); out.append(ring(r[0], r[1], r[2], r[3] + x, r[4] + x, r[5] + x))
    return out
def deer():
    g = Geo()
    def coat(k, i):
        s = side(i)
        if k >= 5 and s >= 2: return 'cream'                       # the ruff under the neck
        if k == 0: return 'cream'
        return 'cream' if s == 3 else 'fur' if s else 'dark'
    hull(g, [ring(*r) for r in TRUNK], coat, ('cream', 'fur'))
    hull(g, [ring(*r) for r in HEAD], lambda k, i: 'dark' if k == 2 and side(i) < 2 else 'cream' if k == 3 or side(i) == 3 else 'fur', ('fur', 'hoof'))
    ball(g, 'hoof', (0, 1.265, 1.40), (.036, .026, .028), 6, 4); ball(g, 'cream', (0, -.79, 1.08), (.05, .06, .09), 6, 4)
    def half(m):
        ball(g, 'hoof', (m * .083, .94, 1.585), (.016, .022, .024), 6, 4); ball(g, 'white', (m * .097, .95, 1.595), .006, 4, 3)
        hull(g, [[(m * x, y, z) for x, y, z in r] for r in (((.06, .80, 1.63), (.075, .78, 1.60), (.06, .77, 1.64)), ((.17, .77, 1.70), (.185, .74, 1.65), (.165, .73, 1.70)), ((.27, .74, 1.715), (.272, .735, 1.708), (.268, .733, 1.715)))], 'fur', ('fur', 'fur'))
        P = lambda *p: (m * p[0], p[1], p[2])
        beam = [P(.045, .82, 1.66), P(.13, .70, 1.82), P(.25, .60, 1.99), P(.33, .64, 2.18), P(.31, .78, 2.33)]
        for i, (a, b) in enumerate(zip(beam, beam[1:])): rod(g, 'antler', a, b, .026 - .004 * i, .022 - .004 * i, seg=5)
        for a, b in ((beam[0], P(.07, .97, 1.80)), (beam[1], P(.17, .86, 1.95)), (beam[2], P(.36, .50, 2.10)), (beam[3], P(.42, .60, 2.32)), (beam[3], P(.27, .60, 2.36))): rod(g, 'antler', a, b, .017, .006, seg=5)
        rod(g, 'red', (m * .245, .40, 1.00), (m * .245, -.72, .96), .017, seg=5)     # the trace along the flank
    pair(half)
    hull(g, grown(TRUNK, 5.35, 5.75, .022), 'red', ('red', 'red')); hull(g, grown(TRUNK, 3.55, 3.82, .016), 'red', ('red', 'red'))
    hull(g, grown(TRUNK, 5.48, 5.62, .030), 'gold', ('gold', 'gold'))
    for x, y, z in ((0, .735, .985), (.10, .70, 1.0), (-.10, .70, 1.0)): ball(g, 'gold', (x, y, z), .034, 6, 4)
    # a small saddle cloth
    hull(g, grown(TRUNK, 3.0, 3.5, .010)[:4], lambda k, i: 'green' if side(i) < 2 else 'fur', ('fur', 'fur')); return g
def limb(rows, foot=None):
    """A leg: rows (z, forwards, half width, half depth) about its joint."""
    g = Geo(); hull(g, [[(w * math.cos(2 * math.pi * (i + .5) / 6), y + d * math.sin(2 * math.pi * (i + .5) / 6), z) for i in range(6)] for z, y, w, d in rows], lambda k, i: 'dark' if foot and k else 'fur' if not foot else 'dark', ('fur', 'dark'))
    if foot: y, z = foot; hull(g, [[(x * w, y + v * d + f, h) for x, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h, w, d, f in ((z + .07, .034, .040, 0), (z, .048, .062, .016))], 'hoof', ('hoof', 'hoof'))
    return g
def foreu(): return limb([(.16, -.02, .085, .14), (0, 0, .080, .11), (-.20, .015, .054, .064), (-.39, .02, .042, .048)])
def forel(): return limb([(.03, 0, .042, .046), (-.20, 0, .030, .034), (-.37, 0, .034, .038)], (0, -.43))
def hindu(): return limb([(.14, .03, .10, .17), (0, .02, .10, .16), (-.20, -.05, .065, .090), (-.41, -.12, .042, .055)])
def hindl(): return limb([(.03, 0, .040, .052), (-.20, .035, .030, .036), (-.41, .06, .034, .038)], (.06, -.47))

# ------------------------------------------------------------------------------------------------------------- Santa
def santa():
    g = Geo()
    hull(g, disc([(-.02, .30, .26, .02), (.05, .345, .32, .04), (.20, .375, .36, .05), (.36, .355, .325, .04), (.52, .30, .235, .01), (.63, .20, .16, 0), (.68, .11, .10, 0)], 12), 'red', ('red', 'red'))
    hull(g, disc([(-.02, .355, .33, .04), (.0, .385, .36, .04), (.065, .388, .363, .04), (.085, .36, .335, .04)], 12), 'white', ('white', 'white'))
    hull(g, disc([(.215, .37, .35, .05), (.22, .392, .377, .05), (.30, .385, .367, .05), (.305, .36, .335, .045)], 12), 'black', ('black', 'black'))
    y = lambda z: .425 if z < .3 else .37                                               # the fur down the front
    for a, b in (((.085, .40), (.215, .43)), ((.305, .405), (.45, .345)), ((.45, .345), (.60, .19))): hull(g, [[(x, d + e, z) for x, e in ((-.045, -.03), (.045, -.03), (.045, .022), (-.045, .022))] for z, d in (a, b)], 'white', ('white', 'white'))
    box(g, 'gold', -.065, .065, .41, .438, .205, .315); box(g, 'black', -.038, .038, .43, .442, .232, .288)
    hull(g, disc([(.60, .16, .14, 0), (.63, .215, .185, .01), (.69, .20, .17, .01), (.71, .12, .11, 0)], 10), 'white', ('white', 'white'))
    def leg(m):
        rod(g, 'red', (m * .16, .16, .09), (m * .19, .50, .10), .135, .115, seg=8); rod(g, 'red', (m * .19, .50, .13), (m * .19, .53, -.10), .112, .09, seg=8)
        rod(g, 'white', (m * .19, .53, -.05), (m * .19, .53, -.12), .115, seg=8); rod(g, 'black', (m * .19, .53, -.11), (m * .19, .54, -.30), .092, .088, seg=8)
        hull(g, [[(m * .19 + x * w, v, z) for x, z in ((-1, -.365), (1, -.365), (.8, h), (-.8, h))] for v, w, h in ((.45, .075, -.24), (.60, .092, -.23), (.72, .085, -.28), (.77, .055, -.32))], 'black', ('black', 'black'))
    pair(leg); return g
def head():
    g = Geo(); ball(g, 'skin', (0, .02, .17), (.165, .165, .185), 10, 6)
    ball(g, 'rosy', (0, .20, .155), (.034, .034, .032), 6, 4)
    # the beard: from ear to ear, long in the middle
    hull(g, [[(w * math.sin(a), f + d * math.cos(a), z + r * abs(math.sin(a))) for a in [math.radians(t) for t in (-105, -70, -35, 0, 35, 70, 105)]] + [(.6 * w, f - .03, z), (-.6 * w, f - .03, z)] for z, w, d, f, r in
             ((.115, .175, .165, .03, .10), (.04, .20, .185, .035, .07), (-.08, .185, .165, .05, .03), (-.20, .125, .115, .08, 0), (-.30, .03, .03, .12, 0))], 'white', ('white', 'white'))
    def half(m):
        hull(g, [[(m * (x + a), f + b, z + c) for a, b, c in ((0, .02, .025), (0, .035, 0), (0, .02, -.03), (0, -.02, 0))] for x, f, z in ((.0, .185, .112), (.06, .180, .105), (.11, .150, .085), (.15, .115, .10))], 'white', ('white', 'white'))
        ball(g, 'black', (m * .062, .168, .205), (.015, .012, .021), 6, 4); ball(g, 'rosy', (m * .095, .135, .145), (.034, .024, .026), 6, 4); box(g, 'white', m * .063 - .032, m * .063 + .032, .158, .182, .238, .256)
        ball(g, 'white', (m * .155, .0, .16), (.032, .07, .11), 6, 4)
    pair(half)
    hull(g, disc([(.245, .15, .15, .02), (.25, .195, .195, .02), (.315, .195, .195, .02), (.33, .15, .15, .02)], 12), 'white', ('white', 'white'))
    hull(g, [[(x + s, y - b, z + t * x) for x, y, z in r] for r, s, b, t in zip(disc([(.31, .172, .172, .02), (.42, .135, .135, 0), (.53, .092, .092, 0), (.58, .062, .062, 0), (.55, .040, .040, 0)], 10), (0, .02, .07, .15, .235), (0, .02, .06, .10, .14), (0, -.1, -.4, -.9, -1.0))], 'red', ('red', 'red'))
    ball(g, 'white', (.265, -.15, .51), .058, 7, 5); return g
def arm():
    g = Geo(); e, h = (.03, .03, -.27), (.0, .25, -.40)
    ball(g, 'red', (0, 0, -.01), .108, 8, 5); rod(g, 'red', (0, 0, 0), e, .105, .088, seg=8); ball(g, 'red', e, .088, 8, 4); rod(g, 'red', e, h, .086, .078, seg=8)
    d = (Vector(h) - Vector(e)).normalized(); p = Vector(h); rod(g, 'white', p - d * .05, p + d * .035, .098, seg=9)
    ball(g, 'green', p + d * .10, (.062, .075, .062), 7, 5); ball(g, 'green', p + d * .08 + Vector((-.05, 0, .045)), .028, 5, 4); return g

MADE = {'sleigh': sleigh, 'deer': deer, 'foreu': foreu, 'forel': forel, 'hindu': hindu, 'hindl': hindl, 'santa': santa, 'head': head, 'arm': arm}
VIEWS = {'front34': ((4.2, 6.6, 2.6), (0, 1.3, .9), 34), 'side': ((8.5, 1.1, 1.3), (0, 1.1, 1.0), 34), 'close': ((2.4, 2.5, 2.0), (0, -.3, 1.2), 34), 'deer': ((2.4, 5.6, 1.8), (0, 3.1, 1.2), 34), 'back': ((-3, -4.6, 2.4), (0, .2, .9), 34)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); groups = {k: f() for k, f in MADE.items()}
    objs = lib.objects_by_material({k + '_': g for k, g in groups.items()})
    out = list(objs); mats = [(ob, [m for ob_m in [ob] for m in ob.data.materials]) for ob in objs]
    for ob in objs: ob.data.materials.clear()
    for k, v in JOINTS.items(): e = bpy.data.objects.new('at_' + k, None); e.location = v; bpy.context.scene.collection.objects.link(e); out.append(e)
    lib.export(out, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']), .0001)
    print('B1937 STATS', json.dumps({**{k: tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    # For the pictures only: everything put together.
    for ob, m in mats:
        for q in m: ob.data.materials.append(q)
    J = {k: Vector(v) for k, v in JOINTS.items()}
    def put(piece, at, turn=0):
        for ob, m in mats:
            if ob.name.split('_')[0] == piece: c = ob.copy(); c.location = at; c.rotation_euler = (turn, 0, 0); bpy.context.scene.collection.objects.link(c)
    put('santa', J['santa']); put('head', J['santa'] + J['head']); put('arm', J['santa'] + J['arm'], .5); put('arm', J['santa'] + J['arm'] * Vector((-1, 1, 1)) if False else J['santa'] + Vector((-J['arm'].x, J['arm'].y, J['arm'].z)), 2.4)
    put('sleigh', (0, 0, 0))
    for x in (-.5, .5):
        d = Vector((x, 3.1, 0)); put('deer', d)
        for m in (-1, 1):
            for a, b in (('fore', 'forel'), ('hind', 'hindl')): h = d + Vector((m * J[a].x, J[a].y, J[a].z)); put(a + 'u', h); put(b, h + J[b])
    for ob, _ in mats: ob.hide_render = True
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup(o['size']); lib.render_views(cam, 'santa', folder)

if __name__ == '__main__': main()
