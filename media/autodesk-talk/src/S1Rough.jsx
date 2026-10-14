import {AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {CLIPS, DATES_NOTE, FPS, OBSERVATION_DATES, SEGMENTS} from './s1content';

const BG = '#05070d';
const INK = '#e8eef7';
const DIM = '#8b98ab';
const ACCENT = '#7dd3fc';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const sec = (n) => Math.round(n * FPS);

const fade = (frame, dur, edge = 12) => interpolate(frame, [0, edge, dur - edge, dur], [0, 1, 1, 0], clamp);

// A window of a recording. `ds` crops Deep Space to its viewport (drops the control
// panel) and masks the top-left object counter, which is under QA (see STATUS.md).
export const Clip = ({src, from, dur, ds = false, edge = 12, rate = 1}) => {
  const frame = useCurrentFrame();
  const k = 1920 / 1545;
  return (
    <AbsoluteFill style={{opacity: fade(frame, dur, edge), overflow: 'hidden', background: BG}}>
      <OffthreadVideo muted src={staticFile(src)} trimBefore={sec(from)} playbackRate={rate}
        style={ds ? {position: 'absolute', left: 0, top: 0, width: 1920 * k, height: 1080 * k} : {width: 1920, height: 1080}} />
      {ds && <div style={{position: 'absolute', left: 10 * k, top: 50 * k, width: 196 * k, height: 54 * k, background: '#000'}} />}
    </AbsoluteFill>
  );
};

export const Subtitles = ({lines, dur}) => {
  const frame = useCurrentFrame();
  const each = dur / lines.length;
  const i = Math.min(lines.length - 1, Math.floor(frame / each));
  const local = frame - i * each;
  const opacity = interpolate(local, [4, 14, each - 12, each - 2], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, display: 'flex', justifyContent: 'center', opacity}}>
      <div style={{fontFamily: SANS, fontSize: 34, color: INK, maxWidth: 1560, textAlign: 'center', lineHeight: 1.35,
        padding: '10px 26px', background: 'rgba(0,0,0,0.62)', borderRadius: 6}}>{lines[i]}</div>
    </div>
  );
};

export const Slate = ({seg}) => (
  <div style={{position: 'absolute', top: 22, right: 26, fontFamily: SANS, fontSize: 18, color: DIM, letterSpacing: 1,
    padding: '6px 12px', background: 'rgba(0,0,0,0.55)', borderRadius: 4}}>
    {seg.section || '§1'} ROUGH CUT {seg.version || 'v0.1'} · talk {seg.talk} · {seg.title}
  </div>
);

export const Caption = ({children, delay = 0, dur}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [delay, delay + 15, dur - 15, dur], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', top: 40, left: 40, opacity: o, fontFamily: SANS, fontSize: 30, color: INK,
      letterSpacing: 1, padding: '10px 18px', background: 'rgba(0,0,0,0.6)', borderLeft: `4px solid ${ACCENT}`}}>{children}</div>
  );
};

export const Still = ({src, dur, from = 1, to = 1.15, origin = '50% 50%', dim = 1}) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [0, dur], [from, to], clamp);
  return (
    <AbsoluteFill style={{opacity: fade(frame, dur), background: BG, overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{width: 1920, height: 1080, objectFit: 'contain', transform: `scale(${z})`, transformOrigin: origin, opacity: dim}} />
    </AbsoluteFill>
  );
};

const Times = ({dur}) => {
  const frame = useCurrentFrame();
  const qStart = dur - sec(8);
  return (
    <AbsoluteFill style={{background: BG}}>
      <Still src={CLIPS.provenance} dur={dur} from={1.05} to={1.2} origin="20% 30%" dim={0.32} />
      <AbsoluteFill style={{background: 'rgba(5,7,13,0.82)'}} />
      <div style={{position: 'absolute', left: 120, top: 150, width: 1680}}>
        {OBSERVATION_DATES.map((d, i) => {
          const o = interpolate(frame, [sec(1 + i * 3.2), sec(1.6 + i * 3.2), qStart - 10, qStart + 10], [0, 1, 1, 0.15], clamp);
          return (
            <div key={d.what} style={{display: 'flex', alignItems: 'baseline', opacity: o, padding: '14px 0', borderBottom: '1px solid rgba(232,238,247,0.15)'}}>
              <div style={{width: 640, fontFamily: SANS, fontSize: 38, color: INK}}>{d.what}</div>
              <div style={{width: 560, fontFamily: SANS, fontSize: 24, color: DIM}}>{d.source}</div>
              <div style={{fontFamily: SANS, fontSize: 42, color: ACCENT, fontVariantNumeric: 'tabular-nums'}}>{d.when}</div>
            </div>
          );
        })}
        <div style={{marginTop: 18, fontFamily: SANS, fontSize: 20, color: DIM, opacity: interpolate(frame, [sec(19), sec(20)], [0, 1], clamp)}}>{DATES_NOTE}</div>
      </div>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame, [qStart, qStart + 20, dur - 10, dur], [0, 1, 1, 0], clamp)}}>
        <div style={{fontFamily: SERIF, fontSize: 64, color: INK, textAlign: 'center', lineHeight: 1.3, marginTop: -120, padding: '20px 40px', background: 'rgba(5,7,13,0.75)'}}>
          Same planet. Different observations.<br /><span style={{color: ACCENT}}>Are they describing a comparable state?</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Concept only: no engine numbers yet (GPT/Alvin: use exact values after confirmation, §5).
