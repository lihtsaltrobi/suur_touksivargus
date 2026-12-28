# B2127: a whole car from the numbers of its row in public/car-types.js, the script to copy for a new one. The outline is that of the
# nearest measured car (car.py, saloon.py, estate.py, hiiluks.py by the row's body), bent to the row's length, width, height,
# axles, windscreen, roof and belt line; the lamps, grille, doors and lines are laid on it where the row and STYLE say.
#
#   1. a row in public/car-types.js, 2. cp tools/blender/template.py tools/blender/<file>.py and put the row's type and the STYLE there,
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python-exit-code 1 --python tools/blender/<file>.py -- \
#       --out public/models/<file>.glb [--renders .debug/r] [--lod 1] [--views side,front]
#   3. node tools/check-cars.mjs <Type> --measure --pictures .debug/r   says what does not fit and what the row should say
#
# In the copy keep only TYPE, STYLE, what that car has of its own (extra) and the last lines: everything else is imported from here:
#   from template import car, run      then      if __name__ == '__main__': run('Type', dict(...), extra)
# A car one shall know at a glance needs its own tables and details after a sheet of views, as pemm.py has them (docs/blender-models.md);
# this is the way to the many others. No maker's name, badge or logo anywhere.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os, json, subprocess
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, Body, Shape, band, line, flat, mirrored, wrap, tower, outline, rim, pane, to_object, from_object, remove

TYPE = 'Car'
# How it looks; what is left out is as here. Heights are metres over (or under) the lamps' points of the row (lamps: front, rear).
STYLE = dict(
    head=dict(shape='slant', inner=.44, high=.070, along=.40, lights=2, frame='black', bowl='chrome', amber=True),   # shape: slant, square, round
    grille=dict(kind='bars', half=.36, up=.05, down=-.09, taper=.85, frame='chrome', ribs=4),          # kind: bars, ribs, mesh, twin (two halves), none (a closed nose)
    intake=dict(half=.52, low=.055, high=.185, fog=True),                                              # low, high: over the lower edge of the nose
    tail=dict(shape='corner', inner=.44, up=.09, down=-.09, along=.32, white=True),                   # shape: corner, tower (up the pillar), round, band (across)
    foot='body',                                                                                       # the dark lower edge: body (none), black (all round)
    arches='paint', windows='black', strip=None, rails=None, spoiler=None, handles='paint', pipes=1, # strip: 'black' along the doors; rails: 'black', 'chrome'; spoiler: its length
    wheel=dict(spokes=5, pair=True, rim=None))

# ------------------------------------------------------------------------------------------------------------- the row
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def rows_of():
    js = "import {cars} from './public/car-types.js';process.stdout.write(JSON.stringify(cars))"
    return {c['type']: c for c in json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, check=True, encoding='utf8').stdout)}

def base_of(body):
    """The measured car a body starts from: its numbers, its type, the stations where its glass turns, the points of a section its plainer bodies keep."""
    import car, saloon, estate, hiiluks                     # a coupe is a low saloon with two doors; the Coupe's own numbers suit no other car
    return {'hatch': (car.N, 'Car', (-1.25, -1.31), Shape), 'saloon': (saloon.SALOON, 'Saloon', (-1.12, -1.22), Shape), 'estate': (estate.ESTATE, 'Estate', (), Shape),
            'suv': (estate.SUV, 'SUV', (-1.90, -2.0), Shape), 'coupe': (saloon.SALOON, 'Saloon', (-1.12, -1.22), Shape), 'pickup': (hiiluks.N, 'Hiiluks', (-.72,), hiiluks.Upright)}[body]

