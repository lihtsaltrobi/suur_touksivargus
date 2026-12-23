# B1785: the two animals of the beach at the Anne canal in Tartu, made in Blender from code: a small crocodile (1.3 m)
# and a boa (2.5 m), toy-like, with the bobble hat and the long scarf they wear in winter. Nobody's name or logo anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/anne.py -- \
#       --out public/models/anne.glb [--renders DIR] [--only croc,boa] [--views front34,side]
#
# In the file each part is <piece>_<colour>; public/anne-beach-art.js colours the pieces, joins them into one mesh an
# animal and bends that by where a point lies along the body, so nothing here has bones:
#   croc head jaw legfl legfr legbl legbr collar hat   the crocodile; +y forwards, the ground at z = 0. The head and the jaw turn
#       about HINGE, a leg about its HIP (both are also in the art file: keep them the same)
#   boa tongue ring scarf   the boa lies straight along y, its nose at y = 0 and its tail at y = -2.5, the middle of the
#       body at z = 0, so that y is the way along the body
#
# Frame: Blender x to the right, +y forwards, z up, metres; the game has -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from carkit import pchip
from lorry import pair, rod
from machines import hull, mirror

LOOKS = dict(green=0x5f8f3a, dark=0x3c6330, light=0x86ad4b, belly=0xe9dfa6, pink=0xe07f86, tooth=0xfffbef, eye=0xffd23c, pupil=0x16181c,
             tan=0xcf9f63, brown=0x6b3f26, cream=0xf0dcae, rust=0xa84a2c, red=0xd23a2c, white=0xf5f1e6, blue=0x2368c4, gold=0xe8b53a, tongue=0x2a1c22)
HINGE = (0, .20, .118)
HIPS = {'legfl': (-.095, .12, .085), 'legfr': (.095, .12, .085), 'legbl': (-.095, -.17, .085), 'legbr': (.095, -.17, .085)}
LONG = 2.5

def ball(g, mat, c, r, seg=8, rings=5):
    """A ball, or an egg of radii (x, y, z)."""
    rx, ry, rz = (r, r, r) if isinstance(r, (int, float)) else r
    rows = []
    for k in range(1, rings):
        a = math.pi * k / rings
        rows.append([(c[0] + rx * math.sin(a) * math.cos(2 * math.pi * i / seg), c[1] + ry * math.sin(a) * math.sin(2 * math.pi * i / seg), c[2] - rz * math.cos(a)) for i in range(seg)])
    hull(g, rows, mat, (mat, mat))
def spike(g, mat, x, y, z, w, d, h, lean=0):
    """A little pyramid on a base w by d round x, y at z; lean moves its top along y, h below nought points it down."""
    b = [g.add(v) for v in ((x - w / 2, y - d / 2, z), (x + w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z), (x - w / 2, y + d / 2, z))]
    t = g.add((x, y + lean, z + h)); c = Vector((x, y, z + h * .3))
    for i in range(4): g.face((b[i], b[(i + 1) % 4], t), mat, away=c)

