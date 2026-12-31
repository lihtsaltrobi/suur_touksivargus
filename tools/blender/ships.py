# B1827: the ships in the harbours, the island ferries, the yachts at the jetties and the three boats one sails, made in Blender
# from code after astra's sheets. Made-up designs: no line, name, flag or badge of anybody's.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/ships.py -- --out public/models/ships.glb
#
# See vessel_kit.py for the frame and the names. y = 0 is the water, for the three sailed boats the sailor's feet (the water is
# .12 below). What must stay where the game has it: the length and beam (ships-rules.js, boat-rules.js, ferry-rules.js layout()),
# the decks one walks on (ships.js shapes), a flat side behind each name plate (nameplate(), names()), the mast and the boom's
# joint of the Purjekas (boats.js), and room for the sailor, who stands at the origin.
import math, sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vessel_kit import Vessel, rect, octo, lerp, flip, mid0, write

# --------------------------------------------------------------------------------------------------- parts of the big ships
CUTS = (.25, .5, .72, .88, 1)
def plan(y, b, stern, shoulder, stem, p, run=(.94, 5), sheer=None):
    """One level of the right side, stern to bow: straight from the run to the shoulder, then closing; p: how full the bow is."""
    pts = [(b * run[0], stern), (b, stern - run[1]), (b, shoulder)] + [(b * (1 - f ** p), shoulder + (stem - shoulder) * f) for f in CUTS]
    return [(x, y if sheer is None else sheer(z), z) for x, z in pts]
def level(lines, y, t=0):
    """The line in which a deck at the height y meets the hull's side, t metres inside it."""
    out = []
    for i in range(len(lines[0])):
        for a, b in zip(lines, lines[1:]):
            if a[i][1] <= y <= b[i][1] + 1e-6: f = (y - a[i][1]) / max(b[i][1] - a[i][1], 1e-6); x, _, z = lerp(a[i], b[i], f); break
        out.append((max(x - t, 0), y, z + (t * 2.4 if x <= t else -t if i == 0 else 0)))
    return out
def bulwark(g, mat, deck, top, t=.3, start=2, cap=None):
    """The raised side round the bow: its outside from the deck's line to the top's, its rim and its inside."""
    a, b = deck[start:], top[start:]; g.rows([a, b], [mat])
    inside = lambda q: [(max(x - t, 0), y, z + (t * 2.2 if x < t else t * .3)) for x, y, z in q]; ia, ib = inside(a), inside(b)
    for i in range(len(a) - 1):
        g.face_((cap or mat) + '+', [b[i], b[i + 1], ib[i + 1], ib[i]], out=(0, 1, 0)); g.face_(mat + '+', [ia[i], ia[i + 1], ib[i + 1], ib[i]], out=(-1, 0, .35))
def gate(g, e, b, y0, y1):
    """The stern door the cars drive through: a dark frame, the door and its ribs."""
    z = lambda k: e + k; r = lambda m, w, a, c, k, x=0: g.poly(m, [(x - w, a, z(k)), (x + w, a, z(k)), (x + w, c, z(k)), (x - w, c, z(k))], out=(0, 0, 1))
    r('dark', b * .36, y0, y1, .1); r('steel', b * .33, y0 + .4, y1 - .4, .2)
    for x in (-.22, 0, .22): r('dark', .12, y0 + .5, y1 - .5, .28, b * x)
def mast(g, y, z, h, w=2.2):
    g.tube('steel', [(0, y, z), (0, y + h, z)], 4, [.34, .12]); g.box('steel', 0, y + h * .55, z, w * 2, .2, .2, skip='b'); g.box('white', 0, y + h * .8, z, w * 1.5, .32, .4); g.box('dark', 0, y + h, z, .5, .5, .5, skip='b')
def funnel(g, y, z0, z1, h, w, lean, x=0, mat='funnel', top='top', pipes=2):
    """A raked funnel from z0 (its front) to z1, h high, w half wide, its top `lean` further aft and smaller, the cap in the second colour."""
    at = lambda f: [(x + a * w * (1 - .16 * f), y + h * f, z) for a, z in ((-.62, z0 + lean * f), (.62, z0 + lean * f), (1, z0 + lean * f + (z1 - z0) * .22), (1, z1 + lean * f * .35), (-1, z1 + lean * f * .35), (-1, z0 + lean * f + (z1 - z0) * .22))]
    g.block(mat, at(0), at(.76)); g.block(top, at(.76), at(1), top='dark')
    zm = (z0 + z1) / 2 + lean * .7
    for i in range(pipes): g.box('dark', x + (i - (pipes - 1) / 2) * w * .8, y + h + .5, zm, .8, 1.1, 1.1, skip='b')
def lifeboat(g, x, y, z, l=7.4, w=2.2, h=1.5, hull='orange', cover='orange', arms=True):
    """A boat hung on the right side; its inner side lies at the wall."""
    o, i = x + w / 2, x - w / 2; A, B, C, D, E, F = [(z + a * l / 2, y + b * h) for a, b in ((-1, .12), (-.74, -.5), (.74, -.5), (1, .12), (.72, .56), (-.72, .56))]
    p = lambda q, X: (X, q[1], q[0]); hull, cover = hull + '+', cover + '+'; n = w * .12
    g.poly(hull, [p(A, o), p(B, o - n), p(C, o - n), p(D, o)], out=(1, 0, 0)); g.poly(hull, [p(B, o - n), p(C, o - n), p(C, i), p(B, i)], out=(0, -1, 0))
    for a, b, s in ((A, B, -1), (D, C, 1)): g.poly(hull, [p(a, o), p(b, o - n), p(b, i), p(a, i)], out=(0, -.3, s))
    g.poly(cover, [p(A, o), p(D, o), p(E, o - n), p(F, o - n)], out=(1, .5, 0)); g.poly(cover, [p(F, o - n), p(E, o - n), p(E, i), p(F, i)], out=(0, 1, 0))
    for a, b, s in ((A, F, -1), (D, E, 1)): g.poly(cover, [p(a, o), p(b, o - n), p(b, i), p(a, i)], out=(0, .5, s))
    if arms:
        for s in (-1, 1): Z = z + s * l * .3; g.face_('steel+', [(i - .3, y + h * .7, Z - .12), (i - .3, y + h * .7, Z + .12), (o - n, y + h * .95, Z + .12), (o - n, y + h * .95, Z - .12)], out=(0, 1, 0)); g.face_('steel+', [(o - n, y + h * .95, Z - .12), (o - n, y + h * .95, Z + .12), (o - n + .05, y + h * .3, Z + .12), (o - n + .05, y + h * .3, Z - .12)], out=(1, 0, 0))
def bridge(g, y0, y1, w, zb, zf, inset=1.4, wing=3.2, mat='side', roof='side', nose=.55, rake=.7):
    """The bridge right across the ship: its wings, the dark band of windows that leans out, a flat roof. zb: its back, zf: its front."""
    at = lambda y, a, k: [(w - a, y, zb), (w - a, y, zb - wing), (w * nose, y, zf - k), (0, y, zf - .9 - k)]; h = y1 - y0
    low, sill, head, top = at(y0, inset, -1.2), at(y0 + h * .28, 0, 0), at(y0 + h * .72, -.12, rake), at(y1, .15, rake - .1)
    g.rows([low, sill], [mat]); g.rows([sill, head, top], ['pane', mat])
    for a, b in ((low, sill), (sill, head), (head, top)): g.end(a[0], b[0], mat, (0, 0, 1))
    g.end((w * .8, sill[0][1], zb + .1), (w * .8, head[0][1], zb + .1), 'pane', (0, 0, 1))
    g.deck(roof, top); g.deck(mat, low, up=-1)

def astern(g, w, y0, y1, z, n=4):
    """A row of windows across a flat stern, so that at night some are dark."""
    for k in range(n): x0, x1 = w * (k + .12) / n, w * (k + .88) / n; g.poly('pane+', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], out=(0, 0, 1))
