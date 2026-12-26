/** Cut-paper sprites. Each one is baked once (grain, torn cream edge, pattern) and then moved around. */
import {C} from './palette';
import {Pt, TAU, clamp, lerp, noise, nudge, rng, strSeed, hash} from './math';

export type G = CanvasRenderingContext2D;
export type Poly = Pt[];
export interface Sprite {c: HTMLCanvasElement; ox: number; oy: number; w: number; h: number; res: number; id: number; sh: Map<number, HTMLCanvasElement>}

export const canvas = (w: number, h: number): [HTMLCanvasElement, G] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext('2d')!];
};
const memo = new Map<string, any>();
export const once = <T,>(key: string, make: () => T): T => {
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key);
};

// ---------- shapes ----------
export const rect = (x: number, y: number, w: number, h: number): Poly => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const ell = (cx: number, cy: number, rx: number, ry: number, n = 28, a0 = 0, a1 = TAU): Poly =>
  Array.from({length: n}, (_, i) => { const a = lerp(a0, a1, i / (a1 - a0 >= TAU - 0.01 ? n : n - 1)); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; });
/** closed Catmull-Rom through points */
export const smooth = (p: Poly, k = 6): Poly => {
  const out: Poly = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  return out;
};
export const rrect = (x: number, y: number, w: number, h: number, r: number): Poly => [
  ...ell(x + w - r, y + r, r, r, 6, -Math.PI / 2, 0), ...ell(x + w - r, y + h - r, r, r, 6, 0, Math.PI / 2),
  ...ell(x + r, y + h - r, r, r, 6, Math.PI / 2, Math.PI), ...ell(x + r, y + r, r, r, 6, Math.PI, Math.PI * 1.5)];

const roughen = (p: Poly, amp: number, step: number, seed: number): Poly => {
  const out: Poly = []; let d = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const n = Math.max(1, Math.round(L / step)), nx = -dy / L, ny = dx / L;
    for (let j = 0; j < n; j++) {
      const u = d + (j / n) * L;
      const o = (noise(u / (step * 3.1), seed) * 0.65 + noise(u / (step * 0.9), seed + 5) * 0.45) * amp;
      out.push([a[0] + dx * (j / n) + nx * o, a[1] + dy * (j / n) + ny * o]);
    }
    d += L;
  }
  return out;
};
export const trace = (g: G, p: Poly, close = true) => {
  g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath();
};
export const fillPoly = (g: G, p: Poly, col: string | CanvasGradient) => { trace(g, p); g.fillStyle = col; g.fill(); };
export const line = (g: G, p: Poly, w: number, col: string) => { trace(g, p, false); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };

// ---------- textures ----------
export const grainTile = () => once('grain', () => {
  const n = 512, [c, g] = canvas(n, n), r = rng(41), img = g.createImageData(n, n);
  const coarse = (s: number, seed: number) => { // tileable value noise
    const m = n / s, v = Array.from({length: m * m}, (_, i) => hash(i * 7 + seed));
    return (x: number, y: number) => {
      const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, w = fy - iy;
      const q = (a: number, b: number) => v[((b + m) % m) * m + ((a + m) % m)];
      return lerp(lerp(q(ix, iy), q(ix + 1, iy), u), lerp(q(ix, iy + 1), q(ix + 1, iy + 1), u), w);
    };
  };
  const a = coarse(4, 1), b = coarse(16, 2), d = coarse(64, 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 0.80 + (r() - 0.5) * 0.17 + (a(x, y) - 0.5) * 0.13 + (b(x, y) - 0.5) * 0.10 + (d(x, y) - 0.5) * 0.15;
    const i = (y * n + x) * 4, k = clamp(v + 0.12) * 255;
    img.data[i] = k; img.data[i + 1] = k * 0.995; img.data[i + 2] = k * 0.975; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 420; i++) { // fibres
    const x = r() * n, y = r() * n, an = r() * TAU, L = 5 + r() * 16;
    g.strokeStyle = r() < 0.5 ? `rgba(255,250,235,${0.15 + r() * 0.3})` : `rgba(60,45,30,${0.08 + r() * 0.2})`;
    g.lineWidth = 0.5 + r() * 0.8; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(an) * L, y + Math.sin(an) * L, x + Math.cos(an + 0.6) * L * 1.7, y + Math.sin(an + 0.6) * L * 1.7); g.stroke();
  }
  return c;
});
/** ledger rulings with illegible pen squiggles */
export const ledgerTile = () => once('ledger', () => {
  const n = 480, [c, g] = canvas(n, n), r = rng(77);
  for (let y = 12; y < n; y += 20) line(g, [[0, y], [n, y + (r() - 0.5) * 1.5]], 1, 'rgba(45,60,70,.42)');
  for (const x of [58, 62, 250, 340, 344, 430]) line(g, [[x, 0], [x, n]], 1.1, 'rgba(90,60,40,.42)');
  for (let y = 24; y < n; y += 20) for (const x0 of [74, 262, 354]) if (r() < 0.62) {
    let x = x0 + r() * 12; const e = x + 24 + r() * (x0 === 74 ? 130 : 46), p: Poly = [];
    while (x < e) { p.push([x, y + (r() - 0.5) * 8]); x += 2.5 + r() * 3.5; }
    line(g, p, 1, 'rgba(35,28,24,.42)');
  }
  return c;
});
/** faded street-map lines */
export const mapTile = () => once('map', () => {
  const n = 640, [c, g] = canvas(n, n), r = rng(19);
  for (let i = 0; i < 9; i++) { // contour rings
    line(g, ell(430, 180, 40 + i * 24, 30 + i * 19, 40).map(([x, y], j) => [x + noise(j / 4, i) * 9, y + noise(j / 3, i + 4) * 9] as Pt), 0.8, 'rgba(50,60,50,.28)');
  }
  for (let i = 0; i < 15; i++) {
    const v = i % 2 === 0, o = (i / 15) * n + r() * 20, tilt = (r() - 0.5) * 120, wide = r() < 0.35;
    const p: Poly = Array.from({length: 9}, (_, j) => { const u = (j / 8) * n, q = o + tilt * (j / 8) + noise(j * 0.7, i) * 13; return (v ? [q, u] : [u, q]) as Pt; });
    line(g, p, wide ? 8 : 4.5, 'rgba(40,30,22,.42)'); line(g, p, wide ? 6 : 3, 'rgba(242,230,207,.5)');
  }
  for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(40,30,22,.26)'; g.lineWidth = 0.8; g.strokeRect(r() * n, r() * n, 9 + r() * 26, 7 + r() * 20); }
  return c;
});
export const pat = (g: G, t: HTMLCanvasElement, s = 1, dx = 0, dy = 0) => {
  const p = g.createPattern(t, 'repeat')!; p.setTransform(new DOMMatrix([s, 0, 0, s, dx, dy])); return p;
};

