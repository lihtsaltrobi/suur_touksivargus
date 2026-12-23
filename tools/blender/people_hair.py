# B1823: the hair of people.py, eight cuts (the order of `cuts` in public/appearance.js).
import math
from mathutils import Vector
from people_kit import *

# A lock: stations of four points: the upper edge, the crease at its front, under the crease, inside the hair. Ends in a tip.
def lock(g, stations, tip=None, mats=('hair', 'hairs', 'hairs', 'hair'), base=None):
    rows = [list(s) for s in stations]
    if base: rows.insert(0, [base])
    if tip: rows.append([tip])
    sweep(g, rows, mats, (None if base else mats[1], None if tip else mats[1]))
def undercut(g):
    """The short sides and the nape, dark: from the front of the sideburn to the middle of the back."""
    cols = [[(.108, 1.822, .098), (.136, 1.757, .072), (.138, 1.724, .050), (.133, 1.650, .044)],
            [(.126, 1.835, .010), (.148, 1.757, .010), (.144, 1.712, .000), (.132, 1.654, .018)],
            [(.126, 1.840, -.080), (.150, 1.755, -.074), (.152, 1.690, -.082), (.116, 1.598, -.038)],
            [(.090, 1.840, -.140), (.108, 1.750, -.140), (.104, 1.672, -.150), (.066, 1.531, -.082)],
            [(0, 1.840, -.160), (0, 1.745, -.186), (0, 1.664, -.176), (0, 1.531, -.093)]]
    rows = [both([c[k] for c in cols]) for k in range(4)]
    c = (0, 1.72, -.02); n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for i in range(n - 1): facet(g, (a[i], a[i + 1], b[i + 1], b[i]), 'hairu', c)
    # The edges down to the skin: in front of the sideburn, below it, and across the nape.
    for m in (1, -1):
        f = [(m * x, y, z) for x, y, z in cols[0]]; q = [(m * (x - .012), y, z - .002) for x, y, z in cols[0]]
        for i in range(3): poly(g, 'hairu', (f[i], f[i + 1], q[i + 1], q[i]), out=(0, 0, 1))
    r = rows[-1]; inner = [(x * .86, y + .010, z * .86 + .004) for x, y, z in r]
    for i in range(n - 1): poly(g, 'hairu', (r[i], r[i + 1], inner[i + 1], inner[i]), out=(0, -1, 0))
def cap(g):
    """The hair under the locks, seen only between them."""
    a = both([(0, 1.808, .178), (.046, 1.812, .165), (.094, 1.814, .118), (.118, 1.814, .060), (.124, 1.825, -.020), (.090, 1.825, -.135), (0, 1.825, -.165)])
    b = [(x * .84, 1.862, z * .84) for x, y, z in a]; t = [(x * .50, 1.892, z * .50) for x, y, z in a]; sweep(g, [a, b, t], 'hairs', (None, 'hairs'))
def crown(g):
    """The high quiff: from the crown forwards over his right brow. A ridge, a bright roof down to a rim, a dark side below it."""
    ridge = [(-.190, 1.9580, .198), (-.139, 1.9490, .135), (-.030, 1.9900, .022), (.070, 1.9560, -.030), (.058, 1.9480, -.098)]
    left = [(-.190, 1.9580, .198), (-.138, 1.9280, .198), (-.022, 1.9330, .152), (.050, 1.9240, .092), (.104, 1.9080, .010), (.106, 1.9180, -.070), (.058, 1.9480, -.098)]
    right = [(-.190, 1.9580, .198), (-.196, 1.9240, .140), (-.166, 1.9220, .040), (-.118, 1.9280, -.060), (-.030, 1.9260, -.128), (.058, 1.9480, -.098)]
    c = Vector((-.03, 1.90, .02))
    tri = lambda *p: poly(g, 'hair', p, away=c)
    R, L, K = ridge, left, right
    tri(R[0], R[1], L[1]); tri(R[1], L[1], L[2]); tri(R[1], R[2], L[2]); tri(R[2], L[2], L[3]); tri(R[2], L[3], L[4]); tri(R[2], R[3], L[4]); tri(R[3], L[4], L[5]); tri(R[3], R[4], L[5])
    tri(R[0], R[1], K[1]); tri(R[1], K[1], K[2]); tri(R[1], R[2], K[2]); tri(R[2], K[2], K[3]); tri(R[2], K[3], K[4]); tri(R[2], R[3], K[4]); tri(R[3], R[4], K[4])
    # The side: from the rim down into the hair; at the tip it juts out like a chin.
    foot = {0: (-.205, 1.9080, .230), 1: (-.150, 1.8750, .205), 2: (-.022, 1.8850, .135), 3: (.060, 1.8750, .080), 4: (.098, 1.8650, .008), 5: (.094, 1.8650, -.075), 6: (.052, 1.8800, -.110)}
    loop = [(L[i], foot[i]) for i in range(7)] + [(K[4], (-.028, 1.8800, -.120)), (K[3], (-.108, 1.8750, -.058)), (K[2], (-.148, 1.8700, .040)), (K[1], (-.182, 1.8800, .140)), (L[0], foot[0])]
    for (a, a1), (b, b1) in zip(loop, loop[1:]): facet(g, (a, b, b1, a1), 'hairs', (-.03, 1.90, .02))
    ch = [foot[0], foot[1], (-.182, 1.8800, .140)]; low = (-.192, 1.8780, .218)
    for a, b in ((ch[0], ch[1]), (ch[2], ch[0])): poly(g, 'hairs', (a, b, low), away=(-.15, 1.90, .16))
    poly(g, 'hairs', (ch[1], ch[2], low), out=(0, -1, 0))
