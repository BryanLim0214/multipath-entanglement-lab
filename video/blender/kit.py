"""Reusable Blender pieces for the film: render setup, studio light, walnut board, brass station pegs,
cords (links), coins (tries), a die (the seed) and glass beads (short pairs).

Run inside Blender: blender -b -P <shot script>. Every object is built from code, so shots stay consistent.
"""
import math
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "assets")
PH = os.path.join(ASSETS, "polyhaven")
GEN = os.path.join(ASSETS, "gen")

# the film's colours (same meaning as the 2D layer)
ORANGE = (0.89, 0.32, 0.02, 1)   # the request / its pairs
TEAL = (0.12, 0.54, 0.52, 1)     # served
VERMILION = (0.76, 0.25, 0.05, 1)  # turned away
CREAM = (0.83, 0.78, 0.68, 1)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def render_setup(samples=160, res=(1920, 1080), fps=30):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            for dev in prefs.devices:
                dev.use = dev.type != "CPU"
            break
        except TypeError:
            continue
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.fps = fps
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    return sc


def world(hdri="brown_photostudio_02_2k.hdr", strength=0.45, rotation=0.0, backdrop=(0.012, 0.010, 0.009)):
    """HDRI for lighting and reflections; the camera sees a near-black warm backdrop instead."""
    w = bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(PH, hdri))
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value[2] = rotation
    coord = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
    bg_light = nt.nodes.new("ShaderNodeBackground")
    bg_light.inputs["Strength"].default_value = strength
    nt.links.new(env.outputs["Color"], bg_light.inputs["Color"])
    bg_cam = nt.nodes.new("ShaderNodeBackground")
    bg_cam.inputs["Color"].default_value = (*backdrop, 1)
    path = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(path.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(bg_light.outputs["Background"], mix.inputs[1])
    nt.links.new(bg_cam.outputs["Background"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return w


def area_light(name, loc, target, energy, size, color=(1, 0.93, 0.85)):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.size = size
    data.color = color
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(loc, target, lens=50, fstop=2.2, focus=None):
    data = bpy.data.cameras.new("Cam")
    data.lens = lens
    data.dof.use_dof = True
    data.dof.aperture_fstop = fstop
    ob = bpy.data.objects.new("Cam", data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    data.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length
    bpy.context.scene.camera = ob
    return ob


# ---------------------------------------------------------------------------------------- materials
def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def walnut_material(scale=3.0):
    m, nt, p = _mat("Walnut")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale, scale, scale)
    nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])

    def tex(fname, colour=True):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(PH, fname))
        if not colour:
            t.image.colorspace_settings.name = "Non-Color"
        nt.links.new(mapping.outputs["Vector"], t.inputs["Vector"])
        return t
    diff = tex("walnut_diff_2k.jpg")
    darken = nt.nodes.new("ShaderNodeHueSaturation")
    darken.inputs["Value"].default_value = 0.30
    darken.inputs["Saturation"].default_value = 1.45
    nt.links.new(diff.outputs["Color"], darken.inputs["Color"])
    nt.links.new(darken.outputs["Color"], p.inputs["Base Color"])
    rough = tex("walnut_rough_2k.jpg", False)
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["To Min"].default_value = 0.5
    rmap.inputs["To Max"].default_value = 0.85
    nt.links.new(rough.outputs["Color"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], p.inputs["Roughness"])
    nor = tex("walnut_nor_2k.jpg", False)
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(nor.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], p.inputs["Normal"])
    return m


def brass_material(name="Brass", base=(0.80, 0.56, 0.24, 1), rough=0.24):
    m, nt, p = _mat(name)
    p.inputs["Base Color"].default_value = base
    p.inputs["Metallic"].default_value = 1.0
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 40
    noise.inputs["Detail"].default_value = 10
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["To Min"].default_value = rough - 0.08
    rmap.inputs["To Max"].default_value = rough + 0.12
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], p.inputs["Roughness"])
    return m


