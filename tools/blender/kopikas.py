# B2130: the first of the little Soviet saloons ('Kopikas', the made-up "Higuli Kopikas"), after photographs of the best-known one of 1970-1988: a
# small box with a lower one on each end, two round lamps at the ends of a low bright grille of level bars, an indicator under each, narrow bright
# bumpers with black horns, a quarter light at both ends of the side glass, wide low lamps behind, big bright hub caps. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kopikas.py -- --out public/models/kopikas.glb [--renders .debug/r]
# The real one: 4.073 m long, 1.611 wide, 1.44 high, wheelbase 2.424.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

def front(s, surf, g, n, c):
    y = n.NOSE; eyes(surf, g, .655, .705, .108)
    pts = mirror_pts([(.530, .612), (.530, .800)]); grid(g, .520, .618, .794, y + .020, bars=6, ribs=1, w=.0075, deep=.012); frame(g, pts, y + .018, .018, .020)
    face(surf, g, 1, [(.585, .515), (.715, .515), (.715, .572), (.585, .572)], 'chrome', .012); face(surf, g, 1, [(.596, .524), (.704, .524), (.704, .563), (.596, .563)], 'amber', .020)
    bumper(g, 1, corner(1.822, 1.44, .800, 1, .060, .030), .400, .505); horns(g, 1, 1.800, .355, .375, .560, 'black', .022, .048); plate(g, 1.836, 1, .300)
    lid(surf, g, [(.700, 1.70), (.690, 1.2), (.655, .82)]); lid(surf, g, [(0, 1.70), (0, .86)], w=.007); screens(s, surf, g, n)
    for x in (.18, .34): band(surf, g, 'black', [((x + e, .885, 0), (x + e, .845, 0), DOWN) for e in (-.06, .06)], .004, 1, True)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.80, .364), (-.875, .43), (-.95, .56), (-1.085, .66), (-1.100, .75), (-1.100, .955)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .016, .007, 'chrome'); pillar(surf, g, (B, belt(B)), (B - .006, 1.345), .060); pillar(surf, g, (-.785, belt(-.785) + .01), (-.785, 1.340), .016, 'chrome', .008); pillar(surf, g, (.322, belt(.322) + .01), (.322, 1.320), .016, 'chrome', .008)
    catch(surf, g, (B + .125, -.965), .868); strip(surf, g, [(.86, .345), (-.86, .345)], .016); strip(surf, g, [(1.60, .588), (-1.98, .588)], .010, 'paint', .009)
    band(surf, g, 'amber', [((3, 1.60 + e, .745), (3, 1.60 + e, .775), SIDE) for e in (-.020, .020)], .010, 1, True)
    mirror(g, .700, .50, .985); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'paint', .345, .032); under(g, .54, 1.45, -1.70, .215, .275); flaps(g, .665, (.835, -1.575))

def rear(s, surf, g, n, c):
    y = n.TAIL; pts = [(.415, .640), (.735, .640), (.735, .748), (.415, .748)]; face(surf, g, -1, pts, 'chrome', .010); face(surf, g, -1, [(.425, .650), (.600, .650), (.600, .738), (.425, .738)], 'tail', .020); face(surf, g, -1, [(.610, .650), (.725, .650), (.725, .738), (.610, .738)], 'amber', .020)
    across(surf, g, -1, [(.700, .880), (.700, .600), (0, .600)]); lid(surf, g, [(.640, -1.50), (.690, -1.62), (.700, y + .05)]); plate(g, y - .022, -1, .640); bar(surf, g, -1, .15, .765, .785, 'chrome', .020)
    bumper(g, -1, corner(-2.195, -1.86, .800, -1, .060, .022), .405, .515); horns(g, -1, -2.175, .43, .380, .570, 'black', .022, .042); exhaust(g, -.36, y - .02, .270)

def far(f, lod, n):
    f.round(1, .655, .705, .118, 'chrome', 6 if lod == 1 else 4); f.round(1, .655, .705, .100, 'head', 6 if lod == 1 else 4, gap=.018); y = f.quad(1, -.530, .530, .612, .800, 'chrome'); f.quad(-1, .425, .600, .645, .745, 'tail'); f.quad(-1, .600, .735, .645, .745, 'amber')
    f.bar(1, 1.815, 1.44, .800, .400, .505, ends=lod == 1); f.bar(-1, -2.200, -1.86, .800, .405, .515, ends=lod == 1)
    if lod == 1:
        for z in (.650, .706, .762): f.quad(1, -.505, .505, z - .010, z + .010, 'black', y=y + .006)
        f.quad(1, .59, .71, .518, .570, 'amber'); f.quad(-1, -.255, .255, .640, .740, 'white'); f.quad(1, -.255, .255, .300, .398, 'white', y=1.83)

F = kit.Numbers(nose=1.745, tail=-2.135, screen=(.790, .435), back=(-1.090, -1.440), window=(.600, -1.070), lean=.25, dip=.30, tumble=.34, keys=(1.45, .10, -.95),
    top=[(1.735, .835), (1.69, .858), (1.43, .892), (.80, .960), (.43, 1.395), (.30, 1.420), (.08, 1.434), (-.40, 1.440), (-.90, 1.424), (-1.09, 1.396), (-1.44, .996), (-1.60, .972), (-2.03, .930), (-2.10, .912), (-2.13, .885)],
    belt=[(1.735, .795), (1.40, .868), (.80, .922), (.60, .958), (0, .966), (-1.07, .972), (-1.44, .948), (-2.13, .855)],
    glass=[(1.735, .815), (1.40, .888), (.80, .938), (.600, .966), (.575, .990), (.352, 1.305), (.325, 1.352), (-.20, 1.362), (-.780, 1.352), (-.825, 1.330), (-1.050, 1.005), (-1.070, .982), (-1.44, .966), (-2.13, .872)],
    half=[(1.745, .776), (1.55, .786), (1.0, .788), (0, .784), (-1.2, .788), (-2.0, .786), (-2.135, .776)], shoulder=[(1.745, .022), (1.40, .040), (.80, .080), (0, .088), (-1.07, .086), (-1.50, .055), (-2.135, .026)],
    flat=[(1.745, .690), (1.30, .650), (.790, .640), (.435, .548), (0, .538), (-1.090, .532), (-1.440, .620), (-1.60, .650), (-2.135, .690)], drop=[(1.745, .010), (.790, .012), (.435, .030), (0, .036), (-1.09, .028), (-1.44, .012), (-2.135, .010)],
    nose_at=[(.29, .150), (.36, .095), (.46, .035), (.55, .004), (.62, 0), (.80, .004), (.86, .030)], tail_at=[(.30, .180), (.38, .110), (.48, .030), (.58, 0), (.80, .006), (.90, .035)],
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .60, face='rim', cap=(.36, 'rim', .022), holes=(12, .475, .032, 'black')), show=0x8fb4cf)

if __name__ == '__main__': run('Kopikas', F)
