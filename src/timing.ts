/**
 * THE one place for scene times, dialogue and caption times. All values are frames at 30fps.
 * When recordings are added (npm run voices), src/voice-manifest.json supplies real durations and
 * every word, caption, mouth and voice-triggered action below re-times itself to the recording.
 */
import manifestJson from './voice-manifest.json';

export type Who = 'NARRATOR' | 'GIRL' | 'WORKER' | 'BOSS';
interface Voice {frames: number; env: number[]; words?: [number, number][]}
export const manifest = manifestJson as unknown as Record<string, Voice>;

export const SCENES = {
  hook: [0, 150], tank: [150, 300], candy: [300, 390], coverup: [390, 630], silence: [630, 825],
  wave: [825, 960], damage: [960, 1080], stuck: [1080, 1215], cost: [1215, 1365], blame: [1365, 1560], loop: [1560, 1800],
} as const satisfies Record<string, readonly [number, number]>;
export type SceneId = keyof typeof SCENES;

interface LineSrc {id: string; who: Who; at: number; planned: number; text: string; /** caption phrases, *key word* in red, / = line break */ cap: string[]; direction: string}
/** `planned` is the estimated read length, used only until a recording exists. */
const SRC: LineSrc[] = [
  {id: '01-narrator', who: 'NARRATOR', at: 0, planned: 61, text: 'This wave killed 21 people.', cap: ['This *wave* / killed', '*21* people.'], direction: 'Straight in, no warm-up. Low, certain, close to the mic.'},
  {id: '02-narrator', who: 'NARRATOR', at: 65, planned: 87, text: "It wasn't water. And the warnings were painted over.", cap: ["It *wasn't* / water.", 'And the / *warnings*', 'were *painted* / over.'], direction: 'Let the pitch fall on "water". Then lean in, like a secret.'},
  {id: '03-narrator', who: 'NARRATOR', at: 150, planned: 160, text: 'This tank held 2.3 million gallons of molasses, right beside a crowded neighborhood.', cap: ['This *tank* held', '2.3 *million* / gallons', 'of *molasses,*', 'right *beside* / a crowded', '*neighborhood.*'], direction: 'Warm, telling a secret. Slight weight on "million" and "crowded".'},
  {id: '04-narrator', who: 'NARRATOR', at: 304, planned: 40, text: 'It leaked from the start.', cap: ['It *leaked* / from the start.'], direction: 'Dry and simple. A small shrug in the voice.'},
  {id: '05-girl', who: 'GIRL', at: 351, planned: 24, text: 'Free candy!', cap: ['Free *candy!*'], direction: 'Delighted, a little out of breath. Real, not cute or squeaky.'},
  {id: '06-worker', who: 'WORKER', at: 396, planned: 50, text: "Boss, she's leaking again.", cap: ["Boss, she's / *leaking* again."], direction: 'Tired, worried, low and dry. He has said this before.'},
  {id: '07-boss', who: 'BOSS', at: 455, planned: 40, text: 'Then paint it brown.', cap: ['Then *paint* / it brown.'], direction: 'Bored, clipped, checking his watch. Annoyed, not evil.'},
  {id: '08-narrator', who: 'NARRATOR', at: 502, planned: 122, text: "So they did. The leaks were still there. You just couldn't see them.", cap: ['So they *did.*', 'The *leaks* / were still there.', "You just *couldn't* / see them."], direction: 'Dry. Beat after "did". Drop the pitch on "see them".'},
  {id: '09-narrator', who: 'NARRATOR', at: 636, planned: 78, text: 'January 15th. Lunchtime.', cap: ['January *15th.*', '*Lunchtime.*'], direction: 'Almost a whisper. Leave a gap between the two sentences.'},
  {id: '10-worker', who: 'WORKER', at: 714, planned: 28, text: 'You hear that?', cap: ['You *hear* that?'], direction: 'He stops chewing first. Quiet, uneasy, to nobody in particular.'},
  {id: '11-narrator', who: 'NARRATOR', at: 830, planned: 133, text: 'A wave up to 25 feet high, moving about 35 miles an hour.', cap: ['A wave up to', '*25* feet high,', 'moving *about*', '*35* miles / an hour.'], direction: 'Steady and a little faster. Never excited.'},
  {id: '12-narrator', who: 'NARRATOR', at: 966, planned: 110, text: 'It crushed buildings. It bent the steel of the elevated railway.', cap: ['It *crushed* / buildings.', 'It bent / the *steel*', 'of the *elevated* / railway.'], direction: 'Calm. Two separate facts, with a breath between them.'},
  {id: '13-narrator', who: 'NARRATOR', at: 1090, planned: 120, text: 'Then the cold syrup thickened, and held people where they fell.', cap: ['Then the / *cold* syrup', '*thickened,*', 'and *held* people', 'where they *fell.*'], direction: 'Slower. Let every word stick a little.'},
  {id: '14-narrator', who: 'NARRATOR', at: 1232, planned: 108, text: '21 dead. About 150 hurt.', cap: ['21 dead.', 'About 150 hurt.'], direction: 'Soft, no drama. A full second between the sentences.'},
  {id: '15-boss', who: 'BOSS', at: 1369, planned: 32, text: 'It was a bomb!', cap: ['It was a *bomb!*'], direction: 'Too loud, higher and faster than line 7. Nervous.'},
  {id: '16-narrator', who: 'NARRATOR', at: 1409, planned: 146, text: 'The company blamed a bomb. The victims took them to court, and won.', cap: ['The company / *blamed* a bomb.', 'The *victims* / took them', 'to *court,*', 'and *won.*'], direction: 'Firm. Small pause before "and won". Pitch falls on "won".'},
  {id: '17-narrator', who: 'NARRATOR', at: 1566, planned: 164, text: 'For years, people swore that on hot days, Boston still smelled sweet.', cap: ['For *years,*', 'people *swore* / that on hot days,', 'Boston still / smelled *sweet.*'], direction: 'Warm, a little haunted. The last word nearly disappears.'},
];

