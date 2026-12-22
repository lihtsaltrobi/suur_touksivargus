# B1616: the ride-hailing taxi: a compact five-door hatch ('Hatch') and its estate ('Touring'), made in Blender from code.
# The proportions are those of a 2013-2018 car of that class; no brand, badge or lettering anywhere.
#
#   "C:/Program Files/Blender Foundation/Blender 4.3/blender.exe" -b --factory-startup --python tools/blender/hatch.py -- \
#       --out public/models/hatch.glb [--renders .debug/blender] [--old .debug/blender] [--lod 1] [--blend x.blend]
#
# Both bodies go into one file, their parts named Hatch_paint, Touring_lod1_glass …, with one wheel for the two.
# Always in the background (-b): no window. The tools (geometry, projection, export, renders) are carkit.py's (B1818).
#
# How the body is made: a loft like the sports car's, from the section tables below, and two faces of its own, the nose
# and the tail, as grids welded to the first and the last section. Then the whole is sheared: a section leans back with
# the profile of the nose (NOSE_AT) and of the tail (tail_at: bumper, tailgate, rear window), more so the nearer it is to
# that end. So the tailgate, the rear pillars and the trailing edge of the side glass lean together, as on a real hatch.
# Both bodies have the same tables ahead of the rear doors and differ behind them.
#
# Frame: Blender x to the right, +y forwards, z up, metres, origin on the ground between the axles.
import bpy, math, sys, os
from mathutils import Vector
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit
from carkit import Geo, pchip, straight, to_object, from_object, remove, Body, band, line, around, flat, mirrored, shrink, slab, VIEWS

# ----------------------------------------------------------------------------------------------------------- numbers
NOSE, TRACK, AXLE, TYRE_R = 2.14, .765, 1.30, .318        # wheelbase 2.60, 205/55 R16 tyres
TAILS = {'Hatch': -2.03, 'Touring': -2.295}                # with the BULGE of both ends 4.33 m and 4.60 m long
ARCH_R = {'front': .352, 'rear': .352}
COWL, WS_TOP, DLO_FRONT = .88, .10, .88                    # foot and top of the windscreen, front tip of the side glass
DLO_REARS = {'Hatch': -1.39, 'Touring': -2.05}
DOOR = (.70, -.40)                                         # front door (acts.js doors.Hatch)

