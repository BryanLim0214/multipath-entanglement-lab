"""Cold open (film 0 to 36 s): request 9's ticket on the dark board; the link 6-5 and its six tries; coin tosses
keyed to the narration (heads makes a pair, then tails, tails, tails); the camera rises over the route as the
hourglass runs out and the ticket is stamped TURNED AWAY on the spoken words.

Env: PREVIEW="3,8,14,20,24.8" renders stills at those film seconds (low samples); otherwise the full sequence.
Writes frames to film/public/shots/open/ and screen positions of anchors to film/src/shots/open.json."""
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
T0, T1 = 0.0, 36.0
f = lambda t: int(round((t - T0) * FPS)) + 1  # film second -> shot frame

kit.reset()
preview = os.environ.get("PREVIEW")
sc = kit.render_setup(samples=24 if preview else 40)
sc.render.use_persistent_data = True
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.45
sc.frame_start, sc.frame_end = 1, f(T1) - 1
kit.world(strength=0.12, rotation=1.2)
kit.board(size=(80, 60))
brass = kit.brass_material()
navy = kit.cord_material("CordNavy", (0.018, 0.03, 0.055, 1))
orange_cord = kit.cord_material("CordOrange", (0.62, 0.13, 0.008, 1))
kit.network(brass, navy, highlight={(5, 6), (2, 5)}, hl_mat=orange_cord)
G = kit.GRID
PEG_TOP = 0.19 + 0.62 * 0.55 + 0.62 * 0.32

# request 9's ticket and the hourglass beside station 6
ticket = P.card((6.25, -2.45, 0.0), (2.3, 1.15), "ticket9.png", rot_z=math.radians(-14), name="Ticket")
stamp, stamp_fade = P.decal(ticket, "stamp_turned_away.png", (1.9, 0.57), offset=(0.05, -0.08, 0.004), name="Stamp")
stamp.rotation_euler = (0, 0, math.radians(8))
hg, top, bot, stream = P.hourglass((8.1, -0.7, 0.0), scale=1.05, brass=brass)

# the six tries for link 6-5: a stack of coins beside the link
coin_mat = kit.coin_material()
stack_xy = (3.15, -1.2)
coins = []
for k in range(6):
    c = kit.coin((stack_xy[0], stack_xy[1], 0.026 + k * 0.054), rot=(0, 0, math.radians(k * 23)), mat=coin_mat, r=0.3, t=0.05, name=f"Try{k}")
    coins.append(c)
for k, c in enumerate(coins):                     # the stack appears on "six tries"
    base = tuple(c.scale)
    c.scale = (0, 0, 0)
    c.keyframe_insert("scale", frame=1)
    P.pop_in(c, f(cue("hook", "six tries")) + 2 * k, d=7, base=base)

# coin tosses keyed to the words; each tossed coin comes off the top of the stack
plan = [("Heads,", 0, True, (1.05, -0.95, 0.026)), ("Tails,", 0, False, (1.8, -0.9, 0.026)),
        ("Tails.", 0, False, (1.35, -1.6, 0.026)), ("Tails", 1, False, (2.15, -1.55, 0.026))]
for i, (word, nth, heads, land) in enumerate(plan):
    c = coins[5 - i]
    t_land = cue("hook", word, nth)
    f_land = f(t_land)
    f_launch = f_land - (24 if i == 0 else 20 if i < 3 else 18)
    start = (stack_xy[0], stack_xy[1], 0.026 + (5 - i) * 0.054)
    c.keyframe_insert("location", frame=f_launch - 1)
    c.keyframe_insert("rotation_euler", frame=f_launch - 1)
    P.toss(c, f_launch, f_land, start, land, heads=heads, spins=3 + i % 2, peak=1.3, yaw=math.radians(20 * i))

# heads makes a short pair on link 6-5: a glowing bead on each station's cap
pair_mat = kit.glass_material("PairGlow", kit.ORANGE, emission=2.5)
beads = P.pair_beads(G[6], G[5], PEG_TOP + 0.16, pair_mat, name="Pair65")
for b in beads:
    b.scale = (0, 0, 0)
    b.keyframe_insert("scale", frame=1)
    P.pop_in(b, f(cue("hook", "pair is made")), d=8, base=(1, 1, 1))

# the window ends with the clock: sand runs out, the pair is thrown away, the request is stamped
P.drain(top, bot, stream, f(cue("hook", "clock stops")), f(cue("hook", "runs out")), start_level=0.7)
for b in beads:
    P.pop_out(b, f(cue("hook", "runs out")) + 4, d=10, base=(1, 1, 1))
P.key_fade(stamp_fade, 1, 0.0)
f_stamp = f(cue("hook", "turned away"))
P.key_fade(stamp_fade, f_stamp - 1, 0.0)
P.key_fade(stamp_fade, f_stamp + 2, 1.0)
stamp.scale = (1.35, 1.35, 1)
stamp.keyframe_insert("scale", frame=f_stamp - 1)
stamp.scale = (1.0, 1.0, 1)
stamp.keyframe_insert("scale", frame=f_stamp + 3)

# lighting: a warm key that follows the action, a cool rim, a soft fill
def spot(name, loc, target, energy, angle, color, size=1.0):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy, data.spot_size, data.spot_blend, data.shadow_soft_size, data.color = energy, math.radians(angle), 0.65, size, color
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, target)
    return ob