def bend(pairs):
    """A line through the pairs (from, to); a corner of it gives exactly its own number, for the tables are asked for them."""
    P = sorted(pairs)
    if any(b[1] - a[1] <= .01 for a, b in zip(P, P[1:])): raise ValueError('the row\'s numbers cross one another: %s' % (P,))
    def f(v):
        for a, b in P:
            if v == a: return b
        i = max(0, min(len(P) - 2, sum(1 for p in P if p[0] < v) - 1)); (a, p), (b, q) = P[i], P[i + 1]
        return p + (v - a) * (q - p) / (b - a)
    return f

def fit(c, rows):
    """The numbers of the base car, bent to the row c."""
    n0, kind, turns, shape = base_of(c['body']); r = rows[kind]; (w, l), high = c['hull']['size'], c['hull']['high']
    track, front, rear, tyre = c['wheels'][:4]; top, top0 = c['top'], r['top']; axle = (rear - front) / 2; half = l / 2 - .02
    nose, tail = half - n0.BULGE['nose'], n0.BULGE['tail'] - half
    glass = [(n0.COWL, n0.COWL + top0[1] - top[1]), (n0.WS_TOP, n0.WS_TOP + top0[2] - top[2])]; back = getattr(n0, 'REAR_GLASS', None)
    if back: glass += [(back[0], back[0] + top0[3] - top[3]), (back[1], back[1] + top0[4] - top[4])]
    up = bend([(n0.NOSE, nose), *glass, (n0.TAIL, tail)]); low = bend([(n0.NOSE, nose), (n0.AXLE, axle), (-n0.AXLE, -axle), (n0.TAIL, tail)])
    # the heights: the headlamps, the belt line or bonnet (top[0]) and the roof; the lamps' only where they lie well under it
    peak = max(v for _, v in n0.T['ZT']); H = [(0, 0), (r['lamps']['front'][1], c['lamps']['front'][1]), (top0[0], top[0]), (peak, high)]
    if min(H[2][0] - H[1][0], H[2][1] - H[1][1]) < .06: del H[1]
    Z, back_z = bend(H), bend([(b, a) for a, b in H])
    kx = (w - .045) / 2 / max(v for _, v in n0.T['W']); wide = lambda v: v * kx
    T = {k: [((low if k in ('ZB', 'W') else up)(u), Z(v) if k[0] == 'Z' else wide(v)) for u, v in t] for k, t in n0.T.items()}
    gap = {k: v - n0.TYRE_R for k, v in n0.ARCH_R.items()}
    n = kit.Numbers(**{**vars(n0), 'NOSE': nose, 'TAIL': tail, 'TRACK': track, 'AXLE': axle, 'TYRE_R': tyre / 2, 'ARCH_R': {k: tyre / 2 + v for k, v in gap.items()}, 'T': T,
        'COWL': up(n0.COWL), 'WS_TOP': up(n0.WS_TOP), 'DLO_FRONT': up(n0.DLO_FRONT), 'DLO_REAR': up(n0.DLO_REAR),
        'NOSE_AT': lambda z: n0.NOSE_AT(back_z(z)), 'TAIL_AT': lambda z: n0.TAIL_AT(back_z(z)), 'LEAN_FROM': {'nose': nose - (n0.NOSE - n0.LEAN_FROM['nose']), 'tail': n0.LEAN_FROM['tail']}})
    if back: n.REAR_GLASS = tuple(up(b) for b in back)
    n.TURNS = tuple(up(t) for t in turns)
    return n, shape(n)

# --------------------------------------------------------------------------------------------------------- the pieces
SIDE, DOWN, BACK, BACK_ON = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
STEP, TIPS = .34, (0, .02, .06, .13, .25)
def side(pts): return [(3, y, z) for y, z in pts]
def grow(cols, e): return [(k, a + (0 if 0 < i < len(cols) - 1 else -e if (i == 0) == (k == 'x') else e), lo - e, hi + e) for i, (k, a, lo, hi) in enumerate(cols)]
def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, n.AXLE, -n.AXLE, *n.TURNS, *(getattr(n, 'REAR_GLASS', None) or ())]

