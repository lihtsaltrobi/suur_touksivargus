# B2131: the cube of the rich ('Kuubik', the made-up "Merisiga Kuubik"), after photographs of the best-known one since 2018: flat upright glass on a flat
# upright body, a level bonnet with the turn lamps standing on the wings like two eyes on a frog, round lamps in rings, a grille of upright bars, hinges and
# gutters one can see, a dark rail along the doors, broad arches, pipes under the doors, the spare wheel in a round cover on the tail.
# No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kuubik.py -- --out public/models/kuubik.glb [--renders .debug/r]
# The real one: 4.881 m long with the spare wheel, 1.984 wide, 1.969 high, wheelbase 2.89.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modern import *

def front(s, surf, g, n, c):
    y = n.NOSE + .012; G = mirror_pts([(.300, .800), (.440, .865), (.440, 1.020), (.400, 1.085)]); face(surf, g, 1, G, 'black', .008); rim(surf, g, 1, G, .026, .024, 'chrome', both=False)
    for i in range(-6, 7): x = i * .062; lo = .800 + max(0, abs(x) - .300) * .46 + .012; slab(g, [[(x - .010, y + .004, z), (x + .010, y + .004, z), (x + .004, y + .034, z), (x - .004, y + .034, z)] for z in (lo, 1.072 - max(0, abs(x) - .36) * .6)], 'chrome')
    face(surf, g, 1, [(.470, .800), (.800, .800), (.800, 1.085), (.470, 1.085)], 'black', .006); eyes(surf, g, .640, .945, .132, .022, 1, 2, .014, hood='black', bezel='chrome', back=.05, seg=18)
    for m in (1, -1):                                       # the turn lamps on the wings
        slab(g, [[(m * .640, 2.06, 1.135), (m * .800, 2.06, 1.135), (m * .795, 2.06, 1.180), (m * .650, 2.06, 1.180)], [(m * .640, 1.92, 1.140), (m * .800, 1.92, 1.140), (m * .780, 1.90, 1.205), (m * .660, 1.90, 1.205)], [(m * .660, 1.74, 1.150), (m * .780, 1.74, 1.150), (m * .760, 1.74, 1.190), (m * .680, 1.74, 1.190)]], 'paint')
        g.face([g.add(v) for v in ((m * .652, 2.066, 1.140), (m * .790, 2.066, 1.140), (m * .787, 2.066, 1.180), (m * .656, 2.066, 1.180))], 'amber', out=(0, 1, 0))
    path = [(.560, 2.255), (.800, 2.225), (.930, 2.130), (.955, 1.990)]; bumper(g, 1, path, .430, .735, ('paint', 'black'), [(-.10, 0, 0), (-.01, .02, 0), (0, .10, 0), (0, .90, 0), (-.015, .98, 0), (-.12, 1, 0)])
    for x0, x1, m, a in ((0, .400, 1, 0), (.480, .760, 1, .024), (-.760, -.480, 1, .024)):
        v = 2.262; q = lambda x: v - max(0, abs(x) - .56) * .125; g.face([g.add(p) for p in (((x0 if a else -x1), q(x0 if a else x1), .485), (x1, q(x1), .485), (x1, q(x1), .640), ((x0 if a else -x1), q(x0 if a else x1), .640))], 'black', out=(0, 1, 0))
    for z in (.520, .560, .600): g.face([g.add(p) for p in ((-.38, 2.268, z - .005), (.38, 2.268, z - .005), (.38, 2.268, z + .005), (-.38, 2.268, z + .005))], 'hub', out=(0, 1, 0))
    for m in (1, -1): slab(g, [[(m * x, w - .03, .440), (m * x, w + .012, .440), (m * x, w + .012, .462), (m * x, w - .03, .462)] for x, w in ((.02, 2.255), (.55, 2.255), (.79, 2.226))], 'chrome')
    plate(g, 2.276, 1, .640); under(g, .60, 1.95, 1.75, .335, .46)
    lid(surf, g, [(.560, 2.08), (.585, 1.60), (.600, 1.06)]); across(surf, g, 1, [(-.80, 1.105), (.80, 1.105)], .010); screens(s, surf, g, n, 'black', .016)
    line(surf, g, [(.300, 2.02, 3), (.320, 1.60, 3), (.330, 1.12, 3)], DOWN, .016, 'paint', .014)

