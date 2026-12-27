/** The cost. 21 lanterns, and beside each one something somebody left behind. No people harmed on screen, no red anywhere. */
import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES} from '../timing';
import {H, W} from '../lib/palette';
import {Pt, TAU, clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, compose, cut, fold, line, pencil, put, rect, smooth} from '../lib/paper';
import {GooOpts, blob, goo} from '../lib/goo';
import {bendPut, birds, cart, junk, lampPost, lantern, rivet, tenement} from '../components/Scenery';
import {Extra, Horse, cup, kBoot, kBrim, kCap, kGlove, pail} from '../components/Characters';
import {far, ground, sky} from '../components/Backdrops';
import {col, deck} from './S07Damage';

/** 21 lanterns, far row first in depth order; lit in a scattered but fixed order */
const L = [[5, 0.62, 905, 205], [5, 0.78, 1000, 186], [5, 0.98, 1122, 200], [6, 1.26, 1290, 166]].flatMap(([n, k, y, gap], r) => Array.from({length: n}, (_, i) => ({x: 505 + (i - (n - 1) / 2) * gap * (0.66 + r * 0.13) + (hash(r * 9 + i) - 0.5) * 30, y: y + (hash(r * 5 + i) - 0.5) * 24, k, id: r * 7 + i})));
const ORDER = L.map((_, i) => i).sort((a, b) => hash(a * 17 + 3) - hash(b * 17 + 3));
/** frame each lantern lights on; sound uses the same list */
export const lightAt = (i: number) => Math.round(lerp(CUE.lanterns, CUE.lanternEnd, ORDER.indexOf(i) / 20));

