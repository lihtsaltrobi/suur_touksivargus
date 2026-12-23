# B1827: the aircraft, made in Blender from code after astra's sheets: the four planes of the airport (their liveries are data in
# public/airport-art.js), the propellers, and the two small ones the player flies: the swallow with its open cockpits and the
# jet trainer. Made-up designs: no airline, maker, badge or marking.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/planes.py -- --out public/models/planes.glb
#
# See vessel_kit.py for the frame and the names. The nose points to -z, y = 0 is the ground under the wheels. What must stay where
# airport-art.js has it: props (the hubs), nameplate, cabin (the pilot's feet), swallow().at and kajakas().at, the wheels.
import math, sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vessel_kit import Vessel, rect, lerp, mid0, write

rad = math.radians
def ring(r, n, x=0, y=0, z=0, turn=.5): return [(x + r * math.sin(math.tau * (i + turn) / n), y + r * math.cos(math.tau * (i + turn) / n), z) for i in range(n)]
class Plane(Vessel):
    def body(self, levels, angles, mat):
        """The right half of a body. levels: (z, y, half width, up, down) from the nose; angles: where its corners lie, from -90 (below)
        to 90 (above); mat(i, k): the area of the piece behind level i over corner k, None for a gap. Gives the corners."""
        at = lambda q, a: (max(q[2] * math.cos(rad(a)), 0) if abs(a) < 90 else 0, q[1] + (q[3] if a > 0 else q[4]) * math.sin(rad(a)), q[0]); rows = [[at(q, a) for a in angles] for q in levels]
        for i, (a, b) in enumerate(zip(rows, rows[1:])):
            for k in range(len(angles) - 1):
                m = mat(i, k)
                if m: y = (levels[i][1] + levels[i + 1][1]) / 2; q = [a[k], a[k + 1], b[k + 1], b[k]]; self.face_(m + '+', q, away=(0, y, sum(p[2] for p in q) / 4))
        return rows
    def wing(self, ribs, up, low=None, upright=False, tip=None, end=True):
        """A wing on the right side: ribs (x, y, z front, z back, thickness) from the root to the tip, sharp in front and behind; up, low: the areas
        above and below; tip: the area of the last piece; upright: a fin at x = 0 (whole, not half)."""
        low = low or up; s = '' if upright else '+'; n = len(ribs) - 1
        def pts(r): x, y, a, b, t = r; m = a + (b - a) * .32; d = (t / 2, 0) if upright else (0, t / 2); return (x, y, a), (x + d[0], y + d[1], m), (x, y, b), (x - d[0], y - d[1], m)
        for i in range(n):
            p, q = pts(ribs[i]), pts(ribs[i + 1]); u, l = (tip, tip) if tip and i == n - 1 else (up, low); o = (1, 0, 0) if upright else (0, 1, 0); f = tuple(-v for v in o)
            if not upright and abs(ribs[i + 1][1] - ribs[i][1]) > abs(ribs[i + 1][0] - ribs[i][0]): o, f = (-1, 0, 0), (1, 0, 0)
            for a, b, m, w in ((0, 1, u, o), (1, 2, u, o), (0, 3, l, f), (3, 2, l, f)): self.face_(m + s, [p[a], q[a], q[b], p[b]], out=w)
        if end: e = pts(ribs[-1]); self.face_((tip or up) + s, list(e), out=(0, 1, 0) if upright else (1, .3, 0))
    def round(self, mats, rows, n, x=0, y=0, s='+', turn=.5):
        """A turned body along z: rows (z, radius) from the front; mats: the area of each strip."""
        r = [ring(max(q[1], 1e-4), n, x, y, q[0], turn) for q in rows]
        for a, b, m, p, q in zip(r, r[1:], mats, rows, rows[1:]):
            if not m: continue
            for i in range(n):
                j = (i + 1) % n; c = [(a[i][k] + a[j][k] + b[i][k] + b[j][k]) / 4 - (x, y, 0)[k] for k in range(2)]; l = math.hypot(*c); dz, dr = q[0] - p[0], q[1] - p[1]
                self.face_(m + s, [a[i], a[j], b[j], b[i]], out=(c[0] / l * dz, c[1] / l * dz, -dr) if abs(dz) > 1e-4 else (0, 0, -1 if dr > 0 else 1 if dr < -1e-4 else -1))
        return r
    def tyre(self, x, y, z, r, w, s='+', n=10, hub='steel', rim=True):
        """A wheel that turns about x, with its rim showing."""
        c = lambda X, R: [(X, y + R * math.cos(math.tau * (i + .5) / n), z + R * math.sin(math.tau * (i + .5) / n)) for i in range(n)]
        a, b = c(x - w / 2, r), c(x + w / 2, r); self.strip('tyre' + s, a, b, (x, y, z))
        if not rim: self.poly('tyre' + s, a, out=(-1, 0, 0)); self.poly('tyre' + s, b, out=(1, 0, 0)); return
        for q, o in ((c(x - w / 2, r * .55), -1), (c(x + w / 2, r * .55), 1)):
            side = a if o < 0 else b
            for i in range(n): self.poly('tyre' + s, [side[i], side[(i + 1) % n], q[(i + 1) % n], q[i]], out=(o, 0, 0))
            self.poly(hub + s, q, out=(o, 0, 0))
    def bogie(self, x, y, z, r, s='+', gap=.62, n=8, twin=True):
        """An airliner's leg: the strut, its brace and two wheels."""
        w = r * .62; self.tube('steel' + s, [(x, y, z), (x, r, z)], 4, r * .2)
        for d in ((-1, 1) if twin else (0,)): self.tyre(x + d * r * gap, r, z, r, w, s, n, rim=False)
        self.tube('steel' + s, [(x, y, z - r * 1.4), (x, r * 1.5, z)], 3, r * .1)