def flares(g, n, x):
    """Broad square arches that stand out of the flank at x."""
    for c, r in ((n.AXLE, n.ARCH_R['front']), (-n.AXLE, n.ARCH_R['rear'])):
        a = math.asin((.500 - n.TYRE_R) / r)
        for m in (1, -1):
            rows = [[g.add((m * u, c + math.cos(t) * q, n.TYRE_R + math.sin(t) * q)) for u, q in ((x - .012, r + .066), (x + .042, r + .058), (x + .052, r + .040), (x + .052, r - .006), (x - .060, r - .006))] for t in (a + (math.pi - 2 * a) * i / 12 for i in range(13))]
            for i, (p, q) in enumerate(zip(rows, rows[1:])):
                t = a + (math.pi - 2 * a) * (i + .5) / 12; o = Vector((0, math.cos(t), math.sin(t)))
                for k, way in enumerate((o, o * .7 + Vector((m, 0, 0)), Vector((m, 0, 0)), -o)): g.face((p[k], q[k], q[k + 1], p[k + 1]), 'paint', out=way)
            for e in (0, -1): g.face(rows[e], 'paint', out=(0, 0, -1))

def flank(s, surf, g, n, c):
    belt = s.c['ZS']; X = lambda y, z: surf.hit((3, y, z), SIDE)[0].x
    A, B = doors(s, surf, g, n, c, [(-.93, .560), (-.945, .650), (-1.040, .800), (-1.080, .900), (-1.080, 1.300)], .555, .012)
    kit.window_edge(s, g, stops(n), .024, .008, 'black'); pillar(surf, g, (B, belt(B)), (B - .012, 1.835), .085, 'paint', .007); pillar(surf, g, (B, 1.31), (B - .012, 1.835), .012, 'black', .010); pillar(surf, g, (-1.095, 1.31), (-1.100, 1.835), .125, 'paint', .007)
    strip(surf, g, [(1.96, .900), (-2.16, .900)], .062, 'black', .016); strip(surf, g, [(1.96, .900), (-2.16, .900)], .014, 'chrome', .024)       # the rail along the whole flank
    strip(surf, g, [(2.02, 1.160), (1.00, 1.215), (-2.18, 1.235)], .014, 'paint', .012); catch(surf, g, (B + .120, -.985), 1.125, 'paint', .080, .016, .026)
    for y in (A, B):                                        # the hinges stand on the doors
        for z in (.700, 1.110): x = X(y, z); [box(g, m * (x - .01), m * (x + .022), y - .035, y + .035, z - .026, z + .026, 'paint') for m in (1, -1)]
    for m in (1, -1):                                       # the gutter, the side pipes, the step
        slab(g, [[(m * (x + .012), v, z), (m * (x + .030), v, z + .004), (m * (x + .030), v, z + .024), (m * (x + .008), v, z + .024)] for x, v, z in ((.720, .600, 1.868), (.720, -2.140, 1.868))], 'black')
        slab(g, [[(m * p, v, q) for p, q in ((.800, .385), (.930, .385), (.935, .450), (.800, .450))] for v in (.930, -.930)], 'black')
        for v in (-.700, -.800):
            P = Geo(); kit.cylinder_x(P, 'chrome', .80, .975, v, .372, .040, 10); [setattr(p, 'x', p.x * m) for p in P.verts]; P.faces = [(tuple(reversed(f)) if m < 0 else f, k) for f, k in P.faces]; g.extend(P)
            c_ = [g.add((m * .977, v + .030 * math.cos(t), .372 + .030 * math.sin(t))) for t in (2 * math.pi * i / 8 for i in range(8))]; g.face(c_, 'black', out=(m, 0, 0))
    flares(g, n, .930)
    x = .560; kit.mirrors(g, s.c['WS'](x) - .010, x + .02, belt(x) + .130, .080, .098, ((.80, x + .06, belt(x) - .005), (.93, x + .05, belt(x) + .05)))

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, 1.330), (.480, 1.330), (.530, 1.370), (.515, 1.720), (.470, 1.765), (0, 1.775)], [(0, 1.260), (.800, 1.260), (.800, 1.360), (.770, 1.760), (.720, 1.900), (0, 1.940)], wiper=False)
    across(surf, g, -1, [(.655, 1.840), (.690, 1.240), (.690, .700), (0, .690)], .010); disc_at(g, 0, y - .200, 1.075, .340, -1, 'paint', 20, .022, (.365, 'chrome'), False); disc_at(g, 0, y - .196, 1.075, .360, -1, 'black', 20, 0, (.382, 'black'), False, .21)       # the cover of the spare wheel
    for z in (.800, 1.150, 1.600): band(surf, g, 'black', [((.700, -3.7, z - .030), (.700, -3.7, z + .030), BACK), ((.735, -3.7, z - .030), (.735, -3.7, z + .030), BACK)], .022)
    path = [(.580, -2.300), (.830, -2.285), (.935, -2.215), (.955, -2.060)]; bumper(g, -1, path, .455, .690, ('paint', 'black'), [(-.10, 0, 0), (-.01, .03, 0), (0, .12, 0), (0, .88, 0), (-.015, .97, 0), (-.12, 1, 0)])
    v = -2.303; quad = lambda x0, x1, z0, z1, mat, e: [g.face([g.add(p) for p in ((m * x0, v - e, z0), (m * x1, v - e + max(0, x1 - .58) * .06, z0), (m * x1, v - e + max(0, x1 - .58) * .06, z1), (m * x0, v - e, z1))], mat, out=(0, -1, 0)) for m in (1, -1)]
    quad(.480, .820, .515, .655, 'black', .002); quad(.490, .600, .525, .645, 'white', .008); quad(.608, .715, .525, .645, 'tail', .008); quad(.723, .812, .525, .645, 'amber', .008)
    plate(g, v - .010, -1, .530); under(g, .60, -1.95, -2.18, .36, .47); band(surf, g, 'tail', [((x, -3.7, 1.850), (x, -3.7, 1.872), BACK) for x in (-.14, .14)], .010)
    flaps(g, .857, (-1.880,), .27, .52)

