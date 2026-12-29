# B2130: the wedding car ('Hirv', the made-up "Volang Hirv"), after photographs of the best-known round saloon of 1956-1970: a tall domed cabin, a
# high rounded bonnet between lower wings with a hooded lamp in the end of each, a wide mouth full of upright bright ribs, blocks of side lamps, heavy
# bumpers round the corners, a bright line that breaks down in a slash ahead of the rear wheel, small red lamps on the ends of the rear wings,
# white walls on the tyres. No maker's name or badge; the figure on the bonnet is only a bright spear.
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/hirv.py -- --out public/models/hirv.glb [--renders .debug/r]
# The real one: 4.81 m long, 1.80 wide, 1.62 high, wheelbase 2.70.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classic import *

def front(s, surf, g, n, c):
    G = mirror_pts([(.455, .620), (.525, .665), (.490, .775), (.330, .828), (.160, .848)]); face(surf, g, 1, G, 'black', .005); rim(surf, g, 1, G, .030, .034, 'chrome', both=False)
    for i in range(11):
        x = .021 + i * .042; band(surf, g, 'chrome', flat(1, [(x - .010, .652, min(.826, .872 - x * .19)), (x + .010, .652, min(.826, .872 - x * .19))]), .022, 1, True)
    eyes(surf, g, .665, .880, .130, .032, 1, 4, .012, back=.20)
    for m in (1, -1): slab(g, [[(m * x, y - d, .560), (m * x, y, .562), (m * x, y - .006, .622), (m * x, y - d, .624)] for x, y, d in ((.555, 1.985, .16), (.700, 1.955, .16), (.800, 1.870, .10))], 'chrome'); slab(g, [[(m * x, y - .02, .574), (m * x, y + .008, .574), (m * x, y + .004, .612), (m * x, y - .02, .612)] for x, y in ((.572, 1.984), (.700, 1.956), (.780, 1.892))], 'white')
    bumper(g, 1, corner(2.150, 1.62, .895, 1, .085, .075), .365, .505); plate(g, 2.166, 1, .375); horns(g, 1, 2.120, .360, .350, .575, 'chrome', .028, .056)
    lid(surf, g, [(.500, 1.93), (.535, 1.50), (.630, .78)]); screens(s, surf, g, n)
    top = lambda y: surf.hit((0, y, 3), DOWN)[0].z                                        # the bright keel of the bonnet and the spear at its end
    line(surf, g, [(0, 1.84, 3), (0, 1.3, 3), (0, .86, 3)], DOWN, .016, 'chrome', .008, both=False)
    slab(g, [[(-w, y, top(y) - .004), (w, y, top(y) - .004), (w * .4, y, top(y) + h), (-w * .4, y, top(y) + h)] for y, w, h in ((1.70, .008, .010), (1.80, .012, .034), (1.90, .005, .030))], 'chrome')

def flank(s, surf, g, n, c):
    A, B = doors(s, surf, g, n, c, [(-.80, .372), (-.905, .43), (-.96, .58), (-1.115, .70), (-1.135, .80), (-1.140, 1.08)]); belt = s.c['ZS']
    kit.window_edge(s, g, stops(n), .018, .007, 'chrome'); pillar(surf, g, (B, belt(B)), (B - .010, 1.475), .080); pillar(surf, g, (-.845, belt(-.845) + .01), (-.850, 1.420), .018, 'chrome', .008); pillar(surf, g, (.235, belt(.235) + .01), (.215, 1.440), .018, 'chrome', .008)
    strip(surf, g, [(-2.20, .880), (-1.60, .905), (-.62, .930), (-.44, .912)], .020); strip(surf, g, [(-.44, .920), (-.55, .800), (-.86, .388)], .070, 'chrome', .009); strip(surf, g, [(-.500, .840), (-.80, .450)], .022, 'white', .013); strip(surf, g, [(.90, .372), (-.86, .372)], .030)
    catch(surf, g, (B + .110, -.980), 1.010, half=.080, high=.011, lift=.026)
    mirror(g, .800, .52, 1.115, w=.115, h=.095); kit.lips(surf, g, n.AXLE, n.TYRE_R, n.ARCH_R, 10, 'paint', .400, .040); under(g, .60, 1.55, -1.95, .235, .30); flaps(g, .765, (.940, -1.775), .19, .38)

def rear(s, surf, g, n, c):
    y = n.TAIL
    for m in (1, -1):                                        # the lamps on the ends of the wings
        slab(g, [[(m * (.705 + a * e), v, .815 + b * f) for a, b in ((-1, -.6), (0, -1), (1, -.6), (1, .6), (0, 1), (-1, .6))] for v, e, f in ((-2.26, .066, .095), (-2.415, .066, .095))], 'chrome')
        slab(g, [[(m * (.705 + a * e), v, .815 + b * f) for a, b in ((-1, -.6), (0, -1), (1, -.6), (1, .6), (0, 1), (-1, .6))] for v, e, f in ((-2.40, .056, .084), (-2.445, .050, .076), (-2.475, .024, .040))], 'tail')
    across(surf, g, -1, [(.560, .900), (.555, .700), (.480, .600), (0, .590)]); lid(surf, g, [(.540, -1.62), (.580, -1.90), (.565, -2.25)]); plate(g, y - .078, -1, .640)
    across(surf, g, -1, [(-.28, .765), (.28, .765)], .026, 'chrome', .020); bumper(g, -1, corner(-2.585, -2.05, .885, -1, .085, .070), .415, .555); horns(g, -1, -2.555, .360, .390, .635, 'chrome', .028, .040); exhaust(g, .45, y + .10, .300)

