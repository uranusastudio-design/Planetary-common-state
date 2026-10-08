import {Composition, registerRoot} from 'remotion';
import {PcsIntro, DURATION} from './PcsIntro';
import {PcsFeature, FEATURE_DURATION} from './PcsFeature';
import {Mascot, MASCOT_LOOP} from './Mascot';

const Root = () => (
  <>
    <Composition
      id="PcsIntro"
      component={PcsIntro}
      durationInFrames={DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="PcsFeature"
      component={PcsFeature}
      durationInFrames={FEATURE_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition id="Mascot" component={Mascot} durationInFrames={MASCOT_LOOP} fps={30} width={512} height={512} />
  </>
);

registerRoot(Root);
