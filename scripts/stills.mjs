// node scripts/stills.mjs <outDir> [comp] <frames,comma,separated> [scale]
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import {browserExecutable, chromiumOptions, makeBundle} from './common.mjs';
const [out = 'out/stills', comp = 'MolassesFlood', fr, scale = '0.5'] = process.argv.slice(2);
const {SCENES} = fr ? {} : await import('tsx/esm/api').then((m) => m.tsImport('../src/timing.ts', import.meta.url));
const frames = fr ? fr.split(',').map(Number) : Object.values(SCENES).flatMap(([a, b]) => [0.12, 0.5, 0.88].map((u) => Math.round(a + (b - a) * u)));
fs.mkdirSync(out, {recursive: true});
const serveUrl = await makeBundle(), opt = {browserExecutable, chromiumOptions, logLevel: 'error'};
const N = Math.min(3, frames.length); let i = 0; const t0 = Date.now();
await Promise.all(Array.from({length: N}, async () => { const b = await openBrowser('chrome', opt); const composition = await selectComposition({serveUrl, id: comp, puppeteerInstance: b, ...opt}); while (i < frames.length) { const frame = frames[i++]; await renderStill({serveUrl, composition, frame, scale: Number(scale), output: `${out}/f${String(frame).padStart(4, '0')}.png`, puppeteerInstance: b, overwrite: true, ...opt}); } await b.close({silent: true}); }));
console.log(`${frames.length} stills in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${out}`);
