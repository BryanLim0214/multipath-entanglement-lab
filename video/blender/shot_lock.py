"""The sharing limit as a padlock (scene "lock"): on "Think of a padlock", a real brass padlock drops onto the
chain's thin middle link and its shackle snaps shut. Writes film/public/shots/lock/ and film/src/shots/lock.json."""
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
from props import steel, chain_link, A_RAD, S_HALF  # noqa: E402
from timeline import cue, SLOTS  # noqa: E402

FPS = 30
T0 = cue("lock", "Think of a padlock") - 0.35
T1 = SLOTS["lock"]["end"] + 0.05
N = int(round((T1 - T0) * FPS))
f = lambda t: int(round((t - T0) * FPS)) + 1

kit.reset()
preview = os.environ.get("PREVIEW")
sc = kit.render_setup(samples=24 if preview else 44)
sc.render.use_persistent_data = True
sc.render.use_motion_blur = True
sc.frame_start, sc.frame_end = 1, N
kit.world(strength=0.16, rotation=2.4)
kit.board(size=(90, 70))
brass = kit.brass_material()
heavy, thin = 0.075, 0.034
H = 0.43
d_ab = 2 * (S_HALF + A_RAD) - heavy - thin
mat = steel("Steel")
chain_link((-d_ab, 0, H), heavy, False, mat, "LinkA")
mid = chain_link((0, 0, H), thin, True, mat, "LinkB")
chain_link((d_ab, 0, H), heavy, False, mat, "LinkC")
kit.peg((-d_ab - S_HALF, 0), brass, name="PegA")
kit.peg((d_ab + S_HALF, 0), brass, name="PegD")

# the padlock hangs from the bottom wire of the thin link (which stands in the x-z plane)
lock, shackle = P.padlock((0, 0, 0), scale=0.42, name="Lock")
lock.rotation_euler = (0, 0, math.radians(90))
hang = (0.0, 0.0, H - A_RAD - 0.36)
drop = f(cue("lock", "padlock"))
for fr, loc in ((1, (0.0, 0.0, 2.6)), (drop - 8, (0.0, 0.0, 2.6)), (drop, (hang[0], hang[1], hang[2] + 0.05)), (drop + 4, hang)):
    lock.location = loc
    lock.keyframe_insert("location", frame=fr)
for fr, z in ((1, 1.0), (drop + 6, 1.0), (drop + 10, 0.72)):        # shackle open, then snaps shut
    shackle.location = (0, 0, z)
    shackle.keyframe_insert("location", frame=fr)
P.set_interp(lock, "BEZIER")
P.set_interp(shackle, "LINEAR")

for name, loc, tgt, e, ang, col in (("Key", (-3, -5, 7), (0, 0, 0.2), 9000, 44, (1, 0.88, 0.75)),
                                    ("Rim", (3.5, 5, 3), (0, 0, 0.4), 6500, 35, (0.75, 0.85, 1.0)),
                                    ("Top", (0.2, -1.4, 5), (0, 0, 0.1), 3000, 22, (1, 0.95, 0.9))):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = e, math.radians(ang), 0.6, 1.0, col
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, tgt)

tgt = bpy.data.objects.new("CamTarget", None)
bpy.context.collection.objects.link(tgt)
cam = kit.camera((0.2, -4.2, 1.4), (0, 0, 0.25), lens=45, fstop=2.8)
con = cam.constraints.new("TRACK_TO")
con.target = tgt
con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
cam.data.dof.focus_object = tgt
for fr, p, tg in ((1, (0.9, -4.6, 1.6), (0, 0, 0.3)), (N, (0.25, -3.3, 1.15), (0, 0, 0.18))):
    cam.location, tgt.location = p, tg
    cam.keyframe_insert("location", frame=fr)
    tgt.keyframe_insert("location", frame=fr)

pos = {"lock": [], "mid": []}
for fr in range(1, N + 1):
    sc.frame_set(fr)
    for k, ob, dz in (("lock", lock, 0.0), ("mid", mid, 0.5)):
        v = world_to_camera_view(sc, cam, ob.matrix_world.translation + Vector((0, 0, dz)))
        pos[k].append([round(v.x * 1920, 1), round((1 - v.y) * 1080, 1), round(v.z, 2)])
json.dump({"t0": T0, "fps": FPS, "pos": pos}, open(os.path.join(HERE, "..", "film", "src", "shots", "lock.json"), "w"))
out_dir = os.path.join(HERE, "..", "film", "public", "shots", "lock")
os.makedirs(out_dir, exist_ok=True)
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93
if preview:
    for fr in (drop - 3, drop + 12, N):
        sc.frame_set(fr)
        sc.render.filepath = os.path.join(HERE, "..", "style", f"preview_lock_{fr}.jpg")
        bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(out_dir, "f")
    bpy.ops.render.render(animation=True)
print("done lock", N, "frames")