def car_ferry(L, B, sleek):
    """The two big car ferries: a flared, raked bow, the white house whose stern falls in steps, the bridge over its slanted front."""
    g = Vessel(); e, h, s = L / 2, B / 2, L / 184; k = 3 if sleek else 0
    fore = lambda z: 11 + 2.6 * max(0, min(1, (-e + 52 * s - z) / (50 * s))) ** 1.5
    lines = [plan(-2.5, h * .82, e - 7, -e + 62 * s, -e + 22 * s + k, 1.35), plan(1, h * .985, e - 3, -e + 58 * s, -e + 16 * s + k, 1.45), plan(7.1, h, e, -e + 55 * s, -e + 7.2 * s + k * .6, 1.8),
             plan(8.6, h, e, -e + 54 * s, -e + 5.2 * s + k * .5, 1.9), plan(11, h, e, -e + 52 * s, -e + 2.2 * s, 2.2)]
    top = plan(11, h + .02, e, -e + 52 * s, -e, 2.35, sheer=fore); mats = ['rust', 'hull', 'mark', 'hull']
    g.rows(lines, mats); bulwark(g, 'side', lines[-1], top)
    for a, b, m in zip(lines, lines[1:], mats): g.end(a[0], b[0], m, (0, 0, 1))
    g.deck('deck', lines[-1]); gate(g, e, B, 1.6, 9.0)
    # The house: one flat side whose stern falls in steps, each with an open deck.
    w = h - .3; steps = [(14, e - 5 * s), (17, e - 10 * s), (20, e - 15 * s), (23, e - 20 * s), (26, e - 26 * s)]; z0 = -e + 50 * s; y = 11; side = [(w, 11, z0)]
    for i, (Y, z) in enumerate(steps):
        side += [(w, y, z), (w, Y, z)]; g.end((w, y, z), (w, Y, z), 'side', (0, 0, 1)); z1 = steps[i + 1][1] if i < 4 else z0 - 4
        if i < 4: g.end((w, Y, z), (w, Y, z1), 'deck', (0, 1, 0)); astern(g, w * .84, Y + .8, Y + 2.2, z1 + .12)
        y = Y
    side += [(w, 26, z0)]; g.poly('side+', side, out=(1, 0, 0))
    # Its front: a low house with a deck on it, and the slanted face up to the bridge.
    front = lambda y, zf, a=0: [(w, y, z0), (w - a, y, z0 - 6 * s), (w * .7, y, zf + 4 * s), (w * .34, y, zf), (0, y, zf - 1.2)]
    f = [front(11, -e + 25 * s, .2), front(17, -e + 30 * s, .5), front(17, -e + 35 * s, .8), front(26, -e + 39.5 * s, .4)]
    g.rows(f[:2], ['side']); g.rows(f[2:], ['side'])
    for i in range(4): g.face_('deck+', [f[1][i], f[1][i + 1], f[2][i + 1], f[2][i]], out=(0, 1, 0))
    for i, us in ((3, (.1, .92)), (2, (.12, .88)), (1, (.15, .85))): g.pane('pane+', f[0][i], f[0][i + 1], f[1][i + 1], f[1][i], *us, .5, .74, out=(.3, 0, -1))
    for v in ((.2, .34), (.55, .69)):
        for i, n in ((3, 2), (2, 3), (1, 3)):
            for j in range(n): g.pane('pane+', f[2][i], f[2][i + 1], f[3][i + 1], f[3][i], (j + .16) / n, (j + .84) / n, *v, out=(.3, 0, -1))
    roof = [(w, 26, steps[-1][1]), *f[3]]; g.deck('deck', roof); bridge(g, 26, 29.3, h + .8, z0 + 1.5, -e + 38 * s)
    # Windows, the boats in front of a dark gallery, and the wave of the second colour that rises to the stern.
    n = 4 if sleek else 5; first = -e + 63 * s; last = first + (n - 1) * 11.6; x = w + .2
    g.poly('dark+', [(w + .12, 16.7, first - 5.4), (w + .12, 16.7, last + 5.4), (w + .12, 20.4, last + 5.4), (w + .12, 20.4, first - 5.4)], out=(1, 0, 0))
    for i in range(n): lifeboat(g, w + 1.05, 18.5, first + i * 11.6)
    near = lambda y, z: 16 < y < 21 and first - 7 < z < last + 7
    g.windows(x, [14.1, 18], -e + 49 * s, e - 17 * s, 3.3, skip=near); g.windows(x, [21.8, 24.4], -e + 49 * s, e - 28 * s, 3); g.windows(h + .06, [4.4], 0 if sleek else 2, e - 24 * s, 6, .9, .9)
    for zs in ([(e - 84 * s, 11.05), (e - 46 * s, 11.05), (e - 17 * s, 20), (e - 28 * s, 20)], [(e - 95 * s, 11.05), (e - 89 * s, 11.05), (e - 33 * s, 20), (e - 37 * s, 20)]): g.poly('mark+', [(w + .1, y, z) for z, y in zs], out=(1, 0, 0))
    mast(g, 29.3, -e + 46 * s, 9)
    # The roof: the lounge aft and its glass, boxes of the machinery, the vents.
    g.block('side', rect(6, 26, e - 41 * s, e - 29 * s), rect(5.4, 28.6, e - 40.4 * s, e - 29.6 * s), top='side'); g.poly('pane', [(-4.6, 26.8, e - 29 * s + .02), (4.6, 26.8, e - 29 * s + .02), (4.4, 28, e - 29.3 * s + .1), (-4.4, 28, e - 29.3 * s + .1)], out=(0, 0, 1))
    for z, d in ((-e + 62 * s, 9), (-e + 80 * s, 12)): g.box('side+', 5.4, 26.7, z, 3.4, 1.4, d, skip='b')
    for z in (-e + 72 * s, -e + 94 * s): g.box('steel+', 9.4, 26.6, z, 1.6, 1.2, 1.6, skip='b')
    # Anchors in their pockets.
    a, b = lines[1], lines[2]; g.pane('dark+', a[5], a[6], b[6], b[5], .3, .62, .72, .96, out=(1, 0, -1)); return g
def funnels(L, xs, sleek):
    def make():
        g = Vessel(); e, s = L / 2, L / 184
        for x, z in xs: funnel(g, 26, e + z * s, e + (z + 13) * s, 9.4, 3.6 if sleek else 4.8, 4.6, x)
        return g
    return make

def cruise():
    g = Vessel(); L, B = 172, 24; e, h = L / 2, B / 2; fore = lambda z: 10 + 2.8 * max(0, min(1, (-e + 40 - z) / 38)) ** 1.4
    lines = [plan(-2.5, h * .82, e - 6, -e + 54, -e + 20, 1.35), plan(1, h * .985, e - 2, -e + 46, -e + 14, 1.45), plan(6.4, h, e, -e + 37, -e + 6.6, 1.8), plan(8.3, h, e, -e + 36, -e + 4.4, 2),
             plan(8.85, h, e, -e + 36, -e + 3.7, 2.05), plan(10, h, e, -e + 36, -e + 2.2, 2.2)]
    top = plan(10, h + .02, e, -e + 36, -e, 2.35, sheer=fore); mats = ['rust', 'hull', 'side', 'mark', 'side']
    g.rows(lines, mats); bulwark(g, 'side', lines[-1], top); g.deck('deck', lines[-1])
    for a, b, m in zip(lines, lines[1:], mats): g.end(a[0], b[0], m, (0, 0, 1))
    # Two storeys of house: the lower one full of balconies, the upper one a little narrower; both fall in steps astern.
    def house(w, y0, steps, z0):
        y = y0; side = [(w, y0, z0)]
        for i, (Y, z) in enumerate(steps):
            side += [(w, y, z), (w, Y, z)]; g.end((w, y, z), (w, Y, z), 'side', (0, 0, 1)); astern(g, w * .84, y + .7, y + 2.1, z + .12)
            if i + 1 < len(steps): g.end((w, Y, z), (w, Y, steps[i + 1][1]), 'deck', (0, 1, 0))
            y = Y
        g.poly('side+', side + [(w, y, z0)], out=(1, 0, 0))
    w, u, z0 = h - .3, h - 1.3, -e + 47
    house(w, 10, [(12.8, e - 5), (15.5, e - 8.5), (18.2, e - 12), (21, e - 15.5)], z0); house(u, 21, [(24.5, e - 21), (28, e - 26)], z0)
    g.end((w, 21, e - 15.5), (w, 21, e - 21), 'deck', (0, 1, 0)); g.face_('deck+', [(w, 21, e - 21), (u, 21, e - 21), (u, 21, z0), (w, 21, z0)], out=(0, 1, 0))
    front = lambda w, y, zf, a: [(w, y, z0), (w - a, y, z0 - 8), (w * .7, y, zf + 5), (w * .34, y, zf), (0, y, zf - 1.6)]
    f = [front(w, 10, -e + 21, .2), front(w, 21, -e + 30, 1), front(u, 21, -e + 33, .8), front(u, 28, -e + 38, .5)]
    g.rows(f[:2], ['side']); g.rows(f[2:], ['side'])
    for i in range(4): g.face_('deck+', [f[1][i], f[1][i + 1], f[2][i + 1], f[2][i]], out=(0, 1, 0))
    for i, n in ((3, 2), (2, 3), (1, 3)):
        for v in ((.3, .4), (.55, .65), (.8, .9)):
            for j in range(n): g.pane('pane+', f[0][i], f[0][i + 1], f[1][i + 1], f[1][i], (j + .14) / n, (j + .86) / n, *v, out=(.3, 0, -1))
        for j in range(n): g.pane('pane+', f[2][i], f[2][i + 1], f[3][i + 1], f[3][i], (j + .14) / n, (j + .86) / n, .42, .7, out=(.3, 0, -1))
    # A slab with a white rail in front of every row of balcony doors, parted by walls into three fields.
    fields = [(z0 + 1, -14), (-12.4, 27), (28.6, e - 17)]
    for y in (13.5, 16.1, 18.7):
        for a, b in fields:
            c, d = (w, y - .95), (w + .75, y - .95); g.poly('side+', [(d[0], y - .95, a), (d[0], y - .95, b), (d[0], y - .1, b), (d[0], y - .1, a)], out=(1, 0, 0)); g.poly('side+', [(w, y - 1, a), (w, y - 1, b), (d[0], y - .95, b), (d[0], y - .95, a)], out=(0, -1, 0))
            g.poly('steel+', [(w, y - .8, a), (w, y - .8, b), (d[0], y - .8, b), (d[0], y - .8, a)], out=(0, 1, 0)); g.windows(w + .15, [y + .2], a + 1.6, b - 1.2, 2.9, 2.2, 1.7)
    for z in (z0 + .5, -13.2, 27.8, e - 16.5): g.box('side+', w + .45, 16.2, z, .9, 9, 1.1, skip='lbt')
    for y in (23, 26.2): g.windows(u + .15, [y], z0 + 1.5, e - 28 if y > 24 else e - 23, 2.9, 2.2, 1.5)
    g.windows(h + .06, [4.2], -e + 54, e - 14, 5, .9, .9)
    for i in range(6): lifeboat(g, h + .9, 11.2, -e + 56 + i * 12.4)
    g.deck('deck', [(u, 28, e - 26), *f[3]]); bridge(g, 28, 31.2, h + .4, z0 + 1, -e + 36.5); mast(g, 31.2, -e + 45, 8)
    funnel(g, 28, e - 50, e - 36, 9.4, 4.4, 4.6)
    g.block('side', rect(5.4, 28, -e + 62, -e + 82), rect(5.2, 28.6, -e + 62.2, -e + 81.8), top='pool'); g.block('pool', rect(3, 28, -e + 86, -e + 91), rect(3, 28.5, -e + 86, -e + 91), top='pool')
    for z in (-e + 97, -e + 106): g.box('side', 0, 28.8, z, 11, 1.6, 5, skip='b')
    # The slide: a tower and a pink chute that bends down to the small pool.
    g.box('slide', 5, 30.2, e - 58, 1.8, 4.4, 1.8, skip='b'); g.tube('slide', [(4.6, 32, e - 59), (1.6, 30.6, e - 64), (3.4, 29.6, e - 70), (1, 28.8, e - 75)], 5, .7)
    return g

