# B2130: the chisel ('Peitel', the made-up "Higuli Peitel"), after photographs of the best-known five-door of 1987-2004: a straight wedge from a thin
# low nose to the roof, a big window lying flat on the slope of the tail down to a sharp edge, three windows a side with the last one cut slanting,
# deep black bumpers back to the wheels, slanting oblong lamps with orange corners, wide low lamps behind. Nothing on it is bright. No maker's name.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/peitel.py -- --out public/models/peitel.glb [--renders .debug/r]
# The real one: 4.006 m long, 1.65 wide, 1.402 high, wheelbase 2.46.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

DEEP = [(-.030, 0, 0), (0, .10, 0), (.004, .46, 0), (.022, .50, 0), (.022, .86, 0), (.006, 1, 0), (-.050, 1, 0)]
def front(s, surf, g, n, c):
    face(surf, g, 1, mirror_pts([(.395, .596), (.420, .716)]), 'black', .004)
    for z in (.614, .640, .666, .692): kit.slats(surf, g, 1, [(.392 + (z - .596) * .2, z)], 'seam', .0065, .014)
    q = [(.405, .592), (.655, .592), (.655, .724), (.430, .724)]; face(surf, g, 1, [(.395, .583), (.762, .583), (.762, .733), (.421, .733)], 'black', .005); face(surf, g, 1, q, 'chrome', .012); face(surf, g, 1, [(.428, .605), (.642, .605), (.642, .711), (.449, .711)], 'head', .018)
    face(surf, g, 1, [(.665, .592), (.756, .592), (.756, .724), (.665, .724)], 'amber', .013); band(surf, g, 'amber', [((3, y, .592), (3, y, z), SIDE) for y, z in ((1.905, .724), (1.830, .724))], .010, 1, True)
    bumper(g, 1, corner(1.985, 1.585, .826, 1, .055, .045), .305, .580, ('black',), DEEP); plate(g, 2.012, 1, .395)
    face(surf, g, 1, mirror_pts([(.52, .300), (.52, .325)]), 'black', .004); lid(surf, g, [(.700, 1.86), (.700, 1.30), (.668, .95)]); screens(s, surf, g, n, 'black', .014)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.80, .330), (-.900, .40), (-.945, .56), (-1.040, .66), (-1.085, .78), (-1.085, .935)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .018, .007, 'black'); pillar(surf, g, (B, belt(B)), (B - .020, 1.316), .056)
    for e in (.030, -.030): pillar(surf, g, (B + e, belt(B) + .012), (B + e - .020, 1.308), .014, 'black', .009)
    pillar(surf, g, (-1.040, belt(-1.04) + .008), (-.985, 1.292), .050); pillar(surf, g, (.460, belt(.46) + .01), (.452, 1.080), .018, 'black', .008)
    for e in (.028, -.028): pillar(surf, g, (-1.040 + e, belt(-1.04) + .014), (-.985 + e, 1.284), .013, 'black', .009)
    strip(surf, g, [(1.80, .750), (.80, .822), (-1.0, .852), (-1.82, .858)], .012, 'paint', .010); strip(surf, g, [(.90, .318), (-.90, .318)], .050, 'black', .010); strip(surf, g, [(.88, .560), (-.88, .572)], .030, 'black', .010)
    catch(surf, g, (B + .115, -.960), (.832, .846), 'black', .070, .014); band(surf, g, 'amber', [((3, .990 + e, .690), (3, .990 + e, .722), SIDE) for e in (-.028, .028)], .010, 1, True)
    mirror(g, .745, .66, .965, 'black', .130, .098, .030, 'black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 9, 'paint', .345, .030); under(g, .54, 1.50, -1.60, .200, .27); flaps(g, .680, (-1.560,))

def rear(s, surf, g, n, c):
    y = n.TAIL; face(surf, g, -1, [(.300, .612), (.762, .612), (.762, .762), (.300, .762)], 'black', .006); face(surf, g, -1, [(.312, .624), (.468, .624), (.468, .750), (.312, .750)], 'tail', .014)
    face(surf, g, -1, [(.476, .624), (.604, .624), (.604, .686), (.476, .686)], 'white', .014); face(surf, g, -1, [(.476, .692), (.604, .692), (.604, .750), (.476, .750)], 'tail', .014)
    face(surf, g, -1, [(.612, .624), (.756, .624), (.756, .750), (.612, .750)], 'amber', .014); band(surf, g, 'amber', [((3, v, .624), (3, v, .750), SIDE) for v in (-1.815, -1.870)], .010, 1, True)
    plate(g, y - .020, -1, .636); across(surf, g, -1, [(.690, .925), (.690, .775), (0, .775)]);
    a, b = n.REAR_GLASS; f = lambda x, u: s.place(x, u, 1, True)[1]                          # the wiper on the window
    line(surf, g, [(.02, f(0, b + .07), 3), (.36, f(.3, b + .20), 3)], DOWN, .018, 'hub', .014, both=False)
    bumper(g, -1, corner(-1.960, -1.560, .826, -1, .058, .035), .310, .605, ('black',), DEEP); exhaust(g, .30, y + .02, .275)

def far(f, lod, n):
    y = f.quad(1, -.76, .76, .590, .730, 'black'); f.quad(1, .415, .655, .598, .722, 'head', y=y + .006); f.quad(1, .655, .755, .598, .722, 'amber', y=y + .006); f.quad(-1, .312, .610, .620, .752, 'tail'); f.quad(-1, .610, .755, .620, .752, 'amber')
    f.bar(1, 1.995, 1.585, .820, .305, .580, 'black', lod == 1); f.bar(-1, -1.970, -1.56, .820, .310, .605, 'black', lod == 1)
    if lod == 1:
        for z in (.625, .665): f.quad(1, -.38, .38, z, z + .018, 'seam', y=y + .006)
        f.quad(-1, -.255, .255, .636, .736, 'white'); f.quad(1, -.255, .255, .395, .493, 'white', y=2.010); strip(f.surf, f.g, [(.86, .566), (-.86, .572)], .034, 'black')

F = kit.Numbers(nose=1.935, tail=-1.895, screen=(.905, .165), back=(-1.125, -1.755), window=(.800, -1.400), lean=.22, dip=.24, tumble=.36, bow=.6, keys=(1.55, -.25),
    top=[(1.925, .738), (1.88, .757), (1.60, .805), (1.25, .858), (.93, .905), (.175, 1.330), (.05, 1.368), (-.25, 1.398), (-.60, 1.402), (-.95, 1.380), (-1.125, 1.350), (-1.755, .966), (-1.86, .956), (-1.89, .940)],
    belt=[(1.925, .715), (1.55, .772), (1.20, .820), (.905, .858), (.800, .876), (0, .902), (-1.0, .924), (-1.400, .932), (-1.75, .926), (-1.89, .905)],
    glass=[(1.925, .728), (1.55, .786), (1.20, .836), (.905, .872), (.800, .890), (.770, .910), (.200, 1.250), (.110, 1.296), (-.30, 1.330), (-.930, 1.308), (-1.020, 1.270), (-1.375, .962), (-1.400, .944), (-1.75, .940), (-1.89, .918)],
    half=[(1.935, .778), (1.65, .796), (1.1, .802), (0, .800), (-1.1, .803), (-1.6, .798), (-1.895, .780)], shoulder=[(1.935, .020), (1.10, .038), (.800, .054), (0, .064), (-1.400, .064), (-1.895, .030)],
    flat=[(1.935, .700), (1.20, .705), (.905, .700), (.165, .552), (-.30, .540), (-1.125, .545), (-1.755, .690), (-1.895, .715)], drop=[(1.935, .008), (.905, .012), (.165, .032), (-.40, .040), (-1.125, .030), (-1.755, .012), (-1.895, .010)],
    nose_at=[(.26, .110), (.34, .030), (.44, 0), (.58, .002), (.72, .030), (.77, .050)], tail_at=[(.26, .110), (.36, .025), (.48, 0), (.62, .004), (.88, .022), (.98, .040)],
    more=dict(ZB=[(1.935, .26), (1.55, .24), (-1.55, .24), (-1.895, .28)], FLANK=((.034, 0), (.006, .24), (0, .50), (.002, .80), (.012, .90)), ARCH={'front': .050, 'rear': .045}), front=front, rear=rear, flank=flank, far=far,
    wheel=lambda R: disc(R, .63, face='rim', ring=True, dish='hub', cap=(.17, 'seam', .010), holes=(12, .47, .048, 'hub')), show=0x7a1f22)

if __name__ == '__main__': run('Peitel', F)
