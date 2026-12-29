# B2132: the car for two that parks across ('Nutikas', the made-up "Nutikas Kahele"), after photographs of the best-known one of 2007-2014: one box
# on four corners, a safety cell of another colour that comes down the screen's pillars, runs under the door and rises behind it over the rear wheel,
# doors as long as half the car, a dark roof, a three-cornered window behind the cell, two round lights above each other behind, a dark foot.
# No maker's name or badge.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/nutikas.py -- --out public/models/nutikas.glb [--renders .debug/r]
# The real one: 2.695 m long, 1.559 wide, 1.542 high, wheelbase 1.867.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motley import *

def front(s, surf, g, n, c):
    lamp = [('x', .405, .640, .700), ('x', .480, .600, .790), ('x', .570, .605, .850), ('u', 1.20, .640, .868), ('u', 1.10, .720, .872)]
    lens(surf, g, 1, lamp, 'chrome'); kit.round_light(surf, g, 1, .560, .710, .150, 24, .013, ('hub', 'head'), .013, 12); kit.round_light(surf, g, 1, .485, .655, .060, 12, .008, ('hub', 'amber'), .013, 8)
    G = mirror_pts([(.130, .610), (.300, .640), (.320, .690), (.250, .720)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .014, .016, 'seam', both=False); kit.slats(surf, g, 1, [(.27, .664)], 'hub')
    across(surf, g, 1, [(-.56, .262), (.56, .262)], .030)
    face(surf, g, 1, mirror_pts([(.400, .270), (.450, .390), (.360, .440)]), 'black', .006); kit.slats(surf, g, 1, [(.40, .320), (.40, .370)], 'hub'); kit.round_light(surf, g, 1, .560, .390, .095, 24, .010, ('black', 'white'), .010)
    bar(surf, g, 1, .270, .455, .579, 'black', .010); bar(surf, g, 1, .255, .467, .567, 'white', .018)
    lid(surf, g, [(.500, 1.13), (.560, 1.02), (.590, .93)]); across(surf, g, 1, [(-.40, .765), (0, .775), (.40, .765)], .009); screens(s, surf, g, n, 'black', .020)

def flank(s, surf, g, n, c):
    d = c['door']; A, B = -d['hinge'], -d['hinge'] - d['length']; belt = s.c['ZS']; top = lambda u: s.c['ZE'](u) - .010
    # the cell: under the door and up behind it over the wheel
    strip(surf, g, [(A - .02, .292), (B - .02, .292)], .090, 'second', .007)
    shape(surf, g, [(B, .250), (B, belt(B) + .02), (-.720, belt(-.7) + .02), (-.800, .640), (-.640, .420), (-.590, .250)], 'second', .007)
    shape(surf, g, [(-.690, .560), (-.690, 1.010), (-1.000, 1.020), (-1.060, .760), (-.940, .600)], 'second', .0075)
    line(surf, g, side([(-1.215, .600), (-1.060, .640), (-1.055, .780), (-1.010, 1.025), (-1.18, 1.040)]), SIDE, .010, 'black', .012)
    line(surf, g, side([(A, belt(A) - .004), (A + .02, .80), (A, .600), (A - .03, .345)]), SIDE, .012, 'black', .010); strip(surf, g, [(A - .02, .345), (B, .345)], .012, 'black', .012); pillar(surf, g, (B, .345), (B, belt(B) - .004), .012, 'black', .012)
    line(surf, g, side([(A + .13, belt(.7) - .004), (A + .02, .800)]), SIDE, .010, 'black', .010)
    kit.window_edge(s, g, stops(n), .020, .007, 'black')
    shape(surf, g, [(B - .01, belt(B) - .01), (B - .035, top(B)), (-.720, top(-.7)), (-.660, belt(-.7) - .01)], 'second', .011)           # the cell's broad pillar
    pillar(surf, g, (B + .010, belt(B)), (B - .015, top(B)), .026, 'black', .013)
    shape(surf, g, [(-.655, belt(-.7) - .01), (-.690, 1.180), (-1.060, 1.290), (-1.060, belt(-1.0) - .01)], 'second', .010); line(surf, g, side([(-.690, 1.180), (-1.020, 1.280)]), SIDE, .016, 'black', .014)
    kit.handle(surf, g, B + .115, .870, 'paint', .020, .070)
    band(surf, g, 'amber', [((3, A + .100 + e, .700), (3, A + .100 + e, .728), SIDE) for e in (-.028, .028)], .010, 1, True)
    kit.mirrors(g, .730, .640, 1.075, .062, .070, ((.69, .70, .985), (.80, .66, 1.005)), 'black'); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 11, 'paint', .300, .030)