# (u, value), the front first; x are half widths. FRONT is shared, REAR per body.
FRONT = {
    'ZB': [(2.14, .20), (1.9, .17), (1.3, .165), (0, .165)],
    'W': [(2.14, .860), (1.7, .876), (1.3, .880), (.9, .874), (.5, .868), (-.4, .868)],
    # belt line, ahead of the doors the outer shoulder of the wing
    'WS': [(2.14, .80), (1.75, .822), (1.3, .828), (.88, .818), (0, .808), (-.5, .805)],
    'ZS': [(2.14, .715), (2.01, .755), (1.75, .820), (1.3, .885), (1.05, .912), (.88, .928), (.4, .938), (0, .947), (-.5, .957)],
    # top of the side glass (up the A-pillar and along the roof), ahead of it the crest of the wing
    'XE': [(2.14, .745), (1.75, .768), (1.3, .770), (1.05, .780), (.88, .804), (.1, .660), (-.3, .640), (-.6, .636)],
    'ZE': [(2.14, .760), (2.01, .805), (1.75, .872), (1.3, .926), (1.05, .940), (.88, .944), (.1, 1.330), (-.1, 1.362), (-.3, 1.374), (-.6, 1.376)],
    # side of the windscreen and of the roof, ahead of them the side of the bonnet
    'XC': [(2.14, .57), (1.75, .61), (1.3, .635), (1.05, .675), (.88, .720), (.1, .606), (-.3, .588), (-.6, .584)],
    'ZC': [(2.14, .798), (2.01, .846), (1.75, .908), (1.3, .955), (1.05, .970), (.88, .972), (.1, 1.402), (-.1, 1.428), (-.3, 1.437), (-.6, 1.437)],
    'ZT': [(2.14, .818), (2.01, .868), (1.75, .930), (1.3, .980), (1.05, .994), (.88, .998), (.1, 1.436), (-.1, 1.464), (-.35, 1.476), (-.6, 1.476)],
}
REAR = {
    'Hatch': {
        'ZB': [(-1.3, .18), (-2.03, .27)],
        'W': [(-.9, .874), (-1.3, .882), (-1.7, .876), (-2.03, .862)],
        'WS': [(-1.0, .802), (-1.4, .796), (-2.03, .775)],
        'ZS': [(-1.0, .970), (-1.25, .988), (-1.4, 1.012), (-1.6, 1.018), (-2.03, 1.005)],
        'XE': [(-1.0, .630), (-1.4, .624), (-2.03, .610)],
        'ZE': [(-1.0, 1.362), (-1.4, 1.335), (-2.03, 1.318)],
        'XC': [(-1.0, .578), (-1.4, .572), (-2.03, .556)],
        'ZC': [(-1.0, 1.426), (-1.4, 1.398), (-2.03, 1.362)],
        'ZT': [(-1.0, 1.466), (-1.4, 1.440), (-2.03, 1.396)],
    },
    'Touring': {
        'ZB': [(-1.3, .18), (-2.295, .27)],
        'W': [(-.9, .874), (-1.3, .882), (-1.7, .876), (-2.295, .862)],
        'WS': [(-1.0, .803), (-1.6, .800), (-2.295, .780)],
        'ZS': [(-1.0, .967), (-1.6, .985), (-2.05, 1.004), (-2.295, 1.008)],
        'XE': [(-1.0, .632), (-1.6, .628), (-2.295, .612)],
        'ZE': [(-1.0, 1.374), (-1.6, 1.364), (-2.295, 1.340)],
        'XC': [(-1.0, .580), (-1.6, .576), (-2.295, .560)],
        'ZC': [(-1.0, 1.437), (-1.6, 1.428), (-2.295, 1.394)],
        'ZT': [(-1.0, 1.475), (-1.6, 1.466), (-2.295, 1.428)],
    },
}
# In plan: how much narrower the sections get, by the distance from the end. The face between the corners bulges.
PLAN_NOSE = pchip([(0, .70), (.02, .765), (.06, .835), (.13, .892), (.25, .942), (.45, .982), (.7, 1)])
PLAN_TAIL = pchip([(0, .855), (.02, .905), (.06, .945), (.14, .975), (.3, .995), (.5, 1)])
BULGE = {'nose': .105, 'tail': .055}
# In profile: how far behind the foremost point the nose is at a height, how far ahead of the rearmost the tail is.
NOSE_AT = pchip([(.18, .065), (.28, .020), (.40, .0), (.54, .003), (.63, .017), (.72, .046), (.78, .078), (.825, .115)])
TAIL_AT = {
    'Hatch': pchip([(.22, .09), (.32, .025), (.42, 0), (.56, 0), (.615, .012), (.66, .05), (.80, .068), (.92, .098), (1.0, .135),
                    (1.10, .205), (1.32, .385), (1.40, .445)]),
    'Touring': pchip([(.22, .09), (.32, .025), (.42, 0), (.56, 0), (.615, .012), (.66, .05), (.80, .062), (.92, .080), (1.0, .102),
                      (1.10, .148), (1.34, .275), (1.43, .32)]),
}
LEAN_FROM = {'nose': 1.5, 'tail': 1.2}                     # u ahead of which, and metres before the tail from which it leans

# The shared tools with the numbers above; patrol.py and van.py put theirs in their place (borrow()).
def numbers(body=None):
    v = {k: globals()[k] for k in ('NOSE', 'TRACK', 'AXLE', 'TYRE_R', 'ARCH_R', 'COWL', 'WS_TOP', 'DLO_FRONT', 'PLAN_NOSE', 'PLAN_TAIL', 'BULGE', 'NOSE_AT', 'LEAN_FROM')}
    if body: v.update(TAIL=TAILS[body], DLO_REAR=DLO_REARS[body], TAIL_AT=TAIL_AT[body], T={k: front + REAR[body][k] for k, front in FRONT.items()})
    return kit.Numbers(**v)
class Shape(kit.Shape):
    def __init__(self, body): super().__init__(numbers(body)); self.body = body
def loft(s, step, **k): return kit.loft(numbers(), s, step, **k)
def cut(g, seg): return kit.cut(g, numbers(), seg)
def lips(surf, g, seg=14): kit.lips(surf, g, AXLE, TYRE_R, ARCH_R, seg)
def wheel(): return kit.wheel(TYRE_R)

LAMP = (.30, 1.36, 1, 40); REARLAMP = {'Hatch': (.35, -1.36, -1, 48), 'Touring': (.35, -1.62, -1, 48)}
HEADLAMP = [(5, .688, .722), (12, .672, .742), (22, .660, .772), (32, .668, .798), (44, .698, .828), (55, .744, .850), (66, .800, .862)]
TAILLAMP = {'Hatch': [(20, .850, .950), (32, .832, .966), (45, .822, .978), (57, .832, .980), (69, .866, .974), (80, .915, .960)],
            'Touring': [(20, .855, .955), (32, .838, .972), (45, .826, 1.000), (57, .834, 1.02), (69, .866, 1.01), (80, .915, .975)]}

