import fs from 'node:fs';
import {LINES} from '../src/timing';
const cast: Record<string, string> = {
  NARRATOR: 'Adult, low and warm, slightly rough. Someone telling you a secret across a table. About 145 words a minute, mouth close to the microphone, almost no room echo. Calmer as things get worse. Never shouts, never excited about deaths. Pitch drops slightly at the end of important lines.',
  GIRL: 'About 9. Light, bright and natural, a little out of breath. Real childlike delight, not cute or squeaky.',
  WORKER: 'Forties. Low, dry and tired with a slight rasp. Speaks quietly: he has said this before and nobody listened.',
  BOSS: 'Fifties. Smooth, clipped, bored. Annoyed, not evil. In court: higher, faster, nervous.'};
let o = `# Voice lines to record\n\nNo text-to-speech service is configured in this project, so the current render has **music and sound effects but no voices**. Record these 17 lines (4 performers) and drop them in \`public/voice/\` with exactly these names (.mp3 or .wav).\n\nThen run:\n\n\`\`\`\nnpm run voices   # trims, de-clicks, levels to -16 LUFS, measures real length\nnpm run audio    # re-times the sound effects to match\nnpm run render\n\`\`\`\n\nMouths, captions and the voice-driven actions follow the recordings. The script warns if a read runs past its slot. Nothing is ever sped up.\n\n## Rules for everyone\n\n- Real people in the moment. No cartoon, announcer or exaggerated accents. Clear modern English.\n- Read the words exactly as written. One file per line. Leave about half a second of silence at each end.\n- Quiet, soft room, 10-15 cm from the mic, 48 kHz if possible.\n- Do not imitate or clone a real person's voice.\n\n## Cast\n\n`;
for (const [k, v] of Object.entries(cast)) o += `- **${k}**: ${v}\n`;
o += `\n## Lines\n\n| File | Who | Starts at | Slot length | Line | Direction |\n|---|---|---|---|---|---|\n`;
for (const l of LINES) o += `| \`${l.id}.mp3\` | ${l.who} | ${(l.from / 30).toFixed(1)}s | ${((l.to - l.from) / 30).toFixed(1)}s | ${l.text} | ${l.direction} |\n`;
o += `\nSay the numbers as: 1919 = "nineteen nineteen", 21 = "twenty-one", 2.3 = "two point three", 15th = "fifteenth", 150 = "a hundred and fifty".\n`;
fs.writeFileSync('VOICE_LINES.md', o);
