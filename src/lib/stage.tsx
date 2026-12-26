/** Camera + parallax layers + tabletop light, drawn into one canvas per scene. */
import React, {useLayoutEffect, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {C, H, W} from './palette';
import {G, canvas, grainTile, once, pat} from './paper';
import {on} from './math';

export interface Cam {x: number; y: number; z: number; r?: number}
export interface LayerOpts {blur?: number; tint?: [string, number]; dark?: number; a?: number; fixed?: boolean}
export class Stage {
  cam: Cam = {x: 0, y: 0, z: 0};
  /** t = object clock (on twos), f = smooth clock (camera + molasses only) */
  constructor(public g: G, public f: number, public t: number) {}
  view(g: G, z: number) {
    const c = this.cam, s = z / Math.max(0.02, z - c.z);
    g.translate(W / 2, H / 2); if (c.r) g.rotate(c.r); g.scale(s, s); g.translate(-W / 2 - c.x / z, -H / 2 - c.y / z);
  }
  /** z = distance from camera at rest. 1 = focus plane, bigger = farther, <1 = foreground. */
  layer(z: number, o: LayerOpts, draw: (g: G) => void) {
    const {g} = this;
    if (z - this.cam.z <= 0.03) return;
    if (!o.blur && !o.tint) { g.save(); if (o.a !== undefined) g.globalAlpha = o.a; if (!o.fixed) this.view(g, z); draw(g); g.restore(); return; }
    const q = o.blur ? (o.blur > 5 ? 0.25 : 0.5) : 1;
    const [c, t] = once(`tmp${q}`, () => canvas(W * q, H * q));
    t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.filter = 'none'; t.clearRect(0, 0, c.width, c.height);
    t.save(); t.scale(q, q); if (!o.fixed) this.view(t, z); draw(t); t.restore();
    if (o.tint) { t.save(); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-atop'; t.globalAlpha = o.tint[1]; t.fillStyle = o.tint[0]; t.fillRect(0, 0, c.width, c.height); t.restore(); }
    g.save(); if (o.a !== undefined) g.globalAlpha = o.a;
    if (o.blur) {
      const [b, bg] = once(`tmpb${q}`, () => canvas(W * q, H * q));
      bg.clearRect(0, 0, b.width, b.height); bg.filter = `blur(${o.blur * q}px)`; bg.drawImage(c, 0, 0); bg.filter = 'none'; g.drawImage(b, 0, 0, W, H);
    } else g.drawImage(c, 0, 0);
    g.restore();
  }
  fill(col: string | CanvasGradient, op: GlobalCompositeOperation = 'source-over', a = 1) {
    const {g} = this; g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore();
  }
  vgrad(stops: [number, string][], y0 = 0, y1 = H) { const k = this.g.createLinearGradient(0, y0, 0, y1); stops.forEach(([a, c]) => k.addColorStop(a, c)); return k; }
  /** the single warm lamp: multiply falloff + a little bloom */
  lamp(x: number, y: number, r: number, inner: string, outer: string, bloom = 0) {
    const k = this.g.createRadialGradient(x, y, r * 0.08, x, y, r); k.addColorStop(0, inner); k.addColorStop(0.55, inner); k.addColorStop(1, outer);
    // mix the middle so the falloff is soft
    const m = this.g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, inner); m.addColorStop(1, outer);
    this.fill(m, 'multiply');
    if (bloom) { const b = this.g.createRadialGradient(x, y, 0, x, y, r * 0.7); b.addColorStop(0, `rgba(255,214,150,${bloom})`); b.addColorStop(1, 'rgba(255,200,120,0)'); this.fill(b, 'screen'); }
  }
  vignette(a = 0.5) {
    const k = this.g.createRadialGradient(W / 2, H * 0.46, W * 0.5, W / 2, H * 0.5, H * 0.66); k.addColorStop(0, 'rgba(14,8,4,0)'); k.addColorStop(1, `rgba(14,8,4,${a})`); this.fill(k);
  }
  /** soft round light, additive */
  glow(x: number, y: number, r: number, col: string, a: number, g = this.g) {
    const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, col); k.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }
}
/** Canvas component used by every scene */
export const Canvas: React.FC<{draw: (s: Stage) => void; twos?: number; offset?: number; grain?: number}> = ({draw, twos = 2, offset = 0, grain = 0.3}) => {
  const ref = useRef<HTMLCanvasElement>(null), f = useCurrentFrame() + offset;
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
    const s = new Stage(g, f, on(f, twos)); draw(s);
    // the print itself is paper too: grain re-registers every 3 frames
    const k = Math.floor(f / 3); s.fill(pat(g, grainTile(), 1.3, (k * 137) % 512, (k * 211) % 512) as any, 'multiply', grain);
  }, [f, draw]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0, width: W, height: H}} />;
};
