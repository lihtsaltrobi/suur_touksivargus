# B1822: what is ridden in the open, made in Blender from code: the electric kick scooter the game is named after (the rental
# one, and a courier's own slim one), the bicycle, the cargo bike, the motorbike and the quad bike. No maker's or rental company's name, badge or
# logo anywhere: the stem of the rental one says TÕUKS.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/cycles.py -- \
#       --out public/models/cycles.glb [--renders DIR] [--only Bolt] [--views side,front34]
#
# In the file, by the first part of the name (public/cycle-models.js puts them together), each in the frame of its vehicle:
#   (none) kick_ bike_ cargo_ moto_ quad_   what never moves on its own
#   …steer_ …stand_                     what turns with the handlebar; the stand, put away while one rides
#   lod1… of each                       a plainer one for afar, its wheels, handlebar and stand in it
#   wheel_ spoked_ small_               the wheels, .155, .34 and .25 m in radius round their own middle
#   mfront_ mrear_ atv_                 those of the motorbike, .33, and of the quad bike, .3
#   crank_                              the cranks with the pedals and the chainring, round their own middle
#
# The places of the hands, the feet, the saddle and the lamps are those the rider's pose is made for (hand-place-rules.js,
# cycle-rules.js, lamp-rules.js): do not move them here alone.
#
# Frame: Blender x to the right, +y forwards, z up, metres.
import bpy, math, sys, os, json
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from lorry import block, pair, rod, slab
from machines import hull, rings, LOOKS

LOOKS = dict(LOOKS, wood=0xe0b27a, grip=0x202838, sign=0xfff9e9, bolt=0xb4bcc4)   # bolt: bare metal (B1228), sport-model.js
# ------------------------------------------------------------------------------------------------------ small pieces
def oval(n): return [(math.cos(2 * math.pi * (i + .5) / n), math.sin(2 * math.pi * (i + .5) / n)) for i in range(n)]
SIDES = [(1, .84), (.70, 1), (-.70, 1), (-1, .84), (-1, -.84), (-.70, -1), (.70, -1), (1, -.84)]  # and one broad enough for a word
FLAT = [(1, .55), (.62, 1), (-.62, 1), (-1, .55), (-1, -.55), (-.62, -1), (.62, -1), (1, -.55)]   # a bar with flat sides
def sweep(g, mat, pts, radii, shape=6, caps=(None, None)):
    """A tube along pts. radii: one for all or one a point, each a number or (across, along the bend's plane)."""
    pts = [Vector(p) for p in pts]; n = len(pts); shape = oval(shape) if isinstance(shape, int) else shape
    if not isinstance(radii, list): radii = [radii] * n
    dirs = [((pts[min(i + 1, n - 1)] - pts[i]).normalized() + (pts[i] - pts[max(i - 1, 0)]).normalized()).normalized() for i in range(n)]
    side = Vector((1, 0, 0)) if all(abs(d.x) < .75 for d in dirs) else Vector((0, 1, 0)); rows = []
    for p, d, r in zip(pts, dirs, radii):
        u = (side - d * side.dot(d)).normalized(); v = d.cross(u); a, b = r if isinstance(r, tuple) else (r, r)
        rows.append([p + u * a * x + v * b * y for x, y in shape])
    hull(g, rows, mat, (caps[0] or mat, caps[1] or mat))
def fender(g, mat, y, z, r, w, a0, a1, n=6, lip=.018, thick=.008):
    """A mudguard: an arc of radius r round the axle at (y, z), w wide, from angle a0 to a1 (0 ahead, 90 on top), its edges turned down."""
    sect = [(-w / 2, -lip), (-w / 2, 0), (-w * .3, thick), (w * .3, thick), (w / 2, 0), (w / 2, -lip), (w * .3, 0), (-w * .3, 0)]; rows = []
    for i in range(n + 1):
        t = math.radians(a0 + (a1 - a0) * i / n); rows.append([(x, y + (r + d) * math.cos(t), z + (r + d) * math.sin(t)) for x, d in sect])
    idx = [[g.add(v) for v in row] for row in rows]
    for a, b in zip(idx, idx[1:]):
        for i in range(8):
            j = (i + 1) % 8; p, q = sect[i], sect[j]; m = (Vector(g.verts[a[i]]) + Vector(g.verts[b[j]])) / 2; radial = (m - Vector((m.x, y, z))).normalized()
            dx, dr = q[0] - p[0], q[1] - p[1]; g.face((a[i], a[j], b[j], b[i]), mat, out=Vector((-dr, 0, 0)) + radial * dx)       # clockwise: the outside is to the left
def pane(g, mat, pts, out): g.face([g.add(p) for p in pts], mat, out=out)
def disc(g, mat, x, y, z, r, seg, m): g.face([g.add((x, y + r * math.cos(2 * math.pi * i / seg), z + r * math.sin(2 * math.pi * i / seg))) for i in range(seg)], mat, out=(m, 0, 0))

# The word on the stem in strokes: polygons in a box one high, by letter with its width.
bar = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
def ring8(w, h, t, c):
    o = [(c, 0), (w - c, 0), (w, c), (w, h - c), (w - c, h), (c, h), (0, h - c), (0, c)]; k = c * .55; i = [(c + (t - k) * .3 + .02, t), (w - c - (t - k) * .3 - .02, t), (w - t, c + .04), (w - t, h - c - .04), (w - c - (t - k) * .3 - .02, h - t), (c + (t - k) * .3 + .02, h - t), (t, h - c - .04), (t, c + .04)]
    return [[o[k], o[(k + 1) % 8], i[(k + 1) % 8], i[k]] for k in range(8)]
WORD = [(.74, [bar(0, .74, .74, 1), bar(.23, 0, .51, .74)]),
        (.82, ring8(.82, 1, .27, .20) + [[(.12, 1.08), (.41, 1.14), (.41, 1.28), (.12, 1.22)], [(.41, 1.14), (.70, 1.11), (.70, 1.25), (.41, 1.28)]]),
        (.78, [bar(0, .18, .27, 1), bar(.51, .18, .78, 1), [(0, .18), (.16, 0), (.62, 0), (.78, .18), (.51, .27), (.27, .27)]]),
        (.80, [bar(0, 0, .27, 1), [(.27, .32), (.50, 1), (.80, 1), (.44, .32)], [(.32, .54), (.50, 0), (.80, 0), (.50, .62)]]),
        (.74, [bar(.06, .76, .72, 1), bar(0, .50, .27, .94), bar(.05, .38, .69, .62), bar(.47, .06, .74, .50), bar(.02, 0, .68, .24)])]
def word(g, mat, start, size, along, up, out, gap=.16):
    """TÕUKS from the point start along one way, its letters standing the other way."""
    s = 0; start, along, up = Vector(start), Vector(along), Vector(up)
    for w, strokes in WORD:
        for poly in strokes: g.face([g.add(start + along * (s + a) * size + up * b * size) for a, b in poly], mat, out=out)
        s += w + gap

# --------------------------------------------------------------------------------------------------- the kick scooters
# The steering axis: a point of it and its way up. The grips of the rental one are at (±.29, .45, 1.40).
def way(p, q): return (Vector(q) - Vector(p)).normalized()
SCOOT = dict(r=.155, front=.61, rear=-.61, low=(0, .612, .17), top=(0, .452, 1.375))
KICK = dict(r=.108, front=.47, rear=-.47, low=(0, .478, .13), top=(0, .372, 1.15))
on = lambda s, z: Vector(s['low']) + (Vector(s['top']) - Vector(s['low'])) * ((z - s['low'][2]) / (s['top'][2] - s['low'][2]))

def deck(g, rows, side, under, split):
    """The body one stands on, through rows (y, half width, foot, top); under the height split of each row it is dark."""
    hull(g, [[(-w + .022, y, a), (w - .022, y, a), (w, y, a + (b - a) * split), (w, y, b - .012), (w - .014, y, b), (-w + .014, y, b), (-w, y, b - .012), (-w, y, a + (b - a) * split)] for y, w, a, b in rows],
         lambda k, i: under if i in (0, 1, 7) else side, (under, under))

