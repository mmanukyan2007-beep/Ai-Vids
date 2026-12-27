"""Generate the 17 voice lines with Kokoro (Apache-2.0, stock synthetic voices, runs offline; no real person is cloned).
usage: python scripts/tts.py <dir with kokoro-v1.0.onnx + voices-v1.0.bin> [line numbers...]
A human recording can replace any file later: same name in public/voice/, then npm run voices."""
import sys, json, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
d = sys.argv[1]; only = {int(a) for a in sys.argv[2:]}
k = Kokoro(f'{d}/kokoro-v1.0.onnx', f'{d}/voices-v1.0.bin'); S = k.get_voice_style
mix = lambda **w: sum(S(n) * v for n, v in w.items())
NARR = mix(am_michael=.6, am_onyx=.4)                 # low, warm, close
GIRL = mix(af_bella=.6, af_heart=.4)
WORK = mix(am_echo=.6, am_adam=.4)
BOSS = mix(am_fenrir=.5, am_eric=.5)
# (voice, pace, pitch, [text | silence in seconds]). pitch shifts by resampling a slower/faster take, so the pace you hear is `pace`.
L = {
 1: (NARR, 1.05, 1, ['This wave killed twenty-one people.']),
 2: (NARR, 1.06, 1, ["It wasn't water.", .1, 'And the warnings were painted over.']),
 3: (NARR, 1.08, 1, ['This tank held two point three million gallons of molasses, right beside a crowded neighborhood.']),
 4: (NARR, 1.0, 1, ['It leaked from the start.']),
 5: (GIRL, .95, 1.3, ['Free candy!']),
 6: (WORK, .95, .95, ["Boss, she's leaking again."]),
 7: (BOSS, 1.0, .93, ['Then paint it brown.']),
 8: (NARR, .98, 1, ['So they did.', .22, "The leaks were still there.", .15, "You just couldn't see them."]),
 9: (NARR, .95, 1, ['January fifteenth.', .2, 'Lunchtime.']),
 10: (WORK, .92, .95, ['You hear that?']),
 11: (NARR, 1.05, 1, ['A wave up to twenty-five feet high, moving about thirty-five miles an hour.']),
 12: (NARR, 1.0, 1, ['It crushed buildings.', .12, 'It bent the steel of the elevated railway.']),
 13: (NARR, .87, 1, ['Then the cold syrup thickened, and held people where they fell.']),
 14: (NARR, .85, 1, ['Twenty-one dead.', .7, 'About a hundred and fifty hurt.']),
 15: (BOSS, 1.05, 1.03, ['It was a bomb!']),
 16: (NARR, 1.0, 1, ['The company blamed a bomb.', .15, 'The victims took them to court, and won.']),
 17: (NARR, .9, 1, ['For years, people swore that on hot days, Boston still smelled sweet.']),
}
WHO = {5: 'girl', 6: 'worker', 7: 'boss', 10: 'worker', 15: 'boss'}
def trim(x, sr, keep=.04):
    e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); i = np.where(e > .004)[0]; q = int(keep * sr); return x[max(0, i[0] - q):i[-1] + q]
for n, (v, pace, pitch, parts) in L.items():
    if only and n not in only: continue
    out = []
    for p in parts:
        if not isinstance(p, str): out.append(np.zeros(int(p * 24000))); continue
        a, sr = k.create(p, voice=v, speed=pace / pitch, lang='en-us'); a = trim(a, sr)
        if pitch != 1: a = np.interp(np.arange(0, len(a) - 1, pitch), np.arange(len(a)), a)
        out.append(a)
    x = np.concatenate(out); f = f'public/voice/{n:02d}-{WHO.get(n, "narrator")}.wav'; sf.write(f, x, 24000); print(f, round(len(x) / 24000, 2), 's =', round(len(x) / 800), 'frames')
