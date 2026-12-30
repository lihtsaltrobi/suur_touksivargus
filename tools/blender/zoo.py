# B2104: the animals of Tallinn's zoo (public/zoo-place.js), made as the wild ones of beasts.py are: a line of measures for each kind and the
# same trunk, neck, face and legs, with what only these have: humps, horns, a mane, a trunk, stripes; and a peacock. A new kind is a new
# line here, its colours in public/zoo-art.js and its enclosure in public/zoo-place.js.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/zoo.py -- --out public/models/zoo.glb
#
# The measures are those of beasts.py; besides: hump: [(share of the length, height, half length, half width)]; horns: rhino or tur; lion: a mane
# round the neck; stripes: a tiger's; rings: a tail in rings; beard: under the neck; foot pad: a round foot with nails.
#   elephant  trunk (round its root, with the head) and trunk2 (round the middle of it), its ears and tusks with the head
#   peacock   body, neck, leg (the right one), train (folded), fan (spread)
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from machines import hull
from hand import pack
from animals import ball
from wildlife import eye, plate, spike
import beasts as B
from beasts import ring, tube, bend, OCT, AREA, X

CAT = dict(muz=(.60, .55, .56, .42, .42, .44), foot=('paw', .15), whisk=0)
KINDS = {
    'jaakaru': dict(l=1.50, h=1.20, r=1.24, d=.74, w=.62, waist=.94, neck=(.42, .05, .22, .18), head=(.44, .28, .28), down=.14, muz=(.48, .64, .60, .50, .46, .42), ear=(.07, .045, .60, 'round'), leg=(.155, .100), joints=(.36, .34), foot=('paw', .24), tail=[(0, 0, .05, .05), (-.07, -.06, .025, .025)]),
    'tiiger': dict(l=1.28, h=.95, r=.95, d=.46, w=.34, waist=.80, neck=(.19, .07, .155, .130), head=(.305, .285, .29), down=.08, muz=CAT['muz'], ear=(.085, .052, .50, 'round'), leg=(.105, .054), joints=(.37, .39), foot=('paw', .15), tail=[(0, 0, .042, .042), (-.14, -.18, .036, .036), (-.32, -.42, .034, .034), (-.52, -.50, .032, .032), (-.70, -.45, .014, .014)], stripes=1, rings=1, ruff=1),
    'lovi': dict(l=1.22, h=1.04, r=.99, d=.50, w=.36, waist=.76, neck=(.20, .09, .16, .135), head=(.335, .29, .28), down=.08, muz=(.58, .60, .60, .50, .50, .42), ear=(.075, .046, .55, 'round'), leg=(.110, .056), joints=(.37, .39), foot=('paw', .15), tail=[(0, 0, .036, .036), (-.12, -.22, .026, .026), (-.28, -.48, .024, .024), (-.44, -.58, .046, .046), (-.56, -.58, .010, .010)], lion=1),
    'lovinna': dict(l=1.12, h=.94, r=.92, d=.44, w=.31, waist=.76, neck=(.19, .08, .140, .115), head=(.295, .25, .255), down=.08, muz=(.58, .60, .58, .48, .48, .42), ear=(.080, .048, .50, 'round'), leg=(.096, .050), joints=(.37, .39), foot=('paw', .14), tail=[(0, 0, .034, .034), (-.12, -.20, .024, .024), (-.28, -.44, .022, .022), (-.42, -.53, .040, .040), (-.53, -.53, .010, .010)]),
    'leopard': dict(l=.94, h=.64, r=.66, d=.31, w=.225, waist=.80, neck=(.14, .06, .100, .085), head=(.210, .190, .195), down=.06, muz=CAT['muz'], ear=(.062, .036, .50, 'round'), leg=(.072, .038), joints=(.37, .40), foot=('paw', .105), tail=[(0, 0, .032, .032), (-.12, -.13, .028, .028), (-.28, -.32, .028, .028), (-.46, -.40, .028, .028), (-.64, -.36, .014, .014)], spots=1),
    'irbis': dict(l=.88, h=.58, r=.62, d=.31, w=.24, waist=.86, neck=(.13, .07, .105, .092), head=(.180, .175, .180), down=.06, muz=(.62, .52, .56, .40, .42, .46), ear=(.045, .036, .65, 'round'), leg=(.075, .042), joints=(.36, .40), foot=('paw', .115), tail=[(0, 0, .042, .042), (-.12, -.12, .046, .046), (-.28, -.30, .050, .050), (-.48, -.40, .052, .052), (-.70, -.37, .026, .026)], spots=1, ruff=1),
    'manul': dict(l=.40, h=.255, r=.265, d=.195, w=.215, waist=1.0, neck=(.050, .030, .082, .086), head=(.100, .114, .152), down=.02, muz=(.70, .46, .48, .38, .40, .50), ear=(.030, .024, 1.05, 'round'), leg=(.040, .024), joints=(.34, .36), foot=('paw', .052), tail=[(0, 0, .030, .030), (-.09, -.06, .036, .036), (-.20, -.10, .036, .036), (-.28, -.10, .016, .016)], ruff=1, rings=1),
    'pesukaru': dict(l=.40, h=.285, r=.310, d=.190, w=.175, waist=1.0, neck=(.062, .030, .070, .066), head=(.155, .108, .135), down=.12, muz=(.50, .46, .38, .28, .26, .50), ear=(.045, .026, .42, 'round'), leg=(.036, .0155), joints=(.36, .38), foot=('paw', .050), tail=[(0, 0, .034, .034), (-.07, -.04, .050, .050), (-.14, -.08, .052, .052), (-.21, -.11, .048, .048), (-.29, -.13, .016, .016)], ruff=1, rings=1),
    'kaamel': dict(l=1.45, h=1.72, r=1.70, d=.76, w=.62, waist=.74, neck=(.66, .30, .155, .105), head=(.48, .23, .19), down=.16, muz=(.46, .78, .74, .66, .62, .30), ear=(.09, .034, .60, 'leaf'), leg=(.115, .058), joints=(.50, .46), foot=('paw', .21), tail=[(0, 0, .035, .035), (-.06, -.22, .022, .022), (-.07, -.44, .040, .040), (-.06, -.56, .008, .008)], hump=[(.20, .36, .19, .15), (-.18, .38, .20, .16)], beard=1),
    'ninasarvik': dict(l=2.10, h=1.52, r=1.50, d=.98, w=.86, waist=.94, neck=(.44, -.12, .34, .27), head=(.80, .40, .34), down=.30, muz=(.46, .74, .70, .60, .54, .34), ear=(.19, .070, .45, 'leaf'), leg=(.195, .118), joints=(.42, .40), foot=('pad', .30), tail=[(0, 0, .035, .035), (-.06, -.30, .020, .020), (-.06, -.52, .030, .030), (-.06, -.60, .006, .006)], horns='rhino'),
    'elevant': dict(l=2.55, h=2.85, r=2.62, d=1.62, w=1.40, waist=.96, neck=(.42, .16, .52, .40), head=(.90, 1.02, .78), down=.05, muz=(.60, .5, .5, .3, .3, .3), ear=(.1, .05, .5, 'leaf'), leg=(.310, .205), joints=(.46, .43), foot=('pad', .46), tail=[(0, 0, .06, .06), (-.10, -.55, .035, .035), (-.11, -1.10, .055, .055), (-.11, -1.28, .010, .010)], elephant=1),
    'tur': dict(l=.98, h=.98, r=1.00, d=.52, w=.38, waist=.86, neck=(.23, .22, .150, .110), head=(.31, .175, .145), down=.42, muz=(.45, .74, .68, .58, .56, .36), ear=(.115, .036, .95, 'leaf'), leg=(.078, .031), joints=(.48, .45), foot=('hoof', .040), tail=[(0, 0, .035, .030), (-.07, -.03, .022, .018), (-.11, -.07, .008, .008)], horns='tur', beard=1),
}
# ---- A round foot: a slab a little wider than the leg, nails in front.
old_foot = B.foot
def foot(g, s, y, z, r):
    if s['foot'][0] != 'pad': return old_foot(g, s, y, z, r)
    k = s['foot'][1] / 2
    def at(q, h, w): return [(math.cos(a) * w, y + q + math.sin(a) * w, z + h) for a in (math.pi / 4 * i + math.pi / 8 for i in range(8))]
    hull(g, [at(0, r * .95, r * 1.12), at(.01, k * .34, k * .98), at(.015, 0, k * 1.04)], 'sock', ('sock', 'sock'))
    for m in (-1, 0, 1): c = (m * k * .52, y + .015 + k * (1.0 if not m else .86), z + k * .17); ball(g, 'hoof', c, (k * .20, k * .10, k * .17), 5, 3)
