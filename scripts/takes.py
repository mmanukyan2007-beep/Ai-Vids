"""Record several takes of all 17 lines with voices/. usage: QWEN_TTS=<model dir> python scripts/takes.py <seed> [line...]  -> .cache/takes/NN-<seed>.wav"""
import sys, os, soundfile as sf; sys.path.insert(0, 'voices'); import speak
N, W, B, G = 'storyteller', 'worker', 'boss', 'girl'
L = {1: (N, 'This wave killed twenty-one people.'), 2: (N, "It wasn't water. And the warnings... were painted over."),
 3: (N, 'This tank held two point three million gallons of molasses, right beside a crowded neighborhood.'), 4: (N, 'It leaked from the start.'),
 5: (G, 'Free candy!'), 6: (W, "Boss, she's leaking again."), 7: (B, 'Then paint it brown.'),
 8: (N, "So they did. The leaks were still there. You just couldn't see them."), 9: (N, 'January fifteenth. Lunchtime.'), 10: (W, 'You... hear that?'),
 11: (N, 'A wave up to twenty-five feet high, moving about thirty-five miles an hour!'), 12: (N, 'It crushed buildings. It bent the steel of the elevated railway.'),
 13: (N, 'Then the cold syrup thickened, and held people where they fell.'), 14: (N, 'Twenty-one dead. About a hundred and fifty hurt.'),
 15: (B, 'It was a bomb!'), 16: (N, 'The company blamed a bomb. The victims took them to court, and won.'), 17: (N, 'For years, people swore that on hot days, Boston still smelled sweet.')}
if __name__ == '__main__':
    os.makedirs('.cache/takes', exist_ok=True); seed = int(sys.argv[1]); ids = [int(a) for a in sys.argv[2:]] or list(L)
    for v in (N, W, B, G):
        k = [i for i in ids if L[i][0] == v]
        if k:
            for i, (x, sr) in zip(k, speak.say(v, [L[i][1] for i in k], seed)): sf.write(f'.cache/takes/{i:02d}-{seed}.wav', x, sr)
    print('seed', seed, 'done', flush=True)
