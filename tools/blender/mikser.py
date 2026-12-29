# B2131: the little open car with its roof up ('Mikser', the made-up "Mastaap Mikser"), after photographs of the best-known one of 1998-2005: small and low,
# a long round bonnet, almond lamps, a mouth like a smile, no line anywhere sharp, a black cloth roof that ends upright over a short boot, oval lamps
# behind and a brake lamp in the boot's lip, two doors, one pipe. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/mikser.py -- --out public/models/mikser.glb [--renders .debug/r]
# The real one: 3.975 m long, 1.68 wide, 1.225 high, wheelbase 2.265.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modern import *

def oval(x, z, w, h, n=12, tilt=0): return [(x + w * math.cos(t) * math.cos(tilt) - h * math.sin(t) * math.sin(tilt), z + w * math.cos(t) * math.sin(tilt) + h * math.sin(t) * math.cos(tilt)) for t in (2 * math.pi * (i + .5) / n for i in range(n))]
def front(s, surf, g, n, c):
    e = Eye(surf, g, 1, ('x', .545, .600), 28, 30); e.piece(oval(.010, .010, .185, .088, 12, .20), 'chrome', .008, 'black', .010); e.round(-.045, .000, .140, ('seam', 'head'), .010, .016, seg=12); e.piece(oval(.120, .036, .042, .044, 8), 'amber', .015)
    M = [(-x, z) for x, z in oval(0, .302, .330, .084, 16)]; face(surf, g, 1, M, 'black', .006); rim(surf, g, 1, M, -.022, .012, 'paint', both=False); kit.slats(surf, g, 1, [(.29, .302)], 'hub')
    for x in (.520,): face(surf, g, 1, oval(x, .350, .075, .034, 10), 'amber', .010)
    laid_plate(surf, g, 1, .398, None, .014); bonnet(s, surf, g, [(.440, 1.86), (.545, 1.60), (.590, 1.20), (.610, .72)], [[(.24, 1.78), (.30, 1.30), (.36, .80)]])

def flank(s, surf, g, n, c):
    A, B = sides(s, surf, g, n, c, None, handles=((-.42, .690),), pillars=(((.345, .82), (.335, .985), .030),), wide=.016, low=.300, lip=.026, w=.010,
        creases=(([(1.70, .560), (1.13, .660), (.50, .690), (-.60, .700), (-1.13, .730), (-1.75, .690)], .010, 'paint', .009),), mirror=(-.01, -.02, -.012), size=(.066, .054))
    band(surf, g, 'amber', [((3, .840 + e, .560), (3, .840 + e, .585), SIDE) for e in (-.032, .032)], .008, 1, True)
    line(surf, g, side([(.80, .220), (-.78, .220)]), SIDE, .030, 'black', .008)

def rear(s, surf, g, n, c):
    e = Eye(surf, g, -1, ('x', .565, .655), 26, 14); e.piece(oval(0, 0, .165, .090, 12, .10), 'tail', .008, 'black', .010); e.piece(oval(.085, .012, .046, .054, 8), 'amber', .015); e.piece(oval(-.105, -.030, .034, .034, 8), 'white', .015)
    across(surf, g, -1, [(.420, .800), (.385, .620), (.320, .560), (0, .560)]); laid_plate(surf, g, -1, .425); bar(surf, g, -1, .16, .772, .792, 'tail', .012)
    band(surf, g, 'black', [((-.40, -1.255, 3), (-.40, -1.240, 3), DOWN), ((.40, -1.255, 3), (.40, -1.240, 3), DOWN)], .004); strips(surf, g, -1, [(0, .215, .290), (.420, .215, .290), (.560, .230, .265)], 'black', .008)
    kit.pipes(surf, g, (-.44,), .255, .072, n.TAIL + .005); face(surf, g, -1, [(.560, .345), (.700, .352), (.700, .372), (.560, .365)], 'tail', .008)
    # the hoop of the roof behind the doors, the edge of the cloth over the rear window
    for y, w in ((-.700, .020),): line(surf, g, [(-.46, y, 3), (0, y - .02, 3), (.46, y, 3)], DOWN, w, 'hub', .008, both=False)

def far(f, lod, n):
    f.lamp(1, [('x', .42, .560, .650), ('x', .58, .565, .690), ('u', 1.66, .620, .700)], 'head'); f.lamp(-1, [('x', .42, .590, .710), ('x', .64, .580, .730), ('u', -1.80, .610, .720)][::1 if lod == 1 else 2], 'tail')
    f.quad(1, -.28, .28, .235, .370, 'black')
    if lod == 1: f.quad(-1, -.255, .255, .425, .525, 'white'); f.quad(1, -.255, .255, .398, .498, 'white')

F = kit.Numbers(nose=1.955, tail=-2.020, screen=(.640, .185), back=(-.800, -1.170), window=(.520, -.690), lean=.55, dip=.75, tumble=.30, keys=(1.45, 1.10, -.30, -.76), round=(.30, .26), bow=1.1,
    recolour=lambda y, z, up, m: 'black' if m == 'paint' and -1.19 < y < .17 and z > .88 else m,
    top=[(1.945, .520), (1.88, .590), (1.70, .665), (1.40, .735), (1.05, .795), (.77, .830), (.235, 1.150), (.10, 1.195), (-.15, 1.222), (-.40, 1.222), (-.65, 1.195), (-.800, 1.150), (-1.170, .870), (-1.40, .858), (-1.75, .845), (-1.92, .830), (-1.99, .800)],
    belt=[(1.88, .540), (1.70, .645), (1.40, .715), (1.133, .752), (.80, .770), (.520, .790), (0, .815), (-.690, .835), (-1.133, .845), (-1.50, .825), (-1.99, .755)],
    glass=[(1.88, .570), (1.70, .680), (1.40, .750), (1.133, .784), (.80, .796), (.520, .806), (.495, .825), (.300, .985), (.170, 1.055), (0, 1.095), (-.30, 1.110), (-.560, 1.080), (-.640, 1.030), (-.690, .855), (-.76, 1.040), (-.95, .970), (-1.133, .872), (-1.50, .848), (-1.99, .775)],
    half=[(1.955, .690), (1.60, .790), (1.133, .838), (.6, .815), (0, .806), (-.6, .815), (-1.133, .840), (-1.6, .800), (-2.020, .700)], shoulder=[(1.955, .040), (1.133, .085), (.520, .085), (-.60, .085), (-1.133, .130), (-2.020, .080)],
    flat=[(1.955, .390), (1.40, .540), (.640, .600), (.185, .515), (-.30, .490), (-.800, .440), (-1.170, .500), (-1.5, .560), (-2.020, .520)], drop=[(1.955, .010), (1.10, .004), (.640, .014), (.185, .030), (-.30, .042), (-.80, .036), (-1.17, .010), (-2.020, .016)],
    nose_at=[(.16, .070), (.24, .015), (.34, 0), (.44, .008), (.52, .040), (.60, .100), (.70, .20)], tail_at=[(.20, .110), (.28, .040), (.40, 0), (.52, .002), (.62, .020), (.74, .045), (.82, .065), (.90, .09)],
    more=dict(ZB=[(1.955, .185), (1.5, .165), (-1.5, .165), (-2.020, .215)], ARCH={'front': .036, 'rear': .036}, FLANK=((.060, 0), (.018, .24), (0, .52), (.008, .76), (.034, .93)), BULGE={'nose': .11, 'tail': .08}), front=front, rear=rear, flank=flank, far=far,
    wheel=lambda R: spokes(R, .72, 5, None, (.036, .050), .052), show=0xb3262b)

if __name__ == '__main__': run('Mikser', F)
