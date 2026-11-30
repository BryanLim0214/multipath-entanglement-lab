"""The agent team (scene "ai_team"): printed instruction cards dealt onto the walnut board as each role is named.
Claude Code (lead) lands first; the three helper cards (builder, hostile reviewer, showrunner) land in a row and each
lifts as it is described; Codex slides in from the right, set apart, as the outside critic.
Writes film/public/shots/cards/ and film/src/shots/cards.json."""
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
from timeline import cue, SLOTS  # noqa: E402

FPS = 30
T0 = cue("ai_team", "The lead") - 0.6
T1 = SLOTS["ai_team"]["end"] + 0.05
N = int(round((T1 - T0) * FPS))
f = lambda t: int(round((t - T0) * FPS)) + 1

kit.reset()
preview = os.environ.get("PREVIEW")
sc = kit.render_setup(samples=24 if preview else 40)
sc.render.use_persistent_data = True
sc.render.use_motion_blur = True
sc.frame_start, sc.frame_end = 1, N
kit.world(strength=0.16, rotation=0.9)
kit.board(size=(90, 70))

W, Hc = 2.0, 2.8                       # card size (playing-card proportions)
cards = {
    "lead": ("card_lead.png", (0.0, 2.75), 0.0, cue("ai_team", "Claude Code")),
    "builder": ("card_builder.png", (-2.65, -0.45), math.radians(3), cue("ai_team", "three helpers") + 0.0),
    "reviewer": ("card_reviewer.png", (0.0, -0.55), math.radians(-2), cue("ai_team", "three helpers") + 0.25),
    "showrunner": ("card_showrunner.png", (2.65, -0.45), math.radians(-4), cue("ai_team", "three helpers") + 0.5),
    "codex": ("card_codex.png", (4.95, 1.75), math.radians(-6), cue("ai_team", "And Codex")),
}
lift_at = {"builder": cue("ai_team", "A builder"), "reviewer": cue("ai_team", "A hostile"), "showrunner": cue("ai_team", "A showrunner"),
           "codex": cue("ai_team", "gave outside")}
obs = {}
for name, (img, (x, y), rz, t_land) in cards.items():
    ob = P.card((0, 0, 0), (W, Hc), img, rot_z=rz, thick=0.018, name="Card_" + name, rough=0.6)
    obs[name] = ob
    fl = f(t_land)
    start = (x + (7.0 if name == "codex" else -0.8), y + (0 if name == "codex" else 7.5), 7.0)
    for fr, loc, rot in ((1, start, (math.radians(-40), 0, rz + 0.6)), (fl - 10, start, (math.radians(-40), 0, rz + 0.6)),
                         (fl - 2, (x, y, 0.14), (math.radians(-4), 0, rz)), (fl, (x, y, 0.02), (0, 0, rz))):
        ob.location, ob.rotation_euler = loc, rot
        ob.keyframe_insert("location", frame=fr)
        ob.keyframe_insert("rotation_euler", frame=fr)
    if name in lift_at:                      # lift and tilt toward camera while it is described, then settle
        a = f(lift_at[name])
        for fr, z, tilt in ((a, 0.02, 0.0), (a + 8, 0.55, 16), (a + 70, 0.55, 16), (a + 82, 0.02, 0.0)):
            ob.location = (x, y, z)
            ob.rotation_euler = (math.radians(tilt), 0, rz)
            ob.keyframe_insert("location", frame=fr)
            ob.keyframe_insert("rotation_euler", frame=fr)
    P.set_interp(ob, "BEZIER")

# a few coins and a brass post at the edges: the same world as the rest of the film
coin_mat = kit.coin_material()
for k, (x, y, rz) in enumerate([(-4.6, 2.6, 15), (-4.1, -2.4, -30), (6.8, -1.9, 50)]):
    kit.coin((x, y, 0.026), rot=(0, 0, math.radians(rz)), mat=coin_mat, r=0.3, t=0.05, name=f"Coin{k}")
kit.peg((-5.6, 0.4), kit.brass_material(), name="PegEdge")


def spot(name, loc, target, energy, angle, color, size=1.2):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = energy, math.radians(angle), 0.65, size, color
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, target)


spot("Key", (-3, -6, 11), (1.0, 1.0, 0), 11000, 58, (1, 0.9, 0.8))
spot("Rim", (4, 8, 5), (1, 0.5, 0.3), 5000, 50, (0.75, 0.85, 1.0))
spot("CodexKey", (8, -2, 6), (4.95, 1.75, 0), 3500, 30, (1, 0.92, 0.85))

tgt = bpy.data.objects.new("CamTarget", None)
bpy.context.collection.objects.link(tgt)
cam = kit.camera((0.5, -8.5, 7.0), (0.6, 0.9, 0.0), lens=34, fstop=5.0)
con = cam.constraints.new("TRACK_TO")
con.target = tgt
con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
cam.data.dof.focus_object = tgt
for fr, p, tg in ((1, (-0.2, -5.6, 7.4), (0.0, 1.9, 0.0)), (f(cue("ai_team", "three helpers")), (0.0, -6.6, 7.2), (0.0, 1.0, 0.0)),
                  (f(cue("ai_team", "And Codex")) - 4, (0.6, -6.8, 7.4), (0.7, 1.0, 0.0)), (N, (1.6, -7.2, 7.6), (1.6, 1.15, 0.0))):
    cam.location, tgt.location = p, tg
    cam.keyframe_insert("location", frame=fr)
    tgt.keyframe_insert("location", frame=fr)

pos = {k: [] for k in obs}
for fr in range(1, N + 1):
    sc.frame_set(fr)
    for k, ob in obs.items():
        v = world_to_camera_view(sc, cam, ob.matrix_world.translation + Vector((0, Hc / 2 + 0.1, 0.05)))
        pos[k].append([round(v.x * 1920, 1), round((1 - v.y) * 1080, 1), round(v.z, 2)])
json.dump({"t0": T0, "fps": FPS, "pos": pos}, open(os.path.join(HERE, "..", "film", "src", "shots", "cards.json"), "w"))
out_dir = os.path.join(HERE, "..", "film", "public", "shots", "cards")
os.makedirs(out_dir, exist_ok=True)
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93
if preview:
    for s in preview.split(","):
        fr = f(float(s)) if "." in s else int(s)
        sc.frame_set(fr)
        sc.render.filepath = os.path.join(HERE, "..", "style", f"preview_cards_{fr:04d}.jpg")
        bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(out_dir, "f")
    bpy.ops.render.render(animation=True)
print("done cards", N, "frames")
