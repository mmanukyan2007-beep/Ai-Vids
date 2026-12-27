/** Scene 1: the hook. Also rendered with negative time by the loop at the end of Scene 11. */
import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES} from '../timing';
import {H, W} from '../lib/palette';
import {Pt, clamp, ease, hash, lerp, noise, on, seg} from '../lib/math';
import {G, cut, line, put, rect} from '../lib/paper';
import {GooOpts, blob, drip, goo, gooShadow, lobes, pour, submerge} from '../lib/goo';
import {Girl} from '../components/Characters';
import {brush, paintSwath} from './S04CoverUp';
import {birds, cloud, junk, plateEdge, rivet, skyline, tenement, wall} from '../components/Scenery';

/** decaying kick on the stressed words */
const kick = (f: number) => [[2, 0.7], [CUE.hit1, 0.8], [CUE.hit2, 1.1], [CUE.reveal + 2, 1]].reduce((a, [c, k]) => a + (f >= c ? k * Math.exp(-(f - c) / 4.5) : 0), 0);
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
  const {g} = s, T = on(f, 2), t = f / 24, K = kick(f), dz = f * 0.0125 + (f > 0 ? Math.pow(f / 100, 2) * 0.35 : 0), lit = seg(f, CUE.reveal - 2, CUE.reveal + 24);
  s.fill(s.vgrad([[0, '#1B2220'], [0.26, '#56645F'], [0.5, '#A3AC9E'], [0.66, '#3A413C'], [1, '#0B0B0A']]));
  s.cam = {x: noise(t * 0.8, 2) * 14 + (hash(f + 5) - 0.5) * 34 * K, y: -dz * 36 + noise(t * 0.9, 3) * 9 + (hash(f + 9) - 0.5) * 34 * K, z: dz * 0.95, r: noise(t * 0.55, 1) * 0.012 + 0.012 + (hash(f + 2) - 0.5) * 0.012 * K};
  s.glow(870, 760, 640, '#D5DCC6', 0.5); s.glow(200, 260, 620, '#A9B2A4', 0.3);
  s.layer(30, {tint: ['#2C3432', 0.72]}, (q) => { cloud(q, 1, 800, 420, 2.0, '#8FA3A6', T); cloud(q, 2, 260, 260, 2.4, '#8FA3A6', T); cloud(q, 3, 1000, 640, 1.4, '#8FA3A6', T); });
  s.layer(14, {tint: ['#2F3734', 0.62]}, (q) => { put(q, skyline('hk', 5, 1500, '#5B6664', 150), -200, 1180, {d: 10}); birds(q, 730, 900, T, 5, 0.8); });
  const grow = clamp(dz / 1.6, -0.1, 1.2) + K * 0.05, mk = (m: G) => waveMask(m, t, grow, open);
  gooShadow(g, mk, 34, 40, 44, 0.6);
  const rx = lerp(-500, 1900, ease.sine(lit)), o: GooOpts = {t: t * 0.7, scale: 1.05, ang: 0.5, flow: [0.1, -0.28], fold: 120, light: [-0.8, -0.42], reveal: lit >= 1 ? 1 : Math.max(glow, 0), revX: f >= CUE.reveal - 2 ? rx : -9000, glint: t * 2 + lit * 2, soft: 9, dome: 60, off: [540, 1150], zoom: 1 + grow * 0.2, bright: 1.1};
  const c = goo(mk, o); pour(g, c);
  // paper wreckage carried in the face of it
  const J: [Parameters<typeof junk>[0], number, number, number, number][] = [['roof', 250, 700, 0.8, -0.5], ['barrel', 470, 520, 0.62, 0.7], ['plank', 120, 980, 1, 1.0], ['wheel', 610, 420, 0.62, 0.2], ['crate', 330, 1010, 0.62, 0.3], ['plank', 800, 430, 0.75, -0.35], ['beam', 160, 430, 0.8, -0.3], ['barrel', 40, 640, 0.6, 1.9]];
  if (open > 0.3) J.forEach(([k, x, y, sc, r], i) => { const z = 1 + grow * 0.2, X = 540 + (x + noise(T / 26, i) * 14 - 540) * z, Y = 1150 + (y - 1150) * z + Math.sin(T / 17 + i) * 10; g.save(); g.globalAlpha = clamp(open * 2 - 0.8); g.filter = lit > 0.5 ? 'brightness(.8)' : `brightness(${0.3 + lit})`; put(g, junk(k), X, Y, {sx: sc * z, sy: sc * z, r: r + noise(T / 22, i + 9) * 0.12, d: 12}); g.restore();
    submerge(g, c, Array.from({length: 14}, (_, j) => { const a = (j / 14) * Math.PI * 2; return [X + 40 * sc + Math.cos(a) * 120 * sc, Y + 62 * sc + Math.sin(a) * (52 + 9 * Math.sin(j * 2.3 + i)) * sc] as Pt; })); });
  // rooftops, far to near, with dark air between the rows
  const sink = open < 1 ? (1 - ease.out(clamp(open * 1.9))) * 1000 : 0; // during the loop the city folds up from below
  for (let r = 12; r >= 0; r--) {
    const z = 0.5 + r * 0.44, near = z - s.cam.z; if (near < 0.14) continue;
    const sc = 0.46 / z, y0 = 1125 + 330 / z, gap = 205 * sc, n = Math.ceil((1500 * Math.max(1, near / z)) / gap / 2) + 1;
    s.layer(z, {blur: near < 0.3 ? 8 : 0, a: clamp((near - 0.14) / 0.08)}, (q) => {
      q.translate(0, sink * (0.7 + 0.5 / z));
      if (r < 12) { q.fillStyle = 'rgba(9,11,10,.07)'; q.fillRect(-3000, y0 + 20 * sc, 7000, 4000); } // a little more dark air per row
      q.fillStyle = '#0B0D0D'; q.fillRect(-3000, y0 + 60 * sc + 26 / z, 7000, 4000); // streets are pitch dark
      for (let i = -n; i <= n; i++) { const id = Math.floor(hash(r * 31 + i * 7) * 8), [sp, , h] = tenement(id, 0.72, r > 3 ? 0.5 : 1, true), k = sc * (0.85 + hash(r + i * 3) * 0.35), x = 540 + (i + 0.5 + (hash(i + r * 13) - 0.5) * 0.35) * gap + (r % 2 ? 0.4 : 0) * gap;
        if (r > 0 && r < 12 && hash(r * 17 + i) < 0.1) continue; // alleys
        put(q, sp, x, y0 + h * k + (hash(r * 3 + i * 5) - 0.5) * 70 * sc, {sx: k, sy: k, r: (hash(r * 5 + i) - 0.5) * 0.05, d: Math.max(3, 9 * sc), f: T, sa: 0.75}); }
    });
  }
  s.glow(500, 1330 + sink, 620, '#C98A3A', 0.16);
  // one hard light from the left
  const hl = g.createLinearGradient(0, 700, 1080, 1100); hl.addColorStop(0, 'rgba(255,226,170,.34)'); hl.addColorStop(0.35, 'rgba(255,220,160,.05)'); hl.addColorStop(1, 'rgba(0,0,0,0)'); s.fill(hl, 'overlay');
  if (open >= 1 || open > 0.6) { // flying shingles, frozen on the pause
    s.layer(0.75, {blur: 3, a: clamp(open * 3 - 2)}, (q) => { for (let i = 0; i < 9; i++) { const u = ((T / 70 + hash(i)) % 1 + 1) % 1; put(q, junk(i % 3 ? 'plank' : 'shutter'), lerp(1150, -150, u), 500 + hash(i * 3) * 900 - Math.sin(u * 3) * 260, {r: T / 13 + i, sx: 0.28, sy: 0.28, d: 0}); } });
  }
  // the only warm-blooded thing in frame: she is high up, safe, and sees all of it
  s.layer(99, {fixed: true}, (q) => { const z = 1 + 0.05 * dz + K * 0.012; q.translate(200 + s.cam.x * 0.5, 1660 + sink * 1.1 + s.cam.y * 0.3); q.scale(z, z); balcony(q, T, f); });
  s.vignette(0.6);
};
/** fire-escape landing with the girl on it. Origin = the deck under her feet */
const balcony = (q: G, T: number, f: number) => {
  put(q, cut('hk.side', () => ({p: rect(-420, -900, 260, 1500), color: '#4A3228', pattern: 'ledger', pa: 0.4, torn: 6, detail: (k) => { for (let i = 0; i < 900; i++) { k.fillStyle = hash(i) < 0.5 ? 'rgba(12,8,5,.3)' : 'rgba(255,225,180,.09)'; k.fillRect(-420 + Math.floor(hash(i * 3) * 13) * 20, -900 + Math.floor(hash(i * 7) * 125) * 12, 18, 10); } }})), 0, 0, {d: 20});
  line(q, [[-170, -112], [262, -112]], 6, '#191715'); for (let i = 0; i <= 12; i++) line(q, [[-170 + i * 36, -112], [-170 + i * 36, 0]], 4, '#191715'); // back rail
  const look = clamp((f + 6) / 14);
  Girl(q, 46, 4, {t: T, s: 1.5, turn: 0.95, look: [0.75, lerp(-0.5, -1, look)], wide: 0.9, brow: 0.9, browTilt: -0.7, mouth: f > CUE.hit2 ? 'round' : 'small', head: -0.16 * look, lean: -0.05, wind: 2.4, armF: [-0.5, -1.1], armB: [-0.35, -0.8]});
  put(q, cut('hk.deck', () => ({p: rect(-190, 0, 470, 26), color: '#2A2724', torn: 3, edge: '#9C927A', detail: (k) => { for (let i = 0; i < 24; i++) line(k, [[-186 + i * 20, 4], [-186 + i * 20, 22]], 5, 'rgba(0,0,0,.55)'); }})), 0, 0, {d: 14});
  line(q, [[-170, -74], [262, -74]], 7, '#24211E'); line(q, [[-170, -77], [262, -77]], 1.6, 'rgba(242,230,207,.4)'); for (const x of [-170, 46, 262]) line(q, [[x, -78], [x, 4]], 8, '#24211E'); // front rail, waist high
  for (const x of [-150, 240]) line(q, [[x, 26], [x - 40, 420]], 9, '#1B1917'); for (let i = 0; i < 9; i++) line(q, [[196 - i * 4, 60 + i * 42], [236 - i * 4, 60 + i * 42]], 5, '#1B1917'); line(q, [[200, 26], [160, 440]], 6, '#1B1917');
};
/** the warnings: seams weeping syrup. Then somebody paints over them. */
const LEAK: [number, number, number, number][] = [[250, 420, 1.0, 20], [540, 420, 1.5, 27], [835, 420, 0.8, 18], [395, 1130, 0.9, 20], [700, 1130, 1.2, 24], [120, 1130, 0.7, 16], [960, 1130, 0.9, 18]];
const leakWall = (s: Stage) => {
  const {g, t, f} = s, n = f - CUE.leaks, e = ease.out(clamp(n / 34)), jolt = Math.exp(-n / 5);
  s.cam = {x: 18 - n * 0.5 + (hash(f) - 0.5) * 20 * jolt, y: -30 + n * 0.8 + (hash(f + 3) - 0.5) * 20 * jolt, z: 0.02 + 0.2 * ease.sine(clamp(n / 50)), r: -0.03 + n * 0.0005};
  s.layer(1, {}, (q) => { put(q, wall(false), 540, 960); for (const y of [420, 1130, 1840, -290]) put(q, plateEdge(false), 540, y, {d: 12}); for (const x of [30, 1050]) put(q, plateEdge(false), x, 780, {r: Math.PI / 2, sx: 0.55, sy: 0.7, d: 8});
    for (const y of [420, 1130, 1840]) for (let i = 0; i < 12; i++) { const sh = hash(i * 3 + y) > 0.6 ? 1 : 0.15; rivet(q, -100 + i * 116 + (hash(t * 3 + i) - 0.5) * 5 * sh, y + (hash(t * 5 + i) - 0.5) * 5 * sh, 27, '#8B918D', i); }
    for (const [x, y, L, w] of LEAK) { const k = q.createLinearGradient(0, y, 0, y + 520 * L); k.addColorStop(0, 'rgba(58,26,8,.5)'); k.addColorStop(1, 'rgba(58,26,8,0)'); q.fillStyle = k; q.fillRect(x - w * 1.8, y, w * 3.6, 520 * L); } });
  const mk = (m: G) => { s.view(m, 1); LEAK.forEach(([x, y, L, w], i) => { blob(m, x, y + 30, w * 1.7 * e, w * 1.1 * e); drip(m, x, y + 34, (150 + 270 * e + n * 4.2) * L, w * 1.25, w * 1.2, 0.72); blob(m, x + w * 1.8, y + 34, w * 0.8 * e, w * 0.6 * e); void i; }); };
  gooShadow(g, mk, 14, 18, 14, 0.6); pour(g, goo(mk, {t: f / 24, scale: 1.1, fold: 30, ang: 1.4, flow: [0, 0.6], amber: 1, light: [-0.65, -0.55], glint: f / 5, soft: 7, dome: 24, bright: 1.5}));
  s.lamp(420, 620, 1450, '#FFF3DC', '#6B5038', 0.16); s.vignette(0.5);
  const u = seg(f, CUE.paint, SCENES.hook[1] + 3); if (u > 0) { const x = lerp(-300, 1560, u * (0.75 + 0.25 * u)); paintSwath(g, x - 60); put(g, brush(), x, 960 + Math.sin(u * 9) * 120, {r: Math.PI / 2 + 0.2 - u * 0.4, sx: 4.6, sy: 2.4, d: 40, sa: 0.6}); }
};
const draw = (s: Stage) => (s.f < CUE.leaks ? drawHook(s, s.f) : leakWall(s));
export const S01Hook: React.FC = () => <Canvas draw={draw} grain={0.35} />;
void H; void W; void blob;
