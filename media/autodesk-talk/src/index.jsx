import {Composition, registerRoot} from 'remotion';
import {ColdOpen} from './ColdOpen';
import {S1Rough} from './S1Rough';
import {COLD_OPEN_DURATION, FPS} from './content';
import {S1_DURATION} from './s1content';
import {S2Rough} from './S2Rough';
import {S2_DURATION} from './s2content';
import {S3Rough, S3RoughV2} from './S3Rough';
import {S3_DURATION, S3V2_DURATION} from './s3content';
import {S4Rough} from './S4Rough';
import {S4_DURATION} from './s4content';
import {S5to7} from './S5to7';
import {S5TO7_DURATION} from './s5to7content';

const Root = () => (
  <>
    <Composition id="ColdOpen" component={ColdOpen} durationInFrames={COLD_OPEN_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S5to7Rough" component={S5to7} durationInFrames={S5TO7_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S4Rough" component={S4Rough} durationInFrames={S4_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S3RoughV2" component={S3RoughV2} durationInFrames={S3V2_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S3Rough" component={S3Rough} durationInFrames={S3_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S2Rough" component={S2Rough} durationInFrames={S2_DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="S1Rough" component={S1Rough} durationInFrames={S1_DURATION} fps={FPS} width={1920} height={1080} />
  </>
);

registerRoot(Root);
