import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES} from '../timing';
import {ease, hash, lerp, seg} from '../lib/math';
import {G, put} from '../lib/paper';
import {blob, goo, pour} from '../lib/goo';
import {lampPost, lantern, tenement} from '../components/Scenery';
import {far, ground, sky} from '../components/Backdrops';

/** 21 lanterns, far row first in depth order; lit in a scattered but fixed order */
const L = [[5, 0.62, 905, 205], [5, 0.76, 1000, 178], [5, 0.92, 1112, 196], [6, 1.12, 1262, 158]].flatMap(([n, k, y, gap], r) => Array.from({length: n}, (_, i) => ({x: 500 + (i - (n - 1) / 2) * gap * (0.62 + r * 0.13) + (hash(r * 9 + i) - 0.5) * 34, y: y + (hash(r * 5 + i) - 0.5) * 22, k, id: r * 7 + i})));
const ORDER = L.map((_, i) => i).sort((a, b) => hash(a * 17 + 3) - hash(b * 17 + 3));
/** frame each lantern lights on; sound uses the same list */
export const lightAt = (i: number) => Math.round(lerp(CUE.lanterns, CUE.lanternEnd, ORDER.indexOf(i) / 20));
const draw = (s: Stage) => {
  const {g, t, f} = s; s.cam = {x: 0, y: 0, z: 0}; // deliberately still
  sky(s, [[0, '#7E8784'], [0.45, '#A9AFA9'], [0.6, '#B9BCB4'], [1, '#8E928C']], '#B4B8B0', 0, 3); far(s, 'co', 840, '#959B97', '#838A87', 14, false);
  s.layer(4, {tint: ['#8D918C', 0.62]}, (q) => { put(q, tenement(3, 0)[0], 90, 905, {sx: 0.66, sy: 0.66, d: 12}); put(q, tenement(4, 0)[0], 300, 885, {sx: 0.52, sy: 0.52, d: 12}); put(q, tenement(0, 0)[0], 760, 885, {sx: 0.5, sy: 0.5, d: 12}); put(q, tenement(6, 0)[0], 985, 905, {sx: 0.62, sy: 0.62, d: 12}); });
  s.layer(3, {tint: ['#8D918C', 0.55]}, (q) => ground(q, 'co', 878, '#96968E'));
  s.layer(2.2, {tint: ['#858A86', 0.5]}, (q) => { put(q, tenement(2, 0)[0], -20, 1130, {sx: 1.1, sy: 1.1, d: 18}); put(q, tenement(5, 0)[0], 1120, 1130, {sx: 1.3, sy: 1.3, d: 18}); });
  // what's left of it, set hard in the gutters
  const mk = (m: G) => { for (const [x, y, a, b] of [[60, 1230, 250, 36], [-20, 1330, 230, 60], [1060, 1240, 220, 40], [1010, 1640, 330, 70], [120, 1720, 380, 90], [930, 1010, 120, 14], [180, 1010, 110, 14]] as const) for (let i = 0; i < 9; i++) blob(m, x + (hash(x + i * 3) - 0.5) * a * 1.7, y + (hash(y + i * 7) - 0.5) * b * 1.3, a * (0.2 + 0.32 * hash(i + a)), b * (0.35 + 0.4 * hash(i * 5 + b))); };
  g.save(); g.globalAlpha = 0.86; pour(g, goo(mk, {t: 3, scale: 1.2, horizon: 860, fold: 22, light: [0, -0.8], glint: 2, soft: 6, dome: 22, bright: 0.7, amber: 0.2})); g.restore();
  s.layer(1.6, {tint: ['#858A86', 0.4]}, (q) => { lampPost(q, 165, 1290, 1.4, 0, 0); lampPost(q, 950, 1290, 1.4, 0, 0); });
  const on = L.map((_, i) => ease.out(seg(f, lightAt(i), lightAt(i) + 12))), sum = on.reduce((a, b) => a + b, 0) / 21;
  s.fill('#8A908D', 'multiply', 0.45 + 0.25 * sum);
  L.forEach((l, i) => { if (on[i] > 0) { const k = g.createRadialGradient(l.x, l.y + 6, 0, l.x, l.y + 6, 150 * l.k); k.addColorStop(0, `rgba(255,196,110,${0.5 * on[i]})`); k.addColorStop(1, 'rgba(255,180,90,0)'); g.save(); g.translate(0, l.y * 0.7); g.scale(1, 0.3); g.globalCompositeOperation = 'screen'; g.fillStyle = k; g.fillRect(l.x - 200, l.y - 200, 400, 400); g.restore(); } });
  L.forEach((l, i) => lantern(g, l.x, l.y, l.k * 0.92, on[i], t, l.id));
  s.layer(0.6, {blur: 14, tint: ['#5C625F', 0.6]}, (q) => { lampPost(q, 1040, 2150, 3.4, 0, 0); put(q, tenement(1, 0)[0], -110, 2300, {sx: 1.6, sy: 1.6}); });
  s.vignette(0.4);
};
export const S09Cost: React.FC = () => <Canvas draw={draw} offset={SCENES.cost[0]} twos={3} />;
