"""Style frame 1: the network as brass binding posts on a walnut board, joined by twisted cords; on the
link 6-5 (orange), one coin spins mid-toss while two have already landed (heads, tails); the die (the seed)
sits soft in the foreground. Light falls in pools, so the board fades into darkness instead of a horizon."""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

kit.reset()
sc = kit.render_setup(samples=int(os.environ.get("SAMPLES", "192")))
kit.world(strength=0.12, rotation=1.2)
kit.board()
brass = kit.brass_material()
slate = kit.cord_material("CordSlate", (0.018, 0.03, 0.055, 1))
orange_cord = kit.cord_material("CordOrange", (0.62, 0.13, 0.008, 1))
kit.network(brass, slate, highlight={(5, 6)}, hl_mat=orange_cord)

coin_mat = kit.coin_material()
x5, y5 = kit.GRID[5]
x6, y6 = kit.GRID[6]
mx, my = (x5 + x6) / 2, (y5 + y6) / 2
air = (mx - 0.95, my - 0.35, 2.0)
kit.coin(air, rot=(math.radians(58), math.radians(-12), math.radians(25)), mat=coin_mat, name="CoinAir")
kit.coin((mx - 0.75, my - 1.0, 0.045), rot=(0, 0, math.radians(20)), mat=coin_mat, name="CoinHeads")
kit.coin((mx + 0.85, my - 0.85, 0.045), rot=(math.radians(180), 0, math.radians(-35)), mat=coin_mat, name="CoinTails")
kit.die((mx + 2.3, my - 3.3, 0.35), rot=(0, 0, math.radians(28)))


def spot(name, loc, target, energy, angle, color, blend=0.6, size=0.6):
    data = bpy.data.lights.new(name, "SPOT")
    data.energy = energy
    data.spot_size = math.radians(angle)
    data.spot_blend = blend
    data.shadow_soft_size = size
    data.color = color
    ob = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    kit.look_at(ob, target)


spot("Key", (mx - 4, my - 5, 10), (mx, my + 0.8, 0.3), 12000, 52, (1, 0.88, 0.74), size=1.2)
spot("Rim", (mx + 5, my + 7, 3.5), (mx, my, 0.9), 5000, 30, (0.72, 0.84, 1.0), size=0.8)
spot("Kick", (mx - 7, my + 3, 2.2), (mx + 0.1, my + 0.1, 1.2), 1200, 18, (1, 0.8, 0.6), size=0.4)

kit.camera((mx - 3.2, my - 8.6, 3.9), (mx + 0.2, my + 1.2, 0.55), lens=50, fstop=2.4, focus=air)

sc.render.filepath = os.path.join(kit.HERE, "..", "style", "frame1_board.png")
bpy.ops.render.render(write_still=True)
print("rendered", sc.render.filepath)