B.foot = foot
# ---- What only these have.
def humps(g, s):
    for t, high, long, wide in s['hump']:
        y, top = t * s['l'], s['h'] - .06 * s['d']
        hull(g, [ring((0, y, top - .10 + high * u), Vector((0, 1, 0)), wide * k, long * k) for u, k in ((0, 1.12), (.45, 1.0), (.80, .74), (1.02, .34))], 'mane', ('mane', 'mane'))
def side(s, t, h):       # half the trunk's width at a share of its length and a height, as trunk() of beasts.py has its rings
    H, R, D, W, k = s['h'], s['r'], s['d'], s['w'] / 2, s['waist']; low = R - D * k
    rows = ((-.50, R - .20 * D, R - .55 * D * k, .36), (-.41, R - .03 * D, R - .90 * D * k, .80), (-.17, (R + H) / 2 - .05 * D, low, .90), (.07, R * .3 + H * .7 - .03 * D, (low + (H - D) * 2) / 3, 1), (.29, H, H - D, .96), (.41, H - .10 * D, H - .92 * D, .76), (.50, H - .30 * D, H - .74 * D, .44))
    i = max(j for j in range(len(rows) - 1) if rows[j][0] <= t); a, b = rows[i], rows[i + 1]; u = (t - a[0]) / (b[0] - a[0]); top, bot, w = (a[j] + (b[j] - a[j]) * u for j in (1, 2, 3))
    q = min(.98, abs(h - (top + bot) / 2) / ((top - bot) / 2)); return W * w * (1 - .26 * q / .74 if q < .74 else .74 * (1 - q) / .26), top, bot
