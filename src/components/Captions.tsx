/** Burned-in captions. Word pops are keyed to the word times in timing.ts. */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CUE, LINES, SCENES} from '../timing';
import {C} from '../lib/palette';
import {hash} from '../lib/math';

const SIZE: Record<string, number> = {'14-narrator': 96, '01-narrator': 136, '02-narrator': 128};
/** vertical centre of the caption block. Safe zone is y 288..1440, x ..918 */
const Y: Record<string, number> = {'01-narrator': 930, '02-narrator': 930, '14-narrator': 450, '15-boss': 1300, '05-girl': 1325, '04-narrator': 1310};
const torn = (seed: number, w = 100, h = 100) => { const p: string[] = [], n = 26; const j = (i: number) => (hash(seed * 97 + i) - 0.5); for (let i = 0; i <= n; i++) p.push(`${(i / n) * w}% ${2.5 + j(i) * 5}%`); for (let i = 0; i <= 6; i++) p.push(`${w - 0.8 + j(i + 50) * 1.6}% ${(i / 6) * h}%`); for (let i = n; i >= 0; i--) p.push(`${(i / n) * w}% ${97.5 + j(i + 90) * 5}%`); for (let i = 6; i >= 0; i--) p.push(`${0.8 + j(i + 140) * 1.6}% ${(i / 6) * h}%`); return `polygon(${p.join(',')})`; };

const WordEl: React.FC<{w: string; red: boolean; from: number; size: number}> = ({w, red, from, size}) => {
  const f = useCurrentFrame() - from, on = f >= 0;
  const s = interpolate(f, [0, 3, 5], [0.9, 1.04, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const base: React.CSSProperties = {fontFamily: 'Anton', fontSize: size, lineHeight: 1.12, letterSpacing: '0.012em', textTransform: 'uppercase', whiteSpace: 'pre'};
  return <span style={{position: 'relative', display: 'inline-block', transform: `scale(${s})`, opacity: on ? 1 : 0, margin: `0 ${size * 0.115}px`}}>
    <span style={{...base, position: 'absolute', left: 0, top: 0, color: C.ink, WebkitTextStroke: `${size * 0.19}px ${C.ink}`, strokeLinejoin: 'round', textShadow: '5px 7px 9px rgba(10,5,2,.55)'} as React.CSSProperties}>{w}</span>
    <span style={{...base, position: 'relative', color: red ? C.red : C.paper}}>{w}</span>
  </span>;
};
export const Captions: React.FC = () => {
  const f = useCurrentFrame(), L = LINES.find((l) => l.phrases.some((p) => f >= p.from && f < p.to)); if (!L) return null;
  const i = L.phrases.findIndex((p) => f >= p.from && f < p.to), ph = L.phrases[i], talk = L.who !== 'NARRATOR';
  const chars = ph.words.reduce((m, w) => { if (w.br || !m.length) m.push(0); m[m.length - 1] += w.w.length + 1; return m; }, [] as number[]);
  const size = Math.min(SIZE[L.id] ?? 104, Math.max(80, 720 / (Math.max(...chars) * 0.47)));
  const rows = ph.words.reduce((m, w) => { if (w.br || !m.length) m.push([]); m[m.length - 1].push(w); return m; }, [] as (typeof ph.words)[]);
  const seed = LINES.indexOf(L) * 10 + i;
  return <div style={{position: 'absolute', left: 90, width: 828, top: (Y[L.id] ?? 1300) - 170, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'relative', padding: talk ? '20px 40px 24px' : 0, transform: `rotate(${talk ? (hash(seed) - 0.5) * 3 : 0}deg)`}}>
      {talk ? <div style={{position: 'absolute', inset: 0, filter: 'drop-shadow(7px 10px 8px rgba(10,5,2,.55))'}}><div style={{position: 'absolute', inset: 0, background: C.paper, clipPath: torn(seed)}} /><div style={{position: 'absolute', inset: 7, background: `repeating-linear-gradient(0deg,#4C4238 0 21px,#463C33 21px 23px)`, clipPath: torn(seed + 3)}} /></div> : null}
      <div style={{position: 'relative', textAlign: 'center'}}>{rows.map((r, k) => <div key={k} style={{whiteSpace: 'nowrap'}}>{r.map((w, j) => <WordEl key={j} w={w.w} red={w.key && L.id !== '14-narrator'} from={w.from} size={size} />)}</div>)}</div>
    </div></div>;
};
export const Dramatized: React.FC = () => {
  const f = useCurrentFrame(); if (f < CUE.dramatizedFrom || f >= CUE.dramatizedTo) return null;
  const o = interpolate(f, [CUE.dramatizedFrom, CUE.dramatizedFrom + 3], [0.9, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 70, top: 306, transform: `scale(${o}) rotate(-1deg)`, background: 'rgba(30,27,24,.82)', color: C.paper, fontFamily: 'Anton', fontSize: 32, letterSpacing: '0.04em', padding: '6px 18px 9px', clipPath: torn(4)}}>Dialogue dramatized</div>;
};
void SCENES;