def short():
    g, high = Geo(), Geo(); undercut(g); cap(g); crown(high)
    # The long sweep from the parting over the brow to his right: a bright roof over a dark face.
    lock(high, [[(.070, 1.8640, .124), (.060, 1.8480, .166), (.058, 1.8260, .156), (.040, 1.835, .09)],
                [(.028, 1.8920, .150), (.012, 1.8570, .202), (.016, 1.8220, .176), (.010, 1.850, .08)],
                [(-.032, 1.9130, .166), (-.040, 1.8520, .216), (-.036, 1.8080, .180), (-.030, 1.850, .08)],
                [(-.096, 1.9030, .182), (-.115, 1.8180, .238), (-.110, 1.7860, .185), (-.080, 1.840, .09)],
                [(-.162, 1.8810, .192), (-.164, 1.8060, .238), (-.159, 1.7900, .188), (-.130, 1.840, .13)],
                [(-.220, 1.8690, .212), (-.214, 1.8330, .238), (-.207, 1.8180, .204), (-.195, 1.840, .18)]], tip=(-.2660, 1.8620, .240), base=(.092, 1.8330, .118))
    # The lower sweep, its tip under the other's with a notch between.
    lock(g, [[(-.040, 1.8180, .186), (-.040, 1.8000, .198), (-.044, 1.7860, .182), (-.040, 1.810, .15)],
             [(-.130, 1.8080, .208), (-.128, 1.7820, .216), (-.126, 1.7600, .182), (-.110, 1.790, .13)],
             [(-.210, 1.8120, .212), (-.206, 1.7800, .220), (-.190, 1.7430, .172), (-.162, 1.780, .15)]], tip=(-.2740, 1.7550, .232), mats=('hair', 'hairm', 'hairs', 'hairs'))
    # The point that almost touches the brow.
    lock(g, [[(.004, 1.8300, .182), (.022, 1.8260, .200), (.050, 1.8130, .172), (.020, 1.830, .15)],
             [(-.046, 1.8030, .194), (-.026, 1.7960, .212), (.006, 1.7830, .193), (-.02, 1.800, .17)]], tip=(-.0680, 1.7230, .212), mats=('hairm', 'hairm', 'hairs', 'hairs'))
    # The tucked end above his right ear.
    lock(g, [[(-.120, 1.8100, .150), (-.150, 1.7900, .175), (-.132, 1.7600, .130), (-.100, 1.790, .10)],
             [(-.185, 1.7900, .100), (-.232, 1.7360, .125), (-.150, 1.7220, .075), (-.130, 1.770, .06)]], tip=(-.2140, 1.6780, .072), mats=('hairm', 'hairs', 'hairs', 'hairs'))
    # Behind the parting: the low lock over the ear, and the broad one above it that runs to the back.
    lock(g, [[(.120, 1.8640, .032), (.146, 1.8000, .050), (.124, 1.7860, .045), (.090, 1.840, .02)],
             [(.160, 1.8320, -.035), (.186, 1.7800, -.022), (.146, 1.7560, -.022), (.110, 1.820, -.05)]], tip=(.2080, 1.7580, -.098), base=(.088, 1.8160, .098))
    lock(high, [[(.106, 1.8820, .058), (.124, 1.8560, .050), (.114, 1.8420, .040), (.060, 1.860, .02)],
                [(.128, 1.9040, -.050), (.192, 1.8360, -.045), (.150, 1.8140, -.040), (.060, 1.870, -.06)],
                [(.104, 1.8960, -.128), (.166, 1.8120, -.135), (.132, 1.7880, -.110), (.040, 1.860, -.11)],
                [(.070, 1.8620, -.172), (.110, 1.7980, -.186), (.092, 1.7760, -.160), (.030, 1.830, -.14)]], tip=(.030, 1.7820, -.206), base=(.092, 1.8380, .108), mats=('hair', 'hairs', 'hairs', 'hair'))
    # The two diagonals across the back.
    lock(high, [[(.074, 1.9060, -.112), (.074, 1.8460, -.166), (.066, 1.8200, -.160), (0, 1.860, -.10)],
                [(.022, 1.9100, -.126), (.016, 1.8260, -.194), (.016, 1.8000, -.172), (0, 1.860, -.10)],
                [(-.040, 1.9080, -.128), (-.034, 1.8180, -.202), (-.030, 1.7920, -.175), (-.020, 1.860, -.10)],
                [(-.118, 1.8800, -.100), (-.128, 1.7900, -.165), (-.112, 1.7680, -.140), (-.060, 1.850, -.08)]], tip=(-.1820, 1.7340, -.100))
    lock(g, [[(.140, 1.8060, -.110), (.170, 1.7460, -.112), (.130, 1.7260, -.105), (.080, 1.790, -.10)],
             [(.070, 1.8200, -.160), (.076, 1.7180, -.186), (.070, 1.6960, -.150), (.040, 1.790, -.13)],
             [(-.020, 1.8100, -.186), (-.026, 1.7040, -.208), (-.024, 1.6840, -.170), (-.010, 1.790, -.14)]], tip=(-.1160, 1.6860, -.150), base=(.130, 1.7900, -.045))
    # His right side, combed back over the ear.
    lock(g, [[(-.100, 1.8900, .120), (-.166, 1.8160, .130), (-.140, 1.7900, .120), (-.060, 1.850, .10)],
             [(-.136, 1.8940, .000), (-.198, 1.8100, .010), (-.154, 1.7800, .010), (-.070, 1.850, .00)],
             [(-.120, 1.8800, -.080), (-.182, 1.7860, -.070), (-.142, 1.7600, -.060), (-.060, 1.850, -.07)]], tip=(-.1680, 1.7420, -.128))
    return g, high

