// node scripts/render.mjs [outfile] [from-to]
import {renderMedia, selectComposition} from '@remotion/renderer';
import os from 'node:os';
import {browserExecutable, chromiumOptions, makeBundle} from './common.mjs';
const [out = 'out/molasses-flood.mp4', range] = process.argv.slice(2), opt = {browserExecutable, chromiumOptions, logLevel: 'error'};
const serveUrl = await makeBundle(), composition = await selectComposition({serveUrl, id: 'MolassesFlood', ...opt}); let last = -1; const t0 = Date.now();
await renderMedia({serveUrl, composition, codec: 'h264', crf: 21, pixelFormat: 'yuv420p', imageFormat: 'jpeg', jpegQuality: 95, colorSpace: 'bt709', audioBitrate: '256k', concurrency: Math.max(1, os.cpus().length), outputLocation: out, frameRange: range ? range.split('-').map(Number) : null, ...opt,
  onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p > last) { last = p; console.log(`${p * 10}%  ${((Date.now() - t0) / 1000).toFixed(0)}s`); } }});
console.log('done', out);
