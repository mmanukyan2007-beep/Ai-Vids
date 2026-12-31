# The Wave That Wasn't Water

A 60-second vertical film about the Great Molasses Flood (Boston, January 15, 1919). Remotion + React + TypeScript, 1080x1920, 30 fps, 1800 frames. Every picture is drawn in code and every sound is synthesised, voices included.

**Finished film:** `out/molasses-flood.mp4`

| Command | Does |
|---|---|
| `npm install` | dependencies |
| `npm run studio` | scrub the film |
| `npm run stills` | 3 stills from every scene into `out/stills` |
| `npm run voices` | clean, level and measure the files in `public/voice/` (see `VOICE_LINES.md`, `AUDIO_NEEDED.md`) |
| `npm run audio` | rebuild music and sound effects from the cues in `src/timing.ts` (needs Python + numpy) |
| `npm run render` | write the MP4 |
| `node scripts/avatar.mjs` | redraw the profile pictures into `out/avatar/` |

- `voices/`: the channel's saved voices, reusable in other videos
- `src/timing.ts`: every scene time, line, caption and cue
- `src/lib/paper.ts`: cut-paper engine (torn edge, grain, map and ledger patterns, shadows)
- `src/lib/goo.ts`: the molasses (shapes drawn in canvas, surface shaded in WebGL)
- `src/lib/stage.tsx`: camera, parallax layers, lamp. Objects run on twos; camera and molasses run at 30 fps
- `src/components/`: characters, scenery, captions. `src/scenes/`: one file per scene, plus the `Sheet` model sheet

Rendering needs WebGL (`--gl=swangle` works without a GPU). Set `REMOTION_BROWSER` to use a specific Chrome.
Caption font: Anton, SIL Open Font License (`public/fonts/`).
