# B2131: the electric egg of the social workers ('Muna', the made-up "Mitusada Muna"), after photographs of the best-known one of 2010-2015: one
# arc from the nose over the roof to the tail, a bonnet no longer than a hand, the wheels at the very corners, narrow and tall, big doors under an
# arched window, tall lamps like drops on the corners of a face without a grille, a wide smile low down, thin lamps up the sides of a round tail.
# No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/muna.py -- --out public/models/muna.glb [--renders .debug/r]
# The real one: 3.475 m long, 1.475 wide, 1.61 high, wheelbase 2.55.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modern import *

def front(s, surf, g, n, c):
    e = Eye(surf, g, 1, ('top', .530, 1.530), 32, 34); e.piece([(-.115, -.045), (-.075, -.125), (.050, -.130), (.095, -.040), (.120, .110), (.095, .205), (.030, .130), (-.070, .035)], 'hub', .010, 'black')
    e.round(-.010, -.045, .150); e.piece([(.045, .055), (.095, .055), (.095, .165), (.060, .115)], 'amber', .016)
    P = [(0, .250, .400), (.330, .250, .400), (.500, .290, .425), (.560, .340, .420)]; strips(surf, g, 1, P, 'black'); kit.slats(surf, g, 1, [(.44, .300), (.46, .345)], 'hub'); laid_plate(surf, g, 1, .425, None, .016)
    across(surf, g, 1, [(-.420, .640), (-.30, .585), (0, .570), (.30, .585), (.420, .640)], .009); kit.round_light(surf, g, 1, .610, .455, .065, 30, .008, ('seam', 'white'), .012)
    bonnet(s, surf, g, [(.560, 1.50), (.590, 1.30)]); strips(surf, g, 1, [(0, .205, .238), (.60, .205, .238)], 'black')

def flank(s, surf, g, n, c):
    sides(s, surf, g, n, c, [(-.66, .330), (-.780, .42), (-.880, .62), (-1.010, .80), (-1.050, 1.00), (-1.050, 1.02)], handles=((-.05, .895), (-.90, .925)), grip='black',
        pillars=(((-.185, .97), (-.210, 1.500), .090), ((.700, .98), (.690, 1.200), .045), ((-1.06, 1.03), (-1.035, 1.370), .040)),
        creases=(([(1.05, .800), (.60, .835), (-.60, .850), (-1.20, .900)], .012, 'paint', .010), ([(.80, .300), (-.80, .300)], .045, 'black', .008)), mirror=(0, .05, -.01), size=(.070, .066), low=.33, lip=.026)

def rear(s, surf, g, n, c):
    R = [(.700, .590, -1.585), (.850, .585, -1.575), (1.000, .565, -1.550), (1.120, .535, -1.500), (1.220, .510, -1.440)]
    tall(surf, g, 'black', [(z, x - .012, u + .012) for z, x, u in R], .004); tall(surf, g, 'tail', R[1:], .010); tall(surf, g, 'white', R[:2], .010)
    across(surf, g, -1, [(.560, 1.05), (.575, .80), (.545, .560), (.46, .520), (0, .520)]); laid_plate(surf, g, -1, .600); bar(surf, g, -1, .20, .712, .730, 'chrome', .014)
    across(surf, g, -1, [(-.52, .998), (.52, .998)], .014); kit.spoiler(s, g, .11, .025, .42); strips(surf, g, -1, [(0, .235, .360), (.380, .235, .360), (.520, .260, .310)], 'black', .008)
    face(surf, g, -1, [(.520, .400), (.650, .410), (.650, .440), (.520, .430)], 'tail', .010); across(surf, g, -1, [(-.02, 1.03), (.30, 1.085)], .016, lift=.012)

def far(f, lod, n):
    f.lamp(1, [('x', .46, .640, .760), ('x', .60, .640, .880), ('u', 1.45, .800, .930)], 'head'); f.lamp(-1, [('x', .575, .720, 1.20), ('u', -1.52, .74, 1.17)], 'tail')
    f.quad(1, -.44, .44, .255, .405, 'black')
    if lod == 1: f.quad(-1, -.255, .255, .600, .700, 'white'); f.quad(1, -.255, .255, .425, .525, 'white'); f.quad(-1, -.45, .45, .240, .350, 'black')

F = kit.Numbers(nose=1.745, tail=-1.730, screen=(1.170, .420), window=(1.060, -1.380, 1.20), lean=.75, dip=.50, tumble=.27, keys=(-.20, -.80), round=(.28, .20), bow=1.15,
    top=[(1.735, .710), (1.70, .790), (1.62, .870), (1.50, .935), (1.32, .990), (.49, 1.455), (.30, 1.530), (.05, 1.585), (-.25, 1.610), (-.60, 1.600), (-1.00, 1.550), (-1.30, 1.480), (-1.46, 1.430)],
    belt=[(1.70, .680), (1.50, .860), (1.30, .930), (1.06, .950), (.60, .960), (0, .970), (-.80, 1.000), (-1.20, 1.055), (-1.38, 1.100), (-1.65, 1.000)],
    glass=[(1.70, .720), (1.50, .900), (1.30, .960), (1.06, .970), (1.030, .990), (.62, 1.250), (.36, 1.390), (.10, 1.470), (-.25, 1.510), (-.60, 1.490), (-.95, 1.420), (-1.20, 1.300), (-1.380, 1.140), (-1.46, 1.320)],
    half=[(1.745, .640), (1.45, .715), (1.1, .735), (0, .730), (-1.1, .737), (-1.5, .725), (-1.730, .690)], shoulder=[(1.745, .030), (1.1, .070), (.6, .075), (-.8, .080), (-1.35, .100), (-1.730, .110)],
    flat=[(1.745, .420), (1.170, .585), (.420, .510), (0, .485), (-1.0, .465), (-1.730, .450)], drop=[(1.745, .040), (1.170, .020), (.420, .035), (-.30, .050), (-1.0, .050), (-1.730, .050)],
    nose_at=[(.18, .020), (.26, .010), (.36, .002), (.46, 0), (.60, .020), (.70, .060), (.80, .115), (.92, .22)], tail_at=[(.22, .020), (.32, .010), (.45, .005), (.60, 0), (.80, .010), (.98, .040), (1.10, .080), (1.25, .150), (1.42, .240), (1.52, .300)],
    more=dict(ZB=[(1.745, .220), (1.4, .190), (-1.4, .190), (-1.730, .230)], BULGE={'nose': .085, 'tail': .060}, ARCH={'front': .036, 'rear': .036}), front=front, rear=rear, flank=flank, far=far,
    wheel=lambda R: aero(R, .72, 7, (.30, .56), (.030, .060), 'rim', 'hub', 'black', seg=18), show=0xf1f1ec)

if __name__ == '__main__': run('Muna', F)