def coin_material(name="Coin"):
    """Brass coin: heads emblem on +Z, tails mark on -Z (embossed by bump), reeded rim, wear."""
    m, nt, p = _mat(name)
    p.inputs["Metallic"].default_value = 1.0
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(coord.outputs["Object"], sep.inputs["Vector"])
    # face projection: object x, y in [-1, 1] -> [0, 1]
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (0.5, 0.5, 0)
    mapping.inputs["Scale"].default_value = (0.5, 0.5, 1)
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    heads = nt.nodes.new("ShaderNodeTexImage")
    heads.image = bpy.data.images.load(os.path.join(GEN, "coin_heads_height.png"))
    heads.image.colorspace_settings.name = "Non-Color"
    heads.extension = "CLIP"
    tails = nt.nodes.new("ShaderNodeTexImage")
    tails.image = bpy.data.images.load(os.path.join(GEN, "coin_tails_height.png"))
    tails.image.colorspace_settings.name = "Non-Color"
    tails.extension = "CLIP"
    flip = nt.nodes.new("ShaderNodeMapping")       # mirror x on the back face so the mark reads correctly
    flip.inputs["Location"].default_value = (0.5, 0.5, 0)
    flip.inputs["Scale"].default_value = (-0.5, 0.5, 1)
    nt.links.new(coord.outputs["Object"], flip.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], heads.inputs["Vector"])
    nt.links.new(flip.outputs["Vector"], tails.inputs["Vector"])
    side = nt.nodes.new("ShaderNodeMath")        # 1 on the heads face (z > 0)
    side.operation = "GREATER_THAN"
    side.inputs[1].default_value = 0.0
    nt.links.new(sep.outputs["Z"], side.inputs[0])
    face = nt.nodes.new("ShaderNodeMix")
    face.data_type = "FLOAT"
    nt.links.new(side.outputs["Value"], face.inputs["Factor"])
    nt.links.new(tails.outputs["Color"], face.inputs["A"])
    nt.links.new(heads.outputs["Color"], face.inputs["B"])
    # reeded rim: ridges around the edge
    ang = nt.nodes.new("ShaderNodeMath")
    ang.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], ang.inputs[0])
    nt.links.new(sep.outputs["X"], ang.inputs[1])
    ridges = nt.nodes.new("ShaderNodeMath")
    ridges.operation = "MULTIPLY"
    ridges.inputs[1].default_value = 90.0
    nt.links.new(ang.outputs["Value"], ridges.inputs[0])
    sine = nt.nodes.new("ShaderNodeMath")
    sine.operation = "SINE"
    nt.links.new(ridges.outputs["Value"], sine.inputs[0])
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    nsep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Normal"], nsep.inputs["Vector"])
    # in object space the rim normal has a small z; approximate with |position z| < half thickness margin
    vt = nt.nodes.new("ShaderNodeVectorTransform")
    vt.vector_type = "NORMAL"
    vt.convert_from = "WORLD"
    vt.convert_to = "OBJECT"
    nt.links.new(geo.outputs["Normal"], vt.inputs["Vector"])
    vsep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(vt.outputs["Vector"], vsep.inputs["Vector"])
    absz = nt.nodes.new("ShaderNodeMath")
    absz.operation = "ABSOLUTE"
    nt.links.new(vsep.outputs["Z"], absz.inputs[0])
    rim = nt.nodes.new("ShaderNodeMath")
    rim.operation = "LESS_THAN"
    rim.inputs[1].default_value = 0.5
    nt.links.new(absz.outputs["Value"], rim.inputs[0])
    rimbump = nt.nodes.new("ShaderNodeMath")
    rimbump.operation = "MULTIPLY"
    nt.links.new(sine.outputs["Value"], rimbump.inputs[0])
    nt.links.new(rim.outputs["Value"], rimbump.inputs[1])
    height = nt.nodes.new("ShaderNodeMath")
    height.operation = "ADD"
    nt.links.new(face.outputs["Result"], height.inputs[0])
    nt.links.new(rimbump.outputs["Value"], height.inputs[1])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.85
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(height.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    # colour: bright raised metal, darker patina in the recesses
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.36, 0.22, 0.08, 1)
    ramp.color_ramp.elements[1].color = (0.92, 0.70, 0.36, 1)
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "ADD"
    inv.inputs[1].default_value = 0.55
    nt.links.new(face.outputs["Result"], inv.inputs[0])
    nt.links.new(inv.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 60
    noise.inputs["Detail"].default_value = 12
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["To Min"].default_value = 0.16
    rmap.inputs["To Max"].default_value = 0.34
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], p.inputs["Roughness"])
    return m


