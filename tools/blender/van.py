# B1820: the panel van ('Van') made in Blender from code: the courier's and the plain van, the ambulance and the police van
# are one body with their own pieces on it. The proportions are those of a modern large European panel van with the short
# wheelbase and the low roof (5.27 m long; here 4.9 m, the game's hull). No maker's name, badge or logo anywhere.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/van.py -- \
#       --out public/models/van.glb [--renders DIR] [--old DIR] [--lod 1] [--only courier] [--blend x.blend]
#
# In the file: paint, glass … the body; courier_*, ambulance_*, police_* what each wears over it (vehicles-art.js
# blenderVan), lod1_* the plainer body for afar (lod1police_* with
# it), wheel_* one wheel. The lettering is public/van-rules.js plates.
#
# How the body is made: the loft, the faces at the ends, the arches and the projected bands are those of the ride-hailing
# hatch (hatch.py), with this file's tables put in place of its own (borrow()); the tools under them are sportcar.py's.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
import hatch as hb
from sportcar import Geo, pchip, to_object, from_object, remove, cylinder_x, tri_count
from hatch import Body, band, line, around, flat, mirrored, slab

# ----------------------------------------------------------------------------------------------------------- numbers
NOSE, TAIL, TRACK, AXLE, TYRE_R = 2.355, -2.40, .88, 1.52, .38   # the wheels: public/tyres.js wheelSpots.Van
COWL, WS_TOP, DLO_FRONT, DLO_REAR = 1.86, 1.06, 1.66, .22        # foot and top of the windscreen, the side glass
DOOR = (1.34, .14)                                               # front door (acts.js doors.Van)
SLIDE = (.10, -1.04)                                             # sliding door, on the kerb side
OWN = dict(NOSE=NOSE, TRACK=TRACK, AXLE=AXLE, TYRE_R=TYRE_R, ARCH_R={'front': .43, 'rear': .43}, COWL=COWL, WS_TOP=WS_TOP,
           DLO_FRONT=DLO_FRONT, BULGE={'nose': .085, 'tail': .02})
def borrow():
    for k, v in OWN.items(): setattr(hb, k, v)

# (u, value), the front first; x are half widths. The names are hatch.py's.
T = {
    'ZB': [(2.355, .27), (2.1, .25), (1.5, .25), (-1.5, .265), (-2.05, .27), (-2.40, .35)],
    'W': [(2.355, .945), (2.0, .975), (1.52, .988), (1.0, .985), (-1.52, .988), (-2.40, .982)],
    # belt line, ahead of the doors the outer shoulder of the wing
    'WS': [(2.355, .895), (2.1, .925), (1.86, .942), (1.62, .952), (1.2, .960), (.2, .966), (-2.40, .964)],
    'ZS': [(2.355, .945), (2.2, 1.005), (2.0, 1.075), (1.86, 1.115), (1.66, 1.150), (1.2, 1.205), (.6, 1.245), (.2, 1.255), (-2.40, 1.265)],
    # top of the side glass (up the A-pillar and along the roof), ahead of it the crest of the wing
    'XE': [(2.355, .825), (2.1, .875), (1.86, .908), (1.06, .862), (.7, .872), (.2, .908), (-.2, .918), (-2.40, .916)],
    'ZE': [(2.355, .990), (2.2, 1.055), (2.0, 1.130), (1.86, 1.180), (1.06, 1.960), (.7, 2.030), (.2, 2.065), (-2.0, 2.065), (-2.40, 2.050)],
    # side of the windscreen and of the roof, ahead of them the side of the bonnet
    'XC': [(2.355, .67), (2.1, .765), (1.86, .835), (1.06, .765), (.7, .775), (.2, .815), (-.2, .828), (-2.40, .826)],
    'ZC': [(2.355, 1.030), (2.2, 1.100), (2.0, 1.185), (1.86, 1.245), (1.06, 2.095), (.7, 2.195), (.2, 2.235), (-2.0, 2.235), (-2.40, 2.205)],
    'ZT': [(2.355, 1.055), (2.2, 1.125), (2.0, 1.215), (1.86, 1.285), (1.06, 2.185), (.7, 2.285), (.2, 2.330), (-1.0, 2.345), (-2.0, 2.335), (-2.40, 2.290)],
}
PLAN_NOSE = pchip([(0, .80), (.02, .850), (.06, .900), (.13, .942), (.25, .975), (.45, 1)])
PLAN_TAIL = pchip([(0, .930), (.015, .958), (.045, .980), (.10, .995), (.2, 1)])
# In profile: how far behind the foremost point the nose is at a height, how far ahead of the rearmost the tail is.
NOSE_AT = pchip([(.27, .06), (.36, .012), (.46, .0), (.60, .004), (.72, .020), (.86, .048), (.96, .082), (1.05, .135)])
TAIL_AT = pchip([(.36, .05), (.42, .035), (.70, .030), (1.25, .040), (2.0, .085), (2.29, .125)])
LEAN = {'nose': 1.90, 'tail': .45}                               # behind the arches: they stay round

