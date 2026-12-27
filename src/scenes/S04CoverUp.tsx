import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES, lineOf} from '../timing';
import {Pt, clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, Sprite, cut, fold, line, pencil, put, rect, smooth} from '../lib/paper';
import {blob, drip, goo, gooShadow, pour} from '../lib/goo';
import {junk, lampPost, plateEdge, rivet, tank, tenement, wall} from '../components/Scenery';
import {Boss, Extra, Worker, pail} from '../components/Characters';
import {dust, far, ground, sky} from '../components/Backdrops';
import {mouthAt, speaking, stress} from '../lib/mouth';

export const brush = (): Sprite => cut('brush', () => ({p: smooth([[-150, 40], [-160, -120], [-120, -190], [-46, -220], [-34, -560], [0, -600], [34, -560], [46, -220], [120, -190], [160, -120], [150, 40], [110, 250], [40, 232], [-20, 256], [-80, 236], [-120, 250]], 5), color: '#8F6C41', res: 1.2, torn: 5, pattern: 'ledger', pa: 0.25, detail: (g) => {
  g.fillStyle = '#5E6260'; g.fillRect(-170, -130, 340, 130); for (const y of [-112, -20]) for (let i = 0; i < 9; i++) rivet(g, -140 + i * 35, y, 6, '#9BA09B'); g.fillStyle = '#3E2A1B'; g.fillRect(-170, 0, 340, 270); for (let i = 0; i < 70; i++) pencil(g, [[-150 + i * 4.4, 0], [-150 + i * 4.4 + noise(i, 3) * 12, 130], [-150 + i * 4.4 + noise(i, 5) * 20, 262]], i, 0.5, 2.2); for (let i = 0; i < 26; i++) line(g, [[-146 + i * 12, 20], [-150 + i * 12, 240]], 1.6, 'rgba(170,120,80,.4)');
}}));
/** matte paint: flat, streaky, nothing like the syrup */
export const paintSwath = (g: G, x1: number) => { g.save(); g.beginPath(); g.moveTo(-60, -60); for (let y = -60; y <= 2000; y += 26) g.lineTo(x1 + noise(y / 46, 6) * 70 + noise(y / 13, 7) * 26 - Math.pow((y - 960) / 960, 2) * 150, y); g.lineTo(-60, 2000); g.closePath(); g.clip(); put(g, wall(true), 500, 960); for (let i = 0; i < 60; i++) line(g, [[-60, i * 33 + noise(i, 2) * 10], [x1 * 0.5, i * 33 + noise(i, 3) * 14], [x1, i * 33 + noise(i, 4) * 10]], 3 + hash(i) * 7, i % 2 ? 'rgba(40,24,14,.13)' : 'rgba(255,225,180,.07)'); g.restore(); };
const office = (s: Stage) => {
  const {g, t, f} = s, n = f - SCENES.coverup[0], p = ease.sine(clamp(n / 95));
  s.cam = {x: -30 + p * 60, y: 20 - p * 20, z: p * 0.09, r: 0.022};
  sky(s, [[0, '#8FA3A6'], [0.3, '#CDC8AC'], [0.55, '#F6E2B2'], [1, '#D2AE72']], '#EEDCB6', 4, 14, 330); far(s, 'of', 1040, '#BFA374', '#9F8154', 14);
  s.layer(5, {}, (q) => put(q, tank(false), 250, 1090, {sx: 0.95, sy: 0.95, d: 18}));
  const mk = (m: G) => { s.view(m, 5); for (const [x, y, L, w] of [[120, 420, 330, 9], [300, 560, 260, 8], [390, 300, 300, 8], [60, 700, 180, 6]] as const) drip(m, x, y, L + n * 0.6, w, w * 1.05, 0.7); };
  gooShadow(g, mk, 5, 7, 7, 0.5); pour(g, goo(mk, {t: f / 30, fold: 14, scale: 1, ang: 1.4, amber: 1, soft: 3.4, dome: 13, glint: f / 8, bright: 1.3}));
  s.layer(4, {}, (q) => ground(q, 'of', 1086, '#AF9166', t)); s.layer(3.4, {}, (q) => { put(q, tenement(1, 0.2)[0], 1040, 1120, {sx: 0.8, sy: 0.8, d: 14, f: t}); Extra(q, 4, 780, 1120, {t, s: 0.6, walk: 1}); });
  const W1 = speaking(6, f), W = lineOf(6), B1 = speaking(7, f), sw = stress(6, t), sb = stress(7, t), done = f > W.to;
  s.layer(1.9, {}, (q) => Worker(q, 172, 1140, {t, s: 1.02, dir: 1, turn: 0.8, look: W1 ? [0.8, -0.45] : done ? [0.3, 0.7] : [-0.4, -0.95], brow: 0.35 + sw * 0.6, browTilt: -0.8, smile: -0.5, mouth: mouthAt(6, t), head: W1 ? -0.06 - sw * 0.1 : done ? 0.16 : -0.22, lean: 0.03 + sw * 0.03, armF: W1 ? [-0.5 - sw * 0.5, -0.9] : [-0.06, -0.08], armB: W1 ? [0.9 + sw * 0.4, 0.5] : [0.1, 0.05]}));
  s.layer(1.4, {}, (q) => lampPost(q, 470, 1330, 1.5, 0, t));
  const lookW = f > W.from + 14;
  s.layer(1, {}, (q) => Boss(q, 705, 1890, {t, s: 3, dir: 1, turn: 0.95, look: lookW ? [0.35, 0.95] : [0.9, -0.1], lid: 0.06, brow: -0.1 + sb * 0.7, browTilt: 0.15, mouth: mouthAt(7, t), smile: -0.35, head: (lookW ? 0.09 : -0.03) - sb * 0.05 + (B1 ? noise(t / 5, 8) * 0.02 : 0), watch: lookW, armF: lookW ? [lerp(0.1, -0.5, ease.back(seg(t, W.from + 14, W.from + 24))), lerp(0.2, 2.4, ease.back(seg(t, W.from + 14, W.from + 24)))] : [0.1, 0.2], armB: [-0.12, -0.25]}));
  s.layer(0.55, {blur: 14}, (q) => { put(q, junk('beam'), 70, 1650, {sx: 3.6, sy: 3.6, r: -0.24}); put(q, junk('barrel'), 40, 1870, {sx: 3, sy: 3}); });
  s.lamp(330, 640, 1500, '#FFF8E6', '#BC8A58', 0.24); dust(s, 30, '#FFF0C8', 0.45, 4); s.fill('#E6C592', 'overlay', 0.24); s.vignette(0.32);
};
const DR: Pt = [640, 640];
const painted = (s: Stage) => {
  const {g, t, f} = s, n = f - CUE.wipe, p = ease.sine(clamp(n / 125)), push = seg(f, CUE.dripThrough, 630), gr = f >= CUE.groan2 ? Math.exp(-(f - CUE.groan2) / 12) : 0;
  s.cam = {x: p * 10 + (hash(f) - 0.5) * 8 * gr, y: -10 + p * 10 + (hash(f + 3) - 0.5) * 8 * gr, z: p * 0.13 + ease.sine(push) * 0.06, r: -0.012 + p * 0.014};
  sky(s, [[0, '#8FA3A6'], [0.3, '#CDC8AC'], [0.55, '#F6E2B2'], [1, '#D2AE72']], '#EEDCB6', 4, 14, 330); far(s, 'pt', 1560, '#BFA374', '#9F8154', 14); s.layer(4, {}, (q) => put(q, tenement(7, 0.2)[0], 1020, 1720, {sx: 0.9, sy: 0.9, d: 14, f: t}));
  s.layer(1.5, {}, (q) => { put(q, wall(true), 240, 960, {d: 30}); for (const y of [380, 1120, 1740]) put(q, plateEdge(true), 226, y, {d: 9}); });
  s.layer(1.42, {}, (q) => { for (const y of [380, 1120, 1740]) for (let i = 0; i < 11; i++) rivet(q, -210 + i * 106, y + 3, 24, '#7A573D', i);
    // the leaks are still there: raised ridges under fresh paint
    for (const [x, y, L] of [[210, 440, 420], [DR[0], 440, 330], [430, 430, 250], [560, 1180, 220]] as const) { const w = 17; for (const [dx, c] of [[4, 'rgba(24,12,6,.5)'], [-2, 'rgba(255,224,176,.26)'], [0.5, '#70503A']] as const) { q.strokeStyle = c; q.lineCap = 'round'; q.lineWidth = w * 2 - Math.abs(dx); q.beginPath(); q.moveTo(x + dx, y); q.quadraticCurveTo(x + dx + 8, y + L * 0.5, x + dx, y + L); q.stroke(); q.beginPath(); q.arc(x + dx, y + L, w * 1.35 - Math.abs(dx) * 0.4, 0, 7); q.fillStyle = c; q.fill(); } } });
  const wet = clamp(1 - n / 60); if (wet > 0) { const k = g.createLinearGradient(0, 0, 1080, 700); k.addColorStop(0.2, 'rgba(255,230,190,0)'); k.addColorStop(0.5, `rgba(255,230,190,${0.14 * wet})`); k.addColorStop(0.8, 'rgba(255,230,190,0)'); s.fill(k, 'screen'); }
  const L = 34 + 420 * Math.pow(push, 1.7), mk = (m: G) => { s.view(m, 1.42); const y = DR[1] + 128; if (push > 0) { const b = ease.back(clamp(push * 4)); blob(m, DR[0], y, 30 * b, 26 * b); drip(m, DR[0], y + 6, L, 21, 23 + 8 * push, lerp(1, 0.5, push)); } };
  if (push > 0) { s.layer(1.42, {}, (q) => { const e = ease.back(clamp(push * 5)); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; q.save(); const v = 26 + hash(i + 3) * 26; q.translate(DR[0] + Math.cos(a + hash(i)) * v * e, DR[1] + 128 + Math.sin(a + hash(i)) * v * e); q.rotate(a + hash(i * 3) * 2); put(q, cut('flake', () => ({p: [[-13, -12], [15, -7], [10, 13], [-12, 9]], color: '#75543B', torn: 3})), 0, 0, {d: 7, sx: e * (0.5 + hash(i + 8)), sy: e * (0.4 + hash(i + 5))}); q.restore(); } });
    gooShadow(g, mk, 10, 14, 11, 0.6); pour(g, goo(mk, {t: f / 30, scale: 1.4, fold: 24, light: [-0.6, -0.6], glint: f / 7, amber: 1, soft: 6, dome: 22, bright: 1.5})); }
  const stop = f > CUE.groan2 - 26, st = seg(t, CUE.groan2 - 26, CUE.groan2 - 16), sweep = stop ? 0 : Math.sin(t / 6.5);
  // the plank he paints from
  s.layer(1.08, {}, (q) => { line(q, [[-10, -400], [6, 1142]], 9, '#8E7850'); line(q, [[500, -400], [486, 1142]], 9, '#8E7850'); put(q, cut('scaf', () => ({p: rect(-300, -20, 600, 44), color: '#8B6B47', pattern: 'ledger', torn: 5, detail: (k) => { for (let i = 0; i < 4; i++) pencil(k, [[-300, -12 + i * 10], [300, -10 + i * 10]], i, 0.5); }})), 240, 1158, {d: 16, f: t}); q.save(); q.translate(445, 1040); q.scale(1.5, 1.5); pail(q, {t}, 0.8); q.restore(); });
  s.layer(1.04, {}, (q) => Worker(q, 285, 1140 + Math.sin(t / 22) * 3, {t, s: 1.42, turn: 0.9, look: stop ? [0.85, 0.1] : [0.7, sweep * 0.5], brow: stop ? 0.5 : -0.1, browTilt: -0.7, wide: stop && f > CUE.dripThrough ? 0.6 : 0, smile: -0.7, head: stop ? 0.03 + gr * -0.1 : -0.08 + sweep * 0.05, lean: stop ? 0 : 0.05, armF: stop ? [lerp(-1.4, -0.12, ease.back(st)), lerp(-0.5, -0.05, st)] : [-1.5 + sweep * 0.42, -0.45], armB: [0.1, 0.1],
    hold: (h) => { h.rotate(stop ? 0.3 * st - 1.2 * (1 - st) : -1.25 + sweep * 0.2); put(h, brush(), 0, stop ? 60 : 84, {sx: 0.24, sy: 0.24, d: 8}); }}));
  s.layer(0.5, {blur: 14}, (q) => { line(q, [[980, -200], [1010, 2100]], 40, '#7A6440'); put(q, junk('barrel'), 1010, 1760, {sx: 2.7, sy: 2.7}); });
  s.lamp(420, 700, 1500, '#FFF8E6', '#BC8A58', 0.22); dust(s, 26, '#FFF0C8', 0.4, 6); s.fill('#E6C592', 'overlay', 0.24); s.vignette(0.32);
};
const draw = (s: Stage) => {
  const {f, t, g} = s, a = CUE.brush - 4, u = ease.inOut(seg(t, a, CUE.wipe - 1)), out = ease.in(seg(t, CUE.wipe, CUE.wipe + 9));
  if (f < CUE.wipe) office(s); else painted(s);
  if (f >= a && f < CUE.wipe + 10) { const x = f < CUE.wipe ? lerp(-500, 1500, u) : lerp(1180, 1700, out); if (f < CUE.wipe) paintSwath(g, x - 60); else if (out < 0.6) { g.save(); g.globalAlpha = 1 - out / 0.6; paintSwath(g, 1500); g.restore(); }
    put(g, brush(), x, 960 + Math.sin(u * 3) * 60, {r: Math.PI / 2 + 0.12 - u * 0.24, sx: 4.4, sy: 2.2, d: 40, sa: 0.6}); }
};
export const S04CoverUp: React.FC = () => <Canvas draw={draw} offset={SCENES.coverup[0]} />;
void fold;