def rear(s, surf, g, n, c):
    y = n.TAIL; W = mirror_pts([(.500, 1.020), (.525, 1.045), (.490, 1.370), (.460, 1.400)]); rim(surf, g, -1, W, .022, .014, 'hub', both=False); across(surf, g, -1, [(-.02, 1.040), (.15, 1.075), (.31, 1.135)], .016, 'hub', .014)
    for z, r, m in ((.850, .118, 'tail'), (.715, .108, 'tail')): kit.round_light(surf, g, -1, .600, z, r + .022, 22, .008, ('black', 'black'), .006, 12); kit.round_light(surf, g, -1, .600, z, r, 22, .010, ('chrome', m), .013, 12)
    kit.round_light(surf, g, -1, .600, .715, .050, 22, .001, ('white', 'white'), .022, 8); kit.round_light(surf, g, -1, .600, .850, .050, 22, .001, ('amber', 'amber'), .022, 8)
    across(surf, g, -1, [(.505, .970), (.500, .640), (.460, .600), (0, .600)], .011); across(surf, g, -1, [(0, .905), (.500, .905)], .009)
    bar(surf, g, -1, .280, .665, .795, 'black', .008); bar(surf, g, -1, .255, .682, .782, 'white', .014); bar(surf, g, -1, .20, .925, .945, 'chrome', .014)
    face(surf, g, -1, mirror_pts([(.560, .262), (.612, .300), (.625, .440), (.500, .415)]), 'black', .012); kit.slats(surf, g, -1, [(.36, .300), (.36, .350)], 'hub', .004, .020); band(surf, g, 'tail', flat(-1, [(.500, .455, .485), (.620, .460, .490)]), .012, 1, True)
    kit.spoiler(s, g, .050, .016, .46, 'black'); kit.pipes(surf, g, (0,), .262, .070, y - .012)

def far(f, lod, n):
    end_lamp(f, 1, [(.430, .620), (.640, .620), (.630, .850), (.500, .800)], 'head'); f.quad(1, -.300, .300, .620, .715, 'black'); f.quad(1, -.44, .44, .240, .430, 'black')
    f.quad(-1, .540, .660, .660, .910, 'tail'); f.quad(-1, -.55, .55, .240, .420, 'black')
    if lod == 1:
        f.quad(1, -.255, .255, .467, .567, 'white'); f.quad(-1, -.255, .255, .682, .782, 'white')
        strip(f.surf, f.g, [(.56, .300), (-.50, .300)], .100, 'second')
        kit.pane(f.g, [(.78, -.460, .30), (.78, -.600, .30), (.78, -.740, .62), (.78, -1.04, .72), (.78, -1.00, 1.01), (.78, -.460, 1.00)], 'second', (1, 0, 0), f.surf, .006)
        kit.pane(f.g, [(.78, -.460, 1.00), (.78, -.690, 1.00), (.74, -.740, 1.41), (.74, -.490, 1.42)], 'second', (1, 0, .1), f.surf, .008)

def colours(m, p, o):
    """The cell's pillars and the edges of the roof, the dark roof and tail between them."""
    if m != 'paint' or p.z < 1.0 or p.y > .88: return m
    return 'black' if abs(p.x) < .47 and p.z > 1.40 or o.y < -.55 or o.z > .93 else 'second'

F = kit.Numbers(nose=1.350, tail=-1.345, screen=(.900, .200), window=(.740, -1.020, 1.38), lean=.42, dip=.34, tumble=.16, bow=1.1, keys=(-.46, -.70), tips=(0, .04, .12, .28),
    top=[(1.335, .745), (1.30, .800), (1.22, .858), (1.10, .908), (1.00, .942), (.93, .962), (.240, 1.430), (.10, 1.478), (-.10, 1.508), (-.40, 1.525), (-.80, 1.512), (-1.05, 1.484), (-1.18, 1.462), (-1.23, 1.450)],
    belt=[(1.335, .690), (1.15, .815), (.900, .895), (.740, .930), (0, .972), (-.60, 1.000), (-1.020, 1.022), (-1.28, 1.022)],
    glass=[(1.335, .715), (1.15, .842), (.900, .925), (.740, .950), (.700, .985), (.220, 1.312), (.10, 1.362), (-.20, 1.402), (-.94, 1.396), (-1.020, 1.392), (-1.23, 1.385)],
    half=[(1.350, .720), (1.15, .755), (.933, .768), (.30, .762), (-.40, .764), (-.933, .776), (-1.15, .768), (-1.345, .735)], shoulder=[(1.350, .045), (.900, .046), (.740, .040), (0, .036), (-1.02, .044), (-1.345, .044)],
    flat=[(1.350, .420), (1.15, .500), (.900, .600), (.200, .535), (0, .520), (-1.0, .500), (-1.345, .480)], drop=[(1.350, .030), (.900, .024), (.200, .040), (-.30, .050), (-1.0, .046), (-1.345, .040)],
    nose_at=[(.21, .090), (.28, .030), (.36, .002), (.50, 0), (.62, .014), (.74, .050), (.84, .110), (.92, .17)], tail_at=[(.24, .080), (.32, .020), (.42, 0), (.60, .004), (.80, .022), (.98, .050), (1.20, .110), (1.40, .180), (1.50, .230)],
    more=dict(ZB=[(1.350, .225), (1.10, .205), (.6, .235), (-.6, .235), (-1.345, .240)], FLANK=((.024, 0), (.006, .20), (0, .45), (.008, .72), (.024, .90)), ARCH={'front': .042, 'rear': .038}, BULGE={'nose': .050, 'tail': .040},
        PLAN_NOSE=pchip([(0, .830), (.05, .890), (.14, .950), (.30, .990), (.5, 1)]), PLAN_TAIL=pchip([(0, .860), (.05, .915), (.13, .965), (.28, .995), (.45, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: kit.wheel(R, .196, (.26, .30), (.026, .022), .248, 3), show=0xb3262b, repaint=colours)

if __name__ == '__main__': run('Nutikas', F)