# ------------------------------------------------------------------------------------------- what the other seven are made of
# The hair of a loop of points on the hairline, drawn together at a tie. `mid`: how far it stands off the head on the way, a crease
# for each point; over: how strongly the way of a point goes over the crown.
HEAD, ROUND = Vector((0, 1.735, -.010)), Vector((.174, .200, .198))
def off(d): return 1 / math.sqrt(sum((d[i] / ROUND[i]) ** 2 for i in range(3)))      # the head's radius that way
def fan(g, loop, tie, size, mid, over=None, steps=(.30, .62), mats=('hair', 'hairm')):
    n = len(loop); tie = Vector(tie); dt = (tie - HEAD).normalized(); kt = (tie - HEAD).length / off(dt); rows = [[Vector(p) for p in loop]]
    for s in steps:
        row = []
        for i, p in enumerate(rows[0]):
            dh = (p - HEAD).normalized(); kh = (p - HEAD).length / off(dh); u = over[i] if over else 0
            d = (dh * (1 - s) + dt * s + Vector((0, 1, 0)) * u * 4 * s * (1 - s)).normalized()
            row.append(HEAD + d * off(d) * (kh * (1 - s) + kt * s + mid[i] * math.sin(math.pi * min(1, s * 1.25))))
        rows.append(row)
    rows.append([tie + (p - tie).normalized() * size for p in rows[-1]])
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            j = (i + 1) % n; facet(g, (a[i], a[j], b[j], b[i]), mats[0] if mid[i] <= mid[j] else mats[1], HEAD)
    poly(g, 'hairs', rows[-1], out=dt)
    return rows
def rim(g, line, inner, mat='hairs', out=(0, 0, 1)):
    """The thickness of the hair along its front."""
    for i in range(len(line) - 1): facet_to(g, (line[i], line[i + 1], inner[i + 1], inner[i]), mat, out)
def facet_to(g, q, mat, out):
    c = mid(q); facet(g, q, mat, c - Vector(out).normalized() * .5)
def lining(g, hem, wide=.80, top=1.63, mat='hairs'):
    """Under the hem and up inside, to the head: what is seen of a curtain of hair from the front."""
    inner = [(x * wide, y + .004, z * wide - .012) for x, y, z in hem]; up = [(x * wide * .84, top, z * wide * .80) for x, y, z in hem]
    for i in range(len(hem) - 1):
        facet_to(g, (hem[i], hem[i + 1], inner[i + 1], inner[i]), mat, (0, -1, 0))
        q = (inner[i], inner[i + 1], up[i + 1], up[i]); c = mid(q); facet_to(g, q, 'hairu', (-c.x, 0, .10 - c.z))
# Half of the hairline of tied hair, from the front middle past the ear to the nape.
LINE = [(0, 1.800, .181), (.040, 1.807, .168), (.095, 1.800, .121), (.123, 1.755, .100), (.135, 1.700, .066), (.134, 1.652, .050), (.143, 1.708, -.008), (.138, 1.690, -.050), (.114, 1.628, -.064), (.086, 1.576, -.050), (.050, 1.538, -.078), (0, 1.530, -.084)]
def curtain(g, cols, mats=lambda k, i: 'hair', roof=None):
    """Hair falling from a part: columns from his left temple round the back to the right one, each from the crown to the hem."""
    rows = [[c[k] for c in cols] for k in range(len(cols[0]))]; n = len(cols)
    for k, (a, b) in enumerate(zip(rows, rows[1:])):
        for i in range(n - 1):
            q = (a[i], a[i + 1], b[i + 1], b[i])
            if k and i in (0, n - 2): facet_to(g, q, mats(k, i), (1 if i == 0 else -1, 0, 1.2))     # the slab beside the face
            else: facet(g, q, mats(k, i), (0, (a[i][1] + b[i][1]) / 2 - .02, -.02))
    t = rows[0]; i, j = 0, n - 1
    while j - i > 1:     # the roof between the two sides of the part
        q = (t[i], t[i + 1], t[j - 1], t[j]) if j - i > 2 else (t[i], t[i + 1], t[j])
        facet(g, q, 'hair', (0, 1.70, 0)); i += 1; j -= 1
    return rows
