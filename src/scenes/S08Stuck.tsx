import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {SCENES} from '../timing';
import {Pt, clamp, ease, hash, lerp, noise, on, seg} from '../lib/math';
import {G, cut, put, smooth} from '../lib/paper';
import {blob, goo, gooShadow, pour, submerge} from '../lib/goo';
import {junk, lampPost, lantern, tenement} from '../components/Scenery';
import {Extra, Girl, kBoot, kBrim, kCap, kGlove} from '../components/Characters';
import {far} from '../components/Backdrops';
import {line} from '../lib/paper';

const HZ = 735;
const draw = (s: Stage) => {
  const {g, f} = s, n = f - SCENES.stuck[0], D = 135, u = clamp(n / D);
  // the film itself gums up: time slows and poses are held longer and longer
  const slow = n < 0 ? 0 : (u - 0.42 * u * u) * D * 0.9, hold = 2 + Math.floor(u * 4.99), t = on(slow, hold), ft = slow / 30;
  s.cam = {x: noise(n / 70, 2) * 10, y: -10 + 26 * ease.sine(u), z: 0.09 * ease.sine(u), r: 0.004};
  s.fill(s.vgrad([[0, '#1D1611'], [0.22, '#4A3522'], [0.38, '#94683B'], [0.5, '#3A2617'], [1, '#1A0F08']])); far(s, 'st', HZ - 10, '#6B4C2E', '#4A3320', 14, true);
  s.layer(5, {tint: ['#22150C', 0.45]}, (q) => { [[3, 20, -0.12, 0.7], [1, 250, 0.2, 0.55], [0, 880, -0.16, 0.62], [6, 1060, 0.06, 0.72]].forEach(([i, x, r, k]) => put(q, tenement(i, 0)[0], x, HZ + 60, {r, sx: k, sy: k * (r > 0.1 ? 0.6 : 1), d: 14, f: t})); });
  s.layer(4.8, {}, (q) => { line(q, [[930, 470], [1060, 470]], 6, '#17120E'); Girl(q, 985, 468, {t, s: 0.36, look: [-0.5, 0.9], turn: 0, brow: 0.6, browTilt: -0.9, smile: -0.5, wind: 0.1}); for (let i = 0; i < 8; i++) line(q, [[932 + i * 18, 442], [932 + i * 18, 470]], 2.4, '#17120E'); });
  const mk = (m: G) => { s.view(m, 1); m.beginPath(); m.moveTo(-300, 2400); for (let x = -300; x <= 1400; x += 24) m.lineTo(x, HZ + 26 + noise(x / 90, 3) * 9 + noise(x / 220 + ft * 0.3, 8) * 9); m.lineTo(1400, 2400); m.fill(); };
  // rescuers wade in with lanterns
  const men: [number, number, number, number, number][] = [[2, 330, 0, 0.8, 1], [0, 480, 10, 0.9, 1], [7, 640, 2, 0.82, -1], [4, 790, 12, 0.86, -1], [5, 185, 14, 0.95, 1]];
  s.layer(2.4, {}, (q) => men.forEach(([i, x, dy, k, d], j) => { const a = clamp((slow - 6 - j * 5) / 26); if (a <= 0) return; const y = HZ + 170 + dy - 60 * ease.out(a) + slow * 0.16; q.save(); q.globalAlpha = Math.min(1, a * 2); Extra(q, i, x + d * slow * 0.35, y, {t, s: k * (0.8 + 0.2 * a), dir: d as 1 | -1, walk: 0.5 * (1 - u), armUp: 0.6, hold: (h) => { h.translate(0, 74); lantern(h, 0, 0, 0.85, a, t, j); }}); q.restore(); }));
  gooShadow(g, mk, 0, -12, 26, 0.5);
  const glow = (0.5 + 0.5 * u), c = goo(mk, {t: ft * 0.8, scale: 1.1, horizon: HZ, fold: 72, ang: 0.15, flow: [0.02, -0.34], off: [0, 0], light: [0.1, -0.85], glint: ft * 2.2 + 1, soft: 7, dome: 40, bright: 1.25}); pour(g, c);
  // re-draw waders above the knee: they stand in it, not on it
  // lantern light lying on the surface
  g.save(); g.filter = 'blur(13px)'; g.globalCompositeOperation = 'screen'; men.forEach(([, x, , , d], j) => { const a = clamp((slow - 6 - j * 5) / 26) * glow, X = 540 + (x + d * slow * 0.35 + 26 * d - 540) * 1.06; const k = g.createLinearGradient(0, HZ + 90, 0, HZ + 380); k.addColorStop(0, `rgba(255,190,100,${0.26 * a})`); k.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(X - 14, HZ + 90); for (let y = HZ + 90; y < HZ + 380; y += 24) g.lineTo(X - 16 - noise(y / 60 + ft, j) * 14 - (y - HZ) * 0.05, y); for (let y = HZ + 380; y > HZ + 90; y -= 24) g.lineTo(X + 16 + noise(y / 55 + ft, j + 9) * 14 + (y - HZ) * 0.05, y); g.fill(); }); g.restore();
  const sinkClip = (x: number, y: number, w: number, h: number, seed: number): Pt[] => Array.from({length: 22}, (_, j) => { const b = (j / 22) * 6.283; return [x + Math.cos(b) * w * (1 + noise(j * 0.8, seed) * 0.12), y + Math.sin(b) * h * (1 + noise(j * 0.9, seed + 2) * 0.14)] as Pt; });
  const tug = Math.sin(slow / 9) * (1 - u) , view = (x: number, y: number): Pt => { const k = 1 / (1 - s.cam.z); return [540 + (x - 540 - s.cam.x) * k, 960 + (y - 960 - s.cam.y) * k]; }, kz = 1 / (1 - s.cam.z);
  const held = (x: number, y: number, w: number, dr: (q: G) => void, seed: number, sink: number) => { // a dimple, the object, then syrup climbing back over it
    const [X, Y] = view(x, y); g.save(); g.fillStyle = 'rgba(12,5,2,.55)'; g.filter = 'blur(12px)'; g.beginPath(); g.ellipse(X + 10, Y + sink + 8, w * 1.12, w * 0.34, 0, 0, 7); g.fill(); g.restore(); s.layer(1, {}, dr); submerge(g, c, sinkClip(X, Y + sink * kz + w * 0.4, w * 1.35 * kz, w * 0.42 * kz, seed));
    const lip = (m: G) => { m.lineWidth = 15; m.beginPath(); for (let i = 0; i <= 20; i++) { const b = Math.PI * (1.02 + (i / 20) * 0.96), px = X + Math.cos(b) * w * 1.18 * kz, py = Y + sink * kz + w * 0.32 * kz + Math.sin(b) * w * 0.28 * kz + noise(i * 0.6, seed) * 7; if (i) m.lineTo(px, py); else m.moveTo(px, py); } m.stroke(); for (const q of [-0.6, 0.15, 0.7]) blob(m, X + q * w * kz, Y + sink * kz + w * 0.06 * kz, 17 + 8 * hash(seed + q * 10), 12); };
    pour(g, goo(lip, {t: ft, scale: 1.5, fold: 16, light: [0.1, -0.8], glint: ft * 3 + seed, amber: 1, soft: 6, dome: 16, bright: 1.5})); };
  held(265, 975 + tug * 3, 120, (q) => { q.translate(265, 975 + tug * 3); q.rotate(-0.16 + tug * 0.02); q.scale(2.0, 1.7); q.translate(0, 52); put(q, kCap(2), 0, 0, {d: 8}); put(q, kBrim(2), 4, 0, {d: 6}); }, 1, 22);
  held(745, 985 - tug * 5, 78, (q) => { q.translate(745, 985 - tug * 5); q.rotate(Math.PI + 0.22 - tug * 0.03); q.scale(2.3, 2.3); q.translate(0, -62); put(q, kGlove(3.2), 0, 0, {d: 8}); }, 5, 44);
  held(505, 1085 + tug * 3, 105, (q) => { q.translate(490, 1075 + tug * 3); q.rotate(-0.38 + tug * 0.02); q.scale(3.3, 3.3); put(q, cut('shaft', () => ({p: smooth([[-17, -50], [0, -53], [15, -50], [14, -2], [-16, -2]], 4), color: '#46372A', res: 3.2, torn: 2.6, detail: (k) => { k.fillStyle = '#17100B'; k.beginPath(); k.ellipse(-1, -47, 15, 5, 0, 0, 7); k.fill(); for (let i = 0; i < 4; i++) line(k, [[0, -36 + i * 9], [13, -34 + i * 9]], 1.4, '#A8936C'); }})), 0, 0, {d: 8}); put(q, kBoot(3.2), 0, 0, {d: 8}); }, 9, 4);
  s.layer(0.8, {}, (q) => { put(q, junk('plank'), 860, 1580, {sx: 1.7, sy: 1.7, r: -0.5 + tug * 0.01, d: 16}); put(q, junk('wheel'), 170, 1640, {sx: 1.9, sy: 1.2, r: 0.3, d: 16}); }); submerge(g, c, sinkClip(900, 1720, 330, 110, 3)); submerge(g, c, sinkClip(150, 1790, 260, 130, 7));
  s.layer(0.55, {blur: 16}, (q) => { lampPost(q, 1010, 2200, 3.8, 0, 0); });
  s.lamp(500, 830, 1300, '#FFE4B8', '#6E4A30', 0.12 + seg(n, 10, 70) * 0.1); s.vignette(0.5); void lerp;
};
export const S08Stuck: React.FC = () => <Canvas draw={draw} offset={SCENES.stuck[0]} />;
