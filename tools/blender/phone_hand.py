# B1799: the right hand that holds up one's own phone (public/phone-hand.js), made in Blender from code: skin with a thumb nail and a
# sleeve with its cuff. The phone itself is not here: its height follows the window, so the game builds it.
#
#   ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/phone_hand.py -- --out public/models/phone-hand.glb
#
# The numbers are millimetres in the GAME's frame (x right, y up, z towards the viewer) round the middle of the lower edge of
# the phone's glass: the phone is 74.4 mm wide, 9 mm thick (z 0 .. -9) and goes up from y 0. Keep them as in phone-hand.js.
# The fingers come from behind round its left edge and end level with the glass: the page (HTML) lies over the glass, so
# nothing may reach in front of it. The thumb stands along the right edge.
import os, sys, math, json
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector as V
import carkit as kit
from hand import pack

P = lambda x, y, z: V((x, -z, y))        # the game's frame into Blender's

def beads(bm, path, step=1.2):
    """Balls close together along path [(point, radius)]: with the remesh over them one round limb."""
    for (a, r), (b, q) in zip(path, path[1:]):
        a, b = P(*a), P(*b); n = max(1, round((b - a).length / step))
        for i in range(n + 1):
            t = i / n; s = t * t * (3 - 2 * t); m = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r + (q - r) * s)
            for v in m['verts']: v.co += a.lerp(b, t)

FINGERS = [                              # knuckle, middle joint, last joint, tip; each with its radius
    [((14, 80, -21), 8.5), ((-24, 92, -23), 6.8), ((-41.6, 88, -15), 6.3), ((-42.4, 83.5, -6), 5.3)],
    [((9, 63, -23), 8.6), ((-26, 72, -25), 6.9), ((-42.4, 68, -16), 6.6), ((-43.4, 63.5, -6), 5.5)],
    [((5, 46, -23), 8.4), ((-25, 52.5, -24), 6.6), ((-41.9, 49, -15.5), 6.2), ((-42.6, 44.5, -6), 5.2)],
    [((4, 31, -22), 7.6), ((-22, 34.5, -22), 5.8), ((-40.6, 32, -14.5), 5.3), ((-41.2, 28.3, -5.6), 4.5)]]
THUMB = [((56, 3, -25), 12.5), ((58.5, 30, -15), 10.8), ((56, 41, -11.5), 8.8), ((52.6, 52, -8.5), 9.5), ((49.3, 62, -6.8), 9.3), ((47.0, 72.5, -6.2), 6.9)]
WRIST, ALONG = (57, -8, -31), V((.50, -.86, -.06)).normalized()     # where the arm goes from there
away = lambda d, dx=0, dz=0: (WRIST[0] + ALONG.x * d + dx, WRIST[1] + ALONG.y * d, WRIST[2] + ALONG.z * d + dz)

def skin():
    bm = bmesh.new()
    for f in FINGERS:
        beads(bm, f); beads(bm, [(WRIST, 13), f[0]])                 # the bones of the palm
    beads(bm, THUMB); beads(bm, [((50, 2, -26), 14), ((47, 20, -20), 12.5), ((50, 34, -16), 9)])      # the ball of the thumb
    beads(bm, [((36, 2, -30), 12), ((26, 22, -27), 12)])
    for d in (-9, 9): beads(bm, [(away(0, d * .86, 0), 13), (away(40, d * .80), 14), (away(260, d * 1.1), 20)], 2.5)
    me = bpy.data.meshes.new('skin'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('skin', me); bpy.context.collection.objects.link(o)
    def apply(kind, **k):
        m = o.modifiers.new(kind, kind)
        for a, b in k.items(): setattr(m, a, b)
        with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_apply(modifier=m.name)
    apply('REMESH', mode='VOXEL', voxel_size=1.25); apply('SMOOTH', factor=.5, iterations=5)
    # What the phone always hides goes.
    bm = bmesh.new(); bm.from_mesh(o.data)
    hidden = lambda v: -31 < v.co.x < 26 and v.co.z > 8 and v.co.z < 112
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(hidden(v) for v in f.verts) or min(v.co.z for v in f.verts) < -150], context='FACES')
    bm.to_mesh(o.data); bm.free()
    apply('DECIMATE', ratio=min(1, SKIN / sum(len(p.vertices) - 2 for p in o.data.polygons)))
    return o
SKIN = 1700

def ring(c, d, r, n, wave=0, flat=.86, turn=0):
    """Points round the axis d at c."""
    u = d.cross(V((0, 0, 1))).normalized(); w = d.cross(u); out = []
    for i in range(n):
        a = math.tau * (i + turn) / n; k = r * (1 + wave * math.sin(a * 3 + c.length * .21)); out.append(P(*(V(c) + u * math.cos(a) * k + w * math.sin(a) * k * flat)))
    return out
def tube(name, rows, mouth=False):
    bm = bmesh.new(); n = len(rows[0]); vs = [[bm.verts.new(p) for p in r] for r in rows]
    for a, b in zip(vs, vs[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def at(d): return V(away(d))
def cuff():                              # its hollow mouth first, so that the hand comes out of it
    return tube('cuff', [ring(at(d), ALONG, r, 20) for d, r in ((14, 19.5), (3, 20.5), (1.5, 22), (3, 23.6), (15, 24.2), (17, 23.2))])
def sleeve():
    rows = []
    for d, r, w in ((16, 22.5, 0), (18, 26.5, .02), (25, 28.6, .045), (33, 26.4, .03), (44, 29.8, .05), (58, 28.4, .03), (76, 31.6, .05), (100, 31, .03), (150, 35, .04)): rows.append(ring(at(d), ALONG, r, 20, w))
    return tube('sleeve', rows)
def nail():
    a, b = V(THUMB[3][0]), V(THUMB[5][0]); up = (b - a).normalized(); out = V((.42, 0, .91)); out = (out - up * out.dot(up)).normalized(); side = up.cross(out); c = a.lerp(b, .66) + out * 9.3
    rows = []
    for k, h in ((0, 1.35), (.55, 1.05), (.90, .2), (1, -1.3)):
        rows.append([P(*(c + up * (7.6 * k * math.sin(t) * (1 if math.sin(t) > 0 else .88)) + side * (6.0 * k * math.cos(t)) + out * (h - 1.9 * (k * math.cos(t)) ** 2))) for t in (math.tau * i / 14 for i in range(14))])
    bm = bmesh.new(); m = bm.verts.new(rows[0][0]); vs = [[bm.verts.new(p) for p in r] for r in rows[1:]]
    for i in range(14):
        j = (i + 1) % 14; bm.faces.new((m, vs[0][i], vs[0][j]))
        for p, q in zip(vs, vs[1:]): bm.faces.new((p[i], q[i], q[j], p[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.normal.dot(P(*out)) for f in bm.faces)) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new('nail'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('nail', me); bpy.context.collection.objects.link(o); return o

def main():
    o = kit.options()
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    made = [skin(), nail(), cuff(), sleeve()]
    for ob in made:
        bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.scale(bm, vec=(.001,) * 3, verts=bm.verts); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); ob.data.materials.clear()
        for p in ob.data.polygons: p.use_smooth = True               # corners shared: the game makes the normals
    out = os.path.abspath(o['out']); kit.export(made, out); pack(out)
    print('B1799 STATS', json.dumps({**{ob.name: len(ob.data.polygons) for ob in made}, 'bytes': os.path.getsize(out)}))
if __name__ == '__main__': main()