def scooter():
    s = SCOOT; g, t, st = Geo(), Geo(), Geo(); r, fy, ry = s['r'], s['front'], s['rear']
    # the deck: a broad flat box with the battery in it, rising at its front into the neck that holds the stem
    deck(g, [(-.435, .070, .150, .222), (-.40, .098, .108, .246), (-.33, .106, .098, .246), (.27, .106, .098, .246), (.345, .100, .108, .250), (.40, .080, .150, .285), (.455, .056, .215, .345), (.515, .044, .285, .405)], 'paint', 'black', .42)
    hull(g, [[(-w, y, .245), (w, y, .245), (w - .006, y, z), (-w + .006, y, z)] for y, w, z in ((-.40, .074, .249), (-.385, .088, .2535), (.30, .088, .2535), (.345, .064, .2545))], 'black')
    for y in (-.30, -.20, -.10, 0, .10, .20): pane(g, 'hub', [(-.070, y - .012, .2542), (.070, y - .012, .2542), (.070, y + .012, .2542), (-.070, y + .012, .2542)], (0, 0, 1))
    def flank(m):                                                    # a light stripe and a reflector on each side
        pane(g, 'white', [(m * .1072, -.30, .196), (m * .1072, .20, .196), (m * .1072, .215, .208), (m * .1072, -.30, .208)], (m, 0, 0))
        pane(g, 'amber', [(m * .1074, -.375, .190), (m * .1074, -.325, .190), (m * .1074, -.325, .214), (m * .1074, -.375, .214)], (m, 0, 0))
        # the arm to the rear axle, its nut
        hull(g, [[(m * .046, y, z - h), (m * .064, y, z - h), (m * .064, y, z + h), (m * .046, y, z + h)] for y, z, h in ((-.40, .178, .034), (-.50, .164, .028), (ry - .012, r, .024), (ry - .034, r, .012))], 'black')
        rod(g, 'bolt', (m * .062, ry, r), (m * .074, ry, r), .017, .013, 6)
        # two screws in the deck's flank, and its lower edge worn bare at the back, where it meets the kerb
        for y in (-.24, .245): rod(g, 'bolt', (m * .1058, y, .176), (m * .1095, y, .176), .0075, .006, 6)
        pane(g, 'bolt', [(m * .1076, -.352, .1665), (m * .1076, -.268, .1665), (m * .1076, -.283, .1745), (m * .1076, -.312, .1712), (m * .1076, -.340, .1782)], (m, 0, 0))
    pair(flank)
    # the rear mudguard, the tail lamp over it, the plate under it
    fender(g, 'black', ry, r, .172, .088, 42, 164, 7)
    hull(g, [[(-.030, -.405, .236), (.030, -.405, .236), (.030, -.405, .250), (-.030, -.405, .250)], [(-.036, -.475, .262), (.036, -.475, .262), (.036, -.475, .282), (-.036, -.475, .282)]], 'black')
    hull(g, [[(-.034, y, z0), (.034, y, z0), (.030, y, z1), (-.030, y, z1)] for y, z0, z1 in ((-.655, .318, .336), (-.712, .284, .330), (-.742, .276, .322))], 'black')
    pane(g, 'tail', [(-.029, -.7435, .280), (.029, -.7435, .280), (.026, -.7435, .318), (-.026, -.7435, .318)], (0, -1, 0))
    pane(g, 'tail', [(-.022, -.742, .3235), (.022, -.742, .3235), (.022, -.70, .3335), (-.022, -.70, .3335)], (0, 0, 1))
    # the head tube the stem turns in
    sweep(g, 'black', [on(s, .325), on(s, .345), on(s, .445), on(s, .460)], [.036, .045, .045, .038], 8)
    # --- what turns with the bar: the fork with its mudguard, the stem, the bar
    def leg(m):
        hull(t, [[(m * a, c - d, z), (m * b, c - d, z), (m * b, c + d, z), (m * a, c + d, z)] for z, c, d, a, b in ((.350, on(s, .35).y, .030, .030, .052), (.300, on(s, .30).y, .030, .050, .070), (r + .02, fy, .024, .050, .068), (r - .022, fy, .014, .050, .064))], 'black')
        rod(t, 'bolt', (m * .066, fy, r), (m * .078, fy, r), .017, .013, 6)
        rod(t, 'bolt', (m * .042, on(s, .495).y, .495), (m * .049, on(s, .495).y, .495), .011, .009, 6)   # the pin of the folding joint
        pane(t, 'amber', [(m * .0705, on(s, .27).y - .012, .235), (m * .0705, on(s, .27).y + .012, .235), (m * .0712, on(s, .29).y + .012, .285), (m * .0712, on(s, .29).y - .012, .285)], (m, 0, 0))
    pair(leg); block(t, 'black', 0, on(s, .342).y, .342, .104, .062, .022)
    fender(t, 'black', fy, r, .170, .086, 14, 128, 7)
    # the stem: flat-sided, broader at its foot, a folding joint with its lever low on it
    z0, z1 = .505, 1.335; wide = lambda z: .036 - .007 * (z - z0) / (z1 - z0)
    sweep(t, 'black', [on(s, .455), on(s, .475), on(s, .515), on(s, .530)], [(.036, .046), (.043, .055), (.043, .055), (.038, .050)], FLAT)
    sweep(t, 'paint', [on(s, .52), on(s, .60), on(s, 1.20), on(s, z1)], [(wide(.52), .054), (wide(.60), .056), (wide(1.2), .054), (wide(z1), .046)], SIDES)
    hull(t, [[(-.016, y, z), (.016, y, z), (.016, y - .012, z + .004), (-.016, y - .012, z + .004)] for y, z in ((on(s, .47).y - .052, .470), (on(s, .56).y - .056, .560), (on(s, .59).y - .062, .595))], 'seam')
    d = way(s['low'], s['top']); ahead = Vector((0, d.z, -d.y))
    for m in (1, -1):
        # down the side, the letters' tops to the reader's right
        p = on(s, 1.225) - ahead * m * .046 + Vector((m * (wide(1.225) + .0038), 0, 0)); word(t, 'sign', p, .092, (-d - Vector((m * -.0085, 0, 0))), ahead * m, (m, 0, 0))
    pane(t, 'white', [(x, on(s, z).y - .0572, z) for x, z in ((-.018, .74), (.018, .74), (.018, .80), (-.018, .80))], (0, -1, 0))   # the code one scans, and its squares
    for x, z in ((-.009, .784), (.009, .784), (-.009, .757), (.004, .752), (.012, .764)): pane(t, 'black', [(x + a * .005, on(s, z).y - .0580, z + b * .006) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], (0, -1, 0))
    # the head: a rounded pod with the lamp in its face, the screen on its sloping back
    pod = [(.392, .036, 1.352, 1.388), (.402, .046, 1.338, 1.402), (.470, .052, 1.330, 1.432), (.506, .048, 1.334, 1.426), (.520, .040, 1.344, 1.414)]
    hull(t, [[(-w + .010, y, a), (w - .010, y, a), (w, y, a + .012), (w, y, b - .014), (w - .012, y, b), (-w + .012, y, b), (-w, y, b - .014), (-w, y, a + .012)] for y, w, a, b in pod], 'black')
    pane(t, 'head', [(-.029, .5212, 1.358), (.029, .5212, 1.358), (.033, .5212, 1.370), (.033, .5212, 1.392), (.029, .5212, 1.402), (-.029, .5212, 1.402), (-.033, .5212, 1.392), (-.033, .5212, 1.370)], (0, 1, 0))
    up = lambda x, y, e=.002: (x, y, 1.402 + (y - .402) * .03 / .068 + e)
    pane(t, 'glass', [up(-.030, .408), up(.030, .408), up(.030, .462), up(-.030, .462)], (0, -1, 1))
    for x0, x1, y0, y1 in ((-.022, -.004, .436, .452), (.004, .022, .446, .451), (.004, .015, .437, .442)): pane(t, 'neon' if x0 < 0 else 'white', [up(x0, y0, .0035), up(x1, y0, .0035), up(x1, y1, .0035), up(x0, y1, .0035)], (0, -1, 1))
    # the bar, a little swept; the rubber grips with a flange at the thumb, lights in their ends, the brakes, the bell
    sweep(t, 'black', [(-.215, .450, 1.400), (-.12, .458, 1.392), (.12, .458, 1.392), (.215, .450, 1.400)], .016, 6)
    def grip(m):
        sweep(t, 'black', [(m * .200, .450, 1.400), (m * .206, .450, 1.400), (m * .222, .450, 1.400), (m * .232, .450, 1.400), (m * .352, .450, 1.400), (m * .362, .450, 1.400)], [.020, .029, .029, .021, .0215, .025], 8)
        rod(t, 'amber', (m * .361, .450, 1.400), (m * .372, .450, 1.400), .019, .013, 8)
        block(t, 'black', m * .176, .456, 1.396, .036, .044, .044)
        sweep(t, 'bolt', [(m * .172, .474, 1.394), (m * .200, .507, 1.390), (m * .285, .514, 1.386), (m * .335, .509, 1.386)], [(.010, .006), (.010, .006), (.010, .006), (.007, .005)], 4)
        sweep(t, 'black', [(m * .165, .478, 1.392), (m * .118, .528, 1.318), (m * .050, .518, 1.230), (m * .028, on(s, 1.14).y + .036, 1.140)], .0055, 3)
    pair(grip)
    rod(t, 'bolt', (-.136, .452, 1.402), (-.136, .452, 1.424), .020, .013, 8)                       # the bell
    hull(t, [[(x, .425, 1.402), (x, .440, 1.402), (x, .440, 1.414), (x, .425, 1.414)] for x in (.176, .212)], 'red')   # the thumb's throttle
    # --- the stand: two legs under the middle of the deck
    def prop(m): sweep(st, 'bolt', [(m * .050, .075, .112), (m * .078, .062, .060), (m * .108, .040, .008), (m * .132, .040, .004)], .0085, 5)
    pair(prop); block(st, 'black', 0, .075, .100, .14, .045, .022)
    return g, t, st

def slim():
    """A courier's own: a thin grey stem on a folding latch, a low deck, red where one looks at it."""
    s = KICK; g, t, st = Geo(), Geo(), Geo(); r, fy, ry = s['r'], s['front'], s['rear']
    deck(g, [(-.36, .050, .108, .146), (-.33, .078, .082, .150), (.25, .080, .078, .150), (.31, .062, .100, .160), (.375, .040, .150, .215), (.415, .034, .195, .255)], 'black', 'black', .5)
    pane(g, 'hub', [(-.062, -.31, .1515), (.062, -.31, .1515), (.062, .24, .1515), (-.062, .24, .1515)], (0, 0, 1))
    for y in (-.22, -.07, .08): pane(g, 'black', [(-.050, y - .02, .1525), (.050, y - .02, .1525), (.050, y + .02, .1525), (-.050, y + .02, .1525)], (0, 0, 1))
    def flank(m):
        pane(g, 'red', [(m * .0808, -.22, .118), (m * .0808, .20, .118), (m * .0808, .20, .126), (m * .0808, -.22, .126)], (m, 0, 0))
        hull(g, [[(m * .034, y, z - h), (m * .047, y, z - h), (m * .047, y, z + h), (m * .034, y, z + h)] for y, z, h in ((-.33, .126, .020), (ry, r, .018), (ry - .022, r, .008))], 'black')
        rod(g, 'red', (m * .046, ry, r), (m * .054, ry, r), .012, .010, 6)
    pair(flank); fender(g, 'black', ry, r, .121, .058, 40, 158, 6, .010, .006)
    hull(g, [[(-.022, y, z), (.022, y, z), (.022, y, z + .022), (-.022, y, z + .022)] for y, z in ((-.545, .196), (-.572, .186))], 'black'); pane(g, 'tail', [(-.019, -.573, .189), (.019, -.573, .189), (.019, -.573, .206), (-.019, -.573, .206)], (0, -1, 0))
    sweep(g, 'black', [on(s, .195), on(s, .275)], .030, 8)
    def leg(m):
        hull(t, [[(m * a, c - .017, z), (m * b, c - .017, z), (m * b, c + .017, z), (m * a, c + .017, z)] for z, c, a, b in ((.232, on(s, .232).y, .020, .036), (.195, on(s, .195).y, .034, .049), (r - .015, fy, .034, .046))], 'black'); rod(t, 'red', (m * .045, fy, r), (m * .053, fy, r), .012, .010, 6)
    pair(leg); block(t, 'black', 0, on(s, .226).y, .226, .070, .040, .016); fender(t, 'black', fy, r, .121, .058, 12, 120, 6, .010, .006)
    sweep(t, 'black', [on(s, .270), on(s, .345)], [.031, .027], 8); sweep(t, 'red', [on(s, .275) + Vector((0, -.030, 0)), on(s, .36) + Vector((0, -.036, 0))], .009, 4)
    sweep(t, 'hub', [on(s, .33), on(s, 1.13)], [.024, .021], 8)
    hull(t, [[(-.026, y, a), (.026, y, a), (.026, y, b), (-.026, y, b)] for y, a, b in ((.338, 1.140, 1.166), (.392, 1.128, 1.178), (.408, 1.136, 1.170))], 'black'); pane(t, 'glass', [(-.018, .345, 1.1705), (.018, .345, 1.1705), (.018, .385, 1.1795), (-.018, .385, 1.1795)], (0, -1, 3))
    block(t, 'black', 0, on(s, 1.075).y + .030, 1.075, .036, .034, .034); pane(t, 'head', [(x, on(s, 1.075).y + .0475, z) for x, z in ((-.015, 1.061), (.015, 1.061), (.015, 1.089), (-.015, 1.089))], (0, 1, 0))
    sweep(t, 'black', [(-.15, .372, 1.156), (.15, .372, 1.156)], .013, 6)
    def grip(m):
        sweep(t, 'black', [(m * .150, .372, 1.156), (m * .156, .372, 1.156), (m * .262, .372, 1.156), (m * .270, .372, 1.156)], [.022, .017, .0175, .021], 8)
        if m < 0: sweep(t, 'bolt', [(m * .125, .384, 1.154), (m * .155, .418, 1.150), (m * .240, .420, 1.148)], .006, 4)
    pair(grip); sweep(t, 'black', [(-.12, .392, 1.150), (-.05, .428, 1.03), (-.018, on(s, .90).y + .022, .90)], .005, 3)
    sweep(st, 'bolt', [(-.045, .06, .085), (-.085, .03, .040), (-.110, -.01, .004)], .007, 5)
    return g, t, st

