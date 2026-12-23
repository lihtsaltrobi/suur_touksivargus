# B1825: the ten kinds of tree of the game (public/tree-rules.js KINDS), made in Blender from code: crowns of a few chunky
# clumps with windows of sky between them, trunks that bend and fork, and for the leafy kinds a bare crown of their own.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/trees.py -- --out public/models/trees.glb
#
# In the file a mesh is <Kind>[_bare][_far]_<part>: Oak_crown, Oak_bare_wood, Oak_far_crown, Oak_bare_far_wood. Parts:
#   wood      trunk, limbs, twigs, bark marks: the vertex colour is the bark's own
#   crown     the vertex colour is a tone only, HALF of it (.5 = the palette's own green), as a file's colours end at 1.
#             public/grove.js multiplies the palette (CROWN) with it, so the season and the tree's tint stay the game's.
#             Red is the tone, green how much of a conifer's snow lies there.
#   berries   a rowan's
# Frame here: the game's, x right, y up, metres, the foot at 0 (turned into Blender's z up at the end). One unit for every
# kind: a tree some 6 m tall. grove.js stretches it by the kind's `form`, so a kind is drawn here that much slimmer or wider
# than it stands in the game.
#
# A crown is a list of clumps: (azimuth, distance from the middle, height, half size outwards, across, up, tone, corners
# [, (outwards, down) of a hanging tip]). Each is the convex hull of its corners, the faces hidden in other clumps are
# dropped. Keep the triangles low (tests/grove.test.mjs holds the limits): hundreds stand in one picture.
import bpy, bmesh, math, os, random, sys
from mathutils import Vector

V = Vector
UP = V((0, 1, 0))
L, M, D = 1.14, 1.0, .84     # the tones of a clump: light, middle, dark


def linear(c):
    c /= 255
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4


def rgb(h): return V((linear(h >> 16 & 255), linear(h >> 8 & 255), linear(h & 255)))
def polar(az, r, y): a = math.radians(az); return V((math.cos(a) * r, y, math.sin(a) * r))
def smooth(v, a, b): t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t)


class Bark:
    # Colours by height, [(height, colour), ...], darker towards the ground.
    def __init__(self, *bands, foot=.7): self.bands, self.foot = [(y, rgb(c)) for y, c in bands], foot
    def __call__(self, p):
        b, y = self.bands, p.y
        c = b[-1][1]
        if y <= b[0][0]: c = b[0][1]
        else:
            for (y0, c0), (y1, c1) in zip(b, b[1:]):
                if y < y1: c = c0.lerp(c1, (y - y0) / (y1 - y0)); break
        return c * (self.foot + (1 - self.foot) * smooth(y, 0, 1.5))


class Part:
    def __init__(self): self.tris = []
    def tri(self, a, b, c, col):
        if (b - a).cross(c - a).length < 1e-6: return
        self.tris.append(((a, b, c), tuple(col(p) if callable(col) else col for p in (a, b, c))))

    # A tube along [(point, radius), ...]; it ends in a point where the last radius is 0. With three sides one of its faces
    # looks up, a little to one side, so the snow lies on it.
    def tube(self, path, sides, col, turn=-47):
        rings, ref = [], None
        for i, (p, r) in enumerate(path):
            a, b = path[max(0, i - 1)][0], path[min(len(path) - 1, i + 1)][0]
            d = (b - a).normalized()
            u = UP if abs(d.y) < .93 else V((1, 0, 0))
            if ref is not None and abs(d.y) >= .8: u = ref
            u = (u - d * u.dot(d)).normalized(); ref = u; w = d.cross(u)
            if r <= 0: rings.append([p]); continue
            rings.append([p + (u * math.cos(t) + w * math.sin(t)) * r for t in (math.radians(turn + 360 * k / sides) for k in range(sides))])
        for A, B in zip(rings, rings[1:]):
            for k in range(sides):
                n = (k + 1) % sides
                if len(B) == 1: self.tri(A[k], A[n], B[0], col)
                else: self.tri(A[k], A[n], B[n], col); self.tri(A[k], B[n], B[k], col)
        return rings


