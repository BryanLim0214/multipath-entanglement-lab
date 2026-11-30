"""Static check: every cue("scene", "phrase", n) in the film acts and the Blender shot scripts, plus the cue phrases
held in arrays (limits, ai_rules, ai_loop), must resolve against film/src/timing.json."""
import glob, json, os, re
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(HERE, "film", "src", "timing.json"), encoding="utf-8"))
norm = lambda x: re.sub(r"[^a-z0-9']", "", x.lower()).replace("'", "")

def has(scene, phrase, nth=0):
    if scene not in T: return False
    w = [norm(x["w"]) for x in T[scene]["words"]]
    tg = [norm(x) for x in phrase.split() if norm(x)]
    k = 0
    for i in range(len(w) - len(tg) + 1):
        if w[i:i + len(tg)] == tg:
            if k == nth: return True
            k += 1
    return False

files = glob.glob(os.path.join(HERE, "film", "src", "**", "*.tsx"), recursive=True) + glob.glob(os.path.join(HERE, "blender", "shot_*.py"))
bad, n = [], 0
for f in files:
    src = open(f, encoding="utf-8").read()
    for m in re.finditer(r'\bcue\("(\w+)",\s*"([^"]+)"(?:,\s*(\d+))?\)', src):
        n += 1
        if not has(m.group(1), m.group(2), int(m.group(3) or 0)):
            bad.append((os.path.relpath(f, HERE), src[:m.start()].count("\n") + 1, m.group(1), m.group(2)))
# arrays whose first string is a cue phrase for one scene
ARRAYS = {"ActHonest.tsx": ("LIMITS", "limits"), "ActAgents.tsx": ("RULES", "ai_rules")}
for fn, (arr, scene) in ARRAYS.items():
    src = open(os.path.join(HERE, "film", "src", "acts", fn), encoding="utf-8").read()
    body = src[src.index(f"const {arr}"):]; body = body[:body.index("];")]
    for ph in re.findall(r'\[\s*"([^"]+)"', body):
        n += 1
        if not has(scene, ph): bad.append((fn, arr, scene, ph))
src = open(os.path.join(HERE, "film", "src", "acts", "ActAgents.tsx"), encoding="utf-8").read()
body = src[src.index("const NODES"):]; body = body[:body.index("]];") + 2]
for ph in re.findall(r'\[\s*"([^"]+)"', body):
    n += 1
    if not has("ai_loop", ph): bad.append(("ActAgents.tsx", "NODES", "ai_loop", ph))
print(f"checked {n} cues")
for b in bad: print("UNRESOLVED", b)
print("ALL OK" if not bad else f"{len(bad)} unresolved")