def small_wheel():
    """A solid rubber wheel, .155 in radius: five holes in its face round the hub that holds the motor."""
    g = Geo(); W = .036; seg = 20; prof = [(-W, .104), (-W, .132), (-.026, .149), (0, .155), (.026, .149), (W, .132), (W, .104)]
    rings(g, prof, seg, ['tyre'] * 6)
    for m in (1, -1):
        idx = lambda x, r: [g.add((m * x, r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg))) for i in range(seg)]
        a, b, c = idx(W, .104), idx(.030, .092), idx(.030, .044)
        for i in range(seg):
            j = (i + 1) % seg; g.face((a[i], a[j], b[j], b[i]), 'seam', out=(m, 0, 0)); g.face((b[i], b[j], c[j], c[i]), 'well' if i % 4 in (1, 2) else 'paint', out=(m, 0, 0))
        d = idx(.042, .034)
        for i in range(seg): j = (i + 1) % seg; g.face((c[i], c[j], d[j], d[i]), 'hub', out=(m, 0, 0))
        g.face(d, 'hub', out=(m, 0, 0))
    return g

# ------------------------------------------------------------------------------------------------------- the bicycles
R, FRONT, REAR, BB = .34, .56, -.50, (0, 0, .30)
HEAD, BARTOP = Vector((0, .430, .710)), Vector((0, .317, 1.060))       # the steering axis
GRIP = (.255, .253, 1.098)
def spoked(r, n):
    """A bicycle wheel of radius r with n spokes: tyre, rim, thin spokes from both flanges of the hub, a brake disc."""
    g = Geo(); seg = 24; w = .021
    rings(g, [(-w * .6, r - .040), (-w, r - .022), (-w * .6, r - .004), (0, r), (w * .6, r - .004), (w, r - .022), (w * .6, r - .040)], seg, ['tyre'] * 2 + ['tyre'] * 4)
    rings(g, [(w * .62, r - .038), (.013, r - .062), (-.013, r - .062), (-w * .62, r - .038)], seg, ['chrome', 'chrome', 'chrome'])
    rings(g, [(-.040, .0001), (-.040, .022), (-.026, .022), (-.022, .013), (.022, .013), (.026, .022), (.040, .022), (.040, .0001)], 8, ['chrome'] * 7)
    for i in range(n):
        t = 2 * math.pi * i / n; m = 1 if i % 2 else -1; q = t + (.35 if i % 4 < 2 else -.35); a = (m * .024, .018 * math.cos(q), .018 * math.sin(q)); b = (0, (r - .060) * math.cos(t), (r - .060) * math.sin(t)); rod(g, 'chrome', a, b, .0036, seg=3)
    return g
def crank():
    """The cranks round their middle, the left pedal up, as the rider's feet have them (cycle-rules.js)."""
    g = Geo(); arm = .165
    rings(g, [(.040, .058), (.040, .086), (.048, .086), (.048, .058), (.040, .058)], 20, ['chrome'] * 4)
    for i in range(5):
        t = 2 * math.pi * i / 5; f = lambda q, s, x: g.add((x, q * math.cos(t) - s * math.sin(t), q * math.sin(t) + s * math.cos(t)))
        for x, m in ((.047, 1), (.041, -1)): g.face([f(.010, -.012, x), f(.064, -.007, x), f(.064, .007, x), f(.010, .012, x)], 'chrome', out=(m, 0, 0))
    rod(g, 'hub', (-.062, 0, 0), (.066, 0, 0), .014, seg=8)
    def side(m):
        hull(g, [[(m * x0, -h, z), (m * x1, -h, z), (m * x1, h, z), (m * x0, h, z)] for z, h, x0, x1 in ((.020 * m, .016, .054, .070), (-m * arm * .5, .012, .058, .072), (-m * arm, .013, .060, .073), (-m * (arm + .014), .008, .060, .072))], 'chrome')
        z = -m * arm; rod(g, 'hub', (m * .070, 0, z), (m * .168, 0, z), .007, seg=5)
        hull(g, [[(m * x, -h, z - .010), (m * x, h, z - .010), (m * x, h, z + .010), (m * x, -h, z + .010)] for x, h in ((.082, .036), (.090, .044), (.158, .044), (.166, .036))], 'black')
        for k in (1, -1): pane(g, 'amber', [(m * .100, k * .0445, z - .006), (m * .148, k * .0445, z - .006), (m * .148, k * .0445, z + .006), (m * .100, k * .0445, z + .006)], (0, k, 0))
    pair(side); return g

def saddle(g, dy=0):
    rows = [(-.118, .030, .996, 1.014), (-.108, .066, .984, 1.022), (-.060, .078, .980, 1.022), (-.005, .062, .982, 1.015), (.055, .030, .984, 1.010), (.120, .022, .982, 1.006), (.142, .012, .986, 1.000)]
    hull(g, [[(-w * .7, dy - .245 + y, a), (w * .7, dy - .245 + y, a), (w, dy - .245 + y, (a + b * 2) / 3), (w * .55, dy - .245 + y, b), (-w * .55, dy - .245 + y, b), (-w, dy - .245 + y, (a + b * 2) / 3)] for y, w, a, b in rows], 'black')
    pair(lambda m: sweep(g, 'chrome', [(m * .022, dy - .315, .985), (m * .022, dy - .20, .966), (m * .014, dy - .115, .985)], .0045, 4))
def rear_end(g, dy=0):
    """The back of a bicycle: seat tube, stays, chain in its case, mudguard, carrier, tail lamp. dy: moved forwards."""
    p = lambda x, y, z: (x, y + dy, z); seat = p(0, -.168, .765)
    sweep(g, 'paint', [p(0, 0, .30), p(0, -.186, .815)], .0195, 8); sweep(g, 'black', [p(0, -.180, .797), p(0, -.187, .818)], .024, 8)
    rod(g, 'chrome', p(0, -.185, .81), p(0, -.236, .972), .0135, seg=6); block(g, 'hub', 0, dy - .235, .970, .036, .055, .018); saddle(g, dy)
    rod(g, 'paint', p(-.038, 0, .30), p(.038, 0, .30), .026, seg=8)
    def stay(m):
        sweep(g, 'paint', [p(m * .024, -.015, .300), p(m * .050, -.16, .306), p(m * .058, REAR, R)], [.0125, .0125, .010], 6)
        sweep(g, 'paint', [p(m * .016, -.172, .775), p(m * .045, -.255, .665), p(m * .058, REAR, R)], [.0105, .010, .009], 6)
        rod(g, 'hub', p(m * .040, REAR, R), p(m * .070, REAR, R), .014, .011, 6)
        # the carrier: two rails and a strut down to the axle
        sweep(g, 'black', [p(m * .030, -.235, .752), p(m * .060, -.30, .758), p(m * .062, -.74, .758)], .007, 4); rod(g, 'black', p(m * .062, -.66, .755), p(m * .062, REAR, R + .02), .006, seg=4)
        rod(g, 'black', p(m * .040, -.67, R + .34), p(m * .060, REAR, R), .0035, seg=3)
    pair(stay)
    for y in (-.33, -.44, -.55, -.66, -.74): rod(g, 'black', p(-.062, y, .758), p(.062, y, .758), .0055, seg=4)
    sweep(g, 'black', [p(0, -.31, .768), p(0, -.72, .768)], (.026, .004), 4)
    fender(g, 'paint', REAR + dy, R, .358, .058, 38, 196, 10, .012, .006)
    block(g, 'black', 0, dy - .752, .722, .062, .022, .046); pane(g, 'tail', [p(x, -.7638, z) for x, z in ((-.027, .703), (.027, .703), (.027, .741), (-.027, .741))], (0, -1, 0))
    # the chain in its case on the right: round the chainring, narrowing to the hub
    far = lambda r, c, a: (c[0] + r * math.cos(a), c[1] + r * math.sin(a)); A, B = (dy, .30), (REAR + dy, R); up = [far(.100, A, math.radians(t)) for t in (-60, -20, 20, 60, 95)] + [far(.044, B, math.radians(t)) for t in (100, 180, 262)] + [far(.100, A, math.radians(262))]
    c = (Vector((0, A[0], A[1])) + Vector((0, B[0], B[1]))) / 2; ia, ib = [[g.add((x, y, z)) for y, z in up] for x in (.034, .0395)]
    for i in range(len(up)): j = (i + 1) % len(up); g.face((ia[i], ia[j], ib[j], ib[i]), 'black', away=(.037, c.y, c.z))
    g.face(ib, 'black', out=(1, 0, 0)); g.face(ia, 'black', out=(-1, 0, 0))
def handlebar(t, dy=0):
    """The stem and a bar swept back to the grips, with brakes, bell and cables."""
    p = lambda x, y, z: (x, y + dy, z)
    sweep(t, 'hub', [p(0, .331, 1.015), p(0, .317, 1.060), p(0, .322, 1.088)], [.0155, .0155, .013], 6); rod(t, 'hub', p(-.026, .322, 1.088), p(.026, .322, 1.088), .019, seg=6)
    curve = [(0, .322, 1.088), (.060, .322, 1.089), (.130, .312, 1.099), (.195, .283, 1.101)]
    sweep(t, 'chrome', [p(-x, y, z) for x, y, z in reversed(curve[1:])] + [p(*c) for c in curve], .0115, 6)
    def grip(m):
        a, b = Vector((m * .192, .2845, 1.101)), Vector((m * .318, .2215, 1.095)); at = lambda f: Vector(p(*(a + (b - a) * f)))
        sweep(t, 'black', [at(0), at(.06), at(.12), at(.94), at(1)], [.021, .021, .0165, .0175, .021], 8)
        sweep(t, 'black', [p(m * .165, .310, 1.092), p(m * .195, .322, 1.086), p(m * .262, .296, 1.080), p(m * .300, .272, 1.080)], [.007, .007, .006, .005], 4)
        sweep(t, 'black', [p(m * .150, .318, 1.088), p(m * .085, .385, 1.030), p(m * .020, .400, .925)], .004, 3)
    pair(grip); rod(t, 'chrome', p(-.105, .312, 1.106), p(-.105, .312, 1.128), .021, .012, 8)
