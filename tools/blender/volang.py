# B2130: the director's car ('Volang', the made-up "Volang 24"), after photographs of the best-known one of 1970-1985: long, low and level, a flat
# bonnet and as flat a boot, a grille of upright bright ribs from lamp to lamp, one round lamp a side, indicators round the corners over the bumper,
# upright red lamps on the rear corners, a bright air slot on the pillar behind the doors, a bright line under the glass. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/volang.py -- --out public/models/volang.glb [--renders .debug/r]
# The real one: 4.735 m long, 1.80 wide, 1.49 high, wheelbase 2.80.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

def front(s, surf, g, n, c):
    G = mirror_pts([(.590, .628), (.606, .650), (.590, .822)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .018, .030, 'chrome', both=False)
    for i in range(14):
        x = .022 + i * .0425; band(surf, g, 'chrome', flat(1, [(x - .0085, .640, .812), (x + .0085, .640, .812)]), .020, 1, True)
    bar(surf, g, 1, .585, .716, .728, 'chrome', .024)
    eyes(surf, g, .715, .722, .108, .020, 2, 5, .014); across(surf, g, 1, [(-.80, .585), (.80, .585)], .014, 'chrome', .010)
    bumper(g, 1, corner(2.235, 1.80, .895, 1, .070, .040), .405, .515); horns(g, 1, 2.205, .400, .380, .580, 'chrome', .024, .056); plate(g, 2.250, 1, .325)
    lens(surf, g, 1, [('x', .700, .525, .575), ('x', .820, .525, .575), ('u', 2.02, .525, .575)], 'amber', None, slant=45)
    lid(surf, g, [(.735, 2.08), (.740, 1.45), (.705, .92)]); lid(surf, g, [(.34, 2.10), (.42, 1.40), (.50, .95)], w=.007); screens(s, surf, g, n)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.92, .370), (-1.010, .45), (-1.080, .60), (-1.240, .72), (-1.325, .82), (-1.330, .965)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .017, .007, 'chrome'); pillar(surf, g, (B, belt(B)), (B - .010, 1.400), .070); pillar(surf, g, (-.995, belt(-1) + .01), (-1.000, 1.385), .018, 'chrome', .008); pillar(surf, g, (.430, belt(.43) + .01), (.420, 1.350), .018, 'chrome', .008)
    strip(surf, g, [(.70, .955), (0, .962), (-1.33, .968), (-1.62, .958)], .016); strip(surf, g, [(2.04, .800), (1.20, .842), (-1.30, .856), (-2.32, .835)], .012, 'paint', .011); strip(surf, g, [(1.00, .360), (-1.00, .360)], .020)
    catch(surf, g, (B + .130, -1.195), .905, half=.070, high=.014); strip(surf, g, [(-1.372, 1.045), (-1.200, 1.270)], .044, 'chrome', .010); strip(surf, g, [(-1.380, 1.062), (-1.236, 1.246)], .018, 'black', .014)
    band(surf, g, 'amber', [((3, 1.86 + e, .735), (3, 1.86 + e, .770), SIDE) for e in (-.022, .022)], .010, 1, True)
    mirror(g, .800, .53, .985); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .380, .034); under(g, .62, 1.70, -2.00, .220, .29); flaps(g, .765, (1.005, -1.795), .18, .36)

def rear(s, surf, g, n, c):
    y = n.TAIL
    for m in (1, -1):                                        # the lamps stand out of the corners as bodies of their own
        for a, b, o, u, lo, hi, mat in ((.738, .856, .016, .105, .622, .892, 'chrome'), (.748, .862, .024, .090, .716, .880, 'tail'), (.748, .862, .024, .090, .636, .706, 'white')): box(g, a * m, b * m, y - o, y + u, lo, hi, mat)
    across(surf, g, -1, [(-.700, .878), (.700, .878)], .022, 'chrome', .010); across(surf, g, -1, [(.705, .905), (.700, .620), (0, .620)]); lid(surf, g, [(.660, -1.62), (.705, -1.80), (.710, y + .06)]); plate(g, y - .026, -1, .665)
    bumper(g, -1, corner(-2.485, -2.10, .895, -1, .070, .034), .415, .530); horns(g, -1, -2.455, .330, .390, .620, 'chrome', .024, .056); exhaust(g, -.45, y + .02, .285)

def far(f, lod, n):
    k = 6 if lod == 1 else 4; f.round(1, .715, .722, .118, 'chrome', k); f.round(1, .715, .722, .098, 'head', k, gap=.018); y = f.quad(1, -.600, .600, .628, .822, 'chrome')
    f.quad(-1, .745, .850, .715, .875, 'tail'); f.bar(1, 2.230, 1.80, .890, .405, .515, ends=lod == 1); f.bar(-1, -2.480, -2.10, .890, .415, .530, ends=lod == 1)
    if lod == 1:
        for i in range(4): f.quad(1, .06 + i * .14, .12 + i * .14, .642, .808, 'black', y=y + .005)
        f.quad(1, .71, .84, .525, .575, 'amber'); f.quad(-1, -.70, .70, .868, .888, 'chrome'); f.quad(-1, -.255, .255, .665, .765, 'white', gap=.02); f.quad(1, -.255, .255, .325, .403, 'white', y=2.245)

F = kit.Numbers(nose=2.165, tail=-2.425, screen=(.885, .455), back=(-1.095, -1.590), window=(.690, -1.315), lean=.28, dip=.30, tumble=.33, bow=.55, keys=(1.80, .10, -2.0),
    top=[(2.155, .845), (2.10, .872), (1.80, .915), (1.40, .945), (.905, .985), (.46, 1.432), (.32, 1.464), (.05, 1.484), (-.40, 1.490), (-.85, 1.476), (-1.095, 1.440), (-1.59, 1.000), (-1.78, .984), (-2.28, .948), (-2.38, .935), (-2.42, .910)],
    belt=[(2.155, .800), (1.80, .862), (1.40, .890), (.885, .930), (.690, .966), (0, .972), (-1.315, .980), (-1.59, .960), (-2.42, .875)],
    glass=[(2.155, .826), (1.80, .892), (1.40, .920), (.885, .950), (.690, .976), (.665, 1.000), (.410, 1.330), (.365, 1.392), (-.15, 1.408), (-.980, 1.396), (-1.045, 1.366), (-1.295, 1.012), (-1.315, .990), (-1.59, .978), (-2.42, .896)],
    half=[(2.165, .855), (1.85, .874), (1.2, .880), (0, .876), (-1.3, .880), (-2.1, .874), (-2.425, .856)], shoulder=[(2.165, .022), (1.60, .040), (.885, .076), (0, .086), (-1.315, .084), (-1.70, .052), (-2.425, .018)],
    flat=[(2.165, .740), (1.40, .730), (.885, .718), (.455, .610), (0, .598), (-1.095, .590), (-1.590, .690), (-1.80, .712), (-2.425, .740)], drop=[(2.165, .010), (.885, .014), (.455, .032), (0, .038), (-1.095, .030), (-1.59, .014), (-2.425, .010)],
    nose_at=[(.30, .150), (.40, .080), (.52, .022), (.62, .010), (.80, 0), (.86, .035)], tail_at=[(.30, .200), (.40, .110), (.52, .030), (.62, .010), (.80, .012), (.90, .026), (.95, .045)],
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .60, face='rim', cap=(.40, 'rim', .026), holes=None), show=0x7d858c)

if __name__ == '__main__': run('Volang', F)
