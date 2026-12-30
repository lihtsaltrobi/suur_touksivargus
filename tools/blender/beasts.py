# B2103: the wild mammals one watches (public/beasts-rules.js), made in Blender from one table: a line of measures for each kind, in the
# flat facets of the other animals (wildlife.py, whose hare and squirrel are taken as they are). A new kind is a new line here, its
# colours in public/beasts-art.js and its places in public/beasts-rules.js.
#
#   "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/beasts.py -- --out public/models/beasts.glb
#
# A mesh is <kind>_<piece>_<area>, an empty at_<kind>_<joint> a joint; beasts-art.js turns the pieces round the joints into poses.
#   four legs     body, neck (round its root), head (round the neck's end), antler (with the head), fore foreleg hind hindleg (the right one,
#                 the upper part round the shoulder or the hip, the lower round the wrist or the hock), tail
#   hare squirrel the pieces of wildlife.py: body sit head ear fore hind tail; the flying squirrel has a glide besides (its skin)
#   seals         lie, swim (the water at z = 0): all of it in one
#   hedgehog      ball besides; bat: hang, fly, wing
# Metres; Blender x to the right, +y forwards, z up, the ground at z = 0; the game has -z forwards.
import bpy, math, sys, os, json
from mathutils import Vector, Matrix
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcar as lib
from sportcar import Geo, tri_count
from machines import hull
from hand import pack
from animals import ball
from wildlife import eye, plate, spike, leaf, hare, squirrel, moved

