# B2132: the soldier of the woods ('Uisapaisa', the made-up "Uisapäisa 469"), after photographs of the best-known one of 1972-2003: a tub with flat
# sides, a bonnet that stands between two flat wings, round lamps in a flat pressed face, an upright windscreen in two halves, doors with thin steel
# frames on outside hinges, a canvas top with soft windows, the spare wheel on the tailgate, a straight channel for a bumper, high narrow wheels.
# No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/uisapaisa.py -- --out public/models/uisapaisa.glb [--renders .debug/r]
# The real one: 4.025 m long with its spare wheel, 1.785 wide, 2.015 high, wheelbase 2.38, tyres 215/90 R15.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    y = n.NOSE
    face(surf, g, 1, mirror_pts([(.430, .760), (.430, 1.110)]), 'paint', .012)
    for i in range(6): z = .800 + i * .054; band(surf, g, 'black', flat(1, [(.030, z - .015, z + .015), (.400, z - .015, z + .015)]), .017, 1, True)
    eyes(surf, g, .575, .965, .120, .020, 1, 0, .024, hood='paint', bezel='chrome', back=.05)
    disc_at(g, .775, y + .020, .985, .045, 1, 'amber', 8, .014, (.055, 'black'), deep=.05)
    across(surf, g, 1, [(-.68, 1.155), (.68, 1.155)], .010); across(surf, g, 1, [(.668, 1.12), (.672, .62)], .010)
    box(g, -.860, .860, y + .060, y + .105, .545, .665, 'black'); box(g, -.40, -.30, y - .05, y + .075, .56, .65, 'black'); box(g, .30, .40, y - .05, y + .075, .56, .65, 'black')
    for m in (1, -1): kit.slab(g, [[(m * x, v, z) for x, z in ((.590, .600), (.640, .600), (.640, .640), (.590, .640))] for v in (y + .10, y + .150)], 'black')   # the towing hooks
    plate(g, y + .110, 1, .555)
    screens(s, surf, g, n, None); on = lambda pts, w, mat, lift, both=False: line(surf, g, [(x, 2.0, z) for x, z in pts], (0, -1, 0), w, mat, lift, both=both)      # the upright screen in its frame
    a, b = s.c['ZT'](n.COWL), s.c['ZT'](n.WS_TOP); on([(-.70, a + .012), (.70, a + .012)], .030, 'black', .008); on([(-.68, b - .018), (.68, b - .018)], .050, 'paint', .010); on([(0, a + .02), (0, b)], .044, 'paint', .012)
    for x in (.42, -.24): on([(x, a + .015), (x - .20, a + .16)], .016, 'black', .014)
    band(surf, g, 'black', [((x, 1.16, 0), (x, 1.02, 0), DOWN) for x in (-.13, .13)], .010)          # the air flap ahead of the screen
    line(surf, g, [(0, 1.74, 3), (0, 1.24, 3)], DOWN, .030, 'paint', .014, both=False)
    for m in (1, -1): kit.slab(g, [[(m * .625, v, z) for v, z in ((1.40, 1.140), (1.34, 1.140), (1.34, 1.185), (1.40, 1.185))], [(m * .665, v, z) for v, z in ((1.40, 1.140), (1.34, 1.140), (1.34, 1.185), (1.40, 1.185))]], 'black')

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .010; Z = -.900
    line(surf, g, side([(A, 1.750), (A, .600), (A - .030, .565), (B + .02, .565), (B, .600), (B, 1.750)]), SIDE, .013)
    line(surf, g, side([(B - .004, .565), (-.660, .565), (-.740, .700), (-.850, .830), (Z, .870), (Z, 1.745)]), SIDE, .013)
    pillar(surf, g, (B, belt(B) - .01), (B, top(B)), .090, 'paint', .010); pillar(surf, g, (B, belt(B) - .01), (B, top(B)), .014, 'black', .015)
    pillar(surf, g, (A - .045, belt(A) - .01), (A - .075, top(A - .075)), .050, 'paint', .010); pillar(surf, g, (Z + .035, belt(Z)), (Z + .035, top(Z)), .055, 'paint', .010); pillar(surf, g, (.345, belt(.3) + .01), (.335, top(.33)), .022, 'black', .010)
    for a, b in ((A - .02, B + .02), (B - .02, Z + .02)): strip(surf, g, [(min(a, .515), top(min(a, .5)) - .012), (b, top(b) - .012)], .034, 'paint', .010); strip(surf, g, [(a, 1.215), (b, 1.215)], .030, 'paint', .012)
    for y in (A + .020, B - .012):
        for z in (.700, 1.080): band(surf, g, 'black', [((3, y + e, z - .035), (3, y + e, z + .035), SIDE) for e in (-.026, .026)], .022, 1, True)       # the hinges
    catch(surf, g, (B + .085, Z + .085), 1.120, 'black', .055, .013, .024)
    strip(surf, g, [(1.70, .885), (.76, .885), (-1.84, .885)], .024, 'paint', .014); strip(surf, g, [(A, .520), (-.70, .520)], .040, 'black', .008)
    face_ = [(-1.110, 1.330), (-1.640, 1.330), (-1.600, 1.660), (-1.130, 1.660)]; shape(surf, g, face_, 'black', .006); shape(surf, g, [(-1.128, 1.348), (-1.618, 1.348), (-1.582, 1.642), (-1.146, 1.642)], 'glass', .012)     # the soft window
    strip(surf, g, [(Z - .02, 1.232), (-1.86, 1.232)], .040, 'cloth', .016)
    for y in (-1.02, -1.30, -1.58, -1.82): band(surf, g, 'black', [((3, y + e, 1.205), (3, y + e, 1.228), SIDE) for e in (-.014, .014)], .022, 1, True)       # its buttons
    mirror(g, .860, .555, 1.300, 'black', .150, .110, .050, 'black')
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .560, .045)
    under(g, .42, 1.62, -1.70, .330, .56)
    for v in (n.AXLE, -n.AXLE): p = Geo(); kit.cylinder_x(p, 'hub', -.62, .62, v, n.TYRE_R - .02, .055, 6); kit.cylinder_x(p, 'hub', -.02, .20, v, n.TYRE_R - .01, .130, 8); g.extend(p)
    flaps(g, .755, (.700, -1.690), .24, .56)

