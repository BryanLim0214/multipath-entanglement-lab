"""The callback (scene "callback"): back on the board. Request 9's two routes (6-5-2 and 6-3-2) light up on "Allowed
to split"; on its last chance the hourglass is almost empty; one pair lands on each route (glowing beads on stations
6 and 2); the ticket is stamped SERVED. Writes film/public/shots/callback/ and film/src/shots/callback.json."""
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
T0 = cue("callback", "So, could") - 0.4
T1 = cue("callback", "Splitting helped") + 0.4
N = int(round((T1 - T0) * FPS))
f = lambda t: int(round((t - T0) * FPS)) + 1

kit.reset()
preview = os.environ.get("PREVIEW")
sc = kit.render_setup(samples=24 if preview else 40)
sc.render.use_persistent_data = True
sc.frame_start, sc.frame_end = 1, N
kit.world(strength=0.12, rotation=1.2)
kit.board(size=(80, 60))
brass = kit.brass_material()
navy = kit.cord_material("CordNavy", (0.018, 0.03, 0.055, 1))
route = kit.cord_material("CordRoute", (0.62, 0.13, 0.008, 1))
# the route cords glow up on "Allowed to split"
nt = route.node_tree
pr = nt.nodes["Principled BSDF"]
pr.inputs["Emission Color"].default_value = (0.95, 0.18, 0.0, 1)
pr.inputs["Emission Strength"].default_value = 0.0
pr.inputs["Emission Strength"].keyframe_insert("default_value", frame=1)
pr.inputs["Emission Strength"].default_value = 0.0
pr.inputs["Emission Strength"].keyframe_insert("default_value", frame=f(cue("callback", "Allowed to split")))
pr.inputs["Emission Strength"].default_value = 1.1
pr.inputs["Emission Strength"].keyframe_insert("default_value", frame=f(cue("callback", "Allowed to split")) + 14)
kit.network(brass, navy, highlight={(5, 6), (2, 5), (3, 6), (2, 3)}, hl_mat=route)
G = kit.GRID
PEG_TOP = 0.19 + 0.62 * 0.55 + 0.62 * 0.32

ticket = P.card((6.25, -2.45, 0.0), (2.3, 1.15), "ticket9.png", rot_z=math.radians(-14), name="Ticket")
stamp, stamp_fade = P.decal(ticket, "stamp_served.png", (1.4, 0.59), offset=(0.15, -0.1, 0.004), name="Served")
stamp.rotation_euler = (0, 0, math.radians(7))
hg, top, bot, stream = P.hourglass((8.1, -0.7, 0.0), scale=1.05, brass=brass)
P.drain(top, bot, stream, 1, f(cue("callback", "last chance")) + 6, start_level=0.18)

# one pair per route: two glowing beads on station 6 and two on station 2
pair_mat = kit.glass_material("PairGlow", kit.ORANGE, emission=2.5)
beads = []
for k, (xy, dz) in enumerate([(G[6], 0.0), (G[2], 0.0), (G[6], 0.3), (G[2], 0.3)]):
    b = kit.bead((xy[0], xy[1], PEG_TOP + 0.16 + dz), pair_mat, r=0.15, name=f"Bead{k}")
    b.scale = (0, 0, 0)
    b.keyframe_insert("scale", frame=1)
    P.pop_in(b, f(cue("callback", "one pair on each")) + (0 if k < 2 else 12), d=8, base=(1, 1, 1))
    beads.append(b)

f_stamp = f(cue("callback", "chance:"))
P.key_fade(stamp_fade, 1, 0.0)
P.key_fade(stamp_fade, f_stamp - 1, 0.0)
P.key_fade(stamp_fade, f_stamp + 2, 1.0)
stamp.scale = (1.35, 1.35, 1)
stamp.keyframe_insert("scale", frame=f_stamp - 1)
stamp.scale = (1.0, 1.0, 1)
stamp.keyframe_insert("scale", frame=f_stamp + 3)


def spot(name, loc, target, energy, angle, color, size=1.0):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = energy, math.radians(angle), 0.65, size, color
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, target)


spot("Wide", (1, -4, 16), (2.5, 1.5, 0), 9000, 55, (1, 0.9, 0.8), size=3)
spot("KeyTicket", (4.5, -6.5, 9), (6.6, -1.8, 0.3), 4200, 40, (1, 0.88, 0.74))
spot("Rim", (4, 9, 4), (3, 1, 0.6), 7000, 50, (0.72, 0.84, 1.0), size=1.5)

tgt = bpy.data.objects.new("CamTarget", None)
bpy.context.collection.objects.link(tgt)
cam = kit.camera((-2, -9, 8), (2, 1.5, 0), lens=36, fstop=4.5)
con = cam.constraints.new("TRACK_TO")
con.target = tgt
con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
cam.data.dof.focus_object = tgt
KEYS = [(T0, (-2.4, -9.6, 9.6), (2.2, 1.6, 0.0)), (cue("callback", "Allowed to split"), (1.8, -8.8, 7.2), (3.3, 0.5, 0.0)),
        (T1, (2.9, -7.8, 5.9), (3.8, 0.1, 0.0))]
for t, p, tg in KEYS:
    cam.location, tgt.location = p, tg
    cam.keyframe_insert("location", frame=f(t))
    tgt.keyframe_insert("location", frame=f(t))
for ob in (cam, tgt):
    P.set_interp(ob, "BEZIER")

anchors = {"ticket": ticket, "s6": "Peg6", "s2": "Peg2", "s5": "Peg5", "s3": "Peg3"}
pos = {k: [] for k in anchors}
for fr in range(1, N + 1):
    sc.frame_set(fr)
    for k, ob in anchors.items():
        ob = bpy.data.objects[ob] if isinstance(ob, str) else ob
        v = world_to_camera_view(sc, cam, ob.matrix_world.translation + Vector((0, 0, 0.75 if k.startswith("s") else 0.05)))
        pos[k].append([round(v.x * 1920, 1), round((1 - v.y) * 1080, 1), round(v.z, 2)])
json.dump({"t0": T0, "fps": FPS, "pos": pos}, open(os.path.join(HERE, "..", "film", "src", "shots", "callback.json"), "w"))
out_dir = os.path.join(HERE, "..", "film", "public", "shots", "callback")
os.makedirs(out_dir, exist_ok=True)
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93
if preview:
    for s in preview.split(","):
        fr = f(float(s))
        sc.frame_set(fr)
        sc.render.filepath = os.path.join(HERE, "..", "style", f"preview_callback_{fr:04d}.jpg")
        bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(out_dir, "f")
    bpy.ops.render.render(animation=True)
print("done callback", N, "frames")
