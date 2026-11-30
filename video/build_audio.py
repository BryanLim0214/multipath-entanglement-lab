"""Final audio mix for the film: the narration (scene wavs placed on the film timeline), the original score
(score.py), and foley-style effects synced to what is on screen (coin tosses, the die, stamps, cards, the padlock,
sand), with two-stage voice ducking (music >= 18.5 dB under speech) and EBU R128 loudness (-16 LUFS, -1.5 dBTP).

Usage: python tools/export_timeline.py && python build_audio.py  -> film/out/mix.wav (48 kHz stereo), mix_report.txt
"""
import json, os, re, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.join(HERE, "film")
SR = 48000
TL = json.load(open(os.path.join(FILM, "out", "timeline.json")))
TIM = json.load(open(os.path.join(FILM, "src", "timing.json"), encoding="utf-8"))
SC = {s["id"]: s for s in TL["scenes"]}
TOTAL = TL["total"]
N = int(TOTAL * SR) + SR
rng = np.random.default_rng(20261130)
norm = lambda x: re.sub(r"[^a-z0-9']", "", x.lower()).replace("'", "")


def cue(sid, phrase, nth=0):
    words = TIM[sid]["words"]; target = [norm(w) for w in phrase.split() if norm(w)]
    k = 0
    for i in range(len(words) - len(target) + 1):
        if all(norm(words[i + j]["w"]) == target[j] for j in range(len(target))):
            if k == nth:
                return SC[sid]["vo"] + words[i]["s"]
            k += 1
    raise KeyError(f"{sid}: {phrase}")


def load_mono(path):
    y, sr = sf.read(path)
    if y.ndim > 1: y = y.mean(1)
    if sr == 44100: y = resample_poly(y, 160, 147)
    elif sr != SR: raise ValueError(f"unexpected rate {sr} in {path}")
    return y.astype(np.float64)


def movavg(x, k):
    c = np.cumsum(np.concatenate([[0.0], x]))
    out = (c[k:] - c[:-k]) / k
    pad = len(x) - len(out)
    return np.concatenate([np.full(pad // 2, out[0]), out, np.full(pad - pad // 2, out[-1])])


def envelope(x, att=0.05, rel=0.4):
    hop = SR // 100
    e = np.sqrt(np.maximum(movavg(x ** 2, hop), 0))
    step = 48; dec = e[::step]; o = np.zeros_like(dec)
    a2, r2 = np.exp(-step / (att * SR)), np.exp(-step / (rel * SR)); v = 0.0
    for i, x_ in enumerate(dec):
        v = a2 * v + (1 - a2) * x_ if x_ > v else r2 * v + (1 - r2) * x_
        o[i] = v
    return np.interp(np.arange(len(e)), np.arange(len(dec)) * step, o)


# ---------------- narration ----------------
vo = np.zeros(N)
for s in TL["scenes"]:
    y = load_mono(os.path.join(HERE, "vo", f"scene_{s['id']}.wav"))
    a = int(s["vo"] * SR); vo[a:a + len(y)] += y[: max(0, N - a)]
speech = envelope(vo, att=0.05, rel=1.3)
speaking = np.clip(speech / (np.percentile(speech[speech > 1e-4], 50) * 0.5), 0, 1)

# ---------------- score ----------------
from score import make_score
motif_times = [cue("title", "Stick around"), cue("chain", "Its weakest link"), cue("callback", "yes") + 0.1, SC["thanks"]["vo"] + 0.3]
score_st = make_score(TL["acts"], TOTAL, motif_times)
score_st = np.pad(score_st, ((0, max(0, N - len(score_st))), (0, 0)))[:N]

# ---------------- foley-style effects (synthesised, nothing sampled) ----------------
sfx = np.zeros((N, 2))
def place(x, at, gain, pan=0.5):
    a = int(at * SR)
    if a < 0 or a >= N: return
    m = min(len(x), N - a)
    sfx[a:a + m, 0] += gain * x[:m] * np.sqrt(1 - pan); sfx[a:a + m, 1] += gain * x[:m] * np.sqrt(pan)

def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x)
def nz(n): return rng.standard_normal(n)
def T(d): return np.arange(int(d * SR)) / SR

def ring(f0, d, ratios, decays, amps):
    t = T(d); y = sum(a * np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6.28)) * np.exp(-t * k) for r, k, a in zip(ratios, decays, amps))
    return y / (np.max(np.abs(y)) + 1e-9)

