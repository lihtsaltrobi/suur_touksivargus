# B1823: the clothes and the shoes of people.py. A piece of a limb lies about its own joint, his left one.
import math
from mathutils import Vector
from people_kit import *

# ------------------------------------------------------------------------------------------------------------------- hoodie
TORSO = [ # front middle, front edge, side in front, side behind, back edge, back middle
    [(0, 1.422, .112), (.060, 1.440, .098), (.108, 1.478, .030), (.108, 1.486, -.040), (.070, 1.486, -.096), (0, 1.486, -.104)],
    [(0, 1.396, .126), (.100, 1.402, .114), (.218, 1.432, .040), (.218, 1.438, -.050), (.115, 1.438, -.122), (0, 1.438, -.130)],
    [(0, 1.310, .148), (.150, 1.308, .134), (.222, 1.350, .055), (.222, 1.350, -.070), (.150, 1.350, -.142), (0, 1.350, -.148)],
    [(0, 1.247, .160), (.112, 1.247, .152), (.186, 1.240, .072), (.186, 1.240, -.082), (.135, 1.240, -.150), (0, 1.240, -.158)],
    [(0, 1.072, .168), (.120, 1.072, .160), (.172, 1.072, .076), (.172, 1.072, -.080), (.128, 1.060, -.156), (0, 1.060, -.165)],
    [(0, .960, .180), (.146, .960, .168), (.220, .961, .080), (.220, .961, -.084), (.150, .960, -.176), (0, .960, -.186)],
    [(0, .940, .166), (.130, .940, .160), (.200, .938, .078), (.200, .938, -.080), (.140, .936, -.158), (0, .936, -.166)],
    [(0, .884, .165), (.128, .884, .158), (.198, .884, .078), (.198, .884, -.080), (.138, .884, -.156), (0, .884, -.164)]]
def torso():
    g = Geo(); sweep(g, [both(r) for r in TORSO], lambda k, i: 'coatd' if k == 6 else 'coat', (None, 'coatd')); skin = ground(g)
    pouch(g)
    for m in (1, -1):     # the cords
        pts = [(.0445, 1.400), (.0795, 1.400), (.0820, 1.300), (.0835, 1.194), (.0485, 1.194), (.0465, 1.300)]; P = lambda x, y, h: (m * x, y, skin(x, y) + h)
        for i in (0, 1):
            a, b, c, d = (pts[0], pts[1], pts[2], pts[5]) if not i else (pts[5], pts[2], pts[3], pts[4]); h = .013
            poly(g, 'white', [P(*p, h) for p in (a, b, c, d)], out=(0, 0, 1)); q = mid([P(*p, 0) for p in (a, b, c, d)])
            for e in ((a, d), (b, c)): poly(g, 'whited', (P(*e[0], h), P(*e[1], h), P(*e[1], -.004), P(*e[0], -.004)), away=q)
        for e in ((pts[0], pts[1]), (pts[3], pts[4])): poly(g, 'whited', (P(*e[0], h), P(*e[1], h), P(*e[1], -.004), P(*e[0], -.004)), out=(0, e[0][1] - 1.3, 0))
    hood(g); return g
def pouch(g):
    T, M, B = (.102, 1.134, .176), (.166, 1.020, .208), (.126, .944, .184); t, m, b = (.106, 1.138, .150), (.176, 1.020, .100), (.134, .942, .150); n = lambda p: (-p[0], p[1], p[2])
    poly(g, 'coat', (T, M, n(M), n(T)), out=(0, 0, 1)); poly(g, 'coat', (M, B, n(B), n(M)), out=(0, 0, 1)); poly(g, 'coat', (T, n(T), n(t), t), out=(0, 1, 0)); poly(g, 'coatd', (B, n(B), n(b), b), out=(0, -1, 0))
    for f in (lambda p: p, n):
        poly(g, 'coat', (f(T), f(M), f(m), f(t)), away=(0, 1.04, .1)); poly(g, 'coatd', (f(M), f(B), f(b), f(m)), away=(0, 1.04, .1))
def hood(g):
    """Laid open on the back. Sections from the cords round to the middle of the back: inside, the rim, its top, the fold, underneath."""
    side = [[(.082, 1.418, .080), (.112, 1.446, .070), (.136, 1.460, .056), (.180, 1.426, .062), (.150, 1.398, .082)],
            [(.092, 1.446, -.010), (.146, 1.484, -.020), (.176, 1.499, -.034), (.220, 1.450, -.020), (.216, 1.416, -.010)],
            [(.080, 1.440, -.092), (.128, 1.482, -.128), (.168, 1.490, -.160), (.244, 1.408, -.176), (.196, 1.350, -.140)]]
    back = [(0, 1.440, -.104), (0, 1.482, -.150), (0, 1.490, -.196), (.086, 1.342, -.262), (.104, 1.236, -.160)]
    rows = [[(.076, 1.392, .128)]] + side + [back] + [flip(r) for r in reversed(side)] + [[(-.076, 1.392, .128)]]
    sweep(g, rows, ('coatd', 'coat', 'coat', 'coatd', 'coatd'))
# Rings of six round a limb: front outer edge, outer side, back outer edge, back inner edge, inner side, front inner edge.
# B1962: the first ring of every arm lies inside the trunk and stays with it, the second (the shoulder) turns half as far as the arm, the
# rest turn with it (person-model.js ringsOf), so the arm meets the body at any angle.
SOCKET = [(.125, 1.400, .036), (.130, 1.408, -.012), (.125, 1.400, -.062), (.115, 1.322, -.064), (.112, 1.312, -.012), (.115, 1.322, .046)]
PIT = [(.194, 1.336, -.074), (.172, 1.316, -.012), (.194, 1.336, .052)]     # the inner half of the second ring, down in the armpit: it stands across the bend
def arm():
    g = Geo()
    sweep(g, [SOCKET, [(.262, 1.432, .032), (.276, 1.424, -.012), (.260, 1.433, -.060)] + PIT,
              [(.292, 1.372, .072), (.318, 1.362, -.015), (.286, 1.376, -.102), (.214, 1.345, -.112), (.206, 1.322, -.012), (.210, 1.338, .090)],
              [(.324, 1.216, .084), (.345, 1.222, -.025), (.308, 1.238, -.118), (.230, 1.225, -.116), (.188, 1.200, -.012), (.226, 1.166, .088)],
              [(.350, 1.142, .062), (.396, 1.146, -.036), (.346, 1.142, -.162), (.242, 1.142, -.146), (.198, 1.140, -.014), (.236, 1.138, .064)],
              [(.348, 1.112, .052), (.374, 1.092, -.030), (.326, 1.088, -.106), (.250, 1.092, -.102), (.212, 1.108, -.012), (.240, 1.126, .060)]], 'coat', (None, 'coatd'))
    return hang(g, SHOULDER, ARM)
CUFF = [[(.392, .962, .086), (.422, .962, -.005), (.378, .952, -.096), (.286, .936, -.090), (.238, .930, .000), (.276, .945, .096)],
        [(.378, .908, .066), (.402, .912, .000), (.368, .902, -.066), (.302, .888, -.064), (.268, .884, .000), (.300, .890, .068)],
        [(.374, .890, .062), (.396, .893, .000), (.364, .884, -.062), (.304, .871, -.060), (.272, .868, .000), (.302, .873, .064)]]
def fore():
    g = Geo()
    sweep(g, [[(.322, 1.188, .040), (.336, 1.188, -.010), (.318, 1.188, -.060), (.276, 1.188, -.060), (.258, 1.188, -.010), (.274, 1.188, .044)],
              [(.344, 1.132, .050), (.366, 1.132, -.026), (.322, 1.132, -.102), (.246, 1.132, -.100), (.210, 1.132, -.010), (.240, 1.132, .058)],
              [(.360, 1.084, .072), (.382, 1.086, -.022), (.338, 1.082, -.108), (.250, 1.078, -.106), (.212, 1.066, -.006), (.246, 1.050, .084)], CUFF[0]], 'coat', ('coat', None))
    sweep(g, CUFF, 'coatd', (None, 'coatd')); return hang(g, ELBOW, ARM, BEND)
