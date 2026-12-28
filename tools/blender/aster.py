# B2128: the small hatchback of every yard ('Aster', the made-up "Opaal Aster"), after photographs of the best-known one of 2004-2010: a short
# arched body with a broad rear pillar, big dark drop-shaped lamps with two round lights, a slim grille with one broad bright bar across it, a fold
# down the middle of the bonnet, swelling arches, tall three-cornered lamps behind, the plate in the bumper. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/aster.py -- --out public/models/aster.glb [--renders .debug/r]
# The real one: 4.249 m long, 1.753 wide, 1.46 high, wheelbase 2.614.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family import *

def front(s, surf, g, n, c):
    lamp = [('x', .440, .668, .712), ('x', .520, .632, .738), ('x', .640, .624, .764), ('u', 1.94, .640, .792), ('u', 1.76, .706, .826), ('u', 1.62, .806, .850)]
    lens(surf, g, 1, lamp, 'hub'); field(surf, g, 1, [('u', 1.88, .688, .760), ('u', 1.76, .742, .800)], 'amber', .012)
    for x, z, w, a in ((.536, .690, .096, 14), (.668, .702, .118, 34)): kit.round_light(surf, g, 1, x, z, w, a, .013, ('chrome', 'head'), .013)
    G = mirror_pts([(.330, .628), (.400, .672), (.418, .742)]); face(surf, g, 1, G, 'black'); kit.slats(surf, g, 1, [(.355, .652)], 'hub')
    face(surf, g, 1, mirror_pts([(.398, .688), (.414, .722)]), 'chrome', .017)
    P = mirror_pts([(.330, .312), (.420, .420), (.420, .500)]); face(surf, g, 1, P, 'black')
    for z, x in ((.345, .34), (.385, .37)): kit.slats(surf, g, 1, [(x, z)], 'hub')
    plate(surf, g, 1, .420, None, .018)
    field(surf, g, 1, [('x', .500, .360, .424), ('x', .640, .350, .428), ('u', 1.92, .366, .424)], 'black', .004); field(surf, g, 1, [('x', .520, .386, .394), ('x', .650, .384, .394)], 'hub', .010)
    foot(s, surf, g, 1, .020); bonnet(s, surf, g, [(.670, 1.74), (.700, 1.35), (.700, 1.02)], [[(.40, 2.04), (.47, 1.60), (.58, 1.10)]])
    line(surf, g, [(0, 2.05, 3), (0, 1.6, 3), (0, 1.12, 3)], DOWN, .016, 'paint', .010, False)

def rear(s, surf, g, n, c):
    lamp = [('x', .500, .800, .850), ('x', .590, .782, .940), ('x', .69, .790, 1.010), ('u', -1.86, .806, 1.030), ('u', -1.72, .880, 1.040), ('u', -1.64, .985, 1.036)]
    lens(surf, g, -1, lamp, 'tail'); field(surf, g, -1, [('x', .606, .880, .936), ('x', .69, .896, .996), ('u', -1.84, .912, 1.016), ('u', -1.72, .950, 1.028)], 'white')
    across(surf, g, -1, [(.588, .985), (.585, .940), (.500, .845), (.485, .780), (.420, .690), (0, .680)]); bar(surf, g, -1, .47, .800, .826, 'chrome', .014)
    kit.around_end(surf, g, 'paint', -1, 42, [('x', 0, .600, .624), ('x', .60, .600, .624), ('u', -1.90, .604, .628), ('u', -1.70, .604, .626)], .014)
    plate(surf, g, -1, .480); foot(s, surf, g, -1, .035, .52); band(surf, g, 'tail', flat(-1, [(.560, .355, .378), (.690, .358, .380)]), .006, 1, True)
    across(surf, g, -1, [(0, 1.075), (.38, 1.095)], .018, lift=.012); kit.spoiler(s, g, .08, .022, .46)

F = kit.Numbers(kind='hatch', nose=2.180, tail=-2.055, screen=(.92, .10), window=(.92, -1.44), last=[(-1.12, 1.3), (-1.28, 1.2), (-1.39, 1.08)], lean=1.2,
    top=[(2.15, .755), (2.07, .822), (1.90, .880), (1.50, .955), (1.20, 1.005), (1.05, 1.028), (.15, 1.388), (-.08, 1.432), (-.38, 1.457), (-.80, 1.448), (-1.20, 1.412), (-1.50, 1.372), (-1.64, 1.350)],
    belt=[(2.15, .640), (1.90, .770), (1.60, .840), (1.307, .882), (.92, .925), (.20, .955), (-.60, .985), (-1.10, 1.008), (-1.42, 1.026), (-1.92, 1.010)],
    glass=[(2.15, .712), (1.90, .838), (1.60, .892), (1.307, .932), (.92, .970), (.10, 1.306), (-.15, 1.354), (-.50, 1.374), (-.85, 1.356), (-1.12, 1.312), (-1.28, 1.236), (-1.37, 1.140), (-1.41, 1.075), (-1.50, 1.150), (-1.62, 1.300)],
    nose_at=[(.18, .100), (.25, .030), (.34, .004), (.44, 0), (.60, .010), (.68, .030), (.76, .060), (.86, .11)],
    tail_at=[(.22, .110), (.30, .040), (.40, 0), (.62, 0), (.66, .035), (.74, .055), (.90, .066), (1.02, .092), (1.08, .130), (1.20, .235), (1.34, .375), (1.44, .440)],
    more=dict(FLANK=((.040, 0), (.012, .24), (0, .50), (.012, .72), (.034, .88))), front=front, rear=rear,
    side=dict(rear=[(-.76, .310), (-.87, .42), (-.97, .62), (-1.06, .82), (-1.10, 1.00)], handles=((-.09, .850), (-.97, .880)), lip=.050,
        pillars=(((-.25, .975), (-.31, 1.365), .110), ((-1.05, 1.010), (-1.06, 1.330), .050)),
        creases=(([(.82, .540), (-.16, .548)], .040, 'paint', .014), ([(-.19, .548), (-.88, .554)], .040, 'paint', .014), ([(1.74, .640), (1.66, .640)], .009, 'black', .003), ([(-1.68, .690), (-1.94, .700)], .009, 'black', .003))),
    far=dict(head=[('x', .46, .650, .745), ('x', .68, .632, .800), ('u', 1.72, .720, .848)], tail=[('x', .53, .800, .880), ('x', .70, .796, 1.010), ('u', -1.72, .870, 1.035)],
        fronts=[(.34, .42, .635, .740, 'black'), (.40, .41, .690, .722, 'chrome'), (.34, .42, .320, .500, 'black')], rears=[(.255, .255, .480, .580, 'white')]),
    wheel=(.214, None, (.034, .044), .284, 7))

if __name__ == '__main__': run('Aster', F)
