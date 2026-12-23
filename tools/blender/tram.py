# B1821: the trams made in Blender from code: the new low one of three sections (a raked nose under one black mask, slim
# lamps, skirts down to the rails, a smooth roof) and the old one of two (angular, the ends narrowing in flat planes, single
# round lamps, a window in each its own frame, red below and cream above, bogies in the open). No maker's name or badge.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/tram.py -- --out public/models/tram.glb
#
# In the file: New0_*, New1_*, New2_* and Old0_*, Old1_* (front first), each with lod1_ and lod2_ too.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from transitkit import *
from bus import windows, door

def spans(a, b, doors, w, room=.06):
    out = []
    for y in sorted(doors, reverse=True):
        if a - (y + w / 2 + room) > .3: out.append((a, y + w / 2 + room))
        a = y - w / 2 - room
    return out + ([(a, b)] if a - b > .3 else [])

# ---- the new one ----
NH, NS = 4.8, 1.5
def new_levels(front, rear):
    def end(on, d, bow, r): return (NH - d, bow, r) if on else (NH - .22, 0, .04)
    out = []
    for z, w, d, bow, r, n in ((.14, 1.14, .42, .16, .26, .80), (.30, 1.24, .14, .18, .30, .92), (.78, 1.27, .0, .18, .32, .98), (1.12, 1.27, .06, .18, .32, .98),
                               (1.75, 1.265, .36, .17, .32, .97), (2.36, 1.25, .72, .15, .32, .94), (2.74, 1.22, 1.02, .12, .32, .90), (2.95, 1.10, 1.36, .10, .34, .80), (3.05, .86, 1.85, .08, .34, .60)):
        f, b = end(front, d, bow, r), end(rear, d, bow, r)
        out.append(Level(z, w, f, (-b[0], b[1], b[2]), (NH - NS - .1, n) if front else None, (-NH + NS + .1, n) if rear else None))
    return out
def nose(e, way, lamp, detail):
    """The face at one end: way 1 the front, -1 the rear."""
    Y = NH + .3
    if detail < 2:
        # the mask: from under the windscreen up to the roof, drawn round the corners to the doors
        e.end(way, Y, 'black', [(-1.2, 1.04, 2.93), (-.6, .98, 2.93), (0, .95, 2.93), (.6, .98, 2.93), (1.2, 1.04, 2.93)], .006, facing=.02)
        e.end(way, Y, 'screen', [(-.93, 1.34, 2.36), (-.84, 1.20, 2.42), (0, 1.12, 2.44), (.84, 1.20, 2.42), (.93, 1.34, 2.36)] if not detail else [(-.9, 1.2, 2.4), (.9, 1.2, 2.4)], .012, facing=.3)
        # slim lamps that climb outwards along the foot of the mask
        e.end(way, Y, 'black', [(.34, .70, .80), (.62, .66, .92), (1.10, .74, 1.10)], .010, True)
        e.end(way, Y, lamp, [(.42, .73, .79), (.66, .71, .88), (1.03, .80, 1.04)], .016, True)
    else:
        for mat, pts in (('screen', [(-.92, 1.15), (.92, 1.15), (.86, 2.4), (-.86, 2.4)]), ):
            g = e; g.face([g.add((x, way * (NH + .02 - max(0, z - 1.05) * .55), z)) for x, z in pts], mat, out=(0, way, .5))
        for s in (1, -1): e.face([e.add((s * x, way * (NH - .1), z)) for x, z in ((.5, .72), (1.0, .78), (1.0, 1.02), (.5, .88))], lamp, out=(0, way, 0))
        return
    if detail: return
    e.end(way, Y, 'dark', [(-1.0, .20, .40), (1.0, .20, .40)], .010); e.end(way, Y, 'seam', [(-.42, .44, .455), (.42, .44, .455)], .012)
    e.end(way, Y, 'amber' if way > 0 else 'white', [(1.05, .83, 1.06), (1.10, .86, 1.09)], .018, True)
    e.end(way, Y, 'trim', [(-1.2, .60, .66), (0, .54, .60), (1.2, .60, .66)], .008, facing=.02)