def hand():
    """His left hand, the palm to the thigh: a palm, three wedges of fingers curled in, a thumb of its own in front."""
    g = Geo(); s = lambda k, i: 'skin'
    palm = [[(.372, .906, .034), (.384, .906, .004), (.368, .906, -.036), (.314, .902, -.036), (.300, .902, .000), (.316, .902, .036)],
            [(.392, .852, .056), (.408, .852, .008), (.392, .852, -.046), (.338, .848, -.046), (.324, .848, .000), (.334, .848, .056)],
            [(.410, .798, .070), (.420, .796, .012), (.408, .798, -.052), (.352, .800, -.048), (.344, .800, .008), (.350, .802, .064)]]
    sweep(g, palm, s, (None, 'skind'))
    # Each finger wedge: from the knuckle down, then in under the palm. front, back: its edges along z; drop: how far down it reaches.
    for front, back, drop in ((.0725, .0330, .006), (.0310, -.0110, .000), (-.0130, -.0520, .014)):
        q = lambda x, y, x1, y1, t: [(x, y + drop, front - t), (x, y + drop, back + t), (x1, y1 + drop, back + t), (x1, y1 + drop, front - t)]
        sweep(g, [[(.419, .806, front - .001), (.417, .806, back + .001), (.352, .806, back + .001), (.350, .806, front - .001)], q(.400, .744, .346, .770, .0020), q(.352, .706, .320, .746, .0040), q(.314, .712, .302, .738, .0080)],
              lambda k, i: 'skind' if i == 2 else 'skin', (None, 'skin'))
    # The thumb hangs in front, its tip turned to the fingers, with an open gap between.
    sweep(g, [[(.366, .876, .052), (.352, .866, .030), (.322, .872, .030), (.328, .884, .054)],
              [(.340, .826, .096), (.334, .822, .060), (.296, .832, .062), (.300, .838, .094)],
              [(.318, .782, .098), (.314, .780, .068), (.284, .786, .070), (.284, .792, .096)],
              [(.310, .764, .090), (.306, .764, .074), (.290, .768, .074), (.290, .770, .090)]], ('skin', 'skind', 'skin', 'skin'), (None, 'skin'))
    return hang(g, ELBOW, ARM, BEND)

# ----------------------------------------------------------------------------------------------------------------- trousers
def thigh():
    g = Geo()
    sweep(g, [[(.140, .965, .070), (.164, .965, .000), (.140, .965, -.080), (.060, .965, -.080), (.032, .965, .000), (.060, .965, .070)],
              [(.138, .885, .140), (.190, .885, .040), (.152, .885, -.138), (.040, .885, -.138), (-.008, .885, .000), (.002, .885, .140)],
              [(.140, .800, .143), (.206, .800, .040), (.158, .800, -.140), (.040, .800, -.139), (-.008, .790, .000), (.010, .800, .142)],
              [(.152, .575, .134), (.222, .590, .020), (.168, .590, -.136), (.062, .590, -.132), (.003, .612, .000), (.044, .552, .131)],
              [(.160, .495, .110), (.214, .506, -.005), (.168, .498, -.130), (.076, .496, -.126), (.028, .490, .000), (.072, .482, .106)],
              [(.150, .440, .070), (.184, .440, -.005), (.152, .440, -.080), (.092, .440, -.080), (.060, .440, .000), (.092, .440, .068)]], 'low', ('low', 'low'))
    # The cargo pocket and its flap, on the outside.
    for mat, z, rows in (('lowl', .093, ((.226, .765), (.236, .735), (.252, .612), (.244, .604))), ('lowh', .099, ((.224, .794), (.234, .788), (.258, .744), (.246, .734)))):
        sweep(g, [[(x, y, z), (x, y, -z), (.150, y, -z), (.150, y, z)] for x, y in rows], mat, (mat, 'lowd'))
    return hang(g, HIP, LEG)
def shin():
    g = Geo()
    sweep(g, [[(.156, .556, .056), (.180, .556, -.005), (.156, .556, -.070), (.094, .556, -.070), (.064, .556, .000), (.094, .556, .054)],
              [(.160, .494, .104), (.208, .496, -.008), (.168, .496, -.126), (.078, .494, -.122), (.034, .490, -.004), (.074, .486, .101)],
              [(.176, .420, .127), (.243, .428, -.008), (.180, .424, -.157), (.074, .420, -.153), (.012, .414, -.010), (.066, .410, .124)],
              [(.166, .280, .096), (.220, .284, -.014), (.172, .280, -.135), (.084, .276, -.131), (.040, .270, -.018), (.090, .268, .093)],
              [(.174, .214, .100), (.234, .216, -.014), (.180, .212, -.141), (.080, .212, -.137), (.036, .212, -.018), (.084, .210, .098)],
              [(.162, .166, .056), (.206, .150, -.018), (.166, .150, -.112), (.100, .150, -.110), (.066, .150, -.018), (.100, .166, .054)],
              [(.158, .105, .030), (.190, .105, -.018), (.162, .105, -.100), (.106, .105, -.098), (.078, .105, -.018), (.106, .105, .030)]], 'low', ('low', None))
    return hang(g, KNEE, LEG)
def shoe():
    g = Geo(); cx = .143; at = lambda x, y, z: (cx + x, y, z)
    plan = [(.034, .2330), (.074, .2080), (.099, .1500), (.101, .0500), (.092, -.0800), (.060, -.1360)]; ring = lambda y, f=1: [at(x * f, y, z) for x, z in plan] + [at(-x * f, y, z) for x, z in reversed(plan)]
    sweep(g, [ring(0, .97), ring(.057)], 'whited', ('whited', 'white'))
    pair = lambda x0, y0, z0, x1, y1, z1: [at(x0, y0, z0), at(x1, y1, z1), at(-x1, y1, z1), at(-x0, y0, z0)]
    sweep(g, [pair(.088, .056, .152, .046, .108, .173), pair(.075, .056, .203, .038, .090, .209), pair(.036, .056, .229, .028, .066, .227)], 'white', (None, 'white'))
    sweep(g, [pair(.089, .056, .151, .047, .1085, .172), pair(.097, .056, .080, .041, .184, .074), pair(.097, .056, .020, .038, .180, .044), pair(.096, .056, .000, .070, .140, .006),
              pair(.090, .056, -.070, .064, .138, -.080), pair(.056, .056, -.132, .044, .140, -.114)], 'shoe', (None, 'shoed'))
    # Three bars of lace up the slope, and the tab at the heel.
    a, b = Vector((0, .1085, .172)), Vector((0, .182, .072)); d = (b - a).normalized(); up = Vector((0, d.z, d.y)) * -1; up = Vector((0, -d.z, d.y))
    for k, t in enumerate((.17, .40, .63)):
        m = a + (b - a) * t; w = .047 + (.040 - .047) * t + .006; q = []
        for s, h in ((-.0085, -.004), (-.0085, .0075), (.0085, .0005)): v = m + d * s + up * h; q.append((v.y, v.z))
        # Each bar runs over the edge and a little down both sides.
        sweep(g, [[at(x, y - e, z) for y, z in q] for x, e in ((-w - .013, .021), (-w, 0), (w, 0), (w + .013, .021))], 'white', closed=False)     # no underside
    sweep(g, [[at(x, y, z) for x in (-.027, .027)] + [at(x, y1, z1) for x in (.027, -.027)] for y, z, y1, z1 in ((.126, -.112, .122, -.128), (.160, -.118, .156, -.137), (.180, -.124, .184, -.136))], 'shoe', (None, 'shoe'))
    return hang(g, KNEE, LEG)

# ------------------------------------------------------------------------------------------------ what the other clothes are cut from
def sec(y, a, b, c=0, dy=0, v=0):
    """Half a section of the body, front middle to back middle: half width a, half depth b, about z = c. dy: its sides higher, v: its
    front middle."""
    return [(0, y + v, c + b), (.70 * a, y + v * .35, c + .90 * b), (a, y + dy, c + .38 * b), (a, y + dy, c - .42 * b), (.70 * a, y, c - .92 * b), (0, y, c - b)]
