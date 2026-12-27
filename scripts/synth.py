"""Original score + sound design, synthesised from scratch (no samples). Cues come from src/timing.ts."""
import json, numpy as np, wave, os
from concurrent.futures import ThreadPoolExecutor
SR = 44100; N = SR * 60; T = json.load(open('.cache/timing.json')); C = T['CUE']; S = T['SCENES']
R = np.random.default_rng(1919); F = lambda fr: fr / 30.0
def filt(x, lo=0, hi=None, soft=.35):
    n = 1 << int(np.ceil(np.log2(len(x) + 2048))); X = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** (2 / soft))
    if hi: g *= 1 / (1 + (f / hi) ** (2 / soft))
    return np.fft.irfft(X * g, n)[:len(x)]
def noise(d): return R.standard_normal(int(d * SR))
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a, r):
    e = np.ones(n); a = min(int(a * SR), n // 2); r = min(int(r * SR), n - a)
    if a: e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r: e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e
class Bus:
    def __init__(s): s.b = np.zeros((N + SR * 6, 2))
    def add(s, x, t, g=1, pan=0):
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:len(s.b) - i]; a = (pan + 1) * np.pi / 4; s.b[i:i + len(x), 0] += x * g * np.cos(a) * 1.2; s.b[i:i + len(x), 1] += x * g * np.sin(a) * 1.2
def reverb(b, d, wet, hi=3500):
    n = int(d * SR); out = b.copy()
    for ch in range(2):
        ir = filt(R.standard_normal(n) * np.exp(-6.5 * np.arange(n) / n), 150, hi); ir /= np.sqrt((ir ** 2).sum()); m = 1 << int(np.ceil(np.log2(len(b) + n)))
        out[:, ch] += wet * np.fft.irfft(np.fft.rfft(b[:, ch], m) * np.fft.rfft(ir, m), m)[:len(b)]
    return out
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# ---------------- instruments ----------------
def pluck(m, d=1.3, bright=1.0):
    t = tt(d); f = hz(m); x = np.zeros_like(t); pos = .18
    for k in range(1, 15): x += np.sin(np.pi * k * pos) / k ** (1.35 / bright) * np.exp(-t * (2.6 + k * 1.15 + f / 260)) * np.sin(2 * np.pi * f * k * (1 + .00012 * k * k) * t + k)
    x[:len(x)] += filt(noise(d), 400, 2600) * np.exp(-t * 95) * .12; return x * env(len(x), .001, .1) * .5
def cello(m, d, a=.35, r=.6, dark=1.0):
    t = tt(d); f = hz(m); vib = np.cumsum(1 + .0035 * np.sin(2 * np.pi * 5.1 * t + m) * np.clip(t / .8, 0, 1)) / SR; x = np.zeros_like(t)
    for k in range(1, 22): body = 1 + 1.1 * np.exp(-((f * k - 230) / 90) ** 2) + .8 * np.exp(-((f * k - 520) / 160) ** 2); x += body / k ** 1.15 / (1 + (f * k / (1100 / dark)) ** 2) * np.sin(2 * np.pi * f * k * vib + k * k * .7)
    x += filt(noise(d), 500, 2200) * .035; return x * env(len(x), a, r) * (1 + .1 * np.sin(2 * np.pi * .7 * t)) * .22
def piano(m, d=4.5, v=.6):
    t = tt(d); f = hz(m); x = np.zeros_like(t)
    for k in range(1, 11):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        for det in (-.35, .3): x += np.exp(-k * (1.05 - v * .5)) * np.exp(-t * (.75 + .28 * k)) * np.sin(2 * np.pi * (fk + det) * t + k * det)
    x += filt(noise(d), 60, 260) * np.exp(-t * 38) * .5; return x * env(len(x), .006, .6) * .55
def tick(hi=1):
    t = tt(.06); return (np.sin(2 * np.pi * (2300 if hi else 1750) * t) * np.exp(-t * 190) + filt(noise(.06), 2500, 8000) * np.exp(-t * 300) * .6) * .3
