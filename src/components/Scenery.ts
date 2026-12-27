/** Buildings, tank, street furniture, debris. All reusable, all cut from the same paper. */
import {C} from '../lib/palette';
import {Pt, TAU, clamp, ease, hash, lerp, noise, rng, strSeed} from '../lib/math';
import {G, Poly, Sprite, canvas, compose, cut, ell, fold, line, once, pencil, pin, put, rect, rrect, smooth, tape, trace} from '../lib/paper';

// ---------- buildings ----------
export interface BOpts {w: number; floors: number; color: string; pattern?: 'map' | 'ledger'; lit?: number; glow?: string; shop?: boolean; escape?: boolean; roof?: 'flat' | 'gable' | 'mansard'; fh?: number; res?: number; night?: boolean}
export const buildingH = (o: BOpts) => o.floors * (o.fh ?? 118) + (o.shop === false ? 0 : 26) + 34;
export const building = (key: string, o: BOpts): Sprite => {
  const fh = o.fh ?? 118, H = buildingH(o), w = o.w, top = o.roof === 'gable' ? w * 0.42 : o.roof === 'mansard' ? 74 : 62, res = o.res ?? 1;
  return compose(`bld:${key}`, {x: -w / 2 - 34, y: -H - top - 70, w: w + 68, h: H + top + 86, res}, (g) => {
    const r = rng(strSeed(key)), cols = Math.max(2, Math.round(w / 92)), cw = (w - 26) / cols, f = {res};
    // chimneys behind the roofline
    for (let i = 0; i < 2; i++) { const cx = -w / 2 + w * (0.2 + 0.58 * i) + r() * 14; put(g, cut(`${key}.ch${i}`, () => ({...f, p: [[-15, 0], [-15, -70], [-20, -70], [-20, -84], [20, -84], [20, -70], [15, -70], [15, 0]], color: '#7A5A47', pattern: 'ledger', torn: 3})), cx, -H + 8 - (o.roof === 'gable' ? w * 0.12 : 0), {d: 4}); g.fillStyle = '#4A3A30'; for (const q of [-9, 5]) g.fillRect(cx + q - 3, -H - (o.roof === 'gable' ? w * 0.12 : 0) - 90, 7, 14); }
    if (o.roof === 'gable') put(g, cut(`${key}.gab`, () => ({...f, p: [[-w / 2 - 14, 12], [0, -w * 0.42], [w / 2 + 14, 12]], color: '#5E5A52', pattern: 'ledger', pa: 0.6, detail: (q) => { for (let i = 1; i < 9; i++) pencil(q, [[-w / 2, -i * 16], [w / 2, -i * 16]], i, 0.3); }})), 0, -H, {d: 5});
    if (o.roof === 'mansard') put(g, cut(`${key}.man`, () => ({...f, p: [[-w / 2 - 6, 8], [-w / 2 + 22, -68], [w / 2 - 22, -68], [w / 2 + 6, 8]], color: '#565A58', detail: (q) => { for (let i = 0; i < 5; i++) for (let j = 0; j < w / 16; j++) { q.strokeStyle = 'rgba(20,16,12,.35)'; q.lineWidth = 1.2; q.beginPath(); q.arc(-w / 2 + j * 16 + (i % 2) * 8, -58 + i * 14, 8, 0, Math.PI); q.stroke(); } }})), 0, -H, {d: 5});
    // window openings punched through the front, rooms glued behind
    const wins: [number, number, number, number, boolean][] = [];
    for (let i = o.shop === false ? 0 : 1; i < o.floors; i++) for (let j = 0; j < cols; j++) wins.push([-w / 2 + 13 + cw * (j + 0.5), -(i * fh) - (o.shop === false ? 0 : 26) - fh * 0.5, cw * 0.52, fh * 0.6, r() < (o.lit ?? 0)]);
    for (const [x, y, ww, wh, lit] of wins) {
      if (lit) { const q = g.createLinearGradient(0, y - wh / 2, 0, y + wh / 2); q.addColorStop(0, '#E2A24A'); q.addColorStop(0.6, o.glow ?? '#F6D27F'); q.addColorStop(1, '#F9E3A6'); g.fillStyle = q; } else g.fillStyle = '#2C3130';
      g.fillRect(x - ww / 2 - 3, y - wh / 2 - 3, ww + 6, wh + 6);
      if (!lit) { g.fillStyle = 'rgba(200,214,210,.14)'; g.beginPath(); g.moveTo(x - ww / 2, y + wh * 0.2); g.lineTo(x + ww * 0.2, y - wh / 2); g.lineTo(x + ww / 2, y - wh / 2); g.lineTo(x - ww / 2, y + wh * 0.48); g.fill(); }
      const cu = r(); if (cu < 0.65) { g.fillStyle = lit ? 'rgba(120,70,20,.4)' : 'rgba(226,212,180,.5)'; const cwid = ww * 0.24; g.beginPath(); g.moveTo(x - ww / 2, y - wh / 2); g.lineTo(x - ww / 2 + cwid * 1.7, y - wh / 2); g.quadraticCurveTo(x - ww / 2 + cwid * 1.3, y, x - ww / 2 + cwid * 0.4, y + wh / 2); g.lineTo(x - ww / 2, y + wh / 2); g.moveTo(x + ww / 2, y - wh / 2); g.lineTo(x + ww / 2 - cwid * 1.7, y - wh / 2); g.quadraticCurveTo(x + ww / 2 - cwid * 1.3, y, x + ww / 2 - cwid * 0.4, y + wh / 2); g.lineTo(x + ww / 2, y + wh / 2); g.fill(); }
      const s = g.createLinearGradient(0, y - wh / 2, 0, y - wh / 2 + 18); s.addColorStop(0, 'rgba(10,6,3,.6)'); s.addColorStop(1, 'rgba(10,6,3,0)'); g.fillStyle = s; g.fillRect(x - ww / 2, y - wh / 2, ww, 18); g.fillStyle = 'rgba(10,6,3,.3)'; g.fillRect(x - ww / 2, y - wh / 2, 7, wh);
      line(g, [[x, y - wh / 2], [x, y + wh / 2]], 3, lit ? '#6A4A26' : '#D9CBA8'); line(g, [[x - ww / 2, y], [x + ww / 2, y]], 3.6, lit ? '#6A4A26' : '#D9CBA8');
    }
    put(g, cut(`${key}.wall`, () => ({...f, p: rect(-w / 2, -H, w, H), holes: wins.map(([x, y, ww, wh]) => rect(x - ww / 2, y - wh / 2, ww, wh)), color: o.color, pattern: o.pattern ?? 'map', pa: 0.62, detail: (q) => {
      for (let i = 0; i < (w * H) / 1500; i++) { const bx = -w / 2 + hash(i * 3 + 1) * w, by = -Math.floor(hash(i * 5 + 2) * (H / 9)) * 9; q.fillStyle = hash(i * 7) < 0.5 ? 'rgba(40,20,10,.16)' : 'rgba(255,235,200,.13)'; q.fillRect(bx, by, 15, 7); }
      const st = q.createLinearGradient(-w / 2, 0, w / 2, 0); st.addColorStop(0, 'rgba(255,238,200,.16)'); st.addColorStop(0.5, 'rgba(0,0,0,0)'); st.addColorStop(1, 'rgba(18,10,6,.38)'); q.fillStyle = st; q.fillRect(-w / 2, -H, w, H);
      for (const [x, y, ww, wh] of wins) { q.fillStyle = 'rgba(30,18,10,.2)'; q.fillRect(x - ww / 2 + 4, y + wh / 2 + 4, 5, 20 + hash(x + y) * 30); }
      if (w > 200) fold(q, -w / 2, -H * 0.52, w / 2, -H * 0.52 + 5, 0.16);
    }})), 0, 0, {d: 3});
    for (const [x, y, ww, wh] of wins) { put(g, cut(`${key}.sill${Math.round(ww)}`, () => ({...f, p: rect(-ww / 2 - 7, 0, ww + 14, 9), color: C.cream, torn: 2})), x, y + wh / 2, {d: 3}); put(g, cut(`${key}.lin${Math.round(ww)}`, () => ({...f, p: [[-ww / 2 - 8, 0], [-ww / 2 - 4, -13], [ww / 2 + 4, -13], [ww / 2 + 8, 0]], color: C.cream, torn: 2})), x, y - wh / 2, {d: 3}); }
    if (o.shop !== false) {
      const sh = fh * 0.92; g.fillStyle = '#26221E'; g.fillRect(-w / 2 + 14, -sh, w - 28, sh - 8); if (o.lit) { g.fillStyle = 'rgba(246,210,127,.85)'; g.fillRect(-w / 2 + 18, -sh + 6, w * 0.5, sh * 0.62); }
      put(g, cut(`${key}.door`, () => ({...f, p: rect(-22, -sh * 0.86, 44, sh * 0.86), color: '#5A5340', torn: 2.5, detail: (q) => { q.fillStyle = 'rgba(20,14,10,.55)'; q.fillRect(-13, -sh * 0.76, 26, sh * 0.34); q.strokeStyle = 'rgba(20,14,10,.6)'; q.lineWidth = 2; q.strokeRect(-13, -sh * 0.34, 26, sh * 0.26); q.fillStyle = C.gold; q.beginPath(); q.arc(15, -sh * 0.38, 3, 0, TAU); q.fill(); }})), w / 2 - 50, 0, {d: 3});
      const aw = w * 0.56, ac = ['#6E7A5E', '#8A7040', '#5F6F75'][Math.floor(r() * 3)];
      put(g, cut(`${key}.awn`, () => ({...f, p: [[-aw / 2, 0], [aw / 2, 0], [aw / 2 + 12, 40], ...Array.from({length: 13}, (_, i) => [aw / 2 + 12 - (i / 12) * (aw + 24), 40 + (i % 2 ? 11 : 0)] as Pt), [-aw / 2 - 12, 40]], color: C.cream, torn: 2.5, detail: (q) => { for (let i = 0; i < 9; i += 2) { q.fillStyle = ac; q.beginPath(); const a = -aw / 2 + (i / 9) * aw, b = a + aw / 9; q.moveTo(a, -2); q.lineTo(b, -2); q.lineTo(b * 1.09, 56); q.lineTo(a * 1.09, 56); q.fill(); } }})), -w / 2 + 22 + aw / 2, -sh - 2, {d: 8});
      put(g, cut(`${key}.band`, () => ({...f, p: rect(-w / 2 - 5, -11, w + 10, 22), color: C.cream, torn: 3})), 0, -sh - 18, {d: 4});
    }
    // cornice, brackets
    if (o.roof !== 'gable') { for (let i = 0; i < w / 26; i++) put(g, cut(`${key}.br`, () => ({...f, p: [[-6, 0], [6, 0], [4, 18], [-3, 13]], color: '#A99470', torn: 1.6})), -w / 2 + 12 + i * 26, -H + 10, {d: 2}); }
    put(g, cut(`${key}.cor`, () => ({...f, p: [[-w / 2 - 20, -16], [w / 2 + 20, -16], [w / 2 + 12, 12], [-w / 2 - 12, 12]], color: '#BBA57C', torn: 3.4, pattern: 'ledger', pa: 0.3})), 0, -H + 2, {d: 6});
    if (o.escape) fireEscape(g, key, w * 0.16, -H + fh * 0.55, w * 0.4, fh, o.floors - 1, res);
    if (r() < 0.6) tape(g, -w / 2 + 14, -H + 40, -0.7, 60, 22);
    if (o.night) { // moon-dark paper, hot little windows
      g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(9,11,12,.66)'; g.fillRect(-w, -H - 300, w * 2, H + 400); g.restore();
      for (const [x, y, ww, wh, lit] of wins) if (lit) { const R = ww * 1.25, k = g.createRadialGradient(x, y, 2, x, y, R); k.addColorStop(0, 'rgba(255,196,96,.42)'); k.addColorStop(1, 'rgba(255,170,60,0)'); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = k; g.fillRect(x - R, y - R, R * 2, R * 2); g.restore(); const q = g.createLinearGradient(0, y - wh / 2, 0, y + wh / 2); q.addColorStop(0, '#E39A3C'); q.addColorStop(1, '#FFE3A0'); g.fillStyle = q; for (const a of [-1, 0]) for (const b of [-1, 0]) g.fillRect(x + a * ww * 0.5 + 2, y + b * wh * 0.5 + 2, ww * 0.5 - 4, wh * 0.5 - 4); }
    }
  });
};
const fireEscape = (g: G, key: string, x: number, y: number, w: number, fh: number, n: number, res: number) => {
  for (let i = 0; i < n; i++) { const yy = y + i * fh + fh * 0.42; g.save(); g.translate(x, yy);
    put(g, cut(`${key}.fe`, () => ({res, p: rect(-w / 2, 0, w, 7), color: '#2E2C2A', torn: 1.4, edge: '#8E866F'})), 0, 0, {d: 9});
    g.strokeStyle = '#24211F'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-w / 2, -30); g.lineTo(w / 2, -30); for (let k = 0; k <= 8; k++) { g.moveTo(-w / 2 + (k / 8) * w, -30); g.lineTo(-w / 2 + (k / 8) * w, 0); } g.stroke();
    if (i < n - 1) { const s = i % 2 ? -1 : 1; g.lineWidth = 3; g.beginPath(); for (const q of [0, 13]) { g.moveTo(-s * w * 0.32 + q, 4); g.lineTo(s * w * 0.22 + q, fh); } for (let k = 1; k < 9; k++) { const u = k / 9, a = lerp(-s * w * 0.32, s * w * 0.22, u); g.moveTo(a, lerp(4, fh, u)); g.lineTo(a + 13, lerp(4, fh, u)); } g.stroke(); } g.restore(); }
};
const TONES: [string, 'map' | 'ledger'][] = [[C.brick, 'map'], [C.tan, 'ledger'], [C.slate, 'map'], ['#8C6A4C', 'ledger'], [C.olive, 'map'], ['#A8765A', 'ledger'], ['#7F7466', 'map'], ['#BDA57A', 'ledger']];
/** a consistent family of tenements. i picks one of 8. */
export const tenement = (i: number, lit = 0, res = 1, night = false): [Sprite, number, number] => {
  const k = i % 8, w = [230, 270, 210, 300, 240, 220, 280, 250][k], floors = [4, 3, 5, 4, 3, 4, 5, 3][k], [color, pattern] = TONES[k];
  const o: BOpts = {w, floors, color, pattern, lit, res, night, escape: k === 2 || k === 6 || k === 0, roof: (['flat', 'gable', 'flat', 'mansard', 'gable', 'mansard', 'flat', 'flat'] as const)[k]};
  return [building(`t${k}l${lit}r${res}${night ? 'n' : ''}`, o), w, buildingH(o)];
};