class Shape:
    def __init__(self):
        self.body, self.tail, self.dlo_rear, self.c = 'Van', TAIL, DLO_REAR, {}
        for k, t in T.items(): self.c[k] = pchip(hb.straight(t, COWL, WS_TOP) if k in ('XE', 'ZE', 'XC', 'ZC', 'ZT') else t)
    def profile(self, u):
        """Half a section at u: (x, z) from the middle of the floor out, up the side and over to the middle of the top."""
        c = {k: f(u) for k, f in self.c.items()}
        zb, w, ws, zs = c['ZB'], c['W'], c['WS'], c['ZS']
        lo = zb + .07; h = zs - lo; k = min(PLAN_NOSE(NOSE - u), PLAN_TAIL(u - TAIL))
        pts = [(0, zb), (w - .11, zb), (w - .022, lo), (w - .008, lo + h * .16), (w, lo + h * .36), (w - .001, lo + h * .60), (w - .006, lo + h * .84),
               (ws, zs), (c['XE'], c['ZE']), (c['XC'], c['ZC']), (c['XC'] * .5, c['ZT'] - (c['ZT'] - c['ZC']) * .24), (0, c['ZT'])]
        return [(x * k, z) for x, z in pts]
    def bow(self, u):
        """The windscreen is curved in plan: how far its middle is ahead of its sides."""
        if u >= COWL: return .13 * max(0, 1 - (u - COWL) / .5) ** 2
        if u >= WS_TOP: return .06 + .07 * (u - WS_TOP) / (COWL - WS_TOP)
        return .06 * max(0, 1 - (WS_TOP - u) / .5) ** 2
    def place(self, x, u, z, top=False, bulge=0.0):
        y = u + bulge
        if u > LEAN['nose']: y -= ((u - LEAN['nose']) / (NOSE - LEAN['nose'])) ** 1.6 * NOSE_AT(z)
        if u < TAIL + LEAN['tail']: y += ((TAIL + LEAN['tail'] - u) / LEAN['tail']) ** 1.4 * TAIL_AT(z)
        if top: y += self.bow(u) * (1 - min(1, abs(x) / .84) ** 2)
        return (x, y, z)

SIDE, DOWN, BACK, FRONT = (-1, 0, 0), (0, 0, -1), (0, 1, 0), (0, -1, 0)
def loft(s, *a, **k):
    g = hb.loft(s, *a, **k)
    # the hatch's rear window: these rear doors get theirs as pieces
    g.faces = [(f, 'paint' if m == 'glass' and sum(g.verts[i].y for i in f) / len(f) < 0 else m) for f, m in g.faces]
    return g

# --------------------------------------------------------------------------------------------------------- the pieces
LAMP, REARLAMP = (.36, 1.55, 1, 32), (.62, -2.05, -1, 45)
HEADLAMP = [(16, .800, .872), (23, .775, .918), (31, .768, .950), (40, .780, .985), (49, .810, 1.012), (57, .855, 1.030), (63, .905, 1.038)]
TAILLAMP = [(26, .830, 1.300), (34, .815, 1.325), (46, .815, 1.330), (58, .820, 1.325), (66, .840, 1.300)]
def shrink(cols, e, a=1.5): return [(d + (a if i == 0 else -a if i == len(cols) - 1 else 0), lo + e, hi - e) for i, (d, lo, hi) in enumerate(cols)]
def side(pts): return [(3, y, z) for y, z in pts]
def pane(surf, g, mat, y0, y1, lo, hi, lift, both=True, r=.05):
    """A window or a panel with rounded corners in the side wall, seen from the side; lo and hi may be (front, rear)."""
    a, b = (lo, lo) if isinstance(lo, (int, float)) else lo; c, d = (hi, hi) if isinstance(hi, (int, float)) else hi
    cols = []
    for t, e in ((0, r), (r * .3, r * .3), (r, 0), (None, 0), (-r, 0), (-r * .3, r * .3), (-0.0, r)):
        if t is None: continue
        y = y0 - t if len(cols) < 3 else y1 - t; f = (y0 - y) / (y0 - y1)
        cols.append(((3, y, a + (b - a) * f + e), (3, y, c + (d - c) * f - e), SIDE))
    band(surf, g, mat, cols, lift, 1, both)

