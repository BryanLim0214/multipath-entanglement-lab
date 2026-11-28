"""Build the procedural ("ours, CC0") models for presentation/assets/models in Blender.

Usage:
  blender -b --factory-startup --python build_procedural.py -- <out_dir> [name ...]

Names: tower, pumpjack, wind_turbine, paper_plane, optical_table, desk_objects (default: all).
Writes raw <name>.glb files to <out_dir>; tools/assets/optimize.mjs then compresses them.

Conventions (Blender is Z-up; the glTF exporter converts to Y-up, so Blender -Y becomes
glTF +Z): origin at the base centre, one vertex-coloured material per asset (colours are
stored linear, per face corner) plus small emissive materials for lights, roughness 0.6 to
0.8 and metalness 0 to 0.3 for night lighting. Anything meant to move or glow is its own
named node with its pivot where the animation needs it.
"""
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

TAU = math.tau


# ---------------------------------------------------------------- colours and materials
def lin(hexstr):
    """sRGB hex string to a linear RGBA tuple (glTF vertex colours are linear)."""
    h = hexstr.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def mat_vc(name, rough=0.7, metal=0.1, double=False):
    """Material whose base colour is the mesh's colour attribute."""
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
    m.use_backface_culling = not double
    return m


def mat_flat(name, hexstr, rough=0.7, metal=0.1, emit=None, strength=1.0):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = lin(hexstr)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = lin(emit)
        bsdf.inputs["Emission Strength"].default_value = strength
    m.use_backface_culling = True
    return m


# ---------------------------------------------------------------- mesh builder
def basis_from(d, up=Vector((0, 0, 1))):
    d = d.normalized()
    if abs(d.dot(up)) > 0.99:
        up = Vector((1, 0, 0))
    s = up.cross(d).normalized()
    n = d.cross(s).normalized()
    return d, s, n