def lamp_columns(surf, n, c, S, way):
    """The lens of a corner lamp as the columns of kit.wrap(), round the lamp's point in the row. From the side they start behind the bend of the corner."""
    x, z, _ = c['lamps']['front' if way > 0 else 'rear']; q = S['head'] if way > 0 else S['tail']; e = n.NOSE if way > 0 else n.TAIL
    lo, hi = (z - q['high'], z + q['high']) if way > 0 else (z + q['down'], z + q['up']); a = q['along']; i = q['inner']; w = x + .04
    y = lambda v, *at: next((h.y for h in (surf.hit((v, way * 3.7, k), (0, -way, 0))[0] for k in at or (lo, z, hi)) if h), 0)
    while hi > lo + .05 and abs(y(i, hi) - y(i, lo)) > .13: hi -= .005   # nor over the edge of the bonnet
    while w > i + .1 and max(abs(e - y(w, lo, z)), abs(e - y(w, hi, z))) > a * .32: w -= .01   # the columns must not cross: from ahead only as far as the corner turns away
    m = (i + w) / 2
    slim = {'slant': .45, 'square': 1, 'round': .7}.get(q.get('shape'), .85); h = hi - lo
    return [('x', i, lo + h * (1 - slim) * .3, hi - h * (1 - slim) * .7), ('x', m, lo, hi - .006), ('x', w, lo, hi), ('u', e - way * a * .55, lo + .008, hi + .006), ('u', e - way * a, lo + h * .42, hi + .004)]

def lens_edge(surf, g, way, slant, C, mat):
    """The frame round a lens. The exact cut now and then finds nothing for one width, so another is tried."""
    for e in (.010, .008, .012, .006):
        had = len(g.faces); band(surf, g, mat, wrap(surf, way, slant, grow(C, e)), .003, 1, True)
        if len(g.faces) > had: return

