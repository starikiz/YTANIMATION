# Final mix for "Mike": voice (VoiceStudio / VoxCPM2, Turkish) + original score + synthesized SFX.
# Standard balance from the skill: music +3 dB, SFX -6 dB, voice unchanged (relative to the base levels below).
# The music ducks under the voice (key = words.json word spans, not the audio). Output: mix.wav, 48 kHz, exact length.
import json
import numpy as np
from dsp import SR, ns, read_wav, write_wav, st, integrated, momentary_max, true_peak, dbg, lp, short_term

DUR = 2370 / 30
N = ns(DUR)
VOICE_LUFS = -16.0
MUSIC_BASE, MUSIC_GAIN = -27.0, +3.0
SFX_BASE, SFX_GAIN = -18.0, -6.0      # momentary max of the SFX stem
DUCK_DB = -5.0
TARGET = -15.0
CEIL = -1.2


def fit(x):
    x = st(x)
    out = np.zeros((2, N))
    m = min(N, x.shape[1])
    out[:, :m] = x[:, :m]
    return out


voice, sr = read_wav("../voice/voice.wav")
assert sr == SR, sr
voice = fit(voice)
music = fit(read_wav("music.wav")[0])
sfx = fit(read_wav("sfx.wav")[0])

voice *= dbg(VOICE_LUFS - integrated(voice))
music *= dbg(MUSIC_BASE + MUSIC_GAIN - integrated(music))
sfx *= dbg(SFX_BASE + SFX_GAIN - momentary_max(sfx))

# duck: speech spans from the word list (merge gaps < 0.35 s), 80 ms attack / 300 ms release
words = json.load(open("../voice/words.json"))
key = np.zeros(N)
spans = []
for w in words:
    s, e = w["s"] - 0.08, w["e"] + 0.15
    if spans and s - spans[-1][1] < 0.35:
        spans[-1][1] = e
    else:
        spans.append([s, e])
for s, e in spans:
    key[ns(max(0, s)):ns(min(DUR, e))] = 1.0
att, rel = 1 - np.exp(-1 / (0.08 * SR)), 1 - np.exp(-1 / (0.3 * SR))
g = np.zeros(N)
acc = 0.0
# one-pole smoother, vectorised in blocks via a cheap loop on a decimated key
dec = 48
kd = key[::dec]
gd = np.zeros_like(kd)
a_d, r_d = 1 - np.exp(-dec / (0.08 * SR)), 1 - np.exp(-dec / (0.3 * SR))
for i, k in enumerate(kd):
    acc += (k - acc) * (a_d if k > acc else r_d)
    gd[i] = acc
g = np.interp(np.arange(N), np.arange(len(gd)) * dec, gd)
music *= dbg(DUCK_DB * g)[None, :]

mix = voice + music + sfx
mix *= dbg(TARGET - integrated(mix))
# soft safety limiter: lookahead-free peak clamp with smooth gain (rarely engages)
ceil = 10 ** (CEIL / 20)
pk = np.abs(mix).max(axis=0)
need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
win = ns(0.005)
need = np.minimum.accumulate(need)  # placeholder to keep shape; replaced below
gain = np.ones(N)
over = pk > ceil
if over.any():
    gl = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
    # spread each reduction over +-5 ms
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    gl = minimum_filter1d(gl, 2 * win + 1)
    gain = uniform_filter1d(gl, win)
mix *= gain[None, :]
mix *= dbg(TARGET - integrated(mix))
tp = true_peak(mix)
if tp > CEIL:
    mix *= dbg(CEIL - tp)
write_wav("mix.wav", mix)
for name, x in (("voice", voice), ("music", music), ("sfx", sfx)):
    write_wav(f"stem_{name}.wav", x)
print(f"mix: {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP, {mix.shape[1] / SR:.3f} s")
print(f"stems: voice {integrated(voice):.1f}  music {integrated(music):.1f}  sfx {integrated(sfx):.1f} LUFS (integrated)")
