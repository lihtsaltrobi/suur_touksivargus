# B2100: the birds one watches (public/birds-rules.js), made in Blender from one table: a line of measures for each kind, in the flat
# facets of the other animals (wildlife.py). A new kind is a new line here, its colours in public/birds-art.js and its places in
# public/birds-rules.js.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/birds.py -- --out public/models/birds.glb
#
# A mesh is <kind>_<piece>_<area>; pieces: body (standing, or on the water for the swimmers), fly (stretched out, without wings), wing (the
# right one, stretched to the side round its shoulder), and an empty at_<kind>_wing for that shoulder. Metres; Blender x to the right, +y
# forwards, z up, the ground (or the water) at z = 0; the game has -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector, Matrix
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from machines import hull
from hand import pack
from wildlife import eye, plate

# l d w: the trunk's length, depth and width; up: how much it rises to the front (radians); leg: the height of its belly over the ground (a
# swimmer's is below the water, a negative one); neck: its bends from the front of the trunk, (forwards, up, half width) each; head: length,
# height, width; beak: length, thickness at its root, how far the tip bends down; tail: length, width, thickness; span: a wing's length;
# chord: its breadth at the shoulder; tip: broad (fingers), round or sharp; thin: the leg's half thickness; back: legs trail in flight.
KINDS = {
    'vares': dict(l=.30, d=.145, w=.13, up=.30, leg=.095, neck=[(.03, .035, .046)], head=(.095, .072, .062), beak=(.058, .030, .008), tail=(.17, .085, .012), span=.46, chord=.19, tip='broad', thin=.006),
    'kajakas': dict(l=.36, d=.155, w=.15, up=.10, leg=.10, neck=[(.035, .055, .048)], head=(.105, .078, .068), beak=(.062, .024, .012), tail=(.13, .10, .012), span=.68, chord=.17, tip='sharp', thin=.006, web=1),
    'part': dict(l=.36, d=.17, w=.19, up=.06, leg=-.055, neck=[(.02, .07, .040), (.035, .115, .034)], head=(.115, .075, .062), beak=(.058, .020, -.002), tail=(.10, .09, .018), span=.42, chord=.135, tip='sharp', thin=.006, flat=1),
    'luik': dict(l=.82, d=.34, w=.38, up=.05, leg=-.10, neck=[(.10, .02, .085), (.13, .22, .062), (.06, .44, .050), (.09, .60, .045)], head=(.18, .105, .085), beak=(.10, .042, .010), tail=(.18, .15, .03), span=1.10, chord=.30, tip='round', thin=.014, flat=1, knob=1),
    'toonekurg': dict(l=.50, d=.24, w=.22, up=.30, leg=.44, neck=[(.04, .08, .058), (.045, .22, .040), (.07, .33, .034)], head=(.115, .070, .060), beak=(.20, .030, .006), tail=(.11, .10, .02), span=1.0, chord=.32, tip='broad', thin=.010, back=1),
    'kurg': dict(l=.56, d=.26, w=.24, up=.26, leg=.52, neck=[(.05, .10, .058), (.05, .28, .036), (.07, .43, .030)], head=(.115, .064, .054), beak=(.105, .024, .002), tail=(.24, .17, .09), span=1.10, chord=.31, tip='broad', thin=.011, back=1),
    'merikotkas': dict(l=.52, d=.25, w=.24, up=.62, leg=.11, neck=[(.03, .06, .080)], head=(.145, .105, .090), beak=(.080, .050, .036), tail=(.21, .19, .02), span=1.12, chord=.42, tip='broad', thin=.018),
    'leevike': dict(l=.115, d=.078, w=.076, up=.62, leg=.020, neck=[(.006, .014, .030)], head=(.052, .046, .044), beak=(.013, .015, .003), tail=(.068, .032, .006), span=.135, chord=.070, tip='round', thin=.0025),
    'kakk': dict(l=.34, d=.21, w=.21, up=1.20, leg=.035, neck=[(.005, .035, .098)], head=(.150, .170, .190), beak=(.022, .020, .014), tail=(.22, .11, .015), span=.56, chord=.26, tip='round', thin=.013, face=1),
    'tuvi': dict(l=.20, d=.115, w=.11, up=.26, leg=.048, neck=[(.022, .050, .031)], head=(.062, .050, .044), beak=(.022, .012, .004), tail=(.115, .062, .010), span=.31, chord=.13, tip='sharp', thin=.005),
    # B2101: twenty more.
    'suitsupaasuke': dict(fork=1, l=.080, d=.036, w=.038, up=.20, leg=.008, neck=[(.003, .008, .016)], head=(.036, .029, .029), beak=(.007, .008, .001), tail=(.092, .022, .004), span=.155, chord=.050, tip='sharp', thin=.0016),
    'kaljukotkas': dict(l=.52, d=.24, w=.23, up=.62, leg=.11, neck=[(.03, .07, .072)], head=(.135, .095, .082), beak=(.062, .042, .030), tail=(.31, .19, .02), span=1.06, chord=.36, tip='broad', thin=.018),
    'jaalind': dict(l=.085, d=.060, w=.056, up=.75, leg=.008, neck=[(.004, .010, .026)], head=(.058, .046, .042), beak=(.042, .013, .001), tail=(.034, .026, .005), span=.125, chord=.060, tip='round', thin=.002),
    'rukkiraak': dict(l=.150, d=.085, w=.070, up=.22, leg=.070, neck=[(.018, .040, .024), (.026, .078, .019)], head=(.052, .038, .032), beak=(.022, .013, .002), tail=(.045, .030, .008), span=.235, chord=.090, tip='round', thin=.0035),
    'rasvatihane': dict(l=.085, d=.058, w=.056, up=.45, leg=.016, neck=[(.004, .010, .025)], head=(.044, .040, .038), beak=(.012, .009, .001), tail=(.062, .024, .005), span=.115, chord=.058, tip='round', thin=.002),
    'koduvarblane': dict(l=.088, d=.062, w=.060, up=.35, leg=.018, neck=[(.004, .011, .026)], head=(.044, .040, .038), beak=(.013, .012, .001), tail=(.056, .026, .005), span=.118, chord=.060, tip='round', thin=.0022),
    'kuldnokk': dict(l=.125, d=.078, w=.074, up=.45, leg=.034, neck=[(.006, .016, .030)], head=(.054, .042, .040), beak=(.027, .010, .001), tail=(.060, .034, .006), span=.190, chord=.080, tip='sharp', thin=.003),
    'mustrastas': dict(l=.145, d=.082, w=.078, up=.35, leg=.038, neck=[(.007, .020, .031)], head=(.058, .046, .042), beak=(.027, .011, .002), tail=(.105, .040, .006), span=.195, chord=.090, tip='round', thin=.003),
    'harakas': dict(l=.205, d=.110, w=.098, up=.30, leg=.060, neck=[(.018, .032, .036)], head=(.074, .056, .050), beak=(.036, .020, .004), tail=(.250, .060, .008), span=.285, chord=.140, tip='round', thin=.004),
    'kirjurahn': dict(l=.135, d=.076, w=.072, up=1.25, leg=.020, neck=[(.004, .020, .027)], head=(.056, .044, .040), beak=(.030, .013, .001), tail=(.085, .034, .008), span=.200, chord=.095, tip='round', thin=.003),
    'hallhaigur': dict(crest=.070, l=.40, d=.19, w=.16, up=.42, leg=.38, neck=[(.05, .06, .044), (.02, .24, .030), (.07, .40, .026)], head=(.120, .056, .046), beak=(.125, .026, .002), tail=(.12, .10, .015), span=.88, chord=.31, tip='broad', thin=.009, back=1),
    'laululuik': dict(l=.80, d=.33, w=.36, up=.05, leg=-.10, neck=[(.06, .04, .080), (.08, .26, .056), (.08, .48, .048), (.08, .66, .045)], head=(.19, .100, .084), beak=(.105, .044, .004), tail=(.17, .15, .03), span=1.12, chord=.30, tip='round', thin=.014, flat=1),
    'aul': dict(l=.27, d=.14, w=.16, up=.06, leg=-.045, neck=[(.015, .055, .042)], head=(.088, .072, .062), beak=(.030, .018, 0), tail=(.21, .030, .010), span=.37, chord=.115, tip='sharp', thin=.005, flat=1),
    'kiivitaja': dict(crest=.075, l=.185, d=.100, w=.096, up=.25, leg=.075, neck=[(.014, .040, .036)], head=(.064, .050, .046), beak=(.026, .010, .001), tail=(.085, .062, .008), span=.365, chord=.170, tip='round', thin=.004),
    'metsis': dict(l=.50, d=.27, w=.26, up=.45, leg=.115, neck=[(.05, .10, .085), (.06, .24, .062)], head=(.120, .090, .080), beak=(.046, .042, .020), tail=(.30, .24, .03), span=.62, chord=.31, tip='round', thin=.013),
    'teder': dict(l=.33, d=.18, w=.18, up=.30, leg=.075, neck=[(.04, .06, .056)], head=(.084, .064, .058), beak=(.028, .022, .008), tail=(.185, .19, .03), span=.42, chord=.21, tip='round', thin=.009),
    'kassikakk': dict(ears=.085, l=.40, d=.27, w=.28, up=1.20, leg=.050, neck=[(.005, .04, .125)], head=(.185, .200, .235), beak=(.030, .026, .020), tail=(.20, .15, .02), span=.80, chord=.36, tip='round', thin=.020, face=1),
    'siidisaba': dict(crest=.030, l=.115, d=.072, w=.070, up=.60, leg=.018, neck=[(.005, .014, .030)], head=(.056, .046, .042), beak=(.012, .010, .002), tail=(.058, .030, .006), span=.170, chord=.075, tip='sharp', thin=.0025),
    'valgeposklagle': dict(l=.36, d=.19, w=.18, up=.20, leg=.115, neck=[(.035, .08, .050), (.035, .19, .036)], head=(.088, .064, .054), beak=(.030, .022, 0), tail=(.12, .10, .02), span=.66, chord=.17, tip='sharp', thin=.008),
    'oobik': dict(l=.095, d=.060, w=.056, up=.35, leg=.028, neck=[(.004, .012, .024)], head=(.044, .037, .034), beak=(.015, .007, .001), tail=(.070, .030, .005), span=.125, chord=.060, tip='round', thin=.0022),
}
OCT = [(math.sin(a), math.cos(a)) for a in (math.pi / 4 * i for i in range(8))]          # from the back round the right side to the belly
AREA = ('back', 'side', 'side', 'belly', 'belly', 'side', 'side', 'back')
def ring(c, u, x, w, h, n=OCT):
    """A section round c: x to the right, u upwards."""
    return [c + x * (a * w) + u * (b * h) for a, b in n]