# ----------------------------------------------------------------------------------------------------- the airport's planes
RIND = [-90, -62, -34, -19, 2, 21, 42, 64, 90]   # where the corners of a round body lie; the stripe is the piece from -34 to -19
def liner_mats(glass, tail):
    """glass: {level: the corners that are the cockpit's window}; tail: from this level on the body has the tail's colour."""
    return lambda i, k: 'screen' if k in glass.get(i, ()) else 'belly' if k < 2 else 'stripe' if k == 2 else 'tail' if i >= tail else 'top'
def jet():
    """The twin jet of 38 m, without its windows and doors (jetcabin) or cargo door (jetcargo)."""
    g = Plane(); L = [(-18.8, 3.1, .04, .04, .04), (-18.35, 3.12, .62, .5, .56), (-17.5, 3.2, 1.12, .94, 1.04), (-16.9, 3.28, 1.38, 1.2, 1.32), (-15.85, 3.42, 1.7, 1.88, 1.66), (-14.4, 3.55, 1.89, 2.03, 1.93), (-12.6, 3.6, 1.95, 2.05, 2.02), (8.6, 3.6, 1.95, 2.05, 2.02), (12, 3.82, 1.74, 1.86, 1.72), (15, 4.24, 1.24, 1.42, 1.2), (17.4, 4.66, .68, .84, .62), (18.8, 4.92, .24, .32, .2)]
    r = g.body(L, RIND, liner_mats({3: (4, 5, 6, 7)}, 9)); g.poly('dark', [r[-1][1], r[-1][4], r[-1][6], (0, 5.22, 18.8), *[(-p[0], p[1], p[2]) for p in (r[-1][6], r[-1][4], r[-1][1])]], out=(0, 0, 1))
    # The pillars of the cockpit's window and the brow over it.
    for k in (5, 6): a, b = r[3][k], r[4][k]; g.poly('top+', [(p[0] + d * .05 * math.sin(rad(RIND[k])) + .012, p[1] + .012 - d * .05 * math.cos(rad(RIND[k])), p[2] - .02) for p, d in ((a, -1), (a, 1), (b, 1), (b, -1))], out=(.6, .5, -.6))
    # The belly's fairing between the wings, the wings with their kink, the tips turned up in the tail's colour.
    f = [(-6.4, 1.6, .4, .02, .04), (-4.6, 1.95, 1.72, .7, .46), (3.4, 1.95, 1.72, .7, .46), (6, 1.72, .5, .02, .08)]; g.body(f, [-90, -40, 0, 40], lambda i, k: 'belly')
    g.wing([(1.3, 2.42, -5.6, 3.7, .95), (2.3, 2.52, -4.5, 3.6, .7), (6.2, 2.92, -2.1, 3.5, .46), (16.6, 3.85, 3.2, 5, .16), (17, 4.25, 3.7, 5.2, .12), (17.3, 5.7, 4.95, 5.85, .06)], 'wing', tip='tail')
    g.wing([(16.6, 3.85, 3.2, 5, .16), (17, 4.25, 3.7, 5.2, .12)], 'tail', end=False)
    for x in (5.4, 9.4): z = 3.5 + (x - 6.2) * .145; y = 2.72 + (x - 5.4) * .09; g.tube('wing+', [(x, y, z - 1.9), (x, y - .16, z - .4), (x, y + .02, z + .75)], 4, [.05, .17, .04])
    g.wing([(.55, 4.72, 13.9, 17.6, .4), (2, 4.84, 14.9, 17.9, .28), (6.2, 5.16, 16.9, 18.5, .1)], 'stab')
    g.wing([(0, 4.9, 10.2, 17.8, .3), (0, 5.8, 12.6, 18, .46), (0, 7, 14, 18.3, .38), (0, 12, 17.1, 19.2, .14)], 'tail', upright=True)
    # The engines: a thick lip, the dark throat with its fan and cone, the hood that narrows, the hot pipe, the pylon.
    x, y = 5.8, 1.72; g.round(['lip', 'lip', 'engine', 'engine', 'steel', 'dark'], [(-6.25, .93), (-6.35, 1.05), (-5.85, 1.16), (-4.4, 1.18), (-2.55, .92), (-2.5, .66), (-2.5, .5)], 12, x, y)
    g.round(['dark'], [(-6.25, .93), (-5.7, .86)], 12, x, y, turn=.5); fan = ring(.88, 12, x, y, -5.72); g.poly('fan+', fan, out=(0, 0, -1))
    for i in range(0, 12, 2): a, b = fan[i], fan[i + 1]; g.poly('dark+', [(x, y, -5.75), (a[0], a[1], -5.75), (b[0], b[1], -5.75)], out=(0, 0, -1))
    g.round(['steel'], [(-6.15, .02), (-5.76, .3)], 6, x, y); g.round(['steel', 'dark'], [(-2.6, .62), (-1.35, .4), (-1.35, .02)], 10, x, y)
    g.block('wing+', rect(.13, 2.6, -5.2, .6, x), rect(.1, 3.05, -2.6, 1.2, x), skip=(2,)); return g
