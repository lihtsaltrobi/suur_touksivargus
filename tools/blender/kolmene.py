# B2128: the small rear-driven saloon ('Kolmene', the made-up "Memm Kolmene"), after photographs of the best-known one of 2005-2011: a long
# bonnet over a short front overhang, two rounded grille openings side by side in bright frames, lamps with two bright rings under a brow, a
# side window that bends forwards again at its rear foot, L-shaped lamps behind and a short high boot. No maker's name, badge or lettering.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kolmene.py -- --out public/models/kolmene.glb [--renders .debug/r]
# The real one: 4.531 m long, 1.817 wide, 1.418 high, wheelbase 2.76.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family import *

KIDNEY = [(.018, .690), (.026, .724), (.056, .742), (.262, .740), (.312, .722), (.326, .690), (.306, .622), (.258, .588), (.062, .588), (.026, .612)]
def front(s, surf, g, n, c):
    lamp = [('x', .425, .640, .685), ('x', .480, .618, .716), ('x', .600, .606, .738), ('x', .700, .608, .750), ('u', 1.92, .622, .768), ('u', 1.78, .680, .786), ('u', 1.70, .750, .792)]
    lens(surf, g, 1, lamp, 'hub'); field(surf, g, 1, [('x', .490, .702, .717), ('x', .600, .720, .739), ('x', .700, .730, .751), ('u', 1.92, .744, .769), ('u', 1.76, .770, .789)], 'white', .012)
    for x, z, w, a in ((.548, .666, .092, 14), (.690, .672, .112, 34)): kit.round_light(surf, g, 1, x, z, w, a, .013, ('white', 'head'), .013)
    field(surf, g, 1, [('u', 1.90, .640, .690), ('u', 1.80, .690, .725)], 'amber', .012)
    face(surf, g, 1, KIDNEY, 'black', .005)
    for i in range(5):
        x = .066 + i * .052; band(surf, g, 'hub', flat(1, [(x - .004, .602, .728), (x + .004, .602, .728)]), .011, 1, True)
    rim(surf, g, 1, KIDNEY, .018, .020, 'chrome'); plate(surf, g, 1, .448, None, .014)
    face(surf, g, 1, mirror_pts([(.36, .272), (.44, .395)]), 'black'); kit.slats(surf, g, 1, [(.38, .332)], 'hub')
    field(surf, g, 1, [('x', .510, .298, .372), ('x', .680, .306, .382), ('u', 1.95, .325, .390)], 'black', .004); kit.round_light(surf, g, 1, .690, .346, .070, 28, .008, ('seam', 'white'), .012)
    foot(s, surf, g, 1, .020)
    bonnet(s, surf, g, [(.690, 1.80), (.735, 1.4), (.722, .74)], [[(.345, 2.02), (.42, 1.55), (.56, .80)], [(.10, 2.03), (.15, 1.5), (.22, .84)]], .009)

def rear(s, surf, g, n, c):
    # the side window's rear foot bends forwards: paint over the last corner of the glass, its frame up the bend
    k = s.c['ZS'](-1.12); band(surf, g, 'paint', [((3, y, .985), (3, y, z), SIDE) for y, z in ((-1.120, k + .002), (-1.235, 1.088), (-1.285, 1.092))], .007, 1, True)
    line(surf, g, side([(-1.115, k + .006), (-1.238, 1.092)]), SIDE, .020, 'chrome', .012)
    lamp = [('x', .440, .792, .872), ('x', .572, .776, .896), ('x', .592, .734, .902), ('x', .70, .730, .916), ('u', -2.20, .738, .925), ('u', -2.08, .765, .925), ('u', -1.99, .850, .915)]
    lens(surf, g, -1, lamp, 'tail'); field(surf, g, -1, [('x', .460, .842, .860), ('x', .575, .850, .874), ('x', .70, .858, .886), ('u', -2.16, .866, .896)], 'white')
    across(surf, g, -1, [(.584, .908), (.580, .770)], .010, lift=.016)
    line(surf, g, [(.600, -1.78, 3), (.625, -1.98, 3), (.615, -2.22, 3)], DOWN); across(surf, g, -1, [(.582, .738), (.560, .672), (.48, .640), (0, .640)])
    plate(surf, g, -1, .715); bar(surf, g, -1, .30, .832, .848, 'hub', .014)
    top = lambda x: surf.hit((x, n.TAIL + .10, 3), DOWN)[0].z                                    # the lip of the lid
    kit.slab(g, [[(x, n.TAIL + .20, top(x) - .006), (x, n.TAIL + .02, top(x) + h), (x, n.TAIL + .01, top(x) + h - .018), (x, n.TAIL + .08, top(x) - .040)] for x, h in ((-.60, .002), (-.35, .010), (0, .012), (.35, .010), (.60, .002))], 'paint')
    band(surf, g, 'tail', flat(-1, [(.500, .400, .425), (.690, .402, .425)]), .006, 1, True); foot(s, surf, g, -1, .055, .52); kit.pipes(surf, g, (-.50, -.42), .300, .068, n.TAIL + .02)
    band(surf, g, 'tail', [((x, n.REAR_GLASS[0] - .070, 0), (x, n.REAR_GLASS[0] - .035, 0), DOWN) for x in (-.13, .13)], .006)

