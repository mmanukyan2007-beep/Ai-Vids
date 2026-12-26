import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {LINES, SCENES, SceneId, manifest} from './timing';
import {Captions, Dramatized} from './components/Captions';
import {S01Hook} from './scenes/S01Hook';
import {S02Tank} from './scenes/S02Tank';
import {S03Candy} from './scenes/S03Candy';
import {S04CoverUp} from './scenes/S04CoverUp';
import {S05Silence} from './scenes/S05Silence';
import {S06Wave} from './scenes/S06Wave';
import {S07Damage} from './scenes/S07Damage';
import {S08Stuck} from './scenes/S08Stuck';
import {S09Cost} from './scenes/S09Cost';
import {S10Blame} from './scenes/S10Blame';
import {S11Loop} from './scenes/S11Loop';
const MAP: Record<SceneId, React.FC> = {hook: S01Hook, tank: S02Tank, candy: S03Candy, coverup: S04CoverUp, silence: S05Silence, wave: S06Wave, damage: S07Damage, stuck: S08Stuck, cost: S09Cost, blame: S10Blame, loop: S11Loop};
/** music sits 12 dB lower under a voice, with short ramps. No recordings = no ducking. */
const RAMP = 8, LOW = Math.pow(10, -12 / 20);
const duck = (f: number) => LINES.reduce((m, l) => { if (!manifest[l.id]) return m; const d = f < l.from ? l.from - f : f > l.to ? f - l.to : 0; return Math.min(m, LOW + (1 - LOW) * Math.min(1, d / RAMP)); }, 1);
export const Main: React.FC = () => <AbsoluteFill style={{background: '#1E1B18'}}>
  {(Object.keys(SCENES) as SceneId[]).map((k) => { const X = MAP[k]; const [a, b] = SCENES[k]; return <Sequence key={k} from={a} durationInFrames={b - a} name={k}><X /></Sequence>; })}
  <Audio src={staticFile('audio/music.wav')} volume={(f) => 0.62 * duck(f)} />
  <Audio src={staticFile('audio/sfx.wav')} volume={(f) => 0.8 * (1 - 0.35 * (1 - duck(f)))} />
  {LINES.filter((l) => manifest[l.id]).map((l) => <Sequence key={l.id} from={l.from} name={l.id}><Audio src={staticFile(`voice/processed/${l.id}.wav`)} /></Sequence>)}
  <Captions /><Dramatized />
</AbsoluteFill>;
