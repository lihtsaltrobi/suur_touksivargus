# B2421. Island ferries. See docs/ferries.md. In game axes x=v, z=-u, y=0 at sea.
import sys, os, math, json, subprocess
from functools import lru_cache, partial
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vessel_kit import Vessel, rect, octo, write

SIDES = (-1, 1)


@lru_cache(None)
def plan(size):
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
    script = "import {layout} from './public/ferry-rules.js'; console.log(JSON.stringify(layout(process.argv[1])))"
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script, size], cwd=root))


def keel(g, o):
    e, b, d = o['hinge'], o['beam']/2, o['deck']
    def station(y, scale, inset):
        n = o['nose'] * scale
        return [(n, y, e-inset), (b*scale, y, e-o['taper']-inset/2),
                (b*scale, y, -e+o['taper']+inset/2), (n, y, -e+inset)]
    rings = [station(-4 if e > 30 else -2.6, .76, o['taper']*.7),
             station(.22, .99, .75), station(.4, 1, .63), station(d, 1, 0)]
    colours = ['rust', 'white', 'hull']
    g.rows(rings, colours)
    for lower, upper, colour in zip(rings, rings[1:], colours):
        for i, s in [(0, 1), (-1, -1)]: g.end(lower[i], upper[i], colour, (0, 0, s))
    g.deck('rust', rings[0], up=-1)
    g.deck('asphalt', rings[-1])
    # Each cheek is a closed beam. Its mitre shares the end vertices of the bulwark exactly.
    for s in SIDES:
        z = s*(e-o['taper'])
        low = [(b, d, z), (b-.36, d, z), (o['nose']-.36, d, s*e), (o['nose'], d, s*e)]
        high = [(x, y+(o['wall'] if i < 2 else o['bow']), a) for i, (x, y, a) in enumerate(low)]
        g.block('hull+', low, high, top='white+', skip=(1,))
        g.poly('inner+', [low[1], low[2], high[2], high[1]], out=(-1, 0, 0))


def braid(g, o):
    b, d, span = o['beam']/2, o['deck'], o['casing']['u']
    # Interlocking lozenges, offset every other crossing. Draw only the right half.
    def patch(colour, pts, lift):
        g.poly(colour+'+', [(b+lift, d+y, z) for z, y in pts], out=(1, 0, 0))
    def diamond(z, y, r, h, ink, lift):
        h *= min(1, (o['roof']['base']-2.52)/2.85)
        patch(ink, [(z-r, y), (z, y+h), (z+r, y), (z, y-h)], lift)
    patch('hull', [(-span, -1.65), (span, -1.65), (span, o['wall']), (0, -.38), (-span, o['wall'])], .012)
    k = span/30
    for i in range(-2, 3):
        z = 10*i*k
        diamond(z, 2.45, 8*k, 2.85, 'hull', .024)
        diamond(z, 2.45, 5.25*k, 1.86, 'white', .036)
        diamond(z, 2.45, 2.35*k, .82, 'roof', .045)
    for i in range(-2, 2):
        z = (10*i+5)*k
        diamond(z, 2.45, 5*k, 1.75, 'roof', .055)
        diamond(z, 2.45, 2.5*k, .87, 'white', .067)
        diamond(z, 2.45, 1.22*k, .42, 'band', .077)


def far(size):
    o = plan(size)
    g = Vessel()
    keel(g, o)
    d, b = o['deck'], o['beam']/2
    for q in o['walls']:
        x, y, z, w, h, l = dims(q, d)
        kind = q['kind']
        if kind in ('inner', 'outer', 'bulwark', 'plinth', 'funnel', 'mast', 'boat'):
            mat = dict(bulwark='hull', funnel='funnel', mast='steel', boat='orange').get(kind, 'white')
            g.box(mat, x, y+h/2, z, w, h, l)
    r, a = o['roof'], o['bridge']
    g.box('white', 0, d+r['base']-.15, 0, b*2, .3, r['u']*2)
    if size == 'big':
        g.box('white', 0, d+r['base']+.4, 0, b*2, .8, 60)
        g.box('pane', 0, d+r['base']+1.9, 0, b*2, 2.2, 60)
        g.box('white', 0, d+r['top']-.25, 0, b*2, .5, 60)
    g.box('white', 0, d+a['base']+.3, 0, a['v']*2, 1.2, a['u']*2)
    g.box('pane', 0, d+a['base']+1.8, 0, a['v']*2+.4, 1.8, a['u']*2+.5)
    g.box('roof', 0, d+a['top']-.2, 0, a['v']*2+1, .4, a['u']*2+1)
    for s in SIDES: g.box('hull', 0, d+o['bow']/2, s*(o['hinge']+o['overhang']/2), o['open'], o['bow'], o['overhang'])
    braid(g, o)
    return g


