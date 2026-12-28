# B2128: what the ordinary cars of the streets share that one shall know at a glance (passaat.py, kolmene.py ...). Between the two ways there
# were: template.py bends a measured car to a row and looks like any car; pemm.py has every table of its own. Here the car gives its
# outline as one reads it off a side view, in true metres (y forwards, z up), and its own front, rear and lines; the widths and the round
# of the roof come from the nearest measured car of template.py, the row gives wheels, lamps and doors.
#
# A car's script makes a kit.Numbers and calls run(type, F):
#   kind, nose, tail    'hatch', 'saloon', 'estate' (template.base_of), the foremost and rearmost point of the car
#   screen              foot and top of the windscreen at its sides (its middle stands .13 and .05 further ahead)
#   back                a saloon's rear window, top and foot; window: the ends of the side glass
#   last                instead of the window's end: its last turns and its end where one sees them [(y, z)], for a car whose tail leans much
#   top, belt, glass    the lines [(y, z)] front first: the middle of bonnet, screen, roof and boot; the belt line (ahead of the doors the
#                       shoulder of the wing); the upper edge of the side glass (ahead of it the crest of the wing, behind it the pillar)
#   nose_at, tail_at    the profile of the ends [(z, how far behind the foremost or ahead of the rearmost point)]
#   lean                how far from the tail the body leans with that profile
#   more                other Numbers of carkit.py; wide: {table: [(u, value)]} instead of the bent widths; cabin: how wide the roof is (1: the base's)
#   front, rear         functions (s, surf, g, n, c), side: the numbers of flank(), far: those of far(); wheel: the arguments of kit.wheel
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
import template
from carkit import Geo, Body, Shape, pchip, straight, band, line, flat, mirrored, wrap, tower, outline, rim, pane, to_object, from_object, remove
from template import SIDE, DOWN, BACK, BACK_ON, STEP, TIPS, side, grow, plain

def true_line(s, pts, top=False):
    """A line given in true y as a table over u: the ends lean and the screen is bowed, so the station of a point is searched for."""
    n, res = s.n, []
    for y, z in pts:
        a, b = n.NOSE, n.TAIL
        if s.place(0, a, z, top)[1] <= y: u = a
        elif s.place(0, b, z, top)[1] >= y: u = b
        else:
            for _ in range(40):
                u = (a + b) / 2
                if s.place(0, u, z, top)[1] > y: a = u
                else: b = u
        if res and res[-1][0] - u < .012: continue           # two points of a steep end fall on one station
        res.append((u, z))
    if res[-1][0] > n.TAIL + .001: res.append((n.TAIL, res[-1][1]))
    if res[0][0] < n.NOSE - .001: res.insert(0, (n.NOSE, res[0][1]))
    return res

