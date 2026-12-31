# The channel's voices

| Folder | Who |
|---|---|
| `storyteller/` | **The narrator. Use this one in every video.** Deep, gravelly, dramatic |
| `girl/` | The girl in the red scarf |
| `worker/` | Tired working man |
| `boss/` | Arrogant company boss |

Each folder holds `voice.wav` (how the voice sounds) and `voice.json` (the words in it, and the description it was designed from). Keep both: together they *are* the voice.

All four are original voices, designed from a written description with Qwen3-TTS (Apache-2.0). None is a recording or copy of a real person.

## Use one in another video

```
pip install qwen-tts soundfile
hf download Qwen/Qwen3-TTS-12Hz-1.7B-Base --local-dir qwen-base     # once, 4.3 GB
QWEN_TTS=qwen-base python voices/speak.py storyteller "The ship was three days late." line.wav --takes 4
```

Every take is a little different. Listen and keep the best. `...` is a held pause, `!` is a push, short sentences add weight.

`voice.wav` can also be loaded into other voice tools that accept a sample.
