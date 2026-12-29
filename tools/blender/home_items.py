# B2075: things for one's own home, with some character: the second collection beside furniture.py, in the same style and with
# the same tools (furniture_kit.py). A page fetches a pack only when a home has something of it (public/furniture-model.js).
#
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/home_items.py -- [--pack kitchen] [--only samovar,moose] [--sheet .debug/a.png] [--write]
#
# --write makes public/models/home-<pack>.glb of every pack and public/home-pieces.js, the sizes and colours for the page. A piece is a function
# under @piece(pack, area=0xcolour, …): its name is the item's key in public/plugins/home/items.js. Made-up names and pictures only:
# no brand, no real person and no real work of art. Frame as in furniture.py; what hangs has its lower edge at 0 and its back at -z.
import bpy, math, sys, os, zlib
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import furniture_kit as kit
import furniture as old
import carkit
S = (-1, 1); PI = math.pi; sin, cos = math.sin, math.cos
MADE = {}
def piece(pack, hangs=False, shiny=None, **colours):
    def keep(f): MADE[f.__name__] = dict(f=f, pack=pack, hangs=hangs, shiny=shiny or {}, colours=colours); return f
    return keep

# --------------------------------------------------------------------------------------------------------------- helpers
def ball(g, a, x, y, z, r, n=10, k=5, sy=1, sx=1, sz=1, **kw):
    with g.at(x, y, z, s=(sx, sy, sz), **kw): g.turned(a, [(-r * cos(PI * i / k), max(1e-6, r * sin(PI * i / k))) for i in range(k + 1)], n)
def disc(g, a, x, y, z, r, t=.01, n=16, back=False):
    """A round plate that looks to the front."""
    with g.at(x, y, z, rx=PI / 2): g.turned(a, [(0, r), (t, r)], n, top=a, bottom=a if back else None)
def ring(g, a, x, y, z, r, t, n=14, m=5, **kw):
    """A hoop round the z axis."""
    with g.at(x, y, z, **kw):
        for i in range(n):
            p, q = 2 * PI * i / n, 2 * PI * (i + 1) / n; g.rod(a, (r * cos(p), r * sin(p), 0), (r * cos(q), r * sin(q), 0), t, m)
def legs(g, a, x, z, h, r=.022, r2=.03, n=6, out=0):
    for i in S:
        for j in S: g.rod(a, (i * (x + out), 0, j * (z + out)), (i * x, h, j * z), r, n, r2=r2)
def poly(g, a, pts, z, y0=0, x0=0, s=1, out=1): g.flat(a, [(x0 + x * s, y0 + y * s, z) for x, y in pts], (0, 0, out))
def round_(n, r, cx=0, cy=0, ky=1): return [(cx + r * cos(2 * PI * i / n), cy + ky * r * sin(2 * PI * i / n)) for i in range(n)]
def path(g, a, pts, r, n=5):
    for p, q in zip(pts, pts[1:]): g.rod(a, p, q, r, n)
def scooter(g, body='body', dark='dark', deck='deck', lamp='lamp'):
    """An electric scooter 1.1 long, looking to +x, its wheels on 0."""
    for x in (-.45, .45):
        ring(g, dark, x, .1, 0, .082, .022, 12, 5); disc(g, body, x, .1, -.015, .05, .03, 8, True)
    g.box(body, -.03, .125, 0, .72, .05, .15, .02); g.sheet(deck, -.05, .1515, 0, .62, .11, 't'); g.box(body, -.45, .20, 0, .22, .02, .10, .008)
    g.rod(body, (.31, .13, 0), (.38, .24, 0), .028, 6); g.rod(body, (.46, .1, .0), (.385, .30, 0), .024, 6); g.rod(body, (.385, .26, 0), (.31, 1.06, 0), .021, 7, r2=.017)
    g.rod(dark, (.305, 1.07, -.23), (.305, 1.07, .23), .015, 6, True); g.box(dark, .325, 1.075, 0, .06, .05, .09, .012); g.box(lamp, .385, .93, 0, .05, .05, .06, .012)
    for z in S: g.rod(dark, (.305, 1.07, z * .13), (.305, 1.07, z * .235), .021, 6, True)

# --------------------------------------------------------------------------------------------------------------- kitchen
@piece('kitchen', body=0xd9483b, steel=0xc9d0d6, dark=0x2b2f38, crust=0xb8722e, bread=0xf0cf94)
def toaster():
    """The toast has just jumped."""
    g = kit.Piece(); g.cushion('body', 0, .105, 0, .30, .17, .17, .045); g.box('dark', 0, .012, 0, .26, .024, .13, .004); g.box('steel', 0, .188, 0, .22, .008, .11, .003)
    for z, y, t in ((-.028, .235, .12), (.028, .285, -.2)):
        with g.at(0, y, z, rz=t): g.box('crust', 0, 0, 0, .125, .12, .018, .008); g.sheet('bread', 0, 0, .0096, .10, .095); g.sheet('bread', 0, 0, -.0096, .10, .095, 'k')
    g.box('dark', .158, .12, 0, .02, .02, .04, .005); disc(g, 'steel', .08, .07, .084, .016, .012, 8)
    return g
@piece('kitchen', hangs=True, shiny={'body': 'steel'}, body=0xb4bfc7, dark=0x2b2f38, light=0xfff1c0)
def hood():
    g = kit.Piece(); g.box('body', 0, .74, -.09, .26, .72, .28, .008); g.box('body', 0, .05, 0, .9, .07, .48, .008); g.box('dark', 0, .010, 0, .8, .012, .40, 0)
    a, b = [(-.44, .085, -.235), (.44, .085, -.235), (.44, .085, .235), (-.44, .085, .235)], [(-.13, .40, -.23), (.13, .40, -.23), (.13, .40, .05), (-.13, .40, .05)]
    for i, n in ((1, (1, .9, 0)), (2, (0, .6, 1)), (3, (-1, .9, 0))): j = (i + 1) % 4; g.mesh('body', [(a[i], n), (a[j], n), (b[j], n), (b[i], n)], [(0, 1, 2, 3)])
    for x in S: disc(g, 'light', x * .28, .05, .241, .02, .003, 8); g.box('light', x * .25, .003, .05, .10, .004, .06, 0)
    for i in range(3): disc(g, 'dark', -.05 + i * .05, .05, .241, .012, .006, 6)
    return g
