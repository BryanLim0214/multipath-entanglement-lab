"""Props and animation helpers for the film's Blender shots: printed cards and tickets, stamp decals, an hourglass
with animated sand, pair beads, a brass padlock, coin tosses and a die roll. Builds on kit.py."""
import math
import os

import bpy

import kit
from kit import GEN, _mat


# ----------------------------------------------------------------------------------- printed things
def printed_material(name, image_file, rough=0.55):
    m, nt, p = _mat(name)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(GEN, image_file))
    nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    p.inputs["Specular IOR Level"].default_value = 0.3
    return m


def card(loc, size, image_file, rot_z=0.0, thick=0.012, name="Card", rough=0.55):
    """A printed paper or card slab lying flat: the image on top."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = name
    ob.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    sol = ob.modifiers.new("Thick", "SOLIDIFY")
    sol.thickness = thick
    sol.offset = -1
    ob.data.materials.append(printed_material(name + "Print", image_file, rough))
    ob.location = (loc[0], loc[1], loc[2] + thick)
    ob.rotation_euler = (0, 0, rot_z)
    return ob


def decal(parent, image_file, size, offset=(0, 0, 0.004), name="Decal"):
    """A transparent printed layer (a stamp) just above a card, parented to it. Returns (object, fade node);
    animate fade.inputs[1].default_value from 0 to 1 to print it."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = name
    ob.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    m, nt, p = _mat(name + "Ink")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(GEN, image_file))
    nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.75
    fade = nt.nodes.new("ShaderNodeMath")
    fade.operation = "MULTIPLY"
    fade.inputs[1].default_value = 0.0
    nt.links.new(tex.outputs["Alpha"], fade.inputs[0])
    nt.links.new(fade.outputs["Value"], p.inputs["Alpha"])
    ob.data.materials.append(m)
    ob.parent = parent
    ob.location = offset
    return ob, fade


def key_fade(fade, frame, value):
    fade.inputs[1].default_value = value
    fade.inputs[1].keyframe_insert("default_value", frame=frame)


# ------------------------------------------------------------------------------------------ hourglass
def _glass_clear():
    m, nt, p = _mat("ClearGlass")
    p.inputs["Base Color"].default_value = (0.95, 0.97, 1.0, 1)
    p.inputs["Transmission Weight"].default_value = 1.0
    p.inputs["Roughness"].default_value = 0.02
    p.inputs["IOR"].default_value = 1.45
    return m


def _sand():
    m, nt, p = _mat("Sand")
    p.inputs["Base Color"].default_value = (0.80, 0.60, 0.36, 1)
    p.inputs["Roughness"].default_value = 0.9
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 400
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.4
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m


