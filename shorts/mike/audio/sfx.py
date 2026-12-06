# Synthesized sound effects for "Mike" (all generated here, no samples), placed on the picture timeline
# (story.ts word times, frame = s x 30). Output: sfx.wav (48 kHz stereo, exact length) + a cue list.
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, reson, fades, phase, modal, place, pan, widen, write_wav, smooth_noise

DUR = 2370 / 30
N = ns(DUR)
R = rng(7)
OUT = np.zeros((2, N))
CUES = []


def put(name, x, t, gain=1.0, p=0.0):
    x = np.asarray(x, float)
    place(OUT, pan(x, p) if x.ndim == 1 else x, t, gain)
    CUES.append((round(t, 2), name))


def env_ad(n, a, d):
    t = np.arange(n) / SR
    return (1 - np.exp(-t / max(a, 1e-4))) * np.exp(-t / d)


# ---------------------------------------------------------------- sounds
def whoosh(dur=0.5, lo=300, hi=3000):
    n = ns(dur); t = np.arange(n) / SR
    x = R.standard_normal(n)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    f = lo + (hi - lo) * np.sin(np.pi * np.clip(t / dur, 0, 1))
    y = np.zeros(n)
    for k in range(0, n, 1024):
        y[k:k + 1024] = bp(x[k:k + 1024 + 512], max(80, f[k] * 0.6), min(16000, f[k] * 1.6), 1)[:len(y[k:k + 1024])]
    return lp(y * e, 6000)


def chop():
    d = 0.6; t = tt(d)
    wood = modal(d, [(118, 1.0, 0.09), (236, 0.6, 0.06), (410, 0.4, 0.04), (780, 0.25, 0.025)], R)
    crack = hp(R.standard_normal(len(t)), 1500) * np.exp(-t / 0.012)
    thump = lp(R.standard_normal(len(t)), 180) * np.exp(-t / 0.05) * 2
    return fades(0.9 * wood + 0.5 * crack + 0.6 * thump, 0.0003, 0.05)


def swish():
    return whoosh(0.28, 900, 6000) * 1.2


def flap(dur=0.7, rate=13.0):
    n = ns(dur); t = np.arange(n) / SR
    am = np.clip(np.sin(TAU * rate * t), 0, 1) ** 3 * np.exp(-t / (dur * 0.7))
    return bp(R.standard_normal(n), 400, 5000, 1) * am * 1.4


def peck():
    d = 0.08; t = tt(d)
    return modal(d, [(2300, 1.0, 0.012), (3900, 0.5, 0.008)], R) + hp(R.standard_normal(len(t)), 3000) * np.exp(-t / 0.003) * 0.4


def rustle(dur=1.2):
    n = ns(dur); t = np.arange(n) / SR
    am = (0.5 + 0.5 * smooth_noise(n, R, 9.0)) * np.sin(np.pi * t / dur)
    return bp(R.standard_normal(n), 1500, 9000, 1) * am * 0.7


def wheeze(dur=0.9):
    """the crow that never comes: a breathy inhale with a rising formant"""
    n = ns(dur); t = np.arange(n) / SR
    x = R.standard_normal(n)
    y = np.zeros(n)
    for k in range(0, n, 2048):
        f = 600 + 1400 * (k / n)
        y[k:k + 2048] = reson(x[k:k + 2048], f, 6)[:len(y[k:k + 2048])]
    return y * np.sin(np.pi * t / dur) ** 1.5 * 0.35


def gurgle(dur=1.3):
    n = ns(dur); y = np.zeros(n)
    tb = 0.0
    while tb < dur - 0.06:
        d = R.uniform(0.035, 0.07); m = ns(d); t = np.arange(m) / SR
        f0 = R.uniform(260, 520)
        f = f0 * (1 + 1.8 * t / d)
        b = np.sin(phase(f)) * np.sin(np.pi * t / d) ** 2
        k = ns(tb)
        y[k:k + m] += b[: len(y[k:k + m])] * R.uniform(0.5, 1.0)
        tb += R.uniform(0.05, 0.11)
    return lp(y, 2500) * 0.8


def cluck():
    d = 0.11; t = tt(d)
    f = 520 * (1 - 0.35 * t / d)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    y = reson(saw, 950, 4) + 0.6 * reson(saw, 1900, 5)
    return fades(y * np.exp(-t / 0.05) * 0.25, 0.002, 0.02)


def chirp():
    d = R.uniform(0.07, 0.14); t = tt(d)
    f = R.uniform(3200, 4200) * (1 + R.uniform(-0.3, 0.4) * t / d) + 300 * np.sin(TAU * R.uniform(25, 45) * t)
    return np.sin(phase(f)) * np.sin(np.pi * t / d) ** 2 * 0.25


def birds(t0, t1, density=1.6):
    t = t0 + R.uniform(0, 0.4)
    while t < t1 - 0.3:
        for k in range(R.integers(1, 4)):
            put("bird", chirp(), t + k * 0.12, 0.5, R.uniform(-0.7, 0.7))
        t += R.exponential(1 / density) + 0.25


