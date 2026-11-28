# Backup video and chapter cards

`many-roads-or-one.mp4` is a full recording of the talk, about 10 minutes long. It plays itself on the run-of-show timing, with the live score. It is the fallback if the classroom machine cannot run the 3D stage. Play it full screen and talk over it.

The video is not committed because of its size (see `.gitignore`). To make it again from the repository root (it takes about 11 minutes, in real time):

```
PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node presentation/tools/record_backup.mjs
```

It needs Chrome, Playwright and ffmpeg on the PATH. The script opens `presentation/index.html?record` on the ultra tier (set `RECORD_TIER=high` or `mid` for a slower machine), waits for the preload, records the screen and the score, and joins them with ffmpeg.

`cards/` holds the eight chapter cards as 1080p, 60 fps MP4s, rendered with HyperFrames from `presentation/hyperframes/chapter-cards/`. They match the live cards, and are handy for a trailer or for cutting into the backup video. To render them again (about 2 minutes):

```
npm install hyperframes
HYPERFRAMES_CLI=node_modules/hyperframes/bin/hyperframes.mjs node presentation/hyperframes/render_cards.mjs
```

If the video is missing, the hand-in deck (`slides/many_roads_or_one.pptx`) and the PDF slides (`slides/main.pdf`) are the next fallbacks.