F = kit.Numbers(kind='saloon', nose=2.150, tail=-2.370, screen=(.64, -.07), back=(-1.10, -1.72), window=(.64, -1.27), turns=(-1.13, -1.21), lean=.40,
    top=[(2.13, .735), (2.06, .795), (1.85, .868), (1.50, .930), (1.10, .970), (.77, 1.000), (-.02, 1.345), (-.20, 1.388), (-.45, 1.415), (-.75, 1.408), (-1.0, 1.375), (-1.10, 1.350), (-1.72, 1.078), (-1.95, 1.060), (-2.36, 1.045)],
    belt=[(2.13, .640), (1.90, .745), (1.38, .838), (.90, .898), (.64, .930), (0, .962), (-.90, .996), (-1.27, 1.000), (-1.72, .965), (-2.36, .905)],
    glass=[(2.13, .695), (1.90, .812), (1.38, .897), (.90, .940), (.64, .962), (-.07, 1.288), (-.30, 1.330), (-.60, 1.334), (-.80, 1.310), (-1.0, 1.246), (-1.13, 1.172), (-1.21, 1.112), (-1.27, 1.064), (-1.50, 1.032), (-1.72, 1.005), (-2.36, .945)],
    nose_at=[(.18, .090), (.24, .025), (.32, 0), (.60, 0), (.68, .012), (.75, .030), (.85, .060)],
    tail_at=[(.24, .050), (.32, .012), (.42, 0), (.60, 0), (.66, .020), (.74, .065), (.95, .075), (1.05, .050), (1.4, .050)],
    more=dict(FLANK=((.036, 0), (.012, .24), (0, .50), (.022, .78), (.026, .87))), front=front, rear=rear,
    side=dict(edge='black', over='chrome', rear=[(-.80, .300), (-.90, .36), (-.99, .52), (-1.08, .72), (-1.14, .86), (-1.15, .99)], handles=((-.16, .842), (-1.02, .862)),
        pillars=(((-.31, .980), (-.37, 1.330), .115), ((-.90, 1.000), (-.92, 1.298), .036)), lip=.036,
        creases=(([(1.70, .735), (1.0, .795), (-.27, .822)], .010, 'paint', .010), ([(1.80, .600), (1.72, .600)], .009, 'black', .003), ([(-1.72, .640), (-2.10, .655)], .009, 'black', .003))),
    far=dict(head=[('x', .44, .625, .725), ('x', .70, .612, .765), ('u', 1.78, .690, .800)], tail=[('x', .45, .750, .885), ('x', .72, .738, .905), ('u', -2.05, .770, .920)],
        fronts=[(.290, .326, .585, .745, 'chrome'), (.265, .300, .605, .725, 'black'), (.36, .44, .272, .395, 'black')], rears=[(.255, .255, .715, .815, 'white')]),
    wheel=(.232, (.13, .16), (.020, .016), .284, 5))

if __name__ == '__main__': run('Kolmene', F)