class Clump:
    # n corners spread evenly over a box-like egg, each a little off its place, flat below; tip: a corner that hangs.
    def __init__(self, seed, az, r, y, out, across, up, tone, n, tip=None, gain=1):
        rnd = random.Random(seed)
        c, a = polar(az, r, y), math.radians(az)
        eo, ea = V((math.cos(a), 0, math.sin(a))), V((-math.sin(a), 0, math.cos(a)))
        pts, spin = [], rnd.random() * 6.28
        for i in range(n):
            h = 1 - 2 * (i + .5) / n; s = math.sqrt(1 - h * h); t = spin + i * 2.39996 + rnd.uniform(-.22, .22)
            q = V((s * math.cos(t), h + rnd.uniform(-.08, .08), s * math.sin(t)))
            pts.append(V([math.copysign(abs(v) ** (.8 if n > 7 else 1), v) for v in q]))
        size = [max(abs(p[k]) for p in pts) for k in range(3)]
        top = max(p.y for p in pts)
        pts = [V((p.x / size[0], p.y / top if p.y > 0 else p.y / size[1] * .8, p.z / size[2])) for p in pts]
        self.c, self.up, self.tone = c, up, tone * gain
        world = [c + eo * p.x * out + UP * p.y * up + ea * p.z * across for p in pts]
        if tip: world.append(c + eo * tip[0] - UP * tip[1])
        bm = bmesh.new()
        for p in world: bm.verts.new(p)
        got = bmesh.ops.convex_hull(bm, input=bm.verts)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        mid = sum(world, V()) / len(world)
        self.faces = []
        for f in bm.faces:
            q = [v.co.copy() for v in f.verts]
            nrm = (q[1] - q[0]).cross(q[2] - q[0])
            if nrm.dot(q[0] - mid) < 0: q.reverse(); nrm = -nrm
            self.faces.append((q, nrm.normalized()))
        bm.free()
    def inside(self, p, slack=.01): return all(n.dot(p - q[0]) < slack for q, n in self.faces)
    def colour(self, p):
        t = self.tone * (1 + .1 * max(-1.3, min(1, (p.y - self.c.y) / self.up))) / 2
        return V((t, 1, 0))


def hidden(tri, clumps):
    a, b, c = tri
    return all(any(k.inside(p) for k in clumps) for p in (a, b, c, (a + b) / 2, (b + c) / 2, (a + c) / 2, (a + b + c) / 3))


def crown(rows, seed, gain=1):
    clumps, part = [Clump(seed * 100 + i, *row, gain=gain) for i, row in enumerate(rows)], Part()
    for i, k in enumerate(clumps):
        rest = clumps[:i] + clumps[i + 1:]
        for q, _ in k.faces:
            if not hidden(q, rest): part.tri(*q, k.colour)
    return part, clumps


def pruned(part, clumps):
    part.tris = [t for t in part.tris if not hidden(t[0], clumps)]
    return part


# A limb from the trunk: from (az, y0) out over [(distance, height), ...]. at(y): the trunk's middle at that height.
def limb(part, at, az, y0, way, r0, r1, col, sides=3, sway=0):
    path, n = [(at(y0), r0)], len(way)
    for i, (r, y) in enumerate(way):
        base = at(min(y0, y)); q = polar(az + sway * (i % 2 * 2 - 1), r, y); q.x += base.x; q.z += base.z
        path.append((q, r0 + (r1 - r0) * (i + 1) / n))
    part.tube(path, sides, col)
    return path


def along(trunk):
    def at(y):
        for (p, _), (q, _) in zip(trunk, trunk[1:]):
            if y <= q.y: return p.lerp(q, (y - p.y) / (q.y - p.y))
        return trunk[-1][0].copy()
    return at


def trunk_of(rows): return [(V((x, y, z)), r) for x, y, z, r in rows]


