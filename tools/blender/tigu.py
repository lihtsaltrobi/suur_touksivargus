# B2129: the snail of a compact off-roader ('Tigu', the made-up "Rahvavagun Tigu"), after photographs of the best-known one of 2007-2011: short,
# tall and upright behind, a grille of two bright bars that narrows to the plate, almond lamps, a square last window before a thick pillar, two
# round lights in each red lamp, the plate low in the bumper. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/tigu.py -- --out public/models/tigu.glb [--renders .debug/r]
# The real one: 4.427 m long, 1.809 wide, 1.683 high with its rails, wheelbase 2.604.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tall import *

def front(s, surf, g, n, c):
    skirt(surf, g, 1, [('x', 0, .340, .392), ('x', .50, .340, .392), ('x', .70, .345, .410), ('u', 1.96, .345, .410), ('u', 1.73, .325, .470)])
    G = mirror_pts([(.300, .700), (.350, .722), (.432, .872), (.400, .892)]); face(surf, g, 1, G, 'black'); rim(surf, g, 1, G, .020, .020, 'chrome', both=False)
    for z, x in ((.748, .335), (.768, .345), (.812, .37), (.832, .38)): kit.slats(surf, g, 1, [(x, z)], 'chrome', .007, .018)
    for q in ([(.330, .690), (.300, .585), (.330, .540)],): across(surf, g, 1, q, .010)                    # the wedge runs on to the lower mouth
    lamp = [('x', .462, .776, .832), ('x', .560, .752, .892), ('x', .700, .758, .925), ('u', 1.93, .782, .945), ('u', 1.76, .850, .968), ('u', 1.66, .930, .975)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 1.84, .842, .925), ('u', 1.74, .885, .955)], 'amber', .012)
    for x, z, w, a in ((.575, .822, .098, 14), (.708, .848, .128, 36)): kit.round_light(surf, g, 1, x, z, w, a, .012, ('hub', 'head'), .013)
    plate(surf, g, 1, .565, 'black', .020); strip(surf, g, 1, [(0, .408, .535), (.300, .408, .535), (.352, .430, .520)], 'black')
    kit.slats(surf, g, 1, [(.32, .452), (.32, .495)], 'hub'); bar(surf, g, 1, .33, .530, .542, 'chrome', .012)
    field(surf, g, 1, [('x', .500, .478, .500), ('x', .610, .452, .545), ('x', .730, .462, .555)], 'black', .005); kit.round_light(surf, g, 1, .672, .502, .082, 26, .010, ('hub', 'white'), .012)
    across(surf, g, 1, [(0, .918), (.405, .918), (.455, .868)], .008); bonnet(s, surf, g, [(.735, 1.62), (.725, 1.06)], [[(.435, 2.02), (.540, 1.55), (.640, 1.08)]], .014)

def rear(s, surf, g, n, c):
    skirt(surf, g, -1, [('x', 0, .365, .560), ('x', .54, .365, .560), ('x', .75, .375, .570), ('u', -1.98, .375, .560), ('u', -1.73, .340, .500)])
    lamp = [('x', .395, .915, 1.010), ('x', .450, .890, 1.040), ('x', .700, .880, 1.065), ('u', -2.04, .890, 1.075), ('u', -1.88, .930, 1.068), ('u', -1.82, .985, 1.035)]
    lens(surf, g, -1, lamp, 'tail'); kit.round_light(surf, g, -1, .490, .962, .095, 6, .010, ('black', 'white'), .012); kit.round_light(surf, g, -1, .692, .972, .125, 26, .012, ('black', 'white'), .012)
    across(surf, g, -1, [(.574, 1.050), (.574, .885)], .012, lift=.016); across(surf, g, -1, [(.574, .880), (.565, .690), (.530, .640), (0, .640)])
    plate(surf, g, -1, .455, None, .018); field(surf, g, -1, [('x', .560, .478, .506), ('x', .745, .480, .510)], 'tail', .014); kit.pipes(surf, g, (-.56, -.47), .392, .064, n.TAIL + .02)
    across(surf, g, -1, [(-.02, 1.180), (.38, 1.195)], .020, lift=.012); kit.spoiler(s, g, .13, .024, .54)
    corner(surf, g, [(-1.27, 1.545), (-1.40, 1.490), (-1.510, 1.300), (-1.545, 1.160)], 1.61, 'black'); rails(surf, g, .555, 'black', .05, -1.50, .056, (-.72,))

A = (1.302, .420)
F = kit.Numbers(kind='suv', nose=2.180, tail=-2.215, screen=(.97, .20), window=(.97, -1.555), lean=.80, cabin=1.12,
    top=[(2.15, .905), (2.06, .965), (1.85, 1.042), (1.50, 1.106), (1.24, 1.140), (1.10, 1.154), (.25, 1.566), (.02, 1.614), (-.40, 1.654), (-.90, 1.656), (-1.35, 1.634), (-1.68, 1.596), (-1.86, 1.572)],
    belt=[(2.15, .790), (1.90, .930), (1.60, 1.006), (1.302, 1.044), (.97, 1.074), (.20, 1.098), (-.60, 1.120), (-1.20, 1.134), (-1.60, 1.142), (-2.02, 1.130)],
    glass=[(2.15, .855), (1.90, .990), (1.60, 1.062), (1.302, 1.100), (.97, 1.126), (.20, 1.480), (-.05, 1.534), (-.45, 1.572), (-1.00, 1.570), (-1.40, 1.552), (-1.70, 1.520), (-1.90, 1.510)],
    nose_at=[(.30, .115), (.36, .045), (.44, .006), (.54, 0), (.68, .010), (.80, .034), (.90, .070), (.98, .130)],
    tail_at=[(.34, .100), (.42, .025), (.50, 0), (.60, .004), (.66, .024), (.90, .030), (1.06, .046), (1.16, .080), (1.30, .170), (1.45, .275), (1.60, .340)],
    more=dict(DARK_FOOT=True, FLANK=((.026, 0), (.008, .24), (0, .50), (.010, .76), (.030, .90)), ARCH_R=dict(front=A[1], rear=A[1])), front=front, rear=rear,
    side=dict(rear=[(-.72, .345), (-.82, .48), (-.90, .70), (-1.06, .88), (-1.14, 1.02), (-1.14, 1.130)], handles=((-.08, .990), (-.98, 1.008)), arch='black', lip=.058, foot=.02,
        pillars=(((-.22, 1.110), (-.27, 1.568), .110), ((-1.14, 1.135), (-1.06, 1.560), .050)),
        creases=(doors(A, .330, .490), ([(1.60, .905), (.80, .930), (-.60, .955), (-1.60, .990)], .014, 'paint', .012), ([(.84, .640), (0, .645), (-.76, .650)], .030, 'paint', .014))),
    far=dict(head=[('x', .48, .765, .860), ('x', .71, .770, .925), ('u', 1.74, .860, .960)], tail=[('x', .41, .895, 1.020), ('x', .74, .885, 1.065), ('u', -1.90, .920, 1.066)], clad=(.310, .490),
        fronts=[(.32, .43, .702, .888, 'chrome'), (.30, .40, .725, .866, 'black'), (.34, .34, .408, .535, 'black')], rears=[(.68, .72, .375, .560, 'black'), (.255, .255, .455, .555, 'white')], both=2),
    wheel=(.240, (.30, .28), (.020, .022), .302, 5))

if __name__ == '__main__': run('Tigu', F)
