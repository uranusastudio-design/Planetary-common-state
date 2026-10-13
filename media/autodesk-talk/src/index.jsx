import {Composition, registerRoot} from 'remotion';
import {ColdOpen} from './ColdOpen';
import {COLD_OPEN_DURATION, FPS} from './content';

const Root = () => (
  <Composition id="ColdOpen" component={ColdOpen} durationInFrames={COLD_OPEN_DURATION} fps={FPS} width={1920} height={1080} />
);

registerRoot(Root);