def dims(q, d):
    return q['v'], d+q['y'], -q['u'], q['w'], q.get('h', .3), q['l']


def visor(size):
    o = plan(size)
    g = Vessel()
    w, h, reach = o['nose'], o['bow'], o['overhang']
    # Closed front, full thickness back, pitched crown. At rest the two corners sit on the cheeks.
    def ring(y, r):
        return [(w, y, .26), (w, y, .43), (w*.72, y, r-.23), (0, y, r),
                (-w*.72, y, r-.23), (-w, y, .43), (-w, y, .26)]
    g.block('hull', ring(-h, reach-.30), ring(0, reach), top='hull', bottom='white')
    for s in SIDES:
        g.box('hull', s*(w-.18), -h/2, .13, .36, h, .26)
        for colour, k, shift in [('roof', 1, .022), ('white', .55, .044), ('band', .23, .066)]:
            p = [(0, .28*k), (.62*k, 0), (0, -.28*k)]
            g.poly(colour, [(s*w*x, h*(a-.45), reach+.30*(a-.45)-x*.23/.72+shift)
                            for x, a in p], out=(0, 0, 1))
    return g


def ramp(size):
    o = plan(size)
    g = Vessel()
    w, l = o['open'], o['ramp']
    g.box('steel', 0, -.10, l/2, w, .20, l)
    for i in range(12): g.box('line', 0, .012, .32+i*.57, w-.7, .024, .085)
    for s in SIDES:
        x = s*(w/2-.06)
        g.box('yellow', x, .09, l/2, .12, .18, l)
        for i in range(5): g.box('white', x, .6, .05+i*(l-.10)/4, .08, .9, .08)
        for y in (.55, 1.04): g.box('yellow', x, y, l/2, .10, .08, l)
    return g


def windows(g, q, d, wheel):
    x, y, z, w, h, l = dims(q, d)
    side, sign = l > w, q['dir']
    length = max(w, l)
    def frame(mat, u, v, wide, high, thick=.15, rake=0):
        def row(t):
            k = sign*rake*t
            return rect((thick if side else wide)/2, y+v+t*high,
                        z+(u if side else k)-(wide if side else thick)/2,
                        z+(u if side else k)+(wide if side else thick)/2, x+(k if side else u))
        g.block(mat, row(0), row(1), top=mat, bottom=mat)
    sill = .88 if wheel else .81
    light = h-sill-.36
    frame('white', 0, 0, length, sill)
    frame('roof' if wheel else 'white', 0, h-.36, length, .36, .74 if wheel else .19)
    frame('pane', 0, sill, length, .10, .18)
    n = max(1, round(length/(1.65 if wheel else 3.2)))
    for i in range(n+1):
        frame('pane', (length-.15)*(i/n-.5), sill, .15, light, .15, .29 if wheel else 0)


def railing(g, x, y, z, w, h, l):
    along = w > l
    for dy in (.48, .79, h-.045):
        g.box('white', x, y+dy, z, w if along else .08, .09, .08 if along else l)
    n = math.ceil(max(l, w)/2.25)
    for i in range(n+1):
        t = i/n-.5
        g.box('white', x+t*(w-.10), y+h/2, z+t*(l-.10), .10, h, .10)


