# B1821: the trams made in Blender from code: the new low one of three sections (a rounded nose, a hoop round one black mask, slim
# lamps, skirts down to the rails) and the old one of two (angular, the ends narrowing in flat planes, a pair of round lamps
# in a dark box each side, every window in its own frame, colour below and cream above, folding doors, bogies in the open,
# a scissor of a current collector). Both after sheets of side, front and rear views; the doors stand where the game has them. No maker's name or badge.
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
# After the sheet (30.8 m long there, 29.6 here; heights times .88): a face of black glass like a drop, low point at .7, in a hoop of the
# line's colour that runs from the roof down both sides of the nose to slim lamps; a pale chin and pale flanks under one long band
# of windows, the line's colour again along the skirt; behind the hoop ends at a straight edge over separate red lamps.
NH, NS = 4.8, 1.5
RAKE = ((.12, 1.14, .30, .16, .26, .90), (.26, 1.24, .08, .20, .32, 1.02), (.74, 1.27, .0, .22, .36, 1.08), (1.10, 1.27, .05, .22, .38, 1.08),
        (1.75, 1.265, .32, .21, .38, 1.07), (2.36, 1.25, .70, .19, .38, 1.04), (2.68, 1.23, .96, .16, .38, 1.0), (2.94, 1.11, 1.32, .13, .38, .90), (3.05, .86, 1.85, .10, .34, .66))
def back_of(z):
    """How far behind the tip the face lies at the height z."""
    for a, b in zip(RAKE, RAKE[1:]):
        if z <= b[0]: return a[2] + (b[2] - a[2]) * max(0, z - a[0]) / (b[0] - a[0])
    return RAKE[-1][2]
def new_levels(front, rear):
    def end(on, d, bow, r): return (NH - d, bow, r) if on else (NH - .22, 0, .04)
    out = []
    for z, w, d, bow, r, n in RAKE:
        f, b = end(front, d, bow, r), end(rear, d, bow, r)
        out.append(Level(z, w, f, (-b[0], b[1], b[2]), (NH - NS - .1, n) if front else None, (-NH + NS + .1, n) if rear else None))
    return out
