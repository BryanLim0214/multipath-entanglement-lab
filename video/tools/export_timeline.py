"""Mirror film/src/timeline.ts in Python (order.json + timing.json, chapter gaps between acts) and write
film/out/timeline.json, used by build_audio.py, build_captions.py and assemble.py."""
import json, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, "film", "src")
order = json.load(open(os.path.join(SRC, "order.json")))
timing = json.load(open(os.path.join(SRC, "timing.json"), encoding="utf-8"))
t, last, scenes = order["lead_in"], None, []
for sid, act, pause in order["order"]:
    if last is not None and act != last:
        t += order["chapter_gap"]
    last = act
    dur = timing[sid]["dur"]
    scenes.append({"id": sid, "act": act, "start": t, "vo": t, "dur": dur, "end": t + dur + pause})
    t = scenes[-1]["end"]
total = t + order["outro"]
ids = list(dict.fromkeys(s["act"] for s in scenes))
acts = []
for k, a in enumerate(ids):
    first = [s for s in scenes if s["act"] == a][0]
    start = 0 if k == 0 else first["start"] - order["chapter_gap"]
    end = total if k == len(ids) - 1 else [s for s in scenes if s["act"] == ids[k + 1]][0]["start"] - order["chapter_gap"]
    acts.append({"id": a, "start": start, "end": end})
os.makedirs(os.path.join(HERE, "film", "out"), exist_ok=True)
json.dump({"scenes": scenes, "acts": acts, "total": total}, open(os.path.join(HERE, "film", "out", "timeline.json"), "w"), indent=1)
print(f"total {total:.2f}s = {int(total // 60)}:{total % 60:04.1f}; scenes {len(scenes)}")
for a in acts:
    print(f"  {a['id']:7s} {a['start']:7.2f} -> {a['end']:7.2f}")