NECKLINE = [(0, 1.397, .112), (.060, 1.402, .098), (.094, 1.442, .030), (.094, 1.453, -.030), (.066, 1.457, -.078), (0, 1.458, -.094)]
YOKE = [(0, 1.374, .130), (.094, 1.382, .122), (.222, 1.420, .040), (.222, 1.424, -.054), (.115, 1.438, -.120), (0, 1.438, -.128)]
def push(ps, wide, up): return [(x * wide, y + up, z * wide) for x, y, z in ps]
def body(g, rows, mats='coat', under='coatd'):
    """The trunk of a garment, rows of half sections from the neck to the hem."""
    sweep(g, [both(r) for r in rows], mats, (None, under))
def crew(g, line, mat='coatd', high=.012, wide=1.10): sweep(g, [both(push(line, wide, -.013)), both(push(line, 1.03, high)), both(push(line, .90, high - .010))], mat)
def shut_of(g, back=False):
    """The facets of a garment that look forwards (or backwards), to lay flat pieces on (`plate`)."""
    out = []; s = -1 if back else 1
    for f, _ in g.faces:
        p = [g.verts[i] for i in f]
        for i in range(1, len(p) - 1):
            t = (p[0], p[i], p[i + 1]); n = (t[1] - t[0]).cross(t[2] - t[0])
            # Two that lie nearly in one plane count as one, which saves half of the cuts.
            if out and n.length > 1e-9:
                q, m = out[-1]; own = [v for v in t if all((v - w).length > 1e-6 for w in q)]
                if len(q) == 3 and len(own) == 1 and abs((own[0] - q[0]).dot(m.normalized())) < .0035:
                    k = next(k for k in range(3) if all((q[k] - v).length > 1e-6 for v in t)); a, b, c = q[k], q[(k + 1) % 3], q[(k + 2) % 3]
                    loop = (a, b, own[0], c); turns = [(loop[i - 1] - loop[i - 2]).cross(loop[i] - loop[i - 1]).z for i in range(4)]
                    if min(turns) > 0 or max(turns) < 0: out[-1] = (loop, (loop[2] - loop[0]).cross(loop[3] - loop[1])); continue
            if n.length > 1e-9 and n.normalized().z * s > .12: out.append((t, n))
    return out, s
def plate(g, mat, pts, on, lift=.010, side=None, open_=()):
    """A flat piece laid on a garment: cut along the facets under it, `lift` over them, its edges closed down to them. open_: the edges
    nobody sees."""
    tris, s = on; pts = [Vector((x, y)) for x, y in pts]; n = len(pts); area = sum(pts[i - 1].x * pts[i].y - pts[i].x * pts[i - 1].y for i in range(n))
    if area < 0: pts.reverse(); open_ = [(n - 2 - i) % n for i in open_]
    for t, nn in tris:
        z = lambda x, y: t[0].z - (nn.x * (x - t[0].x) + nn.y * (y - t[0].y)) / nn.z
        q = [(p, i) for i, p in enumerate(pts)]     # each corner with the edge that leaves it, -1 along a cut
        T = [Vector((v.x, v.y)) for v in t]
        if (T[1] - T[0]).x * (T[2] - T[0]).y - (T[1] - T[0]).y * (T[2] - T[0]).x < 0: T.reverse()
        for a, b in zip(T, T[1:] + T[:1]):
            d = lambda p: (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); new = []
            for (p, e), (p2, _) in zip(q, q[1:] + q[:1]):
                u, v = d(p), d(p2)
                if u >= -1e-9: new.append((p, e if v >= -1e-9 or u > 1e-9 else -1))
                if u * v < -1e-16: m = p + (p2 - p) * (u / (u - v)); new.append((m, -1 if u > 0 else e))
            q = new
            if len(q) < 3: break
        if len(q) < 3 or abs(sum(q[i - 1][0].x * q[i][0].y - q[i][0].x * q[i - 1][0].y for i in range(len(q)))) < 2e-6: continue
        P = lambda p, h: (p.x, p.y, z(p.x, p.y) + s * h); poly(g, mat, [P(p, lift) for p, _ in q], out=(0, 0, s)); c = mid([P(p, 0) for p, _ in q])
        for (p, e), (p2, _) in zip(q, q[1:] + q[:1]):
            if e >= 0 and e not in open_ and (p2 - p).length > 1e-4: poly(g, side or mat, (P(p, lift), P(p2, lift), P(p2, -.004), P(p, -.004)), out=(p2.y - p.y, p.x - p2.x, 0))
def two(pts): return pts, [(-x, y) for x, y in pts]
def square(g, x, y, half, out, mat='metal', lift=.012): plate(g, mat, [(x - half, y - half), (x + half, y - half), (x + half, y + half), (x - half, y + half)], out, lift)
def buckle(g, y0, y1, half, z, mat='metal', inner='coatd', inset=.013):
    f = [(-half, y0), (half, y0), (half, y1), (-half, y1)]; q = [(-half + inset, y0 + inset), (half - inset, y0 + inset), (half - inset, y1 - inset), (-half + inset, y1 - inset)]; P = lambda p, d=0: (p[0], p[1], z + d)
    for i in range(4): j = (i + 1) % 4; poly(g, mat, (P(f[i]), P(f[j]), P(q[j]), P(q[i])), out=(0, 0, 1)); poly(g, mat, (P(f[i]), P(f[j]), P(f[j], -.03), P(f[i], -.03)), away=P((0, (y0 + y1) / 2), -.01))
    poly(g, inner, [P(p, -.003) for p in q], out=(0, 0, 1))
def turned(g, top, leaf, foot, mat='coat', side='coatd'):
    """A turned-down collar, open in front: half lines of its fold, its outer edge and its foot against the neck."""
    rows = [flip(r[:-1]) + list(reversed(r)) if r[-1][0] == 0 else flip(r) + list(reversed(r)) for r in (foot, top, leaf, push(leaf, .955, -.006))]
    for k, (a, b) in enumerate(zip(rows, rows[1:])):
        for i in range(len(a) - 1):
            q = (a[i], a[i + 1], b[i + 1], b[i]); c = mid(q)
            facet(g, q, (side, mat, side)[k], c + Vector((c.x, 0, c.z)).normalized() * (.3 if k == 0 else -.3) if k < 2 else c + Vector((0, .3, 0)))
    for m in (0, -1): facet(g, [r[m] for r in rows[:3]], side, (0, 1.38, 0))
COLLAR = ([(.006, 1.372, .134), (.058, 1.436, .108), (.100, 1.484, .012), (.078, 1.500, -.070), (0, 1.505, -.098)],
          [(.058, 1.346, .150), (.112, 1.404, .124), (.146, 1.452, .012), (.110, 1.462, -.104), (0, 1.462, -.132)],
          [(.006, 1.366, .118), (.050, 1.420, .092), (.086, 1.450, .010), (.066, 1.456, -.064), (0, 1.458, -.088)])
def scaled(c, wide, up=0): return [push(r, wide, up) for r in c]

# Limbs: sections of six about the line of the joints. out, inn: the outer and the inner edge higher.
AXIS_ARM = lambda y: SHOULDER[0] + (SHOULDER[1] - y) * math.tan(ARM)
def six(y, a, b, c=0, out=0, inn=0):
    x = AXIS_ARM(y); return [(x + .60 * a, y + out * .6, c + .92 * b), (x + a, y + out, c), (x + .60 * a, y + out * .6, c - .92 * b), (x - .60 * a, y + inn * .6, c - .92 * b), (x - a, y + inn, c), (x - .60 * a, y + inn * .6, c + .92 * b)]
CAP = [(.262, 1.408, .040), (.282, 1.398, -.012), (.260, 1.408, -.064)] + PIT     # of a sleeve, in the yoke
def upper(rows, mats='coat', end='coatd'):
    g = Geo(); sweep(g, [SOCKET, CAP] + [six(*rows[0], 0, -.040)] + [six(*r) for r in rows[1:]], (lambda k, i: mats(max(k - 1, 0), i)) if callable(mats) else mats, (None, end)); return g
