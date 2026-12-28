# B2127: pictures of a finished car file as it stands on its wheels, for tools/check-cars.mjs --pictures (the renders of carkit.py):
#   blender -b --factory-startup --python-exit-code 1 --python tools/blender/show_car.py -- FILE.glb DIR TRACK FRONT REAR TYRE [side,front]
# TRACK FRONT REAR TYRE: the wheels of the row in public/car-types.js. Writes DIR/car-<view>.png.
import bpy, sys, os
sys.dont_write_bytecode = True   # no __pycache__ in the repository
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carkit as kit

glb, folder, track, front, rear, tyre, *views = sys.argv[sys.argv.index('--') + 1:]
views = views[0].split(',') if views else ['front34', 'side', 'front', 'rear']
os.makedirs(folder, exist_ok=True)
for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
cam = kit.render_setup('900x520'); car = kit.collection('car')
kit.PALETTE['paint'] = 0xc3c9cf
kit.place_new(os.path.abspath(glb), car, float(track), (float(rear) - float(front)) / 2, float(tyre) / 2)
kit.show_only(car); kit.render_views(cam, 'car', folder, {k: kit.VIEWS[k] for k in views})
