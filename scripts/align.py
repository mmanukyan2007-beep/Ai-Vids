"""Word times for the generated voices, from an offline recogniser. Writes public/voice/words.json (frames from the start of each file).
usage: python scripts/align.py <parakeet-tdt model dir>   (needs sherpa-onnx, soundfile; run after pick.py)"""
import sys, json, re, os, glob, subprocess, numpy as np, soundfile as sf, sherpa_onnx
m = sys.argv[1]; T = json.load(open('.cache/timing.json'))
r = sherpa_onnx.OfflineRecognizer.from_transducer(f'{m}/encoder.int8.onnx', f'{m}/decoder.int8.onnx', f'{m}/joiner.int8.onnx', f'{m}/tokens.txt', num_threads=4, model_type='nemo_transducer')
SPOKEN = {'21': 2, '2.3': 3, '25': 2, '35': 2, '150': 4, 'lunchtime.': 2}; out = {}; bad = 0
for l in T['lines']:
    p = f"public/voice/{l['id']}.wav"; a, sr = sf.read(p, dtype='float32'); s = r.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 4, 'f'), a, np.zeros(sr // 2, 'f')])); r.decode_stream(s); q = s.result; h = []
    for t, x in zip(q.tokens, q.timestamps):
        if t[0] in ' ▁' or not h: h.append([t.strip(' ▁').lower(), max(0, (x - .25) * 30)])
        else: h[-1][0] += t.lower()
    want = sum(SPOKEN.get(w.lower(), 1) for w in l['words']); h = h[len(h) - want:] if len(h) > want else h
    if len(h) != want: bad += 1; print('MISMATCH', l['id'], q.text); continue
    st, i = [], 0
    for w in l['words']: st.append(round(h[i][1])); i += SPOKEN.get(w.lower(), 1)
    n = int(np.ceil(len(a) / sr * 30)); out[l['id']] = {'bytes': os.path.getsize(p), 'words': [[b, max(b + 2, (st[k + 1] if k + 1 < len(st) else n))] for k, b in enumerate(st)]}; print(l['id'], '|', q.text)
json.dump(out, open('public/voice/words.json', 'w')); sys.exit(bad)