def freight():
    g = Vessel(); L, B = 150, 23; e, h = L / 2, B / 2
    lines = [plan(-2.5, h * .84, e - 7, -e + 44, -e + 15, 1.35), plan(1.6, h * .985, e - 2, -e + 40, -e + 10, 1.5), plan(8.1, h, e, -e + 33, -e + 3.4, 1.9), plan(8.65, h, e, -e + 33, -e + 2.8, 1.95), plan(10, h, e, -e + 32, -e + 1.6, 2.1)]
    mats = ['rust', 'hull', 'line', 'hull']; g.rows(lines, mats)
    for a, b, m in zip(lines, lines[1:], mats): g.end(a[0], b[0], m, (0, 0, 1))
    g.deck('deck', lines[-1]); gate(g, e, B, 2, 8)
    # The raised bow with its bulwark, and the house on it.
    fd, y1 = -e + 52, 13.6; low = [(h, 10, fd)] + lines[-1][2:]; high = [(h, y1, fd)] + plan(y1, h, e, -e + 32, -e + .3, 2.2)[2:]; rim = [(h + .02, y1, fd)] + plan(y1, h + .02, e, -e + 32, -e, 2.3, sheer=lambda z: y1 + 1.7 * max(0, min(1, (-e + 32 - z) / 30)))[2:]
    g.rows([low, high], ['hull']); g.deck('deck', high); g.end((h, 10, fd), (h, y1, fd), 'side', (0, 0, 1)); bulwark(g, 'hull', high, rim, start=1, cap='line')
    f = lambda w, y, zb, zs, zf: [(w, y, zb), (w, y, zs), (w * .62, y, zf), (0, y, zf - 1)]
    a, b, c, d = f(10.4, y1, fd - 1, -e + 34, -e + 24), f(10.2, 17.2, fd - 1, -e + 35.5, -e + 27.5), f(9.6, 20.4, fd - 2, -e + 37, -e + 31), f(8, 20.4, fd - 3, -e + 38, -e + 33)
    g.rows([a, b, c], ['side', 'side']); g.end(a[0], b[0], 'side', (0, 0, 1)); g.end(b[0], c[0], 'side', (0, 0, 1)); g.deck('side', c)
    for x in (2.2, 5.2, 8.2):
        g.poly('pane+', [(x - .7, 15.1, fd - .9), (x + .7, 15.1, fd - .9), (x + .7, 16.3, fd - .9), (x - .7, 16.3, fd - .9)], out=(0, 0, 1)); g.pane('pane+', (x - .7, 17.2, fd - 1), (x + .7, 17.2, fd - 1), (x + .7, 20.4, fd - 2), (x - .7, 20.4, fd - 2), 0, 1, .4, .74, out=(0, 0, 1))
    for q, r in ((a, b), (b, c)):
        for n, i in ((5, 0), (2, 1), (2, 2)):
            for j in range(n): g.pane('pane+', q[i], q[i + 1], r[i + 1], r[i], (j + .22) / n, (j + .78) / n, .42, .74, out=(1, 0, 0) if i == 0 else (.4, 0, -1))
    bridge(g, 20.4, 23.8, h + .4, -e + 41, -e + 31.5); g.block('side', octo(4, 3, 23.8, z=-e + 37), octo(3.4, 2.5, 25.2, z=-e + 37), top='side'); mast(g, 25.2, -e + 38, 6.8)
    # The engine house astern with the funnel, and the cars' ramp between low walls.
    g.box('side', 0, 11.6, e - 11, 13, 3.2, 9, skip='b'); funnel(g, 13.2, e - 15, e - 8, 8, 2.9, 1.6); g.box('steel+', 9.6, 10.9, e - 7, 2, 1.8, 3, skip='b')
    for z in range(6): g.box('hull+', h - .25, 10.55, fd + 7 + z * 14.4, .5, 1.1, 11, skip='bl')
    # Trailers in rows, containers two high on some.
    for r in range(5):
        for c in range(6):
            if (r * 3 + c) % 7 == 0: continue
            z, x, t = fd + 8.4 + r * 14.4, (c - 2.5) * 3.4, 't%d' % ((r * 7 + c * 5) % 6); g.box(t, x, 12.45, z, 2.6, 2.9, 12.4, skip='b')
            if c in (0, 5): s = 1 if c else -1; g.poly('dark', [(x + s * 1.1, 10, z - 5.6), (x + s * 1.1, 10, z + 5.6), (x + s * 1.1, 11, z + 5.6), (x + s * 1.1, 11, z - 5.6)], out=(s, 0, 0))
            if (r + c) % 3 == 0: g.box('t%d' % ((r + c * 2) % 6), x, 15.2, z, 2.6, 2.6, 12.4, skip='b')
    a, b = lines[1], lines[2]; g.pane('dark+', a[5], a[6], b[6], b[5], .3, .6, .66, .9, out=(1, 0, -1)); return g

def icebreaker():
    """A spoon bow under a high sheer, the bridge right across, a funnel as wide as a house and the helicopter deck astern."""
    g = Vessel(); L, B = 92, 20; e, h = L / 2, B / 2; sheer = lambda z: 9.5 + 1.25 * max(0, min(1, (z - 24) / 20)) ** 2 + 3.4 * max(0, min(1, (-8 - z) / 38)) ** 1.6; run = (.9, 6)
    below = lambda d: (lambda z: sheer(z) - d)
    lines = [plan(-2.5, h * .74, e - 7, -e + 40, -e + 23, 1.7, run), plan(1.2, h * .95, e - 2, -e + 37, -e + 13.5, 1.9, run), plan(4.6, h * .99, e, -e + 34, -e + 7, 2, run),
             plan(0, h, e, -e + 31, -e + 2.5, 2.1, run, below(1.5)), plan(0, h, e, -e + 31, -e + 1.7, 2.15, run, below(1)), plan(0, h, e, -e + 31, -e, 2.2, run, sheer)]
    mats = ['rust', 'hull', 'hull', 'mark', 'hull']; g.rows(lines, mats)
    for a, b, m in zip(lines, lines[1:], mats): g.end(a[0], b[0], m, (0, 0, 1))
    deck = level(lines, 8.6, .35); rim = [(max(x - .35, 0), y, z + (.85 if x < .3 else -.35 if i == 0 else 0)) for i, (x, y, z) in enumerate(lines[-1])]; g.deck('deck', deck)
    for i in range(7): g.face_('hull+', [lines[-1][i], lines[-1][i + 1], rim[i + 1], rim[i]], out=(0, 1, 0)); g.face_('hull+', [deck[i], deck[i + 1], rim[i + 1], rim[i]], out=(-1, 0, .3))
    g.end(deck[0], rim[0], 'hull', (0, 0, -1)); g.end(rim[0], lines[-1][0], 'hull', (0, 1, 0))
    # The house: three storeys, each with its corners cut.
    f = lambda w, y, zb, zs, zf: [(w, y, zb), (w, y, zs), (w * .55, y, zf), (0, y, zf)]
    tiers = [(f(8.4, 8.6, 11, -14, -19.5), f(8.4, 11.8, 11, -13.6, -18.6)), (f(8.2, 11.8, 11, -13, -17.6), f(8, 15, 11, -12.4, -16.4)), (f(7, 15, 7, -11.6, -15.4), f(6.8, 19.4, 6.4, -10.6, -13.6))]
    for i, (a, b) in enumerate(tiers):
        g.rows([a, b], ['side']); g.end(a[0], b[0], 'side', (0, 0, 1)); g.deck('deck' if i < 2 else 'side', b)
        for j in range((2, 2, 0)[i]): x = 2.6 + j * 3.2; g.poly('pane+', [(x - .7, a[0][1] + 1.2, 11.08), (x + .7, a[0][1] + 1.2, 11.08), (x + .7, a[0][1] + 2.3, 11.08), (x - .7, a[0][1] + 2.3, 11.08)], out=(0, 0, 1))
        for j in range((8, 8, 5)[i]): z = -11.6 + j * 2.7; g.poly('pane+', [(a[0][0] + .06, y, z + s) for y, s in ((a[0][1] + 1.2, -.6), (a[0][1] + 1.2, .6), (a[0][1] + 2.3, .6), (a[0][1] + 2.3, -.6))], out=(1, 0, 0))
        for k, n in ((1, 2), (2, 2)):
            for j in range(n): g.pane('pane+', a[k], a[k + 1], b[k + 1], b[k], (j + .2) / n, (j + .8) / n, .38, .72 if i < 2 else .6, out=(.4, 0, -1))
    bridge(g, 19.4, 22.9, h + .3, -3.2, -13.2, 2.4, 5.2); g.block('side', octo(3.6, 3, 22.9, z=-7.5), octo(3, 2.4, 24.6, z=-7.5), top='side'); mast(g, 24.6, -7.5, 8.6, 2)
    funnel(g, 15, 1.5, 9, 8.8, 3.6, 1); g.box('side+', 5.6, 15.9, 3.4, 2, 1.8, 4, skip='b')
    lifeboat(g, 9.3, 15.6, 2.4, 6.4); g.box('orange+', 9.2, 9.3, 14.5, .9, 1.4, 2.6, skip='b')
    # The helicopter deck on its posts, with a ring and bars painted on it.
    z = e - 17; g.block('deck', octo(9, 8.6, 12.3, z=z), octo(9.3, 8.9, 12.9, z=z), top='deck', bottom='steel'); a, b = octo(5.6, 5.6, 12.98, z=z), octo(4.7, 4.7, 12.98, z=z)
    for i in range(8): g.poly('mark', [a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]], out=(0, 1, 0))
    for x, w, d in ((0, .55, 2.8), (-1.9, .45, 2.7), (1.9, .45, 2.7)): g.poly('white', [(x - w, 13, z - d), (x + w, 13, z - d), (x + w, 13, z + d), (x - w, 13, z + d)], out=(0, 1, 0))
    for zz in (-6.6, 6.6): g.tube('steel+', [(7, 8.6, z + zz), (7, 12.4, z + zz)], 4, .42)
    g.tube('steel+', [(7, 9.2, z - 6.6), (7, 12.1, z)], 4, .2); g.tube('steel+', [(7, 9.2, z + 6.6), (7, 12.1, z)], 4, .2)
    # The crane and the winch on the foredeck.
    g.block('orange', octo(1.1, 1.1, 8.6, -3.6, -26), octo(.8, .8, 12.2, -3.6, -26), top='orange'); g.tube('orange', [(-3.6, 11.8, -26), (-3.4, 14.4, -30), (-3, 15.2, -36)], 4, [.62, .5, .3], ends=(0, 1)); g.box('steel', 0, 9.3, -30, 5, 1.4, 1.8, skip='b'); g.box('dark+', 3, 9.2, -34, .8, 1.2, .8, skip='b')
    a, b = lines[1], lines[2]; g.pane('dark+', a[5], a[6], b[6], b[5], .2, .6, .5, .9, out=(1, 0, -1)); g.windows(h + .05, [5.2], -6, 34, 5, .9, .9); return g

