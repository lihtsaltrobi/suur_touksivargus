# B2132: the cheap honest off-roader that is always a little dusty ('Tolmulapp', the made-up "Datša Tolmulapp"), after photographs of the best-known
# one of 2010-2017: arches swollen like muscles, a broad grille with two bright bars, upright lamps with two round lenses, black plastic round the
# foot, silver guards front and back, stout silver rails, a last window that rises in a kink, small upright lamps on the corners of the tail.
# No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/tolmulapp.py -- --out public/models/tolmulapp.glb [--renders .debug/r]
# The real one: 4.315 m long, 1.822 wide, 1.625 high without its rails, wheelbase 2.673.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *
from tall import rails

def front(s, surf, g, n, c):
    lamp = [('x', .480, .700, .905), ('x', .580, .690, .930), ('x', .740, .700, .940), ('u', 2.03, .725, .948), ('u', 1.93, .790, .945)]
    lens(surf, g, 1, lamp, 'hub'); kit.round_light(surf, g, 1, .690, .815, .175, 20, .015, ('chrome', 'head'), .013, 12); kit.round_light(surf, g, 1, .545, .780, .115, 10, .013, ('chrome', 'head'), .013, 10); kit.round_light(surf, g, 1, .555, .880, .055, 12, .001, ('amber', 'amber'), .013, 8)
    G = mirror_pts([(.380, .695), (.425, .740), (.440, .900), (.420, .920)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .016, .014, 'hub', both=False)
    for z, x in ((.765, .415), (.845, .425)): bar(surf, g, 1, x, z - .018, z + .018, 'chrome', .030)
    # the black mouth, the silver guard under it and the lamps beside
    skirt(surf, g, 1, [('x', 0, .345, .470), ('x', .50, .345, .470), ('x', .66, .350, .520), ('u', 1.95, .360, .500), ('u', 1.80, .350, .470)], lift=.010)
    face(surf, g, 1, mirror_pts([(.440, .400), (.500, .470), (.455, .610)]), 'black', .012); kit.slats(surf, g, 1, [(.44, .555), (.46, .500)], 'hub', .005, .022)
    face(surf, g, 1, mirror_pts([(.330, .345), (.420, .420), (.340, .440)]), 'seam', .024)
    kit.round_light(surf, g, 1, .640, .530, .150, 22, .001, ('black', 'black'), .010, 12); kit.round_light(surf, g, 1, .640, .530, .100, 22, .011, ('chrome', 'white'), .016, 10)
    bar(surf, g, 1, .270, .575, .687, 'black', .014); bar(surf, g, 1, .255, .583, .679, 'white', .022)
    lid(surf, g, [(.500, 2.06), (.700, 1.86), (.755, 1.55), (.745, 1.08)])
    for q in ([(.390, 2.06, 3), (.450, 1.70, 3), (.520, 1.16, 3)],): line(surf, g, q, DOWN, .026, 'paint', .016)
    screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .010
    line(surf, g, side([(A, belt(A) - .004), (A, .500), (A - .05, .410), (B + .02, .410), (B, .430), (B, belt(B) - .004)]), SIDE, .010)
    line(surf, g, side([(B - .01, .410), (-.810, .410), (-.880, .560), (-.970, .740), (-1.080, .890), (-1.100, belt(-1.1) - .004)]), SIDE, .010)
    kit.window_edge(s, g, stops(n), .022, .007, 'black')
    pillar(surf, g, (B, belt(B)), (B - .025, top(B)), .095, 'black'); pillar(surf, g, (-1.100, belt(-1.1)), (-1.080, top(-1.08)), .070, 'paint', .010); pillar(surf, g, (-1.060, belt(-1.06)), (-1.040, top(-1.04)), .022, 'black', .012); pillar(surf, g, (-1.142, belt(-1.14)), (-1.118, top(-1.12)), .022, 'black', .012)
    kick = [(-1.150, belt(-1.15) + .005), (-1.300, 1.175), (-1.600, 1.300)]                         # the last window rises in a kink
    shape(surf, g, [(-1.150, belt(-1.15) - .01), kick[1], (-1.690, 1.332), (-1.690, belt(-1.6) - .02)], 'paint', .012); line(surf, g, side(kick), SIDE, .020, "black", .016)
    strip(surf, g, [(A - .02, .345), (-.880, .345)], .110, 'black', .012); strip(surf, g, [(A - .05, .470), (B + .02, .470)], .045, 'black', .014); strip(surf, g, [(B - .02, .470), (-.800, .470)], .045, 'black', .014)
    strip(surf, g, [(.78, .860), (0, .840), (-.85, .880)], .026, 'paint', .016)
    for y, z in ((B + .130, .930), (-.950, .950)): kit.handle(surf, g, y, z, 'black', .020, .085)
    band(surf, g, 'amber', [((3, .945 + e, .830), (3, .945 + e, .858), SIDE) for e in (-.030, .030)], .010, 1, True)
    kit.mirrors(g, .840, .790, 1.150, .066, .086, ((.80, .85, 1.055), (.91, .81, 1.075)), 'black')
    kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 12, 'paint', .400, .085)
    rails(surf, g, .560, 'seam', .12, -1.62, .058, (-.76,)); flaps(g, .77, (-1.775,), .18, .36)

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, 1.115), (.560, 1.115), (.585, 1.140), (.545, 1.440), (.515, 1.465), (0, 1.475)], [(0, 1.075), (.690, 1.075), (.705, 1.135), (.650, 1.455), (.615, 1.525), (0, 1.560)], w=.022)
    lamp = lambda *zs: corner_rows(surf, zs, .120, .130, .010); tall(surf, g, 'black', corner_rows(surf, (.800, .95, 1.120), .134, .145, .003), .004)
    for zs, mat in (((.814, .890), 'tail'), ((.900, .955), 'white'), ((.965, 1.010), 'amber'), ((1.020, 1.106), 'tail')): tall(surf, g, mat, lamp(*zs), .016)
    across(surf, g, -1, [(.630, 1.060), (.640, .760), (.600, .700), (0, .700)], .011); face(surf, g, -1, mirror_pts([(.300, .790), (.330, .930)]), 'black', .005); bar(surf, g, -1, .255, .800, .900, 'white', .012); bar(surf, g, -1, .340, .930, .965, 'chrome', .024)
    skirt(surf, g, -1, [('x', 0, .375, .530), ('x', .50, .375, .530), ('x', .68, .385, .560), ('u', -1.96, .395, .550), ('u', -1.80, .380, .510)], lift=.012); face(surf, g, -1, mirror_pts([(.360, .385), (.440, .480), (.400, .500)]), 'seam', .026)
    band(surf, g, 'tail', flat(-1, [(.560, .590, .625), (.730, .595, .630)]), .012, 1, True); kit.spoiler(s, g, .090, .022, .54); exhaust(g, -.50, y + .03, .345, .030); kit.aerial(surf, g, -.02)