# ---------------------------------------------------------------------------------------------------------- the kinds
WHITE = Bark((0, 0xc8beb3), (.5, 0xf1eae0), (4, 0xeae3d9), (6, 0xb9ada1), foot=.8)
TREES = {
    # A loose spire on a white, marked trunk; three sprays hang free on thin white arches.
    'Birch': dict(bark=WHITE, twig=0x6d5a54, sides=5,
        trunk=[(0, 0, 0, .25), (-.02, .38, 0, .165), (-.1, 1.6, .04, .145), (.14, 2.6, 0, .115), (.05, 4.6, 0, .05)],
        marks=[(.62, 0), (.95, 2), (1.3, 4), (1.5, 1), (1.95, 3), (2.25, 0), (2.75, 2), (3.0, 4)],
        limbs=[(345, 2.4, [(.95, 3.1), (1.7, 2.8)], .08, 0), (190, 2.75, [(.85, 3.4), (1.6, 3.05)], .08, 0), (95, 2.2, [(.8, 3.05), (1.4, 2.9)], .07, 0)],
        crown=[(0, .18, 5.02, 1.0, .97, .98, L, 10), (185, .95, 4.25, .82, .75, .62, L, 9, (.55, .95)), (15, 1.05, 3.95, .75, .72, .66, M, 9, (.4, 1.05)),
               (100, .8, 4.1, .75, .75, .66, M, 8, (.4, 1.05)), (280, .8, 3.75, .62, .62, .6, D, 7, (.3, 1.0)),
               (190, 1.62, 2.65, .36, .4, .5, L, 6, (.02, .95)), (345, 1.72, 2.4, .36, .4, .5, M, 6, (.02, .95)), (95, 1.45, 2.6, .36, .36, .45, M, 6, (.05, .8))],
        far=dict(trunk=(.22, 3.6), crown=[(0, .15, 5.05, 1.05, 1.0, .95, L, 6), (190, 1.0, 3.75, .95, 1.0, .85, M, 5, (.4, 1.6)), (20, 1.05, 3.55, .95, 1.05, .85, D, 5, (.4, 1.6))]),
        bare=dict(trunk=[(0, 0, 0, .25), (-.02, .38, 0, .165), (-.1, 1.6, .04, .145), (.1, 2.9, 0, .11), (.0, 4.4, -.04, .075), (.2, 5.5, 0, .035)],
            arms=[(340, 2.0, [(.8, 2.95), (1.6, 2.9)], .075), (190, 2.6, [(.8, 3.55), (1.6, 3.5)], .07), (85, 3.1, [(.7, 3.95), (1.4, 3.95)], .065), (265, 3.4, [(.7, 4.3), (1.35, 4.2)], .065),
                  (20, 4.0, [(.6, 4.85), (1.15, 4.85)], .055), (170, 4.7, [(.45, 5.35), (.9, 5.3)], .045), (300, 5.4, [(.3, 5.85), (.65, 5.75)], .035)],
            twigs=('hang', 1.25, .036))),
    # A narrow broken spire: every tier a star of drooping boughs, the lowest just above the ground.
    'Spruce': dict(bark=Bark((0, 0x584034), (2, 0x674b38)), sides=5, trunk=[(0, 0, 0, .27), (0, .3, 0, .17), (0, 1.6, 0, .13)],
        # apex, height of the tips, reach, boughs, turn, closed: 1 with a floor, 0 only lips, -1 far, -2 far and a plain cone
        tiers=[(2.5, .62, 1.8, 6, 0, 1), (3.35, 1.72, 1.5, 5, 40, 1), (4.2, 2.8, 1.18, 5, 5, 0), (5.0, 3.85, .86, 4, 50, 0), (6.0, 4.75, .55, 4, 10, 0)],
        far=dict(trunk=(.2, 2.4), tiers=[(3.2, .8, 1.78, 4, 0, -1), (4.7, 2.3, 1.22, 5, 40, -2), (6.0, 3.9, .72, 4, 10, -2)])),
    # A long bare bole, rust-orange above, and flat pads stepped up to one side.
    'Pine': dict(bark=Bark((0, 0x503a32), (1.4, 0x794532), (2.6, 0xa35431), (3.5, 0xc76d36)), sides=5,
        trunk=[(0, 0, 0, .33), (0, .3, 0, .23), (.05, 1.6, -.04, .175), (-.2, 2.7, .04, .15), (.06, 3.6, 0, .125), (-.04, 4.2, 0, .1)],
        limbs=[(8, 4.1, [(.4, 4.8), (.7, 5.5)], .095, .04), (182, 3.75, [(.65, 4.3), (1.15, 4.85)], .075, 0), (322, 3.95, [(.9, 4.3), (1.6, 4.5)], .065, 0), (95, 4.05, [(1.0, 4.65)], .06, 0)],
        crown=[(8, .7, 5.68, 1.4, 1.2, .47, M, 10), (182, 1.15, 5.0, 1.2, 1.1, .46, L, 9), (322, 1.6, 4.6, .9, .8, .33, M, 8), (95, 1.15, 4.85, 1.1, 1.0, .4, D, 8), (250, 1.2, 4.2, 1.0, .85, .36, M, 8)],
        far=dict(trunk=(.25, 5.0), crown=[(8, .6, 5.6, 1.6, 1.4, .5, M, 7), (190, .75, 4.65, 1.75, 1.7, .68, M, 8)])),
    # A tall closed egg, widest below its middle, on low forks.
    'Linden': dict(bark=Bark((0, 0x68594b), (1, 0x594d40), (3.4, 0x736450)), twig=0x6a5747, sides=5,
        trunk=[(0, 0, 0, .3), (0, .38, 0, .19), (.03, 1.4, .02, .16), (.2, 2.9, 0, .1)],
        limbs=[(200, 1.35, [(.45, 2.1), (.8, 3.2)], .11, 0), (330, 1.6, [(.5, 2.2), (.95, 3.1)], .1, 0), (90, 1.7, [(.85, 3.2)], .09, 0)],
        crown=[(20, .1, 5.75, .85, .85, .69, L, 8), (95, .4, 4.75, 1.25, 1.2, .95, M, 9), (265, .5, 4.6, 1.2, 1.2, .95, L, 9), (185, .95, 3.6, .92, 1.0, .95, M, 8),
               (0, .95, 3.75, .98, 1.08, 1.05, L, 8), (115, .9, 3.05, .85, .95, .75, D, 8), (225, .95, 2.75, .85, .85, .72, M, 8), (318, 1.0, 2.75, .85, .8, .72, D, 8)],
        far=dict(trunk=(.26, 3.0), crown=[(30, .15, 5.0, 1.35, 1.35, 1.4, L, 7), (200, .2, 3.6, 1.72, 1.7, 1.45, M, 8)], tone=.92),
        bare=dict(trunk=[(0, 0, 0, .3), (0, .38, 0, .19), (.03, 1.6, .02, .16), (-.12, 3.0, 0, .11), (.12, 4.8, -.03, .05)],
            arms=[(350, 1.75, [(.75, 2.5), (1.25, 3.5)], .1), (185, 2.0, [(.8, 2.8), (1.2, 3.75)], .1), (90, 2.2, [(.7, 3.1), (1.05, 4.2)], .09), (265, 2.5, [(.7, 3.5), (.95, 4.6)], .09),
                  (30, 3.3, [(.55, 4.3), (.75, 5.2)], .07)],
            twigs=('rise', .85, .04))),
    # A broad dome from two shoulders on a short stem that forks into a wide V.
    'Maple': dict(bark=Bark((0, 0x6f6254), (.9, 0x5a4e42), (3, 0x51463b)), twig=0x65574a, sides=5,
        trunk=[(0, 0, 0, .33), (0, .4, 0, .21), (0, 1.55, 0, .175)],
        limbs=[(185, 1.5, [(.45, 2.3), (.85, 3.6)], .13, 0), (355, 1.45, [(.5, 2.15), (1.15, 3.5)], .13, 0), (265, 1.5, [(.8, 3.2)], .1, 0), (85, 1.5, [(.85, 3.3)], .1, 0)],
        crown=[(170, .35, 5.2, 1.2, 1.2, .84, L, 9), (10, .8, 4.75, 1.1, 1.05, .92, M, 9), (188, 1.35, 3.95, .95, 1.02, .98, M, 8), (352, 1.5, 3.75, .8, 1.0, .98, M, 8),
               (262, 1.05, 3.75, 1.05, 1.15, .92, L, 9), (85, 1.15, 3.9, 1.05, 1.15, 1.0, D, 8), (218, 1.45, 2.75, .65, .65, .45, D, 7), (30, 1.45, 2.75, .65, .65, .45, D, 7)],
        far=dict(trunk=(.27, 3.0), crown=[(180, .45, 4.75, 1.55, 1.55, 1.25, L, 7), (340, .5, 3.8, 1.75, 1.85, 1.3, M, 8)], tone=.9),
        bare=dict(trunk=[(0, 0, 0, .33), (0, .4, 0, .21), (0, 1.8, 0, .175), (.06, 3.9, 0, .06)],
            arms=[(180, 1.6, [(.95, 2.35), (1.75, 2.75)], .11), (355, 1.65, [(.9, 2.45), (1.7, 3.1)], .11), (90, 1.8, [(.9, 2.7), (1.55, 3.4)], .1), (270, 2.0, [(.85, 2.9), (1.5, 3.6)], .1),
                  (215, 2.6, [(.75, 3.7), (1.05, 4.7)], .085), (30, 2.9, [(.75, 3.9), (1.1, 4.8)], .08)],
            twigs=('rise', .85, .042))),
    # Broader than tall: a flared foot, heavy limbs that zigzag almost level, a stepped roof with gaps under it.
    'Oak': dict(bark=Bark((0, 0x695540), (.7, 0x514131), (2.4, 0x4a3b2e)), twig=0x57443a, sides=6, tone=.88,
        trunk=[(0, 0, 0, .54), (.02, .55, 0, .36), (-.06, 1.75, 0, .28), (-.4, 3.2, -.05, .1)],
        limbs=[(188, 1.55, [(.85, 1.95), (1.4, 1.75), (2.0, 2.4)], .2, .06, 4), (352, 1.3, [(.8, 2.0), (1.45, 2.3), (2.1, 3.0)], .2, .06, 4), (80, 1.7, [(.8, 2.35), (1.4, 3.3)], .16, .06),
               (275, 1.75, [(.75, 2.3), (1.4, 3.2)], .16, .06), (12, 2.1, [(1.6, 2.0), (2.15, 2.2)], .08, 0)],
        crown=[(190, .3, 4.85, 1.55, 1.45, .88, M, 10), (182, 1.65, 4.15, .95, 1.05, .78, M, 9), (195, 2.15, 2.75, .9, .85, .7, L, 9), (320, 1.25, 3.9, 1.2, 1.15, .82, L, 9),
               (352, 2.15, 3.4, .8, .9, .82, M, 9), (18, 2.2, 2.35, .72, .7, .48, M, 8), (82, 1.55, 3.85, 1.1, 1.25, .8, D, 9), (262, 1.7, 3.5, 1.0, 1.05, .75, M, 9)],
        far=dict(trunk=(.48, 2.9), crown=[(190, .4, 4.55, 1.8, 1.75, 1.17, M, 7), (190, 1.75, 3.2, 1.15, 1.3, 1.0, M, 6), (350, 1.45, 3.35, 1.45, 1.65, 1.0, M, 5)]),
        bare=dict(trunk=[(0, 0, 0, .54), (.02, .55, 0, .36), (.05, 1.75, 0, .28), (-.22, 3.0, 0, .15), (.15, 4.4, 0, .05)],
            arms=[(180, 1.5, [(.95, 2.15), (1.6, 2.0), (2.35, 2.45)], .19), (355, 1.35, [(.9, 1.95), (1.65, 2.2), (2.3, 2.75)], .19), (85, 1.9, [(1.2, 2.75), (1.95, 3.5)], .15),
                  (272, 2.1, [(1.2, 2.9), (1.95, 3.7)], .15), (210, 3.22, [(1.05, 3.6), (1.75, 4.35)], .12), (30, 3.3, [(1.05, 3.85), (1.7, 4.65)], .12)],
            twigs=('rise', .8, .046))),
    # The plain city tree, ash-like: an open vase of loose islands high on a clean stem.
    'Broadleaf': dict(bark=Bark((0, 0x81796d), (.8, 0x656056), (3, 0x565349)), twig=0x5d574c, sides=5,
        trunk=[(0, 0, 0, .28), (0, .38, 0, .17), (.04, 1.75, 0, .135)],
        limbs=[(185, 1.7, [(.6, 2.9), (1.3, 4.3)], .09, 0), (5, 1.65, [(.4, 2.9), (.8, 4.2)], .1, .04), (212, 1.45, [(1.2, 2.75)], .065, 0), (328, 1.5, [(1.2, 2.7)], .065, 0), (92, 1.7, [(1.1, 3.6)], .07, 0)],
        crown=[(200, .1, 5.32, 1.15, 1.1, .66, L, 9), (185, 1.45, 4.55, .88, .9, .64, M, 8), (8, 1.05, 4.5, 1.2, 1.1, .72, M, 9), (212, 1.45, 3.15, .9, .85, .56, M, 8),
               (328, 1.45, 3.1, .85, .85, .54, L, 8), (92, 1.3, 3.85, 1.0, 1.05, .62, D, 8)],
        far=dict(trunk=(.23, 3.6), crown=[(10, .3, 5.0, 1.55, 1.45, .95, L, 6), (195, 1.05, 3.75, 1.15, 1.3, 1.05, M, 6), (345, 1.05, 3.6, 1.2, 1.35, 1.0, M, 6)]),
        bare=dict(trunk=[(0, 0, 0, .28), (0, .38, 0, .17), (.04, 2.0, 0, .135), (-.03, 4.5, 0, .05)],
            arms=[(185, 1.75, [(.8, 2.6), (1.55, 3.2)], .085), (350, 1.85, [(.8, 2.75), (1.5, 3.4)], .085), (80, 2.1, [(.7, 3.1), (1.2, 4.0)], .08), (265, 2.3, [(.7, 3.3), (1.15, 4.2)], .08),
                  (215, 3.0, [(.5, 4.0), (.8, 4.9)], .065), (35, 3.2, [(.5, 4.2), (.75, 5.0)], .065)],
            twigs=('rise', .9, .04))),
    # Several slim stems from one foot, a loose stepped crown, bunches of scarlet berries.
    'Rowan': dict(bark=Bark((0, 0x887360), (.5, 0x6e5b4c), (2, 0x5f5247)), twig=0x655548, sides=4,
        trunk=[(0, 0, 0, .2), (-.02, .3, 0, .11), (-.03, 1.4, 0, .085), (.1, 3.2, 0, .055)],
        limbs=[(10, .15, [(.22, 1.5), (.55, 2.4), (1.1, 3.4)], .1, 0), (165, .15, [(.3, 1.6), (.35, 2.6), (.95, 3.8)], .095, 0), (260, 1.5, [(.9, 2.5)], .05, 0), (80, 1.9, [(.85, 3.2)], .05, 0)],
        crown=[(30, .15, 4.85, 1.0, .95, .75, L, 9), (188, .95, 4.25, .85, .85, .65, L, 8), (355, 1.05, 3.65, .85, .85, .7, M, 8), (220, 1.1, 2.75, .7, .7, .5, M, 8), (290, .8, 3.0, .7, .65, .5, M, 7), (85, .85, 3.55, .85, .85, .65, D, 8)],
        berries=[(205, 1.55, 3.35), (330, 1.3, 2.5), (20, 1.5, 2.8), (130, 1.25, 2.85)],
        far=dict(trunk=(.16, 3.6), crown=[(60, .2, 4.65, 1.15, 1.15, .95, L, 6), (200, .8, 3.45, 1.05, 1.1, .95, M, 6), (350, .85, 3.3, 1.05, 1.15, .85, M, 6)]),
        bare=dict(trunk=[(0, 0, 0, .2), (-.02, .3, 0, .11), (-.03, 1.4, 0, .085), (.1, 2.7, 0, .07), (.05, 4.4, 0, .035)],
            arms=[(10, .15, [(.22, 1.5), (.6, 2.6), (1.15, 3.6)], .1), (165, .15, [(.3, 1.6), (.45, 2.8), (1.0, 4.0)], .095), (260, 1.5, [(.6, 2.3), (1.05, 3.2)], .055), (80, 1.9, [(.55, 2.8), (.95, 3.7)], .055),
                  (300, 2.9, [(.4, 3.8), (.6, 4.6)], .045)],
            twigs=('rise', .75, .034), berries=[(20, 1.4, 3.15), (175, 1.2, 3.4), (262, 1.2, 2.75)])),
    # A leaning trunk under a pale arched roof, long folds hanging round it at uneven heights.
    'Willow': dict(bark=Bark((0, 0x766653), (.6, 0x655445), (2.6, 0x5a4e40)), twig=0x7d6b4e, sides=5, tone=1.26,
        trunk=[(0, 0, 0, .42), (.1, .5, 0, .29), (.34, 1.6, .03, .24), (.62, 2.3, 0, .17)],
        limbs=[(350, 2.2, [(.7, 2.55), (1.2, 3.4)], .13, .04), (190, 2.1, [(.35, 3.0), (1.1, 3.7)], .11, .04), (90, 2.1, [(.6, 3.5)], .09, .04)],
        crown=[(0, .3, 4.9, 1.55, 1.5, .94, L, 10), (180, 1.35, 3.95, .8, .8, .7, M, 7, (.42, 2.55)), (222, 1.7, 3.6, .62, .75, .7, L, 6, (.2, 2.2)), (268, 1.6, 3.85, .7, .85, .7, M, 7, (.38, 2.15)),
               (315, 1.75, 3.8, .7, .8, .7, L, 7, (.3, 2.5)), (2, 2.05, 3.75, .75, .85, .75, M, 7, (.3, 2.6)), (50, 1.7, 3.8, .7, .8, .7, M, 6, (.3, 2.1)), (98, 1.5, 3.85, .7, .85, .7, D, 7, (.4, 2.55)), (140, 1.6, 3.7, .6, .75, .65, D, 6, (.3, 2.0))],
        far=dict(trunk=(.36, 2.9), lean=.5, crown=[(0, .3, 4.75, 1.9, 1.8, 1.05, L, 6)], skirt=(5.4, 1.75, 2.35, 6, 15, 3.3, 2.0)),
        bare=dict(trunk=[(0, 0, 0, .42), (.1, .5, 0, .29), (.34, 1.6, .03, .24), (.55, 2.8, 0, .16), (.45, 4.1, 0, .09)],
            arms=[(355, 2.2, [(.8, 3.05), (1.6, 3.25)], .12), (185, 1.9, [(.75, 2.9), (1.6, 3.1)], .11), (85, 2.6, [(.75, 3.65), (1.5, 3.75)], .1), (270, 2.8, [(.75, 3.85), (1.5, 3.9)], .1),
                  (25, 3.6, [(.7, 4.7), (1.45, 4.8)], .08), (200, 3.8, [(.6, 4.9), (1.35, 4.95)], .08), ],
            twigs=('hang', 1.75, .04))),
    # Low and lopsided: a taller middle and short lobes on splayed canes.
    'Bush': dict(bark=Bark((0, 0x76624c), (.4, 0x594a3b), foot=.8), twig=0x66503f, sides=3, tone=.82, trunk=[],
        limbs=[(170, 0, [(1.0, .75)], .1, 0), (0, 0, [(1.0, .7)], .1, 0), (260, 0, [(.8, .6)], .09, 0)],
        crown=[(100, .1, 1.08, .9, .9, .52, L, 9), (178, 1.0, .78, .75, .75, .48, M, 7), (8, 1.02, .8, .75, .8, .5, M, 7), (268, .85, .55, .75, .8, .42, L, 6), (80, .9, .6, .7, .8, .45, D, 6)],
        far=dict(trunk=None, crown=[(150, .25, .95, 1.1, 1.15, .65, M, 6), (10, .5, .65, 1.35, 1.45, .5, M, 6)]),
        bare=dict(trunk=[], arms=[(az, 0, [(r, y)], .055) for az, r, y in ((178, 1.0, .75), (5, 1.05, .7), (55, .55, 1.0), (112, .75, .8), (232, .8, .75), (285, .5, 1.05), (325, .9, .8))], twigs=('cane', .7, .045))),
}


