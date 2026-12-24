# B1800: the horse of the meadows, made in Blender from code: an Estonian horse, some 1.47 m at the withers, short in the leg, deep in
# the body and thick in the neck, in the flat facets of the cow (wildlife.py). And the plain far shapes of the herds.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/horse.py -- \
#       --out public/models/horse.glb [--renders DIR] [--views side,front34,front]
#
# In the file a mesh is <piece>_<area>; public/horse-model.js gives each area its colour by coat and moves the pieces. Each lies about
# its own joint, an empty at_<joint> says where that stands: on the trunk, or on the piece it hangs from (neck: head, foreu: forel, hindu: hindl).
#   trunk neck head tail      the neck carries the mane, the head the forelock
#   foreu forel hindu hindl   a right leg in two, the lower part from the knee or the hock down to the hoof
#   saddle bridle             on the trunk and on the head
#   farhorse farcow farsheep  a whole animal of a few faces, for far away
# at_seat: where a rider sits; at_bit: the ring the rein is fastened to, on the head; at_pommel: where the reins lie without a rider.
# Frame: Blender x to the right, +y forwards, z up, metres, the ground at z = 0; the game has -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from lorry import rod
from machines import hull, pipe
from animals import ring, side
from hand import pack
from wildlife import eye

LOOKS = dict(fur=0x8a5230, dark=0x2c2422, mane=0x2c2422, pale=0xa8714a, muzzle=0x4a3630, back=0x7a4526, hoof=0x3b332f, ink=0x1b1a22, glint=0xffffff, inner=0xc98d78,
             blaze=0xf3ece0, leather=0x5b3320, seat=0x74452b, cloth=0x9b2d2f, trim=0xf0e6d2, iron=0xaab0b6, strap=0x3a241a, white=0xf0e9dd, black=0x2f2b2c, wool=0xf0e6d5, face=0x363132)
JOINTS = {'neck': (0, .56, 1.20), 'head': (0, 1.03, 1.735), 'tail': (0, -.80, 1.33), 'fore': (.155, .47, 1.10), 'forel': (.145, .47, .47), 'hind': (.165, -.53, 1.04), 'hindl': (.150, -.735, .575),
          'seat': (0, .04, 1.46), 'pommel': (0, .30, 1.50)}

# (y, z, tilt, half width, up, down) of each section
TRUNK = [(-.855, 1.13, 0, .10, .13, .13), (-.80, 1.13, 0, .20, .225, .22), (-.62, 1.13, 0, .275, .315, .29), (-.40, 1.11, 0, .290, .310, .30), (-.10, 1.08, 0, .300, .285, .345),
         (.18, 1.08, 0, .295, .300, .365), (.40, 1.10, 0, .265, .360, .375), (.60, 1.10, 0, .230, .290, .330), (.735, 1.07, 0, .165, .185, .205)]
NECK = [(.44, 1.13, 28, .190, .285, .295), (.62, 1.30, 44, .160, .245, .270), (.79, 1.48, 48, .128, .205, .215), (.93, 1.64, 47, .106, .165, .165), (1.03, 1.735, 38, .092, .120, .135)]
P0, TURN = (1.00, 1.775), -51                  # the poll and the way the head points
HEAD = [(0, .070, .070, .080), (.07, .098, .098, .150), (.17, .106, .094, .172), (.27, .082, .076, .118), (.38, .062, .064, .082), (.465, .066, .058, .076), (.525, .056, .040, .056), (.545, .030, .020, .030)]

def about(g, joint):
    d = Vector(joint); g.verts = [v - d for v in g.verts]; return g
def on(rows, t):
    k = min(int(t), len(rows) - 2); u = t - k; return [a + (b - a) * u for a, b in zip(rows[k], rows[k + 1])]
def head_rows():
    a = math.radians(TURN); return [(P0[0] + d * math.cos(a), P0[1] + d * math.sin(a), TURN, w, u, l) for d, w, u, l in HEAD]
