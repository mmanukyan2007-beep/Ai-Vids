/** Scene 1: the hook. Also rendered with negative time by the loop at the end of Scene 11. */
import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE} from '../timing';
import {H, W} from '../lib/palette';
import {Pt, clamp, ease, hash, lerp, noise, on, seg} from '../lib/math';
import {G, put} from '../lib/paper';
import {GooOpts, blob, drip, goo, gooShadow, lobes, pour, submerge} from '../lib/goo';
import {birds, cloud, junk, skyline, tenement} from '../components/Scenery';

/** time stops dead between the two lines */
const warp = (f: number) => (f < CUE.freeze ? f : f < CUE.unfreeze ? CUE.freeze : CUE.freeze + (f - CUE.unfreeze) * 0.8);
/** the breaking crest, seen from the rooftops. open 0 = syrup fills the frame (loop), 1 = the wave */
const waveMask = (m: G, t: number, grow: number, open: number) => {
  const k = 1 + grow * 0.2, P = (x: number, y: number): Pt => [540 + (x - 540) * k, 1150 + (y - 1150) * k];
  const top = (x: number) => 300 + Math.pow(Math.max(0, (x - 250) / 900), 2) * 60 - Math.sin((x + 200) / 520) * 50 + lobes(x, t, 3, 52, 210);
  m.beginPath(); m.moveTo(-200, 2100);
  for (let x = -200; x <= 930; x += 30) { const [a, b] = P(x, top(x)); m.lineTo(a, b); }
  // the curl: over, down, and back underneath
  const c: Pt[] = [[1010, 372], [1052, 470], [1040, 590], [985, 672], [905, 700], [850, 664], [842, 600], [800, 610], [735, 690], [676, 800], [640, 930], [640, 1060], [690, 1190], [800, 1290], [960, 1350], [1300, 1390]];
  const pts = c.map(([x, y], i) => P(x + noise(t * 0.5 + i * 0.6, 11) * 16, y + noise(t * 0.45 + i * 0.7, 12) * 16));
  let [px, py] = P(930, top(930)); for (const [x, y] of pts) { m.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y; } m.lineTo(1500, py); m.lineTo(1500, 2100); m.closePath(); m.fill();
  // strands hanging from the lip
  const S: [number, number, number, number][] = [[1000, 640, 300, 18], [935, 690, 180, 14], [878, 680, 420, 22], [745, 660, 200, 13]];
  S.forEach(([x, y, L, w], i) => { const [a, b] = P(x, y); drip(m, a + noise(t * 0.4, i) * 6, b - 20, (L * (0.75 + 0.25 * Math.sin(t * 0.55 + i * 2)) + t * 9) * k, w * 1.6 * k, w * 1.5 * k, 0.66); });
  if (open < 1) { const e = ease.inOut(clamp(open)); m.save(); m.beginPath(); m.rect(-100, -100, 1300, 2200); const cx = 900, cy = 1000, r = e * 1750; if (r > 1) { m.moveTo(cx + r, cy); for (let i = 48; i >= 0; i--) { const a = (i / 48) * Math.PI * 2; const q = r * (1 + noise(i * 0.7 + t, 4) * 0.1 * (i % 48 ? 1 : 1)); m.lineTo(cx + Math.cos(a) * q * 0.8, cy + Math.sin(a) * q); } } m.fill('evenodd'); m.restore(); }
};
export const drawHook = (s: Stage, f: number, open = 1, glow = 0) => {
  const {g} = s, fw = warp(f), T = on(fw, 2), t = fw / 30, dz = fw * 0.0125 + (f > 0 ? Math.pow(fw / 150, 2) * 0.4 : 0), lit = seg(f, CUE.reveal - 2, CUE.reveal + 24);
  s.fill(s.vgrad([[0, '#0F1312'], [0.3, '#3A4442'], [0.52, '#667069'], [0.68, '#2A2F2C'], [1, '#0B0B0A']]));
  s.cam = {x: noise(t * 0.8, 2) * 14, y: -dz * 36 + noise(t * 0.9, 3) * 9, z: dz * 0.95, r: noise(t * 0.55, 1) * 0.012 + 0.012};
  s.glow(870, 760, 640, '#A9B2A4', 0.34);
  s.layer(30, {tint: ['#2C3432', 0.72]}, (q) => { cloud(q, 1, 800, 420, 2.0, '#8FA3A6', T); cloud(q, 2, 260, 260, 2.4, '#8FA3A6', T); cloud(q, 3, 1000, 640, 1.4, '#8FA3A6', T); });
  s.layer(14, {tint: ['#2F3734', 0.62]}, (q) => { put(q, skyline('hk', 5, 1500, '#5B6664', 150), -200, 1180, {d: 10}); birds(q, 730, 900, T, 5, 0.8); });
  const grow = clamp(dz / 1.6, -0.1, 1.2), mk = (m: G) => waveMask(m, t, grow, open);
  gooShadow(g, mk, 34, 40, 44, 0.6);
  const rx = lerp(-500, 1900, ease.sine(lit)), o: GooOpts = {t: t * 0.7, scale: 1.05, ang: 0.5, flow: [0.1, -0.28], fold: 120, light: [-0.8, -0.42], reveal: lit >= 1 ? 1 : glow, revX: f >= CUE.reveal - 2 ? rx : -9000, glint: t * 2 + lit * 2, soft: 9, dome: 60, off: [540, 1150], zoom: 1 + grow * 0.2, bright: 1.1};
  const c = goo(mk, o); pour(g, c);
  // paper wreckage carried in the face of it
  const J: [Parameters<typeof junk>[0], number, number, number, number][] = [['roof', 250, 700, 0.8, -0.5], ['barrel', 470, 520, 0.62, 0.7], ['plank', 120, 980, 1, 1.0], ['wheel', 610, 420, 0.62, 0.2], ['crate', 330, 1010, 0.62, 0.3], ['plank', 800, 430, 0.75, -0.35], ['beam', 160, 430, 0.8, -0.3], ['barrel', 40, 640, 0.6, 1.9]];
  if (open > 0.3) J.forEach(([k, x, y, sc, r], i) => { const z = 1 + grow * 0.2, X = 540 + (x + noise(T / 26, i) * 14 - 540) * z, Y = 1150 + (y - 1150) * z + Math.sin(T / 17 + i) * 10; g.save(); g.globalAlpha = clamp(open * 2 - 0.8); g.filter = lit > 0.5 ? 'brightness(.8)' : `brightness(${0.3 + lit})`; put(g, junk(k), X, Y, {sx: sc * z, sy: sc * z, r: r + noise(T / 22, i + 9) * 0.12, d: 12}); g.restore();
    submerge(g, c, Array.from({length: 14}, (_, j) => { const a = (j / 14) * Math.PI * 2; return [X + 40 * sc + Math.cos(a) * 120 * sc, Y + 62 * sc + Math.sin(a) * (52 + 9 * Math.sin(j * 2.3 + i)) * sc] as Pt; })); });
  // rooftops, far to near, with dark air between the rows
  const veil = (a: number) => { g.save(); g.fillStyle = `rgba(9,11,10,${a})`; g.fillRect(0, 1250 + sink, W, H); g.restore(); };
  const sink = open < 1 ? (1 - ease.out(clamp(open * 1.9))) * 1000 : 0; // during the loop the city folds up from below
  for (let r = 12; r >= 0; r--) {
    const z = 0.5 + r * 0.44, near = z - s.cam.z; if (near < 0.14) continue;
    const sc = 0.46 / z, y0 = 1125 + 330 / z, gap = 205 * sc, n = Math.ceil((1500 * Math.max(1, near / z)) / gap / 2) + 1;
    s.layer(z, {blur: near < 0.3 ? 8 : 0, a: clamp((near - 0.14) / 0.08)}, (q) => {
      q.translate(0, sink * (0.7 + 0.5 / z));
      q.fillStyle = '#0B0D0D'; q.fillRect(-3000, y0 + 60 * sc + 26 / z, 7000, 4000); // streets are pitch dark
      for (let i = -n; i <= n; i++) { const id = Math.floor(hash(r * 31 + i * 7) * 8), [sp, , h] = tenement(id, 0.72, r > 3 ? 0.5 : 1, true), k = sc * (0.85 + hash(r + i * 3) * 0.35), x = 540 + (i + 0.5 + (hash(i + r * 13) - 0.5) * 0.35) * gap + (r % 2 ? 0.4 : 0) * gap;
        if (r > 0 && r < 12 && hash(r * 17 + i) < 0.1) continue; // alleys
        put(q, sp, x, y0 + h * k + (hash(r * 3 + i * 5) - 0.5) * 70 * sc, {sx: k, sy: k, r: (hash(r * 5 + i) - 0.5) * 0.05, d: Math.max(3, 9 * sc), f: T, sa: 0.75}); }
    });
    veil(0.06);
  }
  s.glow(500, 1330 + sink, 620, '#C98A3A', 0.16);
  // one hard light from the left
  const hl = g.createLinearGradient(0, 700, 1080, 1100); hl.addColorStop(0, 'rgba(255,226,170,.34)'); hl.addColorStop(0.35, 'rgba(255,220,160,.05)'); hl.addColorStop(1, 'rgba(0,0,0,0)'); s.fill(hl, 'overlay');
  if (open >= 1 || open > 0.6) { // flying shingles, frozen on the pause
    s.layer(0.75, {blur: 3, a: clamp(open * 3 - 2)}, (q) => { for (let i = 0; i < 9; i++) { const u = ((T / 70 + hash(i)) % 1 + 1) % 1; put(q, junk(i % 3 ? 'plank' : 'shutter'), lerp(1150, -150, u), 500 + hash(i * 3) * 900 - Math.sin(u * 3) * 260, {r: T / 13 + i, sx: 0.28, sy: 0.28, d: 0}); } });
  }
  s.vignette(0.72);
  // a drip slides down the inside of the lens
  if (f > CUE.screenDrip) { const u = clamp((f - CUE.screenDrip) / (152 - CUE.screenDrip)), L = Math.pow(u, 1.5) * 2100, mk2 = (m: G) => { m.beginPath(); m.ellipse(600, -30, 210 * (0.4 + u * 0.6), 60 + 60 * u, 0, 0, 7); m.fill(); drip(m, 600, 0, L, 78 + 24 * u, 74, 0.86); };
    gooShadow(g, mk2, 22, 26, 26, 0.55); pour(g, goo(mk2, {t: f / 30, scale: 0.8, fold: 34, flow: [0, 0.5], ang: 1.4, amber: 1, light: [-0.7, -0.5], glint: f / 9, soft: 8, dome: 40, bright: 1.2})); }
};
const draw = (s: Stage) => drawHook(s, s.f);
export const S01Hook: React.FC = () => <Canvas draw={draw} grain={0.35} />;
void H; void W; void blob;
