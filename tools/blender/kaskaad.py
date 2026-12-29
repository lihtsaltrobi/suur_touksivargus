# B2129: the first of the crossovers ('Kaskaad', the made-up "Nisujahu Kaskaad"), after photographs of the best-known one of 2007-2010: a
# hatchback on tall wheels with dark plastic round its foot, a grille cut in three by a bright bracket, big clear lamps swept up the wings, a
# last side window whose foot kicks up to a point under the falling roof, leaf-shaped red lamps high on broad hips. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kaskaad.py -- --out public/models/kaskaad.glb [--renders .debug/r]
# The real one: 4.33 m long, 1.783 wide, 1.615 high, wheelbase 2.63.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tall import *

def front(s, surf, g, n, c):
    skirt(surf, g, 1, [('x', 0, .335, .520), ('x', .50, .335, .535), ('x', .70, .345, .575), ('u', 1.95, .345, .580), ('u', 1.745, .330, .560)])
    lamp = [('x', .445, .735, .800), ('x', .530, .690, .862), ('x', .700, .690, .905), ('u', 1.86, .720, .936), ('u', 1.70, .800, .976), ('u', 1.58, .925, 1.000)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 1.77, .800, .940), ('u', 1.66, .875, .972)], 'amber', .012)
    for x, z, w, a in ((.560, .775, .110, 14), (.705, .800, .135, 34)): kit.round_light(surf, g, 1, x, z, w, a, .012, ('hub', 'head'), .013)
    G = mirror_pts([(.300, .668), (.375, .705), (.405, .790), (.380, .808)]); face(surf, g, 1, G, 'black'); rim(surf, g, 1, G, .012, .014, 'chrome', both=False)
    for z, x in ((.700, .33), (.730, .36), (.760, .37)): kit.slats(surf, g, 1, [(x, z)], 'hub')
    V = [(.150, .812), (.185, .812), (.115, .650), (.085, .650)]; face(surf, g, 1, V, 'chrome', .026, True); bar(surf, g, 1, .115, .645, .668, 'chrome', .028)   # the bracket
    face(surf, g, 1, mirror_pts([(.390, .365), (.470, .500)]), 'hub', .012); face(surf, g, 1, mirror_pts([(.375, .375), (.452, .490)]), 'black', .016)
    kit.slats(surf, g, 1, [(.40, .420), (.42, .455)], 'hub', off=.022); plate(surf, g, 1, .525, 'black', .020)
    kit.round_light(surf, g, 1, .640, .470, .090, 24, .012, ('hub', 'white'), .016)
    kick(surf, g, [(-1.20, 1.118), (-1.40, 1.165), (-1.58, 1.255), (-1.68, 1.325), (-1.745, 1.372)], 1.05)
    across(surf, g, 1, [(0, .842), (.420, .842), (.450, .820)], .008); bonnet(s, surf, g, [(.715, 1.62), (.735, 1.35), (.720, 1.02)], [[(.20, 2.02), (.27, 1.60), (.36, 1.12)], [(.47, 1.90), (.58, 1.50), (.655, 1.08)]])

def rear(s, surf, g, n, c):
    skirt(surf, g, -1, [('x', 0, .365, .600), ('x', .52, .365, .600), ('x', .74, .375, .645), ('u', -1.92, .375, .640), ('u', -1.745, .345, .600)])
    lamp = [('x', .400, .890, .960), ('x', .480, .860, 1.010), ('x', .680, .870, 1.065), ('u', -1.92, .900, 1.095), ('u', -1.78, .985, 1.120), ('u', -1.70, 1.085, 1.125)]
    lens(surf, g, -1, lamp, 'tail'); field(surf, g, -1, [('x', .430, .888, .935), ('x', .560, .878, .950)], 'white', .013); across(surf, g, -1, [(.592, .860), (.592, 1.045)], .010, lift=.016)
    across(surf, g, -1, [(.592, .860), (.570, .720), (.520, .672), (0, .672)]); plate(surf, g, -1, .765, 'black'); bar(surf, g, -1, .34, .880, .905, 'paint', .022)
    across(surf, g, -1, [(-.50, 1.090), (.50, 1.090)], .008); across(surf, g, -1, [(-.03, 1.180), (.34, 1.205)], .020, lift=.012); kit.spoiler(s, g, .15, .024, .50)
    kit.round_light(surf, g, -1, .640, .540, .085, 20, .012, ('hub', 'tail'), .014); band(surf, g, 'tail', flat(-1, [(.190, .455, .495), (.330, .455, .495)]), .014, 1, True)

A = (1.315, .418)
F = kit.Numbers(kind='suv', nose=2.180, tail=-2.145, screen=(.92, .08), window=(.92, -1.76), turns=(-1.50,), lean=1.15, cabin=1.07,
    top=[(2.15, .850), (2.05, .925), (1.85, 1.002), (1.50, 1.072), (1.20, 1.108), (1.05, 1.122), (.13, 1.497), (-.08, 1.545), (-.45, 1.578), (-.85, 1.570), (-1.25, 1.530), (-1.58, 1.476), (-1.72, 1.450)],
    belt=[(2.15, .750), (1.90, .890), (1.60, .968), (1.315, 1.002), (.92, 1.026), (.20, 1.056), (-.60, 1.092), (-1.20, 1.118), (-1.70, 1.140), (-2.00, 1.130)],
    glass=[(2.15, .812), (1.90, .950), (1.60, 1.026), (1.315, 1.058), (.92, 1.078), (.08, 1.418), (-.18, 1.470), (-.55, 1.492), (-1.00, 1.476), (-1.40, 1.428), (-1.62, 1.388), (-1.80, 1.420)],
    nose_at=[(.30, .110), (.36, .040), (.44, .004), (.54, 0), (.60, .012), (.70, .022), (.82, .050), (.92, .100)],
    tail_at=[(.32, .110), (.40, .030), (.50, 0), (.62, .004), (.66, .035), (.85, .040), (1.00, .062), (1.10, .100), (1.25, .235), (1.42, .420), (1.55, .500)],
    more=dict(DARK_FOOT=True, FLANK=((.026, 0), (.008, .24), (0, .50), (.012, .74), (.034, .90)), ARCH_R=dict(front=A[1], rear=A[1])), front=front, rear=rear,
    side=dict(rear=[(-.74, .345), (-.84, .46), (-.93, .66), (-1.06, .82), (-1.13, .95), (-1.15, 1.115)], handles=((-.08, .985), (-1.00, 1.018)), arch='black', lip=.062, foot=.02,
        pillars=(((-.22, 1.070), (-.28, 1.490), .105), ((-1.17, 1.100), (-1.05, 1.478), .080)),
        creases=(doors(A, .335, .490), ([(.84, .455), (0, .458), (-.84, .462)], .030, 'chrome', .016), ([(1.72, .890), (.90, .930), (-.50, .955), (-1.60, 1.000)], .012, 'paint', .011), ([(-1.72, .700), (-1.92, .705)], .009, 'black', .003))),
    far=dict(head=[('x', .46, .720, .860), ('x', .72, .720, .925), ('u', 1.68, .850, .985)], tail=[('x', .42, .870, 1.000), ('x', .70, .880, 1.070), ('u', -1.78, .990, 1.110)], clad=(.315, .490),
        fronts=[(.62, .66, .345, .550, 'black'), (.32, .40, .672, .800, 'black'), (.10, .17, .665, .800, 'chrome')], rears=[(.68, .72, .375, .620, 'black'), (.255, .255, .765, .865, 'white')]),
    wheel=(.236, None, (.034, .044), .300, 5))

if __name__ == '__main__': run('Kaskaad', F)