def front(s, surf, g, n, c, S):
    x, z, _ = c['lamps']['front']; q, G, I = S['head'], S['grille'], S['intake']
    if q['shape'] == 'round':
        kit.eye(surf, g, x, z, q['high'] * 2.6, q['high'] * 2.6, 12, 6, q['frame'] if q['frame'] != 'black' else 'chrome')
    else:
        C = lamp_columns(surf, n, c, S, 1); lens_edge(surf, g, 1, 38, C, q['frame']); band(surf, g, 'head' if not q['lights'] else q['bowl'], wrap(surf, 1, 38, C), .007, 1, True)
        if q['amber']: band(surf, g, 'amber', wrap(surf, 1, 38, [('u', n.NOSE - q['along'] * .66, C[3][2] + .020, C[3][3] - .012), ('u', n.NOSE - q['along'] * .84, C[4][2] + .014, C[4][3] - .010)]), .012, 1, True)
        if q['lights']:
            r = q['high'] * 1.55
            for k in range(q['lights']):
                f = 1 if q['lights'] == 1 else k; kit.round_light(surf, g, 1, (q['inner'] + .5 * r + .015) * (1 - f) + (x - .01) * f, z - .002, r * (.88 if k == 0 and q['lights'] > 1 else 1), 14 + 16 * f, .010, ('hub', 'head'), .012)
    # the grille: a dark hollow with bars or ribs in it and a frame that stands out
    if G['kind'] != 'none':
        lo, hi, a, b = z + G['down'], z + G['up'], G['half'], G['half'] * G['taper']; y = lambda h: surf.hit((a, 3.7, h), BACK_ON)[0]
        while hi > lo + .05 and (y(hi) is None or y(lo).y - y(hi).y > .11): hi -= .005
        halves = [[(.030, hi), (a, hi), (b, lo), (.050, lo)]] if G['kind'] == 'twin' else [[(-a, hi), (a, hi), (b, lo), (-b, lo)]]; two = G['kind'] == 'twin'
        for P in halves:
            band(surf, g, 'black', flat(1, outline(P)), .004, 1, two)
            if G['frame']: rim(surf, g, 1, P, .018, .016, G['frame'], both=two)
        at = lambda t: (b + (a - b) * t) * .95
        if G['kind'] in ('bars', 'mesh'): kit.slats(surf, g, 1, [(at((k + 1) / (G['ribs'] + 1)), lo + (hi - lo) * (k + 1) / (G['ribs'] + 1)) for k in range(G['ribs'])], 'hub' if G['kind'] == 'mesh' else G['frame'] or 'hub')
        else:
            for k in range(G['ribs']):
                u = .06 + (b - .09) * k / max(1, G['ribs'] - 1); band(surf, g, G['frame'] or 'hub', [((u + m, kit.AHEAD, lo + .012), (u + m, kit.AHEAD, hi - .014), BACK_ON) for m in (-.005, .005)], .009, 1, True)
        line(surf, g, [(-a - .05, kit.AHEAD, hi + .022), (0, kit.AHEAD, hi + .022), (a + .05, kit.AHEAD, hi + .022)], BACK_ON, .008, both=False)
    # the bumper: an intake with a fog lamp at each end, the plate
    band(surf, g, 'black', flat(1, mirrored([(0, I['low'], I['high']), (I['half'] - .04, I['low'], I['high']), (I['half'], I['low'] + .03, I['high'])])), .005)
    m = (I['low'] + I['high']) / 2; kit.slats(surf, g, 1, [(I['half'] - .06, m - .022), (I['half'] - .06, m + .022)], 'hub')
    if I['fog']: kit.round_light(surf, g, 1, I['half'] + .09, m, .085, 28, .010, ('seam', 'white'))
    p = I['high'] + .025; band(surf, g, 'white', flat(1, mirrored([(0, p, p + .100), (.255, p, p + .100)])), .016)
    if S['foot'] == 'black': l = I['low']; f = max(l - .075, s.c['ZB'](n.NOSE) + .012); kit.around_end(surf, g, 'black', 1, 38, [('x', 0, f, l - .02), ('x', .60, f, l - .02), ('u', n.NOSE - .20, f + .005, l - .005), ('u', n.AXLE + n.ARCH_R['front'] + .02, f + .005, l)], .006)
    # the bonnet's gaps and creases, the dark edge under the windscreen
    k = max(v for _, v in n.T['XC']) / .716
    line(surf, g, [(s.c['XE'](u) * .93, u, 3) for u in (n.NOSE - .30, n.AXLE, n.COWL + .08)], DOWN, .009); line(surf, g, [(.40 * k, n.NOSE - .16, 3), (.52 * k, n.AXLE + .1, 3), (.63 * k, n.COWL + .10, 3)], DOWN, .012)
    f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x * k, f(x * k, n.COWL + .065), 0), (x * k, f(x * k, n.COWL), 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)

