# B1828: the furniture and fittings of the rooms one walks into, made in Blender from code: one collection for homes, cafés,
# bars, shops, offices, pharmacies and stations. No maker's name, badge or lettering anywhere.
#
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/furniture.py -- \
#       --out public/models/furniture.glb [--sheet .debug/kit.png] [--only sofa,bed]
#
# In the file a mesh is a piece, with its colour areas in extras.areas; public/furniture-rules.js has the size and the
# colours of each, a room may give its own (public/furniture-model.js place()). furniture_kit.py has the tools.
#
# Frame: x right, y up, z towards who looks at its front, metres, the origin on the floor in the middle: a chair's, sofa's and
# bed's back or head is at -z, a counter's customers and a cupboard's doors are at +z. Goods stand on their own origin.
# Keep the outer sizes: what one bumps into, the seats and the places where E works are in the rooms, not here.
import bpy, math, sys, os, json, re
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import furniture_kit as kit
import carkit
S = (-1, 1)

# ---------------------------------------------------------------------------------------------------------------- home
def seating(w, seats):
    """A sofa or an armchair: a frame on short legs, round arms, a cushion to sit on and one to lean on for each."""
    g = kit.Piece(); arm = .19; inner = (w - 2 * arm) / seats
    for x in S:
        for z in S: g.turned('leg', [(0, .022), (.11, .032)], 6, x * (w / 2 - .11), z * .33)
        g.cushion('frame', x * (w / 2 - arm / 2), .345, .015, arm, .49, .85, .065)
        g.plain('seam', x * (w / 2 - arm / 2), .345, .4405, .115, .37, .002, 'lrtbk')
    g.box('frame', 0, .235, 0, w - .06, .26, .82, .02); g.cushion('frame', 0, .52, -.345, w - .08, .71, .19, .07)
    for i in range(seats):
        x = (i - (seats - 1) / 2) * inner
        g.cushion('soft', x, .425, .085, inner - .012, .165, .70, .045, .018, 'b')
        with g.at(x, .675, -.195, rx=-.16): g.cushion('soft', 0, 0, 0, inner - .022, .40, .17, .06, .02)
    return g
def sofa():
    g = seating(1.9, 2)
    with g.at(-.56, .64, .0, rx=-.32, rz=.2): g.cushion('pillow', 0, 0, 0, .37, .36, .13, .06, .02)
    return g
def armchair(): return seating(.92, 1)
def bed():
    """1.42 x 1.94: a panelled head, a box on legs, the mattress, two pillows and a folded duvet that hangs over the sides."""
    g = kit.Piece()
    for x in S:
        g.box('wood', x * .665, .5, -.93, .07, 1.0, .07, .012)
        g.box('wood', x * .665, .15, .93, .07, .30, .06, .012)
        g.box('wood', x * .685, .215, 0, .04, .17, 1.82, .008)
    g.box('wood', 0, .96, -.93, 1.30, .08, .06, .014); g.box('wood', 0, .215, .935, 1.30, .17, .04, .008); g.box('panel', 0, .66, -.935, 1.28, .54, .03, 0)
    for i in range(-2, 3): g.box('wood', i * .235, .66, -.915, .045, .54, .02, .004)
    g.cushion('sheet', 0, .365, 0, 1.34, .20, 1.80, .05)
    for x in S:
        with g.at(x * .325, .515, -.66, rx=.10): g.cushion('pillow', 0, 0, 0, .56, .13, .36, .055, .02)
    g.cushion('duvet', 0, .455, .30, 1.40, .16, 1.26, .055, .015); g.cushion('fold', 0, .49, -.30, 1.41, .115, .22, .05)
    for z in (.62, .72): g.sheet('stripe', 0, .5505, z, 1.29, .035, 't')
    return g
def table():
    """1.42 x .9, .75 high: a thick top, an apron, tapering legs."""
    g = kit.Piece(); g.box('top', 0, .73, 0, 1.42, .04, .90, .010)
    for s in S: g.box('wood', 0, .665, s * .37, 1.22, .085, .024, .004); g.box('wood', s * .63, .665, 0, .024, .085, .72, .004)
    for x in S:
        for z in S:
            with g.at(x * .635, 0, z * .375): legged(g, 'wood', .71, .035, .022)
    return g
def legged(g, area, h, top, foot):
    """A square leg tapering to its foot."""
    for a, b, n in (((-1, 1), (1, 1), (0, 0, 1)), ((1, -1), (-1, -1), (0, 0, -1)), ((1, 1), (1, -1), (1, 0, 0)), ((-1, -1), (-1, 1), (-1, 0, 0))):
        g.flat(area, [(a[0] * foot, 0, a[1] * foot), (b[0] * foot, 0, b[1] * foot), (b[0] * top, h, b[1] * top), (a[0] * top, h, a[1] * top)], n)
def dining():
    """An oak table for six, 2.4 x .94: boards, breadboard ends, turned legs."""
    g = kit.Piece()
    for i in range(4): g.box('top', 0, .7275, (i - 1.5) * .235, 2.12, .065, .231, .007)
    for s in S:
        g.box('wood', s * 1.13, .7275, 0, .14, .066, .94, .010); g.box('wood', 0, .64, s * .36, 1.96, .11, .035, .006); g.box('wood', s * 1.03, .64, 0, .035, .11, .66, .006)
        for t in S:
            with g.at(s * 1.03, 0, t * .365):
                g.box('wood', 0, .635, 0, .11, .12, .11, .008); g.turned('wood', [(0, .034), (.05, .046), (.08, .036), (.42, .052), (.52, .040), (.545, .055), (.575, .055)], 8)
    return g
def cafe():
    """A round marble top on one iron foot."""
    g = kit.Piece(); g.turned('top', [(.705, .37), (.72, .40), (.738, .40), (.75, .39)], 16, top='top', bottom='edge')
    g.turned('iron', [(.03, .05), (.10, .028), (.62, .028), (.70, .12)], 8)
    for a in range(4):
        with g.at(ry=a * math.pi / 2 + .785): g.box('iron', 0, .03, .15, .05, .035, .29, .012); g.turned('iron', [(0, .03), (.02, .03)], 6, 0, .28, top='iron')
    return g
def glass():
    """The frame of the glass coffee table 1.46 x .48; its pane is the room's, as it is see-through."""
    g = kit.Piece()
    for x in S:
        for z in S: g.turned('chrome', [(0, .016), (.40, .016)], 8, x * .69, z * .2, top='chrome')
        g.box('chrome', x * .69, .388, 0, .022, .022, .38, .004); g.box('chrome', x * .69, .115, 0, .022, .022, .38, .004); g.box('chrome', 0, .388, x * .2, 1.36, .022, .022, .004); g.box('chrome', 0, .115, x * .2, 1.36, .022, .022, .004)
    g.box('shelf', 0, .115, 0, 1.36, .016, .38, .004)
    for k, (x, a) in enumerate(((-.32, .1), (-.31, -.12))):
        with g.at(x, .128 + k * .018, .0, ry=a): g.box(('mag', 'mag2')[k], 0, 0, 0, .21, .015, .28, .003)
    return g
def low():
    """A black lacquer table with a red edge and two floor cushions."""
    g = kit.Piece(); g.box('lacquer', 0, .315, 0, .92, .045, .92, .014); g.box('edge', 0, .283, 0, .90, .02, .90, .004)
    for x in S:
        for z in S: g.box('lacquer', x * .37, .137, z * .37, .085, .274, .085, .016)
        g.cushion('cushion', 0, .055, x * .40, .44, .10, .17, .04)
    return g