def far(f, lod, n):
    k = 6 if lod == 1 else 4; f.round(1, .665, .880, .130, 'chrome', k, gap=.04); f.round(1, .665, .880, .102, 'head', k, gap=.05); y = f.put(1, [(-.50, .620), (.50, .620), (.50, .775), (.20, .845), (-.20, .845), (-.50, .775)], 'chrome', False, gap=.02)
    f.quad(-1, .650, .765, .735, .895, 'tail', gap=.06); f.bar(1, 2.140, 1.62, .885, .365, .505, ends=lod == 1); f.bar(-1, -2.575, -2.05, .875, .415, .555, ends=lod == 1)
    if lod == 1:
        for i in range(3): f.quad(1, .05 + i * .15, .12 + i * .15, .650, .800 - i * .02, 'black', y=y + .006)
        f.quad(1, .56, .78, .565, .620, 'white', y=1.97); f.quad(-1, -.255, .255, .640, .740, 'white', gap=.03); f.quad(1, -.255, .255, .375, .473, 'white', y=2.155)

F = kit.Numbers(nose=2.045, tail=-2.420, screen=(.700, .335), back=(-1.235, -1.560), window=(.505, -1.070), lean=.55, dip=.45, tumble=.34, bow=.9, keys=(1.80, -.10, -.55, -2.0), extra=(4, 6, 8, 9), tips=(0, .03, .08, .17, .30),
    top=[(2.035, .950), (1.98, .992), (1.88, 1.036), (1.72, 1.078), (1.50, 1.118), (1.15, 1.162), (.75, 1.196), (.355, 1.515), (.26, 1.550), (.05, 1.594), (-.40, 1.620), (-.80, 1.602), (-1.08, 1.552), (-1.235, 1.480), (-1.56, 1.150), (-1.70, 1.125), (-2.00, 1.050), (-2.20, .985), (-2.30, .940), (-2.38, .870)],
    belt=[(2.035, .905), (1.74, .965), (1.20, 1.005), (.700, 1.045), (.505, 1.082), (-.24, 1.092), (-1.070, 1.092), (-1.56, 1.020), (-2.00, .945), (-2.40, .855)],
    glass=[(2.035, .965), (1.90, 1.010), (1.74, 1.032), (1.20, 1.070), (.700, 1.100), (.505, 1.100), (.480, 1.130), (.255, 1.410), (.190, 1.456), (-.20, 1.476), (-.70, 1.456), (-.93, 1.410), (-1.030, 1.300), (-1.055, 1.180), (-1.070, 1.106), (-1.56, 1.060), (-2.00, .995), (-2.25, .940), (-2.40, .900)],
    half=[(2.045, .850), (1.80, .862), (1.30, .872), (.60, .876), (0, .876), (-1.0, .878), (-1.6, .872), (-2.1, .852), (-2.420, .820)], shoulder=[(2.045, .030), (1.30, .060), (.700, .085), (0, .100), (-1.070, .100), (-1.60, .080), (-2.420, .030)],
    edge=[(2.045, .700), (1.30, .705), (.700, .735), (-1.070, .700), (-1.60, .705), (-2.420, .690)],
    flat=[(2.045, .520), (1.60, .530), (1.15, .580), (.700, .655), (.335, .560), (0, .555), (-.80, .540), (-1.235, .505), (-1.560, .600), (-1.80, .600), (-2.420, .560)], drop=[(2.045, .020), (1.72, .042), (1.15, .056), (.700, .048), (.335, .042), (-.40, .056), (-1.235, .044), (-1.56, .040), (-2.0, .040), (-2.420, .020)],
    nose_at=[(.36, .20), (.50, .165), (.62, .095), (.72, .040), (.82, .008), (.90, 0), (1.0, .030)], tail_at=[(.40, .19), (.50, .050), (.60, 0), (.70, .010), (.80, .060), (.88, .110), (.95, .170), (1.05, .25)],
    more=dict(ZB=[(2.0, .36), (1.6, .29), (1.0, .28), (-1.7, .30), (-2.42, .40)], FLANK=((.055, 0), (.014, .22), (0, .45), (.012, .72), (.045, .93)), ARCH={'front': .062, 'rear': .035}, BULGE={'nose': .055, 'tail': .060},
        PLAN_NOSE=pchip([(0, .925), (.05, .960), (.15, .988), (.40, 1)]), PLAN_TAIL=pchip([(0, .860), (.06, .915), (.17, .965), (.45, 1)])),
    front=front, rear=rear, flank=flank, far=far, wheel=lambda R: disc(R, .56, face='rim', cap=(.36, 'rim', .028), holes=None, white=.80), show=0xe6dcc0)

if __name__ == '__main__': run('Hirv', F)
