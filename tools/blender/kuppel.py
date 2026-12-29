# B2132: the small one with the big manner ('Kuppel', the made-up "Miniatuur Kuppel"), after photographs of the best-known one of 2006-2013: a flat
# white roof that floats on glass all round and black pillars, a bright line along the belt from one end to the other, round lamps that stand in the
# bonnet, a wide six-cornered bright grille, stripes on the bonnet, black arches and sills, wheels right at the corners, small upright lamps in
# bright frames on an upright tail. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kuppel.py -- --out public/models/kuppel.glb [--renders .debug/r]
# The real one: 3.699 m long, 1.683 wide, 1.407 high, wheelbase 2.467.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    kit.eye(surf, g, .585, .705, .220, .250, 27, 12, 'chrome', .010, 18); field(surf, g, 1, [('x', .520, .622, .650), ('x', .650, .622, .650)], 'amber', .030)
    G = mirror_pts([(.300, .520), (.425, .600), (.400, .672), (.360, .690)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .024, .024, 'chrome', both=False)
    for x, z in ((.37, .560), (.40, .600), (.39, .640)): kit.slats(surf, g, 1, [(x, z)], 'chrome', .008, .020)
    bar(surf, g, 1, .270, .400, .508, 'black', .010); bar(surf, g, 1, .255, .406, .502, 'white', .022)
    face(surf, g, 1, mirror_pts([(.460, .250), (.520, .330), (.480, .385)]), 'black', .006); kit.slats(surf, g, 1, [(.46, .290), (.48, .340)], 'hub'); kit.round_light(surf, g, 1, .640, .400, .105, 26, .012, ('chrome', 'white'), .014, 10)
    across(surf, g, 1, [(-.70, .262), (.70, .262)], .034)
    for x in (.150,): band(surf, g, 'white', [((x + e, 1.70, 3), (x + e, .895, 3), DOWN) for e in (0, .120)], .007, 1, True)          # the stripes
    lid(surf, g, [(.700, 1.52), (.735, 1.30), (.735, .84)]); across(surf, g, 1, [(-.42, .735), (0, .745), (.42, .735)], .009); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .008
    line(surf, g, side([(A, belt(A) - .004), (A, .360), (B + .03, .360), (B, .400), (B, belt(B) - .004)]), SIDE, .010)
    line(surf, g, side([(A + .27, .800), (A + .02, .720)]), SIDE, .010)                      # the slanted gap behind the front wheel
    kit.window_edge(s, g, stops(n), .020, .007, 'black', foot=False); strip(surf, g, [(1.45, belt(1.45) - .016), (.82, belt(.82) - .016), (0, belt(0) - .016), (-1.60, belt(-1.6) - .016)], .022, 'chrome', .012)
    pillar(surf, g, (B, belt(B)), (B - .020, top(B)), .085, 'black'); pillar(surf, g, (-1.400, belt(-1.4)), (-1.330, top(-1.3)), .100, 'black')
    for a, b in ((A + .20, -.860),): strip(surf, g, [(a, .290), (b, .290)], .110, 'black', .010); strip(surf, g, [(a, .365), (b, .365)], .010, 'chrome', .014)
    kit.handle(surf, g, B + .125, .770, 'chrome', .022, .085)
    band(surf, g, 'chrome', [((3, .870 + e, .640), (3, .870 + e, .672), SIDE) for e in (-.055, .055)], .010, 1, True); band(surf, g, 'amber', [((3, .870 + e, .647), (3, .870 + e, .665), SIDE) for e in (-.035, .035)], .014, 1, True)
    kit.mirrors(g, .790, .640, .985, .062, .070, ((.75, .70, .895), (.86, .66, .915)), 'white'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'black', .250, .050)

def rear(s, surf, g, n, c):
    y = n.TAIL; W = mirror_pts([(.540, .950), (.565, .975), (.510, 1.235), (.480, 1.265)]); rim(surf, g, -1, W, .022, .012, 'hub', both=False); across(surf, g, -1, [(-.02, .968), (.16, 1.000), (.34, 1.060)], .016, 'hub', .014)
    lamp = lambda *zs: corner_rows(surf, zs, .115, .120, .012); tall(surf, g, 'chrome', corner_rows(surf, (.600, .72, .860), .145, .150, .004), .004); tall(surf, g, 'tail', lamp(.620, .700), .016); tall(surf, g, 'amber', lamp(.712, .762), .016); tall(surf, g, 'tail', lamp(.774, .842), .016)
    across(surf, g, -1, [(-.70, .905), (.70, .905)], .022, 'chrome', .012)
    across(surf, g, -1, [(.560, .880), (.555, .520), (.520, .480), (0, .480)], .011); bar(surf, g, -1, .285, .620, .745, 'black', .006); bar(surf, g, -1, .255, .632, .728, 'white', .013); bar(surf, g, -1, .270, .765, .800, 'chrome', .024)
    face(surf, g, -1, mirror_pts([(.560, .262), (.700, .285), (.700, .345), (.520, .360)]), 'black', .010); band(surf, g, 'tail', flat(-1, [(.540, .395, .425), (.690, .400, .430)]), .012, 1, True)
    kit.spoiler(s, g, .085, .018, .50, 'white'); kit.aerial(surf, g, -.05); kit.pipes(surf, g, (-.40,), .270, .070, y - .010)

def far(f, lod, n):
    k = 6 if lod == 1 else 4; f.round(1, .585, .700, .120, 'head', k); y = f.put(1, [(-.300, .520), (.300, .520), (.425, .600), (.380, .690), (-.380, .690), (-.425, .600)], 'chrome', False); f.quad(1, -.48, .48, .260, .385, 'black')
    end_lamp(f, -1, [(.640, .605), (.760, .605), (.750, .860), (.630, .860)], 'tail', None, .014); f.quad(-1, -.62, .62, .265, .355, 'black')
    if lod == 1:
        f.put(1, [(-.285, .545), (.285, .545), (.390, .605), (.360, .665), (-.360, .665), (-.390, .605)], 'black', False, y=y + .006); f.quad(1, -.255, .255, .406, .502, 'white'); f.quad(-1, -.255, .255, .632, .728, 'white')
        strip(f.surf, f.g, [(.86, .285), (-.86, .285)], .100, 'black')
        for e in (0,): band(f.surf, f.g, 'white', [((x, 1.60, 3), (x, .90, 3), DOWN) for x in (.150, .270)], .008, 1, True)

def colours(m, p, o):
    """The white roof on black pillars, black round the rear window."""
    if m != 'paint' or p.z < .955 or p.y > .80: return m
    return 'white' if p.z > 1.285 and abs(o.z) > .25 else 'black'

F = kit.Numbers(nose=1.905, tail=-1.785, screen=(.830, .270), window=(.690, -1.560, 1.2), lean=.42, dip=.40, tumble=.22, bow=.9, keys=(-.45, -1.36), tips=(0, .04, .12, .28),
    top=[(1.885, .700), (1.84, .752), (1.74, .800), (1.55, .848), (1.25, .890), (.90, .925), (.310, 1.312), (.20, 1.354), (0, 1.380), (-.40, 1.396), (-1.00, 1.390), (-1.40, 1.372), (-1.52, 1.360), (-1.58, 1.350)],
    belt=[(1.885, .650), (1.60, .790), (1.25, .845), (.830, .880), (.690, .895), (0, .912), (-1.0, .930), (-1.560, .940), (-1.72, .940)],
    glass=[(1.885, .670), (1.60, .815), (1.25, .872), (.830, .908), (.690, .920), (.650, .950), (.290, 1.200), (.180, 1.246), (-.20, 1.276), (-1.46, 1.262), (-1.560, 1.258), (-1.64, 1.252)],
    half=[(1.905, .780), (1.60, .825), (1.234, .838), (.60, .826), (-.60, .826), (-1.234, .840), (-1.55, .826), (-1.785, .780)], shoulder=[(1.905, .040), (1.25, .055), (.830, .055), (0, .048), (-1.234, .058), (-1.785, .050)],
    flat=[(1.905, .420), (1.55, .540), (.830, .640), (.270, .565), (0, .555), (-1.40, .530), (-1.785, .510)], drop=[(1.905, .030), (.830, .026), (.270, .034), (-.30, .040), (-1.40, .038), (-1.785, .034)],
    nose_at=[(.20, .080), (.27, .025), (.36, 0), (.50, .002), (.62, .012), (.70, .030), (.76, .065), (.82, .12), (.88, .20)], tail_at=[(.22, .075), (.30, .018), (.40, 0), (.55, .006), (.62, .030), (.88, .050), (1.05, .095), (1.25, .165), (1.36, .215)],
    more=dict(ZB=[(1.905, .215), (1.60, .190), (.9, .215), (-.9, .215), (-1.785, .225)], FLANK=((.028, 0), (.008, .22), (0, .46), (.006, .72), (.022, .90)), ARCH={'front': .042, 'rear': .036}, BULGE={'nose': .055, 'tail': .036},
        PLAN_NOSE=pchip([(0, .850), (.04, .900), (.12, .955), (.28, .990), (.5, 1)]), PLAN_TAIL=pchip([(0, .880), (.04, .925), (.12, .970), (.28, .995), (.45, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .222, None, (.044, .030), .266, 6), show=0xb3262b, repaint=colours)

if __name__ == '__main__': run('Kuppel', F)
