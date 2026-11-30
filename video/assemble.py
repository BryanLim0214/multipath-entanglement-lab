"""Assemble and check the explainer film.
1) join the act renders  2) add the -16 LUFS mix  3) a burned-in caption copy  4) checks: runtime, loudness,
static spans, black frames, and a speech-recognition word match against the script.
Usage: python tools/export_timeline.py && python build_audio.py && python build_captions.py && python assemble.py"""
import difflib, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "film", "out")
FIN = os.path.join(OUT, "final")
DELIV = os.path.join(HERE, "deliverables")
os.makedirs(DELIV, exist_ok=True)
TL = json.load(open(os.path.join(OUT, "timeline.json")))
ACTS = [a["id"] for a in TL["acts"]]
NAME = "Multipath_entanglement_explainer"

def run(cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)

with open(os.path.join(FIN, "list.txt"), "w") as f:
    for a in ACTS:
        f.write(f"file 'act_{a}.mp4'\n")
r = run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "video.mp4"], cwd=FIN)
assert r.returncode == 0, r.stderr
clean = os.path.join(DELIV, f"{NAME}.mp4")
r = run(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(FIN, "video.mp4"), "-i", os.path.join(OUT, "mix.wav"),
         "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart",
         "-metadata", "title=Two weak routes: a multipath entanglement explainer (UTPB quantum networks final project)", clean])
assert r.returncode == 0, r.stderr
for ext in ["vtt", "srt"]:
    shutil.copy(os.path.join(OUT, f"captions.{ext}"), os.path.join(DELIV, f"{NAME}.{ext}"))
shutil.copy(os.path.join(OUT, "captions.ass"), os.path.join(FIN, "captions.ass"))
shutil.copytree(os.path.join(HERE, "film", "public", "fonts"), os.path.join(FIN, "fonts"), dirs_exist_ok=True)
capd = os.path.join(DELIV, f"{NAME}_captioned.mp4")
r = run(["ffmpeg", "-y", "-v", "error", "-i", clean, "-vf", "ass=captions.ass:fontsdir=fonts", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
         "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", capd], cwd=FIN)
assert r.returncode == 0, r.stderr

report = []
dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clean]).stdout)
report.append(f"runtime {dur:.2f}s ({int(dur // 60)}:{dur % 60:05.2f}), cap 11:00: {'PASS' if dur <= 660 else 'FAIL'}")
e = run(["ffmpeg", "-hide_banner", "-nostats", "-i", clean, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]; P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1]
report.append(f"loudness {I} LUFS, true peak {P} dBFS, rule -16 +-1 / <= -1: {'PASS' if abs(float(I) + 16) <= 1 and float(P) <= -1 else 'FAIL'}")
fz = run(["ffmpeg", "-hide_banner", "-nostats", "-i", clean, "-vf", "freezedetect=n=0.002:d=6", "-map", "0:v", "-f", "null", "-"]).stderr
fr = re.findall(r"freeze_start: ([\d.]+)", fz)
report.append(f"static spans > 6 s: {len(fr)} at {fr[:8]}")
bk = run(["ffmpeg", "-hide_banner", "-nostats", "-i", clean, "-vf", "blackdetect=d=0.1:pix_th=0.05", "-map", "0:v", "-f", "null", "-"]).stderr
bl = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bk)
report.append(f"black runs > 0.1 s: {len(bl)} {bl[:6]}")

sys.path.insert(0, HERE)
from script import SCENES
norm = lambda s: re.sub(r"[^a-z0-9 ]", " ", s.lower().replace("-", " ")).split()
import torch, whisper
m = whisper.load_model("medium.en", device="cuda" if torch.cuda.is_available() else "cpu")
res = m.transcribe(clean, language="en", temperature=0.0, condition_on_previous_text=True,
                   initial_prompt="QuNetSim, Halder, Matus, Fettweis, Claude Code, Anthropic, Codex, OpenAI, entangled pairs, swap")
a, b = norm(" ".join(s["text"] for s in SCENES)), norm(res["text"])
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
ops = [o for o in sm.get_opcodes() if o[0] != "equal"]
errs = sum(max(i2 - i1, j2 - j1) for _, i1, i2, j1, j2 in ops)
report.append(f"speech-recognition word error vs script: {100 * errs / len(a):.1f}% ({errs}/{len(a)})")
report.append("differences: " + "; ".join(f"'{' '.join(a[i1:i2])}'->'{' '.join(b[j1:j2])}'" for _, i1, i2, j1, j2 in ops[:40]))
txt = "\n".join(report)
open(os.path.join(DELIV, "QA_report.txt"), "w", encoding="utf-8").write(txt)
print(txt)
