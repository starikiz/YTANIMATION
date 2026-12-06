# Original score for "Mike the Headless Chicken": a 1940s farmyard hoedown (banjo forward-rolls, upright bass,
# brushes, a whistled tune), all synthesized here (instruments.py / dsp.py). Sections follow the story beats in
# shorts/mike/voice/words.json; the mix ducks it under the voice.
import numpy as np
from dsp import SR, ns, rng, lp, hp, place, pan, widen, write_wav, make_ir, convolve_st, dbg
import instruments as I

DUR = 2370 / 30
N = ns(DUR)
BPM = 132
Q = 60 / BPM            # quarter note
BAR = 4 * Q
F = I.m2f
R = rng(1945)

# G major. chord tones as midi (bass root, chord for the banjo roll)
CH = {"G": (43, [55, 59, 62, 67]), "C": (48, [55, 60, 64, 67]), "D": (50, [57, 62, 66, 69]), "Em": (40, [55, 59, 64, 67]),
      "Am": (45, [57, 60, 64, 69]), "D7": (50, [57, 60, 62, 66]), "Bm": (47, [54, 59, 62, 66]), "Cm": (48, [55, 60, 63, 67])}
PROG = ["G", "G", "C", "G", "G", "D", "D7", "G"]
# the whistled tune (8 bars): (beat in phrase, length in beats, midi)
TUNE = [(0, 1, 67), (1, 0.5, 69), (1.5, 0.5, 71), (2, 1, 74), (3, 1, 71),
        (4, 1.5, 72), (5.5, 0.5, 71), (6, 1, 69), (7, 1, 67),
        (8, 1, 71), (9, 0.5, 72), (9.5, 0.5, 74), (10, 1, 76), (11, 1, 74),
        (12, 1, 72), (13, 1, 71), (14, 2, 69),
        (16, 1, 67), (17, 0.5, 69), (17.5, 0.5, 71), (18, 1, 74), (19, 1, 79),
        (20, 1.5, 78), (21.5, 0.5, 76), (22, 1, 74), (23, 1, 72),
        (24, 1, 71), (25, 1, 69), (26, 1, 66), (27, 1, 69), (28, 4, 67)]

BUS = {k: np.zeros((2, N)) for k in ("banjo", "bass", "drums", "lead", "pad", "keys")}


def banjo_bar(t0, chord, vel=0.5, pattern=(0, 1, 3, 0, 1, 3, 0, 2)):
    root, tones = CH[chord]
    for i, k in enumerate(pattern):
        t = t0 + i * Q / 2 + R.normal(0, 0.004)
        m = tones[k] + 12 if k == 3 else tones[k] + 12 * (k == 0 and i % 3 == 0)
        v = vel * (1.0 if i % 2 == 0 else 0.78) * R.uniform(0.9, 1.05)
        place(BUS["banjo"], pan(I.pluck(F(m), v, R, dur=0.55, bright=0.85, pos=0.09), 0.25), t)


def bass_bar(t0, chord, vel=0.7, walk=None):
    root, _ = CH[chord]
    notes = walk or [root, root + 7, root, root + 7]
    for i, m in enumerate(notes[:4]):
        if i % 2 == 1 and walk is None:
            continue
        place(BUS["bass"], I.pluck(F(m - 12 + 12), vel, R, dur=0.6 if walk is None else 0.45, bright=0.15, pos=0.3), t0 + i * Q * (1 if walk else 1))


def brush_bar(t0, vel=0.45):
    for i in range(4):
        place(BUS["drums"], pan(I.brush(vel * (1.0 if i % 2 else 0.55), R, swish=(i % 2 == 0)), -0.15), t0 + i * Q)
        if i % 2:
            place(BUS["drums"], pan(I.snare(vel * 0.35, R, dur=0.25, tune=1.3, snappy=0.6), -0.1), t0 + i * Q)


def tune(t0, vel=0.55, fn="whistle", bars=8, transpose=0):
    notes = [(t0 + b * Q, d * Q, m + transpose, vel) for b, d, m in TUNE if b < bars * 4]
    if fn == "whistle":
        ts, y = I.whistle(notes, R)
        place(BUS["lead"], pan(y, -0.1), ts)
    else:
        for t, d, m, v in notes:
            place(BUS["lead"], pan(I.fife(F(m), d * 0.9, v * 0.8, R), -0.1), t)


def groove(t0, t1, vel=1.0, drums=True, lead=None, prog=PROG, banjo=True):
    bars = int((t1 - t0) / BAR + 0.999)
    for b in range(bars):
        tb = t0 + b * BAR
        if tb >= t1 - 0.05:
            break
        ch = prog[b % len(prog)]
        if banjo:
            banjo_bar(tb, ch, 0.42 * vel)
        bass_bar(tb, ch, 0.62 * vel)
        if drums:
            brush_bar(tb, 0.42 * vel)
    if lead:
        tune(t0, 0.5 * vel, lead, bars=min(8, bars))


def sting(t, chord="G", vel=0.6, down=False):
    """comic button: banjo strum + bass hit (down = descending 'wah-wah')"""
    _, tones = CH[chord]
    for i, m in enumerate(tones):
        place(BUS["banjo"], pan(I.pluck(F(m + 12), vel * 0.7, R, dur=0.8, bright=0.9, pos=0.09), 0.2), t + i * 0.018)
    place(BUS["bass"], I.pluck(F(CH[chord][0]), vel, R, dur=0.9, bright=0.2), t)
    if down:
        for k, m in enumerate([67, 66, 65, 63]):
            place(BUS["lead"], pan(I.fife(F(m), 0.28 if k < 3 else 0.7, 0.45, R), -0.1), t + 0.25 + k * 0.3)