def new(doors, front, rear, roof, detail):
    hull = Hull(new_levels(front, rear), detail); g = Geo()
    shell = hull.shell(lambda i, w: 'black' if i in (3, 4, 5) else 'roof' if i >= 6 else 'dark' if i == 0 else 'paint')
    e = Ends(shell, g) if detail < 2 else None; base = shell
    bends = ([NH - NS - .1] if front else []) + ([-NH + NS + .1] if rear else []); f = Flank(hull, g, bends)
    fy, ry = NH - 1.32 if front else NH - .28, -NH + 1.32 if rear else -NH + .28
    f.rect('black', fy, ry, .98, 2.60, .005); f.rect('trim', fy + (.5 if front else 0), ry - (.5 if rear else 0), .60, .66, .006)
    if front and detail < 2: f.poly('trim', [(fy - .1, .66), (fy - 1.0, .66), (fy - 1.5, .98), (fy - 1.2, .98)], .0065)
    if rear and detail < 2: f.poly('trim', [(ry + .1, .66), (ry + 1.0, .66), (ry + 1.5, .98), (ry + 1.2, .98)], .0065)
    for y in doors: door(f, g, y, 1.24, detail)
    for s, ys in ((1, spans(fy - .12, ry + .12, doors, 1.24)), (-1, [(fy - .12, ry + .12)])):
        for a, b in ys:
            for p, q in windows([(a, b)], 1.75 if not detail else 99 if detail == 2 else 3.5):
                f.rect('glass', p - .025, q + .025, 1.10, 2.38, .011, r=.07 if not detail else 0, sides=(s,))
    if not detail:
        for y in (0,): f.rect('seam', y - .7, y - .69, .30, .60, .008); f.rect('seam', y + .69, y + .7, .30, .60, .008)
        f.rect('seam', fy, ry, 2.655, 2.665, .006)
    k = min(detail, 1)
    if front: nose(e or g, 1, 'head', detail); slab(g, [[(-.80, y, 2.45), (.80, y, 2.45), (.80, y, 2.79), (-.80, y, 2.79)] for y in (NH - 1.4, NH - .745)], 'black')
    else: bellows(g, hull, NH - .22, 1, detail)
    if rear: nose(e or g, -1, 'tail', detail)
    else: bellows(g, hull, -NH + .22, -1, detail)
    # smooth covers over what stands on the roof
    for y0, y1, h in roof: g.extend(shift(cover(y0, y1, k, h), .06))
    if front is False and rear is False:
        pantograph(g, .6, 3.08, k, 1.55)
    if e: e.done()
    base.extend(g); return base
def cover(y0, y1, detail, high):
    g = Geo(); prof = [(1.0, 2.93), (.93, 2.96 + high * .7), (.74, 2.96 + high), (-.74, 2.96 + high), (-.93, 2.96 + high * .7), (-1.0, 2.93)]; rows = []
    for y, k in ((y0, 0), (y0 - .7, 1), (y1 + .7, 1), (y1, 0)): rows.append([g.add((x * (1 if k else .9), y, z if k else 2.93)) for x, z in prof])
    for a, b in zip(rows, rows[1:]):
        for j in range(5): g.face((a[j], a[j + 1], b[j + 1], b[j]), 'roof', away=(0, (y0 + y1) / 2, 2.4))
    if not detail:
        n = max(2, round((y0 - y1) / 1.1))
        for i in range(1, n):
            y = y0 - .7 + (y1 - y0 + 1.4) * i / n
            for s in (1, -1): g.face([g.add((s * (.935 + .003), y + d, 2.96 + q)) for d, q in ((-.3, .05), (.3, .05), (.3, high * .6), (-.3, high * .6))], 'dark', out=(s, 0, 0))
    return g
def shift(g, dz):
    for v in g.verts: v.z += dz
    return g

