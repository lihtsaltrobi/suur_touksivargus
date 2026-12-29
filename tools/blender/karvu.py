# B2129: the family's soft off-roader ('Karvu', the made-up "Hunnik Karvu"), after photographs of the best-known one of 2007-2012: the side glass
# one bright-edged bow from the mirror to a round end, red lamps from the hips to the roof up both rear corners, a mouth in two storeys (a small
# grille in the bonnet's edge, a dark smile under it), three-cornered lamps, a dark lower bumper. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/karvu.py -- --out public/models/karvu.glb [--renders .debug/r]
# The real one: 4.53 m long, 1.82 wide, 1.675 high, wheelbase 2.63.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tall import *

def front(s, surf, g, n, c):
    skirt(surf, g, 1, [('x', 0, .350, .565), ('x', .42, .350, .565), ('x', .70, .360, .505), ('u', 1.98, .360, .510), ('u', 1.765, .340, .520)])
    lamp = [('x', .490, .800, .850), ('x', .580, .792, .915), ('x', .720, .792, .955), ('u', 1.90, .806, .985), ('u', 1.74, .880, 1.015), ('u', 1.61, .985, 1.035)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 1.80, .872, .985), ('u', 1.68, .940, 1.012)], 'amber', .012)
    for x, z, w, a in ((.600, .848, .095, 14), (.735, .872, .130, 36)): kit.round_light(surf, g, 1, x, z, w, a, .012, ('hub', 'head'), .013)
    # the mouth in two storeys
    G = mirror_pts([(.330, .850), (.420, .890), (.400, .935)]); face(surf, g, 1, G, 'black'); rim(surf, g, 1, G, .012, .012, 'chrome', both=False); kit.slats(surf, g, 1, [(.375, .893)], 'chrome', .010, .014)
    strip(surf, g, 1, [(0, .690, .790), (.30, .700, .800), (.45, .742, .812), (.545, .780, .806)], 'black')
    for z, x in ((.722, .34), (.750, .42), (.776, .48)): kit.slats(surf, g, 1, [(x, z)], 'hub')
    plate(surf, g, 1, .545, 'black', .020)
    kit.round_light(surf, g, 1, .660, .440, .085, 26, .012, ('hub', 'white'), .014)
    across(surf, g, 1, [(0, .966), (.40, .962), (.470, .900)], .008); bonnet(s, surf, g, [(.725, 1.66), (.745, 1.35), (.730, .98)], [[(.44, 2.05), (.56, 1.62), (.665, 1.04)]])

def rear(s, surf, g, n, c):
    skirt(surf, g, -1, [('x', 0, .380, .525), ('x', .56, .380, .525), ('x', .76, .390, .575), ('u', -2.06, .390, .580), ('u', -1.765, .360, .560)])
    row = lambda z, w, d, o=0: pillar(surf, (z,), w, d, o)[0]
    foot = [row(.880, .200, .180), row(1.000, .195, .180), row(1.140, .165, .165)]; up = [row(1.140, .165, .165), row(1.300, .125, .150), row(1.450, .105, .140), row(1.575, .085, .120)]
    tall(surf, g, 'black', [row(.868, .212, .192), foot[1], up[0], up[1], up[2], row(1.588, .092, .126)], .003); tall(surf, g, 'tail', foot); tall(surf, g, 'tail', up)
    tall(surf, g, 'white', [row(1.005, .180, .100, .015), row(1.125, .150, .090, .015)], .015); across(surf, g, -1, [(.690, 1.140), (.785, 1.140)], .010, lift=.016)
    strip(surf, g, -1, [(0, .925, .975), (.36, .925, .975), (.40, .935, .965)], 'chrome', .020); plate(surf, g, -1, .805)
    across(surf, g, -1, [(.655, 1.150), (.655, .880), (.690, .700), (.660, .645), (0, .645)]); across(surf, g, -1, [(-.60, 1.120), (.60, 1.120)], .008)
    across(surf, g, -1, [(-.02, 1.185), (.36, 1.205)], .020, lift=.012); kit.spoiler(s, g, .10, .020, .50)
    band(surf, g, 'tail', flat(-1, [(.540, .465, .500), (.700, .468, .505)]), .016, 1, True)

A = (1.315, .432)
F = kit.Numbers(kind='suv', nose=2.225, tail=-2.300, screen=(.98, .16), window=(.98, -1.90), last=[(-1.52, 1.46), (-1.72, 1.34), (-1.87, 1.19)], lean=1.05, cabin=1.08,
    top=[(2.20, .935), (2.08, .995), (1.85, 1.052), (1.50, 1.115), (1.25, 1.150), (1.11, 1.165), (.21, 1.592), (-.02, 1.638), (-.45, 1.672), (-.90, 1.668), (-1.35, 1.638), (-1.70, 1.590), (-1.85, 1.560)],
    belt=[(2.20, .830), (1.95, .945), (1.60, 1.015), (1.315, 1.048), (.98, 1.082), (.20, 1.110), (-.60, 1.132), (-1.30, 1.150), (-1.90, 1.158), (-2.15, 1.150)],
    glass=[(2.20, .895), (1.95, 1.005), (1.60, 1.072), (1.315, 1.106), (.98, 1.135), (.16, 1.508), (-.10, 1.556), (-.50, 1.576), (-.95, 1.562), (-1.30, 1.522), (-1.52, 1.456), (-1.72, 1.342), (-1.87, 1.192), (-1.96, 1.300), (-2.05, 1.500)],
    nose_at=[(.32, .110), (.38, .040), (.46, .004), (.56, 0), (.66, .012), (.80, .030), (.90, .055), (1.00, .110)],
    tail_at=[(.34, .110), (.42, .030), (.50, 0), (.60, .006), (.66, .040), (.88, .050), (1.00, .070), (1.14, .110), (1.30, .195), (1.45, .290), (1.58, .390), (1.68, .470)],
    more=dict(DARK_FOOT=True, FLANK=((.026, 0), (.008, .24), (0, .50), (.012, .76), (.030, .91)), ARCH_R=dict(front=A[1], rear=A[1])), front=front, rear=rear,
    side=dict(edge='chrome', rear=[(-.74, .350), (-.86, .48), (-.96, .70), (-1.12, .86), (-1.22, 1.00), (-1.25, 1.145)], handles=((-.10, 1.030), (-1.08, 1.052)), arch='black', lip=.040, foot=.02,
        pillars=(((-.22, 1.125), (-.28, 1.572), .100), ((-1.27, 1.150), (-1.13, 1.535), .055)),
        creases=(doors(A, .330, .485), ([(1.70, .955), (.90, .975), (-.50, .985), (-2.05, 1.000)], .012, 'paint', .011), ([(1.78, .730), (1.72, .735)], .009, 'black', .003))),
    far=dict(head=[('x', .50, .800, .890), ('x', .74, .800, .965), ('u', 1.68, .930, 1.020)], tail=[('x', .690, .885, 1.560), ('x', .730, .885, 1.480), ('u', -2.02, .900, 1.420)], clad=(.315, .485),
        fronts=[(.66, .70, .355, .540, 'black'), (.36, .50, .690, .800, 'black'), (.34, .40, .850, .935, 'black')], rears=[(.70, .74, .385, .550, 'black'), (.255, .255, .805, .905, 'white')]),
    wheel=(.245, None, (.026, .040), .312, 7))

if __name__ == '__main__': run('Karvu', F)
