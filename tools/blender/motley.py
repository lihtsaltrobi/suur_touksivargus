# B2132: what the cars that are like no other share (kolija.py, uisapaisa.py, nutikas.py ...): their bodies come from classic.py, where every
# table is the car's own, the soft lamps and the plastic from tall.py and family.py; here are the pieces those did not have.
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import math
from mathutils import Vector
import classic
from classic import *
from tall import skirt, lens, shape
from family import tall, pillar as corner_rows

def end_lamp(f, way, pts, mat, side_=None, gap=.010):
    """A lamp of a plainer body: flat on the end, pts [(x, z)] of its right half, and side_ [(y, z)] flat on the flank."""
    f.put(way, pts, mat, gap=gap)
    if side_: x = f.surf.hit((3, *side_[0]), SIDE)[0].x; kit.pane(f.g, [(x, y, z) for y, z in side_], mat, (1, 0, 0), f.surf, .008)
def rows_of(surf, *rows, way=-1):
    """Rows for tall() by hand: (height, inner edge from behind, how far ahead of it on the flank its outer edge lies)."""
    res = []
    for h, x, deep in rows: res.append((h, x, surf.hit((x, way * 3.7, h), (0, -way, 0))[0].y - way * deep))
    return res

kit.PALETTE.update(cloth=0x77715a, gold=0xc29a3e)
def run(name, F):
    """classic.run(); F.repaint(colour, middle of a face, where it looks) may give a face of the bare body, near and far, another colour (a canvas top, a white roof)."""
    if hasattr(F, 'repaint'):
        plain_loft = kit.loft
        def loft(*a, **k):
            g = plain_loft(*a, **k); res = []
            for f, m in g.faces:
                P = [g.verts[i] for i in f]; n = sum((P[i].cross(P[(i + 1) % len(P)]) for i in range(len(P))), Vector()); res.append((f, F.repaint(m, sum(P, Vector()) / len(P), n.normalized() if n.length > 1e-9 else n)))
            g.faces = res; return g
        kit.loft = loft
        def plain(g): g.faces = [(f, m) for f, m in g.faces if m != 'black' or max(g.verts[i].z for i in f) > .9]; return g   # its underside goes, a black roof stays
        classic.plain = plain
    classic.run(name, F)