def bob():
    g = Geo()
    cols = [[(.062, 1.862, .170), (.112, 1.838, .128), (.143, 1.765, .070), (.186, 1.650, -.084), (.166, 1.506, -.066)],
            [(.060, 1.905, .110), (.162, 1.872, .050), (.192, 1.765, -.010), (.232, 1.632, -.110), (.206, 1.500, -.104)],
            [(.052, 1.940, .030), (.170, 1.880, -.050), (.204, 1.755, -.100), (.214, 1.640, -.165), (.180, 1.498, -.152)],
            [(.030, 1.955, -.040), (.112, 1.890, -.140), (.128, 1.755, -.196), (.122, 1.640, -.222), (.106, 1.497, -.180)],
            [(-.040, 1.972, -.050), (-.112, 1.890, -.138), (-.134, 1.755, -.196), (-.126, 1.640, -.222), (-.110, 1.497, -.180)],
            [(-.062, 1.986, .010), (-.186, 1.880, -.050), (-.214, 1.755, -.100), (-.228, 1.630, -.150), (-.192, 1.495, -.138)],
            [(-.040, 1.984, .060), (-.194, 1.880, .050), (-.236, 1.755, .000), (-.264, 1.615, -.060), (-.236, 1.488, -.060)],
            [(.004, 1.955, .125), (-.150, 1.872, .158), (-.222, 1.742, .104), (-.258, 1.600, .040), (-.186, 1.492, .022)],
            [(.052, 1.888, .182), (-.066, 1.848, .212), (-.164, 1.742, .150), (-.196, 1.600, .078), (-.148, 1.502, .046)]]
    curtain(g, cols, lambda k, i: 'hairm' if k == 3 or (i == 7 and k > 0) or i == 0 else 'hair')
    rim(g, cols[-1], [(.056, 1.830, .140), (-.066, 1.815, .134), (-.114, 1.745, .122), (-.129, 1.640, .055), (-.104, 1.505, -.010)]); poly(g, 'hairs', (cols[0][0], cols[-1][0], (.056, 1.830, .140)), out=(0, 0, 1))
    rim(g, cols[0], [(.056, 1.830, .140), (.098, 1.812, .110), (.129, 1.752, .062), (.118, 1.640, -.056), (.092, 1.508, -.050)])
    lining(g, [c[-1] for c in cols]); return g, None
def long():
    g = Geo()
    cols = [[(.040, 1.868, .176), (.108, 1.842, .132), (.145, 1.768, .070), (.186, 1.640, -.088), (.172, 1.460, -.140), (.140, 1.338, -.152)],
            [(.044, 1.915, .110), (.158, 1.880, .050), (.196, 1.768, -.010), (.244, 1.625, -.112), (.268, 1.440, -.168), (.236, 1.332, -.178)],
            [(.040, 1.955, .030), (.166, 1.890, -.050), (.208, 1.755, -.100), (.222, 1.610, -.172), (.222, 1.440, -.214), (.150, 1.326, -.214)],
            [(.030, 1.968, -.040), (.092, 1.905, -.140), (.118, 1.755, -.200), (.104, 1.590, -.226), (.110, 1.440, -.246), (.096, 1.318, -.226)],
            [(-.004, 1.985, -.052), (.0, 1.910, -.158), (.0, 1.755, -.216), (.014, 1.590, -.232), (.0, 1.440, -.240), (.010, 1.340, -.224)],
            [(-.040, 1.985, -.045), (-.100, 1.905, -.140), (-.120, 1.755, -.200), (-.108, 1.590, -.228), (-.116, 1.440, -.246), (-.080, 1.312, -.226)],
            [(-.052, 1.988, .010), (-.172, 1.890, -.050), (-.214, 1.755, -.100), (-.234, 1.610, -.172), (-.236, 1.440, -.214), (-.170, 1.324, -.214)],
            [(-.030, 1.980, .060), (-.178, 1.880, .050), (-.222, 1.758, .000), (-.262, 1.620, -.100), (-.294, 1.440, -.164), (-.262, 1.330, -.176)],
            [(-.004, 1.940, .122), (-.150, 1.866, .150), (-.206, 1.752, .090), (-.242, 1.620, .000), (-.232, 1.440, -.140), (-.200, 1.334, -.150)],
            [(.034, 1.884, .184), (-.066, 1.850, .208), (-.150, 1.752, .138), (-.192, 1.640, .040), (-.176, 1.460, -.130), (-.146, 1.338, -.146)]]
    curtain(g, cols, lambda k, i: 'hairm' if (i in (0, 8) and k > 0) or (k > 2 and i in (2, 4, 6)) else 'hair')
    rim(g, cols[-1], [(.038, 1.832, .146), (-.066, 1.815, .134), (-.116, 1.750, .118), (-.128, 1.640, .010), (-.100, 1.470, -.100), (-.090, 1.340, -.150)]); poly(g, 'hairs', (cols[0][0], cols[-1][0], (.038, 1.832, .146)), out=(0, 0, 1))
    rim(g, cols[0], [(.038, 1.832, .146), (.098, 1.812, .110), (.129, 1.752, .062), (.118, 1.640, -.056), (.100, 1.470, -.100), (.090, 1.340, -.154)])
    lining(g, [c[-1] for c in cols], .82, 1.60); return g, None
