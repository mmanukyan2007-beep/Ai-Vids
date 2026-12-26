/** Seeded randomness + easing. Nothing in this project calls Math.random(). */
export type Pt = [number, number];
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0..1 progress of f between a and b */
export const seg = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
export const hash = (n: number) => {
  let x = Math.imul((Math.floor(n) ^ 0x9e3779b9) | 0, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  x = Math.imul(x, 0x27d4eb2f); x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
};
export const strSeed = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
export const rng = (seed: number) => {
  let a = (seed * 7919 + 13) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const sm = (t: number) => t * t * (3 - 2 * t);
/** smooth 1D noise, -1..1 */
export const noise = (x: number, seed = 0) => {
  const i = Math.floor(x);
  return lerp(hash(i + seed * 1013), hash(i + 1 + seed * 1013), sm(x - i)) * 2 - 1;
};
export const ease = {
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  outQ: (t: number) => 1 - Math.pow(1 - t, 5),
  in: (t: number) => t * t * t,
  sine: (t: number) => 0.5 - Math.cos(Math.PI * t) / 2,
  /** overshoot then settle */
  back: (t: number, s = 1.9) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  /** small wind-up, big overshoot, settle */
  spring: (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(11 * t) * (1 - t * t * 0.2)),
  /** dips backwards first */
  antic: (t: number) => t * t * (2.7 * t - 1.7),
};
/** hold a frame for n frames: the stop-motion clock */
export const on = (f: number, n = 2) => Math.floor(f / n) * n;
/** one-off 'someone touched it' nudge, changes every ~9-14 frames */
export const nudge = (f: number, id: number, amp = 1.3): [number, number, number] => {
  const p = 9 + Math.floor(hash(id * 31) * 6);
  const k = Math.floor((f + hash(id) * 40) / p);
  if (hash(k * 77 + id) < 0.45) return [0, 0, 0];
  return [(hash(k * 13 + id) - 0.5) * 2 * amp, (hash(k * 17 + id) - 0.5) * 2 * amp, (hash(k * 19 + id) - 0.5) * 0.006 * amp];
};