def band(g, mat, rows, a, b, e, sides=None):
    """A strap round a body between two places along its sections, e metres thick; sides: which of its strips."""
    out = []
    for t, x in ((a, -.006), (a, e), (b, e), (b, -.006)): r = on(rows, t); out.append(ring(r[0], r[1], r[2], r[3] + x, r[4] + x, r[5] + x))
    if sides is None: hull(g, out, mat, (mat, mat)); g.faces.pop(); g.faces.pop(); return
    idx = [[g.add(v) for v in r] for r in out]
    for k, (p, q) in enumerate(zip(idx, idx[1:])):
        c = sum((Vector(v) for v in out[k]), Vector()) / 8
        for i in range(8):
            if side(i) in sides: j = (i + 1) % 8; g.face((p[i], p[j], q[j], q[i]), mat, away=c)

def trunk():
    g = Geo(); hull(g, [ring(*r) for r in TRUNK], lambda k, i: 'back' if side(i) == 0 else 'pale' if side(i) == 3 else 'fur', ('fur', 'fur')); return about(g, (0, 0, 0))
def neck():
    g = Geo(); hull(g, [ring(*r) for r in NECK], 'fur', ('fur', 'fur'))
    # The mane: a low crest, and a curtain with a ragged edge down the right side of the neck.
    crest = [on(NECK, .55 + 3.45 * i / 7) for i in range(8)]; top = []
    for y, z, a, w, u, d in crest: s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); top.append((Vector((0, y - u * s, z + u * c)), Vector((0, -s, c)), w, u))
    hull(g, [[p + n * .045, p + Vector((.035, 0, 0)) - n * .02, p + Vector((-.035, 0, 0)) - n * .02] for p, n, w, u in top], 'mane', ('mane', 'mane'))
    long = [.13, .22, .25, .27, .28, .27, .24, .16]
    for i in range(7):
        (p, n, w, u), (q, m, v, t) = top[i], top[i + 1]
        def lo(p, n, w, k, u=(u + t) / 2):                       # on the neck's side, k down from its crest
            h = u - k; x = .70 * w * k / (.34 * u) if h > .66 * u else w * (.70 + .30 * min(1, (.66 * u - h) / (.70 * u))); return p - n * k + Vector((x + .030, 0, 0))
        a, b, c, d = p + n * .03 + Vector((.03, 0, 0)), q + m * .03 + Vector((.03, 0, 0)), lo(q, m, v, long[i + 1] * .84), lo(p, n, w, long[i] * .84); e = lo((p + q) / 2, (n + m) / 2, (w + v) / 2, (long[i] + long[i + 1]) / 2 + .03) + Vector((0, -.03, -.03))
        f = [g.add(x) for x in (a, b, c, e, d)]; g.face(f, 'mane', out=(1, 0, .2))
        h = [g.add(x - Vector((.022, 0, 0))) for x in (a, b, c, e, d)]; g.face(h, 'mane', out=(-1, 0, -.2))
        g.face((f[2], f[3], h[3], h[2]), 'mane', out=(0, 0, -1)); g.face((f[3], f[4], h[4], h[3]), 'mane', out=(0, 0, -1))
    return about(g, JOINTS['neck'])
def head():
    g = Geo(); rows = head_rows()
    hull(g, [ring(*r) for r in rows], lambda k, i: 'muzzle' if k >= 5 else 'fur', ('fur', 'muzzle'))
    a = math.radians(TURN); f, n = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a))); at = lambda d, h, x=0: Vector((x, P0[0], P0[1])) + f * d + n * h
    # The star and the narrow stripe down the nose.
    q = [at(.115, .1005), at(.15, .0995, .030), at(.20, .0925, .020), at(.37, .068, .018), at(.42, .0635), at(.37, .068, -.018), at(.20, .0925, -.020), at(.15, .0995, -.030)]; g.face([g.add(v) for v in q], 'blaze', out=n)
    def tilt(v): return v.x, v.y, v.z
    eye(g, tilt(at(.150, .040, .0985)), .024, (1, .30, .20), .92)
    for m in (1, -1):
        c = at(.488, .012, m * .0615); g.face([g.add(c + f * a + n * b + Vector((m * e, 0, 0))) for a, b, e in ((-.016, .014, .004), (.012, .018, -.002), (.018, -.006, -.002), (-.010, -.012, .004))], 'ink', out=(m, .3, 0))
        # An ear: a pointed cup, open to the front and a little to the side.
        r = at(.012, .055, m * .052); up = (n * .62 - f * .78).normalized(); up = (up + Vector((m * .16, 0, 0))).normalized(); s = Vector((m * 1, .35, 0)).normalized(); b = up.cross(s).normalized(); b = b if b.y < 0 else -b
        sec = lambda h, w, d: [r + up * h + s * w, r + up * h - s * w, r + up * h - s * w * .5 + b * d, r + up * h + s * w * .5 + b * d]
        hull(g, [sec(-.03, .022, .030), sec(.045, .034, .036), sec(.10, .024, .022), sec(.150, .003, .003)], lambda k, i: 'inner' if i == 0 and k in (0, 1) else 'fur', ('fur', 'fur'))
    # The forelock between the ears.
    p, t = at(-.03, .085), at(.135, .108)
    hull(g, [[p + Vector((x, 0, 0)) + n * h for x, h in ((-.045, -.01), (.045, -.01), (.03, .03), (-.03, .03))], [at(.05, .098) + Vector((x, 0, 0)) + n * h for x, h in ((-.05, -.01), (.05, -.01), (.03, .022), (-.03, .022))], [t + Vector((x, 0, 0)) + n * h for x, h in ((-.012, -.005), (.018, -.005), (.012, .008), (-.006, .008))]], 'mane', ('mane', 'mane'))
    return about(g, JOINTS['head'])
