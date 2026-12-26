/** Layer groups shared between scenes. */
import type {Stage} from '../lib/stage';
import {G, cut, line, put, rect} from '../lib/paper';
import {cloud, cobbles, skyline, tenement} from './Scenery';
import {hash, noise} from '../lib/math';

export const sky = (s: Stage, stops: [number, string][], cloudCol: string, n = 4, seed = 1, y = 380) => { s.fill(s.vgrad(stops)); s.layer(30, {}, (q) => { for (let i = 0; i < n; i++) cloud(q, i + seed, 1080 * hash(i * 3 + seed) + s.f * 0.35 * (i % 2 ? 1 : 0.6), y + 300 * hash(i * 5 + seed), 0.9 + hash(i + seed) * 0.9, cloudCol, s.t); }); };
export const far = (s: Stage, key: string, y: number, col: string, col2: string, z = 14, masts = true) => { s.layer(z, {}, (q) => put(q, skyline(key + 'a', 5, 1700, col, 170, true, masts), -300, y, {d: 8, f: s.t})); s.layer(z * 0.62, {}, (q) => put(q, skyline(key + 'b', 9, 1700, col2, 130, false), -300, y + 34, {d: 12, f: s.t})); };
export const row = (g: G, ids: number[], x: number, y: number, k: number, t: number, lit = 0, d = 14, res = 1) => { let cx = x; for (const i of ids) { const [sp, w] = tenement(i, lit, res); put(g, sp, cx + (w * k) / 2, y, {sx: k, sy: k, d, f: t}); cx += w * k + 5; } return cx; };
export const ground = (g: G, key: string, y: number, col?: string, t?: number) => { put(g, cobbles(key, 1700, 1100, col), 540, y, {d: 6, f: t}); };
/** blurred things right against the lens */
export const nearRail = (g: G, y: number) => { put(g, cut('nearrail', () => ({p: rect(-900, -22, 1800, 44), color: '#3B2D20', pattern: 'ledger', torn: 6})), 540, y, {r: -0.02}); for (let i = 0; i < 6; i++) put(g, cut('nearpost', () => ({p: rect(-20, 0, 40, 700), color: '#3B2D20', torn: 6})), -40 + i * 240, y, {}); };
/** drifting paper dust in the lamp light */
export const dust = (s: Stage, n: number, col: string, a = 0.5, seed = 0) => { const {g} = s; g.save(); g.fillStyle = col; for (let i = 0; i < n; i++) { const u = s.t / (500 + hash(i + seed) * 700) + hash(i * 3 + seed); g.globalAlpha = a * (0.4 + 0.6 * Math.abs(noise(s.t / 30 + i, 2))); g.beginPath(); g.arc(((u % 1) * 1240 - 80 + Math.sin(s.t / 40 + i) * 20), 1920 * ((hash(i * 7 + seed) + s.t / 4000) % 1), 1.2 + hash(i * 5) * 3, 0, 7); g.fill(); } g.restore(); };
void line;
