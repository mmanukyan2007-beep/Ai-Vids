/** The cast. Every scene calls these same functions, so a character can't drift off-model. Origin = between the feet. */
import {C} from '../lib/palette';
import {Pt, TAU, clamp, hash, lerp, noise} from '../lib/math';
import {CutOpts, G, Poly, Sprite, cut, ell, fold, line, pencil, pin, put, rect, rrect, smooth, trace} from '../lib/paper';
import type {Mouth} from '../lib/mouth';

export interface Pose {
  t: number; /** object clock, frames */ s?: number; dir?: 1 | -1; turn?: number; look?: Pt; brow?: number; browTilt?: number; lid?: number; mouth?: Mouth; smile?: number;
  lean?: number; head?: number; headY?: number; armB?: Pt; armF?: Pt; legB?: number; legF?: number; bob?: number; d?: number; wind?: number; id?: number; wide?: number;
}
const resFor = (g: G) => { const m = g.getTransform(), k = Math.hypot(m.a, m.b) / (g.canvas.width / 1080); return k < 0.45 ? 0.7 : k < 0.95 ? 1.3 : k < 1.9 ? 2 : 3.2; };
const blink = (t: number, id: number) => { const p = 74 + Math.floor(hash(id + 3) * 40), u = (t + hash(id) * 90) % p; return u < 2 ? 0.6 : u < 5 ? 1 : u < 7 ? 0.5 : 0; };
const INK = C.ink;

interface FaceCfg {ex: number; ey: number; rx: number; ry: number; iris: string; ir: number; skin: string; lid: number; bw: number; by: number; bl: number; bc: string; mx: number; my: number; mw: number; bag?: boolean}
const eye = (g: G, x: number, y: number, c: FaceCfg, p: Pose, sgn: number, shut: number) => {
  const [lx, ly] = p.look ?? [0, 0], w = 1 + (p.wide ?? 0) * 0.16, rx = c.rx * w, ry = c.ry * w;
  g.save(); g.translate(x, y); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fillStyle = '#F7EFDD'; g.fill(); g.save(); g.clip();
  g.fillStyle = 'rgba(60,40,25,.22)'; g.fillRect(-rx, -ry, rx * 2, ry * 0.42);
  const ix = lx * (rx - c.ir * 0.72), iy = ly * (ry - c.ir * 0.72);
  g.fillStyle = c.iris; g.beginPath(); g.arc(ix, iy, c.ir, 0, TAU); g.fill(); g.fillStyle = '#120D0A'; g.beginPath(); g.arc(ix, iy, c.ir * 0.62, 0, TAU); g.fill();
  g.fillStyle = '#FFF8E6'; g.beginPath(); g.arc(ix - c.ir * 0.34, iy - c.ir * 0.38, c.ir * 0.28, 0, TAU); g.fill(); g.beginPath(); g.arc(ix + c.ir * 0.34, iy + c.ir * 0.32, c.ir * 0.12, 0, TAU); g.fill();
  const lid = clamp(Math.max(shut, (p.lid ?? 0) + c.lid - (p.wide ?? 0) * 0.3));
  if (lid > 0) { const ly2 = -ry + lid * ry * 1.86; g.fillStyle = c.skin; g.beginPath(); g.moveTo(-rx - 2, -ry - 2); g.lineTo(rx + 2, -ry - 2); g.lineTo(rx + 2, ly2 + 1); g.quadraticCurveTo(0, ly2 + ry * 0.24, -rx - 2, ly2 + 1); g.fill(); g.fillStyle = 'rgba(80,45,25,.16)'; g.fill(); g.lineWidth = rx * 0.17; g.strokeStyle = INK; g.beginPath(); g.moveTo(-rx - 2, ly2 + 1); g.quadraticCurveTo(0, ly2 + ry * 0.24, rx + 2, ly2 + 1); g.stroke(); }
  g.restore(); g.strokeStyle = INK; g.lineWidth = rx * 0.11; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); g.lineWidth = rx * 0.22; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  if (c.bag) { g.lineWidth = rx * 0.1; g.strokeStyle = 'rgba(60,35,20,.55)'; for (const k of [1.32, 1.62]) { g.beginPath(); g.ellipse(0, 0, rx * 0.95, ry * k, 0, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); } }
  // brow: a separate sliver of paper that rides up and down
  const up = (p.brow ?? 0) * c.ry * 0.55, tl = -(p.browTilt ?? 0) * 0.42 * sgn;
  g.translate(sgn * c.rx * 0.05, -c.by - up); g.rotate(tl); g.fillStyle = 'rgba(20,10,5,.25)'; g.beginPath(); g.ellipse(1.2, 1.6, c.bl, c.bw, 0, 0, TAU); g.fill();
  g.fillStyle = c.bc; g.beginPath(); g.moveTo(-c.bl, c.bw * 0.5); g.quadraticCurveTo(0, -c.bw * 1.7, c.bl, c.bw * 0.2); g.quadraticCurveTo(0, c.bw * 0.9, -c.bl, c.bw * 0.5); g.fill(); g.restore();
};
const mouth = (g: G, x: number, y: number, w: number, m: Mouth, smile: number) => {
  g.save(); g.translate(x, y); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = w * 0.09;
  const hole = (rx: number, ry: number, teeth: boolean, tongue: boolean) => {
    const q = new Path2D(); q.moveTo(-rx, -ry * 0.3 - smile * rx * 0.2); q.bezierCurveTo(-rx * 0.6, -ry * 1.1 + smile * ry * 0.7, rx * 0.6, -ry * 1.1 + smile * ry * 0.7, rx, -ry * 0.3 - smile * rx * 0.2); q.bezierCurveTo(rx * 0.95, ry * 1.25, -rx * 0.95, ry * 1.25, -rx, -ry * 0.3 - smile * rx * 0.2); q.closePath();
    g.fillStyle = '#2A1712'; g.fill(q); g.save(); g.clip(q); if (teeth) { g.fillStyle = '#F4EAD3'; g.fillRect(-rx, -ry * 1.4, rx * 2, ry * (0.95 + smile * 0.5)); } if (tongue) { g.fillStyle = '#9C6A55'; g.beginPath(); g.ellipse(0, ry * 0.95, rx * 0.62, ry * 0.5, 0, 0, TAU); g.fill(); } g.restore(); g.stroke(q);
  };
  switch (m) {
    case 'closed': g.beginPath(); g.moveTo(-w * 0.5, -smile * w * 0.17); g.quadraticCurveTo(0, smile * w * 0.32, w * 0.5, -smile * w * 0.17); g.stroke(); if (smile > 0.5) { g.lineWidth = w * 0.05; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * w * 0.52, -smile * w * 0.27); g.quadraticCurveTo(k * w * 0.62, -smile * w * 0.15, k * w * 0.55, -smile * w * 0.03); g.stroke(); } } break;
    case 'small': hole(w * 0.27, w * 0.13, false, false); break;
    case 'open': hole(w * 0.42, w * 0.38, true, true); break;
    case 'wide': hole(w * 0.6, w * 0.27, true, true); break;
    case 'round': g.beginPath(); g.ellipse(0, 0, w * 0.21, w * 0.27, 0, 0, TAU); g.fillStyle = '#2A1712'; g.fill(); g.stroke(); break;
    case 'teeth': { const a = w * 0.44, b = w * 0.13; g.beginPath(); g.moveTo(-a, -smile * w * 0.1); g.quadraticCurveTo(0, -b * 1.5, a, -smile * w * 0.1); g.quadraticCurveTo(a * 0.8, b * 1.5, 0, b * 1.4); g.quadraticCurveTo(-a * 0.8, b * 1.5, -a, -smile * w * 0.1); g.fillStyle = '#F4EAD3'; g.fill(); g.stroke(); g.lineWidth = w * 0.035; g.beginPath(); g.moveTo(-a * 0.9, 0); g.lineTo(a * 0.9, 0); for (const k of [-0.45, 0, 0.45]) { g.moveTo(a * k, -b); g.lineTo(a * k, b); } g.stroke(); }
  }
  g.restore();
};
const face = (g: G, c: FaceCfg, p: Pose, id: number) => {
  const tn = (p.turn ?? 0.35) * c.ex * 0.55, b = (p.wide ?? 0) > 0.5 ? 0 : blink(p.t, id);
  eye(g, -c.ex + tn * 0.8, c.ey, c, p, -1, b); eye(g, c.ex + tn, c.ey, c, p, 1, b); mouth(g, c.mx + tn * 1.1, c.my, c.mw, p.mouth ?? 'closed', p.smile ?? 0);
};
/** two pinned segments and a hand. Returns the hand position so it can hold things. */
const arm = (g: G, up: Sprite, lo: Sprite, hand: Sprite, x: number, y: number, a: Pt, L1: number, L2: number, r: number, d: number, held?: (g: G) => void): Pt => {
  const hx = x - Math.sin(a[0]) * L1, hy = y + Math.cos(a[0]) * L1, b = a[0] + a[1], wx = hx - Math.sin(b) * L2, wy = hy + Math.cos(b) * L2;
  if (held) { g.save(); g.translate(wx, wy); held(g); g.restore(); }
  put(g, hand, hx, hy, {r: b, d: d * 0.6, sa: 0.35}); put(g, lo, hx, hy, {r: b, d, sa: 0.4}); put(g, up, x, y, {r: a[0], d, sa: 0.4});
  pin(g, hx, hy, r); pin(g, x, y, r); return [wx, wy];
};
const seg = (key: string, w0: number, w1: number, L: number, color: string, res: number, detail?: (g: G) => void, extra: Partial<CutOpts> = {}) => cut(`${key}@${res}`, () => ({p: smooth([[-w0, -w0 * 0.7], [0, -w0 * 1.1], [w0, -w0 * 0.7], [w0 * 0.95, L * 0.5], [w1, L], [0, L + w1 * 0.4], [-w1, L], [-w0 * 0.95, L * 0.5]], 4), color, res, torn: 2.6, rough: 0.9, detail, ...extra}));

