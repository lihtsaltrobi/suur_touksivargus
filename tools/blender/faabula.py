# B2132: the honest small five-door with a moral ('Faabula', the made-up "Kahju Faabula"), after photographs of the best-known one of 2007-2014: tall
# and narrow, a roof like a helmet over black pillars so that the windscreen seems to run round into the side glass, a dead straight window line, a
# grille of upright ribs in a thick bright frame, big tall lamps, black strips on doors and bumpers, an upright tail with lamps like a C. No maker's
# name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/faabula.py -- --out public/models/faabula.glb [--renders .debug/r]
# The real one: 3.992 m long, 1.642 wide, 1.498 high, wheelbase 2.462.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    lamp = [('x', .440, .625, .735), ('x', .540, .580, .800), ('x', .670, .580, .830), ('u', 1.86, .625, .848), ('u', 1.70, .735, .865)]
    lens(surf, g, 1, lamp, 'chrome'); kit.round_light(surf, g, 1, .640, .695, .165, 22, .013, ('hub', 'head'), .013, 12); kit.round_light(surf, g, 1, .502, .680, .085, 12, .010, ('hub', 'white'), .013, 8); kit.round_light(surf, g, 1, .545, .772, .042, 14, .001, ('amber', 'amber'), .013, 6)
    G = mirror_pts([(.300, .610), (.350, .660), (.385, .755), (.370, .775)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .030, .030, 'chrome', both=False)
    for i in range(8): x = .040 + i * .040; hi = .748; lo = .632 if x < .29 else .665; band(surf, g, 'seam', flat(1, [(x - .006, lo, hi), (x + .006, lo, hi)]), .016, 1, True)
    bar(surf, g, 1, .270, .455, .567, 'black', .010); bar(surf, g, 1, .255, .463, .559, 'white', .018)
    face(surf, g, 1, mirror_pts([(.430, .255), (.480, .340), (.440, .405)]), 'black', .006); kit.slats(surf, g, 1, [(.43, .300), (.43, .350)], 'hub')
    face(surf, g, 1, [(.530, .310), (.690, .320), (.690, .415), (.550, .405)], 'black', .006); kit.round_light(surf, g, 1, .625, .364, .080, 22, .010, ('chrome', 'white'), .014, 10)
    for x0, x1 in ((.300, .560), (.560, .740)): band(surf, g, 'black', flat(1, [(x0, .490, .530), (x1, .490, .530)]), .016, 1, True)
    lid(surf, g, [(.420, 1.95), (.600, 1.72), (.660, 1.45), (.665, .98)]); line(surf, g, [(.32, 1.92, 3), (.42, 1.60, 3), (.48, 1.05, 3)], DOWN, .018, 'paint', .010); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, rear=[(-.760, .340), (-.810, .480), (-.890, .640), (-1.040, .770), (-1.190, .870), (-1.250, .945)]); belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .008
    kit.window_edge(s, g, stops(n), .022, .007, 'black')
    pillar(surf, g, (B, belt(B)), (B - .020, top(B)), .090, 'black'); pillar(surf, g, (-1.050, belt(-1.05)), (-1.035, top(-1.035)), .022, 'black', .008)
    for a, b in ((A - .02, B + .015), (B - .015, -.780)): strip(surf, g, [(a, .520), (b, .520)], .055, 'black', .014)
    strip(surf, g, [(1.60, .800), (.90, .850), (-1.0, .868), (-1.80, .872)], .018, 'paint', .012); strip(surf, g, [(.88, .260), (-.88, .260)], .040, 'black', .010)
    for y, z in ((B + .125, .795), (-.930, .815)): kit.handle(surf, g, y, z, 'paint', .020, .085)
    band(surf, g, 'amber', [((3, .885 + e, .690), (3, .885 + e, .716), SIDE) for e in (-.028, .028)], .010, 1, True)
    kit.mirrors(g, .765, .690, 1.010, .062, .076, ((.72, .75, .920), (.83, .71, .940)), 'paint'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 11, 'paint', .280, .034)

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, .985), (.545, .985), (.570, 1.010), (.530, 1.330), (.505, 1.355), (0, 1.365)], [(0, .945), (.640, .945), (.655, 1.010), (.610, 1.345), (.580, 1.410), (0, 1.436)], w=.020)
    lamp = lambda *zs: corner_rows(surf, zs, .195, .165, .008); tall(surf, g, 'black', corner_rows(surf, (.655, .80, .955), .205, .180, .003), .004); tall(surf, g, 'tail', lamp(.668, .80, .942), .014)
    face(surf, g, -1, [(.578, .735), (.660, .735), (.690, .765), (.690, .802), (.572, .802)], 'white', .022); face(surf, g, -1, [(.572, .808), (.690, .808), (.690, .845), (.660, .875), (.568, .875)], 'amber', .022)
    across(surf, g, -1, [(.545, .930), (.540, .600), (.500, .568), (0, .568)], .011); face(surf, g, -1, mirror_pts([(.300, .660), (.330, .800)]), 'black', .005); bar(surf, g, -1, .255, .672, .772, 'white', .012); bar(surf, g, -1, .285, .795, .820, 'chrome', .022)
    bar(surf, g, -1, .56, .518, .548, 'black', .014); face(surf, g, -1, mirror_pts([(.520, .262), (.560, .300)]), 'black', .010); band(surf, g, 'tail', flat(-1, [(.600, .395, .428), (.700, .400, .433)]), .012, 1, True)
    kit.spoiler(s, g, .085, .020, .50); exhaust(g, -.42, y + .03, .255, .026); kit.aerial(surf, g, -1.20)