def numbers(c, F):
    n0, _, turns0, _ = template.base_of(F.kind); more = dict(getattr(F, 'more', {})); bulge = more.get('BULGE', n0.BULGE)
    nose, tail = F.nose - bulge['nose'], F.tail + bulge['tail']; track, front, rear, tyre = c['wheels'][:4]; axle = (rear - front) / 2; back = getattr(F, 'back', None)
    glass = [(n0.COWL, F.screen[0]), (n0.WS_TOP, F.screen[1])]
    if back: glass += [(n0.REAR_GLASS[0], back[0]), (n0.REAR_GLASS[1], back[1])]
    elif n0.DLO_REAR < n0.WS_TOP - .5: glass += [(n0.DLO_REAR, F.window[1])]
    up = template.bend([(n0.NOSE, nose), *glass, (n0.TAIL, tail)]); low = template.bend([(n0.NOSE, nose), (n0.AXLE, axle), (-n0.AXLE, -axle), (n0.TAIL, tail)])
    kx = (c['hull']['size'][0] - .045) / 2 / max(v for _, v in n0.T['W']); cabin = getattr(F, 'cabin', 1)
    T = {k: [((low if k in ('ZB', 'W') else up)(u), v if k[0] == 'Z' else v * kx * (cabin if k in ('XE', 'XC') and u < n0.WS_TOP + .01 else 1)) for u, v in t] for k, t in n0.T.items()}
    T.update(getattr(F, 'wide', {}))
    drop = pchip(T['ZT']), pchip(T['ZC'])                    # how far the side of the bonnet and the roof lies under their middle
    gap = {k: v - n0.TYRE_R for k, v in n0.ARCH_R.items()}
    n = kit.Numbers(**{**vars(n0), 'NOSE': nose, 'TAIL': tail, 'TRACK': track, 'AXLE': axle, 'TYRE_R': tyre / 2, 'ARCH_R': {k: tyre / 2 + v for k, v in gap.items()}, 'T': T,
        'COWL': F.screen[0], 'WS_TOP': F.screen[1], 'DLO_FRONT': F.window[0], 'DLO_REAR': F.window[1], 'NOSE_AT': pchip(F.nose_at), 'TAIL_AT': pchip(F.tail_at),
        'LEAN_FROM': {'nose': nose - .60, 'tail': F.lean}, **more})
    if back: n.REAR_GLASS = tuple(back)
    n.TURNS = tuple(getattr(F, 'turns', ())); s = Shape(n)
    if hasattr(F, 'last'):                                   # the last turns of the side glass and its end by where they are seen: [(y, z)]
        us = [next(u for u, z in true_line(s, [q]) if n.TAIL < u < n.NOSE) for q in F.last]
        n.TURNS, n.DLO_REAR = tuple(us[:-1]), us[-1]; s = Shape(n)
    T['ZS'], T['ZE'], T['ZT'] = true_line(s, F.belt), true_line(s, F.glass), true_line(s, F.top, True)
    zt = pchip(T['ZT']); T['ZC'] = [(u, zt(u) - (drop[0](u) - drop[1](u))) for u in sorted({*(u for u, _ in T['ZT']), *(up(u) for u, _ in n0.T['ZC'])}, reverse=True)]
    if 'XE' not in getattr(F, 'wide', {}):                    # the upper edge of the glass lies on the slope from the belt to the roof, however low it runs
        zs, ze, zc, xc, ws, xe = (pchip(T[k]) for k in ('ZS', 'ZE', 'ZC', 'XC', 'WS', 'XE')); us = sorted({u for k in ('ZE', 'ZC', 'XC') for u, _ in T[k] if u < n.WS_TOP} | {n.WS_TOP}, reverse=True)
        T['XE'] = [q for q in T['XE'] if q[0] > n.WS_TOP + .001] + [(u, ws(u) + (min(ws(u), xc(u) + .082) - ws(u)) * max(0, min(1, (ze(u) - zs(u)) / max(.02, zc(u) - .046 - zs(u))))) for u in us]
    if back:
        for k in ('XC', 'ZC', 'ZT'):
            f = pchip(T[k]); T[k] = straight(sorted({u: v for u, v in [*T[k], *((b, f(b)) for b in back)]}.items(), reverse=True), *back)
    for k in ('XE', 'ZE', 'XC', 'ZC', 'ZT'):                  # the screen is flat between its two ends: they must be points of the tables
        f = pchip(T[k]); T[k] = sorted({**dict(T[k]), **{b: f(b) for b in (n.COWL, n.WS_TOP)}}.items(), reverse=True)
    return n, Shape(n)

def ends(n): return [n.COWL, n.WS_TOP, n.DLO_FRONT, n.DLO_REAR, n.AXLE, -n.AXLE, *n.TURNS, *(getattr(n, 'REAR_GLASS', None) or ())]

# --------------------------------------------------------------------------------------------------------- the pieces
def lens(surf, g, way, cols, mat, edge='black', e=.009, slant=None, lift=.007):
    """A lamp round a corner by the columns of kit.wrap() with a dark edge round it."""
    slant = slant or (38 if way > 0 else 42)
    if edge: template.lens_edge(surf, g, way, slant, cols, edge)
    band(surf, g, mat, wrap(surf, way, slant, cols), lift, 1, True)
def field(surf, g, way, cols, mat, lift=.012, slant=None): band(surf, g, mat, wrap(surf, way, slant or (38 if way > 0 else 42), cols), lift, 1, True)
def face(surf, g, way, pts, mat, lift=.005, both=None):
    """A piece of an end by its closed outline (x, z), seen from straight on: right of the middle on both sides, or across it."""
    both = min(p[0] for p in pts) > -.001 if both is None else both
    band(surf, g, mat, flat(way, outline(pts)), lift, 1, both)
def tall(surf, g, mat, rows, lift=.009):
    """A tall lamp up a rear corner, rows as of kit.tower(): a piece between each two rows, as the exact cut loses a long twisted one."""
    for a, b in zip(rows, rows[1:]): band(surf, g, mat, tower(surf, -1, 42, [a, b]), lift, 1, True)
