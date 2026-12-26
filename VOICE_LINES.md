# Voice lines to record

No text-to-speech service is configured in this project, so the current render has **music and sound effects but no voices**. Record these 17 lines (4 performers) and drop them in `public/voice/` with exactly these names (.mp3 or .wav).

Then run:

```
npm run voices   # trims, de-clicks, levels to -16 LUFS, measures real length
npm run audio    # re-times the sound effects to match
npm run render
```

Mouths, captions and the voice-driven actions follow the recordings. The script warns if a read runs past its slot. Nothing is ever sped up.

## Rules for everyone

- Real people in the moment. No cartoon, announcer or exaggerated accents. Clear modern English.
- Read the words exactly as written. One file per line. Leave about half a second of silence at each end.
- Quiet, soft room, 10-15 cm from the mic, 48 kHz if possible.
- Do not imitate or clone a real person's voice.

## Cast

- **NARRATOR**: Adult, low and warm, slightly rough. Someone telling you a secret across a table. About 145 words a minute, mouth close to the microphone, almost no room echo. Calmer as things get worse. Never shouts, never excited about deaths. Pitch drops slightly at the end of important lines.
- **GIRL**: About 9. Light, bright and natural, a little out of breath. Real childlike delight, not cute or squeaky.
- **WORKER**: Forties. Low, dry and tired with a slight rasp. Speaks quietly: he has said this before and nobody listened.
- **BOSS**: Fifties. Smooth, clipped, bored. Annoyed, not evil. In court: higher, faster, nervous.

## Lines

| File | Who | Starts at | Slot length | Line | Direction |
|---|---|---|---|---|---|
| `01-narrator.mp3` | NARRATOR | 0.1s | 2.7s | In 1919, a wave killed 21 people in Boston. | Quiet, matter-of-fact. Close to the mic. No drama at all. |
| `02-narrator.mp3` | NARRATOR | 3.4s | 1.3s | It wasn't water. | Lower and slower than line 1. Let the pitch fall on "water". |
| `03-narrator.mp3` | NARRATOR | 5.2s | 4.7s | This tank held 2.3 million gallons of molasses, right beside a crowded neighborhood. | Warm, telling a secret. Slight weight on "million" and "crowded". |
| `04-narrator.mp3` | NARRATOR | 10.1s | 1.3s | It leaked from the start. | Dry and simple. A small shrug in the voice. |
| `05-girl.mp3` | GIRL | 11.7s | 0.8s | Free candy! | Delighted, a little out of breath. Real, not cute or squeaky. |
| `06-worker.mp3` | WORKER | 13.2s | 1.7s | Boss, she's leaking again. | Tired, worried, low and dry. He has said this before. |
| `07-boss.mp3` | BOSS | 15.2s | 1.3s | Then paint it brown. | Bored, clipped, checking his watch. Annoyed, not evil. |
| `08-narrator.mp3` | NARRATOR | 16.7s | 4.1s | So they did. The leaks were still there. You just couldn't see them. | Dry. Beat after "did". Drop the pitch on "see them". |
| `09-narrator.mp3` | NARRATOR | 21.3s | 2.0s | January 15th. Lunchtime. | Almost a whisper. Leave a gap between the two sentences. |
| `10-worker.mp3` | WORKER | 23.8s | 0.9s | You hear that? | He stops chewing first. Quiet, uneasy, to nobody in particular. |
| `11-narrator.mp3` | NARRATOR | 27.7s | 4.1s | A wave up to 25 feet high, moving about 35 miles an hour. | Steady and a little faster. Never excited. |
| `12-narrator.mp3` | NARRATOR | 32.2s | 3.7s | It crushed buildings. It bent the steel of the elevated railway. | Calm. Two separate facts, with a breath between them. |
| `13-narrator.mp3` | NARRATOR | 36.3s | 4.0s | Then the cold syrup thickened, and held people where they fell. | Slower. Let every word stick a little. |
| `14-narrator.mp3` | NARRATOR | 41.1s | 3.6s | 21 dead. About 150 hurt. | Soft, no drama. A full second between the sentences. |
| `15-boss.mp3` | BOSS | 45.6s | 1.1s | It was a bomb! | Too loud, higher and faster than line 7. Nervous. |
| `16-narrator.mp3` | NARRATOR | 47.0s | 4.9s | The company blamed a bomb. The victims took them to court, and won. | Firm. Small pause before "and won". Pitch falls on "won". |
| `17-narrator.mp3` | NARRATOR | 52.2s | 5.5s | For years, people swore that on hot days, Boston still smelled sweet. | Warm, a little haunted. The last word nearly disappears. |

Say the numbers as: 1919 = "nineteen nineteen", 21 = "twenty-one", 2.3 = "two point three", 15th = "fifteenth", 150 = "a hundred and fifty".
