# B1823: the people made in Blender from code, after the sheets drawn for them: here the head and the faces, the hair and what is worn
# on the head in people_hair.py, the clothes, hands, legs and shoes in people_wear.py, the common tools in people_kit.py. Flat facets, no
# textures.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/people.py -- --out public/models/people.glb
#
# In the file a mesh is <piece>_<colour>, a piece is its slot and its number in public/appearance.js (torso5, hair4, shoe2), with a w at
# the end where a woman has her own. public/person-model.js picks the pieces (folkFor), colours them (shades) and hangs them on the
# joints of person-art.js:
#   head neck jaw face                   the skull with the ears; the lower face with the nose; brows, mouth, beard (FACES: which goes where)
#   lids iris pupil                      lids: both eyes, shut; iris and pupil: one eye about the empty at_eye, the empty at_look: 1 cm further out
#   hair high knot                       high: the locks no hat covers; knot: what stands off the head and is moved under a hat
#   torso waist band skirt hem flap tail in the frame of the body, its origin on the ground, as all of the above
#   arm fore hand thigh shin sock shoe   his left ones, each about its own joint; the game mirrors them for the right
# The women wear the men's clothes drawn in to their figure by the game (person-model.js hers), but for the pieces with a w.
#
# Frame here ("the sheet"): x to the reader's right in a front view (his left), y up, z towards the nose; the figure's units, crown 1.99,
# ground 0. Turned into Blender's (x right, +y forwards, z up) when written, so that the game gets its front towards -z.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from people_kit import *
import people_hair, people_wear as wear
from hand import pack

# --------------------------------------------------------------------------------------------------------------------- head
# Each row from the front middle round his left side: the middle, beside the nose, the outer corner of the eye, the edge from the
# cheekbone to the jaw, in front of the ear, behind it, the back of the skull.
SKULL = [
    [(0, 1.842, .126), (.038, 1.842, .114), (.070, 1.842, .080), (.088, 1.842, .042), (.090, 1.842, -.020), (.058, 1.842, -.090), (0, 1.842, -.115)],
    [(0, 1.812, .174), (.036, 1.812, .162), (.092, 1.812, .116), (.116, 1.812, .062), (.120, 1.812, -.020), (.085, 1.812, -.130), (0, 1.812, -.160)],
    [(0, 1.752, .190), (.036, 1.752, .177), (.110, 1.752, .128), (.133, 1.752, .064), (.135, 1.750, -.020), (.100, 1.750, -.140), (0, 1.750, -.175)],
    [(0, 1.645, .190), (.036, 1.645, .177), (.109, 1.648, .128), (.128, 1.645, .063), (.133, 1.645, -.010), (.098, 1.645, -.110), (0, 1.645, -.140)]]
NECK = [(0, .094), (.052, .086), (.088, .036), (.089, -.035), (.055, -.083), (0, -.086)]
MIRROR = (lambda p: p, lambda p: (-p[0], p[1], p[2]))
# The faces of faces.png. jaw: its corner; chin: half the flat of the chin; nose: height and depth of its tip, half its width;
# mouth: three points and three widths; brow: inner end, peak, tail and thickness; low: the cheek beside the chin.
FACES = {
    '': dict(jaw=(.110, 1.562, .024), chin=.034, nose=(1.625, .2335, .024)),
    '1': dict(jaw=(.128, 1.546, .031), chin=.058, nose=(1.620, .239, .031), mouth=((-.042, 1.568), (0, 1.5675), (.042, 1.568)), brow=((.027, 1.713), (.095, 1.716), (.115, 1.713), .017), cheek=.100),
    '2': dict(jaw=(.101, 1.562, .028), chin=.025, nose=(1.618, .228, .019), mouth=((-.034, 1.568), (.021, 1.573), (.070, 1.600)), brow=((.030, 1.712), (.092, 1.734), (.118, 1.722), .012), other=((.030, 1.706), (.090, 1.717), (.116, 1.710))),
    '3': dict(jaw=(.120, 1.555, .030), chin=.043, nose=(1.616, .247, .033), mouth=((-.033, 1.5625), (0, 1.5615), (.033, 1.5625)), brow=((.025, 1.707), (.096, 1.716), (.115, 1.713), .016), beard=True),
    '4': dict(jaw=(.108, 1.560, .025), chin=.034, nose=(1.624, .228, .021), mouth=((-.043, 1.573), (0, 1.568), (.047, 1.585)), brow=((.029, 1.710), (.091, 1.720), (.114, 1.711), .013), stubble=True),
    '5': dict(jaw=(.117, 1.550, .027), chin=.046, nose=(1.609, .247, .027), mouth=((-.042, 1.564), (0, 1.565), (.042, 1.564)), brow=((.031, 1.709), (.090, 1.717), (.114, 1.710), .009), marks=True),
    '6': dict(jaw=(.128, 1.566, .040), chin=.026, nose=(1.625, .222, .025), mouth=((-.044, 1.579), (0, 1.569), (.052, 1.589)), brow=((.032, 1.712), (.090, 1.723), (.115, 1.714), .012), round=1)}
