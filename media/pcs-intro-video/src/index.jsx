import {Composition, registerRoot} from 'remotion';
import {PcsIntro, DURATION} from './PcsIntro';
import {PcsFeature, FEATURE_DURATION} from './PcsFeature';
import {Mascot, MASCOT_ACTIONS} from './Mascot';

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
    {Object.entries(MASCOT_ACTIONS).map(([action, frames]) => (
      <Composition
        key={action}
        id={`Mascot-${action}`}
        component={Mascot}
        defaultProps={{action}}
        durationInFrames={frames}
        fps={30}
        width={512}
        height={640}
      />
    ))}
  </>
);

registerRoot(Root);