def coin_flick():          # thumb flick: a click, then the spinning coin's ring
    t = T(0.6)
    click = bp(nz(len(t)), 2500, 9000) * np.exp(-t * 300)
    ringing = ring(3150, 0.6, [1, 2.32, 3.86, 5.41], [7, 10, 14, 18], [1, .5, .35, .2]) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t))
    return 0.8 * click / (np.max(np.abs(click)) + 1e-9) + 0.5 * ringing

def coin_land():           # coin lands on wood: a knock, two small bounces, a short ring
    out = np.zeros(int(0.7 * SR))
    for k, (dt, g) in enumerate([(0.0, 1.0), (0.09, 0.45), (0.15, 0.2)]):
        t = T(0.25)
        knock = bp(nz(len(t)), 600, 3500) * np.exp(-t * 90) + 0.6 * np.sin(2 * np.pi * 260 * t) * np.exp(-t * 40)
        r = ring(2950 + 80 * k, 0.25, [1, 2.4, 3.9], [16, 22, 30], [1, .4, .25])
        y = (0.7 * knock / (np.max(np.abs(knock)) + 1e-9) + 0.45 * r) * g
        a = int(dt * SR); out[a:a + len(y)] += y[: len(out) - a]
    return out

def clink():               # a coin set on the stack
    t = T(0.3); return ring(3400, 0.3, [1, 2.3, 3.9], [20, 28, 35], [1, .4, .2]) * np.exp(-t * 6)

def die_roll():            # a wooden-feeling die tumbling: knocks that slow down
    out = np.zeros(int(1.4 * SR)); at = 0.0
    for k in range(9):
        t = T(0.12)
        f0 = 380 + 140 * rng.uniform()
        knock = (bp(nz(len(t)), 800, 5000) * np.exp(-t * 160) + 1.4 * np.sin(2 * np.pi * f0 * t) * np.exp(-t * 55))
        g = 1.0 if k in (0, 3) else 0.55 * (0.88 ** k)
        a = int(at * SR); out[a:a + len(t)] += g * knock / (np.max(np.abs(knock)) + 1e-9)
        at += 0.16 * (0.82 ** k) + 0.02
    return out

def stamp():               # rubber stamp: a low thud and a paper slap
    t = T(0.5)
    thud = np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 14)
    slap = bp(nz(len(t)), 900, 6000) * np.exp(-t * 60)
    return thud + 0.55 * slap / (np.max(np.abs(slap)) + 1e-9)

def card():                # a card dealt: an air swish, then a soft slap on wood
    t = T(0.45)
    sw = bp(nz(len(t)), 2000, 8000) * np.sin(np.pi * np.clip(t / 0.25, 0, 1)) ** 2
    slap = np.zeros(len(t)); s0 = int(0.24 * SR); ts = t[: len(t) - s0]
    slap[s0:] = bp(nz(len(ts)), 400, 4000) * np.exp(-ts * 70)
    return 0.35 * sw / (np.max(np.abs(sw)) + 1e-9) + slap / (np.max(np.abs(slap)) + 1e-9)

def lock_click(opening=False):  # padlock: two metal clicks, a short brass ring
    out = np.zeros(int(0.5 * SR))
    for dt, g in ((0.0, 1.0), (0.06 if opening else 0.035, 0.7)):
        t = T(0.2); y = bp(nz(len(t)), 2500, 10000) * np.exp(-t * 220) + 0.3 * ring(1850, 0.2, [1, 2.7], [25, 35], [1, .5])
        a = int(dt * SR); out[a:a + len(y)] += g * y
    return out / (np.max(np.abs(out)) + 1e-9)