# l h r: the trunk's length, height at the withers and at the rump; d w: the chest's depth and width; waist: the loins' depth, of the chest's;
# sag: how far the back hangs; neck: forwards and up to where the head sits, half its height and half its width there; head: length, height,
# width; down: how far the nose points down (radians); muz: where the muzzle begins (of the head's length), its height and width there
# and at the nose (of the head's), how far its top lies under the brow; ear: length, half width, how far out it leans, shape; leg: half
# the depth of the upper and of the lower part; joints: heights of the wrist and the hock (of the leg's); foot: hoof or paw and its size;
# tail: (back, up, half width, half height) each; antler: which.
KINDS = {
    'poder': dict(l=1.4, h=1.95, r=1.72, d=.80, w=.56, waist=.66, neck=(.42, .16, .19, .115), head=(0.693, 0.284, 0.221), down=.50, muz=(.46, .74, .74, .80, .80, .34), ear=(.25, .062, .95, 'leaf'), leg=(.095, .040), joints=(.50, .44), foot=('hoof', .060), tail=[(0, 0, .035, .03), (-.05, -.08, .03, .025), (-.06, -.15, .01, .01)], antler='palm', bell=1, mane=1),
    'metskits': dict(l=0.74, h=.71, r=.74, d=.30, w=.21, waist=.72, neck=(.17, .25, .062, .046), head=(0.215, 0.115, 0.100), down=.30, muz=(.45, .62, .58, .44, .44, .42), ear=(.135, .036, .55, 'leaf'), leg=(.044, .0145), joints=(.50, .46), foot=('hoof', .019), tail=[(0, 0, .02, .02), (-.02, -.03, .012, .012)], antler='roe'),
    'punahirv': dict(l=1.14, h=1.25, r=1.22, d=.52, w=.36, waist=.70, neck=(.30, .38, .125, .080), head=(0.385, 0.182, 0.156), down=.32, muz=(.45, .64, .60, .46, .46, .40), ear=(.19, .050, .75, 'leaf'), leg=(.074, .026), joints=(.50, .46), foot=('hoof', .034), tail=[(0, 0, .03, .03), (-.05, -.08, .022, .022), (-.055, -.14, .008, .008)], antler='red'),
    'metssiga': dict(l=1.02, h=.86, r=.74, d=.52, w=.34, waist=.84, neck=(.17, -.05, .20, .125), head=(0.478, 0.302, 0.208), down=.38, muz=(.40, .62, .60, .34, .44, .46), ear=(.13, .045, .35, 'leaf'), leg=(.062, .025), joints=(.44, .44), foot=('hoof', .032), tail=[(0, 0, .014, .014), (-.03, -.12, .010, .010), (-.02, -.20, .022, .022), (-.02, -.25, .004, .004)], snout=1, tusk=1, mane=1),
    'karu': dict(l=1.2, h=.99, r=.90, d=.60, w=.52, waist=.92, neck=(.24, .02, .20, .165), head=(0.403, 0.302, 0.302), down=.18, muz=(.44, .52, .50, .36, .36, .50), ear=(.10, .055, .55, 'round'), leg=(.130, .078), joints=(.36, .34), foot=('paw', .16), tail=[(0, 0, .04, .04), (-.05, -.05, .02, .02)], hump=1),
    'hunt': dict(l=0.76, h=.78, r=.74, d=.35, w=.23, waist=.66, neck=(.19, .11, .105, .080), head=(0.313, 0.167, 0.167), down=.10, muz=(.46, .54, .48, .36, .34, .48), ear=(.115, .044, .16, 'leaf'), leg=(.058, .024), joints=(.38, .40), foot=('paw', .075), tail=[(0, 0, .030, .030), (-.05, -.12, .052, .052), (-.09, -.28, .050, .050), (-.10, -.40, .012, .012)], ruff=1),
    'rebane': dict(l=0.43, h=.375, r=.370, d=.165, w=.125, waist=.72, neck=(.092, .070, .052, .042), head=(0.177, 0.094, 0.110), down=.08, muz=(.46, .50, .42, .26, .24, .50), ear=(.088, .033, .20, 'leaf'), leg=(.030, .0125), joints=(.38, .40), foot=('paw', .040), tail=[(0, 0, .018, .018), (-.10, -.05, .045, .045), (-.24, -.12, .058, .058), (-.34, -.15, .050, .050), (-.42, -.16, .010, .010)]),
    'kahrik': dict(l=0.41, h=.315, r=.300, d=.195, w=.185, waist=.90, neck=(.070, .035, .078, .072), head=(0.162, 0.103, 0.123), down=.10, muz=(.50, .48, .40, .30, .28, .50), ear=(.045, .026, .45, 'round'), leg=(.034, .0145), joints=(.36, .38), foot=('paw', .040), tail=[(0, 0, .03, .03), (-.06, -.03, .05, .05), (-.15, -.08, .045, .045), (-.20, -.10, .012, .012)], ruff=1),
    'ilves': dict(l=0.63, h=.62, r=.66, d=.265, w=.185, waist=.74, neck=(.115, .100, .080, .068), head=(0.196, 0.162, 0.168), down=.06, muz=(.62, .50, .52, .38, .40, .46), ear=(.080, .034, .24, 'leaf'), leg=(.060, .030), joints=(.38, .42), foot=('paw', .090), tail=[(0, 0, .030, .030), (-.07, -.03, .032, .032), (-.14, -.05, .026, .026), (-.15, -.052, .010, .010)], tuft=.045, whisk=1, spots=1),
    'mager': dict(l=0.51, h=.300, r=.300, d=.215, w=.250, waist=1.0, neck=(.075, -.010, .068, .066), head=(0.217, 0.112, 0.123), down=.12, muz=(.48, .56, .52, .34, .32, .46), ear=(.030, .019, .50, 'round'), leg=(.040, .023), joints=(.36, .36), foot=('paw', .060), tail=[(0, 0, .030, .028), (-.08, -.03, .034, .030), (-.15, -.06, .008, .008)]),
    'nugis': dict(l=0.335, h=.205, r=.215, d=.100, w=.088, waist=.88, neck=(.075, .055, .036, .034), head=(0.130, 0.074, 0.084), down=.06, muz=(.50, .52, .46, .30, .28, .48), ear=(.036, .020, .40, 'round'), leg=(.022, .0105), joints=(.38, .42), foot=('paw', .034), tail=[(0, 0, .014, .014), (-.08, -.01, .026, .026), (-.18, -.03, .032, .032), (-.25, -.045, .008, .008)]),
    'kobras': dict(l=0.53, h=.310, r=.335, d=.275, w=.270, waist=1.05, neck=(.075, -.005, .095, .088), head=(0.212, 0.159, 0.159), down=.16, muz=(.52, .66, .62, .46, .44, .44), ear=(.028, .018, .45, 'round'), leg=(.042, .023), joints=(.32, .32), foot=('paw', .070), tail=[(.02, 0, .050, .045), (-.05, -.10, .055, .022), (-.14, -.165, .076, .012), (-.26, -.19, .072, .010), (-.33, -.195, .030, .008)], scaly=1),
    'saarmas': dict(l=0.52, h=.255, r=.260, d=.155, w=.150, waist=.95, neck=(.110, .040, .056, .056), head=(0.168, 0.094, 0.125), down=.06, muz=(.55, .66, .66, .46, .56, .42), ear=(.018, .013, .60, 'round'), leg=(.032, .018), joints=(.34, .34), foot=('paw', .055), tail=[(.02, 0, .045, .042), (-.14, -.06, .034, .032), (-.30, -.11, .020, .018), (-.44, -.14, .006, .006)]),
    'siil': dict(l=0.18, h=.125, r=.110, d=.090, w=.110, waist=.95, neck=(.030, -.020, .030, .028), head=(0.073, 0.044, 0.046), down=.12, muz=(.46, .52, .48, .24, .22, .46), ear=(.013, .009, .60, 'round'), leg=(.013, .0070), joints=(.34, .34), foot=('paw', .020), tail=[(0, 0, .004, .004), (-.012, -.008, .002, .002)], quills=1),
}
SEALS = {
    # length, height, half width of the trunk; the nose's length and depth; rings or blotches on the back
    'hallhuljes': dict(l=2.05, d=.56, w=.30, nose=.17, deep=.085, mark='blotch'),
    'viiger': dict(l=1.30, d=.42, w=.235, nose=.085, deep=.060, mark='ring'),
}
OCT = [(0, 1), (.74, .74), (1, 0), (.74, -.74), (0, -1), (-.74, -.74), (-1, 0), (-.74, .74)]    # from the back round the right side
AREA = ('back', 'side', 'flank', 'belly', 'belly', 'flank', 'side', 'back')
HEX = ((.55, 1), (1, 0), (.55, -1), (-.55, -1), (-1, 0), (-.55, 1))
X = Vector((1, 0, 0))
def bend(up):
    f = Vector((0, math.cos(up), math.sin(up))); return f, Vector((0, -math.sin(up), math.cos(up)))