def flank(s, surf, g, n, c, S):
    d = c['door']; F, B, sill, belt, roof = -d['hinge'], -d['hinge'] - d['length'], max(d['sill'], s.c['ZB'](0) + .05), s.c['ZS'], s.c['ZE']; four = c['doors'] > 2
    ra = -n.AXLE + n.ARCH_R['rear']; fa = n.AXLE - n.ARCH_R['front']; top = lambda u: roof(u) - .012; z1 = belt(0)
    line(surf, g, side([(F - .04, belt(F - .04) - .004), (F, z1 * .72), (F - .01, z1 * .5), (F - .03, sill)]), SIDE); line(surf, g, side([(F - .03, sill), (B, sill)]), SIDE); line(surf, g, side([(B, sill), (B, z1 * .65), (B - .03, belt(B) - .004)]), SIDE)
    rear_end = max(n.DLO_REAR + .10, B - .98)               # the rear edge of the last window one gets in under
    if four:
        a = min(ra + .06, B - .30); e = rear_end + .02      # down in front of the arch, over it to the window
        line(surf, g, side([(B, sill), (a + .10, sill), (a + .02, sill + .06), ((a + e) / 2 - .02, z1 * .66), (e, z1 * .84), (e, belt(e) - .004)]), SIDE)
    line(surf, g, side([(fa - .02, sill - .03), (ra + .02, sill - .03)]), SIDE, .012 if S['foot'] != 'black' else .05, lift=.006)
    for y in (B + .12, *([rear_end + .16] if four else [])): kit.handle(surf, g, y, belt(y) - .115, S['handles'])
    if S['strip']:
        for a, b in ((F - .06, B + .012), *([(B - .014, max(ra + .10, rear_end + .06))] if four else [])): line(surf, g, side([(a, z1 * .60), (b, z1 * .615)]), SIDE, .050, S['strip'], .012)
    line(surf, g, side([(n.NOSE - S['head']['along'] - .04, c['lamps']['front'][1] - .06), (n.AXLE + n.ARCH_R['front'] * .75, c['lamps']['front'][1] - .09)]), SIDE, .009)
    # on the glass: the dark pillars, the corner behind the mirror, the edge all round it
    for u, w in ((B, .125), *([(rear_end, .075)] if four and rear_end - n.DLO_REAR > .16 else [])): line(surf, g, side([(u - .02, belt(u) + .006), (u - .06, top(u - .06))]), SIDE, w, lift=.004)
    x = n.DLO_FRONT - .24; line(surf, g, side([(x, belt(x)), (x - .02, min(belt(x) + .13, top(x - .02)))]), SIDE, .03, lift=.004)
    kit.window_edge(s, g, kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS), .020, .006, S['windows'])
    X = s.c['WS'](x); kit.mirrors(g, X - .035, x + .01, belt(x) + .085, .077, .062, ((X - .075, x + .10, belt(x) - .01), (X + .045, x + .055, belt(x) + .03)))
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, S['arches'], max(n.TYRE_R * .92, s.c['ZB'](n.AXLE) + .07), .060 if S['arches'] == 'black' else .034)
    if S['rails']:
        a, b = n.WS_TOP - .20, n.TAIL + .50; kit.rails(surf, g, s.c['XC']((a + b) / 2) * .97, S['rails'], ((a, 0), (a - .16, .045), ((a + b) / 2, .052), (b + .16, .045), (b, 0)))