def stripes(g, s):
    L = s['l']
    for m in (1, -1):
        for j in range(10):
            t = -.40 + .083 * j; _, top, bot = side(s, t, 0); D = top - bot; w = .017 * L * (1 + .3 * (j % 2)); hs = [top - D * q for q in (.10, .30, .50, .62 + .10 * (j % 3))]; k = (.35, 1.0, .9, .1); lean = (0, .006 * L, .014 * L, .004 * L)
            P = lambda y, h: g.add((m * (side(s, y / L, h)[0] + .006), y, h)); rows = [(P(t * L + e - w * q, h), P(t * L + e + w * q, h)) for h, q, e in zip(hs, k, lean)]
            for a, b in zip(rows, rows[1:]): g.face((a[0], a[1], b[1], b[0]), 'spot', out=(m, 0, .2))
def mane(g, s):
    n = s['neck']; e = Vector((0, n[0], n[1])); d = e.normalized(); u = Vector((0, -d.z, d.y)); D, W = s['d'], s['w']
    rows = [ring(-d * (.26 * D) - u * (.10 * D), u, .46 * W, .40 * D), ring(-u * (.10 * D), u, .66 * W, .62 * D), ring(e * .62 - u * (.05 * D), u, .74 * W, .64 * D), ring(e * 1.02, u, .66 * W, .50 * D), ring(e * 1.34, u, .47 * W, .34 * D)]
    hull(g, rows, lambda k, i: 'mane' if k < 2 else 'ruff', ('mane', 'ruff'))
