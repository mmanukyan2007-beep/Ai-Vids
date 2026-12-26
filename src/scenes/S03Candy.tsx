import React from 'react';
import {Canvas, Stage} from '../lib/stage';
import {CUE, SCENES, lineOf} from '../timing';
import {clamp, ease, hash, lerp, noise, seg} from '../lib/math';
import {G, put} from '../lib/paper';
import {blob, drip, goo, gooShadow, pour} from '../lib/goo';
import {junk, plateEdge, rivet, tenement, wall} from '../components/Scenery';
import {Extra, Girl} from '../components/Characters';
import {dust, far, ground, sky} from '../components/Backdrops';
import {mouthAt, speaking, stress} from '../lib/mouth';

const RX = 640, RY = 640, DOWN = 1330, FEET = DOWN + 1540, PAILY = FEET - 395;
const draw = (s: Stage) => {
  const {g, t, f} = s, c = ease.inOut(seg(f, CUE.dropSnap - 9, CUE.dropLand + 1)), groan = f >= CUE.groan1 ? Math.exp(-(f - CUE.groan1) / 9) : 0;
  s.cam = {x: lerp(110, 20, c) + (groan ? (hash(f) - 0.5) * 16 * groan : 0), y: DOWN * c + noise(f / 30, 2) * 6 + (groan ? (hash(f + 5) - 0.5) * 12 * groan : 0), z: lerp(0.1 + 0.05 * seg(f, 300, 324), 0.0, c) + 0.06 * seg(f, CUE.dropLand, 390), r: lerp(-0.035, 0.012, c)};
  sky(s, [[0, '#8FA3A6'], [0.3, '#CFCBAF'], [0.55, '#F8E6B8'], [1, '#D8B67A']], '#F0DFBB', 4, 8, 500);
  s.layer(9, {}, (q) => { q.translate(0, DOWN * 0.9); }); s.cam.y -= 0; const lift = s.cam.y; s.cam.y = lift - DOWN; far(s, 'cd', 1230, '#C2A878', '#A78A5C', 14);
  s.layer(3, {}, (q) => { put(q, tenement(3, 0.2)[0], 1010, 1290, {sx: 0.9, sy: 0.9, d: 14, f: t}); }); s.cam.y = lift;
  const breathe = Math.sin(t / 10) * 1.5;
  s.layer(1.06, {}, (q) => { put(q, wall(false), 330, 620, {d: 26}); put(q, wall(false), 330, 2300, {d: 26}); });
  s.layer(1.03, {}, (q) => { for (const y of [RY + 10, RY + 900, RY + 1700]) put(q, plateEdge(false), 320, y, {d: 10}); put(q, plateEdge(false), 130, 1400, {r: Math.PI / 2, d: 10}); });
  s.layer(1, {}, (q) => { for (let i = -2; i < 3; i++) if (i !== 0) rivet(q, RX + i * 215, RY + 6 + noise(i, 4) * 6, 72, '#8D938F', i); for (const y of [RY + 900, RY + 1700]) for (let i = -4; i < 4; i++) rivet(q, RX + i * 118, y + 4, 34, '#8D938F', i); });
  const sq = f < CUE.dropSnap ? Math.sin(seg(f, 300, CUE.dropSnap) * Math.PI) * 0.05 : 0, jig = groan > 0.05 || f < 312 ? (hash(t) - 0.5) * 5 * Math.max(groan, f < 312 ? 0.7 : 0) : 0;
  // syrup squeezes out from behind the loose rivet
  const u = seg(f, 296, CUE.dropSnap), len = 70 + 330 * Math.pow(u, 2.1), fall = seg(f, CUE.dropSnap, CUE.dropLand), u2 = seg(f, CUE.dropSnap, 390);
  const mk = (m: G) => { s.view(m, 1); blob(m, RX, RY + 34, 90 + 5 * Math.sin(f / 9), 74); blob(m, RX + 40, RY - 34, 62, 50);
    drip(m, RX - 46, RY + 70, 130 + 12 * u2, 20, 17, 0.6);
    if (fall <= 0) drip(m, RX, RY + 60, len, 46, 30 + 16 * u, lerp(1, 0.16, u * u)); else { drip(m, RX, RY + 60, 80 * Math.pow(1 - clamp(u2 * 3), 2) + 26, 42, 18, 0.5); if (fall < 1) { const y = lerp(RY + 460, PAILY, fall * fall); blob(m, RX, y, 41, 48 + 20 * fall); drip(m, RX, y - 130 * (1 - fall * 0.4), 118, 3, 9, 1.6); } } };
  gooShadow(g, mk, 14, 20, 15, 0.55); pour(g, goo(mk, {t: f / 30, scale: 1.3, fold: 30, flow: [0, 0.3], light: [-0.6, -0.6], glint: f / 8, amber: 1, soft: 7, dome: 26, bright: 1.35}));
  s.layer(1, {}, (q) => rivet(q, RX + jig, RY + breathe + jig * 0.4, 84 * (1 + sq), '#959B96', 0.4));
  s.layer(1.0, {}, (q) => ground(q, 'cd', FEET - 40, '#B2966B', t));
  // two grown-ups who notice nothing
  s.layer(0.98, {}, (q) => { Extra(q, 7, 900, FEET - 60, {t, s: 1.75, dir: 1}); Extra(q, 1, 1085, FEET - 50, {t: t + 40, s: 1.8, dir: -1}); });
  const got = f >= CUE.dropLand, dip = seg(f, CUE.dropLand + 2, CUE.dropLand + 8), talk = speaking(5, f), up = f >= CUE.groan1 + 3, hop = got ? Math.abs(Math.sin(clamp((f - lineOf(5).from) / 14) * Math.PI)) * 26 : 0, st = stress(5, t);
  const catchB = got ? Math.exp(-(f - CUE.dropLand) / 3) * 14 : 0;
  s.layer(0.95, {}, (q) => Girl(q, 293, FEET, {t, s: 3.4, dir: 1, turn: got ? (up ? 0.2 : 0.35) : 0.8, look: !got ? [0.5, -0.9] : up ? [0.35, -1] : dip < 1 ? [0.5, 0.7] : [0.12, 0.05], head: up ? -0.2 : !got ? -0.14 : dip < 1 ? 0.1 : -0.05 + st * 0.08,
    brow: up ? 0.9 : 0.6 + st * 0.5, wide: up ? 0.7 : 0.2, mouth: up ? 'small' : talk ? mouthAt(5, t) : got && dip < 1 ? 'small' : 'closed', smile: up ? 0 : got ? 1 : 0.5, bob: -hop / 3 + catchB * 0.4, pailF: got ? 0.75 : 0.4, armF: [-0.95 + catchB * 0.02, -0.5 + noise(t / 10, 7) * 0.05],
    armBFront: got && !up, finger: true, armB: got && !up ? (dip < 0.5 ? [-0.9, -0.5] : talk ? [-0.2, -2.1 - st * 0.3] : [-0.62, -2.3]) : [0.2, 0.15], wind: 0.5, lean: got ? 0 : 0.04}));
  s.layer(0.5, {blur: 12}, (q) => { q.translate(0, -DOWN); put(q, junk('barrel'), 1010, FEET * 1 + 420, {sx: 2.6, sy: 2.6}); q.translate(0, DOWN); put(q, junk('beam'), 980, 260, {sx: 3, sy: 3, r: 1.3}); });
  s.lamp(420, 760, 1500, '#FFF8E8', '#C4925F', 0.26); dust(s, 34, '#FFF0C8', 0.5, 9); s.fill('#E6C592', 'overlay', 0.24); s.vignette(0.3);
};
export const S03Candy: React.FC = () => <Canvas draw={draw} offset={SCENES.candy[0]} />;
