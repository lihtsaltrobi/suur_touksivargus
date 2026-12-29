# B2130: the little one with its engine behind ('Saabas', the made-up "Saabas 968"), after photographs of the best-known one of 1979-1994: two doors,
# a big square glass house on a short body, one bright line all round the car like the rim of a tray, a closed nose with a round lamp at each end
# and only a narrow trim between two indicators, rows of air slots on the rear wings and on the lid behind the window, black bumpers, white wheels.
# No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/saabas.py -- --out public/models/saabas.glb [--renders .debug/r]
# The real one: 3.765 m long, 1.57 wide, 1.40 high, wheelbase 2.16.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

LINE = [(1.60, .800), (1.10, .826), (0, .842), (-1.20, .846), (-1.90, .826)]
def front(s, surf, g, n, c):
    eyes(surf, g, .640, .672, .110, .016, 2, 5, .020, hood='black', bezel='black')
    across(surf, g, 1, [(-.735, .794), (0, .790), (.735, .794)], .016, 'chrome', .012); across(surf, g, 1, [(-.735, .776), (0, .772), (.735, .776)], .018, 'black', .008)
    face(surf, g, 1, mirror_pts([(.330, .632), (.330, .682)]), 'black', .010); bar(surf, g, 1, .322, .664, .674, 'chrome', .016); bar(surf, g, 1, .322, .640, .648, 'chrome', .016)
    face(surf, g, 1, [(.340, .630), (.462, .630), (.462, .684), (.340, .684)], 'amber', .016)
    bumper(g, 1, corner(1.742, 1.42, .795, 1, .060, .045), .385, .490, ('black', 'chrome'), [(-.060, 0, 0), (-.010, .06, 0), (0, .30, 0), (0, .74, 1), (-.006, .86, 0), (-.022, 1, 0), (-.070, 1, 0)]); plate(g, 1.756, 1, .290)
    lid(surf, g, [(.600, 1.56), (.625, 1.20), (.600, .80)]); screens(s, surf, g, n, 'black', .014)
    for x in (-.24, 0, .24): band(surf, g, 'black', [((x + e, .840, 0), (x + e, .815, 0), DOWN) for e in (-.09, .09)], .005)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']
    line(surf, g, side([(A, belt(A) - .004), (A, .58), (A - .03, .43), (A - .09, .360), (B + .06, .360), (B, .400), (B, belt(B) - .004)]), SIDE, .010)
    kit.window_edge(s, g, stops(n), .020, .007, 'black'); pillar(surf, g, (B - .005, belt(B)), (B - .012, 1.316), .085); pillar(surf, g, (.375, belt(.375) + .01), (.365, 1.275), .016, 'black', .008)
    for e in (.044, -.054): pillar(surf, g, (B + e, belt(B) + .012), (B + e - .008, 1.300), .014, 'black', .009)
    strip(surf, g, LINE, .016, 'chrome', .012); strip(surf, g, [(y, z - .018) for y, z in LINE], .016, 'black', .007); strip(surf, g, [(1.36, .560), (.70, .560), (-1.82, .570)], .010, 'paint', .009)
    catch(surf, g, (B + .115,), .800, half=.075)
    for i in range(10): strip(surf, g, [(-1.17 - i * .056, .640), (-1.17 - i * .056, .752)], .024, 'black', .006); strip(surf, g, [(-1.150 - i * .056, .640), (-1.150 - i * .056, .752)], .012, 'paint', .016)
    band(surf, g, 'amber', [((3, 1.50 + e, .655), (3, 1.50 + e, .690), SIDE) for e in (-.020, .020)], .010, 1, True)
    mirror(g, .680, .47, .930, w=.115); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'paint', .345, .032); under(g, .50, 1.25, -1.50, .215, .28); flaps(g, .645, (-1.430,))

