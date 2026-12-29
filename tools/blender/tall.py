# B2129: what the tall cars of the streets have beyond family.py: dark plastic round the foot of the body, a side window whose foot kicks up
# before its end, rails that fit any roof, and the dark parts of the plainer bodies. A car's script imports it instead of family.py and gives
# the same numbers; besides them in F:
#   clad        (low, high) of the dark band along the doors, also shown by the plainer body
#   far         its rears may stand with a high dark bumper: the first two are drawn in both plainer bodies
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import family
from family import *

def skirt(surf, g, way, cols, mat='black', lift=.008):
    """Dark plastic across an end and round its corners, cols as of kit.around_end()."""
    kit.around_end(surf, g, mat, way, 38 if way > 0 else 42, cols, lift)
    _, u, lo, hi = cols[-1]; _, v, lo1, hi1 = cols[-2]; at = lambda y: getattr(surf.hit((3, y, lo + .03), SIDE)[0], 'x', 0); e = u; x = at(u)
    while abs(e - u) < .06 and at(e - way * .003) > x - .03: e -= way * .003   # to the very edge of the wheel arch
    band(surf, g, mat, [((3, y, a), (3, y, b), SIDE) for y, a, b in ((e, lo, hi), (u + (v - u) * .8, lo + (lo1 - lo) * .8, hi + (hi1 - hi) * .8))], lift, 1, True)   # the slanting cut leaves a wedge at the wheel
def lens(surf, g, way, cols, mat, edge='black', **k):
    """family.lens(), its upper edge kept off the bonnet and the crest of the wing: seen from ahead or the side those lie almost flat, and a lamp a centimetre too high runs far over them."""
    def low(kind, at, lo, hi):
        far = lambda z: surf.hit((at, way * 3.7, z), (0, -way, 0))[0] if kind == 'x' else surf.hit((3, at, z), SIDE)[0]
        while hi > lo + .015 and ((a := far(hi + .012)) is None or (b := far(hi)) is None or (a - b).to_2d().length > .028): hi -= .004
        return kind, at, lo, hi
    cols = [low(*c) for c in cols]
    for e in (0, .007, .014, -.007) if edge else ():
        had = len(g.faces); template.lens_edge(surf, g, way, k.get('slant') or (38 if way > 0 else 42), [(q, a + (e if q == 'x' else -e), lo - abs(e) / 3, hi) for q, a, lo, hi in cols], edge)
        if len(g.faces) > had: break
    for e in (0, .0015, -.0015, .003):                       # the exact cut now and then finds nothing
        had = len(g.faces); field(surf, g, way, [(q, a + e, lo + e, hi + e) for q, a, lo, hi in cols], mat, k.get('lift', .007), k.get('slant'))
        if len(g.faces) > had: return
def doors(n, lo, hi, lift=.010, mat='black'):
    """The dark band along the doors from arch to arch, as a crease of flank()."""
    a, b = n[0] - n[1], -n[0] + n[1]; z = (lo + hi) / 2; return ([(a + .03, z), ((a + b) / 2, z), (b - .03, z)], hi - lo, mat, lift)
def shape(surf, g, pts, mat='paint', lift=.006):
    """A piece of the side by its closed convex outline (y, z)."""
    band(surf, g, mat, [((3, y, lo), (3, y, hi), SIDE) for y, lo, hi in outline(pts)], lift, 1, True)
def corner(surf, g, line_, over, edge="chrome", w=.018):
    """Paint over the last upper corner of the side glass: line_, how the window ends instead [(y, z)] from its head backwards and down, over: a height in the roof's side."""
    a, b = line_[0], line_[-1]; shape(surf, g, [*line_, (b[0] - .10, b[1]), (b[0] - .10, over), (a[0], over)], "paint", .010); line(surf, g, side(line_), SIDE, w, edge, .014)
def strip(surf, g, way, cols, mat, lift=.006):
    """A piece across the middle of an end by its right half: (x, low, high) from the middle outwards."""
    band(surf, g, mat, flat(way, mirrored(cols)), lift)
def kick(surf, g, pts, low, edge='black', w=.018, lift=.006):
    """Paint over the last lower corner of the side glass: pts, the line (y, z) the window's foot takes instead, front first, low: under the belt."""
    band(surf, g, 'paint', [((3, y, low), (3, y, z), SIDE) for y, z in pts], lift, 1, True); line(surf, g, side(pts), SIDE, w, edge, lift + .005)
def rails(surf, g, x, mat, a, b, high=.045, foot=()):
    """Roof rails from y a back to b, closed at both ends; foot: where they stand on the roof between."""
    m = (a + b) / 2
    for e in (1, -1):
        rows = []
        for y, h in ((a, 0), (a - .14, high * .8), (m, high), (b + .16, high * .8), (b, 0)):
            z = surf.hit((e * x, y, 3), DOWN)[0].z + h; rows.append([(e * x - .018, y, z - .010), (e * x + .018, y, z - .010), (e * x + .013, y, z + .018), (e * x - .013, y, z + .018)])
        kit.slab(g, rows, mat)
        for y in foot:
            z = surf.hit((e * x, y, 3), DOWN)[0].z; kit.slab(g, [[(e * x + p, y + q, z + h) for p, q in ((-.012, -.04), (.012, -.04), (.012, .04), (-.012, .04))] for h in (-.02, high)], mat)

plain_far = family.far
def far(s, surf, lod, n, c, q):
    g = plain_far(s, surf, lod, n, c, {**q, 'fronts': (), 'rears': ()}); xs = (.001, .1, .2, .4); hs = [.34 + .06 * i for i in range(12)]   # a tall car's end is foremost higher up than family.far() looks
    for list_, way, d, most in ((q['fronts'], 1, BACK_ON, max), (q.get('rears', ()), -1, BACK, min)):
        zs = [h for h in hs if h < max((o[3] for o in list_), default=0) + .06]; e = most(p.y for p in (surf.hit((a, 3 * way, h), d)[0] for a in xs for h in zs) if p) if zs else 0
        for i, (a, b, lo, hi, mat) in enumerate(list_):
            if lod == 1 or i < (2 if way > 0 else q.get('both', 1)): kit.across(g, e + way * (.010 + .004 * i), way, a, b, lo, hi, mat)
    if lod == 1 and q.get('clad'):
        a, b = n.AXLE - n.ARCH_R['front'], -n.AXLE + n.ARCH_R['rear']; lo, hi = q['clad']; pane(g, [(.94, a, lo), (.94, b, lo), (.94, b, hi), (.94, a, hi)], 'black', (1, 0, 0), surf, .006)
    return g
family.far = far