def fork(t, axle, r, top, dy=0, x=.052, blade=.0125):
    """Two blades from the crown at top to the axle, the mudguard between them."""
    top = Vector(top)
    def leg(m):
        sweep(t, 'paint', [(m * .018, top.y, top.z), (m * x * .94, top.y + (axle - top.y) * .14, top.z - .045), (m * x, top.y + (axle - top.y) * .55, r + (top.z - r) * .42), (m * x, axle, r)], [blade, blade * 1.1, blade, blade * .75], 6)
        rod(t, 'hub', (m * .038, axle, r), (m * (x + .014), axle, r), .013, .011, 6)
    pair(leg); fender(t, 'paint', axle, r, r + .018, .056, 22, 168, 9, .012, .006)

def bicycle():
    g, t, st = Geo(), Geo(), Geo(); rear_end(g); ax = way(HEAD, BARTOP)
    sweep(g, 'paint', [HEAD - ax * .015, HEAD + ax * .165], .0245, 8)
    for e in (-.018, .160): sweep(g, 'hub', [HEAD + ax * e, HEAD + ax * (e + .014)], .0275, 8)
    sweep(g, 'paint', [BB, (0, .24, .535), tuple(HEAD + ax * .025)], [.025, .024, .026], 8)          # the down tube
    sweep(g, 'paint', [(0, -.160, .745), tuple(HEAD + ax * .130)], [.0165, .0195], 8)                  # the top tube, sloping
    fork(t, FRONT, R, HEAD - ax * .012); sweep(t, 'hub', [HEAD + ax * .170, HEAD + ax * .335], .0165, 6); handlebar(t)
    # the lamp on the crown of the fork, on a bracket
    sweep(t, 'hub', [HEAD + Vector((0, .010, .02)), (0, .468, .82), (0, .455, .872)], .007, 4)
    hull(t, [[(-w, y, .900 - h), (w, y, .900 - h), (w, y, .900 + h), (-w, y, .900 + h)] for y, w, h in ((.412, .016, .016), (.436, .030, .030), (.476, .033, .034))], 'black'); disc_y(t, 'head', .4772, .900, .029, 8)
    bottle(g, st); return g, t, st
def disc_y(g, mat, y, z, r, seg): g.face([g.add((r * math.cos(2 * math.pi * (i + .5) / seg), y, z + r * math.sin(2 * math.pi * (i + .5) / seg))) for i in range(seg)], mat, out=(0, 1, 0))
def bottle(g, st):
    a, b = Vector((0, .125, .475)), Vector((0, .222, .583)); n = Vector((0, -.745, .667)) * .058                    # a bottle on the down tube
    sweep(g, 'white', [a + n, a + n + (b - a) * .85, a + n + (b - a)], [.033, .033, .020], 8); sweep(g, 'black', [a + n + (b - a), a + n + (b - a) * 1.18], .015, 6)
    sweep(st, 'hub', [(-.050, -.40, .315), (-.085, -.42, .16), (-.128, -.44, .008), (-.150, -.45, .004)], .0085, 5)

BOX = dict(x=.30, y0=-.13 + .26, y1=.87, z0=.375, z1=.770)
def cargo():
    """A long bike with a box between the handlebar and a small front wheel; one more may sit in it."""
    g, t, st = Geo(), Geo(), Geo(); dy = -.42; rear_end(g, dy); H, T = HEAD + Vector((0, dy, 0)), BARTOP + Vector((0, dy, 0)); ax = way(H, T); front, fr = 1.02, .25
    sweep(g, 'paint', [H - ax * .20, H + ax * .165], .0245, 8)
    for e in (-.205, .160): sweep(g, 'hub', [H + ax * e, H + ax * (e + .014)], .0275, 8)
    sweep(g, 'paint', [(0, dy, .30), (0, -.06, .285), (0, .60, .300), (0, .82, .385), (0, .945, .625)], [.030, .032, .032, .029, .026], 8)   # the long low tube, up to the front fork
    sweep(g, 'paint', [tuple(H - ax * .185), (0, .10, .310)], [.022, .022], 8); sweep(g, 'paint', [(0, dy - .160, .745), tuple(H + ax * .125)], [.0165, .0195], 8)
    fork(g, front, fr, (0, .952, .625), x=.050); sweep(g, 'hub', [(0, .958, .610), (0, .938, .690)], .021, 8)
    sweep(g, 'hub', [(.032, -.04, .345), (.060, .10, .325), (.062, .80, .300), (.046, .985, .290)], .006, 4)           # the rod that steers it
    # the box: boards with dark edges, its front corners cut, a bench
    x, y0, y1, z0, z1 = BOX['x'], BOX['y0'], BOX['y1'], BOX['z0'], BOX['z1']; th = .020; nose = -.015
    foot = [(-x + .02, y0), (x - .02, y0), (x - .02, y1 - .05), (x - .09, y1 - nose), (-x + .09, y1 - nose), (-x + .02, y1 - .05)]; top = [(-x, y0 - .02), (x, y0 - .02), (x, y1 - .05), (x - .09, y1 + .02), (-x + .09, y1 + .02), (-x, y1 - .05)]
    c = Vector((0, (y0 + y1) / 2, .57)); inner = lambda pts: [(a * (1 - th / x), c.y + (b - c.y) * (1 - th / .37)) for a, b in pts]
    lvl = lambda pts, z: [g.add((a, b, z)) for a, b in pts]; mix = lambda f: [(a + (e - a) * f, b + (h - b) * f) for (a, b), (e, h) in zip(foot, top)]
    out = [lvl(mix(f), z0 + (z1 - z0) * f) for f in (0, .10, .90, 1)]; inn = [lvl(inner(mix(f)), z0 + .02 + (z1 - z0 - .02) * f) for f in (0, 1)]
    for k, (a, b) in enumerate(zip(out, out[1:])):
        for i in range(6): j = (i + 1) % 6; g.face((a[i], a[j], b[j], b[i]), 'wood' if k == 1 else 'black', away=c)
    for i in range(6):
        j = (i + 1) % 6; g.face((out[-1][i], out[-1][j], inn[1][j], inn[1][i]), 'black', out=(0, 0, 1)); m = (g.verts[inn[0][i]] + g.verts[inn[1][j]]) / 2; g.face((inn[0][i], inn[0][j], inn[1][j], inn[1][i]), 'wood', out=c - m)
    g.face(out[0], 'black', out=(0, 0, -1)); g.face(inn[0], 'bark2', out=(0, 0, 1))
    block(g, 'wood', 0, .245, .545, .54, .20, .024)
    pair(lambda m: pane(g, 'amber', [(m * (x - .0085), .20, .555), (m * (x - .0085), .28, .555), (m * (x - .0070), .28, .585), (m * (x - .0070), .20, .585)], (m, 0, 0)))
    hull(g, [[(-w, y, .620 - h), (w, y, .620 - h), (w, y, .620 + h), (-w, y, .620 + h)] for y, w, h in ((.850, .040, .030), (.905, .046, .034))], 'black'); pane(g, 'head', [(a, .9065, .620 + b) for a, b in ((-.038, -.026), (.038, -.026), (.038, .026), (-.038, .026))], (0, 1, 0))
    sweep(t, 'hub', [H + ax * .170, H + ax * .335], .0165, 6); handlebar(t, dy)
    pair(lambda m: sweep(st, 'hub', [(m * .10, .13, .330), (m * .19, .10, .150), (m * .215, .06, .010), (m * .250, .06, .006)], .012, 5)); rod(st, 'hub', (-.12, .13, .330), (.12, .13, .330), .012, seg=5)
    return g, t, st

# --------------------------------------------------------------------------------------------------------- for afar
def drum(g, y, r, w, face, seg=10, rim=.62):
    rings(g, [(-w, r * rim), (-w, r), (w, r), (w, r * rim)], seg, ['tyre'] * 3)
    if face: pair(lambda m: disc(g, face, m * w, 0, 0, r * rim, seg, m))
    n = seg * (4 if not face else 6)                                       # moved to its place: the points just added
    for v in g.verts[-n:]: v.y += y; v.z += r
def hoop(g, y, r, w=.020, seg=14):
    """A bicycle wheel from afar: a flat ring seen from both sides, its tread, and two crossed spokes."""
    at = lambda x, q, i: (x, y + q * math.cos(2 * math.pi * i / seg), r + q * math.sin(2 * math.pi * i / seg))
    for i in range(seg):
        g.face([g.add(v) for v in (at(-w, r, i), at(w, r, i), at(w, r, i + 1), at(-w, r, i + 1))], 'tyre', away=(0, y, r))
        for m in (1, -1): g.face([g.add(v) for v in (at(m * w * .5, r * .86, i), at(m * w, r, i), at(m * w, r, i + 1), at(m * w * .5, r * .86, i + 1))], 'tyre', out=(m, 0, 0))
    for a in (.4, .4 + math.pi / 3, .4 + 2 * math.pi / 3):
        c, s = math.cos(a), math.sin(a); q, h = r * .87, .006
        for m in (1, -1): g.face([g.add((m * .002, y + u * c - e * s, r + u * s + e * c)) for u, e in ((-q, -h), (q, -h), (q, h), (-q, h))], 'chrome', out=(m, 0, 0))
def far_scooter(s, paint, stem, deck_z, w, bar, grip_z, y):
    g = Geo(); r = s['r']; k = r / .155
    hull(g, [[(-a, b, c), (a, b, c), (a, b, d), (-a, b, d)] for b, a, c, d in ((s['rear'] + .13 * k, w * .6, deck_z * .55, deck_z * .9), (s['rear'] + .21 * k, w, deck_z * .4, deck_z), (s['front'] - .30 * k, w, deck_z * .4, deck_z), (s['front'] - .095 * k, w * .42, deck_z * 1.15, deck_z * 1.62))], lambda i, j: 'black' if j != 1 and j != 3 else paint)
    sweep(g, stem, [on(s, deck_z * 1.5), on(s, bar - .04)], [(.040 * k, .050 * k), (.030 * k, .038 * k)], [(1, 1), (-1, 1), (-1, -1), (1, -1)])
    for c in (s['front'], s['rear']): drum(g, c, r, .036 * k, paint if paint == 'paint' else 'hub')
    x = grip_z; sweep(g, 'black', [(-x, y, bar), (x, y, bar)], .022 * k ** .5, 4); block(g, 'black', 0, y + .010, bar - .012, .095 * k, .115 * k, .09 * k)
    block(g, 'black', 0, s['rear'] - .04, r * 2.12, .085 * k, .20 * k, .022); block(g, 'black', 0, s['front'] - .01, r * 2.12, .085 * k, .20 * k, .022)
    fy = y + .010 + .0575 * k + .001; pane(g, 'head', [(a * .030 * k, fy, bar - .012 + b * .024) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], (0, 1, 0))
    ty = s['rear'] - .04 - .10 * k - .001; pane(g, 'tail', [(a * .030 * k, ty, r * 2.12 + b * .020) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], (0, -1, 0))
    return g