def rear(s, surf, g, n, c):
    y = n.TAIL; across(surf, g, -1, [(.600, 1.200), (.600, .640), (0, .640)], .013)
    for m in (1, -1): x = .325 * m; face(surf, g, -1, [(x - .288, 1.390), (x + .288, 1.390), (x + .284, 1.710), (x - .284, 1.710)], 'black', .006, both=False); face(surf, g, -1, [(x - .270, 1.408), (x + .270, 1.408), (x + .266, 1.692), (x - .266, 1.692)], 'glass', .012, both=False)     # wide enough for a sticker each
    disc_at(g, .735, y - .018, .980, .046, -1, 'tail', 8, .012, (.058, 'black'), deep=.05); disc_at(g, .735, y - .018, .860, .042, -1, 'amber', 8, .012, (.054, 'black'), deep=.05)
    box(g, -.802, -.268, y - .035, y + .02, .683, .803, 'black'); g.face([g.add(v) for v in ((-.790, y - .038, .693), (-.280, y - .038, .693), (-.280, y - .038, .793), (-.790, y - .038, .793))], 'white', out=(0, -1, 0))     # the plate, well left of the spare wheel, which would hide its last letter
    for m in (1, -1): kit.slab(g, [[(m * x, v, z) for x, z in ((.660, .560), (.860, .560), (.860, .660), (.660, .660))] for v in (y + .02, y - .070)], 'black')
    w = Geo(); R = n.TYRE_R * .97; q = disc(R, .54, .82, 'seam', 'hub', False, (.17, 'hub', .010), (6, .37, .040, 'black'), seg=16)
    for v in q.verts: w.verts.append(Vector((.200 + v.y, y - .125 - v.x, .975 + v.z)))
    names = dict(tyre='black', rim='seam')
    w.faces = [(f, names.get(m, m)) for f, m in q.faces]; g.extend(w); box(g, .12, .28, y - .10, y + .01, .92, 1.03, 'black'); exhaust(g, -.40, y + .25, .420, .026)

