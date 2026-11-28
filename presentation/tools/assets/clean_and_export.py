"""Clean, normalise and export the third-party models for presentation/assets/models.

Usage:
  blender -b --factory-startup --python clean_and_export.py -- <src_dir> <out_dir> [name ...]

<src_dir> is the src/ folder written by fetch_sources.py. Names: water_tower, buildings,
person_a, person_b, satellite (default: all). Writes raw <name>.glb files to <out_dir>;
tools/assets/optimize.mjs then compresses them.

What happens to each source:
- Kenney palette-textured models (water tower, buildings) are baked to vertex colours by
  sampling the palette at every face corner, so they need one plain material and no texture.
  The buildings also get a desert palette (roof and wall colours swapped per variant).
- Kenney Mini Characters keep their palette texture and rig. Only the "idle" clip is kept,
  and a new looping "wave" clip (ours) is keyed on the same bones.
- The NASA TDRS model loses its fully transparent faces, and its flat material colours
  become vertex colours under one material.
Everything is scaled as described in tools/assets/README.md, with the origin at the base
centre (the satellite's origin is the centre of its bus).
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

TAU = math.tau
KENNEY_GLB = "Models/GLB format"
BUILDINGS = [  # (name, pack, file, roof sRGB or None, wall sRGB)
    ("b0", "city-kit-suburban", "building-type-g.glb", "#5b4a3f", "#e3d3b4"),
    ("b1", "city-kit-suburban", "building-type-h.glb", "#a4553a", "#efe4cf"),
    ("b2", "city-kit-suburban", "building-type-i.glb", "#4f5966", "#d6c3a0"),
    ("b3", "city-kit-suburban", "building-type-m.glb", "#6d5a45", "#c99f7b"),
    ("b4", "city-kit-suburban", "building-type-s.glb", "#3f4650", "#ebe6dc"),
    ("b5", "city-kit-commercial", "building-e.glb", None, "#b56f52"),
]
# palette cells in Blender UV space (v grows upward): Kenney's roof and wall swatches
ROOF_CELL = (0.0, 0.125, 0.5, 0.75)
WALL_CELL = (0.375, 0.5, 0.25, 0.5)
PEOPLE = {"person_a": "character-female-b.glb", "person_b": "character-male-a.glb"}
PERSON_HEIGHT = 0.35
WATER_TOWER_HEIGHT = 2.0
SATELLITE_SPAN = 1.0


# ---------------------------------------------------------------- helpers
def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h):
    h = h.lstrip("#")
    return [s2l(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]


def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    # the importer adds an icosphere as the bone display shape; it is not part of the model
    shapes = {pb.custom_shape for o in new if o.type == "ARMATURE" for pb in o.pose.bones if pb.custom_shape}
    for o in shapes:
        bpy.data.objects.remove(o)
    return [o for o in bpy.data.objects if o not in before]


def mat_vc(name, rough=0.7, metal=0.0):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    return m


class Palette:
    """Nearest-pixel lookup into a Blender image, returning linear RGB."""

    def __init__(self, img):
        self.w, self.h = img.size
        px = list(img.pixels)
        self.lin = [[s2l(px[i]), s2l(px[i + 1]), s2l(px[i + 2])] for i in range(0, len(px), 4)]

    def at(self, u, v):
        x = min(int((u % 1.0) * self.w), self.w - 1)
        y = min(int((v % 1.0) * self.h), self.h - 1)
        return self.lin[y * self.w + x]

    def cell_mean_lum(self, cell):
        u0, u1, v0, v1 = cell
        xs = range(int(u0 * self.w), int(u1 * self.w))
        ys = range(int(v0 * self.h), int(v1 * self.h))
        vals = [lum(self.lin[y * self.w + x]) for y in ys for x in xs]
        return sum(vals) / len(vals)


def in_cell(uv, cell):
    u, v = uv[0] % 1.0, uv[1] % 1.0
    return cell[0] <= u < cell[1] and cell[2] <= v < cell[3]


def bake_palette(ob, recolor=None):
    """Sample the object's palette texture at each face corner into a 'Col' attribute."""
    me = ob.data
    img = next(n.image for m in me.materials if m and m.node_tree for n in m.node_tree.nodes
               if n.type == "TEX_IMAGE" and n.image)
    pal = Palette(img)
    swaps = []
    for cell, target in (recolor or {}).items():
        swaps.append((cell, hex_lin(target), pal.cell_mean_lum(cell)))
    uvl = me.uv_layers.active.data
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    for li in range(len(me.loops)):
        uv = uvl[li].uv
        c = pal.at(uv[0], uv[1])
        for cell, target, ref in swaps:
            if in_cell(uv, cell):
                k = lum(c) / ref if ref > 0 else 1.0
                c = [min(1.0, t * k) for t in target]
        col.data[li].color = (*c, 1.0)
    use_colors_only(ob)