SMILE = dict(mouth=((-.043, 1.574), (0, 1.567), (.053, 1.587)), brow=((.031, 1.712), (.091, 1.725), (.114, 1.716), .009), her=True)
FACES.update({
    'w': dict(jaw=(.103, 1.566, .039), chin=.026, nose=(1.621, .231, .021), **SMILE),
    'w1': dict(jaw=(.118, 1.568, .044), chin=.024, nose=(1.625, .222, .023), round=.7, **SMILE),
    'w2': dict(jaw=(.106, 1.558, .034), chin=.036, nose=(1.613, .238, .023), marks=True, **SMILE)})
def head():
    g = Geo(); sweep(g, [both(r) for r in SKULL], 'skin', ('skin', None)); ear(g); return g
def neck():
    g = Geo(); sweep(g, [both([(x, y, z) for x, z in NECK]) for y in (1.575, 1.425)] + [both([(x * 1.22, 1.360, z * 1.22) for x, z in NECK])], 'skin'); return g     # wide below, inside every neckline
def lower(jaw, chin, cheek=.080, **_):
    """The edge of the lower face and that of the jaw under it: half lines from the middle of the chin to the back."""
    x, y, z = jaw; f = x / .110; side = (.092 * f, y - .016, z + .048)
    return [(0, 1.560, .189), (chin, 1.560, .177), (max(cheek, chin + .040), 1.572, .148), side, jaw, (.088, 1.570, -.050), (0, 1.570, -.080)], [(0, 1.509, .179), (chin, 1.509, .172), (chin + .025 * f, 1.521, .157), side]
def jaw(o):
    """The lower half of a face with the throat and the nose."""
    g = Geo(); c = (0, 1.68, .02); S, B = lower(**o); rows = [SKULL[-1], S]; r = o.get('round')
    if r: rows.insert(1, [(0, 1.604, .190), (.036, 1.604, .177), (.092 + .010 * r, 1.606, .138), (.126 + .014 * r, 1.606, .080), (.130 + .012 * r, 1.606, .010), (.093, 1.606, -.075), (0, 1.606, -.110)])
    sweep(g, [both(q) for q in rows], 'skin')
    T = ((0, 1.474, .0960), (.050, 1.478, .0880), (.0890, 1.506, .038), (.0900, 1.556, -.034))
    for m in MIRROR:
        s, b, t = [m(p) for p in S], [m(p) for p in B], [m(p) for p in T]
        for i in range(3): facet(g, (s[i], s[i + 1], b[i + 1], b[i]), 'skin', c)
        # Under the jaw to the throat, darker.
        for q in ((b[0], b[1], t[1], t[0]), (b[1], b[2], t[1]), (b[2], b[3], t[2], t[1]), (b[3], s[4], t[3], t[2])): facet(g, q, 'skind', (0, 1.60, .06))
        u = [(x * .98, y, z - .003) for x, y, z in (s[4], (t[3][0], 1.574, t[3][2]), t[2], b[3])]
        for q in ((u[0], u[1], u[2]), (u[0], u[2], u[3])): poly(g, 'skind', q, out=(0, 0, -1))     # seen from behind
    e = S[4:]; poly(g, 'skind', e + [(-x, y, z) for x, y, z in reversed(e[:-1])], out=(0, -1, 0))
    if o.get('stubble'):
        # The skin below a line from the ears round the mouth is darker.
        up, low = g, []
        for (x0, y0), (x1, y1) in (((0, 1.538), (.034, 1.538)), ((.034, 1.538), (.078, 1.562)), ((.078, 1.562), (.127, 1.628))):
            for m in (1, -1): d, up = parted(up, (m * x0, y0, 0), (m * (y0 - y1), x1 - x0, 0)); low.append(d)
        for d in low: merge(up, d, dict(skin='stub', skind='stubd'))
        g = up
    # The nose: a wedge with a narrow ridge and a darker triangle underneath.
    y, z, w = o['nose']; k = w / .024; b, t, w, v = (.0062 * k, 1.674, .1835), (.0068 * k, y, z), (w, y - .0045, .183), (0, y - .026, .194); n = MIRROR[1]; a = (0, 1.63, .17)
    poly(g, 'skin', (b, t, n(t), n(b)), out=(0, 0, 1))
    for m in MIRROR: poly(g, 'skin', (m(b), m(t), m(w)), away=a); poly(g, 'skind', (m(t), m(w), v), away=a)
    poly(g, 'skind', (t, n(t), v), away=a); return g