def lower(rows, mats='coat', caps=('coat', 'coatd')):
    g = Geo(); sweep(g, [six(*r) for r in rows], mats, caps); return g
def bare(g, rows, caps=(None, 'skin')): sweep(g, [six(*r) for r in rows], 'skin', caps)
def arm_of(g): return hang(g, SHOULDER, ARM)
def fore_of(g): return hang(g, ELBOW, ARM, BEND)
def leg_at(y): return .100 + (.910 - y) / .415 * .025 if y > .495 else .125 + (.495 - y) / .365 * .018
def leg(y, a, b, c=0, inn=None):
    """A section of his left leg; inn: where its inner side is, for the thighs that meet."""
    x = leg_at(y); i = x - a if inn is None else inn; o = x + a; w = o - i
    return [(o - .20 * w, y, c + .92 * b), (o, y, c), (o - .20 * w, y, c - .92 * b), (i + .20 * w, y, c - .92 * b), (i, y, c), (i + .20 * w, y, c + .92 * b)]
SEAT = [leg(.965, .060, .078), leg(.885, .080, .132, -.004, -.006), leg(.790, .100, .146, -.002, -.006)]
def thigh_of(g): return hang(g, HIP, LEG)
def shin_of(g): return hang(g, KNEE, LEG)

# --------------------------------------------------------------------------------------------------------------------- tops
def tee(crop=False):
    g = Geo(); rows = [NECKLINE, YOKE, sec(1.330, .210, .146, .001, .010, -.050), sec(1.215, .178, .142, .003), sec(1.050, .186, .153, .001, 0, .030)] + ([sec(.985, .191, .150)] if crop else [sec(.905, .200, .160), sec(.892, .192, .152)])
    body(g, rows, lambda k, i: 'coatd' if k == 5 else 'coat'); crew(g, NECKLINE); return g
def tee_arm():
    g = upper([(1.360, .068, .104, -.004), (1.275, .089, .106, 0), (1.206, .092, .108, .002, .014, -.016), (1.200, .080, .094, .002, .014, -.016)], lambda k, i: 'coatd' if k == 3 else 'coat')
    bare(g, [(1.262, .070, .082), (1.145, .062, .070), (1.098, .050, .056)]); return arm_of(g)
def bare_arm():
    g = Geo(); sweep(g, [SOCKET, [(x, y + .006, z) for x, y, z in CAP[:3]] + PIT, six(1.368, .074, .090, -.005, 0, -.044), six(1.300, .080, .092, 0), six(1.200, .066, .078, 0), six(1.145, .062, .070, 0), six(1.098, .050, .056)], 'skin', (None, 'skin')); return arm_of(g)
def bare_fore():
    g = Geo(); bare(g, [(1.192, .050, .056), (1.145, .063, .071), (1.080, .072, .079, .008), (.960, .058, .064, .008), (.872, .046, .053, .004)], ('skin', None)); return fore_of(g)
def vest():
    """Front, armhole, its binding and the bare shoulder in one surface."""
    g = Geo(); W = lambda y, f, a, bf, bb, c: [(0, y, c + bf), (f, y, c + bf * .95), (f + .016, y, c + bf * .90), (a, y, c + .02), (a, y, c - .03), (f + .018, y, c - bb * .92), (f + .002, y, c - bb * .95), (0, y, c - bb)]
    n = [(0, 1.366, .121), (.060, 1.380, .106), (.074, 1.396, .094), (.092, 1.440, .020), (.092, 1.446, -.034), (.072, 1.446, -.076), (.060, 1.446, -.082), (0, 1.446, -.096)]
    t = [(0, 1.350, .130), (.066, 1.364, .118), (.088, 1.384, .106), (.108, 1.434, .020), (.108, 1.440, -.036), (.084, 1.438, -.090), (.068, 1.438, -.096), (0, 1.436, -.110)]
    u = [(0, 1.315, .140), (.100, 1.336, .130), (.122, 1.366, .116), (.150, 1.424, .020), (.150, 1.430, -.040), (.120, 1.390, -.114), (.102, 1.390, -.120), (0, 1.390, -.128)]
    v = [(0, 1.290, .144), (.106, 1.316, .134), (.138, 1.356, .108), (.166, 1.419, .020), (.166, 1.425, -.042), (.136, 1.376, -.110), (.108, 1.376, -.122), (0, 1.376, -.130)]
    rows = [n, t, u, v, W(1.244, .128, .184, .150, .141, .002), W(1.226, .146, .180, .150, .143, .003), W(1.050, .146, .184, .152, .149, .001), W(.905, .150, .198, .159, .159, 0), W(.892, .146, .190, .152, .152, 0)]
    def mat(k, i):
        i = min(i, 13 - i)
        if k in (0, 4): return 'white' if k == 0 or 0 < i < 6 else 'coat'
        if k == 2: return 'white' if 1 < i < 5 else 'coat'
        if k == 3: return 'coat' if i in (0, 6) else 'white' if i in (1, 5) else 'skin'
        return 'coatd' if k == 7 else 'coat'
    sweep(g, [both(r) for r in rows], mat, (None, 'coatd')); sweep(g, [both(n), both(push(n, .93, -.010))], 'whited'); return g
def shirt():
    g = Geo(); n = [(0, 1.369, .127)] + NECKLINE[1:]
    body(g, [n, [(0, 1.345, .134)] + YOKE[1:], sec(1.330, .212, .147, .001, .010, -.050), sec(1.215, .182, .145, .003), sec(1.050, .186, .150, 0, 0, .025), sec(.900, .202, .161, 0, .014), sec(.888, .194, .153, 0, .014)], lambda k, i: 'coatd' if k == 5 else 'coat'); out = shut_of(g)
    plate(g, 'coatl', [(-.013, .892), (.013, .892), (.013, 1.352), (-.013, 1.352)], out, .007, 'coatd', open_=(0, 2))
    for y in (1.305, 1.190, 1.075, .960): square(g, 0, y, .014, out, 'white', .016)
    plate(g, 'coatm', [(.058, 1.280), (.060, 1.182), (.110, 1.168), (.158, 1.182), (.162, 1.280)], out, .010, 'coatd', open_=(4,)); plate(g, 'coatl', [(.050, 1.300), (.053, 1.254), (.166, 1.254), (.170, 1.300)], out, .020, 'coatd')
    turned(g, *COLLAR); return g
def shirt_arm():
    g = upper([(1.360, .068, .106, -.004), (1.245, .090, .108, .002), (1.206, .092, .108, .002)], 'coat', None)
    sweep(g, [six(1.217, .086, .100, .001, .016, -.010), six(1.212, .102, .118, .001, .016, -.010), six(1.140, .098, .112, 0, .018, -.012), six(1.138, .074, .084, 0, .018, -.012)], lambda k, i: 'coatl' if k == 1 else 'coatd', (None, 'coatd'))
    bare(g, [(1.180, .064, .074), (1.145, .060, .068), (1.104, .050, .056)]); return arm_of(g)
def split(rows, edge, low={}):
    """A column of its own beside the front middle: the edge of an open neck (half widths), the corner of a front cut away below."""
    out = []
    for k, row in enumerate(rows):
        (x0, y0, z0), (x1, y1, z1) = row[:2]
        if k in low: e, up, back = low[k]; out.append([(0, y0 + up, z0 + back), (e, y0, z0)] + row[1:]); continue
        e = edge[k] if k < len(edge) else 0; t = e / x1; out.append([(0, y0, z0 - (.006 if e else 0)), (e or .003, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)] + row[1:])
    return out