def pillar(surf, zs, wide, deep, off=0):
    """Rows for tall(): from off inside the outermost point one sees from behind at each height, wide broad, its outer edge deep ahead of the inner one."""
    rows = []
    for h in zs:
        y = lambda x: surf.hit((x, -3.7, h), BACK)[0]; w = next(v / 100 for v in range(100, 20, -1) if y(v / 100)) - off; rows.append((h, w - wide, y(w - wide).y + deep))
    return rows
def bar(surf, g, way, half, lo, hi, mat, lift=.010): band(surf, g, mat, flat(way, [(-half, lo, hi), (half, lo, hi)]), lift)
def mirror_pts(pts): return pts + [(-x, z) for x, z in reversed(pts)]
def plate(surf, g, way, lo, back='black', lift=.012):
    if back: band(surf, g, back, flat(way, mirrored([(0, lo - .012, lo + .112), (.272, lo - .012, lo + .112)])), lift - .005)
    band(surf, g, 'white', flat(way, mirrored([(0, lo, lo + .100), (.255, lo, lo + .100)])), lift)
def across(surf, g, way, pts, w=.010, mat='black', lift=.003): line(surf, g, [(x, way * kit.AHEAD, z) for x, z in pts], (0, -way, 0), w, mat, lift, both=pts[0][0] >= 0)
def foot(s, surf, g, way, h, half=.58, mat='black'):
    """The dark lower edge of an end, h high in the middle, round the corners to the wheel arch: it follows the floor of the body, which rises to the ends."""
    n = s.n; e, a = (n.NOSE, n.AXLE + n.ARCH_R['front'] + .03) if way > 0 else (n.TAIL, -n.AXLE - n.ARCH_R['rear'] - .03); z = lambda u: s.c['ZB'](u) + .022; m = e - way * .24
    kit.around_end(surf, g, mat, way, 38 if way > 0 else 42, [('x', 0, z(e), z(e) + h), ('x', half, z(e), z(e) + h), ('u', m, z(m), z(m) + h * .8), ('u', a, z(a), z(a) + h * .5)], .006)