// ---------- far things ----------
export const skyline = (key: string, seed: number, w: number, color: string, h = 260, steeple = true, masts = false): Sprite => cut(`sky:${key}`, () => {
  const r = rng(seed), p: Poly = [[0, 300], [0, -h * 0.5]]; let x = 0;
  while (x < w) { const bw = 38 + r() * 90, bh = h * (0.35 + r() * 0.6), k = r(); if (steeple && k < 0.13) { p.push([x, -bh], [x + 6, -bh], [x + 8, -h * 1.25], [x + 14, -h * 1.27], [x + 24, -h * 2.05], [x + 34, -h * 1.27], [x + 40, -h * 1.25], [x + 42, -bh], [x + 50, -bh]); x += 50; } else if (k < 0.35) { p.push([x, -bh], [x + bw / 2, -bh - bw * 0.35], [x + bw, -bh]); x += bw; } else { p.push([x, -bh], [x + bw * 0.6, -bh], [x + bw * 0.6, -bh - 26], [x + bw * 0.76, -bh - 26], [x + bw * 0.76, -bh], [x + bw, -bh]); x += bw; } }
  p.push([w, 300]); return {p, color, pattern: 'map', pa: 0.4, torn: 4.5, res: 0.8, detail: (g) => { for (let i = 0; i < w / 14; i++) { g.fillStyle = 'rgba(242,230,207,.3)'; g.fillRect(r() * w, -h * 0.55 * r() + 20, 6, 10); } if (masts) for (let i = 0; i < 5; i++) { const mx = r() * w; line(g, [[mx, 100], [mx, -h]], 3, 'rgba(30,27,24,.5)'); } }};
});
export const cloud = (g: G, i: number, x: number, y: number, s: number, col: string, f: number) => put(g, cut(`cloud${i}${col}`, () => ({p: smooth([[-150, 20], [-120, -22], [-70, -26], [-40, -62], [20, -58], [50, -28], [110, -34], [150, 4], [140, 26], [0, 30]].map(([a, b], k) => [a + (hash(i * 9 + k) - 0.5) * 34, b + (hash(i * 7 + k) - 0.5) * 18] as Pt), 6), color: col, pattern: 'ledger', pa: 0.22, torn: 5})), x, y, {sx: s, sy: s, d: 16, f, sa: 0.28});