def blazer(rows=None, edge=(.062, .058, .050, .030), low=None):
    g = Geo(); rows = rows or [[(0, 1.352, .116)] + push(NECKLINE[1:], 1.05, 0), [(0, 1.335, .126)] + YOKE[1:], sec(1.330, .218, .150, .001, .010, -.050), sec(1.215, .190, .152, .004), sec(1.100, .184, .152, .003), sec(.930, .210, .168, 0), sec(.826, .224, .176, 0), sec(.816, .214, .164, 0)]
    n = len(rows); rows = split(rows, edge, low or {n - 3: (.004, 0, 0), n - 2: (.050, .052, -.012), n - 1: (.050, .050, -.012)})
    sweep(g, [both(r) for r in rows], lambda k, i: ('white' if min(i, 11 - i) == 0 and k < len(edge) else 'coatd' if k == n - 2 else 'coat'), (None, 'coatd')); out = shut_of(g)
    for m in (1, -1):
        f = lambda ps: [(m * x, y) for x, y in ps]
        plate(g, 'coatl', f([(.004, 1.104), (.034, 1.215), (.056, 1.330), (.064, 1.392), (.122, 1.398), (.112, 1.352), (.150, 1.322), (.096, 1.214)]), out, .012, 'coatd', open_=(0, 1, 2, 3))
        plate(g, 'coatk', f([(.092, .990), (.094, .951), (.196, .951), (.193, .990)]), out, .005, open_=(0, 1, 2, 3)); plate(g, 'coatl', f([(.088, 1.010), (.090, .962), (.194, .962), (.190, 1.010)]), out, .015, 'coatd')
    for y in (1.070, .975): square(g, .022, y, .014, out, 'metal', .014)
    turned(g, *scaled(COLLAR, .92, -.008), 'white', 'whited')
    turned(g, [(.066, 1.396, .118), (.104, 1.480, .012), (.082, 1.496, -.074), (0, 1.501, -.104)], [(.116, 1.380, .136), (.154, 1.440, .014), (.116, 1.446, -.112), (0, 1.446, -.140)], [(.060, 1.390, .100), (.092, 1.448, .010), (.070, 1.456, -.068), (0, 1.458, -.092)]); return g
def long_arm(rows, mats='coat'): return arm_of(upper(rows, mats))
def long_fore(rows, mats): return fore_of(lower(rows, mats))
ELBOW_IN, ELBOW_ON = [(1.142, .096, .112, -.004), (1.098, .076, .088, -.004)], (1.190, .062, .072, -.004)
def jacket():
    g = Geo(); n = push(NECKLINE, 1.06, .010); n[0] = (0, 1.404, .124)
    body(g, [n, YOKE, sec(1.330, .216, .149, .001, .010, -.050), sec(1.215, .188, .150, .003), sec(1.075, .194, .162, .004, 0, .02), sec(.965, .214, .176, 0), sec(.942, .200, .162, 0), sec(.884, .198, .160, 0)], lambda k, i: 'coatk' if k == 6 else 'coatd' if k == 5 else 'coat', 'coatk'); out = shut_of(g)
    # The stand of the collar, open in front, its rim darker.
    f = lambda y, a, b, c=0: [(.007, y - .010, c + b), (.62 * a, y, c + .84 * b), (a, y + .012, c + .1), (a * .74, y + .016, c - .80 * b), (0, y + .016, c - b)]
    lo, hi, hi2, lo2 = f(1.412, .108, .122), f(1.488, .100, .112), f(1.488, .088, .098), f(1.420, .090, .100)
    for r in (lo, hi, hi2, lo2): r[2] = (r[2][0], r[2][1], .012)
    rows = [flip(r[:-1]) + list(reversed(r)) for r in (lo, hi, hi2, lo2)]
    for k, (a, b) in enumerate(zip(rows, rows[1:])):
        for i in range(len(a) - 1): q = (a[i], a[i + 1], b[i + 1], b[i]); c = mid(q); facet(g, q, ('coat', 'coatl', 'coatk')[k], c + (Vector((-c.x, 0, -c.z)).normalized() * .3 if k == 0 else Vector((0, -.3, 0)) if k == 1 else Vector((c.x, 0, c.z)).normalized() * .3))
    for m in (1, -1): poly(g, 'coatk', [(m * r[0][0], r[0][1], r[0][2]) for r in (lo, hi, hi2, lo2)], out=(-m, 0, .3))
    plate(g, 'zip', [(-.008, .886), (.008, .886), (.008, 1.384), (-.008, 1.384)], out, .009, open_=(0, 2)); plate(g, 'zip', [(-.018, 1.330), (.018, 1.330), (.011, 1.372), (-.011, 1.372)], out, .020)
    for ps in two([(.092, 1.092), (.118, 1.104), (.176, .984), (.150, .972)]): plate(g, 'coatk', ps, out, .010)
    return g
def jumper():
    g = Geo(); body(g, [NECKLINE, YOKE, sec(1.345, .214, .144, .001), sec(1.268, .192, .152, .004), sec(1.160, .186, .155, .004), sec(.968, .212, .172, 0), sec(.944, .198, .160, 0), sec(.878, .196, .158, 0)], lambda k, i: 'stripe' if k == 3 else 'coatd' if k >= 5 else 'coat'); crew(g, NECKLINE, 'coatd', .016, 1.14); return g
def coat():
    g = Geo(); n = push(NECKLINE, 1.03, -.004)
    body(g, split([n, YOKE, sec(1.330, .222, .154, .001, .010, -.040), sec(1.230, .194, .160, .004), sec(1.090, .184, .158, .001), sec(1.015, .184, .160, 0), sec(.930, .212, .180, -.004), sec(.872, .214, .182, -.004)], (.064, .058, .040, .004)), lambda k, i: 'inset' if k < 3 and min(i, 11 - i) == 0 else 'coat', 'coatd'); out = shut_of(g)
    # Two lapels, the one from his left over the other, down to the belt.
    plate(g, 'coatl', [(-.062, 1.390), (-.130, 1.392), (-.166, 1.302), (-.040, 1.200), (.004, 1.262)], out, .013, 'coatd', open_=(4,)); plate(g, 'coatl', [(-.086, 1.112), (.004, 1.268), (.062, 1.390), (.128, 1.392), (.118, 1.350), (.170, 1.302)], out, .020, 'coatd', open_=(0,))
    turned(g, [(.070, 1.404, .124), (.112, 1.492, .012), (.088, 1.510, -.078), (0, 1.516, -.110)], [(.140, 1.372, .138), (.174, 1.446, .016), (.128, 1.446, -.124), (0, 1.444, -.152)], [(.060, 1.396, .100), (.094, 1.450, .010), (.070, 1.458, -.068), (0, 1.460, -.092)], 'coatl')
    belt = [both(sec(y, a, b)) for y, a, b in ((1.092, .184, .159), (1.090, .196, .171), (1.018, .196, .172))]; sweep(g, belt, lambda k, i: 'coatl' if k == 1 else 'coatd'); buckle(g, 1.004, 1.104, .046, .184)
    rear = shut_of(g, True); plate(g, 'coat', [(-.200, 1.372), (-.168, 1.236), (0, 1.230), (.168, 1.236), (.200, 1.372)], rear, .014, 'coatd', open_=(0, 3, 4)); return g
def flap():
    """The left half of the coat below the belt, about the middle of the hips."""
    g = Geo(); H = lambda y, a, b, c, front=0: [(-front, y, c + b), (.50 * a, y, c + .96 * b), (.90 * a, y, c + .52 * b), (a, y, c - .1 * b), (.62 * a, y, c - .90 * b), (0, y, c - b)]
    rows = [H(.965, .180, .150, 0), H(.880, .208, .176, -.004), H(.755, .236, .192, -.006, .012), H(.430, .284, .222, 0, .020)]
    sweep(g, rows, 'coat', (None, 'coatd'), closed=False)
    for a, b in zip(rows, rows[1:]): facet_in(g, (a[0], a[-1], b[-1], b[0]), 'coatd')
    out = shut_of(g); plate(g, 'coatl', [(.092, .905), (.152, .925), (.216, .792), (.160, .766)], out, .012, 'coatd')
    return g
def tail():
    """The loose end of the coat's belt, on its left half only."""
    g = Geo(); P = [(.012, .990, .182), (.076, .990, .178), (.088, .860, .190), (.092, .700, .206), (.016, .700, .210), (.014, .860, .194)]; c = (.05, .85, .15)
    for q in ((0, 1, 2, 5), (5, 2, 3, 4)): facet(g, [P[i] for i in q], 'coatl', c)
    b = [(x, y, z - .022) for x, y, z in P]
    for i in range(1, 6): j = (i + 1) % 6; poly(g, 'coatd', (P[i], P[j], b[j], b[i]), away=c)
    return g