def bend(up):
    f = Vector((0, math.cos(up), math.sin(up))); return f, Vector((0, -math.sin(up), math.cos(up))), Vector((1, 0, 0))

def trunk(g, s, c, up):
    """The trunk round its middle c; gives its front end, its rear end and its axes."""
    f, u, x = bend(up); L, D, W = s['l'], s['d'] / 2, s['w'] / 2
    rows = ((-.50, .16, .20, .30), (-.38, .52, .50, .16), (-.14, .92, .92, .02), (.12, 1, 1, 0), (.33, .84, .86, .04), (.48, .48, .52, .14))
    hull(g, [ring(c + f * (t * L) + u * (k * D), u, x, a * W, b * D) for t, a, b, k in rows], lambda k, i: ('breast' if k == 4 and AREA[i] != 'back' else AREA[i]), ('tail', 'breast'))
    return c + f * (.46 * L) + u * (.12 * D), c - f * (.44 * L) + u * (.24 * D), f, u, x
def tail(g, s, at, f, u, spread=1.0):
    L, W, T = s['tail']; x = Vector((1, 0, 0)); rows = []
    if s.get('fork'):   # a swallow's: a short middle and two long streamers
        for m in (1, -1):
            q = lambda t, side, w: [(at - f * (t * L) - u * (T * t * .5) + x * (m * side + d * w)) + u * h for d, h in ((-1, 0), (0, T / 2), (1, 0), (0, -T / 2))]
            hull(g, [q(0, W * .18, W * .26), q(.42, W * .32 * spread, W * .24), q(1, W * .62 * spread, W * .05)], lambda k, i: 'tail' if k < 1 else 'tailtip', ('tail', 'tailtip'))
        return
    for t, w in ((0, .55), (.45, .85 * spread), (.9, 1.0 * spread), (1, .7 * spread)):
        c = at - f * (t * L) - u * (T * t * .5); w *= W / 2; h = T / 2 * (1 - .5 * t); rows.append([c - x * w, c - x * w * .5 + u * h, c + x * w * .5 + u * h, c + x * w, c + x * w * .5 - u * h, c - x * w * .5 - u * h])
    hull(g, rows, lambda k, i: 'tail' if k < 1 else 'tailtip', ('tail', 'tailtip'))
