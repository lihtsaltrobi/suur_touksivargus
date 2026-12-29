# B2132: the star of the car park ('Impulss', the made-up "Sobilik Impulss"), after photographs of the best-known rally saloon of 2002-2005: a wing
# as high as the roof on the boot, a big scoop on the bonnet, gold wheels, swollen arches, slanted lamps either side of a small dark grille, large
# round covers and a wide mouth in the bumper, doors without window frames, one fat pipe. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/impulss.py -- --out public/models/impulss.glb [--renders .debug/r]
# The real one: 4.415 m long, 1.74 wide, 1.44 high, wheelbase 2.525.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    lamp = [('x', .400, .640, .712), ('x', .500, .605, .748), ('x', .640, .600, .775), ('u', 1.99, .612, .782), ('u', 1.84, .690, .795)]
    lens(surf, g, 1, lamp, 'hub'); kit.round_light(surf, g, 1, .660, .686, .150, 28, .013, ('chrome', 'head'), .013, 12); kit.round_light(surf, g, 1, .520, .678, .110, 14, .012, ('chrome', 'head'), .013, 10)
    kit.round_light(surf, g, 1, .600, .622, .042, 18, .001, ('amber', 'amber'), .013, 8)
    G = mirror_pts([(.215, .585), (.310, .640), (.325, .712)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .012, .012, 'hub', both=False); bar(surf, g, 1, .265, .648, .664, 'chrome', .020)
    face(surf, g, 1, mirror_pts([(.400, .215), (.440, .330), (.385, .425)]), 'black', .006); kit.slats(surf, g, 1, [(.40, .265), (.40, .320), (.38, .372)], 'hub')
    kit.round_light(surf, g, 1, .632, .358, .222, 24, .018, ('black', 'seam'), .010, 16)
    bar(surf, g, 1, .270, .450, .562, 'black', .008); bar(surf, g, 1, .255, .458, .554, 'white', .016)
    # the scoop
    top = lambda x, y: surf.hit((x, y, 3), DOWN)[0].z; rows = []
    for y, w, h in ((1.500, .270, .078), (1.30, .300, .072), (1.02, .300, .004)): z = top(0, y); rows.append([(-w - .025, y - .02, top(w, y) - .01), (-w, y, z + h * .8), (-w * .5, y, z + h), (w * .5, y, z + h), (w, y, z + h * .8), (w + .025, y - .02, top(w, y) - .01)])
    slab(g, rows, 'paint'); z = top(0, 1.5); g.face([g.add(v) for v in ((-.255, 1.506, z + .006), (.255, 1.506, z + .006), (.250, 1.504, z + .058), (.130, 1.504, z + .068), (-.130, 1.504, z + .068), (-.250, 1.504, z + .058))], 'black', out=(0, 1, 0))
    for x in (.480,): band(surf, g, 'black', [((x + e, 1.36, 3), (x + e, 1.16, 3), DOWN) for e in (0, .085)], .006, 1, True); [line(surf, g, [(x, v, 3), (x + .085, v, 3)], DOWN, .010, 'hub', .010) for v in (1.21, 1.26, 1.31)]
    lid(surf, g, [(.400, 2.02), (.640, 1.86), (.705, 1.60), (.690, .90)]); line(surf, g, [(.38, 1.95, 3), (.46, 1.60, 3), (.55, .92, 3)], DOWN, .016, 'paint', .009); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, rear=[(-.780, .330), (-.840, .480), (-.930, .640), (-1.060, .790), (-1.110, .900), (-1.120, 1.000)]); belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .008
    kit.window_edge(s, g, stops(n), .020, .007, 'black')
    pillar(surf, g, (B, belt(B)), (B - .035, top(B - .03)), .090, 'black'); pillar(surf, g, (-1.010, belt(-1)), (-.990, top(-.99)), .030, 'black', .008)
    strip(surf, g, [(1.75, .740), (.90, .790), (-1.0, .845), (-2.0, .885)], .016, 'paint', .012); strip(surf, g, [(.86, .285), (-.86, .285)], .075, 'paint', .022); strip(surf, g, [(.86, .243), (-.86, .243)], .016, 'black', .024)
    for y, z in ((B + .130, .845), (-.930, .870)): kit.handle(surf, g, y, z, 'paint', .020, .085)
    band(surf, g, 'amber', [((3, .905 + e, .690), (3, .905 + e, .716), SIDE) for e in (-.028, .028)], .010, 1, True)
    kit.mirrors(g, .805, .665, 1.030, .062, .070, ((.76, .72, .945), (.87, .68, .960)), 'paint'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 13, 'paint', .260, .062)