class MB:
    """Accumulates faces with a colour per face and a material slot per face."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new("Col")

    def face(self, pts, color, smooth=False, mat=0):
        vs = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(vs)
        f.smooth = smooth
        f.material_index = mat
        for lp in f.loops:
            lp[self.col] = color
        return f

    def quad_strip(self, rings, color, smooth, mat=0, closed=True):
        """Faces between consecutive rings of equal length."""
        n = len(rings[0])
        for a, b in zip(rings, rings[1:]):
            for i in range(n if closed else n - 1):
                j = (i + 1) % n
                self.face([a[i], a[j], b[j], b[i]], color, smooth, mat)

    def box(self, lo, hi, color, mat=0, xf=None):
        x0, y0, z0 = lo
        x1, y1, z1 = hi
        c = [Vector(v) for v in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                 (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]]
        if xf is not None:
            c = [xf @ v for v in c]
        for ids in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
            self.face([c[i] for i in ids], color, False, mat)

    def beam(self, p0, p1, t, color, caps=False, w=None, up=Vector((0, 0, 1)), mat=0):
        p0, p1 = Vector(p0), Vector(p1)
        d, s, n = basis_from(p1 - p0, up)
        hs, hn = (w or t) / 2, t / 2
        ring = lambda p: [p + s * hs + n * hn, p - s * hs + n * hn, p - s * hs - n * hn, p + s * hs - n * hn]
        a, b = ring(p0), ring(p1)
        self.quad_strip([a, b], color, False, mat)
        if caps:
            self.face(a[::-1], color, False, mat)
            self.face(b, color, False, mat)

    def cyl(self, p0, p1, r0, r1, seg, color, caps=(True, True), smooth=True, mat=0, cap_color=None, phase=0.0):
        p0, p1 = Vector(p0), Vector(p1)
        d, s, n = basis_from(p1 - p0)
        ang = [phase + TAU * i / seg for i in range(seg)]
        a = [p0 + (s * math.cos(t) + n * math.sin(t)) * r0 for t in ang]
        b = [p1 + (s * math.cos(t) + n * math.sin(t)) * r1 for t in ang]
        self.quad_strip([a, b], color, smooth, mat)
        if caps[0]:
            self.face(a[::-1], cap_color or color, False, mat)
        if caps[1]:
            self.face(b, cap_color or color, False, mat)

    def lathe(self, base, axis, profile, seg, color, smooth=True, mat=0):
        """profile: list of (radius, height) from bottom to top; radius 0 closes a pole."""
        base = Vector(base)
        d, s, n = basis_from(Vector(axis))
        rings = []
        for r, h in profile:
            rings.append([base + d * h + (s * math.cos(TAU * i / seg) + n * math.sin(TAU * i / seg)) * max(r, 1e-6)
                          for i in range(seg)])
        for (ra, _), (rb, _), a, b in zip(profile, profile[1:], rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                if ra <= 1e-6:
                    self.face([a[i], b[j], b[i]], color, smooth, mat)
                elif rb <= 1e-6:
                    self.face([a[i], a[j], b[i]], color, smooth, mat)
                else:
                    self.face([a[i], a[j], b[j], b[i]], color, smooth, mat)

    def prism(self, poly, origin, u, v, w0, w1, color, mat=0, side_color=None):
        """Extrude a 2D polygon (in the u,v plane through origin) along u x v from w0 to w1."""
        origin, u, v = Vector(origin), Vector(u).normalized(), Vector(v).normalized()
        w = u.cross(v)
        a = [origin + u * x + v * y + w * w0 for x, y in poly]
        b = [origin + u * x + v * y + w * w1 for x, y in poly]
        self.face(a[::-1], color, False, mat)
        self.face(b, color, False, mat)
        self.quad_strip([a, b], side_color or color, False, mat)

    def to_object(self, name, mats, origin=(0, 0, 0), parent=None, recalc=True):
        origin = Vector(origin)
        # faces are built with their own vertices; weld them so each part is one connected
        # island, then let Blender orient every island's normals outward
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-6)
        if recalc:
            bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        bmesh.ops.translate(self.bm, verts=self.bm.verts, vec=-origin)
        me = bpy.data.meshes.new(f"{name}_mesh")
        self.bm.to_mesh(me)
        self.bm.free()
        for m in mats:
            me.materials.append(m)
        ca = me.color_attributes.get("Col")
        if ca is not None:
            me.color_attributes.active_color = ca
            me.color_attributes.render_color_index = me.color_attributes.active_color_index
        # The named node is a mesh-less pivot; the geometry hangs under it as <name>_mesh.
        # Quantization (gltf-transform) rewrites the transform of mesh nodes, so keeping the
        # mesh one level down leaves the named node's pivot and unit scale untouched.
        pivot = empty(name, origin, parent)
        ob = bpy.data.objects.new(f"{name}_mesh", me)
        bpy.context.scene.collection.objects.link(ob)
        place(ob, origin, pivot)
        return pivot


def empty(name, origin=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    place(ob, Vector(origin), parent)
    return ob


def place(ob, world_origin, parent):
    if parent is not None:
        ob.parent = parent
        ob.matrix_parent_inverse = Matrix.Identity(4)
        ob.location = world_origin - parent.matrix_world.translation
    else:
        ob.location = world_origin
    bpy.context.view_layer.update()


def mirror_y(fn):
    for sy in (1, -1):
        fn(sy)


# ---------------------------------------------------------------- 1. lattice tower
def build_tower():
    body = mat_vc("tower_paint", rough=0.65, metal=0.25)
    lamp = mat_flat("beacon", "#7a0d08", rough=0.4, metal=0.0, emit="#ff2a14", strength=4.0)
    orange, white, grey = lin("#d4521f"), lin("#e8e6df"), lin("#b9bcc0")
    dark, light = lin("#53585e"), lin("#dcdcd6")
    H, a0, a1, n = 5.30, 0.48, 0.16, 14
    r = 0.95
    h0 = H * (1 - r) / (1 - r ** n)
    zs = [0.0]
    for i in range(n):
        zs.append(zs[-1] + h0 * r ** i)
    zs[-1] = H
    half = lambda z: a0 + (a1 - a0) * z / H
    corners = lambda z: [Vector((sx * half(z), sy * half(z), z)) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    mb = MB()
    for i in range(n):
        band = orange if (i // 2) % 2 == 0 else white
        lo, hi = corners(zs[i]), corners(zs[i + 1])
        for k in range(4):
            mb.beam(lo[k], hi[k], 0.045, band)
            k2 = (k + 1) % 4
            mb.beam(lo[k], hi[k2], 0.022, band)
            mb.beam(lo[k2], hi[k], 0.022, band)
            mb.beam(hi[k], hi[k2], 0.024, band)
    # work platform with railing, held by four struts
    top = H
    p = 0.30
    mb.box((-p, -p, top), (p, p, top + 0.035), grey)
    pc = [Vector((sx * (p - 0.01), sy * (p - 0.01), top + 0.035)) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for k in range(4):
        mb.beam(pc[k], pc[k] + Vector((0, 0, 0.17)), 0.016, grey)
        mb.beam(pc[k] + Vector((0, 0, 0.17)), pc[(k + 1) % 4] + Vector((0, 0, 0.17)), 0.016, grey)
        lo = corners(top - 0.28)[k]
        mb.beam(lo, Vector((pc[k].x, pc[k].y, top)), 0.02, grey)
    # mast with three sector antennas
    mb.cyl((0, 0, top), (0, 0, 5.90), 0.032, 0.026, 8, orange, caps=(False, True))
    for k in range(3):
        a = TAU * k / 3 + math.pi / 6
        c = Vector((math.cos(a), math.sin(a), 0))
        t = Vector((-math.sin(a), math.cos(a), 0))
        base = c * 0.17 + Vector((0, 0, 5.43))
        xf = Matrix((c.to_4d(), t.to_4d(), (0, 0, 1, 0), (0, 0, 0, 1))).transposed()
        xf.translation = base
        mb.box((-0.025, -0.06, 0), (0.025, 0.06, 0.34), light, xf=xf)
        mb.beam(c * 0.03 + Vector((0, 0, 5.62)), c * 0.145 + Vector((0, 0, 5.62)), 0.014, dark)
    # microwave dish on the front face (Blender -Y is glTF +Z)
    zd = 4.05
    yd = -(half(zd) + 0.03)
    mb.beam((0, -half(zd) + 0.01, zd), (0, yd, zd), 0.03, dark)
    mb.cyl((0, yd, zd), (0, yd - 0.09, zd), 0.15, 0.15, 16, grey, caps=(True, False), smooth=True)
    mb.lathe((0, yd - 0.09, zd), (0, -1, 0), [(0.15, 0), (0.12, 0.03), (0.0, 0.04)], 16, light)
    for v in mb.bm.verts:  # slanted leg ends dip a centimetre below the ground; level them
        v.co.z = max(v.co.z, 0.0)
    root = mb.to_object("tower", [body])
    bm = MB()
    bm.cyl((0, 0, 5.90), (0, 0, 5.925), 0.05, 0.05, 12, lin("#2b2d30"), caps=(True, False), smooth=False)
    bm.lathe((0, 0, 5.925), (0, 0, 1), [(0.042, 0), (0.042, 0.04), (0.03, 0.065), (0.0, 0.075)], 12, lin("#ffffff"))
    bm.to_object("beacon", [lamp], origin=(0, 0, 5.95), parent=root)
    return root


# ---------------------------------------------------------------- 2. pumpjack
def build_pumpjack():
    body = mat_vc("pumpjack_paint", rough=0.65, metal=0.2)
    concrete, steel, gearbox = lin("#8c8a85"), lin("#4a4f57"), lin("#3b4048")
    motor, guard, post = lin("#2f5a46"), lin("#c9a227"), lin("#5a5f66")
    amber, amber_d, rust = lin("#d29a22"), lin("#a8781a"), lin("#a33a24")
    rod_c, cable, well = lin("#9aa0a7"), lin("#2a2b2d"), lin("#7c838c")

    PIV = Vector((0.0, 0.0, 1.04))     # walking beam bearing, top of the samson post
    SHAFT = Vector((-0.63, 0.0, 0.42))  # crank shaft
    CRANK_R = 0.22                     # crank pin radius (pin at -X when the beam is level)
    REAR = 0.85                        # pivot to equalizer
    HEAD_R = 1.05                      # horse head arc radius about the pivot

    root = empty("pumpjack")
    # base: pad, rails, gear reducer, motor, belt guard, wellhead
    mb = MB()
    mb.box((-1.28, -0.34, 0.0), (1.22, 0.34, 0.04), concrete)
    mirror_y(lambda sy: mb.box((-1.15, sy * 0.17 - 0.035, 0.04), (0.62, sy * 0.17 + 0.035, 0.11), steel))
    for x in (-1.05, -0.30, 0.50):
        mb.box((x - 0.035, -0.205, 0.04), (x + 0.035, 0.205, 0.10), steel)
    mb.box((-0.80, -0.11, 0.11), (-0.46, 0.11, 0.40), gearbox)
    mb.cyl((-0.63, -0.11, 0.40), (-0.63, 0.11, 0.40), 0.07, 0.07, 12, gearbox, smooth=True)
    mb.cyl((SHAFT.x, -0.25, SHAFT.z), (SHAFT.x, 0.25, SHAFT.z), 0.03, 0.03, 8, steel)
    mb.box((-1.17, -0.08, 0.11), (-0.93, 0.08, 0.15), steel)
    mb.cyl((-1.16, 0, 0.23), (-0.95, 0, 0.23), 0.075, 0.075, 12, motor, cap_color=lin("#26493a"))
    mb.box((-1.07, 0.12, 0.16), (-0.60, 0.15, 0.40), guard)
    mb.cyl((1.05, 0, 0.0), (1.05, 0, 0.22), 0.05, 0.05, 10, well)
    mb.cyl((1.05, -0.11, 0.12), (1.05, 0.11, 0.12), 0.028, 0.028, 8, well)
    mirror_y(lambda sy: mb.cyl((1.05, sy * 0.11, 0.12), (1.05, sy * 0.135, 0.12), 0.045, 0.045, 10, rust))
    mb.cyl((1.05, 0, 0.22), (1.05, 0, 0.30), 0.036, 0.03, 10, well)
    mb.to_object("base", [body], origin=(0, 0, 0), parent=root)

    # samson post: A-frame with braces and a saddle bearing
    mb = MB()
    def legs(sy):
        mb.beam((0.38, sy * 0.21, 0.11), (0.04, sy * 0.07, 0.99), 0.05, post)
        mb.beam((-0.34, sy * 0.21, 0.11), (-0.04, sy * 0.07, 0.99), 0.05, post)
        mb.beam((0.21, sy * 0.14, 0.55), (-0.19, sy * 0.14, 0.55), 0.03, post)
    mirror_y(legs)
    mb.beam((0.21, 0.14, 0.55), (0.21, -0.14, 0.55), 0.03, post)
    mb.beam((-0.19, 0.14, 0.55), (-0.19, -0.14, 0.55), 0.03, post)
    mb.box((-0.08, -0.11, 0.97), (0.08, 0.11, 1.00), post)
    mirror_y(lambda sy: mb.box((-0.035, sy * 0.075 - 0.02, 1.0), (0.035, sy * 0.075 + 0.02, 1.04), steel))
    mb.cyl((0, -0.11, PIV.z), (0, 0.11, PIV.z), 0.035, 0.035, 10, steel)
    mb.to_object("samson_post", [body], origin=(0, 0, 0), parent=root)

    # walking beam (pivot at the bearing) with equalizer; horse head is its child
    mb = MB()
    z0 = PIV.z
    mb.box((-0.93, -0.045, z0 + 0.01), (0.76, 0.045, z0 + 0.15), amber)
    mb.box((-0.93, -0.06, z0 + 0.15), (0.76, 0.06, z0 + 0.165), amber_d)
    mb.box((-0.93, -0.06, z0 - 0.005), (0.76, 0.06, z0 + 0.01), amber_d)
    mb.box((-REAR - 0.05, -0.25, z0 - 0.06), (-REAR + 0.05, 0.25, z0 - 0.005), steel)
    beam = mb.to_object("beam", [body], origin=PIV, parent=root)

    mb = MB()
    arc = [math.radians(a) for a in (18, 12, 6, 0, -6, -12, -18, -25)]
    poly = [(0.66, 0.24)] + [(HEAD_R * math.cos(a), HEAD_R * math.sin(a)) for a in arc] + [(0.80, -0.30), (0.66, -0.05)]
    mb.prism(poly, PIV, (1, 0, 0), (0, 0, 1), -0.07, 0.07, amber, side_color=amber_d)
    mb.to_object("horse_head", [body], origin=PIV + Vector((0.70, 0, 0.08)), parent=beam, recalc=True)

    # crank arms and counterweights (pivot at the crank shaft)
    mb = MB()
    def crank(sy):
        y = sy * 0.17
        mb.box((SHAFT.x - CRANK_R - 0.04, y - 0.02, SHAFT.z - 0.035), (SHAFT.x + 0.06, y + 0.02, SHAFT.z + 0.035), steel)
        sector = []
        for i in range(9):
            a = math.pi + math.radians(-40 + 80 * i / 8)
            sector.append((0.27 * math.cos(a), 0.27 * math.sin(a)))
        for i in range(8, -1, -1):
            a = math.pi + math.radians(-40 + 80 * i / 8)
            sector.append((0.10 * math.cos(a), 0.10 * math.sin(a)))
        mb.prism(sector, SHAFT + Vector((0, y, 0)), (1, 0, 0), (0, 0, 1), -0.035, 0.035, rust, side_color=lin("#8a2f1d"))
        pin = SHAFT + Vector((-CRANK_R, 0, 0))
        mb.cyl((pin.x, sy * 0.15, pin.z), (pin.x, sy * 0.25, pin.z), 0.022, 0.022, 8, steel)
    mirror_y(crank)
    mb.to_object("counterweight", [body], origin=SHAFT, parent=root)

    # pitman arms (pivot at the equalizer pin, hanging to the crank pins)
    mb = MB()
    eq = PIV + Vector((-REAR, 0, -0.03))
    pin = SHAFT + Vector((-CRANK_R, 0, 0))
    mirror_y(lambda sy: mb.beam((eq.x, sy * 0.23, eq.z), (pin.x, sy * 0.23, pin.z), 0.035, steel, caps=True, w=0.02))
    mb.to_object("pitman", [body], origin=eq, parent=root)

    # bridle and polished rod (hangs from the horse head arc; translate it in Y with the stroke)
    mb = MB()
    top = Vector((HEAD_R, 0, PIV.z))
    mirror_y(lambda sy: mb.beam((top.x, sy * 0.035, top.z), (top.x, sy * 0.035, 0.45), 0.008, cable))
    mb.box((top.x - 0.025, -0.06, 0.43), (top.x + 0.025, 0.06, 0.455), steel)
    mb.cyl((top.x, 0, 0.43), (top.x, 0, 0.02), 0.012, 0.012, 8, rod_c, caps=(False, False))
    mb.to_object("rod", [body], origin=top, parent=root)
    return root


# ---------------------------------------------------------------- 3. wind turbine
def build_wind_turbine():
    body = mat_vc("turbine_paint", rough=0.6, metal=0.1)
    lamp = mat_flat("beacon", "#7a0d08", rough=0.4, metal=0.0, emit="#ff2a14", strength=4.0)
    white, white2, grey, dark = lin("#eceeef"), lin("#dfe2e4"), lin("#b8bdc2"), lin("#3a3f45")
    HUB = Vector((0, -0.34, 8.0))
    root = empty("wind_turbine")
    mb = MB()
    mb.cyl((0, 0, 0), (0, 0, 0.14), 0.30, 0.30, 24, grey, caps=(False, True))
    mb.cyl((0, 0, 0.14), (0, 0, 7.76), 0.21, 0.115, 24, white, caps=(False, False))
    mb.box((-0.06, -0.215, 0.14), (0.06, -0.19, 0.42), dark)
    mb.cyl((0, 0, 7.76), (0, 0, 7.84), 0.13, 0.13, 16, grey, caps=(False, True))
    c = 0.06
    w, h = 0.19, 0.19
    oct_ = [(w - c, -h), (w, -h + c), (w, h - c), (w - c, h), (-w + c, h), (-w, h - c), (-w, -h + c), (-w + c, -h)]
    front = [Vector((x, -0.22, 8.0 + z)) for x, z in oct_]
    mid = [Vector((x, 0.55, 8.0 + z)) for x, z in oct_]
    rear = [Vector((x * 0.82, 0.86, 8.0 + z * 0.82)) for x, z in oct_]
    mb.quad_strip([front, mid, rear], white2, False)
    mb.face(front[::-1], white2)
    mb.face(rear, white2)
    mb.box((-0.04, 0.60, 8.19), (0.04, 0.74, 8.23), grey)
    tower = mb.to_object("tower", [body], parent=root)

    rb = MB()
    rb.lathe(HUB + Vector((0, 0.12, 0)), (0, -1, 0),
             [(0.15, 0.0), (0.175, 0.10), (0.165, 0.20), (0.13, 0.29), (0.075, 0.36), (0.0, 0.40)], 16, white)
    stations = [0.10, 0.35, 0.80, 1.50, 2.40, 3.20, 3.65]
    chord = [0.13, 0.30, 0.34, 0.27, 0.19, 0.12, 0.045]
    thick = [0.13, 0.12, 0.075, 0.045, 0.028, 0.018, 0.008]
    twist = [math.radians(a) for a in (18, 16, 12, 8, 5, 3, 2)]
    sec = [(0.0, 0.0), (0.12, 0.5), (0.45, 0.42), (1.0, 0.0), (0.45, -0.22), (0.12, -0.32)]
    axial = Vector((0, -1, 0))
    for k in range(3):
        a = math.pi / 2 + TAU * k / 3
        er = Vector((math.cos(a), 0, math.sin(a)))
        et = axial.cross(er)
        rings = []
        for rr, cc, tt, tw in zip(stations, chord, thick, twist):
            cu = et * math.cos(tw) + axial * math.sin(tw)
            cv = -et * math.sin(tw) + axial * math.cos(tw)
            if rr == stations[0]:
                pts = [HUB + er * rr + (et * math.cos(TAU * i / 6) + axial * math.sin(TAU * i / 6)) * 0.065 for i in range(6)]
            else:
                pts = [HUB + er * rr + cu * ((u - 0.3) * cc) + cv * (v * tt) for u, v in sec]
            rings.append(pts)
        rb.quad_strip(rings, white, True)
        rb.face(rings[-1], white, True)
    rotor = rb.to_object("rotor", [body], origin=HUB, parent=root)
    lb = MB()
    lb.lathe((0, 0.67, 8.23), (0, 0, 1), [(0.035, 0), (0.035, 0.03), (0.022, 0.05), (0, 0.06)], 10, lin("#ffffff"))
    lb.to_object("beacon", [lamp], origin=(0, 0.67, 8.26), parent=root)
    return root


# ---------------------------------------------------------------- 8. paper plane
def build_paper_plane():
    paper = mat_vc("paper", rough=0.85, metal=0.0, double=True)
    p, crease = lin("#f4f1ea"), lin("#e4e0d6")
    N = Vector((0.20, 0, 0.0))
    mb = MB()
    for sy in (1, -1):
        root = Vector((-0.20, sy * 0.012, 0.0))
        mid = Vector((-0.20, sy * 0.085, 0.004))
        tip = Vector((-0.20, sy * 0.165, 0.024))
        keel = Vector((-0.20, sy * 0.002, -0.058))
        tri = lambda a, b, c: (a, b, c) if sy > 0 else (a, c, b)
        mb.face(tri(N, root, mid), p)
        mb.face(tri(N, mid, tip), crease)
        mb.face(tri(N, keel, root), crease)
    return mb.to_object("paper_plane", [paper], origin=(0, 0, 0), recalc=False)


# ---------------------------------------------------------------- 9. optical table
def build_optical_table():
    body = mat_vc("lab", rough=0.6, metal=0.25)
    glass = mat_flat("mirror", "#dfe6ee", rough=0.3, metal=0.3)
    emit = mat_flat("laser_emit", "#3b1a80", rough=0.4, metal=0.0, emit="#8a4dff", strength=4.0)
    top_c, edge, leg = lin("#3a3d42"), lin("#9aa0a7"), lin("#5d636b")
    post, black, housing, cap = lin("#b7bcc2"), lin("#23262b"), lin("#2e3a4f"), lin("#c9ccd1")
    crystal_c = lin("#9fd6e6")
    T = 0.78          # table top surface
    ZB = T + 0.10     # beam height
    root = empty("optical_table")
    mb = MB()
    mb.box((-0.60, -0.40, T - 0.16), (0.60, 0.40, T - 0.012), edge)
    mb.box((-0.595, -0.395, T - 0.012), (0.595, 0.395, T), top_c)
    for sx in (1, -1):
        for sy in (1, -1):
            mb.cyl((sx * 0.48, sy * 0.30, 0), (sx * 0.48, sy * 0.30, 0.52), 0.065, 0.065, 16, leg, caps=(False, True))
            mb.cyl((sx * 0.48, sy * 0.30, 0.52), (sx * 0.48, sy * 0.30, T - 0.16), 0.08, 0.08, 16, black, caps=(False, False))
    for sx in (1, -1):
        mb.beam((sx * 0.48, 0.30, 0.16), (sx * 0.48, -0.30, 0.16), 0.04, leg)
    mb.beam((0.48, 0.30, 0.16), (-0.48, 0.30, 0.16), 0.04, leg)
    mb.beam((0.48, -0.30, 0.16), (-0.48, -0.30, 0.16), 0.04, leg)
    mb.to_object("table", [body], parent=root)

    def mount(mb, x, y, h=ZB):
        mb.box((x - 0.035, y - 0.035, T), (x + 0.035, y + 0.035, T + 0.01), black)
        mb.cyl((x, y, T + 0.01), (x, y, h - 0.045), 0.016, 0.016, 10, black, caps=(False, True))
        mb.cyl((x, y, h - 0.045), (x, y, h - 0.02), 0.011, 0.011, 8, post, caps=(False, True))

    # laser: emits along +X; node origin at the aperture
    mb = MB()
    mb.box((-0.56, -0.055, T), (-0.27, 0.055, T + 0.02), black)
    mb.box((-0.55, -0.05, ZB - 0.06), (-0.27, 0.05, ZB + 0.06), housing)
    mb.box((-0.27, -0.035, ZB - 0.035), (-0.255, 0.035, ZB + 0.035), cap)
    mb.cyl((-0.255, 0, ZB), (-0.24, 0, ZB), 0.014, 0.014, 12, cap, caps=(False, False))
    mb.cyl((-0.241, 0, ZB), (-0.238, 0, ZB), 0.011, 0.011, 12, lin("#ffffff"), caps=(False, True), mat=1)
    mb.to_object("laser", [body, emit], origin=(-0.238, 0, ZB), parent=root)

    # nonlinear crystal (pair source)
    mb = MB()
    mount(mb, -0.05, 0)
    mb.box((-0.075, -0.025, ZB - 0.025), (-0.025, 0.025, ZB + 0.025), black)
    mb.box((-0.06, -0.012, ZB - 0.012), (-0.04, 0.012, ZB + 0.012), crystal_c)
    mb.to_object("crystal", [body], origin=(-0.05, 0, ZB), parent=root)

    # beam dump for the leftover pump light
    mb = MB()
    mb.box((0.42, -0.03, T), (0.46, 0.03, ZB + 0.03), black)
    mb.to_object("beam_dump", [body], origin=(0.42, 0, ZB), parent=root)

    src = Vector((-0.05, 0, ZB))
    for tag, sy in (("a", 1), ("b", -1)):
        m_pos = Vector((0.30, sy * 0.16, ZB))
        d_pos = Vector((0.06, sy * 0.33, ZB))
        n = ((src - m_pos).normalized() + (d_pos - m_pos).normalized()).normalized()
        yaw = math.atan2(n.y, n.x)
        xf = Matrix.Translation(m_pos) @ Matrix.Rotation(yaw, 4, "Z")
        mb = MB()
        mount(mb, m_pos.x, m_pos.y)
        mb.box((-0.012, -0.03, -0.03), (0.0, 0.03, 0.03), black, xf=xf)
        mb.cyl(xf @ Vector((0.0, 0, 0)), xf @ Vector((0.006, 0, 0)), 0.022, 0.022, 16, lin("#ffffff"), caps=(False, True), mat=1)
        mb.to_object(f"mirror_{tag}", [body, glass], origin=m_pos, parent=root)

        dirv = (m_pos - d_pos).normalized()
        yaw = math.atan2(dirv.y, dirv.x)
        xf = Matrix.Translation(d_pos) @ Matrix.Rotation(yaw, 4, "Z")
        mb = MB()
        mount(mb, d_pos.x, d_pos.y, h=ZB - 0.02)
        mb.box((-0.09, -0.028, -0.035), (-0.03, 0.028, 0.03), black, xf=xf)
        mb.cyl(xf @ Vector((-0.03, 0, 0)), xf @ Vector((0.0, 0, 0)), 0.015, 0.015, 12, post, caps=(False, True))
        mb.to_object(f"detector_{tag}", [body], origin=d_pos, parent=root)
    return root


# ---------------------------------------------------------------- 10. desk objects
def build_desk_objects():
    import random
    rnd = random.Random(7)
    body = mat_vc("desk", rough=0.75, metal=0.0, double=True)
    gold = mat_flat("gold", "#d1a640", rough=0.45, metal=0.3)
    root = empty("desk_objects")

    # Library file: every item sits at the origin; pick one by name and place it.
    # typed sheet (A4, lying flat, text runs along +X, top of page toward +Y)
    paper, ink = lin("#f6f3ea"), lin("#55575c")
    W, Hh, m = 0.210, 0.297, 0.024
    mb = MB()
    rows = []
    y = Hh / 2 - m
    rows.append((y - 0.008, y, "title"))
    y -= 0.022
    for para in (6, 7, 5, 6):
        for i in range(para):
            rows.append((y - 0.0028, y, "last" if i == para - 1 else "line"))
            y -= 0.0085
        y -= 0.0075
    edges = [Hh / 2]
    for y0, y1, _ in rows:
        edges += [y1, y0]
    edges.append(-Hh / 2)
    def strip(y0, y1, spans):
        xs = [-W / 2] + [x for s in spans for x in s] + [W / 2]
        for i in range(len(xs) - 1):
            c = ink if i % 2 == 1 else paper
            mb.face([(xs[i], y0, 0), (xs[i + 1], y0, 0), (xs[i + 1], y1, 0), (xs[i], y1, 0)], c)
    for i in range(0, len(edges) - 1, 2):
        ya, yb = edges[i + 1], edges[i]
        if yb - ya > 1e-6:
            strip(ya, yb, [])
    for y0, y1, kind in rows:
        x, end = -W / 2 + m, W / 2 - m
        if kind == "title":
            x, end = -0.05, 0.05
        elif kind == "last":
            end = x + (end - x) * rnd.uniform(0.35, 0.7)
        spans = []
        while x < end - 0.006:
            wlen = min(rnd.uniform(0.006, 0.022) if kind != "title" else 0.1, end - x)
            spans.append((x, x + wlen))
            x += wlen + 0.0028
        strip(y0, y1, spans)
    mb.to_object("paper", [body], origin=(0, 0, 0), parent=root, recalc=False)

    # small framed chalkboard on two feet, facing Blender -Y (glTF +Z)
    wood, board, chalk = lin("#8a5a34"), lin("#2f3d36"), lin("#ecebe4")
    mb = MB()
    bw, bh, z0, fr = 0.60, 0.42, 0.06, 0.025
    mb.box((-bw / 2, -0.008, z0), (bw / 2, 0.008, z0 + bh), board)
    for lo, hi in [((-bw / 2 - fr, -0.016, z0 - fr), (bw / 2 + fr, 0.016, z0)),
                   ((-bw / 2 - fr, -0.016, z0 + bh), (bw / 2 + fr, 0.016, z0 + bh + fr)),
                   ((-bw / 2 - fr, -0.016, z0), (-bw / 2, 0.016, z0 + bh)),
                   ((bw / 2, -0.016, z0), (bw / 2 + fr, 0.016, z0 + bh))]:
        mb.box(lo, hi, wood)
    mb.box((-bw / 2, -0.05, z0 - fr - 0.012), (bw / 2, 0.016, z0 - fr), wood)
    mb.box((0.10, -0.042, z0 - fr), (0.17, -0.032, z0 - fr + 0.01), chalk)
    for sx in (-1, 1):
        mb.box((sx * 0.24 - 0.02, -0.09, 0), (sx * 0.24 + 0.02, 0.09, 0.02), wood)
        mb.box((sx * 0.24 - 0.015, -0.015, 0.02), (sx * 0.24 + 0.015, 0.015, z0 - fr), wood)
    mb.to_object("chalkboard", [body], origin=(0, 0, 0), parent=root)

    # medal on a striped ribbon, hanging in the XZ plane, facing Blender -Y
    blue, stripe = lin("#2b4c8c"), lin("#e8e8e8")
    gold_c = lin("#ffffff")  # the gold material carries the colour
    mb = MB()
    prof = [(0.0, 0.0018), (0.026, 0.0018), (0.028, 0.0032), (0.035, 0.0032), (0.036, 0.0), (0.035, -0.0032),
            (0.028, -0.0032), (0.026, -0.0018), (0.0, -0.0018)]
    c0 = Vector((0, 0, 0))
    seg = 32
    rings = []
    for r, yy in prof:
        rings.append([c0 + Vector((r * math.cos(TAU * i / seg), yy, r * math.sin(TAU * i / seg))) for i in range(seg)])
    for (ra, _), (rb, _), a, b in zip(prof, prof[1:], rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if ra == 0:
                mb.face([a[i], b[i], b[j]], gold_c, False, 1)
            elif rb == 0:
                mb.face([a[i], b[i], a[j]], gold_c, False, 1)
            else:
                mb.face([a[i], b[i], b[j], a[j]], gold_c, True, 1)
    mb.cyl(c0 + Vector((0, -0.002, 0.036)), c0 + Vector((0, 0.002, 0.036)), 0.0065, 0.0065, 12, gold_c, mat=1)
    top = c0 + Vector((0, 0, 0.040))
    for sx in (-1, 1):
        base_l = top + Vector((sx * 0.004, 0, 0))
        up = top + Vector((sx * 0.045, 0, 0.13))
        d = (up - base_l).normalized()
        perp = Vector((d.z, 0, -d.x)) * sx
        cols = [blue, stripe, blue]
        for k in range(3):
            w0, w1 = -0.012 + 0.008 * k, -0.012 + 0.008 * (k + 1)
            mb.face([base_l + perp * w0, base_l + perp * w1, up + perp * w1, up + perp * w0], cols[k])
    mb.to_object("medal", [body, gold], origin=c0, parent=root)
    return root


BUILDERS = {
    "tower": build_tower,
    "pumpjack": build_pumpjack,
    "wind_turbine": build_wind_turbine,
    "paper_plane": build_paper_plane,
    "optical_table": build_optical_table,
    "desk_objects": build_desk_objects,
}


def export(path):
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", export_yup=True, export_apply=True,
        export_vertex_color="ACTIVE", export_animations=False, export_cameras=False,
        export_lights=False, export_extras=False, export_texcoords=False, export_normals=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    out = argv[0]
    names = argv[1:] or list(BUILDERS)
    for name in names:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        BUILDERS[name]()
        export(f"{out}/{name}.glb")
        print(f"BUILT {name}")


if __name__ == "__main__":
    main()