// ---------- cutting ----------
export interface CutOpts {
  p: Poly; color: string; holes?: Poly[]; res?: number; torn?: number; rough?: number; grain?: number;
  pattern?: 'map' | 'ledger' | 'none'; pa?: number; ps?: number; detail?: (g: G) => void; edge?: string; shade?: number;
}
export const cut = (key: string, mk: () => CutOpts): Sprite => once('cut:' + key, () => {
  const o = mk(), res = o.res ?? 1, seed = strSeed(key) % 9973;
  const torn = o.torn ?? 4, rough = o.rough ?? 1.3, step = 7 / Math.min(res, 1.5);
  const xs = o.p.map((q) => q[0]), ys = o.p.map((q) => q[1]), pad = 8 / res + 2;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad;
  const mkc = () => { const [c, g] = canvas(w * res, h * res); g.scale(res, res); g.translate(-x0, -y0); return [c, g] as const; };
  const outer = roughen(o.p, rough / res, step, seed), holes = (o.holes ?? []).map((q, i) => roughen(q, (rough * 0.8) / res, step, seed + i + 1));
  const path = (g: G) => { g.beginPath(); for (const q of [outer, ...holes]) { q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } };
  const [c, g] = mkc(), [ic, ig] = mkc();
  // coloured face
  path(ig); ig.fillStyle = o.color; ig.fill('evenodd');
  ig.globalCompositeOperation = 'source-atop';
  if (o.pattern && o.pattern !== 'none') {
    ig.globalAlpha = o.pa ?? 0.55; ig.fillStyle = pat(ig, o.pattern === 'map' ? mapTile() : ledgerTile(), o.ps ?? 0.8, hash(seed) * 400, hash(seed + 1) * 400);
    ig.fillRect(x0, y0, w, h); ig.globalAlpha = 1;
  }
  o.detail?.(ig);
  const sh = o.shade ?? 0.2, gr = ig.createLinearGradient(x0, y0, x0 + w * 0.6, y0 + h);
  gr.addColorStop(0, `rgba(255,240,210,${sh * 0.7})`); gr.addColorStop(0.5, 'rgba(128,110,90,0)'); gr.addColorStop(1, `rgba(20,12,8,${sh})`);
  ig.fillStyle = gr; ig.fillRect(x0, y0, w, h);
  // torn edge: bite an uneven ribbon out of the coloured face
  if (torn > 0) {
    ig.globalCompositeOperation = 'destination-out'; path(ig); ig.lineWidth = (torn * 1.35) / res; ig.lineJoin = 'round'; ig.stroke();
    for (const q of [outer, ...holes]) for (let i = 0; i < q.length - 1; i++) {
      const t = noise(i / 4, seed + 9); if (t < 0) continue;
      ig.lineWidth = (torn * (1.35 + t * 1.15)) / res; ig.beginPath(); ig.moveTo(q[i][0], q[i][1]); ig.lineTo(q[i + 1][0], q[i + 1][1]); ig.stroke();
    }
  }
  // cream core, then face
  path(g); g.fillStyle = o.edge ?? C.paper; g.fill('evenodd');
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ic, 0, 0);
  // grain, stronger on large shapes
  const big = clamp(Math.sqrt(w * h * res * res) / 700, 0.55, 1) * (o.grain ?? 1);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = clamp(big);
  const [gc, gg] = canvas(c.width, c.height); // keep alpha intact
  gg.fillStyle = pat(gg, grainTile(), 1, hash(seed) * 512, hash(seed + 2) * 512); gg.fillRect(0, 0, gc.width, gc.height);
  gg.globalCompositeOperation = 'destination-in'; gg.drawImage(c, 0, 0); g.drawImage(gc, 0, 0);
  return {c, ox: -x0, oy: -y0, w, h, res, id: seed, sh: new Map()};
});

/** bake an arbitrary drawing into a sprite */
export const compose = (key: string, b: {x: number; y: number; w: number; h: number; res?: number}, draw: (g: G) => void): Sprite => once('cmp:' + key, () => {
  const res = b.res ?? 1, [c, g] = canvas(b.w * res, b.h * res); g.scale(res, res); g.translate(-b.x, -b.y); draw(g);
  return {c, ox: -b.x, oy: -b.y, w: b.w, h: b.h, res, id: strSeed(key) % 9973, sh: new Map()};
});

