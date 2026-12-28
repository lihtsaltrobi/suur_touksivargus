# B2128: the taxi of the taxis ('Eeklaas', the made-up "Merisiga E-klaas"), after photographs of the best-known big saloon of 2009-2013: an
# upright grille of bright bars in a heavy bright frame, two slanting four-cornered lamps on each side, a raised brow over the rear wheel that
# runs into the lamp, a long soft boot, wide pointed lamps behind, bright lines round the glass and the bumpers. No maker's name, badge or star.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/eeklaas.py -- --out public/models/eeklaas.glb [--renders .debug/r]
# The real one: 4.868 m long, 1.854 wide, 1.47 high, wheelbase 2.874.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family import *

def front(s, surf, g, n, c):
    # the small lamp by the grille and the large one outside it, a strip of paint between them
    small = [('x', .402, .602, .616), ('x', .456, .600, .748), ('x', .496, .602, .756), ('x', .556, .728, .758)]; band(surf, g, 'black', flat(1, [(x, lo - .009, hi + .009) for _, x, lo, hi in small]), .003, 1, True)
    band(surf, g, 'chrome', flat(1, [(x, lo, hi) for _, x, lo, hi in small]), .007, 1, True); band(surf, g, 'head', flat(1, [(.430, .616, .650), (.462, .616, .724), (.490, .622, .736), (.524, .706, .740)]), .012, 1, True)
    lamp = [('x', .528, .600, .612), ('x', .592, .598, .764), ('x', .730, .612, .790), ('u', 2.04, .634, .810), ('u', 1.86, .716, .838), ('u', 1.75, .812, .850)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 2.02, .652, .690), ('u', 1.86, .726, .758)], 'amber', .012); kit.round_light(surf, g, 1, .690, .692, .134, 28, .012, ('hub', 'head'), .013)
    G = mirror_pts([(.262, .570), (.292, .600), (.366, .770), (.350, .806)]); face(surf, g, 1, G, 'black', .004)
    for z in (.618, .660, .702, .744): kit.slats(surf, g, 1, [(.285 + (z - .600) * .42, z)], 'chrome', .0075, .016)
    rim(surf, g, 1, G, .030, .028, 'chrome', both=False); plate(surf, g, 1, .425, None, .016)
    face(surf, g, 1, mirror_pts([(.44, .285), (.48, .392)]), 'black'); kit.slats(surf, g, 1, [(.45, .335)], 'hub')
    field(surf, g, 1, [('x', .555, .300, .376), ('x', .700, .306, .386), ('u', 2.08, .322, .388)], 'black', .004)
    for x, a in ((.608, 16), (.700, 28)): kit.round_light(surf, g, 1, x, .342, .070, a, .010, ('chrome', 'white'), .012, 6)
    foot(s, surf, g, 1, .016, .60, 'chrome')
    bonnet(s, surf, g, [(.700, 1.92), (.745, 1.45), (.735, .88)], [[(.36, 2.16), (.44, 1.60), (.56, .94)]], .010)

def rear(s, surf, g, n, c):
    lamp = [('x', .455, .842, .905), ('x', .560, .778, .922), ('x', .70, .752, .930), ('u', -2.36, .756, .936), ('u', -2.20, .800, .936), ('u', -2.08, .885, .930)]
    lens(surf, g, -1, lamp, 'tail'); field(surf, g, -1, [('x', .500, .850, .872), ('x', .70, .836, .866), ('u', -2.28, .846, .876)], 'white')
    across(surf, g, -1, [(.588, .925), (.582, .774)], .010, lift=.016); line(surf, g, [(.605, -1.90, 3), (.625, -2.1, 3), (.612, -2.36, 3)], DOWN)
    across(surf, g, -1, [(.582, .774), (.555, .672), (.48, .632), (0, .632)]); plate(surf, g, -1, .712); bar(surf, g, -1, .34, .836, .862, 'chrome', .016)
    top = lambda x: surf.hit((x, n.TAIL + .10, 3), DOWN)[0].z
    kit.slab(g, [[(x, n.TAIL + .20, top(x) - .006), (x, n.TAIL + .02, top(x) + h), (x, n.TAIL + .01, top(x) + h - .016), (x, n.TAIL + .08, top(x) - .036)] for x, h in ((-.60, .001), (-.35, .008), (0, .010), (.35, .008), (.60, .001))], 'paint')
    kit.around_end(surf, g, 'chrome', -1, 42, [('x', 0, .452, .468), ('x', .62, .452, .468), ('u', -2.30, .456, .472), ('u', -1.88, .456, .470)], .012)
    foot(s, surf, g, -1, .050, .54); band(surf, g, 'tail', [((x, n.REAR_GLASS[0] - .070, 0), (x, n.REAR_GLASS[0] - .035, 0), DOWN) for x in (-.13, .13)], .006)

