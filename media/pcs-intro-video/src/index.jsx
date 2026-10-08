import {Composition, registerRoot} from 'remotion';
import {PcsIntro, DURATION} from './PcsIntro';

const Root = () => (
  <Composition
    id="PcsIntro"
    component={PcsIntro}
    durationInFrames={DURATION}
    fps={30}
    width={1920}
    height={1080}
  />
);

registerRoot(Root);