def body_details(s, surf):
    g = Geo()
    # head lamps: a dark edge, a grey housing, in it the lens and the strip of the daytime light along the top
    band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
    band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .009)), .006, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(20, .800, .872), (27, .795, .900), (35, .795, .925), (43, .808, .945), (48, .825, .950)]), .009, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(33, .945, .957), (44, .975, .988), (52, .996, 1.008), (60, 1.012, 1.022)]), .009, 1, True)
    band(surf, g, 'amber', around(surf, LAMP, [(51.5, .850, .975), (56, .875, .985), (60, .905, .993)]), .009, 1, True)
    # the grille between the lamps with two bright bars; the bumper in black plastic with the plate, slots and fog lamps
    band(surf, g, 'black', flat(1, mirrored([(0, .690, .928), (.40, .695, .922), (.485, .745, .915), (.545, .800, .900)])), .005)
    for z in (.765, .845): band(surf, g, 'chrome', flat(1, mirrored([(0, z - .011, z + .011), (.28, z - .011, z + .011), (.47 if z < .8 else .505, z - .009, z + .009)])), .010)
    band(surf, g, 'black', flat(1, mirrored([(0, .325, .580), (.40, .325, .580), (.70, .325, .575)])), .004)
    band(surf, g, 'black', around(surf, LAMP, [(20, .325, .575), (32, .325, .575), (42, .325, .580), (51, .325, .590)]), .005, 1, True)
    for z in (.365, .405, .445): band(surf, g, 'hub', flat(1, [(.31, z, z + .012), (.56, z, z + .012)]), .009, 1, True)
    band(surf, g, 'white', flat(1, mirrored([(0, .425, .535), (.255, .425, .535)])), .010)
    band(surf, g, 'head', around(surf, LAMP, [(33, .440, .515), (39, .440, .515)]), .010, 1, True)
    # bonnet: its side gaps and the front edge; the dark cowl under the windscreen
    line(surf, g, [(.60, 2.17, 3), (.70, 2.05, 3), (.775, 1.92, 3), (.80, 1.86, 3)], DOWN, .012)
    f = lambda x, u: s.place(x, u, 1, True)
    band(surf, g, 'black', [((x, f(x, COWL + .085)[1], 0), (x, f(x, COWL)[1], 0), DOWN) for x in (-.80, -.6, -.3, 0, .3, .6, .80)], .004)
    # the front door round the arch, the glass's black pillars, the corner behind the mirror
    F, B = DOOR
    line(surf, g, side([(F + .02, 1.19), (F, 1.05), (F - .015, .92), (F - .06, .835), (1.115, .70), (1.055, .54), (1.05, .42), (1.0, .365), (.6, .355), (B + .06, .355), (B, .40), (B, .80), (B, 1.245)]), SIDE, .012, lift=.006)
    band(surf, g, 'black', [((3, y, s.c['ZS'](y) - .012), (3, y, hi), SIDE) for y, hi in ((DLO_FRONT, 1.40), (1.58, 1.475), (1.44, 1.61))], .005, 1, True)
    line(surf, g, side([(1.42, 1.18), (1.42, 1.40), (1.42, 1.60)]), SIDE, .035, lift=.006)
    line(surf, g, side([(DLO_REAR + .02, 1.25), (DLO_REAR + .02, 1.6), (DLO_REAR + .02, 2.05)]), SIDE, .05, lift=.006)
    us = [DLO_FRONT - .02, 1.4, 1.1, .8, .5, DLO_REAR]
    band(surf, g, 'black', [((3, u, s.c['ZS'](u) - .016), (3, u, s.c['ZS'](u) + .012), SIDE) for u in us], .005, 1, True)
    # above the glass the door's frame shows as one more line
    line(surf, g, side([(1.05, 2.0), (.7, 2.055), (.3, 2.095), (B + .03, 2.095), (B, 2.05), (B, 1.25)]), SIDE, .010, lift=.004)
    # the sliding door on the kerb side with its rail; on the other side only the pressed panels
    a, b = SLIDE
    line(surf, g, side([(a, .37), (b + .12, .37), (b + .02, .52), (b + .005, .70), (b, .86), (b, 2.06), (b + .04, 2.10), (a - .04, 2.10), (a, 2.06), (a, .40)]), SIDE, .012, lift=.006, both=False)
    line(surf, g, side([(b - .05, 1.215), (-1.7, 1.215), (-2.18, 1.215)]), SIDE, .030, lift=.004, both=False)
    for y0, y1, z0, z1, both in ((-.02, -.94, 1.33, 1.96, True), (-1.16, -2.20, 1.33, 1.96, True)):
        r = .07; line(surf, g, side([(y0, z0 + r), (y0, z1 - r), (y0 - r, z1), (y1 + r, z1), (y1, z1 - r), (y1, z0 + r), (y1 + r, z0), (y0 - r, z0), (y0, z0 + r - .012)]), SIDE, .012, 'seam', .004, both)
    # handles
    for y, z, both in ((B + .15, 1.10, True), (a - .15, 1.10, False)):
        band(surf, g, 'black', [((3, y + e, z - h), (3, y + e, z + h), SIDE) for e, h in ((.11, .008), (.095, .022), (-.095, .022), (-.11, .008))], .012, 1, both)
    # the black strips along the flanks and the sill, the fuel flap behind the driver's door
    for y0, y1 in ((1.03, B + .012), (B - .012, -1.03), (-2.02, -2.30)):
        band(surf, g, 'black', [((3, y, .560), (3, y, .640), SIDE) for y in (y0, y1)], .008, 1, True)
    line(surf, g, side([(1.07, .315), (0, .318), (-1.07, .325)]), SIDE, .045, lift=.004)
    # amber side lamps
    for y in (.62, -.55): band(surf, g, 'amber', [((3, y + .035, .588), (3, y + .035, .612), SIDE), ((3, y - .035, .588), (3, y - .035, .612), SIDE)], .013, 1, True)
    hb.lips(surf, g); rear(surf, g); top(surf, g); mirrors(g)
    return g