def jetgear():
    g = Plane(); g.bogie(3.8, 2.6, 2.2, .62); g.bogie(0, 2.2, -13, .42, ''); g.poly('wing+', [(3.25, 1.5, 1.5), (3.25, 1.5, 2.9), (3.3, 2.4, 2.9), (3.3, 2.4, 1.5)], out=(-1, 0, 0)); g.poly('wing+', [(3.24, 1.5, 1.5), (3.24, 1.5, 2.9), (3.29, 2.4, 2.9), (3.29, 2.4, 1.5)][::-1], out=(1, 0, 0))
    g.face_('wing+', [(.34, 1.0, -13.7), (.34, 1.0, -12.4), (.4, 1.75, -12.4), (.4, 1.75, -13.7)], out=(1, 0, 0)); g.face_('wing+', [(.33, 1.0, -13.7), (.33, 1.0, -12.4), (.39, 1.75, -12.4), (.39, 1.75, -13.7)], out=(-1, 0, 0))
    return g
def on(q, a0, a1, y):
    """x and y on the piece of a round body between the angles a0 and a1 at the height y."""
    p = [(q[2] * math.cos(rad(a)), q[1] + (q[3] if a > 0 else q[4]) * math.sin(rad(a))) for a in (a0, a1)]; f = (y - p[0][1]) / (p[1][1] - p[0][1]); return p[0][0] + (p[1][0] - p[0][0]) * f
MID = (0, 3.6, 1.95, 2.05, 2.02)
def side(g, mat, q, z0, z1, y0, y1, lift=.02, rind=RIND):
    """A plate laid on the flat pieces of a round body's side."""
    ys = [q[1] + (q[3] if a > 0 else q[4]) * math.sin(rad(a)) for a in rind]
    for k in range(len(rind) - 1):
        a, b = max(y0, ys[k]), min(y1, ys[k + 1])
        if b - a > .02: xa, xb = on(q, rind[k], rind[k + 1], a) + lift, on(q, rind[k], rind[k + 1], b) + lift; g.poly(mat, [(xa, a, z0), (xa, a, z1), (xb, b, z1), (xb, b, z0)], out=(1, 0, 0))
def jetcabin():
    g = Plane(); z = -11
    while z < 9: side(g, 'pane+', MID, z - .17, z + .17, 3.78, 4.24); z += .94
    for z in (-12.5, 9.4): q = MID if z < 0 else (0, 3.65, 1.9, 2, 1.95); side(g, 'door+', q, z - .44, z + .44, 2.94, 4.72)
    side(g, 'door+', MID, -1.6, -1.05, 3.68, 4.3, .03); return g
def jetcargo():
    """The freighter's big door on the left, a frame in the stripe's colour round a pale plate, and the crew's doors."""
    g = Plane(); side(g, 'door+', MID, -13.0, -12.2, 2.94, 4.72); h = Plane(); side(h, 'stripe', MID, -11.4, -7.3, 2.72, 5.3, .02); side(h, 'top', MID, -11.27, -7.43, 2.85, 5.18, .035); side(h, 'dark', MID, -11.2, -7.5, 3.98, 4.04, .05)
    for v in h.verts: v.x = -v.x
    h.faces = [(tuple(reversed(f)), m) for f, m in h.faces]; g.extend(h); return g