def ring(c, u, w, h, n=OCT): return [Vector(c) + X * (a * w) + u * (b * h) for a, b in n]
def tube(g, mat, pts, r, tip=None, n=4):
    """A tapering stick through pts; r: half thickness at each."""
    rows = []; pts = [Vector(p) for p in pts]
    for i, (c, q) in enumerate(zip(pts, r)):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = d.cross(X if abs(d.x) < .8 else Vector((0, 0, 1))).normalized(); b = d.cross(a)
        rows.append([c + (a * math.cos(k * 2 * math.pi / n) + b * math.sin(k * 2 * math.pi / n)) * q for k in range(n)])
    last = len(rows) - 2; hull(g, rows, lambda k, i: tip if tip and k == last else mat, (mat, tip or mat))

# ------------------------------------------------------------------------------------------------------------------ on four legs
def trunk(g, s):
    L, H, R, D, W, k = s['l'], s['h'], s['r'], s['d'], s['w'] / 2, s['waist']; z = Vector((0, 0, 1)); hump = .10 * D if s.get('hump') else 0; low = R - D * k
    rows = ((-.50, R - .20 * D, R - .55 * D * k, .36), (-.41, R - .03 * D, R - .90 * D * k, .80), (-.17, (R + H) / 2 - .05 * D, low, .90), (.07, R * .3 + H * .7 - .03 * D + hump * .7, (low + (H - D) * 2) / 3, 1),
            (.29, H + hump, H - D, .96), (.41, H - .10 * D, H - .92 * D, .76), (.50, H - .30 * D, H - .74 * D, .44))
    # A deer's white patch behind, a boar's bristles on the withers.
    hull(g, [ring((0, t * L, (a + b) / 2), z, w * W, (a - b) / 2) for t, a, b, w in rows], lambda n, i: 'rump' if n == 0 and AREA[i] != 'back' else 'mane' if s.get('mane') and n >= 3 and AREA[i] == 'back' else AREA[i], ('rump', 'shoulder'))
    if s.get('spots'):
        for m in (1, -1):
            for j in range(11):
                y = (-.36 + .066 * j) * L; h = H - D * (.24 + .30 * ((j * 5) % 3) / 2); w = W * (1.0 if h < H - .4 * D else .93); q = .016 + .004 * (j % 2)
                g.face([g.add((m * (w + .004), y + a * q, h + b * q)) for a, b in ((1, 0), (.2, 1), (-1, .2), (-.3, -1))], 'spot', out=(m, 0, .2))
