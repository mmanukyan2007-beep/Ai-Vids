"""Word times for the generated voices, from an offline recogniser. Writes public/voice/words.json (frames from the start of each file).
usage: python scripts/align.py <parakeet-tdt model dir>   (needs sherpa-onnx, soundfile; run after pick.py)"""
import sys, json, re, os, glob, subprocess, numpy as np, soundfile as sf, sherpa_onnx
m = sys.argv[1]; T = json.load(open('.cache/timing.json'))
r = sherpa_onnx.OfflineRecognizer.from_transducer(f'{m}/encoder.int8.onnx', f'{m}/decoder.int8.onnx', f'{m}/joiner.int8.onnx', f'{m}/tokens.txt', num_threads=4, model_type='nemo_transducer')
NUM = {'21': 'twentyone', '2.3': 'twopointthree', '15th': 'fifteenth', '25': 'twentyfive', '35': 'thirtyfive', '150': 'ahundredandfifty'}; out = {}; bad = 0
def norm(w): w = w.lower().strip('.,!?'); return NUM.get(w) or re.sub(r'[^a-z]', '', w)
for l in T['lines']:
    p = f"public/voice/{l['id']}.wav"; a, sr = sf.read(p, dtype='float32'); s = r.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 4, 'f'), a, np.zeros(sr // 2, 'f')])); r.decode_stream(s); q = s.result; h = []
    for t, x in zip(q.tokens, q.timestamps):
        if t[0] in ' ▁' or not h: h.append([t.strip(' ▁').lower(), max(0, (x - .25) * 30)])
        else: h[-1][0] += t.lower()
    chars = [(c, t) for w, t in h for c in norm(w)]; want = ''.join(norm(w) for w in l['words']) # match letter by letter, so "21" and "twenty-one" agree
    if ''.join(c for c, _ in chars) != want: bad += 1; print('MISMATCH', l['id'], q.text); continue
    st, i = [], 0
    for w in l['words']: st.append(round(chars[i][1])); i += len(norm(w))
    n = int(np.ceil(len(a) / sr * 30)); out[l['id']] = {'bytes': os.path.getsize(p), 'words': [[b, max(b + 2, (st[k + 1] if k + 1 < len(st) else n))] for k, b in enumerate(st)]}; print(l['id'], '|', q.text)
json.dump(out, open('public/voice/words.json', 'w')); sys.exit(bad)
