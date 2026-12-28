import React from 'react';
import {Composition, continueRender, delayRender, staticFile} from 'remotion';
import {FPS, H, TOTAL, W} from './lib/palette';
import {Main} from './Main';
import {Avatar} from './scenes/Avatar';
import {Sheet} from './scenes/Sheet';

const wait = delayRender('font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')}) format('woff2')`).load().then((f) => { (document.fonts as any).add(f); continueRender(wait); });
export const Root: React.FC = () => <>
  <Composition id="MolassesFlood" component={Main} width={W} height={H} fps={FPS} durationInFrames={TOTAL} />
  <Composition id="Sheet" component={Sheet} width={W} height={H} fps={FPS} durationInFrames={200} /><Composition id="Avatar" component={Avatar} width={1080} height={1920} fps={30} durationInFrames={3} />
</>;