// ===================== THE GIRL =====================
const GF: FaceCfg = {ex: 22, ey: 4, rx: 15.5, ry: 18.5, iris: '#5B3D26', ir: 10.5, skin: C.skin, lid: 0, bw: 2.8, by: 27, bl: 11, bc: C.hair, mx: 0, my: 34, mw: 27};
const HEADP: Poly = smooth([[0, -50], [36, -40], [52, -8], [46, 26], [22, 48], [0, 52], [-22, 48], [-46, 26], [-52, -8], [-36, -40]], 6);
const bobBack: Poly = smooth([[0, -66], [40, -58], [65, -26], [69, 12], [74, 40], [57, 46], [46, 38], [30, 47], [0, 40], [-30, 48], [-48, 38], [-62, 50], [-75, 38], [-69, 8], [-65, -26], [-42, -58]], 5);
const fringe: Poly = smooth([[0, -63], [40, -55], [62, -24], [61, 14], [53, 22], [49, -6], [40, -21], [28, -14], [18, -25], [6, -15], [-8, -26], [-22, -14], [-34, -23], [-47, -4], [-53, 24], [-62, 12], [-62, -26], [-40, -56]], 5);
const hairLines = (g: G) => { for (let i = 0; i < 15; i++) { const x = -60 + i * 8.6; pencil(g, [[x * 0.3, -64], [x * 0.85, -36], [x * 1.03, 6], [x * 1.05, 44]], i, 0.4, 1.1); } for (let i = 0; i < 6; i++) line(g, [[-30 + i * 12, -52], [-40 + i * 15, -30]], 1, 'rgba(230,200,160,.16)'); };
const headOf = (g: G, res: number, p: Pose, adult: boolean) => {
  const lag = noise(p.t / 11, 4) * 0.015;
  put(g, cut(`g.back@${res}`, () => ({p: bobBack, color: '#292019', res, torn: 2.6, detail: hairLines})), 0, 0, {d: 6, r: lag * 1.5});
  put(g, cut(`g.head@${res}`, () => ({p: HEADP, color: C.skin, res, torn: 2.4, rough: 0.7, pattern: 'map', pa: 0.09, detail: (k) => {
    for (const x of [-34, 36]) { const q = k.createRadialGradient(x, 24, 0, x, 24, 15); q.addColorStop(0, 'rgba(184,116,70,.45)'); q.addColorStop(1, 'rgba(184,116,70,0)'); k.fillStyle = q; k.fillRect(x - 16, 8, 32, 32); }
  }})), 0, 0, {d: 3});
  face(g, adult ? {...GF, rx: 13.5, ry: 16, ir: 9.4, my: 33, mw: 25} : GF, p, adult ? 12 : 11);
  const tn = (p.turn ?? 0.35) * 12; g.strokeStyle = 'rgba(90,50,28,.8)'; g.lineWidth = 2.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(tn - 3, 18); g.quadraticCurveTo(tn + 7, 21, tn + 1, 25); g.stroke();
  if (!adult) { g.fillStyle = 'rgba(130,78,44,.5)'; for (const [x, y] of [[-26, 25], [-31, 29], [-22, 30], [28, 25], [33, 29], [24, 30]]) { g.beginPath(); g.arc(x + tn * 0.5, y, 1.3, 0, TAU); g.fill(); } }
  put(g, cut(`g.fringe@${res}`, () => ({p: fringe, color: C.hair, res, torn: 2.4, detail: hairLines})), tn * 0.18, 0, {d: 4, r: lag});
};
/** the scarf trails everything else by a beat */
const scarf = (g: G, res: number, p: Pose, x: number, y: number, k: number) => {
  const T = p.t - 5, sw = 0.32 * (p.wind ?? 0.35) + noise(T / 9, 8) * 0.16 * (1 + (p.wind ?? 0)) - (p.lean ?? 0) * 1.4;
  const tail = (n: number, L: number) => cut(`sc.tail${n}@${res}`, () => ({p: smooth([[-9, -4], [9, -4], [11, L * 0.5], [14, L], [-10, L + 3], [-11, L * 0.5]], 5), color: C.red, res, torn: 2.2, rough: 0.9, detail: (q) => { for (let i = 0; i < 5; i++) line(q, [[-14, L * 0.6 + i * 6], [16, L * 0.6 + i * 6 + 1]], 0.9, 'rgba(70,10,4,.28)'); for (let i = -9; i < 14; i += 4) line(q, [[i, L - 5], [i + 0.5, L + 4]], 1, 'rgba(70,10,4,.5)'); }}));
  g.save(); g.translate(x, y); g.scale(k, k);
  g.save(); g.translate(-18, 4); g.rotate(sw + 0.12); put(g, tail(0, 36), 0, 0, {d: 5}); g.translate(0, 36); g.rotate(sw * 0.9 + noise(T / 6, 9) * 0.14); put(g, tail(1, 40), 0, 0, {d: 5}); g.restore();
  put(g, cut(`sc.wrap@${res}`, () => ({p: smooth([[-42, -12], [0, -5], [42, -12], [47, 4], [34, 17], [0, 22], [-34, 17], [-47, 4]], 6), color: C.red, res, torn: 2.4, detail: (q) => { for (let i = 0; i < 4; i++) line(q, ell(0, -20 + i * 6, 50, 22, 14, 0.2, Math.PI - 0.2), 1.1, 'rgba(70,10,4,.3)'); }})), 0, 0, {d: 5});
  put(g, cut(`sc.knot@${res}`, () => ({p: ell(0, 0, 11, 12, 14), color: C.red, res, torn: 2, detail: (q) => line(q, [[-6, -5], [5, 6]], 1.1, 'rgba(70,10,4,.4)')})), -20, 9, {d: 3}); g.restore();
};
export const pail = (g: G, p: Pose, full = 0) => {
  const res = resFor(g), sw = noise((p.t - 3) / 8, 21) * 0.09; g.save(); g.rotate(sw);
  g.strokeStyle = '#3B3D3C'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 24, 23, 25, 0, Math.PI, TAU); g.stroke();
  put(g, cut(`pail@${res}`, () => ({p: [[-25, 22], [25, 22], [19, 68], [-19, 68]], color: '#8E9493', res, torn: 2.2, pattern: 'ledger', pa: 0.3, detail: (k) => { const q = k.createLinearGradient(-25, 0, 25, 0); q.addColorStop(0, 'rgba(20,15,10,.35)'); q.addColorStop(0.3, 'rgba(255,250,235,.4)'); q.addColorStop(0.55, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(20,15,10,.45)'); k.fillStyle = q; k.fillRect(-26, 20, 52, 50); line(k, [[-23, 34], [23, 34]], 1.6, 'rgba(30,25,20,.5)'); line(k, [[-20, 58], [20, 58]], 1.6, 'rgba(30,25,20,.5)'); }})), 0, 0, {d: 4});
  g.fillStyle = '#3A3E3D'; g.beginPath(); g.ellipse(0, 22, 24, 6, 0, 0, TAU); g.fill(); if (full > 0) { g.fillStyle = C.gooMid; g.beginPath(); g.ellipse(0, 24, 21 * full, 4 * full, 0, 0, TAU); g.fill(); g.fillStyle = C.gooShine; g.beginPath(); g.ellipse(-5, 23, 8 * full, 1.3, 0, 0, TAU); g.fill(); }
  g.strokeStyle = '#C9CCC6'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 22, 24, 6, 0, 0, TAU); g.stroke(); g.restore();
};
export const Girl = (g: G, x: number, y: number, p: Pose & {pail?: number | null; pailF?: number | null; finger?: boolean; armBFront?: boolean}) => {
  g.save(); g.translate(x, y); g.scale((p.s ?? 1) * (p.dir ?? 1), p.s ?? 1); const res = resFor(g), t = p.t, br = Math.sin(t / 13) * 1.3, lean = (p.lean ?? 0) + noise(t / 26, 31) * 0.012;
  const leg = (n: number, patch: boolean) => cut(`g.leg${n}@${res}`, () => ({p: [[-11, -6], [11, -6], [9, 48], [-9, 48]], color: '#5A5148', res, torn: 2.2, detail: (k) => { for (let i = 0; i < 9; i++) line(k, [[-11, i * 6], [11, i * 6 + 1]], 1, 'rgba(240,225,195,.13)'); if (patch) { k.fillStyle = '#A48E62'; k.save(); k.rotate(0.13); k.fillRect(-6, 10, 14, 15); k.setLineDash([3, 2.4]); k.strokeStyle = C.ink; k.lineWidth = 1; k.strokeRect(-4.5, 11.5, 11, 12); k.restore(); } }}));
  const boot = cut(`g.boot@${res}`, () => ({p: smooth([[-11, -14], [10, -14], [12, -4], [26, 2], [27, 10], [-12, 10]], 4), color: '#40332A', res, torn: 2.2, detail: (k) => { for (let i = 0; i < 3; i++) line(k, [[-2, -10 + i * 5], [9, -8 + i * 5]], 1.1, '#C2AE86'); }}));
  for (const [i, lx, a] of [[0, -16, p.legB ?? 0], [1, 17, p.legF ?? 0]] as const) { g.save(); g.translate(lx, -58); g.rotate(a); put(g, leg(i, i === 1), 0, 0, {d: 4}); put(g, boot, 0, 48, {r: -a * 0.6, d: 3}); g.restore(); }
  g.translate(0, (p.bob ?? 0)); g.rotate(lean); g.save(); g.translate(0, -60); g.scale(1, 1 + br * 0.006); g.translate(0, 60);
  const sl = (k: string) => seg(`g.${k}`, 15, 14, 40, '#7C8081', res, (q) => pencil(q, [[-11, 12], [10, 15]], 2, 0.3)), lo = seg('g.lo', 14, 18, 36, '#7C8081', res, (q) => { line(q, [[-19, 26], [19, 26]], 1.5, 'rgba(30,27,24,.45)'); });
  const hand = cut(`g.hand@${res}`, () => ({p: smooth([[-8, 28], [8, 28], [10, 40], [5, 50], [-5, 50], [-10, 40]], 5), color: C.skin, res, torn: 1.8}));
  const point = cut(`g.point@${res}`, () => ({p: smooth([[-8, 28], [8, 28], [9, 42], [4, 47], [3.5, 60], [-3, 60], [-3.5, 47], [-9, 43]], 5), color: C.skin, res, torn: 1.6}));
  const back = (h: Sprite) => arm(g, sl('ub'), lo, h, -30, -166, p.armB ?? [0.22, 0.12], 40, 38, 3.6, 4, p.pail === null || p.pail === undefined ? undefined : (q) => pail(q, p, p.pail as number)); if (!p.armBFront) back(hand);
  put(g, cut(`g.coat@${res}`, () => ({p: smooth([[-30, -186], [30, -186], [43, -168], [52, -110], [69, -46], [36, -40], [0, -37], [-36, -40], [-69, -46], [-52, -110], [-43, -168]], 4), color: C.coat, res, torn: 3, pattern: 'map', pa: 0.32, ps: 0.45, detail: (k) => {
    line(k, [[3, -186], [6, -38]], 2.2, 'rgba(30,27,24,.6)'); pencil(k, [[-38, -170], [-32, -110], [-46, -46]], 3, 0.3); pencil(k, [[40, -160], [38, -108], [52, -48]], 5, 0.3);
    for (const y of [-150, -118, -86]) { k.fillStyle = 'rgba(20,12,8,.35)'; k.beginPath(); k.arc(17, y + 2, 6.4, 0, TAU); k.fill(); k.fillStyle = '#4A3A2A'; k.beginPath(); k.arc(16, y, 6, 0, TAU); k.fill(); k.fillStyle = '#C9B78F'; for (const q of [-2, 2]) { k.beginPath(); k.arc(16 + q, y, 1.1, 0, TAU); k.fill(); } }
    k.save(); k.translate(-32, -98); k.rotate(-0.08); k.fillStyle = '#9B8F70'; k.fillRect(0, 0, 25, 27); k.strokeStyle = C.ink; k.setLineDash([4, 3]); k.lineWidth = 1.2; k.strokeRect(2, 2, 21, 23); k.restore(); fold(k, -56, -72, 58, -66, 0.15);
  }})), 0, 0, {d: 6});
  scarf(g, res, p, 0, -178, 1);
  g.save(); g.translate(2, -184 + (p.headY ?? 0) + br * 0.7); g.rotate((p.head ?? 0) + noise(t / 19, 33) * 0.02); g.translate(0, -48); headOf(g, res, p, false); g.restore();
  arm(g, sl('uf'), lo, hand, 32, -166, p.armF ?? [-0.2, -0.15], 40, 38, 3.6, 5, p.pailF === null || p.pailF === undefined ? undefined : (q) => pail(q, p, p.pailF as number)); if (p.armBFront) back(p.finger ? point : hand);
  g.restore(); g.restore();
};
/** the same girl, grown: same head, same bob, same scarf */
export const Woman = (g: G, x: number, y: number, p: Pose) => {
  g.save(); g.translate(x, y); g.scale((p.s ?? 1) * (p.dir ?? 1), p.s ?? 1); const res = resFor(g), t = p.t, br = Math.sin(t / 15) * 1.2;
  const leg = cut(`w.leg@${res}`, () => ({p: smooth([[-9, -6], [9, -6], [9, 40], [6, 96], [-6, 96], [-9, 40]], 4), color: C.skin, res, torn: 2})), shoe = cut(`w.shoe@${res}`, () => ({p: smooth([[-9, -8], [8, -8], [11, 0], [27, 6], [28, 11], [-3, 10], [-5, 14], [-10, 14]], 4), color: '#4A3728', res, torn: 2, detail: (k) => line(k, [[-8, -3], [11, 0]], 2, '#C2AE86')}));
  for (const [lx, a] of [[-14, p.legB ?? 0], [15, p.legF ?? 0]] as const) { g.save(); g.translate(lx, -108); g.rotate(a); put(g, leg, 0, 0, {d: 4}); put(g, shoe, 0, 96, {r: -a * 0.5, d: 3}); g.restore(); }
  g.translate(0, p.bob ?? 0); g.rotate((p.lean ?? 0) + noise(t / 28, 41) * 0.008);
  const up = seg('w.up', 13, 11, 58, '#D9C48F', res), lo = seg('w.lo', 9.5, 7.5, 52, C.skin, res), hand = cut(`w.hand@${res}`, () => ({p: smooth([[-6, 46], [6, 46], [8, 58], [4, 72], [-4, 72], [-8, 58]], 5), color: C.skin, res, torn: 1.7}));
  arm(g, up, lo, hand, -33, -286, p.armB ?? [0.12, 0.1], 58, 54, 3.8, 4);
  put(g, cut(`w.dress@${res}`, () => ({p: smooth([[-28, -304], [28, -304], [40, -286], [33, -228], [34, -186], [58, -84], [28, -76], [0, -80], [-28, -76], [-58, -84], [-34, -186], [-33, -228], [-40, -286]], 4), color: '#DCC892', res, torn: 3, pattern: 'map', pa: 0.35, ps: 0.4, detail: (k) => { k.fillStyle = 'rgba(94,78,48,.75)'; for (let i = 0; i < 90; i++) { const px = -60 + hash(i * 3) * 120, py = -300 + hash(i * 5) * 224; k.beginPath(); k.arc(px, py, 2.1, 0, TAU); k.fill(); } k.fillStyle = '#6A5A3C'; k.fillRect(-40, -196, 80, 11); for (const q of [-22, 0, 22]) pencil(k, [[q * 0.6, -184], [q * 1.5, -82]], q + 30, 0.3); }})), 0, 0, {d: 6});
  scarf(g, res, p, 0, -300, 0.82);
  g.save(); g.translate(1, -308 + (p.headY ?? 0) + br * 0.6); g.rotate((p.head ?? 0) + noise(t / 21, 43) * 0.015); g.scale(0.94, 0.98); g.translate(0, -47); headOf(g, res, p, true); g.restore();
  arm(g, up, lo, hand, 34, -286, p.armF ?? [-0.12, -0.12], 58, 54, 3.8, 5); g.restore();
};

// ===================== THE WORKER =====================
const WF: FaceCfg = {ex: 19, ey: -6, rx: 13, ry: 14, iris: '#4A5A55', ir: 8, skin: C.skinPale, lid: 0.36, bw: 4, by: 20, bl: 14, bc: '#5A4634', mx: 2, my: 38, mw: 32, bag: true};
export const cup = (g: G, p: Pose, tremble = 0) => {
  const res = resFor(g), j = tremble ? (hash(p.t * 3) - 0.5) * 4 * tremble : 0; g.save(); g.translate(j, 0);
  g.strokeStyle = '#4C5254'; g.lineWidth = 4; g.beginPath(); g.ellipse(21, 4, 10, 12, 0, -Math.PI / 2, Math.PI / 2); g.stroke();
  put(g, cut(`cup@${res}`, () => ({p: [[-20, -16], [20, -16], [18, 22], [-18, 22]], color: '#A9B0AC', res, torn: 2, detail: (k) => { const q = k.createLinearGradient(-20, 0, 20, 0); q.addColorStop(0, 'rgba(20,15,10,.3)'); q.addColorStop(0.35, 'rgba(255,250,235,.45)'); q.addColorStop(1, 'rgba(20,15,10,.4)'); k.fillStyle = q; k.fillRect(-22, -20, 44, 44); }})), 0, 0, {d: 4});
  g.fillStyle = '#E9E2CF'; g.beginPath(); g.ellipse(0, -16, 20, 6.5, 0, 0, TAU); g.fill(); g.fillStyle = '#3A2718'; g.beginPath(); g.ellipse(0, -15, 17, 4.8, 0, 0, TAU); g.fill();
  if (tremble) for (let i = 0; i < 3; i++) { const u = ((p.t / 14 + i / 3) % 1); g.strokeStyle = `rgba(214,170,110,${(1 - u) * 0.9 * tremble})`; g.lineWidth = 1.1; g.beginPath(); g.ellipse(0, -15, 16 * u, 4.4 * u, 0, 0, TAU); g.stroke(); }
  g.restore();
};
export const kBoot = (res: number) => cut(`k.boot@${res}`, () => ({p: smooth([[-16, -10], [15, -10], [17, 4], [37, 10], [38, 20], [-17, 20]], 4), color: '#3A2D22', res, torn: 2.4, detail: (k) => { for (let i = 0; i < 3; i++) line(k, [[2, -5 + i * 6], [16, -3 + i * 6]], 1.4, '#A8936C'); }}));
export const kGlove = (res: number) => cut(`k.glove@${res}`, () => ({p: smooth([[-16, 52], [16, 52], [18, 66], [21, 80], [14, 98], [-10, 99], [-17, 86], [-24, 80], [-22, 70], [-17, 68]], 5), color: '#A68452', res, torn: 2.4, detail: (k) => { line(k, [[-16, 63], [17, 63]], 2, 'rgba(40,25,12,.55)'); for (const q of [-5, 3, 10]) line(k, [[q, 82], [q + 1, 97]], 1.5, 'rgba(40,25,12,.5)'); }}));
export const kCap = (res: number) => cut(`k.cap@${res}`, () => ({p: smooth([[-46, -30], [-54, -46], [-38, -72], [2, -80], [44, -70], [56, -48], [48, -32], [0, -40]], 5), color: '#4C4A42', res, torn: 2.6, pattern: 'map', pa: 0.3, ps: 0.4, detail: (k) => { pencil(k, [[0, -80], [-8, -58], [-30, -34]], 1, 0.5); pencil(k, [[0, -80], [18, -58], [40, -36]], 2, 0.5); k.fillStyle = '#2E2C27'; k.beginPath(); k.arc(1, -76, 4, 0, TAU); k.fill(); }}));
export const kBrim = (res: number) => cut(`k.brim@${res}`, () => ({p: smooth([[-32, -36], [4, -42], [44, -36], [62, -23], [30, -24], [0, -26], [-26, -24]], 5), color: '#33312B', res, torn: 2.2}));
export const Worker = (g: G, x: number, y: number, p: Pose & {sit?: boolean; hold?: (g: G) => void; holdB?: (g: G) => void; chew?: number}) => {
  g.save(); g.translate(x, y); g.scale((p.s ?? 1) * (p.dir ?? 1), p.s ?? 1); const res = resFor(g), t = p.t, br = Math.sin(t / 17) * 1.4;
  const th = seg('k.th', 17, 15, 82, C.denim, res, (k) => { pencil(k, [[-9, 4], [-6, 78]], 2, 0.4); }), sh = seg('k.sh', 15, 14, 76, C.denim, res, (k) => { k.fillStyle = '#7D8478'; k.fillRect(-9, 6, 18, 20); k.setLineDash([3, 3]); k.strokeStyle = C.ink; k.strokeRect(-7, 8, 14, 16); }), boot = kBoot(res);
  const hipY = p.sit ? -98 : -176;
  for (const [lx, a, kn] of p.sit ? ([[-12, -1.42, 1.42], [16, -1.25, 1.3]] as const) : ([[-16, p.legB ?? 0.02, 0.02], [17, p.legF ?? -0.03, 0.03]] as const)) {
    g.save(); g.translate(lx, hipY); g.rotate(a); put(g, th, 0, 0, {d: 5}); g.translate(0, 80); g.rotate(kn); put(g, sh, 0, 0, {d: 5}); pin(g, 0, 0, 4); put(g, boot, 0, 76, {d: 3, r: p.sit ? 0 : -a * 0.6}); g.restore();
  }
  g.translate(0, hipY + (p.bob ?? 0)); g.rotate((p.lean ?? 0) + 0.05 + noise(t / 30, 51) * 0.01);
  const up = seg('k.up', 19, 16, 74, '#5E4833', res), lo = seg('k.lo', 16, 15, 66, '#5E4833', res, (k) => pencil(k, [[-12, 10], [12, 14]], 4, 0.35)), glove = kGlove(res);
  arm(g, up, lo, glove, -40, -138, p.armB ?? [0.12, -0.06], 72, 66, 5, 5, p.holdB);
  put(g, cut(`k.body@${res}`, () => ({p: smooth([[-22, -168], [14, -174], [42, -156], [50, -120], [46, -40], [50, 22], [0, 28], [-48, 22], [-44, -40], [-52, -118], [-50, -150]], 4), color: C.jacket, res, torn: 3, pattern: 'ledger', pa: 0.32, ps: 0.6, detail: (k) => {
    k.fillStyle = C.shirt; k.beginPath(); k.moveTo(-14, -176); k.lineTo(28, -176); k.lineTo(12, -70); k.fill(); for (const q of [-150, -130, -110]) { k.fillStyle = '#4A3A2A'; k.beginPath(); k.arc(9, q, 2.6, 0, TAU); k.fill(); }
    k.fillStyle = '#5C4631'; k.beginPath(); k.moveTo(-18, -178); k.lineTo(-34, -132); k.lineTo(-15, -128); k.lineTo(11, -68); k.lineTo(-14, -176); k.fill(); k.beginPath(); k.moveTo(28, -178); k.lineTo(41, -132); k.lineTo(26, -126); k.lineTo(12, -68); k.lineTo(24, -176); k.fill();
    line(k, [[12, -70], [10, 28]], 2.2, 'rgba(25,16,10,.65)'); k.strokeStyle = 'rgba(25,16,10,.55)'; k.lineWidth = 1.8; k.strokeRect(-38, -26, 28, 26); k.strokeRect(20, -26, 22, 26); for (const q of [-50, -20, 8]) { k.fillStyle = '#2F2318'; k.beginPath(); k.arc(17, q, 4, 0, TAU); k.fill(); } fold(k, -50, -60, 50, -52, 0.18);
  }})), 0, 0, {d: 7});
  // stooped: the head hangs forward of the shoulders
  g.save(); g.translate(12, -156 + (p.headY ?? 0) + br); g.rotate((p.head ?? 0) + 0.05 + noise(t / 23, 53) * 0.015);
  put(g, cut(`k.neck@${res}`, () => ({p: [[-14, -24], [14, -24], [17, 14], [-16, 14]], color: '#C9A988', res, torn: 1.8})), 0, 0, {d: 2}); g.translate(8, -62);
  put(g, cut(`k.ear@${res}`, () => ({p: ell(0, 0, 9, 14, 14), color: C.skinPale, res, torn: 1.8, detail: (k) => line(k, ell(1, 0, 4, 8, 8, 1, 5), 1.4, 'rgba(90,50,30,.6)')})), -40, -2, {d: 2});
  const chew = p.chew ? Math.sin(t * 0.75) * 2.4 * p.chew : 0;
  put(g, cut(`k.head@${res}`, () => ({p: smooth([[-34, -46], [0, -54], [34, -46], [38, -8], [36, 26], [25, 52], [2, 62], [-20, 54], [-34, 28], [-39, -8]], 5), color: C.skinPale, res, torn: 2.4, rough: 0.8, pattern: 'ledger', pa: 0.08, detail: (k) => {
    k.fillStyle = 'rgba(60,45,35,.5)'; for (let i = 0; i < 190; i++) { const a = hash(i * 3) * Math.PI, r = 0.66 + hash(i * 5) * 0.34; k.fillRect(Math.cos(a) * 37 * r + 1, 22 + Math.sin(a) * 38 * r, 1.4, 2.4); } pencil(k, [[-22, 18], [-25, 32], [-18, 42]], 3, 0.42); pencil(k, [[28, 18], [31, 32], [24, 42]], 4, 0.42); for (const q of [-30, -24]) pencil(k, [[-16, q], [20, q + 1]], q + 60, 0.28);
  }})), 0, chew * 0.4, {d: 3});
  face(g, {...WF, my: 38 + chew}, {...p, mouth: p.chew ? 'closed' : p.mouth, smile: (p.smile ?? -0.25) + chew * 0.05}, 13);
  const tn = (p.turn ?? 0.35) * 14; put(g, cut(`k.nose@${res}`, () => ({p: smooth([[-5, -12], [4, -12], [10, 10], [9, 19], [-7, 19], [-9, 11]], 5), color: '#D3AD8C', res, torn: 1.6})), tn + 1, 6, {d: 3});
  put(g, kCap(res), 0, 0, {d: 5});
  put(g, kBrim(res), tn * 0.3, 0, {d: 5}); g.restore();
  arm(g, up, lo, glove, 42, -134, p.armF ?? [-0.1, -0.08], 72, 66, 5, 6, p.hold); g.restore();
};

// ===================== THE BOSS =====================
const BF: FaceCfg = {ex: 15, ey: -6, rx: 11, ry: 11.5, iris: '#3C4348', ir: 6.6, skin: '#E0B896', lid: 0.42, bw: 3.2, by: 17, bl: 12, bc: '#2E2825', mx: 1, my: 30, mw: 25};
export const watch = (g: G, t: number, open = 1) => {
  const res = resFor(g); put(g, cut(`watch@${res}`, () => ({p: [...ell(0, 0, 25, 25, 34)], color: C.gold, res, torn: 0, rough: 0.4, detail: (k) => { const q = k.createLinearGradient(-20, -24, 20, 24); q.addColorStop(0, '#F5DC91'); q.addColorStop(0.45, '#C08F31'); q.addColorStop(1, '#6F4C16'); k.fillStyle = q; k.fillRect(-26, -26, 52, 52); k.fillStyle = '#F4EAD2'; k.beginPath(); k.arc(0, 0, 19, 0, TAU); k.fill(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; line(k, [[Math.cos(a) * 14.5, Math.sin(a) * 14.5], [Math.cos(a) * 17, Math.sin(a) * 17]], i % 3 ? 1 : 2, C.ink); } }})), 0, 0, {d: 5});
  g.fillStyle = C.gold; g.fillRect(-4, -32, 8, 8); const a = t * 0.11; line(g, [[0, 0], [Math.cos(-0.9) * 9, Math.sin(-0.9) * 9]], 2.4, INK); line(g, [[0, 0], [Math.cos(-1.9) * 14, Math.sin(-1.9) * 14]], 1.6, INK); line(g, [[0, 0], [Math.cos(a) * 13, Math.sin(a) * 13]], 0.8, '#6F4C16');
};
export const Boss = (g: G, x: number, y: number, p: Pose & {watch?: boolean; paint?: number; droop?: number; sweat?: number}) => {
  g.save(); g.translate(x, y); g.scale((p.s ?? 1) * (p.dir ?? 1), p.s ?? 1); const res = resFor(g), t = p.t, br = Math.sin(t / 15) * 1.6, droop = p.droop ?? 0;
  const leg = seg('b.leg', 15, 11, 62, '#211F20', res), shoe = cut(`b.shoe@${res}`, () => ({p: smooth([[-11, -6], [10, -6], [28, 3], [30, 11], [-12, 11]], 4), color: '#17130F', res, torn: 2, detail: (k) => line(k, [[4, -2], [20, 3]], 2, 'rgba(255,245,220,.35)')}));
  for (const [lx, a] of [[-19, p.legB ?? 0.03], [20, p.legF ?? -0.05]] as const) { g.save(); g.translate(lx, -66); g.rotate(a); put(g, leg, 0, 0, {d: 4}); put(g, shoe, 0, 58, {r: -a, d: 3}); g.restore(); }
  g.translate(0, (p.bob ?? 0) - 60); g.rotate((p.lean ?? 0) + noise(t / 40, 61) * 0.006);
  const up = seg('b.up', 26, 20, 84, '#232122', res, (k) => pencil(k, [[-14, 6], [-9, 78]], 3, 0.5)), lo = seg('b.lo', 20, 17, 70, '#232122', res, (k) => { k.fillStyle = '#EFE5CE'; k.fillRect(-20, 62, 40, 20); k.fillStyle = C.gold; k.beginPath(); k.arc(9, 68, 2.6, 0, TAU); k.fill(); });
  const hand = (pt: boolean) => cut(`b.hand${pt}@${res}`, () => ({p: smooth([[-13, 72], [13, 72], [16, 86], [14, 106], [6, 112], [-6, 112], [-13, 104], [-22, 94], [-17, 84]], 5), color: '#DDB28F', res, torn: 2, detail: (k) => { for (const q of [-4, 3, 9]) line(k, [[q, 94], [q + 1, 110]], 1.3, 'rgba(80,45,25,.6)'); if (pt) { k.fillStyle = C.paint; k.beginPath(); smooth([[-26, 88], [-6, 82], [4, 90], [20, 84], [22, 120], [-26, 120]], 5).forEach(([a, b], i) => (i ? k.lineTo(a, b) : k.moveTo(a, b))); k.fill(); k.fillStyle = 'rgba(30,16,8,.5)'; for (let i = 0; i < 9; i++) { k.beginPath(); k.arc(-16 + hash(i) * 34, 74 + hash(i + 9) * 14, 1 + hash(i + 4) * 2.4, 0, TAU); k.fill(); } }}}));
  arm(g, up, lo, hand(!!p.paint), -112, -262, p.armB ?? [-0.15, -0.2], 82, 74, 5.5, 6);
  put(g, cut(`b.body@${res}`, () => ({p: smooth([[-46, -300], [0, -306], [46, -300], [112, -288], [140, -262], [128, -214], [88, -110], [48, 6], [0, 14], [-48, 6], [-88, -110], [-128, -214], [-140, -262], [-112, -288]], 4), color: C.suit, res, torn: 3.4, pattern: 'ledger', pa: 0.5, ps: 0.7, detail: (k) => {
    for (let q = -140; q < 150; q += 17) line(k, [[q, -310], [q * 0.4, 14]], 0.9, 'rgba(230,215,185,.14)');
    k.fillStyle = '#EDE3CB'; k.beginPath(); k.moveTo(-30, -310); k.lineTo(30, -310); k.lineTo(6, -170); k.lineTo(-6, -170); k.fill(); k.fillStyle = '#5A4A38'; k.beginPath(); k.moveTo(-34, -214); k.lineTo(-10, -196); k.lineTo(0, -176); k.lineTo(12, -196); k.lineTo(34, -214); k.lineTo(26, -60); k.lineTo(0, -44); k.lineTo(-26, -60); k.fill(); for (const q of [-160, -132, -104, -76]) { k.fillStyle = C.gold; k.beginPath(); k.arc(0, q, 3, 0, TAU); k.fill(); }
    k.fillStyle = '#1C1A1B'; for (const q of [-1, 1]) { k.beginPath(); k.moveTo(q * 34, -312); k.lineTo(q * 76, -240); k.lineTo(q * 52, -232); k.lineTo(q * 62, -214); k.lineTo(q * 22, -60); k.lineTo(q * 14, -196); k.fill(); line(k, [[q * 34, -312], [q * 76, -240], [q * 52, -232], [q * 62, -214], [q * 22, -60]], 1.4, 'rgba(240,225,195,.28)'); }
    k.fillStyle = '#EDE3CB'; k.beginPath(); k.moveTo(72, -226); k.lineTo(100, -232); k.lineTo(92, -252); k.lineTo(84, -236); k.lineTo(76, -248); k.fill();
  }})), 0, 0, {d: 9});
  line(g, Array.from({length: 13}, (_, i) => { const u = i / 12; return [lerp(4, 62, u), -120 + Math.sin(u * Math.PI) * 26 - u * 10] as Pt; }), 3.6, '#7A571C'); line(g, Array.from({length: 13}, (_, i) => { const u = i / 12; return [lerp(4, 62, u), -121 + Math.sin(u * Math.PI) * 26 - u * 10] as Pt; }), 1.8, '#E6C063');
  g.save(); g.translate(0, -300 + (p.headY ?? 0) + br * 0.6); 
  // small head
  g.save(); put(g, cut(`b.neck@${res}`, () => ({p: rect(-19, -30, 38, 40), color: '#CFA582', res, torn: 1.4})), 0, 0); g.rotate((p.head ?? 0)); g.translate(0, -65);
  for (const q of [-1, 1]) put(g, cut(`b.ear${q}@${res}`, () => ({p: ell(0, 0, 7, 11, 12), color: '#D7AC88', res, torn: 1.6})), q * 36, -2, {d: 2});
  put(g, cut(`b.head@${res}`, () => ({p: smooth([[-26, -42], [0, -48], [26, -42], [35, -16], [36, 14], [28, 38], [10, 48], [-10, 48], [-28, 38], [-36, 14], [-35, -16]], 5), color: '#E0B896', res, torn: 2.2, rough: 0.7, detail: (k) => { pencil(k, [[-24, 16], [-26, 26], [-20, 34]], 2, 0.4); pencil(k, [[24, 16], [26, 26], [20, 34]], 3, 0.4); }})), 0, 0, {d: 3});
  face(g, BF, p, 14); const tn = (p.turn ?? 0.35) * 11;
  g.strokeStyle = 'rgba(90,50,28,.85)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tn, -4); g.lineTo(tn + 7, 9); g.lineTo(tn - 2, 11); g.stroke();
  put(g, cut(`b.tache@${res}`, () => ({p: smooth([[0, -4], [10, -5], [21, 2], [26, -3], [21, 8], [8, 6], [0, 3], [-8, 6], [-21, 8], [-26, -3], [-21, 2], [-10, -5]], 5), color: '#2E2825', res, torn: 1.4, rough: 0.5})), tn * 1.05, 19, {d: 2, r: p.mouth && p.mouth !== 'closed' ? noise(t, 5) * 0.06 : 0});
  put(g, cut(`b.hair@${res}`, () => ({p: smooth([[-37, -4], [-41, -28], [-27, -51], [4, -57], [31, -48], [41, -24], [37, -4], [33, -20], [18, -34], [-14, -30], [-31, -20]], 5), color: '#2A2523', res, torn: 2, detail: (k) => { for (let i = 0; i < 9; i++) line(k, [[-14, -54], [-34 + i * 9, -20 - (i % 2) * 3]], 1, 'rgba(235,220,190,.22)'); line(k, [[-14, -56], [-12, -30]], 2, 'rgba(224,184,150,.8)'); }})), 0, 0, {d: 3});
  if (p.sweat) for (let i = 0; i < 4; i++) { const u = (t / 26 + i * 0.27) % 1, sx = [-30, 31, -22, 26][i]; g.fillStyle = `rgba(214,226,222,${0.9 * p.sweat * (1 - u * 0.5)})`; g.beginPath(); g.ellipse(sx, -26 + u * 44, 2.6, 4.4, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,40,40,.5)'; g.lineWidth = 0.7; g.stroke(); }
  g.restore();
  // tall paper collar: two wings that can wilt
  const wing = cut(`b.wing@${res}`, () => ({p: [[0, -30], [30, -24], [34, 12], [4, 16]], color: '#F4EBD6', res, torn: 1.6, detail: (k) => fold(k, 22, -26, 12, 14, 0.3)}));
  for (const q of [-1, 1]) { g.save(); g.scale(q, 1); g.translate(3, 12); g.rotate(droop * 1.15); g.scale(1, 1 - droop * 0.15); put(g, wing, 0, 0, {d: 3 + droop * 4}); g.restore(); }
  put(g, cut(`b.tie@${res}`, () => ({p: smooth([[-24, 4], [-5, 12], [5, 12], [24, 4], [24, 28], [5, 19], [-5, 19], [-24, 28]], 3), color: '#1D1B1C', res, torn: 1.6})), 0, 8 + droop * 5, {d: 3, r: droop * 0.35}); g.restore();
  arm(g, up, lo, hand(!!p.paint), 112, -262, p.armF ?? [0.15, 0.2], 82, 74, 5.5, 8, p.watch ? undefined : undefined);
  if (p.watch) { const a = p.armF ?? [0.15, 0.2], b = a[0] + a[1], wx = 112 - Math.sin(a[0]) * 82 - Math.sin(b) * 74, wy = -262 + Math.cos(a[0]) * 82 + Math.cos(b) * 74, hx = wx - Math.sin(b) * 34, hy = wy + Math.cos(b) * 34 - 14; line(g, [[62, -132], [(62 + hx) / 2, Math.max(hy, -132) + 26], [hx, hy - 10]], 2.6, '#C08F31'); g.save(); g.translate(hx, hy); watch(g, t); g.restore(); }
  g.restore();
};

// ===================== THE CROWD =====================
interface Extra {h: number; w: number; coat: string; hat: string; hatC: string; skirt: boolean; gait: number; skin: string}
export const EXTRAS: Extra[] = [
  {h: 1.08, w: 0.9, coat: '#5A5348', hat: 'bowler', hatC: '#2B2724', skirt: false, gait: 1, skin: C.skin}, {h: 0.94, w: 1.15, coat: '#7A6A4E', hat: 'wide', hatC: '#4A4032', skirt: true, gait: 0.8, skin: C.skinPale},
  {h: 1.0, w: 1.3, coat: '#4C5A5E', hat: 'cap', hatC: '#6A5C44', skirt: false, gait: 1.25, skin: '#B98A64'}, {h: 0.86, w: 1.1, coat: '#8A7F63', hat: 'shawl', hatC: '#5E6A60', skirt: true, gait: 0.65, skin: C.skin},
  {h: 1.2, w: 0.8, coat: '#3E3A36', hat: 'top', hatC: '#26221F', skirt: false, gait: 0.9, skin: C.skinPale}, {h: 0.66, w: 0.85, coat: '#9A8154', hat: 'cap', hatC: '#4B4A40', skirt: false, gait: 1.6, skin: C.skin},
  {h: 0.98, w: 0.95, coat: '#66705F', hat: 'cloche', hatC: '#8B7448', skirt: true, gait: 1.1, skin: '#8F6849'}, {h: 1.04, w: 1.05, coat: '#6E5540', hat: 'boater', hatC: '#CDB98C', skirt: false, gait: 1, skin: C.skin}];
export const Extra = (g: G, i: number, x: number, y: number, o: {t: number; s?: number; dir?: 1 | -1; walk?: number; run?: boolean; armUp?: number; hold?: (g: G) => void; d?: number; back?: boolean; wide?: boolean; bare?: boolean}) => {
  const e = EXTRAS[i % 8], run = o.run ? 1 : 0, w = o.walk ?? 0, ph = o.t * (run ? 0.52 : 0.21) * e.gait + i * 1.7, st = Math.sin(ph) * (run ? 0.95 : 0.42) * w, k = e.h;
  g.save(); g.translate(x, y); g.scale((o.s ?? 1) * (o.dir ?? 1), o.s ?? 1); const res = resFor(g);
  g.translate(0, -Math.abs(Math.cos(ph)) * (run ? 22 : 6) * w); const sway = Math.sin(o.t / 15 + i) * 0.02;
  const leg = seg(`x.leg${i % 8}`, 13, 9, 118 * k, '#332E2A', res), shoe = cut(`x.shoe@${res}`, () => ({p: smooth([[-9, -6], [8, -6], [24, 4], [25, 11], [-10, 11]], 4), color: '#231C16', res, torn: 1.8}));
  for (const q of [-1, 1]) { g.save(); g.translate(q * 11 * e.w, -124 * k); g.rotate(-st * q); put(g, leg, 0, 0, {d: 3}); put(g, shoe, 0, 116 * k, {d: 2}); g.restore(); }
  g.translate(0, -118 * k); g.rotate(run * 0.2 * w + sway); const aS = o.armUp ?? 0;
  const armS = cut(`x.arm${i % 8}@${res}`, () => ({p: smooth([[-12, -8], [12, -8], [11, 50], [8, 98 * k], [-8, 98 * k], [-11, 50]], 4), color: e.coat, res, torn: 2.2, detail: (q) => { q.fillStyle = 'rgba(15,8,4,.28)'; q.fillRect(-20, -20, 40, 130); }})), hnd = cut(`x.hand${i % 8}@${res}`, () => ({p: ell(0, 0, 9, 11, 12), color: e.skin, res, torn: 1.6}));
  const A = (sx: number, a: number, hold?: (g: G) => void) => { g.save(); g.translate(sx, -118 * k); g.rotate(a); put(g, hnd, 0, 102 * k, {d: 2}); put(g, armS, 0, 0, {d: 4}); pin(g, 0, 0, 3.4); if (hold) { g.translate(0, 108 * k); g.rotate(-a); hold(g); } g.restore(); };
  A(-30 * e.w, st * 1.1 - aS * 1.9);
  put(g, cut(`x.body${i % 8}@${res}`, () => ({p: smooth(e.skirt ? [[-24 * e.w, -134 * k], [24 * e.w, -134 * k], [36 * e.w, -110 * k], [27 * e.w, -60 * k], [50 * e.w, 84 * k], [0, 90 * k], [-50 * e.w, 84 * k], [-27 * e.w, -60 * k], [-36 * e.w, -110 * k]] : [[-26 * e.w, -134 * k], [26 * e.w, -134 * k], [40 * e.w, -114 * k], [36 * e.w, -40 * k], [42 * e.w, 34 * k], [0, 40 * k], [-42 * e.w, 34 * k], [-36 * e.w, -40 * k], [-40 * e.w, -114 * k]], 4), color: e.coat, res, torn: 2.8, pattern: i % 2 ? 'map' : 'ledger', pa: 0.35, ps: 0.5, detail: (q) => { if (!o.back) { line(q, [[4, -134 * k], [5, 90 * k]], 1.8, 'rgba(20,12,8,.5)'); for (let j = 0; j < 4; j++) { q.fillStyle = 'rgba(20,12,8,.7)'; q.beginPath(); q.arc(11, (-100 + j * 28) * k, 2.6, 0, TAU); q.fill(); } } fold(q, -40, -30 * k, 42, -26 * k, 0.2); }})), 0, 0, {d: 5});
  g.save(); g.translate(2, -134 * k); g.rotate(noise(o.t / 20, i + 70) * 0.05 + run * -0.1); put(g, cut(`x.head${i % 8}@${res}`, () => ({p: smooth([[-23, -44], [0, -56], [23, -44], [26, -20], [15, 4], [0, 9], [-15, 4], [-26, -20]], 5), color: e.skin, res, torn: 2})), 0, 0, {d: 3});
  if (!o.back) { const b = blink(o.t, i + 90) > 0.5; for (const q of [-3, 14]) { if (b) line(g, [[q - 4, -24], [q + 4, -24]], 2, INK); else { g.fillStyle = '#F7EFDD'; g.beginPath(); g.ellipse(q, -25, o.wide ? 7 : 5.4, o.wide ? 8.4 : 6, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(q + 1.4, -25, 2.9, 0, TAU); g.fill(); } } if (o.wide) { g.fillStyle = '#2A1712'; g.beginPath(); g.ellipse(7, -6, 4.5, 6, 0, 0, TAU); g.fill(); } else line(g, [[1, -8], [7, -7], [12, -9]], 1.8, INK); line(g, [[7, -20], [11, -15], [6, -14]], 1.5, 'rgba(80,45,25,.8)'); }
  const hats: Record<string, Poly> = {bowler: smooth([[-36, -36], [-26, -40], [-24, -62], [0, -74], [24, -62], [26, -40], [36, -36], [0, -32]], 5), wide: smooth([[-54, -40], [-24, -48], [-18, -70], [8, -76], [26, -62], [28, -48], [54, -36], [0, -32]], 5), cap: smooth([[-30, -36], [-34, -52], [-14, -68], [16, -66], [32, -50], [46, -34], [20, -36], [0, -38]], 5), shawl: smooth([[0, -66], [28, -54], [34, -22], [40, 12], [22, 16], [20, -20], [12, -42], [-12, -42], [-22, -20], [-22, 16], [-40, 12], [-34, -22], [-28, -54]], 5), top: [[-36, -40], [-23, -44], [-26, -98], [26, -98], [23, -44], [36, -40], [36, -34], [-36, -34]], cloche: smooth([[-32, -22], [-28, -54], [0, -70], [28, -54], [32, -22], [22, -34], [0, -38], [-22, -34]], 5), boater: [[-42, -42], [-23, -42], [-22, -64], [22, -64], [23, -42], [42, -42], [42, -36], [-42, -36]]};
  if (o.bare) void (put(g, cut(`x.wig@${res}`, () => ({p: smooth([[-28, -12], [-32, -34], [-24, -54], [-8, -58], [-17, -44], [-21, -26], [-21, -10]], 5), color: '#B9B2A1', res, torn: 1.6})), 0, 0, {d: 3}), put(g, cut(`x.tuft@${res}`, () => ({p: smooth([[25, -44], [31, -32], [28, -12], [22, -22]], 5), color: '#B9B2A1', res, torn: 1.2})), 0, 0, {d: 2})); else put(g, cut(`x.hat${i % 8}@${res}`, () => ({p: hats[e.hat], color: e.hatC, res, torn: 2.2, detail: (q) => { if (e.hat !== 'shawl' && e.hat !== 'cap') { q.fillStyle = 'rgba(240,225,195,.35)'; q.fillRect(-28, -52, 56, 6); } }})), 0, 0, {d: 4}); g.restore();
  A(30 * e.w, -st * 1.1 + aS * -2.3, o.hold); g.restore();
};

// ===================== HORSE AND CART =====================
export const Horse = (g: G, x: number, y: number, o: {t: number; s?: number; dir?: 1 | -1; walk?: number; alert?: number}) => {
  g.save(); g.translate(x, y); g.scale((o.s ?? 1) * (o.dir ?? 1), o.s ?? 1); const res = resFor(g), t = o.t, w = o.walk ?? 0, col = '#6B4C34', dk = '#4B3626';
  const leg = (c: string, k: string) => seg(`h.leg${k}`, 17, 9, 74, c, res), low = (c: string, k: string) => cut(`h.low${k}@${res}`, () => ({p: smooth([[-9, -4], [9, -4], [7, 40], [10, 58], [17, 72], [-10, 72], [-7, 40]], 4), color: c, res, torn: 2, detail: (q) => { q.fillStyle = '#1E1814'; q.fillRect(-20, 60, 50, 20); }}));
  const L = (lx: number, ph: number, c: string, k: string) => { const a = Math.sin(t * 0.18 + ph) * 0.35 * w; g.save(); g.translate(lx, -140); g.rotate(a); put(g, leg(c, k), 0, 0, {d: 4}); g.translate(0, 72); g.rotate(Math.max(0, -a) * 1.2); put(g, low(c, k), 0, 0, {d: 3}); pin(g, 0, 0, 3.4); g.restore(); };
  L(-92, 0, dk, 'd'); L(78, 2.4, dk, 'd');
  put(g, cut(`h.tail@${res}`, () => ({p: smooth([[0, -4], [12, 8], [8, 50], [-8, 96], [-22, 90], [-12, 40]], 5), color: '#2A201A', res, torn: 2.2})), -122, -214, {d: 4, r: 0.15 + noise(t / 9, 88) * 0.16});
  put(g, cut(`h.body@${res}`, () => ({p: smooth([[-126, -206], [-100, -232], [-40, -226], [40, -226], [92, -238], [122, -208], [112, -160], [70, -128], [0, -118], [-70, -126], [-118, -150]], 6), color: col, res, torn: 3, pattern: 'map', pa: 0.35, detail: (q) => { line(q, [[40, -232], [50, -122]], 9, '#2B211A'); line(q, [[-60, -230], [-54, -122]], 7, '#2B211A'); line(q, [[-120, -186], [120, -190]], 6, '#2B211A'); }})), 0, 0, {d: 6});
  L(-74, 3.1, col, 'l'); L(98, 5.4, col, 'l');
  g.save(); g.translate(98, -206); g.rotate(noise(t / 17, 89) * 0.06 - (o.alert ?? 0) * 0.22 + (1 - (o.alert ?? 0)) * 0.12);
  put(g, cut(`h.neck@${res}`, () => ({p: smooth([[-30, 20], [-14, -40], [20, -98], [52, -126], [70, -130], [96, -100], [120, -58], [118, -42], [98, -38], [70, -66], [56, -52], [34, 32]], 6), color: col, res, torn: 2.8, pattern: 'map', pa: 0.3, detail: (q) => { line(q, [[62, -124], [82, -70]], 4, '#2B211A'); line(q, [[92, -96], [80, -62]], 4, '#2B211A'); q.fillStyle = '#1A1310'; q.beginPath(); q.arc(110, -56, 3, 0, TAU); q.fill(); }})), 0, 0, {d: 5});
  put(g, cut(`h.mane@${res}`, () => ({p: smooth([[56, -136], [66, -122], [36, -92], [18, -50], [2, -4], [-20, -2], [-14, -48], [10, -96], [34, -126]], 5), color: '#2A201A', res, torn: 2.2})), 0, 0, {d: 3}); for (const q of [0, 10]) put(g, cut(`h.ear@${res}`, () => ({p: [[-6, 4], [2, -24], [8, 4]], color: col, res, torn: 1.6})), 58 + q, -128, {r: (o.alert ?? 0) * 0.2 - 0.1 + (hash(Math.floor(t / 23)) > 0.7 ? 0.25 : 0), d: 2});
  g.fillStyle = '#F7EFDD'; g.beginPath(); g.ellipse(80, -98, 6.5 + (o.alert ?? 0) * 1.5, 6 + (o.alert ?? 0) * 2, 0, 0, TAU); g.fill(); g.fillStyle = '#120D0A'; g.beginPath(); g.arc(82, -97, 4.3, 0, TAU); g.fill(); g.restore(); g.restore();
};