def beard(g, o, out):
    """One block round the jaw from ear to ear, open at the mouth, and a moustache."""
    (x, y, z), chin = o['jaw'], o['chin']; h = .010; F = lambda x, y, d=h: (x, y, out(x, y) + d)
    U = [F(0, 1.543), F(.050, 1.543), F(.080, 1.576), (.119, 1.612, .110), (.139, 1.655, .046)]
    M = [(0, 1.500, .194), (chin + .006, 1.500, .186), (chin + .036, 1.513, .166), (x * .84 + .012, y - .022, z + .052), (x + .012, y + .002, z)]
    B = [(0, 1.468, .100), (.052, 1.470, .092), (.080, 1.488, .060), (.096, 1.500, .040), (.101, 1.548, -.026)]
    I = [F(0, 1.549, -.003), F(.046, 1.549, -.003), F(.076, 1.580, -.003), (.108, 1.618, .106), (.124, 1.660, .046)]; c = (0, 1.60, .02)
    for m in MIRROR:
        rows = [[m(p) for p in r] for r in (I, U, M, B)]
        for k, (a, b) in enumerate(zip(rows, rows[1:])):
            for i in range(4): facet(g, (a[i], a[i + 1], b[i + 1], b[i]), ('hairm', 'hair', 'hairm')[k], (0, 1.45, .02) if k == 0 else c)
        poly(g, 'hairm', [r[-1] for r in rows], out=(0, 0, -1))
        s = [F(0, 1.602, .012), F(.052, 1.596, .011), F(.080, 1.568, .009), F(.050, 1.573, .011), F(0, 1.577, .013)]; s = [m(p) for p in s]
        facet(g, (s[0], s[1], s[3], s[4]), 'hair', c); poly(g, 'hair', s[1:4], out=(0, 0, 1))
        for i in range(4): p, q = s[i], s[i + 1]; poly(g, 'hairm', (p, q, (q[0], q[1], q[2] - .016), (p[0], p[1], p[2] - .016)), away=m((.04, 1.586, .19)))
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

# His eye on the right of a front view; the other is its mirror image. rob chose them (B1823): two plain dark ovals, no whites and no
# lid over them, under calm brows.
EYE = [(.0560, 1.6740), (.0670, 1.6800), (.0780, 1.6740), (.0670, 1.6680)]   # the skin it lies on
LOOK, IRIS, PUPIL = (.0670, 1.6740), (.0112, .0178), (.0050, .0080)
LID = (.0195, .0250)                    # covers it wherever it looks (gaze() in public/person-model.js)
def oval(w, h, n=10, top=1.0):
    """An upright oval, its top cut flat where the lid lies over it."""
    full = lambda t: math.copysign(abs(t) ** .8, t)     # a little fuller than an ellipse
    pts = [(w * full(math.sin(2 * math.pi * (i + .5) / n)), h * full(math.cos(2 * math.pi * (i + .5) / n))) for i in range(n)]
    return [(x, min(y, h * top)) for x, y in pts]
def plane(out):
    """How the skin lies under the eye: its height in the inner corner, its slope and the lift that clears it."""
    a, b = (.043, out(.043, 1.677)), (.107, out(.107, 1.677)); slope = (b[1] - a[1]) / (b[0] - a[0])     # the eye lies flat, turned a little outwards
    flat = lambda x, y: a[1] + (abs(x) - a[0]) * slope
    return slope, flat, max(out(x, y) - flat(x, y) for x, y in EYE) + .0022