def tiers(rows, seed):
    # Star-shaped skirts: a ridge from the top out to each bough's tip, notches between them, a darker lip below.
    part, rnd = Part(), random.Random(seed)
    for apex, low, reach, n, turn, closed in rows:
        far = closed < 0
        lean = polar(rnd.random() * 360, .03, 0)
        top, tips, notch = V((lean.x, apex, lean.z)), [], []
        for i in range(n):
            a, k = turn + 360 * (i + rnd.uniform(-.14, .14)) / n, reach * (1 if far else rnd.uniform(.86, 1.06))
            y = low + rnd.uniform(-.14, .14)
            tips.append(polar(a, k, y))
            if closed == -2: continue
            b, s = turn + 360 * (i + .5 + rnd.uniform(-.1, .1)) / n, .62 if far else .56
            notch.append(polar(b, reach * s, apex + (low - apex) * s - .1))
        tone = lambda t, snow=0: V((t / 2, snow, 0))
        under = tone(.5)
        if closed == -2:
            for i in range(n): part.tri(top, tips[i], tips[i - 1], lambda p: tone(1.0, .42))
            continue
        for i in range(n):
            p, q, o = tips[i], notch[i], notch[i - 1]
            if far: part.tri(top, q, p, tone(1.0, .6)); part.tri(top, p, o, tone(1.0, .25)); continue
            # Under the tier above it is dark, out at the tips light; the snow lies on one side of the ridge.
            s = 1 if (i + int(turn)) % 5 < 3 else .1
            for tri, w in (((top, q, p), s), ((top, p, o), .1 if s == 1 else .55)):
                part.tris.append((tri, [tone(.62, 0), *(tone(1.32, w) if v is p else tone(1.0, w) for v in tri[1:])]))
            part.tri(p, q, o, under)
        if closed > 0:
            for i in range(1, n - 1): part.tri(notch[0], notch[i + 1], notch[i], under)
    return part