def beard(g, s):
    n = s['neck']; e = Vector((0, n[0], n[1])); d = e.normalized(); u = Vector((0, -d.z, d.y)); camel = s['h'] > 1.2
    if camel:
        for t, k in ((.18, 1.0), (.40, .95), (.62, .85), (.84, .7)): q = e * t - u * (.19 * (1 - t) * s['d'] + n[2] * .8); spike(g, 'mane', q + d * .06, q - u * (.16 * k) - d * .05, .065 * k, 4)
def horns(g, s, tip):
    f, u = bend(-s['down']); L, H, W = s['head'][0], s['head'][1] / 2, s['head'][2] / 2
    if s['horns'] == 'rhino':
        q = f * (L * .86) + u * (H * .36); tube(g, 'horn', [q - u * .05, q + u * .16 + f * .035, q + u * .36 + f * .045, q + u * .52 - f * .01], (.095, .068, .040, .006), n=6)
        q = f * (L * .60) + u * (H * .66); tube(g, 'horn', [q - u * .05, q + u * .10 + f * .01, q + u * .25 - f * .01], (.080, .050, .006), n=6)
    else:                # a tur's: thick, round and back, the tips in again
        for m in (1, -1):
            o = lambda a, b, c: f * b + u * (H * .7 + c) + X * (m * a)
            tube(g, 'horn', [o(.040, .01, -.03), o(.080, -.02, .10), o(.180, -.10, .185), o(.275, -.24, .160), o(.300, -.36, .050), o(.260, -.44, -.070)], (.050, .048, .044, .036, .024, .006), n=6)
        spike(g, 'mane', tip * .80 - u * (H * .55), tip * .72 - u * (H * 1.9), .028, 4)
def elephant_head(p, at, s):
    """The skull high and broad, ears as big as a door leaf, tusks; the trunk hangs from its root in two pieces."""
    g = p['head'] = Geo(); F, U = Vector((0, 1, 0)), Vector((0, 0, 1)); r = lambda y, z, w, h: ring((0, y, z), U, w, h)
    hull(g, [r(-.22, .02, .33, .40), r(.02, .10, .42, .56), r(.28, .10, .41, .56), r(.50, .02, .33, .44), r(.64, -.10, .23, .30)], lambda k, i: 'cap' if AREA[i] == 'back' else 'chin' if AREA[i] == 'belly' else 'cheek', ('neck', 'cheek'))
    hull(g, [r(.18, -.40, .15, .16), r(.42, -.46, .12, .12), r(.60, -.46, .05, .06)], 'chin', ('chin', 'chin'))
    eye(g, (.375, .40, .14), .036, (1, .30, .10))
    for m in (1, -1):
        tube(g, 'glint', [(m * .20, .50, -.30), (m * .27, .78, -.50), (m * .29, 1.02, -.52), (m * .26, 1.20, -.42)], (.060, .052, .038, .006), n=6)
        # An ear: a thin leaf from the back of the skull, out and down, the lower corner to a point.
        pts = [(.36, .02, .44), (.66, -.12, .62), (1.00, -.24, .46), (1.10, -.30, .06), (.94, -.26, -.36), (.66, -.14, -.74), (.46, -.02, -.60), (.38, .06, -.20)]
        c = Vector((m * .70, -.10, .0)); front = [g.add((m * x, y + .02, z)) for x, y, z in pts]; back = [g.add((m * x, y - .02, z)) for x, y, z in pts]; k = g.add(c + F * .05); q = g.add(c - F * .06)
        for i in range(len(pts)):
            j = (i + 1) % len(pts); g.face((front[i], front[j], k), 'inner', out=F); g.face((back[i], back[j], q), 'ear', out=-F); g.face((front[i], back[i], back[j], front[j]), 'ear', away=c)
    at['trunk'] = (0, .58, -.12); at['trunk2'] = (0, .16, -.80); at['nose'] = (0, .66, -.5)
    t = lambda rows, name, caps: hull(p.setdefault(name, Geo()), [ring((0, y, z), Vector((0, .97, .24)), w, h) for y, z, w, h in rows], lambda k, i: 'trunk' if (k + (name == 'trunk2')) % 2 else 'crease', caps)
    t([(-.03, .10, .19, .21), (.06, -.18, .165, .175), (.11, -.45, .140, .145), (.15, -.66, .122, .125), (.16, -.84, .112, .115)], 'trunk', ('trunk', 'trunk'))
    t([(0, .06, .112, .115), (-.01, -.20, .100, .100), (-.02, -.44, .088, .088), (0, -.66, .078, .076), (.05, -.82, .070, .066)], 'trunk2', ('trunk', 'inner'))
