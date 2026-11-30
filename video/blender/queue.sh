#!/bin/bash
# Render Blender shots one after another (never two at once on the GPU). Usage: queue.sh shot_a.py shot_b.py ...
cd "/e/Quantum Final Project/video"
while ! grep -q "^exit" style/render_open.log 2>/dev/null; do sleep 30; done
for s in "$@"; do
  echo "start $s $(date +%H:%M)" >> style/queue.log
  timeout 14400 "/e/Tools/Blender-5.2.3/blender.exe" -b -P "blender/$s" > "style/render_${s%.py}.log" 2>&1
  echo "end $s exit $? $(date +%H:%M)" >> style/queue.log
done