def trestle():
    """A workbench: a ply board on two A-frames, a vice, a hammer and a screwdriver."""
    g = kit.Piece(); g.box('top', 0, .872, 0, 1.96, .045, .92, .008); g.box('ply', 0, .846, 0, 1.94, .008, .90, 0, 'tb')
    for x in (-.72, .72):
        g.box('wood', x, .815, 0, .09, .055, .84, .008)
        for s in S: g.rod('wood', (x, 0, s * .40), (x, .80, s * .09), .034, 4, True)
        g.box('wood', x, .30, 0, .035, .05, .58, .006)
    g.box('vice', .80, .945, .36, .17, .10, .06, .010); g.box('vice', .80, .945, .47, .17, .10, .04, .010); g.rod('steel', (.80, .935, .36), (.80, .935, .56), .014, 6, True); g.rod('steel', (.71, .935, .55), (.89, .935, .55), .008, 5, True)
    with g.at(-.38, .912, -.12, ry=.35): g.rod('red', (-.16, 0, 0), (.13, 0, 0), .017, 6, True); g.box('steel', .15, .006, 0, .036, .036, .12, .008)
    with g.at(-.05, .907, .2, ry=-.5): g.rod('red', (0, 0, 0), (.10, 0, 0), .014, 6, True); g.rod('steel', (.10, 0, 0), (.22, 0, 0), .005, 5)
    return g
def side():
    """A small round table on three splayed legs."""
    g = kit.Piece(); g.turned('top', [(.51, .20), (.522, .22), (.543, .22), (.55, .212)], 12, top='top', bottom='top')
    for i in range(3): a = i * math.pi * 2 / 3; g.rod('leg', (math.sin(a) * .19, 0, math.cos(a) * .19), (math.sin(a) * .10, .515, math.cos(a) * .10), .012, 6, r2=.019)
    return g
def chair():
    """A wooden chair with a cushion, .9 high: a bent back rail and four slats."""
    g = kit.Piece(); g.box('wood', 0, .435, .005, .42, .035, .41, .010); g.cushion('seat', 0, .475, .01, .39, .05, .37, .022, .006, 'b')
    for x in S:
        g.rod('wood', (x * .175, 0, .175), (x * .165, .425, .165), .016, 6, r2=.021); g.rod('wood', (x * .175, 0, -.20), (x * .17, .43, -.175), .018, 6, r2=.021); g.rod('wood', (x * .17, .43, -.175), (x * .18, .86, -.215), .020, 6, r2=.016)
        g.rod('wood', (x * .172, .22, .17), (x * .172, .22, -.188), .010, 5)
    g.box('rail', 0, .865, -.215, .43, .085, .032, .014); g.box('rail', 0, .56, -.187, .33, .03, .022, .006)
    for i in range(4): g.rod('rail', ((i - 1.5) * .08, .56, -.187), ((i - 1.5) * .083, .83, -.212), .009, 5)
    return g
def counter():
    """A kitchen unit 1 m wide with a sink and a tap: doors, a drawer line, a stone top."""
    g = kit.Piece(); g.box('plinth', 0, .05, -.02, 1, .10, .42, 0, 'b'); g.box('body', 0, .48, -.005, 1, .76, .47, .003)
    for x in S:
        g.box('door', x * .249, .43, .236, .484, .62, .020, .006); g.box('door', x * .249, .80, .236, .484, .10, .020, .006)
        g.rod('steel', (x * .10, .68, .262), (x * .28, .68, .262), .007, 6, True); g.rod('steel', (x * .16, .80, .262), (x * .34, .80, .262), .007, 6, True)
    g.box('top', 0, .885, 0, 1, .05, .5, .010); g.box('steel', -.2, .912, .0, .44, .012, .34, .005); g.box('basin', -.2, .9195, .0, .35, .003, .26, 0, 'b')
    for i in range(4): g.box('steel', .13 + i * .075, .912, .0, .022, .008, .30, .003)
    g.turned('steel', [(.91, .026), (.93, .018), (1.13, .014)], 8, -.2, -.195); g.rod('steel', (-.2, 1.125, -.195), (-.2, 1.165, -.13), .013, 6); g.rod('steel', (-.2, 1.165, -.13), (-.2, 1.12, -.04), .012, 6, True); g.rod('steel', (-.2, .985, -.195), (-.12, 1.01, -.195), .008, 5, True)
    return g
def stove():
    """A cooker .5 wide: four plates, a row of knobs, an oven door with a window."""
    g = kit.Piece(); g.box('dark', 0, .04, -.02, .46, .08, .40, 0, 'b'); g.box('body', 0, .47, -.005, .5, .80, .47, .008); g.box('dark', 0, .8875, 0, .5, .035, .5, .008)
    for x, z, r in ((-.12, -.12, .085), (.12, .11, .085), (.12, -.12, .065), (-.12, .11, .065)): g.turned('ring', [(.905, r), (.913, r), (.914, r - .018, 'plate')], 12, x, z, top='plate')
    g.box('panel', 0, .795, .236, .48, .10, .018, .005)
    for i in range(5):
        with g.at((i - 2) * .085, .795, .244, rx=math.pi / 2): g.turned('dark', [(0, .021), (.026, .017)], 8, top='dark')
    g.box('body', 0, .43, .238, .47, .58, .022, .008); g.box('window', 0, .42, .2505, .34, .30, .004, .001); g.rod('steel', (-.19, .665, .278), (.19, .665, .278), .010, 6, True)
    for x in S: g.box('steel', x * .17, .665, .262, .016, .016, .034, 0)
    return g
def fridge():
    """1.8 m: a freezer under a tall door, round edges, two handles, a note under a magnet."""
    g = kit.Piece(); g.box('gap', 0, .9, -.02, .69, 1.74, .42, 0); g.box('body', 0, .035, -.01, .68, .07, .42, 0, 'b')
    g.box('body', 0, .925, -.035, .72, 1.75, .41, .022); g.box('body', 0, .395, .205, .72, .63, .07, .022); g.box('body', 0, 1.26, .205, .72, 1.08, .07, .022)
    for y, h in ((.56, .22), (1.0, .36)): g.box('steel', .30, y, .262, .022, h, .018, .007); g.box('steel', .30, y, .245, .016, h * .7, .03, 0)
    with g.at(-.14, 1.46, .2415, rz=-.1):
        g.sheet('note', 0, 0, .003, .19, .23)
        for i in range(3): g.sheet('line', -.01, .035 - i * .045, .0045, .13 - i * .02, .010)
        with g.at(0, .095, .003, rx=math.pi / 2): g.turned('magnet', [(0, .026), (.014, .022)], 8, top='magnet')
    return g
def tv():
    """A low cabinet with two doors and a flat screen on a foot."""
    g = kit.Piece(); g.box('wood', 0, .455, 0, 1.42, .05, .44, .008); g.box('wood', 0, .25, -.01, 1.38, .36, .40, .004)
    for x in S:
        g.box('door', x * .345, .25, .195, .672, .335, .018, .006); g.rod('steel', (x * .05, .18, .216), (x * .05, .32, .216), .006, 5, True)
        for z in S: g.turned('leg', [(0, .018), (.075, .026)], 6, x * .62, z * .15)
    g.box('dark', 0, .488, -.03, .46, .016, .20, .006); g.box('dark', 0, .53, -.05, .07, .09, .03, .006); g.box('dark', 0, .90, -.05, 1.24, .71, .045, .012); g.sheet('screen', 0, .905, -.0268, 1.19, .655)
    g.flat('shine', [(.10, 1.2325, -.0262), (.38, 1.2325, -.0262), (.0, .5775, -.0262), (-.28, .5775, -.0262)], (0, 0, 1)); return g
