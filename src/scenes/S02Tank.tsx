import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {SCENES} from '../timing';
import {clamp, ease, lerp, noise, seg} from '../lib/math';
import {G, cut, line, put, rect} from '../lib/paper';
import {drip, goo, gooShadow, pour} from '../lib/goo';
import {birds, cart, junk, lampPost, laundry, popUp, tank, tenement} from '../components/Scenery';
import {Extra, Girl, Horse} from '../components/Characters';
import {dust, far, ground, sky} from '../components/Backdrops';

const Z = 6, K = 1.02, BASE = 1105;
const draw = (s: Stage) => {
  const f = s.f - SCENES.tank[0], t = s.t - SCENES.tank[0], {g} = s, p = ease.inOut(clamp((f + 3) / 44));
  const sc0 = lerp(1 / 4.2, 1, p), inv = 1 - p; // scale of the tank plane eases in 1/x so the pull-back feels fast then lands
  const cz = Z * (1 - sc0) - 0.2 * ease.sine(clamp((f - 40) / 110));
  s.cam = {x: Z * (-150 - 60 * sc0) * inv + 40 * Math.sin(f / 50) * p, y: Z * -330 * inv - 24 * p, z: cz, r: 0.03 * inv + noise(f / 60, 3) * 0.004};
  sky(s, [[0, '#8FA3A6'], [0.22, '#B9BFAE'], [0.45, '#F0DDAE'], [0.6, '#F8E6B8'], [1, '#D8B67A']], '#F2E3C0', 5, 3, 210);
  s.layer(20, {}, (q) => birds(q, 180, 420, s.t, 5, 0.9));
  far(s, 'tk', 1080, '#B89E72', '#9C8157', 14);
  s.layer(Z, {}, (q) => put(q, tank(false, 2), 560, BASE, {sx: K, sy: K, d: 16}));
  // leaks: the drip from the lens is now the longest one
  const sm = (m: G) => { s.view(m, Z); drip(m, 390, 250, 560 + f * 1.1, 15, 15, 0.86); drip(m, 640, 470, 210 + f * 0.7, 8, 9, 0.7); drip(m, 760, 330, 300 + f * 0.5, 7, 8, 0.7); drip(m, 240, 610, 160 + f * 0.6, 7, 8, 0.7); };
  gooShadow(g, sm, 7, 10, 9, 0.5);
  pour(g, goo(sm, {t: s.f / 30, scale: 0.8, fold: 34 - p * 14, flow: [0, 0.5], ang: 1.4, amber: 1, light: [-0.7, -0.5], glint: s.f / 9, soft: lerp(8, 3.4, p), dome: lerp(40, 14, p), bright: 1.2}));
  const pop = (a: number) => clamp((f - a) / 24);
  const B = (z: number, i: number, x: number, y: number, k: number, a: number) => s.layer(z, {}, (q) => popUp(q, pop(a), x, y, (h) => put(h, tenement(i, 0.25)[0], 0, 0, {sx: k, sy: k, d: 18, f: t})));
  s.layer(4.4, {}, (q) => ground(q, 'tk', 1096, '#B79B70', t));
  B(4.0, 4, 60, 1118, 0.62, 18); B(4.0, 1, 1010, 1118, 0.6, 21); B(3.6, 5, 210, 1136, 0.54, 24); B(3.6, 0, 890, 1136, 0.52, 27);
  // children playing at its feet, tiny
  s.layer(3.4, {}, (q) => { const e = (a: number) => ease.back(clamp((f - a) / 12)); if (f > 44) { Extra(q, 5, 450 + Math.sin(t / 16) * 34, 1150, {t, s: 0.52 * e(44), walk: 1, dir: Math.cos(t / 16) > 0 ? 1 : -1}); const hoop = 640 + ((t * 1.1) % 60); put(q, junk('wheel'), hoop, 1130, {sx: 0.28 * e(48), sy: 0.28 * e(48), r: t / 9, d: 4}); Girl(q, hoop - 48, 1156, {t, s: 0.42 * e(50), look: [0.4, -0.8], legF: Math.sin(t / 4) * 0.5, legB: -Math.sin(t / 4) * 0.5, wind: 1}); Extra(q, 3, 345, 1160, {t, s: 0.6 * e(52)}); Extra(q, 7, 780, 1160, {t, s: 0.6 * e(54), walk: 0.7, dir: -1}); } });
  if (f > 50) s.layer(3, {}, (q) => { const u = ease.back(clamp((f - 50) / 16)); laundry(q, 170, 800 - 60 * (1 - u), 930, 770 - 60 * (1 - u), t, 3, 0.62 * u); });
  B(2.3, 2, 30, 1290, 0.98, 32); B(2.3, 6, 1070, 1300, 0.9, 36);
  if (f > 58) s.layer(2.1, {}, (q) => { const u = ease.back(clamp((f - 58) / 16)); laundry(q, 90, 930, 560, 1010, t, 8, 0.8 * u); });
  s.layer(1.5, {}, (q) => popUp(q, pop(42), 205, 1420, (h) => lampPost(h, 0, 0, 1.35, 0, t)));
  B(1.5, 3, -30, 1700, 1.35, 40); B(1.5, 7, 1130, 1720, 1.5, 44);
  if (f > 52) s.layer(1.25, {}, (q) => { const u = ease.back(clamp((f - 52) / 18)), x = 330 + (t - 52) * 1.5; q.save(); q.translate(0, 1790); q.scale(1, u); cart(q, x, 0, 1.05, t, t / 18); Horse(q, x + 430, 0, {t, s: 1.05, walk: 1}); q.restore(); });
  if (seg(f, 46, 60) > 0) s.layer(0.62, {blur: 11}, (q) => { const u = ease.out(clamp((f - 46) / 22)); laundry(q, -120, 150 - 300 * (1 - u), 1230, 40 - 300 * (1 - u), t, 5, 2.1); });
  s.lamp(420, 700, 1650, '#FFF8E6', '#C08E5C', 0.3); dust(s, 40, '#FFF0C8', 0.5); s.fill('#E6C592', 'overlay', 0.24); s.vignette(0.3);
  // the painted sheet from the hook is pulled off the lens: this is the tank before any of that
  const u0 = clamp((f + 1) / 11), off = u0 * (0.35 + 0.65 * u0); if (off < 1) { g.save(); g.translate(540, 0); g.rotate(-off * 0.12); g.translate(-540 - off * 160, off * 2300); put(g, cut('sheetoff', () => ({p: rect(-140, -160, 1360, 2240), color: '#6A4A33', pattern: 'ledger', pa: 0.26, ps: 1.4, torn: 14, rough: 5, detail: (q) => { for (let i = 0; i < 60; i++) line(q, [[-140, i * 38 - 150 + noise(i, 2) * 10], [540, i * 38 - 150 + noise(i, 3) * 14], [1220, i * 38 - 150 + noise(i, 4) * 10]], 3 + (i * 7) % 9, i % 2 ? 'rgba(40,24,14,.13)' : 'rgba(255,225,180,.07)'); }})), 0, 0, {d: 34}); g.restore(); }
};
export const S02Tank: React.FC = () => <Canvas draw={draw} offset={SCENES.tank[0]} />;