def far_bike(dy=0, box=False):
    g = Geo(); sq = [(1, 0), (0, 1), (-1, 0), (0, -1)]; p = lambda x, y, z: (x, y + dy, z); tube = lambda mat, pts, r: sweep(g, mat, [p(*q) for q in pts], r * 1.15, sq)
    H, T = tuple(HEAD), tuple(BARTOP)
    tube('paint', [(0, 0, .30), (0, -.18, .80)], .021); tube('hub', [(0, -.18, .80), (0, -.235, .97)], .014); tube('paint', [(0, -.160, .745), (0, .39, .84)], .020); tube('hub', [(0, .387, .84), T, (0, .322, 1.088)], .017)
    tube('paint', [H, (0, .385, .85)], .026)
    pair(lambda m: (tube('paint', [(m * .03, 0, .30), (m * .055, REAR, R), (m * .02, -.172, .775)], .012), sweep(g, 'black', [p(m * .19, .285, 1.10), p(m * .32, .221, 1.095)], .019, sq)))
    sweep(g, 'chrome', [p(-.20, .283, 1.10), p(-.06, .322, 1.089), p(.06, .322, 1.089), p(.20, .283, 1.10)], .013, sq)
    hull(g, [[(-w, dy - .245 + y, 1.0 - h), (w, dy - .245 + y, 1.0 - h), (w, dy - .245 + y, 1.018), (-w, dy - .245 + y, 1.018)] for y, w, h in ((-.115, .062, .016), (.0, .062, .020), (.14, .018, .012))], 'black')
    block(g, 'black', 0, dy - .52, .757, .125, .44, .014); block(g, 'black', .045, dy - .22, .315, .012, .52, .10); hoop(g, REAR + dy, R)
    for a, b in ((60, 105), (105, 150)):                                    # the rear mudguard
        u, v = math.radians(a), math.radians(b); f = lambda x, t: p(x, REAR + .362 * math.cos(t), R + .362 * math.sin(t)); pane(g, 'paint', [f(-.028, u), f(.028, u), f(.028, v), f(-.028, v)], (0, math.cos((u + v) / 2), math.sin((u + v) / 2)))
    pane(g, 'tail', [p(x, -.7638, z) for x, z in ((-.027, .703), (.027, .703), (.027, .741), (-.027, .741))], (0, -1, 0))
    for m, z in ((1, -.165), (-1, .165)): block(g, 'black', m * .118, dy, .30 + z, .085, .085, .022); block(g, 'chrome', m * .064, dy, .30 + z / 2, .013, .024, .165)
    if not box:
        tube('paint', [(0, 0, .30), H], .026); pair(lambda m: tube('paint', [(m * .03, .432, .70), (m * .05, FRONT, R)], .013)); hoop(g, FRONT, R)
        for a, b in ((60, 105), (105, 150)): u, v = math.radians(a), math.radians(b); f = lambda x, t: p(x, FRONT + .362 * math.cos(t), R + .362 * math.sin(t)); pane(g, 'paint', [f(-.028, u), f(.028, u), f(.028, v), f(-.028, v)], (0, math.cos((u + v) / 2), math.sin((u + v) / 2)))
        block(g, 'black', 0, .446, .90, .062, .060, .066); pane(g, 'head', [(x, .4775, z) for x, z in ((-.027, .873), (.027, .873), (.027, .927), (-.027, .927))], (0, 1, 0)); return g
    tube('paint', [(0, 0, .30), (0, .40, .285), (0, 1.03, .30), (0, 1.365, .625)], .032); tube('paint', [H, (0, .52, .31)], .024); hoop(g, 1.02, .25); pair(lambda m: sweep(g, 'paint', [(m * .03, .952, .625), (m * .05, 1.02, .25)], .013, sq))
    x, y0, y1, z0, z1 = BOX['x'], BOX['y0'], BOX['y1'], BOX['z0'], BOX['z1']; a, b = [[(-x + e, y0 - .02, z), (x - e, y0 - .02, z), (x - e, y1 - .05, z), (x - e - .09, y1 + (.02 if not e else -.05), z), (-x + e + .09, y1 + (.02 if not e else -.05), z), (-x + e, y1 - .05, z)] for z, e in ((z0, .02), (z1, 0))]
    c = Vector((0, .5, .57)); lo, hi, fl = [[g.add(v) for v in q] for q in (a, b, [(u * .94, .5 + (v - .5) * .94, z0 + .03) for u, v, _ in a])]
    for i in range(6): j = (i + 1) % 6; g.face((lo[i], lo[j], hi[j], hi[i]), 'wood', away=c); m = (g.verts[fl[i]] + g.verts[hi[j]]) / 2; g.face((fl[i], fl[j], hi[j], hi[i]), 'wood', out=c - m)
    g.face(lo, 'black', out=(0, 0, -1)); g.face(fl, 'bark2', out=(0, 0, 1)); block(g, 'wood', 0, .245, .545, .54, .20, .024)
    pane(g, 'head', [(u, .915, .620 + v) for u, v in ((-.038, -.026), (.038, -.026), (.038, .026), (-.038, .026))], (0, 1, 0)); return g

# --------------------------------------------------------------------------------------------- the motorbike, the quad bike
def shell(g, mat, rows, caps=(None, None), low=.35, high=.72, crown=.5, belly=.7):
    """A smooth body through rows (y, half width, foot, top), widest between low and high of its height."""
    def at(y, w, a, b): r = [(w * belly, a), (w, a + (b - a) * low), (w * .95, a + (b - a) * high), (w * crown, b)]; return [(x, y, z) for x, z in r] + [(-x, y, z) for x, z in reversed(r)]
    hull(g, [at(*r) for r in rows], mat, caps)
def annulus(g, mat, x, a, b, seg, both=True):
    for m in (1, -1) if both else (1,):
        for i in range(seg): f = lambda r, k: g.add((x + m * .0025, r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg))); g.face([f(a, i), f(b, i), f(b, i + 1), f(a, i + 1)], mat, out=(m, 0, 0))
def coil(g, mat, p, q, r, n):
    """A spring over its damper: n turns drawn as beads."""
    p, q = Vector(p), Vector(q); rod(g, 'hub', p, q, r * .55, seg=5)
    for i in range(n): a, b = p + (q - p) * ((i + .15) / n), p + (q - p) * ((i + .70) / n); rod(g, mat, a, b, r, seg=6)
def arch(g, mat, x0, x1, y, z, r, a0, a1, n=7, lip=.035, thick=.014):
    """A broad mudguard over one wheel, its outer edge turned down, seen from above and below."""
    s = 1 if x1 > x0 else -1; sect = [(x0, 0), (x0, thick), (x1 - s * .05, thick), (x1, -.012), (x1, -lip), (x1 - s * .012, -lip), (x1 - s * .055, 0)]
    hull(g, [[(x, y + (r + d) * math.cos(t), z + (r + d) * math.sin(t)) for x, d in sect] for t in (math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1))], mat)