def neck(g, s):
    n = s['neck']; e = Vector((0, n[0], n[1])); d = e.normalized(); u = Vector((0, -d.z, d.y)); D, W = s['d'], s['w']; r = 1.16 if s.get('ruff') else 1
    rows = [ring(-d * (.12 * D), u, .36 * W, .37 * D), ring(e * .30, u, (.29 * W + n[3]) / 2 * r, (.31 * D + n[2]) / 2 * r), ring(e * .72, u, n[3] * 1.10 * r, n[2] * 1.12 * r), ring(e * 1.06, u, n[3] * .92, n[2] * .92)]
    hull(g, rows, lambda k, i: ('mane' if s.get('mane') else 'nape') if AREA[i] == 'back' else 'throat' if AREA[i] == 'belly' else 'neck', ('neck', 'neck'))
    if s.get('bell'): tube(g, 'throat', [e * .80 - u * (n[2] * .9), e * .80 - u * (n[2] * 1.7), e * .78 - u * (n[2] * 2.3)], (.055, .045, .008))
def face(g, s):
    """The head round its joint with the neck; gives the point of the nose."""
    L, H, W = s['head'][0], s['head'][1] / 2, s['head'][2] / 2; f, u = bend(-s['down']); b, h0, w0, h1, w1, drop = s['muz']; n = lambda t, z=0: f * (t * L) + u * (z * H)
    skull = ((-.26, .60, .62, -.05), (-.08, .95, .95, 0), (.12, 1, 1, .02), (b * .82, .86, .84, -.05)); low = lambda h: -(1 - h) * drop * 1.3
    rows = [ring(n(t, z), u, w * W, h * H) for t, h, w, z in skull] + [ring(n(b, low(h0)), u, w0 * W, h0 * H), ring(n(b + (1 - b) * .58, low((h0 + h1) / 2)), u, (w0 + w1) / 2 * W, (h0 + h1) / 2 * H), ring(n(.97, low(h1)), u, w1 * W, h1 * H), ring(n(1.0, low(h1)), u, w1 * W * .72, h1 * H * .70)]
    skin = ('cap', 'mask', 'cheek', 'chin', 'chin', 'cheek', 'mask', 'cap'); snout = ('bridge', 'muzzle', 'lip', 'chin', 'chin', 'lip', 'muzzle', 'bridge')
    hull(g, rows, lambda k, i: skin[i] if k < 3 else snout[i] if k < 6 else 'nose', ('neck', 'nose')); tip = n(1.0, low(h1))
    if s['foot'][0] == 'paw': ball(g, 'ink', n(.985, low(h1) + h1 * .62), (w1 * W * .52, L * .040, h1 * H * .42), 5, 3)
    if s.get('snout'):
        for m in (1, -1): g.face([g.add(tip + f * .003 + X * (m * (.020 + a * .008)) + u * (b_ * .014)) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 'ink', out=f)
    r = max(.0050, s['head'][1] * (.062 if s['h'] > .6 else .085)); eye(g, n(.27, .30) + X * (W * .90), r, (1, .32, .22), 1.05)
    if s.get('tusk'):
        for m in (1, -1): tube(g, 'glint', [n(.80, low(h1) - h1 * .5) + X * (m * w1 * W * .85), n(.84, low(h1) + h1 * .4) + X * (m * w1 * W * 1.25), n(.81, low(h1) + h1 * 1.2) + X * (m * w1 * W * 1.35)], (.010, .008, .001))
    if s.get('whisk'):       # a lynx's whiskers hang from its cheeks
        for m in (1, -1): tube(g, 'cheek', [n(.10, -.3) + X * (m * W * .9), n(.12, -1.15) + X * (m * W * 1.02), n(.14, -1.55) + X * (m * W * .92)], (.034, .024, .003))
    l, w, out, shape = s['ear']; pts = ((-.10, .55), (.14, .85), (.45, 1), (.78, .62), (1, .10)) if shape == 'leaf' else ((-.12, .80), (.25, 1), (.62, .92), (.88, .62), (1, .30)); small = s['h'] < .5
    for m in (1, -1):
        root = n(.0, .74) + X * (m * W * .62); d = (u * math.cos(out) + X * (m * math.sin(out)) - f * .16).normalized(); leaf(g, None, pts, root, root + d * l, w, ('ear', 'inner', 'eartip'), w * (.42 if shape == 'leaf' else .55))
        if s.get('tuft'): spike(g, 'eartip', root + d * l * .86, root + d * (l + s['tuft']), .010)
    return tip
def antlers(g, s):
    f, u = bend(-s['down']); H, W = s['head'][1] / 2, s['head'][2] / 2; o = lambda m, a, b, c: f * b + u * (H * .7 + c) + X * (m * a)
    for m in (1, -1):
        if s['antler'] == 'roe':
            tube(g, 'antler', [o(m, .026, .00, -.02), o(m, .040, -.010, .08), o(m, .062, -.030, .150), o(m, .050, -.020, .215)], (.013, .011, .008, .002)); tube(g, 'antler', [o(m, .044, -.012, .10), o(m, .050, .040, .150)], (.007, .001)); tube(g, 'antler', [o(m, .060, -.030, .145), o(m, .070, -.080, .180)], (.006, .001))
        elif s['antler'] == 'red':
            tube(g, 'antler', [o(m, .050, -.01, -.03), o(m, .110, -.07, .12), o(m, .230, -.14, .36), o(m, .270, -.10, .62), o(m, .220, -.02, .84)], (.026, .022, .019, .016, .003))
            for a, b in (((.06, -.02, .02), (.10, .20, .12)), ((.12, -.08, .16), (.20, .12, .26)), ((.24, -.14, .40), (.34, .06, .50)), ((.27, -.10, .62), (.38, -.12, .80)), ((.268, -.09, .64), (.28, -.22, .82))): tube(g, 'antler', [o(m, *a), o(m, *[(p + q) / 2 + c for p, q, c in zip(a, b, (.01, .01, -.015))]), o(m, *b)], (.015, .011, .002), n=3)
        else:                # an elk's shovels
            tube(g, 'antler', [o(m, .07, -.02, -.02), o(m, .20, -.05, .04), o(m, .32, -.06, .10)], (.032, .028, .034)); palm = [(.28, .06, .06), (.42, .26, .13), (.47, .14, .20), (.60, .20, .30), (.60, .06, .32), (.74, .04, .44), (.68, -.08, .40), (.78, -.18, .50), (.64, -.24, .38), (.62, -.36, .38), (.48, -.28, .24), (.34, -.16, .10)]
            c = o(m, .50, -.05, .19); i = [g.add(o(m, *q)) for q in palm]
            for side, lift in ((1, .022), (-1, -.022)):
                k = g.add(c + u * lift)
                for a in range(len(i)): g.face((i[a], i[(a + 1) % len(i)], k), 'antler', out=u * side + X * (m * -.5 * side))
def limb(g, rows, mats, caps):
    hull(g, [[(a * w, y + b * d, z) for a, b in HEX] for y, z, d, w in rows], (lambda k, i: mats[min(k, len(mats) - 1)]), caps)
def foot(g, s, y, z, r):
    """From the ankle at y, z (over the floor at z - low) down; r: half the thickness there."""
    kind, size = s['foot']; low = z
    if kind == 'hoof':
        limb(g, [(y, low + size * 1.5, r * 1.12, r * .95), (y + size * .25, low + size * .85, size * .85, size * .72), (y + size * .45, low, size * 1.18, size * .92)], ('sock', 'hoof'), ('sock', 'hoof'))
    else:
        w = size * .40; h = size * .46; rows = []
        for t, k, a in ((-.32, .85, .80), (.10, 1, 1), (.48, .80, 1.05), (.68, .40, .80)): rows.append([(p * w * a, y + t * size, low + q * h * k) for p, q in ((-1, 0), (1, 0), (1, .55), (.5, 1), (-.5, 1), (-1, .55))])
        hull(g, rows, 'paw', ('paw', 'paw'))
def legs(p, at, s):
    L, H, R, D, W = s['l'], s['h'], s['r'], s['d'], s['w']; a, b = s['leg']; kz, hz = s['joints']; x = W * .5 - a * .62
    top = H - .62 * D; wrist = kz * top; F = (x, .30 * L, top); up = top - wrist; g = p['fore'] = Geo()
    limb(g, [(-.02 * L, .34 * D, a * 1.15, a * .42), (0, .02 * D, a * 1.42, a * .72), (-.004, -up * .52, a * .92, a * .60), (0, -up - b * .5, b * 1.28, b * 1.10)], ('shoulder', 'arm', 'leg'), ('shoulder', 'leg'))
    g = p['foreleg'] = Geo(); limb(g, [(0, b * .9, b * 1.18, b * 1.02), (.002, -wrist * .22, b * .98, b * .86), (0, -wrist * .74, b * .92, b * .82), (.006, -wrist + s['foot'][1] * (1.35 if s['foot'][0] == 'hoof' else .32), b * 1.12, b * .98)], ('shin',), ('shin', 'sock')); foot(g, s, .004, -wrist, b)
    at['fore'] = F; at['wrist'] = (0, 0, -up)
    top = R - .44 * D; hock = hz * top; J = (x, -.33 * L, top); up = top - hock; back = -.105 * top; g = p['hind'] = Geo()
    limb(g, [(-.01 * L, .34 * D, a * 1.55, a * .50), (.01 * L, .02 * D, a * 1.95, a * .84), (.05 * top, -up * .42, a * 1.42, a * .72), (-.015 * top, -up * .74, a * .84, a * .54), (back, -up - b * .4, b * 1.32, b * 1.02)], ('thigh', 'thigh', 'leg', 'leg'), ('thigh', 'leg'))
    g = p['hindleg'] = Geo(); limb(g, [(-b * .2, b * 1.0, b * 1.30, b * .98), (.02 * top, -hock * .30, b * 1.04, b * .88), (.045 * top, -hock + s['foot'][1] * (1.35 if s['foot'][0] == 'hoof' else .32), b * 1.12, b * .98)], ('shin',), ('shin', 'sock')); foot(g, s, .045 * top, -hock, b)
    at['hind'] = J; at['hock'] = (0, back, -up)
def quills(g, c, r, rows, seed=0):
    """A hedgehog's coat: a jagged dome and short thorns on it."""
    hull(g, [[(c[0] + r[0] * w * (1.0 if (i + k) % 2 else .93) * math.cos(2 * math.pi * (i + .5 * (k % 2)) / 9), c[1] + t * r[1], c[2] + max(-r[2] * .55 if not seed else -9, r[2] * w * (1.0 if (i + k) % 2 else .93) * math.sin(2 * math.pi * (i + .5 * (k % 2)) / 9))) for i in range(9)] for k, (t, w) in enumerate(rows)], 'quill', ('quill', 'quill'))
    for j in range(64):
        a = 2.399 * j + seed; t = -0.86 + 1.72 * (j + .5) / 64; w = math.sqrt(max(0, 1 - t * t)); n = Vector((w * math.cos(a), t, w * math.sin(a)))
        if not seed and n.z < -.15: continue
        q = Vector((c[0] + n.x * r[0] * .92, c[1] + n.y * r[1] * .92, c[2] + n.z * r[2] * .92)); spike(g, 'thorn' if j % 3 else 'quill', q, q + (n + Vector((0, -.55, .1))).normalized() * .021, .0052)
def beast(s):
    p = {}; at = {}
    if s.get('quills'):
        c = (0, -.012, .072); r = (.066, .112, .066); g = p['body'] = Geo(); quills(g, c, r, ((-1, .25), (-.8, .66), (-.35, .98), (.2, 1), (.62, .82), (.9, .48))); ball(g, 'belly', (0, 0, .045), (.052, .098, .026), 8, 4)
        g = p['ball'] = Geo(); quills(g, (0, 0, .078), (.080, .086, .078), ((-1, .2), (-.8, .62), (-.35, .95), (.25, .98), (.75, .68), (1, .2)), 1)
    else: g = p['body'] = Geo(); trunk(g, s)
    j = (0, .36 * s['l'], s['h'] - .34 * s['d']); at['neck'] = j; g = p['neck'] = Geo(); neck(g, s); at['head'] = (0, s['neck'][0], s['neck'][1])
    g = p['head'] = Geo(); at['nose'] = tuple(face(g, s)); legs(p, at, s)
    if s.get('antler'): g = p['antler'] = Geo(); antlers(g, s)
    at['tail'] = (0, -.485 * s['l'], s['r'] - .20 * s['d']); g = p['tail'] = Geo(); rows = []
    pts = [Vector((0, y, z)) for y, z, _, _ in s['tail']]
    for i, (c, (_, _, w, h)) in enumerate(zip(pts, s['tail'])): d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); rows.append(ring(c, Vector((0, -d.z, d.y)) if d.y > 0 else Vector((0, d.z, -d.y)), w, h, OCT if s['d'] > .12 else OCT[::2]))
    n = len(rows) - 2; hull(g, rows, lambda k, i: 'tailtip' if k == n else 'tail', ('tail', 'tailtip')); return p, at