def marks(part, trunk, rows):
    # A birch's dark dashes: each lies on one face of the trunk.
    ink = lambda p: rgb(0x46403c)
    at = along(trunk)
    for i, (y, k) in enumerate(rows):
        for (p, r), (q, s) in zip(trunk, trunk[1:]):
            if p.y <= y <= q.y: rad = r + (s - r) * (y - p.y) / (q.y - p.y)
        a0, a1 = (math.radians(-47 + 72 * (k + d)) for d in (0, 1))
        c = at(y)
        # as tube(): u is +x turned upright, w = d x u
        e = [c + V((math.cos(a), 0, -math.sin(a))) * (rad * 1.0 + .018) for a in (a0, a1)]
        lo, hi = (.0, .72) if i % 2 else (.28, 1.0)
        p, q, h = e[0].lerp(e[1], lo), e[0].lerp(e[1], hi), .045
        part.tri(p - UP * h, q - UP * h * .5, q + UP * h, ink); part.tri(p - UP * h, q + UP * h, p + UP * h * .6, ink)


def twigs(part, path, az, style, size, thick, col, rnd):
    # Shoots at the end of an arm and at its last elbow: thin three-sided spikes with no floor.
    end, elbow = path[-1][0], path[-2][0]
    def spike(p, d, l, r):
        part.tube([(p, r), (p + d.normalized() * l, 0)], 3, col, turn=rnd.random() * 120)
    out = polar(az, 1, 0)
    if style == 'hang':
        last = end - elbow
        for f, l in ((.25, .8), (.6, 1.0), (1.0, .92)):
            side = polar(az + 90, rnd.uniform(-.28, .28), 0)
            spike(elbow + last * f, V((0, -1, 0)) + out * rnd.uniform(.0, .22) + side, size * l * rnd.uniform(.85, 1.1), thick)
        spike(end, last.normalized() + V((0, -.9, 0)) + polar(az + 90, .35, 0), size * .75, thick)
        return
    d = (end - elbow).normalized()
    for k in (-1, 1) if style == 'cane' else (-1, 0, 1): spike(end, d + polar(az + 90, k * .62, 0) + UP * rnd.uniform(.0, .45), size * rnd.uniform(.8, 1.1), thick)
    if style == 'cane': return
    side = 1 if rnd.random() < .5 else -1
    a = elbow.lerp(end, .15)
    b = a + ((d + polar(az + 90 * side, 1.0, 0) + UP * .5).normalized() * size * .8)
    part.tube([(a, thick * 1.5), (b, thick)], 3, col)
    for k in (-.5, .5): spike(b, (b - a).normalized() + polar(az + 60 * side, k, 0) + UP * .35, size * .75, thick)