const NUM: Record<string, number> = {'1919': 4, '21': 3, '2.3': 3, '15th': 2, '25': 3, '35': 3, '150': 5};
const syl = (w: string) => { const k = w.replace(/[^\w.]/g, '').replace(/\.$/, ''); return NUM[k] ?? Math.max(1, (k.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) ?? []).length); };

export interface Word {w: string; from: number; to: number; key: boolean; br: boolean}
export interface Line {id: string; who: Who; from: number; to: number; text: string; direction: string; words: Word[]; phrases: {from: number; to: number; words: Word[]}[]}
/** hand-set pauses after a word, in relative syllables */
const pauseAfter = (w: string, id: string) => (id === '14-narrator' ? (/dead\./.test(w) ? 4.5 : 0.6) : id === '09-narrator' && /15th/.test(w) ? 3 : /[.!?]$/.test(w) && !/^\d+\.\d/.test(w) ? 2.2 : /,$/.test(w) ? 1.1 : 0.12);

let floor = 0;
export const LINES: Line[] = SRC.map((s) => {
  const v = manifest[s.id], from = Math.max(s.at, floor), len = v?.frames ?? s.planned;
  floor = v ? from + len + 2 : 0;
  const raw = s.cap.map((c) => c.split(/\s+/));
  const flat: Word[] = [];
  const phr = raw.map((toks) => { let br = false; const ws: Word[] = []; for (const k of toks) { if (k === '/') { br = true; continue; } const w: Word = {w: k.replace(/\*/g, ''), key: k.includes('*'), br, from: 0, to: 0}; br = false; ws.push(w); flat.push(w); } return ws; });
  const wt = flat.map((w) => syl(w.w) + 0.35), ps = flat.map((w, i) => (i === flat.length - 1 ? 0 : pauseAfter(w.w, s.id)));
  // with a recording: spread the words over the frames that actually contain voice, so real pauses land in real places
  if (v && !v.words) {
    const voiced = v.env.map((e, i) => (e >= 0.06 ? i : -1)).filter((i) => i >= 0), W = wt.reduce((a, b) => a + b, 0); let c = 0;
    if (voiced.length > flat.length) v.words = wt.map((w) => { const a = voiced[Math.min(voiced.length - 1, Math.floor((c / W) * voiced.length))]; c += w; return [a, voiced[Math.min(voiced.length - 1, Math.ceil((c / W) * voiced.length) - 1)] + 1] as [number, number]; });
  }
  const sum = [...wt, ...ps].reduce((a, b) => a + b, 0); let u = 0;
  flat.forEach((w, i) => {
    if (v?.words?.[i]) { w.from = from + v.words[i][0]; w.to = from + v.words[i][1]; return; }
    w.from = Math.round(from + (u / sum) * len); u += wt[i]; w.to = Math.round(from + (u / sum) * len); u += ps[i];
  });
  const to = from + len;
  return {id: s.id, who: s.who, from, to, text: s.text, direction: s.direction, words: flat,
    phrases: phr.map((ws, i) => ({from: ws[0].from, to: i < phr.length - 1 ? phr[i + 1][0].from : to + (s.who === 'NARRATOR' ? 6 : 4), words: ws}))};
});
export const lineOf = (n: number) => LINES[n - 1];
/** frame a given word starts on: scene actions hang off this */
export const wordAt = (n: number, w: string) => (LINES[n - 1].words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9']/g, '') === w) ?? LINES[n - 1].words[0]).from;

/** action cues (frames) shared by picture and sound */
export const CUE = {
  hit1: wordAt(1, 'killed'), hit2: wordAt(1, '21'), reveal: wordAt(2, "wasn't") - 1, leaks: wordAt(2, 'and') - 2, paint: wordAt(2, 'painted') - 3,
  pullBack: 150, popUp: 176,
  dropSwell: 300, dropSnap: 330, dropLand: 341, groan1: 373,
  brush: wordAt(7, 'brown') + 4, wipe: wordAt(7, 'brown') + 12, dripThrough: 584,
  groan2: 566, tremble: 700, groan3: 703, hush: lineOf(10).to + 2, rivet1: 775, rivet2: 784, rivetMany: 792, split: 802, fillBrown: 820,
  ruler: wordAt(11, '25') - 5,
  crush: wordAt(12, 'crushed'), bend: wordAt(12, 'bent') + 2, elStart: 1012, trainStop: 1062,
  lanterns: 1220, lanternEnd: 1338,
  courtPull: lineOf(15).to + 1, gavel: wordAt(16, 'won'),
  womanStop: 1604, sniff: 1622, lookDown: 1668, dropRise: 1690, pushIn: 1704, fillAmber: 1762, open: 1772,
  dramatizedFrom: 394, dramatizedTo: 454,
};