def beast(s):
    q = dict(s); humped = q.pop('hump', None); spotted = q.get('spots')
    if q.get('elephant'):
        q.update(muz=(.46, .52, .52, .36, .36, .46))
    p, at = B.beast(q)
    if humped: humps(p['body'], s)
    if s.get('stripes'): stripes(p['body'], s)
    if s.get('lion'): mane(p['neck'], s)
    if s.get('beard'): beard(p['neck'], s)
    if s.get('horns'): horns(p['head'], s, Vector(at['nose']))
    if s.get('elephant'): elephant_head(p, at, s)
    if s.get('rings'):       # the tail anew, every other ring in the tip's colour
        g = p['tail'] = Geo(); pts = [Vector((0, y, z)) for y, z, _, _ in s['tail']]; fine = []
        for i in range(len(pts) - 1):
            for t in (0, .5): a, b = s['tail'][i], s['tail'][i + 1]; fine.append((pts[i].lerp(pts[i + 1], t), a[2] + (b[2] - a[2]) * t))
        fine.append((pts[-1], s['tail'][-1][2])); rows = []
        for i, (c, w) in enumerate(fine): d = (fine[min(i + 1, len(fine) - 1)][0] - fine[max(i - 1, 0)][0]).normalized(); rows.append(ring(c, Vector((0, d.z, -d.y)), w, w))
        n = len(rows) - 2; hull(g, rows, lambda k, i: 'tailtip' if k % 2 and k > 0 or k == n else 'tail', ('tail', 'tailtip'))
    return p, at
