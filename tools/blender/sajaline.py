# B2130: the hundred ('Sajaline', the made-up "Õudi Sajaline"), after photographs of the best-known large saloon with front drive of 1991-1994: a long
# smooth body with rounded corners, a low wide grille in a bright frame let into the bonnet's edge, slim lamps with orange ends round the corners, three
# windows a side under a long arched roof, a short high boot, a band of wide lamps behind with the plate on a dark field between them, a black strip
# round the car at the height of the bumpers. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/sajaline.py -- --out public/models/sajaline.glb [--renders .debug/r]
# The real one: 4.79 m long, 1.777 wide, 1.43 high, wheelbase 2.687.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

SOFT = [(-.035, 0, 0), (-.008, .10, 0), (0, .52, 1), (.014, .56, 1), (.014, .88, 1), (0, .93, 0), (-.018, 1, 0), (-.080, 1, 0)]
def front(s, surf, g, n, c):
    G = mirror_pts([(.330, .585), (.392, .722), (.372, .742)]); face(surf, g, 1, G, 'black', .006); rim(surf, g, 1, G, .022, .020, 'chrome', both=False)
    for z in (.612, .640, .668, .696): kit.slats(surf, g, 1, [(.320 + (z - .585) * .42, z)], 'seam', .0055, .015)
    face(surf, g, 1, [(.372, .580), (.800, .580), (.800, .712), (.428, .722)], 'black', .004); face(surf, g, 1, [(.386, .590), (.622, .590), (.622, .708), (.436, .712)], 'chrome', .010); face(surf, g, 1, [(.400, .600), (.612, .600), (.612, .698), (.441, .702)], 'head', .016)
    face(surf, g, 1, [(.634, .590), (.795, .590), (.795, .704), (.634, .708)], 'amber', .013); band(surf, g, 'amber', [((3, v, .590), (3, v, z), SIDE) for v, z in ((2.085, .702), (1.985, .690))], .010, 1, True)
    bumper(g, 1, corner(2.245, 1.710, .880, 1, .085, .085), .240, .545, ('paint', 'black'), SOFT); plate(g, 2.266, 1, .425)
    for m in (1, -1): slab(g, [[(x * m, v - .05, z0), (x * m, v + .010, z0), (x * m, v + .010, z1), (x * m, v - .05, z1)] for x, v, z0, z1 in ((.10, 2.243, .275, .350), (.52, 2.232, .275, .350))], 'black')
    for m in (1, -1): slab(g, [[(x * m, v - .05, .280), (x * m, v + .012, .280), (x * m, v + .012, .345), (x * m, v - .05, .345)] for x, v in ((.545, 2.230), (.680, 2.205))], 'white')
    lid(surf, g, [(.440, 2.115), (.660, 1.98), (.715, 1.50), (.680, 1.02)]); screens(s, surf, g, n, 'black', .015)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.80, .330), (-.900, .40), (-.965, .56), (-1.090, .68), (-1.130, .80), (-1.130, .930)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .018, .007, 'black'); pillar(surf, g, (B, belt(B)), (B - .024, 1.338), .066, 'black')
    pillar(surf, g, (-1.080, belt(-1.08) + .008), (-1.000, 1.312), .050, 'black')
    strip(surf, g, [(1.90, .715), (1.20, .790), (.80, .822), (-1.2, .858), (-2.30, .856)], .010, 'paint', .009)
    for a, b in ((.965, B + .012), (B - .012, -.940)): strip(surf, g, [(a, .512), (b, .512)], .054, 'black', .012)
    strip(surf, g, [(.93, .316), (-.93, .316)], .040, 'black', .009); catch(surf, g, (B + .125, -1.010), (.822, .842), 'paint', .085, .015); band(surf, g, 'amber', [((3, 1.000 + e, .660), (3, 1.000 + e, .692), SIDE) for e in (-.032, .032)], .010, 1, True)
    mirror(g, .800, .650, .945, 'black', .140, .100, .034, 'black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .360, .026); under(g, .62, 1.70, -1.85, .190, .26); flaps(g, .745, (-1.720,), .16, .29)

def rear(s, surf, g, n, c):
    y = n.TAIL; face(surf, g, -1, [(0, .612), (.830, .612), (.830, .792), (0, .792)], 'black', .004, both=False); face(surf, g, -1, [(-.830, .612), (0, .612), (0, .792), (-.830, .792)], 'black', .004, both=False)
    face(surf, g, -1, [(.330, .624), (.560, .624), (.560, .780), (.330, .780)], 'tail', .013); face(surf, g, -1, [(.570, .624), (.690, .624), (.690, .780), (.570, .780)], 'tail', .013); face(surf, g, -1, [(.700, .624), (.822, .624), (.822, .780), (.700, .780)], 'amber', .013)
    face(surf, g, -1, [(.440, .634), (.548, .634), (.548, .676), (.440, .676)], 'white', .018); band(surf, g, 'amber', [((3, v, .624), (3, v, .780), SIDE) for v in (-2.275, y + .050)], .011, 1, True)
    plate(g, y - .040, -1, .650); across(surf, g, -1, [(.700, .945), (.715, .805), (0, .805)]); across(surf, g, -1, [(.563, .605), (0, .590)], .008); lid(surf, g, [(.665, -1.86), (.700, -2.00), (.710, y + .07)])
    bumper(g, -1, corner(-2.470, -1.710, .880, -1, .085, .060), .250, .575, ('paint', 'black'), SOFT); exhaust(g, -.48, y + .02, .235, .030)

def far(f, lod, n):
    y = f.quad(1, -.375, .375, .585, .742, 'chrome'); f.quad(1, -.345, .345, .606, .720, 'black', y=y + .006)
    f.quad(1, .415, .628, .592, .708, 'head'); f.quad(1, .628, .795, .592, .704, 'amber'); f.quad(-1, .330, .690, .624, .780, 'tail'); f.quad(-1, .690, .822, .624, .780, 'amber')
    f.bar(1, 2.250, 1.710, .880, .240, .545, 'paint', lod == 1); f.bar(-1, -2.475, -1.71, .880, .250, .575, 'paint', lod == 1)
    if lod == 1:
        for z in (.640, .680): f.quad(1, -.34, .34, z - .006, z + .006, 'seam', y=y + .010)
        f.quad(1, -.80, .80, .405, .515, 'black', y=2.256); f.quad(-1, -.80, .80, .425, .540, 'black', y=-2.481); f.quad(-1, -.255, .255, .650, .750, 'white'); f.quad(1, -.255, .255, .425, .523, 'white', y=2.264); strip(f.surf, f.g, [(.94, .512), (-.92, .512)], .056, 'black')

F = kit.Numbers(nose=2.170, tail=-2.415, screen=(.985, .230), back=(-1.150, -1.840), window=(.840, -1.480), lean=.22, dip=.22, tumble=.38, bow=.8, keys=(1.80, -.25, -2.05),
    top=[(2.160, .728), (2.08, .768), (1.80, .832), (1.40, .894), (1.01, .944), (.24, 1.348), (.08, 1.396), (-.20, 1.424), (-.50, 1.430), (-.85, 1.414), (-1.15, 1.366), (-1.84, 1.022), (-1.98, 1.008), (-2.28, .992), (-2.375, .978), (-2.408, .950)],
    belt=[(2.160, .698), (1.80, .782), (1.40, .838), (.985, .882), (.840, .900), (0, .928), (-1.0, .950), (-1.480, .960), (-1.84, .952), (-2.408, .915)],
    glass=[(2.160, .714), (1.80, .800), (1.40, .858), (.985, .898), (.840, .914), (.810, .934), (.235, 1.266), (.140, 1.312), (-.30, 1.350), (-.950, 1.328), (-1.070, 1.284), (-1.450, .996), (-1.480, .974), (-1.84, .972), (-2.408, .932)],
    half=[(2.170, .806), (1.80, .852), (1.3, .868), (0, .866), (-1.3, .870), (-2.0, .856), (-2.415, .812)], shoulder=[(2.170, .032), (1.40, .056), (.840, .074), (0, .088), (-1.480, .088), (-1.90, .066), (-2.415, .032)],
    flat=[(2.170, .660), (1.40, .705), (.985, .715), (.230, .580), (-.30, .570), (-1.150, .560), (-1.840, .675), (-2.05, .700), (-2.415, .700)], drop=[(2.170, .018), (.985, .020), (.230, .038), (-.40, .048), (-1.15, .038), (-1.84, .018), (-2.415, .014)],
    nose_at=[(.22, .080), (.32, .015), (.42, 0), (.56, .012), (.70, .045), (.78, .090)], tail_at=[(.22, .110), (.34, .030), (.46, 0), (.60, .004), (.80, .012), (.95, .032), (1.0, .050)],
    more=dict(ZB=[(2.170, .215), (1.75, .205), (-1.8, .205), (-2.415, .235)], FLANK=((.036, 0), (.008, .24), (0, .48), (.005, .76), (.020, .92)), BULGE={'nose': .050, 'tail': .035}, PLAN_NOSE=pchip([(0, .930), (.04, .965), (.14, .990), (.4, 1)]), ARCH={'front': .046, 'rear': .040}),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .63, face='rim', ring=False, cap=(.18, 'black', .012), holes=(16, .52, .030, 'hub')), show=0xc3c9cf)

if __name__ == '__main__': run('Sajaline', F)
