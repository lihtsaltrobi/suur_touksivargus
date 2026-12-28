# B2128: the estate one meets everywhere ('Passaat', the made-up "Rahvavagun Passaat"), after photographs of the best-known family estate of
# 2010-2014: long and level, a bright line round the side glass that ends in a round, a wide grille of bright bars between angular lamps, a low
# bright strip round both bumpers and along the sills, broad two-part lamps behind, silver roof rails. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/passaat.py -- --out public/models/passaat.glb [--renders .debug/r]
# The real one: 4.771 m long, 1.82 wide, 1.516 high, wheelbase 2.712.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family import *

def front(s, surf, g, n, c):
    lamp = [('x', .490, .612, .700), ('x', .560, .598, .745), ('x', .700, .600, .776), ('u', 2.02, .630, .800), ('u', 1.86, .735, .822), ('u', 1.80, .790, .826)]
    lens(surf, g, 1, lamp, 'hub'); field(surf, g, 1, [('x', .505, .612, .634), ('x', .700, .612, .640), ('u', 2.02, .642, .672)], 'white', .011)
    kit.round_light(surf, g, 1, .600, .690, .112, 16, .010, ('chrome', 'head'), .014); kit.round_light(surf, g, 1, .735, .714, .128, 36, .010, ('chrome', 'head'), .014)
    G = mirror_pts([(.415, .592), (.500, .738)]); face(surf, g, 1, G, 'black', .004)
    for x, z in ((.498, .738), (.478, .700), (.456, .662), (.434, .624), (.414, .588)): kit.slats(surf, g, 1, [(x, z)], 'chrome', .0065, .016)
    plate(surf, g, 1, .448, None, .016)
    face(surf, g, 1, mirror_pts([(.40, .268), (.46, .378)]), 'black'); kit.slats(surf, g, 1, [(.42, .322)], 'chrome', .005, .012)
    field(surf, g, 1, [('x', .530, .322, .398), ('x', .680, .330, .402), ('u', 2.06, .345, .404)], 'black', .004); field(surf, g, 1, [('x', .575, .338, .388), ('x', .690, .344, .392)], 'white', .010)
    kit.around_end(surf, g, 'chrome', 1, 38, [('x', 0, .232, .250), ('x', .60, .234, .252), ('u', 2.05, .250, .268), ('u', 1.80, .262, .278)], .012)
    bonnet(s, surf, g, [(.700, 1.92), (.735, 1.5), (.735, 1.02)], [[(.47, 2.12), (.53, 1.70), (.64, 1.08)]])

def rear(s, surf, g, n, c):
    lamp = [('x', .425, .800, .925), ('x', .55, .775, .945), ('x', .70, .772, .958), ('u', -2.28, .780, .965), ('u', -2.08, .800, .960), ('u', -2.02, .830, .940)]
    lens(surf, g, -1, lamp, 'tail'); field(surf, g, -1, [('x', .460, .822, .842), ('x', .70, .808, .834), ('u', -2.20, .820, .842)], 'white')
    across(surf, g, -1, [(.600, .955), (.594, .775)], .010, lift=.016)
    across(surf, g, -1, [(.596, .775), (.570, .660), (.500, .620), (0, .620)]); plate(surf, g, -1, .660); bar(surf, g, -1, .30, .795, .810, 'hub')
    kit.around_end(surf, g, 'chrome', -1, 42, [('x', 0, .398, .420), ('x', .62, .398, .420), ('u', -2.20, .402, .424), ('u', -1.78, .400, .420)], .012)
    foot(s, surf, g, -1, .040); kit.pipes(surf, g, (-.56, -.47), .300, .066, n.TAIL + .05)
    across(surf, g, -1, [(0, 1.085), (.42, 1.105)], .018, lift=.012); kit.spoiler(s, g, .11, .020, .50)
    kit.rails(surf, g, .545, 'chrome', ((.10, 0), (-.10, .040), (-.75, .052), (-1.50, .044), (-1.78, 0)))

F = kit.Numbers(kind='estate', nose=2.300, tail=-2.462, screen=(.92, .18), window=(.92, -1.90), turns=(-1.62, -1.80), lean=1.0,
    top=[(2.285, .735), (2.20, .800), (2.05, .862), (1.80, .925), (1.50, .972), (1.05, 1.022), (.23, 1.408), (0, 1.450), (-.35, 1.475), (-.80, 1.480), (-1.40, 1.462), (-1.90, 1.432), (-2.10, 1.412)],
    belt=[(2.285, .640), (2.10, .735), (1.80, .815), (1.356, .872), (.92, .915), (.30, .950), (-.20, .975), (-1.0, 1.015), (-1.80, 1.070), (-2.30, 1.045)],
    glass=[(2.285, .690), (2.10, .790), (1.80, .868), (1.356, .925), (.92, .968), (.18, 1.318), (0, 1.352), (-.35, 1.382), (-1.0, 1.385), (-1.45, 1.362), (-1.62, 1.335), (-1.72, 1.278), (-1.80, 1.170), (-1.92, 1.250), (-2.10, 1.340)],
    nose_at=[(.18, .100), (.24, .020), (.32, 0), (.46, .004), (.58, .022), (.70, .050), (.78, .085), (.86, .12)],
    tail_at=[(.22, .120), (.30, .045), (.38, .008), (.44, 0), (.58, .012), (.64, .070), (.78, .085), (.95, .105), (1.04, .140), (1.2, .238), (1.36, .350), (1.45, .410)],
    more=dict(FLANK=((.034, 0), (.008, .24), (0, .50), (.006, .74), (.030, .90))), front=front, rear=rear,
    side=dict(edge='chrome', rear=[(-.84, .30), (-.93, .40), (-1.04, .62), (-1.15, .80), (-1.20, 1.01)], handles=((-.05, .845), (-1.02, .885)),
        pillars=(((-.21, .985), (-.27, 1.375), .105), ((-1.20, 1.03), (-1.18, 1.378), .085)),
        creases=(([(.90, .318), (-.18, .326)], .018, 'chrome', .012), ([(-.20, .326), (-.88, .334)], .018, 'chrome', .012), ([(1.78, .620), (1.68, .640)], .009, 'black', .003), ([(-1.72, .640), (-2.30, .655)], .009, 'black', .003))),
    far=dict(head=[('x', .50, .610, .730), ('x', .74, .605, .775), ('u', 1.90, .680, .810)], tail=[('x', .44, .790, .940), ('x', .74, .780, .950), ('u', -2.08, .800, .955)],
        fronts=[(.42, .50, .585, .745, 'chrome'), (.40, .46, .625, .700, 'black'), (.42, .48, .265, .380, 'black')], rears=[(.255, .255, .660, .760, 'white'), (.72, .72, .395, .425, 'chrome')]),
    wheel=(.232, None, (.036, .046), .284, 5))

if __name__ == '__main__': run('Passaat', F)