@piece('kitchen', hangs=True, wood=0x9c6a3f, glass=0xcfe0e2, lid=0x2b3140, red=0xc9382f, green=0x5d8a3a, gold=0xe0a63a, brown=0x7a4a2b, dill=0x7fae52)
def spices():
    """Two boards of jars and a bunch of dill hung up to dry."""
    g = kit.Piece(); g.box('wood', 0, .03, 0, .62, .022, .10, .004); g.box('wood', 0, .27, 0, .62, .022, .10, .004)
    for x in S: g.box('wood', x * .305, .22, 0, .022, .44, .10, .004)
    n = 0
    for y in (.041, .281):
        for i in range(7):
            x = -.25 + i * .083
            if y > .2 and i == 5: continue
            a = ('red', 'gold', 'green', 'brown')[(n + i // 3) % 4]; g.turned(a, [(y, .028), (y + .065, .028)], 7, x, .0); g.turned('glass', [(y + .065, .028), (y + .085, .028)], 7, x, 0); g.turned('lid', [(y + .085, .030), (y + .105, .030)], 7, x, 0, top='lid'); n += 1
    for i in range(6): g.leaf('dill', (.165, .44, .02), (.165 + (i - 2.5) * .022, .30, .03 + (i % 2) * .02), .02, 0)
    return g
@piece('kitchen', shiny={'top': 'glaze'}, body=0x24485a, door=0x2f5d73, top=0xf4f1ea, vein=0xcfc9bd, steel=0xd9c08a, dark=0x1c2029)
def island():
    """A kitchen island 2 m long: a thick marble top, brass, room for stools at the back."""
    g = kit.Piece(); g.plain('dark', 0, .04, .08, 1.7, .08, .56, 'tb'); g.box('body', 0, .47, .09, 1.8, .79, .64, .006); g.box('top', 0, .885, 0, 1.96, .06, .96, .012)
    for x, z, w, t in ((-.55, .1, .7, .5), (.2, -.2, .8, -.4), (.6, .25, .5, .7), (-.2, .3, .4, -.9)):
        with g.at(x, .9155, z, ry=t): g.sheet('vein', 0, 0, 0, w, .012, 't')
    for i in range(4):
        x = (i - 1.5) * .44; g.box('door', x, .60, .418, .42, .46, .016, .005); g.box('door', x, .235, .418, .42, .23, .016, .005); g.rod('steel', (x - .1, .78, .44), (x + .1, .78, .44), .008, 6, True); g.rod('steel', (x - .1, .31, .44), (x + .1, .31, .44), .008, 6, True)
    for x in S: g.box('body', x * .89, .47, -.33, .05, .79, .22, .006)
    return g
@piece('kitchen', wood=0xc68b52, dark=0x8a5636, rye=0x4a2f22, crumb=0x7a5236, knob=0x2b3140)
def breadbox():
    """A box for the rye bread, its lid rolled half open."""
    g = kit.Piece(); w, h, d = .42, .24, .26
    for x in S: g.box('wood', x * (w / 2 - .01), h / 2, 0, .02, h, d, .004)
    g.box('wood', 0, .01, 0, w - .04, .02, d, .003); g.box('dark', 0, h / 2, -d / 2 + .008, w - .04, h, .012, 0)
    for i in range(6):
        t = .15 + i * .24; g.rod('dark', (-w / 2 + .02, h - .13 + .125 * sin(t + .5), .01 - .115 * cos(t + .5) + .0), (w / 2 - .02, h - .13 + .125 * sin(t + .5), .01 - .115 * cos(t + .5)), .017, 5)
    g.cushion('rye', -.03, .075, .02, .27, .11, .14, .045); g.box('crumb', .115, .07, .02, .006, .085, .115, .02); g.box('rye', .135, .025, .05, .018, .012, .11, .003); g.rod('knob', (-.05, .035, .128), (.05, .035, .128), .008, 6, True)
    return g
@piece('kitchen', shiny={'body': 'enamel', 'door': 'enamel'}, body=0x8fcfbf, door=0x9adaca, chrome=0xd9e0e6, red=0xd9483b, yellow=0xf2c14a, note=0xfff6e0)
def retrofridge():
    """A round-shouldered fridge in mint, with magnets."""
    g = kit.Piece(); g.cushion('body', 0, .92, -.03, .74, 1.66, .60, .11); g.cushion('door', 0, .72, .275, .70, 1.10, .09, .04); g.cushion('door', 0, 1.50, .275, .70, .42, .09, .04)
    for x in S:
        for z in S: g.turned('chrome', [(0, .03), (.1, .022)], 6, x * .27, z * .2)
    for y in (1.17, 1.36): g.rod('chrome', (-.27, y, .335), (-.27, y - .16 if y < 1.3 else y + .16, .335), .014, 6, True)
    g.box('chrome', .10, 1.60, .322, .26, .03, .01, .004); g.sheet('note', .13, .95, .3225, .13, .16)
    for a, x, y in (('red', .13, 1.02), ('yellow', .02, .84), ('red', .2, .78)): disc(g, a, x, y, .3225, .02, .008, 6)
    return g
@piece('kitchen', shiny={'body': 'enamel'}, body=0x1c2029, back=0x3a2a3f, glow=0xb98ae0, steel=0xb4bfc7, wood=0x9c6a3f, red=0x5c1a2a, green=0x2f5d3a, gold=0xd9b45a, cap=0xc9382f)
def winefridge():
    """A dark cabinet, lit violet, with twenty bottles lying in it."""
    g = kit.Piece(); g.box('body', 0, .03, 0, .56, .06, .5, .004)
    for x in S: g.box('body', x * .275, .84, 0, .045, 1.62, .54, .006)
    g.box('body', 0, 1.64, 0, .595, .08, .54, .006); g.plain('back', 0, .84, -.24, .52, 1.56, .02, 'lrtbk'); g.sheet('glow', 0, 1.585, -.1, .5, .02); g.sheet('glow', 0, .84, -.2285, .03, 1.45)
    for i in range(6):
        y = .12 + i * .255; g.box('wood', 0, y, .02, .50, .02, .44, .003)
        for j in range(4):
            x = -.18 + j * .12; a = ('red', 'green', 'gold')[(i * 5 + j * 2) % 3]
            with g.at(x, y + .055, .0, rx=PI / 2): g.turned(a, [(-.18, .042), (.08, .042), (.13, .016)], 7, bottom=None); g.turned('cap', [(.13, .017), (.20, .017)], 6, top='cap')
    for x in S: g.box('steel', x * .24, .84, .262, .02, 1.52, .012, .003)
    g.box('steel', 0, 1.59, .262, .48, .02, .012, .003); g.box('steel', 0, .085, .262, .48, .02, .012, .003); g.rod('steel', (.24, .6, .29), (.24, 1.1, .29), .010, 6, True)
    return g
@piece('kitchen', shiny={'glass': 'glaze'}, glass=0x9fbf8a, green=0x4f7a35, lid=0xc9a24a, cloth=0xc9382f, white=0xfffaf0, label=0xfff6e0)
def pickles():
    """Three jars of grandmother's gherkins, one under a checked cloth."""
    g = kit.Piece()
    for k, (x, z, h) in enumerate(((-.10, 0, .19), (.035, .02, .15), (.14, -.03, .19))):
        g.turned('glass', [(0, .054), (.01, .058), (h - .03, .058), (h, .044)], 9, x, z)
        for i in range(4):
            t = i * 1.57 + k; g.turned('green', [(.02, .013), (h * .4, .018), (h * .75, .012)], 5, x + .050 * sin(t), z + .050 * cos(t))
        if k == 1: g.turned('cloth', [(h + .02, .05), (h - .03, .066)], 9, x, z); g.turned('white', [(h + .021, .035), (h + .022, .001)], 9, x, z); g.turned('cloth', [(h + .02, .05), (h + .021, .035)], 9, x, z)
        else: g.turned('lid', [(h, .049), (h + .025, .049)], 9, x, z, top='lid')
        g.box('label', x, .085, z + .0585, .055, .045, .004, 0)
    return g
@piece('kitchen', hangs=True, wood=0x7a4a2b, face=0xfff6e0, dark=0x2b2f38, red=0xc9382f, body=0xd9883a, tail=0x2f5d73, tail2=0x3f8a5a, beak=0xf2c14a)
def roosterclock():
    """A rooster whose belly is the clock."""
    g = kit.Piece(); disc(g, 'body', 0, .20, -.02, .19, .035, 18); disc(g, 'wood', 0, .20, .0151, .155, .01, 18); disc(g, 'face', 0, .20, .0252, .138, .004, 18)
    for i in range(12):
        t = i * PI / 6; w = .012 if i % 3 else .02
        with g.at(.118 * sin(t), .20 + .118 * cos(t), .0296, rz=-t): g.sheet('dark', 0, 0, 0, w * .5, w * 1.4)
    for t, l, w in ((-1.0, .07, .012), (1.05, .105, .008)):
        with g.at(0, .20, .031, rz=-t): g.sheet('dark', 0, l / 2, 0, w, l)
    poly(g, 'body', [(.05, .30), (.19, .25), (.21, .40), (.17, .47), (.10, .45), (.06, .38)], .0), poly(g, 'red', [(.10, .45), (.08, .52), (.12, .49), (.13, .54), (.16, .49), (.19, .52), (.17, .46)], .002)
    poly(g, 'beak', [(.20, .43), (.26, .405), (.205, .39)], .002); poly(g, 'red', [(.19, .385), (.215, .385), (.21, .34), (.195, .335)], .003); disc(g, 'dark', .165, .425, .003, .009, .003, 6)
    for k, (a, tip) in enumerate((('tail', (-.27, .46)), ('tail2', (-.25, .36)), ('tail', (-.27, .28)), ('tail2', (-.16, .50)))): poly(g, a, [(-.10, .32 - k * .02), (tip[0] - .02, tip[1] - .04), tip, (-.12, .26)], .001 + k * .001)
    for x in S: g.rod('beak', (x * .05, .03, 0), (x * .05, 0, .01), .008, 5)
    return g
@piece('kitchen', plate=0xf4efe2, rim=0x3f729b, rye=0x4a2f22, butter=0xf6e6a0, fish=0x9fb4c4, egg=0xfffaf0, yolk=0xf2b03a, dill=0x5d9a3f)
def sprats():
    """Sprat sandwiches: rye, butter, a sprat, half an egg and dill."""
    g = kit.Piece(); g.turned('plate', [(0, .09), (.012, .17), (.016, .175)], 16); g.turned('rim', [(.016, .175), (.013, .155)], 16); g.turned('plate', [(.013, .155), (.009, .001)], 16)
    for i in range(6):
        t = i * PI / 3 + .3; r = .098 if i else 0
        with g.at(r * sin(t), .010, r * cos(t), ry=t):
            g.box('rye', 0, .010, 0, .072, .018, .06, .004); g.box('butter', 0, .021, 0, .064, .005, .052, .002)
            with g.at(0, .027, 0): g.turned('egg', [(0, .021), (.006, .021)], 7, .008, 0, top='egg'); g.turned('yolk', [(.006, .011), (.010, .001)], 6, .008, 0)
            poly_ = [(-.034, .0285, .008), (-.01, .0295, .016), (.03, .0285, .014), (-.01, .0285, .005)]; g.flat('fish', poly_, (0, 1, 0)); g.leaf('dill', (-.01, .03, -.02), (.02, .045, -.012), .012, .005)
    return g
@piece('kitchen', shiny={'gold': 'steel'}, gold=0xd9a441, wood=0x5a3420, pot=0xfffaf0, rose=0xd9476a, tray=0x8f3a2f)
def samovar():
    """With a small teapot on top."""
    g = kit.Piece(); g.turned('tray', [(0, .17), (.012, .18)], 14, top='tray'); g.box('gold', 0, .03, 0, .16, .03, .16, .008)
    g.turned('gold', [(.045, .055), (.075, .035), (.10, .06), (.14, .115), (.26, .135), (.32, .115), (.335, .125), (.35, .09), (.375, .05), (.41, .05), (.42, .07), (.43, .07)], 12, top='gold')
    for x in S: g.rod('gold', (x * .125, .25, 0), (x * .175, .27, 0), .010, 5); g.rod('wood', (x * .175, .235, 0), (x * .175, .305, 0), .013, 6, True)
    g.rod('gold', (0, .13, .10), (0, .12, .185), .012, 6, True); g.rod('gold', (0, .12, .17), (0, .095, .17), .010, 5); g.box('wood', 0, .15, .165, .045, .012, .012, .003)
    g.turned('pot', [(.43, .035), (.45, .06), (.48, .062), (.505, .035), (.515, .012), (.53, .012)], 9, top='pot'); g.rod('pot', (.055, .46, 0), (.10, .50, 0), .009, 5); disc(g, 'rose', 0, .47, .058, .018, .006, 6)
    ring(g, 'pot', -.068, .475, 0, .022, .006, 7, 4)
    return g
@piece('kitchen', shiny={'bowl': 'glaze'}, bowl=0x3f729b, inner=0xf4efe2, orange=0xf0902f, apple=0xc9382f, pear=0xa8bf4a, banana=0xf2cf3a, stem=0x4a2f22, plum=0x5c3a6a)
def fruitbowl():
    g = kit.Piece(); g.turned('bowl', [(0, .06), (.02, .06), (.05, .12), (.10, .16)], 14); g.turned('inner', [(.10, .16), (.095, .152), (.055, .11)], 14)
    for a, x, y, z, r in (('orange', -.07, .10, .03, .045), ('apple', .04, .10, .07, .045), ('pear', .07, .10, -.04, .045), ('orange', -.02, .10, -.08, .043), ('plum', -.10, .10, -.04, .03), ('apple', 0, .145, 0, .043)): ball(g, a, x, y, z, r, 7, 4); g.rod('stem', (x, y + r * .8, z), (x + .006, y + r * 1.2, z), .003, 4)
    for k in range(2): path(g, 'banana', [(-.03 + k * .03, .165, -.1), (.03 + k * .03, .19, -.03), (.10 + k * .02, .175, .04)], .015, 5)
    return g

# ---------------------------------------------------------------------------------------------------------------- living
@piece('living', base=0x2b2f38, frame=0x3d5a4f, soft=0x4f7466, pillow=0xe0a63a, pillow2=0xf4efe2, throw=0xb5524a)
def cornersofa():
    """Two seats and a long one to lie on, at the left; 2.46 x 1.46."""
    g = kit.Piece()
    for x in (-1.12, -.4, 1.12):
        for z in (-.62, .05): g.rod('base', (x, 0, z), (x, .1, z), .022, 6)
    g.rod('base', (-1.12, 0, .62), (-1.12, .1, .62), .022, 6); g.rod('base', (-.45, 0, .62), (-.45, .1, .62), .022, 6)
    g.box('frame', 0, .20, -.29, 2.44, .20, .86, .03); g.box('frame', -.80, .20, .42, .84, .20, .60, .03); g.cushion('frame', 0, .52, -.62, 2.44, .56, .20, .07); g.cushion('frame', 1.13, .39, -.24, .18, .40, .92, .06)
    g.cushion('soft', -.79, .37, .16, .82, .17, 1.10, .05, .02, 'b')
    for i in range(2): g.cushion('soft', -.02 + i * .71, .37, -.16, .70, .17, .74, .05, .02, 'b')
    for x in (-.79, -.02, .69):
        with g.at(x, .62, -.45, rx=-.2): g.cushion('soft', 0, 0, 0, .68, .36, .16, .06, .02)
    with g.at(-.98, .60, -.27, rx=-.4, rz=.15): g.cushion('pillow', 0, 0, 0, .40, .38, .13, .06, .02)
    with g.at(.86, .59, -.29, rx=-.35, rz=-.2): g.cushion('pillow2', 0, 0, 0, .36, .34, .12, .055, .02)
    g.box('throw', -.79, .468, .48, .84, .02, .34, .006); g.box('throw', -.79, .35, .725, .60, .24, .015, .004)
    return g
@piece('living', cloth=0xe0622f, seam=0xb84a20)
def beanbag():
    """Someone has just got up from it."""
    g = kit.Piece(); g.turned('cloth', [(0, .34), (.06, .44), (.20, .46), (.32, .40), (.38, .30), (.35, .18), (.31, .001)], 14, 0, .02)
    with g.at(0, .40, -.24, rx=-.45): ball(g, 'cloth', 0, .05, 0, .27, 12, 5, 1.0, 1.15, .62)
    for t in (0, 2.1, 4.2): path(g, 'seam', [(.463 * sin(t), .13, .02 + .463 * cos(t)), (.455 * sin(t), .22, .02 + .455 * cos(t)), (.40 * sin(t), .33, .02 + .40 * cos(t))], .006, 4)
    return g
@piece('living', wood=0x8a5636, rail=0xa66e3e, seat=0xe9dcc6, plaid=0xb5524a, line=0xf2e6c8, green=0x3f7a5a)
def rocker():
    """A rocking chair with a checked rug over its back."""
    g = kit.Piece()
    for x in S:
        pts = [(x * .26, .30 - .30 * cos(t * .30) + .02 + (.0), .95 * sin(t * .30) + .02) for t in (-1.55, -1, -.5, 0, .5, 1, 1.5)]; path(g, 'wood', pts, .02, 6)
        g.rod('wood', (x * .26, .05, .24), (x * .25, .62, .20), .018, 6); g.rod('wood', (x * .26, .04, -.20), (x * .22, .44, -.20), .018, 6); g.box('rail', x * .26, .63, .0, .06, .025, .50, .010)
        g.rod('rail', (x * .20, .42, -.20), (x * .22, 1.08, -.36), .017, 6); g.rod('wood', (x * .23, .62, -.23), (x * .26, .62, -.18), .012, 5)
    g.box('rail', 0, .42, 0, .50, .035, .48, .012); g.cushion('seat', 0, .455, .01, .44, .05, .42, .02); g.box('rail', 0, 1.09, -.363, .52, .10, .03, .012)
    for i in range(5): g.rod('rail', (-.14 + i * .07, .43, -.21), (-.16 + i * .08, 1.06, -.355), .009, 5)
    with g.at(.03, .93, -.300, rx=-.24):
        g.box('plaid', 0, -.04, 0, .30, .44, .02, .006)
        for i in range(3): g.sheet('line', -.10 + i * .10, -.04, .0105, .016, .44); g.sheet('green', 0, .10 - i * .13, .0110, .30, .02)
    return g
@piece('living', stone=0xd8d0c0, stone2=0xc4baa8, brick=0x8f4a38, soot=0x2a2426, log=0x6a4326, cut=0xd9a878, fire=0xf28a2a, fire2=0xf9d05a, ember=0xd9402f, iron=0x2b2f38, vase=0x3f729b, clock=0xd9b45a, face=0xfffaf0)
def fireplace():
    """A stone fireplace 1.5 wide with a fire burning and things on its shelf."""
    g = kit.Piece(); g.box('stone2', 0, .04, .02, 1.48, .08, .46, .010)
    for x in S: g.box('stone', x * .56, .55, -.04, .32, .94, .32, .014); g.box('stone2', x * .56, .14, -.02, .36, .12, .35, .010); g.box('stone2', x * .56, .90, -.02, .36, .06, .35, .010)
    g.box('stone', 0, .90, -.04, .82, .24, .32, .010); g.box('stone2', 0, 1.06, -.01, 1.48, .08, .42, .014); g.plain('soot', 0, .43, -.185, .82, .70, .02, 'lrtbk')
    for x in S:
        g.mesh('brick', [((x * .40, .08, .10), (-x, 0, 0)), ((x * .40, .78, .10), (-x, 0, 0)), ((x * .40, .78, -.18), (-x, 0, 0)), ((x * .40, .08, -.18), (-x, 0, 0))], [(0, 1, 2, 3)])
        g.rod('iron', (x * .24, .08, .06), (x * .24, .26, .06), .012, 5, True)
    for x, y, z, t in ((0, .15, .0, .1), (-.02, .15, -.09, -.12), (.02, .245, -.04, .25)):
        with g.at(x, y, z, ry=t): g.rod('log', (-.25, 0, 0), (.25, 0, 0), .048, 7); g.rod('cut', (-.252, 0, 0), (-.25, 0, 0), .046, 7, True); g.rod('cut', (.25, 0, 0), (.252, 0, 0), .046, 7, True)
    g.box('ember', 0, .092, -.04, .5, .02, .2, .004)
    for x, h, z in ((-.15, .26, -.02), (-.05, .40, -.05), (.07, .33, -.01), (.17, .22, -.05), (.0, .24, .03)): poly(g, 'fire', [(-.065, 0), (.06, 0), (.045, h * .45), (.01, h), (-.05, h * .5)], z, .20, x); poly(g, 'fire2', [(-.03, 0), (.03, 0), (.02, h * .3), (.0, h * .62), (-.025, h * .32)], z + .006, .20, x)
    g.turned('vase', [(1.10, .035), (1.16, .06), (1.24, .03), (1.27, .04)], 9, -.52, 0); g.box('clock', .0, 1.19, 0, .20, .18, .09, .02); disc(g, 'face', 0, 1.20, .045, .065, .006, 12); disc(g, 'iron', 0, 1.20, .0512, .008, .003, 6)
    for x, h in ((.45, .16), (.53, .11)): g.turned('face', [(1.10, .022), (1.10 + h, .022)], 7, x, 0, top='face'); poly(g, 'fire', [(-.008, 0), (.008, 0), (0, .035)], 0, 1.10 + h, x)
    return g
@piece('living', shiny={'water': 'glass', 'deep': 'glass'}, wood=0x2f3a44, trim=0x1c2029, water=0x4fb3cf, deep=0x2f86ad, sand=0xe9d6a0, weed=0x3f9a55, weed2=0x2f7a48, rock=0x7a7f86, orange=0xf2832a, white=0xfffaf0, blue=0x3560c9, yellow=0xf6d23a, chest=0x8a5636, light=0xf2fbff)
def aquarium():
    """1.5 wide: a school of fish, weeds and a treasure chest."""
    g = kit.Piece(); g.box('wood', 0, .36, 0, 1.46, .72, .46, .010)
    for x in S: g.box('trim', x * .36, .36, .231, .70, .64, .008, .004); g.rod('light', (x * .05, .33, .245), (x * .05, .43, .245), .007, 5, True)
    g.box('trim', 0, 1.40, 0, 1.46, .09, .46, .010); g.box('trim', 0, .735, 0, 1.46, .035, .46, .004)
    for x in S: g.box('trim', x * .72, 1.05, .215, .02, .62, .03, .002)
    # The water is a box one looks into: its back and sides, lighter at the top.
    g.sheet('deep', 0, .93, -.21, 1.42, .36); g.sheet('water', 0, 1.23, -.21, 1.42, .25); g.sheet('light', 0, 1.347, -.205, 1.40, .02)
    for x in S:
        n = (-x, 0, 0); g.mesh('deep', [((x * .71, .75, -.21), n), ((x * .71, .75, .21), n), ((x * .71, 1.355, .21), n), ((x * .71, 1.355, -.21), n)], [(0, 1, 2, 3)]); g.mesh('water', [((x * .725, .75, -.22), (x, 0, 0)), ((x * .725, .75, .22), (x, 0, 0)), ((x * .725, 1.355, .22), (x, 0, 0)), ((x * .725, 1.355, -.22), (x, 0, 0))], [(0, 1, 2, 3)])
    g.sheet('water', 0, 1.05, -.2295, 1.44, .62, 'k'); g.box('sand', 0, .775, 0, 1.40, .05, .42, .008)
    for x, z, r in ((-.55, -.05, .07), (.62, .02, .06), (.52, -.1, .09)): ball(g, 'rock', x, .80, z, r, 7, 4, .8)
    for i, (x, z, h) in enumerate(((-.62, .05, .34), (-.40, -.12, .42), (-.34, -.05, .28), (.30, -.12, .36), (.38, -.06, .25), (.66, -.1, .40))):
        for k in range(3): g.leaf('weed' if (i + k) % 2 else 'weed2', (x, .79, z), (x + (k - 1) * .06, .79 + h * (1 - .15 * k), z + .02 * k), .035, .02)
    g.box('chest', .02, .835, .04, .16, .07, .10, .008)
    with g.at(.02, .88, -.005, rx=-.7): g.box('chest', 0, .01, .045, .16, .03, .10, .008)
    g.box('yellow', .02, .873, .04, .13, .012, .07, .004)
    def fish(x, y, z, s, a, b, d=1):
        ball(g, a, x, y, z, .055 * s, 8, 4, .72, 1.25, .45); g.flat(b, [(x - d * .055 * s, y, z), (x - d * .115 * s, y + .045 * s, z), (x - d * .095 * s, y, z), (x - d * .115 * s, y - .045 * s, z)], (0, 0, 1))
        g.sheet(b, x + d * .012 * s, y, z + .0245 * s, .014 * s, .055 * s); disc(g, 'trim', x + d * .045 * s, y + .010 * s, z + .013 * s, .006 * s, .006, 5)
    for x, y, z, s, a, b, d in ((-.45, 1.12, .08, 1.1, 'orange', 'white', 1), (-.20, 1.24, .02, .9, 'orange', 'white', 1), (.10, 1.10, .10, 1.2, 'blue', 'yellow', -1), (.42, 1.20, .05, 1.0, 'yellow', 'blue', -1), (.33, .98, .10, .7, 'orange', 'white', -1), (-.12, .98, .10, .75, 'yellow', 'white', 1), (.58, 1.05, .12, .6, 'blue', 'yellow', -1)): fish(x, y, z, s, a, b, d)
    return g
@piece('living', shiny={'vinyl': 'plastic'}, wood=0xa66e3e, plate=0xb4bfc7, vinyl=0x16181e, label=0xd9483b, arm=0xe4e9ec, dark=0x2b2f38, light=0xf2c14a)
def turntable():
    g = kit.Piece(); g.box('wood', 0, .055, 0, .46, .07, .36, .010); g.box('dark', 0, .093, 0, .44, .008, .34, .003); g.turned('plate', [(.097, .15), (.108, .15)], 20, -.05, 0, top='plate'); g.turned('vinyl', [(.109, .142), (.113, .142)], 20, -.05, 0, top='vinyl'); g.turned('label', [(.1135, .045), (.114, .045)], 12, -.05, 0, top='label')
    g.turned('arm', [(.097, .024), (.13, .020)], 8, .17, -.11, top='arm'); g.rod('arm', (.17, .13, -.11), (.15, .125, .06), .005, 5); g.rod('arm', (.15, .125, .06), (.055, .118, .09), .006, 5, True)
    for x in S:
        for z in S: g.turned('dark', [(0, .02), (.02, .016)], 6, x * .19, z * .14)
    for i in range(2): g.turned('plate', [(.097, .014), (.112, .012)], 7, .13 + i * .05, .14, top='plate')
    disc(g, 'light', .19, .055, .18, .007, .003, 6)
    return g
@piece('living', wood=0x7a4a2b, front=0x23262e, cone=0x3f4550, ring=0xd9a441, dust=0x16181e, leg=0x2b2f38)
def speaker():
    """A tall loudspeaker .4 x .36, 1.1 high."""
    g = kit.Piece(); g.box('wood', 0, .58, 0, .38, 1.02, .34, .014); g.box('front', 0, .58, .171, .33, .96, .012, .006); g.box('leg', 0, .035, 0, .34, .07, .30, .008)
    for y, r in ((.34, .135), (.68, .10), (.93, .05)):
        with g.at(0, y, .176, rx=PI / 2): g.turned('ring', [(0, r), (.012, r), (.012, r * .88)], 16); g.turned('cone', [(.012, r * .88), (.002, r * .35)], 16); g.turned('dust', [(.002, r * .35), (.012, r * .2), (.014, .001)], 10)
    return g
@piece('living', wood=0x9c5a34, dark=0x2b2f38, screen=0x7fc6b5, stripe=0xe06a3a, stripe2=0xf2c14a, stripe3=0x3f8fc9, knob=0xe9dcc6, metal=0xb4bfc7)
def retrotv():
    """A television from grandmother's best room, on thin legs, showing the test card."""
    g = kit.Piece(); legs(g, 'dark', .34, .14, .34, .010, .017, 6, .05); g.box('wood', 0, .63, 0, .92, .58, .44, .035); g.cushion('dark', -.10, .64, .20, .64, .50, .06, .05); g.cushion('screen', -.10, .64, .21, .58, .44, .06, .05, .012)
    for i, a in enumerate(('stripe', 'stripe2', 'knob', 'stripe3', 'dark')): g.sheet(a, -.30 + i * .10, .60, .2535, .10, .17)
    for i in range(2): disc(g, 'knob', .345, .79 - i * .11, .221, .036, .025, 10)
    for i in range(6): g.box('dark', .345, .58 - i * .03, .221, .11, .010, .006, 0)
    for x, t in ((-.03, -.5), (.03, .6)): g.rod('metal', (x, .92, -.05), (x + .42 * sin(t), .92 + .42 * cos(t), -.05), .006, 5, True)
    g.turned('dark', [(.915, .05), (.94, .03)], 8, 0, -.05, top='dark')
    return g
@piece('living', shiny={'side': 'enamel', 'glass': 'glass'}, side=0x5a2f8f, side2=0xf2c14a, dark=0x1c2029, glass=0x10203a, star=0xfffaf0, ship=0x72f6ad, foe=0xee5f69, foe2=0xf2c14a, head=0xf9d05a, red=0xd9402f, blue=0x3f8fc9, metal=0x9aa6af)
def arcade():
    """A game machine .74 x .86, 1.85 high. A scooter saves the galaxy."""
    g = kit.Piece(); side = [(-.42, 0), (.38, 0), (.38, .82), (.42, .92), (.40, .98), (.16, 1.10), (.02, 1.52), (.24, 1.62), (.24, 1.84), (-.42, 1.84)]
    for x in S:
        for s in S: g.flat('side', [(x * .35 + s * .02, y, z) for z, y in side], (s, 0, 0))
        g.flat('side2', [(x * .3702, y, z) for z, y in ((-.30, .1), (.0, .1), (.30, .9), (.05, .9))], (x, 0, 0)); g.flat('ship', [(x * .3702, y, z) for z, y in ((-.36, .1), (-.31, .1), (.04, .9), (-.01, .9))], (x, 0, 0))
        for (z0, y0), (z1, y1) in zip(side, side[1:]): n = (0, z0 - z1, y1 - y0) if y1 != y0 else (0, 1 if z1 < z0 else -1, 0); n = (0, -(z1 - z0), (y1 - y0)); g.mesh('dark', [((x * .33, y0, z0), n), ((x * .37, y0, z0), n), ((x * .37, y1, z1), n), ((x * .33, y1, z1), n)], [(0, 1, 2, 3)])
    g.plain('dark', 0, .92, -.40, .66, 1.82, .03, 'tb'); g.plain('dark', 0, .42, .34, .66, .80, .02, 'tb'); g.plain('dark', 0, 1.82, -.09, .66, .03, .62, 'lr')
    a = [(.36, .82), (.40, .94), (.14, 1.09)]; g.mesh('dark', [((-.33, .82, .36), (0, -.3, 1)), ((.33, .82, .36), (0, -.3, 1)), ((.33, .94, .40), (0, -.3, 1)), ((-.33, .94, .40), (0, -.3, 1))], [(0, 1, 2, 3)]); g.mesh('side', [((-.33, .94, .40), (0, 1, .5)), ((.33, .94, .40), (0, 1, .5)), ((.33, 1.08, .15), (0, 1, .5)), ((-.33, 1.08, .15), (0, 1, .5))], [(0, 1, 2, 3)])
    with g.at(0, 1.015, .27, rx=.51):
        g.turned('metal', [(0, .012), (.07, .010)], 6, -.18, 0); ball(g, 'red', -.18, .09, 0, .028, 8, 4)
        for i, c in enumerate(('red', 'side2', 'blue')): g.turned(c, [(0, .026), (.016, .022)], 9, .04 + i * .085, -.01 - (i % 2) * .03, top=c)
    with g.at(0, 1.32, .055, rx=-.32):
        g.sheet('glass', 0, 0, .012, .64, .46); w = [(-.26, .17), (.2, .05), (.05, .19), (-.1, .02), (.27, -.13), (-.24, -.09), (.13, -.05)]
        for x, y in w: g.sheet('star', x, y, .0135, .008, .008)
        for i in range(5):
            for j in range(2): x, y = -.2 + i * .1, .13 - j * .075; c = 'foe' if j else 'foe2'; g.sheet(c, x, y, .014, .045, .024); g.sheet(c, x - .017, y - .017, .014, .010, .014); g.sheet(c, x + .017, y - .017, .014, .010, .014); g.sheet('glass', x - .010, y + .002, .0145, .008, .008); g.sheet('glass', x + .010, y + .002, .0145, .008, .008)
        g.sheet('ship', .06, -.17, .014, .07, .010); g.sheet('ship', .09, -.145, .014, .008, .05); g.sheet('ship', .085, -.12, .014, .03, .008); g.sheet('star', .09, -.07, .014, .005, .03)
    g.plain('dark', 0, 1.56, .12, .66, .03, .24, 'lr'); g.box('head', 0, 1.73, .23, .66, .19, .03, .004); 
    for i, x in enumerate((-.22, -.11, 0, .11, .22)): g.sheet(('red', 'blue')[i % 2], x, 1.73, .2462, .07, .10 if i % 2 else .13)
    g.box('metal', 0, .45, .355, .22, .26, .014, .004); [g.box('red', x * .05, .50, .364, .03, .045, .006, .002) for x in S]
    return g
@piece('living', shiny={'body': 'glaze'}, body=0x16181e, key=0xfffaf0, black=0x101218, gold=0xd9b45a, sheet=0xfff6e0, ink=0x3a3f4a, stool=0x7a2430, felt=0x7a2430)
def piano():
    """An upright piano 1.46 wide with its stool."""
    g = kit.Piece(); g.box('body', 0, .62, -.28, 1.46, 1.16, .32, .012); g.box('body', 0, 1.215, -.27, 1.48, .035, .38, .010); g.box('body', 0, .66, .02, 1.42, .10, .32, .010); g.box('body', 0, .05, -.18, 1.46, .10, .5, .010)
    for x in S: g.box('body', x * .70, .74, .02, .06, .10, .34, .012); g.turned('body', [(.1, .035), (.35, .05), (.6, .035)], 8, x * .66, .12); g.rod('gold', (x * .40, .93, -.11), (x * .40, .93, -.05), .008, 5); g.turned('gold', [(.92, .022), (.97, .018)], 7, x * .40, -.05, top='gold'); g.turned('key', [(.97, .010), (1.06, .010)], 6, x * .40, -.05, top='key')
    g.box('felt', 0, .716, -.105, 1.33, .008, .02, 0); g.box('key', 0, .718, .035, 1.33, .02, .24, .004)
    for i in range(35): x = -.646 + i * .038; g.sheet('ink', x + .019 - .019, .7285, .035, .0025, .24, 't')
    for i in range(35):
        if i % 7 in (0, 1, 3, 4, 5): g.plain('black', -.627 + i * .038 + .0, .737, -.02, .02, .02, .13, 'b')
    with g.at(0, 1.02, -.10, rx=-.2): g.box('body', 0, -.09, .01, .7, .02, .05, .004); g.box('sheet', -.09, .02, .012, .17, .22, .004, 0); g.box('sheet', .09, .02, .012, .17, .22, .004, 0); [g.sheet('ink', x, .10 - i * .04, .0145, .13, .010) for x in (-.09, .09) for i in range(5)]
    for i in (-1, 0, 1): g.box('gold', i * .07, .06, .10, .035, .012, .09, .004)
    g.turned('body', [(0, .16), (.03, .15), (.05, .04), (.40, .035)], 9, 0, .30); g.turned('stool', [(.40, .15), (.42, .17), (.46, .17), (.475, .13)], 14, 0, .30, top='stool')
    return g
@piece('living', hangs=True, wood=0xc68b52, dark=0x6d4329, string=0xf4efe2, peg=0xe9dcc6, band=0xb5524a)
def kannel():
    """An old kannel with a woven band, played or not."""
    g = kit.Piece(); out = [(-.42, .05), (.40, .02), (.42, .10), (.10, .27), (-.30, .33), (-.44, .27)]
    poly(g, 'wood', out, .022); 
    for (x0, y0), (x1, y1) in zip(out, out[1:] + out[:1]): n = (y1 - y0, x0 - x1, 0); g.mesh('dark', [((x0, y0, -.025), n), ((x1, y1, -.025), n), ((x1, y1, .022), n), ((x0, y0, .022), n)], [(0, 1, 2, 3)])
    disc(g, 'dark', -.12, .17, .0225, .042, .002, 12)
    for i in range(9): g.rod('string', (-.39, .085 + i * .025, .034), (.36 - i * .035, .058 + i * .019, .034), .0022, 3); g.rod('peg', (-.395, .085 + i * .025, .02), (-.395, .085 + i * .025, .045), .006, 5, True)
    g.rod('dark', (-.38, .07, .03), (-.38, .30, .03), .006, 5); path(g, 'band', [(-.36, .31, 0), (-.12, .47, .0), (.0, .47, 0), (.28, .19, 0)], .011, 4)
    return g
@piece('living', fur=0xf2c46a, spot=0xa8622f, white=0xfff3da, hoof=0x4a2f22, eye=0x16181e, scarf=0xc9382f, scarf2=0xfffaf0)
def giraffe():
    """A plush giraffe that reaches almost to the ceiling."""
    g = kit.Piece(); 
    for x in S:
        for z, t in ((-.20, 0), (.20, .02)): g.rod('fur', (x * .115, .08, z + t), (x * .10, .82, z), .044, 7, r2=.062); g.turned('hoof', [(0, .058), (.08, .05)], 7, x * .115, z + t)
    ball(g, 'fur', 0, .93, 0, .24, 12, 6, .85, .85, 1.45); g.rod('fur', (0, .98, .20), (0, 1.86, .40), .105, 9, r2=.068); g.rod('spot', (0, 1.02, .09), (0, 1.90, .325), .022, 5)
    ball(g, 'fur', 0, 1.98, .44, .10, 10, 5, .95, .95, 1.15); ball(g, 'white', 0, 1.935, .545, .068, 9, 5, .85, 1, 1.1)
    for x in S:
        g.rod('spot', (x * .045, 2.05, .40), (x * .055, 2.18, .385), .012, 5); ball(g, 'spot', x * .055, 2.19, .385, .022, 6, 4); ball(g, 'eye', x * .082, 2.01, .50, .016, 6, 4); g.leaf('fur', (x * .085, 2.03, .38), (x * .21, 2.05, .35), .08, .02); ball(g, 'spot', x * .022, 1.95, .612, .008, 5, 3)
    for x, y, z, r in ((.196, .97, .1, .06), (.198, .90, -.10, .055), (-.196, .96, -.04, .065), (-.185, .90, .17, .05), (.15, 1.07, -.02, .05), (-.14, 1.08, .10, .05), (.10, 1.20, .27, .035), (-.098, 1.35, .30, .035), (.088, 1.52, .335, .03), (-.085, 1.68, .37, .028)): ball(g, 'spot', x * .97, y, z, r, 7, 4, 1, .35, 1)
    with g.at(0, 1.68, .36, rx=.22): g.turned('scarf', [(-.05, .10), (0, .115), (.05, .10)], 10)
    with g.at(.05, 1.55, .455, rx=.05, rz=.1): g.box('scarf', 0, 0, 0, .09, .26, .02, .006); g.sheet('scarf2', 0, -.07, .0105, .09, .03); g.sheet('scarf2', 0, .0, .0105, .09, .03)
    path(g, 'fur', [(0, .98, -.33), (0, .80, -.40)], .014, 5); ball(g, 'spot', 0, .76, -.405, .035, 6, 4, 1.4)
    return g
@piece('living', shiny={'glass': 'glass'}, rock=0x8f8a86, rock2=0xa8a29a, moss=0x6f8f3f, glass=0xb9dfe6, edge=0x7fb8c0)
def boulder():
    """A table: a glass plate on an erratic boulder, moss and all."""
    g = kit.Piece(); import random; r = random.Random(5); n, rows = 10, [(0, .30), (.10, .36), (.22, .33), (.33, .24), (.41, .14)]; pts = []
    for y, q in rows: pts.append([((q + r.uniform(-.05, .05)) * 1.25 * sin(2 * PI * i / n), y + (r.uniform(-.02, .02) if 0 < y < .41 else 0), (q + r.uniform(-.045, .045)) * .85 * cos(2 * PI * i / n)) for i in range(n)])
    from mathutils import Vector
    for k in range(len(rows) - 1):
        for i in range(n):
            j = (i + 1) % n
            for t in ((pts[k][i], pts[k][j], pts[k + 1][j]), (pts[k][i], pts[k + 1][j], pts[k + 1][i])):
                a, b, c = map(Vector, t); m = (b - a).cross(c - a); m = m if m.dot((a + b + c) / 3 - Vector((0, .15, 0))) > 0 else -m
                g.mesh('moss' if m.normalized().y > .55 and k > 0 and i % 3 == 0 else 'rock2' if (i + k) % 3 == 0 else 'rock', [(tuple(p), tuple(m)) for p in (a, b, c)], [(0, 1, 2)])
    g.flat('rock2', pts[-1], (0, 1, 0)); g.box('edge', 0, .435, 0, 1.24, .022, .74, .010, t='glass')
    return g
@piece('living', fur=0xe08a3a, dark=0xb8622a, white=0xfff3da, nose=0xd9707a, basket=0xb08a5a, cloth=0x3f729b)
def sleepcat():
    """A cat asleep in its basket. It does not wake up."""
    g = kit.Piece(); g.turned('basket', [(0, .17), (.03, .20), (.075, .215), (.085, .20)], 14); g.turned('cloth', [(.085, .20), (.05, .16), (.045, .001)], 14)
    for i in range(9):
        t = -1.2 + i * .52; r = .095; ball(g, 'fur' if i % 2 else 'dark', r * cos(t), .085 + .012 * sin(i * .36), r * sin(t) * .9, .062 - .003 * abs(i - 4), 8, 4)
    ball(g, 'fur', .06, .125, .09, .058, 9, 5, .85); ball(g, 'white', .075, .11, .135, .028, 7, 4, .8)
    ball(g, 'nose', .08, .118, .161, .006, 5, 3)
    for x in S: 
        c = .06 + x * .032; g.mesh('fur', [((c - .018, .165, .085), (0, .3, 1)), ((c + .018, .165, .085), (0, .3, 1)), ((c + x * .008, .205, .078), (0, .3, 1))], [(0, 1, 2)]); g.mesh('dark', [((c - .018, .165, .083), (0, .3, -1)), ((c + .018, .165, .083), (0, .3, -1)), ((c + x * .008, .205, .076), (0, .3, -1))], [(0, 1, 2)]); g.rod('dark', (c - .012, .131, .146 - abs(x) * .004), (c + .012, .131, .146 - abs(x) * .004), .003, 4)
    path(g, 'dark', [(-.09, .10, .08), (-.03, .115, .13), (.03, .10, .155)], .018, 6); ball(g, 'white', .035, .10, .157, .02, 6, 4)
    return g
@piece('living', hangs=True, shiny={'tile': 'chrome', 'tile2': 'chrome'}, tile=0xd9e6f2, tile2=0x9fb8d9, rose=0xf2a6c9, blue=0x8fd0f2, gold=0xf6dc8a, steel=0x9aa6af)
def discoball():
    g = kit.Piece(); r, n, k = .19, 14, 8; Y = .20
    for j in range(k):
        for i in range(n):
            a, b = PI * j / k, PI * (j + 1) / k; p, q = 2 * PI * i / n, 2 * PI * (i + 1) / n; m = lambda u, v: (r * sin(u) * sin(v), Y - r * cos(u), r * sin(u) * cos(v)); mid = m((a + b) / 2, (p + q) / 2); w = (mid[0], mid[1] - Y, mid[2]); c = ('tile', 'tile2', 'tile', 'rose', 'tile2', 'blue', 'tile', 'gold')[(i * 5 + j * 3) % 8]
            g.mesh(c, [(m(a, p), w), (m(a, q), w), (m(b, q), w), (m(b, p), w)], [(0, 1, 2, 3)])
    g.turned('steel', [(.385, .035), (.41, .03), (.42, .006), (.60, .006), (.60, .05), (.62, .05)], 8, top='steel')
    return g
@piece('living', hangs=True, wood=0x7a4a2b, felt=0x8a6248, felt2=0x6d4b36, snout=0xb08a6a, antler=0xe9d6b0, eye=0x16181e, white=0xfffaf0, tie=0xc9382f, dot=0xfffaf0)
def moose():
    """A moose of felt on a board: nobody was shot. In a bow tie."""
    g = kit.Piece(); disc(g, 'wood', 0, .25, -.245, .22, .03, 16); disc(g, 'felt2', 0, .25, -.216, .15, .02, 12)
    g.rod('felt2', (0, .23, -.20), (0, .34, .0), .11, 9, r2=.095); ball(g, 'felt', 0, .37, .03, .115, 10, 5, 1.0, .95, 1.1); ball(g, 'snout', 0, .30, .155, .092, 10, 5, .9, 1.05, .95)
    for x in S:
        ball(g, 'eye', x * .032, .325, .238, .012, 5, 3); ball(g, 'white', x * .062, .415, .115, .026, 7, 4); ball(g, 'eye', x * .062, .415, .138, .012, 6, 3); g.leaf('felt', (x * .09, .43, .0), (x * .22, .42, .02), .08, .02)
        with g.at(x * .06, .46, -.01, rz=-x * .25):
            g.rod('antler', (0, 0, 0), (x * .10, .06, 0), .02, 6); pts = [(.08, .03), (.30, .10), (.36, .25), (.31, .20), (.28, .31), (.24, .22), (.19, .32), (.17, .20), (.10, .24), (.12, .13)]
            for q in S: g.flat('antler', [(x * .09, .05, q * .012), *[(x * a, b, q * .012) for a, b in ((.30, .10), (.33, .17), (.20, .20), (.12, .15))]], (0, 0, q))
            for a, b, c, d in ((.31, .11, .40, .20), (.32, .17, .33, .31), (.25, .19, .24, .32), (.17, .18, .14, .29)): g.rod('antler', (x * a, b, 0), (x * c, d, 0), .018, 5, r2=.008)
    for x in S: g.mesh('tie', [((0, .20, .06), (0, 0, 1)), ((x * .10, .25, .06), (0, 0, 1)), ((x * .10, .14, .06), (0, 0, 1))], [(0, 1, 2)]); disc(g, 'dot', x * .07, .195, .061, .010, .002, 6)
    ball(g, 'tie', 0, .197, .06, .022, 6, 4)
    return g
@piece('living', hangs=True, shiny={'body': 'enamel'}, body=0x72f6ad, dark=0x1c2029, deck=0x3a3f4a, lamp=0xfff1c0, board=0x5a3420, rim=0xd9b45a, plate=0xd9b45a, ink=0x3a2a22)
def wallscooter():
    """The first scooter, retired with honours: on a board with a brass plate."""
    g = kit.Piece(); g.box('rim', 0, .68, -.115, 1.40, 1.36, .02, .006); g.box('board', 0, .68, -.105, 1.34, 1.30, .025, .006)
    with g.at(-.02, .13, .0): scooter(g)
    for x in (-.25, .28): g.box('rim', x, .22, -.06, .03, .05, .09, .004)
    g.box('plate', -.30, .10, -.088, .40, .09, .01, .003); [g.sheet('ink', -.30, .115 - i * .03, -.0825, .30 - i * .08, .010) for i in range(2)]
    return g
@piece('living', hangs=True, wood=0x7a4a2b, roof=0x5a3420, leaf=0x3f7a45, face=0xfff6e0, dark=0x2b2f38, door=0xc9382f, bird=0x3f8fc9, beak=0xf2c14a, gold=0xd9b45a)
def cuckoo():
    """A cuckoo clock. The cuckoo is late, as always."""
    g = kit.Piece(); g.box('wood', 0, .62, -.02, .30, .32, .14, .010)
    for x in S:
        with g.at(x * .098, .835, 0, rz=-x * .72): g.box('roof', 0, 0, 0, .29, .03, .20, .008)
        for k in range(3): g.leaf('leaf', (x * .155, .52 + k * .10, .055), (x * .215, .57 + k * .10, .06), .06, .01)
    poly(g, 'wood', [(-.15, .78), (.15, .78), (0, .91)], .049); disc(g, 'face', 0, .61, .051, .085, .008, 14); disc(g, 'gold', 0, .61, .0592, .012, .003, 6)
    for t, l in ((-.6, .045), (2.2, .068)):
        with g.at(0, .61, .061, rz=-t): g.sheet('dark', 0, l / 2, 0, .008, l)
    for i in range(12): t = i * PI / 6; g.sheet('dark', .07 * sin(t), .61 + .07 * cos(t), .0595, .007, .007)
    g.plain('dark', 0, .775, .046, .07, .08, .012, 'k')
    with g.at(.045, .775, .055, ry=.9): g.box('door', .02, 0, .0, .045, .08, .008, .002)
    ball(g, 'bird', 0, .775, .085, .024, 7, 4, .9, .9, 1.4); g.rod('beak', (0, .778, .115), (0, .775, .135), .007, 4, r2=.001); g.rod('dark', (0, .77, .05), (0, .77, .08), .006, 4)
    for x, h in ((-.06, .10), (.06, .22)): g.rod('gold', (x, h + .12, .02), (x, .46, .02), .003, 3); g.turned('roof', [(h, .012), (h + .03, .024), (h + .10, .022), (h + .125, .008)], 7, x, .02)
    g.rod('wood', (0, .28, -.03), (0, .46, -.03), .005, 4); disc(g, 'gold', 0, .27, -.035, .036, .008, 10)
    return g
@piece('living', shiny={'gold': 'steel', 'gold2': 'steel', 'stone': 'glaze'}, gold=0xe6b23a, gold2=0xc9922a, stone=0x23262e, trim=0x3a3f4a, plate=0xe6b23a, rope=0xa8322a, post=0xe6b23a, ink=0x3a2a22)
def goldscooter():
    """The golden scooter on its pedestal behind a red rope: why not."""
    g = kit.Piece(); g.box('trim', 0, .04, 0, 1.36, .08, .72, .012); g.box('stone', 0, .27, -.06, 1.16, .40, .42, .012); g.box('trim', 0, .49, -.06, 1.22, .05, .48, .012); g.box('plate', 0, .29, .153, .46, .16, .010, .004); [g.sheet('ink', 0, .325 - i * .035, .1585, .34 - i * .07, .012) for i in range(3)]
    with g.at(0, .515, -.06): scooter(g, 'gold', 'gold2', 'gold2', 'gold')
    for x in S: g.turned('post', [(.08, .06), (.10, .055), (.115, .014), (.58, .014)], 8, x * .60, .28); ball(g, 'post', x * .60, .60, .28, .028, 7, 4)
    path(g, 'rope', [(-.60 + 1.2 * i / 8, .56 - .16 * sin(PI * i / 8), .28) for i in range(9)], .018, 6)
    return g
@piece('living', shiny={'horn': 'steel', 'vinyl': 'plastic'}, wood=0x7a4a2b, trim=0x5a3420, horn=0xd9a441, inner=0x8f3a2f, vinyl=0x16181e, label=0x3f7a5a, steel=0xc9d0d6)
def gramophone():
    g = kit.Piece(); g.box('trim', 0, .015, 0, .38, .03, .38, .008); g.box('wood', 0, .09, 0, .34, .13, .34, .008); g.box('trim', 0, .16, 0, .37, .022, .37, .008); g.turned('vinyl', [(.172, .135), (.180, .135)], 18, 0, .01, top='vinyl'); g.turned('label', [(.1805, .042), (.181, .042)], 10, 0, .01, top='label')
    g.rod('steel', (.17, .10, .05), (.215, .10, .05), .007, 5); g.rod('steel', (.215, .10, .05), (.215, .05, .05), .007, 5); g.rod('wood', (.205, .05, .05), (.245, .05, .05), .011, 6, True)
    path(g, 'steel', [(-.04, .19, .06), (-.05, .215, -.06), (-.02, .22, -.15), (0, .30, -.165)], .012, 6)
    with g.at(0, .30, -.165, rx=.62): rows = [(0, .014), (.10, .022), (.20, .045), (.28, .09), (.33, .15), (.35, .20)]; g.turned('horn', rows, 12); g.turned('inner', [(y, r - .003) for y, r in reversed(rows)], 12)
    return g

# --------------------------------------------------------------------------------------------------------------- bedroom
@piece('bedroom', wood=0xc68b52, dark=0xa66e3e, sheet=0xf4efe2, duvet=0x3f729b, duvet2=0xd9705a, pillow=0xfffaf0, star=0xf6dc5a)
def bunk():
    """Two beds, one over the other, .98 x 1.96."""
    g = kit.Piece()
    for x in S:
        for z in S: g.box('wood', x * .45, .82, z * .945, .07, 1.64, .07, .010)
    for y, a in ((.34, 'duvet'), (1.18, 'duvet2')):
        for x in S: g.box('wood', x * .45, y, 0, .04, .14, 1.84, .008)
        for z in S: g.box('wood', 0, y, z * .945, .84, .14, .04, .008); g.box('wood', 0, y + .30, z * .945, .84, .06, .035, .008)
        g.cushion('sheet', 0, y + .09, 0, .84, .14, 1.82, .04); g.cushion('pillow', 0, y + .19, -.70, .58, .11, .34, .05, .015); g.cushion(a, 0, y + .155, .22, .86, .12, 1.38, .045, .012)
        for i in range(5): g.mesh('star', [((-.25 + (i % 3) * .25 + (i // 3) * .1 + .04 * sin(k * PI * .8), y + .2275, -.2 + i * .22 + .04 * cos(k * PI * .8)), (0, 1, 0)) for k in range(5)], [(0, 1, 2), (0, 2, 3), (0, 3, 4)])
    for z in (-.35, .35): g.box('wood', -.45, 1.46, z - .15 if z < 0 else z, .03, .06, .75 if z < 0 else .60, .008)
    g.box('wood', -.45, 1.46, -.3, .03, .06, 1.2, .008); g.box('wood', .45, 1.46, 0, .03, .06, 1.84, .008)
    for i in range(4): g.rod('dark', (.10, .46 + i * .24, .965), (.42, .46 + i * .24, .965), .016, 6)
    g.box('dark', .10, .80, .965, .035, 1.24, .03, .006)
    return g
@piece('bedroom', wood=0x5a2f24, gold=0xd9b45a, sheet=0xf4efe2, duvet=0x7a2430, fold=0xe0b96a, pillow=0xfffaf0, pillow2=0x7a2430, drape=0x9c2f3f, drape2=0x842636, top=0x842636)
def canopybed():
    """A bed for a manor: four posts, a red canopy with a fringe, drapes tied back. 1.9 x 2, 2.3 high."""
    g = kit.Piece(); X, Z = .90, .95
    for x in S:
        for z in S: g.turned('wood', [(0, .05), (.08, .055), (.12, .035), (.55, .045), (.62, .03), (1.5, .028), (2.10, .034)], 8, x * X, z * Z); ball(g, 'gold', x * X, 2.17, z * Z, .045, 7, 4)
        g.box('wood', x * .86, .30, 0, .05, .20, 1.86, .010)
    g.box('wood', 0, .75, -Z, 1.72, .75, .05, .02); g.box('gold', 0, 1.14, -Z, 1.0, .05, .06, .015); ball(g, 'gold', 0, 1.20, -Z, .07, 8, 4, .8, 1.3, .5); g.box('wood', 0, .32, Z, 1.72, .26, .05, .012)
    g.cushion('sheet', 0, .47, 0, 1.70, .22, 1.82, .05); g.cushion('duvet', 0, .58, .22, 1.74, .15, 1.38, .06, .015); g.cushion('fold', 0, .61, -.44, 1.75, .11, .22, .05)
    for x in S: g.cushion('pillow', x * .42, .64, -.72, .66, .15, .36, .06, .02)
    with g.at(0, .72, -.55, rx=-.5): g.cushion('pillow2', 0, 0, 0, .40, .30, .13, .055, .02)
    g.box('top', 0, 2.09, 0, 1.86, .03, 1.96, .006)
    for x in S:
        g.box('drape', x * .935, 2.02, 0, .02, .16, 1.94, .004); g.box('gold', x * .937, 1.93, 0, .022, .03, 1.94, .003)
        for z in S:
            for k in range(3): u = z * (Z - .07 - k * .055); g.rod('drape' if k % 2 else 'drape2', (x * .915, 2.0, u), (x * .915, 1.05, z * (Z - .05 - k * .02)), .036, 6, r2=.024); g.rod('drape' if k % 2 else 'drape2', (x * .915, 1.05, z * (Z - .05 - k * .02)), (x * .915, .35, z * (Z - .06 - k * .045)), .024, 6, r2=.042)
            g.box('gold', x * .915, 1.05, z * (Z - .07), .07, .04, .12, .01)
    for z in S: g.box('drape', 0, 2.02, z * .985, 1.86, .16, .02, .004); g.box('gold', 0, 1.93, z * .987, 1.86, .03, .022, .003)
    return g
@piece('bedroom', wood=0xe9dcc6, top=0xb4794a, knob=0x2b3140, leg=0xb4794a)
def nightstand():
    g = kit.Piece(); legs(g, 'leg', .17, .16, .16, .012, .02, 6, .015); g.box('wood', 0, .31, 0, .44, .32, .40, .010); g.box('top', 0, .485, 0, .47, .03, .43, .008)
    for i in range(2): g.box('wood', 0, .385 - i * .15, .204, .40, .135, .014, .006); disc(g, 'knob', 0, .385 - i * .15, .211, .014, .016, 7)
    return g
@piece('bedroom', wood=0x8a5636, front=0xa66e3e, steel=0xd9c08a, leg=0x5a3420, sock=0xe25a7f, sock2=0xf4efe2)
def dresser():
    """A chest of drawers 1.2 wide. A sock looks out."""
    g = kit.Piece(); legs(g, 'leg', .52, .18, .12, .018, .026, 6, .01); g.box('wood', 0, .45, 0, 1.18, .68, .46, .010); g.box('wood', 0, .795, 0, 1.22, .03, .49, .008)
    for i in range(3):
        for x in S: o = .012 if i == 1 and x > 0 else 0; g.box('front', x * .29, .67 - i * .215, .232 + o, .56, .195, .02 + o, .006); g.rod('steel', (x * .29 - .07, .67 - i * .215, .262 + o * 1.5), (x * .29 + .07, .67 - i * .215, .262 + o * 1.5), .008, 6, True)
    g.box('sock', .42, .53, .258, .06, .09, .010, .003); g.box('sock2', .42, .55, .2585, .062, .02, .0105, 0); g.box('sock', .445, .485, .259, .09, .035, .010, .003)
    return g
@piece('bedroom', wood=0xf4efe2, gold=0xd9b45a, mirror=0xbfdbe6, shine=0xdcecf2, bulb=0xfff1c0, seat=0xe79ab0, leg=0xd9b45a, rose=0xd9476a, bottle=0x8fb8d9, puff=0xffd9e4)
def vanity():
    """A dressing table with a mirror framed in bulbs, as in a theatre, and its stool."""
    g = kit.Piece(); legs(g, 'leg', .50, .10, .70, .012, .018, 6, .01)
    with g.at(0, 0, -.18): g.box('wood', 0, .73, 0, 1.14, .13, .40, .012); [g.box('wood', x * .28, .73, .204, .50, .09, .012, .005) for x in S]; [disc(g, 'gold', x * .28, .73, .21, .013, .014, 7) for x in S]; g.box('gold', 0, 1.18, -.155, .84, .74, .03, .012); g.box('wood', 0, 1.18, -.145, .80, .70, .035, .008); g.sheet('mirror', 0, 1.18, -.1265, .62, .54); g.flat('shine', [(-.2, .93, -.126), (-.08, .93, -.126), (.16, 1.43, -.126), (.04, 1.43, -.126)], (0, 0, 1))
    with g.at(0, 0, -.18):
        for i in range(5): ball(g, 'bulb', -.32 + i * .16, 1.49, -.115, .022, 6, 4)
        for i in range(4):
            for x in S: ball(g, 'bulb', x * .355, .96 + i * .135, -.115, .022, 6, 4)
        g.turned('bottle', [(.795, .025), (.85, .025), (.86, .008), (.88, .008)], 7, -.42, 0, top='gold'); g.turned('rose', [(.795, .012), (.85, .012), (.87, .004)], 6, -.33, .06, top='rose'); g.turned('gold', [(.795, .045), (.82, .045)], 9, .38, .02, top='puff'); ball(g, 'puff', .38, .835, .02, .03, 7, 4, .7)
    for x in S:
        for z in (.13, .35): g.rod('leg', (x * .16, 0, z), (x * .13, .40, z), .011, 5)
    g.cushion('seat', 0, .43, .24, .40, .09, .32, .04, .012)
    return g
@piece('bedroom', wood=0x4f8a7a, sheet=0xf4efe2, duvet=0xe0a63a, stripe=0xf4efe2, pillow=0xfffaf0)
def singlebed():
    """An iron-legged single bed .92 x 1.94, made up in stripes."""
    g = kit.Piece()
    for x in S:
        for z, h in ((-.94, .86), (.94, .55)): g.rod('wood', (x * .43, 0, z), (x * .43, h, z), .020, 7, True); ball(g, 'wood', x * .43, h + .015, z, .032, 7, 4)
        g.box('wood', x * .43, .28, 0, .035, .08, 1.86, .006)
    for z, h in ((-.94, .80), (.94, .50)):
        g.rod('wood', (-.43, h, z), (.43, h, z), .014, 6); g.rod('wood', (-.43, .30, z), (.43, .30, z), .014, 6); [g.rod('wood', (-.29 + i * .145, .30, z), (-.29 + i * .145, h, z), .009, 5) for i in range(5)]
    g.cushion('sheet', 0, .36, 0, .84, .17, 1.82, .045); g.cushion('pillow', 0, .48, -.70, .60, .12, .34, .05, .02); g.cushion('duvet', 0, .435, .20, .88, .13, 1.40, .05)
    for i in range(6): g.sheet('stripe', 0, .5007, -.34 + i * .22, .77, .05, 't')
    return g
@piece('bedroom', shiny={'body': 'enamel', 'glass': 'glass'}, body=0x2fa35a, dark=0x1c2029, white=0xfffaf0, glass=0x9fd0e0, tyre=0x23262e, hub=0xc9d0d6, light=0xfff1c0, red=0xd9402f, sign=0xf9d05a, ink=0x1c2029, sheet=0xf4efe2, duvet=0x3a3f4a, duvet2=0xf9d05a, pillow=0xfffaf0)
def taxibed():
    """A bed for a taxi driver to be: a green cab 1.06 x 2.3, the head under the roof sign."""
    g = kit.Piece()
    for x in S:
        g.cushion('body', x * .49, .36, 0, .09, .36, 2.20, .035); 
        for z in (-.68, .68):
            with g.at(x * .505, .20, z, rz=-x * PI / 2): g.turned('tyre', [(-.03, .19), (.02, .20), (.035, .17)], 14, bottom='tyre'); g.turned('hub', [(.035, .17), (.035, .11), (.045, .10)], 12, top='hub')
        for i in range(8): g.mesh('white' if i % 2 else 'ink', [((x * .5355, .40, -.42 + i * .105), (x, 0, 0)), ((x * .5355, .40, -.42 + (i + 1) * .105), (x, 0, 0)), ((x * .5355, .45, -.42 + (i + 1) * .105), (x, 0, 0)), ((x * .5355, .45, -.42 + i * .105), (x, 0, 0))], [(0, 1, 2, 3)])
        disc(g, 'light', x * .36, .42, 1.135, .075, .025, 12); ball(g, 'red', x * .36, .42, -1.13, .05, 7, 4)
    g.cushion('body', 0, .34, 1.06, 1.04, .34, .16, .06); g.box('dark', 0, .33, 1.142, .42, .10, .012, .004); [g.box('hub', 0, .30 + i * .03, 1.15, .40, .010, .008, .002) for i in range(3)]; g.box('hub', 0, .20, 1.13, 1.0, .06, .06, .02)
    g.cushion('body', 0, .60, -1.06, 1.04, .84, .12, .06); g.sheet('glass', 0, .80, -.9985, .74, .24); g.box('sign', 0, 1.09, -1.06, .42, .14, .12, .02)
    for i, (x, w, h, y) in enumerate(((-.13, .07, .015, .035), (-.13, .015, .08, 0), (-.045, .015, .08, 0), (-.005, .015, .08, 0), (-.025, .04, .015, 0), (.055, .015, .08, 0), (.085, .05, .015, .02), (.085, .05, .015, -.02))): g.sheet('ink', x + .01, 1.09 + y, -.9992, w, h)
    g.cushion('sheet', 0, .37, -.03, .88, .20, 2.0, .045); g.cushion('pillow', 0, .51, -.74, .62, .13, .36, .05, .02); g.cushion('duvet', 0, .46, .24, .89, .13, 1.44, .05)
    for i in range(4):
        for j in range(3): g.sheet('duvet2', -.27 + i * .18, .5257, .36 + j * .18, .09, .09, 't') if (i + j) % 2 else None
    return g
@piece('bedroom', wood=0xb4794a, dark=0x8a5636, cloth=0xf2e0b8, stripe=0x2f7d8c, stripe2=0xd9705a, rope=0xe9dcc6, pillow=0xd9705a)
def hammock():
    """A hammock on its own stand, 2.4 x .9, for the lounge or the terrace."""
    g = kit.Piece(); 
    for z in S: g.rod('dark', (-.85, .03, z * .40), (-.85, .03, 0), .025, 6, True)
    for x in S: g.box('dark', x * .72, .03, 0, .08, .06, .86, .012); g.rod('wood', (x * .55, .06, 0), (x * 1.16, 1.10, 0), .036, 8, True); g.rod('wood', (x * .72, .05, 0), (x * .85, .56, 0), .028, 6)
    g.box('wood', 0, .075, 0, 1.6, .05, .08, .012); n, m = 10, 6; P = lambda u, v: (-.92 + 1.84 * u, .92 - .50 * sin(PI * u) + (abs(v - .5) * 2) ** 2 * .20 * sin(PI * u), (v - .5) * .84 * (.35 + .65 * sin(PI * u)))
    for i in range(n):
        a = ('cloth', 'stripe', 'cloth', 'stripe2', 'cloth')[i % 5]
        for j in range(m):
            p = [P(i / n, j / m), P((i + 1) / n, j / m), P((i + 1) / n, (j + 1) / m), P(i / n, (j + 1) / m)]
            for s in S: g.mesh(a, [((q[0], q[1] + s * .004, q[2]), (0, s, -s * (j / m - .42) * .9)) for q in p], [(0, 1, 2, 3)])
    for x in S:
        for j in range(5): p = P(0 if x < 0 else 1, j / 4); g.rod('rope', (x * 1.13, 1.07, 0), p, .005, 4)
    with g.at(-.52, .63, 0, rz=-.45): g.cushion('pillow', 0, 0, 0, .28, .10, .42, .045, .015)
    return g
@piece('bedroom', fur=0xb07a48, light=0xe9c896, eye=0x16181e, bow=0xc9382f, patch=0x3f729b)
def bigbear():
    """A teddy bear 1.3 high, sitting: a hug for a grown-up."""
    g = kit.Piece(); ball(g, 'fur', 0, .42, -.05, .36, 14, 7, 1.12, 1, .92); ball(g, 'light', 0, .42, .11, .25, 12, 6, 1.12, .95, .8); ball(g, 'fur', 0, .98, .0, .26, 14, 7, .94, 1.08, .96); ball(g, 'light', 0, .91, .19, .115, 10, 5, .8, 1.1, .85); ball(g, 'eye', 0, .95, .283, .032, 7, 4, .75, 1.2)
    for x in S:
        ball(g, 'eye', x * .10, 1.045, .222, .023, 7, 4); ball(g, 'fur', x * .21, 1.20, -.02, .092, 9, 5, 1, 1, .6); ball(g, 'light', x * .21, 1.20, .022, .058, 8, 4, 1, 1, .5)
        with g.at(x * .21, .14, .25, rx=1.25, rz=-x * .25): g.cushion('fur', 0, 0, 0, .23, .44, .23, .11)
        with g.at(x * .27, .15, .455, ry=x * .2): ball(g, 'fur', 0, .0, 0, .135, 10, 5, 1.15, 1, .55); ball(g, 'light', 0, 0, .045, .085, 9, 4, 1.15, 1, .5)
        with g.at(x * .36, .56, .09, rx=-.55, rz=x * .42): g.cushion('fur', 0, 0, 0, .18, .44, .18, .085)
        g.mesh('bow', [((0, .73, .25), (0, 0, 1)), ((x * .15, .80, .245), (0, 0, 1)), ((x * .15, .66, .245), (0, 0, 1))], [(0, 1, 2)])
    ball(g, 'bow', 0, .73, .25, .035, 7, 4); g.box('patch', .17, .30, .272, .11, .10, .012, .004)
    return g
@piece('bedroom', wood=0x7a4a2b, dark=0x5a3420, robe=0x8fb8d9, robe2=0x6f9cc4, hat=0xd9b36a, band=0xc9382f, umbrella=0x2b3140)
def coatrack():
    """A coat stand with a dressing gown, a straw hat and an umbrella."""
    g = kit.Piece(); g.turned('dark', [(0, .20), (.03, .20), (.05, .06), (.07, .025)], 12); g.rod('wood', (0, .06, 0), (0, 1.78, 0), .022, 8, r2=.018); ball(g, 'dark', 0, 1.80, 0, .034, 7, 4)
    for i in range(4): t = i * PI / 2 + .4; path(g, 'dark', [(.015 * sin(t), 1.60, .015 * cos(t)), (.12 * sin(t), 1.58, .12 * cos(t)), (.16 * sin(t), 1.68, .16 * cos(t))], .010, 5)
    with g.at(.14, 0, .06, ry=.4): g.turned('robe', [(.62, .15), (.75, .135), (1.15, .095), (1.30, .115), (1.50, .075), (1.62, .03)], 9); g.turned('robe2', [(1.13, .102), (1.19, .102)], 9); [g.rod('robe', (x * .09, 1.45, .02), (x * .17, 1.0, .05), .045, 6, True, r2=.055) for x in S]
    with g.at(-.10, 1.69, .10, rz=.35): g.turned('hat', [(0, .15), (.012, .15), (.014, .075), (.08, .068), (.095, .04)], 12, top='hat', bottom='hat'); g.turned('band', [(.016, .078), (.036, .077)], 12)
    g.rod('umbrella', (-.16, .04, -.05), (-.10, .72, -.02), .010, 5, r2=.032); path(g, 'dark', [(-.10, .72, -.02), (-.095, .82, -.018), (-.07, .85, -.01), (-.05, .82, 0)], .010, 5)
    return g
@piece('bedroom', shiny={'glass': 'glass'}, metal=0xb4bfc7, glass=0x7a2fa8, blob=0xff7ac0, blob2=0xffc04a, cap=0xb4bfc7)
def lavalamp():
    g = kit.Piece(); g.turned('metal', [(0, .075), (.02, .075), (.10, .040), (.115, .045)], 12); g.turned('glass', [(.115, .044), (.18, .060), (.30, .046), (.39, .030)], 12); g.turned('cap', [(.39, .032), (.43, .026), (.445, .012)], 10, top='cap')
    for t, y, r, a in ((0, .17, .030, 'blob'), (.9, .23, .024, 'blob2'), (-.8, .25, .022, 'blob'), (.2, .305, .020, 'blob'), (2.6, .19, .030, 'blob2'), (3.6, .28, .022, 'blob'), (-1.8, .20, .024, 'blob')): R = .046 - abs(y - .2) * .09; ball(g, a, R * sin(t), y, R * cos(t), r, 7, 4, 1.25, .8, .8)
    return g
@piece('bedroom', white=0xfffaf0, red=0xc9382f, rock=0x7a7f86, dark=0x2b2f38, light=0xfff1a8, door=0x3f729b, sea=0x4f9ac0)
def lighthouse():
    """A floor lamp for the coast: a red and white lighthouse 1.5 high on its rock."""
    g = kit.Piece(); g.turned('sea', [(0, .24), (.02, .24)], 14, top='sea'); ball(g, 'rock', 0, .10, 0, .18, 9, 5, .55); ball(g, 'rock', .12, .07, .08, .08, 7, 4, .8)
    rows = [(.12 + i * .2, .125 - i * .0105) for i in range(6)]
    for i in range(5): g.turned('red' if i % 2 else 'white', [rows[i], rows[i + 1]], 14)
    y = 1.12; g.turned('dark', [(y, .07), (y + .01, .11), (y + .03, .11)], 14, top='dark'); [g.rod('dark', (.10 * sin(t * PI / 4), y + .03, .10 * cos(t * PI / 4)), (.10 * sin(t * PI / 4), y + .09, .10 * cos(t * PI / 4)), .004, 4) for t in range(8)]
    with g.at(0, y + .09, 0, rx=PI / 2): ring(g, 'dark', 0, 0, 0, .10, .005, 12, 4)
    g.turned('light', [(y + .03, .062), (y + .19, .062)], 10); [g.rod('dark', (.064 * sin(t * PI / 3), y + .03, .064 * cos(t * PI / 3)), (.064 * sin(t * PI / 3), y + .19, .064 * cos(t * PI / 3)), .005, 4) for t in range(6)]
    g.turned('red', [(y + .19, .085), (y + .28, .02), (y + .30, .02)], 12, top='red'); ball(g, 'dark', 0, y + .32, 0, .018, 6, 4); g.box('door', 0, .21, .118, .055, .10, .02, .004); [g.box('dark', 0, v, .115 - v * .045, .03, .045, .02, .003) for v in (.52, .84)]
    return g

# -------------------------------------------------------------------------------------------------------------- bathroom
def bowl(g, a, inner, pts, wide, deep, n=16):
    """An oval vessel: pts (y, r) outside from below, then the inside back down."""
    with g.at(0, 0, 0, s=(wide, 1, deep)): g.turned(a, pts, n); r = pts[-1]; g.turned(inner, [r, (r[0], r[1] - .07), (r[0] - .10, r[1] - .10), (pts[0][0] + .12, r[1] - .20), (pts[0][0] + .10, .001)], n)
@piece('bath', shiny={'body': 'glaze', 'inner': 'glaze', 'water': 'glass'}, body=0xf4f7f8, inner=0xe4ecef, water=0x8fd0dc, foam=0xffffff, steel=0xb4bfc7, duck=0xf6d23a, beak=0xf0902f, dark=0x2b2f38)
def bathtub():
    """1.7 x .78, full of foam, with a small duck in it."""
    g = kit.Piece(); g.cushion('body', 0, .28, 0, 1.70, .56, .78, .10, 0, 't'); g.sheet('inner', 0, .5505, 0, 1.56, .64, 't'); g.sheet('water', 0, .552, 0, 1.42, .52, 't')
    for x, z, r in ((-.52, .08, .13), (-.38, -.10, .15), (-.60, -.08, .10), (-.22, .12, .12), (-.10, -.12, .11), (.04, .06, .09)): ball(g, 'foam', x, .555, z, r, 8, 4, .6)
    ball(g, 'duck', .38, .585, .04, .06, 8, 4, .8, 1.2); ball(g, 'duck', .43, .655, .04, .036, 7, 4); g.rod('beak', (.46, .65, .04), (.49, .647, .04), .012, 4, r2=.006); g.box('dark', .455, .665, .062, .008, .010, .006, 0)
    g.rod('steel', (.74, .54, 0), (.74, .74, 0), .020, 7, True); g.rod('steel', (.74, .72, 0), (.60, .70, 0), .015, 6, True)
    for z in S: g.turned('steel', [(.55, .022), (.60, .022)], 7, .74, z * .10, top='steel')
    return g
@piece('bath', shiny={'gold': 'steel', 'inner': 'glaze', 'water': 'glass'}, gold=0xe6b23a, inner=0xfffaf0, water=0x8fd0dc, petal=0xd9476a, foot=0xc9922a)
def goldtub():
    """A gilded bath on lion's paws, with rose petals on the water."""
    g = kit.Piece()
    with g.at(0, 0, 0, s=(1.18, 1, .56)): g.turned('gold', [(.14, .30), (.18, .44), (.34, .60), (.56, .70), (.62, .74), (.64, .72)], 20); g.turned('inner', [(.64, .72), (.62, .67), (.54, .645)], 20); g.turned('water', [(.545, .65), (.546, .001)], 20)
    for x in S:
        for z in S: g.turned('foot', [(0, .05), (.05, .055), (.12, .035), (.20, .05)], 7, x * .50, z * .22)
    for i in range(14): t = i * 2.4; r = .10 + .036 * i; g.leaf('petal', (r * 1.15 * sin(t), .552, r * .52 * cos(t)), (r * 1.15 * sin(t) + .05, .553, r * .52 * cos(t) + .02), .045, .004)
    g.rod('foot', (.86, 0, 0), (.86, .86, 0), .018, 7); path(g, 'foot', [(.86, .85, 0), (.80, .92, 0), (.68, .90, 0), (.66, .82, 0)], .016, 6)
    for z in S: g.rod('foot', (.86, .78, 0), (.86, .80, z * .08), .012, 5, True)
    return g
@piece('bath', shiny={'glass': 'glass', 'tray': 'glaze'}, tray=0xf4f7f8, steel=0xb4bfc7, tile=0x7fb8c0, tile2=0x9acad0, glass=0xd3edf2, head=0xc9d0d6, soap=0xe25a7f, soap2=0xf2c14a)
def shower():
    """.92 x .92, tiles at the back, a frame of glass, a rain shower."""
    g = kit.Piece(); g.box('tray', 0, .05, 0, .92, .10, .92, .015); g.box('tile', 0, 1.10, -.44, .92, 2.0, .03, 0); g.box('tile', -.44, 1.10, 0, .03, 2.0, .90, 0)
    for i in range(9):
        for j in range(4):
            if (i + j) % 2: g.sheet('tile2', -.32 + j * .22, .22 + i * .22, -.4245, .21, .21)
    for x, z in ((.445, .445), (.445, -.43), (-.43, .445)): g.box('steel', x, 1.08, z, .025, 1.96, .025, .003)
    for y in (.13, 2.05): g.box('steel', 0, y, .445, .88, .025, .025, .003); g.box('steel', .445, y, 0, .025, .025, .88, .003)
    for x0 in (-.2, .12): g.flat('glass', [(x0, .5, .446), (x0 + .05, .5, .446), (x0 + .25, 1.6, .446), (x0 + .20, 1.6, .446)], (0, 0, 1)); g.flat('glass', [(.446, .5, -x0), (.446, .5, -x0 - .05), (.446, 1.6, -x0 - .25), (.446, 1.6, -x0 - .20)], (1, 0, 0))
    g.rod('head', (-.1, 1.0, -.40), (-.1, 2.0, -.40), .014, 6); g.rod('head', (-.1, 2.0, -.40), (-.1, 1.98, -.10), .012, 6); g.turned('head', [(1.95, .13), (1.97, .13), (1.99, .03)], 14, -.1, -.10, top='head', bottom='head'); g.box('head', -.1, 1.05, -.40, .16, .06, .05, .012)
    g.box('steel', .22, 1.15, -.38, .24, .015, .09, .003); g.box('soap', .16, 1.225, -.38, .05, .13, .05, .012); g.box('soap2', .24, 1.21, -.38, .05, .10, .05, .012); g.rod('head', (.12, .95, .455), (.12, 1.2, .455), .010, 5, True)
    return g
def seat(g, a, lid, metal):
    """A toilet with a cistern; its colours are named by the caller."""
    with g.at(0, 0, .06, s=(.86, 1, 1.12)): g.turned(a, [(0, .14), (.05, .13), (.18, .12), (.32, .18), (.40, .215)], 14); g.turned(lid, [(.40, .225), (.425, .225), (.43, .20)], 14); g.turned(lid, [(.43, .20), (.431, .001)], 14)
    g.box(a, 0, .20, -.17, .24, .40, .20, .03); g.cushion(a, 0, .60, -.27, .42, .38, .17, .035); g.box(lid, 0, .80, -.27, .44, .03, .19, .010); g.turned(metal, [(.815, .025), (.825, .022)], 8, 0, -.27, top=metal)
@piece('bath', shiny={'body': 'glaze', 'lid': 'glaze'}, body=0xf7fafb, lid=0xe9eff1, steel=0xb4bfc7, paper=0xfffdf6, core=0xc68b52, dark=0x3a3f4a)
def toilet():
    """With a stand for the paper, unrolled the right way."""
    g = kit.Piece(); seat(g, 'body', 'lid', 'steel'); g.turned('dark', [(0, .07), (.015, .07)], 9, .33, .10, top='dark'); g.rod('dark', (.33, .01, .10), (.33, .62, .10), .008, 5); g.rod('dark', (.33, .60, .10), (.33, .60, .23), .008, 5)
    with g.at(.33, .60, .17, rx=PI / 2): g.turned('paper', [(-.05, .055), (.05, .055)], 12, top='paper', bottom='paper'); g.turned('core', [(.0502, .02), (.0503, .001)], 8)
    g.box('paper', .385, .54, .17, .003, .12, .10, 0)
    return g
@piece('bath', shiny={'gold': 'steel', 'gold2': 'steel'}, gold=0xe6b23a, gold2=0xf0c85a, jewel=0xd9304a, jewel2=0x3560c9, velvet=0x7a2430, stone=0x23262e)
def goldtoilet():
    """A throne. On a step."""
    g = kit.Piece(); g.box('stone', 0, .04, .02, .72, .08, .86, .012); g.sheet('velvet', 0, .0805, .02, .60, .76, 't')
    with g.at(0, .08, 0): seat(g, 'gold', 'gold2', 'jewel')
    for i, (x, h) in enumerate(((-.17, .10), (-.085, .15), (0, .20), (.085, .15), (.17, .10))): g.rod('gold2', (x, .89, -.27), (x * 1.12, .89 + h, -.27), .022, 5, r2=.004); ball(g, 'jewel' if i % 2 else 'jewel2', x * 1.14, .90 + h, -.27, .018, 6, 4)
    for x in S: ball(g, 'jewel2', x * .13, .70, -.18, .016, 6, 4)
    return g
@piece('bath', shiny={'basin': 'glaze'}, body=0x5b8f8a, door=0x6fa39d, basin=0xf7fafb, steel=0xc9d0d6, brush=0xe25a7f, brush2=0x3f8fc9, glass=0xbfe0e8, soap=0xf6dc8a, dark=0x2b2f38)
def sink():
    """A basin on a cabinet with two toothbrushes."""
    g = kit.Piece(); g.box('dark', 0, .04, -.02, .70, .08, .38, .004); g.box('body', 0, .42, -.01, .78, .70, .44, .008)
    for x in S: g.box('door', x * .19, .42, .213, .36, .62, .016, .006); g.rod('steel', (x * .04, .40, .235), (x * .04, .52, .235), .007, 5, True)
    g.box('basin', 0, .815, 0, .84, .09, .50, .02); g.sheet('glass', 0, .8605, .04, .50, .28, 't'); g.rod('steel', (0, .86, -.18), (0, 1.02, -.18), .016, 7, True); g.rod('steel', (0, 1.0, -.18), (0, .98, -.04), .012, 6, True)
    g.turned('glass', [(.86, .032), (.95, .036)], 8, -.32, -.12); g.rod('brush', (-.33, .88, -.12), (-.36, 1.05, -.10), .006, 4, True); g.rod('brush2', (-.31, .88, -.12), (-.28, 1.05, -.13), .006, 4, True); g.box('soap', .32, .875, -.05, .09, .03, .06, .012)
    return g
@piece('bath', shiny={'body': 'enamel', 'glass': 'glass'}, body=0xf4f7f8, ring=0xb4bfc7, glass=0x24485a, sock=0xe25a7f, sock2=0xf2c14a, sock3=0x4f9a4a, panel=0xd8dde0, dark=0x2b2f38, light=0x7fe0b0)
def washer():
    """A washing machine at work: it eats one sock a week."""
    g = kit.Piece(); g.box('body', 0, .44, 0, .60, .84, .56, .014); g.box('dark', 0, .015, 0, .54, .03, .50, 0); g.box('panel', 0, .79, .283, .58, .11, .008, .003); g.box('dark', -.18, .79, .288, .17, .07, .006, .002); disc(g, 'ring', .12, .79, .288, .032, .02, 10); disc(g, 'light', .22, .79, .288, .010, .004, 6)
    with g.at(0, .42, .28, rx=PI / 2): g.turned('ring', [(0, .215), (.025, .21), (.03, .165)], 20); g.turned('glass', [(.03, .165), (.018, .001)], 20)
    for a, x, y, t in (('sock', -.05, .37, .5), ('sock2', .06, .35, -.6), ('sock3', .02, .45, 1.2)):
        with g.at(x, y, .306, rz=t): g.box(a, 0, 0, 0, .05, .12, .012, .010); g.box(a, .025, -.05, 0, .09, .045, .012, .010)
    return g
@piece('bath', shiny={'body': 'plastic', 'beak': 'plastic'}, body=0xf6d23a, beak=0xf0802a, eye=0x16181e, white=0xffffff)
def bigduck():
    """A rubber duck, 1.05 high. No bath is big enough for it."""
    g = kit.Piece(); ball(g, 'body', 0, .34, 0, .40, 16, 8, .84, .95, 1.18); ball(g, 'body', 0, .80, .16, .245, 14, 7, 1, 1, 1); g.rod('body', (0, .42, -.36), (0, .62, -.54), .15, 9, r2=.03)
    for x in S:
        ball(g, 'body', x * .33, .40, -.04, .22, 10, 5, .8, .45, 1.2); ball(g, 'white', x * .10, .86, .355, .052, 8, 4, 1.2, 1, .6); ball(g, 'eye', x * .10, .86, .388, .028, 7, 4, 1.2, 1, .5)
    ball(g, 'beak', 0, .765, .42, .10, 10, 5, .45, 1.15, 1.1); ball(g, 'beak', 0, .725, .40, .08, 8, 4, .35, 1.0, 1.0)
    return g
@piece('bath', hangs=True, steel=0xc9d0d6, towel=0x2f7d8c, towel2=0xd9705a, stripe=0xfffaf0)
def towelrail():
    g = kit.Piece()
    for x in S: g.rod('steel', (x * .26, 0, 0), (x * .26, 1.10, 0), .014, 6, True); [g.rod('steel', (x * .26, y, -.055), (x * .26, y, 0), .010, 5) for y in (.12, .98)]
    for i in range(7): g.rod('steel', (-.26, .10 + i * .15, 0), (.26, .10 + i * .15, 0), .009, 5)
    for a, x, y, h, w in (('towel', -.09, .72, .42, .26), ('towel2', .12, .30, .24, .22)): g.box(a, x, y, .022, w, h, .016, .006); g.box(a, x, y + h / 2, 0, w, .025, .055, .010); g.sheet('stripe', x, y - h / 2 + .05, .0305, w - .01, .025)
    return g
@piece('bath', wood=0xc68b52, hoop=0x8a5636, water=0x7fb8c0, leaf=0x5d9a3f, leaf2=0x7fae52, stick=0x8a5636, steel=0xb4bfc7)
def saunabucket():
    """A bucket, a ladle and a birch whisk for the sauna."""
    g = kit.Piece(); g.turned('wood', [(0, .12), (.22, .15), (.225, .135)], 12, -.08, 0); g.turned('water', [(.19, .135), (.191, .001)], 12, -.08, 0)
    for y in (.05, .16): g.turned('hoop', [(y, .127 + y * .13), (y + .025, .131 + y * .13)], 12, -.08, 0)
    path(g, 'hoop', [(-.22, .21, 0), (-.20, .34, 0), (-.08, .40, 0), (.04, .34, 0), (.06, .21, 0)], .010, 5); g.rod('stick', (-.04, .20, .03), (.10, .46, .10), .010, 5, True); g.turned('steel', [(.14, .035), (.17, .05)], 8, -.05, .02)
    g.rod('stick', (.17, .03, .02), (.24, .05, .10), .018, 6, True)
    for i in range(16): t = i * .4; q = .03 + (i % 4) * .025; g.leaf('leaf' if i % 2 else 'leaf2', (.20, .05, .04), (.13 + .10 * cos(t) + .02, .05 + abs(sin(t)) * .10, -.10 - q), .055, .02)
    return g
@piece('bath', body=0x2b3140, glass=0xc9e0e6, ink=0xd9304a, foot=0xfffaf0)
def scale():
    """The scales. They lie, says everybody: "liiga palju"."""
    g = kit.Piece(); g.box('body', 0, .03, 0, .34, .05, .34, .012); g.sheet('glass', 0, .0555, -.10, .16, .06, 't')
    for x in (-.045, -.015, .015): g.sheet('ink', x, .0562, -.10, .018, .035, 't')
    g.sheet('ink', .045, .0562, -.105, .008, .024, 't'); g.sheet('ink', .045, .0562, -.086, .008, .006, 't')
    for x in S:
        g.flat('foot', [(x * .08 + u, .0558, v) for u, v in round_(10, .038, 0, .02, 1.5)], (0, 1, 0)); [g.flat('foot', [(x * .08 + u, .0558, v) for u, v in round_(6, .010, (i - 1.5) * .02, -.052 + abs(i - 1.5) * .004)], (0, 1, 0)) for i in range(4)]
    return g

# --------------------------------------------------------------------------------------------------------------- office
@piece('office', top=0xd9b98a, steel=0x3a3f4a, button=0xf2c14a, pad=0x2b3140, foot=0x2b2f38)
def standdesk():
    """A desk one can raise. It has been down since the first day."""
    g = kit.Piece(); g.box('top', 0, .735, 0, 1.60, .03, .74, .010)
    for x in S: g.box('foot', x * .60, .02, 0, .08, .04, .70, .010); g.box('steel', x * .60, .30, 0, .09, .54, .06, .006); g.box('foot', x * .60, .62, 0, .065, .20, .045, .004)
    g.box('steel', 0, .69, 0, 1.20, .05, .05, .004); g.box('pad', .55, .712, .365, .16, .02, .03, .004); [g.sheet('button', .50 + i * .05, .712, .3805, .025, .010) for i in range(3)]; g.box('pad', 0, .752, .14, .62, .004, .30, 0)
    return g
@piece('office', shiny={'red': 'plastic'}, base=0xf2c14a, dark=0x23262e, red=0xe0262e, plate=0xfffaf0, ink=0x23262e)
def redbutton():
    """Do not press."""
    g = kit.Piece(); g.box('base', 0, .035, 0, .20, .07, .20, .012)
    for i in range(4): g.sheet('dark', -.075 + i * .05, .018, .1005, .022, .02)
    g.turned('dark', [(.07, .072), (.085, .072), (.085, .058)], 16); g.turned('red', [(.08, .058), (.112, .056), (.122, .04), (.124, .001)], 16)
    with g.at(0, .20, -.075, rx=-.15): g.box('plate', 0, 0, 0, .19, .09, .008, .003); [g.sheet('ink', 0, .018 - i * .036, .0045, .15 - i * .04, .014) for i in range(2)]
    for x in S: g.rod('dark', (x * .07, .06, -.08), (x * .07, .17, -.082), .004, 4)
    return g
@piece('office', shiny={'body': 'enamel', 'door': 'enamel'}, body=0x5f7a6a, door=0x6f8f7c, steel=0xc9d0d6, label=0xfffaf0, paper=0xfff6e0, box=0xb08a5a)
def filecabinet():
    """Four drawers, the third too full to shut."""
    g = kit.Piece(); g.box('body', 0, .67, -.02, .46, 1.32, .56, .008)
    for i in range(4): o = .07 if i == 2 else 0; y = .18 + i * .32; g.box('door', 0, y, .265 + o / 2, .43, .30, .02 + o, .006); g.box('steel', 0, y + .05, .285 + o, .14, .02, .025, .006); g.box('label', 0, y + .11, .278 + o, .10, .045, .004, 0)
    for i in range(5): g.box('paper', -.12 + i * .055, 1.005, .285, .04, .06 + (i % 3) * .015, .05, 0)
    g.box('box', -.02, 1.42, -.04, .34, .18, .30, .006); g.box('label', -.02, 1.42, .112, .14, .07, .003, 0)
    return g
@piece('office', hangs=True, cork=0xc69a62, frame=0x6d4329, paper=0xfffaf0, photo=0x6f8f9e, photo2=0xb08a6a, photo3=0x72b68a, head=0xf0cfa8, note=0xf6dc5a, thread=0xd9304a, pin=0x3560c9, ink=0x2b2f38, scoot=0x72f6ad)
def caseboard():
    """A detective's wall: who took the scooter? Everything hangs together with red thread."""
    g = kit.Piece(); g.box('frame', 0, .50, 0, 1.60, 1.0, .03, .006); g.box('cork', 0, .50, .008, 1.50, .90, .03, 0); z = .0245
    P = [(-.55, .74, 'photo'), (-.10, .80, 'photo2'), (.42, .72, 'photo3'), (-.40, .28, 'photo2'), (.55, .24, 'photo')]
    for i, (x, y, a) in enumerate(P):
        g.sheet('paper', x, y, z, .20, .24); g.sheet(a, x, y + .02, z + .001, .17, .17)
        if i != 2: g.flat('head', [(u, v, z + .002) for u, v in round_(10, .038, x, y + .035, 1.2)], (0, 0, 1)); g.flat('ink', [(x - .06, y - .063, z + .002), (x + .06, y - .063, z + .002), (x + .04, y - .015, z + .002), (x - .04, y - .015, z + .002)], (0, 0, 1))
        else: g.sheet('scoot', x, y - .035, z + .002, .10, .012); g.sheet('scoot', x + .05, y + .015, z + .002, .010, .10); g.sheet('scoot', x + .05, y + .065, z + .002, .04, .010); [disc(g, 'ink', x + u, y - .045, z + .002, .014, .001, 7) for u in (-.05, .05)]
    for x, y in ((.10, .42), (.18, .20), (-.72, .45), (.68, .52)): g.sheet('note', x, y, z, .12, .12); [g.sheet('ink', x, y + .03 - i * .03, z + .001, .08, .006) for i in range(3)]
    g.sheet('paper', -.10, .30, z, .16, .20); [g.sheet('ink', -.10, .36 - i * .03, z + .001, .12, .008) for i in range(5)]
    C = [(-.55, .74), (-.10, .80), (.42, .72), (.55, .24), (.10, .42), (-.40, .28), (-.55, .74), (.10, .42), (.42, .72)]
    path(g, 'thread', [(x, y + .10, z + .010) for x, y in C], .0035, 3); [ball(g, 'pin', x, y + .10, z + .010, .011, 5, 3) for x, y in C[:6]]
    return g
@piece('office', shiny={'body': 'plastic'}, body=0xd8dde0, dark=0x3a3f4a, paper=0xfffdf6, red=0xe0262e, panel=0x5a6272)
def printer():
    """Paper jam, as usual."""
    g = kit.Piece(); g.box('body', 0, .12, 0, .46, .22, .38, .02); g.box('dark', 0, .10, .188, .36, .05, .02, 0); g.box('panel', .15, .19, .17, .12, .04, .05, .006); disc(g, 'red', .18, .20, .194, .010, .006, 6)
    g.box('dark', 0, .055, .23, .30, .012, .10, .003); 
    with g.at(0, .28, -.12, rx=-.35): g.box('dark', 0, 0, 0, .28, .16, .012, .004); g.box('paper', 0, .03, .010, .24, .18, .006, 0)
    for i in range(6):
        with g.at(-.09 + i * .034, .10 + (i % 2) * .012, .215, ry=(.6 if i % 2 else -.6), rx=.25): g.box('paper', 0, 0, 0, .042, .075, .003, 0)
    with g.at(.02, .072, .24, rx=-1.45, rz=.25): g.box('paper', 0, 0, 0, .16, .10, .003, 0)
    return g
@piece('office', shiny={'sea': 'glaze'}, wood=0x6d4329, sea=0x3f7f9e, land=0xd9b36a, land2=0x8fae5a, gold=0xd9b45a, glass=0xe9dcc6, brandy=0xb5622a, bottle=0x2f5d3a)
def globebar():
    """A globe one opens: inside is a bar."""
    g = kit.Piece()
    for i in range(3): t = i * 2 * PI / 3; g.rod('wood', (.28 * sin(t), .0, .28 * cos(t)), (.22 * sin(t), .56, .22 * cos(t)), .02, 6); g.rod('wood', (0, .18, 0), (.265 * sin(t), .18, .265 * cos(t)), .014, 5)
    with g.at(0, .60, 0, rx=PI / 2): ring(g, 'wood', 0, 0, 0, .335, .022, 18, 5)
    half = lambda a, b, r: [(-r * cos(a + (b - a) * i / 5), max(.001, r * sin(a + (b - a) * i / 5))) for i in range(6)]
    with g.at(0, .60, 0): g.turned('sea', half(0, PI / 2, .30), 16); g.turned('wood', [(0, .30), (.001, .27), (-.05, .26)], 16); g.turned('wood', [(-.05, .26), (-.049, .001)], 16)
    with g.at(0, .60, -.30, rx=-1.25):
        with g.at(0, 0, .30): g.turned('sea', half(PI / 2, PI, .30), 16); g.turned('wood', [(.0, .30), (-.001, .001)], 16, bottom='wood')
    for t, y, w in ((.3, -.10, .16), (1.5, -.14, .13), (-1.0, -.08, .17), (2.8, -.12, .14)): r = .303 * sin(math.acos(-y / .303)); n = (sin(t), y / .3, cos(t)); k = 7; g.flat('land' if t > 1 else 'land2', [((r + .004) * sin(t + w * 2 * cos(2 * PI * i / k)), .60 + y + w * .5 * sin(2 * PI * i / k), (r + .004) * cos(t + w * 2 * cos(2 * PI * i / k))) for i in range(k)], n)
    for x, z, a in ((-.10, -.05, 'brandy'), (.02, -.12, 'bottle'), (.12, -.03, 'brandy')): g.turned(a, [(.55, .040), (.70, .040), (.74, .014), (.80, .014)], 8, x, z, top='gold')
    for x in (-.05, .06): g.turned('glass', [(.55, .022), (.60, .030)], 7, x, .10, top='brandy')
    return g
@piece('office', shiny={'wood': 'glaze', 'lamp': 'glaze'}, wood=0x5a2f24, panel=0x6d3a2c, leather=0x2f5d4a, gold=0xd9b45a, lamp=0x2f8a5a, paper=0xfffaf0, pen=0x23262e, dark=0x3a2018)
def bossdesk():
    """A director's desk 2 m wide: green leather, a brass lamp, one very important paper."""
    g = kit.Piece(); g.box('wood', 0, .755, 0, 2.0, .05, .96, .014); g.sheet('leather', 0, .7805, .05, 1.30, .62, 't'); g.box('panel', 0, .42, -.36, 1.0, .60, .03, .006)
    for x in S:
        g.box('wood', x * .70, .39, 0, .50, .68, .86, .010); g.box('dark', x * .70, .03, 0, .52, .06, .88, .006)
        for i in range(3): y = .62 - i * .20; g.box('panel', x * .70, y, .435, .44, .18, .016, .006); disc(g, 'gold', x * .70, y, .443, .016, .016, 8)
        g.box('panel', x * .70, .40, -.435, .42, .56, .016, .006)
    g.turned('gold', [(.78, .08), (.795, .075), (.80, .012), (1.02, .012)], 10, -.72, -.12, top='gold'); g.rod('lamp', (-.88, 1.05, -.12), (-.56, 1.05, -.12), .055, 9, True)
    with g.at(.05, .782, .10, ry=.12): g.box('paper', 0, .002, 0, .22, .004, .30, 0); [g.sheet('pen', 0, .0045, -.10 + i * .035, .16, .006, 't') for i in range(4)]
    g.rod('gold', (.24, .79, .06), (.30, .79, .20), .006, 5, True); g.box('gold', .72, .83, -.10, .24, .07, .05, .010)
    return g
@piece('office', shiny={'body': 'enamel'}, body=0x3f4a52, door=0x4f5c66, steel=0xc9d0d6, dark=0x1c2029, note=0xf6dc5a, ink=0x2b2f38, gold=0xe6b23a)
def safe():
    """A big safe. Its code is on a yellow note on the door."""
    g = kit.Piece(); g.box('body', 0, .47, 0, .72, .86, .60, .02); [g.box('dark', x * .28, .02, z * .22, .08, .04, .08, .004) for x in S for z in S]; g.box('door', 0, .47, .305, .60, .72, .03, .010)
    for y in (.22, .72): g.rod('steel', (-.325, y - .06, .315), (-.325, y + .06, .315), .020, 7, True)
    disc(g, 'steel', -.02, .60, .32, .07, .03, 16); disc(g, 'dark', -.02, .60, .35, .045, .015, 12); [g.rod('steel', (.16, .47, .355), (.16 + .10 * sin(t), .47 + .10 * cos(t), .355), .009, 5, True) for t in (0, 2.09, 4.19)]; disc(g, 'steel', .16, .47, .32, .03, .045, 10)
    g.sheet('note', -.16, .36, .3205, .13, .13); [g.sheet('ink', -.195 + i * .024, .36, .3215, .012, .035) for i in range(4)]
    for i in range(3): g.box('gold', -.12 + (i % 2) * .13, .925 + (i // 2) * .045, -.02, .11, .042, .20, .008) if i < 2 else g.box('gold', -.055, .968, -.02, .11, .042, .20, .008)
    return g
@piece('office', shiny={'leather': 'glaze'}, leather=0x5c2a22, seam=0x43201a, wood=0x3a2018, steel=0xc9d0d6, wheel=0x23262e)
def bosschair():
    """A buttoned leather armchair on wheels."""
    g = kit.Piece()
    for i in range(5): t = i * 2 * PI / 5; g.rod('steel', (0, .10, 0), (.29 * sin(t), .075, .29 * cos(t)), .022, 6, r2=.016); ball(g, 'wheel', .29 * sin(t), .035, .29 * cos(t), .035, 7, 4)
    g.rod('steel', (0, .09, 0), (0, .38, 0), .03, 8); g.box('wood', 0, .40, 0, .54, .05, .52, .015); g.cushion('leather', 0, .50, .02, .60, .17, .58, .06, .02)
    with g.at(0, .92, -.27, rx=-.14):
        g.cushion('leather', 0, 0, 0, .62, .82, .16, .07, .01)
        for i in range(4):
            for j in range(3 if i % 2 else 2): ball(g, 'seam', (j - (1 if i % 2 else .5)) * .18, .26 - i * .15, .088, .014, 5, 3)
    for x in S: g.cushion('leather', x * .32, .70, -.02, .10, .10, .46, .045); g.rod('wood', (x * .32, .44, .10), (x * .32, .67, .14), .022, 6); g.rod('wood', (x * .32, .44, -.12), (x * .32, .67, -.16), .022, 6)
    return g
@piece('office', shiny={'body': 'plastic', 'water': 'glass'}, body=0xf4f7f8, water=0x6fb8dc, cap=0x3f8fc9, tap=0x3f8fc9, tap2=0xd9402f, dark=0x3a3f4a, cup=0xfffaf0, bubble=0xc9ecf6)
def watercooler():
    """Where the talk of the office is born."""
    g = kit.Piece(); g.box('body', 0, .49, 0, .34, .98, .34, .02); g.box('dark', 0, .72, .165, .24, .18, .02, .004); g.box('dark', 0, .625, .20, .22, .015, .07, .004)
    for x, a in ((-.05, 'tap'), (.05, 'tap2')): g.box(a, x, .78, .195, .03, .035, .05, .006)
    g.turned('cap', [(.98, .09), (1.02, .06)], 12); g.turned('water', [(1.02, .06), (1.09, .135), (1.17, .138), (1.18, .130), (1.19, .138), (1.30, .138), (1.31, .130), (1.32, .138), (1.38, .13), (1.41, .09)], 14, top='water')
    for x, y, r in ((.03, 1.25, .012), (-.05, 1.33, .016), (.06, 1.36, .010)): ball(g, 'bubble', x, y, .13, r, 6, 3)
    g.turned('cup', [(.40, .024), (.66, .024)], 8, .205, .02, top='cup'); g.turned('cup', [(.633, .018), (.68, .026)], 8, -.05, .21)
    return g

# --------------------------------------------------------------------------------------------------------------- garden
@piece('garden', wood=0xc68b52, cloth=0xf4efe2, stripe=0x2f7d8c, pillow=0xf2a03d)
def lounger():
    """A sun lounger .7 x 1.95, its back up."""
    g = kit.Piece()
    for x in S: g.box('wood', x * .31, .28, .22, .05, .06, 1.48, .008); [g.box('wood', x * .31, .14, z, .05, .28, .05, .006) for z in (.88, -.42)]
    for i in range(7): g.box('wood', 0, .315, -.40 + i * .21, .62, .02, .09, .004)
    g.cushion('cloth', 0, .36, .28, .62, .08, 1.32, .03); [g.sheet('stripe', 0, .4005, -.2 + i * .22, .60, .07, 't') for i in range(5)]
    with g.at(0, .355, -.40, rx=.95): g.cushion('cloth', 0, .0, -.32, .62, .08, .66, .03); [g.sheet('stripe', 0, .0405, -.52 + i * .2, .60, .07, 't') for i in range(3)]; g.cushion('pillow', 0, .07, -.50, .42, .09, .20, .04, .01)
    return g
@piece('garden', wood=0xc68b52, pole=0xe9dcc6, cloth=0xd9483b, cloth2=0xfffaf0, base=0x5a6272, jug=0xf2c14a, glass=0xcfe6ea)
def parasoltable():
    """A round table under a parasol 2.2 m wide, a jug of juice on it."""
    g = kit.Piece(); g.turned('base', [(0, .26), (.05, .25), (.07, .05)], 14, top='base'); g.rod('pole', (0, .05, 0), (0, 2.28, 0), .024, 8); g.turned('wood', [(.70, .55), (.735, .55)], 18, top='wood', bottom='wood')
    for i in range(3): t = i * 2 * PI / 3 + .5; g.rod('wood', (.42 * sin(t), 0, .42 * cos(t)), (.36 * sin(t), .70, .36 * cos(t)), .026, 6)
    n = 10
    for i in range(n):
        a = 'cloth' if i % 2 else 'cloth2'; p, q = 2 * PI * i / n, 2 * PI * (i + 1) / n; m = (p + q) / 2
        A, B, C, D, E = (0, 2.30, 0), (.62 * sin(p), 2.16, .62 * cos(p)), (.62 * sin(q), 2.16, .62 * cos(q)), (1.10 * sin(p), 1.94, 1.10 * cos(p)), (1.10 * sin(q), 1.94, 1.10 * cos(q))
        for s in S: u = (s * sin(m) * .4, s, s * cos(m) * .4); g.mesh(a, [(tuple(v + (0 if k != 1 else s * .003) for k, v in enumerate(w)), u) for w in (A, B, C, D, E)], [(0, 1, 2), (1, 3, 4), (1, 4, 2)])
        g.flat(a, [D, E, (E[0], 1.84, E[2]), (D[0], 1.84, D[2])], (sin(m), 0, cos(m))); g.rod('pole', (0, 2.10, 0), (1.06 * sin(p), 1.94, 1.06 * cos(p)), .008, 4)
    ball(g, 'cloth', 0, 2.32, 0, .035, 7, 4); g.turned('jug', [(.737, .05), (.80, .06), (.90, .04), (.93, .048)], 9, .22, .12, top='jug'); g.turned('glass', [(.737, .028), (.83, .034)], 8, .05, .26); g.turned('glass', [(.737, .028), (.83, .034)], 8, -.20, .18)
    return g
@piece('garden', shiny={'lid': 'enamel', 'bowl': 'enamel'}, lid=0xc9382f, bowl=0x2b2f38, leg=0x9aa6af, wheel=0x23262e, wood=0x8a5636, grid=0x5a6272, coal=0xf2702a, meat=0x7a3a22, saus=0xb5522a, corn=0xf2cf3a)
def grill():
    """A kettle grill, its lid hanging at the side: kebab, sausages and corn on the fire."""
    g = kit.Piece(); half = [(-.28 * cos(PI / 2 * i / 5), max(.001, .28 * sin(PI / 2 * i / 5))) for i in range(6)]
    with g.at(0, .82, 0): g.turned('bowl', half, 16); g.turned('leg', [(0, .28), (.015, .285), (.015, .26)], 16); g.turned('coal', [(-.03, .265), (-.03, .001)], 14); [g.rod('grid', (-.26 * sin(math.acos((i - 4.5) / 5.2)), .012, (i - 4.5) * .05), (.26 * sin(math.acos((i - 4.5) / 5.2)), .012, (i - 4.5) * .05), .004, 3) for i in range(10)]
    for i in range(3): t = i * 2 * PI / 3 + PI / 2; g.rod('leg', (.30 * sin(t), .05 if i else 0, .30 * cos(t)), (.17 * sin(t), .62, .17 * cos(t)), .014, 6)
    for t in (2 * PI / 3 + PI / 2, 4 * PI / 3 + PI / 2):
        with g.at(.31 * sin(t), .07, .31 * cos(t), rx=PI / 2): g.turned('wheel', [(-.02, .07), (.02, .07)], 10, top='wheel', bottom='wheel')
    for i in range(3): g.rod('leg', (-.18, .85, -.14 + i * .06), (.12, .85, -.14 + i * .06), .003, 3); [ball(g, 'meat', -.12 + j * .055, .853, -.14 + i * .06, .024, 6, 3) for j in range(5)]
    for i in range(3): g.rod('saus', (-.10 + i * .06, .848, .06), (-.08 + i * .06, .848, .17), .015, 6, True)
    g.rod('corn', (.12, .852, .05), (.17, .852, .15), .022, 7, True)
    with g.at(.40, .70, 0, rz=-1.25): g.turned('lid', [(-y, r) for y, r in reversed([(a, b) for a, b in half])], 16); g.rod('wood', (-.05, .32, 0), (.05, .32, 0), .012, 5, True)
    return g
@piece('garden', shiny={'water': 'glass'}, wood=0xb4794a, wood2=0xc68b52, hoop=0x3a3f4a, water=0x6fc3cf, foam=0xeaf7fa, step=0x9c6a3f, chimney=0x2b2f38, hat=0xb0a090, duck=0xf6d23a)
def hottub():
    """A barrel to bathe in under the sky, 1.7 across, with its stove, steps and a felt hat."""
    g = kit.Piece(); n = 20; r = .82
    for i in range(n): p, q = 2 * PI * i / n, 2 * PI * (i + 1) / n; m = (p + q) / 2; a = 'wood' if i % 2 else 'wood2'; g.flat(a, [(r * sin(p), 0, r * cos(p)), (r * sin(q), 0, r * cos(q)), (r * sin(q), .95, r * cos(q)), (r * sin(p), .95, r * cos(p))], (sin(m), 0, cos(m))); g.flat(a, [(.74 * sin(q), .78, .74 * cos(q)), (.74 * sin(p), .78, .74 * cos(p)), (.74 * sin(p), .95, .74 * cos(p)), (.74 * sin(q), .95, .74 * cos(q))], (-sin(m), 0, -cos(m)))
    g.turned('wood2', [(.95, r + .02), (.97, r + .02), (.97, .73)], n); g.turned('water', [(.84, .745), (.841, .001)], n); [g.turned('hoop', [(y, r + .008), (y + .04, r + .008)], n) for y in (.18, .70)]
    for i in range(9): t = i * 2.4; q = .12 + .055 * i; ball(g, 'foam', q * sin(t), .842, q * cos(t), .05 + (i % 3) * .015, 6, 3, .35)
    ball(g, 'duck', .30, .87, .25, .05, 7, 4, .8, 1.2); ball(g, 'duck', .345, .925, .25, .03, 6, 4)
    for i in range(3): g.box('step', 0, .22 + i * .23, r + .32 - i * .11, .62, .035, .22, .006)
    for x in S: g.flat('step', [(x * .32, 0, r + .42), (x * .32, 0, r + .02), (x * .32, .70, r + .02), (x * .32, .70, r + .10)], (x, 0, 0)); g.flat('step', [(x * .30, 0, r + .42), (x * .30, 0, r + .02), (x * .30, .70, r + .02), (x * .30, .70, r + .10)], (-x, 0, 0))
    g.rod('chimney', (-.42, .80, -.42), (-.42, 1.95, -.42), .055, 9); g.turned('chimney', [(1.97, .11), (2.03, .02)], 9, -.42, -.42, bottom='chimney'); g.turned('hat', [(.97, .10), (.98, .10), (.99, .07), (1.08, .05), (1.13, .01)], 10, .55, -.52)
    return g
@piece('garden', wood=0x8a5636, wood2=0xa66e3e, cushion=0xd9705a, roof=0x3f7a5a, roof2=0xf4efe2, chain=0x5a6272, pillow=0xf6dc8a)
def swingbench():
    """A garden swing for two and a half, with an awning. 1.8 wide."""
    g = kit.Piece()
    for x in S:
        g.rod('wood', (x * .86, 0, .52), (x * .84, 1.80, .0), .035, 7); g.rod('wood', (x * .86, 0, -.52), (x * .84, 1.80, .0), .035, 7); g.box('wood', x * .86, .10, 0, .05, .06, .92, .008)
        for z in (.18, -.20): g.rod('chain', (x * .66, 1.80, 0), (x * .66, .66 if z > 0 else .92, z), .007, 4)
    g.rod('wood', (-.88, 1.80, 0), (.88, 1.80, 0), .035, 8, True)
    for i in range(5): g.box('wood2', 0, .44, -.20 + i * .105, 1.36, .025, .085, .005)
    with g.at(0, .68, -.27, rx=-.18): [g.box('wood2', 0, -.16 + i * .11, 0, 1.36, .085, .025, .005) for i in range(5)]
    for x in S: g.box('wood', x * .67, .66, 0, .05, .03, .50, .008); g.rod('wood', (x * .67, .44, .20), (x * .67, .65, .20), .014, 5)
    g.cushion('cushion', 0, .49, .01, 1.26, .08, .46, .035)
    with g.at(-.42, .64, -.14, rx=-.3, rz=.12): g.cushion('pillow', 0, 0, 0, .34, .30, .11, .05, .01)
    for i in range(9):
        a = 'roof' if i % 2 else 'roof2'; x0, x1 = -.90 + i * .20, -.90 + (i + 1) * .20
        for s in S: n = (0, .9, s * .45); g.flat(a, [(x0, 1.92, 0), (x1, 1.92, 0), (x1, 1.72, s * .50), (x0, 1.72, s * .50)], n); g.flat(a, [(x0, 1.915, 0), (x1, 1.915, 0), (x1, 1.715, s * .50), (x0, 1.715, s * .50)], tuple(-v for v in n)); g.flat(a, [(x0, 1.72, s * .502), (x1, 1.72, s * .502), (x1, 1.62, s * .502), (x0, 1.62, s * .502)], (0, 0, s)); g.flat(a, [(x0, 1.72, s * .498), (x1, 1.72, s * .498), (x1, 1.62, s * .498), (x0, 1.62, s * .498)], (0, 0, -s))
    return g
@piece('garden', shiny={'glass': 'glass'}, frame=0xf4f7f8, base=0x9c5a44, glass=0xd3edf2, soil=0x4a3022, leaf=0x3f9a55, leaf2=0x5db06a, tomato=0xd9402f, cucumber=0x4f8a3a)
def greenhouse():
    """A small greenhouse, 1.8 x 1.5, tomatoes and cucumbers in it."""
    g = kit.Piece(); X, Z, H = .88, .72, 1.55
    for x in S: g.box('base', x * X, .12, 0, .06, .24, 1.5, .004)
    g.box('base', 0, .12, -Z, 1.82, .24, .06, .004); [g.box('base', x * .64, .12, Z, .52, .24, .06, .004) for x in S]
    for x in (-X, -X / 3, X / 3, X):
        for z in (-Z, Z): g.box('frame', x, H / 2 + .1, z, .035, H - .2, .035, 0); g.rod('frame', (x, H, z), (x, 2.05, 0), .017, 4)
    for x in S: g.box('frame', x * X, H / 2 + .1, 0, .035, H - .2, .035, 0); g.box('frame', x * X, H, 0, .035, .035, 1.47, 0); g.box('frame', x * X, .85, 0, .025, .025, 1.44, 0)
    for z in S: g.box('frame', 0, H, z * Z, 1.80, .035, .035, 0)
    g.box('frame', 0, .85, -Z, 1.76, .025, .025, 0); [g.box('frame', x * .585, .85, Z, .58, .025, .025, 0) for x in S]; g.rod('frame', (-X, 2.05, 0), (X, 2.05, 0), .022, 4)
    for x in S:
        for z in (-.45, .15): g.flat('glass', [(x * .885, .5, z), (x * .885, .5, z + .06), (x * .885, 1.35, z + .26), (x * .885, 1.35, z + .20)], (x, 0, 0))
    for x in S: g.flat('glass', [(x * .62, 1.62, .66), (x * .55, 1.62, .66), (x * .40, 1.95, .16), (x * .47, 1.95, .16)], (0, .8, .6))
    for x in S: g.box('soil', x * .55, .20, 0, .56, .10, 1.36, .01)
    for i, (x, z, h) in enumerate(((-.58, -.45, 1.25), (-.55, 0, 1.35), (-.60, .42, 1.1), (.58, -.42, 1.2), (.55, .05, 1.0), (.58, .45, 1.15))):
        g.rod('leaf2', (x, .22, z), (x, h, z), .010, 4)
        for k in range(6): t = k * 2.3 + i; y = .38 + (h - .42) * k / 5; g.leaf('leaf' if k % 2 else 'leaf2', (x, y, z), (x + .20 * sin(t), y + .06, z + .20 * cos(t)), .13, .02)
        for k in range(3): t = k * 2.1 + i * .7; y = .55 + k * .22; ball(g, 'tomato', x + .09 * sin(t), y, z + .09 * cos(t), .038, 6, 4) if x < 0 else g.rod('cucumber', (x + .09 * sin(t), y, z + .09 * cos(t)), (x + .09 * sin(t), y - .14, z + .09 * cos(t)), .022, 5, True)
    return g
@piece('garden', shiny={'body': 'plastic'}, hat=0xc9382f, face=0xf0c09a, beard=0xfffaf0, coat=0x3f729b, belt=0x2b2f38, gold=0xf2c14a, boot=0x4a2f22, body=0x72f6ad, dark=0x23262e, deck=0x3a3f4a, lamp=0xfff1c0)
def gnome():
    """A garden gnome on a scooter, at full speed, standing still."""
    g = kit.Piece()
    with g.at(0, 0, 0, s=(.62, .62, .62)): scooter(g)
    for z in S: g.box('boot', -.06 + z * .05, .125, z * .035, .13, .06, .05, .015); g.rod('coat', (-.08 + z * .04, .14, z * .035), (-.06, .30, z * .025), .034, 6)
    g.turned('coat', [(.26, .10), (.36, .115), (.48, .085), (.53, .05)], 10, -.05, 0); g.turned('belt', [(.335, .118), (.365, .118)], 10, -.05, 0); g.box('gold', .068, .35, 0, .012, .035, .04, .004); ball(g, 'face', -.03, .58, 0, .082, 9, 5)
    ball(g, 'face', .055, .585, 0, .024, 6, 4); ball(g, 'beard', .018, .52, 0, .082, 9, 5, 1.15, .75, .85); g.rod('hat', (-.035, .62, 0), (-.16, .90, 0), .092, 10, r2=.004)
    for z in S: g.rod('coat', (-.04, .48, z * .07), (.16, .60, z * .115), .026, 6); ball(g, 'face', .185, .635, z * .115, .024, 6, 4); ball(g, 'dark', .043, .612, z * .03, .009, 5, 3)
    return g
@piece('garden', wood=0xb4794a, wood2=0x9c6a3f, rope=0xe9dcc6, flag=0x3560c9, flag2=0x16181e, flag3=0xfffaf0, flower=0xe25a7f, leaf=0x5d9a3f)
def villageswing():
    """A village swing 2.4 wide and 2.4 high for the terrace: two stand on it, the others give advice."""
    g = kit.Piece()
    for x in S:
        g.rod('wood', (x * 1.12, .016, .62), (x * .98, 2.18, .03), .055, 8); g.rod('wood', (x * 1.12, .016, -.62), (x * .98, 2.18, -.03), .055, 8); g.rod('wood2', (x * 1.06, .85, .40), (x * 1.06, .85, -.40), .035, 6)
        for z in S: g.rod('wood2', (x * .62, 2.16, z * .24), (x * .62, .34, z * .24), .022, 6)
        g.box('wood2', x * .62, .34, 0, .06, .06, .62, .008); g.rod('rope', (x * .62, 1.15, -.24), (x * .62, 1.15, .24), .014, 5)
    g.rod('wood', (-1.16, 2.18, 0), (1.16, 2.18, 0), .06, 9, True)
    for i in range(5): g.box('wood', 0, .385, -.22 + i * .11, 1.40, .03, .095, .006)
    for z in S: g.rod('wood2', (-.62, 1.0, z * .24), (.62, 1.0, z * .24), .020, 6)
    for i in range(13): x = -1.0 + i * .166; y = 2.10 - .16 * abs(sin(i * PI / 4)); g.leaf('leaf', (x, y + .02, .07), (x + .09, y - .03, .09), .06, .01); ball(g, 'flower', x, y, .085, .028, 6, 3) if i % 2 else None
    g.rod('wood2', (1.0, 2.16, 0), (1.0, 2.44, 0), .010, 5)
    for i, a in enumerate(('flag3', 'flag2', 'flag')): g.box(a, 1.10, 2.32 + i * .035, 0, .19, .035, .006, 0)
    return g
@piece('garden', stone=0x9a948c, stone2=0x7f7a74, ash=0x3a3632, log=0x6a4326, cut=0xd9a878, fire=0xf28a2a, fire2=0xf9d05a, ember=0xd9402f, saus=0xb5522a, stick=0x8a5636)
def firepit():
    """A ring of stones with a fire and two sausages over it."""
    g = kit.Piece(); g.turned('ash', [(0, .40), (.03, .40)], 14, top='ash')
    for i in range(11):
        t = 2 * PI * i / 11
        with g.at(.42 * sin(t), .075, .42 * cos(t), ry=t): ball(g, 'stone' if i % 3 else 'stone2', 0, 0, 0, .10, 7, 4, .74, 1.15 + (i % 2) * .15, .85)
    for i in range(6): t = 2 * PI * i / 6; g.rod('log', (.26 * sin(t), .05, .26 * cos(t)), (.03 * sin(t), .32, .03 * cos(t)), .034, 6, True); ball(g, 'cut', .262 * sin(t), .05, .262 * cos(t), .030, 6, 3, .8)
    g.turned('ember', [(.03, .20), (.06, .10), (.065, .001)], 9)
    for k in range(4):
        t = k * PI / 4
        with g.at(0, .04, 0, ry=t, s=(1.7, 1.35, 1)):
            for s in S: g.flat('fire', [(-.13, .08, s * .002), (.13, .08, s * .002), (.09, .30, s * .002), (.02, .56 - k * .04, s * .002), (-.05, .36, s * .002), (-.10, .28, s * .002)], (0, 0, s)); g.flat('fire2', [(-.06, .08, s * .004), (.06, .08, s * .004), (.045, .22, s * .004), (.0, .38 - k * .03, s * .004), (-.05, .22, s * .004)], (0, 0, s))
    for x in S: g.rod('stick', (x * .56, .02, .20), (x * .10, .48, .05), .009, 5); g.rod('saus', (x * .15, .43, .066), (x * .05, .535, .034), .019, 6, True)
    return g
@piece('garden', shiny={'body': 'steel'}, body=0x8fa0a8, flower=0xf2c14a, flower2=0xd9708a, leaf=0x5d9a3f, eye=0x5a3420)
def wateringcan():
    """An old zinc can that has become a vase."""
    g = kit.Piece(); g.turned('body', [(0, .13), (.02, .135), (.24, .115), (.26, .12)], 12, top='body'); g.rod('body', (.10, .06, 0), (.33, .30, 0), .022, 6); g.rod('body', (.32, .29, 0), (.36, .33, 0), .022, 8, True, r2=.055); path(g, 'body', [(-.12, .08, 0), (-.24, .17, 0), (-.20, .30, 0), (-.06, .33, 0), (.06, .26, 0)], .010, 5)
    for i in range(7):
        t = i * .9; r = .07 + (i % 3) * .04; y = .42 + (i % 3) * .06; x, z = r * sin(t), r * cos(t); g.rod('leaf', (x * .3, .25, z * .3), (x, y, z), .005, 4); a = 'flower' if i % 2 else 'flower2'
        for k in range(6): q = k * PI / 3; g.leaf(a, (x, y, z), (x + .045 * sin(q), y + .012, z + .045 * cos(q)), .028, .004)
        ball(g, 'eye', x, y + .008, z, .013, 6, 3)
    return g
@piece('garden', hangs=True, wall=0x3f8fc9, roof=0xc9382f, hole=0x2b2f38, perch=0xb4794a, bird=0xe0a63a, wing=0x5a6272, beak=0x2b2f38, trim=0xfffaf0)
def birdhouse():
    """A starling's house, and a guest on its perch."""
    g = kit.Piece(); g.box('wall', 0, .16, 0, .20, .28, .18, .006); poly(g, 'wall', [(-.10, .30), (.10, .30), (0, .40)], .09); 
    for x in S:
        with g.at(x * .068, .355, .01, rz=-x * .80): g.box('roof', 0, 0, 0, .19, .018, .25, .004)
    g.box('trim', 0, .012, .01, .24, .024, .22, .004); disc(g, 'trim', 0, .22, .0905, .042, .003, 12); disc(g, 'hole', 0, .22, .0936, .032, .002, 12); g.rod('perch', (0, .13, .09), (0, .13, .17), .007, 5, True)
    ball(g, 'bird', 0, .175, .155, .034, 8, 4, 1.0, .85, 1.25); ball(g, 'bird', .005, .215, .172, .022, 7, 4); g.rod('beak', (.005, .213, .19), (.005, .21, .212), .006, 4, r2=.001)
    for x in S: ball(g, 'wing', x * .026, .178, .145, .024, 6, 3, .8, .4, 1.4)
    return g
@piece('garden', shiny={'pink': 'plastic'}, pink=0xf27aa8, pink2=0xe25a8f, leg=0xf2a0b8, beak=0x23262e, eye=0x16181e, base=0x5d9a3f)
def flamingo():
    """A plastic flamingo on one leg, 1.05 high."""
    g = kit.Piece(); g.turned('base', [(0, .15), (.03, .13), (.04, .02)], 12, top='base'); g.rod('leg', (0, .03, 0), (0, .50, 0), .012, 6); path(g, 'leg', [(.02, .50, .03), (.10, .36, .05), (-.02, .33, .04)], .010, 5)
    ball(g, 'pink', 0, .58, 0, .15, 12, 6, .78, 1.35, .75); [ball(g, 'pink2', -.02, .60, z * .10, .11, 9, 4, .7, 1.3, .3) for z in S]; g.rod('pink2', (-.16, .60, 0), (-.29, .55, 0), .07, 7, r2=.012)
    path(g, 'pink', [(.15, .62, 0), (.25, .70, 0), (.24, .82, 0), (.16, .90, 0), (.17, .98, 0), (.24, 1.01, 0)], .034, 8); ball(g, 'pink', .25, 1.0, 0, .052, 8, 5, .9, 1.1); g.rod('leg', (.29, .99, 0), (.335, .955, 0), .024, 6, r2=.018); g.rod('beak', (.335, .955, 0), (.345, .90, 0), .018, 6, r2=.004)
    for z in S: ball(g, 'eye', .265, 1.015, z * .043, .009, 5, 3)
    return g
@piece('garden', wood=0x9c6a3f, soil=0x4a3022, blue=0x3560c9, blue2=0x4f7ae0, eye=0x24308a, leaf=0x7fa05a, wheat=0xe0b84f, daisy=0xfffaf0, yolk=0xf2c14a)
def cornflowers():
    """A box of cornflowers, daisies and rye, .95 wide."""
    g = kit.Piece(); g.box('wood', 0, .12, .16, .95, .22, .03, .006); g.box('wood', 0, .12, -.16, .95, .22, .03, .006); [g.box('wood', x * .46, .12, 0, .03, .22, .30, .006) for x in S]; g.box('soil', 0, .17, 0, .90, .08, .29, 0)
    import random; r = random.Random(4)
    for i in range(24):
        x, z, h = -.42 + .84 * i / 23, r.uniform(-.11, .11), r.uniform(.40, .62); g.rod('leaf', (x, .2, z), (x + r.uniform(-.03, .03), h, z), .004, 3); g.leaf('leaf', (x, .22, z), (x + r.uniform(-.08, .08), .38, z + r.uniform(-.05, .05)), .025, .02)
        if i % 4 == 3: g.rod('wheat', (x, h - .02, z), (x + .01, h + .09, z), .014, 5, True, r2=.004); continue
        a, b = ('daisy', 'yolk') if i % 4 == 1 else ('blue' if i % 3 else 'blue2', 'eye')
        for k in range(6): q = k * PI / 3 + i; g.leaf(a, (x, h, z), (x + .042 * sin(q), h + .016, z + .042 * cos(q)), .032, .004)
        ball(g, b, x, h + .010, z, .013, 5, 3)
    return g
@piece('garden', shiny={'water': 'glass', 'water2': 'glass'}, stone=0xd8d0c0, stone2=0xc4baa8, water=0x6fc3dc, water2=0xbfe8f2, gold=0xe6b23a)
def fountain():
    """A stone fountain 1.5 across with a golden fish that spouts."""
    g = kit.Piece(); g.turned('stone2', [(0, .74), (.06, .74), (.07, .70)], 18); g.turned('stone', [(.07, .70), (.34, .72), (.36, .75), (.40, .75), (.40, .65), (.30, .64)], 18); g.turned('water', [(.32, .645), (.321, .001)], 18)
    g.turned('stone', [(.30, .16), (.38, .10), (.70, .07), (.78, .12)], 12); g.turned('stone', [(.78, .12), (.84, .34), (.88, .38), (.90, .37), (.86, .30)], 16); g.turned('water', [(.875, .33), (.876, .001)], 16); g.turned('stone2', [(.86, .09), (.98, .06), (1.02, .09)], 10, top='stone2')
    g.rod('gold', (0, 1.02, 0), (.02, 1.20, 0), .055, 8, r2=.075); ball(g, 'gold', .03, 1.24, 0, .085, 9, 5, 1.1); g.flat('gold', [(-.02, 1.03, 0), (-.14, 1.12, 0), (-.10, 1.0, 0), (-.14, .92, 0)], (0, 0, 1)); g.flat('gold', [(-.02, 1.03, -.002), (-.14, 1.12, -.002), (-.10, 1.0, -.002), (-.14, .92, -.002)], (0, 0, -1))
    for i in range(8):
        t = i * PI / 4; path(g, 'water2', [(.36 * sin(t), .88, .36 * cos(t)), (.44 * sin(t), .80, .44 * cos(t)), (.49 * sin(t), .60, .49 * cos(t)), (.50 * sin(t), .33, .50 * cos(t))], .012, 4)
    path(g, 'water2', [(.06, 1.31, 0), (.10, 1.46, 0), (.17, 1.44, 0), (.23, 1.22, 0), (.25, .88, 0)], .012, 4)
    return g
@piece('garden', bark=0x7a5a3f, bark2=0x8f6d4c, cut=0xe0b98a, frame=0x5a3420, axe=0xb4bfc7, handle=0xc9382f)
def woodpile():
    """A pile of firewood, stacked with love, an axe beside it."""
    g = kit.Piece(); [g.box('frame', x * .56, .52, 0, .05, 1.04, .34, .006) for x in S]; g.box('frame', 0, .03, 0, 1.12, .05, .34, .006)
    import random; r = random.Random(2)
    for j in range(8):
        for i in range(9 - j % 2): x = -.48 + i * .12 + (j % 2) * .06; y = .115 + j * .112; q = r.uniform(.050, .058); g.rod('bark' if (i + j) % 2 else 'bark2', (x, y, -.17), (x, y, .16 + r.uniform(0, .02)), q, 6); disc(g, 'cut', x, y, .182, q * .96, .002, 6)
    g.rod('handle', (.68, .02, .06), (.62, .66, .02), .014, 6, True); g.box('axe', .655, .10, .05, .17, .09, .025, .006)
    return g

# ---------------------------------------------------------------------------------------------------------------- decor
@piece('lamps', hangs=True, shiny={'gold': 'steel', 'drop': 'glass'}, gold=0xd9b45a, drop=0xd9f0f6, bulb=0xfff3cc, candle=0xfffaf0)
def chandelier():
    """Crystal and brass, 1 m across, for a hall, or a kitchenette."""
    g = kit.Piece(); g.rod('gold', (0, .36, 0), (0, .88, 0), .010, 6); g.turned('gold', [(.86, .06), (.90, .07)], 10, top='gold'); g.turned('gold', [(.10, .01), (.16, .06), (.26, .035), (.36, .07), (.42, .02)], 10); ball(g, 'drop', 0, .05, 0, .045, 8, 5, 1.1)
    for i in range(8):
        t = i * PI / 4; s, c = sin(t), cos(t); path(g, 'gold', [(.05 * s, .22, .05 * c), (.22 * s, .12, .22 * c), (.40 * s, .16, .40 * c), (.44 * s, .24, .44 * c)], .011, 5); g.turned('gold', [(.24, .02), (.26, .042)], 7, .44 * s, .44 * c, top='gold'); g.turned('candle', [(.26, .013), (.34, .013)], 6, .44 * s, .44 * c); ball(g, 'bulb', .44 * s, .365, .44 * c, .020, 6, 4, 1.5)
        for r, y in ((.44, .20), (.30, .09), (.18, .10)): ball(g, 'drop', r * s, y - .03, r * c, .018, 5, 3, 1.6); g.rod('gold', (r * s, y - .01, r * c), (r * s, y + .05, r * c), .003, 3)
        q = t + PI / 8; path(g, 'drop', [(.07 * s, .37, .07 * c), (.27 * sin(q), .24, .27 * cos(q)), (.44 * s, .27, .44 * c)], .006, 3)
    return g
@piece('lamps', hangs=True, paper=0xfff3dc, rib=0xe9d9b8, wire=0x2b2f38)
def paperlamp():
    g = kit.Piece(); n = 12
    for i in range(n): a, b = PI * i / n, PI * (i + 1) / n; f = lambda t: (.27 - .27 * cos(t), max(.05, .29 * sin(t))); (y0, r0), (y1, r1) = f(a), f(b); g.turned('paper', [(y0, r0), ((y0 + y1) / 2, (r0 + r1) / 2 + .008), (y1, r1)], 14)
    for i in range(1, n): t = PI * i / n; y, r = .27 - .27 * cos(t), .29 * sin(t); g.turned('rib', [(y - .002, r + .001), (y + .002, r + .001)], 14)
    g.rod('wire', (0, .52, 0), (0, .80, 0), .006, 5); g.turned('wire', [(.78, .05), (.80, .05)], 9, top='wire')
    return g
@piece('lamps', hangs=True, board=0x1c2029, glow=0x4ff0e0, glow2=0xff5fb0, wire=0x3a3f4a)
def neon():
    """TERE in neon light, with a scooter under it."""
    g = kit.Piece(); g.box('board', 0, .27, -.02, 1.10, .54, .02, .008); z = .02; q = lambda a, pts, x, s=.105: path(g, a, [(x + u * s, .30 + v * s, z) for u, v in pts], .011, 5)
    for x in (-.40, ): q('glow', [(-.9, 1.7), (.9, 1.7)], x); q('glow', [(0, 1.7), (0, 0)], x)
    for x in (-.15, .37): q('glow', [(.8, 1.7), (-.6, 1.7), (-.6, 0), (.8, 0)], x); q('glow', [(-.6, .88), (.5, .88)], x)
    q('glow', [(-.6, 0), (-.6, 1.7), (.4, 1.7), (.75, 1.35), (.4, .9), (-.6, .9)], .11); q('glow', [(0, .9), (.8, 0)], .11)
    path(g, 'glow2', [(-.18, .13, z), (.13, .13, z), (.20, .24, z), (.17, .26, z)], .010, 5)
    for x in (-.20, .17): ring(g, 'glow2', x, .10, z, .036, .009, 10, 4)
    for x in (-.45, -.12, .12, .40): g.rod('wire', (x, .285, -.01), (x, .285, z), .006, 4)
    return g
@piece('lamps', hangs=True, wire=0x2b3a2f, red=0xff8a6a, gold=0xffe08a, blue=0x8fd0ff, green=0xa8e89a, hook=0x9aa6af)
def fairylights():
    """A string of lights, 2 m long."""
    g = kit.Piece(); f = lambda i: (-1.0 + i * .1, .30 - .22 * abs(sin(PI * i / 10)) - .02 * (i % 2)); pts = [(*f(i), 0) for i in range(21)]; path(g, 'wire', pts, .006, 4)
    for i in range(21):
        x, y = f(i)
        if i % 10: g.rod('wire', (x, y, 0), (x, y - .03, 0), .008, 4); ball(g, ('gold', 'red', 'blue', 'green')[i % 4], x, y - .055, .0, .024, 6, 4, 1.35)
        else: g.rod('hook', (x, y, -.024), (x, y, .01), .008, 5, True)
    return g
@piece('lamps', shiny={'shade': 'steel'}, base=0xe4e0d8, steel=0xb4bfc7, shade=0xc9d0d6, bulb=0xfff1c0)
def arclamp():
    """A lamp that bows over the sofa, 1.6 long and 2.1 high."""
    g = kit.Piece(); g.cushion('base', -.66, .10, 0, .28, .20, .28, .04); pts = [(-.66, .18, 0), (-.70, .9, 0), (-.62, 1.45, 0), (-.40, 1.86, 0), (-.05, 2.06, 0), (.30, 2.02, 0), (.52, 1.84, 0)]; path(g, 'steel', pts, .016, 7)
    with g.at(.54, 1.56, 0): r = .20; g.turned('shade', [(r * 1.2 * sin(PI / 2 * i / 5), max(.012, r * cos(PI / 2 * i / 5))) for i in range(6)], 16, top='shade'); g.turned('bulb', [(.05, .10), (.0501, .001)], 12); ball(g, 'bulb', 0, .04, 0, .055, 8, 4); g.turned('bulb', [(.03, .19), (0, .199)], 16)
    return g
@piece('lamps', moon=0xfff3cf, crater=0xe6d3a0, wood=0x8a5636)
def moonlamp():
    g = kit.Piece(); g.turned('wood', [(0, .09), (.025, .09), (.03, .06)], 10, top='wood'); ball(g, 'moon', 0, .165, 0, .14, 14, 8)
    for t, p, r in ((.2, .3, .035), (.9, -.2, .026), (-.6, .1, .03), (-.2, -.45, .022), (2.2, .2, .036), (3.6, -.1, .03), (1.7, .7, .02), (-1.6, .5, .03)): q = .142 - r; ball(g, 'crater', q * sin(t) * cos(p), .165 + q * sin(p), q * cos(t) * cos(p), r, 7, 4)
    return g
def flatrug(g, a, pts, y=.012):
    """A cloth of the outline pts on the floor with an edge."""
    g.flat(a, [(x, y, z) for x, z in pts], (0, 1, 0)); n = len(pts)
    for i in range(n): (x0, z0), (x1, z1) = pts[i], pts[(i + 1) % n]; m = (x0 + x1, 0, z0 + z1); g.flat(a, [(x0, 0, z0), (x1, 0, z1), (x1, y, z1), (x0, y, z0)], m)
circle = lambda n, r, cx=0, cz=0, k=1: [(cx + r * cos(2 * PI * i / n), cz + k * r * sin(2 * PI * i / n)) for i in range(n)]
@piece('cloth', a=0xc9382f, b=0x2f7d8c, c=0xe0a63a, d=0xfff6e0, e=0x4f8a4a, f=0x3a3f4a, fringe=0xfff6e0)
def ragrug():
    """A long rag rug in stripes, 2 x .8."""
    g = kit.Piece(); import random; r = random.Random(9); x = -.94
    while x < .939: w = min(r.choice((.04, .06, .09, .12)), .94 - x); g.box(r.choice('abcdef'), x + w / 2, .009, 0, w, .018, .80, 0); x += w
    for s in S: [g.box('fringe', s * .97, .006, -.38 + i * .069, .06, .008, .02, 0) for i in range(12)]
    return g
@piece('cloth', a=0x2f5d73, b=0xe9dcc6, c=0xd9705a, d=0xf2c14a)
def roundrug():
    """A round braided rug 1.8 across."""
    g = kit.Piece(); flatrug(g, 'a', circle(28, .90), .014)
    for i, (q, a) in enumerate(((.80, 'b'), (.68, 'c'), (.56, 'b'), (.44, 'd'), (.32, 'a'), (.20, 'b'), (.09, 'c'))): g.flat(a, [(x, .0148 + i * .0008, z) for x, z in circle(24, q)], (0, 1, 0))
    return g
@piece('cloth', field=0x7a2430, edge=0x1f2f4a, gold=0xd9b45a, cream=0xf4e6c6, blue=0x3f6f8f, fringe=0xf4e6c6)
def grandrug():
    """A grand patterned carpet 2.5 x 1.7."""
    g = kit.Piece(); g.box('edge', 0, .010, 0, 2.40, .020, 1.70, 0); q = lambda a, x, z, w, d, k: g.sheet(a, x, .0200 + k * .0008, z, w, d, 't'); q('gold', 0, 0, 2.26, 1.56, 1); q('edge', 0, 0, 2.20, 1.50, 2); q('gold', 0, 0, 1.98, 1.28, 3); q('field', 0, 0, 1.92, 1.22, 4)
    dia = lambda a, x, z, w, d, k: g.flat(a, [(x - w, .0200 + k * .0008, z), (x, .0200 + k * .0008, z + d), (x + w, .0200 + k * .0008, z), (x, .0200 + k * .0008, z - d)], (0, 1, 0))
    for i in range(11): x = -1.05 + i * .21; [dia('cream' if i % 2 else 'blue', x, z * .695, .055, .04, 3) for z in S]
    for i in range(6): z = -.5 + i * .2; [dia('blue' if i % 2 else 'cream', x * 1.045, z, .04, .055, 3) for x in S]
    dia('gold', 0, 0, .66, .50, 5); dia('edge', 0, 0, .60, .45, 6); dia('cream', 0, 0, .36, .27, 7); dia('field', 0, 0, .28, .21, 8); dia('gold', 0, 0, .12, .09, 9)
    for x in S:
        for z in S: dia('gold', x * .72, z * .42, .15, .12, 5); dia('blue', x * .72, z * .42, .10, .08, 6)
        [g.box('fringe', x * 1.23, .006, -.80 + i * .10, .06, .008, .025, 0) for i in range(17)]
    return g
@piece('cloth', white=0xfffdf4, white2=0xf1ead9, yolk=0xf6b52a, shine=0xffdf7a)
def eggrug():
    """A fried egg to stand on."""
    g = kit.Piece(); n = 26; r = lambda t: .72 + .13 * sin(3 * t + .5) + .07 * sin(5 * t); pts = [(r(2 * PI * i / n) * 1.05 * cos(2 * PI * i / n), r(2 * PI * i / n) * .88 * sin(2 * PI * i / n)) for i in range(n)]; flatrug(g, 'white2', pts, .014); g.flat('white', [(x * .93, .0148, z * .93) for x, z in pts], (0, 1, 0))
    g.turned('yolk', [(.0149, .30), (.024, .28), (.028, .18), (.029, .001)], 18, .08, .02); g.flat('shine', [(x, .0295, z) for x, z in circle(10, .06, -.02, -.10, .6)], (0, 1, 0))
    return g
@piece('cloth', wool=0xfffaf0, wool2=0xeee4d0)
def sheepskin():
    g = kit.Piece(); n = 30; r = lambda t: .42 + .09 * cos(2 * t) + .06 * abs(sin(2 * t)) + .018 * (-1) ** int(t * n / 2 / PI + .5); pts = [(r(2 * PI * i / n) * 1.25 * cos(2 * PI * i / n), r(2 * PI * i / n) * .92 * sin(2 * PI * i / n)) for i in range(n)]; flatrug(g, 'wool2', pts, .016)
    import random; q = random.Random(3)
    for i in range(34): t = q.uniform(0, 2 * PI); k = q.uniform(0, .82) ** .6; ball(g, 'wool' if i % 3 else 'wool2', k * r(t) * 1.2 * cos(t), .014, k * r(t) * .88 * sin(t), q.uniform(.07, .10), 6, 3, .16)
    return g
def drape(g, a, a2, x, z, w, y0, y1, folds=5, tie=None, side=1):
    """A curtain from x, w wide, in folds; tie: gathered at this height towards the side."""
    n = folds * 2; rows = [y1, y1 - .06, tie, tie - .10, y0] if tie else [y1, (y0 + y1) / 2, y0]
    def at(i, y):
        k = i / n; narrow = 1 if not tie else (.42 if abs(y - tie) < .001 else .5 if y > tie - .11 and y < tie else .8 if y < tie else 1); u = x + side * w * k * narrow; return (u, y, z + (.028 if i % 2 else -.022) * (1 if not tie or y > tie else .8))
    for i in range(n):
        for (ya, yb) in zip(rows, rows[1:]):
            p = [at(i, yb), at(i + 1, yb), at(i + 1, ya), at(i, ya)]; m = (side * (-.6 if i % 2 == 0 else .6), 0, 1)
            for s in S: g.flat(a if i % 2 else a2, p, tuple(s * v for v in m))
def curtainrod(g, a, y, x=1.26, z=.0, r=.014):
    g.rod(a, (-x, y, z), (x, y, z), r, 7, True); [ball(g, a, s * x, y, z, .032, 7, 4) for s in S]; [g.rod(a, (s * 1.12, y, z), (s * 1.12, y, -.08), .010, 5) for s in S]
@piece('cloth', hangs=True, cloth=0xf4ead6, fold=0xe6d9bf, rod=0x8a5636, bow=0xb08a5a)
def linencurtain():
    """Long linen curtains, tied back."""
    g = kit.Piece(); curtainrod(g, 'rod', 2.36)
    for s in S: drape(g, 'cloth', 'fold', s * 1.20, 0, -.62, .0, 2.35, 5, 1.0, s); g.box('bow', s * 1.07, 1.0, .0, .30, .05, .08, .015)
    return g
@piece('cloth', hangs=True, shiny={'gold': 'steel'}, cloth=0x7a1f33, fold=0x611728, gold=0xd9b45a)
def velvetcurtain():
    """Velvet to the floor with a gold fringe and a swag over it: the window becomes a stage."""
    g = kit.Piece(); curtainrod(g, 'gold', 2.40, 1.28, 0, .020)
    for s in S: drape(g, 'cloth', 'fold', s * 1.22, 0, -.66, .04, 2.39, 6, .95, s); g.box('gold', s * 1.08, .95, .0, .32, .045, .09, .015); g.box('gold', s * .94, .035, .0, .52, .05, .06, .004)
    for k in range(3):
        c = -.80 + k * .80; m = 8
        for i in range(m):
            f = lambda i: (c - .40 + .80 * i / m, 2.36 - .26 * sin(PI * i / m)); (x0, y0), (x1, y1) = f(i), f(i + 1); g.flat('cloth' if i % 2 else 'fold', [(x0, y0, .055), (x1, y1, .055), (x1, 2.42, .045), (x0, 2.42, .045)], (0, 0, 1)); g.flat('fold', [(x0, y0, .053), (x1, y1, .053), (x1, 2.42, .043), (x0, 2.42, .043)], (0, 0, -1)); g.rod('gold', (x0, y0, .056), (x1, y1, .056), .011, 4)
    return g
@piece('cloth', hangs=True, cloth=0x5b8fa8, stripe=0xf4efe2, case=0xe4e9ec, cord=0xfffaf0)
def blind():
    """A roller blind, down by half."""
    g = kit.Piece(); g.box('case', 0, .94, -.01, 2.24, .09, .10, .02); g.box('cloth', 0, .48, 0, 2.16, .88, .006, 0); [g.sheet('stripe', 0, .16 + i * .10, .0035, 2.16, .035) for i in range(3)]; g.box('case', 0, .03, 0, 2.18, .03, .02, .006); g.rod('cord', (1.08, .90, .03), (1.08, .22, .03), .004, 4); ball(g, 'cord', 1.08, .20, .03, .016, 6, 4)
    return g
@piece('cloth', hangs=True, cloth=0xfffaf0, fold=0xeee6d6, red=0xc9304a, blue=0x24487a, green=0x3f7a45, rod=0x8a5636)
def folkcurtain():
    """Short white kitchen curtains with a woven band of red, blue and green."""
    g = kit.Piece(); curtainrod(g, 'rod', 1.26)
    for s in S:
        drape(g, 'cloth', 'fold', s * 1.20, 0, -.72, .0, 1.25, 6, None, s); c = s * .84
        for y, a, h in ((.10, 'red', .05), (.155, 'blue', .022), (.045, 'blue', .022)): g.box(a, c, y, .012, .73, h, .050, 0)
        for i in range(7): x = c - .31 + i * .103; g.flat('cloth', [(x - .030, .10, .0385), (x, .078, .0385), (x + .030, .10, .0385), (x, .122, .0385)], (0, 0, 1)); g.flat('green', [(x - .013, .10, .0390), (x, .091, .0390), (x + .013, .10, .0390), (x, .109, .0390)], (0, 0, 1))
    for i in range(12): x = -1.10 + i * .20; g.box('red' if i % 2 else 'blue', x, 1.17, .012, .20, .12, .052, .004)
    return g
@piece('plants', pot=0xd9705a, soil=0x4a3022, green=0x4f8a4a, spine=0xf4efe2, flower=0xf27aa8, hat=0xd9b36a, band=0xc9382f)
def cactus():
    """A cactus .95 high in a straw hat."""
    g = kit.Piece(); g.turned('pot', [(0, .11), (.18, .15), (.20, .16), (.20, .13)], 12); g.turned('soil', [(.185, .14), (.186, .001)], 12)
    def limb(x, y, z, h, r): g.turned('green', [(y, r * .9), (y + h * .4, r), (y + h * .8, r * .9), (y + h, .012)], 9, x, z)
    limb(0, .18, 0, .62, .095); path(g, 'green', [(.05, .42, 0), (.18, .44, 0)], .045, 7); limb(.19, .41, 0, .27, .05); path(g, 'green', [(-.05, .34, 0), (-.17, .36, 0)], .042, 7); limb(-.18, .33, 0, .22, .046); ball(g, 'flower', .19, .69, 0, .03, 7, 4); ball(g, 'flower', -.18, .56, 0, .026, 7, 4)
    for i in range(7):
        for k in range(5): t = i * .9; y = .28 + k * .10; g.rod('spine', (.092 * sin(t), y, .092 * cos(t)), (.118 * sin(t), y + .012, .118 * cos(t)), .002, 3)
    with g.at(0, .76, 0, rz=.14): g.turned('hat', [(0, .19), (.012, .19), (.014, .09), (.09, .08), (.11, .04)], 14, top='hat', bottom='hat'); g.turned('band', [(.018, .093), (.04, .091)], 14)
    return g
@piece('plants', pot=0x2f5d73, soil=0x4a3022, trunk=0x7a5236, leaf=0x3f7a3a, leaf2=0x5d9a4a, moss=0x7fae52, stone=0x9a948c)
def bonsai():
    """A tree a hundred years old, .45 high."""
    g = kit.Piece(); g.box('pot', 0, .045, 0, .34, .07, .22, .012); [g.box('pot', x * .13, .008, 0, .04, .016, .18, .003) for x in S]; g.box('soil', 0, .08, 0, .31, .012, .19, 0); ball(g, 'moss', -.09, .085, .04, .05, 7, 4, .4); ball(g, 'stone', .10, .088, .045, .028, 6, 4, .8)
    path(g, 'trunk', [(-.02, .07, 0), (-.06, .15, .01), (.0, .21, 0), (.06, .26, -.01), (.03, .32, 0)], .022, 6); path(g, 'trunk', [(-.03, .19, 0), (-.12, .23, .02)], .012, 5); path(g, 'trunk', [(.05, .25, 0), (.14, .27, .02)], .011, 5)
    for x, y, z, r, a in ((-.13, .26, .02, .075, 'leaf'), (.15, .30, .02, .070, 'leaf2'), (.02, .38, 0, .095, 'leaf'), (-.05, .345, .03, .06, 'leaf2'), (.08, .36, -.03, .06, 'leaf')): ball(g, a, x, y, z, r, 8, 4, .5)
    return g
@piece('plants', basket=0xc69a62, weave=0xa87a45, soil=0x4a3022, trunk=0x8a6a45, ring=0x6d5236, leaf=0x3f9a55, leaf2=0x2f8248)
def palm():
    """A palm 2.1 high in a basket."""
    g = kit.Piece(); g.turned('basket', [(0, .18), (.16, .24), (.34, .22), (.35, .19)], 12); [g.turned('weave', [(y, .205 + (.035 if y > .1 else .005)), (y + .03, .21 + (.035 if y > .1 else .012))], 12) for y in (.05, .14, .23)]; g.turned('soil', [(.32, .20), (.321, .001)], 12)
    pts = [(0, .30, 0), (.03, .70, .02), (.02, 1.10, .04), (-.02, 1.50, .03)]; path(g, 'trunk', pts, .045, 7); [ring(g, 'ring', p[0], p[1], p[2], .046, .008, 8, 3, rx=PI / 2) for p in ((.015, .5, .01), (.028, .72, .02), (.026, .92, .03), (.015, 1.15, .04), (0, 1.33, .035))]
    for i in range(9):
        t = i * 2 * PI / 9 + .2; up = .42 - (i % 3) * .14; R = .52 + (i % 2) * .06; p = [(-.02 + R * k / 4 * sin(t), 1.50 + up * sin(PI * .62 * k / 4) - .26 * (k / 4) ** 2, .03 + R * k / 4 * cos(t)) for k in range(5)]; path(g, 'leaf2', p, .008, 3)
        for k in range(1, 5):
            for s in S: q = p[k]; L = .24 - abs(k - 2.2) * .04; g.leaf('leaf' if k % 2 else 'leaf2', q, (q[0] + L * sin(t + s * 1.0), q[1] - .09, q[2] + L * cos(t + s * 1.0)), .085, .01)
    return g
@piece('plants', pot=0x8a5636, band=0x3a3f4a, soil=0x4a3022, green=0x3a6a4a, green2=0x4a7d58, trunk=0x6d4329, berry=0x2f4a7a)
def juniper():
    """An island juniper in half a barrel, 1.5 high."""
    g = kit.Piece(); g.turned('pot', [(0, .20), (.30, .25), (.31, .22)], 12); [g.turned('band', [(y, .205 + y * .17), (y + .03, .210 + y * .17)], 12) for y in (.05, .22)]; g.turned('soil', [(.28, .235), (.281, .001)], 12); g.rod('trunk', (0, .27, 0), (0, .5, 0), .03, 6)
    for i, (y, r, h) in enumerate(((.36, .23, .42), (.60, .21, .42), (.86, .165, .38), (1.10, .11, .38))): g.turned('green' if i % 2 else 'green2', [(y, .06), (y + .06, r), (y + h * .6, r * .62), (y + h, .012)], 9, .015 * (-1) ** i, .012 * (-1) ** (i // 2))
    for i in range(14): t = i * 2.4; y = .48 + i * .062; r = .215 - i * .010; ball(g, 'berry', r * sin(t), y, r * cos(t), .016, 5, 3)
    return g
@piece('plants', hangs=True, frame=0x6d4329, moss=0x5d8a4a, leaf=0x3f9a55, leaf2=0x2f7a48, leaf3=0x8fc06a, pink=0xe25a8f, white=0xfffaf0)
def plantwall():
    """A living wall 1.4 x 1.2."""
    g = kit.Piece(); g.box('frame', 0, .60, -.06, 1.40, 1.20, .06, .010); g.box('moss', 0, .60, -.03, 1.30, 1.10, .04, .01); import random; r = random.Random(12)
    for i in range(110): x, y = -.60 + (i % 11) * .12 + r.uniform(-.04, .04), .12 + (i // 11) * .107 + r.uniform(-.03, .03); t = r.uniform(-.9, .9); g.leaf(('leaf', 'leaf2', 'leaf3')[(i * 7 + i // 11) % 3], (x, y, -.012), (x + .13 * sin(t), y - .05 + .02 * (i % 3), .055 + r.uniform(0, .035)), .075, .015)
    for i in range(9): x, y = r.uniform(-.55, .55), r.uniform(.15, 1.05); a = 'pink' if i % 2 else 'white'; [g.leaf(a, (x, y, .075), (x + .045 * sin(k * 1.257), y + .045 * cos(k * 1.257), .085), .035, .004) for k in range(5)]
    return g
def framed(g, frame, w, h, t=.05, mat=None):
    """A frame w x h, its lower edge at 0; the picture's face is at z .012, its middle at (0, h/2)."""
    for s in S: g.box(frame, s * (w / 2 - t / 2), h / 2, 0, t, h, .05, .008); g.box(frame, 0, h / 2 + s * (h / 2 - t / 2), 0, w - 2 * t, t, .05, .008)
    if mat: g.sheet(mat, 0, h / 2, .008, w - 2 * t, h - 2 * t)
@piece('pictures', hangs=True, frame=0x6d4329, sky=0xf2c9a0, sky2=0xf6e0b8, sun=0xf28a5a, wood=0x5a7a6a, wood2=0x3f5f55, bog=0xb08a4a, bog2=0x8f6d3a, water=0x7f9fb0, shine=0xf6d9b0, pine=0x2f4a3a, plank=0xc9b08a)
def bogpicture():
    """A bog at sunrise: pools, small pines and a boardwalk."""
    g = kit.Piece(); framed(g, 'frame', 1.30, .90); z = .010; p = lambda a, pts, k: poly(g, a, pts, z + k * .001)
    p('sky', [(-.60, .45), (.60, .45), (.60, .85), (-.60, .85)], 0); p('sky2', [(-.60, .45), (.60, .45), (.60, .62), (-.60, .60)], 1); g.flat('sun', [(u, v, z + .002) for u, v in round_(16, .075, .22, .56)], (0, 0, 1)); p('wood', [(-.60, .44), (.60, .44), (.60, .53), (.40, .50), (.15, .53), (-.1, .49), (-.35, .54), (-.60, .50)], 3); p('wood2', [(-.60, .43), (.60, .43), (.60, .47), (.2, .455), (-.2, .48), (-.60, .455)], 4); p('bog', [(-.60, .05), (.60, .05), (.60, .44), (-.60, .44)], 3)
    for x, y, w in ((-.30, .33, .16), (.32, .36, .13), (.38, .20, .18), (-.42, .16, .15)): g.flat('water', [(u, v, z + .005) for u, v in round_(12, w, x, y, .28)], (0, 0, 1)); g.flat('shine', [(u, v, z + .006) for u, v in round_(8, w * .5, x + .02, y + .01, .16)], (0, 0, 1))
    p('plank', [(-.10, .05), (.12, .05), (.03, .26), (.10, .43), (.08, .43), (-.015, .26)], 6); [p('bog2', [(-.09 + i * .022, .07 + i * .035), (.10 - i * .018, .07 + i * .035), (.10 - i * .018, .076 + i * .035), (-.09 + i * .022, .076 + i * .035)], 7) for i in range(5)]
    for x, y, h in ((-.50, .38, .22), (-.16, .40, .14), (.52, .32, .28), (.20, .41, .11)): p('pine', [(x - .005, y), (x + .005, y), (x + .005, y + h), (x - .005, y + h)], 7); [p('pine', [(x - h * (.22 - k * .05), y + h * (.42 + k * .19)), (x + h * (.20 - k * .05), y + h * (.45 + k * .19)), (x, y + h * (.66 + k * .17))], 8) for k in range(3)]
    return g
@piece('pictures', hangs=True, frame=0x23262e, sky=0x24386a, sky2=0x3a5a8f, moon=0xfff3cf, town=0x10182c, town2=0x1c2a4a, window=0xf6c84a, star=0xfffaf0)
def skylinepicture():
    """The roofs and spires of the old town at night, 1.6 wide."""
    g = kit.Piece(); framed(g, 'frame', 1.60, .70, .03); z = .010; p = lambda a, pts, k: poly(g, a, pts, z + k * .001); p('sky', [(-.77, .03), (.77, .03), (.77, .67), (-.77, .67)], 0); p('sky2', [(-.77, .03), (.77, .03), (.77, .30), (-.77, .34)], 1); g.flat('moon', [(u, v, z + .002) for u, v in round_(16, .055, .48, .52)], (0, 0, 1))
    import random; r = random.Random(8); [g.sheet('star', r.uniform(-.72, .72), r.uniform(.40, .64), z + .002, .007, .007) for _ in range(16)]
    p('town2', [(-.77, .03), (.77, .03), (.77, .20), (.60, .24), (.45, .19), (.30, .25), (.12, .20), (-.1, .26), (-.3, .21), (-.5, .27), (-.77, .20)], 3)
    x = -.77
    for i, w in enumerate((.11, .09, .13, .10, .12, .09, .14, .11, .10, .13, .12, .10, .11, .09)):
        h = .11 + (i * 7 % 5) * .018; w = min(w, .77 - x); p('town', [(x, .03), (x + w, .03), (x + w, h), (x + w / 2, h + .06), (x, h)], 4); [g.sheet('window', x + w * (.3 + .4 * (k % 2)), h - .025 - (k // 2) * .035, z + .006, .012, .016) for k in range(4) if (i + k) % 3]; x += w
    for x, w, h, s in ((-.42, .055, .28, .22), (-.05, .045, .30, .26), (.24, .06, .22, .15), (.63, .05, .24, .13)): p('town', [(x - w / 2, .03), (x + w / 2, .03), (x + w / 2, h), (x - w / 2, h)], 5); p('town', [(x - w * .62, h), (x + w * .62, h), (x + w * .2, h + s * .35), (x, h + s), (x - w * .2, h + s * .35)], 5); g.sheet('window', x, h - .04, z + .007, .012, .022)
    return g
@piece('pictures', hangs=True, shiny={'gold': 'steel', 'gold2': 'steel'}, gold=0xe0ae3a, gold2=0xc9922a, ground=0x2a201c, cloth=0x7a2430, potato=0xc99a5a, potato2=0xe0b878, eye=0x7a5432, plate=0xe6b23a, ink=0x3a2a22, table=0x5a3420)
def potatopicture():
    """A very important potato in a very golden frame."""
    g = kit.Piece(); w, h = .95, 1.10; framed(g, 'gold', w, h, .11, 'ground')
    for s in S:
        for t in S: ball(g, 'gold2', s * (w / 2 - .055), h / 2 + t * (h / 2 - .055), .02, .05, 8, 4, 1, 1, .5)
        ball(g, 'gold2', s * (w / 2 - .055), h / 2, .02, .035, 7, 4, 1.8, 1, .5); ball(g, 'gold2', 0, h / 2 + s * (h / 2 - .055), .02, .035, 7, 4, 1, 1.8, .5)
    z = .010; poly(g, 'table', [(-.365, .11), (.365, .11), (.365, .36), (-.365, .36)], z); poly(g, 'cloth', [(-.22, .22), (.22, .22), (.26, .34), (.20, .42), (-.20, .42), (-.26, .34)], z + .001)
    ball(g, 'potato', 0, .56, .0, .20, 14, 7, 1.0, .92, .16, rz=.2); ball(g, 'potato2', -.05, .63, .012, .115, 10, 5, .8, 1, .20)
    for x, y in ((.06, .60), (-.10, .50), (.04, .46), (.12, .52), (-.02, .69)): ball(g, 'eye', x, y, .031, .012, 6, 3, .7, 1.2, .4)
    g.box('plate', 0, .045, .030, .26, .05, .008, .003); g.sheet('ink', 0, .045, .0345, .18, .010)
    return g
@piece('pictures', hangs=True, frame=0x5a3420, inner=0xd9b45a, ground=0x3f5f6a, coat=0x24305a, gold=0xf2c14a, fur=0x8f8a86, light=0xf4efe2, ear=0xe79ab0, eye=0x9ad06a, pupil=0x16181e, hat=0x1c2340, nose=0xd9707a)
def catpicture():
    """The cat as an admiral."""
    g = kit.Piece(); framed(g, 'frame', .80, 1.00, .07, 'ground'); [g.box('inner', s * .322, .5, .012, .012, .86, .03, 0) for s in S]; [g.box('inner', 0, .5 + s * .422, .012, .64, .012, .03, 0) for s in S]; z = .011; p = lambda a, pts, k: poly(g, a, pts, z + k * .001)
    p('coat', [(-.27, .09), (.27, .09), (.24, .33), (.12, .41), (-.12, .41), (-.24, .33)], 1); p('light', [(-.06, .40), (.06, .40), (.03, .22), (0, .19), (-.03, .22)], 2)
    for s in S:
        p('gold', [(s * .13, .36), (s * .25, .30), (s * .26, .335), (s * .15, .40)], 3); [g.sheet('gold', s * (.255 - k * .02), .285, z + .003, .010, .035) for k in range(4)]; [g.flat('gold', [(u, v, z + .004) for u, v in round_(8, .013, s * .08, .33 - k * .07)], (0, 0, 1)) for k in range(4)]
    for x, a in ((.15, 'nose'), (.19, 'eye')): g.flat('gold', [(u, v, z + .005) for u, v in round_(8, .017, x, .22)], (0, 0, 1)); g.sheet(a, x, .25, z + .004, .016, .03)
    g.flat('fur', [(u, v, z + .004) for u, v in round_(18, .155, 0, .53, .92)], (0, 0, 1)); g.flat('light', [(u, v, z + .005) for u, v in round_(14, .075, 0, .475, .75)], (0, 0, 1))
    for s in S:
        p('fur', [(s * .14, .56), (s * .05, .65), (s * .145, .72)], 3); p('ear', [(s * .125, .60), (s * .075, .645), (s * .13, .69)], 5); g.flat('eye', [(u, v, z + .006) for u, v in round_(10, .030, s * .065, .555)], (0, 0, 1)); g.sheet('pupil', s * .065, .555, z + .007, .010, .045)
        for k in range(3): g.flat('light', [(s * .05, .487 - k * .008, z + .007), (s * .05, .483 - k * .008, z + .007), (s * .20, .50 - k * .028, z + .007), (s * .20, .504 - k * .028, z + .007)], (0, 0, 1))
        for k in range(2): p('coat', [(s * (.10 + k * .03), .60 - k * .03), (s * (.145 - k * .0), .592 - k * .03), (s * .143, .583 - k * .03), (s * (.10 + k * .03), .590 - k * .03)], 5)
    p('nose', [(-.016, .505), (.016, .505), (0, .487)], 7); p('hat', [(-.22, .655), (.22, .655), (.20, .72), (.09, .80), (0, .83), (-.09, .80), (-.20, .72)], 7); p('gold', [(-.22, .650), (.22, .650), (.22, .668), (-.22, .668)], 8); g.flat('gold', [(u, v, z + .009) for u, v in round_(10, .026, 0, .735)], (0, 0, 1)); g.flat('nose', [(u, v, z + .010) for u, v in round_(8, .012, 0, .735)], (0, 0, 1))
    return g
@piece('pictures', hangs=True, frame=0xfffaf0, ground=0xf4efe2, grey=0x8f9aa4, grey2=0x5a6272, red=0xe0432e, yellow=0xf2c14a, blue=0x3560c9, black=0x1c2029, coffee=0x7a4a2b)
def mondaypicture():
    """An abstract work called "Monday": everything slides, only the coffee ring is sharp."""
    g = kit.Piece(); framed(g, 'frame', 1.10, 1.10, .03, 'ground'); z = .010; p = lambda a, pts, k: poly(g, a, pts, z + k * .001)
    p('grey', [(-.45, .30), (.30, .08), (.45, .40), (-.30, .72)], 1); p('blue', [(-.40, .62), (-.05, .55), (.02, .98), (-.32, 1.0)], 2); p('red', [(.05, .60), (.44, .72), (.38, .82), (.0, .72)], 3); p('yellow', [(.12, .20), (.40, .12), (.34, .42)], 3); p('grey2', [(-.10, .10), (.0, .08), (.20, 1.0), (.12, 1.02)], 4); p('black', [(-.48, .22), (.48, .52), (.48, .545), (-.48, .245)], 5); p('black', [(-.36, .10), (-.33, .10), (-.20, .90), (-.23, .90)], 5)
    for i in range(18): a, b = 2 * PI * i / 18, 2 * PI * (i + 1) / 18; g.flat('coffee', [(-.22 + q * cos(t), .40 + q * sin(t), z + .006) for q, t in ((.10, a), (.10, b), (.118, b), (.118, a))], (0, 0, 1))
    for x, y in ((.30, .90), (.36, .93), (.33, .86), (-.02, .30)): g.flat('coffee', [(u, v, z + .006) for u, v in round_(7, .012, x, y)], (0, 0, 1))
    return g

# --------------------------------------------------------------------------------------------------------------- games (B2077)
@piece('games', hangs=True, wood=0x5a3420, inner=0x7a4a2b, ring=0x16181e, black=0x23262e, cream=0xf0e3c2, red=0xc9382f, green=0x2f7a48, wire=0xc9d0d6, chalk=0xf4efe2, slate=0x2c3a35)
def dartboard():
    """A dartboard .26 in radius, its middle at .45, in a wooden box with a slate on either side."""
    g = kit.Piece(); g.box('wood', 0, .45, -.03, .92, .90, .04, .010); g.box('inner', 0, .45, -.005, .60, .84, .02, .006)
    for s in S:
        g.box('slate', s * .375, .45, -.004, .125, .80, .02, .004)
        for i in range(6): g.sheet('chalk', s * .375 - .012 * (i % 3), .78 - i * .11, .0075, .05 + .012 * (i % 2), .010)
    disc(g, 'ring', 0, .45, .002, .285, .02, 24); z = .024; R = .26; q = PI / 10
    rows = ((.0935, .582, 0), (.582, .629, 1), (.629, .953, 0), (.953, 1, 1))
    for i in range(20):
        for a, b, k in rows:
            c = (('red', 'green') if k else ('black', 'cream'))[i % 2]; t = [PI / 2 - (i - .5 + j / 2) * q for j in range(3)]
            for u, v in zip(t, t[1:]): g.flat(c, [(R * r * cos(w), .45 + R * r * sin(w), z) for r, w in ((a, u), (b, u), (b, v), (a, v))], (0, 0, 1))
        w = PI / 2 - (i - .5) * q; g.rod('wire', (.024 * cos(w), .45 + .024 * sin(w), z + .001), (R * cos(w), .45 + R * sin(w), z + .001), .0010, 3)
    g.flat('green', [(R * .0935 * cos(k * q), .45 + R * .0935 * sin(k * q), z + .0005) for k in range(20)], (0, 0, 1)); g.flat('red', [(R * .0374 * cos(k * q), .45 + R * .0374 * sin(k * q), z + .001) for k in range(20)], (0, 0, 1))
    g.box('wood', 0, .05, .03, .50, .025, .08, .006)
    for i in range(3): x = -.12 + i * .12; g.rod('wire', (x, .055, .035), (x, .115, .035), .004, 5); poly(g, 'red', [(x - .018, .10), (x + .018, .10), (x + .018, .145), (x - .018, .145)], .036)
    return g
@piece('games', shiny={'top': 'glaze', 'brass': 'steel', 'bottle': 'glaze', 'bottle2': 'glaze', 'bottle3': 'glaze', 'glass': 'glass'}, body=0x4a2a1c, panel=0x6d4329, top=0x2b2320, brass=0xd9a441, dark=0x1c2029, bottle=0x2f5d3a, bottle2=0xb5622a, bottle3=0x3f729b, cap=0xe9dcc6, glass=0xcfe6ea, tap=0xb4bfc7)
def barcounter():
    """A bar 1.8 x .62, 1.1 high: a foot rail before it, a tap and bottles on it."""
    g = kit.Piece(); g.box('dark', 0, .05, -.03, 1.62, .10, .40, .006); g.box('body', 0, .56, -.03, 1.70, .94, .46, .012); g.box('top', 0, 1.055, 0, 1.80, .05, .62, .016)
    for i in range(4): x = -.63 + i * .42; g.box('panel', x, .56, .205, .36, .74, .025, .008); g.box('body', x, .56, .220, .24, .60, .012, .005)
    g.rod('brass', (-.82, .17, .27), (.82, .17, .27), .017, 8, True)
    for x in (-.70, 0, .70): g.rod('brass', (x, .17, .20), (x, .17, .27), .011, 6)
    with g.at(.52, 1.08, -.08):
        g.turned('tap', [(0, .055), (.015, .05), (.02, .028), (.26, .026), (.28, .034), (.32, .02)], 12, top='tap'); g.rod('tap', (0, .22, 0), (0, .24, .12), .012, 6); g.rod('tap', (0, .24, .12), (0, .19, .125), .011, 6, True); g.rod('dark', (0, .30, .01), (0, .40, .035), .014, 6, True)
    for i, (x, a, h) in enumerate(((-.74, 'bottle', .28), (-.64, 'bottle2', .24), (-.55, 'bottle3', .30), (-.46, 'bottle', .25))):
        with g.at(x, 1.08, -.14 + (i % 2) * .06): g.turned(a, [(0, .036), (h * .60, .036), (h * .76, .014), (h, .014)], 10); g.turned('cap', [(h, .017), (h + .02, .016)], 8, top='cap')
    for x, z in ((-.12, .05), (.02, -.02), (.16, .06)):
        with g.at(x, 1.08, z): g.turned('glass', [(0, .030), (.12, .038)], 12, bottom='glass')
    return g
@piece('games', hangs=True, wood=0x6d4329, back=0x8a5636, felt=0x24506a, brass=0xd9a441)
def trophyshelf():
    """An empty shelf for cups, 1.5 x 1.0: three boards; the cups come from what its owner has done."""
    g = kit.Piece(); g.box('back', 0, .50, -.10, 1.44, .96, .02, .004)
    for s in S: g.box('wood', s * .735, .50, 0, .03, 1.0, .22, .008)
    for y in (.015, .345, .675): g.box('wood', 0, y, 0, 1.44, .03, .22, .006); g.sheet('felt', 0, y + .0155, .0, 1.42, .19, 't')
    g.box('wood', 0, .985, 0, 1.44, .03, .22, .006)
    for y in (.015, .345, .675): g.sheet('brass', 0, y, .1112, 1.40, .008)
    return g
@piece('games', hangs=True, shiny={'screen': 'plastic'}, frame=0x16181e, screen=0x10161f, stand=0x2b2f38, light=0xd9402f)
def bigtv():
    """A television 1.9 wide for the wall."""
    g = kit.Piece(); g.box('stand', 0, .55, -.035, .50, .40, .03, .004); g.box('frame', 0, .55, 0, 1.90, 1.10, .045, .010); g.sheet('screen', 0, .56, .0235, 1.84, 1.035); g.sheet('light', .88, .02, .0238, .012, .006)
    return g

# ------------------------------------------------------------------------------------------------------------------ out
def main():
    o = carkit.options(); root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public')
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    only = o['only'].split(',') if o.get('only') else None; write = '--write' in sys.argv; pack = o.get('pack')
    done = {k: v['f']().finish(not v['hangs']) for k, v in MADE.items() if write or ((not only or k in only) and (not pack or v['pack'] == pack))}
    for k, a in done.items(): # its middle in the middle: a thing on a wall then has its back at the wall
        c = [q[0] for _, r, _ in a for q in r]; x, z = ((min(p[i] for p in c) + max(p[i] for p in c)) / 2 for i in (0, 2))
        y = min(p[1] for p in c) if MADE[k]['hangs'] else 0
        done[k] = [(n, [((q[0][0] - x, q[0][1] - y, q[0][2] - z), *q[1:]) for q in r], f) for n, r, f in a]
    span = lambda a, k: (min(c[0][k] for _, r, _ in a for c in r), max(c[0][k] for _, r, _ in a for c in r)); rows, bad = [], []
    for k, a in done.items():
        lo, hi = zip(*(span(a, i) for i in range(3))); v = MADE[k]; n = sum(len(f) for _, _, f in a); used = [q[0] for q in a]
        if sorted(used) != sorted(v['colours']): bad.append('%s: areas %s for colours %s' % (k, sorted(set(used) - set(v['colours'])), sorted(set(v['colours']) - set(used))))
        if lo[1] < -.012: bad.append('%s: %.3f under the floor' % (k, lo[1]))
        size = [2 * max(-lo[0], hi[0]), hi[1], 2 * max(-lo[2], hi[2])]
        print('PIECE %-14s %5d tris  %.2f x %.2f x %.2f' % (k, n, *size))
        rows.append((v['pack'], "  %s:{pack:'%s',v:'%x',size:[%s],colours:{%s}%s}," % (k, v['pack'], zlib.crc32(repr([(n, [tuple(round(u, 3) for u in q[0]) for q in r]) for n, r, _ in a] + sorted(v['colours'].items())).encode()), ','.join('%g' % (math.ceil(q * 100 - .01) / 100) for q in size), ','.join('%s:0x%06x' % (c, v['colours'][c]) for c in used if c in v['colours']), ',shiny:{%s}' % ','.join("%s:'%s'" % q for q in v['shiny'].items()) if v['shiny'] else '')))
    if bad: print('\n'.join('BAD ' + b for b in bad)); sys.exit(1)
    if write:
        for p in sorted({v['pack'] for v in MADE.values()}): kit.write(os.path.join(root, 'models', 'home-%s.glb' % p), {k: a for k, a in done.items() if MADE[k]['pack'] == p})
        with open(os.path.join(root, 'home-pieces.js'), 'w', encoding='utf-8') as f:
            f.write("// B2075: the second furniture collection, for homes. Written by tools/blender/home_items.py --write: do not edit. As furniture-rules.js\n// pieces: the size a piece needs round its middle (width, height, depth) and its colours; pack: its file\n// (models/home-<pack>.glb); shiny: the gloss of an area; v: changes when the model does (the catalogue's picture).\nexport const homePieces={\n" + '\n'.join(r for _, r in rows) + '\n}\n')
    if o.get('sheet'): kit.sheet(os.path.abspath(o['sheet']), done, lambda n, a: MADE[n]['colours'].get(a, 0xff00ff), int(o.get('cols') or 8), (1800, int(o.get('high') or 1400)))
if __name__ == '__main__': main()