def neck(g, s, at, pts, r0):
    """From the trunk's front through pts to the head's middle; the last ring is where the head sits."""
    line = [(Vector(at), r0)] + [(Vector(at) + Vector((0, y, z)), r) for y, z, r in pts]; rows = []
    for i, (c, r) in enumerate(line):
        a = line[max(0, i - 1)][0]; b = line[min(len(line) - 1, i + 1)][0]; d = (b - a).normalized(); u = Vector((0, -d.z, d.y)); rows.append(ring(c, u, Vector((1, 0, 0)), r, r, OCT[::2] if min(q for _, q in line) < .02 else OCT))
    hull(g, rows, lambda k, i: 'collar' if k == 0 and len(rows) > 2 else 'neck', ('neck', 'neck')); return line[-1][0]
def head(g, s, at, down=0.0):
    L, H, W = s['head']; f, u, x = bend(-down); c = at + f * (L * .12) + u * (H * .12)
    if s.get('face'):   # an owl: a big round head with a flat face
        rows = ((-.5, .45, .5, 0), (-.25, .92, .92, 0), (.12, 1, 1, 0), (.34, .86, .84, 0), (.40, .60, .62, 0))
    else: rows = ((-.5, .42, .42, -.05), (-.26, .88, .86, 0), (.06, 1, 1, .02), (.32, .72, .74, -.04), (.5, .36, .40, -.14))
    hull(g, [ring(c + f * (t * L) + u * (k * H), u, x, a * W / 2, b * H / 2) for t, a, b, k in rows], lambda k, i: ('cap' if AREA[i] == 'back' else 'face' if k >= 2 else 'head'), ('cap', 'face'))
    B, T, drop = s['beak']; tip = c + f * (.40 * L) - u * (.12 * H); w = T * (1.15 if s.get('flat') else .8)
    def q(o, a, b): return [o + u * b, o + x * a, o - u * b, o - x * a]
    hull(g, [q(tip, w / 2, T / 2), q(tip + f * (B * .62), w * (.52 if s.get('flat') else .34), T * .30), q(tip + f * B - u * drop, w * (.42 if s.get('flat') else .06), T * .08)], lambda k, i: 'beak' if k == 0 else 'beaktip', ('beak', 'beaktip'))
    if s.get('knob'): hull(g, [q(tip + u * T * .3 - f * .01, .012, .016), q(tip + u * T * .8 + f * .012, .014, .016), q(tip + u * T * .5 + f * .03, .006, .006)], 'knob', ('knob', 'knob'))
    if s.get('crest'):  # a thin tuft from the back of the crown, up and backwards
        o = c - f * (.30 * L) + u * (.40 * H); n = s['crest']; q = lambda p, w: [p + x * w, p + u * w * .8, p - x * w, p - u * w * .8]
        hull(g, [q(o, .11 * H), q(o - f * (n * .55) + u * (n * .35), .06 * H), q(o - f * (n * .85) + u * (n * .80), .012 * H)], 'cap', ('cap', 'cap'))
    if s.get('ears'):   # an eagle owl's tufts
        for m in (1, -1):
            o = c + f * (.05 * L) + u * (.40 * H) + x * (m * .27 * W); n = s['ears']; q = lambda p, w: [p + x * w, p + f * w * .6, p - x * w, p - f * w * .6]
            hull(g, [q(o, .10 * W), q(o + u * (n * .5) + x * (m * n * .28), .06 * W), q(o + u * n + x * (m * n * .5), .01 * W)], 'cap', ('cap', 'cap'))
    if s.get('face'):
        for m in (1, -1): eye(g, c + f * (.355 * L) + x * (.23 * W) + u * (.10 * H), .021, (.25, 1, .05)); break
    else: eye(g, c + f * (.16 * L) + x * (.435 * W) + u * (.10 * H), max(.0055, H * .115), (1, .3, .12))
