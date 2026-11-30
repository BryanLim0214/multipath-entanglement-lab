"""Style frame 3 (3D part): a taut steel chain of three links between two brass station posts on the walnut
board. Links are stadium-shaped wire loops that really interlock; the end links loop around the posts. The
middle link is made of visibly thinner wire: the weakest link. Writes the render and the screen position of
each link (for the 2D labels drawn over it)."""
import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

kit.reset()
sc = kit.render_setup(samples=int(os.environ.get("SAMPLES", "192")))
kit.world(strength=0.16, rotation=2.4)
kit.board()
brass = kit.brass_material()


def steel(name, rough=0.34):
    m, nt, p = kit._mat(name)
    p.inputs["Base Color"].default_value = (0.56, 0.57, 0.6, 1)
    p.inputs["Metallic"].default_value = 1.0
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18
    noise.inputs["Detail"].default_value = 14
    r = nt.nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value = rough - 0.1
    r.inputs["To Max"].default_value = rough + 0.16
    nt.links.new(noise.outputs["Fac"], r.inputs["Value"])
    nt.links.new(r.outputs["Result"], p.inputs["Roughness"])
    scratch = nt.nodes.new("ShaderNodeTexNoise")
    scratch.inputs["Scale"].default_value = 260
    scratch.inputs["Detail"].default_value = 2
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    nt.links.new(scratch.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m


A_RAD, S_HALF = 0.36, 0.42          # end-loop radius (wire centre line) and half length of the straight part


def chain_link(center, wire, standing, mat, name):
    """A stadium-shaped loop of round wire, long along x. standing=True puts it in the x-z plane."""
    pts = []
    n = 40
    for i in range(n + 1):                                  # right end
        t = -math.pi / 2 + math.pi * i / n
        pts.append((S_HALF + A_RAD * math.cos(t), A_RAD * math.sin(t)))
    for i in range(n + 1):                                  # left end
        t = math.pi / 2 + math.pi * i / n
        pts.append((-S_HALF + A_RAD * math.cos(t), A_RAD * math.sin(t)))
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = wire
    curve.bevel_resolution = 8
    sp = curve.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts):
        p.co = (x, y, 0, 1) if not standing else (x, 0, y, 1)
    sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(ob)
    ob.location = center
    ob.data.materials.append(mat)
    return ob


heavy, thin = 0.075, 0.034
H = 0.43                                                     # chain height: links loop around the post bodies
d_ab = 2 * (S_HALF + A_RAD) - heavy - thin                   # centre spacing so each wire sits inside the next end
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

cam = kit.camera((-1.0, -5.6, 2.9), (0.1, 0.25, 0.4), lens=38, fstop=3.5, focus=(0, 0, H))

out = os.path.join(kit.HERE, "..", "style")
sc.render.filepath = os.path.join(out, "frame3_chain_3d.png")
bpy.ops.render.render(write_still=True)
pos = {}
for ob in links:
    v = world_to_camera_view(sc, cam, ob.location + Vector((0, 0, 0.45)))
    pos[ob.name] = [round(v.x * sc.render.resolution_x), round((1 - v.y) * sc.render.resolution_y)]
json.dump(pos, open(os.path.join(out, "frame3_links.json"), "w"))
print("rendered", pos)