def rear(s, surf, g, n, c):
    y = n.TAIL; lamp = [('x', .490, .720, .860), ('x', .640, .700, .880), ('x', .740, .705, .892), ('u', -2.08, .725, .900), ('u', -1.95, .800, .896)]
    lens(surf, g, -1, lamp, 'tail'); kit.round_light(surf, g, -1, .600, .790, .125, 10, .012, ('chrome', 'white'), .013, 10); kit.round_light(surf, g, -1, .720, .795, .110, 28, .012, ('chrome', 'amber'), .013, 10)
    across(surf, g, -1, [(.470, .955), (.470, .665), (.440, .640), (0, .640)], .011); face(surf, g, -1, mirror_pts([(.420, .690), (.450, .850)]), 'hub', .004); bar(surf, g, -1, .270, .708, .818, 'black', .008); bar(surf, g, -1, .255, .714, .812, 'white', .016); bar(surf, g, -1, .36, .832, .852, 'paint', .022)
    across(surf, g, -1, [(-.70, .590), (.70, .590)], .010); face(surf, g, -1, mirror_pts([(.500, .235), (.560, .330)]), 'black', .010); band(surf, g, 'tail', flat(-1, [(.600, .420, .455), (.740, .425, .460)]), .012, 1, True)
    lid(surf, g, [(.545, -1.64), (.580, -1.75), (.585, -2.16)]); kit.pipes(surf, g, (.460,), .285, .115, y - .025)
    f = lambda x, v: surf.hit((x, v, 3), DOWN)[0].z; wing(g, -1.900, 1.265, .655, .250, .520, f); wing_low = [[(x, -1.93, 1.095), (x, -2.03, 1.103), (x, -2.03, 1.093), (x, -1.94, 1.085)] for x in (-.52, .52)]; slab(g, wing_low, 'paint')
    band(surf, g, 'tail', [((x, n.REAR_GLASS[0] - .070, 0), (x, n.REAR_GLASS[0] - .035, 0), DOWN) for x in (-.13, .13)], .006)
    kit.aerial(surf, g, -.86)

def far(f, lod, n):
    end_lamp(f, 1, [(.420, .625), (.740, .600), (.740, .775), (.500, .748)], 'head'); f.put(1, [(-.215, .585), (.215, .585), (.325, .712), (-.325, .712)], 'black', False); f.quad(1, -.42, .42, .225, .415, 'black')
    end_lamp(f, -1, [(.500, .715), (.780, .700), (.780, .890), (.500, .865)], 'tail'); top = lambda y: f.surf.hit((0, y, 3), DOWN)[0].z
    z = top(1.4) + .070; f.g.face([f.g.add(v) for v in ((-.27, 1.50, z), (.27, 1.50, z), (.29, 1.02, top(1.02) + .004), (-.29, 1.02, top(1.02) + .004))], 'paint', out=(0, 0, 1)); f.g.face([f.g.add(v) for v in ((-.28, 1.50, top(1.5) - .01), (.28, 1.50, top(1.5) - .01), (.27, 1.50, z), (-.27, 1.50, z))], 'black', out=(0, 1, 0))
    for zz, o in ((1.285, 1), (1.255, -1)): f.g.face([f.g.add(v) for v in ((-.665, -1.90, zz - .015), (.665, -1.90, zz - .015), (.665, -2.15, zz), (-.665, -2.15, zz))], 'paint', out=(0, 0, o))
    f.g.face([f.g.add(v) for v in ((-.665, -2.15, 1.255), (.665, -2.15, 1.255), (.665, -2.15, 1.285), (-.665, -2.15, 1.285))], 'paint', out=(0, -1, 0))
    for x in (.520,) if lod == 2 else (.507, .533): kit.pane(f.g, [(x, -1.92, top(-1.92) - .03), (x, -2.07, top(-2.07) - .03), (x, -2.07, 1.27), (x, -1.92, 1.26)], 'paint', (1 if x != .507 else -1, 0, 0))
    if lod == 1:
        f.round(1, .635, .345, .110, 'seam', 6); f.quad(1, -.255, .255, .458, .554, 'white'); f.quad(-1, -.255, .255, .714, .812, 'white')
        for x in (.655,): kit.pane(f.g, [(x + .012, -1.87, 1.200), (x + .012, -2.16, 1.210), (x + .012, -2.16, 1.315), (x + .012, -1.89, 1.295)], 'paint', (1, 0, 0))

