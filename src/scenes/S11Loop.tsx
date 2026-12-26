import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES} from '../timing';
import {TOTAL} from '../lib/palette';
import {Pt, clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, line, pencil, put} from '../lib/paper';
import {blob, drip, goo, gooShadow, pour} from '../lib/goo';
import {birds, cart, junk, lampPost, laundry, tenement} from '../components/Scenery';
import {Extra, Horse, Woman} from '../components/Characters';
import {dust, far, ground, sky} from '../components/Backdrops';
import {drawHook} from './S01Hook';

const CX = 665, CY = 1165, FY = 1140;
const crack: Pt[] = [[430, 1192], [492, 1174], [540, 1184], [598, 1160], [CX, CY], [716, 1180], [770, 1160], [842, 1186], [900, 1172]];
const summer = (s: Stage) => {
  const {g, t, f} = s, n = f - SCENES.loop[0], p = seg(f, CUE.pushIn, CUE.fillAmber), z = 1 - Math.pow(1 - 0.08, 1) + 0, push = ease.in(p) * 0.35 + ease.inOut(p) * 0.65;
  const sc = Math.pow(26, push) * (1 + 0.05 * clamp(n / 140)), rise = ease.inOut(seg(f, CUE.dropRise, CUE.fillAmber - 8)), DY = CY - 14 - rise * 70; void z;
  s.cam = {x: (CX - 540) * Math.min(1, push * 3) * (1 - 1 / sc) / (1 - 1 / 26), y: lerp(-14, DY - 960, Math.min(1, push * 2.6) * (1 - 1 / sc) / (1 - 1 / 26)), z: 1 - 1 / sc, r: noise(f / 80, 4) * 0.005 + push * 0.05};
  const dusk = seg(f, 1690, 1762);
  sky(s, [[0, '#A9805A'], [0.25, '#DB9F5C'], [0.48, '#F6CB82'], [0.6, '#F2B96C'], [1, '#B5763F']], '#F0C78A', 5, 21, 330); s.glow(760, 640, 520, '#FFE2A0', 0.55); s.layer(26, {}, (q) => { q.fillStyle = '#FBE3AC'; q.beginPath(); q.arc(745, 660, 74, 0, 7); q.fill(); }); s.layer(20, {}, (q) => birds(q, 640 + n * 0.5, 350, t, 4, 0.8));
  far(s, 'su', 1010, '#D39A60', '#B57F4C', 14);
  s.layer(4.5, {tint: ['#D08F50', 0.34]}, (q) => { put(q, tenement(5, 0.1)[0], 330, 1030, {sx: 0.62, sy: 0.62, d: 14, f: t}); put(q, tenement(1, 0.1)[0], 500, 1030, {sx: 0.6, sy: 0.6, d: 14, f: t}); put(q, tenement(7, 0.1)[0], 905, 1030, {sx: 0.66, sy: 0.66, d: 14, f: t}); });
  s.layer(4, {}, (q) => ground(q, 'su', 1016, '#C09A66', t));
  s.layer(3.4, {}, (q) => { const x = 1120 - n * 1.5; cart(q, x + 250, 1062, 0.55, t, -t / 16); Horse(q, x, 1062, {t, s: 0.55, walk: 1, dir: -1}); Extra(q, 7, 620 + n * 0.8, 1060, {t, s: 0.62, walk: 1}); Extra(q, 6, 560 + n * 0.8, 1064, {t: t + 5, s: 0.62, walk: 1}); });
  s.layer(2.6, {}, (q) => { put(q, tenement(3, 0.15)[0], 20, 1100, {sx: 1.02, sy: 1.02, d: 18, f: t}); put(q, tenement(2, 0.15)[0], 1050, 1110, {sx: 1.0, sy: 1.0, d: 18, f: t}); });
  s.layer(2.4, {}, (q) => laundry(q, 160, 560, 960, 520, t, 3, 0.9, 0.7)); s.layer(1.8, {}, (q) => { lampPost(q, 905, 1110, 1.2, dusk, t); put(q, junk('barrel'), 800, 1062, {sx: 0.75, sy: 0.75, d: 8}); });
  // pavement: big slabs, one of them cracked
  s.layer(1, {}, (q) => { ground(q, 'pv', 1090, '#C3A273'); q.fillStyle = 'rgba(214,180,128,.55)'; q.fillRect(-400, 1096, 1900, 330); for (let i = 0; i < 7; i++) { const x = -60 + i * 200; pencil(q, [[x + 40, 1096], [x - 30, 1426]], i, 0.5, 3); } pencil(q, [[-300, 1250], [1400, 1254]], 20, 0.4, 3); pencil(q, [[-300, 1428], [1400, 1426]], 22, 0.6, 4);
    const wide = crack.map(([x, y], i) => [x, y - 2 - (i > 0 && i < 8 ? 3 + 5 * hash(i) : 0)] as Pt), back = crack.map(([x, y], i) => [x, y + 2 + (i > 0 && i < 8 ? 3 + 5 * hash(i + 4) : 0)] as Pt).reverse(); q.fillStyle = '#2A1609'; q.beginPath(); [...wide, ...back].forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.fill(); line(q, [[540, 1184], [560, 1214], [600, 1236]], 3.4, '#2A1609'); line(q, [[716, 1180], [742, 1206]], 3, '#2A1609'); line(q, back, 1.6, 'rgba(255,236,196,.6)'); });
  // she walks in, stops, breathes, looks down
  const wk = clamp((f - SCENES.loop[0]) / (CUE.womanStop - SCENES.loop[0])), walking = wk < 1, x = lerp(-120, 405, 1 - Math.pow(1 - wk, 1.35)), ph = t * 0.3, sniff = Math.sin(clamp((t - CUE.sniff) / 40) * Math.PI), down = ease.sine(seg(t, CUE.lookDown, CUE.lookDown + 14)), set = walking ? 0 : Math.exp(-(t - CUE.womanStop) / 6) * Math.sin((t - CUE.womanStop) / 2.4);
  s.layer(1.04, {}, (q) => { q.save(); q.fillStyle = 'rgba(60,28,10,.3)'; q.filter = 'blur(7px)'; q.beginPath(); q.moveTo(x - 60, FY - 6); q.lineTo(x + 60, FY - 6); q.lineTo(x + 330, FY + 120); q.lineTo(x + 130, FY + 130); q.fill(); q.restore();
    Woman(q, x, FY, {t, s: 1.72, turn: walking ? 0.9 : lerp(0.7, 0.85, down), look: walking ? [0.7, 0] : [lerp(0.35, 0.6, down), lerp(-0.2, 0.95, down)], lid: walking ? 0.1 : Math.max(sniff * 1.05, down * 0.15), brow: 0.2 + sniff * 0.5 + down * 0.3, browTilt: -0.3 - down * 0.5, mouth: 'closed', smile: 0.25 + sniff * 0.45 - down * 0.35, head: walking ? Math.sin(ph) * 0.02 : -sniff * 0.17 + down * 0.2 + set * 0.04, headY: -sniff * 6, legF: walking ? Math.sin(ph) * 0.42 : 0.03, legB: walking ? -Math.sin(ph) * 0.42 : -0.05, armF: walking ? [-Math.sin(ph) * 0.45, -0.15] : [lerp(-0.1, -0.2, down), -0.12 - sniff * 0.1], armB: walking ? [Math.sin(ph) * 0.45, -0.12] : [0.12, 0.08], bob: walking ? -Math.abs(Math.cos(ph)) * 7 : 0, lean: set * 0.03 + down * 0.04 - sniff * 0.02, wind: walking ? 1.1 : 0.45}); });
  // sweet air: faint amber curls from the crack
  const smell = clamp((f - 1600) / 30) * (1 - seg(f, 1720, 1745)); if (smell > 0) s.layer(1, {}, (q) => { q.save(); q.globalCompositeOperation = 'screen'; for (let j = 0; j < 3; j++) line(q, Array.from({length: 22}, (_, i) => [CX - 40 + j * 40 + Math.sin(i * 0.42 + t / 9 + j) * (4 + i * 1.4) - i * 4 * (j < 2 ? 1.6 : 0.4), CY - 6 - i * 17 - ((t * 1.2) % 17)] as Pt), 5, `rgba(255,190,96,${0.2 * smell})`); q.restore(); });
  if (f >= CUE.dropRise - 6) { const r = 6 + 24 * ease.out(seg(f, CUE.dropRise - 6, CUE.fillAmber - 14)), wob = Math.sin(f / 6) * 0.06 * (1 - p), mk = (m: G) => { s.view(m, 1); blob(m, CX, CY, 30 * seg(f, CUE.dropRise - 6, CUE.dropRise + 6), 7); m.save(); m.translate(CX, CY + 2); m.scale(1, -1); drip(m, 0, 0, CY - DY, 12, r, lerp(1, 0.3, rise)); m.restore(); blob(m, CX, DY, r * (1 + wob), r * (1 - wob)); if (p > 0.72) blob(m, CX, DY, lerp(r, 70, ease.in(seg(p, 0.72, 1))), lerp(r, 90, ease.in(seg(p, 0.72, 1)))); };
    if (sc < 6) gooShadow(g, mk, 10 * Math.min(3, sc), 14 * Math.min(3, sc), 12, 0.5); pour(g, goo(mk, {t: f / 30, scale: 0.9, zoom: 1 + sc * 0.06, off: [540, 960], fold: lerp(20, 120, push), ang: 0.5, light: [-0.7, -0.5], glint: f / 9, amber: 1, soft: lerp(4, 9, push), dome: lerp(14, 60, push), bright: 1.45})); }
  s.lamp(700, 660, 1700, '#FFF2D6', '#C48650', 0.2); s.fill('#FFC074', 'soft-light', 0.3); dust(s, 50, '#FFE2A8', 0.6, 31); if (dusk > 0) s.fill('#5A3218', 'multiply', dusk * 0.6); s.vignette(0.35);
};
/** f 1762+: we are inside the syrup. It goes dark, opens, and it's the wave of frame 1 again (scene 1 at negative time). */
const draw = (s: Stage) => {
  const {g, f} = s; if (f < CUE.fillAmber - 4) { summer(s); return; }
  const open = seg(f, CUE.open - 6, TOTAL - 5), glow = 1 - ease.sine(seg(f, CUE.fillAmber, TOTAL - 10)), a = seg(f, CUE.fillAmber - 4, CUE.fillAmber + 5);
  if (a < 1) summer(s); g.save(); if (a < 1) { const [c, tg] = [document.createElement('canvas'), 0]; void tg; c.width = g.canvas.width; c.height = g.canvas.height; const s2 = new Stage(c.getContext('2d')!, f, s.t); drawHook(s2, f - TOTAL, open, glow); g.globalAlpha = ease.sine(a); g.drawImage(c, 0, 0); } else drawHook(s, f - TOTAL, open, glow); g.restore();
};
export const S11Loop: React.FC = () => <Canvas draw={draw} offset={SCENES.loop[0]} />;