def tail():
    g = Geo(); rows = []
    for y, z, w, d in ((-.79, 1.36, .035, .035), (-.875, 1.33, .050, .045), (-.935, 1.18, .066, .055), (-.955, .95, .078, .062), (-.945, .72, .072, .056), (-.925, .55, .050, .040), (-.905, .42, .012, .010)):
        rows.append([(w * math.cos(2 * math.pi * i / 6), y + d * math.sin(2 * math.pi * i / 6), z) for i in range(6)])
    hull(g, rows, 'mane', ('mane', 'mane')); return about(g, JOINTS['tail'])
def limb(g, rows, mats, caps):
    """Level sections of a leg: height, forwards, half width, half depth, how far out."""
    hull(g, [[(x + w * math.cos(2 * math.pi * (i + .5) / 6), y + d * math.sin(2 * math.pi * (i + .5) / 6), z) for i in range(6)] for z, y, w, d, x in rows], mats, caps); return g
def hoof(g, y, x):
    hull(g, [[(x + a * w, y + f + b * d, z) for a, b in ((-.6, -1), (.6, -1), (1, -.2), (.7, .85), (-.7, .85), (-1, -.2))] for z, w, d, f in ((.092, .050, .058, 0), (0, .068, .080, .022))], 'hoof', ('hoof', 'hoof'))
def foreu():
    g = Geo(); limb(g, [(1.22, .50, .075, .150, .125), (1.06, .49, .098, .165, .145), (.88, .47, .092, .125, .155), (.72, .46, .070, .082, .152), (.56, .465, .054, .060, .147), (.45, .47, .048, .054, .145)], 'fur', ('fur', 'fur')); return about(g, JOINTS['fore'])
def forel():
    g = Geo(); limb(g, [(.53, .47, .046, .050, .145), (.47, .475, .054, .060, .145), (.40, .468, .043, .048, .145), (.24, .455, .035, .042, .145), (.165, .455, .044, .052, .145), (.085, .485, .044, .050, .145)], lambda k, i: 'dark', ('dark', 'hoof')); hoof(g, .492, .145)
    return about(g, JOINTS['forel'])
def hindu():
    g = Geo(); limb(g, [(1.26, -.55, .080, .200, .13), (1.10, -.56, .118, .245, .155), (.94, -.53, .120, .215, .165), (.80, -.575, .092, .145, .162), (.68, -.665, .058, .085, .155), (.57, -.735, .046, .064, .150)], 'fur', ('fur', 'fur')); return about(g, JOINTS['hind'])
def hindl():
    g = Geo(); limb(g, [(.66, -.745, .042, .050, .150), (.585, -.738, .052, .070, .150), (.49, -.712, .044, .056, .150), (.27, -.690, .037, .045, .150), (.175, -.690, .046, .055, .150), (.088, -.655, .046, .052, .150)], lambda k, i: 'dark', ('dark', 'hoof')); hoof(g, -.648, .150)
    return about(g, JOINTS['hindl'])