def rear(surf, g):
    lamps = lambda mat, lo, hi, lift: band(surf, g, mat, around(surf, REARLAMP, [(d, max(lo, a + .012), min(hi, b - .012)) for d, a, b in shrink(TAILLAMP, 0)]), lift, 1, True)
    band(surf, g, 'black', around(surf, REARLAMP, TAILLAMP), .003, 1, True)
    lamps('tail', 1.08, 9, .009); lamps('amber', .985, 1.07, .009); lamps('white', .905, .975, .009); lamps('tail', 0, .895, .009)
    # the black bumper with its step
    band(surf, g, 'black', flat(-1, mirrored([(0, .385, .545), (.55, .385, .545), (.88, .390, .540)])), .010)
    band(surf, g, 'black', around(surf, REARLAMP, [(30, .39, .54), (45, .39, .54), (60, .39, .54), (72, .39, .54)]), .010, 1, True)
    band(surf, g, 'tail', flat(-1, [(.70, .455, .485), (.82, .455, .485)]), .014, 1, True)
    # two doors: the gap down the middle and round them, hinges, the handle and the plate on the left one
    line(surf, g, [(0, -3.7, .56), (0, -3.7, 1.4), (0, -3.7, 2.20)], BACK, .014, lift=.006, both=False)
    line(surf, g, [(.0, -3.7, 2.205), (.60, -3.7, 2.185), (.755, -3.7, 2.150), (.800, -3.7, 2.08), (.832, -3.7, 1.6), (.845, -3.7, 1.34)], BACK, .012, lift=.006)
    line(surf, g, [(.79, -3.7, .80), (.79, -3.7, .565)], BACK, .012, lift=.006)
    for z in (1.48, 2.0): band(surf, g, 'black', flat(-1, [(.735, z - .028, z + .028), (.86, z - .028, z + .028)]), .012, 1, True)
    band(surf, g, 'black', flat(-1, mirrored([(0, .985, 1.095), (.13, .985, 1.095), (.16, 1.0, 1.08)])), .008)
    band(surf, g, 'black', flat(-1, [(-.60, .760, .920), (-.06, .760, .920)]), .005)
    band(surf, g, 'white', flat(-1, [(-.585, .775, .885), (-.075, .775, .885)]), .010)
    # the windows in both, a wiper on each
    for e, mat, lift in ((0, 'black', .004), (.022, 'glass', .008)):
        x0, x1, z0, z1, r = .085 + e, .72 - e, 1.30 + e, 1.93 - e, .06
        band(surf, g, mat, flat(-1, [(x0, z0 + r, z1 - r), (x0 + r * .3, z0 + r * .3, z1 - r * .3), (x0 + r, z0, z1), (x1 - r, z0, z1), (x1 - r * .3, z0 + r * .3, z1 - r * .3), (x1, z0 + r, z1 - r)]), lift, 1, True)
    for x in (-.62, .16): line(surf, g, [(x, -3.7, 1.345), (x + .2, -3.7, 1.365), (x + .44, -3.7, 1.39)], BACK, .016, lift=.014, both=False)
    # the high brake lamp over the doors
    band(surf, g, 'tail', flat(-1, mirrored([(0, 2.222, 2.246), (.13, 2.222, 2.246)])), .010)