F = kit.Numbers(nose=2.165, tail=-2.235, screen=(.840, .020), back=(-1.060, -1.590), window=(.740, -1.300), lean=.40, dip=.42, tumble=.30, bow=.9, keys=(1.50, -.32), tips=(0, .04, .12, .28),
    top=[(2.145, .690), (2.08, .738), (1.90, .790), (1.60, .850), (1.20, .905), (.910, .940), (.060, 1.335), (-.08, 1.382), (-.35, 1.418), (-.70, 1.415), (-.98, 1.378), (-1.10, 1.350), (-1.560, 1.052), (-1.68, 1.018), (-1.95, 1.008), (-2.18, .990), (-2.215, .970)],
    belt=[(2.145, .640), (1.80, .745), (1.262, .815), (.840, .868), (.740, .890), (0, .920), (-.90, .950), (-1.300, .960), (-1.60, .945), (-2.215, .905)],
    glass=[(2.145, .655), (1.80, .772), (1.262, .852), (.840, .898), (.740, .912), (.690, .945), (.060, 1.252), (-.10, 1.300), (-.40, 1.328), (-.75, 1.320), (-.96, 1.272), (-1.300, 1.012), (-1.60, .982), (-2.215, .930)],
    half=[(2.165, .800), (1.80, .842), (1.262, .862), (.60, .842), (-.60, .845), (-1.262, .866), (-1.8, .845), (-2.235, .800)], shoulder=[(2.165, .035), (1.262, .048), (.740, .040), (0, .036), (-1.262, .050), (-2.235, .038)],
    flat=[(2.165, .480), (1.60, .620), (.840, .660), (.020, .540), (-.40, .530), (-1.060, .525), (-1.590, .600), (-2.235, .600)], drop=[(2.165, .024), (.840, .022), (.020, .040), (-.50, .046), (-1.060, .040), (-1.590, .018), (-2.235, .020)],
    nose_at=[(.18, .090), (.24, .030), (.32, 0), (.48, .002), (.58, .018), (.68, .050), (.76, .10), (.84, .18)], tail_at=[(.22, .080), (.30, .020), (.40, 0), (.56, .004), (.62, .028), (.90, .040), (1.0, .030)],
    more=dict(ZB=[(2.165, .200), (1.85, .175), (1.2, .200), (-1.2, .200), (-2.235, .245)], FLANK=((.030, 0), (.008, .24), (0, .48), (.006, .74), (.020, .90)), ARCH={'front': .036, 'rear': .032}, BULGE={'nose': .060, 'tail': .030},
        PLAN_NOSE=pchip([(0, .840), (.04, .890), (.12, .945), (.30, .985), (.6, 1)]), PLAN_TAIL=pchip([(0, .925), (.03, .955), (.10, .985), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: gilded(kit.wheel(R, .238, (.10, .17), (.016, .014), .285, 6), .238), show=0x1f5fd6)

if __name__ == '__main__': run('Impulss', F)