def lamp():
    """A standing lamp 1.58 m: a heavy foot, a thin post, a cloth shade, a pull cord."""
    g = kit.Piece(); g.turned('metal', [(0, .15), (.022, .15), (.035, .13), (.045, .02), (1.30, .012)], 12); g.turned('shade', [(1.26, .20), (1.57, .135)], 14); g.turned('trim', [(1.255, .203), (1.28, .1995)], 14); g.turned('trim', [(1.555, .141), (1.575, .1365)], 14, top='bulb')
    g.turned('bulb', [(1.262, .0), (1.2621, .197)], 14); g.rod('metal', (.10, 1.27, .03), (.10, 1.08, .03), .003, 4); g.turned('trim', [(1.05, .002), (1.065, .014), (1.085, .004)], 6, .10, .03); return g
def leaves(g, area, n, y, r, h, w, seed=0, lean=.5):
    for i in range(n):
        a = i * 2.39996 + seed; k = lean * (.55 + .45 * ((i * 7) % 5) / 4); t = h * (1 - .28 * ((i * 3) % 4) / 3)
        g.leaf(area if i % 2 else area + '2', (math.sin(a) * r * .15, y, math.cos(a) * r * .15), (math.sin(a) * (r * .3 + k * t), y + t * math.sqrt(max(.1, 1 - k * k)), math.cos(a) * (r * .3 + k * t)), w, .10 * t)
def plant():
    """A pot plant of broad leaves, 1.05 m, no wider than .5."""
    g = kit.Piece(); g.turned('pot', [(0, .115), (.27, .16), (.275, .182), (.335, .188), (.337, .160)], 12, bottom='pot'); g.turned('soil', [(.315, .165), (.3151, 0)], 10)
    g.rod('stem', (0, .31, 0), (.012, .60, .01), .013, 5); g.rod('stem', (0, .31, 0), (-.03, .52, -.02), .010, 5); leaves(g, 'leaf', 9, .42, .05, .54, .15, .4, .36); leaves(g, 'leaf', 5, .34, .05, .34, .12, 1.3, .58); return g
def bigplant():
    """A tub plant for halls, 1.6 m."""
    g = kit.Piece(); g.box('pot', 0, .23, 0, .46, .46, .46, .02); g.sheet('soil', 0, .4615, 0, .40, .40, 't'); g.rod('stem', (0, .45, 0), (.02, 1.02, 0), .024, 6, r2=.016); g.rod('stem', (0, .45, 0), (-.07, .85, .05), .018, 6, r2=.012)
    leaves(g, 'leaf', 11, .85, .06, .72, .21, 0, .62); leaves(g, 'leaf', 7, .56, .06, .52, .18, 1.1, .75); return g
def rug():
    """2 x 1.5: a border, a field and a fringe at each end."""
    g = kit.Piece(); g.box('edge', 0, .006, 0, 1.90, .012, 1.5, .004, 'b'); g.sheet('field', 0, .0145, 0, 1.70, 1.30, 't'); g.sheet('edge', 0, .0165, 0, 1.52, 1.12, 't'); g.sheet('inner', 0, .0185, 0, 1.44, 1.04, 't')
    for i in range(-2, 3): g.flat('field', [(i * .27 - .11, .0205, 0), (i * .27, .0205, .19), (i * .27 + .11, .0205, 0), (i * .27, .0205, -.19)], (0, 1, 0))
    for x in S:
        for i in range(19): g.sheet('fringe', x * .975, .006, (i - 9) * .078, .05, .034, 't')
    return g
def shelf():
    """A bookcase 1.84 m with a row of books on three boards, and a box and a vase."""
    g = kit.Piece()
    for x in S: g.box('wood', x * .475, .92, 0, .03, 1.84, .42, .006)
    g.box('back', 0, .92, -.2, .93, 1.80, .012, 0)
    for i in range(5): g.box('wood', 0, (.05, .48, .92, 1.36, 1.825)[i], .0, .92, .03, .41, .005)
    n = 0
    for i in range(3):
        y, x = (.495, .935, 1.375)[i], -.44
        while x < (.44, .12, .40)[i] - .05:
            w, h, lean = (.045, .034, .055, .040, .062)[n % 5], (.30, .27, .33, .25, .29, .31)[n % 6], 0
            g.box(('book', 'book2', 'book3', 'book4')[(n * 7 + i) % 4], x + w / 2, y + h / 2, .02 + (n % 3) * .012, w - .003, h, .22, .004, 'bk'); x += w; n += 1
    g.turned('vase', [(.935, .045), (1.0, .075), (1.08, .06), (1.13, .028), (1.15, .036)], 10, .30, .03); g.box('box', -.18, .18, .02, .44, .23, .30, .01); g.box('box', .27, .15, .02, .32, .17, .28, .01)
    g.sheet('label', -.18, .19, .1712, .12, .05); return g
def desk():
    """A writing desk 1.46 x .48 with three drawers, a laptop, a lamp and a mug."""
    g = kit.Piece(); g.box('top', 0, .745, 0, 1.46, .035, .48, .008); g.box('body', .48, .365, -.005, .44, .725, .44, .004)
    for i in range(3):
        g.box('door', .48, .145 + i * .225, .218, .425, .213, .018, .005); g.rod('steel', (.41, .185 + i * .225, .238), (.55, .185 + i * .225, .238), .006, 5, True)
    for z in S: g.rod('steel', (-.67, 0, z * .20), (-.67, .73, z * .20), .016, 6)
    g.rod('steel', (-.67, .08, -.2), (-.67, .08, .2), .012, 5)
    with g.at(-.22, .7625, .03): computer(g)
    with g.at(.17, .7625, -.06): cup(g)
    g.turned('steel', [(.7625, .06), (.775, .055)], 10, .58, -.13, top='steel'); g.rod('steel', (.58, .775, -.13), (.62, 1.05, -.13), .007, 5); g.rod('steel', (.62, 1.05, -.13), (.45, 1.13, -.06), .007, 5)
    with g.at(.43, 1.10, -.05, rz=-.5): g.turned('lamp', [(-.035, .062), (.045, .026)], 10, top='lamp'); g.turned('bulb', [(-.034, 0), (-.0339, .058)], 10)
    return g
def computer(g):
    g.box('dark', 0, .010, .03, .34, .018, .23, .005); g.sheet('keys', 0, .0195, .0, .29, .10, 't'); g.sheet('screenframe', 0, .0195, .095, .10, .06, 't')
    with g.at(0, .018, -.085, rx=-.28): g.box('dark', 0, .115, 0, .34, .225, .012, .005); g.sheet('screen', 0, .117, .0068, .315, .195)
def cup(g):
    g.turned('mug', [(0, .034), (.01, .040), (.095, .042), (.0951, .036)], 10); g.turned('coffee', [(.084, .037), (.0841, 0)], 10)
    for a, b in (((.04, .078, 0), (.066, .068, 0)), ((.066, .068, 0), (.066, .034, 0)), ((.066, .034, 0), (.038, .024, 0))): g.rod('mug', a, b, .006, 4)
def wardrobe():
    """Two panelled doors with long handles under a cornice, 2 m."""
    g = kit.Piece(); g.box('dark', 0, .035, -.02, 1.40, .07, .42, 0, 'b'); g.box('wood', 0, 1.0, -.01, 1.44, 1.87, .44, .006); g.box('wood', 0, 1.965, 0, 1.49, .05, .49, .014)
    for x in S:
        g.box('door', x * .3575, .995, .218, .708, 1.82, .022, .007); g.box('panel', x * .3575, 1.36, .2335, .52, .94, .012, .010); g.box('panel', x * .3575, .46, .2335, .52, .56, .012, .010)
        g.rod('steel', (x * .055, .88, .254), (x * .055, 1.16, .254), .008, 6, True)
        for y in (.90, 1.14): g.box('steel', x * .055, y, .238, .012, .012, .03, 0)
    return g