def steamer():
    """The museum's: a long black hull with a sweeping white line, three buff funnels, two masts and white boats on davits."""
    g = Vessel(); L, B = 74, 19; e, h = L / 2, B / 2; sheer = lambda z: 7.5 + .7 * max(0, min(1, (z - 8) / 29)) ** 1.6 + 2.2 * max(0, min(1, (-6 - z) / 31)) ** 1.5; run = (.62, 9)
    below = lambda d: (lambda z: sheer(z) - d)
    lines = [plan(-2.5, h * .76, e - 6, -e + 32, -e + 11, 1.4, run), plan(1, h * .95, e - 2.4, -e + 30, -e + 6.6, 1.5, run), plan(4, h * .99, e, -e + 28, -e + 4.2, 1.7, run), plan(0, h, e + .1, -e + 26, -e + 1.2, 1.95, run, below(.75)), plan(0, h, e + .1, -e + 26, -e + .8, 2, run, below(.4)), plan(0, h, e + .1, -e + 26, -e, 2.05, run, sheer)]
    mats = ['rust', 'hull', 'hull', 'white', 'hull']; g.rows(lines, mats)
    for a, b, m in zip(lines, lines[1:], mats): g.end(a[0], b[0], m, (0, 0, 1))
    deck = level(lines, 7.2, .3); rim = [(max(x - .3, 0), y, z + (.7 if x < .3 else -.3 if i == 0 else 0)) for i, (x, y, z) in enumerate(lines[-1])]; g.deck('teak', deck)
    for i in range(7): g.face_('teak+', [lines[-1][i], lines[-1][i + 1], rim[i + 1], rim[i]], out=(0, 1, 0)); g.face_('white+', [deck[i], deck[i + 1], rim[i + 1], rim[i]], out=(-1, 0, .3))
    g.end(deck[0], rim[0], 'white', (0, 0, -1)); g.end(rim[0], lines[-1][0], 'teak', (0, 1, 0))
    # The long white house with the boat deck over it, the officers' house and the wooden wheelhouse.
    f = lambda w, y, z0, z1, c: [(w, y, z1), (w, y, z0 + c), (w - c, y, z0), (0, y, z0)]
    a, b = f(7, 7.2, -19, 23, 2.4), f(7, 10.4, -19, 23, 2.4); g.rows([a, b], ['white']); g.end(a[0], b[0], 'white', (0, 0, 1)); g.windows(7.06, [9], -14, 21, 3.2, 1.1, 1.1)
    for j in (.12, .55): g.pane('pane+', a[2], a[3], b[3], b[2], j, j + .28, .4, .74, lift=.06, out=(0, 0, -1))
    a, b = f(7.9, 10.4, -20.4, 24, 2.4), f(7.9, 10.65, -20.4, 24, 2.4); g.rows([a, b], ['teak']); g.end(a[0], b[0], 'teak', (0, 0, 1)); g.deck('teak', b); g.deck('white', a, up=-1)
    a, b = f(5, 10.65, -18.6, -9, 1.6), f(5, 13.3, -18.6, -9, 1.6); g.rows([a, b], ['white']); g.end(a[0], b[0], 'white', (0, 0, 1)); g.deck('teak', b); g.windows(5.06, [12.1], -15.6, -10, 2.6, 1.1, 1.1)
    for j in (.14, .58): g.pane('pane+', a[2], a[3], b[3], b[2], j, j + .28, .4, .74, lift=.06, out=(0, 0, -1))
    a, b, c = f(3.8, 13.3, -17.6, -12.4, 1.3), f(3.8, 14.4, -17.6, -12.4, 1.3), f(3.8, 15.6, -17.6, -12.4, 1.3); g.rows([a, b], ['brown']); g.rows([b, c], ['brown']); g.end(a[0], c[0], 'brown', (0, 0, 1))
    for i, us in ((0, (.12, .88)), (1, (.15, .85)), (2, (.08, .9))): g.pane('pane+', b[i], b[i + 1], c[i + 1], c[i], *us, .05, .85, lift=.05, out=(1, 0, -1))
    r = f(4.3, 15.6, -18.2, -12, 1.4), f(4.1, 15.95, -18, -12.2, 1.4); g.rows(r, ['white']); g.end(r[0][0], r[1][0], 'white', (0, 0, 1)); g.deck('white', r[1])
    # The funnels lean a little, with a black top and a rim; the cowls beside them.
    ring = lambda y, r, z: [(r * math.sin(math.tau * (i + .5) / 10), y, z + r * math.cos(math.tau * (i + .5) / 10)) for i in range(10)]
    for z in (-6, 4, 14):
        rows = [ring(10.65, 1.75, z), ring(18.9, 1.7, z + .5), ring(20.7, 1.7, z + .6)]; mid = lambda q, y: (0, y, sum(p[2] for p in q) / 10)
        g.strip('buff', rows[0], rows[1], (0, 14, z + .2)); g.strip('black', ring(18.9, 1.82, z + .5), ring(20.7, 1.82, z + .6), (0, 19, z + .5)); g.poly('black', ring(20.7, 1.82, z + .6), out=(0, 1, 0))
        g.tube('white+', [(3.4, 10.65, z - 3), (3.4, 12.6, z - 3), (3.4, 13.1, z - 3.6)], 5, [.42, .42, .62], ends=(0, 'red'))
    for z, H in ((-25, 27), (27.5, 26)):
        g.tube('buff', [(0, 7.2, z), (0, H, z + .4)], 5, [.36, .14]); g.box('buff', 0, 20.4, z + .25, 6.4, .22, .22); g.tube('buff', [(0, 9, z + (.3 if z < 0 else -.3)), (0, 14.5, z + (6 if z < 0 else -6) * .75)], 4, .14)
    for z in (-2, 8, 18): lifeboat(g, 7.2, 12.1, z, 6.6, 1.9, 1.3, 'white', 'cover')
    g.box('dark', 0, 7.9, -23 - 6, 4.4, 1.5, 2.6, skip='b'); g.box('dark+', 3, 7.7, 30, .8, 1, .8, skip='b'); g.box('teak', 0, 7.7, 26 + 5.5, 4, 1, 2.4, skip='b')
    a, b = lines[2], lines[3]; g.pane('steel+', a[5], a[6], b[6], b[5], .2, .5, .1, .5, out=(1, 0, -1)); g.windows(h + .05, [3], -8.5, 21, 4.2, .7, .7); return g

