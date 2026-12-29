# B2129: the coupé among the family's tall ones ('Volaskxl', the made-up "Volask XL"), after photographs of the best-known one of 2008-2013: broad
# shoulders, a V in the bonnet that runs out of a wide bright-framed grille, a short upright lamp beside it, a roof that falls to the tail over a
# belt line that rises, red lamps in an S over the shoulder up to the roof. No maker's name, badge, lettering or mark on the grille.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/volaskxl.py -- --out public/models/volaskxl.glb [--renders .debug/r]
# The real one: 4.628 m long, 1.891 wide, 1.713 high with its rails, wheelbase 2.774.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tall import *

def front(s, surf, g, n, c):
    skirt(surf, g, 1, [('x', 0, .350, .385), ('x', .50, .350, .385), ('x', .72, .355, .440), ('u', 2.00, .355, .470), ('u', 1.84, .335, .500)])
    G = mirror_pts([(.300, .655), (.385, .690), (.445, .900), (.415, .932)]); face(surf, g, 1, G, 'black'); rim(surf, g, 1, G, .026, .026, 'chrome', both=False)
    band(surf, g, 'hub', flat(1, [(.176, .672, .906), (.194, .672, .906)]), .016, 1, True)
    for z, x in ((.725, .355), (.795, .375), (.862, .39)): kit.slats(surf, g, 1, [(x, z)], 'hub', .007, .020)
    lens(surf, g, 1, [('x', .492, .708, .868), ('x', .540, .716, .858)], 'white')                  # the upright lamp beside the grille
    lamp = [('x', .582, .742, .862), ('x', .680, .752, .930), ('x', .790, .772, .985), ('u', 2.02, .800, 1.010), ('u', 1.86, .905, 1.045), ('u', 1.76, 1.010, 1.058)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 2.02, .812, .850), ('u', 1.89, .900, .935)], 'amber', .012)
    for x, z, w, a in ((.672, .835, .092, 18), (.785, .880, .130, 40)): kit.round_light(surf, g, 1, x, z, w, a, .012, ('hub', 'head'), .013)
    lens(surf, g, 1, [('x', .640, .570, .600), ('x', .765, .520, .665), ('u', 2.12, .520, .690), ('u', 2.02, .560, .670)], 'black', 'chrome')
    face(surf, g, 1, mirror_pts([(.330, .402), (.420, .500)]), 'chrome', .008); face(surf, g, 1, mirror_pts([(.312, .420), (.388, .490)]), 'black', .014); kit.slats(surf, g, 1, [(.34, .455)], 'hub', off=.020)
    plate(surf, g, 1, .522, 'black', .020); across(surf, g, 1, [(0, .962), (.425, .962), (.480, .925)], .008)
    bonnet(s, surf, g, [(.790, 1.74), (.775, 1.06)], [[(.470, 2.18), (.600, 1.60), (.715, 1.06)]], .018)

def rear(s, surf, g, n, c):
    skirt(surf, g, -1, [('x', 0, .370, .600), ('x', .56, .370, .600), ('x', .78, .380, .625), ('u', -2.10, .380, .620), ('u', -1.84, .345, .520)])
    row = lambda z, w, d, o=0: pillar(surf, (z,), w, d, o)[0]
    Q = [(.990, .225, .330), (1.090, .218, .225), (1.200, .172, .150), (1.320, .128, .132), (1.445, .103, .142), (1.535, .085, .150)]
    tall(surf, g, 'tail', [row(*q) for q in Q])
    tall(surf, g, 'white', [row(1.045, .205, .060, .010), row(1.175, .165, .045, .010)], .016)
    across(surf, g, -1, [(.610, .985), (.560, .830), (.480, .752), (0, .752)]); plate(surf, g, -1, .872)
    across(surf, g, -1, [(-.60, .665), (.60, .665)], .008); field(surf, g, -1, [('x', .620, .455, .535), ('x', .800, .460, .545), ('u', -2.16, .470, .545)], 'tail', .014)
    kit.pipes(surf, g, (-.56, .56), .402, .084, n.TAIL + .012); across(surf, g, -1, [(-.02, 1.265), (.38, 1.280)], .020, lift=.012); kit.spoiler(s, g, .13, .026, .52)
    corner(surf, g, [(-1.26, 1.548), (-1.50, 1.475), (-1.662, 1.262)], 1.62, 'black'); rails(surf, g, .525, 'chrome', -.06, -1.52, .038)

A = (1.387, .440)
F = kit.Numbers(kind='suv', nose=2.255, tail=-2.330, screen=(1.00, .14), window=(1.00, -1.67), lean=1.22, cabin=1.02,
    top=[(2.23, .960), (2.12, 1.010), (1.90, 1.068), (1.55, 1.136), (1.30, 1.170), (1.13, 1.190), (.19, 1.590), (-.04, 1.640), (-.45, 1.674), (-.90, 1.668), (-1.30, 1.632), (-1.60, 1.580), (-1.74, 1.552)],
    belt=[(2.23, .840), (1.95, .975), (1.65, 1.052), (1.387, 1.088), (1.00, 1.122), (.20, 1.158), (-.60, 1.198), (-1.20, 1.232), (-1.70, 1.258), (-2.05, 1.235)],
    glass=[(2.23, .912), (1.95, 1.034), (1.65, 1.106), (1.387, 1.144), (1.00, 1.170), (.14, 1.500), (-.12, 1.552), (-.50, 1.580), (-1.00, 1.564), (-1.35, 1.528), (-1.70, 1.480), (-1.86, 1.490)],
    nose_at=[(.32, .115), (.38, .045), (.46, .010), (.56, 0), (.68, .010), (.84, .030), (.93, .055), (1.02, .110)],
    tail_at=[(.34, .110), (.42, .030), (.50, 0), (.62, .004), (.68, .030), (.90, .034), (1.04, .044), (1.16, .078), (1.26, .150), (1.38, .310), (1.50, .490), (1.62, .600)],
    more=dict(DARK_FOOT=True, FLANK=((.026, 0), (.010, .24), (.004, .50), (0, .76), (.020, .90)), ARCH_R=dict(front=A[1], rear=A[1])), front=front, rear=rear,
    side=dict(edge='chrome', over='black', rear=[(-.78, .360), (-.92, .56), (-1.10, .86), (-1.20, 1.08), (-1.19, 1.215)], handles=((-.06, 1.022), (-1.02, 1.050)), arch='paint', lip=.030, foot=.02,
        pillars=(((-.20, 1.178), (-.27, 1.575), .110), ((-1.17, 1.235), (-1.02, 1.555), .050)),
        creases=(doors(A, .335, .450), ([(1.80, .980), (.40, 1.060), (-1.80, 1.150)], .018, 'paint', .015))),
    far=dict(head=[('x', .60, .755, .890), ('x', .80, .785, .985), ('u', 1.84, .930, 1.045)], tail=[('x', .600, .990, 1.200), ('x', .800, .990, 1.200), ('u', -2.02, 1.000, 1.180)], clad=(.310, .450),
        fronts=[(.32, .445, .655, .932, 'chrome'), (.29, .40, .685, .905, 'black'), (.33, .42, .400, .500, 'black')], rears=[(.72, .76, .380, .600, 'black'), (.255, .255, .872, .972, 'white')]),
    wheel=(.262, None, (.040, .036), .328, 6))

if __name__ == '__main__': run('Volaskxl', F)