def cord_material(name="Cord", colour=CREAM):
    m, nt, p = _mat(name)
    p.inputs["Base Color"].default_value = colour
    p.inputs["Roughness"].default_value = 0.72
    p.inputs["Sheen Weight"].default_value = 0.12
    p.inputs["Specular IOR Level"].default_value = 0.25
    wave = nt.nodes.new("ShaderNodeTexWave")          # fibres running along the strand
    wave.wave_type = "BANDS"
    wave.inputs["Scale"].default_value = 220
    wave.inputs["Distortion"].default_value = 6
    wave.inputs["Detail"].default_value = 4
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.5
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m


def glass_material(name="Glass", colour=ORANGE, emission=0.0):
    m, nt, p = _mat(name)
    p.inputs["Base Color"].default_value = colour
    p.inputs["Transmission Weight"].default_value = 1.0
    p.inputs["Roughness"].default_value = 0.04
    p.inputs["IOR"].default_value = 1.5
    if emission:
        p.inputs["Emission Color"].default_value = colour
        p.inputs["Emission Strength"].default_value = emission
    return m


def ivory_material():
    m, nt, p = _mat("Ivory")
    p.inputs["Base Color"].default_value = (0.92, 0.89, 0.82, 1)
    p.inputs["Roughness"].default_value = 0.3
    p.inputs["Subsurface Weight"].default_value = 0.15
    p.inputs["Coat Weight"].default_value = 0.4
    return m


def pip_material():
    m, nt, p = _mat("Pip")
    p.inputs["Base Color"].default_value = (0.012, 0.011, 0.01, 1)
    p.inputs["Roughness"].default_value = 0.7
    p.inputs["Specular IOR Level"].default_value = 0.2
    return m


# -------------------------------------------------------------------------------------------- objects
def board(size=(60, 40), mat=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = "Board"
    ob.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    ob.data.materials.append(mat or walnut_material(scale=size[0] / 3.5))
    return ob


def _cyl(loc, r, h, z0, mat, name, verts=96, bevel=0.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(loc[0], loc[1], z0 + h / 2))
    ob = bpy.context.object
    ob.name = name
    b = ob.modifiers.new("Bevel", "BEVEL")
    b.width = bevel
    b.segments = 5
    b.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mat)
    return ob


