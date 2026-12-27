# Audio status

Nothing is missing.

| File | Contents | Source |
|---|---|---|
| `public/audio/music.wav` | dark half-time beat in D minor: 808 bass, drums, electric piano, plucked riff. Drops at 5.0s, stops before the tank bursts, no beat in Scene 9 | original, `scripts/synth.py` |
| `public/audio/sfx.wav` | paper, tank groans, rivets, molasses rumble, brush, brakes, gavel, lanterns | original, `scripts/synth.py` |
| `public/voice/*.wav` | 17 lines, four characters | `scripts/tts.py`: Kokoro-82M model, Apache-2.0, stock synthetic voices, no real person cloned |

Optional upgrade: real performers. See `VOICE_LINES.md`.

The music drops 12 dB under voices.

## Regenerating the voices

Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` (github.com/thewh1teagle/kokoro-onnx, release `model-files-v1.0`), `pip install kokoro-onnx soundfile sherpa-onnx`, then `python scripts/tts.py <model dir>`. `scripts/align.py` adds exact word times for the captions. Then `npm run voices && npm run audio && npm run render`.