def tower(g, x, y, z, h):
    for s in SIDES:
        g.tube('white', [(s*.5, y, z), (s*.19, y+h, z)], 5, [.095, .06], ends=(0, 1))
        g.tube('steel', [(s*.19, y+h-.6, z), (s*9.78, y+1.12, z)], 3, .035)
    for i in range(8):
        a = (-1)**i
        g.tube('white', [(a*(.5-.039*i), y+i*h/8, z), (-a*(.46-.039*i), y+(i+1)*h/8, z)], 4, .06)
    g.box('white', 0, y+h-.9, z, 3.1, .15, .26)
    g.tube('steel', [(0, y+h-.9, z), (0, y+h+1.6, z)], 5, .065, ends=(1, 1))


def fittings(g, q, d):
    x, y, z, w, h, l = dims(q, d)
    k = q['kind']
    if k == 'funnel':
        def section(t):
            return octo(w*(.50-.09*t), l*(.5-.12*t), y+t*h, x, z+.35*q['dir']*t, .78)
        g.block('funnel', section(0), section(.83))
        g.block('dark', section(.83), section(1), top='dark')
        for s in SIDES:
            for i in range(5): g.box('steel', x+s*w*(.46-.004*i), y+h*(.46+.05*i), z, .06, .09, l*.5)
    if k == 'boat':
        g.box('steel', x, y+.28, z, w, .56, l)
        def hull(t, a, b): return octo(w*a, l*b, y+t, x, z, .63)
        g.block('orange', hull(.55, .34, .41), hull(1.35, .5, .5), top='orange', bottom='orange')
        g.block('orange', hull(1.35, .43, .46), hull(h, .28, .31), top='orange')
        for s in SIDES: g.box('white', x+s*.41*w, y+1.24, z, .06, .1, l*.70)
    if k == 'rafts':
        g.box('steel', x, y+.23, z, w, .46, l)
        for s in SIDES:
            a = z+s*l/4
            g.tube('white', [(x, y+.89, a-l*.225), (x, y+.89, a+l*.225)], 10, .48, ends=(1, 1))
            for t in SIDES: g.tube('grey', [(x, y+.89, a+t*.3), (x, y+.89, a+t*.3+.08)], 10, .50, ends=(1, 1))
    if k == 'winch':
        g.box('steel', x, y+.21, z, w, .42, l)
        g.tube('dark', [(x-.63, y+.82, z), (x+.63, y+.82, z)], 10, .42, ends=(1, 1))
        for s in SIDES: g.tube('yellow', [(x+s*.55, y+.82, z), (x+s*.67, y+.82, z)], 10, .59, ends=(1, 1))


def seat(g, q, d):
    x, y, z, w, h, l = dims(q, d)
    k, f = q['kind'], q['dir']
    colour = 'plum' if k == 'sofa' else 'teak'
    g.box('wood' if k=='sofa' else 'steel', x, y+.21, z, w-.2, .42, l-.24)
    g.box(colour, x, y+.47, z, w, .17, l)
    g.box(colour, x-f*(w/2-.095), y+(.5+h)/2, z, .19, h-.5, l)
    for a in SIDES: g.box(colour, x, y+.63, z+a*(l/2-.075), w, .21, .15)


