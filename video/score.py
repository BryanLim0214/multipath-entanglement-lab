"""Original score for the STS film (no stock music). 84 BPM, D major / B minor.
Layers per act: wavetable pad, Karplus-Strong plucked arpeggios, sub bass, soft shaker, and a recurring
four-note FM-bell "sketch motif" on story beats. Returns a stereo float array at 48 kHz."""
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve

SR = 48000
BPM = 84.0
BEAT = 60.0 / BPM
rng = np.random.default_rng(84)

def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)

# band-limited saw wavetable (one cycle)
_TL = 4096
_ph = np.arange(_TL) / _TL
_SAW = sum(np.sin(2 * np.pi * k * _ph) / k for k in range(1, 24)) * (2 / np.pi)

def wt_tone(f, n, detune=0.0):
    phase = (np.arange(n) * (f * (1 + detune)) / SR + rng.uniform()) % 1.0
    return np.interp(phase * _TL, np.arange(_TL), _SAW)

def env_adsr(n, a=1.2, r=1.4):
    i = np.arange(n) / SR
    e = np.minimum(1, i / a) * np.minimum(1, (n / SR - i) / r)
    return np.clip(e, 0, 1)

def pad(chord, dur, cutoff=1300):
    n = int(dur * SR)
    x = np.zeros(n)
    for m in chord:
        x += wt_tone(hz(m), n, -0.004) + wt_tone(hz(m), n, 0.004)
    x = sosfilt(butter(2, cutoff, "lowpass", fs=SR, output="sos"), x)
    return x * env_adsr(n) / (2 * len(chord))

def pluck(f, dur=1.6, bright=0.5, decay=0.996):
    """Karplus-Strong plucked string via a recursive comb filter (vectorized with lfilter)."""
    n = int(dur * SR)
    N = max(2, int(round(SR / f)))
    burst = rng.uniform(-1, 1, N)
    burst = lfilter([bright, 1 - bright], [1], burst)          # soften the attack
    x = np.zeros(n); x[:N] = burst
    a = np.zeros(N + 2); a[0] = 1; a[N] = -0.5 * decay; a[N + 1] = -0.5 * decay
    y = lfilter([1], a, x)
    y = sosfilt(butter(1, 3200, "lowpass", fs=SR, output="sos"), y)
    fade = np.minimum(1, (n - np.arange(n)) / (0.08 * SR))
    return y * fade / (np.max(np.abs(y)) + 1e-9)

def sub(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t) * env_adsr(n, 0.4, 0.8)

def shaker():
    n = int(0.09 * SR); t = np.arange(n) / SR
    x = sosfilt(butter(2, [5000, 11000], "bandpass", fs=SR, output="sos"), rng.standard_normal(n))
    return x * np.exp(-t * 55) / 3

def bell(f, dur=2.4):
    n = int(dur * SR); t = np.arange(n) / SR
    idx = 2.2 * np.exp(-t * 3.0)
    return np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t * 1.8)

# chord progressions (MIDI), one chord per 2 bars
PROG = {   # chord progressions (MIDI), one chord per 2 bars
    "open":   [[38, 50, 53, 57, 60], [34, 46, 53, 57, 62], [36, 48, 52, 55, 62], [33, 45, 52, 57, 61]],     # Dm9 Bb Cadd9 A7sus: suspense
    "parts":  [[41, 53, 57, 60, 64], [38, 50, 53, 57, 60], [34, 46, 50, 53, 57], [36, 48, 52, 55, 60]],     # Fmaj7 Dm7 Bbmaj7 C: curious
    "split":  [[38, 50, 53, 57, 62], [41, 53, 57, 60, 65], [34, 46, 50, 53, 58], [36, 48, 55, 60, 64]],     # Dm F Bb C: the idea builds
    "partA":  [[41, 53, 57, 60, 64], [36, 48, 55, 60, 62], [38, 50, 53, 57, 60], [34, 46, 53, 57, 62]],     # F C Dm7 Bbmaj7: steady work
    "partB":  [[33, 45, 52, 57, 60], [38, 50, 53, 57, 62], [29, 41, 48, 53, 57], [31, 43, 50, 55, 58]],     # Am Dm F Gm: cooler, a twist
    "partC":  [[34, 46, 50, 53, 57], [36, 48, 52, 55, 60], [38, 50, 53, 57, 60], [41, 53, 57, 60, 65]],     # Bb C Dm7 F: rising
    "honest": [[34, 46, 53, 57, 62], [41, 53, 57, 60, 64], [34, 46, 53, 57, 62], [36, 48, 52, 55, 60]],     # quiet
    "agents": [[41, 53, 57, 60, 64], [38, 50, 53, 57, 60], [34, 46, 50, 53, 57], [36, 48, 52, 55, 62]],     # bright, rhythmic
    "end":    [[34, 46, 50, 53, 57], [36, 48, 52, 55, 60], [41, 53, 57, 60, 64], [41, 53, 57, 60, 64]],     # Bb C F F: resolve
}
FEEL = {  # pad gain, pluck: (gain, steps per beat), sub gain, shaker gain, pad cutoff
    "open":   (1.0, (0.00, 0), 0.30, 0.00, 800),
    "parts":  (0.75, (0.20, 2), 0.0, 0.00, 1200),
    "split":  (0.7, (0.24, 2), 0.20, 0.04, 1400),
    "partA":  (0.7, (0.24, 2), 0.30, 0.06, 1500),
    "partB":  (0.8, (0.18, 1), 0.25, 0.00, 1100),
    "partC":  (0.7, (0.26, 2), 0.35, 0.06, 1600),
    "honest": (0.9, (0.00, 0), 0.0, 0.00, 900),
    "agents": (0.7, (0.28, 2), 0.40, 0.08, 1800),
    "end":    (0.9, (0.18, 1), 0.30, 0.00, 1300),
}
MOTIF = [69, 74, 72, 77]   # A4 D5 C5 F5: the "request nine" motif