def loop_of(half): return both(half)
def swept(tie, size, up, wide):
    """Tied hair: the hairline drawn to one tie."""
    g = Geo(); loop = both(LINE); n = len(LINE)
    crease = [wide * v for v in (1.0, .45, 1.0, .50, .90, .50, 1.0, .55, .85, .30, .60, .20)]; crease += list(reversed(crease[1:-1]))
    over = up + list(reversed(up[1:-1]))
    fan(g, loop, tie, size, crease, over, steps=(.22, .52, .80)); return g
def tail(high=False):
    if high:
        tie = Vector((0, 1.800, -.196)); g = swept(tie, .034, [.30, .30, .26, .14, .05, 0, 0, 0, 0, 0, 0, 0], .13)
        fall = [[(.018, 1.822, -.212), (.036, 1.802, -.200), (.020, 1.778, -.190), (-.020, 1.778, -.190), (-.036, 1.802, -.200), (-.018, 1.822, -.212)],
                [(.034, 1.750, -.318), (.062, 1.740, -.262), (.050, 1.700, -.232), (-.050, 1.700, -.232), (-.064, 1.740, -.262), (-.040, 1.750, -.318)],
                [(.030, 1.570, -.345), (.098, 1.560, -.268), (.050, 1.545, -.228), (-.046, 1.545, -.228), (-.096, 1.560, -.262), (-.044, 1.570, -.340)],
                [(.020, 1.430, -.336), (.072, 1.440, -.282), (.030, 1.450, -.250), (-.034, 1.450, -.250), (-.078, 1.420, -.276), (-.036, 1.430, -.330)]]
        sweep(g, fall, ('hair', 'hairm', 'hairs', 'hairm', 'hair', 'hair'), ('hair', None))
        sweep(g, [fall[-1], [(-.006, 1.350, -.296)]], ('hairm', 'hairs', 'hairs', 'hairs', 'hairm', 'hair'))
        ring(g, tie, (0, .55, -.84), .046, .024); return g, None
    tie = Vector((0, 1.645, -.196)); g = swept(tie, .034, [.64, .58, .48, .28, .10, 0, 0, 0, 0, 0, 0, 0], .13)
    fall = [[(.018, 1.672, -.206), (.034, 1.645, -.200), (.018, 1.618, -.194), (-.018, 1.618, -.194), (-.034, 1.645, -.200), (-.018, 1.672, -.206)],
            [(.020, 1.576, -.304), (.074, 1.560, -.256), (.040, 1.545, -.222), (-.036, 1.545, -.222), (-.076, 1.556, -.252), (-.030, 1.576, -.300)],
            [(.022, 1.486, -.330), (.094, 1.478, -.276), (.044, 1.475, -.240), (-.036, 1.475, -.240), (-.078, 1.470, -.270), (-.034, 1.486, -.324)]]
    sweep(g, fall, ('hair', 'hairm', 'hairs', 'hairm', 'hair', 'hair'), ('hair', None))
    sweep(g, [fall[-1], [(.014, 1.352, -.292)]], ('hairm', 'hairs', 'hairs', 'hairs', 'hairm', 'hair'))
    ring(g, tie, (0, -.3, -1), .042, .020); return g, None
def ring(g, at, way, r, high, mat='tie', n=8):
    """A band round tied hair."""
    way = Vector(way).normalized(); u = way.cross(Vector((1, 0, 0))).normalized(); v = way.cross(u); at = Vector(at)
    R = lambda s, f=1: [at + way * s + (u * math.sin(2 * math.pi * i / n) + v * math.cos(2 * math.pi * i / n)) * r * f for i in range(n)]
    sweep(g, [R(-high / 2, .86), R(-high / 4), R(high / 4), R(high / 2, .86)], mat)
def bun():
    tie = Vector((0, 1.905, -.080)); g = swept(tie, .070, [.10, .10, .08, .04, 0, 0, 0, 0, 0, 0, 0, 0], .13)
    k = Geo(); ball(k, 'hair', (0, 1.936, -.085), (.112, .072, .104), 7, 3, .2, 'hairs'); return g, k
CURLS = [((.010, 1.930, .030), .118), ((-.090, 1.900, .110), .100), ((.086, 1.896, .100), .092), ((-.020, 1.862, .168), .084), ((.150, 1.850, .040), .094), ((-.168, 1.850, .040), .096),
         ((-.200, 1.755, .040), .082), ((.196, 1.750, .020), .078), ((-.196, 1.780, -.080), .096), ((.194, 1.786, -.084), .096), ((-.160, 1.664, -.100), .086), ((.164, 1.660, -.100), .086),
         ((-.080, 1.905, -.090), .104), ((.084, 1.900, -.094), .104), ((0, 1.812, -.162), .112), ((-.080, 1.690, -.160), .096), ((.082, 1.684, -.160), .096)]