def facet_in(g, q, mat): c = mid(q); facet(g, q, mat, c + Vector((.3, 0, 0)))
def blazer_w():
    """Hers hangs open over a white top, its corners cut round. What shows below the top is as the skirt or the trousers."""
    g = Geo(); n = push(NECKLINE, 1.05, 0); rows = [n, YOKE, sec(1.330, .218, .150, .001, .010, -.030), sec(1.215, .190, .152, .004), sec(1.085, .186, .154, .003), sec(.965, .206, .166, 0), sec(.900, .218, .174, 0), sec(.866, .222, .176, 0), sec(.858, .214, .166, 0)]
    e = (.066, .072, .066, .054, .038, .046, .064); last = len(rows)
    rows = split(rows, e, {last - 2: (.112, 0, -.004), last - 1: (.112, 0, -.004)})
    sweep(g, [both(r) for r in rows], lambda k, i: ('white' if k < 4 else 'under') if min(i, 11 - i) == 0 else 'coatd' if k == last - 2 else 'coat', (None, 'coatd')); out = shut_of(g)
    for m in (1, -1):
        f = lambda ps: [(m * x, y) for x, y in ps]
        plate(g, 'coatl', f([(.038, 1.085), (.055, 1.215), (.067, 1.330), (.074, 1.392), (.128, 1.398), (.118, 1.352), (.154, 1.322), (.104, 1.214)]), out, .012, 'coatd', open_=(0, 1, 2, 3))
        plate(g, 'coatk', f([(.096, 1.000), (.098, .955), (.198, .955), (.195, 1.000)]), out, .005, open_=(0, 1, 2, 3)); plate(g, 'coatl', f([(.092, 1.014), (.094, .966), (.196, .966), (.192, 1.014)]), out, .014, 'coatd')
    crew(g, NECKLINE, 'whited', .010)
    turned(g, [(.074, 1.396, .112), (.106, 1.478, .012), (.084, 1.492, -.074), (0, 1.497, -.104)], [(.122, 1.380, .132), (.156, 1.440, .014), (.116, 1.446, -.112), (0, 1.446, -.140)], [(.068, 1.390, .096), (.092, 1.448, .010), (.070, 1.456, -.068), (0, 1.458, -.092)]); return g
def crop_w():
    g = Geo(); body(g, [NECKLINE, YOKE, sec(1.330, .210, .146, .001, .010, -.050), sec(1.190, .186, .146, .003), sec(1.094, .200, .154), sec(1.080, .192, .146)], lambda k, i: 'coatd' if k == 4 else 'coat'); crew(g, NECKLINE); return g
def overall():
    g = Geo(); n = [(0, 1.369, .127)] + NECKLINE[1:]
    body(g, [n, [(0, 1.345, .134)] + YOKE[1:], sec(1.330, .216, .147, .001, .010, -.050), sec(1.215, .186, .150, .003), sec(1.080, .180, .148, 0), sec(.985, .184, .150, 0), sec(.905, .208, .166, -.004), sec(.868, .200, .158, -.004)], 'coat', 'coat'); out = shut_of(g)
    plate(g, 'coatl', [(-.013, 1.060), (.013, 1.060), (.013, 1.352), (-.013, 1.352)], out, .007, 'coatd', open_=(0, 2))
    for y in (1.310, 1.210, 1.110): square(g, 0, y, .013, out, 'metal', .015)
    for m in (1, -1):
        f = lambda ps: [(m * x, y) for x, y in ps]
        plate(g, 'coatd', f([(.052, 1.290), (.056, 1.172), (.164, 1.172), (.166, 1.290)]), out, .005, open_=(0, 1, 2, 3)); plate(g, 'coatl', f([(.046, 1.300), (.050, 1.250), (.172, 1.250), (.174, 1.300)]), out, .014, 'coatd')
    turned(g, *COLLAR)
    sweep(g, [both(sec(y, a, b)) for y, a, b in ((1.058, .181, .149), (1.056, .191, .160), (.996, .191, .160), (.994, .182, .150))], lambda k, i: 'coatd'); buckle(g, .990, 1.062, .040, .172); return g
def gown():
    """The dress above the hips; its skirt is `skirt8`."""
    g = Geo(); body(g, [NECKLINE, YOKE, sec(1.330, .210, .146, .001, .010, -.050), sec(1.215, .178, .145, .003), sec(1.086, .166, .138, 0), sec(.985, .180, .148, 0)], 'coat', None); crew(g, NECKLINE)
    belt(g, 1.090, 1.032, .168, .140); return g
def belt(g, y0, y1, a, b): sweep(g, [both(sec(y, a + d, b + d)) for y, d in ((y0, -.002), (y0 - .002, .009), (y1 + .002, .009), (y1, -.002))], lambda k, i: 'belt'); buckle(g, y1 - .012, y0 + .012, .052, b + .016, 'gold', 'belt', .015)
# What shows between a cropped top and the legs.
def waist():
    g = Geo(); sweep(g, [both(sec(*r)) for r in ((1.090, .150, .124), (1.088, .160, .134), (1.044, .164, .136), (1.040, .158, .130), (.965, .186, .148, -.002), (.895, .203, .158, -.004), (.866, .196, .150, -.004))], lambda k, i: 'lowd' if k in (0, 2) else 'lowl' if k == 1 else 'low', (None, 'lowd')); return g

# ----------------------------------------------------------------------------------------------------- skirts, in the frame of the body
def pleated():
    """Ten pleats: a broad face, a narrow dark return."""
    g = Geo(); rows = []
    for y, a, b, c, deep in ((1.040, .160, .132, 0, .003), (.912, .186, .148, -.002, .004), (.872, .216, .172, -.004, .014), (.690, .288, .216, 0, .028)):
        r = []
        for i in range(10):
            for t, d in ((0, 0), (27, 0), (31, deep)): w = math.radians(36 * i + t - 13); r.append(((a - d) * math.sin(w), y, c + (b - d) * math.cos(w)))
        rows.append(r)
    for a, b in zip(rows, rows[1:]):
        for i in range(30): j = (i + 1) % 30; facet(g, (a[i], a[j], b[j], b[i]), 'low' if i % 3 == 0 else 'lowd', (0, (a[i][1] + b[i][1]) / 2, 0))
    poly(g, 'lowd', [(x, y + .004, z) for x, y, z in rows[-1][::3]], out=(0, -1, 0)); return g
def skirt_band(): g = Geo(); sweep(g, [both(sec(*r)) for r in ((1.090, .148, .122), (1.088, .160, .134), (1.042, .165, .137), (1.038, .158, .130))], lambda k, i: 'lowl' if k == 1 else 'lowd'); return g
def panels(rows, n=12, mat='low', dark='lowd', turn=.5):
    """A skirt of broad panels, the ones beside the front darker."""
    g = Geo(); R = [[(a * math.sin(w), y, c + b * math.cos(w)) for w in (2 * math.pi * (i + turn) / n for i in range(n))] for y, a, b, c in rows]
    for k, (a, b) in enumerate(zip(R, R[1:])):
        for i in range(n): j = (i + 1) % n; facet(g, (a[i], a[j], b[j], b[i]), mat if (i + 1) % 4 else mat + 'm', (0, (a[i][1] + b[i][1]) / 2, 0))
    poly(g, dark, [(x * .985, y + .006, z * .985) for x, y, z in R[-1]], out=(0, -1, 0))
    return g
def skirt_long(): return panels([(1.040, .160, .132, 0), (.912, .188, .150, -.002), (.872, .216, .172, -.005), (.760, .240, .184, -.005), (.440, .284, .210, 0), (.395, .292, .214, 0), (.320, .304, .222, 0), (.180, .322, .234, 0)])
def skirt_hem(): return panels([(.640, .254, .192, -.003), (.440, .284, .210, 0), (.395, .292, .214, 0), (.180, .322, .234, 0)])     # what the long coat leaves of it
def skirt_gown(): return panels([(1.034, .168, .140, 0), (.912, .204, .163, -.003), (.876, .220, .176, -.005), (.780, .242, .184, -.006), (.500, .302, .224, 0)], 12, 'coat', 'coatd')

