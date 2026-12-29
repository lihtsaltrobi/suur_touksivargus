# B2132: the van that moves everybody's sofa ('Kolija', the made-up "Rahvavagun Kolija"), after photographs of the best-known one of 2003-2009: one
# tall box from the front seats back, a short steep bonnet that runs into a large windscreen, a quarter light ahead of the front door, three equal
# windows in one dark band, the rail of the sliding door along the rear wing, big upright lamps beside a low grille of two bars, a nearly
# upright tail with tall narrow lamps at its corners. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/kolija.py -- --out public/models/kolija.glb [--renders .debug/r]
# The real one: 4.89 m long, 1.904 wide, 1.97 high, wheelbase 3.00.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    lamp = [('x', .505, .765, .965), ('x', .620, .730, 1.005), ('x', .770, .730, 1.030), ('u', 2.22, .750, 1.045), ('u', 2.10, .800, 1.050), ('u', 2.01, .900, 1.045)]
    lens(surf, g, 1, lamp, 'chrome'); field(surf, g, 1, [('u', 2.17, .795, 1.032), ('u', 2.10, .825, 1.034), ('u', 2.03, .905, 1.030)], 'amber', .012)
    kit.round_light(surf, g, 1, .610, .862, .145, 8, .012, ('hub', 'head'), .013, 10); kit.round_light(surf, g, 1, .765, .895, .170, 20, .012, ('hub', 'head'), .013, 10)
    G = mirror_pts([(.445, .750), (.462, .920)]); face(surf, g, 1, G, 'black', .005)
    for z in (.792, .872): kit.slats(surf, g, 1, [(.450, z)], 'paint', .019, .018); kit.slats(surf, g, 1, [(.450, z + .024)], 'chrome', .005, .022)
    across(surf, g, 1, [(-.76, .700), (.76, .700)], .012); face(surf, g, 1, mirror_pts([(.540, .335), (.590, .500)]), 'black', .005)
    for z in (.375, .462): kit.slats(surf, g, 1, [(.55, z)], 'hub')
    field(surf, g, 1, [('x', .640, .345, .500), ('x', .800, .355, .505), ('u', 2.24, .370, .500)], 'black', .005); kit.round_light(surf, g, 1, .735, .425, .100, 20, .010, ('chrome', 'white'), .012)
    bar(surf, g, 1, .270, .548, .672, 'black', .008); bar(surf, g, 1, .255, .560, .660, 'white', .016)
    across(surf, g, 1, [(-.50, .955), (0, .950), (.50, .955)], .009); lid(surf, g, [(.560, 2.24), (.700, 1.98), (.745, 1.68)]); line(surf, g, [(.36, 2.20, 3), (.46, 1.95, 3), (.56, 1.76, 3)], DOWN, .016, 'paint', .010); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']
    line(surf, g, side([(1.215, belt(1.215) - .004), (1.175, .92), (A + .015, .700), (A, .560), (A - .02, .370), (B + .02, .370), (B, .390), (B, 1.790)]), SIDE, .010)
    line(surf, g, side([(B, .390), (-1.085, .390), (-1.085, .620), (-1.105, 1.790)]), SIDE, .010)
    line(surf, g, side([(-1.12, 1.075), (-2.26, 1.075)]), SIDE, .034, 'black', .008)       # the rail of the sliding door
    kit.window_edge(s, g, stops(n), .020, .007, 'black'); top = lambda u: s.c['ZE'](u) - .012
    for y, w in ((B, .115), (-1.105, .115)): pillar(surf, g, (y, belt(y)), (y - .008, top(y)), w, 'black')
    pillar(surf, g, (1.095, belt(1.095) + .008), (1.055, top(1.055)), .046, 'black', .008); pillar(surf, g, (-.96, belt(-.96)), (-.965, top(-.96)), .012, 'black', .009)
    strip(surf, g, [(1.95, .885), (1.00, .905), (-1.0, .912), (-2.32, .912)], .016, 'paint', .012); strip(surf, g, [(1.02, .565), (-1.06, .565)], .050, 'black', .011)
    for y in (B + .130, B - .130): kit.handle(surf, g, y, 1.000, 'paint', .020, .088)
    band(surf, g, 'amber', [((3, 1.300 + e, .845), (3, 1.300 + e, .880), SIDE) for e in (-.032, .032)], .010, 1, True)
    kit.mirrors(g, .905, 1.110, 1.240, .080, .110, ((.86, 1.20, 1.130), (.98, 1.14, 1.150)), 'black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 11, 'paint', .345, .040); flaps(g, .81, (-1.890,), .17, .34)

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, 1.190), (.640, 1.190), (.665, 1.215), (.630, 1.735), (.600, 1.765), (0, 1.775)], [(0, 1.150), (.800, 1.150), (.815, 1.210), (.765, 1.760), (.730, 1.850), (0, 1.900)], w=.022)
    R = lambda *zs: corner_rows(surf, zs, .125, .115, .006); tall(surf, g, 'black', corner_rows(surf, (.842, 1.040, 1.210, 1.418), .137, .130, .002), .003)
    for zs, mat in (((.855, 1.030), 'tail'), ((1.040, 1.112), 'white'), ((1.122, 1.204), 'amber'), ((1.214, 1.405), 'tail')): tall(surf, g, mat, R(*zs), .011)
    across(surf, g, -1, [(.735, 1.800), (.765, 1.200), (.760, .720), (.735, .690), (0, .690)], .011); across(surf, g, -1, [(-.90, .665), (.90, .665)], .012)
    face(surf, g, -1, mirror_pts([(.330, .930), (.330, 1.085)]), 'black', .005); bar(surf, g, -1, .255, .955, 1.055, 'white', .012); bar(surf, g, -1, .34, 1.090, 1.112, 'paint', .020)
    bar(surf, g, -1, .74, .440, .475, 'black', .008); band(surf, g, 'tail', flat(-1, [(.760, .560, .595), (.890, .560, .595)]), .010, 1, True); kit.spoiler(s, g, .050, .018, .60); exhaust(g, -.55, y + .03, .270, .030)