def rear(s, surf, g, n, c):
    y = n.TAIL; across(surf, g, -1, [(-.735, .806), (.735, .806)], .016, 'chrome', .012)
    face(surf, g, -1, [(.395, .572), (.735, .572), (.735, .728), (.395, .728)], 'black', .010); face(surf, g, -1, [(.405, .650), (.520, .650), (.520, .718), (.405, .718)], 'tail', .018); face(surf, g, -1, [(.405, .582), (.520, .582), (.520, .640), (.405, .640)], 'white', .018)
    face(surf, g, -1, [(.530, .582), (.632, .582), (.632, .718), (.530, .718)], 'tail', .018); face(surf, g, -1, [(.642, .582), (.725, .582), (.725, .718), (.642, .718)], 'amber', .018); plate(g, y - .024, -1, .590)
    bumper(g, -1, corner(-2.005, -1.62, .795, -1, .060, .035), .390, .495, ('black', 'chrome'), [(-.060, 0, 0), (-.010, .06, 0), (0, .30, 0), (0, .74, 1), (-.006, .86, 0), (-.022, 1, 0), (-.070, 1, 0)])
    lid(surf, g, [(.560, -1.48), (.590, -1.62), (.575, y + .07)])
    for i in range(5): band(surf, g, 'black', [((x, -1.600 - i * .044, 0), (x, -1.622 - i * .044, 0), DOWN) for x in (.10, .44)], .005, 1, True)
    exhaust(g, -.30, y + .02, .270)

def far(f, lod, n):
    k = 6 if lod == 1 else 4; f.round(1, .640, .672, .112, 'black', k); f.round(1, .640, .672, .094, 'head', k, gap=.018); f.quad(1, .34, .46, .632, .682, 'amber')
    f.quad(-1, .400, .632, .580, .720, 'tail'); f.quad(-1, .632, .730, .580, .720, 'amber'); f.bar(1, 1.735, 1.42, .790, .385, .490, 'black', lod == 1); f.bar(-1, -2.000, -1.62, .790, .390, .495, 'black', lod == 1)
    if lod == 1:
        f.quad(1, -.33, .33, .632, .682, 'black'); f.quad(1, -.735, .735, .784, .800, 'chrome'); f.quad(-1, -.735, .735, .798, .814, 'chrome'); f.quad(-1, -.255, .255, .590, .690, 'white'); f.quad(1, -.255, .255, .290, .388, 'white', y=1.750)
        strip(f.surf, f.g, [(1.60, .812), (-1.86, .834)], .018); kit.pane(f.g, [(.8, -1.18, .645), (.8, -1.68, .645), (.8, -1.68, .75), (.8, -1.18, .75)], 'black', (1, 0, 0), f.surf, .006)

F = kit.Numbers(nose=1.655, tail=-1.940, screen=(.755, .400), back=(-1.170, -1.425), window=(.590, -1.085), lean=.25, dip=.28, tumble=.30, keys=(1.40, -.10, -1.70),
    top=[(1.645, .835), (1.60, .862), (1.40, .895), (1.10, .918), (.78, .945), (.41, 1.345), (.28, 1.374), (0, 1.396), (-.40, 1.400), (-.95, 1.386), (-1.17, 1.350), (-1.425, .945), (-1.60, .925), (-1.85, .892), (-1.91, .875), (-1.935, .850)],
    belt=[(1.645, .826), (1.40, .866), (1.00, .888), (.755, .900), (.590, .910), (-1.085, .914), (-1.425, .905), (-1.935, .842)],
    glass=[(1.645, .832), (1.40, .876), (1.00, .900), (.755, .916), (.590, .924), (.565, .948), (.345, 1.252), (.300, 1.302), (-.30, 1.320), (-.945, 1.304), (-.990, 1.262), (-1.065, .960), (-1.085, .930), (-1.425, .920), (-1.935, .848)],
    half=[(1.655, .756), (1.45, .766), (1.0, .768), (0, .766), (-1.1, .768), (-1.7, .764), (-1.940, .750)], shoulder=[(1.655, .050), (1.20, .080), (.755, .096), (0, .100), (-1.085, .098), (-1.45, .088), (-1.940, .055)],
    flat=[(1.655, .640), (1.20, .620), (.755, .610), (.400, .528), (0, .520), (-1.170, .512), (-1.425, .600), (-1.65, .615), (-1.940, .630)], drop=[(1.655, .008), (1.1, .012), (.755, .014), (.400, .030), (-.30, .036), (-1.17, .026), (-1.425, .010), (-1.940, .008)],
    nose_at=[(.28, .130), (.36, .080), (.48, .035), (.60, .012), (.74, .002), (.80, 0), (.87, .020)], tail_at=[(.28, .170), (.38, .090), (.50, .025), (.62, .012), (.80, 0), (.87, .012)],
    more=dict(FLANK=((.034, 0), (.006, .24), (0, .50), (.004, .72), (.006, .885)), PLAN_NOSE=pchip([(0, .955), (.04, .982), (.14, 1), (.5, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .62, face='white', dish='seam', ring=False, cap=(.33, 'rim', .020), holes=None), show=0xe3b62a)

if __name__ == '__main__': run('Saabas', F)
