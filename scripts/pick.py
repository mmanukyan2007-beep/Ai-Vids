"""Choose the best take of each line: right words, fits its slot, most expressive. Finishes it into public/voice/. usage: python scripts/pick.py <parakeet dir> [07=3 ...forced picks]"""
import sys, glob, re, os, json, numpy as np, soundfile as sf, sherpa_onnx
sys.path[:0] = ['voices', 'scripts']; import speak; from takes import L
m = sys.argv[1]; force = dict(a.split('=') for a in sys.argv[2:])
r = sherpa_onnx.OfflineRecognizer.from_transducer(f'{m}/encoder.int8.onnx', f'{m}/decoder.int8.onnx', f'{m}/joiner.int8.onnx', f'{m}/tokens.txt', num_threads=4, model_type='nemo_transducer')
SLOT = {1: 65, 2: 86, 3: 160, 4: 43, 5: 34, 6: 57, 7: 44, 8: 127, 9: 77, 10: 32, 11: 133, 12: 121, 13: 122, 14: 131, 15: 36, 16: 150, 17: 175}
GAP = {14: 1.0, 9: .5} # hold the longest pause at least this long
CAP = {1: .14, 2: .2, 3: .12, 6: .2, 7: .12, 8: .4, 9: .45, 12: .4, 14: .9, 15: .1, 16: .45, 17: .5}
def hold(x, sr, sec):
    h = sr // 200; q = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]) < .006; best = (0, 0); a = 0
    for i in range(len(q)): a = a + 1 if q[i] else 0; best = max(best, (a, i))
    n, e = best; add = int(sec * sr) - n * h; m = (e - n // 2) * h; return x if add <= 0 else np.concatenate([x[:m], np.zeros(add), x[m:]])
WHO = {5: 'girl', 6: 'worker', 7: 'boss', 10: 'worker', 15: 'boss'}
NUM = {'21': 'twentyone', '2.3': 'twopointthree', '15th': 'fifteenth', '25': 'twentyfive', '35': 'thirtyfive', '150': 'ahundredandfifty'}
def norm(s): s = re.sub(r'\ba 150\b', '150', s.lower()); return re.sub(r'[^a-z]', '', re.sub(r'\d[\d.]*(th)?(?<!\.)', lambda q: NUM.get(q.group(0), q.group(0)), s))
def hear(x, sr): s = r.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 4), x, np.zeros(sr // 2)]).astype('f4')); r.decode_stream(s); return s.result.text
def spread(x, sr):
    p = []; n = int(sr * .04)
    for i in range(0, len(x) - n, sr // 100):
        q = x[i:i + n] - x[i:i + n].mean()
        if q.std() < .012: continue
        c = np.fft.irfft(np.abs(np.fft.rfft(q, 2 * n)) ** 2)[:n] / (np.arange(n, 0, -1) / n); lo, hi = sr // 450, sr // 60; j = lo + np.argmax(c[lo:hi])
        if c[j] > .55 * c[0]: p.append(12 * np.log2(sr / j))
    return (np.percentile(p, 90) - np.percentile(p, 10), 440 * 2 ** ((np.median(p) - 105.4) / 12)) if len(p) > 5 else (0, 0)
for i, (v, t) in L.items():
    c = []
    for f in sorted(glob.glob(f'.cache/takes/{i:02d}-*.wav')):
        x, sr = sf.read(f); k = re.findall(r'-(\d+)\.', f)[0]; x = speak.tighten(x, sr, CAP.get(i, .3)); x = hold(x, sr, GAP[i]) if i in GAP else x; n = int(np.ceil(len(x) / sr * 30)); h = hear(x, sr); ok = norm(h) == norm(t); s, f0 = spread(x, sr)
        c.append((100 * ok - 6 * max(0, n - SLOT[i]) + min(s, 14), k, n, ok, round(s, 1), round(f0), x, sr, h))
    c.sort(key=lambda a: -a[0]); b = next((q for q in c if q[1] == force.get(f'{i:02d}')), c[0]); o = f'public/voice/{i:02d}-{WHO.get(i, "narrator")}.wav'
    speak.finish(b[6], b[7], o); print(f'{i:02d} slot {SLOT[i]:3d} ->', b[1], '|', '  '.join(f'{q[1]}:{q[2]}f{"" if q[3] else "✗"} {q[4]}st {q[5]}Hz' for q in c), '' if b[3] else '| ' + b[8])
