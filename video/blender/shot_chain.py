"""The chain (two short Blender shots for the "chain" scene): A, "a route works like a chain", a slow dolly along the
chain between two station posts; B, "Not the sum. Not the average. Its weakest link.", the camera pushes in on the
thin middle link. Writes film/public/shots/chain_a|chain_b/ and anchor positions to film/src/shots/chain_*.json."""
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
from props import steel, chain_link, A_RAD, S_HALF  # noqa: E402
from timeline import cue, SLOTS  # noqa: E402

FPS = 30
SHOTS = {
    "chain_a": (cue("chain", "Because a route") - 0.3, cue("chain", "Every long pair") + 0.15),
    "chain_b": (cue("chain", "Not the sum") - 0.35, SLOTS["chain"]["end"] + 0.05),
}

kit.reset()
preview = os.environ.get("PREVIEW")
sc = kit.render_setup(samples=24 if preview else 40)
sc.render.use_persistent_data = True
kit.world(strength=0.16, rotation=2.4)
kit.board(size=(90, 70))
brass = kit.brass_material()
heavy, thin = 0.075, 0.034
H = 0.43
d_ab = 2 * (S_HALF + A_RAD) - heavy - thin
mat = steel("Steel")
links = [chain_link((-d_ab, 0, H), heavy, False, mat, "LinkA"),
         chain_link((0, 0, H), thin, True, mat, "LinkB"),
         chain_link((d_ab, 0, H), heavy, False, mat, "LinkC")]
kit.peg((-d_ab - S_HALF, 0), brass, name="PegA")
kit.peg((d_ab + S_HALF, 0), brass, name="PegD")
for name, loc, tgt, e, ang, col in (("Key", (-3, -5, 7), (0, 0, 0.3), 9000, 48, (1, 0.88, 0.75)),
                                    ("Rim", (3.5, 5, 3), (0, 0, 0.5), 6500, 35, (0.75, 0.85, 1.0)),
                                    ("Top", (0.2, -0.8, 6), (0, 0, 0.4), 2200, 22, (1, 0.95, 0.9))):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = e, math.radians(ang), 0.6, 1.0, col
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, tgt)

tgt = bpy.data.objects.new("CamTarget", None)
bpy.context.collection.objects.link(tgt)
cam = kit.camera((-3, -6, 2.5), (0, 0, 0.4), lens=38, fstop=3.2)
con = cam.constraints.new("TRACK_TO")
con.target = tgt
con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
cam.data.dof.focus_object = tgt

MOVES = {   # (start pos, start target) -> (end pos, end target)
    "chain_a": (((-3.4, -4.8, 1.25), (-1.2, 0.1, 0.42)), ((-0.6, -5.4, 2.4), (0.3, 0.2, 0.42))),
    "chain_b": (((-1.0, -5.6, 2.9), (0.1, 0.25, 0.4)), ((0.25, -2.9, 1.25), (0.0, 0.0, 0.45))),
}
out_root = os.path.join(HERE, "..", "film", "public", "shots")
for name, (a, b) in SHOTS.items():
    n = int(round((b - a) * FPS))
    sc.frame_start, sc.frame_end = 1, n
    if cam.animation_data:
        cam.animation_data_clear()
    if tgt.animation_data:
        tgt.animation_data_clear()
    (p0, t0), (p1, t1) = MOVES[name]
    for fr, p, tg in ((1, p0, t0), (n, p1, t1)):
        cam.location, tgt.location = p, tg
        cam.keyframe_insert("location", frame=fr)
        tgt.keyframe_insert("location", frame=fr)
    pos = {k.name: [] for k in links}
    for fr in range(1, n + 1):
        sc.frame_set(fr)
        for k in links:
            v = world_to_camera_view(sc, cam, k.location + Vector((0, 0, 0.45)))
            pos[k.name].append([round(v.x * 1920, 1), round((1 - v.y) * 1080, 1), round(v.z, 2)])
    json.dump({"t0": a, "fps": FPS, "pos": pos}, open(os.path.join(HERE, "..", "film", "src", "shots", f"{name}.json"), "w"))
    out_dir = os.path.join(out_root, name)
    os.makedirs(out_dir, exist_ok=True)
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 93
    if preview:
        for fr in (1, n // 2, n):
            sc.frame_set(fr)
            sc.render.filepath = os.path.join(HERE, "..", "style", f"preview_{name}_{fr}.jpg")
            bpy.ops.render.render(write_still=True)
    else:
        sc.render.filepath = os.path.join(out_dir, "f")
        bpy.ops.render.render(animation=True)
    print("done", name, n, "frames, film", round(a, 2), "to", round(b, 2))
