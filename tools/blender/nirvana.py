# B2130: the little car that goes anywhere ('Nirvana', the made-up "Higuli Nirvana"), after photographs of the best-known one since 1977: short, tall
# and narrow on big wheels, two doors, a bonnet like a lid with the small lamps let into its front edge right above the round headlamps, a black
# grille from side to side, light bars for bumpers with black ends, bulging arches, three slots in the rear pillar, a steep tail with a big window
# and wide low lamps. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/nirvana.py -- --out public/models/nirvana.glb [--renders .debug/r]
# The real one: 3.72 m long, 1.68 wide, 1.64 high, wheelbase 2.20.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

BAR = [(-.060, 0, 0), (-.012, .05, 0), (0, .24, 1), (.008, .28, 1), (.008, .72, 1), (0, .76, 0), (-.012, .95, 0), (-.070, 1, 0)]
def front(s, surf, g, n, c):
    G = mirror_pts([(.725, .650), (.742, .670), (.742, .832), (.725, .850)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .014, .020, 'chrome', both=False)
    for z in (.685, .718, .751, .784, .817): kit.slats(surf, g, 1, [(.480, z)], 'hub', .005, .013)
    eyes(surf, g, .608, .750, .092, .014, 1, 3, .014, hood='black', bezel='chrome', back=.05)
    face(surf, g, 1, [(.470, .872), (.728, .872), (.728, .956), (.470, .956)], 'black', .010); face(surf, g, 1, [(.482, .884), (.575, .884), (.575, .944), (.482, .944)], 'white', .018); face(surf, g, 1, [(.583, .884), (.716, .884), (.716, .944), (.583, .944)], 'amber', .018)
    bumper(g, 1, corner(1.795, 1.42, .845, 1, .070, .040), .470, .585, ('black', 'chrome'), BAR); plate(g, 1.812, 1, .478)
    for m in (1, -1): slab(g, [[(x * m, y - .03, .466), (x * m, y + .014, .466), (x * m, y + .014, .589), (x * m, y - .03, .589)] for x, y in ((.560, 1.780), (.775, 1.758))], 'black')
    across(surf, g, 1, [(-.76, .862), (.76, .862)], .009); lid(surf, g, [(.420, 1.62), (.445, 1.20), (.470, .86)], w=.010); screens(s, surf, g, n, 'black', .014)
    band(surf, g, 'black', [((x, .845, 0), (x, .800, 0), DOWN) for x in (-.40, .40)], .004)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']
    line(surf, g, side([(A, belt(A) - .004), (A, .72), (A - .035, .560), (A - .06, .470), (B + .03, .470), (B, .520), (B, belt(B) - .004)]), SIDE, .010)
    line(surf, g, side([(1.46, .940), (1.10, .958), (.78, .978)]), SIDE, .010)               # the lid's lower edge along the wing
    kit.window_edge(s, g, stops(n), .018, .007, 'black'); pillar(surf, g, (B - .02, belt(B)), (B - .030, 1.482), .100); pillar(surf, g, (.350, belt(.35) + .01), (.345, 1.410), .016, 'black', .008)
    for e in (.044, -.082): pillar(surf, g, (B + e, belt(B) + .012), (B + e - .009, 1.466), .014, 'black', .009)
    strip(surf, g, [(.64, .690), (-.66, .694)], .013); strip(surf, g, [(.70, .452), (-.68, .452)], .046, 'black', .012); strip(surf, g, [(1.55, .800), (.40, .812), (-1.62, .822)], .012, 'paint', .010)
    catch(surf, g, (B + .115,), .950, half=.070, high=.012)
    for z in (1.290, 1.345, 1.400): band(surf, g, 'black', [((3, y + (z - 1.29) * .25, z - .018), (3, y + (z - 1.29) * .25, z + .018), SIDE) for y in (-1.572, -1.520)], .005, 1, True)
    band(surf, g, 'amber', [((3, 1.56 + e, .885), (3, 1.56 + e, .920), SIDE) for e in (-.030, .030)], .010, 1, True)
    mirror(g, .760, .46, 1.085, 'black', .125, .105, stalk='black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .480, .055); under(g, .56, 1.45, -1.55, .29, .42); flaps(g, .705, (.705, -1.520), .20, .46)

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, 1.100), (.530, 1.100), (.555, 1.125), (.515, 1.440), (.490, 1.465), (0, 1.480)], [(0, 1.070), (.640, 1.070), (.655, 1.120), (.610, 1.460), (.600, 1.620), (0, 1.660)])
    across(surf, g, -1, [(.575, 1.500), (.645, 1.12), (.680, 1.04), (.690, .905), (0, .905)]); across(surf, g, -1, [(-.12, .950), (.12, .950)], .026, 'black', .014)
    face(surf, g, -1, [(.375, .725), (.745, .725), (.745, .852), (.375, .852)], 'black', .008); face(surf, g, -1, [(.387, .737), (.480, .737), (.480, .840), (.387, .840)], 'white', .018); face(surf, g, -1, [(.488, .737), (.628, .737), (.628, .840), (.488, .840)], 'tail', .018); face(surf, g, -1, [(.636, .737), (.733, .737), (.733, .840), (.636, .840)], 'amber', .018)
    plate(g, y - .030, -1, .735); bumper(g, -1, corner(-1.900, -1.60, .845, -1, .070, .030), .490, .605, ('black', 'chrome'), BAR); exhaust(g, -.50, y + .02, .400)
    for m in (1, -1): slab(g, [[(x * m, v + .03, .486), (x * m, v - .014, .486), (x * m, v - .014, .609), (x * m, v + .03, .609)] for x, v in ((.560, -1.892), (.775, -1.872))], 'black')