# ---------------------------------------------------------------------------------------------------------------------- legs
KNEE_IN = leg(.448, .058, .068, .002)
def chino():
    g = Geo(); sweep(g, SEAT + [leg(.660, .108, .137, .001), leg(.560, .104, .128, .004), leg(.496, .090, .112, .004), KNEE_IN], lambda k, i: 'under' if k == 0 else 'lowd' if k == 4 else 'low', ('under', 'low'))
    return thigh_of(g)
def chino_shin():
    g = Geo(); sweep(g, [leg(.556, .056, .064), leg(.494, .092, .116, .004), leg(.419, .114, .138, -.008), leg(.262, .088, .108, -.012), leg(.214, .100, .118, -.014), leg(.156, .076, .090, -.022), leg(.108, .054, .062, -.034)], lambda k, i: 'lowd' if k in (3, 5) else 'low', ('low', None)); return shin_of(g)
def shorts():
    g = Geo(); sweep(g, SEAT + [leg(.690, .112, .146, .001), leg(.540, .116, .146, .003), leg(.514, .114, .144, .003), leg(.512, .080, .096, .003)], lambda k, i: 'lowd' if k > 3 else 'low', ('low', 'lowd'))
    for mat, z, rows in (('low', .090, ((.224, .800), (.238, .775), (.250, .640), (.240, .622))), ('lowl', .097, ((.222, .824), (.232, .818), (.257, .776), (.245, .766)))):
        sweep(g, [[(x, y, z), (x, y, -z), (.150, y, -z), (.150, y, z)] for x, y in rows], mat, (mat, 'lowd'))
    sweep(g, [leg(.560, .078, .092, .006), leg(.495, .076, .088, .006), leg(.452, .058, .066, .004)], 'skin', (None, 'skin')); return thigh_of(g)
def jeans():
    g = Geo(); sweep(g, SEAT[:1] + [leg(.885, .086, .134, -.004, -.006), leg(.800, .106, .146, -.004, -.004), leg(.495, .097, .124, .005), KNEE_IN], lambda k, i: 'under' if k == 0 else 'low', ('under', 'low')); return thigh_of(g)
def jeans_shin():
    g = Geo(); sweep(g, [leg(.556, .058, .066), leg(.495, .096, .123, .005), leg(.397, .098, .125, -.006), leg(.132, .097, .118, -.010), leg(.131, .086, .106, -.010), leg(.150, .080, .098, -.010)], lambda k, i: 'lowd' if k > 2 else 'low', ('low', 'lowd')); return shin_of(g)
def bare_thigh():
    g = Geo(); sweep(g, [leg(.945, .060, .078), leg(.870, .080, .122, -.006, .004), leg(.770, .093, .126, -.002, .010), leg(.590, .084, .102, .004), leg(.495, .077, .089, .006), leg(.448, .058, .066, .004)], lambda k, i: 'under' if k < 2 else 'upper', ('under', 'upper')); return thigh_of(g)
def bare_shin():
    g = Geo(); sweep(g, [leg(.552, .058, .066), leg(.495, .078, .090, .008), leg(.405, .092, .107, -.011), leg(.235, .062, .073, -.012), leg(.130, .054, .062, -.012), leg(.075, .050, .058, -.010)], lambda k, i: 'skin' if k > 2 else 'upper', ('upper', None)); return shin_of(g)
def sock():
    g = Geo(); b = [(.448, .092, .106, 0), (.405, .099, .114, -.011), (.235, .069, .080, -.012), (.110, .060, .068, -.012)]; sweep(g, [leg(*r) for r in b], 'sock', ('sock', None))
    for y, a, d, c in ((.436, .098, .112, -.003), (.412, .1015, .1165, -.009)): sweep(g, [leg(y + .008, a, d, c), leg(y - .008, a + .001, d + .001, c)], 'stripe', ('stripe', 'stripe'))
    return shin_of(g)
def suit_leg():
    g = Geo(); sweep(g, SEAT + [leg(.655, .112, .143, .001), leg(.560, .108, .134, .004), leg(.496, .094, .120, .005), KNEE_IN], 'coat', ('coat', 'coat')); return thigh_of(g)
def suit_shin():
    g = Geo(); sweep(g, [leg(.556, .058, .066), leg(.494, .095, .122, .005), leg(.390, .114, .140, -.008), leg(.222, .086, .104, -.014), leg(.220, .094, .112, -.016), leg(.152, .090, .106, -.018), leg(.150, .066, .078, -.024), leg(.108, .054, .062, -.034)], lambda k, i: 'coatl' if k == 4 else 'coatd' if k in (3, 5, 6) else 'coat', ('coat', None)); return shin_of(g)

# --------------------------------------------------------------------------------------------------------------------- shoes
FOOT = .143
def side(plan, y, f=1): return [(FOOT + x * f, y, z) for x, z in plan] + [(FOOT - x * f, y, z) for x, z in reversed(plan)]
def across(z, w0, y0, w1, y1, z1=None): z1 = z if z1 is None else z1; return [(FOOT + w0, y0, z), (FOOT + w1, y1, z1), (FOOT - w1, y1, z1), (FOOT - w0, y0, z)]
SOLE = [(.063, .2270), (.090, .1880), (.095, .1080), (.076, .0050), (.080, -.1000), (.063, -.1310)]
def heeled(g, mat, plan=SOLE, top=.046, heel=-.034, ball_=.050, high=.018):
    """A sole with a heel block and a low arch."""
    sweep(g, [side(plan, high), side(plan, top)], mat, (mat, mat))
    h = [(.076, heel), (.080, -.1000), (.063, -.1310)]; sweep(g, [side(h, 0), side(h, high)], mat, (mat, None)); f = [(.063, .2270), (.090, .1880), (.093, .1080), (.084, ball_)]; sweep(g, [side(f, 0), side(f, high)], mat, (mat, None))
def laces(g, mat, a, b, ts, w0, w1):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); up = Vector((0, -d.z, d.y))
    for t in ts:
        m = a + (b - a) * t; w = w0 + (w1 - w0) * t; q = []
        for s, h in ((-.0085, -.004), (-.0085, .0075), (.0085, .0005)): v = m + d * s + up * h; q.append((v.y, v.z))
        sweep(g, [[(FOOT + x, y - e, z) for y, z in q] for x, e in ((-w - .010, .016), (-w, 0), (w, 0), (w + .010, .016))], mat, closed=False)
def derby():
    g = Geo(); heeled(g, 'shoek')
    sweep(g, [across(.218, .054, .045, .030, .060, .210), across(.180, .084, .045, .050, .086, .176), across(.110, .088, .045, .048, .116, .108), across(.062, .080, .045, .040, .162, .058), across(.020, .072, .045, .050, .140, .020), across(-.055, .073, .045, .056, .130, -.055), across(-.122, .056, .045, .044, .146, -.116)], 'shoe', ('shoe', 'shoed'))
    laces(g, 'shoek', (0, .092, .166), (0, .164, .060), (.42, .66, .88), .046, .040); return shin_of(g)
def boot():
    g = Geo(); heeled(g, 'shoek')
    sweep(g, [across(.220, .058, .044, .034, .062, .212), across(.182, .088, .044, .056, .088, .176), across(.114, .092, .044, .052, .110, .110), across(.066, .084, .044, .048, .150, .064)], 'shoe', ('shoe', None))
    P = lambda y, w, z0, z1: [(FOOT + x, y, z) for x, z in ((w * .55, z0), (w, z0 - .030), (w, z1 + .030), (w * .6, z1), (-w * .6, z1), (-w, z1 + .030), (-w, z0 - .030), (-w * .55, z0))]
    sweep(g, [P(.044, .080, .068, -.124), P(.140, .078, .070, -.112), P(.222, .072, .052, -.098)], lambda k, i: 'shoed' if i in (1, 5) and k else 'shoe', (None, 'shoed'))
    sweep(g, [[(FOOT + x, y, z) for x, z in ((-.018, z0), (.018, z0), (.018, z0 - .010), (-.018, z0 - .010))] for y, z0 in ((.190, -.096), (.254, -.100))], 'shoed', (None, 'shoed')); return shin_of(g)