def wind(dur):
    n = ns(dur); t = np.arange(n) / SR
    y = lp(R.standard_normal(n), 500) * (0.6 + 0.4 * smooth_noise(n, R, 0.3))
    e = np.minimum(1, np.minimum(t / 0.4, (dur - t) / 0.4))
    return widen(y * e * 0.18, R)


def engine(dur, rpm0=11.0, rpm1=11.0, drive=0.0):
    n = ns(dur); t = np.arange(n) / SR
    f = rpm0 + (rpm1 - rpm0) * np.clip(t / max(dur * 0.6, 0.01), 0, 1) + 1.5 * smooth_noise(n, R, 3.0) * drive
    ph = phase(f)
    pulses = np.clip(np.sin(ph), 0, 1) ** 6 + 0.6 * np.clip(np.sin(ph + 2.1), 0, 1) ** 6
    y = lp(pulses + 0.15 * R.standard_normal(n), 420, 2) * 1.6 + 0.3 * lp(np.sin(3 * ph), 300)
    e = np.minimum(1, np.minimum(t / 0.15, (dur - t) / 0.3))
    return y * e


def glass_pop():
    d = 0.7; t = tt(d)
    click = hp(R.standard_normal(len(t)), 2000) * np.exp(-t / 0.004)
    tink = modal(d, [(R.uniform(3000, 3600), 0.5, 0.12), (R.uniform(5200, 6000), 0.35, 0.08), (R.uniform(7400, 8300), 0.25, 0.05)], R)
    pop = np.sin(phase(900 * np.exp(-t / 0.02) + 200)) * np.exp(-t / 0.03)
    return click * 0.8 + tink * 0.6 + pop * 0.6


def squish():
    d = 0.35; t = tt(d)
    y = bp(R.standard_normal(len(t)), 300, 1800, 2) * np.sin(np.pi * t / d) ** 2 * 0.6
    drip_t = tt(0.06)
    drip = np.sin(phase(1100 + 1500 * drip_t / 0.06)) * np.sin(np.pi * drip_t / 0.06) ** 2 * 0.5
    out = np.zeros(len(t) + ns(0.3)); out[: len(t)] += y; k = ns(0.32); out[k:k + len(drip)] += drip
    return out


def scribble(dur=0.9):
    n = ns(dur); t = np.arange(n) / SR
    am = np.clip(np.sin(TAU * 7 * t + 2 * np.sin(TAU * 1.3 * t)), 0, 1) ** 2
    return hp(R.standard_normal(n), 2500) * am * 0.35


def flashbulb():
    d = 0.9; t = tt(d)
    pop = lp(R.standard_normal(len(t)), 1800) * np.exp(-t / 0.02) * 1.2
    whine = np.sin(phase(2500 + 4500 * np.clip(t / 0.8, 0, 1))) * np.exp(-t / 0.35) * 0.12
    click = hp(R.standard_normal(len(t)), 3000) * np.exp(-t / 0.002)
    return pop + whine + click * 0.6


def coin():
    d = 1.1
    return modal(d, [(2650, 1.0, 0.25), (4110, 0.6, 0.18), (6320, 0.4, 0.12), (8900, 0.2, 0.06)], R) * 0.5


def murmur(dur, voices=14, lvl=0.25):
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for v in range(voices):
        f = R.uniform(350, 900)
        a = np.clip(smooth_noise(n, R, R.uniform(2, 5)), 0, 1)
        y += reson(R.standard_normal(n), f, 3) * a
    e = np.minimum(1, np.minimum(t / 0.5, (dur - t) / 0.5))
    return widen(lp(y, 2500) * e * lvl / np.sqrt(voices), R, amount=0.8)


def clap():
    d = 0.08; t = tt(d)
    return bp(R.standard_normal(len(t)), 800, 6000, 2) * np.exp(-t / 0.012) * 0.8


def cheer(dur=2.0, lvl=0.5):
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for v in range(10):
        f = R.uniform(700, 1500) * (1 + 0.15 * np.sin(TAU * R.uniform(3, 6) * t))
        y += np.sin(phase(f)) * np.clip(smooth_noise(n, R, 4), 0, 1)
    y = lp(y, 3000) * 0.1 + bp(R.standard_normal(n), 1000, 5000, 1) * 0.5
    e = np.minimum(1, t / 0.15) * np.exp(-np.maximum(0, t - dur * 0.4) / (dur * 0.35))
    return widen(y * e * lvl, R, amount=0.8)


def crickets(dur):
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for c in range(3):
        f = R.uniform(4300, 4900); rate = R.uniform(2.2, 3.4)
        chirp_am = (np.sin(TAU * 30 * t) > 0) * (((t * rate + c * 0.3) % 1) < 0.18)
        y += np.sin(TAU * f * t) * chirp_am * 0.08
    return widen(lp(y, 8000), R)