def bare(name, t, seed, far):
    b, part, rnd = t['bare'], Part(), random.Random(seed)
    trunk, twig = trunk_of(b['trunk']), rgb(t['twig'])
    thick = lambda p: t['bark'](p).lerp(twig, .0 if name == 'Birch' and math.hypot(p.x, p.z) < .4 else .75)
    if not far:
        if trunk:
            part.tube(trunk, t['sides'], thick)
            style, size, r = b['twigs']; end, before = trunk[-1][0], trunk[-2][0]
            for k in range(3):
                d = (end - before).normalized() + polar(120 * k + 40, .75 if style == 'hang' else .5, 0)
                part.tube([(end - UP * .1, r * 1.4), (end + d.normalized() * size * (.6 if style == 'hang' else 1), 0)], 3, thick)
        if t.get('marks'): marks(part, trunk, [(y, k) for y, k in t['marks']])
    elif trunk:
        part.tube([(trunk[0][0], trunk[0][1] * .85), (trunk[-1][0], 0)], 3, t['bark'])
    at = along(trunk) if trunk else (lambda y: V((0, y, 0)))
    style, size, r = b['twigs']
    col = lambda p, c=rgb(0x4a4038).lerp(twig, .35): c
    for arm in b['arms'] if trunk or not far else b['arms'][:3] + b['arms'][4:]:
        az, y0, way, r0 = arm
        if far:
            # Far off an arm is two thicker spikes: about as much wood in the picture as its shoots have near.
            base = at(y0); q = V((base.x, 0, base.z)); w = .068 if trunk else .09
            e = q + polar(az, *way[-1]); m = q + polar(az, *way[-2]) if len(way) > 1 else base.lerp(e, .45)
            d, side = (e - m).normalized(), 1 if len(part.tris) % 2 else -1
            hang = style == 'hang'
            tip = e + d * size * (.2 if hang else .75)
            part.tube([(base, max(w, r0 * .8)), (tip, 0)], 3, col)
            if not trunk: continue
            if hang: part.tube([(base.lerp(tip, .82), w * 1.2), (e + V((0, -size * .85, 0)) + polar(az + 90 * side, .15, 0), 0)], 3, col)
            else: part.tube([(base.lerp(tip, .38), w * 1.1), (m + (d + polar(az + 90 * side, .8, 0) + UP * .45).normalized() * size * 1.7, 0)], 3, col)
            continue
        sides = 4 if name == 'Oak' and r0 > .15 else 3
        path = limb(part, at, az, y0, way, r0, r * 1.25, thick, sides, sway=5)
        twigs(part, path, az, style, size, r, lambda p: twig, rnd)
    return part