def peacock():
    p = {}; at = {}; U = lambda a: Vector((0, -math.sin(a), math.cos(a)))
    g = p['body'] = Geo(); hull(g, [ring((0, y, z), U(.12), w, h) for y, z, w, h in ((-.24, .47, .045, .045), (-.14, .47, .105, .100), (.02, .45, .130, .130), (.15, .47, .110, .115), (.22, .52, .070, .075))], lambda k, i: 'back' if AREA[i] in ('back',) else 'wing' if AREA[i] == 'side' and k < 3 else 'breast', ('back', 'breast'))
    at['neck'] = (0, .17, .52); g = p['neck'] = Geo(); hull(g, [ring((0, y, z), Vector((0, -.95, .3)), w, w) for y, z, w in ((-.03, -.05, .075), (.05, .10, .050), (.06, .26, .036), (.055, .38, .032))], 'breast', ('breast', 'breast'))
    hull(g, [ring((0, y, z), Vector((0, 0, 1)), w, h) for y, z, w, h in ((.015, .41, .024, .024), (.05, .42, .036, .036), (.095, .41, .026, .025))], lambda k, i: 'breast', ('breast', 'breast')); spike(g, 'beak', (0, .09, .412), (0, .150, .400), .014, 4); eye(g, (.031, .065, .425), .009)
    for m in (1, -1): plate(g, 'glint', [(m * .035, .045, .440), (m * .034, .085, .432), (m * .035, .070, .452)], .003)
    for k in range(5): a = (k - 2) * .30; t = Vector((0, .030 - math.sin(a) * .07, .455 + math.cos(a) * .075)); spike(g, 'ink', (0, .04, .445), t, .0035); ball(g, 'eyespot', t, (.006, .010, .010), 5, 3)
    at['leg'] = (.055, .0, .36); g = p['leg'] = Geo(); tube(g, 'thigh', [(0, 0, .02), (0, -.01, -.10)], (.040, .024), n=5); tube(g, 'leg', [(0, -.01, -.10), (0, .01, -.34)], (.013, .011), n=4)
    for q in ((-.035, .075), (0, .090), (.035, .075), (0, -.045)): tube(g, 'leg', [(0, .01, -.345), (q[0], .01 + q[1], -.355)], (.011, .004), n=3)
    # The train: a long low cloak of feathers with eyes behind it.
    at['train'] = (0, -.16, .50); g = p['train'] = Geo(); hull(g, [ring((0, y, z), Vector((0, .1, 1)), w, h) for y, z, w, h in ((.10, .0, .070, .055), (-.15, -.02, .115, .055), (-.55, -.16, .150, .050), (-.95, -.30, .140, .035), (-1.22, -.36, .070, .015))], lambda k, i: 'train' if (k + i) % 3 else 'wingtip', ('train', 'train'))
    for j in range(16): y = -.30 - .055 * j; m = 1 if j % 2 else -1; w = (.035 + .05 * ((j * 7) % 3) / 2); z = .036 - (-y - .15) * .33 + (.010 if j < 8 else .012); ball(g, 'eyespot', (m * w, y, z), (.024, .032, .012), 6, 3); ball(g, 'ink', (m * w, y, z + .008), (.010, .014, .008), 5, 3)
    # The same spread to a wheel: two rows of feathers, each with its eye.
    g = p['fan'] = Geo(); n = 21
    for row, (r0, r1, wide, back) in enumerate(((.05, 1.12, .125, 0), (.05, .82, .105, .030))):
        for i in range(n - row):
            a = (i + row * .5) / (n - 1) * math.pi * 1.06 - math.pi * .03; d = Vector((math.cos(a), 0, math.sin(a))); s = Vector((-d.z, 0, d.x)); c = Vector((0, .02 + back, .02)); lean = Vector((0, -.22, 0))
            q = lambda t, w: c + d * t + s * w + lean * (t * t); pts = [q(r0, .008), q(r1 * .72, wide * .42), q(r1 * .94, wide * .46), q(r1, 0), q(r1 * .94, -wide * .46), q(r1 * .72, -wide * .42), q(r0, -.008)]
            i0 = [g.add(v + Vector((0, .003, 0))) for v in pts]; i1 = [g.add(v - Vector((0, .003, 0))) for v in pts]; g.face(i0, 'train' if i % 2 else 'wingtip', out=(0, 1, 0)); g.face(i1, 'shaft', out=(0, -1, 0))
            for k, (t, w, area) in enumerate(((.86, .040, 'eyespot'), (.86, .020, 'ink'))): e = [q(r1 * t + math.sin(b) * w * 1.25, math.cos(b) * w) + Vector((0, .007 + .004 * k, 0)) for b in (math.pi / 3 * j for j in range(6))]; g.face([g.add(v) for v in e], area, out=(0, 1, 0))
    return p, at

def main():
    o = {'out': 'public/models/zoo.glb'}; a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for k, v in zip(a[::2], a[1::2]): o[k.strip('-')] = v
    for q in list(bpy.data.objects): bpy.data.objects.remove(q)
    made = {**{k: beast(s) for k, s in KINDS.items()}, 'paabulind': peacock()}
    objs = lib.objects_by_material({f'{k}_{piece}_': g for k, (p, _) in made.items() for piece, g in p.items()})
    for ob in objs: ob.data.materials.clear()
    for k, (_, at) in made.items():
        for joint, v in at.items(): e = bpy.data.objects.new(f'at_{k}_{joint}', None); e.location = v; bpy.context.scene.collection.objects.link(e); objs.append(e)
    # Steps of .15 mm: an elephant's back is higher than the 3.27 m that steps of .1 reach.
    lib.export(objs, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']), .00015)
    print('B2104 STATS', json.dumps({**{k: sum(tri_count(g) for g in p.values()) for k, (p, _) in made.items()}, 'bytes': os.path.getsize(o['out'])}))
if __name__ == '__main__': main()
