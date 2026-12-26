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

def score():
    m = Bus(); D = 38
    def dr(a, b, lv, notes=(26, 38), at=.6, rl=.8): # continuous low drone, whole cycles per minute so the loop has no click
        i, j = int(a * SR), int(b * SR); t = np.arange(i, j) / SR; x = 0
        for n in notes:
            f = round(hz(n) * 60) / 60
            for k, g in ((1, 1), (2, .55), (3, .3), (4, .12)): x = x + g * np.sin(2 * np.pi * f * k * t + .8 * np.sin(2 * np.pi * (6 / 60) * t + k))
        e = np.ones(len(t)); 
        if a > 0: q = min(int(at * SR), len(t)); e[:q] = np.linspace(0, 1, q) ** 1.5
        if b < 60: q = min(int(rl * SR), len(t)); e[-q:] *= np.linspace(1, 0, q) ** 1.2
        m.add(x * e * lv * .16, a)
    def ticks(a, b, st=.5, g=.5):
        k = 0; t = a
        while t < b - .02: m.add(tick(k % 2 == 0), t, g * (1 if k % 2 == 0 else .7), .25 if k % 2 else -.25); t += st; k += 1
    fz, uf, hush = F(C['freeze']), F(C['reveal']), F(C['hush'])
    dr(0, fz, .9, rl=.03); ticks(0, fz - .05, .5, .55); [m.add(cello(n, fz - .1, .9 if n > 40 else .3, .04), .05, .34) for n in (38, 45)]; m.add(cello(50, fz - 1.3, .9, .04), 1.2, .3)
    dr(uf, 5.4, 1.0, (26, 33), .15); m.add(cello(38, 1.9, .12, .9), uf, .95); m.add(cello(41, 1.7, .3, .9), uf + .15, .6, .3)
    # golden section: a sly little plucked waltz-that-isn't, D minor leaning major
    pat = [50, 57, 62, 65, 57, 62, 64, 57, 48, 55, 60, 64, 55, 60, 62, 55, 46, 53, 58, 62, 53, 58, 65, 62, 45, 52, 57, 61, 52, 57, 64, 61]
    t = 5.0; k = 0
    while t < 20.9:
        n = pat[k % 32]; quiet = 9.95 < t < 11.4 or 16.2 < t < 16.9; m.add(pluck(n, 1.3), t + R.uniform(-.006, .006), (.95 if k % 4 == 0 else .62) * (.45 if quiet else 1), -.3 + .6 * (k % 5) / 4)
        if k % 8 == 0: m.add(pluck(n - 12, 1.9, .8), t, .85)
        if k % 8 == 6 and k > 16: m.add(pluck(n + 12, .8, 1.2), t + .125, .3, .5)
        t += .25; k += 1
    ticks(5, 20.95, .5, .3); m.add(cello(38, 4, 1.4, 1.2), 17.3, .35)
    # silence section: tick slows, thins, and stops
    for q in (21.05, 21.75, 22.5, 23.3, 24.05): m.add(tick(1), q, .5)
    m.add(cello(74, 3.2, 1.2, .5, 1.4) * .5, 21.3, .16, -.4); m.add(pluck(62, 1.6), 21.4, .3); m.add(pluck(57, 1.6), 22.9, .24)
    # wave: low cello motor
    a = F(S['wave'][0]); st = .214; k = 0; t = a - .2
    while t < 35.9: n = [38, 38, 39, 38, 41, 38, 39, 36][k % 8] - (0 if k // 16 % 2 == 0 else 2); m.add(cello(n, .3, .02, .12, 1.3), t, 1.1 if k % 4 == 0 else .72, -.15); t += st; k += 1
    dr(a - .3, 36.3, .95, (26, 27)); m.add(cello(50, 3.8, 1.6, .6), 28.2, .42, .35); m.add(cello(51, 3.9, 1.6, .6), 32.0, .45, .35)
    # stuck: the motor gums up and sinks
    t = 36.0; st = .3; k = 0
    while t < 39.6: m.add(cello([38, 37, 36, 34, 33, 31, 29, 28][min(k, 7)], st * 1.25, .06, st * .5), t, .85 - .07 * k); t += st; st *= 1.24; k += 1
    dr(36, 40.3, .7, (26, 33), .4, 1.2)
    # the cost: one soft piano, nothing else
    for q, n, v in ((40.75, 62, .5), (41.75, 65, .42), (42.75, 69, .4), (43.25, 57, .34), (44.0, 64, .38), (44.0, 45, .3)): m.add(piano(n, 4.2, v), q, .62)
    # court
    a, g = F(S['blame'][0]), F(C['gavel']); ticks(a + 1.2, g, .5, .4); k = 0; t = a + 1.25
    while t < g - .1: m.add(pluck([38, 45, 50, 53, 45, 50, 52, 45, 41, 48, 53, 57, 48, 53, 55, 48][k % 16], 1.0), t, .72 if k % 4 == 0 else .46, .2 - .4 * (k % 3) / 2); t += .25; k += 1
    m.add(cello(38, 3.4, .9, .15), a + 2.8, .62); m.add(pluck(38, 2.4), g + .12, 1); m.add(pluck(50, 2.4), g + .12, .7); m.add(cello(50, 1.1, .1, .8), g + .12, .5)
    # summer, then back under
    for q, n in ((52, 50), (52.5, 57), (53, 62), (53.5, 66), (54, 57), (54.5, 64), (55, 62), (55.5, 55), (56, 59), (56.5, 62), (57, 50), (57.75, 57)): m.add(pluck(n, 2.0, .9), q, .7, .2)
    m.add(cello(50, 3.4, 1.0, 1.0), 52.1, .42); m.add(cello(54, 2.9, 1.0, 1.0), 53.3, .3, .3); m.add(cello(55, 2.4, .9, .9), 55.2, .3); m.add(cello(38, 3.4, 1.4, .8), 56, .5)
    dr(57.4, 60, .9, at=1.9); ticks(58.5, 60, .5, .4)
    out = reverb(m.b, 1.5, .28); w = np.ones(len(out)); ram = int(.03 * SR) # hard stops: nothing rings through the two silences
    for x, y in ((fz + .03, uf - .02), (hush, F(C['rivet1']))): i, j = int(x * SR), int(y * SR); w[i:j] = 0; w[i - ram:i] = np.linspace(1, 0, ram)
    out *= w[:, None]; out[:SR * 6] += 0; return out[:N]

def fx():
    x = Bus(); big = Bus(); f = lambda k: F(C[k]); fz, uf = f('freeze'), f('reveal')
    # 1 hook
    x.add(goop(fz + .02, lambda u: .75 + .25 * u, 4), 0, 1.25); [x.add(swish(.5, 200, 1200), q, .28, p) for q, p in ((.5, -.6), (1.3, .6), (2.1, -.3))]; [x.add(rustle(.4), q, .3, p) for q, p in ((.15, .5), (1.0, -.5), (1.8, .4), (2.4, -.6))]
    x.add(goop(1.75, lambda u: .5 + .6 * u, 7), uf, 1.25); x.add(swish(.9, 90, 500), uf, .7); x.add(drop(120), f('screenDrip'), .8, .2); x.add(drop(90), f('screenDrip') + .8, .6, .2)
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
    a, b = int((fz + .03) * SR), int((uf - .02) * SR); out[a:b] = 0; out[a - r:a] *= np.linspace(1, 0, r)[:, None]
    return out[:N]
def save(p, b, peak):
    b = np.tanh(b * peak) ; k = 64; b[:k] = b[:k] * np.linspace(.5, 1, k)[:, None] + b[-1] * np.linspace(.5, 0, k)[:, None]
    os.makedirs('public/audio', exist_ok=True); w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(b, -1, 1) * 32000).astype('<i2').tobytes()); w.close(); print(p, 'peak %.2f rms %.3f' % (abs(b).max(), b.std()))
save('public/audio/music.wav', score(), .85); save('public/audio/sfx.wav', fx(), .7)