PR = [-90, -60, -34, -17, 6, 26, 46, 66, 90]
def prop():
    """The high-winged one with two propellers and a T tail."""
    g = Plane(); L = [(-13.6, 2.04, .04, .04, .04), (-13.2, 2.06, .48, .4, .44), (-12.5, 2.14, .84, .7, .76), (-12.05, 2.2, 1.0, .88, .92), (-11.2, 2.32, 1.2, 1.3, 1.14), (-10.2, 2.42, 1.32, 1.38, 1.3), (-9, 2.45, 1.34, 1.38, 1.34), (5.6, 2.45, 1.34, 1.38, 1.34), (8.6, 2.72, 1.14, 1.2, 1.1), (11.2, 3.14, .7, .78, .62), (13.4, 3.5, .16, .2, .14)]
    r = g.body(L, PR, liner_mats({3: (4, 5, 6, 7)}, 8))
    for k in (5, 6): a, b = r[3][k], r[4][k]; g.poly('top+', [(p[0] + d * .04 * math.sin(rad(PR[k])) + .01, p[1] + .01 - d * .04 * math.cos(rad(PR[k])), p[2] - .02) for p, d in ((a, -1), (a, 1), (b, 1), (b, -1))], out=(.6, .5, -.6))
    z = -8.4
    while z < 5.6: side(g, 'pane+', L[6], z - .17, z + .17, 2.64, 3.08, rind=PR); z += 1.02
    for z in (-9.6, 6.1): side(g, 'door+', L[6], z - .36, z + .36, 1.82, 3.3, rind=PR)
    # The fairing on the back that carries the wing, the wing straight to the engines and tapering beyond.
    g.body([(-3.4, 3.7, .3, .05, .1), (-2, 3.7, 1.0, .56, .3), (1.9, 3.7, 1.0, .56, .3), (4.2, 3.62, .3, .05, .1)], [-20, 12, 55, 90], lambda i, k: 'top')
    g.wing([(.6, 4.12, -1.6, 1.4, .48), (4.9, 4.14, -1.6, 1.35, .44), (12.6, 4.36, -.95, .8, .2), (13.4, 4.4, -.6, .75, .1)], 'wing')
    for x in (6.4, 9.4): g.tube('wing+', [(x, 4.02, .2), (x, 3.92, 1.1), (x, 4.06, 1.75)], 3, [.04, .12, .03])
    # The engines under the wing, a scoop below the hub, the pipe behind.
    def pod(rows, mat, n, x, scoop=0):
        p = [[(x + w * math.sin(math.tau * (i + .5) / n), y + h * math.cos(math.tau * (i + .5) / n), z) for i in range(n)] for z, y, w, h in rows]
        for a, b, q in zip(p, p[1:], rows): g.strip(mat, a, b, (x, q[1], (a[0][2] + b[0][2]) / 2))
        g.poly(mat, p[0], out=(0, 0, -1)); g.poly('dark+', p[-1], out=(0, 0, 1))
    pod([(-3.6, 3.6, .27, .29), (-3.1, 3.58, .46, .52), (-1.4, 3.6, .55, .64), (1.2, 3.68, .48, .5), (3, 3.86, .16, .18)], 'engine+', 10, 4.1); g.box('dark+', 4.1, 3.13, -3.2, .42, .16, .3, skip='tk'); g.poly('dark+', [(3.86, 3.05, -3.36), (4.34, 3.05, -3.36), (4.3, 3.22, -3.36), (3.9, 3.22, -3.36)], out=(0, 0, -1))
    pod([(-1.7, 1.46, .14, .12), (-.7, 1.38, .46, .5), (2, 1.38, .46, .5), (3.6, 1.6, .12, .12)], 'belly+', 8, 1.42)
    g.wing([(0, 3.4, 6.6, 12.8, .3), (0, 4.3, 9.1, 12.9, .36), (0, 7.62, 11.3, 13.5, .2)], 'tail', upright=True); g.wing([(.02, 7.66, 11.2, 13.5, .26), (3.6, 7.68, 12.1, 13.45, .1)], 'tail'); return g
def propgear():
    g = Plane(); g.bogie(1.75, 1.15, .9, .46, gap=.58); g.bogie(0, 1.3, -10.6, .32, ''); return g
def propeller():
    """Six blades that taper, with yellow tips, and a pointed cap. It turns about z."""
    g = Plane()
    for i in range(6):
        a = math.tau * i / 6; c, s = math.cos(a), math.sin(a); turn = lambda x, y, z: (x * c - y * s, x * s + y * c, z)
        rows = [(.18, .07, .035), (.7, .15, .03), (1.55, .13, .018), (1.72, .125, .016), (1.95, .07, .01)]; d = .35
        for (y0, w0, t0), (y1, w1, t1), m in zip(rows, rows[1:], ('dark', 'dark', 'dark', 'yellow')):
            for o in (-1, 1): e = o * .5; g.poly(m, [turn(-w0, y0, -w0 * d + o * t0), turn(w0, y0, w0 * d + o * t0), turn(w1, y1, w1 * d + o * t1), turn(-w1, y1, -w1 * d + o * t1)], out=(0, 0, o))
    g.round(['steel', 'steel', 'steel'], [(-.52, .03), (-.3, .2), (0, .29), (.12, .29)], 8, 0, 0, ''); return g