# ------------------------------------------------------------------------------------------------------ café, bar, shops
def pubtable():
    """The big table of an eatery, 2 x 1.34, its top at .94: two slab feet with a rail one can put a foot on."""
    g = kit.Piece(); g.box('top', 0, .912, 0, 2.0, .056, 1.34, .014); g.box('wood', 0, .865, 0, 1.70, .04, 1.04, .004)
    for x in S: g.box('wood', x * .72, .46, 0, .08, .78, .62, .012); g.box('wood', x * .72, .04, 0, .11, .08, .98, .018); g.box('wood', x * .72, .825, 0, .10, .05, .98, .012)
    g.box('wood', 0, .24, 0, 1.38, .09, .05, .010); return g
def bench():
    """An upholstered bench 1.2 x .64, .5 high."""
    g = kit.Piece(); g.cushion('seat', 0, .435, 0, 1.2, .13, .64, .045, .010); g.box('wood', 0, .345, 0, 1.12, .06, .56, .008); g.plain('seam', 0, .435, .3205, 1.08, .006, .002, 'lrtbk'); g.plain('seam', 0, .435, -.3205, 1.08, .006, .002, 'lrtbf')
    for x in S:
        for z in S: g.rod('wood', (x * .52, 0, z * .25), (x * .49, .33, z * .22), .021, 6, r2=.029)
        g.box('wood', x * .505, .13, 0, .03, .035, .44, .005)
    return g
def booth():
    """A padded booth 1.3 wide, 1.05 high; one sits at +z, the back at -z. .5 deep."""
    g = kit.Piece(); g.box('base', 0, .06, .0, 1.26, .12, .44, 0, 'b'); g.box('frame', 0, .21, .02, 1.3, .18, .46, .012); g.cushion('seat', 0, .375, .045, 1.28, .15, .41, .045, .01); g.box('frame', 0, .66, -.21, 1.3, .74, .08, .02)
    for i in range(4): g.cushion('seat', (i - 1.5) * .315, .70, -.15, .312, .53, .09, .04, .012, 'k')
    g.box('trim', 0, 1.035, -.205, 1.3, .035, .09, .012); return g
def plankbench():
    """A plank .32 wide and 1.9 long (along z) on iron legs, .47 high."""
    g = kit.Piece()
    for x in S: g.box('top', x * .081, .455, 0, .156, .045, 1.9, .009)
    for z in S: g.box('iron', 0, .22, z * .7, .26, .035, .05, .004); [g.box('iron', x * .115, .215, z * .7, .035, .43, .05, .004) for x in S]
    return g
def planktable():
    """A table of boards .8 x 2 (along z), .79 high, on two iron trestles."""
    g = kit.Piece()
    for i in range(4): g.box('top', (i - 1.5) * .2, .765, 0, .196, .05, 2.0, .009)
    for z in S:
        g.box('iron', 0, .725, z * .75, .66, .035, .06, .004); g.box('iron', 0, .03, z * .75, .56, .05, .06, .010); g.box('iron', 0, .38, z * .75, .09, .68, .06, .006)
    g.box('iron', 0, .22, 0, .05, .06, 1.46, .004); return g
def cafetable():
    """1.4 x 1, .76 high, a light top with a dark edge on two round feet."""
    g = kit.Piece(); g.box('edge', 0, .73, 0, 1.4, .03, 1.0, .010); g.box('top', 0, .7525, 0, 1.385, .018, .985, .006, 'b')
    for x in S: g.turned('iron', [(.0, .25), (.02, .25), (.045, .05), (.06, .036), (.70, .036), (.715, .16)], 10, x * .38)
    return g
def stool():
    """A square padded stool .45, .46 high."""
    g = kit.Piece(); g.cushion('seat', 0, .415, 0, .44, .09, .44, .034, .008); g.box('wood', 0, .355, 0, .38, .04, .38, .006)
    for x in S:
        for z in S: g.rod('wood', (x * .20, 0, z * .20), (x * .165, .345, z * .165), .015, 6, r2=.022)
        g.rod('wood', (x * .185, .15, -.185), (x * .185, .15, .185), .010, 5)
    return g
def barstool():
    """.8 high: a round seat with a metal band, one post, a foot ring."""
    g = kit.Piece(); g.turned('metal', [(0, .225), (.02, .225), (.05, .06), (.06, .036), (.69, .036)], 12); g.turned('trim', [(.69, .20), (.70, .218), (.73, .218)], 14, bottom='metal'); g.turned('seat', [(.73, .222), (.775, .232), (.815, .205), (.832, .12), (.836, 0)], 14)
    ring = [(math.sin(i * math.pi / 5) * .16, .27, math.cos(i * math.pi / 5) * .16) for i in range(11)]
    for a, b in zip(ring, ring[1:]): g.rod('metal', a, b, .010, 5)
    for i in range(2): g.rod('metal', (-.15 if i else 0, .27, 0 if i else -.15), (.15 if i else 0, .27, 0 if i else .15), .008, 4)
    return g
def shellchair():
    """A moulded seat on one post, .95 high; its back at -z."""
    g = kit.Piece(); shell(g, 0); g.turned('metal', [(0, .20), (.018, .20), (.04, .04), (.05, .03), (.42, .03)], 10); return g
def shell(g, x):
    """The moulded seat: a bent sheet with thickness, .52 wide, the seat at .47."""
    line = [(.235, .435), (.21, .462), (.08, .452), (-.10, .445), (-.17, .47), (-.205, .56), (-.235, .80), (-.24, .93)]; wide = (.21, .235, .255, .255, .25, .25, .235, .19); t = .022
    ways = []
    for i in range(len(line)):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]; d = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*d); ways.append((-(-d[1]) / l, -d[0] / l))      # up out of the seat, forward out of the back
    up = [(x + s * w * k, y + (.03 if abs(k) == 1 and s else 0) * (1 if i < 5 else 0), z + (.03 if abs(k) == 1 else 0) * (1 if i >= 4 else 0)) for i, ((z, y), w) in enumerate(zip(line, wide)) for s, k in ((-1, 1), (-1, .55), (1, .55), (1, 1))]
    n = [(-s * k * .35, w[1], w[0]) for w in ways for s, k in ((-1, 1), (-1, .3), (1, .3), (1, 1))]
    quads = [(4 * i + j, 4 * i + j + 1, 4 * i + j + 5, 4 * i + j + 4) for i in range(len(line) - 1) for j in range(3)]
    g.mesh('seat', list(zip(up, n)), quads); under = [(p[0], p[1] - q[1] * t, p[2] - q[2] * t) for p, q in zip(up, n)]; g.mesh('seat', [(p, tuple(-v for v in q)) for p, q in zip(under, n)], quads)
    rim = [4 * i for i in range(len(line))] + [4 * (len(line) - 1) + j for j in (1, 2)] + [4 * i + 3 for i in range(len(line) - 1, -1, -1)] + [2, 1]
    for a, b in zip(rim, rim[1:] + rim[:1]):
        m = [(up[a][k] + up[b][k]) / 2 for k in range(3)]; out = (m[0] - x, 0 if m[1] < .5 else m[1] - .7, m[2] if m[1] < .5 else 0); g.mesh('seat', [(p, out) for p in (up[a], up[b], under[b], under[a])], [(0, 1, 2, 3)])
def seats():
    """Two moulded seats back to back on a beam (one row faces +z, the other -z); .58 along x, the unit of a row of a hall."""
    g = kit.Piece()
    for turn in (0, math.pi):
        with g.at(z=.33 if not turn else -.33, ry=turn): shell(g, 0); g.box('metal', 0, .40, -.06, .06, .045, .30, .006)
    g.box('metal', 0, .37, 0, .58, .07, .10, 0, 'lr'); return g
def seatfoot():
    """The foot of a row of seats."""
    g = kit.Piece(); g.box('metal', 0, .19, 0, .06, .34, .08, .008); g.box('metal', 0, .02, 0, .07, .04, .62, .014); return g
