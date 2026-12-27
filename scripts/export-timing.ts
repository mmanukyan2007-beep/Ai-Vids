import fs from 'node:fs';
import {CUE, LINES, SCENES} from '../src/timing';
import {hash, lerp} from '../src/lib/math';
const order = Array.from({length: 21}, (_, i) => i).sort((a, b) => hash(a * 17 + 3) - hash(b * 17 + 3));
const lights = order.map((_, k) => Math.round(lerp(CUE.lanterns, CUE.lanternEnd, k / 20)));
fs.mkdirSync('.cache', {recursive: true});
fs.writeFileSync('.cache/timing.json', JSON.stringify({CUE, SCENES, lights, lines: LINES.map(({id, from, to, words}) => ({id, from, to, words: words.map((w) => w.w)}))}));