# ------------------------------------------------------------------------------------------------- the crocodile
# Along the body: half width, underside, top. The trunk is broad and flat, the tail tall and thin.
W = pchip([(.24, .078), (.18, .098), (.06, .132), (-.08, .136), (-.20, .102), (-.32, .066), (-.45, .046), (-.60, .026), (-.72, .008)])
Z0 = pchip([(.24, .062), (.10, .046), (-.10, .046), (-.25, .054), (-.45, .056), (-.72, .072)])
Z1 = pchip([(.24, .176), (.12, .196), (-.02, .208), (-.18, .188), (-.35, .154), (-.52, .126), (-.72, .086)])
def croc():
    g = Geo(); ys = [.24, .19, .13, .07, .01, -.05, -.11, -.17, -.23, -.29, -.35, -.41, -.47, -.53, -.59, -.65, -.72]; rows = []
    for y in ys:
        w, a, b = W(y), Z0(y), Z1(y); h = b - a
        rows.append(mirror([(0, y, a), (w * .72, y, a + h * .04), (w, y, a + h * .40), (w * .86, y, a + h * .74), (w * .46, y, b), (0, y, b)]))
    # From the middle of the belly round: belly, flank, side, back, back; the back in bands across.
    side = lambda i: i if i < 5 else 9 - i
    def mats(k, i):
        s = side(i)
        return 'belly' if s == 0 else 'light' if s == 1 else 'dark' if (k % 3 == 1 and s >= 2) else 'green'
    hull(g, rows, mats, ('green', 'green'))
    # The scutes: four rows along the trunk, two on the first half of the tail, then one tall comb.
    for k in range(9):
        y = .16 - k * .048; w, b = W(y), Z1(y)
        for m in (-1, 1): spike(g, 'dark', m * w * .22, y, b - .004, .036, .042, .022, -.012); spike(g, 'dark', m * w * .62, y - .02, b - .014, .032, .038, .018, -.012)
    for k in range(4):
        y = -.29 - k * .045
        for m in (-1, 1): spike(g, 'dark', m * W(y) * .5, y, Z1(y) - .006, .016, .044, .034, -.016)
    for k in range(6): y = -.47 - k * .04; spike(g, 'dark', 0, y, Z1(y) - .006, .012, .042, .042 - k * .004, -.016)
    return g
def head():
    """The upper half: a long flat snout, broad at the back, a bump for the nose, eyes standing up on top."""
    g = Geo(); base = .112
    rows = []
    for y, w, t in ((.185, .084, .180), (.235, .102, .194), (.285, .102, .190), (.325, .084, .170), (.40, .069, .154), (.48, .063, .148), (.555, .069, .154), (.592, .056, .146), (.610, .032, .134)):
        rows.append(mirror([(0, y, base), (w * .8, y, base), (w, y, base + (t - base) * .35), (w * .78, y, t - .008), (w * .3, y, t), (0, y, t)]))
    side = lambda i: i if i < 5 else 9 - i
    hull(g, rows, lambda k, i: 'pink' if side(i) == 0 and k > 0 else 'light' if side(i) == 1 else 'green', ('green', 'green'))
    def eyes(m):
        ball(g, 'green', (m * .054, .272, .202), (.034, .040, .034)); ball(g, 'eye', (m * .064, .283, .211), (.029, .030, .029), 8, 5)
        ball(g, 'pupil', (m * .0795, .297, .213), (.014, .014, .021), 6, 4); ball(g, 'white', (m * .087, .306, .224), .005, 5, 3)
        ball(g, 'dark', (m * .024, .575, .150), (.013, .017, .012), 6, 4); ball(g, 'pupil', (m * .026, .587, .155), .0055, 5, 3)
        for i in range(8): y = .572 - i * .034; w = .060 if i else .055; spike(g, 'tooth', m * (w + (.004 if i > 5 else 0) + (.010 if i > 6 else 0)), y, base + .004, .013, .017, -.026 if i % 3 == 1 else -.018)
    pair(eyes)
    spike(g, 'tooth', .017, .597, base + .003, .011, .010, -.018); spike(g, 'tooth', -.017, .597, base + .003, .011, .010, -.018)
    return g
def jaw():
    g = Geo(); top = .110; rows = []
    for y, w, b in ((.185, .080, .060), (.245, .094, .057), (.31, .086, .064), (.40, .060, .074), (.50, .054, .080), (.555, .056, .080), (.590, .037, .087)):
        rows.append(mirror([(0, y, b), (w * .7, y, b + .003), (w, y, (b + top) / 2 + .006), (w * .86, y, top), (0, y, top)]))
    side = lambda i: i if i < 4 else 7 - i
    hull(g, rows, lambda k, i: 'belly' if side(i) <= 1 else 'light' if side(i) == 2 else 'pink', ('belly', 'belly'))
    def teeth(m):
        for i in range(6): spike(g, 'tooth', m * (.045 + (.006 if i > 3 else 0) + (.012 if i > 4 else 0)), .556 - i * .037, top - .004, .011, .014, .020)
    pair(teeth); return g