def unit():
    """A shop's or a bar's counter, 1 x 1 x 1: a plinth set back, a framed front, open boards for the staff behind, a top that
    stands out. Rooms stretch it to the counter they have."""
    g = kit.Piece(); g.plain('plinth', 0, .05, 0, 1, .10, .86, 'tblr'); g.plain('body', 0, .52, .02, 1, .84, .90, 'tb'); g.box('top', 0, .965, 0, 1, .06, 1.0, .012, 'lr'); g.plain('trim', 0, .915, .478, 1, .028, .018, 'lrk')
    g.box('panel', 0, .50, .478, .90, .66, .018, .012, 'k'); return g
def unitend():
    """The end of such a counter: a panel as thick as a board, for either side."""
    g = kit.Piece(); g.box('body', 0, .5, .0, .04, 1.0, .96, .008, 'b'); g.box('top', 0, .965, 0, .07, .062, 1.02, .014); return g
def till():
    """The till: a drawer, keys, a screen to the staff (-z) and a small one to the customer, a card reader."""
    g = kit.Piece(); g.box('dark', 0, .055, 0, .42, .11, .40, .010); g.box('metal', 0, .055, -.2015, .37, .075, .008, .003); g.box('dark', 0, .14, -.02, .08, .08, .06, .006)
    with g.at(0, .30, -.035, rx=.24): g.box('dark', 0, 0, 0, .38, .27, .035, .010); g.sheet('screen', 0, 0, -.0185, .34, .23, 'k'); g.sheet('back', 0, .02, .0185, .12, .03)
    g.rod('dark', (.13, .11, .12), (.13, .27, .12), .010, 6)
    with g.at(.13, .31, .125, rx=-.2): g.box('dark', 0, 0, 0, .16, .085, .03, .008); g.sheet('screen', 0, .003, .0158, .135, .055)
    with g.at(-.32, .035, .15, rx=.45): g.box('dark', 0, 0, 0, .085, .04, .155, .010); g.sheet('screen', 0, .0208, -.04, .062, .045, 't'); g.sheet('keys', 0, .0208, .03, .062, .065, 't')
    return g
def coffee():
    """An espresso machine .62 wide: two groups with handles, a drip tray, cups warming on top; the barista at -z."""
    g = kit.Piece(); g.box('body', 0, .05, 0, .60, .06, .46, .010); g.box('body', 0, .245, .12, .60, .35, .22, .020); g.box('body', 0, .395, -.02, .62, .10, .46, .022); g.box('metal', 0, .088, -.10, .56, .014, .22, .004); g.box('trim', 0, .245, .2315, .50, .20, .006, .003); g.box('metal', 0, .452, 0, .56, .012, .38, .004)
    for x in S:
        g.turned('metal', [(.27, .034), (.30, .040), (.345, .040)], 10, x * .14, -.12, bottom='metal'); g.rod('dark', (x * .14, .285, -.14), (x * .14, .265, -.27), .013, 6, True)
        for z in (.10, -.04): g.turned('cup', [(.458, .026), (.505, .038)], 8, x * .10, z, top='cup'); g.turned('cup', [(.458, .026), (.505, .038)], 8, x * .20, z, top='cup')
        g.turned('foot', [(0, .02), (.02, .02)], 6, x * .25, .17); g.turned('foot', [(0, .02), (.02, .02)], 6, x * .25, -.17)
    g.rod('metal', (.27, .36, -.20), (.285, .15, -.25), .007, 5, True); return g
def condiments():
    """What stands on a table: sauces, a napkin holder, a menu card, on a tray."""
    g = kit.Piece(); g.box('tray', 0, .008, 0, .30, .016, .16, .005)
    for x, a in ((-.11, 'red'), (-.045, 'yellow')): g.turned(a, [(.016, .026), (.125, .028), (.145, .013), (.18, .006)], 8, x, .02)
    g.box('metal', .075, .065, .0, .12, .098, .055, .006); g.box('paper', .075, .115, 0, .105, .03, .04, .003); return g
def potted():
    """A small plant for a table or a sill, .36 high."""
    g = kit.Piece(); g.turned('pot', [(0, .065), (.115, .088), (.118, .096), (.145, .098), (.146, .08)], 10); g.turned('soil', [(.135, .085), (.1351, 0)], 8); leaves(g, 'leaf', 9, .13, .05, .24, .085, 0, .8); return g
def pendant():
    """A lamp on a cord of 1 m: its shade hangs from y 0 to -.26, the cord goes up."""
    g = kit.Piece(); g.rod('dark', (0, 0, 0), (0, 1.0, 0), .008, 5); g.turned('shade', [(-.26, .28), (-.20, .265), (-.07, .12), (-.02, .05), (.02, .035)], 14, top='dark'); g.turned('bulb', [(-.235, 0), (-.2349, .262)], 14); return g
def beers():
    """Two glasses of beer on a tray."""
    g = kit.Piece(); g.turned('tray', [(0, .19), (.014, .20), (.022, .20), (.0221, .185)], 14); g.turned('tray', [(.0125, .185), (.0126, 0)], 14)
    for x, z in ((-.08, .02), (.07, -.05)): g.turned('beer', [(.014, .042), (.05, .048), (.20, .056)], 10, x, z); g.turned('foam', [(.20, .057), (.235, .058), (.25, .040), (.253, 0)], 10, x, z)
    return g
def bottle():
    """A bottle .34 high with a label."""
    g = kit.Piece(); g.turned('glass', [(0, .042), (.045, .044, 'label'), (.14, .044, 'glass'), (.195, .044), (.245, .016), (.30, .015, 'cap'), (.34, .017)], 6, top='cap'); return g
def board():
    """A shelf's board 1 m wide and .5 deep, its top at 0, with the strip for the prices in front (+z)."""
    g = kit.Piece(); g.plain('board', 0, -.0175, -.008, 1, .035, .484); g.plain('rail', 0, -.022, .243, 1, .055, .016, 'lrk'); return g
def upright():
    """A side of a shelf, 1 m high and .55 deep; rooms stretch it."""
    g = kit.Piece(); g.box('frame', 0, .5, 0, .035, 1, .55, .006, 'b'); return g
def backboard():
    """The back of a shelf 1 x 1 with a plinth, standing at z 0 and looking to +z; .55 deep at the foot."""
    g = kit.Piece(); g.plain('back', 0, .5, .015, 1, 1, .03, 'blr'); g.plain('frame', 0, .095, .27, 1, .19, .50, 'blrk'); g.plain('kick', 0, .02, .5215, 1, .04, .004, 'blrtk'); return g
def cooler():
    """One door of a fridge for drinks, 1.2 wide, 2.1 high, .65 deep: a lit case with boards behind a framed glass door."""
    g = kit.Piece(); g.plain('case', 0, 1.05, -.30, 1.2, 2.1, .05, 'blr'); g.plain('case', 0, .13, 0, 1.2, .26, .60, 'bk'); g.box('vent', 0, .12, .302, 1.0, .10, .006, .002, 'k')
    for x in S: g.plain('case', x * .585, 1.13, -.01, .03, 1.75, .56, 'bt')
    g.box('head', 0, 2.0, 0, 1.2, .22, .64, .012, 'lr'); g.plain('light', 0, 1.878, .20, 1.10, .02, .05, 'k')
    for y in (.80, 1.25): g.plain('board', 0, y, -.03, 1.14, .02, .46, 'k')
    for x in S: g.box('door', x * .565, 1.08, .305, .055, 1.62, .035, .008)
    for y in (.29, 1.865): g.box('door', 0, y, .305, 1.08, .055, .035, .008)
    g.rod('metal', (.50, .85, .345), (.50, 1.35, .345), .011, 6, True); return g