def pump():
    """A block heel: the sole slopes from the heel to the ball, the instep is bare."""
    g = Geo(); T = [(-.121, .052, .084), (-.085, .068, .080), (.000, .062, .052), (.072, .080, .016), (.129, .088, .010), (.192, .080, .010), (.220, .050, .012)]     # z, half width, the underside
    lo = [[(FOOT + w, y, z), (FOOT - w, y, z)] for z, w, y in T]; n = len(T)
    ring = lambda up, f: [(FOOT + w * f, y + up, z) for z, w, y in T] + [(FOOT - w * f, y + up, z) for z, w, y in reversed(T)]
    sweep(g, [ring(-.010, 1), ring(.012, 1.02)], 'shoek'); a = ring(-.010, 1)
    for i in range(n - 1): poly(g, 'shoek', (a[i], a[i + 1], a[2 * n - 2 - i], a[2 * n - 1 - i]), out=(0, -1, 0))
    U = [(.058, .74), (.052, .84), (.034, .95), (.030, .96), (.052, .74), (.040, .60), (.024, .50)]; up = [(FOOT + w * f, y + .012 + h, z - (.012 if k == 6 else 0)) for k, ((z, w, y), (h, f)) in enumerate(zip(T, U))]; up = up + [(2 * FOOT - x, y, z) for x, y, z in reversed(up)]; base = ring(.012, 1.0)
    for i in range(2 * n): j = (i + 1) % (2 * n); facet(g, (base[i], base[j], up[j], up[i]), 'shoe', (FOOT, .03, .05))
    for i in (4, 5): poly(g, 'shoe', (up[i], up[i + 1], up[2 * n - 2 - i], up[2 * n - 1 - i]), out=(0, 1, .2))
    b = [(.054, -.040), (.056, -.080), (.044, -.112)]; sweep(g, [side(b, 0), side(b, .076)], 'shoek', ('shoek', None))
    sweep(g, [[(FOOT + x, y, z) for x, z in ((.044, .130), (.060, .060), (.050, -.060), (.030, -.104), (-.030, -.104), (-.050, -.060), (-.060, .060), (-.044, .130))] for y in (.050,)] + [[(FOOT + x, y, z) for x, y, z in ((.030, .066, .134), (.050, .098, .066), (.050, .150, -.030), (.030, .150, -.094), (-.030, .150, -.094), (-.050, .150, -.030), (-.050, .098, .066), (-.030, .066, .134))], [(FOOT + x, y, z) for x, y, z in ((.026, .150, .036), (.048, .170, .010), (.048, .190, -.040), (.028, .190, -.078), (-.028, .190, -.078), (-.048, .190, -.040), (-.048, .170, .010), (-.026, .150, .036))]], 'skin', (None, 'skin')); return shin_of(g)
def sandal():
    g = Geo(); plan = [(.062, .2280), (.094, .1920), (.098, .1180), (.080, .0200), (.082, -.0900), (.062, -.1270)]; sweep(g, [side(plan, 0), side(plan, .038)], 'sole', ('sole', 'sole'))
    sweep(g, [across(.206, .058, .036, .050, .054, .196), across(.140, .078, .036, .062, .076), across(.060, .064, .036, .050, .108), across(-.010, .056, .036, .046, .160), across(-.090, .050, .036, .040, .150, -.084)], 'skin', ('skin', 'skin'))
    for z0, z1, w, y0, y1 in ((.186, .124, .086, .070, .090), (.074, .012, .076, .112, .152)): sweep(g, [[(FOOT + x, y + e, z0), (FOOT + x, y2 + e, z1), (FOOT + x * .9, y2 - .012, z1), (FOOT + x * .9, y - .012, z0)] for x, y, y2, e in ((w, .038, .038, 0), (w * .74, y0, y1, 0), (-w * .74, y0, y1, 0), (-w, .038, .038, 0))], 'shoe', ('shoe', 'shoe'))
    sl = [(.066, .085, .030), (.060, .112, -.070), (.034, .128, -.106), (-.034, .128, -.106), (-.060, .112, -.070), (-.066, .085, .030)]
    for (x0, y0, z0), (x1, y1, z1) in zip(sl, sl[1:]): poly(g, 'shoe', ((FOOT + x0, y0 - .015, z0), (FOOT + x1, y1 - .015, z1), (FOOT + x1, y1 + .015, z1), (FOOT + x0, y0 + .015, z0)), away=(FOOT, .11, -.02))
    return shin_of(g)

# ------------------------------------------------------------------------------------------------------------------ all of it
def wear():
    """{name: Geo}: the slot and its number in public/appearance.js."""
    out = dict(torso0=torso(), arm0=arm(), fore0=fore(), hand=hand(), thigh0=thigh(), shin0=shin(), shoe0=shoe())
    out.update(torso1=tee(), torso2=tee(True), torso3=vest(), torso4=shirt(), torso5=blazer(), torso6=jacket(), torso7=jumper(), torso8=gown(), torso9=coat(), torso10=overall(), waist=waist(), flap9=flap(), tail9=tail())
    out.update(arm1=tee_arm(), arm3=bare_arm(), fore3=bare_fore(), arm4=shirt_arm())
    k = lambda at, mat: lambda k, i: mat if k in at else 'coat'
    out.update(arm5=long_arm([(1.360, .068, .108, -.004), (1.215, .086, .100, 0)] + ELBOW_IN), fore5=long_fore([ELBOW_ON, (1.145, .092, .100, 0), (1.080, .092, .100, .004), (.905, .073, .084, .004), (.904, .064, .072, .004), (.884, .062, .070, .004)], lambda k, i: 'white' if k == 4 else 'coatd' if k == 3 else 'coat'))
    out.update(arm6=long_arm([(1.360, .068, .110, -.004), (1.215, .096, .108, 0)] + ELBOW_IN), fore6=long_fore([ELBOW_ON, (1.145, .092, .106, 0), (1.055, .106, .112, .004), (.950, .084, .092, .005), (.940, .076, .084, .005), (.884, .068, .076, .004)], k((4,), 'coatk')))
    out.update(arm7=long_arm([(1.360, .068, .108, -.004), (1.262, .090, .108, 0), (1.160, .097, .111, 0)] + ELBOW_IN[1:], lambda k, i: 'stripe' if k == 2 else 'coat'), fore7=long_fore([ELBOW_ON, (1.145, .092, .106, 0), (1.050, .102, .109, .004), (.948, .086, .094, .004), (.940, .076, .084, .004), (.880, .068, .076, .004)], k((3, 4), 'coatd')))
    out.update(arm9=long_arm([(1.360, .068, .114, -.004), (1.210, .093, .110, 0)] + ELBOW_IN), fore9=long_fore([ELBOW_ON, (1.145, .093, .106, 0), (1.060, .101, .113, .005), (.954, .084, .094, .005), (.950, .098, .108, .005), (.884, .094, .102, .004), (.880, .066, .074, .004)], lambda k, i: 'coatl' if k == 4 else 'coatd' if k in (3, 5) else 'coat'))
    out.update(fore10=long_fore([ELBOW_ON, (1.145, .094, .108, 0), (1.070, .101, .111, .005), (.952, .082, .092, .005), (.950, .092, .102, .005), (.886, .086, .096, .004), (.882, .064, .072, .004)], lambda k, i: 'coatl' if k == 4 else 'coatd' if k in (3, 5) else 'coat'))
    out.update(band=skirt_band(), skirt3=pleated(), skirt4=skirt_long(), hem4=skirt_hem(), skirt8=skirt_gown(), thigh1=chino(), shin1=chino_shin(), thigh2=shorts(), thigh3=bare_thigh(), shin3=bare_shin(), sock=sock(), thigh10=suit_leg(), shin10=suit_shin())
    out.update(torso2w=crop_w(), torso5w=blazer_w(), thigh0w=jeans(), shin0w=jeans_shin())
    out.update(shoe1=derby(), shoe2=boot(), shoe3=pump(), shoe4=sandal()); return out
