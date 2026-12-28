# B2128: the family hatchback with a kind eye ('Fookus', the made-up "Vorst Fookus"), after photographs of the best-known one of 2008-2011: a
# short bonnet, big bright lamps swept back over the wings, a slim grille under a bright bar and a large one in the bumper that narrows to the
# ground, a round roof, and its red lamps standing high up both sides of the rear window. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/fookus.py -- --out public/models/fookus.glb [--renders .debug/r]
# The real one: 4.342 m long, 1.84 wide, 1.497 high, wheelbase 2.64.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family import *

def front(s, surf, g, n, c):
    lamp = [('x', .425, .640, .696), ('x', .540, .628, .748), ('x', .680, .638, .784), ('u', 1.92, .664, .808), ('u', 1.74, .738, .846), ('u', 1.62, .822, .868)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 1.80, .738, .806), ('u', 1.68, .798, .842)], 'amber', .012)
    for x, z, w, a in ((.545, .696, .098, 14), (.690, .722, .128, 34)): kit.round_light(surf, g, 1, x, z, w, a, .012, ('hub', 'head'), .013)
    face(surf, g, 1, mirror_pts([(.320, .648), (.392, .738)]), 'black'); kit.slats(surf, g, 1, [(.335, .676), (.358, .706)], 'hub')
    G = mirror_pts([(.392, .738), (.402, .764)]); face(surf, g, 1, G, 'chrome', .014)
    P = mirror_pts([(.420, .272), (.560, .420), (.520, .555)]); face(surf, g, 1, P, 'black')
    for z, x in ((.310, .43), (.350, .47), (.390, .51)): kit.slats(surf, g, 1, [(x, z)], 'hub')
    bar(surf, g, 1, .53, .500, .530, 'paint', .012); plate(surf, g, 1, .425, None, .020)
    field(surf, g, 1, [('x', .610, .368, .400), ('x', .690, .352, .440), ('u', 1.95, .366, .458)], 'black', .004); kit.round_light(surf, g, 1, .690, .398, .074, 30, .009, ('seam', 'white'), .012)
    foot(s, surf, g, 1, .020); bonnet(s, surf, g, [(.700, 1.70), (.735, 1.35), (.735, 1.02)], [[(.43, 2.02), (.50, 1.60), (.62, 1.10)]])

def rear(s, surf, g, n, c):
    # from the belt line to the roof between the window and the flank: red, a clear stripe inside it
    Z = (1.010, 1.090, 1.180, 1.260, 1.335); tall(surf, g, 'black', pillar(surf, (1.000, *Z[1:4], 1.345), .155, .172), .003); tall(surf, g, 'tail', pillar(surf, Z, .145, .150))
    tall(surf, g, 'white', pillar(surf, (1.110, 1.190, 1.280), .115, .070), .015)
    across(surf, g, -1, [(.655, .985), (.655, .800), (.630, .700), (.560, .665), (0, .665)]); plate(surf, g, -1, .775); bar(surf, g, -1, .29, .900, .925, 'chrome', .012)
    across(surf, g, -1, [(-.64, .985), (.64, .985)], .008); across(surf, g, -1, [(0, 1.080), (.40, 1.110)], .018, lift=.012); kit.spoiler(s, g, .13, .026, .47)
    band(surf, g, 'tail', flat(-1, [(.560, .385, .430), (.735, .392, .440)]), .008, 1, True); foot(s, surf, g, -1, .060, .54); kit.pipes(surf, g, (-.50,), .310, .070, n.TAIL + .02)

F = kit.Numbers(kind='hatch', nose=2.185, tail=-2.150, screen=(.93, .08), window=(.93, -1.58), last=[(-1.20, 1.3), (-1.38, 1.2), (-1.50, 1.1)], lean=1.3,
    top=[(2.16, .765), (2.08, .828), (1.90, .900), (1.50, .985), (1.15, 1.040), (1.06, 1.052), (.13, 1.425), (-.08, 1.472), (-.36, 1.495), (-.75, 1.488), (-1.10, 1.455), (-1.40, 1.405), (-1.62, 1.355)],
    belt=[(2.16, .655), (1.90, .785), (1.60, .858), (1.32, .900), (.93, .945), (.20, .980), (-.60, 1.015), (-1.20, 1.050), (-1.50, 1.078), (-2.00, 1.040)],
    glass=[(2.16, .712), (1.90, .846), (1.60, .915), (1.32, .955), (.93, .995), (.08, 1.340), (-.18, 1.392), (-.55, 1.408), (-.90, 1.378), (-1.20, 1.300), (-1.38, 1.205), (-1.50, 1.110), (-1.58, 1.180), (-1.66, 1.300)],
    nose_at=[(.18, .100), (.25, .025), (.34, 0), (.50, .002), (.62, .018), (.70, .038), (.78, .070), (.86, .12)],
    tail_at=[(.22, .110), (.30, .040), (.40, 0), (.58, 0), (.64, .020), (.70, .045), (.85, .060), (.98, .095), (1.05, .150), (1.20, .310), (1.36, .490), (1.46, .560)],
    more=dict(FLANK=((.036, 0), (.010, .24), (0, .50), (.008, .74), (.030, .89))), front=front, rear=rear,
    side=dict(rear=[(-.78, .310), (-.88, .42), (-.98, .62), (-1.08, .82), (-1.12, 1.03)], handles=((-.10, .880), (-.98, .918)),
        pillars=(((-.26, 1.000), (-.32, 1.402), .105), ((-1.10, 1.050), (-1.10, 1.340), .070)),
        creases=(([(.85, .800), (0, .815), (-1.05, .850)], .010, 'paint', .010), ([(.86, .420), (-.80, .430)], .040, 'paint', .012), ([(1.74, .640), (1.66, .640)], .009, 'black', .003), ([(-1.68, .690), (-1.98, .700)], .009, 'black', .003))),
    far=dict(head=[('x', .44, .645, .735), ('x', .72, .660, .815), ('u', 1.68, .790, .875)], tail=[('x', .670, 1.010, 1.340), ('x', .690, 1.010, 1.300), ('u', -1.75, 1.030, 1.280)],
        fronts=[(.43, .53, .275, .555, 'black'), (.33, .40, .650, .755, 'black')], rears=[(.255, .255, .775, .875, 'white')]),
    wheel=(.232, None, (.030, .040), .284, 5))

if __name__ == '__main__': run('Fookus', F)