def rack():
    """A clothes rail 1.8 wide, 1.75 high, .6 deep: two posts on feet, a bar, a shelf below."""
    g = kit.Piece()
    for x in S: g.turned('metal', [(.03, .018), (1.75, .018)], 8, x * .87, top='metal'); g.box('metal', x * .87, .035, 0, .045, .035, .60, .012); [g.turned('dark', [(0, .024), (.02, .024)], 6, x * .87, z * .26) for z in S]
    g.rod('metal', (-.87, 1.70, 0), (.87, 1.70, 0), .016, 8); g.box('wood', 0, .20, 0, 1.72, .03, .34, .006); return g
def garment():
    """A jacket or a shirt on a hanger, seen on a rail along x: thin in x, its shoulders along z; the hook at y 0."""
    g = kit.Piece(); g.rod('metal', (0, 0, 0), (0, -.09, 0), .005, 4); g.rod('metal', (0, -.09, 0), (0, -.13, .17), .006, 4); g.rod('metal', (0, -.09, 0), (0, -.13, -.17), .006, 4)
    line = [(-.115, .06, .020), (-.15, .20, .030), (-.33, .225, .042), (-.60, .205, .046), (-.92, .235, .050)]
    ring = lambda y, w, t: [(-t, y, -w * .7), (t, y, -w * .7), (t * .5, y, -w), (-t * .5, y, -w)]
    for (y0, w0, t0), (y1, w1, t1) in zip(line, line[1:]):
        o = lambda y, w, t: [(t * .6, y, -w), (t, y, -w * .55), (t, y, w * .55), (t * .6, y, w), (-t * .6, y, w), (-t, y, w * .55), (-t, y, -w * .55), (-t * .6, y, -w)]
        a, b = o(y0, w0, t0), o(y1, w1, t1); way = [(1, .1, -.7), (1, .1, -.1), (1, .1, .1), (1, .1, .7), (-1, .1, .7), (-1, .1, .1), (-1, .1, -.1), (-1, .1, -.7)]
        g.mesh('cloth', [*zip(a, way), *zip(b, way)], [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)])
    for s in S: g.rod('cloth', (0, -.17, s * .205), (0, -.62, s * .285), .040, 5, True, .034)
    g.box('trim', 0, -.125, 0, .05, .05, .12, .010); return g
def folded():
    """A pile of three folded jumpers."""
    g = kit.Piece()
    for i, a in enumerate(('cloth', 'cloth2', 'cloth')): g.box(a, (0, .006, -.004)[i], .032 + i * .062, 0, .28, .062, .30, .022, 'b')
    return g
def shoes():
    """A pair of shoes, toes to +z."""
    g = kit.Piece()
    for x, z in ((-.062, .01), (.062, -.015)):
        with g.at(x, 0, z): g.plain('sole', 0, .012, 0, .088, .024, .27, 'b'); g.box('cloth', 0, .050, .055, .082, .058, .150, .022, 'b'); g.box('cloth', 0, .070, -.062, .078, .096, .130, .018, 'b'); g.sheet('sole', 0, .1186, -.066, .042, .080, 't')
    return g
def step():
    """The stand for shoes 1.8 x .6: a low step in front of a high one, .45 and .95."""
    g = kit.Piece(); g.box('wood', 0, .925, -.15, 1.8, .05, .32, .008); g.box('wood', 0, .425, .13, 1.8, .05, .34, .008)
    for x in S: g.box('frame', x * .86, .45, -.15, .05, .90, .28, .006, 'b'); g.box('frame', x * .86, .20, .13, .05, .40, .30, .006, 'b')
    g.plain('frame', 0, .67, -.29, 1.7, .46, .02, 'lr'); g.plain('frame', 0, .20, -.02, 1.7, .40, .02, 'lr'); return g
def cabin():
    """A fitting room 1.3 x 1.3, 2.3 high, its curtain on the side of +x."""
    g = kit.Piece(); g.box('wall', -.02, 1.15, -.63, 1.26, 2.3, .04, .006, 'b'); g.box('wall', -.02, 1.15, .63, 1.26, 2.3, .04, .006, 'b'); g.box('wall', 0, 2.28, 0, 1.3, .05, 1.3, .010); g.rod('metal', (.60, 2.18, -.62), (.60, 2.18, .62), .014, 6)
    n = 15; wave = [(.60 + (.035 if i % 2 else -.035), -.60 + i * 1.2 / (n - 1)) for i in range(n)]
    for y0, y1 in ((.06, 1.1), (1.1, 2.17)):
        for (x0, z0), (x1, z1) in zip(wave, wave[1:]):
            m = lambda x, y, z: ((x, y, z), (1, 0, -.55 if x1 > x0 else .55)); g.mesh('cloth', [m(x0, y0, z0), m(x1, y0, z1), m(x1, y1, z1), m(x0, y1, z0)], [(0, 1, 2, 3)])
    return g
def mirror():
    """A tall mirror .9 x 2 in a frame, looking to +z."""
    g = kit.Piece(); g.box('frame', 0, 1.13, 0, .95, 2.02, .035, .012, 'k'); g.sheet('glass', 0, 1.13, .0185, .84, 1.90); g.flat('shine', [(-.30, 2.08, .0192), (-.05, 2.08, .0192), (-.42, .62, .0192), (-.42, 1.55, .0192)], (0, 0, 1)); return g
def showtable():
    """A table for goods 1.6 x 1, .82 high, a board below it."""
    g = kit.Piece(); g.box('top', 0, .80, 0, 1.64, .045, 1.04, .010); g.box('frame', 0, .74, 0, 1.52, .08, .92, .005); g.box('wood', 0, .22, 0, 1.50, .035, .90, .006)
    for x in S:
        for z in S: g.box('frame', x * .74, .37, z * .44, .055, .74, .055, .008, 'tb')
    return g
def vitrine():
    """A glass case 1.1 x 2.4 (along z), 1.05 high: a base with panels, posts, a bed of cloth .8 up; the glass is only its frame."""
    g = kit.Piece(); g.plain('plinth', 0, .05, 0, 1.0, .10, 2.3, 'tb'); g.box('body', 0, .44, 0, 1.1, .68, 2.4, .010, 'b')
    for x in S: [g.box('panel', x * .553, .44, (i - 1) * .77, .012, .52, .70, .005) for i in range(3)]
    g.sheet('cloth', 0, .7815, 0, 1.02, 2.32, 't')
    for x in S:
        for z in S: g.box('metal', x * .535, .91, z * 1.185, .024, .27, .024, .004, 'tb')
        g.box('metal', x * .535, 1.035, 0, .024, .024, 2.37, .004); g.box('metal', 0, 1.035, x * 1.185, 1.05, .024, .024, .004)
    return g
def bread():
    """A tray of buns, .5 x .34."""
    g = kit.Piece(); g.box('tray', 0, .010, 0, .50, .020, .34, .006)
    for i in range(3):
        for j in range(2): g.turned('bun', [(.018, .062), (.045, .074), (.080, .052), (.092, 0)], 8, (i - 1) * .155, (j - .5) * .155)
    return g
def loaf():
    """A loaf on its side, .3 long."""
    g = kit.Piece(); g.cushion('bun', 0, .065, 0, .13, .13, .28, .05, .012)
    for i in range(3): g.box('cut', 0, .1355, (i - 1) * .075, .085, .008, .018, .003)
    return g
def pack():
    """A packet .2 x .26 x .12 with a band and a label in front (+z)."""
    g = kit.Piece(); g.plain('paper', 0, .13, 0, .2, .26, .12, 'bk'); g.sheet('band', 0, .19, .0606, .2, .06); g.sheet('label', 0, .10, .0606, .12, .07); return g