def steps(t0, t1, rate=5.0, lvl=0.3):
    t = t0
    while t < t1:
        d = 0.05; tt_ = tt(d)
        s = lp(R.standard_normal(len(tt_)), 900) * np.exp(-tt_ / 0.012)
        put("step", s, t + R.normal(0, 0.02), lvl * R.uniform(0.6, 1.0), R.uniform(-0.6, 0.6))
        t += 1 / rate * R.uniform(0.5, 1.1)


def build():
    # farm ambience under every farm shot
    for a, b in [(0, 23.9), (26.6, 43.5), (48.6, 52.6), (54.2, 55.7)]:
        put("wind", wind(b - a), a, 0.9)
        birds(a, b, 1.0)
    # 1 hook
    for t in (0.6, 0.95, 2.3, 2.55):
        put("cluck", cluck(), t, 0.9, 0.2)
    put("swish", swish(), 3.82, 1.0, -0.2)
    put("chop", chop(), 4.06, 1.4)
    put("flap", flap(0.5), 4.75, 0.5, 0.2)
    # 5 the second chop
    put("swish", swish(), 13.9, 0.9, -0.2)
    put("chop", chop(), 14.12, 1.2)
    # 6 action
    put("flap", flap(0.8), 17.45, 1.0, 0.1)
    for k in range(int((19.84 - 18.74) * 1.6)):
        put("peck", peck(), 18.78 + k / 1.6 + 0.12, 0.8, 0.15)
    put("rustle", rustle(1.3), 19.85, 1.0, 0.1)
    put("wheeze", wheeze(0.9), 21.2, 1.0)
    put("gurgle", gurgle(1.4), 22.22, 1.0, 0.1)
    # 7 sunrise: one distant bird and a soft breeze
    put("wind", wind(2.8), 23.9, 0.7)
    birds(24.0, 26.6, 2.2)
    # 9 explanation: the cut line slides across the card
    put("swish", whoosh(0.5, 600, 4000), 36.05, 0.6)
    # 10 Mike strolls and pecks
    for k in range(int((43.5 - 42.36) * 1.8)):
        put("peck", peck(), 42.4 + k / 1.8 + 0.1, 0.7, -0.1)
    # 11 truck
    put("engine idle", engine(1.8, 10.5, 11.0), 43.5, 0.9)
    put("glass pop", glass_pop(), 44.5, 1.0, -0.25)
    put("glass pop", glass_pop(), 44.62, 0.9, 0.25)
    put("engine drive", engine(3.4, 11.0, 26.0, drive=1.0), 45.25, 1.0)
    # 12 dropper
    put("squish", squish(), 50.12, 1.0)
    # 13 lab scribbles
    put("scribble", scribble(0.9), 52.8, 0.8, -0.3)
    put("scribble", scribble(0.6), 53.4, 0.7, 0.3)
    # 14 flashbulbs
    for t in (54.78, 55.38):
        put("flash", flashbulb(), t, 1.0, 0.2)
    # 15 tent queue
    put("murmur", murmur(3.2, 12, 0.35), 55.7, 1.0)
    put("coin", coin(), 57.33, 1.0, 0.1)
    # 16 road trip
    put("road engine", engine(2.5, 24, 25, drive=0.3), 58.7, 0.7)
    put("whoosh", whoosh(0.9, 200, 1500), 58.8, 0.4)
    # 17 motel night
    put("crickets", crickets(3.0), 61.1, 1.0)
    n = ns(2.9); tn = np.arange(n) / SR
    put("neon buzz", hp(np.sign(np.sin(TAU * 120 * tn)) * 0.02, 200) * np.minimum(1, tn / 0.3), 61.15, 0.6, 0.3)
    # 18 empty stage: almost nothing (a creak)
    put("wind", wind(3.4), 64.0, 0.5)
    # 19-20 festival
    put("murmur", murmur(11.4, 18, 0.45), 67.6, 1.0)
    put("cheer", cheer(1.8, 0.45), 67.7, 1.0)
    for k in range(int((72.1 - 70.8) / (60 / 132 / 1))):
        put("clap", clap(), 70.8 + k * 60 / 132, 0.9, R.uniform(-0.5, 0.5))
        put("clap", clap(), 70.8 + k * 60 / 132 + 0.01, 0.7, R.uniform(-0.5, 0.5))
    steps(72.2, 77.6, 9.0, 0.35)
    put("whoosh", whoosh(1.2, 300, 2500), 76.4, 0.5)
    put("cheer", cheer(2.4, 0.6), 77.3, 1.0)


if __name__ == "__main__":
    build()
    OUT[:] = hp(OUT, 30)
    write_wav("sfx.wav", OUT * 0.5)
    with open("sfx_cues.txt", "w") as f:
        for t, nme in sorted(CUES):
            if nme not in ("bird", "step"):
                f.write(f"{t:6.2f}  {nme}\n")
    print("sfx.wav", OUT.shape[1] / SR, "s, cues", len(CUES))
