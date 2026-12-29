# B2132: the jam-filled small van ('Berliiner', the made-up "Sidrun Berliiner"), after photographs of the best-known one of 2008-2018: a short round
# nose under a huge windscreen, a tall roof, the front door's window cut lower than the ones behind it, big drop-shaped lamps drawn up the wings,
# two bright lines across the nose, thick black guards on doors and bumper corners, a sliding door, an upright tail with lamps half way up its
# pillars and a step of a bumper. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/berliiner.py -- --out public/models/berliiner.glb [--renders .debug/r]
# The real one: 4.38 m long, 1.81 wide, 1.801 high, wheelbase 2.728.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    lamp = [('x', .495, .745, .820), ('x', .610, .715, .925), ('x', .740, .725, .985), ('u', 1.98, .790, .998), ('u', 1.80, .885, 1.004), ('u', 1.64, .982, 1.010)]
    lens(surf, g, 1, lamp, 'chrome'); kit.round_light(surf, g, 1, .690, .850, .180, 22, .013, ('hub', 'head'), .013, 12); kit.round_light(surf, g, 1, .568, .800, .085, 10, .010, ('hub', 'white'), .013, 8)
    field(surf, g, 1, [('u', 1.90, .860, .976), ('u', 1.78, .915, .985), ('u', 1.70, .955, .988)], 'amber', .012)
    G = mirror_pts([(.445, .735), (.475, .815)]); face(surf, g, 1, G, 'black', .005)
    for z in (.752, .796): kit.slats(surf, g, 1, [(.460, z)], 'chrome', .008, .022)
    face(surf, g, 1, mirror_pts([(.500, .270), (.560, .420), (.520, .470)]), 'black', .005)
    for z in (.310, .355, .400): kit.slats(surf, g, 1, [(.49, z)], 'hub')
    for lo, hi, m in ((.265, .560, 'black'),): field(surf, g, 1, [('x', .640, lo + .02, hi - .07), ('x', .780, lo + .02, hi), ('u', 1.98, lo + .04, hi), ('u', 1.79, lo + .04, hi - .06)], m, .012)
    kit.round_light(surf, g, 1, .725, .400, .105, 20, .010, ('chrome', 'white'), .018)
    bar(surf, g, 1, .270, .560, .684, 'black', .008); bar(surf, g, 1, .255, .572, .672, 'white', .016)
    across(surf, g, 1, [(-.47, .850), (0, .860), (.47, .850)], .009); lid(surf, g, [(.545, 2.06), (.660, 1.80), (.700, 1.54)]); line(surf, g, [(.30, 2.04, 3), (.42, 1.80, 3), (.50, 1.62, 3)], DOWN, .016, 'paint', .010); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .012
    line(surf, g, side([(1.115, belt(1.115) - .004), (1.05, .84), (A + .010, .660), (A, .520), (A - .03, .330), (B + .02, .330), (B, .350), (B, 1.630)]), SIDE, .010)
    line(surf, g, side([(B, .345), (-.900, .345), (-.940, .560), (-1.010, .700), (-1.035, 1.640)]), SIDE, .010); line(surf, g, side([(-1.05, .930), (-1.90, .930)]), SIDE, .030, 'black', .008)
    kit.window_edge(s, g, stops(n), .020, .007, 'black')
    pillar(surf, g, (B, belt(B)), (B - .010, top(B)), .110, 'black'); pillar(surf, g, (-1.045, belt(-1.05)), (-1.055, top(-1.05) + .02), .150, 'paint', .010)
    for y in (-.955, -1.135): pillar(surf, g, (y, belt(y) + .006), (y - .010, top(y)), .018, 'black', .012)
    pillar(surf, g, (1.000, belt(1.0) + .008), (.955, top(.955)), .034, 'black', .008)
    for a, b in ((.955, B + .015), (B - .015, -.900)): strip(surf, g, [(a, .520), (b, .520)], .115, 'black', .012)
    strip(surf, g, [(1.86, .800), (1.00, .800), (-1.0, .822), (-2.00, .826)], .016, 'paint', .012)
    for y, z in ((B + .130, .905), (B - .130, .905)): kit.handle(surf, g, y, z, 'paint', .020, .085)
    band(surf, g, 'amber', [((3, 1.115 + e, .720), (3, 1.115 + e, .750), SIDE) for e in (-.030, .030)], .010, 1, True)
    kit.mirrors(g, .850, 1.020, 1.120, .078, .115, ((.80, 1.09, 1.010), (.92, 1.04, 1.030)), 'black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 11, 'black', .330, .046)
    for e in (1, -1):                                        # the lengthwise ribs of the roof
        kit.slab(g, [[(e * .560 + p, y, surf.hit((e * .56, y, 3), DOWN)[0].z + h) for p, h in ((-.020, -.01), (.020, -.01), (.014, k), (-.014, k))] for y, k in ((.10, .004), (-.10, .030), (-1.55, .030), (-1.72, .004))], 'black')

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, 1.118), (.590, 1.118), (.615, 1.140), (.580, 1.590), (.550, 1.620), (0, 1.630)], [(0, 1.080), (.720, 1.080), (.735, 1.135), (.690, 1.610), (.650, 1.700), (0, 1.735)], w=.022)
    R = lambda *zs: [(h, w, v) for h, w, v in corner_rows(surf, zs, .135, .150, .006)]; tall(surf, g, 'black', corner_rows(surf, (.798, 1.00, 1.18, 1.352), .147, .166, .002), .003)
    for zs, mat in (((.810, .930), 'tail'), ((.942, 1.010), 'white'), ((1.022, 1.100), 'amber'), ((1.112, 1.220, 1.340), 'tail')): tall(surf, g, mat, R(*zs), .017)
    across(surf, g, -1, [(.640, 1.690), (.660, 1.12), (.690, .780), (.690, .640), (0, .640)], .011); face(surf, g, -1, mirror_pts([(.300, .790), (.320, .940)]), 'black', .005); bar(surf, g, -1, .255, .810, .910, 'white', .012); bar(surf, g, -1, .33, .945, .968, 'black', .022)
    skirt(surf, g, -1, [('x', 0, .300, .420), ('x', .55, .300, .420), ('x', .76, .310, .590), ('u', -1.98, .320, .590), ('u', -1.77, .310, .560)], lift=.012); band(surf, g, 'tail', flat(-1, [(.640, .470, .500), (.760, .470, .500)]), .020, 1, True)
    kit.spoiler(s, g, .060, .020, .54); exhaust(g, -.45, y + .03, .240, .026)