# ---- the old one ----
OH, ON = 4.45, 1.45
def old_levels(front, rear):
    out = []
    for z, w, d, n in ((.30, 1.20, .06, .80), (.52, 1.255, .0, .84), (.98, 1.255, .0, .84), (1.10, 1.255, .03, .835), (2.20, 1.235, .30, .79), (2.42, 1.225, .33, .775), (2.86, 1.19, .36, .75), (3.0, 1.02, .55, .62)):
        out.append(Level(z, w, (OH - d, .03, .07) if front else (OH - .22, 0, .04), (-(OH - d), .03, .07) if rear else (-(OH - .22), 0, .04), (OH - ON, n) if front else None, (-(OH - ON), n) if rear else None))
    return out
def face(e, way, detail, lamp):
    Y = OH + .3; fr = way > 0
    if detail == 2:
        g = e
        g.face([g.add((x, way * (OH + .015 - max(0, z - 1.05) * .24), z)) for x, z in ((-.74, 1.14), (.74, 1.14), (.70, 2.14), (-.70, 2.14))], 'screen', out=(0, way, 0))
        for s in (1, -1): g.face([g.add((s * x, way * (OH + .012), z)) for x, z in ((.46, .66), (.70, .66), (.70, .88), (.46, .88))], lamp, out=(0, way, 0))
        return
    e.end(way, Y, 'black', [(-.80, 1.10, 2.24), (.80, 1.10, 2.24)], .006); e.end(way, Y, 'screen', [(-.75, 1.20, 2.12), (-.69, 1.14, 2.18), (.69, 1.14, 2.18), (.75, 1.20, 2.12)], .012)
    if detail: e.end(way, Y, lamp, [(.45, .66, .90), (.70, .66, .90)], .014, True); return
    e.end(way, Y, 'trim', [(-.84, .52, .57), (.84, .52, .57)], .008)
    if fr:                                                # one round lamp a side in a chrome ring, small amber ones outside
        e.disc(way, Y, 'chrome', .56, .78, .165, .012, n=12); e.disc(way, Y, 'head', .56, .78, .132, .018, n=12)
        e.end(way, Y, 'amber', [(.735, .70, .86), (.80, .70, .86)], .012, True)
    else:
        for z, mat in ((.90, 'amber'), (.73, 'tail')): e.disc(way, Y, 'chrome', .60, z, .088, .012); e.disc(way, Y, mat, .60, z, .07, .017)
        e.end(way, Y, 'tail', [(-.10, 2.28, 2.34), (.10, 2.28, 2.34)], .012)
    # the coupling behind its flap and the step of the bumper
    e.end(way, Y, 'dark', [(-.24, .34, .66), (.24, .34, .66)], .010); box(e.g, 'dark', 0, way * (OH + .05), .36, 1.30, .16, .12, .02)

