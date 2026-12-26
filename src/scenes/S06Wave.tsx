import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES} from '../timing';
import {Pt, clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, cut, line, put, tape} from '../lib/paper';
import {blob, drip, goo, gooShadow, lobes, pour, submerge} from '../lib/goo';
import {Junk, cloud, junk, lampPost, laundry, tenement} from '../components/Scenery';
import {Extra, Girl} from '../components/Characters';
import {far, ground} from '../components/Backdrops';

const GY = 1330, TOP = 560; // street level and the 25 ft line
const mod = (a: number, b: number) => ((a % b) + b) % b;
const ruler = () => cut('ruler', () => ({p: [[-46, 0], [-46, -(GY - TOP)], [46, -(GY - TOP)], [46, 0]], color: '#E3CD98', torn: 4, res: 1.2, pattern: 'ledger', pa: 0.15, detail: (g) => { const h = GY - TOP; for (let i = 0; i <= 25; i++) { const y = -(i / 25) * h; line(g, [[46, y], [46 - (i % 5 ? 20 : 40), y]], i % 5 ? 2.6 : 5, '#1E1B18'); } g.fillStyle = '#1E1B18'; g.font = '40px Anton'; g.textAlign = 'center'; for (const n of [5, 10, 15, 20]) g.fillText(String(n), -18, -(n / 25) * h + 14); }}));
const label = () => cut('rlabel', () => ({p: [[-96, -48], [92, -52], [98, 44], [-92, 50]], color: '#F2E6CF', torn: 4, res: 1.2, detail: (g) => { g.fillStyle = '#1E1B18'; g.font = '72px Anton'; g.textAlign = 'center'; g.fillText('25 FT', 0, 28); }}));
const draw = (s: Stage) => {
  const {g, t, f} = s, n = f - SCENES.wave[0], tn = t - SCENES.wave[0], V = 30, X = n * V; // the camera races; scenery streams past smoothly
  const front = lerp(360, 640, ease.sine(clamp(n / 60))) + noise(f / 14, 2) * 22;
  s.cam = {x: noise(f / 22, 4) * 12, y: noise(f / 9, 5) * 9, z: 0.02 + 0.04 * clamp(n / 130), r: -0.022 + noise(f / 25, 6) * 0.007};
  s.fill(s.vgrad([[0, '#2B1D13'], [0.3, '#6D4B2C'], [0.5, '#A87B48'], [0.62, '#6E4A2B'], [1, '#2A1A10']]));
  s.layer(30, {tint: ['#5A3B22', 0.7]}, (q) => { for (let i = 0; i < 6; i++) cloud(q, i + 40, mod(i * 330 - X * 0.05, 1500) - 200, 260 + hash(i) * 260, 1.3 + hash(i + 2) * 0.8, '#B98C56', t); }); far(s, 'wv', 1180, '#6A4A2E', '#4C3421', 14);
  const face = (z: number, y: number, k: number, sp: number, seed: number, dark: number) => s.layer(z, {tint: ['#24150B', dark]}, (q) => { const gap = 268 * k, o = X * sp, i0 = Math.floor((o - 400) / gap); for (let i = i0; i < i0 + 1900 / gap + 2; i++) { const id = Math.floor(hash(i * 5 + seed) * 8); put(q, tenement(id, 0.35)[0], i * gap - o + 60, y, {sx: k, sy: k, d: 18, f: t}); } });
  face(4, 1215, 0.72, 0.35, 3, 0.5);
  s.layer(3.4, {tint: ['#24150B', 0.3]}, (q) => { const o = mod(X * 0.42, 1500); laundry(q, 900 - o, 660, 1500 - o, 690, t, 3, 0.8, 2.4); laundry(q, 2400 - o, 660, 3000 - o, 690, t, 5, 0.8, 2.4); });
  face(2.2, 1290, 1.12, 0.72, 11, 0.16);
  // our girl, high and safe on a fire escape that slides by
  s.layer(2.1, {}, (q) => { const x = 1500 - n * V * 0.72; if (x > -300) { put(q, tenement(6, 0.35)[0], x, 1296, {sx: 1.52, sy: 1.52, d: 18}); const py = 452; line(q, [[x - 130, py], [x + 60, py]], 9, '#1F1B18'); Girl(q, x - 40, py - 3, {t, s: 0.62, look: [-0.4, 0.9], wide: 1, brow: 1, mouth: 'small', turn: 0, wind: 1.6, armF: [-0.5, -1.2], armB: [0.5, 1.2]}); line(q, [[x - 130, py - 46], [x + 60, py - 46]], 5, '#1F1B18'); for (let i = 0; i < 11; i++) line(q, [[x - 130 + i * 19, py - 46], [x - 130 + i * 19, py]], 3.4, '#1F1B18'); } });
  s.layer(1.6, {}, (q) => { q.save(); const o = mod(X, 340); q.translate(-o, 0); ground(q, 'wv', 1296, '#8E7655'); q.translate(1360, 0); ground(q, 'wv', 1296, '#8E7655'); q.restore(); const lp = mod(1500 - X, 1300) - 100; lampPost(q, lp, 1330, 1.45, 0, t); });
  // people, already well ahead and gone before the ruler lands
  s.layer(1.25, {}, (q) => { for (const [i, x0, v, y] of [[2, 650, 13, 1360], [0, 760, 15, 1345], [6, 850, 14, 1375], [5, 960, 17, 1385], [7, 560, 14.5, 1350]] as const) { const x = x0 + tn * v; if (x < 1500) Extra(q, i, x, y, {t: t + i * 3, s: 1.15, walk: 1, run: true, wide: true, armUp: 0.25 + 0.2 * Math.sin(t / 3 + i)}); } });
  // THE WAVE: rounded, overhanging nose; folds roll over the top and are drawn under
  const mk = (m: G) => { s.view(m, 1); const F = front; m.beginPath(); m.moveTo(-300, 2200); m.lineTo(-300, TOP - 110);
    for (let x = -300; x <= F - 190; x += 24) m.lineTo(x, TOP - 62 + (x - F) * -0.02 + lobes(x + f * 5, f / 30, 5, 46, 230) + 40 * ease.sine(clamp((x - F + 420) / 260)) * 0.4);
    const w = (i: number) => noise(f / 16 + i, 7) * 16; m.bezierCurveTo(F - 60, TOP - 70 + w(1), F + 74 + w(2), TOP + 40, F + 66 + w(3), TOP + 190); m.bezierCurveTo(F + 60, TOP + 330 + w(4), F - 40, TOP + 380, F - 34 + w(5), TOP + 520);
    m.bezierCurveTo(F - 20, GY - 120, F + 80, GY - 60, F + 130 + w(6), GY + 24); m.bezierCurveTo(F + 170, GY + 90, F + 60, GY + 130, F + 40, 2200); m.closePath(); m.fill();
    for (let i = 0; i < 4; i++) { const u = mod(f / 46 + i * 0.27, 1); drip(m, F + 30 - i * 38, TOP + 300 + i * 26, 40 + 230 * u * (1 - i * 0.12), 20 - i * 2, 17, lerp(1, 0.35, u)); }
    for (let i = 0; i < 5; i++) blob(m, F + 60 + i * 34 + noise(f / 20, i) * 20, GY + 44 + i * 9, 74 - i * 10, 40 - i * 5); };
  gooShadow(g, mk, 40, 30, 38, 0.6);
  const c = goo(mk, {t: f / 30, scale: 1.0, fold: 125, ang: 0.62, flow: [0.9, 0.35], light: [0.55, -0.75], glint: f / 7, soft: 9, dome: 58, bright: 1.5}); 
  const J: [Junk, number, number, number, number][] = [['roof', -250, TOP + 20, 1.05, -0.3], ['barrel', -120, TOP + 190, 0.95, 0.6], ['plank', -400, TOP + 300, 1.2, 0.5], ['wheel', -300, TOP + 470, 0.95, 0], ['crate', -480, TOP + 60, 0.9, 0.4], ['beam', -170, TOP + 640, 0.9, -0.2], ['shutter', -30, TOP + 420, 0.9, 1], ['plank', -90, TOP - 46, 0.9, -0.5], ['barrel', -420, TOP + 610, 0.85, 1.7]];
  pour(g, c);
  J.forEach(([k, dx, y, sc, r], i) => { const a = tn / 26 + i * 1.3, x = front + dx + Math.sin(a) * 26, yy = y + Math.cos(a * 0.9) * 26, rr = r + Math.sin(a * 0.8) * 0.3 + (k === 'wheel' ? tn / 20 : 0); s.layer(1, {}, (q) => put(q, junk(k), x, yy, {sx: sc, sy: sc, r: rr, d: 16})); submerge(g, c, Array.from({length: 16}, (_, j) => { const b = (j / 16) * 6.283; return [x + 30 * sc + Math.cos(b) * 170 * sc, yy + 78 * sc + Math.sin(b) * (56 + 9 * Math.sin(j * 2 + i + f / 11)) * sc] as Pt; })); });
  // rivets and splinters thrown ahead
  s.layer(0.95, {}, (q) => { for (let i = 0; i < 10; i++) { const u = mod(tn / 34 + hash(i), 1), x = front + 40 + u * 460, y = TOP + 80 + hash(i * 3) * 300 - Math.sin(u * 3.1) * 220 + u * u * 520; put(q, junk(i % 3 ? 'plank' : 'crate'), x, y, {sx: 0.2, sy: 0.2, r: t / 5 + i, d: 5}); } });
  // the ruler
  const u = clamp((t - CUE.ruler) / 22); if (u > 0) { const e = ease.spring(u); s.layer(0.99, {}, (q) => { const x = 812; q.save(); q.translate(x, GY + 6); q.transform(1, 0, (1 - e) * 0.35, Math.max(0.02, e), 0, 0); put(q, ruler(), 0, 0, {d: 14, f: t}); q.restore(); const e2 = ease.spring(clamp((t - CUE.ruler - 7) / 20)); if (e2 > 0) { put(q, label(), x - 12, TOP - 66, {sx: e2, sy: e2, r: -0.04, d: 12}); tape(q, x + 60, TOP - 112, 0.6, 56, 20); q.save(); q.translate(x - 92, GY + 8); q.scale(1, e2); Extra(q, 0, 0, 0, {t, s: 0.62, wide: true, d: 1}); q.restore(); } }); }
  s.layer(0.6, {blur: 15}, (q) => { const x = mod(1700 - X * 1.9, 2600) - 500; lampPost(q, x, 2300, 4, 0, 0); put(q, junk('barrel'), mod(3000 - X * 1.9, 3100) - 500, 1900, {sx: 2.6, sy: 2.6}); });
  // hard shadows sweeping over everything
  g.save(); g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 4; i++) { const x = mod(i * 520 - X * 0.9, 2080) - 500; g.fillStyle = 'rgba(38,20,10,.34)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 210, 0); g.lineTo(x - 90, H2); g.lineTo(x - 360, H2); g.fill(); } g.restore();
  s.lamp(760, 700, 1500, '#FFE6BC', '#87603F', 0.2); s.vignette(0.42);
};
const H2 = 1920;
export const S06Wave: React.FC = () => <Canvas draw={draw} offset={SCENES.wave[0]} />;