# ------------------------------------------------------------------------------------------------------------------- the others
def seal(s):
    """lie: on a stone, the head and the hind flippers up; swim: the back and the head out of the water, the rest under it."""
    L, D, W = s['l'], s['d'], s['w']; p = {}
    plan = ((-.50, .16, .16), (-.42, .34, .34), (-.26, .68, .70), (-.04, .96, .98), (.14, 1, 1), (.27, .82, .84), (.35, .60, .62), (.40, .53, .56))
    for name in ('lie', 'swim'):
        g = p[name] = Geo(); lying = name == 'lie'
        def mid(t):      # the middle of the body at t of its length
            r = [a for a in plan if a[0] <= t + 1e-6][-1][1] * D / 2
            if lying: return Vector((0, t * L, r * .98 + max(0, t - .20) ** 1.35 * L * .74 + max(0, -.36 - t) * L * .42))
            return Vector((0, t * L, -D * .30 + max(0, t - .16) ** 1.2 * L * .60 - max(0, -t - .1) * L * .16))
        rows = []
        for i, (t, h, w) in enumerate(plan):
            a, b = mid(plan[max(0, i - 1)][0]), mid(plan[min(len(plan) - 1, i + 1)][0]); d = (b - a).normalized(); rows.append(ring(mid(t), Vector((0, -d.z, d.y)), w * W, h * D / 2))
        hull(g, rows, lambda k, i: 'throat' if k >= 5 and AREA[i] in ('belly', 'flank') else AREA[i], ('side', 'neck'))
        # The head, level, on the raised neck.
        c = mid(.40) + Vector((0, L * .035, D * .06)); f, u = bend(-.05); H, B = D * .30, W * .60; e = f * s['nose']
        hull(g, [ring(c + f * (t * L) + u * z, u, B * w, H * h) for t, w, h, z in ((-.055, .62, .70, -.01), (-.02, .98, .98, 0), (.025, 1, 1, 0), (.055, .84, .84, -.005))] + [ring(c + f * (L * .055) + e * .45 - u * (H * .16), u, B * .60, s['deep'] * 1.02), ring(c + f * (L * .055) + e * .90 - u * (H * .20), u, B * .50, s['deep'] * .86), ring(c + f * (L * .055) + e - u * (H * .20), u, B * .30, s['deep'] * .50)],
             lambda k, i: ('cap' if AREA[i] == 'back' else 'throat' if AREA[i] == 'belly' else 'head') if k < 3 else 'bridge' if AREA[i] == 'back' else 'muzzle' if k < 5 else 'nose', ('neck', 'nose'))
        eye(g, c + f * (L * .050) + u * (H * .22) + X * (B * .82), .024 if s['mark'] == 'ring' else .023, (1, .55, .25)); ball(g, 'ink', c + f * (L * .055) + e * 1.0 - u * (H * .20 - s['deep'] * .35), (B * .20, .012, s['deep'] * .26), 5, 3)
        for m in (1, -1):
            y, z = (.15 * L, D * .16) if lying else (.15 * L, -D * .42); q = [(m * W * .86, y + .06 * L, z + .05), (m * W * 1.18, y + .03 * L, z - (.05 if lying else 0)), (m * W * 1.42, y - .06 * L, .012 if lying else z - .06), (m * W * 1.20, y - .10 * L, .012 if lying else z - .05), (m * W * .88, y - .05 * L, z)]
            plate(g, 'flipper', q, .022); t = mid(-.50); up = .10 if lying else 0
            plate(g, 'flipper', [t + Vector(v) for v in ((m * .015, .05, .02), (m * .09, -.02, .05 + up * .4), (m * .17, -.17 * L / 2, .05 + up), (m * .10, -.23 * L / 2, .03 + up), (m * .02, -.12 * L / 2, up * .5))], .020)
            # Blotches of a grey seal, the pale rings of a ringed one.
            for j in range(13 if s['mark'] == 'blotch' else 11):
                t = -.36 + .052 * j; a = .30 + .52 * ((j * 7) % 5) / 4; k = max(i for i, r in enumerate(plan) if r[0] <= t); A, B_ = plan[k], plan[min(k + 1, len(plan) - 1)]; v = (t - A[0]) / max(1e-6, B_[0] - A[0]); h = A[1] + (B_[1] - A[1]) * v; w = A[2] + (B_[2] - A[2]) * v
                # On the octagon's upper side face, between its back corner and its side corner.
                P = lambda da, dy: mid(t) + Vector((m * w * W * (.74 + .26 * (a + da)) + m * .004, dy, h * D / 2 * .74 * (1 - a - da) + .003)); r = (.030 + .012 * (j % 3)) * (1 if s['mark'] == 'blotch' else .85)
                pts = [P(math.sin(q) * r / (D * .30), math.cos(q) * r * 1.25) for q in (math.pi / 3 * i for i in range(6))]
                g.face([g.add(q) for q in pts], 'mark', out=(m, 0, .8))
                if s['mark'] == 'ring': g.face([g.add(P(math.sin(q) * r * .52 / (D * .30), math.cos(q) * r * .65) + Vector((m * .003, 0, .003))) for q in (math.pi / 3 * i for i in range(6))], 'side', out=(m, 0, .8))
    return p, {}