def far(f, lod, n):
    end_lamp(f, 1, [(.450, .620), (.560, .580), (.720, .600), (.710, .830), (.550, .800)], 'head'); y = f.put(1, [(-.300, .600), (.300, .600), (.390, .760), (-.390, .760)], 'chrome', False); f.put(1, [(-.275, .632), (.275, .632), (.345, .735), (-.345, .735)], 'black', False, y=y + .008); f.quad(1, -.44, .44, .265, .400, 'black')
    end_lamp(f, -1, [(.600, .665), (.750, .665), (.735, .945), (.590, .945)], 'tail', None, .014)
    if lod == 1:
        for x in (.09, .18, .27): f.quad(1, x - .010, x + .010, .640, .730, 'seam', y=y + .014)
        f.quad(1, -.255, .255, .463, .559, 'white'); f.quad(-1, -.255, .255, .672, .772, 'white'); f.quad(-1, -.56, .56, .480, .520, 'black'); strip(f.surf, f.g, [(.70, .520), (-.76, .520)], .055, 'black')

def colours(m, p, o):
    """The black pillars beside the windscreen."""
    return 'black' if m == 'paint' and .24 < p.y < .86 and p.z > .97 and abs(p.x) > .45 and (p.z < 1.395 or p.y > .33) else m

F = kit.Numbers(nose=2.035, tail=-1.945, screen=(.930, .310), window=(.770, -1.300, 1.25), lean=.42, dip=.42, tumble=.20, bow=1, keys=(-.30, -1.05), tips=(0, .04, .12, .28),
    top=[(2.015, .765), (1.96, .815), (1.82, .862), (1.55, .915), (1.20, .955), (.99, .980), (.350, 1.410), (.22, 1.452), (0, 1.480), (-.40, 1.496), (-.90, 1.490), (-1.30, 1.468), (-1.55, 1.442), (-1.66, 1.426)],
    belt=[(2.015, .700), (1.70, .840), (1.30, .895), (.930, .916), (.770, .924), (0, .932), (-1.0, .942), (-1.300, .946), (-1.86, .946)],
    glass=[(2.015, .720), (1.70, .862), (1.30, .918), (.930, .940), (.770, .948), (.735, .985), (.320, 1.300), (.210, 1.346), (-.20, 1.378), (-1.20, 1.372), (-1.300, 1.368), (-1.70, 1.358)],
    half=[(2.035, .770), (1.70, .812), (1.231, .822), (.50, .814), (-.50, .814), (-1.231, .822), (-1.6, .814), (-1.945, .782)], shoulder=[(2.035, .040), (1.231, .046), (.770, .040), (0, .036), (-1.490, .044), (-1.945, .044)],
    flat=[(2.035, .460), (1.55, .570), (.930, .640), (.310, .565), (0, .555), (-1.45, .535), (-1.945, .515)], drop=[(2.035, .028), (.930, .024), (.310, .036), (-.40, .046), (-1.45, .042), (-1.945, .036)],
    nose_at=[(.21, .085), (.28, .028), (.36, 0), (.52, .002), (.62, .016), (.74, .044), (.82, .09), (.90, .16)], tail_at=[(.23, .085), (.28, .025), (.33, .002), (.42, 0), (.52, .001), (.56, .006), (.64, .032), (.92, .048), (1.10, .095), (1.35, .195), (1.46, .270)],
    more=dict(ZB=[(2.035, .235), (1.72, .205), (1.2, .215), (-1.2, .215), (-1.945, .245)], FLANK=((.030, 0), (.008, .22), (0, .46), (.006, .72), (.022, .90)), ARCH={'front': .044, 'rear': .038}, BULGE={'nose': .055, 'tail': .030},
        PLAN_NOSE=pchip([(0, .850), (.04, .900), (.12, .950), (.30, .988), (.6, 1)]), PLAN_TAIL=pchip([(0, .925), (.03, .955), (.10, .985), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .205, None, (.036, .036), .258, 8), show=0x8fb4cf, repaint=colours)

if __name__ == '__main__': run('Faabula', F)