def hourglass(loc, scale=1.0, brass=None):
    """Two glass bulbs, walnut caps, three brass posts, and sand. Returns (root, top, bottom, stream);
    the sand drains by scaling `top` down and `bottom` up."""
    root = bpy.data.objects.new("Hourglass", None)
    bpy.context.collection.objects.link(root)
    glass, sand = _glass_clear(), _sand()
    wood = kit.walnut_material(scale=1.0)
    brass = brass or kit.brass_material()
    H = 1.3
    prof = [(0.02, 0.07), (0.30, 0.12), (0.41, 0.30), (0.37, 0.50), (0.12, 0.62), (0.045, 0.65), (0.12, 0.68),
            (0.37, 0.80), (0.41, 1.00), (0.30, 1.18), (0.02, 1.23)]
    me = bpy.data.meshes.new("GlassProfile")
    me.from_pydata([(x, 0, z) for x, z in prof], [(i, i + 1) for i in range(len(prof) - 1)], [])
    g = bpy.data.objects.new("HourGlassBody", me)
    bpy.context.collection.objects.link(g)
    scr = g.modifiers.new("Lathe", "SCREW")
    scr.steps = 96
    scr.render_steps = 96
    sol = g.modifiers.new("Wall", "SOLIDIFY")
    sol.thickness = 0.012
    sub = g.modifiers.new("Smooth", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    g.data.materials.append(glass)
    g.parent = root
    for z in (0.0, H - 0.04):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.56, depth=0.08, location=(0, 0, z + 0.02))
        cap = bpy.context.object
        b = cap.modifiers.new("Bevel", "BEVEL")
        b.width = 0.02
        b.segments = 4
        bpy.ops.object.shade_smooth()
        cap.data.materials.append(wood)
        cap.parent = root
    for k in range(3):
        a = 2 * math.pi * k / 3
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.03, depth=H, location=(0.5 * math.cos(a), 0.5 * math.sin(a), H / 2))
        post = bpy.context.object
        bpy.ops.object.shade_smooth()
        post.data.materials.append(brass)
        post.parent = root
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=0.33, radius2=0.03, depth=0.38, location=(0, 0, 0))
    top = bpy.context.object
    top.rotation_euler = (math.pi, 0, 0)
    top.location = (0, 0, 0.84)
    top.data.materials.append(sand)
    top.parent = root
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=0.36, radius2=0.0, depth=0.32, location=(0, 0, 0))
    bot = bpy.context.object
    bot.location = (0, 0, 0.11 + 0.16)
    bot.data.materials.append(sand)
    bot.parent = root
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.007, depth=0.46, location=(0, 0, 0.4))
    stream = bpy.context.object
    stream.data.materials.append(sand)
    stream.parent = root
    root.location = loc
    root.scale = (scale, scale, scale)
    return root, top, bot, stream


def drain(top, bot, stream, f0, f1, start_level=1.0):
    """Sand runs from the top bulb to the bottom between frames f0 and f1."""
    for f, k in ((f0, start_level), (f1, 0.0)):
        top.scale = (max(k, 0.02),) * 2 + (max(k, 0.02),)
        top.keyframe_insert("scale", frame=f)
        b = max(1.0 - k, 0.05)
        bot.scale = (b, b, b)
        bot.keyframe_insert("scale", frame=f)
    stream.scale = (1, 1, 1)
    stream.keyframe_insert("scale", frame=f1 - 2)
    stream.scale = (0, 0, 0)
    stream.keyframe_insert("scale", frame=f1)


# ------------------------------------------------------------------------------------------ beads, pairs
def pair_beads(a_xy, b_xy, z, mat, name="Pair", r=0.15):
    """A short pair: one glowing glass bead on top of each station post."""
    obs = []
    for k, xy in enumerate((a_xy, b_xy)):
        obs.append(kit.bead((xy[0], xy[1], z), mat, r=r, name=f"{name}{k}"))
    return obs


def pop_in(ob, f, d=8, base=None):
    """Grow from nothing to the object's own size (a small overshoot), keeping its proportions."""
    sx, sy, sz = base or tuple(ob.scale)
    ob.scale = (0, 0, 0)
    ob.keyframe_insert("scale", frame=f)
    ob.scale = (sx * 1.12, sy * 1.12, sz * 1.12)
    ob.keyframe_insert("scale", frame=f + int(d * 0.7))
    ob.scale = (sx, sy, sz)
    ob.keyframe_insert("scale", frame=f + d)


def pop_out(ob, f, d=8, base=None):
    ob.scale = base or tuple(ob.scale)
    ob.keyframe_insert("scale", frame=f)
    ob.scale = (0, 0, 0)
    ob.keyframe_insert("scale", frame=f + d)


# ------------------------------------------------------------------------------------------ coins
def fcurves(ob):
    """F-curves of an object's action (Blender 4.4+ keeps them in layered slots)."""
    act = ob.animation_data.action if ob.animation_data else None
    if act is None:
        return []
    if hasattr(act, "fcurves") and len(act.fcurves):
        return list(act.fcurves)
    out = []
    for layer in getattr(act, "layers", []):
        for strip in layer.strips:
            for bag in getattr(strip, "channelbags", []):
                out.extend(bag.fcurves)
    return out


def set_interp(ob, interp="LINEAR", path=None):
    for fc in fcurves(ob):
        if path is None or fc.data_path == path:
            for kp in fc.keyframe_points:
                kp.interpolation = interp


