// npm run voices — takes public/voice/NN-who.(mp3|wav|m4a|aac|ogg|flac), cleans and levels each one, measures it,
// and writes src/voice-manifest.json. timing.ts reads that, so captions, mouths and voice cues follow the real reads.
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {tsImport} from 'tsx/esm/api';
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'public/voice'), out = path.join(dir, 'processed'), FPS = 30, SR = 48000;
fs.mkdirSync(out, {recursive: true});
const man = path.join(root, 'src/voice-manifest.json'); fs.writeFileSync(man, '{}\n');
const {LINES, SCENES} = await tsImport('../src/timing.ts', import.meta.url);
const result = {}, missing = [];
// exact word times exist for the generated voices only; a replaced file (different size) falls back to following its loudness
const wp = path.join(dir, 'words.json'), WORDS = fs.existsSync(wp) ? JSON.parse(fs.readFileSync(wp, 'utf8')) : {};
for (const L of LINES) {
  const src = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'].map((e) => path.join(dir, `${L.id}.${e}`)).find((p) => fs.existsSync(p));
  if (!src) { missing.push(L.id); continue; }
  // trim dead air both ends, remove rumble/clicks, one fixed gain to -16 LUFS (never time-stretched)
  const clean = 'highpass=f=70,adeclick,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse';
  const probe = spawnSync('ffmpeg', ['-hide_banner', '-i', src, '-af', `${clean},apad=whole_dur=3,ebur128=peak=true`, '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(probe.slice(probe.lastIndexOf('Summary')))?.[1] ?? -16), gain = Math.max(-20, Math.min(24, -16 - I));
  const wav = path.join(out, `${L.id}.wav`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', `${clean},volume=${gain}dB,alimiter=limit=0.89:level=false,afade=t=in:d=0.006`, '-ac', '1', '-ar', String(SR), wav]);
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-f', 's16le', '-'], {maxBuffer: 1 << 28}), s = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1), hop = SR / FPS;
  const env = Array.from({length: Math.ceil(s.length / hop)}, (_, i) => { let e = 0; const b = Math.min(s.length, (i + 1) * hop); for (let j = i * hop; j < b; j++) e += s[j] * s[j]; return Math.sqrt(e / hop) / 32768; });
  const top = Math.max(...env, 1e-6); result[L.id] = {frames: env.length, env: env.map((e) => Number((e / top).toFixed(3))), ...(WORDS[L.id]?.bytes === fs.statSync(src).size ? {words: WORDS[L.id].words} : {})};
}
fs.writeFileSync(man, JSON.stringify(result) + '\n');
LINES.forEach((L, i) => { const r = result[L.id]; if (!r) return; const sc = Object.values(SCENES).find(([a, b]) => L.from >= a && L.from < b)[1], lim = Math.min(LINES[i + 1]?.from ?? 1800, sc), over = L.from + r.frames - lim; console.log(`${L.id}: ${(r.frames / FPS).toFixed(2)}s${over > 0 ? `  << ${over} frames past its slot: move SCENES/at in src/timing.ts or do a tighter read` : ''}`); });
console.log(missing.length ? `not recorded yet: ${missing.join(', ')}` : 'all 17 lines present'); console.log('next: npm run audio && npm run render');
