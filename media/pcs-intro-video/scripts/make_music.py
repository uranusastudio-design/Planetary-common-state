"""Synthesise the original soundtrack for the PCS intro video.

120 BPM (one beat = 0.5 s = 15 video frames at 30 fps), 28 seconds.
Cues are aligned with the scene boundaries in src/PcsIntro.jsx:
  0-5 s   pad swells in (title)
  5-10 s  arpeggio enters (tagline)
  10-22 s kick + hats drive the engine and data scenes
  22/23/24 s three impacts for the three principles
  25-28 s final chord rings out (outro)

Usage: python3 scripts/make_music.py public/music.wav
"""
import sys
import wave

import numpy as np

SR = 44100
DUR = 28.0
BEAT = 0.5
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)


def hz(note):
    """MIDI note number to frequency."""
    return 440.0 * 2 ** ((note - 69) / 12)


def tone(freq, length, harmonics=6, rolloff=1.6, detune=0.0):
    """Soft additive tone: harmonics fall off as 1/k^rolloff."""
    tt = np.arange(int(SR * length)) / SR
    out = np.zeros_like(tt)
    for k in range(1, harmonics + 1):
        out += np.sin(2 * np.pi * freq * k * (1 + detune) * tt) / k**rolloff
    return out


def place(buf, sig, start):
    i = int(start * SR)
    j = min(len(buf), i + len(sig))
    if i < len(buf):
        buf[i:j] += sig[: j - i]


def adsr(length, a, r):
    n = int(SR * length)
    env = np.ones(n)
    na, nr = int(SR * a), int(SR * r)
    env[:na] = np.linspace(0, 1, na)
    if nr:
        env[-nr:] *= np.linspace(1, 0, nr)
    return env


# Am - F - C - G, one chord per 4 s; ends on Am.
CHORDS = [
    [57, 60, 64, 69],  # Am
    [53, 57, 60, 65],  # F
    [48, 55, 60, 64],  # C
    [55, 59, 62, 67],  # G
]
chord_at = lambda s: CHORDS[int(s // 4) % 4] if s < 24 else CHORDS[0]

left = np.zeros(N)
right = np.zeros(N)

# Pad: detuned left/right for width, 4 s chords with overlapping fades.
for c in range(7):
    start = c * 4.0
    notes = chord_at(start)
    length = 4.6 if c < 6 else DUR - start
    env = adsr(length, 1.2 if c == 0 else 0.6, 0.8 if c < 6 else 3.0)
    for n in notes + [notes[0] - 12]:
        place(left, 0.06 * env * tone(hz(n), length, detune=-0.002), start)
        place(right, 0.06 * env * tone(hz(n), length, detune=0.002), start)

# Arpeggio: 8th notes from 5 s to 25 s, plucky decay, alternating pan.
step = BEAT / 2
pattern = [0, 1, 2, 3, 2, 1, 3, 2]
s = 5.0
i = 0
while s < 25.0 - 1e-9:
    notes = chord_at(s)
    n = notes[pattern[i % len(pattern)]] + 12
    length = 0.45
    env = np.exp(-np.arange(int(SR * length)) / (SR * 0.09))
    sig = 0.07 * env * tone(hz(n), length, harmonics=4, rolloff=2.2)
    pan = 0.35 if i % 2 else -0.35
    place(left, sig * (1 - pan), s)
    place(right, sig * (1 + pan), s)
    s += step
    i += 1


def kick():
    length = 0.35
    tt = np.arange(int(SR * length)) / SR
    f = 45 + 75 * np.exp(-tt * 28)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return 0.55 * np.sin(phase) * np.exp(-tt * 9)


def hat():
    length = 0.06
    noise = rng.standard_normal(int(SR * length))
    noise = np.diff(noise, prepend=0)  # crude high-pass
    return 0.035 * noise * np.exp(-np.arange(len(noise)) / (SR * 0.012))


# Drums from 10 s to 22 s.
b = 10.0
while b < 22.0 - 1e-9:
    k = kick()
    place(left, k, b)
    place(right, k, b)
    h = hat()
    place(left, h * 0.8, b + BEAT / 2)
    place(right, h * 1.2, b + BEAT / 2)
    b += BEAT


def riser(length):
    n = int(SR * length)
    noise = rng.standard_normal(n)
    # Smooth progressively less as it rises: brighter towards the hit.
    out = np.empty(n)
    acc = 0.0
    alphas = np.linspace(0.02, 0.6, n)
    for idx in range(n):
        acc += alphas[idx] * (noise[idx] - acc)
        out[idx] = acc
    return 0.12 * out * np.linspace(0, 1, n) ** 2


for hit in (10.0, 17.0, 22.0):
    r = riser(1.5)
    place(left, r, hit - 1.5)
    place(right, r, hit - 1.5)


def impact():
    length = 1.6
    tt = np.arange(int(SR * length)) / SR
    boom = np.sin(2 * np.pi * (38 + 60 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 3.5)
    snap = rng.standard_normal(len(tt)) * np.exp(-tt * 40)
    return 0.6 * boom + 0.12 * snap


for hit in (22.0, 23.0, 24.0, 25.0):
    im = impact() * (0.8 if hit == 25.0 else 1.0)
    place(left, im, hit)
    place(right, im, hit)

# Shimmer on the final chord.
for n in (81, 84, 88):
    env = adsr(3.0, 0.05, 2.5)
    sig = 0.03 * env * tone(hz(n), 3.0, harmonics=2)
    place(left, sig, 25.0)
    place(right, sig, 25.05)


def reverb(x, seconds=2.2, mix=0.28):
    n = int(SR * seconds)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    ir /= np.sqrt(np.sum(ir**2))
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    return (1 - mix) * x + mix * wet


left, right = reverb(left), reverb(right)

# Master: gentle fade in/out, soft clip, normalise.
fade = np.ones(N)
fade[: int(SR * 0.3)] = np.linspace(0, 1, int(SR * 0.3))
fade[-int(SR * 2.0) :] = np.linspace(1, 0, int(SR * 2.0)) ** 1.5
stereo = np.stack([left, right], axis=1) * fade[:, None]
stereo = np.tanh(stereo * 1.4)
stereo *= 0.89 / np.max(np.abs(stereo))

with wave.open(sys.argv[1] if len(sys.argv) > 1 else "music.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((stereo * 32767).astype(np.int16).tobytes())