// ---------- the tank ----------
export const rivet = (g: G, x: number, y: number, r: number, tone = '#7B8180', a = 0) => {
  g.save(); g.translate(x, y); g.fillStyle = 'rgba(12,7,4,.5)'; g.beginPath(); g.ellipse(r * 0.28, r * 0.36, r * 1.08, r * 1.02, 0, 0, TAU); g.fill();
  const k = g.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.05, 0, 0, r); k.addColorStop(0, '#F1E7CF'); k.addColorStop(0.22, tone); k.addColorStop(0.72, tone); k.addColorStop(1, '#1F1A16'); g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  if (r > 9) { g.rotate(a); g.strokeStyle = 'rgba(25,18,12,.35)'; g.lineWidth = Math.max(1, r * 0.05); g.beginPath(); g.arc(0, 0, r * 0.62, 0.3, 2.2); g.stroke(); g.strokeStyle = 'rgba(242,230,207,.5)'; g.lineWidth = Math.max(1, r * 0.045); g.beginPath(); g.arc(0, 0, r * 0.98, 2.6, 5.4); g.stroke(); } g.restore();
};
export const tank = (painted: boolean, res = 1): Sprite => compose(`tank${painted}${res}`, {x: -590, y: -1010, w: 1180, h: 1050, res}, (g) => {
  const w = 1080, h = 860, base = painted ? '#6B4C35' : '#7F8482', f = {res};
  put(g, cut(`tk.roof${painted}`, () => ({...f, p: [...ell(0, 0, w / 2 + 14, 92, 40, Math.PI, TAU), ...ell(0, 0, w / 2 + 14, 26, 30, 0, Math.PI)], color: painted ? '#56402F' : '#5F6564', pattern: 'ledger', pa: 0.35, detail: (q) => { for (let i = -5; i <= 5; i++) line(q, [[i * 18, -92], [i * 100, 12]], 2, 'rgba(20,14,10,.35)'); }})), 0, -h, {d: 10});
  put(g, cut('tk.vent', () => ({...f, p: [[-24, 0], [-24, -34], [-34, -34], [0, -58], [34, -34], [24, -34], [24, 0]], color: '#4B4A46'})), 0, -h - 88, {d: 6});
  put(g, cut(`tk.body${painted}`, () => ({...f, p: [...ell(0, -h, w / 2, 24, 30, Math.PI, 0).map(([a, b]) => [a, b] as Pt), [w / 2, 0], ...ell(0, 0, w / 2, 26, 30, 0, Math.PI), [-w / 2, 0]], color: base, pattern: 'ledger', pa: 0.3, torn: 4, shade: 0.1, detail: (q) => {
    const c = q.createLinearGradient(-w / 2, 0, w / 2, 0); c.addColorStop(0, 'rgba(24,14,8,.62)'); c.addColorStop(0.2, 'rgba(255,240,205,.16)'); c.addColorStop(0.36, 'rgba(255,240,205,.3)'); c.addColorStop(0.6, 'rgba(0,0,0,.04)'); c.addColorStop(1, 'rgba(18,10,6,.74)'); q.fillStyle = c; q.fillRect(-w / 2, -h - 40, w, h + 90);
    const sg = q.createLinearGradient(0, -h, 0, -h + 90); sg.addColorStop(0, 'rgba(14,8,4,.5)'); sg.addColorStop(1, 'rgba(14,8,4,0)'); q.fillStyle = sg; q.fillRect(-w / 2, -h - 30, w, 120);
    const px = (u: number) => Math.sin(u) * (w / 2); // plates wrap round the cylinder
    for (let row = 0; row <= 6; row++) { const y = -h + 30 + row * 138; line(q, Array.from({length: 25}, (_, i) => { const u = lerp(-1.55, 1.55, i / 24); return [px(u), y + Math.cos(u) * 22] as Pt; }), 3.5, 'rgba(20,13,8,.55)'); line(q, Array.from({length: 25}, (_, i) => { const u = lerp(-1.55, 1.55, i / 24); return [px(u), y + 4 + Math.cos(u) * 22] as Pt; }), 1.6, 'rgba(255,242,212,.35)'); for (let i = 0; i < 66; i++) { const u = lerp(-1.5, 1.5, i / 65); q.save(); q.translate(px(u), y - 13 + Math.cos(u) * 22); q.scale(Math.max(0.25, Math.cos(u)), 1); rivet(q, 0, 0, 5.2, painted ? '#7D5C42' : '#939996'); q.restore(); }
      if (row < 6) for (let k = 0; k < 9; k++) { const u = lerp(-1.4, 1.4, (k + (row % 2 ? 0.5 : 0)) / 8.5); if (u > 1.45) continue; line(q, [[px(u), y + 22], [px(u), y + 160]], 3, 'rgba(20,13,8,.5)'); for (let m = 0; m < 9; m++) { q.save(); q.translate(px(u) - 9 * Math.cos(u), y + 34 + m * 14); q.scale(Math.max(0.3, Math.cos(u)), 1); rivet(q, 0, 0, 4.4, painted ? '#7D5C42' : '#939996'); q.restore(); } } }
    for (let i = 0; i < 46; i++) { const x = (hash(i * 3) - 0.5) * w, y = -hash(i * 7) * h, L = 30 + hash(i) * 150; const s = q.createLinearGradient(0, y, 0, y + L); s.addColorStop(0, `rgba(58,30,12,${painted ? 0.14 : 0.3})`); s.addColorStop(1, 'rgba(58,30,12,0)'); q.fillStyle = s; q.fillRect(x, y, 4 + hash(i + 2) * 12, L); }
  }})), 0, 0, {d: 12});
  // ladder
  g.save(); g.translate(330, 0); line(g, [[-14, 0], [-14, -h + 8]], 5, '#322D28'); line(g, [[14, 0], [14, -h + 8]], 5, '#322D28'); for (let i = 0; i < 40; i++) line(g, [[-14, -10 - i * 21], [14, -10 - i * 21]], 3.4, '#322D28'); g.restore();
  put(g, cut('tk.foot', () => ({...f, p: rect(-w / 2 - 30, -14, w + 60, 44), color: '#6B6860', pattern: 'map'})), 0, 6, {d: 5});
});
/** a flat stretch of tank wall for close-ups; rivets are separate so they can shake, leak and fly */
export const wall = (painted: boolean): Sprite => cut(`wall${painted}`, () => ({p: rect(-620, -1100, 1240, 2200), color: painted ? '#6A4A33' : '#7C827F', pattern: 'ledger', pa: 0.26, ps: 1.4, torn: 0, res: 1, detail: (q) => {
  for (let i = 0; i < 90; i++) { const x = (hash(i * 3) - 0.5) * 1240, y = (hash(i * 7) - 0.5) * 2200, L = 60 + hash(i) * 380; const s = q.createLinearGradient(0, y, 0, y + L); s.addColorStop(0, 'rgba(48,26,12,.24)'); s.addColorStop(1, 'rgba(48,26,12,0)'); q.fillStyle = s; q.fillRect(x, y, 6 + hash(i + 2) * 30, L); }
  for (let i = 0; i < 260; i++) line(q, [[(hash(i * 11) - 0.5) * 1240, (hash(i * 13) - 0.5) * 2200], [(hash(i * 11) - 0.5) * 1240 + (hash(i) - 0.5) * 40, (hash(i * 13) - 0.5) * 2200 + 20 * hash(i + 5)]], 1, 'rgba(242,230,207,.16)');
}}));
export const plateEdge = (painted: boolean): Sprite => cut(`plate${painted}`, () => ({p: rect(-640, -62, 1280, 124), color: painted ? '#75543B' : '#8B918D', pattern: 'ledger', pa: 0.22, torn: 5, detail: (q) => { for (let i = 0; i < 40; i++) { q.fillStyle = 'rgba(40,20,10,.12)'; q.fillRect(-640 + hash(i) * 1280, -62, 8 + hash(i + 3) * 40, 124); } }}));

