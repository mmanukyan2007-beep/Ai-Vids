import {LINES, lineOf, manifest} from '../timing';
import {clamp} from './math';
export type Mouth = 'closed' | 'small' | 'open' | 'wide' | 'round' | 'teeth';
const MAP: Record<string, Mouth> = {a: 'open', e: 'wide', i: 'wide', o: 'round', u: 'round', w: 'round', q: 'round', m: 'closed', b: 'closed', p: 'closed', f: 'teeth', v: 'teeth', s: 'teeth', z: 'teeth', t: 'teeth', d: 'teeth', c: 'teeth', x: 'teeth', j: 'teeth', y: 'wide', h: 'small', l: 'small', n: 'small', r: 'small', g: 'small', k: 'small'};
/** mouth shape for dialogue line n at frame f. Uses the recording's loudness when there is one. */
export const mouthAt = (n: number, f: number): Mouth => {
  const L = lineOf(n), w = L.words.find((q) => f >= q.from && f < Math.max(q.to, q.from + 3));
  if (!w) return 'closed';
  const env = manifest[L.id]?.env?.[Math.round(f - L.from)];
  if (env !== undefined && env < 0.06) return 'closed';
  const k = w.w.toLowerCase().replace(/[^a-z]/g, '').replace(/(.)\1/g, '$1').replace(/e$/, '').replace(/ck/g, 'k').replace(/th/g, 't') || 'o';
  const m = MAP[k[Math.min(k.length - 1, Math.floor(clamp((f - w.from) / Math.max(1, w.to - w.from)) * k.length))]] ?? 'small';
  return env !== undefined && env < 0.25 && (m === 'open' || m === 'wide') ? 'small' : m;
};
/** 0..1 bump on the stressed words: drives brows, nods and hands */
export const stress = (n: number, f: number) => {
  let s = 0; for (const w of lineOf(n).words) if (w.key) { const u = (f - w.from + 3) / 14; if (u > 0 && u < 1) s = Math.max(s, Math.sin(u * Math.PI)); } return s;
};
export const speaking = (n: number, f: number) => f >= lineOf(n).from && f < lineOf(n).to;
export const anyVoice = (f: number) => LINES.some((l) => manifest[l.id] && f >= l.from - 4 && f < l.to + 6);