def body(size):
    g = Vessel()
    o = plan(size)
    keel(g, o)
    d, b, e = o['deck'], o['beam']/2, o['hinge']
    for q in o['floors']:
        if not q['y']: continue
        x, y, z, w, h, l = dims(q, d)
        top = 'sand' if q['y'] == o['decks'].get('lounge') else 'grey'
        wheel = q['y'] == o['bridge']['top']
        g.box('roof' if wheel else 'white', x, y-.15, z, w+1 if wheel else w, .30, l+1 if wheel else l,
              t='roof' if wheel else top, b='inner')
    for q in o['walls']:
        x, y, z, w, h, l = dims(q, d)
        k = q['kind']
        if k == 'windows':
            windows(g, q, d, q['y'] == o['bridge']['base'])
        elif k == 'rail':
            railing(g, x, y, z, w, h, l)
        elif k == 'bench':
            seat(g, q, d)
        elif k == 'binoculars':
            g.tube('steel',[(x,y,z),(x,y+1.4,z)],8,.104,ends=(1,1))
            g.tube('pane',[(x,y,z),(x,y+.14,z)],8,.25,ends=(1,1))
            for a in SIDES:
                u = x+a*.12
                g.tube('roof',[(u,y+1.43,z+q['dir']*.25),(u,y+1.43,z-q['dir']*.25)],8,[.09,.13],ends=(1,1))
        elif k == 'mast':
            tower(g, x, y, z, h)
        elif k in ('inner', 'outer', 'core', 'lintel', 'plinth'):
            g.box('white' if k != 'plinth' else 'inner', x, y+h/2, z, w, h, l)
            if k == 'inner':
                g.box('yellow', x, y+.18, z, w+.05, .36, l)
                for a in range(-int(l/2)+4, int(l/2), 5):
                    g.box('inner', x, y+h/2, a, w+.08, h, .22)
            if k == 'lintel':
                g.box('hull', x, y+.13, z, w+.05, .26, l+.05)
                for side in SIDES:
                    g.box('hull', x+side*(w/2+.03), y-1.325, z, .09, 2.65, l+.04)
                # Recessed sliding door in the jamb, marked with a yellow arrow.
                if q['y'] < 3:
                    for side in SIDES:
                        g.poly('yellow', [(x+side*a, y+t-.035, z+math.copysign(l/2+.012,z))
                                         for a,t in [(0,.23),(.22,.06),(.22,.13),(0,.30)]], out=(0,0,z))
        elif k == 'bulwark':
            g.box('hull', x, y+h/2, z, w, h, l, t='white', **{'l' if x > 0 else 'r':'inner'})
        else:
            fittings(g, q, d)
    braid(g, o)
    for q in o['stairs']:
        if q['from'] == 'sun': stairs(g, q, d)
    for j, a in enumerate(o['lanes'][:-1]):
        g.box('white', (a+o['lanes'][j+1])/2, d+.007, 0, .11, .014, (e-o['taper'])*2, skip='blrfk')
    c = o['casing']['v0']
    for s in SIDES:
        g.box('teal', s*(c-.6), d+.006, 0, 1.2, .012, (e-o['taper'])*2, skip='blrfk')
        g.box('yellow', s*(c-1.2), d+.01, 0, .12, .02, (e-o['taper'])*2, skip='blrfk')
        for z in range(-int(c*3), int(c*3), 3):
            g.box('white', s*(c-.6), d+.012, z, .46, .024, .17, skip='blrfk')
        g.box('yellow', 0, d+.007, s*(e-1.4), o['open']-.3, .014, .34, skip='blrfk')
    # A ventilated brow and a short radio mast on the wheelhouse.
    a = o['bridge']
    top = d+a['top']
    g.box('white', 0, top+.28, 0, 2.6, .56, 1.8)
    g.tube('white', [(0, top+.5, 0), (0, top+4, 0)], 6, [.14, .06], ends=(1, 1))
    # The radar low on it and a short spar above: one bar across would make it a cross.
    g.box('steel', 0, top+1.12, .1, 2.3, .2, .24)
    for y, l in ((2.3, 1.5), (3, .9)): g.box('white', 0, top+y, 0, l, .09, .12)
    for s in SIDES:
        g.box('red' if s < 0 else 'green', s*(a['v']+.4), top+.16, 0, .24, .32, .62)
    return g


def stairs(g, q, d):
    x, y, z, w, h, l = dims(q, d)
    sign = q['dir']
    start = z+sign*l/2
    # Tread centres on the collision plane. Half a riser is less than 5 cm.
    count = math.ceil(h/.096)
    run, rise = l/count, h/count
    for i in range(count):
        a = start-sign*run*(i+.5)
        skip = 'b' if i == count-1 else ('bk' if sign > 0 else 'bf')
        g.box('steel', x, y+rise*(i+.5)/2, a, w, rise*(i+.5), run, t='grey', skip=skip)
        g.box('yellow', x, y+rise*(i+.5)+.002, a+sign*run*.34, w-.16, .004, .035, skip='lrbkf')
    for s in SIDES:
        v = x+s*(w/2-.05)
        for t in (.5, 1):
            g.tube('teak' if t == 1 else 'white', [(v, y+t, start), (v, y+t+h, start-sign*l)], 6, .05, ends=(1, 1))
        for i in range(6): g.box('white', v, y+h*i/5+.5, start-sign*l*i/5, .08, 1.05, .08)