def berries(rows):
    part = Part()
    for i, (az, r, y) in enumerate(rows):
        c, red, dark = polar(az, r, y), rgb(0xe0392a), rgb(0xa81f1c)
        ring = [c + polar(az + 20 + 120 * k, .19, .03 * (k % 2)) for k in range(3)]
        for k in range(3): part.tri(c + UP * .13, ring[(k + 1) % 3], ring[k], red); part.tri(c - UP * .2, ring[k], ring[(k + 1) % 3], dark)
    return part


def grow(name, t, seed):
    out = {}
    trunk = trunk_of(t['trunk']); at = along(trunk) if trunk else (lambda y: V((0, y, 0)))
    wood = Part()
    if trunk: wood.tube(trunk, t['sides'], t['bark'])
    if t.get('marks'): marks(wood, trunk, t['marks'])
    for az, y0, way, r0, r1, *sides in t.get('limbs', []): limb(wood, at, az, y0, way, r0, r1, t['bark'], *sides)
    if 'tiers' in t: out['crown'] = tiers(t['tiers'], seed)
    else:
        out['crown'], clumps = crown(t['crown'], seed, t.get('tone', 1))
        pruned(wood, clumps)
    out['wood'] = wood
    if 'berries' in t: out['berries'] = berries(t['berries'])
    f, wood = t['far'], Part()
    if f['trunk']: wood.tube([(V((0, 0, 0)), f['trunk'][0]), (V((f.get('lean', 0), f['trunk'][1], 0)), 0)], 3, t['bark'])
    if wood.tris: out['far_wood'] = wood
    out['far_crown'] = tiers(f['tiers'], seed) if 'tiers' in f else crown(f['crown'], seed, t.get('tone', 1) * f.get('tone', 1))[0]
    if 'skirt' in f:
        # The willow's hanging folds as one star: up and down round the roof.
        apex, low, reach, n, turn, high, near = f['skirt']; part, g = out['far_crown'], t.get('tone', 1) / 2
        tips = [polar(turn + 180 * i / n, reach if i % 2 else near, (low + .35 * (i % 4 == 1)) if i % 2 else high) + V((.25, 0, 0)) for i in range(2 * n)]
        for i in range(2 * n): part.tri(V((.3, apex, 0)), tips[i], tips[i - 1], lambda p: V((g * (1.08 if p.y > low + .5 else .92), 1, 0)))
    if 'bare' in t:
        out['bare_wood'] = bare(name, t, seed, False)
        if 'berries' in t['bare']: out['bare_berries'] = berries(t['bare']['berries'])
        out['bare_far_wood'] = bare(name, t, seed, True)
    return out