def curls(big=False):
    low, high = Geo(), Geo(); undercut(low)
    sweep(high, [both([(.0, 1.812, .176), (.090, 1.812, .126), (.126, 1.812, .060), (.132, 1.825, -.020), (.090, 1.825, -.135), (0, 1.825, -.165)]), both([(.0, 1.900, .10), (.050, 1.900, .08), (.070, 1.900, .03), (.070, 1.900, -.02), (.05, 1.900, -.07), (0, 1.900, -.09)])], 'hairs', (None, 'hairs'))
    for i, (p, r) in enumerate(CURLS):
        if big and p[1] < 1.80 and abs(p[0]) > .05: p = (p[0] * 1.14, p[1] - .034, p[2]); r *= 1.08
        ball(low if p[1] < 1.80 else high, 'hair', p, (r * 1.02, r * .86, r * .98), 5, 2, (i * .37) % 1, 'hairm', ((i % 3 - 1) * .25, (i % 2 - .5) * .4))
    return (low, high), None
def halves(tie, size, wide, loop, over=None, steps=(.34, .70)):
    g = Geo()
    for m in (1, -1):
        f = (lambda p: p) if m > 0 else (lambda p: (-p[0], p[1], p[2])); fan(g, [f(p) for p in loop], f(tie), size, [wide * v for v in (.2, .9, .3, 1.0, .4, .2, 1.3, .4, 1.1, .2, .9, .3, 1.0, .3, .9)][:len(loop)], over, steps)
    return g
def braids():
    loop = [(0, 1.822, .176), (.040, 1.812, .166), (.095, 1.792, .124), (.124, 1.745, .100), (.135, 1.690, .066), (.134, 1.652, .050), (.143, 1.708, -.008), (.140, 1.690, -.050), (.122, 1.628, -.064),
            (.080, 1.600, -.070), (0, 1.650, -.150), (0, 1.750, -.200), (0, 1.890, -.165), (0, 1.985, -.020), (0, 1.930, .100)]
    tie = (.142, 1.600, -.092); g = halves(tie, .030, .17, loop, [.20, .20, .15, .06] + [0] * 11)
    path = [((.140, 1.612, -.088), .030), ((.158, 1.560, -.036), .058), ((.156, 1.522, .020), .034), ((.158, 1.486, .076), .056), ((.150, 1.444, .124), .033), ((.152, 1.398, .156), .052), ((.147, 1.358, .172), .024), ((.150, 1.312, .184), .042), ((.146, 1.258, .186), 0)]
    for m in (1, -1):
        rows = []
        for k, ((x, y, z), r) in enumerate(path):
            s = (k % 2) * .5 + k * .25; rows.append([(m * (x + r * math.sin(2 * math.pi * (i + s) / 4)), y + .3 * r * math.sin(2 * math.pi * (i + s) / 4) * (1 if k % 4 < 2 else -1), z + r * .92 * math.cos(2 * math.pi * (i + s) / 4)) for i in range(4)] if r else [(m * x, y, z)])
        for a, b in zip(rows, rows[1:]):
            c = (mid(a) + mid(b)) / 2; big = len(b) > 1 and (Vector(b[0]) - mid(b)).length > (Vector(a[0]) - mid(a)).length
            for i in range(4): facet(g, (a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]) if len(b) > 1 else (a[i], a[(i + 1) % 4], b[0]), 'hair' if big else 'hairm', c)
        ring(g, (m * .147, 1.358, .172), (0, -1, .35), .032, .020, n=5)
    return g, None
def buns():
    loop = [(.0025, 1.804, .184), (.040, 1.808, .168), (.095, 1.800, .121), (.123, 1.755, .100), (.135, 1.700, .066), (.134, 1.652, .050), (.143, 1.708, -.008), (.138, 1.690, -.050), (.114, 1.628, -.064),
            (.052, 1.538, -.078), (.0025, 1.532, -.088), (.0025, 1.680, -.192), (.0025, 1.830, -.186), (.0025, 1.925, -.060), (.0025, 1.918, .080)]
    g = halves((.150, 1.880, -.046), .050, .13, loop)
    sweep(g, [both([(.004, y, z)]) for y, z in ((1.800, .186), (1.912, .080), (1.919, -.060), (1.824, -.184), (1.674, -.190), (1.534, -.094))], 'skin', closed=False)     # the part
    k = Geo()
    for m in (1, -1): ball(k, 'hair', (m * .206, 1.918, -.052), (.096, .090, .096), 7, 3, .3 * m, 'hairm', (m * .15, 0))
    return g, k
# The line of a hat: hair above it goes into the piece `high`.
LINE_AT, LINE_UP = (0, 1.780, 0), (0, 1, -.10)
def hair():
    """{name: Geo} of all the cuts: hair<n>, high<n> and knot<n>, what stands off the head and is moved under a hat's brim."""
    low, high = short(); out = dict(hair0=low, high0=high)
    for name, (g, knot) in {'1': bob(), '2': tail(), '2w': tail(True), '3': bun(), '4': long(), '5': curls(), '5w': curls(True), '6': braids(), '7': buns()}.items():
        out['hair' + name], out['high' + name] = g if isinstance(g, tuple) else parted(g, LINE_AT, LINE_UP)
        if knot: out['knot' + name] = knot
    return out