def rear(s, surf, g, n, c, S):
    x, z, _ = c['lamps']['rear']; q = S['tail']; lo, hi = z + q['down'], z + q['up']; boot = getattr(n, 'REAR_GLASS', None) or c['body'] == 'pickup'
    if q['shape'] == 'tower':
        foot, head = lo, min(hi + .30, s.c['ZE'](n.TAIL) - .05); rows = []
        for k in range(5):
            h = foot + (head - foot) * k / 4; y = lambda x, h=h: surf.hit((x, -3.7, h), BACK)[0]
            w = next(v / 100 for v in range(100, 20, -1) if y(v / 100)); rows.append((h, w - .16, y(w - .02).y + .10))
        band(surf, g, 'black', tower(surf, -1, 42, [(h, i - .010, o + .010) for h, i, o in rows]), .003, 1, True); band(surf, g, 'tail', tower(surf, -1, 42, rows), .008, 1, True)
        band(surf, g, 'white', tower(surf, -1, 42, [(h, i + .012, o - .03) for h, i, o in ((r[0], r[1], r[2]) for r in rows[1:3])]), .012, 1, True)
    elif q['shape'] == 'round':
        for k in (0, 1): kit.round_light(surf, g, -1, x - .02 - k * .17, z, .15, 14 * (1 - k), .012, ('chrome', 'tail'), .009)
    else:
        C = lamp_columns(surf, n, c, S, -1); lens_edge(surf, g, -1, 42, C, 'black'); band(surf, g, 'tail', wrap(surf, -1, 42, C), .007, 1, True)
        if q['white']: band(surf, g, 'white', flat(-1, [(q['inner'] + .03, z - .028, z + .012), (x - .05, z - .028, z + .016)]), .013, 1, True)
        if q['shape'] == 'band': band(surf, g, 'tail', flat(-1, [(-q['inner'], z - .020, z + .030), (0, z - .020, z + .030), (q['inner'], z - .020, z + .030)]), .008)
    # the lid between them, the plate, the bumper's lower edge, the pipes
    p = max(.52, lo - .16) if not boot else max(.52, lo - .06); i = q['inner'] - .03 if q['shape'] in ('corner', 'band') else x - .20
    if c['body'] != 'pickup': line(surf, g, [(x, -kit.AHEAD, z) for x, z in ((i, hi), (i - .01, lo - .01), (i - .05, p - .05), (0, p - .05))], BACK)
    band(surf, g, 'black', flat(-1, mirrored([(0, p - .012, p + .112), (.272, p - .012, p + .112)])), .004); band(surf, g, 'white', flat(-1, mirrored([(0, p, p + .100), (.255, p, p + .100)])), .009)
    l = s.c['ZB'](n.TAIL) + .035; h = l + (.14 if S['foot'] == 'black' else .02)
    kit.around_end(surf, g, 'black', -1, 42, [('x', 0, l - .02, h), ('x', .58, l - .02, h), ('u', n.TAIL + .22, l - .02, h), ('u', -n.AXLE - n.ARCH_R['rear'] - .03, l - .03, h)], .006)
    band(surf, g, 'tail', flat(-1, [(.50, h + .025, h + .048), (.66, h + .025, h + .048)]), .006, 1, True)
    if S['pipes']: kit.pipes(surf, g, [-.52 + .09 * k for k in range(S['pipes'])], l - .005, .070, surf.hit((-.5, -3.7, l + .01), BACK)[0].y - .012)
    if c['body'] == 'pickup': pass
    elif boot:
        a, b = getattr(n, 'REAR_GLASS', (0, 0)); band(surf, g, 'tail', [((x, a - .065, 0), (x, a - .030, 0), DOWN) for x in (-.13, .13)], .006)
    else: kit.spoiler(s, g, S['spoiler'] or .08, .022, .46)

def details(s, surf, n, c, S, extra=None):
    g = Geo(); front(s, surf, g, n, c, S); flank(s, surf, g, n, c, S); rear(s, surf, g, n, c, S)
    if extra: extra(s, surf, g, n, c, S)
    return g

def far(s, surf, lod, n, c, S):
    """What a plainer body still shows: the lamps, the grille, the intake, the plate, flat pieces each."""
    g = Geo(); x, z, _ = c['lamps']['front']; X, Y, _ = c['lamps']['rear']; q, t, G, I = S['head'], S['tail'], S['grille'], S['intake']
    seen = lambda e, d, H: [p.y for p in (surf.hit((a, e, h), d)[0] for a in (.001, .1, .2, .4) for h in H) if p]; f = max(seen(3, BACK_ON, (.42, .48, .54, .60, .70))); r = min(seen(-3, BACK, (.46, .52, .58, .68)))
    kit.corner(surf, g, 1, [('x', q['inner'] + .02, z - q['high'] * .8, z + q['high'] * .7), ('x', x - .01, z - q['high'], z + q['high'] * .9), ('u', n.NOSE - q['along'] * .8, z - q['high'] * .5, z + q['high'])], 'head', .03, .12)
    hi = min(t['up'] + (.28 if t['shape'] == 'tower' else 0), s.c['ZE'](n.TAIL) - .08 - Y); C = [('x', X - .16 if t['shape'] == 'tower' else t['inner'] + .02, Y + t['down'], Y + hi - .01), ('x', X - .02, Y + t['down'], Y + hi), ('u', n.TAIL + t['along'] * .7, Y + t['down'] * .8, Y + hi)]
    kit.corner(surf, g, -1, C if lod == 1 else C[::2], 'tail', .02, .17)
    if G['kind'] != 'none': kit.across(g, f + .010, 1, G['half'] * G['taper'], G['half'], z + G['down'], z + G['up'], 'black')
    kit.across(g, f + .012, 1, I['half'] - .03, I['half'], I['low'], I['high'], 'black')
    if lod == 1:
        p = max(.52, Y + t['down'] - .16); kit.across(g, r - .010, -1, .255, .255, p, p + .1, 'white')
        if S['strip']: a = n.AXLE - n.ARCH_R['front']; h = s.c['ZS'](0) * .61; pane(g, [(.94, a - .08, h - .025), (.94, -a, h - .025), (.94, -a, h + .025), (.94, a - .08, h + .025)], S['strip'], (1, 0, 0), surf, .006)
    kit.floor(g, .80 * c['hull']['size'][0] / 1.86, n.NOSE - .2, n.TAIL + .2, min(.20, s.c['ZB'](0) + .015)); return g