SM = [-90, -56, -28, -12, 8, 30, 52, 70, 90]
def small():
    """The business jet: a long nose, two engines at the tail, a T tail."""
    g = Plane(); L = [(-7.9, 1.46, .03, .03, .03), (-7.4, 1.48, .3, .24, .28), (-6.5, 1.56, .56, .46, .52), (-5.95, 1.62, .68, .58, .66), (-5.05, 1.74, .84, .88, .82), (-4.2, 1.8, .88, .9, .88), (2.6, 1.8, .88, .9, .88), (5, 1.98, .64, .68, .6), (7.2, 2.3, .14, .18, .12)]
    r = g.body(L, SM, liner_mats({3: (4, 5, 6, 7)}, 6)); 
    for k in (5, 6): a, b = r[3][k], r[4][k]; g.poly('top+', [(p[0] + d * .03 * math.sin(rad(SM[k])) + .008, p[1] + .008 - d * .03 * math.cos(rad(SM[k])), p[2] - .012) for p, d in ((a, -1), (a, 1), (b, 1), (b, -1))], out=(.6, .5, -.6))
    for i in range(6): z = -3.1 + i * .92; side(g, 'pane+', L[5], z - .24, z + .24, 1.86, 2.22, .015, SM)
    side(g, 'door', L[5], -4.15, -3.62, 1.2, 2.42, .012, SM)
    g.body([(-2.4, 1.0, .1, .02, .04), (-1.4, 1.08, .74, .2, .2), (2.2, 1.08, .74, .2, .2), (3.2, 1.0, .1, .02, .04)], [-90, -40, 0, 50], lambda i, k: 'belly')
    g.wing([(.5, 1.1, -1.5, 2.4, .36), (2.4, 1.23, -.5, 2.4, .24), (7.4, 1.62, 1.4, 2.6, .1), (7.62, 1.82, 1.6, 2.68, .07), (7.8, 2.44, 2.2, 2.95, .04)], 'wing', tip='tail'); g.wing([(7.4, 1.62, 1.4, 2.6, .1), (7.62, 1.82, 1.6, 2.68, .07)], 'tail', end=False)
    x, y = 1.34, 2.28; g.round(['steel', 'steel', 'engine', 'engine', 'steel', 'dark'], [(2.2, .34), (2.14, .4), (2.4, .47), (3.4, .48), (4.5, .34), (4.86, .27), (4.86, .02)], 8, x, y); g.round(['dark'], [(2.3, .36), (2.3, .02)], 8, x, y); g.round(['steel'], [(2.24, .01), (2.44, .12)], 5, x, y)
    g.block('top+', [(.6, 2.16, 2.9), (1.0, 2.2, 2.9), (1.0, 2.2, 4.1), (.5, 2.16, 4.1)], [(.6, 2.34, 2.9), (1.0, 2.36, 2.9), (1.0, 2.36, 4.1), (.5, 2.34, 4.1)], top='top+', bottom='top+', skip=(1, 3))
    g.wing([(0, 2.3, 3.0, 6.9, .24), (0, 3, 4.7, 7.05, .28), (0, 4.5, 6.05, 7.6, .16)], 'tail', upright=True); g.wing([(.02, 4.54, 6.0, 7.7, .2), (2.5, 4.6, 6.95, 7.8, .07)], 'tail'); return g
def smallgear():
    g = Plane(); g.bogie(1.5, 1.15, 1.2, .28, twin=False); g.bogie(0, 1.2, -5.4, .22, ''); return g