# ------------------------------------------------------------------------------------------------------ the island ferries
SIZES = {'big': (100, 20, 2.45), 'small': (52, 13, 2.2)}   # ferry-rules.js sizes and layout(): keep them the same
def praam(size):
    """B2320: a double-ended island ferry. Both ends are alike: a high coloured hull that is drawn in to the ramp and open there, the white house over the
    car deck on a casing along each side, the bridge in the middle on top. All of it lies where layout() in ferry-rules.js has it."""
    g = Vessel(); L, B, D = SIZES[size]; e, b = L / 2, B / 2
    both = lambda q: q + [(x, y, -z) for x, y, z in reversed(q)]
    def wall(x, y0, y1, z0, z1, mat, out=(1, 0, 0)): g.poly(mat, [(x, y0, z0), (x, y0, z1), (x, y1, z1), (x, y1, z0)], out=out)
    big = size == 'big'
    # The plan of the side at the deck, from the end to amidships, and how high the bulwark stands there.
    side = [(6.5, e, 3.6), (8.3, e - 2.6, 3.55), (9.55, e - 6, 3.3), (b, e - 11, 2.75), (b, 31, 2.4)] if big else [(4.4, e, 2.2), (5.5, e - 1.7, 2.1), (6.2, e - 4, 1.75), (b, e - 7, 1.3), (b, 17, 1.3)]
    n = len(side)
    line = lambda y, k, back: both([(x * k, y, z - back * (1 - i / (n - 1)) ** 1.5) for i, (x, z, _) in enumerate(side)])
    foul = .35 if big else .3; top = both([(x, D + h, z) for x, z, h in side]); flat = line(D, 1, 0)
    rows = [line(-2.6, .84, 7 if big else 4), line(-.5, .97, 3 if big else 1.8), line(foul, 1, 1.2 if big else .7), line(foul + .22, 1, 1.05 if big else .6), flat, top]
    g.rows(rows, ['rust', 'rust', 'white', 'hull', 'hull'])
    for a, c, m in zip(rows[:4], rows[1:5], ['rust', 'rust', 'white', 'hull']):
        for i, s in ((0, 1), (-1, -1)): g.end(a[i], c[i], m, (0, -.2, s))
    g.deck('asphalt', [(x - .05, D + .04, z) for x, y, z in flat])
    # The bulwark: a white rail on top and its inside.
    t = .35; ins = lambda q, y=None: [(x - t, h if y is None else y, z) for x, h, z in q]; it, fl = ins(top), ins(flat, D)
    for i in range(len(top) - 1):
        if i == n - 1: continue                                       # amidships the casing stands there
        g.face_('white+', [top[i], top[i + 1], it[i + 1], it[i]], out=(0, 1, 0)); g.face_('inner+', [fl[i], fl[i + 1], it[i + 1], it[i]], out=(-1, 0, 0))
    for i, s in ((0, 1), (-1, -1)): g.face_('white+', [flat[i], fl[i], it[i], top[i]], out=(0, 0, s))
    # Lanes between the cars, the stop lines before the ramps, yellow kerbs along the casings.
    lanes = [-4.8, -1.6, 1.6, 4.8] if big else [-1.7, 1.7]; stripe = lambda x0, x1, z0, z1, m='yellow': g.poly(m, [(x0, D + .09, z0), (x1, D + .09, z0), (x1, D + .09, z1), (x0, D + .09, z1)], out=(0, 1, 0))
    for x in lanes: stripe(x - .07, x + .07, -e + 9, e - 9, 'white')
    for s in (-1, 1): stripe(-side[0][0] + .6, side[0][0] - .6, s * (e - 1.7), s * (e - 1.35))
    if big:
        # The casings: white outside from the bulwark up, with a row of open ports; grey inside with doors and a hazard kerb.
        R, H1, H2, H3, top3 = 31, 5.2, 8, 10.6, 13.4
        g.poly('white+', [(b, D + 2.4, -R), (b, D + 2.4, R), (b, D + H1, R), (b, D + H1, -R)], out=(1, 0, 0))
        for i in range(12): z = (i - 5.5) * 5; wall(b + .03, D + 3, D + 4.3, z - 1.5, z + 1.5, 'dark+')
        g.poly('inner+', [(8.4, D, -29), (8.4, D, 29), (8.4, D + H1, 29), (8.4, D + H1, -29)], out=(-1, 0, 0)); g.poly('yellow+', [(8.37, D, -29), (8.37, D, 29), (8.37, D + .5, 29), (8.37, D + .5, -29)], out=(-1, 0, 0))
        for z in (-20, 0, 20): wall(8.36, D + .15, D + 2.35, z - .7, z + .7, 'band+', (-1, 0, 0))
        for s in (-1, 1): g.poly('white+', [(8.4, D, s * 29), (b, D, s * 29), (b, D + H1, s * R), (8.4, D + H1, s * R)], out=(0, 0, s))
        g.poly('inner', [(-8.4, D + H1, -R), (8.4, D + H1, -R), (8.4, D + H1, R), (-8.4, D + H1, R)], out=(0, -1, 0))
        # The saloon: the full breadth, its ends leaning in; a dark band of windows all the way, a sash of points under it.
        S = 27.4; lo, hi = rect(b, D + H1, -R, R), rect(b - .15, D + H2, -S, S); g.block('white', lo, hi, top='grey')
        for i in range(16): z = (i - 7.5) * 3.3; g.poly('pane+', [(b + .02, D + 6.15, z - 1.5), (b + .02, D + 6.15, z + 1.5), (b - .06, D + 7.45, z + 1.5), (b - .06, D + 7.45, z - 1.5)], out=(1, 0, 0))
        for i in range(24): z = (i - 11.5) * 2.4; g.poly('band+', [(b + .05, D + 5.02, z - 1.2), (b + .05, D + 5.02, z + 1.2), (b + .04, D + 5.95, z)], out=(1, 0, 0))
        f = lambda y: R + (S - R) * (y - H1) / (H2 - H1)
        for s in (-1, 1):
            for i in range(5): x = (i - 2) * 3.7; g.poly('pane', [(x - 1.6, D + 6.2, s * (f(6.2) + .06)), (x + 1.6, D + 6.2, s * (f(6.2) + .06)), (x + 1.6, D + 7.45, s * (f(7.45) + .06)), (x - 1.6, D + 7.45, s * (f(7.45) + .06))], out=(0, 0, s))
            # The coloured board over the mouth of the car deck.
            g.poly('hull', [(-8.4, D + 4.45, s * (R + .02)), (8.4, D + 4.45, s * (R + .02)), (8.4, D + H1 + .5, s * (f(H1 + .5) + .05)), (-8.4, D + H1 + .5, s * (f(H1 + .5) + .05))], out=(0, 0, s))
            g.poly('hull', [(-8.4, D + 4.45, s * (R - .5)), (8.4, D + 4.45, s * (R - .5)), (8.4, D + H1, s * (R - .5)), (-8.4, D + H1, s * (R - .5))], out=(0, 0, -s))
        # The deck house over it, the rail round the open deck, the boats and the rafts.
        w2, z2 = 7, 15.5; g.block('white', rect(w2, D + H2, -z2 - 2, z2 + 2), rect(w2 - .1, D + H3, -z2, z2), top='grey')
        for i in range(12): z = (i - 5.5) * 2.6; wall(w2 + .02, D + 8.75, D + 9.85, z - .95, z + .95, 'pane+')
        for s in (-1, 1):
            for x in (-4, 0, 4): g.poly('pane', [(x - 1.7, D + 8.8, s * (z2 + 1.42)), (x + 1.7, D + 8.8, s * (z2 + 1.42)), (x + 1.7, D + 9.9, s * (z2 + .6)), (x - 1.7, D + 9.9, s * (z2 + .6))], out=(0, .2, s))
            for y in (.55, 1.1): g.tube('white', [(-b + .35, D + H2 + y, s * (S - .2)), (b - .35, D + H2 + y, s * (S - .2))], 3, .035)
            g.tube('steel', [(0, D + H2, s * (S - 3)), (0, D + H2 + 8.5, s * (S - 3))], 4, [.24, .1]); g.box('white', 0, D + H2 + 6.4, s * (S - 3), 2.2, .16, .16, skip='b')
        for y in (.55, 1.1): g.tube('white+', [(b - .35, D + H2 + y, -S + .2), (b - .35, D + H2 + y, S - .2)], 3, .035)
        for i in range(12): z = (i - 5.5) * 4.9; g.tube('white+', [(b - .35, D + H2, z), (b - .35, D + H2 + 1.1, z)], 3, .035)
        for z in (-21.5, 21.5): lifeboat(g, b - 1.35, D + H2 + 1.7, z, 6.6, 2.1, 1.5)
        for z in (-12, -9.4, 9.4, 12): g.tube('white+', [(b - 1.4, D + H2 + .8, z - .8), (b - 1.4, D + H2 + .8, z + .8)], 6, .5, ends=(1, 1))
        for z in (-10.4, 10.4): funnel(g, D + H3, z - 1.9, z + 1.9, 4.6, 1.25, 0, 4.7, 'funnel', 'dark', 1); funnel(g, D + H3, z - 1.9, z + 1.9, 4.6, 1.25, 0, -4.7, 'funnel', 'dark', 1)
        bw, bz, by, bt, wing = 6.4, 4.1, H3, top3, b + .4
    else:
        # Ormsö's kind: a white side with a wide opening at each end of it, a casing in the middle and the wheelhouse on top.
        H1, H2 = 4.6, 5.2; o, m, y1 = 17, 9.4, 3.7
        g.poly('white+', [(b, D + y1, -o), (b, D + y1, o), (b, D + H2, o - 1.6), (b, D + H2, -o + 1.6)], out=(1, 0, 0)); g.poly('white+', [(b - .5, D + y1, -o), (b - .5, D + y1, o), (b - .5, D + H2, o - 1.6), (b - .5, D + H2, -o + 1.6)], out=(-1, 0, 0))
        for s in (-1, 1):
            q = lambda x: [(x, D + 1.3, s * (o + 1.4)), (x, D + 1.3, s * (o - .4)), (x, D + y1, s * (o - 1.8)), (x, D + H2 - .3, s * (o - 1.3)), (x, D + y1, s * o)]
            g.poly('white+', q(b), out=(1, 0, 0)); g.poly('white+', q(b - .5), out=(-1, 0, 0)); g.poly('white+', [(b, D + 1.3, s * (o + 1.4)), (b - .5, D + 1.3, s * (o + 1.4)), (b - .5, D + H2, s * (o - 1.6)), (b, D + H2, s * (o - 1.6))], out=(0, .3, s))
            g.poly('white+', [(b, D + y1, s * (m + .2)), (b, D + y1 - 1.2, s * (m - .1)), (b, D + y1, s * (m + 1.8))], out=(1, 0, 0)); g.poly('white+', [(b, D + 1.3, s * (o - .4)), (b - .5, D + 1.3, s * (o - .4)), (b - .5, D + y1, s * (o - 1.8)), (b, D + y1, s * (o - 1.8))], out=(0, 0, -s))
            g.poly('white+', [(5.1, D, s * 9), (b, D, s * 9), (b, D + H1, s * m), (5.1, D + H1, s * m)], out=(0, 0, s))
        g.poly('white+', [(b, D + y1, -o), (b - .5, D + y1, -o), (b - .5, D + y1, o), (b, D + y1, o)], out=(0, -1, 0)); g.poly('white+', [(b, D + H2, -o + 1.6), (b - .5, D + H2, -o + 1.6), (b - .5, D + H2, o - 1.6), (b, D + H2, o - 1.6)], out=(0, 1, 0))
        g.poly('white+', [(b, D + 1.3, -m), (b, D + 1.3, m), (b, D + y1, m), (b, D + y1, -m)], out=(1, 0, 0)); g.poly('inner+', [(5.1, D, -9), (5.1, D, 9), (5.1, D + H1, m), (5.1, D + H1, -m)], out=(-1, 0, 0)); g.poly('yellow+', [(5.07, D, -9), (5.07, D, 9), (5.07, D + .45, 9), (5.07, D + .45, -9)], out=(-1, 0, 0))
        for z in (-5, 5): wall(5.05, D + .1, D + 2.2, z - .5, z + .5, 'band+', (-1, 0, 0))
        for z in (-6.9, -4.6, 4.6, 6.9): wall(b + .03, D + 2, D + 3, z - .8, z + .8, 'pane+')
        # A round sun in the line's colour, and a sash of stripes along the side.
        for r, k, c in ((1.45, .04, 'band+'), (.95, .06, 'white+'), (.5, .08, 'band+')): g.poly(c, [(b + k, D + 2.6 + r * math.cos(a * math.pi / 5), r * math.sin(a * math.pi / 5)) for a in range(10)], out=(1, 0, 0))
        for y, h, c in ((4.0, .16, 'band+'), (4.28, .1, 'hull+'), (4.5, .16, 'band+')): wall(b + .03, D + y, D + y + h, -o + 2.4, o - 2.4, c)
        R = 10; g.poly('inner', [(-5.1, D + H1, -R), (5.1, D + H1, -R), (5.1, D + H1, R), (-5.1, D + H1, R)], out=(0, -1, 0)); g.poly('grey', [(-b + .5, D + H2, -R), (b - .5, D + H2, -R), (b - .5, D + H2, R), (-b + .5, D + H2, R)], out=(0, 1, 0))
        for s in (-1, 1): g.poly('hull', [(-6, D + H1, s * R), (6, D + H1, s * R), (6, D + H2 + .5, s * R), (-6, D + H2 + .5, s * R)], out=(0, 0, s)); g.poly('white', [(-6, D + H1, s * (R - .06)), (6, D + H1, s * (R - .06)), (6, D + H2 + .5, s * (R - .06)), (-6, D + H2 + .5, s * (R - .06))], out=(0, 0, -s))
        for y in (.55, 1.1): g.tube('white+', [(b - .25, D + H2 + y, -o + 2), (b - .25, D + H2 + y, o - 2)], 3, .03)
        for i in range(8): z = (i - 3.5) * 4.2; g.tube('white+', [(b - .25, D + H2, z), (b - .25, D + H2 + 1.1, z)], 3, .03)
        for z in (-7, 7): g.tube('white+', [(4.4, D + H2 + .75, z - .7), (4.4, D + H2 + .75, z + .7)], 6, .45, ends=(1, 1)); funnel(g, D + H2, z - .8, z + .8, 2.7, .6, 0, 2.4, 'funnel', 'dark', 1)
        bw, bz, by, bt, wing = 4.6, 3, H2, H2 + 2.6, 5.7
    # The bridge: a white front to both ends, windows all round that lean out, a coloured roof, wings with a side light.
    y = lambda k: D + by + (bt - by) * k; g.block('white', rect(bw, y(0), -bz, bz), rect(bw, y(.4), -bz, bz)); g.block('dark', rect(bw, y(.4), -bz, bz), rect(bw + .35, y(.86), -bz - .5, bz + .5))
    m = 7 if big else 5
    for s in (-1, 1):
        for i in range(m): x0, x1 = -bw + 2 * bw * (i + .07) / m, -bw + 2 * bw * (i + .93) / m; k = 1 + .35 / bw * .9; g.poly('pane', [(x0, y(.44), s * (bz + .08)), (x1, y(.44), s * (bz + .08)), (x1 * k, y(.83), s * (bz + .52)), (x0 * k, y(.83), s * (bz + .52))], out=(0, 0, s))
    for i in range(3): z0, z1 = -bz + 2 * bz * (i + .07) / 3, -bz + 2 * bz * (i + .93) / 3; g.poly('pane+', [(bw + .07, y(.44), z0), (bw + .07, y(.44), z1), (bw + .37, y(.83), z1), (bw + .37, y(.83), z0)], out=(1, 0, 0))
    g.block('roof', rect(bw + .8, y(.86), -bz - 1, bz + 1), rect(bw + .6, y(1), -bz - .8, bz + .8), top='roof', bottom='white')
    if big:
        g.block('white', rect((wing - bw) / 2, y(0) - .25, -1.6, 1.6, (wing + bw) / 2), rect((wing - bw) / 2, y(.4), -1.6, 1.6, (wing + bw) / 2), bottom='white', top='grey'); g.block('white', rect((wing - bw) / 2, y(0) - .25, -1.6, 1.6, -(wing + bw) / 2), rect((wing - bw) / 2, y(.4), -1.6, 1.6, -(wing + bw) / 2), bottom='white', top='grey')
    g.box('green', wing + .06, y(.2), 0, .1, .5, .9); g.box('red', -wing - .06, y(.2), 0, .1, .5, .9)
    mast(g, y(1), 0, 5.4 if big else 3.6, 1.6 if big else 1.1)
    if big:
        for s in (-1, 1): g.box('steel', s * (bw - 1.4), y(1) + .4, 0, 1.2, .9, 1.2, skip='b')
    for s in (-1, 1):                                                  # bollards inside the ends
        g.box('dark', side[1][0] - 1, D + .4, s * (e - 4.4), .5, .8, .5, skip='b'); g.box('dark', -side[1][0] + 1, D + .4, s * (e - 4.4), .5, .8, .5, skip='b')
    return g
