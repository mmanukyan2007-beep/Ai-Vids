/** Channel profile picture: the girl in the red scarf. Drawn on the normal 1080x1920 stage; scripts/avatar.mjs crops the middle square. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Canvas, Stage} from '../lib/stage';
import {Pt, TAU, hash, noise} from '../lib/math';
import {G, cut, put} from '../lib/paper';
import {drip, goo, gooShadow, pour} from '../lib/goo';
import {lantern, skyline, tenement} from '../components/Scenery';
import {Girl} from '../components/Characters';

const ring = (r: number, seed: number): Pt[] => Array.from({length: 90}, (_, i) => { const a = (i / 90) * TAU, q = r * (1 + noise(i * 0.5, seed) * 0.012 * (i % 89 ? 1 : 0)); return [Math.cos(a) * q, Math.sin(a) * q]; });
const CY = 960, S = 4.1;
const girl = (g: G, y: number, arms: {armF?: Pt; armB?: Pt}, look: Pt, x = 540, k = S) => Girl(g, x, y, {t: 6, s: k, turn: 0.3, look, wide: 0.6, brow: 0.55, browTilt: -0.12, smile: 0.62, mouth: 'closed', wind: 1.5, head: -0.05, ...arms});
const draw = (v: number) => (s: Stage) => {
  const {g} = s, amber = v === 0;
  s.fill(amber ? s.vgrad([[0.2, '#6A3310'], [0.8, '#2E1406']]) : s.vgrad([[0.2, '#1C2A2E'], [0.8, '#0D1214']]));
  // stacked paper discs: a lamp seen through a cut-out
  const cols = amber ? ['#7A4416', '#A9671F', '#D8963A', '#F0C06A'] : ['#24363B', '#33494D', '#4C6666', '#C9A15A'];
  cols.forEach((c, i) => put(g, cut(`av${v}.${i}`, () => ({p: ring(535 - i * 72, i + 3), color: c, pattern: i % 2 ? 'ledger' : 'map', pa: 0.28, torn: 7, rough: 3})), 540, CY - 40 + i * 6, {d: 20}));
  s.glow(540, CY - 60, 470, '#FFE2A0', amber ? 0.55 : 0.4);
  put(g, skyline(`av${v}`, 5, 1500, amber ? '#4A2611' : '#141C1E', 150), -200, CY + 330, {d: 14});
  if (!amber) for (const [i, x] of [[2, 110], [6, 975], [4, 300], [1, 800]]) put(g, tenement(i, 0.7, 1, true)[0], x, CY + 640, {sx: 0.85, sy: 0.85, d: 14});
  if (v === 2) { // lantern held up beside her
    const k = 3.7, X = 440, Y = 1800, a = -1.05, b = -2.45, hx = X + (32 - Math.sin(a) * 40 - Math.sin(b) * 44) * k, hy = Y + (-166 + Math.cos(a) * 40 + Math.cos(b) * 44) * k;
    girl(g, Y, {armF: [a, b - a]}, [0.45, 0.1], X, k); s.glow(hx, hy + 130, 420, '#FFC46A', 0.5); lantern(g, hx, hy + 83 * 2.35, 2.35, 1, 12, 3); }
  else girl(g, 1912, {}, [0.12, -0.05]);
  if (amber) { // syrup coming down over the top of the frame
    const mk = (m: G) => { m.beginPath(); m.moveTo(-60, 300); m.lineTo(1140, 300); m.lineTo(1140, 640); for (let x = 1140; x >= -60; x -= 20) m.lineTo(x, 486 + Math.pow((x - 540) / 540, 2) * 130 + noise(x / 90, 4) * 16); m.closePath(); m.fill(); for (const [x, L, w] of [[150, 250, 27], [262, 120, 20], [385, 60, 17], [700, 70, 18], [828, 175, 25], [935, 300, 28]] as const) drip(m, x, 490 + Math.pow((x - 540) / 540, 2) * 125, L, w * 1.7, w * 1.1, 0.75); };
    gooShadow(g, mk, 12, 18, 16, 0.6); pour(g, goo(mk, {t: 2.4, scale: 1.1, fold: 60, ang: 0.3, amber: 1, light: [-0.6, -0.6], glint: 2.2, soft: 7, dome: 30, bright: 1.5})); }
  s.lamp(470, CY - 160, 1050, '#FFFDF6', amber ? '#C08A58' : '#A3A49A', 0.1); s.glow(500, CY - 10, 380, '#FFD9A0', 0.2);
  void hash;
};
const V = [0, 1, 2].map(draw);
export const Avatar: React.FC = () => <Canvas draw={V[useCurrentFrame()] ?? V[0]} grain={0.22} />;