// ---------- what was left behind ----------
const K: Record<string, (g: G) => void> = {
  cap: (g) => { g.scale(0.62, 0.62); g.translate(0, 34); put(g, kCap(1.3), 0, 0, {d: 5}); put(g, kBrim(1.3), 6, 0, {d: 4}); },
  boots: (g) => { g.scale(0.72, 0.72); put(g, kBoot(1.3), -14, -20, {d: 5}); put(g, kBoot(1.3), 18, -12, {d: 5, r: 0.12}); },
  boot: (g) => { g.scale(0.78, 0.78); put(g, kBoot(1.3), 0, -14, {d: 5, r: -0.35}); },
  gloves: (g) => { g.scale(0.5, 0.5); put(g, kGlove(1.3), 60, -40, {d: 5, r: 1.3}); put(g, kGlove(1.3), 66, -14, {d: 5, r: 1.62}); },
  pail: (g) => { g.scale(0.62, 0.62); g.translate(0, -68); pail(g, {t: 0}); },
  cup: (g) => { g.scale(0.8, 0.8); g.translate(0, -20); cup(g, {t: 0}); },
  bowler: (g) => put(g, cut('c.bowler', () => ({p: smooth([[-34, 0], [-24, -6], [-22, -30], [0, -42], [22, -30], [24, -6], [34, 0], [0, 5]], 5), color: '#38332E', res: 1.4, torn: 2.2, detail: (q) => { q.fillStyle = 'rgba(240,225,195,.3)'; q.fillRect(-30, -14, 60, 6); }})), 0, 0, {d: 5}),
  boater: (g) => put(g, cut('c.boater', () => ({p: [[-38, -4], [-21, -7], [-20, -28], [20, -28], [21, -7], [38, -4], [36, 3], [-36, 3]], color: '#CDB98C', res: 1.4, torn: 2, detail: (q) => { q.fillStyle = '#4A5358'; q.fillRect(-24, -17, 48, 9); for (let i = 0; i < 7; i++) line(q, [[-20 + i * 6, -28], [-20 + i * 6, -18]], 0.8, 'rgba(60,40,20,.4)'); }})), 0, 0, {d: 5}),
  letter: (g) => { put(g, cut('c.letter', () => ({p: [[-26, -8], [20, -20], [30, 2], [-16, 14]], color: '#E4D8BA', pattern: 'ledger', pa: 0.7, ps: 0.4, res: 1.5, torn: 2, detail: (q) => { fold(q, -4, -14, 6, 8, 0.4); }})), 0, -4, {d: 4}); line(g, [[-22, 2], [26, -10]], 1.6, '#7A6244'); line(g, [[-3, -16], [6, 6]], 1.6, '#7A6244'); },
  flowers: (g) => { for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.32; line(g, [[-22, 2], [-22 + Math.cos(a) * 40, 2 + Math.sin(a) * 26]], 2, '#6D7558'); put(g, cut('c.bloom', () => ({p: smooth(Array.from({length: 10}, (_, j) => { const b = (j / 10) * TAU, r = j % 2 ? 9 : 5; return [Math.cos(b) * r, Math.sin(b) * r] as Pt; }), 3), color: '#EFE8D6', res: 1.6, torn: 1, detail: (q) => { q.fillStyle = '#C79A3B'; q.beginPath(); q.arc(0, 0, 2.4, 0, TAU); q.fill(); }})), -22 + Math.cos(a) * 42, 2 + Math.sin(a) * 28, {d: 3, r: i}); } },
  hammer: (g) => { g.rotate(-0.25); line(g, [[-32, 0], [28, 0]], 6, '#8B6B47'); line(g, [[-32, -2], [28, -2]], 1.2, 'rgba(255,235,200,.4)'); put(g, cut('c.ham', () => ({p: [[-7, -16], [7, -16], [8, 14], [-7, 12]], color: '#565B5B', res: 1.5, torn: 1.4})), 30, 0, {d: 4}); },
  shawl: (g) => put(g, cut('c.shawl', () => ({p: smooth([[-38, 4], [-26, -14], [-4, -18], [20, -22], [38, -6], [30, 8], [0, 10]], 5), color: '#6E7C74', pattern: 'map', pa: 0.4, ps: 0.4, res: 1.4, torn: 2.2, detail: (q) => { for (let i = 0; i < 6; i++) pencil(q, [[-34 + i * 11, 6], [-20 + i * 9, -18]], i, 0.5); for (let i = 0; i < 14; i++) line(q, [[-34 + i * 5, 4], [-35 + i * 5, 12]], 1.2, '#4E5953'); }})), 0, -2, {d: 5}),
  basket: (g) => put(g, cut('c.basket', () => ({p: [[-30, -22], [30, -22], [23, 6], [-23, 6]], color: '#A98A56', res: 1.4, torn: 2, detail: (q) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) { q.fillStyle = (i + j) % 2 ? 'rgba(50,30,14,.35)' : 'rgba(255,240,205,.2)'; q.fillRect(-30 + j * 6, -22 + i * 6, 6, 6); } }})), 0, 0, {d: 5}),
};
const ITEMS = ['bowler', 'flowers', 'cap', 'letter', 'boots', 'shawl', 'pail', 'flowers', 'hammer', 'boater', 'gloves', 'cap', 'basket', 'flowers', 'boot', 'cap', 'letter', 'boots', 'flowers', 'pail', 'gloves'];

/** the high-tide mark: how far up the walls it stood */
const tide = (g: G, x: number, y: number, w: number, h: number, seed: number) => { g.save(); g.globalCompositeOperation = 'multiply'; const p: Pt[] = [[x - w / 2, y]]; for (let i = 0; i <= 16; i++) p.push([x - w / 2 + (i / 16) * w, y - h + noise(i * 0.7, seed) * h * 0.18]); p.push([x + w / 2, y]); g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); const k = g.createLinearGradient(0, y - h, 0, y); k.addColorStop(0, 'rgba(92,52,22,.78)'); k.addColorStop(1, 'rgba(70,38,16,.95)'); g.fillStyle = k; g.fill(); g.restore();
  line(g, p.slice(1, -1), 2.4, 'rgba(38,18,6,.8)'); for (let i = 0; i < 9; i++) { const a = x - w / 2 + hash(seed + i) * w; line(g, [[a, y - h], [a, y - h + 14 + hash(seed * 3 + i) * h * 0.6]], 2 + hash(i) * 3, 'rgba(38,18,6,.55)'); } };