def visor(size):
    def make():
        """The hood that closes one end: a prow of the hull's colour, hinged at the top of the bulwark (y = 0, z = 0) and reaching out along +z, its foot at -h."""
        g = Vessel(); big = size == 'big'; w, h, r = (6.9, 3.0, 4.6) if big else (4.7, 1.9, 2.9)
        up = [(w, .06, -.5), (w, .06, 1.2), (w * .62, .06, r * .8), (0, .06, r)]; mid = [(w, -h * .55, -.5), (w, -h * .55, 1.1), (w * .6, -h * .55, r * .68), (0, -h * .55, r * .86)]; lo = [(w * .98, -h, -.5), (w * .98, -h, .9), (w * .55, -h, r * .45), (0, -h, r * .58)]
        g.rows([up, mid, lo], ['hull', 'hull'])
        k = .22; q = lambda l: [(max(x - k, 0), y, z - (k * 1.6 if i else 0)) for i, (x, y, z) in enumerate(l)]; a, c = q(up), q(lo)
        for i in range(3): g.face_('white+', [a[i], a[i + 1], c[i + 1], c[i]], out=(-1, 0, -1)); g.face_('white+', [lo[i], lo[i + 1], c[i + 1], c[i]], out=(0, -1, 0))
        g.deck('hull', up); g.deck('white', [(x, y - .1, z) for x, y, z in a], up=-1)
        return g
    return make

# ------------------------------------------------------------------------------------------------------------- small boats
def boat_hull(g, Z, H, Y, levels, mats, chine, keel, rake=.7, flare=.12, foot=None):
    """The hull of a small boat. Z, H, Y: at each station from the stern to the bow its place, half breadth and the height of
    the gunwale; levels: how far each line lies under the gunwale; mats: the areas of the strips, from the top; chine: (height,
    share of the breadth) at each station; keel: its height at each. Gives the gunwale's line."""
    n = len(Z); t = lambda i: (i / (n - 1)) ** 2
    line = lambda d: [(H[i] * (1 - d * (flare + .5 * t(i))), Y[i] - d, Z[i] + rake * d * (1 if i == n - 1 else .35 if i == n - 2 else 0)) for i in range(n)]
    lines = [line(d) for d in levels]; bow = lambda i, y: Z[i] + rake * (Y[i] - y) * (1 if i == n - 1 else .35 if i == n - 2 else 0)
    c = [(H[i] * chine[i][1], chine[i][0], bow(i, chine[i][0])) for i in range(n)]; k = [(0, keel[i], bow(i, max(keel[i], chine[i][0] if i == n - 1 else keel[i]))) for i in range(n)]; k[-1] = c[-1]
    lines += [c, k]; g.rows(lines, mats); g.skin = lines[-3:-1]
    for a, b, m in zip(lines, lines[1:], mats): g.end(a[0], b[0], m, (0, 0, 1))
    return lines[0]
def inside(g, y, t):
    """The line on the inner side of the hull at the height y, for a deck that lies deep in it."""
    out = []
    for i, (a, b) in enumerate(zip(*g.skin)): f = (a[1] - y) / (a[1] - b[1]); p = lerp(a, b, f); out.append((max(p[0] - t, 0), y, p[2] + (t * 2.2 if p[0] < t else -t if i == 0 else 0)))
    return out
def gunwale(g, top, t, y, mat='cap', wall='cap', bow=2.2):
    """The rim, t wide, and its inside down to y(i) under it; gives the line at the foot of the inside."""
    n = len(top); i_ = lambda p, last: (max(p[0] - t, 0), p[1], p[2] + (t * bow if last else 0)); a = [i_(p, k == n - 1) for k, p in enumerate(top)]; a[0] = (a[0][0], a[0][1], a[0][2] - t)
    b = y if isinstance(y, list) else [(p[0], y(k, p), p[2]) for k, p in enumerate(a)]
    for k in range(n - 1): g.face_(mat + '+', [top[k], top[k + 1], a[k + 1], a[k]], out=(0, 1, 0)); g.face_(wall + '+', [a[k], a[k + 1], b[k + 1], b[k]], out=(-1, 0, .3))
    g.end(top[0], a[0], mat, (0, 1, 0)); g.end(a[0], b[0], wall, (0, 0, -1)); return b
def cabin(g, mat, roof, z0, z1, zf, w0, w1, y0, y1, yt, yf, t=.1, back=True, down=None):
    """A cabin: z0 its back, z1 the foot and zf the head of its slanted front; w0, w1 half widths there; y0, y1 the deck at its back and front, yt, yf its roof."""
    A, B, C, D = (w0, y0, z0), (w1, y1, z1), (w1 - t, yf, zf), (w0 - t, yt, z0); g.face_(mat + '+', [A, B, C, D], out=(1, 0, 0)); g.face_(mat + '+', [B, mid0(B), mid0(C), C], out=(0, .4, -1)); g.face_(roof + '+', [D, C, mid0(C), mid0(D)], out=(0, 1, 0))
    if back: g.end((w0, y0 if down is None else down, z0), D, mat, (0, 0, 1))
    return A, B, C, D
def cockpit(g, z0, z1, xo, xs, yd, ys, yf, wall='cap', seat='deck', floor='wood', lip=0):
    """A well sunk into the deck from z0 (front) to z1: benches at ys inside xo, the floor at yf inside xs. yd: the deck's height at the front and back."""
    a, b = yd; q = lambda m, p, o: g.face_(m, p, out=o); t = .07 if lip else 0     # lip: how high the coaming stands over the deck
    if lip:
        q(wall + '+', [(xo + t, a, z0), (xo + t, b, z1), (xo + t * .6, b + lip, z1), (xo + t * .6, a + lip, z0)], (1, 0, 0)); q(wall + '+', [(xo, a + lip, z0), (xo, b + lip, z1), (xo + t * .6, b + lip, z1), (xo + t * .6, a + lip, z0)], (0, 1, 0))
        q(wall, [(-xo - t, b, z1 + t), (xo + t, b, z1 + t), (xo + t * .6, b + lip, z1 + t * .6), (-xo - t * .6, b + lip, z1 + t * .6)], (0, 0, 1)); q(wall, [(-xo - t * .6, b + lip, z1), (xo + t * .6, b + lip, z1), (xo + t * .6, b + lip, z1 + t * .6), (-xo - t * .6, b + lip, z1 + t * .6)], (0, 1, 0)); a += lip; b += lip
    q(wall + '+', [(xo, a, z0), (xo, b, z1), (xo, ys, z1), (xo, ys, z0)], (-1, 0, 0)); q(seat + '+', [(xo, ys, z0), (xo, ys, z1), (xs, ys, z1), (xs, ys, z0)], (0, 1, 0)); q(wall + '+', [(xs, ys, z0), (xs, ys, z1), (xs, yf, z1), (xs, yf, z0)], (-1, 0, 0))
    q(floor, [(-xs, yf, z0), (xs, yf, z0), (xs, yf, z1), (-xs, yf, z1)], (0, 1, 0)); q(wall, [(-xo, ys, z1), (xo, ys, z1), (xo, b, z1), (-xo, b, z1)], (0, 0, -1)); q(wall, [(-xs, yf, z1), (xs, yf, z1), (xs, ys, z1), (-xs, ys, z1)], (0, 0, -1))
def fin(g, mat, pts, t):
    """A keel or a rudder: the outline [(z, y)], t thick."""
    for s in (-1, 1): g.poly(mat, [(s * t / 2, y, z) for z, y in pts], out=(s, 0, 0))
    for a, b in zip(pts, pts[1:]): g.poly(mat, [(-t / 2, a[1], a[0]), (t / 2, a[1], a[0]), (t / 2, b[1], b[0]), (-t / 2, b[1], b[0])], away=(0, sum(p[1] for p in pts) / len(pts), sum(p[0] for p in pts) / len(pts)))
def wheel(g, mat, y, z, r, x=0, n=8, tilt=0):
    """A steering wheel that looks towards +z: the rim and three spokes."""
    at = lambda a, k, d: (x + math.sin(a) * k, y + math.cos(a) * k, z + d + math.cos(a) * k * tilt)
    for i in range(n): a, b = math.tau * i / n, math.tau * (i + 1) / n; g.poly(mat, [at(a, r, .02), at(b, r, .02), at(b, r - .05, .02), at(a, r - .05, .02)], out=(0, 0, 1)); g.poly(mat, [at(a, r, .02), at(b, r, .02), at(b, r, -.03), at(a, r, -.03)], away=(x, y, z))
    for i in range(3): a = math.tau * i / 3; d = math.pi / 2; w = .02; g.poly(mat, [(x + math.sin(a) * k + math.sin(a + d) * s * w, y + math.cos(a) * k + math.cos(a + d) * s * w, z + .01 + math.cos(a) * k * tilt) for k, s in ((0, -1), (r - .03, -1), (r - .03, 1), (0, 1))], out=(0, 0, 1))
def fender(g, x, y, z, r=.085, h=.42):
    g.lathe([(y - h / 2, r * .5, 'white+'), (y - h / 2 + .07, r, 'white+'), (y + h / 2 - .07, r, 'white+'), (y + h / 2, r * .4, None)], 5, x, z, top='white+'); g.box('line+', x - .02, y + h / 2 + .09, z, .025, .2, .025, skip='bt')

