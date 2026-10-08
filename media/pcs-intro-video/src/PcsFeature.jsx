import '@fontsource/noto-sans-tc/400.css';
import '@fontsource/noto-sans-tc/700.css';
import '@fontsource/noto-sans-tc/900.css';
import '@fontsource/noto-serif-tc/900.css';
import {AbsoluteFill, Audio, Easing, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';
import * as CONTENT from './content';
import {Backdrop} from './Backdrop';
import {RealEarth} from './RealEarth';
import {SCENE_COMPONENTS} from './FeatureScenes';

const {PALETTES, SCENES} = CONTENT;
export {FEATURE_DURATION} from './content';

// Fontsource splits CJK fonts into unicode-range subsets that load lazily.
// Load every subset used on screen before any frame is captured.
const ALL_TEXT = JSON.stringify(CONTENT) + '比較涵蓋度與可重現性狀態只由現有的投影計算：第四章研究紀律';
const fontHandle = delayRender('Loading Noto TC subsets');
Promise.all(
  [
    '400 40px "Noto Sans TC"',
    '700 40px "Noto Sans TC"',
    '900 40px "Noto Sans TC"',
    '900 40px "Noto Serif TC"',
  ].map((f) => document.fonts.load(f, ALL_TEXT)),
)
  .then(() => document.fonts.ready)
  .then(() => continueRender(fontHandle));

const T = 30; // cross-fade length between scenes (frames)

// Weight of scene i at `frame`: 1 inside, ramps over T frames into the next scene.
const weight = (s, frame) =>
  interpolate(frame, [s.from - T, s.from, s.from + s.dur - T, s.from + s.dur], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

// Globe placement eased between consecutive scenes.
const globeAt = (frame) => {
  const keys = [];
  const vals = [];
  SCENES.forEach((s) => {
    keys.push(s.from, s.from + s.dur - T);
    vals.push(s.globe, s.globe);
  });
  const pick = (k) =>
    interpolate(frame, keys, vals.map((v) => v[k]), {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const hue = interpolate(frame, keys, SCENES.flatMap((s) => [PALETTES[s.pal].hue, PALETTES[s.pal].hue]), {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return {x: pick(0), y: pick(1), size: pick(2), opacity: pick(3), hue};
};

// Slow-moving aurora blobs in the scene palette.
const Aurora = ({pal, frame}) => {
  const blob = (color, x, y, r) => `radial-gradient(circle at ${x}% ${y}%, ${color}55 0%, ${color}22 ${r * 0.5}%, transparent ${r}%)`;
  const t = frame / 90;
  return (
    <AbsoluteFill
      style={{
        background: [
          blob(pal.a, 18 + 8 * Math.sin(t), 22 + 6 * Math.cos(t * 0.8), 45),
          blob(pal.b, 82 + 6 * Math.cos(t * 0.7), 30 + 8 * Math.sin(t * 0.9), 42),
          blob(pal.c, 55 + 10 * Math.sin(t * 0.5), 92 + 4 * Math.cos(t), 50),
        ].join(','),
        mixBlendMode: 'screen',
      }}
    />
  );
};

// Atmosphere glow takes the accent colour of whichever scene dominates.
const atmoAt = (frame) => {
  let best = SCENES[0];
  let bw = -1;
  for (const s of SCENES) {
    const w = weight(s, frame);
    if (w > bw) {
      bw = w;
      best = s;
    }
  }
  return PALETTES[best.pal].a;
};

export const PcsFeature = () => {
  const frame = useCurrentFrame();
  const g = globeAt(frame);
  return (
    <AbsoluteFill style={{backgroundColor: '#030712'}}>
      <Audio src={staticFile('music-feature.wav')} />
      <Backdrop />
      {SCENES.map((s, i) => {
        const w = weight(s, frame);
        return w > 0 ? (
          <AbsoluteFill key={i} style={{opacity: w}}>
            <Aurora pal={PALETTES[s.pal]} frame={frame} />
          </AbsoluteFill>
        ) : null;
      })}
      <div
        style={{
          position: 'absolute',
          left: g.x,
          top: g.y + interpolate(frame, [0, 60], [240, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}),
          transform: 'translate(-50%, -50%)',
          opacity: g.opacity * interpolate(frame, [0, 40], [0, 1], {extrapolateRight: 'clamp'}),
        }}
      >
        <RealEarth size={g.size} frame={frame} atmo={atmoAt(frame)} />
      </div>
      {SCENES.map((s, i) => {
        const Scene = SCENE_COMPONENTS[s.id];
        return (
          <Sequence key={i} from={s.from} durationInFrames={s.dur}>
            <Scene dur={s.dur} pal={PALETTES[s.pal]} scene={s} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
