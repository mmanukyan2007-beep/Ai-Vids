// node scripts/avatar.mjs — profile picture options, 1080x1080, into out/avatar
import {renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {browserExecutable, chromiumOptions, makeBundle} from './common.mjs';
const opt = {browserExecutable, chromiumOptions, logLevel: 'error'}, out = 'out/avatar'; fs.mkdirSync(out, {recursive: true});
const serveUrl = await makeBundle(), composition = await selectComposition({serveUrl, id: 'Avatar', ...opt});
for (const [frame, name] of [[0, 'syrup'], [1, 'night'], [2, 'lantern']]) { const p = `${out}/${name}-full.png`; await renderStill({serveUrl, composition, frame, output: p, overwrite: true, ...opt}); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', p, '-vf', 'crop=1080:1080:0:420', `${out}/${name}.png`]); fs.unlinkSync(p); }
console.log('done');