def face(o, out):
    """Brows and mouth, and what else a face has of its own. The game moves them with a mood (B1293, public/face-art.js):
    each brow whole, the mouth by the points of its line, five of them (the smirk has six)."""
    g = Geo()
    if 'brow' not in o:
        for m in (1, -1): band(g, 'hairb', [(m * .0300, 1.7110), (m * .0620, 1.7215), (m * .0960, 1.7205), (m * .1130, 1.7090)], [(m * .0310, 1.6975), (m * .0630, 1.7075), (m * .0950, 1.7090), (m * .1120, 1.7050)], out, .008)
        ribbon(g, 'mouth', [(-.0350, 1.5690), (0, 1.5695), (.0230, 1.5735), (.0460, 1.5810), (.0610, 1.5920), (.0685, 1.6020)], [.0050, .0074, .0080, .0080, .0078, .0060], out, .0032); return g
    a, b, c, w = o['brow']
    for m, (a, b, c) in ((1, (a, b, c)), (-1, o.get('other', (a, b, c)))):
        pts = (a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .003), b, (min(c[0], .109), c[1])); q = [w * k / 2 for k in (.95, 1, .9, .45)]
        band(g, 'hairb', [(m * x, y + h) for (x, y), h in zip(pts, q)], [(m * x, y - h) for (x, y), h in zip(pts, q)], out, .008 if w > .010 else .005)
    if o.get('beard'): beard(g, o, out)
    a, b, c = o['mouth']; via = lambda t: tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * (2 * q - (p + r) / 2) + t * t * r for p, q, r in zip(a, b, c))
    line = [via(t) for t in (0, .25, .5, .75, 1)]
    if o.get('her'): ribbon(g, 'lip', [(x, y - .0045) for x, y in line[1:4]], [.004, .009, .004], out, .0026)
    ribbon(g, 'mouth', line, [.0045, .0070, .0076, .0072, .0050], out, .0036)
    if o.get('marks'):
        for m in (1, -1): ribbon(g, 'crease', [(m * .104, 1.636), (m * .080, 1.612), (m * .070, 1.584)], [.0015, .0070, .0015], out, .0022)
    if o.get('her'):
        slope, flat, lift = plane(out); lash = (((.010, .006), (.012, .001), (.024, .011)), ((.0105, .002), (.0105, -.003), (.025, .004)))
        for m in (1, -1):
            for t in lash: poly(g, 'lid', [(m * (LOOK[0] + x), LOOK[1] + y, flat(LOOK[0] + x, 0) + lift + .0030) for x, y in t], out=(0, 0, 1))
    return g
def eyes(out):
    slope, flat, lift = plane(out)
    # The lids of a blink cover the whole eye, with the lashes across them.
    lids = Geo(); rim = [(LOOK[0] + x, LOOK[1] + y) for x, y in oval(*LID, 8)]
    for m in (1, -1):
        big = [(m * x, y, flat(x, y) + lift + .0062) for x, y in rim]
        poly(lids, 'skin', big, out=(0, 0, 1)); c = mid(big) - Vector((0, 0, .02))
        for i in range(len(big)): j = (i + 1) % len(big); p, q = big[i], big[j]; poly(lids, 'skin', (p, q, (q[0], q[1], q[2] - .014), (p[0], p[1], p[2] - .014)), away=c)
        lash = [(.0505, 1.6715), (.0600, 1.6665), (.0740, 1.6665), (.0835, 1.6715)]
        for (x0, y0), (x1, y1) in zip(lash, lash[1:]): poly(lids, 'lid', [(m * x, y, flat(x, y) + lift + .0080) for x, y in ((x0, y0 - .003), (x1, y1 - .003), (x1, y1 + .003), (x0, y0 + .003))], out=(0, 0, 1))
    disc = lambda pts, d: [(x, y, x * slope + d) for x, y in pts]
    iris, pupil = Geo(), Geo()
    poly(iris, 'iris', disc(oval(*IRIS, 12), .0022), out=(0, 0, 1)); poly(pupil, 'pupil', disc(oval(*PUPIL, 8), .0042), out=(0, 0, 1))
    at = Vector((LOOK[0], LOOK[1], flat(*LOOK) + lift))
    return lids, iris, pupil, {'eye': at, 'look': at + Vector((.01, 0, .01 * slope))}

# ----------------------------------------------------------------------------------------------------------------- the file
def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    skull, faces = head(), {}
    for k, kind in FACES.items():
        low = jaw(kind); skin = Geo(); merge(skin, skull); merge(skin, low); out = ground(skin); faces['jaw' + k] = low; faces['face' + k] = face(kind, out)
        if not k: lids, iris, pupil, at = eyes(out)
    pieces = dict(head=skull, neck=neck(), **faces, lids=lids, iris=iris, pupil=pupil, **people_hair.hair(), **people_hair.gear(), **wear.wear())
    turn = lambda v: Vector((-v[0], v[2], v[1]))
    for g in pieces.values(): g.verts = [turn(v) for v in g.verts]
    made = kit.objects_by_material({k + '_': g for k, g in pieces.items()})
    for k, v in at.items(): e = bpy.data.objects.new('at_' + k, None); e.location = turn(v); bpy.context.scene.collection.objects.link(e); made.append(e)
    for ob in made:
        if ob.data: ob.data.materials.clear()     # the colours are the game's
    kit.export(made, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']), 1 / 8192)     # it stands 2.05 high
    print('B1823 STATS', json.dumps({**{k: tri_count(g) for k, g in pieces.items()}, 'triangles': sum(tri_count(g) for g in pieces.values()), 'meshes': len(made), 'bytes': os.path.getsize(o['out'])}))

if __name__ == '__main__': main()
