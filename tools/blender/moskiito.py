# B2130: the saloon with the overhanging brow ('Moskiito', the made-up "Moskiito 2140"), after photographs of the best-known one of 1976-1988: a
# narrow tall cabin between a long falling bonnet and a high level boot, a nose that leans back under its lip, oblong lamps in one dark grille from
# side to side, indicators on the ends of the bumper, a sharp crease all along the flank, slots behind the rear window. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/moskiito.py -- --out public/models/moskiito.glb [--renders .debug/r]
# The real one: 4.25 m long, 1.55 wide, 1.48 high, wheelbase 2.40.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

def front(s, surf, g, n, c):
    G = mirror_pts([(.700, .610), (.716, .640), (.716, .770), (.700, .800)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .016, .020, 'chrome', both=False)
    for z in (.642, .674, .706, .738, .770): kit.slats(surf, g, 1, [(.440, z)], 'hub', .005, .013)
    lamp = [(.462, .640), (.478, .622), (.672, .622), (.688, .640), (.688, .768), (.672, .786), (.478, .786), (.462, .768)]; at = lambda k: [(.575 + (x - .575) * k, .704 + (z - .704) * k) for x, z in lamp]
    face(surf, g, 1, lamp, 'chrome', .014); face(surf, g, 1, at(.86), 'hub', .018); face(surf, g, 1, at(.80), 'head', .024)
    for x in (.12, .34, .56): face(surf, g, 1, [(x - .09, .558), (x + .09, .558), (x + .09, .576), (x - .09, .576)], 'black', .004)
    bumper(g, 1, corner(1.905, 1.55, .770, 1, .060, .035), .400, .495); horns(g, 1, 1.880, .330, .370, .560, 'black', .024, .046)
    for m in (1, -1): slab(g, [[(m * x, y - d, .500), (m * x, y, .500), (m * x, y - .008, .560), (m * x, y - d, .560)] for x, y, d in ((.500, 1.868, .10), (.640, 1.855, .10), (.752, 1.790, .06))], 'amber')
    plate(g, 1.922, 1, .395); lid(surf, g, [(.560, 1.83), (.585, 1.30), (.600, .72)]); screens(s, surf, g, n)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.80, .400), (-.865, .47), (-.92, .60), (-1.05, .70), (-1.130, .80), (-1.140, 1.06)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .016, .007, 'chrome'); pillar(surf, g, (B, belt(B)), (B - .006, 1.385), .066); pillar(surf, g, (-.745, belt(-.745) + .01), (-.750, 1.375), .016, 'chrome', .008)
    catch(surf, g, (B - -.115, -1.015), (.945, .965), half=.068, high=.016); strip(surf, g, [(.86, .385), (-.82, .385)], .014); strip(surf, g, [(1.80, .800), (1.20, .860), (0, .912), (-1.2, .926), (-2.10, .905)], .014, 'paint', .012)
    band(surf, g, 'black', [((3, y, .985), (3, y, 1.040), SIDE) for y in (-1.51, -1.27)], .005, 1, True)
    for z in (1.000, 1.025): strip(surf, g, [(-1.285, z), (-1.495, z)], .007, 'seam', .010)
    mirror(g, .690, .42, 1.060); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'paint', .345, .036); under(g, .52, 1.45, -1.80, .225, .29); flaps(g, .640, (.80, -1.60))

def rear(s, surf, g, n, c):
    y = n.TAIL; face(surf, g, -1, mirror_pts([(.690, .735), (.690, .865)]), 'black', .005); rim(surf, g, -1, mirror_pts([(.694, .728), (.694, .872)]), .010, .012, 'chrome', both=False)
    face(surf, g, -1, [(.400, .748), (.555, .748), (.555, .852), (.400, .852)], 'tail', .014); face(surf, g, -1, [(.565, .748), (.678, .748), (.678, .852), (.565, .852)], 'amber', .014); face(surf, g, -1, [(.560, .670), (.670, .670), (.670, .712), (.560, .712)], 'white', .008)
    plate(g, y - .024, -1, .750); across(surf, g, -1, [(.640, .985), (.640, .905), (0, .905)]); lid(surf, g, [(.560, -1.40), (.630, -1.55), (.640, y + .06)])
    bumper(g, -1, corner(-2.255, -1.90, .770, -1, .060, .030), .560, .655); horns(g, -1, -2.230, .40, .530, .710, 'black', .024, .046); exhaust(g, .42, y + .12, .300)