def top(surf, g):
    # shallow ribs along the roof, the aerial over the windscreen
    for x in (.18, .50): line(surf, g, [(x, .55, 3), (x, -.8, 3), (x, -2.15, 3)], DOWN, .035, 'seam', .003)
    y = .80; z = surf.hit((0, y, 3), DOWN)[0].z
    slab(g, [[(-.012, y + .012, z - .01), (.012, y + .012, z - .01), (.012, y - .012, z - .01), (-.012, y - .012, z - .01)],
             [(-.005, y - .15, z + .20), (.005, y - .15, z + .20), (.005, y - .16, z + .20), (-.005, y - .16, z + .20)]], 'black')

def mirrors(g, lod=False):
    """The tall mirrors of a van: a black housing on an arm from the door's corner, a lamp of glass in its back."""
    for m in (1, -1):
        rings = []
        for x, r in ((1.045, .70), (1.075, 1.0), (1.215, 1.0), (1.245, .72)) if not lod else ((1.05, 1), (1.24, 1)):
            cy, cz, a, b, ring, n = 1.545 - (x - 1.045) * .25, 1.425, .068 * r, .175 * (.55 + .45 * r), [], 8 if not lod else 4
            for i in range(n):
                t = 2 * math.pi * i / n + math.pi / n; q = [abs(v) ** .6 * math.copysign(1, v) for v in (math.cos(t), math.sin(t))]
                ring.append(g.add((m * x, cy + a * q[0], cz + b * q[1])))
            rings.append((ring, Vector((m * x, cy, cz))))
        for (a, ca), (b, cb) in zip(rings, rings[1:]):
            for i in range(len(a)): g.face((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]), 'black', away=(ca + cb) / 2)
        g.face(rings[0][0], 'black', out=(-m, 0, 0)); g.face(rings[-1][0], 'black', out=(m, 0, 0))
        if lod: continue
        v = [g.add((m * x, 1.460 - (x - 1.07) * .25, z)) for x, z in ((1.075, 1.30), (1.215, 1.30), (1.215, 1.55), (1.075, 1.55))]; g.face(v, 'chrome', out=FRONT)
        slab(g, [[(m * .90, 1.60, 1.205), (m * .90, 1.45, 1.205), (m * .90, 1.45, 1.27), (m * .90, 1.60, 1.27)],
                 [(m * 1.09, 1.575, 1.245), (m * 1.09, 1.49, 1.245), (m * 1.09, 1.49, 1.30), (m * 1.09, 1.575, 1.30)]], 'black')

# ----------------------------------------------------------------------------------------------- what each van wears
def windows(surf, g):
    """Windows in the side walls, over the pressed panels: the police van's."""
    for y0, y1 in ((-.01, -.96), (-1.13, -2.23)):
        pane(surf, g, 'black', y0, y1, 1.31, 2.0, .006, r=.07); pane(surf, g, 'glass', y0 - .022, y1 + .022, 1.332, 1.978, .010, r=.06)

