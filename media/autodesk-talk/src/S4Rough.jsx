import {AbsoluteFill, Sequence, interpolate, useCurrentFrame} from 'remotion';
import {Clip, Slate, Subtitles} from './S1Rough';
import {AT, BOUNDARIES, CLIPS, FPS, LABELS, LEAN_LOG, SEGMENTS} from './s4content';

const BG = '#05070d';
const INK = '#e8eef7';
const DIM = '#8b98ab';
const ACCENT = '#7dd3fc';
const WARN = '#fbbf24';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const MONO = 'Menlo, "SF Mono", Consolas, monospace';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const sec = (n) => Math.round(n * FPS);

const Tag = ({children, top = 70, left = 40, color = ACCENT, size = 22}) => (
  <div style={{position: 'absolute', top, left, maxWidth: 1500, fontFamily: SANS, fontSize: size, color: INK, letterSpacing: 0.5,
    padding: '8px 14px', background: 'rgba(0,0,0,0.78)', border: `1px solid ${color}`, borderRadius: 4}}>{children}</div>
);

// A window [a, b) of a take, stretched or squeezed to fill `dur` frames.
const Take = ({src, a, b, dur}) => <Clip src={src} from={a} dur={dur} rate={(b - a) / (dur / FPS)} />;

// Shows `children` while the take's own clock is inside [a, b).
const AtTakeTime = ({a0, rate, a, b, children}) => {
  const t = a0 + (useCurrentFrame() / FPS) * rate;
  return t >= a && t < b ? children : null;
};

// pcs-lean-report.txt, line by line. Labelled as a replay on screen for its whole length.
const LeanReplay = ({dur}) => {
  const frame = useCurrentFrame();
  const shown = Math.min(LEAN_LOG.length, Math.floor(interpolate(frame, [sec(3), dur - sec(10)], [0, LEAN_LOG.length], clamp)) + 1);
  return (
    <AbsoluteFill style={{background: '#0b0f17', padding: '150px 80px 0 80px'}}>
      <div style={{fontFamily: MONO, fontSize: 19, lineHeight: 1.5, color: '#cfd8e3', whiteSpace: 'pre-wrap', wordBreak: 'break-all'}}>
        {LEAN_LOG.slice(0, shown).map((line, i) => (
          <div key={i} style={{color: /^Build completed/.test(line) ? '#86efac' : /^warning/.test(line) ? '#fcd34d' : /^info/.test(line) ? ACCENT : '#cfd8e3'}}>{line}</div>
        ))}
      </div>
      <Tag top={30} color={WARN} size={24}>{LABELS.replay}</Tag>
      <div style={{position: 'absolute', top: 92, left: 40, fontFamily: SANS, fontSize: 18, color: DIM}}>{LABELS.replayDetail}</div>
    </AbsoluteFill>
  );
};

const VISUALS = {
  paper: ({dur}) => {
    // Typing and ANALYSE at real speed; the result rows stretched to fill the rest.
    const one = sec(AT.paper.results), two = dur - one;
    const rate2 = (AT.paper.end - AT.paper.results) / (two / FPS);
    return (
      <>
        <Sequence durationInFrames={one}><Take src={CLIPS.paper} a={0} b={AT.paper.results} dur={one} /></Sequence>
        <Sequence from={one} durationInFrames={two}>
          <Clip src={CLIPS.paper} from={AT.paper.results} dur={two} rate={rate2} />
          <AtTakeTime a0={AT.paper.results} rate={rate2} a={AT.paper.modality} b={AT.paper.formula}>
            <Tag top={70} color={WARN}>{LABELS.misread}</Tag>
          </AtTakeTime>
        </Sequence>
      </>
    );
  },
  formula: ({dur}) => <Take src={CLIPS.formula} a={0} b={76} dur={dur} />,
  sketch: ({dur}) => {
    // 28–58.9 s of the take scrolls past unrelated sections and is cut.
    const one = sec(35), two = dur - one;
    const rate2 = (AT.sketch.end - AT.sketch.representation) / (two / FPS);
    return (
      <>
        <Sequence durationInFrames={one}><Take src={CLIPS.sketch} a={0} b={AT.sketch.analysed} dur={one} /></Sequence>
        <Sequence from={one} durationInFrames={two}>
          <Clip src={CLIPS.sketch} from={AT.sketch.representation} dur={two} rate={rate2} />
          <AtTakeTime a0={AT.sketch.representation} rate={rate2} a={AT.sketch.pipeline} b={99}>
            <Tag top={30}>{LABELS.sketch}</Tag>
          </AtTakeTime>
        </Sequence>
      </>
    );
  },
  mpli: ({dur}) => <Take src={CLIPS.mpli} a={AT.mpli.start} b={AT.mpli.end} dur={dur} />,
  lean: ({dur}) => {
    // Download, then the replay where the build wait was, then the import.
    const one = sec(30), two = sec(45), three = dur - one - two;
    return (
      <>
        <Sequence durationInFrames={one}><Take src={CLIPS.lean} a={0} b={AT.lean.buildStarts} dur={one} /></Sequence>
        <Sequence from={one} durationInFrames={two}><LeanReplay dur={two} /></Sequence>
        <Sequence from={one + two} durationInFrames={three}>
          <Take src={CLIPS.lean} a={AT.lean.buildEnds} b={AT.lean.end} dur={three} />
          <Tag top={30} color={WARN}>{LABELS.leanScope}</Tag>
        </Sequence>
      </>
    );
  },
  boundaries: ({dur}) => {
    const frame = useCurrentFrame();
    const card = dur - sec(12);
    return (
      <AbsoluteFill style={{background: BG}}>
        <div style={{position: 'absolute', left: 140, top: 120, width: 1640, opacity: interpolate(frame, [0, 15, card - 15, card], [0, 1, 1, 0], clamp)}}>
          <div style={{fontFamily: SANS, fontSize: 20, color: DIM, letterSpacing: 3, marginBottom: 24}}>QUOTED FROM THE PCS PAGES AS THEY READ ON 22 OCT 2026</div>
          {BOUNDARIES.map(([quote, where], i) => (
            <div key={quote} style={{display: 'flex', alignItems: 'baseline', padding: '14px 0', borderBottom: '1px solid rgba(232,238,247,0.15)',
              opacity: interpolate(frame, [sec(1 + i * 5), sec(1.8 + i * 5)], [0, 1], clamp)}}>
              <div style={{width: 1200, fontFamily: SERIF, fontSize: 34, color: INK}}>{quote}</div>
              <div style={{fontFamily: SANS, fontSize: 20, color: DIM}}>{where}</div>
            </div>
          ))}
        </div>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame, [card, card + 15], [0, 1], clamp)}}>
          <div style={{fontFamily: SANS, fontSize: 26, color: DIM, letterSpacing: 4, marginTop: -120}}>NEXT · §5</div>
          <div style={{fontFamily: SERIF, fontSize: 64, color: INK, marginTop: 12}}>Unified State and Calibration</div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  },
};

export const S4Rough = () => {
  let start = 0;
  return (
    <AbsoluteFill style={{background: BG}}>
      {SEGMENTS.map((seg) => {
        const from = start;
        start += seg.dur;
        const Visual = VISUALS[seg.id];
        return (
          <Sequence key={seg.id} from={from} durationInFrames={seg.dur}>
            <Visual dur={seg.dur} />
            <Subtitles lines={seg.lines} dur={seg.dur} />
            <Slate seg={seg} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