def nose(e, way, lamp, detail):
    """The face at one end: way 1 the front, -1 the rear."""
    Y = NH + .3; fr = way > 0
    if detail == 2:                                       # the hoop, the mask, the pane and the lamps, nothing else
        low = .56 if fr else 1.12
        e.end(way, Y, 'paint', [(-1.2, 1.0 if fr else low, 3.0), (-.46, low, 3.04), (.46, low, 3.04), (1.2, 1.0 if fr else low, 3.0)], .02, deep=2.6, facing=.3)
        e.end(way, Y, 'black', [(-1.0, 1.2, 2.8), (-.4, .74 if fr else 1.24, 3.0), (.4, .74 if fr else 1.24, 3.0), (1.0, 1.2, 2.8)], .04, deep=2.6, facing=.3)
        e.end(way, Y, 'screen', [(-.9, 1.3, 2.4), (.9, 1.3, 2.4)], .06, facing=.3)
        e.end(way, Y, lamp, [(.58, .64, .76), (1.17, .88, 1.12)] if fr else [(.60, .85, 1.0), (1.18, .88, 1.08)], .05, True, facing=.3)
        return
    # the hoop on the flanks: a band that follows the rake from the roof down to the lamps
    lean = [.72, 1.13, 1.72, 2.33, 2.61] if fr else [1.13, 1.72, 2.33, 2.61]
    e.side('paint', [(way * (NH - back_of(z) - .72), z, 3.0) for z in lean], .007, facing=.02)
    e.side('paint', [(way * (NH + .02), .72 if fr else 1.12, 3.0), (way * (NH - back_of(lean[0]) - .72), .72 if fr else 1.12, 3.0)], .007, facing=.02)
    # the side window before the door ends along the hoop
    e.side('glass', [(way * (NH - 1.31), 1.20, 1.94), (way * (NH - 1.18), 1.20, 1.72), (way * (NH - .93), 1.20, 1.27)], .012)
    if fr:
        e.end(way, Y, 'paint', [(-1.29, .98, 3.0), (-1.0, .76, 3.02), (-.46, .56, 3.04), (0, .53, 3.04), (.46, .56, 3.04), (1.0, .76, 3.02), (1.29, .98, 3.0)], .010, deep=2.6, facing=.45)
        e.end(way, Y, 'black', [(-1.08, 1.42, 2.60), (-.98, 1.12, 2.78), (-.76, .90, 2.88), (-.40, .72, 3.03), (0, .68, 3.04), (.40, .72, 3.03), (.76, .90, 2.88), (.98, 1.12, 2.78), (1.08, 1.42, 2.60)] if not detail else [(-1.05, 1.2, 2.8), (-.4, .72, 3.0), (.4, .72, 3.0), (1.05, 1.2, 2.8)], .016, deep=2.6, facing=.45)
        e.end(way, Y, 'screen', [(-.96, 1.42, 2.36), (-.86, 1.22, 2.42), (0, 1.12, 2.44), (.86, 1.22, 2.42), (.96, 1.42, 2.36)] if not detail else [(-.92, 1.25, 2.4), (.92, 1.25, 2.4)], .022, facing=.2)
        e.end(way, Y, 'black', [(.50, .60, .70), (.74, .62, .92), (1.10, .78, 1.16), (1.24, .90, 1.20)], .020, True, facing=.3)
        e.end(way, Y, lamp, [(.58, .635, .69), (.78, .67, .86), (1.08, .81, 1.09), (1.17, .90, 1.12)], .028, True, facing=.35)
    else:
        e.end(way, Y, 'paint', [(-1.29, 1.12, 3.0), (-1.0, 1.12, 3.02), (0, 1.12, 3.04), (1.0, 1.12, 3.02), (1.29, 1.12, 3.0)], .010, deep=2.6, facing=.45)
        e.end(way, Y, 'black', [(-1.06, 1.26, 2.62), (-.96, 1.21, 2.80), (-.40, 1.21, 3.03), (.40, 1.21, 3.03), (.96, 1.21, 2.80), (1.06, 1.26, 2.62)], .016, deep=2.6, facing=.45)
        e.end(way, Y, 'screen', [(-.95, 1.36, 2.36), (-.86, 1.30, 2.42), (.86, 1.30, 2.42), (.95, 1.36, 2.36)], .022, facing=.2)
        e.end(way, Y, 'black', [(.56, .82, 1.02), (1.24, .86, 1.10)], .014, True, facing=.3); e.end(way, Y, lamp, [(.60, .86, .98), (1.18, .90, 1.06)], .022, True, facing=.35)
    if detail: return
    if fr: e.end(way, Y, 'dark', [(.76, .665, .69), (1.12, .84, .865)], .034, True)          # the lens parted along its length
    else: e.end(way, Y, 'white', [(.62, .90, .94), (.86, .915, .955)], .028, True)
    e.end(way, Y, 'seam', [(-1.2, .46, .472), (0, .40, .412), (1.2, .46, .472)], .008, facing=.02)
    e.end(way, Y, 'amber', [(1.0, .30, .35), (1.14, .30, .35)], .012, True)

