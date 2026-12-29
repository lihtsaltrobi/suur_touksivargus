# B2132: the hunter's and the farmer's fortress ('Maaristleja', the made-up "Töötu Maaristleja"), after photographs of the best-known one of 2009-2015:
# a high flat bonnet with a hollow middle, a tall grille of broad upright bright bars, lamps that reach up over the wings and step down beside the
# grille, a bumper with a bright guard, flat-topped swollen arches, steps under the doors, rails, a roof that hardly falls, upright lamps, half
# red and half clear. No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/maaristleja.py -- --out public/models/maaristleja.glb [--renders .debug/r]
# The real one: 4.76 m long, 1.885 wide, 1.89 high with its rails, wheelbase 2.79.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *
from tall import rails

def front(s, surf, g, n, c):
    lamp = [('x', .470, .905, 1.075), ('x', .560, .850, 1.110), ('x', .640, .790, 1.125), ('x', .770, .800, 1.135), ('u', 2.12, .830, 1.145), ('u', 1.98, .900, 1.150), ('u', 1.87, 1.040, 1.148)]
    lens(surf, g, 1, lamp, 'chrome'); kit.round_light(surf, g, 1, .725, 1.000, .200, 16, .014, ('hub', 'head'), .013, 12); field(surf, g, 1, [('x', .490, .925, 1.050), ('x', .590, .905, 1.070)], 'white', .013)
    field(surf, g, 1, [('x', .650, .812, .865), ('x', .770, .820, .872), ('u', 2.13, .848, .900), ('u', 2.02, .905, .960)], 'amber', .013)
    G = mirror_pts([(.300, .740), (.430, .860), (.455, 1.075)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .034, .034, 'chrome', both=False)
    for x in (.050, .150, .250, .350): lo = .770 if x < .28 else .840; band(surf, g, 'chrome', flat(1, [(x - .024, lo, 1.050), (x + .024, lo, 1.050)]), .026, 1, True)
    bar(surf, g, 1, .270, .604, .728, 'black', .008); bar(surf, g, 1, .255, .616, .716, 'white', .016)
    face(surf, g, 1, mirror_pts([(.450, .440), (.470, .590)]), 'black', .005); kit.slats(surf, g, 1, [(.45, .490), (.46, .540)], 'hub')
    face(surf, g, 1, mirror_pts([(.500, .350), (.560, .400), (.540, .430)]), 'chrome', .014)
    field(surf, g, 1, [('x', .600, .500, .680), ('x', .800, .500, .700), ('u', 2.12, .520, .690)], 'black', .006); kit.round_light(surf, g, 1, .720, .595, .120, 18, .014, ('chrome', 'white'), .012)
    lid(surf, g, [(.660, 2.16), (.720, 1.80), (.730, 1.20)])
    for q in ([(.280, 2.18, 3), (.330, 1.75, 3), (.400, 1.24, 3)], [(.500, 2.16, 3), (.560, 1.75, 3), (.600, 1.24, 3)]): line(surf, g, q, DOWN, .024, 'paint', .014)
    across(surf, g, 1, [(-.46, 1.105), (.46, 1.105)], .010); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .012
    line(surf, g, side([(A - .03, belt(A) - .004), (A, .98), (A, .620), (A - .06, .490), (B + .02, .490), (B, .510), (B - .01, belt(B) - .004)]), SIDE, .010)
    line(surf, g, side([(B, .490), (-.840, .490), (-.930, .660), (-1.010, .840), (-1.060, 1.00), (-1.065, belt(-1.06) - .004)]), SIDE, .010)
    kit.window_edge(s, g, stops(n), .020, .007, 'chrome', top=False); kit.window_edge(s, g, stops(n), .018, .007, 'black', foot=False)
    pillar(surf, g, (B - .01, belt(B)), (B - .050, top(B)), .115, 'black'); pillar(surf, g, (-1.065, belt(-1.06)), (-1.040, top(-1.04)), .110, 'black'); pillar(surf, g, (.810, belt(.81) + .01), (.770, top(.77)), .030, 'black', .008)
    kick = [(-1.96, belt(-1.96) - .02), (-2.09, 1.48), (-2.10, 1.66)]                          # the last window leans forward at its end
    strip(surf, g, [(1.90, .905), (.90, .960), (-1.0, .990), (-2.30, 1.010)], .018, 'paint', .013)
    for a, b in ((.830, B + .015), (B - .015, -.860)): strip(surf, g, [(a, .640), (b, .640)], .075, 'paint', .016); strip(surf, g, [(a, .612), (b, .612)], .014, 'chrome', .020)
    for y, z in ((B + .130, 1.085), (-.930, 1.100)): kit.handle(surf, g, y, z, 'chrome', .022, .090)
    band(surf, g, 'amber', [((3, 1.900 + e, .955), (3, 1.900 + e, .985), SIDE) for e in (-.030, .030)], .010, 1, True)
    kit.mirrors(g, .860, .860, 1.285, .085, .090, ((.82, .93, 1.185), (.94, .88, 1.205)), 'chrome'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 11, 'paint', .420, .085)
    for m in (1, -1):                                        # the steps
        kit.slab(g, [[(m * .72, y, .350), (m * (.945 - i), y, .355), (m * (.945 - i), y, .395), (m * .72, y, .420)] for y, i in ((.90, .08), (.80, 0), (-.78, 0), (-.88, .08))], 'black'); kit.slab(g, [[(m * .800, y, .398), (m * .935, y, .396), (m * .935, y, .404), (m * .800, y, .414)] for y in (.78, -.76)], 'seam')
    rails(surf, g, .610, 'seam', .10, -1.95, .045, (-.90,)); flaps(g, .80, (-1.850,), .19, .42); under(g, .60, 1.95, -2.10, .310, .42)

def rear(s, surf, g, n, c):
    y = n.TAIL; tail_window(surf, g, [(0, 1.250), (.600, 1.250), (.625, 1.275), (.580, 1.640), (.550, 1.665), (0, 1.680)], [(0, 1.200), (.760, 1.200), (.775, 1.270), (.710, 1.660), (.660, 1.760), (0, 1.800)], w=.022)
    lamp = [('x', .680, .860, 1.235), ('x', .820, .860, 1.250), ('u', -2.36, .870, 1.255), ('u', -2.24, .960, 1.255), ('u', -2.16, 1.130, 1.250)]
    lens(surf, g, -1, lamp, 'tail'); field(surf, g, -1, [('x', .695, 1.110, 1.220), ('x', .820, 1.112, 1.232), ('u', -2.33, 1.115, 1.236)], 'white', .014); field(surf, g, -1, [('x', .695, 1.020, 1.095), ('x', .820, 1.022, 1.097), ('u', -2.33, 1.024, 1.098)], 'amber', .014)
    across(surf, g, -1, [(.668, 1.230), (.665, .735), (0, .735)], .011); face(surf, g, -1, mirror_pts([(.340, .880), (.340, 1.040)]), 'black', .005); bar(surf, g, -1, .255, .900, 1.000, 'white', .013); bar(surf, g, -1, .42, 1.050, 1.092, 'chrome', .026)
    across(surf, g, -1, [(-.85, .700), (.85, .700)], .012); bar(surf, g, -1, .62, .668, .690, 'black', .012); face(surf, g, -1, mirror_pts([(.560, .430), (.600, .500)]), 'chrome', .012); band(surf, g, 'tail', flat(-1, [(.700, .560, .610), (.840, .560, .610)]), .012, 1, True)
    kit.spoiler(s, g, .110, .026, .56); exhaust(g, .55, y + .06, .370, .032)

def far(f, lod, n):
    end_lamp(f, 1, [(.470, .900), (.760, .810), (.760, 1.095), (.470, 1.070)], 'head'); y = f.put(1, [(-.300, .740), (.300, .740), (.440, .860), (.455, 1.075), (-.455, 1.075), (-.440, .860)], 'chrome', False)
    end_lamp(f, -1, [(.680, .865), (.850, .865), (.840, 1.240), (.670, 1.240)], 'tail', [(-2.24, .950), (-2.40, .880), (-2.38, 1.240), (-2.18, 1.240)] if lod == 1 else None, .014)
    if lod == 1:
        for x in (.10, .20, .30): f.quad(1, x - .022, x + .022, .775, 1.045, 'black', y=y + .008)
        f.quad(1, -.022, .022, .775, 1.045, 'black', y=y + .008); f.quad(1, -.255, .255, .616, .716, 'white'); f.quad(1, -.46, .46, .440, .590, 'black'); f.quad(-1, -.255, .255, .900, 1.000, 'white')
        kit.pane(f.g, [(.94, .88, .350), (.94, -.86, .350), (.94, -.86, .410), (.94, .88, .410)], 'black', (1, 0, 0))
    else: f.quad(1, -.40, .40, .800, 1.040, 'black', y=y + .006)

F = kit.Numbers(nose=2.290, tail=-2.450, screen=(1.080, .400), window=(.960, -2.040, 1.66), lean=.80, dip=.35, tumble=.22, bow=.8, keys=(1.75, -.30), tips=(0, .04, .12, .28),
    top=[(2.275, 1.000), (2.24, 1.080), (2.12, 1.135), (1.80, 1.180), (1.40, 1.215), (1.12, 1.240), (.430, 1.722), (.28, 1.772), (0, 1.812), (-.50, 1.842), (-1.30, 1.842), (-1.90, 1.820), (-2.12, 1.800), (-2.20, 1.785)],
    belt=[(2.275, .960), (2.00, 1.080), (1.60, 1.130), (1.080, 1.165), (.960, 1.172), (0, 1.190), (-1.0, 1.206), (-2.040, 1.225), (-2.32, 1.225)],
    glass=[(2.275, .985), (2.00, 1.110), (1.60, 1.162), (1.080, 1.194), (.960, 1.188), (.925, 1.215), (.405, 1.592), (.320, 1.636), (-.30, 1.676), (-1.94, 1.664), (-2.040, 1.660), (-2.20, 1.650)],
    half=[(2.290, .860), (2.05, .905), (1.395, .918), (.60, .900), (-.60, .900), (-1.395, .918), (-2.1, .906), (-2.450, .890)], shoulder=[(2.290, .040), (1.80, .050), (.960, .050), (0, .046), (-2.04, .050), (-2.450, .040)],
    flat=[(2.290, .640), (1.80, .700), (1.080, .720), (.400, .630), (0, .620), (-1.90, .600), (-2.450, .580)], drop=[(2.290, .010), (1.80, .004), (1.080, .012), (.400, .038), (-.30, .046), (-2.00, .044), (-2.450, .040)],
    nose_at=[(.36, .130), (.44, .040), (.52, .004), (.66, 0), (.72, .022), (.95, .034), (1.06, .060), (1.14, .12)], tail_at=[(.38, .130), (.46, .035), (.54, 0), (.68, .002), (.74, .045), (1.20, .060), (1.45, .120), (1.70, .185), (1.82, .230)],
    more=dict(ZB=[(2.290, .385), (1.95, .350), (1.3, .335), (-1.4, .345), (-2.450, .420)], FLANK=((.030, 0), (.008, .22), (0, .44), (.004, .70), (.016, .90)), ARCH={'front': .066, 'rear': .060}, BULGE={'nose': .050, 'tail': .026},
        PLAN_NOSE=pchip([(0, .895), (.04, .935), (.12, .970), (.30, .993), (.6, 1)]), PLAN_TAIL=pchip([(0, .950), (.03, .975), (.10, .994), (.3, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .268, (.16, .20), (.028, .026), .345, 6), show=0x16181c)

if __name__ == '__main__': run('Maaristleja', F)