/** what is left of the tank: plates peeled open like a tin */
const wreck = () => compose('wreck', {x: -330, y: -330, w: 660, h: 360, res: 1.5}, (g) => {
  const P: [number, number, number, number, number][] = [[-210, 0, -0.34, 1.05, 0], [-90, 6, -0.1, 0.8, 1], [70, 4, 0.16, 1.15, 2], [205, 2, 0.42, 0.9, 3]];
  for (const [x, y, r, k, i] of P) put(g, cut(`wr${i}`, () => ({p: [[-70, 0], [-64, -150], [-48, -196], [-20, -170], [4, -226], [30, -182], [58, -204], [66, -120], [72, 0]], color: i % 2 ? '#5F4633' : '#6B4C35', pattern: 'ledger', pa: 0.35, torn: 5, res: 1.5, detail: (q) => { const c = q.createLinearGradient(-70, 0, 70, 0); c.addColorStop(0, 'rgba(18,10,5,.55)'); c.addColorStop(0.45, 'rgba(255,235,200,.22)'); c.addColorStop(1, 'rgba(18,10,5,.5)'); q.fillStyle = c; q.fillRect(-80, -240, 160, 250); for (const yy of [-40, -112]) { line(q, [[-72, yy], [72, yy + 4]], 2.4, 'rgba(20,12,6,.7)'); for (let j = 0; j < 12; j++) rivet(q, -64 + j * 12, yy - 9, 3, '#8A6A50'); } }})), x, y, {r, sx: k, sy: k, d: 10});
  for (const [x, r] of [[-20, 0.5], [120, -0.7], [-150, 1.1]]) put(g, junk('beam'), x, -10, {r, sx: 0.5, sy: 0.6, d: 7});
});
/** cobbles relaid wet: dark joints, footprints and cart ruts leading out of the syrup */
const tracks = (g: G) => { for (const [x0, x1, w] of [[330, 60, 9], [372, 140, 9]] as const) line(g, Array.from({length: 24}, (_, i) => { const u = i / 23; return [lerp(x0, x1, u * u) + noise(i * 0.4, 5) * 8, lerp(890, 1960, u)] as Pt; }), w, 'rgba(56,28,10,.32)');
  for (let i = 0; i < 26; i++) { const u = i / 25, y = lerp(915, 1840, Math.pow(u, 1.5)), k = 0.35 + u * 1.2, x = lerp(620, 860, u) + (i % 2 ? 15 : -15) * k; g.save(); g.translate(x, y); g.scale(k, k * 0.55); g.fillStyle = `rgba(52,25,9,${0.5 - u * 0.22})`; g.beginPath(); g.ellipse(0, 0, 8, 17, 0.15, 0, TAU); g.ellipse(-2, 27, 7, 8, 0.15, 0, TAU); g.fill(); g.restore(); } };