def glock_line(t0, notes, vel=0.4, step=Q):
    for i, m in enumerate(notes):
        if m:
            place(BUS["keys"], pan(I.glock(F(m), vel, R), 0.3 - 0.1 * (i % 3)), t0 + i * step)


def pad_chord(t0, dur, chord, vel=0.35):
    _, tones = CH[chord]
    place(BUS["pad"], I.pad([F(m) for m in tones[:3]], dur, vel, R, att=0.8, rel=1.2), t0)


def build():
    # 1 hook (0 - 4.08): tick-tock pizzicato suspense, rising; cut dead on the chop, button on "umursamadı"
    for k in range(int(3.9 / (Q / 2))):
        t = 0.15 + k * Q / 2
        m = [43, 50][k % 2] + (k // 8) * 2
        place(BUS["bass"], I.pluck(F(m), 0.45 + 0.03 * k / 2, R, dur=0.3, bright=0.3), t)
    for k, t in enumerate(np.arange(2.0, 3.95, Q / 2)):
        place(BUS["banjo"], pan(I.pluck(F(74 + (k % 2) * 3 + k // 2), 0.25 + 0.03 * k, R, dur=0.25, bright=0.9), 0.3), t)
    sting(5.25, "G", 0.55, down=False)
    # 2 setting (6.3 - 17.4): the hoedown with the whistled tune
    groove(6.25, 17.35, 0.85, lead="whistle")
    sting(14.12, "D", 0.5)
    # 3 action (17.5 - 23.9): groove continues, a stop on each attempt
    t0 = 17.45
    groove(t0, 23.85, 0.9, lead=None, prog=["G", "C", "D", "G"])
    for t in (18.74, 19.84, 21.2):
        sting(t, "D7", 0.35)
    sting(22.2, "Cm", 0.45, down=True)  # the gurgle: sad trombone-ish fife
    # 4 sunrise (23.9 - 26.6): golden pad + glock arpeggio
    pad_chord(23.9, 2.8, "G", 0.45)
    glock_line(23.95, [67, 71, 74, 79, 74, 71], 0.38, Q / 2)
    # 5 deadpan (26.6 - 33.2): dry walking bass, brushes only; button on "yüzünü"
    for b in range(4):
        tb = 26.65 + b * BAR
        ch = ["Em", "C", "Am", "D"][b]
        r = CH[ch][0]
        bass_bar(tb, ch, 0.6, walk=[r, r + 4, r + 7, r + 9])
        brush_bar(tb, 0.3)
    sting(31.78, "G", 0.6)
    # 6 explanation (33.2 - 43.5): music-box science motif over soft pad
    for b in range(int((43.45 - 33.25) / BAR)):
        tb = 33.25 + b * BAR
        ch = ["G", "Em", "C", "D"][b % 4]
        pad_chord(tb, BAR, ch, 0.28)
        _, tones = CH[ch]
        glock_line(tb, [tones[0] + 12, tones[2] + 12, tones[1] + 12, tones[3] + 12, tones[2] + 12, tones[1] + 12, tones[0] + 12, None], 0.3, Q / 2)
        place(BUS["bass"], I.pluck(F(CH[ch][0]), 0.45, R, dur=1.2, bright=0.1), tb)
    # 7 truck (43.5 - 48.6): banjo groove, wobbly (slight detune via fife slides)
    groove(43.5, 48.6, 0.8, prog=["G", "G", "D", "G"])
    sting(44.5, "D7", 0.5)
    # 8 fame (48.6 - 58.7): full hoedown, fife on the tune, building
    groove(48.6, 58.7, 1.0, lead="fife", prog=PROG)
    for t in (54.78, 55.38):
        place(BUS["keys"], pan(I.glock(F(91), 0.35, R), 0.4), t)
    place(BUS["keys"], pan(I.triangle(0.5, R), 0.4), 57.38)
    # 9 road trip (58.7 - 61.1): half-time travelling groove
    groove(58.7, 61.05, 0.7, drums=True, prog=["G", "C"])
    # 10 the night (61.1 - 67.5): minor pad, slow glock, sparse bass
    for b, ch in enumerate(["Em", "C", "Am"]):
        tb = 61.1 + b * 2.1
        pad_chord(tb, 2.2, ch, 0.38)
        place(BUS["bass"], I.pluck(F(CH[ch][0]), 0.4, R, dur=1.6, bright=0.1), tb)
        glock_line(tb + 0.4, [CH[ch][1][2] + 12, None, CH[ch][1][1] + 12], 0.25, Q)
    pad_chord(67.0, 0.9, "D", 0.3)
    # 11 festival (67.6 - 79): the hoedown, full, tune whistled + fife double, big button at the end
    groove(67.55, 77.6, 1.05, lead="whistle")
    tune(67.55, 0.32, "fife", bars=8, transpose=12)
    sting(77.75, "G", 0.8)
    place(BUS["drums"], pan(I.cymbal(0.45, R, dur=2.0), 0.1), 77.75)


def render():
    build()
    mixw = {"banjo": 0.9, "bass": 1.0, "drums": 0.75, "lead": 0.6, "pad": 0.55, "keys": 0.6}
    out = np.zeros((2, N))
    for k, g in mixw.items():
        out += BUS[k] * g
    out = hp(out, 45)
    ir = make_ir(0.9, 7)
    out = out * 0.85 + convolve_st(out, ir)[:, :N] * 0.18
    out /= max(1e-9, np.abs(out).max()) / 0.7
    return out


if __name__ == "__main__":
    m = render()
    write_wav("music.wav", m)
    print("music.wav", m.shape[1] / SR, "s")