// ---------- street things ----------
export const cobbles = (key: string, w: number, h: number, col = '#8A8274', persp = true): Sprite => cut(`cob:${key}`, () => ({p: rect(-w / 2, 0, w, h), color: col, pattern: 'map', pa: 0.25, torn: 6, detail: (g) => {
  let y = 8, i = 0; while (y < h) { const k = persp ? 0.35 + (y / h) * 1.25 : 1, bh = 17 * k, bw = 40 * k; for (let x = -w / 2 - ((i % 2) * bw) / 2; x < w / 2; x += bw) { const q = hash(i * 131 + Math.floor(x)); g.fillStyle = q < 0.4 ? 'rgba(30,22,16,.13)' : q > 0.75 ? 'rgba(255,244,215,.15)' : 'rgba(0,0,0,.03)'; g.beginPath(); smooth(rect(x + 2 * k, y + 1.5 * k, bw - 4 * k, bh - 3 * k), 3).forEach(([a, b], n) => (n ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill(); g.strokeStyle = 'rgba(30,20,14,.3)'; g.lineWidth = 1.2 * k; g.stroke(); } y += bh; i++; }
}}));
export const lampPost = (g: G, x: number, y: number, s: number, lit: number, f: number) => {
  put(g, cut('lampost', () => ({p: [[-9, 0], [-9, -20], [-5, -26], [-4, -330], [-12, -336], [12, -336], [4, -330], [5, -26], [9, -20], [9, 0]], color: '#2F2D2A', torn: 2, edge: '#9C927A'})), x, y, {sx: s, sy: s, d: 8, f});
  g.save(); g.translate(x, y - 336 * s); g.scale(s, s); g.fillStyle = lit ? `rgba(250,214,130,${0.4 + lit * 0.6})` : '#B8BDB4'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-23, -48); g.lineTo(23, -48); g.lineTo(14, 0); g.fill(); line(g, [[-14, 0], [-23, -48], [23, -48], [14, 0], [-14, 0]], 4, '#2F2D2A'); line(g, [[0, 0], [0, -48]], 2.4, '#2F2D2A'); g.restore();
  put(g, cut('lampcap', () => ({p: [[-30, 0], [0, -26], [30, 0]], color: '#2F2D2A', torn: 2, edge: '#9C927A'})), x, y - 384 * s, {sx: s, sy: s, d: 4, f});
};
export const laundry = (g: G, x0: number, y0: number, x1: number, y1: number, t: number, seed: number, s = 1, wind = 1) => {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (72 * s))), sag = 46 * s, P = (u: number): Pt => [lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag];
  line(g, Array.from({length: 20}, (_, i) => P(i / 19)), 2.2 * s, '#40362B');
  const cols = ['#E9DDC3', '#A7B0AC', '#CDB98C', '#EDE3CB', '#8E9A86', '#D9CBB0'];
  for (let i = 0; i < n; i++) { const [x, y] = P((i + 0.5) / n), k = Math.floor(hash(seed * 7 + i) * 4), col = cols[Math.floor(hash(seed * 11 + i) * 6)];
    const shp: Poly[] = [[[-20, 0], [-34, 14], [-28, 32], [-18, 26], [-18, 72], [18, 72], [18, 26], [28, 32], [34, 14], [20, 0], [0, 7]], [[-22, 0], [22, 0], [24, 84], [6, 84], [0, 34], [-6, 84], [-24, 84]], rect(-30, 0, 60, 62), [[-14, 0], [14, 0], [36, 90], [-36, 90]]];
    put(g, cut(`lau${k}${col}`, () => ({p: shp[k], color: col, torn: 2.4, pattern: k === 2 ? 'ledger' : 'none', pa: 0.4, detail: (q) => { pencil(q, [[-8, 14], [-11, 66]], k, 0.25); pencil(q, [[9, 10], [12, 70]], k + 3, 0.25); }})), x, y, {sx: s, sy: s * (1 + noise(t / 11 + i, seed) * 0.03), r: (noise(t / 13 + i * 0.6, seed) * 0.13 + 0.05) * wind, d: 9 * s, f: t});
    for (const q of [-14, 14]) { g.fillStyle = '#B08E58'; g.fillRect(x + q * s - 2 * s, y - 7 * s, 4 * s, 12 * s); } }
};
export const birds = (g: G, x: number, y: number, t: number, n = 5, s = 1) => { for (let i = 0; i < n; i++) { const bx = x + i * 46 * s + noise(i, 3) * 34 * s, by = y + noise(i, 5) * 44 * s, fl = Math.sin(t * 0.62 + i * 2) * 0.55; for (const q of [-1, 1]) { g.save(); g.translate(bx, by); g.scale(q * s, s); g.rotate(-0.25 - fl); put(g, cut('wing', () => ({p: smooth([[0, -3], [14, -9], [30, -2], [15, 1], [0, 4]], 4), color: '#4A4A46', torn: 1.4, res: 1.5})), 0, 0, {d: 4}); g.restore(); } } };

