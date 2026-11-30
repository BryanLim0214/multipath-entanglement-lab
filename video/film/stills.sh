#!/bin/bash
# Render review stills at given film seconds from one bundle, then tile them into a sheet.
# Usage: bash stills.sh <name> <t1> <t2> ...   (writes out/pick/<name>_<t>.png and out/sheet_<name>.jpg)
cd "/e/Quantum Final Project/video/film"
name=$1; shift
mkdir -p out/pick
for T in "$@"; do
  F=$(python -c "print(round($T*30))")
  timeout 150 npx remotion still out/bundle7 Film "out/pick/${name}_${T}.png" --frame=$F --scale=0.5 --log=error > /dev/null 2>&1 || echo "fail $name $T"
done
python - "$name" <<'EOF'
import sys, glob
from PIL import Image, ImageDraw
name = sys.argv[1]
fs = sorted(glob.glob(f"out/pick/{name}_*.png"), key=lambda s: float(s.rsplit("_", 1)[1][:-4]))
ims = [Image.open(x).convert("RGB").resize((640, 360)) for x in fs]
cols = 4; rows = (len(ims) + cols - 1) // cols
sh = Image.new("RGB", (cols * 650 + 10, rows * 370 + 10), "white"); d = ImageDraw.Draw(sh)
for i, (im, n) in enumerate(zip(ims, fs)):
    x, y = 10 + (i % cols) * 650, 10 + (i // cols) * 370
    sh.paste(im, (x, y)); d.text((x + 8, y + 8), n.rsplit("_", 1)[1][:-4], fill=(255, 0, 0))
sh.save(f"out/sheet_{name}.jpg")
print(name, len(fs), "stills")
EOF