def courier(surf):
    """The parcel: a white diamond with a box in it, speed lines behind it, on both sides and on the bonnet's side."""
    g = Geo(); cy, cz = -.62, 1.645
    ring = lambda r: [((3, cy + e, cz - (r - abs(e))), (3, cy + e, cz + (r - abs(e))), SIDE) for e in (r - .001, 0, -r + .001)]
    band(surf, g, 'white', ring(.36), .008, 1, True)
    q = lambda y0, y1, lo, hi: [((3, cy + y, lo + cz), (3, cy + y, hi + cz), SIDE) for y in (y0, y1)]
    band(surf, g, 'black', q(.155, -.155, -.135, .135), .012, 1, True); band(surf, g, 'white', q(.030, -.030, .0, .135), .016, 1, True)
    band(surf, g, 'white', q(.135, -.135, .045, .058), .016, 1, True)
    for i, z in enumerate((-.17, 0, .17)): band(surf, g, 'white', q(-.44 + abs(z) * .5, -1.38 + i * .18, z - .035, z + .035), .008, 1, True)
    return g

def lightbar(surf, g, y, w, lens='beacon'):
    """A flat bar of blue lamps across the roof on two feet."""
    z = surf.hit((0, y, 3), DOWN)[0].z + .035
    r = lambda x, d, a, b: [(x, y - d, a), (x, y + d, a), (x, y + d * .72, b), (x, y - d * .72, b)]
    slab(g, [r(x, .15, z, z + .035) for x in (-w, w)], 'black'); slab(g, [r(x, .14, z + .035, z + .115) for x in (-w * .3, w * .3)], 'hub')
    for m in (1, -1):
        slab(g, [r(m * x, d, z + .035, h) for x, d, h in ((w * .31, .145, z + .12), (w * .86, .145, z + .12), (w * .99, .10, z + .095))], lens)
        slab(g, [[(m * x, y - .06, z - .09), (m * x, y + .06, z - .09), (m * x, y + .06, z + .01), (m * x, y - .06, z + .01)] for x in (w * .72, w * .84)], 'black')

def stripes(surf, g, mats, y0, y1, lo, hi, n, slant, lift=.006):
    """Slanting blocks of two colours in turn along both flanks."""
    d = (y0 - y1) / n
    for i in range(n):
        a, b = y0 - i * d, y0 - (i + 1) * d
        band(surf, g, mats[i % len(mats)], [((3, a, lo), (3, a + slant, hi), SIDE), ((3, b, lo), (3, b + slant, hi), SIDE)], lift, 1, True)

def star(surf, g, point, d, r, lift=.012, both=True):
    """The six-armed blue star of the emergency medical service, plain."""
    p, d = Vector(point), Vector(d); u = Vector((0, 0, 1)); v = d.cross(u).normalized()
    for i in range(3):
        a = math.pi * i / 3; e = u * math.cos(a) + v * math.sin(a); line(surf, g, [p - e * r, p, p + e * r], d, r * .52, 'blue', lift + i * .001, both)

def ambulance(surf):
    g = Geo()
    # a red band with neon blocks under it, from the front wing to the tail lamps
    band(surf, g, 'red', [((3, y, 1.005), (3, y, 1.165 if y < 1.7 else 1.10), SIDE) for y in (1.93, 1.72, 1.35, .6, 0, -1.2, -2.24)], .004, 1, True)
    stripes(surf, g, ('neon', 'red'), .99, -.99, .66, .985, 8, .0, .004)
    # the frosted window in the sliding door and opposite, the stars, the lamps on the roof
    pane(surf, g, 'black', -.05, -.91, 1.62, 1.95, .006); pane(surf, g, 'glass', -.072, -.888, 1.642, 1.928, .010)
    star(surf, g, (3, -1.68, 1.755), SIDE, .19)
    for x in (-.40, .40): star(surf, g, (x, -3.7, 1.18), BACK, .085, both=False)
    band(surf, g, 'red', flat(-1, [(-.80, .60, .735), (-.012, .60, .735)]), .004, 1, True)
    lightbar(surf, g, .62, .66)
    y = -2.12; z = surf.hit((.5, y, 3), DOWN)[0].z
    for m in (1, -1):
        h = Geo(); r = lambda x, a, b: [(x, y - .09, a), (x, y + .09, a), (x, y + .06, b), (x, y - .06, b)]
        slab(g, [r(m * .42, z - .02, z + .10), r(m * .68, z - .05, z + .09)], 'beacon')
    # two blue lamps in the grille
    for m in (1, -1): band(surf, g, 'beacon', flat(1, [(m * .30 - .06, .785, .825), (m * .30 + .06, .785, .825)]), .012)
    return g