def new(doors, front, rear, roof, detail):
    hull = Hull(new_levels(front, rear), detail); g = Geo()
    shell = hull.shell(lambda i, w: 'black' if i in (3, 4, 5) else 'paint' if i in (0, 6) else 'dark' if i > 6 else 'roof', cap='dark')
    e = Ends(shell, g); base = shell
    bends = ([NH - NS - .1] if front else []) + ([-NH + NS + .1] if rear else []); f = Flank(hull, g, bends)
    fy, ry = NH - 1.32 if front else NH - .28, -NH + 1.32 if rear else -NH + .28
    f.rect('black', fy, ry, 1.02, 2.66, .005); f.rect('trim', fy, ry, .97, 1.02, .006)
    for y in doors: door(f, g, y, 1.24, detail)
    for s, ys in ((1, spans(fy - .12, ry + .12, doors, 1.24)), (-1, [(fy - .12, ry + .12)])):
        for a, b in ys:
            for p, q in windows([(a, b)], 1.75 if not detail else 99 if detail == 2 else 3.5):
                f.rect('glass', p - .025, q + .025, 1.14, 2.40, .011, r=.07 if not detail else 0, sides=(s,))
    if not detail:
        for y in (.7, -.7): f.rect('seam', y - .005, y + .005, .28, .97, .008)
    k = min(detail, 1)
    if front: nose(e, 1, 'head', detail)
    else: bellows(g, hull, NH - .22, 1, detail)
    if rear: nose(e, -1, 'tail', detail)
    else: bellows(g, hull, -NH + .22, -1, detail)
    # flat dark boxes on the roof
    for y0, y1, h in roof: g.extend(shift(cover(y0, y1, k, h), .06))
    if front is False and rear is False:
        pantograph(g, .6, 3.08, k, 1.55)
    e.done()
    base.extend(g); return base
def cover(y0, y1, detail, high):
    g = Geo(); prof = [(1.0, 2.93), (.93, 2.96 + high * .7), (.74, 2.96 + high), (-.74, 2.96 + high), (-.93, 2.96 + high * .7), (-1.0, 2.93)]; rows = []
    for y, k in ((y0, 0), (y0 - .7, 1), (y1 + .7, 1), (y1, 0)): rows.append([g.add((x * (1 if k else .9), y, z if k else 2.93)) for x, z in prof])
    for a, b in zip(rows, rows[1:]):
        for j in range(5): g.face((a[j], a[j + 1], b[j + 1], b[j]), 'grey', away=(0, (y0 + y1) / 2, 2.4))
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
    for z, w, d, n in ((.28, 1.20, .10, .78), (.56, 1.255, .02, .83), (1.24, 1.255, .0, .84), (1.36, 1.255, .02, .835), (2.50, 1.23, .32, .77), (2.60, 1.225, .34, .765), (2.86, 1.18, .39, .74), (3.0, 1.0, .58, .60)):
        out.append(Level(z, w, (OH - d, .03, .07) if front else (OH - .22, 0, .04), (-(OH - d), .03, .07) if rear else (-(OH - .22), 0, .04), (OH - ON, n) if front else None, (-(OH - ON), n) if rear else None))
    return out