MR, MY = .33, .77                                                          # its wheels: the radius, how far from the middle
MOTO = dict(low=(0, .740, .33), top=(0, .491, 1.20))                        # the steering axis
def moto_wheel(w, sides):
    """A cast wheel with five double spokes; sides: where a brake disc sits, and -1: a chainwheel instead on the left."""
    g = Geo(); r = MR; seg = 26
    rings(g, [(-w * .80, .232), (-w, .252), (-w * .94, .288), (-w * .52, .322), (0, r), (w * .52, .322), (w * .94, .288), (w, .252), (w * .80, .232)], seg, ['tyre'] * 8)
    rings(g, [(w * .82, .234), (w * .72, .212), (w * .2, .200), (-w * .2, .200), (-w * .72, .212), (-w * .82, .234)], seg, ['chrome', 'hub', 'hub', 'hub', 'chrome'])
    for i in range(5):
        for e in (-.13, .13):
            t = 2 * math.pi * i / 5; c = lambda q, a: (q * math.cos(t + a), q * math.sin(t + a)); rows = []
            for q, a, h, b in ((.040, e * 1.8, .012, .026), (.206, e, .010, .018)): (y, z), u = c(q, a), (-math.sin(t + a), math.cos(t + a)); rows.append([(sx * b, y + u[0] * h * s, z + u[1] * h * s) for sx, s in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            hull(g, rows, 'hub')
    rod(g, 'hub', (-.075, 0, 0), (.075, 0, 0), .044, seg=10); rod(g, 'chrome', (-.082, 0, 0), (.082, 0, 0), .018, seg=6)
    for x in sides: annulus(g, 'chrome', x, .098, .150, 16); annulus(g, 'black', x, .044, .098, 10)
    if len(sides) == 1: annulus(g, 'seam', -sides[0], .070, .118, 16); annulus(g, 'black', -sides[0], .030, .070, 10)
    return g
def moto():
    """A naked roadster with a round lamp: a red tank, a flat seat, a black engine with bright covers, one silencer."""
    g, t, st = Geo(), Geo(), Geo(); s = MOTO; ax = way(s['low'], s['top'])
    # the frame: head, backbone, cradle, the rails under the seat
    rod(g, 'black', on(s, .86), on(s, 1.055), .040, seg=8)
    sweep(g, 'black', [on(s, .95), (0, .30, .80), (0, -.02, .70)], .034, 6)
    def side(m):
        sweep(g, 'black', [on(s, .90) + Vector((m * .025, 0, 0)), (m * .070, .36, .52), (m * .085, .29, .285), (m * .100, .02, .250), (m * .105, -.17, .300), (m * .100, -.20, .52), (m * .085, -.10, .70)], .0165, 5)
        sweep(g, 'black', [(m * .085, -.05, .705), (m * .092, -.36, .735), (m * .080, -.66, .775)], .014, 5); rod(g, 'black', (m * .100, -.19, .46), (m * .092, -.47, .745), .012, seg=5)
        # the swing arm and its spring, the pegs of the rider and of the one behind
        hull(g, [[(m * x0, y, z - h), (m * x1, y, z - h), (m * x1, y, z + h), (m * x0, y, z + h)] for y, z, h, x0, x1 in ((-.14, .375, .034, .070, .100), (-.40, .360, .030, .092, .118), (-.74, MR, .026, .104, .128), (-.835, MR, .018, .106, .126))], 'hub')
        rod(g, 'chrome', (m * .126, -MY, MR), (m * .142, -MY, MR), .020, .016, 6); coil(g, 'maize', (m * .142, -.62, .400), (m * .118, -.47, .735), .028, 5)
        rod(g, 'hub', (m * .100, .165, .228), (m * .165, .165, .226), .013, seg=5); rod(g, 'black', (m * .165, .165, .226), (m * .325, .165, .230), .018, seg=6)
        rod(g, 'hub', (m * .105, -.17, .300), (m * .150, -.285, .258), .012, seg=5); rod(g, 'black', (m * .150, -.285, .256), (m * .315, -.285, .256), .017, seg=6)
        # the panel under the seat, the blinker behind, the tank's knee pad
        shell_side = [(m * .060, -.02, .560), (m * .118, -.03, .575), (m * .128, -.05, .690), (m * .070, -.05, .705)]; tail_side = [(m * .060, -.33, .655), (m * .104, -.31, .660), (m * .108, -.32, .730), (m * .070, -.33, .735)]
        hull(g, [shell_side, tail_side], 'paint'); pane(g, 'white', [(m * .1285, -.075, .655), (m * .1275, -.085, .672), (m * .1105, -.285, .706), (m * .1100, -.285, .694)], (m, 0, 0))
        rod(g, 'black', (m * .060, -.770, .768), (m * .128, -.785, .768), .007, seg=4); block(g, 'amber', m * .150, -.785, .768, .050, .030, .030)
        # the engine's covers
        x = .128; rod(g, 'seam', (m * x, -.055, .400), (m * (x + .030), -.055, .400), .112, .096, 12); rod(g, 'chrome', (m * (x + .030), -.055, .400), (m * (x + .036), -.055, .400), .060, .052, 10)
    pair(side)
    # the engine: crankcase, two cylinders leaning ahead with their fins, the head
    hull(g, [[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, w, a, b in ((.250, .080, .330, .440), (.215, .115, .275, .500), (-.130, .128, .270, .520), (-.200, .100, .310, .490))], 'black')
    hull(g, [[(-.105, y - .085, z), (.105, y - .085, z), (.105, y + .085, z + .02), (-.105, y + .085, z + .02)] for y, z in ((.120, .490), (.175, .700))], 'black')
    for i in range(5): z = .515 + i * .030; y = .120 + (z - .490) * .26; block(g, 'seam', 0, y, z + .010, .236, .200, .010)
    block(g, 'seam', 0, .182, .695, .226, .190, .046); pair(lambda m: rod(g, 'black', (m * .108, .150, .640), (m * .108, -.03, .650), .030, seg=6))
    block(g, 'black', 0, .345, .600, .200, .030, .170); block(g, 'seam', 0, .3625, .600, .176, .006, .146)                       # the radiator
    # the exhaust: two pipes round the front of the engine into one silencer on the right
    for x in (-.052, .052): sweep(g, 'chrome', [(x, .270, .655), (x, .318, .470), (x, .290, .275), (x * .8 + .02, .200, .222), (.060, -.05, .212)], .0195, 6)
    sweep(g, 'chrome', [(.060, -.04, .212), (.100, -.22, .218), (.158, -.36, .285)], [.026, .024, .024], 6)
    sweep(g, 'hub', [(.158, -.345, .278), (.166, -.385, .298), (.182, -.76, .428), (.184, -.795, .440)], [.030, .049, .053, .040], 10, (None, 'well'))
    sweep(g, 'chrome', [(.166, -.383, .297), (.1675, -.405, .305)], .0525, 10); sweep(g, 'chrome', [(.181, -.735, .419), (.182, -.762, .429)], .0565, 10)
    # the tank, narrow at the knees; its cap; the seat with a step; the tail
    shell(g, 'paint', [(-.045, .062, .742, .826), (.02, .082, .738, .880), (.13, .108, .735, .936), (.25, .148, .745, .962), (.35, .152, .770, .955), (.43, .118, .810, .925), (.470, .064, .845, .895)], low=.30, high=.66)
    rod(g, 'chrome', (0, .19, .948), (0, .19, .964), .034, .030, 10)
    shell(g, 'black', [(.055, .070, .715, .800), (-.02, .105, .712, .806), (-.24, .138, .712, .800), (-.31, .140, .715, .822), (-.56, .122, .735, .842), (-.655, .085, .765, .838)], low=.30, high=.80, crown=.74)
    for y in (-.12, -.40, -.48): block(g, 'seam', 0, y, .8035 if y > -.3 else .8315, .180, .006, .004)
    shell(g, 'paint', [(-.545, .100, .735, .775), (-.66, .108, .745, .872), (-.76, .092, .765, .884), (-.835, .066, .795, .868)], low=.30, high=.66)
    block(g, 'black', 0, -.838, .831, .118, .020, .050); pane(g, 'tail', [(x, -.8495, z) for x, z in ((-.054, .811), (.054, .811), (.054, .851), (-.054, .851))], (0, -1, 0))
    # over the rear wheel: the guard, and the arm with the plate
    fender(g, 'black', -MY, MR, MR + .035, .165, 72, 112, 4); sweep(g, 'black', [(0, -.70, .765), (0, -.86, .715), (0, -.965, .590)], [(.045, .010), (.030, .009), (.030, .008)], 4)
    hull(g, [[(-.090, -.945 - e, .640), (.090, -.945 - e, .640), (.090, -1.000 - e, .535), (-.090, -1.000 - e, .535)] for e in (0, .008)], 'white')
    # the chain on the left, with its guard
    for z in (.442, .272) : rod(g, 'hub', (-.103, -.16, z - .02 * (z > .4)), (-.103, -MY, MR + (.112 if z > .4 else -.112)), .009, seg=4)
    hull(g, [[(-.128, y, z), (-.098, y, z), (-.098, y, z + .014), (-.128, y, z + .014)] for y, z in ((-.22, .452), (-.62, .478))], 'black')
    # --- what turns with the bar: the fork, its clamps, the mudguard, the lamp, the clock and the bar
    fy = lambda z: MY + (on(s, z).y - on(s, MR).y)                         # the legs run beside the axis, a little ahead
    def leg(m):
        x = m * .094; rod(t, 'chrome', (x, fy(.33), .33), (x, fy(.66), .66), .0215, seg=8); rod(t, 'maize', (x, fy(.64), .64), (x, fy(1.10), 1.10), .0295, seg=8); rod(t, 'black', (x, fy(.335) + .004, .300), (x, fy(.41), .410), .029, .026, 7)
        rod(t, 'chrome', (m * .110, MY, MR), (m * .126, MY, MR), .018, seg=6); block(t, 'black', m * .078, MY - .125, .405, .036, .060, .094)   # the caliper
        sweep(t, 'black', [(m * .094, fy(.50), .50), (m * .080, MY - .06, .705)], .008, 4)
        rod(t, 'black', (m * .10, fy(.94) + .02, .940), (m * .178, fy(.94) + .02, .940), .007, seg=4); block(t, 'amber', m * .200, fy(.94) + .02, .940, .050, .032, .032)
        sweep(t, 'black', [(m * .090, fy(1.01), 1.01), (m * .100, .690, 1.012)], .010, 4)
    pair(leg)
    for z in (.840, 1.080): block(t, 'black', 0, (on(s, z).y + fy(z)) / 2, z, .250, .092, .034)
    fender(t, 'paint', MY, MR, MR + .028, .130, 34, 138, 8, .022, .008)
    sweep(t, 'black', [(0, .655, 1.012), (0, .680, 1.012), (0, .745, 1.012), (0, .792, 1.012)], [.050, .082, .098, .102], 12); sweep(t, 'chrome', [(0, .788, 1.012), (0, .806, 1.012)], [.106, .101], 12); disc_y(t, 'head', .8065, 1.012, .092, 12)
    pane(t, 'seam', [(-.090, .8072, 1.009), (.090, .8072, 1.009), (.090, .8072, 1.015), (-.090, .8072, 1.015)], (0, 1, 0))
    c = Vector((0, .640, 1.165)); n = Vector((0, -.62, .78)).normalized(); rod(t, 'black', c - n * .050, c, .046, .056, 12); sweep(t, 'black', [c - n * .03, (0, .560, 1.085)], .014, 4); rod(t, 'chrome', c, c + n * .004, .058, .055, 12); rod(t, 'glass', c + n * .003, c + n * .006, .049, seg=12)
    sweep(t, 'white', [c + n * .0075 + Vector((-.006, 0, 0)), c + n * .0075 + Vector((.028, .012, .010))], .0028, 3)
    pair(lambda m: sweep(t, 'black', [(m * .040, fy(1.08) - .01, 1.090), (m * .040, .568, 1.235)], .015, 6))
    curve = [(0, .570, 1.240), (.090, .570, 1.240), (.200, .550, 1.322), (.310, .484, 1.340)]; sweep(t, 'black', [(-x, y, z) for x, y, z in reversed(curve[1:])] + curve, .0135, 6)
    def grip(m):
        sweep(t, 'black', [(m * x, .484 - (x - .310) * .27, 1.340) for x in (.318, .324, .338, .346, .458, .468)], [.024, .031, .031, .0215, .022, .026], 8); rod(t, 'chrome', (m * .467, .442, 1.340), (m * .482, .438, 1.340), .018, .015, 8)
        block(t, 'black', m * .290, .498, 1.340, .048, .046, .046); block(t, 'red' if m > 0 else 'amber', m * .290, .472, 1.350, .014, .010, .012)
        sweep(t, 'chrome', [(m * .286, .522, 1.338), (m * .312, .554, 1.334), (m * .400, .536, 1.330), (m * .462, .512, 1.330)], [(.009, .006), (.009, .006), (.008, .005), (.007, .007)], 5)
        sweep(t, 'black', [(m * .270, .520, 1.336), (m * .180, .620, 1.260), (m * .070, .620, 1.110), (m * .060, fy(.86) - .02, .860)], .006, 3)
        # a round mirror on its stalk
        sweep(t, 'black', [(m * .296, .500, 1.360), (m * .318, .520, 1.430), (m * .372, .530, 1.468)], .0065, 4); a = Vector((m * .405, .528, 1.478)); rod(t, 'black', a + Vector((0, .020, 0)), a, .040, .054, 10); rod(t, 'chrome', a, a + Vector((0, -.003, 0)), .048, seg=10)
    pair(grip); rod(t, 'black', (.225, .545, 1.325), (.225, .545, 1.374), .022, .025, 8)                       # the brake's reservoir
    sweep(st, 'hub', [(-.105, -.02, .262), (-.165, -.045, .140), (-.222, -.070, .012), (-.262, -.080, .004)], .0115, 5)
    return g, t, st

QX, QY, QR = .46, .64, .30                                                 # quad-rules.js axle
QUAD = dict(low=(0, .380, .72), top=(0, .190, 1.14))
def quad_wheel():
    """A soft low tyre with chevron knobs on a pressed rim, alike from both sides."""
    g = Geo(); W, seg = .125, 18; prof = [(-W * .72, .168), (-W, .195), (-W, .232), (-W * .72, .276), (0, .284), (W * .72, .276), (W, .232), (W, .195), (W * .72, .168)]; rings(g, prof, seg, ['tyre'] * 8)
    for m in (1, -1):
        rings(g, [(m * W * .74, .170), (m * W * .55, .140), (m * W * .42, .070), (m * W * .62, .050), (m * W * .62, .0001)][::m], seg, (['chrome', 'hub', 'hub', 'chrome'])[::m])
        for i in range(5): t = 2 * math.pi * i / 5; g.face([g.add((m * (W * .485 + .004), .104 * math.cos(t) + .020 * math.cos(a), .104 * math.sin(t) + .020 * math.sin(a))) for a in (math.pi * k / 3 for k in range(6))], 'well', out=(m, 0, 0))
        for i in range(8):
            t0 = 2 * math.pi * (i + (.5 if m < 0 else 0)) / 8; at = lambda x, t, r: (m * x, r * math.cos(t), r * math.sin(t)); w = .080
            slab(g, [[at(x, t - w, r0), at(x, t + w, r0), at(x, t + w * .7, r1), at(x, t - w * .7, r1)] for x, t, r0, r1 in ((-.006, t0 + .14, .276, .300), (.104, t0, .252, .284))], 'tyre')
    return g
def quad():
    """A farm quad: broad mudguards in its paint, two racks, a long seat, knobbly tyres."""
    g, t = Geo(), Geo(); s = QUAD
    # frame and engine, the boards for the feet between the wheels
    hull(g, [[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, w, a, b in ((.86, .090, .360, .600), (.70, .130, .290, .620), (.30, .130, .270, .640), (-.36, .135, .270, .640), (-.50, .115, .300, .640), (-.88, .100, .360, .640))], 'black')
    pair(lambda m: (hull(g, [[(m * .135, y, z), (m * x, y, z), (m * x, y, z + .022), (m * .135, y, z + .022)] for y, x, z in ((.335, .400, .315), (.215, .430, .262), (-.250, .430, .262), (-.340, .410, .300))], 'black'),
                    [block(g, 'hub', m * .300, y, .2875, .190, .022, .007) for y in (-.18, -.09, 0, .09, .18)], hull(g, [[(m * .428, y, .262), (m * .446, y, .262), (m * .446, y, .322), (m * .428, y, .322)] for y in (-.250, .215)], 'black')))
    pair(lambda m: (rod(g, 'seam', (m * .130, -.10, .420), (m * .162, -.10, .420), .100, .088, 12), rod(g, 'chrome', (m * .162, -.10, .420), (m * .167, -.10, .420), .048, seg=8), [block(g, 'seam', m * .136, .070, .480 + i * .032, .020, .150, .012) for i in range(4)]))
    # the arms and springs of each wheel
    def corner(m, y):
        for dy in (.085, -.085): rod(g, 'hub', (m * .110, y + dy, .360), (m * .375, y, .285), .015, seg=5)
        rod(g, 'hub', (m * .110, y, .470), (m * .370, y, .350), .012, seg=5); rod(g, 'hub', (m * .100, y, .300), (m * (QX - .07), y, QR), .017, seg=6); block(g, 'black', m * .368, y, .315, .040, .080, .120); coil(g, 'maize', (m * .300, y, .345), (m * .175, y, .640), .032, 3)
    for m in (1, -1): corner(m, QY); corner(m, -QY)
    # in its paint: the mudguards, the nose, the tank between the knees, the flanks under the seat
    def guards(m):
        arch(g, 'paint', m * .200, m * .580, QY, QR, .400, 32, 152, 6); arch(g, 'paint', m * .175, m * .580, -QY, QR, .400, 28, 148, 6)
        arch(g, 'black', m * .400, m * .588, QY, QR, .394, 152, 184, 2); arch(g, 'black', m * .400, m * .588, -QY, QR, .394, -2, 28, 2)
        # the lamps: under a brow in the nose, and in the ends of the mudguards behind
        hull(g, [[(m * a, y, z0), (m * b, y, z0 + .012), (m * b, y, z1 - .010), (m * a, y, z1)] for y, a, b, z0, z1 in ((.860, .070, .250, .640, .770), (.945, .078, .242, .652, .752))], 'black'); pane(g, 'head', [(m * .088, .9462, .664), (m * .228, .9462, .676), (m * .228, .9462, .728), (m * .088, .9462, .740)], (0, 1, 0))
        block(g, 'black', m * .200, -.948, .700, .150, .030, .074); pane(g, 'tail', [(m * x, -.9642, z) for x, z in ((.135, .673), (.265, .673), (.265, .727), (.135, .727))], (0, -1, 0))
    pair(guards)
    shell(g, 'paint', [(.330, .190, .690, .905), (.480, .215, .690, .885), (.700, .225, .690, .840), (.860, .215, .745, .800), (.950, .175, .752, .776)], low=.30, high=.66, crown=.62)
    hull(g, [[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, w, a, b in ((.800, .068, .560, .750), (.930, .062, .600, .735))], 'black')
    for z in (.630, .660, .690): block(g, 'seam', 0, .933, z, .110, .006, .010)
    shell(g, 'paint', [(.360, .165, .640, .900), (.200, .118, .640, .885), (.040, .105, .640, .848), (-.040, .110, .640, .812)], low=.35, high=.75)
    rod(g, 'black', (0, .140, .862), (0, .137, .892), .036, .032, 10)
    shell(g, 'paint', [(-.030, .120, .630, .780), (-.350, .155, .640, .770), (-.700, .190, .660, .780), (-.930, .175, .672, .752)], low=.40, high=.80, crown=.7)
    shell(g, 'black', [(.045, .080, .770, .846), (-.050, .118, .765, .862), (-.300, .150, .760, .852), (-.420, .158, .760, .866), (-.690, .150, .765, .884), (-.760, .118, .775, .868)], low=.30, high=.78, crown=.72)
    for y in (-.16, -.50, -.60): block(g, 'seam', 0, y, .8595 if y > -.3 else .8765, .200, .006, .004)
    # the bars in front, the racks, the silencer, the hitch
    def tubes(m):
        sweep(g, 'black', [(m * .110, .840, .400), (m * .150, .985, .440), (m * .165, 1.015, .560), (m * .150, .990, .640)], .015, 5)
        for y0, y1 in ((.440, .900), (-.580, -.960)): sweep(g, 'black', [(m * .300, y0, .900), (m * .340, (y0 * 3 + y1) / 4, .905), (m * .340, (y0 + 3 * y1) / 4, .905), (m * .300, y1, .900)], .0125, 5)
        for y in (.520, .800, -.660, -.880): rod(g, 'black', (m * .335, y, .900), (m * .300, y, .690), .010, seg=4)
        for x in (.095, .190):
            for y0, y1 in ((.440, .900), (-.780, -.960)): rod(g, 'black', (m * x, y0, .902), (m * x, y1, .902), .009, seg=4)
    pair(tubes)
    for y in (.440, .900, -.780, -.960): rod(g, 'black', (-.305, y, .900), (.305, y, .900), .0125, seg=5)
    for z, w in ((.440, .152), (.560, .168)): rod(g, 'black', (-w, 1.0 if z < .5 else 1.015, z), (w, 1.0 if z < .5 else 1.015, z), .015, seg=5)
    sweep(g, 'hub', [(.205, -.380, .545), (.225, -.430, .545), (.235, -.890, .560), (.235, -.925, .560)], [.030, .054, .054, .036], 10, (None, 'well')); sweep(g, 'chrome', [(.140, .10, .520), (.190, -.15, .540), (.208, -.40, .545)], .021, 6)
    block(g, 'black', 0, -.930, .400, .060, .120, .040); rod(g, 'chrome', (0, -.985, .418), (0, -.985, .470), .022, seg=8)
    # --- the bar with its column
    sweep(t, 'black', [on(s, .74), on(s, 1.09)], .021, 6); block(t, 'black', 0, on(s, 1.09).y, 1.095, .100, .060, .050)
    curve = [(0, .200, 1.110), (.080, .200, 1.110), (.180, .185, 1.140), (.275, .172, 1.140)]; sweep(t, 'black', [(-x, y, z) for x, y, z in reversed(curve[1:])] + curve, .0135, 6)
    shell(t, 'black', [(.150, .048, 1.100, 1.150), (.170, .064, 1.090, 1.180), (.255, .070, 1.080, 1.205), (.285, .052, 1.095, 1.185)]); pane(t, 'glass', [(x, y, z) for x, y, z in ((-.036, .1665, 1.110), (.036, .1665, 1.110), (.036, .1665, 1.160), (-.036, .1665, 1.160))], (0, -1, .2))
    def grip(m):
        sweep(t, 'black', [(m * x, .170, 1.140) for x in (.284, .290, .302, .310, .420, .430)], [.024, .030, .030, .0215, .022, .026], 8); block(t, 'black', m * .258, .172, 1.140, .046, .044, .044)
        sweep(t, 'chrome', [(m * .252, .196, 1.138), (m * .280, .234, 1.134), (m * .365, .240, 1.130), (m * .420, .232, 1.130)], [(.009, .006), (.009, .006), (.008, .005), (.007, .007)], 5)
        sweep(t, 'black', [(m * .245, .190, 1.136), (m * .140, .260, 1.060), (m * .050, .310, .930)], .006, 3)
    pair(grip); block(t, 'red', .240, .146, 1.150, .014, .010, .012); hull(t, [[(x, .130, 1.128), (x, .150, 1.128), (x, .150, 1.142), (x, .130, 1.142)] for x in (.255, .292)], 'red')
    return g, t, Geo()

def far_moto():
    g = Geo(); s = MOTO; sq = [(1, 0), (0, 1), (-1, 0), (0, -1)]
    drum(g, MY, MR, .058, 'seam', 10, .68); drum(g, -MY, MR, .080, 'seam', 10, .68)
    pair(lambda m: (sweep(g, 'maize', [(m * .094, MY, MR), (m * .094, .520, 1.10)], .030, sq), sweep(g, 'hub', [(m * .112, -.14, .375), (m * .116, -MY, MR)], .030, sq), sweep(g, 'black', [(m * .14, .165, .230), (m * .320, .165, .230)], .02, sq),
                    sweep(g, 'black', [(m * .10, .570, 1.245), (m * .200, .550, 1.322), (m * .310, .484, 1.340), (m * .475, .440, 1.340)], .022, sq), pane(g, 'chrome', [(m * .355, .526, 1.43), (m * .455, .526, 1.43), (m * .455, .526, 1.53), (m * .355, .526, 1.53)], (0, -1, 0)), pane(g, 'black', [(m * .355, .530, 1.43), (m * .455, .530, 1.43), (m * .455, .530, 1.53), (m * .355, .530, 1.53)], (0, 1, 0))))
    rod(g, 'black', on(s, .80), on(s, 1.12), .055, seg=4); sweep(g, 'black', [(-.10, .570, 1.245), (.10, .570, 1.245)], .016, sq); block(g, 'black', 0, .60, 1.15, .10, .08, .10)
    hull(g, [[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, w, a, b in ((.36, .085, .280, .690), (.10, .125, .240, .730), (-.20, .120, .260, .720))], 'black'); pair(lambda m: (disc(g, 'seam', m * .160, -.055, .400, .105, 8, m), block(g, 'paint', m * .110, -.17, .655, .030, .28, .11)))
    block(g, 'seam', 0, .16, .600, .236, .20, .14)
    shell(g, 'paint', [(-.045, .070, .742, .830), (.13, .108, .735, .936), (.32, .154, .750, .960), (.470, .064, .845, .895)]); shell(g, 'black', [(.05, .075, .715, .802), (-.30, .140, .714, .812), (-.655, .090, .765, .838)], crown=.74)
    shell(g, 'paint', [(-.545, .100, .735, .800), (-.70, .104, .750, .880), (-.835, .066, .795, .868)]); pane(g, 'tail', [(x, -.8495, z) for x, z in ((-.054, .811), (.054, .811), (.054, .851), (-.054, .851))], (0, -1, 0))
    sweep(g, 'hub', [(.158, -.345, .278), (.180, -.60, .370), (.184, -.795, .440)], [.036, .053, .045], 5); sweep(g, 'chrome', [(.03, .30, .28), (.06, -.05, .212), (.158, -.36, .285)], .03, sq)
    sweep(g, 'black', [(0, .66, 1.012), (0, .80, 1.012)], [.08, .105], 8); disc_y(g, 'head', .8065, 1.012, .094, 8)
    hull(g, [[(-.09, y, z), (.09, y, z), (.09, y - .01, z), (-.09, y - .01, z)] for y, z in ((-.945, .640), (-1.0, .535))], 'white'); sweep(g, 'black', [(0, -.72, .76), (0, -.95, .63)], .02, sq)
    for a, b in ((36, 85), (85, 134)): u, v = math.radians(a), math.radians(b); f = lambda x, q: (x, MY + .360 * math.cos(q), MR + .360 * math.sin(q)); pane(g, 'paint', [f(-.065, u), f(.065, u), f(.065, v), f(-.065, v)], (0, math.cos((u + v) / 2), math.sin((u + v) / 2)))
    return g
def far_quad():
    g = Geo(); sq = [(1, 0), (0, 1), (-1, 0), (0, -1)]
    for m in (1, -1):
        for y in (QY, -QY):
            n = len(g.verts); drum(g, y, QR, .125, 'seam', 8, .54)
            for v in g.verts[n:]: v.x += m * QX
            u = [math.radians(a) for a in (24, 66, 114, 158)]
            hull(g, [[(m * .18, y + .405 * math.cos(a), QR + .405 * math.sin(a)), (m * .58, y + .405 * math.cos(a), QR + .405 * math.sin(a)), (m * .58, y + .375 * math.cos(a), QR + .375 * math.sin(a)), (m * .18, y + .375 * math.cos(a), QR + .375 * math.sin(a))] for a in u], 'paint')
        block(g, 'black', m * .29, 0, .275, .31, .56, .03); pane(g, 'head', [(m * .088, .9462, .664), (m * .228, .9462, .676), (m * .228, .9462, .728), (m * .088, .9462, .740)], (0, 1, 0)); pane(g, 'tail', [(m * x, -.9642, z) for x, z in ((.135, .673), (.265, .673), (.265, .727), (.135, .727))], (0, -1, 0))
        pane(g, 'black', [(m * .070, .944, .645), (m * .245, .944, .645), (m * .245, .944, .757), (m * .070, .944, .757)], (0, 1, 0)); block(g, 'black', m * .200, -.945, .70, .15, .034, .074); sweep(g, 'black', [(m * .14, .19, 1.14), (m * .430, .17, 1.14)], .024, sq)
        for y0, y1 in ((.440, .900), (-.580, -.960)): sweep(g, 'black', [(m * .325, y0, .90), (m * .325, y1, .90)], .016, 3)
    for y in (.44, .90, -.78, -.96): sweep(g, 'black', [(-.325, y, .90), (.325, y, .90)], .016, 3)
    hull(g, [[(-w, y, a), (w, y, a), (w, y, b), (-w, y, b)] for y, w, a, b in ((.86, .09, .36, .62), (.30, .135, .27, .65), (-.36, .135, .27, .65), (-.88, .10, .36, .65))], 'black'); block(g, 'black', 0, 1.0, .50, .33, .030, .15)
    shell(g, 'paint', [(.360, .190, .690, .905), (.700, .225, .690, .840), (.950, .175, .752, .776)], crown=.62); shell(g, 'paint', [(.360, .165, .640, .900), (-.040, .110, .640, .812), (-.930, .175, .672, .752)]); shell(g, 'black', [(.045, .080, .770, .846), (-.300, .150, .760, .852), (-.760, .130, .775, .880)], crown=.72)
    sweep(g, 'black', [(0, .38, .74), (0, .20, 1.12)], .03, sq); sweep(g, 'black', [(-.14, .19, 1.14), (.14, .19, 1.14)], .024, sq); block(g, 'black', 0, .215, 1.145, .13, .13, .11); sweep(g, 'hub', [(.225, -.40, .545), (.235, -.925, .560)], .05, 5)
    return g

def build():
    out = {}
    for name, made in (('', scooter()), ('kick_', slim()), ('bike_', bicycle()), ('cargo_', cargo()), ('moto_', moto()), ('quad_', quad())):
        for part, g in zip(('', 'steer_', 'stand_'), made): out[name.replace('_', '') + part if part and name else part or name] = g
    out['wheel_'] = small_wheel(); out['spoked_'] = spoked(R, 14); out['small_'] = spoked(.25, 12); out['crank_'] = crank()
    out['mfront_'] = moto_wheel(.058, (.070, -.070)); out['mrear_'] = moto_wheel(.082, (.095,)); out['atv_'] = quad_wheel()
    out['lod1_'] = far_scooter(SCOOT, 'paint', 'paint', .246, .106, 1.40, .365, .450); out['lod1kick_'] = far_scooter(KICK, 'black', 'hub', .150, .080, 1.156, .27, .372)
    out['lod1bike_'] = far_bike(); out['lod1cargo_'] = far_bike(-.42, True); out['lod1moto_'] = far_moto(); out['lod1quad_'] = far_quad()
    return out

# (pack, paint, wheels: (pack, y, z, scale), the cranks' y)
MADE = {'Bolt': ('', '0ae08b', [('wheel', .61, .155, 1), ('wheel', -.61, .155, 1)], None), 'Kick': ('kick', '30343c', [('wheel', .47, .108, .108 / .155), ('wheel', -.47, .108, .108 / .155)], None),
        'Bike': ('bike', 'd8352a', [('spoked', .56, .34, 1), ('spoked', -.50, .34, 1)], 0), 'Cargo': ('cargo', '2f6f8f', [('small', 1.02, .25, 1), ('spoked', -.92, .34, 1)], -.42),
        'Moto': ('moto', 'f44422', [('mfront', .77, .33, 1), ('mrear', -.77, .33, 1)], None), 'Quad': ('quad', 'c23b2a', [('atv', y, .30, 1, x) for y in (.64, -.64) for x in (.46, -.46)], None),
        'far-Moto': ('lod1moto', 'f44422', [], None), 'far-Quad': ('lod1quad', 'c23b2a', [], None),
        'far-Bolt': ('lod1', '0ae08b', [], None), 'far-Bike': ('lod1bike', 'd8352a', [], None), 'far-Cargo': ('lod1cargo', '2f6f8f', [], None)}
VIEWS = {'front34': ((2.3, 3.1, 1.7), (0, 0, .62), 50), 'side': ((4.6, 0, .85), (0, 0, .66), 55), 'front': ((0, 4.6, 1.0), (0, 0, .72), 60), 'rear34': ((-2.0, -2.9, 1.9), (0, -.05, .62), 50), 'bar': ((.75, -.45, 1.95), (0, .42, 1.30), 50), 'foot': ((1.2, 1.35, .75), (0, .42, .28), 50), 'tail': ((-1.1, -1.7, .85), (0, -.45, .26), 50)}
def main():
    o = lib.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    lib.PALETTE.update(LOOKS); groups = build(); made = lib.objects_by_material(groups); lib.export(made, os.path.abspath(o['out']))
    print('B1822 STATS', json.dumps({**{k or 'scooter': tri_count(g) for k, g in groups.items()}, 'bytes': os.path.getsize(o['out'])}))
    if not o['renders']: return
    folder = os.path.abspath(o['renders']); os.makedirs(folder, exist_ok=True)
    lib.VIEWS = {k: v for k, v in VIEWS.items() if not o.get('views') or k in o['views'].split(',')}; cam = lib.render_setup(o['size'])
    for name, (pack, paint, wheels, crank_y) in MADE.items():
        if o.get('only') and name not in o['only'].split(','): continue
        for ob in bpy.data.objects: ob.hide_render = ob.name not in ('ground', 'cam')
        bpy.data.materials['paint'].diffuse_color = lib.material_copy_colour(int(paint, 16)); col = []
        def put(ob, loc, k=1):
            q = ob.copy(); q.data = ob.data.copy(); q.location = loc; q.scale = (k, k, k); q.hide_render = False; bpy.context.scene.collection.objects.link(q); col.append(q)
        for ob in made:
            p = ob.name.rsplit('_', 1)[0] if '_' in ob.name else ''
            if p in (pack, pack + 'steer', pack + 'stand'): put(ob, (0, 0, 0))
            for w, y, z, k, *x in wheels:
                if p == w: put(ob, (*(x or [0]), y, z), k)
            if p == 'crank' and crank_y is not None: put(ob, (0, crank_y, .30))
        lib.render_views(cam, 'new-' + name, folder)
        for q in col: bpy.data.objects.remove(q, do_unlink=True)

if __name__ == '__main__': main()