def use_colors_only(ob, material=None):
    me = ob.data
    me.color_attributes.active_color = me.color_attributes["Col"]
    me.color_attributes.render_color_index = me.color_attributes.active_color_index
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    me.materials.clear()
    me.materials.append(material or mat_vc("palette"))


def world_bounds(objs):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == "MESH" for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def bake_mesh(ob, scale, origin):
    """Apply the object's transform, then scale about origin so origin lands at 0."""
    me = ob.data
    me.transform(ob.matrix_world)
    ob.matrix_world.identity()
    for v in me.vertices:
        v.co = (v.co - origin) * scale
    me.update()


def single_mesh(objs, name):
    meshes = [o for o in objs if o.type == "MESH"]
    for o in objs:
        if o.type != "MESH":
            for c in o.children:
                mw = c.matrix_world.copy()
                c.parent = None
                c.matrix_world = mw
    for o in [o for o in objs if o.type != "MESH"]:
        bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = name
    return ob


def wrap(ob):
    """Hang the mesh under a mesh-less pivot node that keeps the asset's name.

    gltf-transform's quantization rewrites the transform of nodes that hold a mesh; with the
    mesh one level down, the named node keeps an identity transform the app can move freely.
    """
    name = ob.name
    ob.name = ob.data.name = f"{name}_mesh"
    pivot = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(pivot)
    ob.parent = pivot
    return pivot


def purge():
    for _ in range(3):
        bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)


def export(path, animations=False, texcoords=False):
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", export_yup=True, export_apply=False,
        export_vertex_color="ACTIVE", export_texcoords=texcoords, export_normals=True,
        export_animations=animations, export_animation_mode="ACTIONS", export_skins=True,
        export_cameras=False, export_lights=False, export_extras=False)