def kala():
    """The fishing boat: a high bow with a red wedge under a cream rail, the wheelhouse aft, the mast with its boom."""
    g = Vessel(); Z = [3.5, 2.2, .7, -.9, -2.05, -2.95, -3.5]; H = [1.08, 1.24, 1.3, 1.24, .98, .52, 0]; Y = [.62, .54, .52, .6, .74, .92, 1.08]
    top = boat_hull(g, Z, H, Y, [0, .17], ['stripe', 'hull', 'hull'], [(-.28, .9), (-.32, .9), (-.34, .9), (-.32, .86), (-.24, .74), (-.1, .56), (.05, 0)], [-.6, -.74, -.8, -.78, -.68, -.45, -.1], .75)
    foot = gunwale(g, top, .11, inside(g, .02, .06)); g.deck('deck', foot)
    fin(g, 'hull', [(2.6, -.6), (2.9, -1.15), (3.35, -1.15), (3.45, -.5)], .09); fin(g, 'hull', [(-1.4, -.7), (-.4, -1.15), (1.2, -1.15), (1.6, -.7)], .12)
    # The wheelhouse, its front slanted, a cap that stands out; the panes are framed in white.
    A, B, C, D = cabin(g, 'white', 'roof', 2.1, .44, .6, .94, .9, .02, .02, 1.86, 1.86, .06)
    for a, b in ((.05, .47), (.53, .95)): g.pane('pane+', A, B, C, D, a, b, .55, .88, .015)
    g.pane('pane+', B, mid0(B), mid0(C), C, .1, .95, .55, .88, .015, (0, 0, -1)); g.pane('line+', A, B, C, D, .01, .99, .02, .07, .012)
    r = lambda y, k: [(-1.02 + k, y, .36 + k), (1.02 - k, y, .36 + k), (1.05 - k, y, 2.3 - k), (-1.05 + k, y, 2.3 - k)]; g.block('roof', r(1.86, 0), r(1.99, 0), bottom='white'); g.block('roof', r(1.99, 0), r(2.07, .12), top='roof')
    g.box('ink', 0, 2.25, 1.2, .09, .4, .09, skip='bt'); g.block('white', rect(.5, 2.45, 1.1, 1.3), rect(.46, 2.6, 1.13, 1.27), top='white', bottom='white')
    g.box('red', -.86, 2.13, .55, .16, .14, .2, skip='b'); g.box('green', .86, 2.13, .55, .16, .14, .2, skip='b'); g.box('yellow', .5, 2.16, .52, .3, .18, .14, skip='b')
    g.tube('steel', [(-.62, 2.0, 1.95), (-.62, 3.0, 1.95)], 3, .02); g.tube('steel', [(.7, 1.95, 1.9), (.7, 2.75, 1.9), (.7, 2.85, 1.8)], 5, .055, ends=(0, 1))
    # Two life rings on the back wall, under the name.
    if True:
        c = (.53, .69); R = lambda r, z: [(c[0] + r * math.sin(math.tau * (i + .5) / 10), c[1] + r * math.cos(math.tau * (i + .5) / 10), z) for i in range(10)]
        o, m, i = R(.3, 2.12), R(.235, 2.2), R(.165, 2.12)
        for k in range(10): j = (k + 1) % 10; mat = 'white+' if k in (0, 5) else 'ring+'; g.poly(mat, [o[k], o[j], m[j], m[k]], out=(0, 0, 1)); g.poly(mat, [m[k], m[j], i[j], i[k]], out=(0, 0, 1))
    # The mast, the boom that leans over the deck, its rope and a block, the light on top.
    g.tube('ink', [(0, .02, -1.6), (0, 4.6, -1.6)], 6, [.075, .05]); g.box('ink', 0, .1, -1.6, .28, .16, .28, skip='b'); g.tube('ink', [(0, 2.72, -1.56), (0, 3.86, .4)], 5, [.05, .035], ends=(0, 1)); g.tube('steel', [(0, 4.45, -1.6), (0, 3.86, .38)], 3, .012); g.tube('steel', [(0, 3.84, .38), (0, 2.6, .38)], 3, .012); g.box('orange', 0, 2.55, .38, .1, .16, .08)
    g.tube('steel', [(0, 4.4, -1.6), (0, 1.08, -3.36)], 3, .012); g.tube('steel+', [(0, 4.3, -1.6), (1.12, .64, -1.1)], 3, .01); g.box('yellow', 0, 4.66, -1.6, .17, .18, .17)
    # On deck: the fish box with its lid, the winch, crates and a heap of net aft, a coiled rope.
    g.block('box', rect(.36, .02, -2.38, -1.86), rect(.39, .42, -2.41, -1.83)); g.block('lid', rect(.42, .42, -2.44, -1.8), rect(.4, .5, -2.42, -1.82), top='lid')
    g.tube('steel', [(-.42, .34, -1.15), (.42, .34, -1.15)], 8, .15, ends=(1, 1)); g.box('ink+', .47, .22, -1.15, .06, .4, .3, skip='b')
    g.box('box', -.45, .2, 2.72, .8, .34, .5, skip='b'); g.box('orange', -.45, .52, 2.72, .8, .3, .5, skip='b'); g.poly('white', [(-.8, .675, 2.52), (-.1, .675, 2.52), (-.1, .675, 2.92), (-.8, .675, 2.92)], out=(0, 1, 0))
    g.lathe([(.02, .36, 'net'), (.18, .38, 'net'), (.36, .2, None)], 7, .5, 2.78, top='net'); g.lathe([(.02, .2, 'cap'), (.09, .2, None)], 7, .72, -.75, top='cap')
    for z in (1.5, -.6): fender(g, 1.36, .12, z)
    for i in (1, 3): g.box('steel+', 1.2 - (.06 if i > 1 else 0), .62 if i == 1 else .7, (2.6, 0, 0, -1.4)[i], .06, .14, .2, skip='b')
    return g

def keelboat(g, L, Z, H, Y, levels, mats, z0, z1, xo, xs, seat, capw=.07, deck=.05):
    """The hull of the two sailing boats with a deck a little under the rim and the cockpit sunk into it between the stations z0 and z1."""
    n = len(Z); top = boat_hull(g, Z, H, Y, levels, mats, [(-.26, .84), (-.3, .84), (-.32, .84), (-.32, .82), (-.3, .74), (-.22, .6), (-.12, .4), (-.02, 0)], [-.42, -.6, -.72, -.76, -.72, -.55, -.35, -.12], 1.1, .16)
    foot = gunwale(g, top, capw, lambda k, p: p[1] - deck); i0, i1 = Z.index(z0), Z.index(z1); g.across('deck', foot[i0:]); g.across('deck', foot[:i1 + 1]); g.across('deck', foot[i1:i0 + 1], xo); y = lambda i: foot[i][1]
    cockpit(g, z0, z1, xo, xs, (y(i0), y(i1)), seat, .02, lip=.12); return foot

def purje():
    """The green sailing boat: a long sheer with a cream line, the cabin before the mast's foot, a tiller in the cockpit."""
    g = Vessel(); Z = [4.04, 3.1, 1.4, -.5, -1.9, -2.9, -3.55, -4.0]; H = [.86, 1.04, 1.26, 1.3, 1.12, .78, .42, 0]; Y = [.5, .47, .44, .45, .48, .53, .57, .62]
    foot = keelboat(g, 8, Z, H, Y, [0, .16, .24], ['hull', 'stripe', 'hull', 'hull'], -.5, 3.1, .8, .48, .3)
    fin(g, 'hull', [(3.5, -.4), (3.6, -1.2), (4.0, -1.2), (4.0, -.3)], .07); fin(g, 'hull', [(-1.3, -.7), (-.2, -1.5), (1, -1.5), (1.1, -.7)], .14)
    A, B, C, D = cabin(g, 'side', 'hull', -.5, -2.75, -2.2, .74, .5, .4, .47, .96, .84, .1, down=.02); g.pane('pane+', A, B, C, D, .1, .42, .3, .75, .015); g.pane('pane+', A, B, C, D, .5, .8, .3, .75, .015)
    g.poly('hull', [(-.3, .06, -.485), (.3, .06, -.485), (.3, .9, -.485), (-.3, .9, -.485)], out=(0, 0, 1)); g.block('hull', rect(.33, .9, -1.35, -.42), rect(.3, 1.03, -1.3, -.44), top='hull'); g.block('side', rect(.24, .84, -2.05, -1.62), rect(.2, .95, -2.02, -1.65), top='pane')
    g.tube('spar', [(0, .9, -.8), (0, 9.3, -.8)], 7, [.07, .045]); g.box('yellow', 0, 9.35, -.8, .2, .12, .2); g.tube('spar', [(-.62, 5.6, -.74), (0, 5.55, -.8), (.62, 5.6, -.74)], 4, .025); g.tube('steel', [(0, .56, -3.84), (0, 9.2, -.82)], 3, .012); g.tube('steel', [(0, 9.2, -.78), (0, .5, 4.0)], 3, .01)
    g.tube('steel+', [(0, 9.0, -.8), (.62, 5.6, -.74), (1.2, .46, -.7)], 3, .01)
    g.tube('brown', [(0, .44, 3.86), (0, .6, 3.8), (0, .64, 3.4), (0, .72, 2.5)], 5, [.05, .04, .035, .025], ends=(0, 1))
    rail(g, foot, [4, 5, 6], .5); rail(g, foot, [0, 1], .5); winches(g, .9, .43, (2.4, .3)); cleats(g, ((.5, .5, -3.0), (.8, .45, 3.6)))
    for z in (1.9, -.9): fender(g, 1.36 if z < 0 else 1.28, .12, z)
    return g
def rail(g, foot, at, h, r=.014):
    """A pulpit or pushpit: posts at the stations and a rail over them, meeting in the middle."""
    P = [(foot[i][0] + .02, foot[i][1], foot[i][2]) for i in at]; T = [(x, y + h, z) for x, y, z in P]
    for p, t in zip(P, T): g.tube('steel+', [p, t], 3, r)
    e = (0, foot[-1][1] + h, foot[-1][2]) if at[-1] > 2 else (0, foot[0][1] + h, foot[0][2]); g.tube('steel+', T + [e] if at[-1] > 2 else [e] + T, 3, r)
def winches(g, x, y, zs):
    for z in zs: g.lathe([(y, .075, 'steel+'), (y + .13, .055, None)], 6, x, z, top='steel+')
def cleats(g, at):
    for x, y, z in at: g.box('steel+', x, y + .05, z, .04, .05, .2, skip='b')