// ---------- debris ----------
export type Junk = 'plank' | 'barrel' | 'wheel' | 'roof' | 'crate' | 'beam' | 'shutter';
export const junk = (k: Junk): Sprite => {
  switch (k) {
    case 'plank': return cut('j.plank', () => ({p: [[-120, -13], [-60, -15], [104, -12], [121, -4], [108, 3], [118, 13], [-112, 14], [-124, 4]], color: C.wood, pattern: 'ledger', pa: 0.3, res: 1.3, detail: (g) => { for (let i = 0; i < 4; i++) pencil(g, [[-118, -8 + i * 6], [-20, -7 + i * 6], [114, -9 + i * 6]], i, 0.45); for (const q of [-98, 92]) { g.fillStyle = '#3B2D20'; g.beginPath(); g.arc(q, 0, 3, 0, TAU); g.fill(); } }}));
    case 'barrel': return cut('j.barrel', () => ({p: smooth([[-42, -62], [0, -68], [42, -62], [55, 0], [42, 62], [0, 68], [-42, 62], [-55, 0]], 6), color: '#94703F', pattern: 'ledger', pa: 0.35, res: 1.3, detail: (g) => { for (let i = -3; i <= 3; i++) line(g, smooth([[i * 12, -68], [i * 16, 0], [i * 12, 68], [i * 12, 68]], 4).slice(0, 12), 1.6, 'rgba(35,22,12,.55)'); for (const y of [-42, 42]) { line(g, [[-52, y], [0, y + 7], [52, y]], 9, '#3D3B38'); line(g, [[-52, y - 3], [0, y + 4], [52, y - 3]], 1.4, 'rgba(242,230,207,.5)'); } }}));
    case 'wheel': return cut('j.wheel', () => ({p: ell(0, 0, 72, 72, 40), holes: Array.from({length: 8}, (_, i) => { const a = (i / 8) * TAU + 0.09, b = ((i + 1) / 8) * TAU - 0.09; return [[Math.cos(a) * 24, Math.sin(a) * 24], [Math.cos(a) * 58, Math.sin(a) * 58], [Math.cos((a + b) / 2) * 60, Math.sin((a + b) / 2) * 60], [Math.cos(b) * 58, Math.sin(b) * 58], [Math.cos(b) * 24, Math.sin(b) * 24]] as Poly; }), color: '#7C5C38', res: 1.3, torn: 3, detail: (g) => { g.strokeStyle = '#38332E'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 68, 0, TAU); g.stroke(); g.fillStyle = '#38332E'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); }}));
    case 'roof': return cut('j.roof', () => ({p: [[-130, 42], [-104, -40], [30, -52], [58, -34], [96, -46], [134, 28], [70, 34], [44, 48], [-20, 36]], color: '#5A5D5A', pattern: 'ledger', pa: 0.3, res: 1.2, torn: 5, detail: (g) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 17; j++) { g.strokeStyle = 'rgba(20,14,10,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(-136 + j * 17 + (i % 2) * 8, -44 + i * 15, 8.5, 0, Math.PI); g.stroke(); } }}));
    case 'crate': return cut('j.crate', () => ({p: rect(-52, -46, 104, 92), color: '#A0804E', pattern: 'ledger', pa: 0.3, res: 1.3, detail: (g) => { for (const y of [-46, -16, 14]) { g.strokeStyle = 'rgba(40,24,12,.6)'; g.lineWidth = 2.4; g.strokeRect(-50, y, 100, 30); } line(g, [[-48, 42], [48, -42]], 15, '#8A6B3E'); line(g, [[-52, 34], [40, -46]], 1.4, 'rgba(40,24,12,.6)'); }}));
    case 'beam': return cut('j.beam', () => ({p: [[-150, -12], [146, -16], [152, 8], [-146, 14]], color: '#4F5452', res: 1.2, torn: 3, detail: (g) => { for (let i = 0; i < 12; i++) rivet(g, -138 + i * 25, 0, 3.6, '#7B8180'); }}));
    case 'shutter': return cut('j.shutter', () => ({p: rect(-30, -56, 60, 112), color: '#66725F', res: 1.2, torn: 3, detail: (g) => { for (let i = 0; i < 9; i++) line(g, [[-22, -44 + i * 11], [22, -44 + i * 11]], 3, 'rgba(20,16,10,.4)'); }}));
  }
};
export const cart = (g: G, x: number, y: number, s: number, t: number, roll = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s); line(g, [[90, -92], [300, -150]], 9, '#4A3726'); for (const [i, a, b] of [[0, -78, -158], [1, -8, -160], [2, 52, -156], [3, -42, -238], [4, 24, -238]] as const) put(g, junk('barrel'), a, b - 6, {sx: 0.62, sy: 0.62, d: 6, f: t, r: (hash(i) - 0.5) * 0.05});
  put(g, cut('cartbed', () => ({p: [[-150, -112], [120, -112], [112, -62], [-142, -62]], color: '#7A5A38', pattern: 'ledger', pa: 0.35, detail: (q) => { for (const k of [-96, -80]) pencil(q, [[-148, k], [118, k + 1]], k + 200, 0.5); }})), 0, 0, {d: 8, f: t});
  for (const wx of [-92, 70]) { put(g, junk('wheel'), wx, -54, {sx: 0.76, sy: 0.76, r: roll, d: 7}); pin(g, wx, -54, 6); } g.restore();
};

