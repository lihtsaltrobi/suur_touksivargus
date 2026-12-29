# B2132: the long low red one ('Kuus', the made-up "Mastaap Kuus"), after photographs of the best-known family saloon of 2012-2018: a long bonnet
# between high wings, a cabin set far back whose roof falls like a coupe's into a short boot, a five-sided dark grille on a bright wing that runs into
# narrow slanted lamps with a ring in them, a crest over each wheel, thin lamps behind joined by a bright bar, two round pipes. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kuus.py -- --out public/models/kuus.glb [--renders .debug/r]
# The real one: 4.87 m long, 1.84 wide, 1.45 high, wheelbase 2.83.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    lamp = [('x', .425, .650, .700), ('x', .560, .640, .735), ('x', .690, .655, .765), ('u', 2.08, .690, .785), ('u', 1.90, .745, .805)]
    lens(surf, g, 1, lamp, 'hub'); kit.round_light(surf, g, 1, .660, .705, .092, 26, .011, ('white', 'head'), .013, 12); kit.round_light(surf, g, 1, .545, .688, .074, 16, .010, ('chrome', 'head'), .013, 10)
    G = mirror_pts([(.200, .395), (.290, .450), (.400, .640), (.385, .735)]); face(surf, g, 1, G, 'black', .005)
    for x, z in ((.33, .530), (.36, .580), (.38, .630), (.38, .680)): kit.slats(surf, g, 1, [(x, z)], 'hub', .005, .014)
    for w, m, l in ((.052, 'chrome', .022),): across(surf, g, 1, [(-.23, .398), (.23, .398)], w * .7, m, l); across(surf, g, 1, [(.215, .396), (.305, .455), (.405, .628), (.500, .648)], w, m, l)
    bar(surf, g, 1, .270, .440, .552, 'black', .016); bar(surf, g, 1, .255, .450, .546, 'white', .024)
    face(surf, g, 1, mirror_pts([(.480, .245), (.420, .335)]), 'black', .006); kit.slats(surf, g, 1, [(.44, .275), (.42, .305)], 'hub')
    face(surf, g, 1, [(.500, .350), (.720, .390), (.735, .455), (.560, .415)], 'black', .006); kit.round_light(surf, g, 1, .690, .418, .058, 26, .008, ('chrome', 'white'), .014, 8); across(surf, g, 1, [(.480, .335), (.740, .378)], .014, 'chrome', .014)
    kit.round_light(surf, g, 1, .755, .690, .034, 34, .001, ('amber', 'amber'), .013, 6)
    lid(surf, g, [(.440, 2.24), (.700, 1.98), (.745, 1.60), (.735, 1.00)])
    for q in ([(.360, 2.24, 3), (.400, 1.90, 3), (.500, 1.05, 3)], [(.690, 2.00, 3), (.790, 1.60, 3), (.800, 1.10, 3)]): line(surf, g, q, DOWN, .022, 'paint', .013)
    screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, rear=[(-.900, .300), (-.960, .450), (-1.040, .620), (-1.170, .790), (-1.230, .900), (-1.240, 1.000)]); belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .008
    kit.window_edge(s, g, stops(n), .020, .007, 'black', foot=False); kit.window_edge(s, g, stops(n), .018, .007, 'chrome', top=False)
    pillar(surf, g, (B, belt(B) + .008), (B - .040, top(B - .04)), .095, 'black'); pillar(surf, g, (-1.130, belt(-1.1) + .010), (-1.110, top(-1.11)), .028, 'black', .008)
    strip(surf, g, [(2.02, .770), (1.60, .845), (1.10, .860), (.40, .800), (-.30, .715)], .022, 'paint', .015); strip(surf, g, [(-.35, .800), (-1.00, .860), (-1.50, .890), (-2.10, .885)], .022, 'paint', .015)
    strip(surf, g, [(.92, .335), (0, .350), (-.95, .375)], .024, 'paint', .015); strip(surf, g, [(.98, .245), (-.98, .245)], .040, 'black', .010)
    for y, z in ((B + .140, .855), (-1.070, .885)): kit.handle(surf, g, y, z, 'paint', .020, .090)
    kit.mirrors(g, .855, .740, 1.035, .064, .072, ((.80, .80, .955), (.93, .76, .970)), 'paint'); band(surf, g, 'amber', [((3, 1.000 + e, .690), (3, 1.000 + e, .708), SIDE) for e in (-.030, .030)], .010, 1, True)
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .260, .036)

