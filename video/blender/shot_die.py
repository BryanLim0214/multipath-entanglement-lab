"""The seed (film, scene "seed"): a real die tumbles across the walnut, bounces twice and settles (six up) as the
narrator says "seed"; the camera eases in. Writes film/public/shots/die/ and film/src/shots/die.json."""
import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit  # noqa: E402
import props as P  # noqa: E402
from timeline import cue  # noqa: E402

FPS = 30
T0 = cue("seed", "This die") - 0.5
T1 = cue("seed", "Same seed") - 0.1
N = int(round((T1 - T0) * FPS))
f = lambda t: int(round((t - T0) * FPS)) + 1

kit.reset()
preview = os.environ.get("PREVIEW")
sc = kit.render_setup(samples=24 if preview else 48)
sc.render.use_persistent_data = True
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.4
sc.frame_start, sc.frame_end = 1, N
kit.world(strength=0.14, rotation=0.6)
kit.board(size=(90, 70))
coin_mat = kit.coin_material()
for k, (x, y, rz, flip) in enumerate([(-1.6, 1.3, 20, 0), (1.9, 1.0, -40, 1), (2.6, -0.4, 75, 0), (-2.4, -0.2, 10, 1)]):
    kit.coin((x, y, 0.026), rot=(math.pi * flip, 0, math.radians(rz)), mat=coin_mat, r=0.3, t=0.05, name=f"Coin{k}")

die = kit.die((0, 0, 0.35), s=0.7)
land = f(cue("seed", "seed:") - 0.15)
start = f(cue("seed", "This die") - 0.3)
path = [  # (frame, location, rotation in turns)
    (1, (-5.5, -1.2, 1.6), (0.0, 0.0, 0.0)),
    (start, (-5.5, -1.2, 1.6), (0.0, 0.0, 0.0)),
    (start + 9, (-3.2, -0.7, 0.36), (0.9, 0.4, 0.3)),
    (start + 15, (-2.2, -0.45, 0.95), (1.3, 0.55, 0.42)),
    (start + 22, (-1.0, -0.2, 0.36), (1.75, 0.8, 0.55)),
    (land - 4, (-0.2, -0.04, 0.45), (2.25, 0.95, 0.64)),
    (land, (0.0, 0.0, 0.35), (2.5, 1.0, 0.68)),
    (N, (0.0, 0.0, 0.35), (2.5, 1.0, 0.68)),
]
for fr, loc, rot in path:
    die.location = loc
    die.rotation_euler = tuple(2 * math.pi * r for r in rot)
    die.keyframe_insert("location", frame=fr)
    die.keyframe_insert("rotation_euler", frame=fr)
P.set_interp(die, "BEZIER")


def spot(name, loc, target, energy, angle, color, size=1.0):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = energy, math.radians(angle), 0.6, size, color
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, target)


spot("Key", (-2.5, -4.5, 7), (0, 0, 0.3), 7000, 34, (1, 0.88, 0.74))
spot("Rim", (3, 5, 3.5), (0, 0, 0.4), 6000, 36, (0.72, 0.84, 1.0))
spot("Fill", (-6, 2, 2.5), (-1.5, 0, 0.6), 1400, 40, (1, 0.85, 0.7))

tgt = bpy.data.objects.new("CamTarget", None)
bpy.context.collection.objects.link(tgt)
cam = kit.camera((0.6, -6.2, 2.4), (0, 0, 0.35), lens=50, fstop=2.6)
con = cam.constraints.new("TRACK_TO")
con.target = tgt
con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
cam.data.dof.focus_object = die
for fr, p, tg in ((1, (-1.2, -6.4, 2.2), (-1.6, 0, 0.4)), (land, (0.3, -5.6, 2.1), (0, 0, 0.35)), (N, (0.5, -3.9, 1.55), (0, 0, 0.32))):
    cam.location, tgt.location = p, tg
    cam.keyframe_insert("location", frame=fr)
    tgt.keyframe_insert("location", frame=fr)

pos = {"die": []}
for fr in range(1, N + 1):
    sc.frame_set(fr)
    v = world_to_camera_view(sc, cam, die.matrix_world.translation + Vector((0, 0, 0.5)))
    pos["die"].append([round(v.x * 1920, 1), round((1 - v.y) * 1080, 1), round(v.z, 2)])
json.dump({"t0": T0, "fps": FPS, "pos": pos}, open(os.path.join(HERE, "..", "film", "src", "shots", "die.json"), "w"))
out_dir = os.path.join(HERE, "..", "film", "public", "shots", "die")
os.makedirs(out_dir, exist_ok=True)
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93
if preview:
    for fr in (start + 12, land, N):
        sc.frame_set(fr)
        sc.render.filepath = os.path.join(HERE, "..", "style", f"preview_die_{fr}.jpg")
        bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(out_dir, "f")
    bpy.ops.render.render(animation=True)
print("done die", N, "frames")