// ---------- lanterns ----------
export const lantern = (g: G, x: number, y: number, s: number, lit: number, t: number, id: number) => {
  const fl = lit * (0.92 + noise(t / 5, id + 200) * 0.08); if (lit > 0) { const r = 170 * s, k = g.createRadialGradient(x, y - 34 * s, 0, x, y - 34 * s, r); k.addColorStop(0, `rgba(255,205,120,${0.55 * fl})`); k.addColorStop(0.35, `rgba(240,170,80,${0.2 * fl})`); k.addColorStop(1, 'rgba(240,160,70,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = k; g.fillRect(x - r, y - r - 34 * s, r * 2, r * 2); g.restore(); }
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#2C2824'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -72, 11, Math.PI, TAU); g.stroke();
  put(g, cut('lantern', () => ({p: [[-23, 0], [-27, -62], [27, -62], [23, 0]], color: '#D9CDB2', res: 1.4, torn: 2.4, detail: (q) => { for (const k of [-9, 9]) fold(q, k, -62, k * 0.8, 0, 0.3); }})), 0, 0, {d: 6});
  if (lit > 0) { const k = g.createRadialGradient(0, -24, 2, 0, -28, 38); k.addColorStop(0, `rgba(255,246,205,${fl})`); k.addColorStop(0.45, `rgba(250,196,100,${0.88 * fl})`); k.addColorStop(1, `rgba(216,136,50,${0.6 * fl})`); g.fillStyle = k; g.beginPath(); g.moveTo(-20, -4); g.lineTo(-24, -58); g.lineTo(24, -58); g.lineTo(20, -4); g.fill(); }
  g.fillStyle = lit > 0 ? 'rgba(255,250,226,.95)' : '#B9AD92'; g.fillRect(-5, -26, 10, 24); // candle
  if (lit > 0) { const h = 13 + noise(t / 3, id + 40) * 3; g.fillStyle = `rgba(255,255,240,${lit})`; g.beginPath(); g.moveTo(-4, -28); g.quadraticCurveTo(-6, -34, noise(t / 4, id) * 3, -28 - h); g.quadraticCurveTo(6, -34, 4, -28); g.fill(); } else line(g, [[0, -26], [1, -31]], 1.6, '#38332D');
  for (const [a, b] of [[-24, -21], [0, 0], [24, 21]]) line(g, [[a, -60], [b, 0]], a ? 3 : 2, '#38332D'); line(g, [[-23, -32], [23, -32]], 1.8, '#38332D'); g.fillStyle = '#38332D'; g.fillRect(-9, -80, 18, 8);
  put(g, cut('lantcap', () => ({p: [[-31, 0], [-16, -14], [16, -14], [31, 0]], color: '#38332D', res: 1.4, torn: 1.8, edge: '#A89C82'})), 0, -58, {d: 3}); put(g, cut('lantbase', () => ({p: rect(-27, -3, 54, 9), color: '#38332D', res: 1.4, torn: 1.6, edge: '#A89C82'})), 0, 0, {d: 3}); g.restore();
};
/** elevated-railway car */
export const trainCar = (): Sprite => compose('train', {x: -330, y: -230, w: 660, h: 270, res: 1}, (g) => {
  for (const q of [-210, -150, 150, 210]) { put(g, junk('wheel'), q, 0, {sx: 0.36, sy: 0.36, d: 4}); }
  put(g, cut('tr.under', () => ({p: rect(-290, -46, 580, 34), color: '#33312E'})), 0, 0, {d: 5});
  g.fillStyle = '#22262A'; g.fillRect(-296, -170, 592, 90); g.fillStyle = 'rgba(200,214,205,.18)'; for (let i = 0; i < 9; i++) { g.beginPath(); const x = -280 + i * 64; g.moveTo(x, -90); g.lineTo(x + 34, -165); g.lineTo(x + 50, -165); g.lineTo(x + 16, -90); g.fill(); }
  put(g, cut('tr.body', () => ({p: rect(-306, -190, 612, 156), holes: Array.from({length: 9}, (_, i) => rect(-284 + i * 64, -166, 48, 70)), color: '#6C6A4A', pattern: 'map', pa: 0.4, detail: (q) => { line(q, [[-300, -78], [300, -78]], 4, '#C7A95E'); line(q, [[-300, -52], [300, -52]], 2, '#C7A95E'); for (let i = 0; i < 24; i++) line(q, [[-300 + i * 26, -72], [-300 + i * 26, -56]], 1.4, 'rgba(20,14,10,.4)'); }})), 0, 0, {d: 6});
  put(g, cut('tr.roof', () => ({p: [[-322, 0], [-306, -24], [-250, -24], [-236, -40], [236, -40], [250, -24], [306, -24], [322, 0]], color: '#4B4943', pattern: 'ledger', pa: 0.3})), 0, -186, {d: 6});
  g.fillStyle = '#F3DC9C'; g.beginPath(); g.arc(303, -112, 9, 0, TAU); g.fill();
});
/** draw a tall sprite in slices along a bent spine. k = total bend in radians */
export const bendPut = (g: G, s: Sprite, x: number, y: number, k: number, n = 18, d = 7) => {
  const L = s.oy, st = L / n; g.save(); g.translate(x, y); for (let i = 0; i < n; i++) { const sy = s.oy - (i + 1) * st; g.drawImage(s.c, 0, sy * s.res, s.c.width, st * s.res + 2, -s.ox, -st - 0.8, s.w, st + 1.6); g.translate(0, -st); const u = (i + 0.5) / n; g.rotate((k / n) * 2 * Math.exp(-Math.pow((u - 0.42) / 0.26, 2)) * 1.1); } g.restore();
};
/** pop-up unfold: 0 = flat on the table, 1 = standing. Overshoots. */
export const popUp = (g: G, u: number, x: number, y: number, draw: (g: G) => void) => {
  if (u <= 0) return; const e = ease.spring(u); g.save(); g.translate(x, y); g.transform(1, 0, (1 - e) * 0.5, Math.max(0.02, e), 0, 0); draw(g); if (u < 0.6) { g.globalAlpha = (0.6 - u) * 0.8; } g.restore();
};