const LightTime = ({dur}) => {
  const frame = useCurrentFrame();
  const cycle = sec(5);
  const t = (frame % cycle) / cycle;
  const x = interpolate(t, [0, 1], [430, 1490]);
  const line = (a, b) => interpolate(frame, [sec(a), sec(a) + 15, sec(b) - 15, sec(b)], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{background: BG, opacity: fade(frame, dur)}}>
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        <circle cx="300" cy="430" r="120" fill="#f6c453" />
        <circle cx="1620" cy="430" r="46" fill="#3b82f6" />
        <line x1="430" y1="430" x2="1565" y2="430" stroke="rgba(232,238,247,0.25)" strokeWidth="2" strokeDasharray="8 10" />
        <circle cx={x} cy="430" r="10" fill={INK} opacity={interpolate(t, [0, 0.05, 0.95, 1], [0, 1, 1, 0])} />
        <text x="300" y="600" textAnchor="middle" fill={DIM} fontFamily={SANS} fontSize="28">Sun</text>
        <text x="1620" y="600" textAnchor="middle" fill={DIM} fontFamily={SANS} fontSize="28">Earth</text>
      </svg>
      {[[1, 12, 44, INK, 'Sunlight reaches Earth about eight minutes after it leaves the Sun.'],
        [12, 23, 44, INK, 'What arrives now left its source earlier.'],
        [23, dur / FPS, 60, ACCENT, 'received ≠ emitted']].map(([a, b, size, color, text]) => (
        <div key={text} style={{position: 'absolute', top: 690, left: 0, right: 0, textAlign: 'center', fontFamily: SERIF, fontSize: size, color, opacity: line(a, b)}}>{text}</div>
      ))}
      <div style={{position: 'absolute', top: 40, left: 60, fontFamily: SANS, fontSize: 20, color: DIM}}>Concept illustration · not a PCS screen · engine values in §5</div>
    </AbsoluteFill>
  );
};

const Reality = ({dur}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src={CLIPS.globe} from={0} dur={dur} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame, [10, 40, sec(8), sec(9)], [0, 1, 1, 0], clamp)}}>
        <div style={{fontFamily: SERIF, fontSize: 84, color: INK, textShadow: '0 2px 18px #000'}}>Physical reality precedes the data.</div>
      </AbsoluteFill>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame, [dur - sec(6), dur - sec(5), dur - 10, dur], [0, 1, 1, 0], clamp), background: 'rgba(5,7,13,0.7)'}}>
        <div style={{fontFamily: SANS, fontSize: 26, color: DIM, letterSpacing: 4}}>NEXT · §2</div>
        <div style={{fontFamily: SERIF, fontSize: 64, color: INK, marginTop: 12}}>Making the Invisible Observable</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const VISUALS = {
  origin: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(16)}><Clip src={CLIPS.globe} from={0} dur={sec(16)} edge={20} /></Sequence>
      <Sequence from={sec(15)} durationInFrames={dur - sec(15)}><Clip src={CLIPS.solar} from={3} dur={dur - sec(15)} edge={20} /></Sequence>
    </>
  ),
  times: ({dur}) => <Times dur={dur} />,
  earth: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(20)}>
        <Clip src={CLIPS.globe} from={10} dur={sec(20)} />
        <Caption dur={sec(20)} delay={10}>July 2026 · first PCS prototype: Earth</Caption>
      </Sequence>
      <Sequence from={sec(20)} durationInFrames={dur - sec(20)}>
        <Still src={CLIPS.layers} dur={dur - sec(20)} from={1} to={1.45} origin="0% 0%" />
        <Caption dur={dur - sec(20)} delay={10}>Each layer states its source, value and status — here, DELAYED</Caption>
      </Sequence>
    </>
  ),
  outward: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(15)}><Clip src={CLIPS.solar} from={3} dur={sec(15)} ds /></Sequence>
      <Sequence from={sec(15)} durationInFrames={sec(9)}><Clip src={CLIPS.outward} from={3} dur={sec(9)} ds /></Sequence>
      <Sequence from={sec(24)} durationInFrames={dur - sec(24)}><Clip src={CLIPS.outward} from={14.5} dur={dur - sec(24)} ds /></Sequence>
    </>
  ),
  time: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(27)}><LightTime dur={sec(27)} /></Sequence>
      <Sequence from={sec(27)} durationInFrames={dur - sec(27)}>
        <Still src={CLIPS.provenance} dur={dur - sec(27)} from={1.1} to={1.25} origin="0% 20%" />
        <Caption dur={dur - sec(27)} delay={10}>PCS keeps each source's own time, method and uncertainty</Caption>
      </Sequence>
    </>
  ),
  reality: ({dur}) => <Reality dur={dur} />,
};

export const S1Rough = () => {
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