# ------------------------------------------------------------------------------------------ the two small ones, seen close up
def swallow():
    """Pääsuke: blue above, white below, red bands; two open cockpits with coamings, seats and raked screens, a forked tail, a
    tail wheel. The pilot sits in the rear one (cabin), so its well is open down through the floor under his seat."""
    g = Plane()
    # z, then the corners of the right half from below: keel, bilge, side, shoulder, sill, crown.
    S = [(-3.05, [(0, .84), (.24, .92), (.36, 1.16), (.33, 1.38), (.17, 1.54), (0, 1.58)]), (-2.8, [(0, .72), (.32, .82), (.48, 1.14), (.44, 1.44), (.24, 1.64), (0, 1.69)]), (-1.75, [(0, .63), (.4, .75), (.58, 1.12), (.54, 1.5), (.36, 1.73), (0, 1.81)]),
         (-1.5, [(0, .62), (.41, .74), (.59, 1.12), (.57, 1.52), (.43, 1.75), (0, 1.86)]), (-.68, [(0, .62), (.42, .74), (.6, 1.12), (.58, 1.53), (.44, 1.76), (0, 1.88)]), (-.26, [(0, .62), (.42, .74), (.6, 1.12), (.58, 1.54), (.44, 1.78), (0, 1.91)]),
         (.78, [(0, .64), (.41, .76), (.58, 1.13), (.56, 1.54), (.43, 1.78), (0, 1.95)]), (1.3, [(0, .69), (.38, .81), (.54, 1.16), (.5, 1.54), (.32, 1.78), (0, 1.88)]), (2.6, [(0, .95), (.25, 1.04), (.36, 1.28), (.33, 1.54), (.18, 1.69), (0, 1.74)]), (4.0, [(0, 1.32), (.08, 1.36), (.13, 1.47), (.12, 1.58), (.06, 1.65), (0, 1.67)]), (4.45, [(0, 1.5), (.02, 1.51), (.03, 1.54), (.03, 1.58), (.02, 1.61), (0, 1.62)])]
    rows = [[(x, y, z) for x, y in p] for z, p in S]; mats = ['white', 'white', 'blue', 'blue', 'blue']; wells = (3, 5)
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for k, m in enumerate(mats):
            if k == 4 and i in wells: continue
            q = [a[k], a[k + 1], b[k + 1], b[k]]; g.face_(m + '+', q, away=(0, (a[2][1] + b[2][1]) / 2, (a[0][2] + b[0][2]) / 2))
    # The front of the engine: a dark mouth on each side of the hub, round it the cowl's lip.
    f = rows[0]; g.poly('red', [*f, *[(-p[0], p[1], p[2]) for p in f[4:0:-1]]], out=(0, 0, -1)); g.poly('dark+', [(.08, 1.0, -3.07), (.24, 1.02, -3.07), (.29, 1.18, -3.07), (.22, 1.32, -3.07), (.08, 1.28, -3.07)], out=(0, 0, -1))
    # The wells: a padded rim, walls, a floor and the bulkheads.
    for i, floor in ((3, 1.3), (5, 1.22)):
        a, b = rows[i], rows[i + 1]; A, B = a[4], b[4]; t = .06; ia, ib = (A[0] - t, A[1] + .05, A[2] + t), (B[0] - t, B[1] + .05, B[2] - t); za, zb = ia[2], ib[2]
        g.face_('rim+', [A, B, ib, ia], out=(.3, 1, 0)); g.face_('dark+', [ia, ib, (ib[0], floor, zb), (ia[0], floor, za)], out=(-1, 0, 0)); g.poly('dark', [(-ia[0], floor, za), (ia[0], floor, za), (ib[0], floor, zb), (-ib[0], floor, zb)], out=(0, 1, 0))
        for p, crown, z, s in ((ia, a[5], za, 1), (ib, b[5], zb, -1)): c = (0, crown[1] + .03, z); g.poly('dark', [(-p[0], floor, z), (p[0], floor, z), (p[0], p[1], z), c, (-p[0], p[1], z)], out=(0, 0, s)); g.face_('rim+', [(p[0] + t, p[1] - .05, crown[2]), p, c, crown], out=(0, 1, 0))
        # The dials on a dark board, the seat with its rounded back.
        g.poly('steel', [(-.2, 1.62, za + .012), (.2, 1.62, za + .012), (.2, 1.76, za + .012), (-.2, 1.76, za + .012)], out=(0, 0, 1))
        for x in (-.12, 0, .12): g.poly('white', [(p[0], p[1], za + .02) for p in [(x + .045 * math.sin(math.tau * j / 6), 1.69 + .045 * math.cos(math.tau * j / 6)) for j in range(6)]], out=(0, 0, 1))
        z = zb - .2; lo, hi = [(-.27, 1.2, z), (.27, 1.2, z), (.27, 1.2, z + .1), (-.27, 1.2, z + .1)], [(-.25, 1.92, z + .1), (.25, 1.92, z + .1), (.25, 1.92, z + .18), (-.25, 1.92, z + .18)]; top = [(-.15, 2.08, z + .13), (.15, 2.08, z + .13), (.15, 2.08, z + .19), (-.15, 2.08, z + .19)]; g.block('seat', lo, hi); g.block('seat', hi, top, top='seat')
        # The screen: three panes in a dark frame, leaning back.
        y0, z0, h, l = a[4][1] + .03, a[0][2] - .02, .36, .26; P = [(.36, y0, z0 + .16), (.22, y0 + .1, z0 - .02), (.28, y0 + .32, z0 + l + .06), (.16, y0 + .1 + h, z0 + l - .06)]
        o = (1, .5, -.7); g.face_('glass+', [P[0], P[1], P[3], P[2]], out=o); g.face_('glass+', [tuple(v - .012 * w for v, w in zip(p, o)) for p in (P[0], P[1], P[3], P[2])], out=(-1, -.5, .7)); fr = [(-P[1][0], *P[1][1:]), P[1], P[3], (-P[3][0], *P[3][1:])]; g.sheet('glass', fr, (0, .5, -.86))
        g.tube('dark+', [P[1], P[3]], 3, .014); g.tube('dark+', [P[2], P[3], (0, P[3][1] + .005, P[3][2])], 3, .014)
    # The wing: blue above and white below, the red band and rounded tips; its root is faired into the body.
    g.wing([(.42, .95, -1.62, .72, .34), (.72, .97, -1.4, .48, .25), (3.7, 1.22, -1.12, .3, .17), (4.5, 1.28, -1.05, .24, .14)][:3], 'blue', 'white', end=False)
    g.wing([(3.7, 1.22, -1.12, .3, .17), (4.5, 1.28, -1.05, .24, .14)], 'red', end=False); g.wing([(4.5, 1.28, -1.05, .24, .14), (5.2, 1.34, -.95, .16, .1), (5.42, 1.36, -.7, 0, .03)], 'blue', 'white')
    # The tube that feels the wind.
    g.tube('steel+', [(4.2, 1.2, -1.0), (4.2, 1.17, -1.35)], 3, .014)
    # The legs, the wheels in half covers.
    g.tube('steel+', [(.42, .86, -1.02), (.88, .42, -.95)], 4, [.075, .05], flat=1.6); g.tube('steel+', [(.42, .78, -.45), (.86, .4, -.9)], 3, .025); g.tyre(.9, .3, -.95, .3, .17)
    lo = [(.77, .34, -1.3), (1.03, .34, -1.3), (1.05, .3, -.95), (1.0, .36, -.4), (.8, .36, -.4), (.75, .3, -.95)]; hi = [(.82, .5, -1.18), (.98, .5, -1.18), (1.0, .66, -.95), (.95, .52, -.6), (.85, .52, -.6), (.8, .66, -.95)]; g.block('red+', lo, hi, top='red+')
    # The tail: a blue fin with its rudder, and the fork.
    g.wing([(0, 1.62, 2.7, 4.5, .1), (0, 1.95, 3.35, 4.62, .15), (0, 2.75, 4.05, 4.95, .09), (0, 2.92, 4.3, 4.92, .04)], 'blue', upright=True)
    g.wing([(.06, 1.58, 2.95, 4.4, .16), (.95, 1.61, 3.55, 4.55, .11), (1.35, 1.63, 4.0, 4.95, .08)], 'blue', end=False); g.wing([(1.35, 1.63, 4.0, 4.95, .08), (1.86, 1.66, 4.75, 5.5, .02)], 'red')
    g.tube('steel', [(0, 1.42, 3.4), (0, .62, 4.0), (0, .22, 4.22)], 4, [.07, .05, .04]); g.tube('steel', [(0, 1.44, 4.1), (0, .62, 4.0)], 3, .03); g.tyre(0, .14, 4.25, .14, .09, '', 8)
    for z in (-2.5, -2.3, -2.1): g.tube('dark+', [(.44, .98, z), (.55, .93, z + .12)], 4, .035, ends=(0, 1))
    g.poly('dark+', [(.485, 1.24, -2.62), (.555, 1.24, -2.05), (.53, 1.34, -2.05), (.465, 1.34, -2.62)], out=(1, .3, 0)); return g
