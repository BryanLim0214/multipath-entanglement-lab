# Backup video

`many-roads-or-one.mp4` is a full recording of the talk, about 15 minutes long. It plays itself on the run-of-show timing, with the live score. It is the fallback if the classroom machine cannot run the 3D stage. Play it full screen and talk over it.

The video is not committed because of its size (see `.gitignore`). To make it again from the repository root (it takes about 16 minutes, in real time):

```
PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node presentation/tools/record_backup.mjs
```

It needs Chrome, Playwright and ffmpeg on the PATH. The script opens `presentation/index.html?record`, records the screen and the score, and joins them with ffmpeg. If the video is missing, the PDF slides (`slides/main.pdf`) are the second fallback.