def folded(g, s, c, up):
    """A closed wing on each side: from the shoulder along the flank, its point past the root of the tail."""
    f, u, x = bend(up); L, D, W = s['l'], s['d'] / 2, s['w'] / 2
    cols = ((.30, .30, .52, .10, .92), (.14, .72, .46, -.30, 1.09), (-.12, .84, .30, -.44, 1.10), (-.34, .74, .28, -.30, .86), (-.56, .56, .26, 0, .50), (-.74, .40, .24, .10, .26))
    for m in (1, -1):
        idx = [[g.add(c + f * (t * L) + u * (a * D) + x * (m * w * W * .62)), g.add(c + f * (t * L) + u * (b * D) + x * (m * w * W)), g.add(c + f * (t * L) + u * (q * D) + x * (m * w * W * .90))] for t, a, b, q, w in cols]
        for k, (a, b) in enumerate(zip(idx, idx[1:])):
            for i in (0, 1): g.face((a[i], a[i + 1], b[i + 1], b[i]), 'tip' if k >= 3 else 'bar' if k == 2 and i else 'wing', away=c)
def legs(g, s, c, foot=0.0):
    r = s['thin']; x = s['w'] * .22
    for m in (1, -1):
        a = Vector((m * x, c.y - .01, c.z - s['d'] * .30)); k = Vector((m * x, c.y - s['leg'] * .10, foot + s['leg'] * .52)); b = Vector((m * x, c.y + .0, foot + r)); q = lambda o, w: [o + Vector((p * w, t * w, 0)) for p, t in ((1, .6), (-1, .6), (0, -1))]
        hull(g, [q(a, r * 1.9), q(k, r * 1.15), q(b, r)], lambda n, i: 'thigh' if n == 0 and s['leg'] < .2 else 'leg', ('leg', 'leg')); t = max(.020, r * 5.5)
        if s.get('web'): plate(g, 'leg', [(b.x + p * t * .7, b.y + o * t, foot + r * .5) for p, o in ((0, -.2), (.8, .8), (0, 1.05), (-.8, .8))], r)
        else:
            for d, l in ((0, 1), (.6, .9), (-.6, .9), (math.pi, .6)): e = b + Vector((math.sin(d), math.cos(d), 0)) * t * l; hull(g, [q(b, r * .9), q(Vector((e.x, e.y, foot + r * .4)), r * .5)], 'leg', ('leg', 'leg'))