def far(f, lod, n):
    y = f.quad(1, -.79, .79, .805, 1.080, 'black'); k = 8 if lod == 1 else 5; f.round(1, .640, .945, .120, 'head', k, y=y + .008); f.quad(1, -.40, .40, .830, 1.060, 'chrome', y=y + .006)
    f.bar(1, 2.255, 1.99, .930, .430, .735, 'paint', lod == 1); f.bar(-1, -2.300, -2.06, .930, .455, .690, 'paint', lod == 1); f.quad(-1, .608, .800, .520, .650, 'tail', y=-2.312); f.round(-1, 0, 1.075, .360, 'paint', 10 if lod == 1 else 6, both=False, y=-2.440)
    if lod == 1:
        f.quad(1, -.38, .38, .850, 1.040, 'black', y=y + .012); f.quad(1, -.74, .74, .490, .640, 'black', y=2.262); f.round(-1, 0, 1.075, .385, 'chrome', 10, both=False, y=-2.430); f.quad(-1, -.255, .255, .530, .630, 'white', y=-2.312); f.quad(1, -.255, .255, .640, .740, 'white', y=2.270)
        for z in (.900,): strip(f.surf, f.g, [(1.95, z), (-2.15, z)], .060, 'black', .012)

F = kit.Numbers(nose=2.115, tail=-2.225, screen=(.985, .640), window=(.850, -2.030, 1.5), lean=1.0, dip=.30, tumble=.17, keys=(-1.0, -2.045), round=(.045, .035), bow=.35,
    top=[(2.105, 1.140), (2.06, 1.165), (1.60, 1.212), (1.10, 1.250), (1.01, 1.262), (.655, 1.868), (.56, 1.922), (.40, 1.945), (0, 1.962), (-.80, 1.969), (-1.60, 1.962), (-2.05, 1.945), (-2.165, 1.925)],
    belt=[(2.105, 1.110), (1.60, 1.180), (.985, 1.235), (.850, 1.262), (0, 1.275), (-2.030, 1.285), (-2.20, 1.270)],
    glass=[(2.105, 1.125), (1.60, 1.195), (.985, 1.252), (.850, 1.280), (.830, 1.310), (.585, 1.780), (.540, 1.830), (-.60, 1.846), (-1.930, 1.840), (-1.975, 1.810), (-2.000, 1.320), (-2.030, 1.296), (-2.045, 1.826), (-2.150, 1.830)],
    half=[(2.115, .922), (1.445, .931), (0, .931), (-1.445, .931), (-2.225, .926)], shoulder=[(2.115, .035), (1.0, .050), (.850, .058), (0, .058), (-2.225, .058)],
    flat=[(2.115, .780), (1.20, .770), (.985, .765), (.640, .700), (0, .690), (-2.05, .690), (-2.225, .685)], drop=[(2.115, .006), (.985, .010), (.640, .022), (0, .030), (-2.225, .026)],
    nose_at=[(.40, .020), (.60, .008), (.75, 0), (1.05, .004), (1.12, .015)], tail_at=[(.42, .040), (.55, .006), (.70, 0), (1.25, .004), (1.60, .030), (1.85, .056), (1.95, .070)],
    more=dict(ZB=[(2.115, .455), (1.8, .430), (-1.8, .430), (-2.225, .465)], FLANK=((.020, 0), (.002, .20), (0, .50), (.002, .76), (.010, .95)), ARCH={'front': .045, 'rear': .045}, BULGE={'nose': .012, 'tail': .010}), front=front, rear=rear, flank=flank, far=far, extra=(6,), tips=(0, .03, .12), far_tips=(0, .06),
    wheel=lambda R: spokes(R, .71, 5, (.34, .24), (.026, .024), .055, 'seam'), show=0x5b6040)

if __name__ == '__main__': run('Kuubik', F)
