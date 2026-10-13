import {Composition, registerRoot} from 'remotion';
import {ColdOpen} from './ColdOpen';
import {S1Rough} from './S1Rough';
import {COLD_OPEN_DURATION, FPS} from './content';
import {S1_DURATION} from './s1content';

const Root = () => (
  <>
    <Composition id="ColdOpen" component={ColdOpen} durationInFrames={COLD_OPEN_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S1Rough" component={S1Rough} durationInFrames={S1_DURATION} fps={FPS} width={1920} height={1080} />
  </>
);

registerRoot(Root);