def sand(d):               # an hourglass trickle
    t = T(d); y = bp(nz(len(t)), 3000, 9000) * (0.6 + 0.4 * rng.uniform(size=len(t)) ** 8)
    return y / (np.max(np.abs(y)) + 1e-9) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)

def whoosh(d=0.9):
    t = T(d); n = len(t); x = nz(n)
    lo, hi = bp(x, 300, 900), bp(x, 800, 2400); k = (t / d) ** 0.8
    y = lo * (1 - k) + hi * k
    return y * np.sin(np.pi * t / d) ** 2 / (np.max(np.abs(y)) + 1e-9)

def chime(f=880, d=1.6):
    t = T(d)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t) + 0.25 * np.sin(2 * np.pi * f * 3.02 * t)) * np.exp(-t * 3.2) / 1.75

def low_hit(d=1.2):
    t = T(d); return np.sin(2 * np.pi * (48 + 40 * np.exp(-t * 12)) * t) * np.exp(-t * 3.5)

def riser(d=2.0):
    t = T(d)
    x = sosfilt(butter(2, 900, "highpass", fs=SR, output="sos"), nz(len(t))) * (t / d) ** 2
    y = x / (np.max(np.abs(x)) + 1e-9) + 0.3 * np.sin(2 * np.pi * (220 + 440 * (t / d) ** 2) * t) * (t / d) ** 2
    return y / np.max(np.abs(y))

F = 1 / 30
events = []   # (name, sound, time, gain, pan)
# chapter cards
for act in TL["acts"][1:]:
    events.append(("whoosh", whoosh(), act["start"] - 0.1, 0.16, 0.5))
# the cold open: the stack appears, four tosses (launch 24/20/20/18 frames before landing), the stamp, the sand
for k in range(6):
    events.append(("clink", clink(), cue("hook", "six tries") + (2 * k + 5) * F, 0.10, 0.55))
for i, (w, nth) in enumerate([("Heads,", 0), ("Tails,", 0), ("Tails.", 0), ("Tails", 1)]):
    land = cue("hook", w, nth); launch = land - (24 if i == 0 else 20 if i < 3 else 18) * F
    events.append(("coin_flick", coin_flick(), launch, 0.20, 0.45))
    events.append(("coin_land", coin_land(), land, 0.30, 0.4 + 0.08 * i))
d_sand = cue("hook", "runs out") - cue("hook", "clock stops")
events.append(("sand", sand(d_sand), cue("hook", "clock stops"), 0.035, 0.75))
events.append(("stamp", stamp(), cue("hook", "turned away"), 0.42, 0.6))
# the die
events.append(("die_roll", die_roll(), cue("seed", "This die") - 0.3 + 12 * F, 0.32, 0.5))
# the padlock (2D) and our rule
events.append(("lock", lock_click(), cue("lock", "padlock"), 0.22, 0.55))
events.append(("unlock", lock_click(True), cue("predict", "open the padlock") + 0.15, 0.22, 0.55))
# results
events += [("chime", chime(880), cue("resultA", "forty-eight"), 0.10, 0.5),
           ("chime", chime(988), cue("simwin", "ninety-eight"), 0.10, 0.5),
           ("low_hit", low_hit(), cue("simloss", "twenty-eight"), 0.30, 0.5),
           ("chime", chime(880), cue("resultC", "to twenty-five"), 0.10, 0.5),
           ("riser", riser(2.0), cue("resultC", "fell to nine") - 2.0, 0.08, 0.5),
           ("chime", chime(1175), cue("resultC", "fell to nine"), 0.12, 0.5)]
# the agent cards (Blender shot "cards": each lands on its cue), the rejection stamp, the callback SERVED stamp
for name, at, pan in (("lead", cue("ai_team", "Claude Code"), 0.5), ("builder", cue("ai_team", "three helpers"), 0.3),
                      ("reviewer", cue("ai_team", "three helpers") + 0.25, 0.5), ("showrunner", cue("ai_team", "three helpers") + 0.5, 0.7),
                      ("codex", cue("ai_team", "And Codex"), 0.85)):
    events.append(("card", card(), at - 0.24, 0.20, pan))
