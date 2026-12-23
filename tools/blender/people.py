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
    sweep(g, [both([(x, y, z) for x, z in NECK]) for y in (1.575, 1.425)] + [both([(x * 1.22, 1.360, z * 1.22) for x, z in NECK])], 'skin')     # wide below, inside every neckline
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
def face(skin):
    out = ground(skin); g = Geo()
    a, b = (.043, out(.043, 1.677)), (.107, out(.107, 1.677)); slope = (b[1] - a[1]) / (b[0] - a[0])     # the eye lies flat, turned a little outwards
    flat = lambda x, y: a[1] + (abs(x) - a[0]) * slope
    n = Vector((-slope, 0, 1)).normalized(); lift = max(out(x, y) - flat(x, y) for x, y in EYE) + .0022
    for m in (1, -1): band(g, 'hairb', [(m * .0300, 1.7110), (m * .0620, 1.7215), (m * .0960, 1.7205), (m * .1130, 1.7090)], [(m * .0310, 1.6975), (m * .0630, 1.7075), (m * .0950, 1.7090), (m * .1120, 1.7050)], out, .008)
    ribbon(g, 'mouth', [(-.0350, 1.5690), (0, 1.5695), (.0230, 1.5735), (.0460, 1.5810), (.0610, 1.5920), (.0685, 1.6020)], [.0050, .0074, .0080, .0080, .0078, .0060], out, .0032)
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
    return g, lids, iris, pupil, {'eye': at, 'look': at + Vector((.01, 0, .01 * slope))}

# ----------------------------------------------------------------------------------------------------------------- the file
# The pieces that are made once and mirrored for the other side.
SIDED = ('arm', 'fore', 'hand', 'thigh', 'shin', 'shoe', 'iris', 'pupil')
def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    skin = head(); look, lids, iris, pupil, at = face(skin)
    pieces = dict(head=skin, face=look, lids=lids, iris=iris, pupil=pupil, **people_hair.hair(), **people_hair.gear(), **wear.wear())
    turn = lambda v: Vector((-v[0], v[2], v[1]))
    for g in pieces.values(): g.verts = [turn(v) for v in g.verts]
    made = kit.objects_by_material({k + '_': g for k, g in pieces.items()})
    for k, v in at.items(): e = bpy.data.objects.new('at_' + k, None); e.location = turn(v); bpy.context.scene.collection.objects.link(e); made.append(e)
    for ob in made:
        if ob.data: ob.data.materials.clear()     # the colours are the game's
    kit.export(made, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']), 1 / 8192)     # it stands 2.05 high
    print('B1823 STATS', json.dumps({**{k: tri_count(g) for k, g in pieces.items()}, 'triangles': sum(tri_count(g) for g in pieces.values()), 'meshes': len(made), 'bytes': os.path.getsize(o['out'])}))

if __name__ == '__main__': main()
