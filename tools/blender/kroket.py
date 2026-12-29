# B2130: the grandfather of the small hatchbacks ('Kroket', the made-up "Rahvavagun Kroket"), after photographs of the best-known one of 1983-1992: a
# round lamp at each end of a low black slatted grille, a short straight bonnet, black bumpers and a black strip along the doors, the very broad pillar
# behind the rear door, a slanting rear window over an upright tail, square lamps on its corners, orange over red. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kroket.py -- --out public/models/kroket.glb [--renders .debug/r]
# The real one: 3.985 m long, 1.665 wide, 1.415 high, wheelbase 2.475.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

DEEP = [(-.040, 0, 0), (-.008, .06, 0), (0, .48, 0), (.014, .53, 0), (.014, .84, 0), (0, .94, 0), (-.050, 1, 0)]
def front(s, surf, g, n, c):
    G = mirror_pts([(.730, .578), (.752, .600), (.752, .742), (.735, .762)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .012, .012, 'hub', both=False)
    for z in (.606, .634, .662, .690, .718, .744): kit.slats(surf, g, 1, [(.500, z)], 'seam', .0055, .014)
    for m in (-1, 1): band(surf, g, 'hub', flat(1, [(m * .245 - .004, .590, .752), (m * .245 + .004, .590, .752)]), .016)
    eyes(surf, g, .632, .670, .094, .013, 1, 4, .018, hood='black', bezel='chrome', back=.05); across(surf, g, 1, [(-.76, .775), (.76, .775)], .008)
    bumper(g, 1, corner(1.990, 1.610, .826, 1, .055, .050), .300, .555, ('black',), DEEP); plate(g, 2.010, 1, .425)
    face(surf, g, 1, [(.560, .300), (.700, .300), (.700, .315), (.560, .315)], 'black', .004)
    for m in (1, -1): slab(g, [[(x * m, v - .02, .458), (x * m, v + .006, .458), (x * m, v + .006, .500), (x * m, v - .02, .500)] for x, v in ((.545, 1.992), (.690, 1.970))], 'amber')
    lid(surf, g, [(.700, 1.90), (.705, 1.35), (.665, .94)]); screens(s, surf, g, n, 'black', .016)

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.80, .325), (-.890, .40), (-.940, .56), (-1.030, .66), (-1.075, .78), (-1.080, .915)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .020, .007, 'black'); pillar(surf, g, (B, belt(B)), (B - .020, 1.312), .080, 'black'); pillar(surf, g, (-.905, belt(-.905) + .01), (-.900, 1.300), .022, 'black', .008)
    strip(surf, g, [(1.70, .755), (.80, .826), (-1.10, .852), (-1.80, .855)], .012, 'paint', .011)
    for a, b in ((.905, B + .012), (B - .012, -.905), (1.880, 1.610)): strip(surf, g, [(a, .535), (b, .535)], .044, 'black', .012)
    strip(surf, g, [(.92, .312), (-.92, .312)], .036, 'black', .009); catch(surf, g, (B + .120, -.955), (.806, .818), 'black', .075, .014); band(surf, g, 'amber', [((3, .985 + e, .655), (3, .985 + e, .690), SIDE) for e in (-.030, .030)], .010, 1, True)
    mirror(g, .760, .620, .935, 'black', .135, .100, .030, 'black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'black', .345, .040); under(g, .56, 1.50, -1.60, .190, .26); flaps(g, .690, (-1.590,), .15, .28)

def rear(s, surf, g, n, c):
    y = n.TAIL; face(surf, g, -1, [(.545, .600), (.790, .600), (.790, .800), (.575, .800)], 'black', .004); face(surf, g, -1, [(.592, .728), (.785, .728), (.785, .790), (.604, .790)], 'amber', .013); face(surf, g, -1, [(.560, .610), (.785, .610), (.785, .718), (.589, .718)], 'tail', .013); face(surf, g, -1, [(.575, .620), (.655, .620), (.655, .668), (.588, .668)], 'white', .018)
    for lo, hi, mat in ((.728, .790, 'amber'), (.610, .718, 'tail')): band(surf, g, mat, [((3, v, lo), (3, v, hi), SIDE) for v in (-1.795, y + .012)], .011, 1, True)
    across(surf, g, -1, [(.690, .905), (.690, .835), (.540, .825), (.515, .590), (0, .590)]); plate(g, y - .024, -1, .612); bar(surf, g, -1, .30, .730, .758, 'black', .020)
    f = lambda x, u: s.place(x, u, 1, True)[1]; b = n.REAR_GLASS[1]; line(surf, g, [(-.04, f(0, b + .035), 3), (.34, f(.3, b + .060), 3)], DOWN, .018, 'hub', .014, both=False)
    bumper(g, -1, corner(-1.925, -1.590, .826, -1, .055, .040), .305, .565, ('black',), DEEP); exhaust(g, -.42, y + .02, .250)

def far(f, lod, n):
    y = f.quad(1, -.752, .752, .582, .760, 'black'); f.round(1, .632, .670, .084, 'head', 6 if lod == 1 else 4, y=y + .006); f.quad(-1, .565, .790, .610, .722, 'tail'); f.quad(-1, .595, .790, .722, .795, 'amber')
    f.bar(1, 1.998, 1.610, .824, .300, .555, 'black', lod == 1); f.bar(-1, -1.933, -1.59, .824, .305, .565, 'black', lod == 1)
    if lod == 1:
        for z in (.622, .670, .718): f.quad(1, -.52, .52, z - .006, z + .006, 'seam', y=y + .006)
        f.quad(-1, -.255, .255, .612, .712, 'white'); f.quad(1, -.255, .255, .425, .523, 'white', y=2.008); strip(f.surf, f.g, [(.88, .535), (-.88, .535)], .046, 'black')

F = kit.Numbers(nose=1.940, tail=-1.880, screen=(.900, .245), back=(-1.430, -1.800), window=(.760, -1.120), lean=.24, dip=.24, tumble=.36, bow=.65, keys=(1.60, -.20, -1.22),
    top=[(1.930, .784), (1.88, .806), (1.60, .852), (1.25, .900), (.92, .940), (.255, 1.332), (.12, 1.376), (-.12, 1.405), (-.50, 1.415), (-1.05, 1.402), (-1.43, 1.362), (-1.80, .968), (-1.845, .952), (-1.868, .925), (-1.876, .900)],
    belt=[(1.930, .758), (1.55, .815), (1.20, .850), (.900, .878), (.760, .894), (0, .910), (-1.120, .922), (-1.80, .915), (-1.875, .880)],
    glass=[(1.930, .772), (1.55, .832), (1.20, .868), (.900, .894), (.760, .908), (.732, .930), (.255, 1.254), (.165, 1.298), (-.25, 1.326), (-.930, 1.316), (-1.000, 1.276), (-1.096, .960), (-1.120, .936), (-1.40, .934), (-1.80, .930), (-1.875, .892)],
    half=[(1.940, .790), (1.60, .806), (1.2, .810), (0, .806), (-1.2, .812), (-1.6, .806), (-1.880, .786)], shoulder=[(1.940, .024), (1.20, .040), (.760, .054), (0, .062), (-1.120, .064), (-1.880, .034)],
    flat=[(1.940, .700), (1.20, .705), (.900, .690), (.245, .570), (-.30, .560), (-1.430, .548), (-1.800, .680), (-1.880, .705)], drop=[(1.940, .012), (.900, .014), (.245, .034), (-.40, .042), (-1.43, .034), (-1.80, .014), (-1.880, .010)],
    nose_at=[(.25, .100), (.34, .020), (.44, 0), (.56, .004), (.76, .022), (.82, .050)], tail_at=[(.25, .110), (.35, .025), (.46, 0), (.60, .004), (.85, .010), (.95, .030)],
    more=dict(ZB=[(1.940, .25), (1.55, .23), (-1.55, .23), (-1.880, .27)], FLANK=((.034, 0), (.006, .24), (0, .50), (.004, .80), (.014, .925)), BULGE={'nose': .022, 'tail': .018}, PLAN_NOSE=pchip([(0, .955), (.04, .982), (.14, .997), (.4, 1)]), ARCH={'front': .046, 'rear': .040}),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .63, face='rim', ring=False, dish='hub', cap=(.20, 'black', .012), holes=(10, .46, .040, 'hub')), show=0xb3262b)

if __name__ == '__main__': run('Kroket', F)