events.append(("stamp", stamp(), cue("ai_reject", "rejected the plan"), 0.40, 0.4))
events.append(("stamp", stamp(), cue("callback", "chance:"), 0.40, 0.65))
for at, g in ((cue("callback", "one pair on each"), 0.12), (cue("callback", "one pair on each") + 0.4, 0.10)):
    events.append(("chime", chime(1318), at, g, 0.5))
for _, x, at, g, pan in events:
    place(x, at, g, pan)

# ---------------- mix ----------------
def db(x): return 10 ** (x / 20)
vo_rms = np.sqrt(np.mean(vo[np.abs(vo) > 1e-4] ** 2))
dense = np.zeros(N)
for sid in ["tries", "swap", "chain", "toy", "checks", "resultA", "simloss", "lock", "resultC", "ai_rules", "ai_reject"]:
    s = SC[sid]; dense[int(s["vo"] * SR):int((s["vo"] + s["dur"]) * SR)] = 1
dense = movavg(dense, SR)
mus_mono = score_st.mean(1)
spk = speaking > 0.6
base = vo_rms / (np.sqrt(np.mean(mus_mono[spk] ** 2)) + 1e-9) * db(-11)
music_gain = base * (1 - speaking * (1 - db(-10))) * (1 - dense * (1 - db(-3)))
fade = np.minimum(1, np.arange(N) / (1.5 * SR)) * np.minimum(1, (N - np.arange(N)) / (4.0 * SR))
pre = mus_mono * music_gain * fade
sp_lvl = np.sqrt(np.maximum(movavg(vo ** 2, SR), 1e-12))
mu_lvl = np.sqrt(np.maximum(movavg(pre ** 2, SR), 1e-12))
limit = sp_lvl * db(-19.5)
active = movavg((np.abs(vo) > vo_rms * 0.05).astype(float), SR) > 0.15
corr = movavg(np.where(active & (mu_lvl > limit), limit / mu_lvl, 1.0), SR // 4)
music_gain = music_gain * corr
# a breath of near-silence before the big reveals, then the line lands
tt = np.arange(N) / SR
for rv in [cue("chain", "Its weakest link"), cue("resultC", "Then the surprise"), cue("callback", "yes")]:
    dip = np.clip((tt - (rv - 1.3)) / 0.5, 0, 1) * (1 - np.clip((tt - rv) / 0.35, 0, 1))
    music_gain = music_gain * (1 - 0.9 * dip)
mL, mR = score_st[:, 0] * music_gain * fade, score_st[:, 1] * music_gain * fade
music = 0.5 * (mL + mR)
sfx_g = vo_rms * 2.6
L = vo + mL + sfx[:, 0] * sfx_g
R = vo + mR + sfx[:, 1] * sfx_g
os.makedirs(os.path.join(FILM, "out"), exist_ok=True)
raw = os.path.join(FILM, "out", "mix_raw.wav")
sf.write(raw, np.stack([L, R], 1).astype(np.float32), SR, subtype="FLOAT")

win = 3 * SR; ratios = []
for i in range(0, N - win, win):
    v, m = vo[i:i + win], music[i:i + win]
    vr, mr = np.sqrt(np.mean(v ** 2)), np.sqrt(np.mean(m ** 2))
    if np.mean(np.abs(v) > vo_rms * 0.05) > 0.5 and vr > 0.3 * vo_rms and mr > 0:
        ratios.append(20 * np.log10(vr / mr))
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", raw, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True)
m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
ln = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
out = os.path.join(FILM, "out", "mix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
r2 = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", out, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True)
m2 = json.loads(r2.stderr[r2.stderr.rindex("{"):r2.stderr.rindex("}") + 1])
rep = (f"duration {TOTAL:.2f}s\nloudness {m2['input_i']} LUFS, true peak {m2['input_tp']} dBTP\n"
       f"speech-over-music (3 s windows while speaking): min {min(ratios):.1f} dB, median {np.median(ratios):.1f} dB\n"
       f"effects: {len(events)}\n")
open(os.path.join(FILM, "out", "mix_report.txt"), "w").write(rep)
print(rep)