def far(f, lod, n):
    y = f.quad(1, -.742, .742, .650, .850, 'black'); k = 6 if lod == 1 else 4; f.round(1, .608, .750, .086, 'head', k, y=y + .006); f.quad(1, .58, .72, .880, .950, 'amber'); f.quad(-1, .488, .630, .735, .842, 'tail'); f.quad(-1, .630, .740, .735, .842, 'amber')
    f.bar(1, 1.790, 1.42, .840, .470, .585, ends=lod == 1); f.bar(-1, -1.895, -1.60, .840, .490, .605, ends=lod == 1)
    if lod == 1: f.quad(1, .48, .58, .880, .950, 'white'); f.quad(-1, -.255, .255, .735, .835, 'white'); f.quad(1, -.255, .255, .478, .576, 'white', y=1.805); f.quad(-1, .38, .48, .735, .842, 'white')

F = kit.Numbers(nose=1.705, tail=-1.830, screen=(.770, .395), window=(.620, -1.470, 1.2), lean=1.0, dip=.28, tumble=.26, keys=(1.35, -.15),
    top=[(1.695, .985), (1.64, 1.006), (1.40, 1.032), (1.10, 1.052), (.80, 1.078), (.41, 1.555), (.28, 1.592), (0, 1.622), (-.50, 1.640), (-1.10, 1.630), (-1.45, 1.606), (-1.560, 1.584)],
    belt=[(1.695, .965), (1.40, 1.000), (1.10, 1.012), (.770, 1.026), (.62, 1.040), (0, 1.048), (-1.40, 1.060), (-1.75, 1.082)],
    glass=[(1.695, .975), (1.40, 1.012), (1.10, 1.026), (.770, 1.042), (.620, 1.054), (.595, 1.080), (.350, 1.440), (.310, 1.482), (-.42, 1.506), (-1.330, 1.496), (-1.385, 1.462), (-1.450, 1.100), (-1.470, 1.074), (-1.530, 1.300), (-1.590, 1.480)],
    half=[(1.705, .795), (1.45, .806), (1.0, .810), (0, .806), (-1.1, .810), (-1.6, .806), (-1.830, .795)], shoulder=[(1.705, .025), (1.10, .040), (.770, .062), (0, .072), (-1.40, .072), (-1.830, .070)],
    flat=[(1.705, .700), (1.10, .690), (.770, .680), (.395, .615), (0, .606), (-1.0, .600), (-1.560, .560), (-1.830, .540)], drop=[(1.705, .008), (.770, .012), (.395, .030), (-.30, .038), (-1.40, .036), (-1.830, .030)],
    nose_at=[(.42, .090), (.52, .040), (.62, .010), (.70, 0), (.95, .004), (1.0, .022)], tail_at=[(.42, .110), (.52, .040), (.62, .006), (.75, 0), (.90, .012), (1.05, .035), (1.30, .130), (1.50, .215), (1.62, .275)],
    more=dict(ZB=[(1.705, .43), (1.35, .39), (-1.4, .39), (-1.83, .44)], FLANK=((.034, 0), (.006, .24), (0, .52), (.004, .74), (.012, .93)), ARCH={'front': .062, 'rear': .058}), front=front, rear=rear, flank=flank, far=far,
    wheel=lambda R: disc(R, .60, face='rim', ring=False, cap=(.14, 'hub', .012), holes=(8, .36, .062, 'black')), show=0xf1f1ec)

if __name__ == '__main__': run('Nirvana', F)
