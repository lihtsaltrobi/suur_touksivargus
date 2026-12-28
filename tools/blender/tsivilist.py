# B2128: the spaceship among hatchbacks ('Tsivilist', the made-up "Hunnik Tsivilist"), after photographs of the best-known one of 2006-2011: one
# arch from the bonnet to the tail, a single glass strip of lamps and grille across the whole front, three-cornered fog lamps, a rear window cut in
# two by a wing, a red band across the tail, three-cornered exhausts, no handles to be seen on the rear doors. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/tsivilist.py -- --out public/models/tsivilist.glb [--renders .debug/r]
# The real one: 4.25 m long, 1.765 wide, 1.46 high, wheelbase 2.635.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family import *

def front(s, surf, g, n, c):
    lamp = [('x', 0, .650, .728), ('x', .36, .652, .740), ('x', .44, .646, .748), ('x', .68, .656, .778), ('u', 1.94, .678, .796), ('u', 1.74, .752, .836), ('u', 1.52, .850, .872)]
    kit.around_end(surf, g, 'black', 1, 42, [(w, a, lo - .010, hi + .010) for w, a, lo, hi in lamp], .004); kit.around_end(surf, g, 'chrome', 1, 42, lamp, .008)
    face(surf, g, 1, mirror_pts([(.385, .662), (.405, .728)]), 'hub', .012); bar(surf, g, 1, .37, .690, .704, 'chrome', .016)
    for x, z, w, a in ((.520, .704, .078, 14), (.655, .722, .092, 32)): kit.round_light(surf, g, 1, x, z, w, a, .013, ('hub', 'head'), .013)
    field(surf, g, 1, [('u', 1.90, .706, .736), ('u', 1.70, .782, .806)], 'amber', .013)
    P = mirror_pts([(.500, .275), (.545, .330), (.440, .432)]); face(surf, g, 1, P, 'black')
    for z, x in ((.310, .50), (.345, .50), (.380, .46)): kit.slats(surf, g, 1, [(x, z)], 'hub')
    plate(surf, g, 1, .455, 'black', .018)
    field(surf, g, 1, [('x', .590, .330, .350), ('x', .735, .306, .436), ('u', 2.02, .330, .436)], 'black', .004); field(surf, g, 1, [('x', .622, .334, .350), ('x', .725, .322, .418)], 'white', .010)
    foot(s, surf, g, 1, .016); bonnet(s, surf, g, [(.660, 1.70), (.705, 1.45), (.700, 1.22)], [[(.34, 2.05), (.44, 1.65), (.56, 1.28)]])

def rear(s, surf, g, n, c):
    lamp = [('x', 0, .905, 1.000), ('x', .42, .905, 1.002), ('x', .68, .908, 1.006), ('u', -1.80, .918, 1.012), ('u', -1.62, .985, 1.018)]
    kit.around_end(surf, g, 'black', -1, 42, [(w, a, lo - .010, hi + .010) for w, a, lo, hi in lamp], .004); kit.around_end(surf, g, 'tail', -1, 42, lamp, .009)
    field(surf, g, -1, [('x', .400, .922, .945), ('x', .665, .924, .948)], 'white', .014)
    for x in (.385, .56): across(surf, g, -1, [(x, 1.000), (x, .908)], .010, lift=.016)
    # the upper pane runs on over the falling roof
    up = lambda e, m, l: band(surf, g, m, [((x * w, y, 0), (x * w2, y2, 0), DOWN) for y, w, y2, w2 in ((-1.665, .545 + e, -1.20 + e, .480 + e),) for x in (-1, -.5, 0, .5, 1)], l)
    up(.022, 'black', .003); up(0, 'glass', .007)
    # the wing across the window, and dark glass below it as well
    y = surf.hit((0, -3.7, 1.115), BACK)[0].y; w = .585
    kit.slab(g, [[(x, y + .10, 1.085 + h), (x, y - .055, 1.100 + h), (x, y - .060, 1.122 + h), (x, y + .06, 1.128 + h)] for x, h in ((-w, -.012), (-.30, 0), (0, .004), (.30, 0), (w, -.012))], 'paint')
    band(surf, g, 'black', flat(-1, mirrored([(0, 1.026, 1.090), (.50, 1.026, 1.082), (.585, 1.036, 1.072)])), .005, 1, True)
    across(surf, g, -1, [(.60, .905), (.575, .680), (.50, .640), (0, .640)]); plate(surf, g, -1, .775)
    face(surf, g, -1, mirror_pts([(.480, .265), (.440, .400)]), 'black', .005)
    for z in (.300, .335, .370): kit.slats(surf, g, -1, [(.44, z)], 'hub')
    field(surf, g, -1, [('x', .515, .290, .300), ('x', .690, .290, .384)], 'chrome', .010); field(surf, g, -1, [('x', .550, .302, .306), ('x', .676, .302, .360)], 'black', .016)
    band(surf, g, 'tail', flat(-1, [(.300, .350, .376), (.430, .350, .376)]), .014, 1, True); foot(s, surf, g, -1, .016, .54)