def far(f, lod, n):
    end_lamp(f, 1, [(.505, .765), (.760, .735), (.760, 1.010), (.505, .960)], 'head'); y = f.quad(1, -.450, .450, .750, .920, 'black'); f.quad(1, -.58, .58, .335, .500, 'black')
    end_lamp(f, -1, [(.750, .855), (.865, .855), (.840, 1.405), (.735, 1.405)], 'tail', [(-2.33, .855), (-2.45, .855), (-2.40, 1.400), (-2.30, 1.400)] if lod == 1 else None, .014)
    if lod == 1:
        f.quad(1, -.450, .450, .775, .810, 'paint', y=y + .008); f.quad(1, -.450, .450, .855, .890, 'paint', y=y + .008); f.quad(1, -.255, .255, .560, .660, 'white'); f.quad(-1, -.255, .255, .955, 1.055, 'white')
        strip(f.surf, f.g, [(1.10, .565), (-1.10, .565)], .050, 'black'); strip(f.surf, f.g, [(-1.12, 1.075), (-2.20, 1.075)], .034, 'black')

F = kit.Numbers(nose=2.385, tail=-2.485, screen=(1.660, .860), window=(1.360, -2.215, 1.75), lean=.90, dip=.50, tumble=.17, bow=.9, keys=(1.95, .30, -1.90),
    top=[(2.370, .930), (2.320, .985), (2.20, 1.040), (2.00, 1.095), (1.80, 1.145), (1.70, 1.170), (.900, 1.830), (.760, 1.890), (.45, 1.938), (-.20, 1.965), (-1.20, 1.970), (-2.10, 1.955), (-2.280, 1.935), (-2.345, 1.915)],
    belt=[(2.370, .880), (2.15, .995), (1.95, 1.055), (1.660, 1.105), (1.360, 1.130), (.50, 1.140), (-1.0, 1.148), (-2.18, 1.150), (-2.40, 1.150)],
    glass=[(2.370, .905), (2.15, 1.022), (1.95, 1.082), (1.660, 1.130), (1.360, 1.146), (1.325, 1.170), (.870, 1.640), (.800, 1.706), (.30, 1.752), (-2.10, 1.752), (-2.215, 1.750), (-2.340, 1.745)],
    half=[(2.385, .905), (2.10, .932), (1.50, .945), (0, .946), (-1.5, .946), (-2.1, .942), (-2.485, .925)], shoulder=[(2.385, .050), (1.90, .050), (1.360, .040), (0, .036), (-2.18, .038), (-2.485, .040)],
    flat=[(2.385, .660), (2.00, .720), (1.660, .760), (.860, .700), (0, .690), (-2.10, .690), (-2.485, .680)], drop=[(2.385, .020), (1.660, .026), (.860, .040), (-.30, .046), (-2.10, .044), (-2.485, .040)],
    nose_at=[(.28, .120), (.36, .040), (.46, .004), (.62, 0), (.70, .010), (.86, .030), (.95, .060), (1.05, .14)], tail_at=[(.28, .130), (.38, .035), (.48, .004), (.62, 0), (.68, .020), (1.10, .040), (1.50, .080), (1.78, .115), (1.93, .150)],
    more=dict(ZB=[(2.385, .270), (2.00, .235), (1.4, .225), (-1.6, .225), (-2.485, .290)], FLANK=((.034, 0), (.006, .24), (0, .50), (.002, .72), (.016, .90)), ARCH={'front': .055, 'rear': .045}, BULGE={'nose': .060, 'tail': .030},
        PLAN_NOSE=pchip([(0, .880), (.04, .925), (.12, .970), (.30, .995), (.6, 1)]), PLAN_TAIL=pchip([(0, .955), (.03, .978), (.10, .996), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, tips=(0, .04, .12, .28), wheel=lambda R: disc(R, .62, face='rim', ring=False, dish='hub', cap=(.24, 'rim', .014), holes=(9, .45, .046, 'hub')), show=0xf1f1ec)

if __name__ == '__main__': run('Kolija', F)