def saddle():
    g = Geo()
    # The cloth over the back, the flaps on it, the seat between pommel and cantle, the girth and the stirrups.
    band(g, 'cloth', TRUNK, 3.55, 5.60, .016, (0, 1)); band(g, 'trim', TRUNK, 3.47, 3.60, .020, (0, 1)); band(g, 'trim', TRUNK, 5.55, 5.68, .020, (0, 1))
    band(g, 'leather', TRUNK, 4.25, 5.15, .034, (0, 1)); band(g, 'strap', TRUNK, 4.75, 5.00, .013)
    rows = [(.38, 1.455, .06, .045), (.31, 1.475, .105, .085), (.20, 1.435, .135, .050), (.03, 1.420, .165, .045), (-.12, 1.435, .175, .065), (-.20, 1.455, .150, .100), (-.25, 1.450, .10, .075)]
    hull(g, [[(x * w, y, z - .07 + (.07 + h) * k) for x, k in ((-1, 0), (1, 0), (.95, .55), (.45, 1), (-.45, 1), (-.95, .55))] for y, z, w, h in rows], lambda k, i: 'seat' if i in (2, 3, 4) else 'leather', ('leather', 'leather'))
    for m in (1, -1):
        top, foot = (m * .312, .14, 1.20), (m * .345, .16, .78); rod(g, 'strap', top, foot, .012, seg=4)
        a, b = Vector(foot), .055; pipe(g, 'iron', [a, a + Vector((0, b, -.05)), a + Vector((0, b, -.13)), a + Vector((0, -b, -.13)), a + Vector((0, -b, -.05)), a], .009, 4)
    return about(g, (0, 0, 0))
def bridle():
    g = Geo(); rows = head_rows()
    band(g, 'strap', rows, 3.55, 3.85, .007); band(g, 'strap', rows, 1.02, 1.25, .007)                                       # the noseband and the browband
    a = math.radians(TURN); f, n = Vector((0, math.cos(a), math.sin(a))), Vector((0, -math.sin(a), math.cos(a))); at = lambda d, h, x=0: Vector((x, P0[0], P0[1])) + f * d + n * h
    for m in (1, -1):
        pipe(g, 'strap', [at(.09, .03, m * .110), at(.20, -.03, m * .114), at(.32, -.03, m * .084), at(.425, -.022, m * .073)], .010, 4)
        c = at(.425, -.024, m * .076); o = [c + f * .026 * math.cos(t) + n * .026 * math.sin(t) for t in (math.pi / 3 * i for i in range(7))]; pipe(g, 'iron', o, .006, 4)
    return about(g, JOINTS['head'])

# ---- Far away: the outline and the mean colours, of as few faces as will do.
def block(g, mat, rows, caps=None): hull(g, [[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, a, b, w in rows], mat, caps or ((mat, mat) if isinstance(mat, str) else ('fur', 'fur')))
def legs(g, mat, spots, r, top):
    for x, y in spots:
        for m in (1, -1): hull(g, [[(m * x + r * k * math.cos(t), y + r * k * math.sin(t), z) for t in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)] for z, k in ((0, .8), (top, 1.4))], mat, (mat, mat)); g.faces.pop(); g.faces.pop()
def farhorse():
    g = Geo(); block(g, 'fur', [(-.85, .98, 1.38, .16), (-.45, .82, 1.42, .28), (.42, .74, 1.46, .27), (.74, .90, 1.32, .16)])
    block(g, lambda k, i: 'mane' if i == 2 else 'fur', [(.50, .95, 1.44, .17), (.95, 1.55, 1.90, .10)])
    hull(g, [[(x * .09, 1.00 + a, z) for x, a, z in ((-1, -.10, 1.62), (1, -.10, 1.62), (1, .02, 1.88), (-1, .02, 1.88))], [(x * .06, 1.34 + a, z) for x, a, z in ((-1, -.06, 1.30), (1, -.06, 1.30), (1, .04, 1.42), (-1, .04, 1.42))]], 'fur', ('fur', 'muzzle'))
    legs(g, 'dark', ((.15, .47), (.15, -.66)), .062, .90); hull(g, [[(-.05, -.84, 1.36), (.05, -.84, 1.36), (0, -.92, 1.36)], [(-.06, -.90, .60), (.06, -.90, .60), (0, -1.0, .60)]], 'mane', ('mane', 'mane')); return g