def carton():
    """A milk or juice carton .26 high with a folded top."""
    g = kit.Piece(); g.plain('paper', 0, .095, 0, .085, .19, .085, 'btk'); g.sheet('band', 0, .10, .0431, .085, .07)
    for z in S: g.flat('paper', [(-.0425, .19, z * .0425), (.0425, .19, z * .0425), (.0425, .235, 0), (-.0425, .235, 0)], (0, .7, z * .7))
    for x in S: g.flat('paper', [(x * .0425, .19, -.0425), (x * .0425, .19, .0425), (x * .0425, .235, 0)], (x, 0, 0))
    g.plain('band', 0, .245, 0, .085, .022, .008, 'b'); return g
def can():
    """A tin or a jar .13 high."""
    g = kit.Piece(); g.turned('paper', [(0, .040), (.012, .043, 'band'), (.045, .043, 'paper'), (.13, .041)], 6, top='metal'); return g
def books():
    """Five books standing side by side, .2 wide, backs to +z; between them they have no sides."""
    g = kit.Piece(); x = -.10
    for w, h, a in ((.045, .24, 'paper'), (.034, .21, 'band'), (.050, .26, 'paper2'), (.032, .23, 'paper'), (.039, .22, 'band')): g.plain(a, x + w / 2, h / 2, 0, w - .002, h, .16, 'bk' + ('l' if x > -.09 else '') + ('r' if x < .05 else '')); x += w
    return g
def pile():
    """Three books lying on each other."""
    g = kit.Piece()
    for i, a in enumerate(('paper', 'band', 'paper2')):
        with g.at((0, .008, -.006)[i], .022 + i * .045, 0, ry=(.08, -.12, .05)[i]): g.box(a, 0, 0, 0, .24, .043, .32, .004, 'b' if i else ''); g.plain('label', .004, 0, .004, .236, .030, .318, 'btlk')
    return g
def bucket():
    """A zinc bucket of flowers, .67 high."""
    g = kit.Piece(); g.turned('metal', [(0, .10), (.262, .148), (.28, .15), (.2801, .13)], 8); g.turned('dark', [(.25, .135), (.2501, 0)], 6)
    for i in range(6):
        a = i * 2.39996; r = .13 * math.sqrt((i + .5) / 6) * 1.25; y = .62 - r * .8 + .03 * (i % 3)
        g.rod('stem', (math.sin(a) * r * .4, .25, math.cos(a) * r * .4), (math.sin(a) * r, y, math.cos(a) * r), .006, 3); g.turned('flower' if i % 3 else 'flower2', [(y - .02, .012), (y + .015, .062), (y + .05, .050), (y + .062, 0)], 5, math.sin(a) * r, math.cos(a) * r)
    leaves(g, 'leaf', 6, .26, .10, .22, .09, .5, .8); return g
def wallscreen():
    """A television on show, 1.05 x .62, its middle at 0, looking to +z."""
    g = kit.Piece(); g.box('dark', 0, 0, .02, 1.05, .62, .04, .012, 'k'); g.sheet('screen', 0, .005, .0406, 1.0, .565); g.flat('shine', [(.10, .2875, .0412), (.30, .2875, .0412), (.02, -.2775, .0412), (-.18, -.2775, .0412)], (0, 0, 1)); return g
def gadget():
    """A telephone leaning on a small stand with its price."""
    g = kit.Piece(); g.box('foot', 0, .01, 0, .12, .02, .12, .005)
    with g.at(0, .09, -.01, rx=-.4): g.box('dark', 0, 0, 0, .085, .165, .012, .005); g.sheet('screen', 0, 0, .0066, .074, .145)
    g.sheet('label', 0, .0212, .045, .07, .022, 't'); return g
def laptop():
    g = kit.Piece(); computer(g); return g
def basket():
    """A pile of shopping baskets."""
    g = kit.Piece()
    for i in range(4): y = i * .075; g.turned('basket', [(y, .19), (y + .22, .235), (y + .24, .245), (y + .2401, .225)], 4, turn=.5)
    g.sheet('dark', 0, .27, 0, .30, .30, 't'); g.rod('metal', (-.17, .465, 0), (-.14, .56, 0), .008, 4); g.rod('metal', (.17, .465, 0), (.14, .56, 0), .008, 4); g.rod('dark', (-.14, .56, 0), (.14, .56, 0), .014, 5, True); return g

# --------------------------------------------------------------------------------------- office, pharmacy, station
def officedesk():
    """3 x 1, .86 high: a long top on steel legs, a panel before the knees (-z), two drawer units; one sits at +z."""
    g = kit.Piece(); g.box('top', 0, .84, 0, 3.0, .04, 1.0, .010); g.box('metal', 0, .795, 0, 2.7, .04, .06, 0); g.box('panel', 0, .60, -.40, 2.7, .38, .02, .004)
    for x in S:
        g.box('metal', x * 1.40, .03, 0, .06, .05, .90, .014); g.box('metal', x * 1.40, .43, 0, .06, .78, .09, .008); g.box('body', x * 1.05, .37, .06, .42, .62, .56, .008)
        for i in range(3): g.box('door', x * 1.05, .175 + i * .195, .345, .40, .185, .016, .004); g.box('metal', x * 1.05, .24 + i * .195, .358, .14, .012, .014, .003)
    return g
def monitor():
    """A screen .62 wide on a foot, looking to +z, with a keyboard and a mouse before it."""
    g = kit.Piece(); g.box('dark', 0, .008, -.02, .24, .016, .18, .006); g.box('dark', 0, .11, -.05, .045, .20, .03, .006); g.box('dark', 0, .33, -.02, .92, .46, .032, .010); g.sheet('screen', 0, .335, -.0035, .88, .41)
    for i, (x, w, a) in enumerate(((-.34, .10, 'line'), (-.28, .22, 'line2'), (-.24, .16, 'line'), (-.28, .26, 'line2'), (-.34, .12, 'line'))): g.sheet(a, x + w / 2, .47 - i * .05, -.0028, w, .016)
    g.sheet('line2', .24, .37, -.0028, .30, .20); g.sheet('line', .24, .33, -.0024, .22, .05)
    g.box('dark', -.03, .010, .30, .44, .018, .15, .005); g.sheet('keys', -.03, .0198, .30, .41, .115, 't'); g.cushion('dark', .27, .016, .31, .058, .032, .10, .014); return g
def officechair():
    """A swivel chair: a star foot on castors, a cushion, a bent back at -z, arms."""
    g = kit.Piece()
    for i in range(5):
        a = i * math.pi * 2 / 5; x, z = math.sin(a), math.cos(a); g.rod('metal', (x * .03, .115, z * .03), (x * .28, .075, z * .28), .022, 5, True, .014); g.turned('dark', [(0, .018), (.018, .030), (.045, .030), (.06, .018)], 6, x * .285, z * .285)
    g.turned('metal', [(.09, .034), (.24, .034), (.241, .022), (.41, .022)], 8); g.box('dark', 0, .415, 0, .34, .03, .34, .008); g.cushion('seat', 0, .475, .01, .52, .10, .50, .042, .010)
    with g.at(0, .82, -.255, rx=-.12): g.cushion('seat', 0, .02, 0, .47, .56, .085, .038, .010); g.box('dark', 0, -.12, -.052, .09, .46, .03, .010)
    g.rod('metal', (0, .41, -.10), (0, .52, -.27), .020, 6)
    for x in S: g.rod('metal', (x * .20, .42, 0), (x * .285, .45, 0), .013, 5); g.rod('metal', (x * .285, .45, 0), (x * .285, .67, -.02), .013, 5); g.box('dark', x * .285, .685, .02, .055, .03, .27, .012)
    return g
def mug():
    g = kit.Piece(); cup(g); return g