def bonnet(s, surf, g, gaps, creases=(), w=.012, mat='black'):
    """Its gaps and creases [(x, y)] from above, and the dark edge under the windscreen."""
    n = s.n; line(surf, g, [(x, y, 3) for x, y in gaps], DOWN, .009)
    for q in creases: line(surf, g, [(x, y, 3) for x, y in q], DOWN, w, mat)
    k = s.c['XC'](n.COWL) / .716; f = lambda x, u: s.place(x, u, 1, True)[1]
    band(surf, g, 'black', [((x * k, f(x * k, n.COWL + .065), 0), (x * k, f(x * k, n.COWL), 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)

def flank(s, surf, g, n, c, q):
    """The doors, handles, creases, pillars and mirrors. q: b, r: the rear edges of the front door and of the rear window's frame; pillars [((y, z), (y, z),
    width)] on the glass; creases [(points, width, colour, lift)]; handles [(y, z)]; edge: the frame of the glass; arch: the colour of the arches' edges; rear: the rear door's own line; sill."""
    d = c['door']; F, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; sill = q.get('sill', max(d['sill'], s.c['ZB'](0) + .05)); z1 = belt(0)
    line(surf, g, side([(F - .04, belt(F - .04) - .004), (F, z1 * .72), (F - .01, z1 * .5), (F - .03, sill)]), SIDE); line(surf, g, side([(F - .03, sill), (B, sill)]), SIDE)
    line(surf, g, side([(B, sill), (B, z1 * .65), (B - .03, belt(B) - .004)]), SIDE)
    line(surf, g, side([(B, sill), *q['rear']]), SIDE)
    fa, ra = n.AXLE - n.ARCH_R['front'], -n.AXLE + n.ARCH_R['rear']; line(surf, g, side([(fa - .02, sill - .03), (ra + .02, sill - .03)]), SIDE, q.get('foot', .012), lift=.006)
    for y, z in q['handles']: kit.handle(surf, g, y, z, q.get('grip', 'paint'))
    for pts, w, mat, lift in q.get('creases', ()): line(surf, g, side(pts), SIDE, w, mat, lift)
    for a, b, w in q['pillars']: line(surf, g, side([a, b]), SIDE, w, lift=.004)
    x = n.DLO_FRONT - .24; line(surf, g, side([(x, belt(x)), (x - .02, min(belt(x) + .13, s.c['ZE'](x - .02) - .012))]), SIDE, .03, lift=.004)
    stops = kit.stations(n.NOSE, n.TAIL, STEP, ends(n), TIPS); edge = q.get('edge', 'black'); kit.window_edge(s, g, stops, .018, .006, q.get('over', edge), foot=False); kit.window_edge(s, g, stops, .018, .006, edge, top=False)
    X = s.c['WS'](x); dx, dy, dz = q.get('mirror', (0, 0, 0)); kit.mirrors(g, X - .035 + dx, x + .01 + dy, belt(x) + .085 + dz, .077, .062, ((X - .075, x + .10 + dy, belt(x) - .01), (X + .045, x + .055 + dy, belt(x) + .03 + dz)))
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, q.get('arch', 'paint'), max(n.TYRE_R * .92, s.c['ZB'](n.AXLE) + .07), q.get('lip', .034))

def far(s, surf, lod, n, c, q):
    """A plainer body's lamps and dark pieces: head, tail: three columns of kit.wrap() each; fronts, rears [(half width at the foot, at the head, low, high, colour)]."""
    g = Geo(); seen = lambda e, d, H: [p.y for p in (surf.hit((a, e, h), d)[0] for a in (.001, .1, .2, .4) for h in H) if p]
    f, r = max(seen(3, BACK_ON, (.42, .48, .54, .60, .68))), min(seen(-3, BACK, (.46, .52, .58, .68)))
    kit.corner(surf, g, 1, q['head'], 'head', .03, .12); t = q['tail']; kit.corner(surf, g, -1, t if lod == 1 else [t[0], t[-1]], 'tail', .02, .17)
    for list_, e, way in ((q['fronts'], f, 1), (q.get('rears', ()), r, -1)):
        for i, (a, b, lo, hi, mat) in enumerate(list_):
            if lod == 1 or i < 2 and way > 0: kit.across(g, e + way * (.010 + .004 * i), way, a, b, lo, hi, mat)
    kit.floor(g, .80 * c['hull']['size'][0] / 1.86, n.NOSE - .2, n.TAIL + .2, min(.20, s.c['ZB'](0) + .015)); return g

# ------------------------------------------------------------------------------------------------------------- build
def build(c, F):
    n, s = numbers(c, F); kit.AHEAD = min(3.7, n.NOSE + 1.3); back = getattr(n, 'REAR_GLASS', None)
    full = kit.cut(kit.loft(n, s, STEP, keys=ends(n), tips=TIPS), n, 20); surf, g = Body(full), Geo()
    F.front(s, surf, g, n, c); flank(s, surf, g, n, c, F.side); F.rear(s, surf, g, n, c); full.extend(g)
    q = kit.Numbers(**{**vars(n), 'BULGE': {'nose': .05, 'tail': .02}, 'DARK_FOOT': False}); last = back[0] if back else n.TURNS[0] if n.TURNS else n.DLO_REAR; keys = [n.COWL, n.WS_TOP, last, *(back[1:] if back else ())]
    l1 = plain(kit.cut(kit.loft(q, s, 1.5, pick=[0, 2, 6, 7, 8, 9, 11], tips=(0, .09), keys=[*keys, n.DLO_REAR]), n, 6)); l1.extend(far(s, Body(l1), 1, n, c, F.far))
    s.dlo_rear = last; o = to_object(kit.loft(q, s, max(1.8, (n.NOSE - n.TAIL) / 2.45) if back else 1.8, pick=[0, 2, 6, 7, 8, 11], tips=(0, .10), keys=keys), 'l2', closed=True); l2 = plain(from_object(o)); remove(o)
    l2.extend(far(s, Body(l2), 2, n, c, F.far))
    return {'': full, 'lod1_': l1, 'lod2_': l2, 'wheel_': kit.wheel(n.TYRE_R, *F.wheel)}, n

def run(name, F):
    o = kit.options(); os.makedirs(os.path.dirname(os.path.abspath(o['out'])), exist_ok=True); rows = template.rows_of()
    if name not in rows: raise SystemExit(name + ' has no row in public/car-types.js')
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups, n = build(rows[name], F); kit.run(o, 'B2128', groups, [''], n)
