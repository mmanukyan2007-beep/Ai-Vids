/** Model sheet: f 0-39 cast, 40-79 mouths, 80-119 tank + buildings, 120+ molasses */
import React from 'react';
import {Canvas} from '../lib/stage';
import {C} from '../lib/palette';
import {Boss, Extra, Girl, Horse, Woman, Worker, cup} from '../components/Characters';
import {cart, junk, lantern, tank, tenement} from '../components/Scenery';
import {blob, drip, goo, gooShadow, pour} from '../lib/goo';
import {put} from '../lib/paper';
import type {Mouth} from '../lib/mouth';
export const Sheet: React.FC = () => <Canvas draw={(s) => {
  const {g, t, f} = s; s.fill('#8C8672');
  if (f < 40) {
    Girl(g, 170, 640, {t, pail: 0.8, s: 1.5}); Worker(g, 480, 640, {t, s: 1.25}); Boss(g, 840, 640, {t, s: 1.15, watch: true, armF: [-0.5, 2.4]});
    Woman(g, 160, 1230, {t, s: 1.2}); Worker(g, 430, 1230, {t, s: 1.1, sit: true, chew: 1, armF: [-0.7, 1.9], hold: (q) => { q.translate(0, 0); }}); Boss(g, 820, 1230, {t, s: 1.1, paint: 1, droop: 1, sweat: 1, wide: 0.6, brow: 1, browTilt: 0.8, mouth: 'open', armB: [1, 1.5], armF: [-1, -1.5]});
    for (let i = 0; i < 8; i++) Extra(g, i, 80 + i * 130, 1560, {t, s: 0.8, walk: 1}); Horse(g, 760, 1870, {t, s: 1}); cart(g, 400, 1870, 0.9, t);
  } else if (f < 80) {
    (['closed', 'small', 'open', 'wide', 'round', 'teeth'] as Mouth[]).forEach((m, i) => { const x = 180 + (i % 3) * 330; Girl(g, x, 700 + Math.floor(i / 3) * 330, {t: 40, s: 1.7, mouth: m, smile: i % 2 ? 0.8 : 0}); });
    s.fill('#8C8672'); (['closed', 'small', 'open', 'wide', 'round', 'teeth'] as Mouth[]).forEach((m, i) => { const x = 190 + (i % 3) * 340, y = Math.floor(i / 3) * 960; g.save(); g.beginPath(); g.rect(0, y, 1080, 330); g.clip(); Girl(g, x, y + 560, {t: 40, s: 1.8, mouth: m, smile: i % 2 ? 0.8 : 0}); g.restore(); g.save(); g.beginPath(); g.rect(0, y + 330, 1080, 310); g.clip(); Worker(g, x - 20, y + 1080, {t: 40, s: 1.7, mouth: m}); g.restore(); g.save(); g.beginPath(); g.rect(0, y + 640, 1080, 310); g.clip(); Boss(g, x, y + 1600, {t: 40, s: 1.9, mouth: m}); g.restore(); });
  } else if (f < 120) { put(g, tank(false), 540, 1000, {sx: 0.9, sy: 0.9}); for (let i = 0; i < 4; i++) put(g, tenement(i, i % 2 ? 0.6 : 0)[0], 140 + i * 270, 1840, {d: 10}); lantern(g, 540, 1100, 1.4, 1, t, 3); }
  else { const m = (q: CanvasRenderingContext2D) => { q.fillRect(-60, 1100, 1200, 900); for (let i = 0; i < 6; i++) blob(q, i * 210, 1100 + (i % 2) * 40, 170, 110); drip(q, 300, 200, 420, 60, 60, 0.4); drip(q, 700, 100, 700, 40, 46, 0.25); blob(q, 860, 420, 130, 110); };
    gooShadow(g, m); pour(g, goo(m, {t: f / 30})); (['plank', 'barrel', 'wheel', 'roof', 'crate', 'beam', 'shutter'] as const).forEach((k, i) => put(g, junk(k), 130 + (i % 4) * 250, 80 + Math.floor(i / 4) * 150, {d: 8, sx: 0.7, sy: 0.7})); }
  void C; void cup;
}} />;