# ------------------------------------------------------------------------------------------- hats, glasses, the scarf (gear<n>)
def octagon(y, a, b, c=0, x=0, lift=0, tilt=0):
    """A section of eight corners from the front middle round his left side: half width a, half depth b, about (x, c). lift: the front higher."""
    half = [(0, b), (.72 * a, .78 * b), (a, 0), (.72 * a, -.78 * b), (0, -b)]; ps = half + [(-u, v) for u, v in reversed(half[1:-1])]
    return [(x + u, y + lift * max(0, v / b) + tilt * u, c + v) for u, v in ps]
def bobble():
    g = Geo(); f = .036
    sweep(g, [octagon(1.852, .186, .198, -.002, lift=f * .6), octagon(1.915, .150, .162, -.004, lift=.02), octagon(1.962, .086, .100, -.006), octagon(1.974, .030, .036, -.008)], 'hat', (None, 'hat'))
    sweep(g, [octagon(1.776, .180, .192, 0, lift=f), octagon(1.772, .195, .207, 0, lift=f), octagon(1.838, .199, .211, -.002, lift=f), octagon(1.852, .184, .196, -.002, lift=f)], lambda k, i: 'hatd' if k == 0 else 'hatl')
    ball(g, 'hatl', (0, 2.004, -.008), (.060, .054, .060), 7, 2, .3, 'hatd'); return g
def cap_():
    g = Geo(); up = [octagon(1.768, .184, .196, -.002, lift=.054), octagon(1.862, .180, .196, 0, lift=.01), octagon(1.944, .124, .144, -.005), octagon(1.984, .020, .026, -.010)]
    sweep(g, [octagon(1.768, .168, .178, -.002, lift=.054)] + up, lambda k, i: 'hatd' if k == 0 else 'hat', (None, 'hat'))
    # The bill: curved down at the sides, its underside dark.
    a = [(-.137, 1.792, .118), (-.080, 1.822, .172), (0, 1.832, .186), (.080, 1.822, .172), (.137, 1.792, .118)]; b = [(-.162, 1.772, .236), (-.092, 1.800, .322), (0, 1.812, .344), (.092, 1.800, .322), (.162, 1.772, .236)]
    dn = lambda ps, e: [(x, y - e, z) for x, y, z in ps]
    sweep(g, [a, b], 'hatl', closed=False); sweep(g, [dn(a, .014), dn(b, .014)], 'hatd', closed=False)
    g.faces = [(tuple(reversed(f)) if m == 'hatd' and k >= len(g.faces) - 8 and up_(g, f) else f, m) for k, (f, m) in enumerate(g.faces)]
    line = [a[0]] + b + [a[-1]]; low = dn(line, .014)
    for i in range(len(line) - 1): facet(g, (line[i], line[i + 1], low[i + 1], low[i]), 'hatl', (0, 1.80, .16))
    return g
def up_(g, f):
    a, b, c = (g.verts[i] for i in f[:3]); return (b - a).cross(c - a).y > 0
def beret():
    g = Geo(); t = -.15
    sweep(g, [octagon(1.786, .162, .176, 0, .004, .024, t), octagon(1.784, .180, .194, 0, .004, .024, t), octagon(1.838, .222, .218, -.004, .010, .010, t), octagon(1.922, .180, .180, -.006, -.018, 0, -.16), octagon(1.958, .092, .098, -.008, -.030, 0, -.10)],
          lambda k, i: 'hatd' if k < 2 else 'hat', (None, 'hat'))
    sweep(g, [[(x - .022, y, z - .012) for x, y, z in r] for r in ([(-.013, 1.950, .013), (.013, 1.950, .013), (.013, 1.950, -.013), (-.013, 1.950, -.013)], [(.004, 2.006, .012), (.028, 2.000, .012), (.028, 2.000, -.012), (.004, 2.006, -.012)])], 'hatd', (None, 'hat')); return g
def sunhat():
    g = Geo(); inner = octagon(1.800, .186, .198, 0, lift=.020); brim = [(x * 1.40, y - .052 + (.060 if z > .1 else .012 if z < -.1 else 0), z * 1.44 + .004) for x, y, z in inner]
    sweep(g, [inner, octagon(1.822, .185, .197, 0, lift=.012), octagon(1.868, .176, .190, -.002, lift=.006), octagon(1.944, .146, .154, -.004), octagon(1.980, .088, .102, -.004)], lambda k, i: 'band' if k == 1 else 'hat', (None, 'hat'))
    dn = [(x * .985, y - .016, z * .985) for x, y, z in brim]; under = [(x * .90, y - .012, z * .90) for x, y, z in inner]
    for i in range(8):
        j = (i + 1) % 8; facet_to(g, (inner[i], inner[j], brim[j], brim[i]), 'hat', (0, 1, 0)); facet(g, (brim[i], brim[j], dn[j], dn[i]), 'hatd', (0, 1.80, 0)); facet_to(g, (under[i], under[j], dn[j], dn[i]), 'hatd', (0, -1, 0))
    return g