def police(surf):
    g = Geo(); windows(surf, g)
    # blue doors in front, the bonnet and the rear doors
    F, B = DOOR; edge = [(F - .01, .93, 1.185), (F - .07, .845, 1.19), (1.13, .735, 1.20), (1.06, .565, 1.205), (1.04, .375, 1.21), (.6, .365, 1.225), (B + .008, .365, 1.235)]
    band(surf, g, 'blue', [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in edge], .003, 1, True)
    band(surf, g, 'blue', [((3, y, .365), (3, y, 1.24), SIDE) for y in (B - .008, -.5, -1.02)], .003, 1, True)
    band(surf, g, 'blue', [((x, y, 0), (x, 1.945 + .125 * (1 - (x / .84) ** 2), 0), DOWN) for x, y in ((-.76, 1.985), (-.68, 2.06), (-.58, 2.18), (-.45, 2.265), (0, 2.295), (.45, 2.265), (.58, 2.18), (.68, 2.06), (.76, 1.985))], .003)
    band(surf, g, 'blue', flat(-1, [(.012, .575, 1.29), (.78, .575, 1.29)]), .003, 1, True)
    lightbar(surf, g, .62, .66)
    return g

# ------------------------------------------------------------------------------------------------------------ afar
def far_details(s, surf):
    g = Geo()
    band(surf, g, 'head', around(surf, LAMP, [(18, .80, .90), (38, .79, .96), (58, .87, 1.02)]), .010, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP, [(28, .83, 1.31), (62, .83, 1.31)]), .012, 1, True)
    band(surf, g, 'black', flat(1, [(-.50, .70, .92), (.50, .70, .92)]), .010); band(surf, g, 'black', flat(1, [(-.80, .33, .58), (.80, .33, .58)]), .010)
    band(surf, g, 'white', flat(1, [(-.255, .425, .535), (.255, .425, .535)]), .012)
    band(surf, g, 'black', flat(-1, [(-.86, .39, .545), (.86, .39, .545)]), .010)
    band(surf, g, 'glass', flat(-1, [(.09, 1.31, 1.92), (.72, 1.31, 1.92)]), .010, 1, True)
    mirrors(g, True)
    # one flat floor for the underside, so that the van's shadow has no hole
    g.face([g.add(p) for p in ((-.88, 2.1, .27), (.88, 2.1, .27), (.88, -2.2, .30), (-.88, -2.2, .30))], 'black', out=DOWN)
    return g

def far_police(surf):
    g = Geo()
    for y0, y1 in ((-.03, -.94), (-1.15, -2.21)): band(surf, g, 'glass', [((3, y, 1.33), (3, y, 1.98), SIDE) for y in (y0, y1)], .010, 1, True)
    band(surf, g, 'blue', [((3, y, lo), (3, y, 1.23), SIDE) for y, lo in ((1.32, .90), (1.05, .40), (-1.02, .40))], .008, 1, True)
    band(surf, g, 'neon', [((3, y, .67), (3, y, .80), SIDE) for y in (.95, -.95)], .014, 1, True)
    band(surf, g, 'blue', flat(-1, [(-.78, .575, 1.29), (.78, .575, 1.29)]), .008)
    band(surf, g, 'blue', [((x, 2.24, 0), (x, 2.02, 0), DOWN) for x in (-.62, .62)], .008)
    z = surf.hit((0, .62, 3), DOWN)[0].z
    for m in (1, -1): slab(g, [[(m * x, .47, z + .03), (m * x, .77, z + .03), (m * x, .73, z + .15), (m * x, .51, z + .15)] for x in (.0, .65)], 'beacon')
    return g