# ---------------- sfx ----------------
def rustle(d, dens=60, lo=1400, hi=8500):
    n = int(d * SR); e = np.zeros(n)
    for _ in range(int(dens * d)): i = R.integers(0, n); L = int(SR * R.uniform(.002, .018)); k = np.exp(-np.linspace(0, 6, L)) * R.uniform(.2, 1); e[i:i + L] += k[:n - i]
    return filt(noise(d)[:n] * (e + .08), lo, hi) * env(n, .02, d * .45) * .5
def fold_(d=.28): x = rustle(d, 120, 900, 6500); t = tt(d)[:len(x)]; return x * .8 + filt(noise(d)[:len(x)], 120, 700) * np.exp(-t * 40) * .8
def tap(p=1): t = tt(.12); return (filt(noise(.12), 200 * p, 1500 * p) * np.exp(-t * 60) * 1.3 + np.sin(2 * np.pi * 170 * p * t) * np.exp(-t * 48) * .5) * .6
def tear(d): n = int(d * SR); x = np.zeros(n); t = np.arange(n) / SR; r = 110 + 160 * t / d; saw = (np.cumsum(r) / SR) % 1; x = noise(d)[:n] * (np.exp(-saw * 5) + .15); return filt(x, 700, 7000) * env(n, .01, .08) * .75
def groan(d, f0=58):
    t = tt(d); f = f0 * (1 + .16 * np.sin(np.pi * t / d) + .03 * np.sin(2 * np.pi * 3.1 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros_like(t)
    for k, a in ((1, 1), (2.01, .7), (2.76, .55), (4.13, .34), (5.4, .26), (7.9, .12), (11.3, .06)): x += a * np.sin(ph * k + 1.7 * np.sin(ph * .5 + k)) * (1 + .5 * np.sin(2 * np.pi * (.9 + k * .21) * t + k))
    stick = np.clip(filt(noise(d), 0, 24) * 9, -1, 1); x *= .7 + .5 * stick; x += filt(noise(d), 180, 900) * .12 * np.abs(stick); return np.tanh(x * .8) * env(len(x), d * .22, d * .45) * .5
def rivet(big=1):
    d = .9; t = tt(d); x = filt(noise(d), 500, 9000) * np.exp(-t * 85) * 2.4
    b = R.uniform(.85, 1.2)
    for f, a, q in ((1870, .7, 16), (2960, .5, 21), (4230, .32, 28), (6110, .2, 36), (870, .4, 13)): x += a * np.sin(2 * np.pi * f * b * t) * np.exp(-t * q)
    x += np.sin(2 * np.pi * (95 * np.exp(-t * 16) + 42) * t) * np.exp(-t * 14) * 1.5 * big; return np.tanh(x * 1.2) * .8
def goop(d, lvl=lambda u: 1, dens=6, lo=28, hi=115):
    """deep, slow, sticky: sub rumble that surges + low bubbles with rising pitch. No hiss, nothing like surf."""
    n = int(d * SR); t = np.arange(n) / SR; x = filt(noise(d)[:n], lo, hi, .25); x /= x.std(); surge = .7 + .3 * np.sin(2 * np.pi * .43 * t + np.sin(t * 1.1)); x = x * surge * .3
    ph = 2 * np.pi * np.cumsum(41 + 7 * np.sin(2 * np.pi * .31 * t)) / SR; x += np.sin(ph + 1.5 * np.sin(ph * .5)) * .28 * surge
    for _ in range(int(dens * d)):
        i = R.integers(0, n); L = R.uniform(.09, .34); tb = tt(L); f = R.uniform(70, 210); g = np.sin(2 * np.pi * (f * tb + f * R.uniform(.7, 1.9) * tb ** 2 / (2 * L))) * np.sin(np.pi * tb / L) ** 1.5 * R.uniform(.1, .42); g += filt(noise(L)[:len(g)], 150, 520) * np.sin(np.pi * tb / L) ** 3 * .22; j = min(n - i, len(g)); x[i:i + j] += g[:j]
    x = x + filt(np.tanh(x * 2.6), 130, 430) * .34 # upper harmonics so it still reads on a phone speaker
    return x * np.interp(np.linspace(0, 1, n), np.linspace(0, 1, 60), [lvl(u) for u in np.linspace(0, 1, 60)]) * .75
def drop(f=190): t = tt(.32); return np.sin(2 * np.pi * (f * t + 260 * t ** 2)) * np.exp(-t * 15) * env(len(t), .008, .05) * .6 + filt(noise(.32), 200, 900) * np.exp(-t * 40) * .15
def thud(f=52, d=.7): t = tt(d); return np.tanh((np.sin(2 * np.pi * (f * t + 22 * (1 - np.exp(-t * 20)) / 20 * 4)) * np.exp(-t * 8) + filt(noise(d), 40, 260) * np.exp(-t * 14)) * 1.4) * .8
def knock(): t = tt(.35); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * q) for f, a, q in ((310, 1, 32), (520, .7, 42), (905, .4, 60), (118, .9, 20))); return np.tanh(x + filt(noise(.35), 300, 3500) * np.exp(-t * 150)) * .75
def creak(d): t = tt(d); f = 210 + 90 * np.sin(2 * np.pi * 1.3 * t) + 30 * t; ph = np.cumsum(f) / SR; return filt((np.exp(-(ph % 1) * 9)) * noise(d) * .9, 250, 1900) * env(len(t), .1, .3) * .5
def swish(d, lo=300, hi=2600): t = tt(d); return filt(noise(d), lo, hi) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4 * .5
def bend_(d): return groan(d, 104) * .7 + creak(d) * .8