def jar():
    """An apothecary's jar .3 high with a band, a label and a lid."""
    g = kit.Piece(); g.turned('glass', [(0, .068), (.07, .088, 'band'), (.09, .089, 'glass'), (.18, .086), (.215, .058), (.22, .072, 'lid'), (.245, .072), (.275, .020), (.30, .022), (.31, 0)], 7); g.box('label', 0, .135, .086, .078, .055, .008, .003, 'k'); return g
def salonchair():
    """A hairdresser's chair, its back at +x (one looks to -x), 1.5 high."""
    g = kit.Piece(); g.turned('metal', [(0, .32), (.03, .32), (.07, .07), (.08, .05), (.40, .05), (.42, .16)], 12); g.cushion('seat', -.02, .52, 0, .56, .17, .58, .055, .012); g.box('dark', -.02, .425, 0, .46, .03, .48, .008)
    with g.at(.285, .90, 0, rz=-.12): g.cushion('seat', 0, 0, 0, .12, .66, .54, .05, .012); g.cushion('seat', -.01, .46, 0, .10, .17, .27, .045)
    g.rod('metal', (.33, 1.15, 0), (.345, 1.34, 0), .012, 5)
    for z in S: g.cushion('dark', .02, .74, z * .32, .42, .055, .07, .024); g.rod('metal', (.18, .50, z * .32), (.18, .72, z * .32), .014, 5); g.rod('metal', (-.14, .50, z * .32), (-.14, .72, z * .32), .014, 5)
    g.box('metal', -.40, .14, 0, .16, .03, .34, .010); g.rod('metal', (-.22, .42, 0), (-.40, .15, 0), .016, 5); return g
def ticketmachine():
    """A ticket machine .9 x .7, 1.8 high, its front at +z: a sloped screen, card slot, keys, a tray, a lit head."""
    g = kit.Piece(); g.plain('dark', 0, .04, -.02, .84, .08, .62, 'tb'); g.box('body', 0, .52, 0, .9, .90, .70, .020); g.box('body', 0, 1.36, -.08, .9, .80, .54, .020); g.box('head', 0, 1.69, .10, .9, .20, .40, .020)
    with g.at(0, 1.27, .205, rx=-.16): g.box('dark', 0, 0, 0, .74, .54, .03, .010); g.sheet('screen', 0, .01, .0156, .66, .44); g.sheet('line', 0, .185, .0162, .60, .05); [g.sheet('line2', -.155 + .31 * (i % 2), .07 - .125 * (i // 2), .0162, .28, .09) for i in range(4)]
    with g.at(0, .985, .27, rx=.45): g.box('metal', 0, 0, 0, .78, .02, .20, .006); g.sheet('dark', .22, .0108, 0, .18, .025, 't'); g.sheet('keys', -.20, .0108, 0, .15, .13, 't')
    g.box('metal', 0, .56, .352, .56, .20, .012, .006); g.box('dark', 0, .56, .358, .48, .13, .006, .004); g.sheet('head', 0, .25, .3506, .80, .05); return g
def vending():
    """A machine for drinks or snacks .8 x .55, 2 m high, its front at +z: goods on five boards behind a frame, a pad, a flap."""
    g = kit.Piece(); g.plain('dark', 0, .04, -.02, .74, .08, .48, 'tb'); g.plain('body', 0, 1.04, -.25, .80, 1.92, .05, 'b'); g.box('body', 0, .27, 0, .80, .38, .55, .012); g.box('body', 0, 1.91, 0, .80, .18, .55, .012); g.box('body', .30, 1.14, 0, .20, 1.37, .55, .006, 'tb'); g.plain('body', -.375, 1.14, 0, .05, 1.37, .55, 'tb')
    g.plain('light', -.075, 1.80, .20, .52, .02, .05); n = 0
    for i in range(5):
        y = .50 + i * .262; g.plain('metal', -.075, y, -.02, .56, .014, .40, 'lrk')
        for j in range(4):
            x = -.275 + j * .133; a = ('good', 'good2', 'good3')[(i * 2 + j // 2) % 3]; n += 1
            if i % 2: g.turned(a, [(y + .007, .034), (y + .13, .034), (y + .165, .014), (y + .20, .014)], 6, x, .12, top='metal')
            else: g.plain(a, x, y + .09, .13, .098, .165, .05, 'bk')
    g.box('dark', -.075, 1.14, .268, .60, .03, .02, 0) if False else None
    for y in (.475, 1.805): g.box('metal', -.075, y, .272, .60, .024, .012, .003)
    g.box('screen', .30, 1.42, .278, .12, .10, .008, .002); g.box('keys', .30, 1.22, .278, .11, .15, .008, .002); g.box('metal', .30, 1.05, .278, .09, .035, .010, .003); g.box('dark', -.075, .24, .278, .48, .16, .010, .005); g.box('head', 0, 1.91, .278, .70, .12, .008, .003); return g
def mailboxes():
    """Six letter boxes on a wall, 2.4 x 1.1, their middle at 0, looking to +z."""
    g = kit.Piece(); g.box('frame', 0, 0, .06, 2.4, 1.1, .12, .010, 'k')
    for i in range(3):
        for j in range(4): x, y = (j - 1.5) * .585, (i - 1) * .35; g.box('door', x, y, .1225, .56, .325, .012, .006, 'k'); g.sheet('dark', x, y + .10, .1291, .34, .022); g.sheet('label', x - .16, y, .1291, .14, .045); g.turned('lock', [(-.012, .012)], 6) if False else g.box('lock', x + .20, y - .02, .130, .022, .03, .006, .002, 'k')
    return g

MADE = [sofa, armchair, bed, table, dining, cafe, glass, low, trestle, side, chair, counter, stove, fridge, tv, lamp, plant, bigplant, rug, shelf, desk, wardrobe,
        pubtable, bench, booth, plankbench, planktable, cafetable, stool, barstool, shellchair, seats, seatfoot, unit, unitend, till, coffee, condiments, potted, pendant, beers, bottle,
        board, upright, backboard, cooler, rack, garment, folded, shoes, step, cabin, mirror, showtable, vitrine, bread, loaf, pack, carton, can, books, pile, bucket, wallscreen, gadget, laptop, basket,
        officedesk, monitor, officechair, mug, jar, salonchair, ticketmachine, vending, mailboxes]
HANGS = {'garment', 'pendant', 'wallscreen', 'mailboxes', 'board'}     # no floor under them
def colours():
    """The colours of public/furniture-rules.js, {piece: {area: number}}."""
    text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'furniture-rules.js'), encoding='utf-8').read(); out = {}
    for name, body in re.findall(r"^  (\w+):\{size:.*?colours:\{(.*?)\}", text, re.M): out[name] = {k: int(v, 16) for k, v in re.findall(r"(\w+):0x([0-9a-f]{6})", body)}
    return out
def main():
    o = carkit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    done = {f.__name__: f().finish(f.__name__ not in HANGS) for f in MADE if not o.get('only') or f.__name__ in o['only'].split(',')}
    if o['out']: kit.write(os.path.abspath(o['out']), done)
    size = lambda a: [round(max(c[0][k] for _, r, _ in a for c in r) - min(c[0][k] for _, r, _ in a for c in r), 2) for k in range(3)]
    print('B1828 STATS', json.dumps({**{k: [sum(len(f) for _, _, f in a), sum(len(r) for _, r, _ in a), size(a), [q[0] for q in a]] for k, a in done.items()}, 'bytes': os.path.getsize(o['out']) if o['out'] else 0}))
    if o.get('sheet'):
        c = colours(); kit.sheet(os.path.abspath(o['sheet']), done, lambda n, a: c.get(n, {}).get(a, 0xff00ff), int(o.get('cols') or 10), (1900, int(o.get('high') or 1560)))
if __name__ == '__main__': main()