# ------------------------------------------------------------------------------------------------------------- build
def plain(g):
    """A plainer body as made, without the underside (the flat floor stands in)."""
    g.faces = [f for f in g.faces if f[1] != 'black']; return g

def styled(style):
    return {k: {**v, **(style.get(k) or {})} if isinstance(v, dict) else style.get(k, v) for k, v in STYLE.items()}

def car(c, rows, style, extra=None):
    """The groups of the file for the row c."""
    S = styled(style); n, s = fit(c, rows); kit.AHEAD = min(kit.AHEAD, n.NOSE + 1.3); S['intake'].update({k: S['intake'][k] + s.c['ZB'](n.NOSE) for k in ('low', 'high')}); n.DARK_FOOT = S['foot'] == 'black'; back = getattr(n, 'REAR_GLASS', None); full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 20)
    if c['body'] == 'pickup':
        import hiiluks; x, a, b, floor = (c['top'][5][k] for k in ('x', 'from', 'to', 'floor')); hiiluks.BED = dict(x=x, front=-a, rear=-b, floor=floor); full = hiiluks.bed(full)
    full.extend(details(s, Body(full), n, c, S, extra))
    # the plainer ones: flatter faces at the ends, or each shows as two big triangles
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .05, 'tail': .02}}); last = back[0] if back else n.TURNS[0] if n.TURNS else n.DLO_REAR; keys = [n.COWL, n.WS_TOP, last, *(back[1:] if back else ())]
    l1 = plain(kit.cut(kit.loft(q, s, 1.5, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=[*keys, n.DLO_REAR]), n, 6)); l1.extend(far(s, Body(l1), 1, n, c, S))
    s.dlo_rear = last
    few = dict(pick=[0, 2, 5, 7, 8, 11], tips=(0,)) if c['body'] == 'pickup' else dict(pick=[0, 2, 6, 7, 8, 11], tips=(0, .10))
    o = to_object(kit.loft(q, s, 1.8, keys=keys, **few), 'l2', closed=True); l2 = plain(from_object(o)); remove(o); l2.extend(far(s, Body(l2), 2, n, c, S))
    W = S['wheel']; k = W['spokes']; r = W['rim'] or n.TYRE_R * .73
    wheel = kit.wheel(n.TYRE_R, r, (.30, .20) if W['pair'] else None, (.017, .013) if W['pair'] else (.030, .042), n.TYRE_R * .885, k)
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': wheel}, n

def run(name, style, extra=None):
    o = kit.options(); os.makedirs(os.path.dirname(os.path.abspath(o['out'])), exist_ok=True); rows = rows_of(); name = o.get('type') or name
    if name not in rows: raise SystemExit(name + ' has no row in public/car-types.js')
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups, n = car(rows[name], rows, style, extra); kit.run(o, 'B2127', groups, [''], n)

if __name__ == '__main__': run(TYPE, STYLE)