def wheel():
    """One right-hand wheel round the origin, its axle along x, its face towards +x: a tall tyre and a steel wheel with
    ten round holes' worth of dark slots, a grey hub."""
    g, seg, R, rim = Geo(), 18, TYRE_R, .235
    circle = lambda x, r, n=seg, a=0: [g.add((x, r * math.cos(2 * math.pi * (i + a) / n), r * math.sin(2 * math.pi * (i + a) / n))) for i in range(n)]
    rings = [circle(x, r) for r, x in ((rim + .004, -.09), (.34, -.105), (R, -.080), (R, .080), (.34, .105), (rim + .004, .09))]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            t = 2 * math.pi * (i + .5) / seg
            g.face((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]), 'tyre', away=(0, .30 * math.cos(t), .30 * math.sin(t)))
    lip, inner, disc, hub = circle(.090, rim + .004), circle(.082, rim - .018), circle(.045, rim - .030), circle(.070, .085)
    for i in range(seg):
        j, t = (i + 1) % seg, 2 * math.pi * (i + .5) / seg
        g.face((lip[i], lip[j], inner[j], inner[i]), 'rim', out=(1, 0, 0))
        g.face((inner[i], inner[j], disc[j], disc[i]), 'hub', out=(0, -math.cos(t), -math.sin(t)))
        g.face((disc[i], disc[j], hub[j], hub[i]), 'rim', out=(1, 0, 0))
    g.face(hub, 'hub', out=(1, 0, 0))
    for k in range(9):                                            # the slots in the disc
        b = 2 * math.pi * (k + .5) / 9; d = Vector((0, math.cos(b), math.sin(b))); n = Vector((0, -math.sin(b), math.cos(b)))
        x = lambda r: .048 + (rim - .030 - r) / (rim - .115) * .025
        g.face([g.add(d * r + n * o + Vector((x(r) + .002, 0, 0))) for r, o in ((.128, -.014), (.128, .014), (.182, .024), (.182, -.024))], 'black', out=(1, 0, 0))
    cap = Geo(); cylinder_x(cap, 'chrome', .06, .088, 0, 0, .045, 8); g.extend(cap)
    return g

# ------------------------------------------------------------------------------------------------------------- build
KEYS = [COWL, WS_TOP, DLO_FRONT, DLO_REAR, AXLE, -AXLE]
def build():
    borrow(); s = Shape()
    full = hb.cut(loft(s, .28, keys=KEYS, tips=(0, .02, .06, .13, .25)), 26); surf = Body(full)
    full.extend(body_details(s, surf))
    l1 = hb.cut(loft(s, 1.3, pick=[0, 2, 4, 7, 8, 9, 11], tips=(0, .06, .25), keys=[COWL, WS_TOP, DLO_REAR]), 8)
    l1.faces = [f for f in l1.faces if f[1] != 'black']; sl = Body(l1); l1.extend(far_details(s, sl))
    return {'': full, 'courier_': courier(surf), 'ambulance_': ambulance(surf), 'police_': police(surf), 'lod1_': l1, 'lod1police_': far_police(sl), 'wheel_': wheel()}

VIEWS = {'front34': ((5.2, 6.7, 2.2), (0, .1, 1.05), 50), 'side': ((11.5, 0, 1.3), (0, 0, 1.12), 50), 'left': ((-11.5, 0, 1.3), (0, 0, 1.12), 50),
         'front': ((0, 9.5, 1.4), (0, 0, 1.12), 50), 'rear': ((0, -9.5, 1.5), (0, 0, 1.12), 50), 'rear34': ((-5.0, -6.7, 2.4), (0, -.15, 1.05), 50),
         'top': ((0, 0, 14.5), (0, 0, 0), 50)}
DRESS = {'plain': 'e9e9ee', 'courier': 'ffac20', 'ambulance': 'f4f4f4', 'police': 'f2f4f8'}

def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(red=0xd5262b, blue=0x1a5fb4, neon=0xdcf01e, beacon=0x3d8bff, seam=0x8b939d)
    groups = build(); made = lib.objects_by_material(groups)
    lib.export(made, os.path.abspath(o['out']))
    print('B1820 STATS', json.dumps({**{k or 'body': tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if o['blend']: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(o['blend']))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    for ob in bpy.data.objects: ob.hide_render = True
    lib.TRACK, lib.AXLE, lib.TYRE_R, lib.VIEWS = TRACK, AXLE, TYRE_R, VIEWS
    if o.get('views'): lib.VIEWS = {k: v for k, v in VIEWS.items() if k in o['views'].split(',')}
    cam = lib.render_setup(o['size']); new = lib.collection('new'); lib.place_new(os.path.abspath(o['out']), new); lib.show_only(new)
    for dress, colour in DRESS.items():
        if o.get('only') and dress not in o['only'].split(','): continue
        bpy.data.materials['paint'].diffuse_color = lib.material_copy_colour(int(colour, 16))
        for ob in new.objects:
            n = ob.name.split('.')[0]
            if n.startswith('wheel_'): continue
            pack = n.split('_')[0] if '_' in n else ''
            ob.hide_render = pack not in ('lod1', 'lod1' + dress) if o.get('lod') else pack not in ('', dress)
        lib.render_views(cam, ('lod1-' if o.get('lod') else 'new-') + dress, folder)

if __name__ == '__main__': main()
