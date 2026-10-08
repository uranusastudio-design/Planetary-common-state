import {AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Backdrop} from './Backdrop';
import {Earth} from './Earth';
import {DataScene, EngineScene, OutroScene, PrinciplesScene, TaglineScene, TitleScene} from './Scenes';

export const DURATION = 840; // 28 s at 30 fps; matches scripts/make_music.py

// [from, duration] for each scene. Boundaries sit on music beats (15 frames).
const SCENES = [
  [TitleScene, 0, 150],
  [TaglineScene, 150, 150],
  [EngineScene, 300, 210],
  [DataScene, 510, 150],
  [PrinciplesScene, 660, 105],
  [OutroScene, 750, 90],
];

// Globe choreography across the whole film: keyframes of frame -> placement.
const KEYS = [0, 150, 175, 290, 320, 500, 520, 650, 665, 745, 770, 840];
const track = (frame, values) =>
  interpolate(frame, KEYS, values, {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

export const PcsIntro = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rise = spring({frame, fps, config: {damping: 30, mass: 1.4}});

  //                     title      tagline     engine      data        principles  outro
  const x = track(frame, [960, 960, 1390, 1390, 960, 960, 960, 960, 960, 960, 960, 960]);
  const y = track(frame, [410, 410, 540, 540, 560, 560, 600, 600, 540, 540, 410, 410]);
  const size = track(frame, [540, 540, 640, 640, 1000, 1000, 1100, 1100, 1200, 1200, 520, 520]);
  const opacity = track(frame, [1, 1, 1, 1, 0.22, 0.22, 0.18, 0.18, 0.1, 0.1, 1, 1]);

  return (
    <AbsoluteFill style={{backgroundColor: '#030712'}}>
      <Audio src={staticFile('music.wav')} />
      <Backdrop />
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y + (1 - rise) * 260,
          transform: 'translate(-50%, -50%)',
          opacity: opacity * Math.min(1, rise * 1.5),
        }}
      >
        <Earth size={size} frame={frame} />
      </div>
      {SCENES.map(([Scene, from, duration]) => (
        <Sequence key={from} from={from} durationInFrames={duration}>
          <Scene duration={duration} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