def swivel(g, x, y, z, sign, mat, helm=False):
    for r, h0, h1 in [(.29, 0, .065), (.09, .06, .48)]:
        g.tube('steel', [(x, y+h0, z), (x, y+h1, z)], 8, r, ends=(0, 1))
    g.tube(mat, [(x, y+.42, z), (x, y+.58, z)], 12, .36, ends=(1, 1))
    def arc(r, t, i):
        a = (i-3)*.42
        return (x+r*math.sin(a), y+t, z+sign*r*math.cos(a))
    for i in range(6):
        def row(t): return [arc(r, t, j) for j, r in [(i,.26),(i,.36),(i+1,.36),(i+1,.26)]]
        skip = ([0] if i > 0 else []) + ([2] if i < 5 else [])
        g.block(mat, row(.53), row(1.35 if helm else .94), top=mat, skip=skip)


def shop(g, x, y, z, w, h, l, cafe):
    # A kitchen hatch, or shelves behind a short counter.
    g.box('wood', x-.74, y+h/2, z, w-1.48, h, l)
    # Room for somebody between the back wall and the counter. The wares on it are the game's (ferry-life-art.js).
    g.box('wood', x+1.17, y+.48, z, .6, .96, l)
    g.box('cream', x+1.17, y+1, z, .74, .09, l+.06)
    g.box('teal' if cafe else 'berry', x+.72, y+h-.25, z, 1.57, .5, l+.06)
    for s in SIDES: g.box('teak', x+.68, y+1.25, z+s*(l/2-.14), 1.54, 2.49, .28)
    if cafe:
        g.box('pane', x+.04, y+1.69, z, .08, 1.18, l-.62)
        g.box('steel', x+.14, y+1.05, z, .28, .08, l-.62)
        # The coffee machine and the soup pots on the shelf behind.
        g.box('steel', x+.15, y+1.34, z-1.7, .24, .5, .7)
        g.box('dark', x+.28, y+1.3, z-1.7, .03, .2, .5)
        for j in range(3): g.tube('steel', [(x+.15, y+1.09, z-.6+j*.42), (x+.15, y+1.33, z-.6+j*.42)], 10, .14, ends=(0,1))
        g.box('dark', x+1, y+1.2, z+1.75, .32, .31, .6)
        g.box('teal', x+1.17, y+1.2, z+1.75, .04, .23, .53)
    else:
        for i in range(3):
            a = y+1.13+.42*i
            g.box('cream', x+.13, a, z, .26, .06, l-.6)
            for j in range(12):
                g.box(['berry','yellow','teal','orange'][(j//3+i)%4], x+.13, a+.18, z+(j-5.5)*.34, .2, .32, .29)
    # The long wall facing the other aisle: stylised coast, lighthouse and pines.
    g.box('cream', x-w/2-.016, y+1.58, z, .03, 1.9, l-.48)
    outline = [(-2,0),(-1.6,.21),(-.95,.32),(-.7,.28),(-.32,.48),(.27,.41),(.56,.26),(1,.3),(1.6,.12),(2,0)]
    def shape(mat, pts):
        g.poly(mat, [(x-w/2-.045, y+1.14+b, z+a) for a,b in pts], out=(-1,0,0))
    shape('pane', outline)
    for j in range(4):
        a = -.63+j*.27
        shape('pane', [(a-.15,.37),(a,.99-.12*(j%2)),(a+.15,.37)])
    shape('berry', [(1.02,.23),(1.1,1.05),(1.26,1.05),(1.34,.23)])
    shape('pane', [(.94,1.05),(1.18,1.27),(1.42,1.05)])


def interior(size, lamps=False):
    g = Vessel()
    o = plan(size)
    d = o['deck']
    if lamps:
        for y, l, w in [(o['casing']['h'], o['casing']['u'], 3.8),
                        (o['bridge']['top']-.3, o['bridge']['u'], 1.85)] + ([(o['roof']['top']-.3, 30, 5)] if size == 'big' else []):
            for z in range(-int(l)+2, int(l), 4):
                for s in SIDES: g.box('white', s*w, d+y-.04, z, .28, .08, 1.55)
        return g
    for q in o['stairs']:
        if q['from'] != 'sun': stairs(g, q, d)
    for q in o['walls']:
        x, y, z, w, h, l = dims(q, d)
        k, f = q['kind'], q['dir']
        if k in ('seat','helm'):
            swivel(g,x,y,z,f,'pane' if k=='helm' else ('berry' if z < -12 else 'ochre'), k=='helm')
        elif k == 'table':
            g.box('steel', x, y+.36, z, .19, .72, .24)
            g.box('steel', x, y+.045, z, .55, .09, .72)
            g.box('teak', x, y+h-.055, z, w, .11, l)
        elif k == 'sofa':
            seat(g, q, d)
        elif k == 'ballpit':
            for i in range(6):
                for j in range(7):
                    mat = ['ochre', 'sand', 'berry', 'teal'][(i+j*3+i*j)%4]
                    g.box(mat, x+i-2.5, y+.009, z+j-3, .99, .018, .99, skip='lrbkf')
            for a in SIDES:
                g.box('teal', x+a*(w/2-.11), y+.24, z, .22, .48, l)
                g.box('teal', x, y+.24, z+a*(l/2-.11), w-.44, .48, .22)
            g.box('ochre', x, y+.03, z, w-.44, .06, l-.44, skip='lrbkf')
            for a in SIDES:
                g.box('ochre', x+a*(w/2-.11), y+.59, z, .22, .22, l)
                g.box('berry', x, y+.59, z+a*(l/2-.11), w-.44, .22, .22)
            # A hollow box: the balls are the game's, they move (ferry-life-art.js).
        elif k == 'wc':
            g.box('wood',x,y+h/2,z,w,h,l)
            for a in SIDES:
                for t in SIDES:
                    g.box('cream',x+a*w/2,y+1.13,z+t,.06,2.26,1.4)
                    g.box('pane',x+a*(w/2+.04),y+1.67,z+t,.02,.36,.4)
                    g.box('steel',x+a*(w/2+.06),y+1,z+t+.45,.07,.08,.28)
                    g.box('white',x+a*(w/2+.06),y+1.76,z+t,.02,.055,.055)
                    g.box('white',x+a*(w/2+.06),y+1.64,z+t,.02,.14,.08 if t>0 else .13)
        elif k in ('cafe','shop'):
            shop(g,x,y,z,w,h,l,k=='cafe')
        elif k == 'console':
            g.box('pane',x,y+.42,z,w,.84,l)
            g.box('line',x,y+.85,z,w,.13,l)
            for a in range(round(w)):
                v = x+(a-(round(w)-1)/2)*.94
                g.box('dark',v,y+1.06,z-f*.22,.83,.32,.16)
                g.box('teal',v,y+1.07,z-f*.13,.73,.23,.04)
                for i in range(3):
                    g.box('white',v-.23+i*.18,y+1.04+.04*i,z-f*.102,.14,.022,.02)
                for i in range(4): g.box('yellow' if i==0 else 'white',v+(i-1.5)*.15,y+.94,z+f*.23,.08,.05,.1)
    if size == 'big':
        for s in SIDES:
            for z in (-15, 1, 15):
                x, y = s*3.1, d+o['roof']['top']-.52
                g.box('dark',x,y,z,1.1,.43,.09)
                for a in SIDES:
                    g.box('teal',x,y,z+a*.05,.98,.34,.02)
                    g.box('white',x,y,z+a*.07,.76,.045,.02)
                    g.box('yellow',x+.19,y,z+a*.088,.11,.11,.02)
    return g


if __name__ == '__main__':
    pieces = {'body':body, 'inside':interior, 'lamps':partial(interior, lamps=True), 'visor':visor, 'ramp':ramp}
    write({size+k:partial(fn, size) for size in ('big','small') for k,fn in pieces.items()}, .002, 'B2421 FERRIES')