F = kit.Numbers(kind='saloon', nose=2.300, tail=-2.525, screen=(.76, .02), back=(-1.18, -1.86), window=(.76, -1.42), turns=(-1.24, -1.34), lean=.45,
    top=[(2.27, .810), (2.20, .846), (2.02, .900), (1.60, .968), (1.20, 1.008), (.89, 1.034), (.07, 1.392), (-.15, 1.438), (-.50, 1.468), (-.85, 1.460), (-1.08, 1.430), (-1.18, 1.402), (-1.86, 1.106), (-2.10, 1.082), (-2.40, 1.060), (-2.52, 1.052)],
    belt=[(2.27, .680), (2.00, .785), (1.60, .848), (1.437, .872), (1.0, .920), (.76, .948), (0, .980), (-1.0, 1.008), (-1.42, 1.012), (-1.90, .985), (-2.50, .930)],
    glass=[(2.27, .745), (2.00, .848), (1.60, .912), (1.437, .934), (1.0, .966), (.76, .984), (.02, 1.332), (-.22, 1.376), (-.55, 1.388), (-.90, 1.354), (-1.10, 1.300), (-1.24, 1.226), (-1.34, 1.146), (-1.42, 1.066), (-1.62, 1.050), (-1.90, 1.032), (-2.50, .968)],
    nose_at=[(.18, .090), (.25, .020), (.33, 0), (.52, 0), (.62, .015), (.72, .038), (.80, .058), (.88, .085)],
    tail_at=[(.24, .060), (.32, .015), (.42, 0), (.58, 0), (.66, .022), (.74, .056), (.92, .072), (1.02, .060), (1.4, .060)],
    more=dict(FLANK=((.034, 0), (.010, .24), (0, .50), (.012, .76), (.028, .88))), front=front, rear=rear,
    side=dict(edge='chrome', rear=[(-.86, .310), (-.97, .42), (-1.08, .64), (-1.16, .82), (-1.22, .99), (-1.24, 1.005)], handles=((-.17, .858), (-1.08, .884)),
        pillars=(((-.33, .998), (-.39, 1.378), .110), ((-1.00, 1.018), (-1.02, 1.330), .036)),
        creases=(([(-.92, .690), (-1.08, .800), (-1.28, .870), (-1.55, .905), (-1.90, .908), (-2.14, .890)], .030, 'paint', .018),
            ([(1.02, .640), (.10, .730), (-.90, .800)], .010, 'paint', .010), ([(.90, .420), (-.98, .430)], .012, 'chrome', .012), ([(1.88, .640), (1.80, .640)], .009, 'black', .003), ([(-1.80, .640), (-2.30, .660)], .009, 'black', .003))),
    far=dict(head=[('x', .46, .612, .740), ('x', .73, .620, .785), ('u', 1.88, .700, .825)], tail=[('x', .48, .800, .915), ('x', .73, .760, .928), ('u', -2.18, .800, .930)],
        fronts=[(.285, .385, .560, .820, 'chrome'), (.255, .345, .590, .785, 'black'), (.44, .48, .285, .392, 'black')], rears=[(.255, .255, .712, .812, 'white')]),
    wheel=(.236, (.14, .14), (.022, .018), .290, 5))

if __name__ == '__main__': run('Eeklaas', F)