def bat():
    p = {}; at = {}
    def body(g, c, f, u):      # along f, its back towards u
        k = ring
        hull(g, [k(c + f * t, u, w, h) for t, w, h in ((-.026, .004, .004), (-.016, .010, .010), (.002, .0125, .012), (.014, .009, .009))], lambda n, i: 'belly' if AREA[i] in ('belly', 'flank') else 'back', ('back', 'back'))
        h = c + f * .020; hull(g, [k(h + f * t, u, w, w) for t, w in ((-.009, .007), (0, .0095), (.008, .007), (.014, .003))], 'head', ('head', 'ink'))
        for m in (1, -1): spike(g, 'ear', h + X * (m * .005) + u * .005, h + X * (m * .009) + u * .021 - f * .002, .0045); ball(g, 'ink', h + X * (m * .0062) + f * .0075 + u * .003, .0016, 4, 3)
    g = p['fly'] = Geo(); body(g, Vector((0, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))); plate(g, 'wing', [(-.020, -.022, 0), (.020, -.022, 0), (.006, -.048, 0), (-.006, -.048, 0)], .0012); at['wing'] = (.008, .006, .003)
    g = p['wing'] = Geo(); arm = [(0, .006), (.045, .022), (.060, .030), (.096, .016), (.132, -.012)]; hem = [(0, -.030), (.026, -.022), (.050, -.040), (.078, -.026), (.104, -.036)]
    for s in (1, -1):
        for k in range(4): g.face([g.add((*q, s * .0006)) for q in (arm[k], arm[k + 1], hem[k + 1], hem[k])], 'wing', out=(0, 0, s))
        g.face([g.add((*q, s * .0006)) for q in (arm[4], hem[4], (.118, -.030))], 'wing', out=(0, 0, s))
    for a, b in zip(arm, arm[1:]): tube(g, 'bone', [(*a, 0), (*b, 0)], (.0026, .0020), n=3)
    # Hanging by its feet, folded, the back to the wood.
    g = p['hang'] = Geo(); body(g, Vector((0, .014, -.045)), Vector((0, 0, -1)), Vector((0, -1, 0)))
    for m in (1, -1): hull(g, [[(m * x, .014 + y, z) for x, y in ((.006, -.010), (w, -.004), (w * .9, .009), (.004, .013))] for z, w in ((-.004, .008), (-.030, .017), (-.056, .019), (-.072, .008))], 'wing', ('wing', 'wing'))
    return p, at
