import os, runpy, sys, time
import bpy
os.environ["SAMPLES"] = "1"
sys.argv = [sys.argv[0]]
# build frame 1's scene without rendering, then render with Eevee
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "style1_board.py"), encoding="utf-8").read()
src = src.replace("bpy.ops.render.render(write_still=True)", "")
exec(compile(src, "style1_board.py", "exec"), {"__file__": os.path.join(os.path.dirname(os.path.abspath(__file__)), "style1_board.py"), "__name__": "x"})
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee
for attr, val in (("use_raytracing", True), ("taa_render_samples", 64), ("use_shadows", True)):
    if hasattr(ee, attr): setattr(ee, attr, val)
if hasattr(ee, "ray_tracing_options"):
    ee.ray_tracing_options.resolution_scale = "1"
sc.render.filepath = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "style", "test_eevee.png")
t = time.time(); bpy.ops.render.render(write_still=True); print("EEVEE seconds", round(time.time() - t, 1))
sc.render.engine = "CYCLES"; sc.cycles.samples = 48
sc.render.filepath = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "style", "test_cycles48.png")
t = time.time(); bpy.ops.render.render(write_still=True); print("CYCLES48 seconds", round(time.time() - t, 1))