def far(f, lod, n):
    end_lamp(f, 1, [(.490, .750), (.740, .725), (.740, .925), (.600, .900)], 'head'); y = f.quad(1, -.450, .450, .735, .815, 'chrome'); f.quad(1, -.54, .54, .270, .460, 'black')
    end_lamp(f, -1, [(.700, .810), (.830, .810), (.800, 1.340), (.670, 1.340)], 'tail', [(-1.92, .810), (-2.06, .810), (-2.00, 1.340), (-1.88, 1.340)] if lod == 1 else None, .014)
    if lod == 1:
        f.quad(1, -.450, .450, .766, .786, 'black', y=y + .008); f.quad(1, -.255, .255, .572, .672, 'white'); f.quad(-1, -.255, .255, .810, .910, 'white'); f.quad(-1, -.80, .80, .300, .420, 'black')
        strip(f.surf, f.g, [(.96, .520), (-.96, .520)], .115, 'black')

F = kit.Numbers(nose=2.275, tail=-2.080, screen=(1.500, .620), window=(1.190, -1.700, 1.60), lean=.60, dip=.55, tumble=.15, bow=1, keys=(1.85, .02, -.10), tips=(0, .04, .12, .28),
    top=[(2.255, .860), (2.20, .925), (2.08, .980), (1.90, 1.035), (1.70, 1.085), (1.56, 1.118), (.665, 1.690), (.52, 1.728), (.20, 1.766), (-.35, 1.790), (-1.10, 1.788), (-1.70, 1.765), (-1.90, 1.748), (-1.96, 1.735)],
    belt=[(2.255, .800), (2.05, .920), (1.80, .985), (1.500, .995), (1.190, .965), (.06, .965), (-.12, 1.085), (-1.70, 1.105), (-1.98, 1.105)],
    glass=[(2.255, .825), (2.05, .950), (1.80, 1.015), (1.500, 1.030), (1.190, .985), (1.150, 1.020), (.640, 1.482), (.560, 1.552), (.10, 1.600), (-1.60, 1.600), (-1.700, 1.598), (-1.94, 1.592)],
    half=[(2.275, .845), (2.00, .880), (1.364, .895), (0, .893), (-1.364, .895), (-1.8, .888), (-2.080, .872)], shoulder=[(2.275, .050), (1.90, .055), (1.190, .042), (0, .036), (-1.80, .040), (-2.080, .046)],
    flat=[(2.275, .560), (1.90, .640), (1.500, .715), (.620, .640), (0, .620), (-1.70, .600), (-2.080, .590)], drop=[(2.275, .030), (1.500, .030), (.620, .042), (-.30, .050), (-1.70, .046), (-2.080, .040)],
    nose_at=[(.24, .110), (.32, .035), (.42, .002), (.56, 0), (.66, .012), (.80, .036), (.90, .080), (1.0, .16)], tail_at=[(.24, .130), (.32, .035), (.42, 0), (.60, 0), (.66, .034), (.95, .042), (1.30, .070), (1.60, .110), (1.75, .150)],
    more=dict(ZB=[(2.275, .235), (1.90, .205), (1.3, .190), (-1.4, .200), (-2.080, .260)], FLANK=((.034, 0), (.008, .24), (0, .48), (.004, .72), (.020, .90)), ARCH={'front': .050, 'rear': .042}, BULGE={'nose': .090, 'tail': .026},
        PLAN_NOSE=pchip([(0, .840), (.04, .890), (.12, .945), (.30, .985), (.6, 1)]), PLAN_TAIL=pchip([(0, .950), (.03, .975), (.10, .995), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .222, None, (.040, .034), .285, 7), show=0xc3c9cf)

if __name__ == '__main__': run('Berliiner', F)