def shades_():
    g = Geo(); lens = [(.013, 1.699), (.041, 1.708), (.139, 1.708), (.147, 1.692), (.125, 1.647), (.105, 1.635), (.047, 1.635), (.027, 1.648)]; Z = lambda x: .206 - max(0, x - .03) * .24
    for m in (1, -1):
        f = [(m * x, y, Z(x)) for x, y in lens]; b = [(x, y, z - .012) for x, y, z in f]; poly(g, 'frame', f, out=(0, 0, 1)); poly(g, 'frame', b, out=(0, 0, -1)); c = mid(f + b)
        for i in range(8): poly(g, 'frame', (f[i], f[(i + 1) % 8], b[(i + 1) % 8], b[i]), away=c)
    arms(g, .176); bar(g, (0, 1.697, .206), .020, .011); return g
def bar(g, at, w, h):
    x, y, z = at; sweep(g, [[(s * w, y - h / 2, z), (s * w, y + h / 2, z), (s * w, y + h / 2, z - .010), (s * w, y - h / 2, z - .010)] for s in (-1, 1)], 'frame')
def arms(g, z0):
    for m in (1, -1): sweep(g, [[(m * (x + d), y + e, z) for d, e in ((-.004, -.006), (-.004, .006), (.004, .006), (.004, -.006))] for x, y, z in ((.140, 1.699, z0), (.158, 1.692, .030), (.158, 1.684, -.030))], 'frame', ('frame', 'frame'))
def specs():
    g = Geo(); rim_ = [(.022, 1.704), (.040, 1.711), (.128, 1.711), (.139, 1.700), (.130, 1.645), (.113, 1.637), (.045, 1.637), (.028, 1.647)]; Z = lambda x: .206 - max(0, x - .03) * .24; c = (.081, 1.674)
    for m in (1, -1):
        f = [(m * x, y, Z(x)) for x, y in rim_]; n = [(c[0] + (x - c[0]) * .84, c[1] + (y - c[1]) * .74) for x, y in rim_]; h = [(m * x, y, Z(x)) for x, y in n]
        for i in range(8):
            j = (i + 1) % 8; facet_to(g, (f[i], f[j], h[j], h[i]), 'frame', (0, 0, 1)); q = [f[i], f[j], (f[j][0], f[j][1], f[j][2] - .010), (f[i][0], f[i][1], f[i][2] - .010)]; poly(g, 'frame', q, away=(m * c[0], c[1], Z(c[0])))
    arms(g, .176); bar(g, (0, 1.694, .206), .024, .009); return g
def scarf():
    g = Geo(); r = lambda y, a, b, c, low, up: [(x, yy - low * max(0, (z - c) / b) + up * max(0, (c - z) / b), z) for x, yy, z in octagon(y, a, b, c)]
    sweep(g, [r(1.480, .090, .088, 0, .010, .016), r(1.502, .124, .120, -.002, .020, .026), r(1.500, .142, .138, -.002, .020, .026), r(1.466, .160, .160, .003, .022, .026), r(1.440, .164, .166, .006, .022, .026), r(1.400, .152, .156, .008, .020, .025), r(1.372, .112, .120, .012, .018, .02)], lambda k, i: 'scarfd' if k in (0, 5) else 'scarfw' if k == 3 else 'scarf')
    end = [(.036, 1.424, .166), (.122, 1.440, .134), (.140, 1.300, .176), (.096, 1.268, .206), (.016, 1.284, .204)]; b = [(x, y, z - .026) for x, y, z in end]; c = mid(end + b)
    at = lambda t: [Vector(end[i]).lerp(Vector(end[j]), t) for i, j in ((0, 4), (1, 2))]; rows = [at(0), at(.42), at(.66), at(1)]
    for m, (a, d) in zip(('scarf', 'scarfw', 'scarf'), zip(rows, rows[1:])): poly(g, m, (a[0], a[1], d[1], d[0]), out=(0, 0, 1))
    poly(g, 'scarf', (end[4], end[2], end[3]), out=(0, 0, 1))
    for i in range(5): poly(g, 'scarfd', (end[i], end[(i + 1) % 5], b[(i + 1) % 5], b[i]), away=c)
    return g
def gear():
    hats = dict(gear1=bobble(), gear3=cap_(), gear5=beret(), gear6=sunhat())
    for g in hats.values(): g.verts = [v - Vector((0, .018, 0)) for v in g.verts]     # down on the skull
    ear_, chain = Geo(), Geo()
    for m in (1, -1): ball(ear_, 'gold', (m * .150, 1.582, .004), (.018, .027, .018), 4, 1)
    line = both([(0, 1.386, .146), (.044, 1.396, .139), (.084, 1.420, .114), (.112, 1.456, .064)])
    line = line[4:] + line[:4]; sweep(chain, [[(x, y + .009, z), (x * 1.09, y - .004, z * 1.09), (x * .95, y - .007, z * .95)] for x, y, z in line], 'gold')
    ball(chain, 'gem', (0, 1.360, .168), (.020, .028, .018), 4, 1)
    return dict(jewel1=ear_, jewel2=chain, gear2=shades_(), gear4=specs(), scarf=scarf(), **hats)