# ---------------------------------------------------------------- assets
def water_tower(src, out):
    reset()
    objs = import_glb(src / "kenney-city-kit-industrial" / KENNEY_GLB / "water-tower.glb")
    ob = single_mesh(objs, "water_tower")
    bake_palette(ob)
    lo, hi = world_bounds([ob])
    bake_mesh(ob, WATER_TOWER_HEIGHT / (hi.z - lo.z), Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
    wrap(ob)
    purge()
    export(out / "water_tower.glb")


def buildings(src, out):
    reset()
    shared = mat_vc("buildings", rough=0.75, metal=0.0)
    for name, pack, fname, roof, wall in BUILDINGS:
        objs = import_glb(src / f"kenney-{pack}" / KENNEY_GLB / fname)
        ob = single_mesh(objs, name)
        recolor = {WALL_CELL: wall}
        if roof:
            recolor[ROOF_CELL] = roof
        bake_palette(ob, recolor)
        ob.data.materials.clear()
        ob.data.materials.append(shared)
        lo, hi = world_bounds([ob])
        foot = max(hi.x - lo.x, hi.y - lo.y)
        bake_mesh(ob, 1.0 / foot, Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
        wrap(ob)
    purge()
    export(out / "buildings.glb")


def key_wave(arm):
    """A looping wave (ours): right arm raised and swinging, a little torso and head sway."""
    act = bpy.data.actions.new("wave")
    act.use_fake_user = True  # keep it when orphans are purged
    arm.animation_data_create()
    arm.animation_data.action = act
    pbs = arm.pose.bones
    for pb in pbs:
        pb.rotation_mode = "QUATERNION"
    frames, swings = 36, 3
    # every bone of this rig shares one rest orientation: local X = world X, local Z = world -Y
    for f in range(0, frames + 1, 2):
        t = f / frames
        s = math.sin(TAU * swings * t)
        lift = math.radians(58 + 16 * s)
        right = Quaternion((1, 0, 0), math.radians(15)) @ Quaternion((0, 0, 1), -lift)
        left = Quaternion((0, 0, 1), -math.radians(45 + 3 * math.sin(TAU * t)))
        torso = Quaternion((0, 0, 1), math.radians(3.0) * math.sin(TAU * t))
        head = Quaternion((0, 0, 1), -math.radians(5.0) * math.sin(TAU * t)) @ Quaternion((1, 0, 0), math.radians(2.0) * s)
        for bone, q in (("arm-right", right), ("arm-left", left), ("torso", torso), ("head", head)):
            pbs[bone].rotation_quaternion = q
            pbs[bone].keyframe_insert("rotation_quaternion", frame=f)
    for pb in pbs:
        pb.rotation_quaternion = (1, 0, 0, 0)
    arm.animation_data.action = bpy.data.actions.get("idle")


def person(src, out, name):
    reset()
    objs = import_glb(src / "kenney-mini-characters" / KENNEY_GLB / PEOPLE[name])
    arm = next(o for o in objs if o.type == "ARMATURE")
    meshes = [o for o in objs if o.type == "MESH"]
    for o in objs:
        if o not in meshes and o is not arm:
            bpy.data.objects.remove(o)
    for a in list(bpy.data.actions):
        if a.name != "idle":
            bpy.data.actions.remove(a)
        else:
            a.use_fake_user = True
    if arm.animation_data:
        arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    lo, hi = world_bounds(meshes)
    s = PERSON_HEIGHT / (hi.z - lo.z)
    arm.scale = (s, s, s)
    bpy.ops.object.select_all(action="DESELECT")
    for o in [arm] + meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    arm.name = name
    for m in bpy.data.materials:
        bsdf = m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
        if bsdf:
            bsdf.inputs["Roughness"].default_value = 0.7
            bsdf.inputs["Metallic"].default_value = 0.0
    key_wave(arm)
    purge()
    export(out / f"{name}.glb", animations=True, texcoords=True)


def satellite(src, out):
    reset()
    objs = import_glb(src / "nasa-tdrs-a" / "model.glb")
    ob = single_mesh(objs, "satellite")
    me = ob.data
    # drop the fully transparent faces, then bake each material's flat colour per corner
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    clear = {i for i, m in enumerate(me.materials) if m and m.node_tree and
             m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value < 0.01}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in clear], context="FACES")
    bm.to_mesh(me)
    bm.free()
    colors = []
    for m in me.materials:
        bsdf = m.node_tree.nodes["Principled BSDF"] if m and m.node_tree else None
        colors.append(tuple(bsdf.inputs["Base Color"].default_value)[:3] if bsdf else (0.5, 0.5, 0.5))
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    for p in me.polygons:
        c = colors[p.material_index]
        for li in p.loop_indices:
            col.data[li].color = (*c, 1.0)
    bus = [i for i, m in enumerate(me.materials) if m and m.name == "TDRSMainBodyGray"]
    me.transform(ob.matrix_world)
    ob.matrix_world.identity()
    pts = [me.vertices[v].co for p in me.polygons if p.material_index in bus for v in p.vertices]
    centre = Vector([(min(c[i] for c in pts) + max(c[i] for c in pts)) / 2 for i in range(3)])
    use_colors_only(ob, mat_vc("satellite", rough=0.7, metal=0.2))
    lo, hi = world_bounds([ob])
    bake_mesh(ob, SATELLITE_SPAN / max(hi - lo), centre)
    wrap(ob)
    purge()
    export(out / "satellite.glb")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    src, out = Path(argv[0]), Path(argv[1])
    jobs = {
        "water_tower": lambda: water_tower(src, out),
        "buildings": lambda: buildings(src, out),
        "person_a": lambda: person(src, out, "person_a"),
        "person_b": lambda: person(src, out, "person_b"),
        "satellite": lambda: satellite(src, out),
    }
    for name in argv[2:] or list(jobs):
        jobs[name]()
        print(f"EXPORTED {name}")


if __name__ == "__main__":
    main()