def far(f, lod, n):
    end_lamp(f, 1, [(.480, .695), (.780, .700), (.780, .940), (.490, .910)], 'head', gap=.045); y = f.quad(1, -.430, .430, .700, .915, 'black'); f.quad(1, -.50, .50, .400, .600, 'black'); f.quad(1, -.42, .42, .740, .775, 'chrome', y=y + .010); f.quad(1, -.42, .42, .830, .865, 'chrome', y=y + .010)
    end_lamp(f, -1, [(.700, .810), (.840, .810), (.820, 1.110), (.690, 1.110)], 'tail', None, .014); f.quad(-1, -.70, .70, .390, .540, 'black')
    if lod == 1: f.quad(1, -.36, .36, .350, .440, 'seam', gap=.024); f.quad(1, -.255, .255, .583, .679, 'white', gap=.02); f.quad(-1, -.255, .255, .800, .900, 'white'); strip(f.surf, f.g, [(.86, .360), (-.86, .360)], .120, 'black')

F = kit.Numbers(nose=2.165, tail=-2.105, screen=(1.010, .340), window=(.850, -1.620, 1.4), lean=.55, dip=.42, tumble=.21, bow=1, keys=(-.27, -1.10), tips=(0, .04, .12, .28),
    top=[(2.150, .905), (2.10, .955), (1.95, 1.000), (1.60, 1.052), (1.20, 1.085), (1.060, 1.100), (.375, 1.505), (.24, 1.552), (0, 1.586), (-.40, 1.608), (-1.00, 1.604), (-1.50, 1.576), (-1.74, 1.552), (-1.83, 1.538)],
    belt=[(2.150, .830), (1.80, .965), (1.337, 1.010), (1.010, 1.020), (.850, 1.026), (0, 1.044), (-1.0, 1.068), (-1.620, 1.082), (-2.02, 1.082)],
    glass=[(2.150, .850), (1.80, 1.000), (1.337, 1.054), (1.010, 1.054), (.850, 1.050), (.810, 1.085), (.350, 1.398), (.240, 1.442), (-.20, 1.480), (-1.50, 1.470), (-1.620, 1.464), (-1.86, 1.455)],
    half=[(2.165, .830), (1.80, .882), (1.337, .905), (.80, .872), (0, .866), (-.80, .872), (-1.337, .905), (-1.7, .892), (-2.105, .850)], shoulder=[(2.165, .036), (1.337, .058), (.850, .040), (0, .036), (-.80, .040), (-1.337, .066), (-1.620, .060), (-2.105, .050)],
    flat=[(2.165, .560), (1.60, .660), (1.010, .690), (.340, .600), (0, .590), (-1.50, .570), (-2.105, .550)], drop=[(2.165, .024), (1.010, .020), (.340, .038), (-.40, .046), (-1.50, .042), (-2.105, .036)],
    nose_at=[(.34, .110), (.42, .035), (.50, 0), (.66, .006), (.80, .024), (.92, .055), (1.00, .11), (1.08, .19)], tail_at=[(.36, .110), (.44, .030), (.52, 0), (.62, .006), (.70, .036), (1.05, .055), (1.20, .090), (1.45, .180), (1.56, .240)],
    more=dict(ZB=[(2.165, .350), (1.85, .310), (1.3, .285), (-1.3, .290), (-2.105, .370)], FLANK=((.030, 0), (.008, .22), (0, .46), (.006, .72), (.022, .90)), ARCH={'front': .058, 'rear': .052}, BULGE={'nose': .055, 'tail': .034},
        PLAN_NOSE=pchip([(0, .865), (.04, .910), (.12, .955), (.30, .988), (.6, 1)]), PLAN_TAIL=pchip([(0, .915), (.03, .950), (.10, .985), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .232, (.17, .15), (.024, .022), .305, 5), show=0xc8571f)

if __name__ == '__main__': run('Tolmulapp', F)