def make_score(acts, total, motif_times):
    n = int(total * SR) + SR
    L = np.zeros(n); R = np.zeros(n)
    bar = 4 * BEAT
    for act in acts:
        aid, a0, a1 = act["id"], act["start"], act["end"]
        pg, (plg, steps), sg, shg, cut = FEEL[aid]
        prog = PROG[aid]
        t, k = a0, 0
        while t < a1:
            chord = prog[k % len(prog)]
            dur = 2 * bar + 1.5
            seg = pad(chord, dur, cut) * pg
            i0 = int(t * SR); i1 = min(n, i0 + len(seg))
            L[i0:i1] += seg[: i1 - i0] * 0.9; R[i0:i1] += np.roll(seg, 300)[: i1 - i0] * 0.9
            if sg > 0:
                b = sub(hz(chord[0] - 12 if chord[0] > 40 else chord[0]), 2 * bar + 0.5) * sg
                L[i0:i0 + len(b)] += b[: max(0, n - i0)]; R[i0:i0 + len(b)] += b[: max(0, n - i0)]
            if plg > 0:
                tones = sorted(chord[1:]) + [chord[2] + 12]
                pattern = [0, 2, 1, 3, 2, 4, 1, 3]
                for s in range(int(2 * 4 * steps)):
                    ts = t + s * BEAT / steps
                    if ts >= a1 - 0.3: break
                    m = tones[pattern[s % len(pattern)] % len(tones)] + 12
                    vel = 0.7 + 0.3 * ((s * 37) % 7) / 6
                    p = pluck(hz(m), 1.8, 0.45) * plg * vel
                    j0 = int(ts * SR); j1 = min(n, j0 + len(p))
                    pan = 0.5 + 0.35 * np.sin(s * 1.3)
                    L[j0:j1] += p[: j1 - j0] * (1 - pan); R[j0:j1] += p[: j1 - j0] * pan
            if shg > 0:
                for s in range(16):
                    ts = t + (s + 0.5) * BEAT / 2
                    if ts >= a1: break
                    h = shaker() * shg * (1.0 if s % 2 else 0.6)
                    j0 = int(ts * SR); j1 = min(n, j0 + len(h))
                    L[j0:j1] += h[: j1 - j0] * 0.8; R[j0:j1] += h[: j1 - j0]
            t += 2 * bar; k += 1
    # the motif on story beats
    for mt in motif_times:
        for i, m in enumerate(MOTIF):
            b = bell(hz(m)) * 0.22
            j0 = int((mt + i * BEAT / 2) * SR); j1 = min(n, j0 + len(b))
            if j0 < 0 or j0 >= n: continue
            L[j0:j1] += b[: j1 - j0] * (0.6 + 0.1 * i); R[j0:j1] += b[: j1 - j0] * (0.9 - 0.1 * i)
    # stereo reverb (synthetic hall)
    m = int(2.6 * SR); tt = np.arange(m) / SR
    irL = rng.standard_normal(m) * np.exp(-tt / 0.75); irR = rng.standard_normal(m) * np.exp(-tt / 0.75)
    irL /= np.abs(irL).sum() / 25; irR /= np.abs(irR).sum() / 25
    L = 0.72 * L + 0.28 * fftconvolve(L, irL)[:n]
    R = 0.72 * R + 0.28 * fftconvolve(R, irR)[:n]
    hp = butter(2, 45, "highpass", fs=SR, output="sos")
    L, R = sosfilt(hp, L), sosfilt(hp, R)
    peak = max(np.max(np.abs(L)), np.max(np.abs(R))) + 1e-9
    return np.stack([L / peak, R / peak], 1)
