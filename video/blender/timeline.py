"""Film timeline for the Blender shot scripts: the same scene order and cue lookup as film/src/timeline.ts,
so a 3D event (a coin landing, a stamp) lands on its spoken word."""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.join(HERE, "..", "film", "src")
TIMING = json.load(open(os.path.join(FILM, "timing.json"), encoding="utf-8"))
ORDER = json.load(open(os.path.join(FILM, "order.json"), encoding="utf-8"))
FPS = 30


def _slots():
    t, last, out = ORDER["lead_in"], None, {}
    for sid, act, pause in ORDER["order"]:
        if last is not None and act != last:
            t += ORDER["chapter_gap"]
        last = act
        dur = TIMING[sid]["dur"]
        out[sid] = {"act": act, "vo": t, "dur": dur, "end": t + dur + pause}
        t = out[sid]["end"]
    return out


SLOTS = _slots()


def _norm(x):
    return re.sub(r"[^a-z0-9]", "", x.lower())


def cue(sid, phrase, nth=0, end=False):
    """Absolute film time (s) when `phrase` starts (or ends) in scene `sid`."""
    words = TIMING[sid]["words"]
    target = [_norm(w) for w in phrase.split() if _norm(w)]
    k = 0
    for i in range(len(words) - len(target) + 1):
        if all(_norm(words[i + j]["w"]) == target[j] for j in range(len(target))):
            if k == nth:
                w = words[i + len(target) - 1] if end else words[i]
                return SLOTS[sid]["vo"] + (w["e"] if end else w["s"])
            k += 1
    raise KeyError(f"cue not found: {sid} / {phrase!r}")


def frame(t, shot_start):
    """Frame number inside a shot that starts at film time shot_start (frames start at 1)."""
    return int(round((t - shot_start) * FPS)) + 1