def face(e, way, detail, lamp):
    Y = OH + .3; fr = way > 0
    if detail == 2:
        g = e
        g.face([g.add((x, way * (OH + .015 - max(0, z - 1.3) * .27), z)) for x, z in ((-.80, 1.42), (.80, 1.42), (.75, 2.80 if fr else 2.5), (-.75, 2.80 if fr else 2.5))], 'screen', out=(0, way, 0))
        for s in (1, -1): g.face([g.add((s * x, way * (OH + .012), z)) for x, z in ((.40, .72), (.80, .72), (.80, .96), (.40, .96))], lamp, out=(0, way, 0))
        return
    # one flat screen, over it the deep dark header of the line's number
    e.end(way, Y, 'black', [(-.82, 1.36, 2.88 if fr else 2.58), (.82, 1.36, 2.88 if fr else 2.58)], .006)
    e.end(way, Y, 'screen', [(-.77, 1.46, 2.40), (-.71, 1.40, 2.46), (.71, 1.40, 2.46), (.77, 1.46, 2.40)], .012)
    if fr: e.end(way, Y, 'black', [(.35, .72, .95), (.40, .68, .99), (.84, .68, .99), (.89, .72, .95)], .010, True)
    else: e.end(way, Y, 'black', [(.56, .66, 1.18), (.82, .66, 1.18)], .010, True)
    if detail: e.end(way, Y, lamp, [(.40, .73, .94), (.84, .73, .94)] if fr else [(.60, .90, 1.14), (.78, .90, 1.14)], .016, True); return
    if fr:                                                # the pair of round lamps in its dark box
        for x in (.505, .735): e.disc(way, Y, 'chrome', x, .835, .118, .015, n=12); e.disc(way, Y, 'head', x, .835, .094, .021, n=10)
        for s in (.10, -.34): bar(e.g, 'black', (s, OH - .02, 1.47), (s - .26, OH - .17, 2.02), .025)       # the wipers
    else:
        for z0, z1, mat in ((.95, 1.14, 'tail'), (.82, .93, 'white'), (.70, .80, 'amber')): e.end(way, Y, mat, [(.60, z0, z1), (.78, z0, z1)], .017, True)
        e.end(way, Y, 'tail', [(-.10, 2.66, 2.72), (.10, 2.66, 2.72)], .012)
    # the step of the bumper right across and the coupling behind its flap
    e.end(way, Y, 'seam', [(-1.0, .555, .575), (1.0, .555, .575)], .010); box(e.g, 'paint', 0, way * (OH + .02), .40, 1.64, .16, .14, .02)
    e.end(way, Y, 'dark', [(-.24, .30, .40), (.24, .30, .40)], .010)

def scissor(g, y, z, detail, top):
    """The current collector whose arms make a diamond: seen from the side it tells the old tram from afar."""
    bar(g, 'dark', (-.5, y - .55, z + .08), (.5, y - .55, z + .08), .07); bar(g, 'dark', (-.5, y + .55, z + .08), (.5, y + .55, z + .08), .07)
    mid = z + .12 + (top - .12) * .52
    for s in ((-1, 1) if not detail else (0,)):
        if s: bar(g, 'dark', (s * .5, y - .6, z + .06), (s * .5, y + .6, z + .06), .07)
        for w in (1, -1):
            bar(g, 'grey', (s * .48, y + w * .30, z + .12), (s * .44, y + w * .92, mid), .05); bar(g, 'grey', (s * .44, y + w * .92, mid), (s * .30, y + w * .06, z + top), .04)
    for w in (1, -1) if not detail else ():
        bar(g, 'grey', (-.46, y + w * .92, mid), (.46, y + w * .92, mid), .04)
    for d in ((-.10, .10) if not detail else (0,)):
        bar(g, 'black', (-.62, y + d, z + top + .03), (.62, y + d, z + top + .03), .05)
        for s in (1, -1): bar(g, 'black', (s * .62, y + d, z + top + .03), (s * .84, y + d, z + top - .13), .045)