def toss(coin_ob, f_launch, f_land, start, end, heads=True, spins=3, peak=2.0, yaw=0.0):
    """A coin toss: lift from `start`, arc to `end` spinning about x, land heads (or tails) up, then settle."""
    n = max(4, f_land - f_launch)
    for i in range(0, n + 1):
        s = i / n
        x = start[0] + (end[0] - start[0]) * s
        y = start[1] + (end[1] - start[1]) * s
        z = start[2] + (end[2] - start[2]) * s + 4 * peak * s * (1 - s)
        coin_ob.location = (x, y, z)
        turns = spins + (0.0 if heads else 0.5)
        coin_ob.rotation_euler = (2 * math.pi * turns * s, 0.0, yaw + 0.6 * s)
        coin_ob.keyframe_insert("location", frame=f_launch + i)
        coin_ob.keyframe_insert("rotation_euler", frame=f_launch + i)
    # a small bounce and settle after landing
    ex, ey, ez = end
    for df, dz, rx in ((3, 0.12, 0.10), (6, 0.0, -0.05), (8, 0.03, 0.02), (10, 0.0, 0.0)):
        coin_ob.location = (ex, ey, ez + dz)
        coin_ob.rotation_euler = (2 * math.pi * (spins + (0.0 if heads else 0.5)) + rx, 0.0, yaw + 0.6)
        coin_ob.keyframe_insert("location", frame=f_land + df)
        coin_ob.keyframe_insert("rotation_euler", frame=f_land + df)
    set_interp(coin_ob, "LINEAR")


# ------------------------------------------------------------------------------------------ padlock
def padlock(loc, scale=1.0, rot_z=0.0, name="Padlock"):
    """A brass padlock: a rounded body and a steel shackle. Returns (root, shackle); raise the shackle to open."""
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    brass = kit.brass_material(name + "Brass", base=(0.78, 0.55, 0.22, 1), rough=0.3)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.45))
    body = bpy.context.object
    body.scale = (0.9, 0.36, 0.78)
    bpy.ops.object.transform_apply(scale=True)
    b = body.modifiers.new("Bevel", "BEVEL")
    b.width = 0.12
    b.segments = 8
    bpy.ops.object.shade_smooth()
    body.data.materials.append(brass)
    body.parent = root
    m, nt, p = _mat(name + "Hole")
    p.inputs["Base Color"].default_value = (0.02, 0.02, 0.02, 1)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.07, depth=0.04, location=(0, -0.18, 0.4), rotation=(math.pi / 2, 0, 0))
    hole = bpy.context.object
    hole.data.materials.append(m)
    hole.parent = root
    curve = bpy.data.curves.new(name + "Shackle", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = 0.065
    curve.bevel_resolution = 6
    sp = curve.splines.new("POLY")
    pts = [(-0.28, 0, 0.0), (-0.28, 0, 0.42)]
    for i in range(1, 24):
        a = math.pi - math.pi * i / 24
        pts.append((0.28 * math.cos(a), 0, 0.42 + 0.28 * math.sin(a)))
    pts += [(0.28, 0, 0.42), (0.28, 0, 0.0)]
    sp.points.add(len(pts) - 1)
    for pt, co in zip(sp.points, pts):
        pt.co = (*co, 1)
    shackle = bpy.data.objects.new(name + "Shackle", curve)
    bpy.context.collection.objects.link(shackle)
    steel = kit._mat(name + "Steel")
    steel[2].inputs["Base Color"].default_value = (0.62, 0.63, 0.66, 1)
    steel[2].inputs["Metallic"].default_value = 1.0
    steel[2].inputs["Roughness"].default_value = 0.25
    shackle.data.materials.append(steel[0])
    shackle.parent = root
    shackle.location = (0, 0, 0.72)
    root.location = loc
    root.scale = (scale,) * 3
    root.rotation_euler = (0, 0, rot_z)
    return root, shackle


# ------------------------------------------------------------------------------------------ chain
def steel(name, rough=0.34):
    m, nt, p = _mat(name)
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