# ---------------- beat kit ----------------
def bass808(m, d, glide=None, drive=2.6):
    t = tt(d); f = np.full(len(t), hz(m)); f = f if glide is None else hz(m) + (hz(glide) - hz(m)) * np.clip((t - d * .55) / (d * .2), 0, 1)
    ph = 2 * np.pi * np.cumsum(f * (1 + 1.4 * np.exp(-t * 55))) / SR; x = np.sin(ph) * np.exp(-t * .9); x = np.tanh(x * drive) + .16 * np.sin(ph * 2) * np.exp(-t * 3) + .1 * np.sin(ph * 3) * np.exp(-t * 4) # harmonics so a phone still plays it
    return x * env(len(x), .003, min(.09, d * .3)) * .5
def kick(): t = tt(.34); return np.tanh((np.sin(2 * np.pi * (48 * t + 130 * (1 - np.exp(-t * 38)) / 38)) * np.exp(-t * 11) + filt(noise(.34), 1500, 7000) * np.exp(-t * 260) * .35) * 1.8) * .62
def snare(): t = tt(.32); x = filt(noise(.32), 900, 7500) * np.exp(-t * 17) * .75 + np.sin(2 * np.pi * 188 * t) * np.exp(-t * 28) * .6; [x.__iadd__(np.roll(filt(noise(.32), 1100, 5200) * np.exp(-t * 120) * .5, int(q * SR)) * (t >= q)) for q in (.011, .023)]; return np.tanh(x * 1.2) * .5
def rim(): t = tt(.09); return (np.sin(2 * np.pi * 1720 * t) + .6 * np.sin(2 * np.pi * 810 * t)) * np.exp(-t * 75) * .3
def hat(open_=0): d = .26 if open_ else .06; t = tt(d); return filt(noise(d), 6500, 15000) * np.exp(-t * (14 if open_ else 75)) * .3
def keys(m, d, v=.6): # soft electric piano with a slow tremolo
    t = tt(d); f = hz(m); mod = np.sin(2 * np.pi * f * t) * (1.5 * v) * np.exp(-t * 2.6) + np.sin(2 * np.pi * f * 14 * t) * .12 * np.exp(-t * 22); x = np.sin(2 * np.pi * f * t + mod) + .35 * np.sin(2 * np.pi * f * 1.003 * t)
    return x * np.exp(-t * .75) * env(len(t), .006, .25) * (1 + .13 * np.sin(2 * np.pi * 4.6 * t)) * .2 * v