def leg(name):
    """Splayed: out and down from the hip, a broad foot with three toes."""
    g = Geo(); x, y, z = HIPS[name]; m = 1 if x > 0 else -1; back = 'b' in name[3:]; k = 1.15 if back else 1
    rod(g, 'green', (x - m * .02, y, z + .012), (x + m * .062 * k, y - .012, z - .008), .034 * k, .027, seg=7)
    rod(g, 'light', (x + m * .058 * k, y - .012, z + .002), (x + m * .074 * k, y + .010, .012), .025, .020, seg=7)
    fx, fy = x + m * .078 * k, y + .022
    for a in (-.55, 0, .55): rod(g, 'light', (fx, fy, .013), (fx + math.sin(a + m * .35) * .048, fy + math.cos(a + m * .35) * .048, .008), .0125, .008, seg=5)
    return g
def band(g, mat, ys, grow, w=W, a=Z0, b=Z1):
    """A strap round the trunk at each y."""
    rows = []
    for y, e in ys: rows.append(mirror([(0, y, a(y) - grow - e), (w(y) * .8 + e, y, a(y) - e), (w(y) + grow + e, y, (a(y) + b(y)) / 2), (w(y) * .75 + grow + e, y, b(y) - .008 + e), (0, y, b(y) + grow + e)]))
    hull(g, rows, mat, (mat, mat))
def collar():
    g = Geo(); band(g, 'red', ((.222, 0), (.214, .004), (.194, .004), (.186, 0)), .008); ball(g, 'gold', (0, .204, .200), .014, 6, 4); return g
def hat():
    """The bobble hat, knitted in rings, pulled down behind the eyes."""
    g = Geo(); c = (0, .218)
    def ring(r, z, back=0): return [(c[0] + r * math.cos(2 * math.pi * i / 12), c[1] - back + r * .92 * math.sin(2 * math.pi * i / 12), z) for i in range(12)]
    rows = [ring(.078, .160), ring(.090, .170), ring(.090, .196), ring(.080, .200, .002), ring(.077, .222, .006), ring(.068, .246, .012), ring(.050, .268, .020), ring(.020, .284, .026)]
    hull(g, rows, lambda k, i: 'white' if k in (0, 1, 2) else ('red', 'white', 'red', 'red')[k - 3], ('white', 'red'))
    ball(g, 'white', (0, c[1] - .030, .308), .036, 8, 5); return g

# ------------------------------------------------------------------------------------------------------- the boa
R = pchip([(0, .020), (-.02, .044), (-.05, .061), (-.085, .066), (-.13, .048), (-.18, .040), (-.35, .050), (-.7, .066), (-1.2, .072), (-1.6, .066), (-2.0, .046), (-2.3, .026), (-2.45, .013), (-2.5, .005)])
FLAT = pchip([(0, .60), (-.06, .60), (-.12, .74), (-.22, .92), (-2.5, .95)])
def boa():
    g = Geo(); ys = [0, -.015, -.035, -.06, -.09, -.12, -.15, -.18]
    while ys[-1] > -2.44: ys.append(round(ys[-1] - .045, 4))
    ys[-1] = -2.5; rows = []; n = 10
    for y in ys:
        r, f = R(y), FLAT(y)
        rows.append([(r * math.sin(2 * math.pi * (i + .5) / n), y, -r * f * math.cos(2 * math.pi * (i + .5) / n)) for i in range(n)])
    # Side 9 lies under the belly, 4 along the back. The saddles of a boa: dark, a pale spot in the middle, rusty down the tail.
    def mats(k, i):
        up = min(abs(i - 4), 10 - abs(i - 4)); y = ys[k]
        if up >= 4: return 'cream'
        if y > -.17: return 'brown' if up == 2 and k > 1 or (up == 0 and k > 2) else 'tan'
        s = (k - 7) % 7; saddle = 'rust' if y < -1.75 else 'brown'
        if up <= 1: return 'cream' if s in (2, 3) and up == 0 else saddle if s < 5 else 'tan'
        if up == 2: return saddle if s in (1, 2, 3) else 'tan'
        return saddle if s == 5 else 'cream' if s in (4, 6) else 'tan'
    hull(g, rows, mats, ('tan', 'rust'))
    def eye(m): ball(g, 'eye', (m * .043, -.050, .021), (.016, .018, .016), 7, 4); ball(g, 'pupil', (m * .054, -.045, .024), (.008, .008, .012), 6, 4); ball(g, 'pupil', (m * .015, -.007, .010), .005, 5, 3)
    pair(eye); return g
