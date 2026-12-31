"""Say anything in one of the channel's saved voices. Each voice is a folder: voice.wav (how it sounds) + voice.json (its words and description).

  python voices/speak.py storyteller "The ship was three days late." out.wav [--takes 4]

Needs: pip install qwen-tts soundfile, ffmpeg, and the model folder (about 4.3 GB, once):
  hf download Qwen/Qwen3-TTS-12Hz-1.7B-Base --local-dir <folder>     then set QWEN_TTS=<folder>
Punctuation is the direction: "..." = a held pause, "!" = push, short sentences = weight."""
import argparse, json, os, subprocess, sys, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); _m = None; _p = {}
def model():
    global _m
    if _m is None:
        import torch; from qwen_tts import Qwen3TTSModel
        gpu = torch.cuda.is_available(); _m = Qwen3TTSModel.from_pretrained(os.environ.get('QWEN_TTS', 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'), device_map='cuda:0' if gpu else 'cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
    return _m
def prompt(voice):
    if voice not in _p: d = f'{HERE}/{voice}'; _p[voice] = model().create_voice_clone_prompt(ref_audio=f'{d}/voice.wav', ref_text=json.load(open(f'{d}/voice.json'))['text'])
    return _p[voice]
def say(voice, texts, seed=1):
    """raw takes, one per text -> [(samples, rate)]"""
    import torch; torch.manual_seed(seed)
    w, sr = model().generate_voice_clone(text=list(texts), language=['English'] * len(texts), voice_clone_prompt=prompt(voice) * len(texts)); return [(a, sr) for a in w]
# close-mic warmth, less box, a little bite, gentle levelling, a breath of room
FINISH = 'highpass=f=62,equalizer=f=125:t=q:w=0.9:g=2.5,equalizer=f=380:t=q:w=1:g=-2,equalizer=f=3600:t=q:w=1.1:g=2,deesser=i=0.25,acompressor=threshold=-21dB:ratio=2.6:attack=9:release=130,aecho=0.92:0.6:19|31|47:0.045|0.035|0.022'
def finish(x, sr, out, plain=False): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', 'highpass=f=80' if plain else FINISH, '-c:a', 'pcm_s16le', out], input=np.asarray(x, 'f4').tobytes(), check=True)
def tighten(x, sr, cap=.3, keep=.04):
    """trim the ends and shorten over-long gaps. Never changes the speed of the words."""
    h = sr // 200; e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); on = e > max(.004, e.max() * .025); i = np.where(on)[0]; a, b = max(0, i[0] - int(keep * 200)), min(len(on), i[-1] + int(.07 * 200)); out = []; k = a
    while k < b:
        j = k
        while j < b and on[j] == on[k]: j += 1
        seg = x[k * h:j * h]; n = int(cap * sr)
        if not on[k] and len(seg) > n: # crossfade the two halves of the gap
            l, r = seg[:n // 2].copy(), seg[-(n - n // 2):].copy(); f = min(120, len(l), len(r)); r[:f] = r[:f] * np.linspace(0, 1, f); l[-f:] *= np.linspace(1, 0, f); seg = np.concatenate([l, r])
        out.append(seg); k = j
    return np.concatenate(out)
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('voice'); p.add_argument('text'); p.add_argument('out'); p.add_argument('--takes', type=int, default=1); a = p.parse_args()
    for s in range(1, a.takes + 1):
        x, sr = say(a.voice, [a.text], s)[0]; o = a.out if a.takes == 1 else a.out.replace('.wav', f'-{s}.wav'); finish(tighten(x, sr, .7), sr, o); print(o, round(len(x) / sr, 1), 's')
