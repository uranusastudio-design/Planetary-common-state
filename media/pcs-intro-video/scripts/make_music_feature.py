"""Original 4-minute soundtrack for the PCS feature video (src/PcsFeature.jsx).

120 BPM: one beat = 0.5 s = 15 frames, one bar = 2 s. Section boundaries match
the chapter starts in src/content.js. numpy only.

Usage: python3 scripts/make_music_feature.py public/music-feature.wav
"""
import sys
import wave

import numpy as np

SR = 44100
DUR = 240.0
BEAT = 0.5
N = int(SR * DUR)
rng = np.random.default_rng(11)

PROG = {
    'A': [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]],  # Am F C G
    'B': [[53, 57, 60, 65], [55, 59, 62, 67], [52, 55, 59, 64], [57, 60, 64, 69]],  # F G Em Am
    'C': [[50, 53, 57, 62], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]],  # Dm Am F G
    'hold': [[57, 60, 64, 69]],
    'end': [[57, 60, 64, 69]],
}

# (start, end, progression, level). level: 0 pad, 1 +arp, 1.5 +light drums, 2 full.
SECTIONS = [
    (0, 12, 'A', 0),
    (12, 36, 'A', 1),
    (36, 84, 'A', 2),     # chapter 1: engine
    (84, 124, 'B', 1.5),  # chapter 2: projections
    (124, 164, 'B', 2),   # chapter 3: observations
    (164, 176, 'hold', 0),  # principles: three impacts
    (176, 196, 'C', 1),   # validation
    (196, 228, 'A', 2),   # chapter 5: roadmap
    (228, 240, 'end', 0),  # outro
]
HITS = [36, 84, 124, 164, 166, 168, 196, 228]
RISERS = [36, 84, 124, 164, 196, 228]


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def tone(freq, length, harmonics=6, rolloff=1.6, detune=0.0):
    tt = np.arange(int(SR * length)) / SR
    out = np.zeros_like(tt)
    for k in range(1, harmonics + 1):
        out += np.sin(2 * np.pi * freq * k * (1 + detune) * tt) / k**rolloff
    return out


def env(length, a, r):
    n = int(SR * length)
    e = np.ones(n)
    na, nr = max(1, int(SR * a)), max(1, int(SR * r))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


L = np.zeros(N)
R = np.zeros(N)


def place(sig, start, pan=0.0):
    i = int(start * SR)
    j = min(N, i + len(sig))
    if i < N:
        L[i:j] += sig[: j - i] * (1 - pan)
        R[i:j] += sig[: j - i] * (1 + pan)


def chord_at(t):
    for s, e, p, _ in SECTIONS:
        if s <= t < e:
            prog = PROG[p]
            return prog[int((t - s) // 4) % len(prog)]
    return PROG['end'][0]


def level_at(t):
    for s, e, _, lv in SECTIONS:
        if s <= t < e:
            return lv
    return 0


# Pad: one chord per 4 s, overlapping fades; stereo detune for width.
t = 0.0
while t < 228:
    notes = chord_at(t)
    length = 4.6
    e = env(length, 1.5 if t == 0 else 0.6, 0.8)
    for n in notes + [notes[0] - 12]:
        i = int(t * SR)
        sl = tone(hz(n), length, detune=-0.002) * e * 0.05
        sr = tone(hz(n), length, detune=0.002) * e * 0.05
        j = min(N, i + len(sl))
        L[i:j] += sl[: j - i]
        R[i:j] += sr[: j - i]
    t += 4.0

# Final chord rings out.
e = env(12.0, 0.05, 9.0)
for n in [45, 57, 60, 64, 69, 76]:
    place(tone(hz(n), 12.0) * e * 0.055, 228)
for n in (81, 84, 88):
    place(tone(hz(n), 6.0, harmonics=2) * env(6.0, 0.05, 5.0) * 0.03, 228.05, 0.2)

# Arpeggio: 8th notes while level >= 1.
pattern = [0, 1, 2, 3, 2, 1, 3, 2]
step = BEAT / 2
k = 0
t = 12.0
while t < 228 - 1e-9:
    if level_at(t) >= 1:
        n = chord_at(t)[pattern[k % 8]] + 12
        length = 0.45
        sig = 0.06 * np.exp(-np.arange(int(SR * length)) / (SR * 0.09)) * tone(hz(n), length, 4, 2.2)
        place(sig, t, 0.35 if k % 2 else -0.35)
    t += step
    k += 1


def kick():
    tt = np.arange(int(SR * 0.35)) / SR
    f = 45 + 75 * np.exp(-tt * 28)
    return 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9)


def hat():
    nz = np.diff(rng.standard_normal(int(SR * 0.06)), prepend=0)
    return 0.03 * nz * np.exp(-np.arange(len(nz)) / (SR * 0.012))


def bass(note):
    length = 0.42
    return 0.16 * tone(hz(note), length, 3, 1.2) * env(length, 0.01, 0.15)


t = 12.0
beat_i = 0
while t < 228 - 1e-9:
    lv = level_at(t)
    if lv >= 2:
        place(kick(), t)
        place(bass(chord_at(t)[0] - 24), t)
        place(bass(chord_at(t)[0] - 12), t + BEAT / 2)
    elif lv >= 1.5 and beat_i % 2 == 0:
        place(kick(), t)
    if lv >= 1.5:
        place(hat(), t + BEAT / 2, 0.2)
    t += BEAT
    beat_i += 1


def riser(length=1.5):
    n = int(SR * length)
    noise = rng.standard_normal(n)
    out = np.empty(n)
    acc = 0.0
    alphas = np.linspace(0.02, 0.6, n)
    for idx in range(n):
        acc += alphas[idx] * (noise[idx] - acc)
        out[idx] = acc
    return 0.11 * out * np.linspace(0, 1, n) ** 2


def impact():
    tt = np.arange(int(SR * 1.6)) / SR
    boom = np.sin(2 * np.pi * (38 + 60 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 3.5)
    return 0.55 * boom + 0.1 * rng.standard_normal(len(tt)) * np.exp(-tt * 40)


for h in RISERS:
    place(riser(), h - 1.5)
for h in HITS:
    place(impact(), h)


def reverb(x, seconds=2.2, mix=0.28):
    n = int(SR * seconds)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    ir /= np.sqrt(np.sum(ir**2))
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    return (1 - mix) * x + mix * wet


L, R = reverb(L), reverb(R)
fade = np.ones(N)
fade[: int(SR * 0.3)] = np.linspace(0, 1, int(SR * 0.3))
fade[-int(SR * 4) :] = np.linspace(1, 0, int(SR * 4)) ** 1.5
st = np.tanh(np.stack([L, R], 1) * fade[:, None] * 1.4)
st *= 0.89 / np.max(np.abs(st))

with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'music-feature.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