F = kit.Numbers(kind='hatch', nose=2.200, tail=-2.040, screen=(1.12, .16), window=(1.12, -1.36), last=[(-1.02, 1.27), (-1.16, 1.19), (-1.29, 1.09)], lean=1.2,
    top=[(2.17, .715), (2.06, .782), (1.80, .878), (1.50, .962), (1.25, 1.018), (.21, 1.392), (0, 1.434), (-.28, 1.458), (-.70, 1.440), (-1.10, 1.386), (-1.45, 1.300), (-1.66, 1.226)],
    belt=[(2.17, .640), (1.80, .795), (1.50, .850), (1.3175, .876), (1.12, .902), (.40, .946), (-.30, .985), (-1.0, 1.028), (-1.30, 1.046), (-1.90, 1.010)],
    glass=[(2.17, .690), (1.80, .845), (1.50, .902), (1.3175, .930), (1.12, .952), (.16, 1.304), (-.10, 1.352), (-.42, 1.366), (-.80, 1.332), (-1.02, 1.276), (-1.16, 1.196), (-1.29, 1.100), (-1.36, 1.120), (-1.50, 1.180)],
    nose_at=[(.18, .120), (.25, .040), (.34, .006), (.44, 0), (.56, .008), (.66, .030), (.74, .070), (.84, .13)],
    tail_at=[(.22, .080), (.30, .025), (.40, 0), (.55, 0), (.64, .016), (.80, .032), (.95, .062), (1.02, .105), (1.10, .200), (1.22, .370), (1.34, .540), (1.44, .600)],
    more=dict(FLANK=((.036, 0), (.012, .24), (0, .50), (.010, .74), (.032, .88))), front=front, rear=rear,
    side=dict(rear=[(-.80, .310), (-.90, .42), (-.99, .62), (-1.05, .82), (-1.06, 1.02)], handles=((-.05, .876),), lip=.044,
        pillars=(((-.22, 1.000), (-.27, 1.368), .110),),
        creases=(([(1.70, .770), (.80, .845), (-.30, .885), (-1.30, .930), (-1.75, .930)], .012, 'paint', .012), ([(.80, .455), (-.86, .470)], .012, 'black', .006), ([(1.78, .600), (1.70, .600)], .009, 'black', .003), ([(-1.66, .640), (-1.90, .650)], .009, 'black', .003))),
    far=dict(head=[('x', .42, .652, .745), ('x', .70, .668, .790), ('u', 1.68, .760, .850)], tail=[('x', .02, .905, 1.0), ('x', .69, .908, 1.006), ('u', -1.72, .930, 1.014)],
        fronts=[(.38, .40, .655, .735, 'black'), (.53, .45, .275, .432, 'black')], rears=[(.255, .255, .775, .875, 'white')]),
    wheel=(.232, None, (.022, .034), .284, 7))

if __name__ == '__main__': run('Tsivilist', F)