def jaht():
    """The yacht: a white hull with a blue sheer line, a long blue cabin with a white roof before the cockpit, a wheel."""
    g = Vessel(); Z = [4.53, 3.4, 1.5, -.5, -2.1, -3.2, -3.95, -4.5]; H = [.88, 1.02, 1.17, 1.2, 1.03, .7, .37, 0]; Y = [.56, .53, .5, .52, .58, .66, .73, .8]
    foot = keelboat(g, 9, Z, H, Y, [0, .05, .2], ['cap', 'stripe', 'hull', 'hull'], -.5, 3.4, .76, .48, .32)
    fin(g, 'under', [(3.9, -.4), (4.05, -1.3), (4.45, -1.3), (4.5, -.2)], .07); fin(g, 'under', [(-1.4, -.7), (-.4, -1.7), (.9, -1.7), (1, -.7)], .14)
    A, B, C, D = cabin(g, 'stripe', 'white', -.5, -3.15, -2.55, .72, .46, .46, .59, 1.06, .94, .08, down=.02)
    for a, b in ((.06, .3), (.36, .6), (.66, .84)): g.pane('pane+', A, B, C, D, a, b, .3, .78, .015)
    g.pane('pane+', B, mid0(B), mid0(C), C, .12, .88, .2, .8, .015, (0, 0, -1)); g.poly('brown', [(.12, .06, -.485), (.62, .06, -.485), (.62, .98, -.485), (.12, .98, -.485)], out=(0, 0, 1)); g.block('white', rect(.3, 1.02, -1.5, -.4), rect(.27, 1.12, -1.45, -.42), top='white')
    g.box('stripe', -.3, .82, -.46, .1, .1, .08, skip='k'); wheel(g, 'line', .82, -.4, .25, -.3)
    g.tube('spar', [(0, 1.0, -1), (0, 11.2, -1)], 7, [.075, .045]); g.tube('spar', [(-.6, 6.6, -.92), (0, 6.55, -1), (.6, 6.6, -.92)], 4, .025); g.tube('steel', [(0, .75, -4.36), (0, 10.2, -1.04)], 3, .012); g.tube('steel', [(0, 11.1, -.98), (0, .56, 4.48)], 3, .01); g.tube('steel+', [(0, 10.6, -1), (.6, 6.6, -.92), (1.12, .52, -.95)], 3, .01)
    g.tube('grey', [(0, 2.02, -.95), (0, 2.02, 2.85)], 5, .05, ends=(0, 1)); g.tube('steel', [(0, 1.98, 2.3), (0, .55, 3.6)], 3, .012); g.box('yellow', 0, 11.24, -1, .16, .1, .16)
    # A long pennant of two colours at the top, as before.
    for m, y0, y1 in (('stripe', 10.74, 11.08), ('yellow', 10.5, 10.72)): g.sheet(m, [(0, y0, -.95), (0, y1, -.95), (0, (y0 + y1) / 2 + .05, -.2), (0, (y0 + y1) / 2 - .05, -.2)], (1, 0, 0))
    rail(g, foot, [4, 5, 6], .5); rail(g, foot, [0, 1], .5); winches(g, .86, .48, (2.7, .4)); cleats(g, ((.42, .62, -3.4), (.8, .5, 3.9)))
    g.block('white', rect(.2, .6, -3.75, -3.4), rect(.17, .68, -3.72, -3.43), top='pane')
    return g

def yacht(L, B):
    def make():
        """A yacht at its berth, the sail rolled on the boom. y = 0 is the water."""
        g = Vessel(); e, h, k = L / 2, B / 2, L / 9.4; Z = [e, e * .72, -e * .08, -e * .46, -e * .78, -e]; H = [h * .74, h * .9, h, h * .8, h * .42, 0]; Y = [.92, .88, .86, .92, 1.02, 1.14]
        lines = [[(H[i], Y[i], Z[i]) for i in range(6)], [(H[i] * (.88 - .22 * (i / 5) ** 2), .16, Z[i] + (.95 if i == 5 else .35 if i == 4 else 0) * k) for i in range(6)], [(H[i] * .5, -.42, Z[i] + (1.7 if i == 5 else .7 if i == 4 else 0) * k) for i in range(6)]]
        g.rows(lines, ['hull', 'foul']); g.end(lines[0][0], lines[1][0], 'hull', (0, 0, 1)); g.end(lines[1][0], lines[2][0], 'foul', (0, 0, 1)); t = .09
        foot = [(max(x - t, 0), y, z + (.2 if i == 5 else 0)) for i, (x, y, z) in enumerate(lines[0])]
        for i in range(5): g.face_('white+', [lines[0][i], lines[0][i + 1], foot[i + 1], foot[i]], out=(0, 1, 0))
        xo, xs = h * .56, h * .3; g.across('deck', foot[2:]); g.across('deck', foot[:2]); g.across('deck', foot[1:3], xo); cockpit(g, Z[2], Z[1], xo, xs, (Y[2], Y[1]), .62, .36, 'white', lip=.1)
        A, B_, C, D = cabin(g, 'white', 'white', Z[2], -e * .66, -e * .52, h * .58, h * .4, Y[2], .96, 1.36, 1.26, .08, down=.36); g.pane('pane+', A, B_, C, D, .12, .86, .36, .76, .02); g.poly('dark', [(-.24, .5, Z[2] + .02), (.24, .5, Z[2] + .02), (.24, 1.3, Z[2] + .02), (-.24, 1.3, Z[2] + .02)], out=(0, 0, 1))
        m, H_ = -e * .22, 1 + L * 1.24; g.tube('spar', [(0, 1.3, m), (0, H_, m)], 5, [.075, .05]); g.tube('spar', [(-h * .8, 1 + L * .8, m), (h * .8, 1 + L * .8, m)], 3, .03); g.tube('steel', [(0, 1.14, -e + .2), (0, H_ * .97, m)], 3, .014)
        g.tube('cover', [(0, 2.1, m + .1), (0, 2.14, m + L * .2), (0, 2.08, m + L * .42)], 5, [.17, .15, .09], ends=(1, 1)); g.tube('steel+', [(h * .7, .95, -e * .6), (h * .5, 1.5, -e * .74), (0, 1.62, -e + .1)], 3, .02)
        return g
    return make
def motor(L, B):
    def make():
        """A motorboat at its berth: a sharp bow, the cabin with a slanted windscreen, a bench and the outboard."""
        g = Vessel(); e, h, k = L / 2, B / 2, L / 8; Z = [e, e * .4, -e * .2, -e * .62, -e]; H = [h * .9, h, h * .96, h * .6, 0]; Y = [.9, .92, 1, 1.12, 1.26]
        lines = [[(H[i], Y[i], Z[i]) for i in range(5)], [(H[i] * (.9 - .24 * (i / 4) ** 2), .22, Z[i] + (1.05 if i == 4 else .3 if i == 3 else 0) * k) for i in range(5)], [(H[i] * .5, -.4, Z[i] + (1.8 if i == 4 else .6 if i == 3 else 0) * k) for i in range(5)]]
        g.rows(lines, ['hull', 'foul']); g.end(lines[0][0], lines[1][0], 'hull', (0, 0, 1)); g.end(lines[1][0], lines[2][0], 'foul', (0, 0, 1)); t = .1
        foot = [(max(x - t, 0), y, z + (.22 if i == 4 else -t if i == 0 else 0)) for i, (x, y, z) in enumerate(lines[0])]
        for i in range(4): g.face_('white+', [lines[0][i], lines[0][i + 1], foot[i + 1], foot[i]], out=(0, 1, 0))
        # The open well behind the cabin, its walls down to a floor.
        g.end(lines[0][0], foot[0], 'white', (0, 1, 0)); f = [(lerp(a, b, (a[1] - .5) / (a[1] - b[1]))[0] - .06, .5, p[2]) for a, b, p in zip(lines[0][:3], lines[1][:3], foot)]
        for i in range(2): g.face_('white+', [foot[i], foot[i + 1], f[i + 1], f[i]], out=(-1, 0, 0))
        g.end(foot[0], f[0], 'white', (0, 0, -1)); g.deck('deck', f); g.across('deck', foot[2:])
        z0, z1, zf, yt = e * .12, -e * .52, -e * .24, 2.16; w = h * .74
        A, B_, C, D = cabin(g, 'white', 'white', z0, z1, zf, w, w * .8, .92, 1.08, yt, yt - .04, .12, down=.5); g.pane('pane+', A, B_, C, D, .16, .8, .4, .84, .02); g.pane('pane+', B_, mid0(B_), mid0(C), C, .1, 1, .14, .88, .02, (0, .3, -1)); g.poly('dark', [(-.3, .52, z0 + .02), (.3, .52, z0 + .02), (.3, 1.95, z0 + .02), (-.3, 1.95, z0 + .02)], out=(0, 0, 1))
        q = [(-w, yt, z0 + .3), (w, yt, z0 + .3), (w * .84, yt - .02, zf - .22), (-w * .84, yt - .02, zf - .22)]; g.block('white', q, [(x * .95, y + .1, z) for x, y, z in q], top='white', bottom='white')
        g.box('wood', 0, .7, e * .62, B * .66, .4, .46, skip='b'); g.tube('steel+', [(h * .62, 1.05, -e * .58), (h * .46, 1.5, -e * .72), (0, 1.66, -e + .12)], 3, .022)
        # The outboard: a hood with its corners cut on a slim leg.
        m = lambda y, a, c, d: [(-a, y, e + c), (a, y, e + c), (a, y, e + d), (-a, y, e + d)]; g.block('motor', m(.95, .2, .02, .46), m(1.3, .22, 0, .5)); g.block('motor', m(1.3, .22, 0, .5), m(1.46, .15, .08, .42), top='motor'); g.block('motor', m(.05, .08, .1, .34), m(.95, .11, .08, .38))
        return g
    return make

MADE = {'ferry': lambda: car_ferry(184, 27, False), 'express': lambda: car_ferry(168, 25, True), 'ferryfunnel': funnels(184, [(0, -58)], False), 'expressfunnel': funnels(168, [(0, -56)], False), 'expresspair': funnels(168, [(-5, -56), (5, -56)], True),
        'cruise': cruise, 'freight': freight, 'icebreaker': icebreaker, 'steamer': steamer, 'praambig': lambda: praam('big'), 'praamsmall': lambda: praam('small'), 'praambigvisor': visor('big'), 'praamsmallvisor': visor('small'),
        'kala': kala, 'purje': purje, 'jaht': jaht, 'yacht': yacht(9.4, 3), 'motor': motor(8, 2.8)}   # the shorter ones are these, drawn in (ships-art.js)
if __name__ == '__main__': write(MADE, .003, 'B1827 SHIPS')