def knurl_material(base):
    """Brass with fine vertical knurling (for the binding-post cap)."""
    m = base.copy()
    m.name = base.name + "Knurl"
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(coord.outputs["Object"], sep.inputs["Vector"])
    ang = nt.nodes.new("ShaderNodeMath")
    ang.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], ang.inputs[0])
    nt.links.new(sep.outputs["X"], ang.inputs[1])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 48.0
    nt.links.new(ang.outputs["Value"], mul.inputs[0])
    sine = nt.nodes.new("ShaderNodeMath")
    sine.operation = "SINE"
    nt.links.new(mul.outputs["Value"], sine.inputs[0])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.6
    nt.links.new(sine.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m


def peg(loc, mat, r=0.30, h=0.62, name="Peg"):
    """A station: a brass binding post (flange, body, knurled cap, a dark insulating collar)."""
    if not hasattr(peg, "_knurl"):
        peg._knurl = knurl_material(mat)
        m, nt, p = _mat("Bakelite")
        p.inputs["Base Color"].default_value = (0.012, 0.010, 0.009, 1)
        p.inputs["Roughness"].default_value = 0.45
        p.inputs["Specular IOR Level"].default_value = 0.3
        peg._dark = m
    _cyl(loc, r * 1.55, 0.07, 0.0, mat, name + "Flange", bevel=0.02)
    _cyl(loc, r * 1.2, 0.12, 0.07, peg._dark, name + "Collar", bevel=0.03)
    body = _cyl(loc, r * 0.72, h * 0.55, 0.19, mat, name, bevel=0.02)
    _cyl(loc, r, h * 0.32, 0.19 + h * 0.55, peg._knurl, name + "Cap", bevel=0.05)
    return body


def cord(a, b, mat, z=0.05, radius=0.026, twist=9.0, name="Cord"):
    """A twisted two-strand cord lying on the board from a to b."""
    a3, b3 = Vector((a[0], a[1], z)), Vector((b[0], b[1], z))
    d = b3 - a3
    length = d.length
    side = Vector((-d.y, d.x, 0)).normalized()
    up = Vector((0, 0, 1))
    obs = []
    for phase in (0.0, math.pi):
        curve = bpy.data.curves.new(name, "CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = radius
        curve.bevel_resolution = 4
        sp = curve.splines.new("POLY")
        n = max(24, int(length * 24))
        sp.points.add(n)
        for i in range(n + 1):
            s = i / n
            ang = phase + s * length * twist
            pnt = a3 + d * s + side * (math.cos(ang) * radius * 0.95) + up * (math.sin(ang) * radius * 0.95 + radius)
            sp.points[i].co = (pnt.x, pnt.y, pnt.z, 1)
        ob = bpy.data.objects.new(name, curve)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(mat)
        obs.append(ob)
    return obs[0]


def _old_cord(a, b, mat, z=0.07, radius=0.045, sag=0.0, name="Cord"):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 6
    sp = curve.splines.new("BEZIER")
    sp.bezier_points.add(2)
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + sag)
    for bp, co in zip(sp.bezier_points, ((a[0], a[1], z), mid, (b[0], b[1], z))):
        bp.co = co
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def coin(loc, rot=(0, 0, 0), mat=None, r=0.55, t=0.09, name="Coin"):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=0.1, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = name
    bev = ob.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.025
    bev.segments = 4
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mat or coin_material())
    ob.scale = (r, r, t / 0.1)
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def die(loc, rot=(0, 0, 0), s=0.7, name="Die"):
    """A rounded die with recessed dark pips (opposite faces add up to 7)."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    body = bpy.context.object
    body.name = name
    bev = body.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.12
    bev.segments = 18
    bev.harden_normals = True
    bpy.ops.object.modifier_apply(modifier="Bevel")
    body.data.materials.append(ivory_material())
    pipm = pip_material()
    o = 0.25
    layouts = {1: [(0, 0)], 2: [(-o, -o), (o, o)], 3: [(-o, -o), (0, 0), (o, o)], 4: [(-o, -o), (o, o), (-o, o), (o, -o)],
               5: [(-o, -o), (o, o), (-o, o), (o, -o), (0, 0)], 6: [(-o, -o), (-o, 0), (-o, o), (o, -o), (o, 0), (o, o)]}
    faces = {1: ((0, 0, 1), "xy"), 6: ((0, 0, -1), "xy"), 2: ((1, 0, 0), "yz"), 5: ((-1, 0, 0), "yz"), 3: ((0, 1, 0), "xz"), 4: ((0, -1, 0), "xz")}
    cutters = []
    for value, (n, plane) in faces.items():
        for u, v in layouts[value]:
            if plane == "xy":
                p = (u, v, n[2] * 0.5)
            elif plane == "yz":
                p = (n[0] * 0.5, u, v)
            else:
                p = (u, n[1] * 0.5, v)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.085, segments=24, ring_count=12, location=p)
            c = bpy.context.object
            cutters.append(c)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.068, segments=24, ring_count=12,
                                                 location=tuple(pp - nn * 0.08 for pp, nn in zip(p, n)))
            dot = bpy.context.object
            dot.data.materials.append(pipm)
            dot.parent = body
    for c in cutters:
        b = body.modifiers.new("Pip", "BOOLEAN")
        b.operation = "DIFFERENCE"
        b.object = c
        b.solver = "EXACT"
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier=b.name)
        bpy.data.objects.remove(c)
    bpy.context.view_layer.objects.active = body
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    except Exception:
        bpy.ops.object.shade_smooth()
    body.scale = (s, s, s)
    body.location = loc
    body.rotation_euler = rot
    return body


def bead(loc, mat, r=0.16, name="Bead"):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24, location=loc)
    ob = bpy.context.object
    ob.name = name
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mat)
    return ob


GRID = {k: ((k - 1) % 3 * 4.0 - 4.0, -((k - 1) // 3) * 4.0 + 4.0) for k in range(1, 10)}   # station number -> (x, y)
LINKS = [(1, 2), (2, 3), (4, 5), (5, 6), (7, 8), (8, 9), (1, 4), (4, 7), (2, 5), (5, 8), (3, 6), (6, 9)]


def network(peg_mat, cord_mat, highlight=None, hl_mat=None):
    """The 3 x 3 station grid as brass pegs joined by cords. highlight: set of links drawn with hl_mat."""
    pegs = {k: peg(xy, peg_mat, name=f"Peg{k}") for k, xy in GRID.items()}
    cords = {}
    for a, b in LINKS:
        m = hl_mat if highlight and ((a, b) in highlight or (b, a) in highlight) else cord_mat
        cords[(a, b)] = cord(GRID[a], GRID[b], m, name=f"Cord{a}{b}")
    return pegs, cords