def details(s, surf, lod=0):
    g, SIDE, DOWN, hatch = Geo(), (-1, 0, 0), (0, 0, -1), s.body == 'Hatch'
    pickof = (lambda c: c) if not lod else (lambda c: [c[0], c[len(c) // 2], c[-1]] if lod == 1 else [c[0], c[-2]])
    # a head lamp: a dark edge, a grey housing, in it the lens and a strip along the foot out to the wing
    if lod: band(surf, g, 'head', around(surf, LAMP, pickof(shrink(HEADLAMP, .010))), .012, 1, True)
    else:
        band(surf, g, 'black', around(surf, LAMP, HEADLAMP), .003, 1, True)
        band(surf, g, 'hub', around(surf, LAMP, shrink(HEADLAMP, .008)), .006, 1, True)
        band(surf, g, 'head', around(surf, LAMP, [(11, .698, .728), (16, .690, .744), (24, .686, .760), (32, .694, .776), (39, .708, .790), (42, .725, .792)]), .009, 1, True)
        band(surf, g, 'head', around(surf, LAMP, [(43, .708, .722), (54, .754, .767), (63, .797, .808)]), .009, 1, True)
    band(surf, g, 'tail', around(surf, REARLAMP[s.body], pickof(TAILLAMP[s.body])), .006 if not lod else .012, 2 if not lod else 1, True)
    if not lod: band(surf, g, 'white', around(surf, REARLAMP[s.body], [(27, .882, .902), (45, .868, .892), (52, .872, .892)]), .009, 1, True)
    # the slim grille between the lamps and the wide one in the bumper
    slim = [(0, .672, .738), (.18, .672, .737), (.30, .676, .732), (.40, .688, .724)]
    wide = [(0, .262, .548), (.22, .262, .546), (.40, .264, .534), (.50, .270, .470), (.60, .284, .340)]
    if lod:
        if lod == 1: band(surf, g, 'black', flat(1, [(-.5, .27, .47), (.5, .27, .47)]), .010)
        kit.floor(g, .80, NOSE - .2, TAILS[s.body] + .2); return g
    band(surf, g, 'black', flat(1, mirrored(slim)), .004)
    band(surf, g, 'chrome', flat(1, mirrored([(0, .656, .670), (.18, .656, .670), (.30, .661, .674), (.40, .676, .686)])), .007)
    band(surf, g, 'black', flat(1, mirrored(wide)), .006)
    for z in (.300, .345): band(surf, g, 'hub', flat(1, [(-.45, z, z + .010), (.45, z, z + .010)]), .010)
    band(surf, g, 'white', flat(1, mirrored([(0, .412, .520), (.255, .412, .520)])), .012)
    # fog lamps in the corners of the bumper
    band(surf, g, 'black', around(surf, LAMP, [(35, .350, .385), (40, .325, .465), (50, .325, .485), (57, .350, .470)]), .004, 1, True)
    band(surf, g, 'head', around(surf, LAMP, [(42.5, .372, .425), (49, .372, .425)]), .009, 1, True)
    # wing edge, bonnet lines, the dark cowl under the windscreen
    line(surf, g, [(.40, 1.96, 3), (.56, 1.80, 3), (.665, 1.52, 3), (.70, 1.2, 3), (.735, .93, 3)], DOWN)
    f = lambda x, u: s.place(x, u, 1, True)
    band(surf, g, 'black', [((x, f(x, COWL + .075)[1], 0), (x, f(x, COWL)[1], 0), DOWN) for x in (-.68, -.5, -.25, 0, .25, .5, .68)], .004)
    # doors
    B = DOOR[1]
    line(surf, g, [(3, DOOR[0], .915), (3, DOOR[0], .55), (3, DOOR[0] - .02, .36), (3, .60, .275), (3, 0, .272), (3, B + .05, .272), (3, B, .33), (3, B, .62), (3, B, .945)], SIDE)
    line(surf, g, [(3, B - .01, .275), (3, -.78, .275), (3, -.89, .37), (3, -.945, .53), (3, -1.03, .67), (3, -1.14, .745), (3, -1.215, .84), (3, -1.22, .965)], SIDE)
    line(surf, g, [(3, .93, .245), (3, 0, .240), (3, -.93, .245)], SIDE, .022)
    for y in (B + .13, -1.08): band(surf, g, 'black', [((3, y + e, .838 - h), (3, y + e, .838 + h), SIDE) for e, h in ((-.095, .006), (-.08, .017), (.08, .017), (.095, .006))], .008, 1, True)
    line(surf, g, [(3, DOOR[0] - .02, .935), (3, DOOR[0] - .02, 1.035)], SIDE, .03, lift=.004)
    # the pillars on the glass: B, the end of the rear door's window
    line(surf, g, [(3, B - .03, .945), (3, B - .03, 1.16), (3, B - .03, 1.375)], SIDE, .10, lift=.004)
    line(surf, g, [(3, -1.13, .97), (3, -1.10, 1.16), (3, -1.06, 1.37)], SIDE, .035 if hatch else .07, lift=.004)
    # the black strip at the foot of the side glass
    us = [DLO_FRONT - .06, .4, 0, -.5, -1.0, s.dlo_rear + .02]
    band(surf, g, 'black', [((3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) - .014), (3, s.place(0, u, s.c['ZS'](u))[1], s.c['ZS'](u) + .012), SIDE) for u in us], .004, 1, True)
    if hatch: line(surf, g, [(3, -1.61, .69), (3, -1.62, .68), (3, -1.74, .68), (3, -1.75, .69), (3, -1.75, .79), (3, -1.74, .80), (3, -1.62, .80), (3, -1.61, .79), (3, -1.61, .70)], SIDE, .008, both=False)
    lips(surf, g); rear(s, surf, g, hatch); top(s, surf, g, hatch); kit.mirrors(g)
    return g

def rear(s, surf, g, hatch):
    BACK = (0, 1, 0)
    band(surf, g, 'black', flat(-1, mirrored([(0, .27, .375), (.35, .27, .375), (.55, .275, .37), (.64, .29, .345)])), .004)
    # the plate in its recess on the tailgate, a bright strip over it
    band(surf, g, 'black', flat(-1, mirrored([(0, .690, .845), (.29, .690, .845), (.33, .705, .83)])), .004)
    band(surf, g, 'white', flat(-1, mirrored([(0, .705, .812), (.255, .705, .812)])), .009)
    band(surf, g, 'chrome', flat(-1, mirrored([(0, .845, .868), (.35, .845, .868)])), .007)
    band(surf, g, 'tail', flat(-1, [(.50, .405, .430), (.60, .405, .430), (.68, .408, .427)]), .006, 1, True)
    # the tailgate's edge
    x = .605
    line(surf, g, [(x - .02, -3.7, .985), (x, -3.7, .90), (x - .005, -3.7, .72), (x - .03, -3.7, .655), (.45, -3.7, .640), (0, -3.7, .640)], BACK)
    # the wiper
    line(surf, g, [(.0, -3.7, 1.055), (.16, -3.7, 1.075), (.34, -3.7, 1.12)], BACK, .018, lift=.012, both=False)

def top(s, surf, g, hatch):
    kit.spoiler(s, g, *((.135, .035) if hatch else (.085, .022))); kit.aerial(surf, g, s.tail + (.62 if hatch else .55))
    if hatch: return
    # the estate's roof rails
    for m in (1, -1):
        rows = []
        for y, h in ((.02, .0), (-.06, .035), (-.5, .045), (-1.0, .046), (-1.5, .044), (-1.86, .035), (-1.95, .0)):
            x = m * .555; z = surf.hit((x, y, 3), (0, 0, -1))[0].z + h
            rows.append([(x - .017, y, z - .006), (x + .017, y, z - .006), (x + .013, y, z + .018), (x - .013, y, z + .018)])
        slab(g, rows, 'chrome')

# ------------------------------------------------------------------------------------------------------------- build
def build(body):
    s = Shape(body)
    full = cut(loft(s, .125), 26); full.extend(details(s, Body(full)))
    l1 = cut(loft(s, .75, pick=[0, 2, 4, 7, 8, 9, 11], tips=(0, .06, .25), keys=[COWL, WS_TOP, s.dlo_rear]), 8)
    l1.faces = [f for f in l1.faces if f[1] != 'black']; l1.extend(details(s, Body(l1), 1))
    l2 = loft(s, 1.6, pick=[0, 4, 7, 8, 11], tips=(0, .13), keys=[COWL, WS_TOP])
    o = to_object(l2, 'l2', closed=True); l2 = from_object(o); remove(o)
    l2.faces = [f for f in l2.faces if f[1] != 'black']; l2.extend(details(s, Body(l2), 2))
    return {'': full, 'lod1_': l1, 'lod2_': l2}

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    groups = {'wheel_': wheel()}
    for body in TAILS: groups.update({body + '_' + k: g for k, g in build(body).items()})
    kit.run(o, 'B1616', groups, list(TAILS), numbers())

if __name__ == '__main__': main()