/** blurred silhouette, 1/4 scale */
export const shadowOf = (s: Sprite, blur: number) => {
  const b = blur <= 4 ? 4 : blur <= 9 ? 9 : blur <= 18 ? 18 : blur <= 34 ? 34 : 60;
  if (!s.sh.has(b)) {
    const q = 0.25, pad = b * 2.5, [c, g] = canvas((s.w + pad * 2) * q, (s.h + pad * 2) * q);
    g.filter = `blur(${b * q}px)`; g.drawImage(s.c, pad * q, pad * q, s.w * q, s.h * q);
    g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#120b06'; g.fillRect(0, 0, c.width, c.height);
    (c as any).pad = pad; s.sh.set(b, c);
  }
  return s.sh.get(b)!;
};
export interface PutOpts {r?: number; sx?: number; sy?: number; d?: number; a?: number; f?: number; sa?: number; amp?: number}
/** draw a sprite. d = height above what's behind it (bigger = softer, farther shadow, always down-right) */
export const put = (g: G, s: Sprite, x = 0, y = 0, o: PutOpts = {}) => {
  const [nx, ny, nr] = o.f === undefined ? [0, 0, 0] : nudge(o.f, s.id, o.amp ?? 1.2);
  const d = o.d ?? 0;
  const tf = () => { g.translate(x + nx, y + ny); g.rotate((o.r ?? 0) + nr); g.scale(o.sx ?? 1, o.sy ?? 1); };
  if (d > 0) {
    const sc = shadowOf(s, d * 1.1) as any, m = g.getTransform(), ang = Math.atan2(m.b, m.a), flip = m.a * m.d - m.b * m.c < 0 ? -1 : 1;
    g.save(); g.rotate(-ang * flip); g.translate(d * 0.75 * flip, d); g.rotate(ang * flip); tf(); g.globalAlpha *= (o.sa ?? 0.5);
    g.drawImage(sc, -s.ox - sc.pad, -s.oy - sc.pad, s.w + sc.pad * 2, s.h + sc.pad * 2); g.restore();
  }
  g.save(); tf(); if (o.a !== undefined) g.globalAlpha *= o.a;
  g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
};

// ---------- handmade details ----------
export const pin = (g: G, x: number, y: number, r = 5) => {
  g.save(); g.translate(x, y); g.fillStyle = 'rgba(20,10,5,.45)'; g.beginPath(); g.arc(r * 0.3, r * 0.4, r * 1.1, 0, TAU); g.fill();
  const k = g.createRadialGradient(-r * 0.35, -r * 0.4, 0, 0, 0, r); k.addColorStop(0, '#FBE6A8'); k.addColorStop(0.4, '#C79A3B'); k.addColorStop(1, '#6B4A17');
  g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(50,30,8,.7)'; g.lineWidth = r * 0.22; g.beginPath(); g.moveTo(-r * 0.5, r * 0.15); g.lineTo(r * 0.5, -r * 0.15); g.stroke(); g.restore();
};
export const tape = (g: G, x: number, y: number, a: number, w = 74, h = 26) => {
  const s = cut(`tape${Math.round(w)}x${Math.round(h)}`, () => ({p: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - 4, 0], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2 + 4, 0]], color: '#D9C691', torn: 0, rough: 1}));
  put(g, s, x, y, {r: a, a: 0.72, d: 2, sa: 0.25});
};
/** hand-drawn pencil line: two slightly different passes */
export const pencil = (g: G, p: Poly, seed = 1, a = 0.35, w = 1.4) => {
  for (let k = 0; k < 2; k++) line(g, p.map(([x, y], i) => [x + noise(i * 1.7 + k * 9, seed) * 1.4, y + noise(i * 1.3 + k * 5, seed + 3) * 1.4] as Pt), w * (k ? 0.6 : 1), `rgba(38,30,26,${a})`);
};
export const fold = (g: G, x0: number, y0: number, x1: number, y1: number, a = 0.22) => {
  line(g, [[x0, y0], [x1, y1]], 1.6, `rgba(20,12,6,${a})`); line(g, [[x0 + 1.5, y0 + 1.7], [x1 + 1.5, y1 + 1.7]], 1.2, `rgba(255,245,222,${a * 1.2})`);
};