def bell(m, d=1.6): t = tt(d); f = hz(m); return (np.sin(2 * np.pi * f * t + 1.1 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 7)) * np.exp(-t * 3.4)) * env(len(t), .002, .2) * .2
def crackle(d): n = int(d * SR); x = np.zeros(n); i = R.integers(0, n - 40, int(d * 16)); x[i] = R.uniform(-1, 1, len(i)); return filt(x, 900, 8000) * 2.2 + filt(noise(d), 300, 3500) * .012

def score():
    """Dark, laid-back 120 bpm half-time beat in D minor. Every scene cut lands on a beat (15 frames)."""
    m = Bus(); drums = Bus(); low = Bus(); kicks = []; B = .5; f = lambda k: F(C[k]); sc = lambda k: F(S[k][0])
    CH = [([38, 26], [57, 60, 65, 69, 76]), ([34, 34], [57, 62, 65, 69, 72]), ([31, 31], [58, 62, 65, 70, 74]), ([33, 33], [55, 61, 64, 67, 73])] # Dm9 Bbmaj7 Gm9 A7
    RIFF = [(0, 74), (.75, 77), (1.5, 76), (2.25, 72), (3, 74), (3.5, 69)]; RIFF2 = [(0, 74), (.75, 77), (1.5, 81), (2.25, 79), (2.75, 77), (3.5, 76)]
    def K(t, g=1): drums.add(kick(), t, g); kicks.append(t)
    def groove(a, b, start=0, lv=1, drum=1, bass=1, riff=1, hats=1, chop=0, swing=.028):
        bar = start; t0 = a
        while t0 < b - .01:
            (r1, r2), ch = CH[bar % 4]; L = lambda x: t0 + x * B < b - .02
            for i, n in enumerate(ch):
                for q, v in ((0, .85), (2.5, .5)):
                    if L(q): m.add(keys(n, 1.5 if q else 1.9, v), t0 + q * B + i * .012, .62 * lv, -.45 + .22 * i)
            if riff:
                for q, n in (RIFF2 if bar % 4 == 3 else RIFF):
                    if L(q): m.add(pluck(n - (1 if bar % 4 == 3 and n == 72 else 0), 1.1, 1.15), t0 + q * B + (swing if (q * 4) % 2 else 0), .78 * lv * riff, .25); m.add(bell(n, 1.1), t0 + q * B + .75 * B, .16 * lv * riff, -.5) # dotted echo
            if bass:
                for q, n, d, gl in ((0, r2 if r2 < 32 else r2, 1.35, None), (1.5, r2, .42, None), (2.75, r2, .55, r2 + (3 if bar % 2 else 0))):
                    if L(q): low.add(bass808(n + (12 if n < 28 else 0), min(d * B * 2, b - t0 - q * B), gl), t0 + q * B, .8 * bass * lv)
            if drum:
                for q in ((0, 1.5, 2.75) if bar % 2 == 0 else (0, .75, 2.5, 2.75)):
                    if L(q): K(t0 + q * B, .95 * drum)
                for q in (2,):
                    if L(q): drums.add(snare(), t0 + q * B, 1.0 * drum)
                if L(3.75) and bar % 2: drums.add(rim(), t0 + 3.75 * B + swing, .7 * drum, .3)
            if hats:
                for j in range(8):
                    q = j * .5; roll = bar % 2 == 1 and j == 7
                    if L(q):
                        for u in range(4 if roll else 1): drums.add(hat(), t0 + q * B + u * B / 8 + (swing if j % 2 else 0), (.75 if j % 2 == 0 else .48) * hats * (.6 + .13 * u if roll else 1), .35)
                if L(3.5) and bar % 4 == 2: drums.add(hat(1), t0 + 3.5 * B, .55 * hats, .35)
            t0 += 4 * B; bar += 1
    def riser(a, b, g=.5): d = b - a; t = tt(d); x = filt(noise(d), 500, 9000) * (t / d) ** 2.6 + np.sin(2 * np.pi * np.cumsum(180 + 700 * (t / d) ** 2) / SR) * (t / d) ** 3 * .35; m.add(x * env(len(x), .02, .01), a, g)
    def boom(t, g=1): low.add(bass808(26 + 12, 1.7, 33, 3.4), t, g); drums.add(kick(), t, 1.1 * g); m.add(filt(noise(1.3), 60, 1400) * np.exp(-tt(1.3) * 4), t, .5 * g)
    def drone(a, b, g=.5, n=26): t = tt(b - a); x = sum(q * np.sin(2 * np.pi * hz(n) * k * t + k + .7 * np.sin(2 * np.pi * .23 * t)) for k, q in ((1, 1), (2, .7), (3, .45), (4, .25), (6, .12))); m.add(x * env(len(x), .12, .12) * .2, a, g)
    # HOOK: hits on the stressed words, a pulse underneath, everything pulled into the drop at 5.0
    boom(0, 1); boom(f('hit2'), .8); drone(0, 5, .75); boom(f('reveal') + .03, 1)
    for i in range(20): q = i * .25; (q < 4.65) and drums.add(hat(), q, .35 + .3 * q / 5, .3)
    for q in (.5, 1.5, 2.0, 3.0, 3.5, 4.0, 4.25): K(q, .6)
    for q, n in ((.25, 62), (.75, 65), (1.25, 64), (1.75, 57), (2.5, 74), (2.875, 77), (3.25, 76), (3.625, 72), (4.0, 74), (4.25, 69)): m.add(pluck(n, 1.2, 1.1), q, .75, .2)
    riser(3.0, 4.85, .55)
    # THE DROP: 5.0 the groove everybody nods to. Thinner under the girl, bass back for the boss
    boom(5, .7); groove(5, 9.98, 0); groove(10, 12.98, 2, drum=.8, bass=.8); groove(13, 18.9, 0); groove(19, 20.9, 3, drum=0, hats=.6, riff=.6); riser(20.2, 20.95, .2)
    # LUNCHTIME: beat drops out, keys through an old speaker, then nothing at all
    m.add(crackle(f('hush') - 21), 21, .5)
    for q, ns in ((21, CH[0][1]), (22.5, CH[1][1]), (23.75, CH[3][1][:3])): [m.add(filt(keys(n, 2.0, .55), 350, 2200), q + i * .03, .75, -.3 + .15 * i) for i, n in enumerate(ns)]
    for q in (21, 22, 23): drums.add(rim(), q, .5, .3)
    # WAVE: heaviest section
    boom(sc('wave'), 1); groove(sc('wave'), 35.98, 0, 1.0, drum=1.12, bass=1.15); t = sc('wave')
    while t < 35.9: m.add(cello([38, 38, 39, 38, 41, 38, 39, 36][int(round((t - sc('wave')) / .25)) % 8], .28, .02, .1, 1.3), t, .5, -.2); t += .25
    boom(32, .7)
    # STUCK: the same beat, running down like a record with a thumb on it
    q, st, k = 36.0, .5, 0
    while q < 40.1: low.add(bass808([38, 37, 35, 33, 31, 29, 28, 27][min(k, 7)], min(1.5, st * 1.3), None, 2.2), q, .85 - .06 * k); drums.add(kick(), q, .7 - .06 * k); m.add(filt(keys([69, 68, 65, 62, 59, 56, 53, 50][min(k, 7)], 1.8, .7), 0, 2600 - 250 * k), q, .8); m.add(filt(keys([65, 64, 61, 58, 55, 52, 49, 46][min(k, 7)], 1.8, .7), 0, 2600 - 250 * k), q, .7); q += st; st *= 1.2; k += 1
    # THE COST: no beat. Keys and crackle only
    m.add(crackle(4.7), 40.6, .45)
    for q, ns, v in ((40.55, [50, 57, 65, 69], .6), (42.05, [46, 57, 62, 65], .5), (43.55, [43, 55, 58, 65, 70], .5), (44.6, [45, 55, 61, 64], .4)): [m.add(piano(n, 4.0, v * .8), q + i * .05, .42, -.3 + .2 * i) for i, n in enumerate(ns)]
    # COURT: groove sneaks back on bass and rim, full on the verdict
    groove(sc('blame') + .5, f('gavel') - .05, 0, .95, drum=.75, riff=.8); boom(f('gavel') + .1, .8); [m.add(keys(n, 2.2, .8), f('gavel') + .1 + i * .02, .7) for i, n in enumerate((50, 57, 62, 66, 69))]
    # SUMMER: same groove in the sun (D major colour), then the filter closes and it pulls back into the hook
    CH[0], CH[1], CH[2], CH[3] = ([38, 26], [57, 61, 66, 69, 76]), ([31, 31], [59, 62, 66, 69, 74]), ([38, 26], [57, 62, 66, 69, 73]), ([33, 33], [55, 61, 64, 67, 73]); RIFF[:] = [(0, 78), (.75, 81), (1.5, 76), (2.25, 74), (3, 73), (3.5, 69)]; RIFF2[:] = [(0, 74), (.75, 73), (1.5, 69), (2.5, 67)]
    groove(52, 57.9, 0, .95, drum=.8, bass=.85); drone(56.5, 60, .75); riser(57.6, 59.97, .5)
    for i in range(8): drums.add(hat(), 58 + i * .25, .3 + .05 * i, .3); (i % 2 == 0) and K(58 + i * .25, .5)
    # glue: everything tonal ducks a touch on each kick, that's the bounce
    pump = np.ones(len(m.b)); w = int(.22 * SR)
    for q in kicks: i = int(q * SR); pump[i:i + w] = np.minimum(pump[i:i + w], np.linspace(.45, 1, w))
    out = reverb(m.b, 1.3, .24) * pump[:, None] * 1.0 + reverb(drums.b, .5, .1, 7000) + low.b * .9
    w = np.ones(len(out)); ram = int(.04 * SR)
    for x, y in ((f('hush'), f('rivet1') + 1.3),): i, j = int(x * SR), int(y * SR); w[i:j] = 0; w[i - ram:i] = np.linspace(1, 0, ram)
    return (out * w[:, None])[:N]