def rear(s, surf, g, n, c):
    y = n.TAIL; lamp = [('x', .420, .800, .860), ('x', .520, .772, .886), ('x', .760, .775, .905), ('u', -2.32, .785, .915), ('u', -2.12, .845, .915)]
    lens(surf, g, -1, lamp, 'tail'); kit.round_light(surf, g, -1, .640, .838, .080, 14, .010, ('white', 'tail'), .013, 12); kit.round_light(surf, g, -1, .760, .845, .074, 30, .010, ('white', 'tail'), .013, 12)
    bar(surf, g, -1, .56, .888, .912, 'chrome', .022); field(surf, g, -1, [('x', .430, .814, .838), ('x', .560, .806, .838)], 'white', .013)
    across(surf, g, -1, [(.555, .960), (.555, .880)], .010, lift=.026); across(surf, g, -1, [(.555, .770), (.530, .640), (.500, .620), (0, .620)], .011); face(surf, g, -1, mirror_pts([(.290, .690), (.330, .835)]), 'black', .005); bar(surf, g, -1, .255, .708, .808, 'white', .012)
    face(surf, g, -1, mirror_pts([(.660, .235), (.700, .300), (.560, .370)]), 'black', .010); band(surf, g, 'tail', flat(-1, [(.590, .440, .462), (.760, .445, .467)]), .012, 1, True)
    lid(surf, g, [(.620, -1.90), (.690, -2.02), (.690, -2.28)]); kit.pipes(surf, g, (-.560, .560), .300, .088, y - .020)
    top = lambda x: surf.hit((x, y + .10, 3), DOWN)[0].z; slab(g, [[(x, y + .22, top(x) - .006), (x, y + .02, top(x) + h), (x, y + .008, top(x) + h - .018), (x, y + .08, top(x) - .045)] for x, h in ((-.62, .004), (-.35, .018), (0, .022), (.35, .018), (.62, .004))], 'paint')
    band(surf, g, 'tail', [((x, n.REAR_GLASS[0] - .090, 0), (x, n.REAR_GLASS[0] - .055, 0), DOWN) for x in (-.13, .13)], .006); kit.aerial(surf, g, -.98)

def far(f, lod, n):
    end_lamp(f, 1, [(.430, .650), (.720, .655), (.760, .775), (.560, .740)], 'head'); y = f.put(1, [(-.24, .385), (.24, .385), (.320, .450), (.430, .650), (-.430, .650), (-.320, .450)], 'chrome', False); f.put(1, [(-.20, .420), (.20, .420), (.270, .460), (.390, .650), (.370, .735), (-.370, .735), (-.390, .650), (-.270, .460)], 'black', False, y=y + .008); f.quad(1, -.44, .44, .250, .335, 'black')
    end_lamp(f, -1, [(.430, .795), (.830, .775), (.820, .910), (.430, .870)], 'tail', [(-2.14, .845), (-2.36, .785), (-2.36, .915), (-2.14, .915)] if lod == 1 else None); f.quad(-1, -.62, .62, .245, .350, 'black')
    if lod == 1: f.quad(1, -.255, .255, .450, .546, 'white', y=y + .016); f.quad(-1, -.255, .255, .708, .808, 'white'); f.quad(-1, -.44, .44, .884, .908, 'chrome', gap=.020)

F = kit.Numbers(nose=2.360, tail=-2.490, screen=(.960, .020), back=(-1.130, -1.860), window=(.790, -1.440), lean=.42, dip=.42, tumble=.34, bow=1, keys=(1.95, -.36), tips=(0, .04, .12, .28),
    top=[(2.340, .725), (2.27, .770), (2.08, .815), (1.70, .880), (1.30, .930), (1.030, .962), (.070, 1.335), (-.08, 1.384), (-.40, 1.424), (-.75, 1.428), (-1.02, 1.398), (-1.17, 1.366), (-1.830, 1.082), (-1.95, 1.058), (-2.20, 1.046), (-2.42, 1.030), (-2.470, 1.000)],
    belt=[(2.340, .670), (2.00, .800), (1.70, .858), (1.415, .888), (1.00, .905), (.790, .915), (0, .945), (-.90, .985), (-1.440, 1.020), (-1.86, .995), (-2.470, .930)],
    glass=[(2.340, .690), (2.00, .830), (1.70, .902), (1.415, .938), (1.00, .945), (.790, .940), (.740, .975), (.070, 1.255), (-.10, 1.304), (-.45, 1.338), (-.80, 1.328), (-1.04, 1.276), (-1.30, 1.140), (-1.440, 1.055), (-1.86, 1.030), (-2.470, .960)],
    half=[(2.360, .830), (2.00, .885), (1.415, .910), (.60, .890), (-.60, .892), (-1.415, .914), (-2.0, .890), (-2.490, .835)], shoulder=[(2.360, .035), (1.415, .052), (.790, .050), (0, .046), (-1.415, .062), (-2.490, .045)],
    flat=[(2.360, .480), (1.70, .640), (.960, .690), (.020, .560), (-.40, .550), (-1.130, .540), (-1.860, .620), (-2.490, .620)], drop=[(2.360, .024), (1.70, .010), (.960, .016), (.020, .042), (-.50, .048), (-1.130, .042), (-1.860, .018), (-2.490, .020)],
    nose_at=[(.19, .100), (.26, .035), (.34, 0), (.46, .004), (.60, .022), (.70, .055), (.78, .11), (.86, .19)], tail_at=[(.22, .080), (.30, .020), (.40, 0), (.56, .006), (.66, .030), (.90, .040), (1.02, .012)],
    more=dict(ZB=[(2.360, .205), (2.05, .180), (1.4, .195), (-1.4, .200), (-2.490, .235)], FLANK=((.032, 0), (.010, .22), (0, .44), (.014, .72), (.026, .90)), ARCH={'front': .036, 'rear': .032}, BULGE={'nose': .070, 'tail': .040},
        PLAN_NOSE=pchip([(0, .800), (.04, .860), (.12, .930), (.30, .985), (.6, 1)]), PLAN_TAIL=pchip([(0, .905), (.03, .940), (.10, .980), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .262, (.34, .22), (.015, .012), .300, 5), show=0x7a1f22)

if __name__ == '__main__': run('Kuus', F)
