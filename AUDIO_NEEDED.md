# Audio status

Nothing is missing.

| File | Contents | Source |
|---|---|---|
| `public/audio/music.wav` | dark half-time beat in D minor: 808 bass, drums, electric piano, plucked riff. Drops at 5.0s, stops before the tank bursts, no beat in Scene 9 | original, `scripts/synth.py` |
| `public/audio/sfx.wav` | paper, tank groans, rivets, molasses rumble, brush, brakes, gavel, lanterns | original, `scripts/synth.py` |
| `public/voice/*.wav` | 17 lines, four characters | original designed voices in `voices/`, Qwen3-TTS (Apache-2.0), no real person copied |

Optional upgrade: real performers. See `VOICE_LINES.md`.

The music drops 12 dB under voices.

## Re-recording the voices

See `voices/README.md` for setup. Then, with `QWEN_TTS=<model folder>`:

1. `python scripts/takes.py 1` (then 2, 3, ...) records every line; add line numbers to redo only those
2. `python scripts/pick.py <parakeet folder>` keeps the best take of each; `07=3` forces take 3 of line 7
3. `python scripts/align.py <parakeet folder>` finds exact word times for the captions
4. `npm run voices && npm run audio && npm run render`

The parakeet folder is `sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8` from the k2-fsa/sherpa-onnx `asr-models` release (`pip install sherpa-onnx`).