def fx():
    x = Bus(); big = Bus(); f = lambda k: F(C[k]); uf = f('reveal')
    # 1 hook: syrup, wreckage, then rivets weeping and a big wet brush
    big.add(thud(46, 1.0), 0, 1.0); x.add(goop(f('leaks') + .02, lambda u: .8 + .2 * u, 8), 0, 1.35); x.add(swish(.5, 90, 900), 0, .8); big.add(groan(1.5, 62), .5, .5); [x.add(rustle(.4), q, .35, p) for q, p in ((.3, .5), (1.0, -.5), (1.7, .4))]; big.add(thud(50, .8), f('hit2'), .8); x.add(swish(.8, 120, 1600), uf - .1, 1.1); x.add(goop(.9, lambda u: 1 - .5 * u, 14), uf, 1.0)
    big.add(rivet(.5), f('leaks'), .55, .2); big.add(groan(1.0, 70), f('leaks') + .02, .8); [x.add(drop(q), f('leaks') + a, .8, p) for q, a, p in ((210, .12, -.3), (170, .36, .3), (240, .55, 0), (150, .75, -.5))]
    x.add(swish(.85, 250, 2600), f('paint'), 1.7); x.add(goop(.7, dens=14), f('paint'), .5); x.add(tap(.5), f('paint') + .05, 1.4); x.add(swish(.45, 300, 5000), 4.98, 1.0); x.add(fold_(.4), 5.0, .9)
    # 2 tank
    x.add(swish(1.3, 150, 900), 5.05, .7); [(x.add(fold_(.34), 5 + (18 + a) / 30 + .05, .75, p), x.add(tap(R.uniform(.7, 1.2)), 5 + (18 + a) / 30 + .32, .8, p)) for a, p in ((0, -.7), (3, .7), (6, -.4), (9, .4), (14, -.8), (18, .8), (22, -.6), (26, .7), (32, .1), (34, 0))]
    [x.add(tap(1.7), 7.1 + i * .27, .22, -.2 + .1 * (i % 5)) for i in range(11)]; x.add(rustle(1.2, 25), 6.9, .35, .3); x.add(rustle(1.0, 25), 8.6, .3, -.3)
    # 3 candy
    x.add(goop(1.0, lambda u: .3 + .4 * u, 9), 10, .55); x.add(creak(.45), 10.1, .4); x.add(drop(240), f('dropSnap'), .7); t = tt(.3); x.add(swish(.34, 500, 1800), f('dropSnap') + .05, .3); x.add(drop(170), f('dropLand'), 1.1, .1); x.add(filt(noise(.3), 900, 3500) * np.exp(-t * 30) * .3 + np.sin(2 * np.pi * 740 * t) * np.exp(-t * 22) * .25, f('dropLand'), .8, .1); x.add(rustle(.3), 11.6, .3)
    big.add(groan(.95, 62), f('groan1') - .05, .85)
    # 4 cover-up
    x.add(rustle(.5, 30), 13.3, .3, -.5); [x.add(tick(0), 15.2 + i * .2, .5, .3) for i in range(5)]; x.add(fold_(.3), 14.95, .4, .3); b = f('brush') - .13; x.add(swish(.55, 250, 2400), b, 1.6); x.add(goop(.5, dens=12), b, .5); x.add(tap(.5), b + .05, 1.4); x.add(tap(.6), b + .45, 1)
    for i in range(9): x.add(swish(.3, 700, 3200), 16.9 + i * .21, .3, -.3 + .1 * (i % 3))
    big.add(groan(1.45, 56), f('groan2'), .95); x.add(rustle(.25, 90), f('dripThrough'), .6, .2); x.add(tap(1.4), f('dripThrough'), .6, .2); x.add(goop(1.4, lambda u: .3 + .5 * u, 9), f('dripThrough'), .5)
    # 5 silence
    [x.add(tap(.9), 21.15 + i * .42, .24, .3) for i in range(5)]; x.add(rustle(1.6, 10), 21.2, .25, -.3); [x.add(filt(noise(.09), 500, 1800) * np.hanning(int(.09 * SR)) * .5, 21.3 + i * .31, .28, -.3) for i in range(7)]
    big.add(groan(2.3 if f('hush') - f('groan3') > 2.3 else max(1.36, f('hush') - f('groan3') - .02), 49), f('groan3'), .7)
    for i in range(12): t = tt(.05); x.add(np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 90) * .3, f('tremble') + i * .075, .35 * (1 - i / 16), .3)
    # full second of nothing... then
    hero = np.array([775, 784, 786]); many = 792 + np.sort(R.integers(0, 14, 24)); 
    for i, q in enumerate(np.concatenate([hero, many])): big.add(rivet(1 if i < 3 else .6), q / 30, [1.15, 1.05, 1.0][i] if i < 3 else .62, 0 if i == 0 else R.uniform(-.8, .8))
    big.add(groan(1.3, 74), 26.1, .8); x.add(tear(.62), f('split') - .1, 1.7); x.add(tear(.5), f('split') + .1, 1.2, .4); big.add(thud(44, 1.2), f('split') + .1, 1.4)
    # 6-7 wave and damage
    x.add(goop(9.9, lambda u: min(1, u * 14) * (1 if u < .85 else 1 - (u - .85) * 2.4), 11), 26.5, 1.9)
    for i in range(26): q = 27.6 + i * .17; x.add(tap(R.uniform(.5, 1.1)), q, R.uniform(.2, .5), R.uniform(-.8, .4)); 
    for i in range(7): x.add(rustle(.5, 80), 27.6 + i * .62, .42, R.uniform(-.8, .8))
    x.add(fold_(.3), f('ruler'), .9, .5); x.add(tap(1.2), f('ruler') + .22, 1, .5); x.add(tap(1.5), f('ruler') + .45, .6, .5)
    for i in range(5): q = F(C['crush'] - 1 + i * 7); p = -.7 + i * .35; x.add(creak(.35), q, .8, p); x.add(tear(.32), q + .12, .7, p); x.add(fold_(.35), q + .22, 1.1, p); big.add(thud(50 + 5 * i, .8), q + .37, .85, p)
    big.add(bend_(1.7), f('bend') - .05, 1.15, .2); [big.add(rivet(.5), f('bend') + d_, .32, p) for d_, p in ((.25, .3), (.5, .5), (.7, .1))]
    d_ = f('trainStop') - f('elStart'); t = tt(d_); sq = np.sin(2 * np.pi * np.cumsum(1900 - 700 * (t / d_) ** 2 + 40 * np.sin(2 * np.pi * 31 * t)) / SR) * np.clip(t / d_, 0, 1) ** 1.5 * .1; x.add(sq + filt(noise(d_), 100, 480) * .22 * (1 - .7 * t / d_), f('elStart'), .8, -.4); big.add(thud(70, .5), f('trainStop'), .6, -.2)
    # 8 stuck: everything slower
    x.add(goop(4.5, lambda u: .75 * (1 - u) ** .8 + .12, 5, 24, 85), 36, 1.45); [x.add(drop(R.uniform(55, 95)), q, .7, p) for q, p in ((36.5, -.3), (37.3, .3), (38.3, 0), (39.5, -.1))]; [x.add(tap(.6), 37.4 + i * .55 * (1 + i * .1), .2, .4 - .2 * i) for i in range(5)]
    # 9 cost: only the small sound of each lantern catching
    for i, q in enumerate(T['lights']): t = tt(.35); x.add((filt(noise(.35), 700, 3000) * np.exp(-t * 26) * .22 + np.sin(2 * np.pi * 210 * t) * np.exp(-t * 30) * .12), q / 30, .34, -.7 + 1.4 * ((i * 7) % 21) / 20)
    # 10 blame
    x.add(rustle(.4), 45.5, .4); x.add(swish(.8, 150, 800), f('courtPull'), .5)
    for i in range(24): x.add(fold_(.14) * .6 + 0, f('courtPull') + .25 + i * .117, .34, -.5); 
    for i in range(6): x.add(tap(.7), f('courtPull') + .3 + i * .47, .4, -.5)
    big.add(knock(), f('gavel') + .1, 1.35, .1); big.add(knock(), f('gavel') + .29, .55, .1); x.add(rustle(.6, 70), f('gavel') + .35, .5, .1); x.add(fold_(.4) * .7, f('gavel') + .3, .5)
    # 11 summer and loop
    [x.add(tap(1.15), 52.12 + i * .35, .34, -.6 + i * .12) for i in range(5)]; x.add(rustle(.7, 22), 53.4, .25); x.add(rustle(1.4, 14), 55, .2, .4); [x.add(tap(.8), 52.4 + i * .37, .1, .6) for i in range(9)]
    x.add(filt(noise(.9), 900, 2600) * np.sin(np.pi * tt(.9) / .9) ** 2 * .1, f('sniff') + .1, .5, -.2); x.add(drop(110), f('dropRise'), .9, .1)
    q = f('dropRise'); x.add(goop(60 - q + .0, lambda u: .1 + .85 * min(1, u * 1.35) ** 2 * (1 if u < .9 else 1 - (u - .9) * 2.2), 6), q, 1.25); [x.add(fold_(.3), 59.1 + i * .09, .3, -.6 + i * .25) for i in range(6)]
    out = x.b + reverb(big.b, 1.7, .38, 4200); hs, r1 = int(f('hush') * SR), int(f('rivet1') * SR); out[hs:r1] = 0; r = int(.04 * SR); out[hs - r:hs] *= np.linspace(1, 0, r)[:, None]
    return out[:N]
def save(p, b, peak):
    b = np.tanh(b * peak) ; k = 64; b[:k] = b[:k] * np.linspace(.5, 1, k)[:, None] + b[-1] * np.linspace(.5, 0, k)[:, None]
    os.makedirs('public/audio', exist_ok=True); w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(b, -1, 1) * 32000).astype('<i2').tobytes()); w.close(); print(p, 'peak %.2f rms %.3f' % (abs(b).max(), b.std()))
if __name__ == '__main__': save('public/audio/music.wav', score(), .8); save('public/audio/sfx.wav', fx(), .7)