def far(f, lod, n):
    k = 6 if lod == 1 else 4; y = f.round(1, .575, .965, .120, 'head', k); f.quad(1, -.400, .400, .785, 1.085, 'black'); f.bar(1, n.NOSE + .100, n.NOSE - .05, .855, .545, .665, 'black', lod == 1)
    f.quad(-1, .680, .790, .900, 1.030, 'tail'); t = n.TAIL - .19; pts = [(.200 + .37 * math.cos(math.pi * i / 4 + .39), .975 + .37 * math.sin(math.pi * i / 4 + .39)) for i in range(8)]
    f.put(-1, pts, 'black', False, y=t); P = [(x, z) for x, z in pts]
    for (a, b), (c_, d) in zip(P, P[1:] + P[:1]) if lod == 1 else (): f.g.face([f.g.add(v) for v in ((a, t, b), (c_, t, d), (c_, t + .19, d), (a, t + .19, b))], 'black', away=(.200, t + .1, .975))
    if lod == 1:
        for way, x, z, v in ((1, 0, .555, n.NOSE + .112), (-1, -.535, .693, n.TAIL - .038)): f.put(way, [(x - .255, z), (x + .255, z), (x + .255, z + .100), (x - .255, z + .100)], 'white', False, y=v)     # the plates
        f.round(-1, .735, .860, .045, 'amber', 5); f.put(-1, [(.200 + .19 * math.cos(math.pi * i / 3), .975 + .19 * math.sin(math.pi * i / 3)) for i in range(6)], 'seam', False, y=t - .008)
        f.round(1, .775, .985, .050, 'amber', 5); f.quad(-1, .055, .595, 1.405, 1.695, 'glass'); kit.pane(f.g, [(.9, -1.12, 1.34), (.9, -1.62, 1.34), (.86, -1.59, 1.65), (.86, -1.13, 1.65)], 'glass', (1, 0, .1), f.surf, .008)

F = kit.Numbers(nose=1.790, tail=-1.900, screen=(.700, .555), window=(.600, -.900, 1.7), lean=.40, dip=.12, tumble=.12, bow=.12, keys=(1.76, 1.10), tips=(0, .02, .08), extra=(6, 9), few=[.700, .555, -.900, .600],
    top=[(1.785, 1.150), (1.755, 1.200), (1.60, 1.228), (1.20, 1.250), (.80, 1.266), (.710, 1.272), (.560, 1.830), (.50, 1.895), (.30, 1.950), (-.30, 1.985), (-1.20, 1.985), (-1.78, 1.955), (-1.850, 1.930)],
    belt=[(1.785, 1.080), (1.40, 1.090), (.800, 1.100), (.700, 1.160), (.600, 1.190), (-.900, 1.200), (-1.880, 1.200)],
    glass=[(1.785, 1.100), (1.40, 1.112), (.800, 1.122), (.700, 1.190), (.600, 1.215), (.590, 1.245), (.540, 1.715), (.500, 1.745), (-.820, 1.755), (-.900, 1.755), (-1.80, 1.750), (-1.855, 1.745)],
    half=[(1.790, .872), (1.70, .884), (.80, .888), (0, .888), (-1.70, .888), (-1.900, .884)], shoulder=[(1.790, .012), (.800, .014), (.600, .022), (0, .024), (-1.900, .024)],
    edge=[(1.790, .640), (.900, .690), (.700, .800), (-1.900, .800)], flat=[(1.790, .610), (.900, .655), (.700, .720), (.555, .700), (.30, .690), (-1.70, .690), (-1.900, .680)], drop=[(1.790, .010), (.700, .016), (.555, .026), (.10, .062), (-1.70, .058), (-1.900, .050)],
    nose_at=[(.50, .020), (.60, 0), (1.10, 0), (1.18, .012), (1.25, .03)], tail_at=[(.50, .012), (.60, 0), (1.20, 0), (1.70, .030), (1.95, .060)],
    more=dict(ZB=[(1.790, .500), (1.73, .466), (1.40, .465), (-1.5, .465), (-1.900, .520)], FLANK=((.012, 0), (.002, .30), (0, .55), (.002, .78), (.004, .94)), ARCH={'front': .075, 'rear': .070}, BULGE={'nose': .004, 'tail': .004},
        PLAN_NOSE=pchip([(0, .985), (.02, .996), (.06, 1), (.2, 1)]), PLAN_TAIL=pchip([(0, .982), (.02, .996), (.06, 1), (.2, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .55, .78, face='rim', ring=False, dish='hub', cap=(.20, 'hub', .030), holes=(6, .38, .046, 'hub')), show=0x5b6040,
    repaint=lambda m, p, o: 'cloth' if m in ('paint', 'glass') and p.z > 1.21 and (p.y < .52 and (m == 'paint' or o.y < -.5 and p.y < -1.8)) else m)

if __name__ == '__main__': run('Uisapaisa', F)