def far(f, lod, n):
    y = f.quad(1, -.716, .716, .612, .798, 'black'); f.quad(1, .468, .682, .630, .780, 'head', y=y + .006); f.quad(-1, .400, .555, .745, .855, 'tail'); f.quad(-1, .555, .690, .745, .855, 'amber')
    f.bar(1, 1.900, 1.55, .770, .400, .495, ends=lod == 1); f.bar(-1, -2.250, -1.90, .770, .560, .655, ends=lod == 1)
    if lod == 1: f.quad(1, .52, .75, .500, .560, 'amber', y=1.86); f.quad(-1, -.255, .255, .752, .850, 'white', gap=.02); f.quad(1, -.255, .255, .395, .493, 'white', y=1.915)

F = kit.Numbers(nose=1.880, tail=-2.185, screen=(.665, .365), back=(-1.060, -1.370), window=(.500, -1.085), lean=.28, dip=.30, tumble=.36, keys=(1.55, 0, -.95),
    top=[(1.870, .845), (1.82, .868), (1.62, .925), (1.30, .970), (.69, 1.030), (.36, 1.420), (.24, 1.450), (0, 1.476), (-.50, 1.480), (-.90, 1.468), (-1.060, 1.440), (-1.370, 1.100), (-1.55, 1.092), (-2.05, 1.066), (-2.13, 1.045), (-2.175, 1.005)],
    belt=[(1.870, .815), (1.55, .888), (1.10, .940), (.665, .996), (.50, 1.036), (-.27, 1.062), (-1.085, 1.080), (-1.37, 1.060), (-2.175, .985)],
    glass=[(1.870, .830), (1.55, .908), (1.10, .960), (.665, 1.014), (.500, 1.046), (.480, 1.070), (.300, 1.320), (.215, 1.386), (-.23, 1.402), (-.760, 1.394), (-.830, 1.360), (-1.066, 1.110), (-1.085, 1.090), (-1.37, 1.078), (-2.175, .996)],
    half=[(1.880, .742), (1.60, .752), (1.0, .756), (0, .752), (-1.2, .756), (-2.0, .752), (-2.185, .738)], shoulder=[(1.880, .040), (1.30, .072), (.70, .092), (0, .096), (-1.085, .094), (-1.50, .074), (-2.185, .050)],
    flat=[(1.880, .600), (1.30, .590), (.665, .600), (.365, .522), (0, .512), (-1.060, .506), (-1.370, .575), (-1.60, .610), (-2.185, .630)], drop=[(1.880, .010), (1.2, .014), (.665, .012), (.365, .030), (0, .036), (-1.06, .028), (-1.37, .010), (-2.185, .010)],
    nose_at=[(.30, .240), (.38, .190), (.50, .125), (.60, .078), (.72, .032), (.81, .002), (.845, 0), (.90, .030)], tail_at=[(.30, .30), (.46, .190), (.56, .075), (.65, .028), (.80, .004), (.95, 0), (1.02, .020), (1.08, .06)],
    more=dict(FLANK=((.030, 0), (.004, .24), (0, .55), (.002, .800), (.034, .955)), ARCH={'front': .062, 'rear': .055}), front=front, rear=rear, flank=flank, far=far,
    wheel=lambda R: disc(R, .60, face='rim', ring=False, cap=(.38, 'rim', .024), holes=None), show=0xc8571f)

if __name__ == '__main__': run('Moskiito', F)
