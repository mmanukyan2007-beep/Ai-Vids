import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES} from '../timing';
import {Pt, clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, Sprite, compose, cut, line, put, rect} from '../lib/paper';
import {blob, goo, gooShadow, lobes, pour, submerge} from '../lib/goo';
import {bendPut, cloud, junk, laundry, lampPost, rivet, tenement, trainCar} from '../components/Scenery';
import {Girl} from '../components/Characters';
import {far, ground} from '../components/Backdrops';

const dusk = (s: Stage) => s.fill(s.vgrad([[0, '#33241A'], [0.3, '#7C5835'], [0.5, '#B98C56'], [0.62, '#7A5432'], [1, '#2A1A10']]));
const smoke = (s: Stage) => s.layer(30, {tint: ['#5A3B22', 0.72]}, (q) => { for (let i = 0; i < 5; i++) cloud(q, i + 40, 80 + i * 250 + s.f * 0.3, 330 + hash(i) * 260, 1.3 + hash(i + 2) * 0.8, '#B98C56', s.t); });
/** a pop-up book closing: the wall creases in the middle, buckles toward us, then lies flat */
const foldPut = (g: G, sp: Sprite, x: number, y: number, k: number, u: number, dir: number, t: number) => {
  if (u <= 0) { put(g, sp, x, y, {sx: k, sy: k, d: 16, f: t}); return; }
  const a = u < 0.12 ? -0.06 * Math.sin((u / 0.12) * Math.PI) : 0, v = ease.in(clamp((u - 0.1) / 0.75)) , b = u > 0.85 ? Math.sin((u - 0.85) / 0.15 * Math.PI) * 0.05 : 0;
  const h = sp.oy * k, lo = Math.max(0.03, Math.cos(v * 1.5) + a * -1 + b), hi = Math.cos(v * 3.0), mid = h * 0.46;
  g.save(); g.translate(x, y); g.transform(1, 0, dir * v * 0.5, 1, 0, 0);
  // lower half
  g.save(); g.beginPath(); g.rect(-600, -mid * lo - 1, 1200, mid * lo + 40); g.clip(); put(g, sp, 0, 0, {sx: k, sy: k * lo, d: 12}); g.fillStyle = `rgba(20,10,4,${0.35 * v})`; g.globalCompositeOperation = 'source-over'; g.restore();
  // upper half hinged on the crease
  g.translate(dir * v * 26, -mid * lo); g.save(); const s1 = Math.abs(hi) < 0.03 ? 0.03 : hi; g.scale(1 + v * 0.1, s1); g.beginPath(); g.rect(-600, -h, 1200, h + 2); g.clip(); put(g, sp, 0, mid, {sx: k, sy: k, d: 0});
  g.restore(); line(g, [[-sp.w * k * 0.42, 0], [sp.w * k * 0.42, 0]], 3, `rgba(242,230,207,${0.75 * Math.sin(clamp(v) * Math.PI)})`); g.restore();
};
const crush = (s: Stage) => {
  const {g, t, f} = s, n = f - SCENES.damage[0], p = clamp(n / 54), front = lerp(-160, 1500, Math.pow(p, 1.15));
  const hits = [0, 1, 2, 3, 4].map((i) => CUE.crush - 1 + i * 7), jolt = hits.reduce((a, h) => { const q = f - h - 11; return a + (q >= 0 ? Math.exp(-q / 3) : 0); }, 0);
  s.cam = {x: -20 + p * 50, y: (hash(f) - 0.5) * 20 * jolt, z: 0.12 * ease.sine(p), r: -0.012 + p * 0.02}; dusk(s); smoke(s); far(s, 'dm', 1120, '#8B6540', '#5E4129', 14);
  s.layer(4.5, {tint: ['#2A190E', 0.42]}, (q) => { let x = -60; for (const i of [6, 3, 0, 2, 4, 7]) { put(q, tenement(i, 0.2)[0], x, 1190, {sx: 0.98, sy: 0.98, d: 14, f: t}); x += 278; } });
  s.layer(4.2, {}, (q) => { const x = 800, y = 668; line(q, [[x - 70, y], [x + 70, y]], 6, '#1F1B18'); Girl(q, x, y - 2, {t, s: 0.5, look: [-0.7, 0.8], wide: 0.8, brow: 0.9, browTilt: -0.6, turn: 0, wind: 0.8}); for (let i = 0; i < 8; i++) line(q, [[x - 66 + i * 19, y - 32], [x - 66 + i * 19, y]], 2.6, '#1F1B18'); line(q, [[x - 70, y - 32], [x + 70, y - 32]], 4, '#1F1B18'); });
  s.layer(3, {}, (q) => ground(q, 'dm', 1200, '#8A7050', t));
  const mkB = (m: G) => { s.view(m, 2.2); m.beginPath(); m.moveTo(-300, 2300); for (let x = -300; x <= front; x += 26) m.lineTo(x, 1150 + lobes(x - f * 7, f / 30, 9, 40, 200) + 60 * ease.in(clamp((x - front + 260) / 260))); m.quadraticCurveTo(front + 80, 1230, front + 70, 1400); m.lineTo(front, 2300); m.closePath(); m.fill(); };
  gooShadow(g, mkB, 16, 18, 22, 0.5); pour(g, goo(mkB, {t: f / 30, scale: 1.1, fold: 90, ang: 0.3, flow: [1.1, 0], light: [0.45, -0.8], glint: f / 8, soft: 7, dome: 34, bright: 1.35}));
  s.layer(2, {}, (q) => { [[1, 10, 1.22], [7, 290, 1.22], [4, 555, 1.28], [5, 810, 1.18], [0, 1075, 1.24]].forEach(([i, x, k], j) => foldPut(q, tenement(i, 0.3)[0], x, 1330, k, seg(t, hits[j], hits[j] + 15), j % 2 ? 1 : -1, t)); });
  const mk = (m: G) => { s.view(m, 1.7); const F = front - 60; m.beginPath(); m.moveTo(-400, 2400); for (let x = -400; x <= F; x += 26) m.lineTo(x, 1265 + lobes(x - f * 9, f / 30, 4, 62, 250) + 70 * ease.in(clamp((x - F + 280) / 280))); m.quadraticCurveTo(F + 110, 1370, F + 90, 1560); m.lineTo(F - 40, 2400); m.closePath(); m.fill(); for (let i = 0; i < 5; i++) { const a = f - hits[i] - 12; if (a > 0 && a < 26) blob(m, 60 + i * 225, 1300 - 90 * Math.sin((a / 26) * Math.PI), 120, 70 + 30 * Math.sin((a / 26) * Math.PI)); } };
  gooShadow(g, mk, 20, 14, 24, 0.55); const c = goo(mk, {t: f / 30, scale: 1.05, fold: 120, ang: 0.45, flow: [1.3, 0.1], light: [0.45, -0.8], glint: f / 7, soft: 8, dome: 46, bright: 1.45}); pour(g, c);
  s.layer(1.6, {}, (q) => { ([['roof', 250, 0.8], ['plank', 90, 1], ['barrel', 420, 0.8], ['shutter', 560, 0.8], ['plank', 700, 0.9], ['wheel', 860, 0.8]] as const).forEach(([k, x, sc], i) => { const X = Math.min(front - 170 - i * 20, x + n * 3); if (front > x + 150) put(q, junk(k), X, 1410 + noise(i, 5) * 70 + Math.sin(t / 8 + i) * 12, {sx: sc, sy: sc, r: hash(i) * 2 + noise(t / 14, i) * 0.4, d: 14}); }); });
  if (front > 100) for (let i = 0; i < 6; i++) submerge(g, c, Array.from({length: 14}, (_, j) => { const b = (j / 14) * 6.283; return [90 + i * 190 + Math.cos(b) * 130, 1520 + noise(i, 5) * 60 + Math.sin(b) * 56] as Pt; }));
  // scraps of paper knocked loose
  s.layer(1.2, {}, (q) => { for (let i = 0; i < 40; i++) { const h0 = hits[i % 5] + 9, a = (t - h0) / 30; if (a < 0 || a > 1) continue; put(q, cut(`scrap${i % 4}`, () => ({p: [[-15, -11], [12, -14], [17, 8], [-9, 13]], color: ['#F2E6CF', '#B4946A', '#6B7373', '#BBA57C'][i % 4], torn: 2, pattern: 'ledger'})), 60 + (i % 5) * 225 + (hash(i) - 0.5) * 520 * ease.out(a), 1130 - 520 * a * hash(i + 3) * 1.5 + 700 * a * a, {r: a * 9 * (hash(i + 5) - 0.5) * 3, sx: 0.6 + hash(i + 7), sy: Math.cos(a * 9 + i), d: 5}); } });
};
export const col = (): Sprite => compose('elcol', {x: -44, y: -640, w: 88, h: 650, res: 1.3}, (g) => { const st = '#585E5E'; for (let i = 0; i < 11; i++) { line(g, [[-24, -i * 57 - 4], [24, -(i + 1) * 57]], 7, '#3C403F'); line(g, [[24, -i * 57 - 4], [-24, -(i + 1) * 57]], 7, '#474C4B'); } for (const x of [-28, 28]) put(g, cut('elrail', () => ({p: rect(-9, -636, 18, 636), color: st, torn: 2.4, res: 1.3, detail: (q) => { for (let i = 0; i < 26; i++) rivet(q, 0, -14 - i * 24, 3.6, '#8D938F'); }})), x, 0, {d: 4}); });
const tip = (k: number, L: number, n = 18): [number, number, number] => { let x = 0, y = 0, a = 0; for (let i = 0; i < n; i++) { x += Math.sin(a) * (L / n); y -= Math.cos(a) * (L / n); const u = (i + 0.5) / n; a += (k / n) * 2.2 * Math.exp(-Math.pow((u - 0.42) / 0.26, 2)); } return [x, y, a]; };
export const deck = () => cut('eldeck', () => ({p: rect(0, -26, 380, 60), color: '#5E6463', res: 1.2, torn: 4, pattern: 'ledger', pa: 0.3, detail: (g) => { for (let i = 0; i < 16; i++) rivet(g, 14 + i * 24, 22, 4, '#949A96'); line(g, [[0, 8], [380, 8]], 3, 'rgba(20,14,10,.5)'); for (let i = 0; i < 8; i++) line(g, [[i * 48, 8], [i * 48 + 24, -24]], 3, 'rgba(20,14,10,.35)'); }}));
const rail = (s: Stage) => {
  const {g, t, f} = s, n = f - CUE.elStart, p = clamp(n / 68), BY = 1290, TOPY = 650, L = 640;
  const u = (i: number) => ease.back(clamp((t - CUE.bend - 2 - i * 4) / 24), 1.4), K = [0, 0.1, 0.62, 0.8].map((k, i) => k * u(i)), jolt = [2, 3].reduce((a, i) => { const q = f - CUE.bend - 2 - i * 4 - 6; return a + (q >= 0 ? Math.exp(-q / 5) : 0); }, 0) + (f > CUE.trainStop ? Math.exp(-(f - CUE.trainStop) / 5) * 0.5 : 0);
  s.cam = {x: -70 + 20 * p, y: -20 + (hash(f) - 0.5) * 16 * jolt, z: 0.08 * ease.sine(p), r: 0.014 - 0.022 * p}; dusk(s); smoke(s); far(s, 'el', 1130, '#8B6540', '#5E4129', 14);
  s.layer(4, {tint: ['#2A190E', 0.4]}, (q) => { let x = -40; for (const i of [7, 5, 1, 4, 3, 0]) { put(q, tenement(i, 0.2)[0], x, 1200, {sx: 0.78, sy: 0.78, d: 14, f: t}); x += 232; } laundry(q, 160, 760, 700, 790, t, 9, 0.7, 1.6); });
  s.layer(3, {}, (q) => ground(q, 'el', 1210, '#8A7050', t));
  const level = lerp(1330, 1135, ease.sine(clamp(n / 26)));
  const mkB = (m: G) => { s.view(m, 2.4); m.beginPath(); m.moveTo(-300, 2300); for (let x = -300; x <= 1500; x += 26) m.lineTo(x, level + 20 + lobes(x - f * 8, f / 30, 12, 46, 220)); m.lineTo(1500, 2300); m.fill(); };
  pour(g, goo(mkB, {t: f / 30, scale: 1.1, fold: 90, ang: 0.3, flow: [1.2, 0], light: [0.45, -0.8], glint: f / 8, soft: 7, dome: 34, bright: 1.3}));
  const X = [110, 470, 750, 1040];
  s.layer(1.8, {}, (q) => {
    const tips = X.map((x, i) => { const [a, b, r] = tip(K[i], L); return [x + a, BY + b, r] as const; });
    // span 0-1 holds; 1-2 tears free and hangs; 2-3 slumps
    const gap = u(2), hang = clamp(gap) * 0.5; put(q, deck(), -290, TOPY, {d: 10, sx: 1.06}); put(q, deck(), tips[0][0], TOPY, {d: 10, sx: (tips[1][0] - tips[0][0]) / 380, r: Math.atan2(tips[1][1] - tips[0][1], tips[1][0] - tips[0][0]) * 0.9});
    put(q, deck(), tips[1][0], tips[1][1] + 4, {d: 10, sx: 0.82 - gap * 0.36, r: hang + noise(t / 7, 3) * 0.02 * gap}); put(q, deck(), tips[2][0], tips[2][1] + 4, {d: 10, sx: Math.hypot(tips[3][0] - tips[2][0], tips[3][1] - tips[2][1]) / 380, r: Math.atan2(tips[3][1] - tips[2][1], tips[3][0] - tips[2][0])}); put(q, deck(), tips[3][0], tips[3][1] + 4, {d: 10, r: clamp(u(3)) * 0.34});
    X.forEach((x, i) => { bendPut(q, col(), x, BY, K[i], 22); }); tips.forEach(([x, y, r]) => { q.save(); q.translate(x, y); q.rotate(r * 0.4); put(q, cut('elcap', () => ({p: rect(-62, -10, 124, 28), color: '#4A4F4E', torn: 3})), 0, 0, {d: 6}); q.restore(); });
    for (const [a, b] of [[-360, TOPY - 30], [70, TOPY - 30]]) line(q, [[a, b], [a + 440, b]], 7, '#2E2C2A');
    // the empty car, brakes locked, stops a hand's width short
    const v = clamp((t - CUE.elStart) / (CUE.trainStop - CUE.elStart)), rock = f > CUE.trainStop ? Math.exp(-(t - CUE.trainStop) / 7) * Math.sin((t - CUE.trainStop) / 2.2) * 0.03 : 0, tx = lerp(-760, 266, 1 - Math.pow(1 - v, 2.1));
    q.save(); q.translate(tx + 180, TOPY - 38); q.rotate(rock + (v < 1 ? -0.006 : 0)); q.translate(-180, 0); put(q, trainCar(), 0, 0, {sx: 0.62, sy: 0.72, d: 12, f: t}); q.restore();
    if (v > 0.35 && v < 1) for (let i = 0; i < 12; i++) { const a = hash(i + t * 3), sx = tx + 120 - 260 * (i % 2); line(q, [[sx - a * 60, TOPY - 40 - a * 26], [sx - a * 60 - 22, TOPY - 48 - a * 34]], 3, '#FFD98A'); }
  });
  const mk = (m: G) => { s.view(m, 1.7); m.beginPath(); m.moveTo(-400, 2400); for (let x = -400; x <= 1600; x += 26) { let y = level + 110 + lobes(x - f * 9, f / 30, 4, 60, 250); for (const c of X) y -= 58 * Math.exp(-Math.pow((x - c + 40) / 62, 2)); m.lineTo(x, y); } m.lineTo(1600, 2400); m.fill(); };
  const c = goo(mk, {t: f / 30 + 4, scale: 1.05, fold: 120, ang: 0.4, flow: [1.3, 0.1], light: [0.45, -0.8], glint: f / 7, soft: 8, dome: 46, bright: 1.45}); gooShadow(g, mk, 8, -14, 22, 0.45); pour(g, c);
  s.layer(1.5, {}, (q) => { ([['crate', 0.9], ['plank', 1.1], ['roof', 0.9], ['barrel', 0.9], ['beam', 0.9]] as const).forEach(([k, sc], i) => put(q, junk(k), -140 + ((i * 290 + n * 5) % 1500), 1370 + noise(i, 6) * 60 + Math.sin(t / 8 + i) * 10, {sx: sc, sy: sc, r: hash(i + 2) * 2 + noise(t / 14, i) * 0.3, d: 14})); });
  for (let i = 0; i < 5; i++) submerge(g, c, Array.from({length: 14}, (_, j) => { const b = (j / 14) * 6.283; return [-140 + ((i * 290 + n * 5) % 1500) + 20 + Math.cos(b) * 180, 1450 + noise(i, 6) * 60 + Math.sin(b) * 58] as Pt; }));
};
const draw = (s: Stage) => {
  const {f, t} = s; if (f < CUE.elStart) crush(s); else rail(s);
  s.layer(0.55, {blur: 15}, (q) => { lampPost(q, f < CUE.elStart ? 1010 : 60, 2150, 3.6, 0, t); });
  s.lamp(420, 640, 1500, '#FFE9C2', '#7A5436', 0.16); s.vignette(0.45);
};
export const S07Damage: React.FC = () => <Canvas draw={draw} offset={SCENES.damage[0]} />;