def wing(g, s):
    S, C, shape = s['span'], s['chord'], s['tip']; rows = []
    # along the span: (x, front edge, rear edge), of the chord
    plan = {'sharp': ((0, .40, -.60), (.16, .55, -.56), (.42, .66, -.36), (.62, .56, -.26), (.82, .26, -.30), (1, -.16, -.26)),
            'round': ((0, .40, -.60), (.18, .52, -.60), (.45, .58, -.52), (.68, .54, -.44), (.88, .36, -.34), (1, .10, -.14)),
            'broad': ((0, .38, -.60), (.20, .50, -.62), (.48, .56, -.58), (.72, .54, -.50), (.90, .48, -.34), (1, .30, -.10))}[shape]
    for t, a, b in plan: k = max(.004, C * .05 * (1 - .75 * t)); m = (a + b) / 2 + .12; rows.append([(t * S, a * C, 0), (t * S, m * C, k), (t * S, b * C, -k * .4), (t * S, m * C, -k * .5)])
    hull(g, rows, lambda k, i: ('under' if i in (2, 3) else 'wing') if k < 3 else 'tip', ('wing', 'tip'))
    if shape == 'broad':   # the fingers at the wing's end
        for j in range(4):
            a = .62 - j * .30; o = Vector((S * (.95 - .02 * j), C * (.46 - j * .20), 0)); d = Vector((math.cos(a), math.sin(a) * .55, .10)).normalized(); e = o + d * S * .24; n = Vector((-d.y, d.x, 0)) * C * .060
            hull(g, [[o + n, o + Vector((0, 0, .004)), o - n, o - Vector((0, 0, .004))], [e + n * .35, e + Vector((0, 0, .002)), e - n * .35, e - Vector((0, 0, .002))]], 'tip', ('tip', 'tip'))