def tongue():
    g = Geo(); rod(g, 'tongue', (0, -.01, -.004), (0, .052, -.006), .0045, seg=4)
    pair(lambda m: rod(g, 'tongue', (0, .050, -.006), (m * .016, .082, -.002), .0040, .0025, seg=4)); return g
def around(g, mats, ys, grow, n=12):
    hull(g, [[((R(y) + grow + e) * math.sin(2 * math.pi * i / n), y, -(R(y) * FLAT(y) + grow + e) * math.cos(2 * math.pi * i / n)) for i in range(n)] for y, e in ys], mats, ('red', 'red'))
def ring():
    g = Geo(); around(g, 'red', ((-.180, 0), (-.188, .004), (-.212, .004), (-.220, 0)), .006); ball(g, 'gold', (0, -.2, R(-.2) + .012), .013, 6, 4); return g
def scarf():
    """Wound four times round the neck, in stripes."""
    g = Geo()
    for t in range(4):
        y = -.165 - t * .066; around(g, lambda k, i: ('red', 'red', 'white', 'white')[k % 4] if t % 2 else ('blue', 'blue', 'white', 'white')[k % 4], ((y, -.004), (y - .010, .014), (y - .034, .020), (y - .058, .014), (y - .068, -.004)), .010)
    return g

MADE = {'croc': croc, 'head': head, 'jaw': jaw, **{k: (lambda k=k: leg(k)) for k in HIPS}, 'collar': collar, 'hat': hat, 'boa': boa, 'tongue': tongue, 'ring': ring, 'scarf': scarf}
CROC = ['croc', 'head', 'jaw', *HIPS, 'collar']; BOA = ['boa', 'tongue', 'ring']
SCENES = {'croc': CROC, 'crochat': CROC + ['hat'], 'boa': BOA, 'boascarf': ['boa', 'tongue', 'scarf']}
VIEWS = {'front34': ((1.1, 1.5, .8), (0, 0, .1), 32), 'side': ((2.4, 0, .5), (0, -.02, .1), 32), 'top': ((0, -.05, 2.6), (0, 0, .1), 32), 'front': ((.15, 1.9, .35), (0, 0, .12), 24)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); groups = {k + '_': f() for k, f in MADE.items()}; made = lib.objects_by_material(groups); lib.export(made, os.path.abspath(o['out']))
    print('B1785 STATS', json.dumps({**{k[:-1]: tri_count(g) for k, g in groups.items()}, 'all': sum(tri_count(g) for g in groups.values()), 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup(o['size'])
    for name, pieces in SCENES.items():
        if o.get('only') and name not in o['only'].split(','): continue
        for ob in bpy.data.objects:
            if ob.name not in ('ground', 'cam') and ob.type == 'MESH': ob.hide_render = ob.name.split('_')[0] not in pieces; ob.location = (0, .45, .07) if 'boa' in name else (0, 0, 0)
        lib.render_views(cam, name, folder)

if __name__ == '__main__': main()