def flyer():
    """The flying squirrel: the squirrel's pieces and, for its glide, the skin between its feet."""
    p, at = squirrel(); g = p['glide'] = Geo(); at = {k: v[0] for k, v in at.items()}; z = .085
    plate(g, 'fur', [(.05, .085, z), (.150, .110, z - .012), (.128, .030, z + .004), (.128, -.050, z + .004), (.150, -.125, z - .012), (.03, -.105, z), (-.03, -.105, z), (-.150, -.125, z - .012), (-.128, -.050, z + .004), (-.128, .030, z + .004), (-.150, .110, z - .012), (-.05, .085, z)], .008); return p, at

def main():
    o = {'out': 'public/models/beasts.glb'}; a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for k, v in zip(a[::2], a[1::2]): o[k.strip('-')] = v
    for q in list(bpy.data.objects): bpy.data.objects.remove(q)
    only = lambda q: (q[0], {k: v[0] for k, v in q[1].items()})
    made = {**{k: beast(s) for k, s in KINDS.items()}, 'hare': only(hare()), 'orav': only(squirrel()), 'lendorav': flyer(), **{k: seal(s) for k, s in SEALS.items()}, 'lendlane': bat()}
    objs = lib.objects_by_material({f'{k}_{piece}_': g for k, (p, _) in made.items() for piece, g in p.items()})
    for ob in objs: ob.data.materials.clear()
    for k, (_, at) in made.items():
        for joint, v in at.items(): e = bpy.data.objects.new(f'at_{k}_{joint}', None); e.location = v; bpy.context.scene.collection.objects.link(e); objs.append(e)
    # Steps of .1 mm: an elk's back is higher than the 1.97 m that steps of .06 reach.
    lib.export(objs, os.path.abspath(o['out'])); pack(os.path.abspath(o['out']), .0001)
    print('B2103 STATS', json.dumps({**{k: sum(tri_count(g) for g in p.values()) for k, (p, _) in made.items()}, 'bytes': os.path.getsize(o['out'])}))
if __name__ == '__main__': main()