def swept(g, s, c, up=.05):
    """In flight: level, the neck stretched out (an owl's, an eagle's and a gull's drawn in), long legs behind."""
    a, b, f, u, x = trunk(g, s, c, up); n = s['neck']; long = len(n) > 1; reach = sum(math.hypot(q[0] - (n[i - 1][0] if i else 0), q[1] - (n[i - 1][1] if i else 0)) for i, q in enumerate(n))
    pts = [(reach * t, reach * .10 * t, r) for t, r in ((.35, n[0][2]), (.7, n[len(n) // 2][2]), (1, n[-1][2]))] if long else [(n[0][0] + .02, n[0][1] * .35, n[0][2])]
    head(g, s, neck(g, s, a, pts, s['d'] * (.24 if long else .33))); tail(g, s, b, f, u, 1.45)
    if s.get('back'):
        for m in (1, -1):
            r = s['thin']; o = c - f * (s['l'] * .36) - u * (s['d'] * .25) + x * (m * .035); e = o - f * (s['leg'] * 1.05) - u * .02; q = lambda p, w: [p + u * w, p + x * w, p - u * w, p - x * w]; hull(g, [q(o, r * 1.4), q(e, r * .8)], 'leg', ('leg', 'leg'))

def bird(s):
    p = {}; g = p['body'] = Geo(); up = s['up']; swims = s['leg'] < 0
    c = Vector((0, 0, s['leg'] + s['d'] / 2 + math.sin(up) * s['l'] * (.10 if not swims else 0)))
    a, b, f, u, x = trunk(g, s, c, up); long = len(s['neck']) > 1
    head(g, s, neck(g, s, a, s['neck'], s['d'] * (.24 if long else .33)), .06); tail(g, s, b, f, u) if not swims else tail(g, s, b, *bend(-.32)[:2]); folded(g, s, c, up)
    if not swims: legs(g, s, c)
    g = p['fly'] = Geo(); c = Vector((0, 0, max(.12, s['leg'] + s['d'] * .6))); swept(g, s, c)
    g = p['wing'] = Geo(); wing(g, s)
    return p, {'wing': (tuple(c + Vector((s['w'] * .30, s['l'] * .10, s['d'] * .26))), 0)}

def main():
    o = {'out': 'public/models/birds.glb'}; a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for k, v in zip(a[::2], a[1::2]): o[k.strip('-')] = v
    lib.clean() if hasattr(lib, 'clean') else [bpy.data.objects.remove(q) for q in list(bpy.data.objects)]
    made = {k: bird(s) for k, s in KINDS.items()}
    objs = lib.objects_by_material({f'{k}_{piece}_': g for k, (p, _) in made.items() for piece, g in p.items()})
    for ob in objs: ob.data.materials.clear()
    for k, (_, at) in made.items():
        for joint, (v, turn) in at.items():
            e = bpy.data.objects.new(f'at_{k}_{joint}', None); e.location = v; e.rotation_euler = (turn, 0, 0); bpy.context.scene.collection.objects.link(e); objs.append(e)
    lib.export(objs, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']))
    print('B2100 STATS', json.dumps({**{k: {q: tri_count(g) for q, g in p.items()} for k, (p, _) in made.items()}, 'bytes': os.path.getsize(o['out'])}))
if __name__ == '__main__': main()