def to_object(name, part):
    index, verts, cols, faces = {}, [], [], []
    for tri, col in part.tris:
        f = []
        for p, c in zip(tri, col):
            key = tuple(round(v, 4) for v in (*p, *c))
            if key not in index: index[key] = len(verts); verts.append((p.x, -p.z, p.y)); cols.append((*c, 1))
            f.append(index[key])
        if len(set(f)) == 3: faces.append(f)
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cols): at.data[i].color = c
    me.color_attributes.active_color = at
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob


def main():
    args = sys.argv[sys.argv.index('--') + 1:]; out = os.path.abspath(args[args.index('--out') + 1])
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for i, (name, t) in enumerate(TREES.items()):
        made = grow(name, t, t.get('seed', i + 1))
        for part, p in made.items(): to_object(name + '_' + part, p).select_set(True)
        n = lambda *k: sum(len(made[x].tris) for x in k if x in made)
        print('%-10s near %3d (wood %d crown %d)  far %2d  bare %3d  bare far %2d' % (name, n('wood', 'crown', 'berries'), n('wood'), n('crown'), n('far_wood', 'far_crown'), n('bare_wood', 'bare_berries'), n('bare_far_wood')))
    want = dict(filepath=out, export_format='GLB', use_selection=True, export_texcoords=False, export_normals=False, export_materials='NONE', export_yup=True,
                export_animations=False, export_extras=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_attributes=False)
    known = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in known})
    print('wrote', out, os.path.getsize(out), 'bytes')


main()