def swallowprop():
    """Two wooden blades with yellow tips and the red spinner."""
    g = Plane()
    for s in (-1, 1):
        rows = [(.1, .06, .05, .5), (.42, .1, .04, .4), (.8, .105, .026, .26), (.93, .09, .02, .2), (1.06, .045, .01, .16)]
        for (y0, w0, t0, d0), (y1, w1, t1, d1), m in zip(rows, rows[1:], ('blade', 'blade', 'blade', 'yellow')):
            c = lambda x, y, w, t, d, o: (s * x * w, s * y, x * w * d + o * t)
            for o in (-1, 1): # a ridge along the middle of each side
                for x0, x1 in ((-1, 0), (0, 1)): g.poly(m, [c(x0, y0, w0, t0 if x0 == 0 else 0, d0, o), c(x1, y0, w0, t0 if x1 == 0 else 0, d0, o), c(x1, y1, w1, t1 if x1 == 0 else 0, d1, o), c(x0, y1, w1, t1 if x0 == 0 else 0, d1, o)], out=(0, 0, o))
    g.round(['red', 'red', 'red'], [(-.36, .015), (-.26, .11), (-.06, .2), (.14, .235)], 10, 0, 0, ''); return g

def kajakas():
    """Kiirkajakas: a fine dark nose, one long canopy over both seats (the pilot's head is under its aft end), intakes that run
    into the wing roots, swept wings and two fins that lean out."""
    g = Plane()
    S = [(-5.2, [(0, 1.42), (.02, 1.43), (.03, 1.45), (.02, 1.47), (0, 1.48)]), (-4.35, [(0, 1.14), (.22, 1.2), (.34, 1.42), (.24, 1.64), (0, 1.74)]), (-3.3, [(0, .98), (.36, 1.06), (.55, 1.42), (.42, 1.8), (0, 1.98)]), (-1.7, [(0, .88), (.46, .97), (.7, 1.42), (.56, 1.96), (0, 2.18)]), (.1, [(0, .84), (.52, .94), (.8, 1.42), (.64, 2.02), (0, 2.28)]),
         (1.5, [(0, .86), (.52, .96), (.8, 1.44), (.62, 2.04), (0, 2.3)]), (3.0, [(0, .98), (.46, 1.07), (.7, 1.48), (.52, 1.98), (0, 2.18)]), (4.15, [(0, 1.08), (.36, 1.18), (.52, 1.54), (.38, 1.9), (0, 2.03)]), (4.7, [(0, 1.13), (.3, 1.23), (.43, 1.55), (.3, 1.87), (0, 1.98)])]
    rows = [[(x, y, z) for x, y in p] for z, p in S]
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for k, m in enumerate(('belly', 'belly', 'grey', 'grey')): q = [a[k], a[k + 1], b[k + 1], b[k]]; g.face_(('edge' if i == 0 else 'edge' if i == 7 else m) + '+', q, away=(0, (a[2][1] + b[2][1]) / 2, (a[0][2] + b[0][2]) / 2))
    g.tube('steel', [(0, 1.45, -5.55), (0, 1.45, -5.15)], 3, .015)
    e = rows[-1]; n = [(x * .8, 1.55 + (y - 1.55) * .8, z - .02) for x, y, z in e]; g.face_('dark', [*n, *[(-p[0], p[1], p[2]) for p in n[3:0:-1]]], out=(0, 0, 1))
    for i in range(4): g.face_('edge+', [e[i], e[i + 1], (n[i + 1][0], n[i + 1][1], 4.7), (n[i][0], n[i][1], 4.7)], out=(0, 0, 1))
    # The canopy: a low windscreen, the crest over the second seat, and a dark arch between the two.
    C = [(-4.02, .02, 1.82, 1.84), (-3.35, .34, 1.9, 2.24), (-2.5, .46, 1.98, 2.56), (-1.55, .52, 2.06, 2.74), (-1.42, .52, 2.07, 2.76), (-.3, .52, 2.14, 2.84), (.55, .46, 2.18, 2.72), (1.7, .1, 2.27, 2.32)]
    sec = lambda z, w, y, t: [(w, y - .12, z), (w * .98, y + (t - y) * .42, z), (w * .62, y + (t - y) * .84, z), (0, t, z)]; c = [sec(*q) for q in C]
    for i, (a, b) in enumerate(zip(c, c[1:])):
        for k in range(3): g.face_(('frame' if i in (3,) else 'canopy' if i < 6 else 'grey') + '+', [a[k], a[k + 1], b[k + 1], b[k]], away=(0, 1.9, (a[0][2] + b[0][2]) / 2))
    for i in range(1, 6): a, b = c[i][0], c[i + 1][0]; g.face_('frame+', [(a[0] + .012, a[1] + .06, a[2]), (b[0] + .012, b[1] + .06, b[2]), (b[0] + .012, b[1] + .15, b[2]), (a[0] + .012, a[1] + .15, a[2])], out=(1, .2, 0))
    # The intakes: an open slanted mouth with a lip, and the duct that runs out in the wing.
    m = [(.7, 1.12, -1.05), (1.06, 1.24, -1.0), (1.08, 1.66, -1.3), (.72, 1.9, -1.45)]; k = [(.76, 1.12, .6), (1.16, 1.24, .6), (1.14, 1.64, .6), (.7, 1.96, .6)]; e = [(.7, 1.1, 2.7), (.84, 1.24, 2.7), (.8, 1.62, 2.7), (.6, 1.92, 2.7)]
    for p, q in ((m, k), (k, e)):
        for i in range(3): g.face_('belly+' if i == 0 else 'grey+', [p[i], p[i + 1], q[i + 1], q[i]], away=(.3, 1.5, (p[0][2] + q[0][2]) / 2))
    cx, cy = .89, 1.48; n = [(cx + (x - cx) * .8, cy + (y - cy) * .82, z) for x, y, z in m]; d = [(x, y, z + .35) for x, y, z in n]
    for i in range(4): j = (i + 1) % 4; g.face_('edge+', [m[i], m[j], n[j], n[i]], out=(0, 0, -1)); g.face_('dark+', [n[i], n[j], d[j], d[i]], out=(cx - (n[i][0] + n[j][0]) / 2, cy - (n[i][1] + n[j][1]) / 2, 0))
    g.face_('dark+', d, out=(0, 0, -1))
    # The wings with a sharp strake; the tailplanes; the two fins.
    g.wing([(.95, 1.3, -.7, 2.75, .3), (1.55, 1.3, .1, 2.8, .2), (4.3, 1.31, 1.62, 3.08, .09), (4.62, 1.31, 1.95, 3.1, .03)], 'grey', 'belly')
    g.wing([(.42, 1.5, 3.3, 4.55, .14), (2.0, 1.56, 4.35, 4.95, .05)], 'grey', 'belly')
    g.wing([(.4, 1.9, 2.75, 4.5, .13), (.86, 3.2, 4.1, 4.95, .05)], 'grey', 'edge')
    # Two pairs of doors, the forked nose leg, the main legs with their wheels.
    g.tube('steel', [(0, 1.05, -3.45), (0, .5, -3.6)], 4, .055); g.tube('steel+', [(0, .52, -3.6), (.11, .46, -3.6), (.11, .24, -3.6)], 3, .025); g.tyre(0, .24, -3.6, .24, .13, '', 10); g.tube('steel', [(0, 1.0, -2.8), (0, .6, -3.55)], 3, .025)
    g.tube('steel+', [(1.45, 1.25, 1.2), (1.45, .32, 1.2)], 4, .06); g.tube('steel+', [(1.0, 1.1, 1.2), (1.45, .7, 1.2)], 3, .03); g.tyre(1.58, .3, 1.2, .3, .2)
    for x, y0, y1, z0, z1 in ((.2, .62, 1.0, -3.75, -2.9), (1.24, .7, 1.2, .85, 1.75)): g.face_('belly+', [(x, y0, z0), (x, y0, z1), (x - .04, y1, z1), (x - .04, y1, z0)], out=(1, 0, 0)); g.face_('belly+', [(x - .015, y0, z0), (x - .015, y0, z1), (x - .055, y1, z1), (x - .055, y1, z0)], out=(-1, 0, 0))
    return g
def kajakasprop():
    """The glowing ring in the nozzle; it lies about its own middle."""
    g = Plane(); g.round(['fire', 'core', 'hole'], [(.02, .33), (.02, .2), (-.03, .12), (-.03, .01)], 10, 0, 0, ''); return g

MADE = {'jet': jet, 'jetgear': jetgear, 'jetcabin': jetcabin, 'jetcargo': jetcargo, 'prop': prop, 'propgear': propgear, 'propeller': propeller, 'small': small, 'smallgear': smallgear, 'swallow': swallow, 'swallowprop': swallowprop, 'kajakas': kajakas, 'kajakasprop': kajakasprop}
if __name__ == '__main__': write(MADE, .0007, 'B1827 PLANES')
