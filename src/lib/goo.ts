/**
 * THE MOLASSES. Any white shape drawn into a mask becomes one thick, glossy body:
 * blur+threshold welds shapes together with rounded edges, a dome height comes from a wide blur,
 * slow folds from domain-warped sines, then three tones + a hard amber highlight.
 */
import {H, W} from './palette';
import {G, canvas, once} from './paper';
import {Pt, TAU, clamp, hash, lerp, noise} from './math';

const VS = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;
uniform sampler2D uE,uD;uniform float t,scale,reveal,revX,horizon,fold,glint,amber,bright;uniform vec2 flow,light,off;uniform float ang,zoom;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float folds(vec2 p){
  p=rot(p,ang);p.x*=.42;                       // stretched ropes lying across the flow
  vec2 q=p;float a=1.;
  for(int i=0;i<5;i++){q+=a*.62*vec2(sin(q.y*1.7+t*.55+float(i)*1.9),cos(q.x*1.35-t*.4+float(i)*2.3));a*=.72;q=rot(q,.55);}
  float r=.5+.5*sin(q.y*2.6+q.x*.7);
  float s=.5+.5*sin(q.x*1.6-q.y*1.1+1.7);
  return r*r*(3.-2.*r)*.72+s*.38;
}
vec2 plane(vec2 px){
  if(horizon<0.)return (px-off)/zoom*scale;
  float d=max(px.y-horizon,4.);                 // lying on the ground, receding
  return vec2((px.x-540.)/d*2.2,420./d*2.4)*scale*420.+off*scale;
}
float ht(vec2 px){
  vec2 uv=vec2(px.x/1080.,1.-px.y/1920.);
  vec2 q=vec2(3.2/1080.,3.2/1920.);
  float e=(texture2D(uE,uv).a*2.+texture2D(uE,uv+vec2(q.x,0.)).a+texture2D(uE,uv-vec2(q.x,0.)).a+texture2D(uE,uv+vec2(0.,q.y)).a+texture2D(uE,uv-vec2(0.,q.y)).a)/6.,d=(texture2D(uD,uv+q*2.).a+texture2D(uD,uv-q*2.).a+texture2D(uD,uv+vec2(q.x,-q.y)*2.).a+texture2D(uD,uv-vec2(q.x,-q.y)*2.).a)*.25;
  float dome=sqrt(clamp((e-.42)*1.75,0.,1.));
  float body=smoothstep(.15,1.,d);
  return dome*30.+body*70.+folds(plane(px)-flow*t)*fold*(.18+.82*body)*dome;
}
void main(){
  vec2 px=vec2(v.x*1080.,(1.-v.y)*1920.);
  float e=texture2D(uE,v).a,d=texture2D(uD,v).a;
  float al=smoothstep(.46,.54,e);
  if(al<=.002){gl_FragColor=vec4(0.);return;}
  float k=3.5;float hx=ht(px+vec2(k,0.))-ht(px-vec2(k,0.)),hy=ht(px+vec2(0.,k))-ht(px-vec2(0.,k));
  vec3 n=normalize(vec3(-hx/(2.*k),-hy/(2.*k),1.));
  vec3 L=normalize(vec3(light,.62));
  float dif=clamp(dot(n,L),0.,1.);
  vec3 dark=vec3(.180,.078,.024),mid=vec3(.353,.165,.047),shine=vec3(.788,.510,.169);
  float body=smoothstep(.2,1.,d);
  vec3 c=mix(dark*.62,dark,smoothstep(.0,.45,dif));
  c=mix(c,mid,smoothstep(.5,.97,dif)*.85);
  // thin syrup lets light through
  float thin=(1.-body)*smoothstep(.5,.75,e);c=mix(c,mix(mid,shine,.45),thin*amber);
  // reflections: one broad soft box, one hard sliver
  vec3 R=reflect(vec3(0.,0.,-1.),n);
  float box=smoothstep(.34,.44,dot(R.xy,normalize(light)))*(1.-smoothstep(.60,.74,dot(R.xy,normalize(light))));
  vec3 Hh=normalize(L+vec3(0.,0.,1.));float sp=pow(clamp(dot(n,Hh),0.,1.),90.);
  float slide=.35+.65*pow(.5+.5*sin((px.x*.6+px.y)*.0042-glint),3.);
  c+=shine*box*.36*slide*bright;c=mix(c,shine,clamp(sp*1.25*slide*bright,0.,1.));
  c+=vec3(.55,.36,.16)*pow(sp,4.)*slide*bright;
  // fresnel-ish dark lip then warm rim
  float rim=smoothstep(.50,.56,e)*(1.-smoothstep(.60,.80,e));c=mix(c,c*.45,rim*.55*(1.-clamp(dot(n.xy,L.xy)*2.,0.,1.)));
  // before the reveal: almost black, only a colourless side-light on the ridges
  float ln=clamp(dot(c,vec3(.4,.5,.2)),0.,1.);
  float edge=smoothstep(.45,1.,clamp(dot(n.xy,vec2(-.85,-.5)),0.,1.));
  vec3 night=vec3(.020,.019,.018)+vec3(.62,.60,.55)*edge*.30+vec3(.75,.73,.68)*pow(sp,1.5)*.30+vec3(ln)*.10;
  float rv=smoothstep(-160.,160.,revX-(px.x+px.y*.35+90.*sin(px.y*.004)));
  float band=exp(-pow((revX-(px.x+px.y*.35))/210.,2.))*step(-9000.,revX);
  vec3 lit=c*(1.+band*.9)+shine*band*.16;
  c=mix(night,lit,mix(rv,1.,reveal));
  gl_FragColor=vec4(c*al,al);
}`;

const SX = 0.5;
export interface GooOpts {
  t: number; /** seconds */ scale?: number; flow?: Pt; ang?: number; light?: Pt; fold?: number; glint?: number; reveal?: number; revX?: number;
  horizon?: number; amber?: number; bright?: number; off?: Pt; zoom?: number; soft?: number; dome?: number;
}
const gl0 = () => once('gl', () => {
  const RW = 810, RH = 1440, [c] = [document.createElement('canvas')]; c.width = RW; c.height = RH;
  const gl = c.getContext('webgl', {premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false})!;
  if (!gl) throw new Error('WebGL is required for the molasses (render with --gl=swangle)');
  const sh = (ty: number, s: string) => { const o = gl.createShader(ty)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)!); return o; };
  const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const tex = [0, 1].map((i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; });
  gl.uniform1i(gl.getUniformLocation(p, 'uE'), 0); gl.uniform1i(gl.getUniformLocation(p, 'uD'), 1); gl.viewport(0, 0, RW, RH);
  const loc = new Map<string, WebGLUniformLocation | null>(); const U = (n: string) => { if (!loc.has(n)) loc.set(n, gl.getUniformLocation(p, n)); return loc.get(n)!; };
  return {c, gl, tex, U};
});
/** mask is drawn in full 1080x1920 coordinates; fill with solid white. Returns a canvas to draw at 0,0,W,H. */
export const goo = (draw: (m: G) => void, o: GooOpts): HTMLCanvasElement => {
  const pad = 170; // so blurs don't fade at the frame edge
  const [mc, m] = once('goom', () => canvas((W + pad * 2) * SX, (H + pad * 2) * SX)), [ec, e] = once('gooe', () => canvas(W * SX, H * SX)), [dc, d] = once('good', () => canvas(W * 0.25, H * 0.25));
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, mc.width, mc.height); m.scale(SX, SX); m.translate(pad, pad);
  m.fillStyle = m.strokeStyle = '#fff'; m.lineCap = m.lineJoin = 'round'; m.save(); draw(m); m.restore();
  e.clearRect(0, 0, ec.width, ec.height); e.filter = `blur(${(o.soft ?? 7) * SX}px)`; e.drawImage(mc, -pad * SX, -pad * SX); e.filter = 'none';
  d.clearRect(0, 0, dc.width, dc.height); d.filter = `blur(${(o.dome ?? 38) * 0.25}px)`; d.drawImage(mc, -pad * 0.25, -pad * 0.25, (W + pad * 2) * 0.25, (H + pad * 2) * 0.25); d.filter = 'none';
  const {c, gl, tex, U} = gl0();
  [ec, dc].forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); });
  const u = (n: string, v: number) => gl.uniform1f(U(n), v), v2 = (n: string, v: Pt) => gl.uniform2f(U(n), v[0], v[1]);
  u('t', o.t); u('scale', (o.scale ?? 1) / 150); u('reveal', o.reveal ?? 1); u('revX', o.revX ?? -9999); u('horizon', o.horizon ?? -1); u('fold', o.fold ?? 60); u('glint', o.glint ?? o.t * 1.6);
  u('amber', o.amber ?? 0.8); u('bright', o.bright ?? 1); u('ang', o.ang ?? 0); u('zoom', o.zoom ?? 1); v2('flow', o.flow ?? [0, 0]); v2('light', o.light ?? [-0.5, -0.65]); v2('off', o.off ?? [0, 0]);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  return c;
};
export const pour = (g: G, c: HTMLCanvasElement) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0, W, H); g.restore(); };
/** soft shadow the syrup throws on the paper behind it */
export const gooShadow = (g: G, draw: (m: G) => void, dx = 14, dy = 18, blur = 20, a = 0.45) => {
  const [c, m] = once('goosh', () => canvas(W / 4, H / 4)), [c2, m2] = once('goosh2', () => canvas(W / 4, H / 4));
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, c.width, c.height); m.scale(0.25, 0.25); m.fillStyle = m.strokeStyle = '#120b06'; m.lineCap = m.lineJoin = 'round'; m.save(); draw(m); m.restore();
  m2.clearRect(0, 0, c.width, c.height); m2.filter = `blur(${blur / 4}px)`; m2.drawImage(c, 0, 0); m2.filter = 'none';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.globalCompositeOperation = 'multiply'; g.drawImage(c2, dx, dy, W, H); g.restore();
};
/** sink an object: repaint the syrup over its lower part through a wavy clip */
export const submerge = (g: G, gc: HTMLCanvasElement, clip: Pt[]) => {
  g.save(); g.beginPath(); clip.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); pour(g, gc); g.restore();
};

// ---------- mask shapes ----------
export const blob = (m: G, x: number, y: number, rx: number, ry = rx, r = 0) => { m.beginPath(); m.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, TAU); m.fill(); };
/** hanging drip: neck of width w0 thinning toward the middle, bulb at the end */
export const drip = (m: G, x: number, y: number, len: number, w: number, bulb: number, neck = 0.5) => {
  if (len <= 0) return; const yb = y + len;
  m.beginPath(); m.moveTo(x - w, y - 4);
  m.bezierCurveTo(x - w * 0.5, y + len * 0.12, x - w * neck * 0.5, y + len * 0.35, x - w * neck * 0.5, yb - bulb * 1.7);
  m.bezierCurveTo(x - w * neck * 0.5, yb - bulb, x - bulb, yb - bulb * 0.7, x - bulb, yb);
  m.arc(x, yb, bulb, Math.PI, 0, true);
  m.bezierCurveTo(x + bulb, yb - bulb * 0.7, x + w * neck * 0.5, yb - bulb, x + w * neck * 0.5, yb - bulb * 1.7);
  m.bezierCurveTo(x + w * neck * 0.5, y + len * 0.35, x + w * 0.5, y + len * 0.12, x + w, y - 4); m.closePath(); m.fill();
};
/** full life of a drip on a loop: swell, stretch, thin in the middle, snap, fall. p = 0..1 */
export const dripCycle = (m: G, x: number, y: number, p: number, L: number, w: number, fallTo = 900) => {
  if (p < 0.62) { const u = p / 0.62, s = u * u * (3 - 2 * u); drip(m, x, y, 6 + L * s * s, w, w * (0.4 + 0.42 * Math.min(1, u * 1.6)), lerp(1, 0.2, s)); }
  else {
    const u = (p - 0.62) / 0.38, up = Math.pow(1 - clamp(u * 3), 2); // thread recoils up...
    drip(m, x, y, 6 + L * 0.42 * up, w * lerp(0.75, 1, u), w * 0.16 + w * 0.2 * u, 0.3);
    const fy = y + L + fallTo * u * u, st = clamp(1 - u * 2.4); // ...bead falls with a tail
    blob(m, x, fy, w * 0.72, w * (0.82 + 0.2 * u)); if (st > 0) { m.beginPath(); m.moveTo(x - w * 0.55, fy - w * 0.3); m.quadraticCurveTo(x, fy - w - L * 0.4 * st, x, fy - w - L * 0.45 * st); m.quadraticCurveTo(x, fy - w, x + w * 0.55, fy - w * 0.3); m.fill(); }
  }
};
/** lumpy, slowly breathing outline between two x positions; returns y */
export const lobes = (x: number, t: number, seed: number, amp: number, wl = 260) =>
  (Math.abs(Math.sin((x / wl) * Math.PI + noise(x / wl / 1.7 + t * 0.12, seed) * 1.2 + seed)) * -0.75 + noise(x / (wl * 1.9) - t * 0.18, seed + 3) * 0.6) * amp;
export const rnd = hash;
