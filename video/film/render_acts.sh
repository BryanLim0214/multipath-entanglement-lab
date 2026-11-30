#!/bin/bash
# Final renders, one file per act, with retries. Usage: bash render_acts.sh [act ...]   (default: all nine)
# Renders into out/final/ (muted; the mix is added by assemble.py). Bundles once so Blender writes can't race it.
cd "/e/Quantum Final Project/video/film"
mkdir -p out/final
ACTS=${@:-open parts split partA partB partC honest agents end}
npx remotion bundle src/index.ts --out-dir out/bundle_final > out/bundle_final.log 2>&1 || { echo "bundle failed"; exit 1; }
for a in $ACTS; do
  for try in 1 2 3; do
    npx remotion render out/bundle_final "Act-$a" "out/final/act_$a.mp4" --muted --concurrency=4 --codec=h264 --crf=16 \
      --x264-preset=medium --timeout=120000 --log=error > "out/render_$a.log" 2>&1 && { echo "ok $a (try $try)"; break; }
    echo "retry $a ($try)"
  done
done