def old(doors, front, rear, detail):
    hull = Hull(old_levels(front, rear), detail); g = Geo()
    shell = hull.shell(lambda i, w: 'trim' if i in (3, 4, 5) else 'grey' if i >= 6 else 'dark' if i == 0 else 'paint')
    e = Ends(shell, g) if detail < 2 else None; bends = ([OH - ON] if front else []) + ([-(OH - ON)] if rear else []); f = Flank(hull, g, bends)
    fy, ry = OH - .16 if front else OH - .28, -OH + .16 if rear else -OH + .28
    if not detail: f.rect('black', fy, ry, 1.0, 1.03, .006); f.rect('paint', OH - .47 if front else fy, -OH + .47 if rear else ry, 2.40, 2.46, .006)
    # folding doors of four narrow leaves, red with a tall pane in each
    for y in doors:
        s = (1,); w = 1.24; f.rect('black', y - w / 2, y + w / 2, .34, 2.46, .010, sides=s); n = 4 if not detail else 2
        for i in range(n):
            c = y + w * ((i + .5) / n - .5); q = w / n / 2 - .015
            f.rect('paint', c - q, c + q, .40, 2.40, .014, sides=s); f.rect('glass', c - q + .035, c + q - .035, .92, 2.30, .018, sides=s)
    # the windows one by one with rounded corners, the upper third a tilting pane
    a, b = OH - ON - .08 if front else fy - .06, -OH + ON + .08 if rear else ry + .06
    for s, ys in ((1, spans(a, b, doors, 1.24)), (-1, [(a, b)])):
        for p, q in windows(ys, 1.22 if not detail else 99 if detail == 2 else 2.6):
            f.rect('black', p - .045, q + .045, 1.12, 2.24, .006, r=.09 if not detail else 0, sides=(s,)); f.rect('glass', p - .075, q + .075, 1.15, 2.21, .012, r=.08 if not detail else 0, sides=(s,))
            if not detail: f.rect('black', p - .075, q + .075, 1.88, 1.91, .015, sides=(s,))
    # the slanting sides of the nose: the driver's side panes
    for on, way in ((front, 1), (rear, -1)):
        if on and detail < 2: e.side('black', [(way * (OH - ON + .14), 1.12, 2.22), (way * (OH - .36), 1.12, 2.22)], .006); e.side('glass' if way < 0 else 'screen', [(way * (OH - ON + .20), 1.17, 2.16), (way * (OH - .42), 1.17, 2.16)], .012)
    # the bogie in its opening
    if detail < 2:
        f.poly('well', [(-1.38, .30), (1.38, .30), (1.22, .74), (-1.22, .74)], .010)
        for y in (-.62, .62):
            for s in (1, -1):
                w = wheel(.33, .22, .10, seg=14, detail=1); i = len(g.verts); g.verts += [Vector((s * (p.x + 1.215), y + p.y, p.z + .33)) for p in w.verts]
                g.faces += [(tuple(k + i for k in (t if s > 0 else reversed(t))), 'dark' if m == 'tyre' else 'grey') for t, m in w.faces]
        for s in (1, -1): bar(g, 'dark', (s * 1.27, -.95, .36), (s * 1.27, .95, .36), .06, .12)
    if front:
        face(e or g, 1, detail, 'head'); slab(g, [[(-.74, y, 2.52), (.74, y, 2.52), (.74, y, 2.88), (-.74, y, 2.88)] for y in (OH - .9, OH - .315)], 'black')
        if detail < 2:                                    # round mirrors on thin arms
            for s in (1, -1):
                bar(g, 'black', (s * .95, OH - .45, 2.12), (s * 1.32, OH - .12, 2.06), .03); slab(g, [[(s * 1.32 - u, OH - .13 + d, 1.72), (s * 1.32 + u, OH - .13 + d, 1.72), (s * 1.32 + u, OH - .13 + d, 2.08), (s * 1.32 - u, OH - .13 + d, 2.08)] for d, u in ((0, .09), (.05, .08))], 'black')
    else: bellows(g, hull, OH - .22, 1, detail)
    if rear: face(e or g, -1, detail, 'tail')
    else: bellows(g, hull, -OH + .22, -1, detail)
    k = min(detail, 1)
    if front: pantograph(g, 1.1, 3.02, k, 1.6); box(g, 'dark', 0, -1.9, 3.0, 1.5, 2.2, .20, .05)
    else:
        for y in (1.9, -1.2): box(g, 'dark', 0, y, 3.0, 1.5, 1.9, .20, .05)
    if not detail:
        for y in ((-1.9,) if front else (1.9, -1.2)):
            for i in range(6):
                for s in (1, -1): box(g, 'black', s * .735, y - .7 + i * .28, 3.05, .03, .16, .10)
    if e: e.done()
    shell.extend(g); return shell

def groups():
    out = {}
    for d in (0, 1, 2):
        p = ('', 'lod1_', 'lod2_')[d]
        out['New0_' + p] = new((2.45, -2.70), True, False, ((2.4, -4.2, .22),), d)
        out['New1_' + p] = new((2.60, -2.60), False, False, ((-1.2, -4.2, .22),), d)
        out['New2_' + p] = new((2.70, -2.45), False, True, ((4.2, -2.4, .22),), d)
        out['Old0_' + p], out['Old1_' + p] = old((2.35, -2.3), True, False, d), old((2.3, -2.35), False, True, d)
    return out

if __name__ == '__main__':
    clear(); write('B1821', groups())