def farcow():
    g = Geo(); block(g, lambda k, i: 'black' if k == 1 and i != 0 else 'white', [(-1.03, .92, 1.34, .24), (-.45, .58, 1.36, .36), (.15, .55, 1.35, .37), (.58, .74, 1.36, .22)], ('white', 'black'))
    block(g, lambda k, i: 'black' if k == 0 else 'pink', [(.46, 1.06, 1.45, .14), (.84, 1.06, 1.38, .13), (1.03, 1.06, 1.26, .10)], ('black', 'pink'))
    legs(g, 'white', ((.17, .20), (.17, -.92)), .072, .74); return g
def farsheep():
    g = Geo(); block(g, 'wool', [(-.60, .48, .74, .20), (-.35, .31, .94, .30), (.18, .31, .93, .29), (.50, .58, 1.02, .14)]); block(g, 'face', [(.44, .72, 1.00, .10), (.73, .72, .84, .05)]); legs(g, 'face', ((.13, .22), (.13, -.42)), .045, .36); return g

MADE = {'trunk': trunk, 'neck': neck, 'head': head, 'tail': tail, 'foreu': foreu, 'forel': forel, 'hindu': hindu, 'hindl': hindl, 'saddle': saddle, 'bridle': bridle, 'farhorse': farhorse, 'farcow': farcow, 'farsheep': farsheep}
VIEWS = {'side': ((4.4, .25, 1.05), (0, .25, .95), 34), 'front34': ((2.5, 3.6, 1.6), (0, .25, .95), 34), 'front': ((0, 4.8, 1.3), (0, .3, 1.0), 34), 'back34': ((-2.5, -3.1, 1.8), (0, .1, .95), 34), 'graze': ((4.4, .4, 1.05), (0, .4, .85), 34), 'far': ((4.4, .25, 1.05), (0, .25, .95), 34)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); groups = {k: f() for k, f in MADE.items()}
    objs = lib.objects_by_material({k + '_': g for k, g in groups.items()}); out = list(objs); mats = [(ob, list(ob.data.materials)) for ob in objs]
    for ob in objs: ob.data.materials.clear()
    a = math.radians(TURN); bit = Vector((.080, P0[0], P0[1])) + Vector((0, math.cos(a), math.sin(a))) * .425 + Vector((0, -math.sin(a), math.cos(a))) * -.024
    J = {k: Vector(v) for k, v in JOINTS.items()}; J['bit'] = bit - J['head']; J['head'] -= J['neck']; J['forel'] -= J['fore']; J['hindl'] -= J['hind']
    for k, v in J.items(): e = bpy.data.objects.new('at_' + k, None); e.location = v; bpy.context.scene.collection.objects.link(e); out.append(e)
    lib.export(out, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']), .0001)
    print('B1800 STATS', json.dumps({**{k: tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    for ob, m in mats:
        for q in m: ob.data.materials.append(q)
        ob.hide_render = True
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True); made = []
    from mathutils import Matrix
    def put(piece, m, flip=1):
        for ob, _ in mats:
            if ob.name.split('_')[0] == piece:
                c = ob.copy(); c.hide_render = False
                if flip < 0:
                    c.data = ob.data.copy(); c.data.transform(Matrix.Diagonal((-1, 1, 1, 1))); c.data.flip_normals()
                c.matrix_world = m; bpy.context.scene.collection.objects.link(c); made.append(c)
    def stand(graze=False, far=None, tack=True):
        for c in made: bpy.data.objects.remove(c, do_unlink=True)
        made.clear(); I = Matrix.Identity(4); T = Matrix.Translation; R = lambda t: Matrix.Rotation(t, 4, 'X')
        if far: put(far, I); return
        put('trunk', I); put('tail', T(J['tail'])); n = T(J['neck']) @ R(-1.9 if graze else 0); put('neck', n); h = n @ T(J['head']) @ R(1.35 if graze else 0); put('head', h)
        if tack: put('saddle', I); put('bridle', h)
        for m in (1, -1):
            for a, b in (('fore', 'forel'), ('hind', 'hindl')):
                p = J[a].copy(); p.x *= m; q = J[b].copy(); q.x *= m; put(a + 'u', T(p), m); put(b, T(p) @ T(q), m)
    for name in VIEWS:
        if o.get('views') and name not in o['views'].split(','): continue
        stand(name == 'graze', 'farhorse' if name == 'far' else None, name not in ('graze', 'side')); lib.VIEWS = {name: VIEWS[name]}; cam = lib.render_setup(o['size']); lib.render_views(cam, 'horse', folder)

if __name__ == '__main__': main()