const draw = (s: Stage) => {
  const {g, t, f} = s, n = f - SCENES.cost[0]; s.cam = {x: 0, y: 0, z: 0};
  const on = L.map((_, i) => ease.out(seg(f, lightAt(i), lightAt(i) + 12))), sum = on.reduce((a, b) => a + b, 0) / 21;
  // one slow move: close on the first lantern, drawing back until all 21 are there
  const zoom = lerp(1.92, 1.0, ease.inOut(clamp((n + 14) / 150))) + 0.012, u0 = (zoom - 1) / 0.92, fx = lerp(540, 430, Math.min(1, u0 * 1.4)), fy = lerp(1000, 1225, Math.min(1, u0 * 1.4));
  const T = (k: number) => { const z = 1 + (zoom - 1) * k; g.translate(fx, fy); g.scale(z, z); g.translate(-fx, -fy); };
  const G2 = (mk: (m: G) => void, o: GooOpts, a = 1) => { g.save(); g.globalAlpha = a; g.drawImage(goo(mk, o), 0, 0, W, H); g.restore(); };
  g.save(); T(0.35); // sky and far city hang back: parallax on the pull-out
  sky(s, [[0, '#5E6A6B'], [0.28, '#87918E'], [0.44, '#B7B9AD'], [0.5, '#C8C5B4'], [1, '#7D827E']], '#A8AEA8', 6, 3, 180);
  s.glow(610, 700, 420, '#E9E2C8', 0.4); s.layer(28, {}, (q) => { q.fillStyle = 'rgba(238,232,212,.75)'; q.beginPath(); q.arc(610, 690, 46, 0, TAU); q.fill(); });
  s.layer(20, {}, (q) => birds(q, 250 + n * 0.5, 470, t, 6, 0.6)); far(s, 'cost', 850, '#8E9794', '#76807E', 14);
  s.layer(6, {tint: ['#7C8583', 0.35]}, (q) => put(q, wreck(), 520, 880, {sx: 0.78, sy: 0.78, d: 10}));
  g.restore(); g.save(); T(0.65);
  // the broken elevated line, out of use
  s.layer(4.6, {tint: ['#7C8583', 0.3]}, (q) => { [[640, 0.05], [775, 0.5], [905, 0.72]].forEach(([x, k]) => { q.save(); q.translate(x, 900); q.scale(0.36, 0.36); bendPut(q, col(), 0, 0, k, 20); q.restore(); }); put(q, deck(), 520, 668, {sx: 0.34, sy: 0.4, d: 6}); put(q, deck(), 650, 668, {sx: 0.3, sy: 0.4, d: 6, r: 0.35}); put(q, deck(), 838, 716, {sx: 0.34, sy: 0.4, d: 6, r: 0.24}); });
  s.layer(4, {tint: ['#7E8785', 0.22]}, (q) => { for (const [i, x, y, k] of [[3, 95, 905, 0.68], [4, 292, 890, 0.52], [6, 1000, 905, 0.64]]) { put(q, tenement(i, 0.18)[0], x, y, {sx: k, sy: k, d: 12, f: t}); tide(q, x, y, tenement(i)[1] * k, 62 * k, i); } });
  g.restore(); g.save(); T(1);
  s.layer(3, {}, (q) => { ground(q, 'co', 878, '#83867F'); tracks(q); });
  s.layer(2.2, {}, (q) => { for (const [i, x, y, k] of [[2, -8, 1130, 1.1], [5, 1112, 1130, 1.3]]) { put(q, tenement(i, 0.22)[0], x, y, {sx: k, sy: k, d: 18, f: t}); tide(q, x, y, tenement(i)[1] * k, 84, i + 9); } });
  // hats off, all along the back and down both sides
  s.layer(2.1, {}, (q) => { cart(q, 250, 902, 0.4, t); Horse(q, 402, 902, {t, s: 0.4}); ([[1, 190, 0.5, 1], [4, 500, 0.5, 1], [6, 560, 0.5, 1], [0, 640, 0.52, -1], [3, 700, 0.5, -1], [7, 800, 0.52, -1], [5, 842, 0.5, -1]] as const).forEach(([i, x, k, d]) => Extra(q, i, x, 896, {t: t + i * 9, s: k, dir: d})); });
  // what's left of it, set hard in the gutters and between the stones
  G2((m) => { for (const [x, y, a, b] of [[70, 1215, 230, 34], [-20, 1370, 250, 64], [1070, 1215, 200, 40], [1040, 1560, 300, 80], [60, 1700, 330, 90], [930, 1000, 110, 13], [170, 985, 120, 14], [640, 1560, 210, 34], [520, 945, 90, 8], [420, 1830, 260, 50]] as const) for (let i = 0; i < 11; i++) blob(m, x + (hash(x + i * 3) - 0.5) * a * 1.7, y + (hash(y + i * 7) - 0.5) * b * 1.3, a * (0.14 + 0.3 * hash(i + a)), b * (0.3 + 0.4 * hash(i * 5 + b))); }, {t: 3, scale: 1.2, horizon: 860, fold: 26, light: [0, -0.8], glint: 2 + n / 90, soft: 6, dome: 22, bright: 0.9, amber: 0.35}, 0.93);
  s.layer(1.6, {}, (q) => { lampPost(q, 62, 1330, 1.5, 0, 0); lampPost(q, 1000, 1330, 1.5, 0, 0);
    put(q, junk('barrel'), 1010, 1370, {r: 1.45, sx: 0.8, sy: 0.8, d: 12}); put(q, junk('plank'), 60, 1430, {r: -0.2, d: 10}); put(q, junk('shutter'), 118, 1395, {r: 1.2, sx: 0.8, sy: 0.8, d: 9}); });
  s.fill('#7F8A8A', 'multiply', 0.3 + 0.38 * sum); // the day goes as the lanterns come up
  // light pooling on the stones, a long smear in anything wet
  L.forEach((l, i) => { if (on[i] <= 0) return; const fl = on[i] * (0.93 + noise(t / 5, i) * 0.07), k = g.createRadialGradient(l.x, 0, 0, l.x, 0, 165 * l.k); k.addColorStop(0, `rgba(255,190,100,${0.52 * fl})`); k.addColorStop(1, 'rgba(255,170,80,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.translate(0, l.y + 6); g.scale(1, 0.3); g.fillStyle = k; g.fillRect(l.x - 230, -230, 460, 460); g.restore();
    const r = g.createLinearGradient(0, l.y + 8, 0, l.y + 105 * l.k); r.addColorStop(0, `rgba(255,205,120,${0.4 * fl})`); r.addColorStop(1, 'rgba(255,180,90,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = r; for (let j = 0; j < 9; j++) g.fillRect(l.x - (15 - j) * l.k + noise(t / 9 + j, i) * 5, l.y + (8 + j * 11) * l.k, (30 - j * 2) * l.k, 6 * l.k); g.restore(); });
  L.forEach((l, i) => { const side = hash(i * 13) < 0.5 ? -1 : 1;
    put(g, cut(`c.mat${i % 3}`, () => ({p: [[-62, -9], [58, -13], [66, 9], [-56, 13]], color: ['#C9BC9E', '#B9AF97', '#D6CAAC'][i % 3], pattern: i % 2 ? 'ledger' : 'map', pa: 0.6, ps: 0.5, res: 1.3, torn: 3, detail: (q) => fold(q, -4, -12, 2, 12, 0.35)})), l.x + side * 18 * l.k, l.y + 3, {sx: l.k * 0.95, sy: l.k * 0.95, d: 4});
    const o = () => { g.save(); g.translate(l.x + side * 47 * l.k, l.y + 7 * l.k); g.scale(l.k * 0.84, l.k * 0.84); K[ITEMS[i]](g); g.restore(); };
    lantern(g, l.x, l.y, l.k * 0.92, on[i], t, l.id); o();
    if (on[i] > 0) { g.save(); g.globalCompositeOperation = 'soft-light'; const k = g.createRadialGradient(l.x, l.y - 24 * l.k, 0, l.x, l.y - 24 * l.k, 95 * l.k); k.addColorStop(0, `rgba(255,190,90,${0.75 * on[i]})`); k.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = k; g.fillRect(l.x - 100 * l.k, l.y - 124 * l.k, 200 * l.k, 200 * l.k); g.restore(); } });
  // neighbours at the kerb, close enough to feel the light
  s.layer(1.3, {}, (q) => { Extra(q, 2, 92, 1440, {t, s: 1.02}); Extra(q, 3, 962, 1450, {t: t + 20, s: 1.02, dir: -1}); });
  // near stones: the things nobody has cleared yet
  s.layer(1, {}, (q) => { put(q, junk('wheel'), 865, 1665, {sx: 1.6, sy: 0.72, r: -0.08, d: 18}); put(q, junk('plank'), 300, 1610, {sx: 1.5, sy: 1.3, r: 0.12, d: 14}); put(q, junk('crate'), 150, 1800, {sx: 1.7, sy: 1.5, r: -0.12, d: 20}); put(q, junk('roof'), 660, 1880, {sx: 1.6, sy: 1.1, r: 0.05, d: 18}); q.save(); q.translate(500, 1720); q.scale(1.9, 1.9); K.cap(q); q.restore(); q.save(); q.translate(1010, 1830); q.scale(1.9, 1.9); K.pail(q); q.restore(); });
  g.restore();
  // ash-pale paper flecks coming down, slowly, on threes
  g.save(); for (let i = 0; i < 90; i++) { const z = 0.4 + hash(i * 3) * 1.3, y = ((hash(i * 7) + t / (900 / z)) % 1) * 2000 - 40, x = hash(i * 11) * 1160 - 40 + Math.sin(t / 26 + i) * 22 * z; g.globalAlpha = 0.35 + 0.4 * hash(i); g.fillStyle = '#EDE6D4'; g.save(); g.translate(x, y); g.rotate(t / 18 + i); g.fillRect(-2.6 * z, -1.8 * z, 5.2 * z, 3.6 * z); g.restore(); } g.restore();
  s.glow(500, 1130, 760, '#E8A550', 0.13 * sum); s.vignette(0.5);
};
export const S09Cost: React.FC = () => <Canvas draw={draw} offset={SCENES.cost[0]} twos={3} />;
void rect;