def old(doors, front, rear, detail):
    hull = Hull(old_levels(front, rear), detail); g = Geo()
    shell = hull.shell(lambda i, w: 'trim' if i >= 2 else 'paint', cap='roof')
    e = Ends(shell, g) if detail < 2 else None; bends = ([OH - ON] if front else []) + ([-(OH - ON)] if rear else []); f = Flank(hull, g, bends)
    fy, ry = OH - .16 if front else OH - .28, -OH + .16 if rear else -OH + .28
    if not detail:
        f.rect('seam', fy, ry, .555, .57, .006); f.rect('grey', OH - .47 if front else fy, -OH + .47 if rear else ry, 2.80, 2.83, .008)
    # folding doors: four narrow leaves in pale frames, each with a tall pane, right down through the colour
    for y in doors:
        s = (1,); w = 1.24; f.rect('black', y - w / 2 - .02, y + w / 2 + .02, .30, 2.56, .010, sides=s); n = 4 if not detail else 2
        for i in range(n):
            c = y + w * ((i + .5) / n - .5); q = w / n / 2 - .010
            f.rect('trim', c - q, c + q, .34, 2.53, .014, sides=s); f.rect('black', c - q + .045, c + q - .045, .76, 2.42, .017, r=.05 if not detail else 0, sides=s)
            if not detail: f.rect('glass', c - q + .062, c + q - .062, .80, 2.38, .020, r=.04, sides=s)
    # the windows one by one with rounded corners and white pillars between, the upper quarter a tilting pane
    a, b = OH - ON - .08 if front else fy - .06, -OH + ON + .08 if rear else ry + .06
    for s, ys in ((1, spans(a, b, doors, 1.24)), (-1, [(a, b)])):
        for p, q in windows(ys, 1.35 if not detail else 99 if detail == 2 else 2.6):
            f.rect('black', p - .05, q + .05, 1.36, 2.52, .006, r=.09 if not detail else 0, sides=(s,)); f.rect('glass', p - .085, q + .085, 1.40, 2.48, .012, r=.08 if not detail else 0, sides=(s,))
            if not detail and p - q > .6: f.rect('black', p - .085, q + .085, 2.20, 2.23, .015, sides=(s,))
    # the slanting sides of the nose, each with a pane that leans with the screen
    for on, way in ((front, 1), (rear, -1)):
        if on and detail < 2:
            for m, o, up in (('black', 0, .006), ('glass', .05, .012)):
                e.side(m, [(way * (OH - ON + .16 + o), 1.36 + o, 2.52 - o), (way * (OH - .50 - o), 1.36 + o, 2.52 - o), (way * (OH - .24 - o), 1.36 + o, 1.52 + o)], up)
    # the bogie in its opening
    if detail < 2:
        f.poly('well', [(-1.38, .28), (1.38, .28), (1.22, .74), (-1.22, .74)], .010)
        for y in (-.62, .62):
            for s in (1, -1):
                w = wheel(.33, .22, .10, seg=14, detail=1); i = len(g.verts); g.verts += [Vector((s * (p.x + 1.215), y + p.y, p.z + .33)) for p in w.verts]
                g.faces += [(tuple(k + i for k in (t if s > 0 else reversed(t))), 'dark' if m == 'tyre' else 'grey') for t, m in w.faces]
        for s in (1, -1): bar(g, 'dark', (s * 1.27, -.95, .36), (s * 1.27, .95, .36), .06, .12)
    if front:
        face(e or g, 1, detail, 'head'); slab(g, [[(-.74, y, 2.52), (.74, y, 2.52), (.74, y, 2.88), (-.74, y, 2.88)] for y in (OH - .9, OH - .315)], 'black')
        if detail < 2:                                    # round mirrors on thin arms
            for s in (1, -1):
                bar(g, 'black', (s * .95, OH - .45, 2.30), (s * 1.34, OH - .08, 2.26), .03); slab(g, [[(s * 1.34 - u, OH - .09 + d, 1.90), (s * 1.34 + u, OH - .09 + d, 1.90), (s * 1.34 + u, OH - .09 + d, 2.28), (s * 1.34 - u, OH - .09 + d, 2.28)] for d, u in ((0, .09), (.05, .08))], 'black')
    else: bellows(g, hull, OH - .22, 1, detail)
    if rear: face(e or g, -1, detail, 'tail')
    else: bellows(g, hull, -OH + .22, -1, detail)
    k = min(detail, 1); boxes = (-1.5,) if front else (1.5,)
    if front: scissor(g, 1.2, 3.02, k, 1.6)
    for y in boxes:                                       # one pale box on each roof with its grilles
        box(g, 'roof', 0, y, 2.98, 1.30, 2.1, .42, .05)
        if not detail:
            for u in (-.62, .62):
                for s in (1, -1):
                    slab(g, [[(s * (.655 + d - .05 * (z - 2.98) / .42), y + u + q, z) for q, z in ((-.24, 3.07), (.24, 3.07), (.24, 3.30), (-.24, 3.30))] for d in (-.02, .008)], 'dark')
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