spot("KeyTicket", (4.5, -6.5, 9), (6.6, -1.8, 0.3), 4200, 40, (1, 0.88, 0.74))
spot("KeyLink", (-1.5, -6.5, 9), (2.0, -1.0, 0.3), 8000, 48, (1, 0.88, 0.74))
spot("Rim", (4, 9, 4), (3, 0, 0.6), 7000, 50, (0.72, 0.84, 1.0), size=1.5)
spot("Wide", (0, -2, 16), (1.5, 1.5, 0), 6000, 55, (1, 0.9, 0.8), size=3)

# camera: a target empty + track-to; keys are (film second, position, target, cut?)
tgt = bpy.data.objects.new("CamTarget", None)
bpy.context.collection.objects.link(tgt)
cam = kit.camera((10, -10, 2), (6, -2, 0), lens=42, fstop=3.2)
con = cam.constraints.new("TRACK_TO")
con.target = tgt
con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
cam.data.dof.focus_object = tgt
KEYS = [
    (0.0, (9.6, -6.6, 0.95), (6.9, -2.3, 0.15), False),
    (6.0, (8.9, -6.6, 1.9), (6.4, -2.4, 0.05), False),
    (10.6, (7.7, -5.2, 2.6), (6.25, -2.4, 0.0), False),
    (cue("hook", "Along the way"), (7.7, -5.2, 2.6), (6.25, -2.4, 0.0), False),
    (cue("hook", "In each time window"), (2.6, -7.4, 3.0), (2.1, -0.9, 0.3), False),
    (cue("hook", "Think of each try") - 0.2, (2.2, -6.6, 2.35), (2.0, -0.9, 0.45), False),
    (cue("hook", "Tails", 1) + 0.6, (2.0, -6.1, 2.2), (2.0, -0.9, 0.4), False),
    (cue("hook", "Kept to one route"), (2.0, -6.1, 2.2), (2.0, -0.9, 0.4), False),
    (cue("hook", "Kept to one route") + 0.04, (-2.6, -8.6, 7.8), (1.6, 1.4, 0.0), True),
    (cue("hook", "The clock runs out") - 0.5, (-1.4, -7.4, 6.6), (1.9, 1.0, 0.0), False),
    (cue("hook", "The clock runs out") - 0.46, (9.4, -6.1, 2.6), (7.0, -1.6, 0.5), True),
    (cue("hook", "turned away") - 0.4, (8.6, -5.4, 2.4), (6.6, -2.1, 0.2), False),
    (cue("hook", "So could it"), (8.2, -5.0, 2.3), (6.3, -2.4, 0.05), False),
    (T1, (7.7, -4.6, 2.05), (6.25, -2.45, 0.0), False),
]
for t, pos, target, cut in KEYS:
    fr = f(t)
    if cut:                                    # hold the previous framing until the frame before the cut
        cam.keyframe_insert("location", frame=fr - 1)
        tgt.keyframe_insert("location", frame=fr - 1)
    cam.location, tgt.location = pos, target
    cam.keyframe_insert("location", frame=fr)
    tgt.keyframe_insert("location", frame=fr)
for ob in (cam, tgt):
    for fc in P.fcurves(ob):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
cut_frames = [f(t) for t, _, _, cut in KEYS if cut]
for ob in (cam, tgt):                          # the frame before each cut holds, then jumps
    for fc in P.fcurves(ob):
        for kp in fc.keyframe_points:
            if int(round(kp.co[0])) + 1 in cut_frames:
                kp.interpolation = "CONSTANT"

out_dir = os.path.join(HERE, "..", "film", "public", "shots", "open")
os.makedirs(out_dir, exist_ok=True)
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93

# screen positions of anchors for the 2D labels (every frame)
anchors = {"ticket": ticket, "s6": "Peg6", "s5": "Peg5", "s2": "Peg2", "stack": coins[0]}
pos = {k: [] for k in anchors}
for fr in range(sc.frame_start, sc.frame_end + 1):
    sc.frame_set(fr)
    for k, ob in anchors.items():
        ob = bpy.data.objects[ob] if isinstance(ob, str) else ob
        w = ob.matrix_world.translation + (Vector((0, 0, 0.75)) if k.startswith("s") else Vector((0, 0, 0.05)))
        v = world_to_camera_view(sc, cam, w)
        pos[k].append([round(v.x * 1920, 1), round((1 - v.y) * 1080, 1), round(v.z, 2)])
os.makedirs(os.path.join(HERE, "..", "film", "src", "shots"), exist_ok=True)
json.dump({"t0": T0, "fps": FPS, "pos": pos}, open(os.path.join(HERE, "..", "film", "src", "shots", "open.json"), "w"))

if preview:
    pdir = os.path.join(HERE, "..", "style", "preview_open")
    os.makedirs(pdir, exist_ok=True)
    for s in [float(x) for x in preview.split(",")]:
        sc.frame_set(f(s))
        sc.render.filepath = os.path.join(pdir, f"t{s:05.1f}.jpg")
        bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(out_dir, "f")
    bpy.ops.render.render(animation=True)
print("done", sc.frame_end, "frames")
