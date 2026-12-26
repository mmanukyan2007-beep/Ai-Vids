import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES, lineOf} from '../timing';
import {Pt, clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, Poly, cut, line, once, put, rect} from '../lib/paper';
import {blob, drip, goo, gooShadow, pour} from '../lib/goo';
import {birds, cart, junk, lampPost, laundry, plateEdge, rivet, tank, tenement, wall} from '../components/Scenery';
import {Extra, Girl, Horse, Worker, cup} from '../components/Characters';
import {far, ground, sky} from '../components/Backdrops';
import {mouthAt, speaking, stress} from '../lib/mouth';

const COLD: [number, string][] = [[0, '#8FA3A6'], [0.4, '#B4C0BC'], [0.6, '#D3D8CF'], [1, '#A3ACA6']];
const CUT_B = 700, CUT_C = lineOf(10).to + 3;
const sandwich = (g: G) => put(g, cut('sandwich', () => ({p: [[-24, 12], [-22, -8], [18, -14], [26, 10]], color: '#CDB184', res: 2, torn: 2.4, detail: (k) => { line(k, [[-24, 1], [24, -2]], 4, '#7D7B5C'); }})), 0, 8, {d: 4});
const street = (s: Stage) => {
  const {g, t, f} = s, n = f - SCENES.silence[0], p = ease.sine(clamp(n / 80));
  s.cam = {x: p * 40, y: -10 + p * 8, z: p * 0.1, r: 0};
  sky(s, COLD, '#D8DDD4', 5, 3, 260); s.layer(20, {}, (q) => birds(q, 420 + n * 0.8, 420, t, 4, 0.7)); far(s, 'si', 1040, '#A2AFAD', '#8B9997', 14);
  s.layer(5, {}, (q) => put(q, tank(true), 700, 1085, {sx: 0.82, sy: 0.82, d: 16}));
  s.layer(4, {}, (q) => ground(q, 'si', 1080, '#9DA09A', t));
  s.layer(3, {}, (q) => { put(q, tenement(3, 0)[0], 60, 1120, {sx: 0.86, sy: 0.86, d: 16, f: t}); put(q, tenement(2, 0)[0], 985, 1130, {sx: 0.92, sy: 0.92, d: 16, f: t}); Girl(q, 925, 737, {t, s: 0.4, look: [-0.6, 0.5], turn: 0.1, wind: 0.8, legF: -0.3, legB: 0.2}); line(q, [[890, 742], [1010, 742]], 6, '#2E2C2A'); line(q, [[890, 712], [1010, 712]], 3, '#2E2C2A'); for (let i = 0; i < 9; i++) line(q, [[892 + i * 14, 712], [892 + i * 14, 742]], 2.4, '#2E2C2A'); });
  s.layer(2.8, {}, (q) => laundry(q, 170, 620, 860, 590, t, 6, 0.72, 0.8));
  s.layer(2.4, {}, (q) => { cart(q, 560, 1175, 0.62, t, 0); Horse(q, 812, 1175, {t, s: 0.62}); Extra(q, 3, 150 + n * 0.9, 1170, {t, s: 0.72, walk: 1}); });
  s.layer(1.5, {}, (q) => { lampPost(q, 930, 1330, 1.4, 0, t); put(q, junk('crate'), 600, 1290, {sx: 0.95, sy: 0.95, d: 9}); Extra(q, 2, 700, 1330, {t, s: 1.12, dir: -1, hold: sandwich, armUp: 0.2 + 0.25 * Math.max(0, Math.sin(t / 9))}); Extra(q, 0, 790, 1345, {t: t + 30, s: 1.1, dir: -1}); });
  s.layer(1, {}, (q) => { put(q, junk('crate'), 275, 1405, {sx: 1.7, sy: 1.5, d: 14}); Worker(q, 285, 1470, {t, s: 1.62, sit: true, chew: 1, look: [0.5, 0.5], turn: 0.5, armF: [-0.55, -1.0 - 0.2 * Math.max(0, Math.sin(t / 13))], hold: (h) => { h.translate(8, -26); cup(h, {t}); }, armB: [-0.25, -1.35], holdB: (h) => { h.translate(0, 6); sandwich(h); }}); });
  s.layer(0.55, {blur: 13}, (q) => { put(q, junk('barrel'), 960, 1840, {sx: 3, sy: 3}); laundry(q, -100, 60, 1200, 120, t, 4, 1.9, 0.6); });
};
const medium = (s: Stage) => {
  const {t, f} = s, L = lineOf(10), hear = f >= CUE.tremble + 5, talk = speaking(10, f), st = stress(10, t), tr = clamp((f - CUE.tremble) / 8) * (f < L.from ? 1 : lerp(1, 0.4, seg(f, L.to - 6, L.to + 2)));
  s.cam = {x: 0, y: 0, z: 0.02 + 0.06 * ease.sine(seg(f, CUT_B, CUT_C)), r: -0.01};
  sky(s, COLD, '#D8DDD4', 4, 3, 200); far(s, 'si', 1240, '#A2AFAD', '#8B9997', 14);
  s.layer(5, {blur: 4}, (q) => { put(q, tank(true), 760, 1300, {sx: 1.15, sy: 1.15}); });
  s.layer(3, {blur: 5}, (q) => { put(q, tenement(3, 0)[0], -20, 1500, {sx: 1.5, sy: 1.5}); laundry(q, 120, 420, 1300, 330, t, 6, 1.2, 0.7); ground(q, 'si', 1400, '#9DA09A'); });
  s.layer(1.5, {}, (q) => { put(q, junk('crate'), 900, 1600, {sx: 2.4, sy: 2.4, d: 16}); });
  s.layer(1, {}, (q) => Worker(q, 370, 1740, {t, s: 3.1, sit: true, chew: hear ? 0 : 1, turn: 0.45, look: !hear ? [0.4, 0.8] : f < L.from - 2 ? [0.55, 0.95] : talk ? [lerp(-0.2, 0.9, seg(t, L.from, L.from + 12)), -0.2] : [0.9, -0.8], brow: hear ? 0.5 + st * 0.6 : 0, browTilt: -0.6, wide: hear ? 0.8 : 0, lid: hear ? -0.2 : 0, mouth: mouthAt(10, t), smile: -0.3, head: hear ? -0.04 - (f > L.from ? 0.08 : 0) + st * 0.05 : 0.05, headY: hear ? -4 : 0, armF: [-0.45, -2.15], hold: (h) => { h.translate(2, -36); h.scale(1.25, 1.25); cup(h, {t}, tr); }, armB: [0.05, -0.2]}));
  s.layer(0.5, {blur: 16}, (q) => { line(q, [[1010, -100], [1030, 2000]], 90, '#5D6462'); });
};
/** jagged tear down the wall, shared by both halves */
const tear = () => once('tearline', () => Array.from({length: 34}, (_, i) => [560 + noise(i * 0.55, 13) * 130 + (hash(i * 3) - 0.5) * 60, -140 + i * 66] as Pt));
const half = (L: boolean | null) => cut(`rip${L}`, () => { const e = tear(), p: Poly = L === null ? rect(-220, -140, 1520, 2180) : L ? [[-220, -140], ...e, [-220, 2040]] : [[1300, -140], [1300, 2040], ...[...e].reverse()]; return {p, color: '#6A4A33', pattern: 'ledger', pa: 0.26, ps: 1.4, torn: L === null ? 0 : 17, rough: 5, detail: (q) => { for (let i = 0; i < 60; i++) { const x = hash(i * 3) * 1300 - 100, y = hash(i * 7) * 1900, H2 = 60 + hash(i) * 300, k = q.createLinearGradient(0, y, 0, y + H2); k.addColorStop(0, 'rgba(48,26,12,.26)'); k.addColorStop(1, 'rgba(48,26,12,0)'); q.fillStyle = k; q.fillRect(x, y, 6 + hash(i + 2) * 26, H2); } for (const y of [250, 830, 1420]) { q.fillStyle = 'rgba(255,225,180,.1)'; q.fillRect(-300, y - 56, 1700, 112); line(q, [[-300, y - 56], [1400, y - 56]], 4, 'rgba(242,230,207,.5)'); line(q, [[-300, y + 56], [1400, y + 56]], 5, 'rgba(20,10,5,.5)'); } }}; });
const ROWS = [250, 830, 1420], RIV = ROWS.flatMap((y, r) => Array.from({length: 8}, (_, i) => ({x: 40 + i * 145, y, id: r * 8 + i})));
const HERO = 11; // the one that shakes
const shotAt = (id: number) => (id === HERO ? CUE.rivet1 : id === 5 || id === 18 ? CUE.rivet2 + (id === 18 ? 2 : 0) : CUE.rivetMany + Math.floor(hash(id * 7) * 13));
const burst = (s: Stage) => {
  const {g, t, f} = s, n = f - CUT_C, sp = seg(f, CUE.split, CUE.fillBrown - 2), hit = [CUE.rivet1, CUE.rivet2, CUE.rivetMany, CUE.split].reduce((a, c) => a + (f >= c ? Math.exp(-(f - c) / 4) : 0), 0), bulge = seg(f, CUE.rivet1, CUE.split);
  const calm = f < CUE.rivet1; s.cam = {x: calm ? 0 : (hash(f) - 0.5) * 34 * hit, y: calm ? 0 : (hash(f + 7) - 0.5) * 30 * hit, z: 0.05 * ease.sine(clamp(n / 30)) + bulge * 0.05, r: calm ? 0 : (hash(f + 3) - 0.5) * 0.02 * hit};
  s.fill('#160B05');
  const dark = seg(f, CUE.rivet1 - 4, CUE.split);
  // syrup behind the paper, shoving
  if (f >= CUE.rivet1) { const e = (sp * sp); const mk = (m: G) => { s.view(m, 1); m.beginPath(); m.moveTo(560 - 90 - 900 * e, -200); const L = tear(); L.forEach(([x, y], i) => m.lineTo(x - 90 - 900 * e + noise(i + t / 9, 3) * 40, y)); [...L].reverse().forEach(([x, y], i) => m.lineTo(x + 90 + 900 * e + noise(i + t / 9, 5) * 40, y)); m.closePath(); m.fill(); };
    pour(g, goo(mk, {t: f / 30, scale: 0.9, fold: 110, flow: [0, -0.7], ang: 0.4, glint: f / 6, soft: 9, dome: 50, bright: 1.25})); }
  const w = (sp * sp) * 900 + bulge * 7 * (f >= CUE.rivetMany ? 1 : 0);
  if (f < CUE.rivetMany + 6) s.layer(1, {}, (q) => put(q, half(null))); else s.layer(1, {}, (q) => { put(q, half(true), -w, 0, {d: 34, r: -sp * 0.14}); put(q, half(false), w, 0, {d: 34, r: sp * 0.14}); });
  s.layer(1, {}, (q) => { for (const r of RIV) if (f < shotAt(r.id)) { const sh = r.id === HERO ? (f >= CUE.hush - 6 ? 1 : 0.4) * (calm ? 1 : 0) : f >= CUE.rivet1 ? bulge * 1.4 : 0, side = r.x < 560 ? -1 : 1; if (sp > 0) continue; rivet(q, r.x + side * w + (hash(t * 3 + r.id) - 0.5) * 9 * sh, r.y + (hash(t * 5 + r.id) - 0.5) * 8 * sh, 44, '#7D5A40', r.id + (r.id === HERO ? Math.sin(t / 3) * 0.3 : 0)); } else if (sp <= 0) { q.fillStyle = '#120804'; q.beginPath(); q.arc(r.x + (r.x < 560 ? -w : w), r.y, 27, 0, 7); q.fill(); q.strokeStyle = '#E4D3AE'; q.lineWidth = 4; q.stroke(); } });
  if (f >= CUE.rivet1 && sp < 0.6) { const mk = (m: G) => { s.view(m, 1); for (const r of RIV) { const a = f - shotAt(r.id); if (a >= 0) { const L = Math.min(620, 40 + a * 24), X = r.x + (r.x < 560 ? -w : w); blob(m, X, r.y + 4, 30, 30); blob(m, X + 4, r.y + 6, Math.min(52, 26 + a * 4)); drip(m, X, r.y + 10, L, 26, 26, 0.7); } } };
    gooShadow(g, mk, 12, 18, 14, 0.6); pour(g, goo(mk, {t: f / 30, scale: 1.2, fold: 30, glint: f / 6, soft: 7, dome: 24, bright: 1.4})); }
  // the rivets themselves, straight at us
  s.layer(1, {fixed: true}, (q) => { for (const r of RIV) { const a = (t - shotAt(r.id)) / 11; if (a < 0 || a > 1) continue; const k = Math.pow(1 / (1.03 - a), 1.15), dx = (r.x - 540) * 0.16 + (hash(r.id) - 0.5) * 60, dy = (r.y - 900) * 0.12 + (hash(r.id + 4) - 0.5) * 80; const R = Math.min(520, 44 * k); q.save(); q.globalAlpha = a > 0.82 ? 1 - (a - 0.82) / 0.18 : 1; for (let j = 3; j >= 1; j--) { q.globalAlpha *= 0.55; rivet(q, r.x + dx * (k - 1) * (1 - j * 0.13), r.y + dy * (k - 1) * (1 - j * 0.13), R * (1 - j * 0.1), '#A48A6C'); } q.globalAlpha = a > 0.82 ? 1 - (a - 0.82) / 0.18 : 1; rivet(q, r.x + dx * (k - 1), r.y + dy * (k - 1), R, '#A48A6C', t / 3 + r.id); q.restore(); } });
  if (dark > 0) s.fill(`rgba(20,10,4,${0.25 * dark})`);
};
const draw = (s: Stage) => {
  const {f} = s; if (f < CUT_B) street(s); else if (f < CUT_C) medium(s); else burst(s);
  const d = seg(f, CUE.rivet1, CUE.split); s.lamp(430, 700, 1700, d > 0 ? '#F2E2C8' : '#F4F7F2', d > 0 ? '#6E5138' : '#97A3A3', 0.08); s.vignette(0.3 + d * 0.3);
};
export const S05Silence: React.FC = () => <Canvas draw={draw} offset={SCENES.silence[0]} />;
void rect; void wall; void plateEdge;
