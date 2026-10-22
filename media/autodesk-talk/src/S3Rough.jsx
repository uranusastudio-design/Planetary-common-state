import {AbsoluteFill, Sequence, interpolate, useCurrentFrame} from 'remotion';
import {Clip, Slate, Still, Subtitles} from './S1Rough';
import {CARTO_AT, CARTO_CLIPS, CARTO_LABELS, CLIPS, FPS, LABELS, SEGMENTS, SEGMENTS_V2, TOGGLE} from './s3content';

const BG = '#05070d';
const INK = '#e8eef7';
const DIM = '#8b98ab';
const ACCENT = '#7dd3fc';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const sec = (n) => Math.round(n * FPS);

const Tag = ({children, top = 40, left = 40, size = 22}) => (
  <div style={{position: 'absolute', top, left, maxWidth: 1500, fontFamily: SANS, fontSize: size, color: INK, letterSpacing: 0.5,
    padding: '8px 14px', background: 'rgba(0,0,0,0.7)', border: `1px solid ${ACCENT}`, borderRadius: 4}}>{children}</div>
);

// Shows whichever label belongs to the clip time currently on screen.
const TimedTag = ({from, rate, windows, top}) => {
  const frame = useCurrentFrame();
  const t = from + (frame / FPS) * rate;
  const hit = windows.find(([a, b]) => t >= a && t < b);
  return hit ? <Tag top={top}>{hit[2]}</Tag> : null;
};

const toggleWindows = [[0, TOGGLE.scientificAt, LABELS.exhibition], [TOGGLE.scientificAt, TOGGLE.exhibitionAt, LABELS.scientific], [TOGGLE.exhibitionAt, 99, LABELS.exhibition]];

const RECAP = [
  [CLIPS.toggle, 2, LABELS.solar],
  [CLIPS.stars, 20, LABELS.stars100],
  [CLIPS.milkyway, 20, LABELS.milkyway],
  [CLIPS.localgroup, 20, LABELS.localgroup],
];

const VISUALS = {
  position: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(9)}><Clip src={CLIPS.globe} from={20} dur={sec(9)} /></Sequence>
      <Sequence from={sec(8)} durationInFrames={dur - sec(8)}>
        <Clip src={CLIPS.solar} from={2} dur={dur - sec(8)} ds rate={20 / ((dur - sec(8)) / FPS)} />
        <Tag>{LABELS.solar}</Tag>
      </Sequence>
    </>
  ),
  scale: ({dur}) => {
    // Use the take only up to 18.8 s: switching back to exhibition scale redraws through ~1 s of black.
    const first = sec(18.8), rest = dur - first, rate2 = (18.8 - 1) / (rest / FPS);
    return (
      <>
        <Sequence durationInFrames={first}>
          <Clip src={CLIPS.toggle} from={0} dur={first} ds />
          <TimedTag from={0} rate={1} windows={toggleWindows} />
        </Sequence>
        <Sequence from={first} durationInFrames={rest}>
          <Clip src={CLIPS.toggle} from={1} dur={rest} ds rate={rate2} />
          <TimedTag from={1} rate={rate2} windows={toggleWindows} />
        </Sequence>
      </>
    );
  },
  stars: ({dur}) => {
    const rate = 26 / (dur / FPS);
    return (
      <>
        <Clip src={CLIPS.stars} from={0} dur={dur} ds rate={rate} />
        <TimedTag from={0} rate={rate} windows={[[0, 11.5, LABELS.stars10], [11.5, 99, LABELS.stars100]]} />
      </>
    );
  },
  milkyway: ({dur}) => {
    const rate = 36 / (dur / FPS);
    return (
      <>
        <Clip src={CLIPS.milkyway} from={0} dur={dur} ds rate={rate} />
        <Tag>{LABELS.milkyway}</Tag>
        <Tag top={96} size={19}>{LABELS.milkywayParts}</Tag>
      </>
    );
  },
  localgroup: ({dur}) => {
    const rate = 22 / (dur / FPS);
    return (
      <>
        <Clip src={CLIPS.localgroup} from={0} dur={dur} ds rate={rate} />
        <Tag>{LABELS.localgroup}</Tag>
      </>
    );
  },
  evidence: ({dur, next = '§4 AI-ASSISTED RESEARCH'}) => {
    const frame = useCurrentFrame();
    const each = sec(3.5);
    const end = RECAP.length * each;
    return (
      <>
        {RECAP.map(([src, from, label], i) => (
          <Sequence key={label} from={i * each} durationInFrames={each}>
            <Clip src={src} from={from} dur={each} ds edge={6} />
            <Tag>{label}</Tag>
          </Sequence>
        ))}
        <Sequence from={end} durationInFrames={dur - end}>
          <AbsoluteFill style={{background: BG, alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame - end, [0, 12], [0, 1], clamp)}}>
            <div style={{fontFamily: SERIF, fontSize: 52, color: INK, textAlign: 'center', maxWidth: 1500, marginTop: -120}}>
              Changing the scale of a visualization<br />does not change the strength of its evidence.
            </div>
            {next && <div style={{fontFamily: SANS, fontSize: 24, color: DIM, letterSpacing: 4, marginTop: 40}}>NEXT · {next}</div>}
          </AbsoluteFill>
        </Sequence>
      </>
    );
  },
};

// A window [a, b) of the Cartography tour, stretched or squeezed to fill `dur` frames.
const Tour = ({a, b, dur}) => <Clip src={CARTO_CLIPS.tour} from={a} dur={dur} rate={(b - a) / (dur / FPS)} />;

const CARTO_VISUALS = {
  cIntro: ({dur}) => <Tour a={CARTO_AT.title} b={CARTO_AT.solar} dur={dur} />,
  cSolarMw: ({dur}) => <Tour a={CARTO_AT.solar} b={CARTO_AT.localGroup} dur={dur} />,
  cLocalGroup: ({dur}) => (
    <>
      <Tour a={CARTO_AT.localGroup} b={CARTO_AT.laniakea} dur={dur} />
      <Tag top={70}>{CARTO_LABELS.localGroup}</Tag>
    </>
  ),
  cLaniakea: ({dur}) => {
    const one = sec(11), two = sec(30), three = dur - one - two;
    return (
      <>
        <Sequence durationInFrames={one}>
          <Tour a={CARTO_AT.laniakea} b={CARTO_AT.play} dur={one} />
          <Tag top={70}>{CARTO_LABELS.laniakea}</Tag>
        </Sequence>
        <Sequence from={one} durationInFrames={two}>
          {/* Scaled from the top so the frame's review line clears the subtitle band. */}
          <AbsoluteFill style={{transform: 'scale(0.84)', transformOrigin: '50% 2%'}}>
            <Clip src={CARTO_CLIPS.close} from={0} dur={two} rate={26.6 / (two / FPS)} />
          </AbsoluteFill>
        </Sequence>
        <Sequence from={one + two} durationInFrames={three}>
          <Tour a={CARTO_AT.footer} b={CARTO_AT.products} dur={three} />
          <Tag top={70}>{CARTO_LABELS.review}</Tag>
        </Sequence>
      </>
    );
  },
  cProvenance: ({dur}) => {
    const one = sec(15), two = sec(15), three = dur - one - two;
    return (
      <>
        <Sequence durationInFrames={one}><Tour a={CARTO_AT.products} b={CARTO_AT.pageEnd} dur={one} /></Sequence>
        <Sequence from={one} durationInFrames={two}><Still src={CARTO_CLIPS.products} dur={two} from={1} to={1.12} origin="0% 0%" /></Sequence>
        <Sequence from={one + two} durationInFrames={three}>
          <Still src={CARTO_CLIPS.provenance} dur={three} from={1.15} to={1.45} origin="0% 95%" />
          <Tag top={70}>{CARTO_LABELS.provenance}</Tag>
        </Sequence>
      </>
    );
  },
  cTransition: ({dur}) => {
    const frame = useCurrentFrame();
    const one = sec(12);
    return (
      <>
        <Sequence durationInFrames={one}><Tour a={CARTO_AT.pageEnd} b={CARTO_AT.end} dur={one} /></Sequence>
        <Sequence from={one} durationInFrames={dur - one}>
          <AbsoluteFill style={{background: BG, alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame - one, [0, 15], [0, 1], clamp)}}>
            <div style={{fontFamily: SANS, fontSize: 26, color: DIM, letterSpacing: 4, marginTop: -120}}>NEXT · §4</div>
            <div style={{fontFamily: SERIF, fontSize: 64, color: INK, marginTop: 12}}>AI-Assisted Research Tools</div>
          </AbsoluteFill>
        </Sequence>
      </>
    );
  },
};

const Section = ({segments, visuals}) => {
  let start = 0;
  return (
    <AbsoluteFill style={{background: BG}}>
      {segments.map((seg) => {
        const from = start;
        start += seg.dur;
        const Visual = visuals[seg.id];
        return (
          <Sequence key={seg.id} from={from} durationInFrames={seg.dur}>
            <Visual dur={seg.dur} next={seg.next} />
            <Subtitles lines={seg.lines} dur={seg.dur} />
            <Slate seg={seg} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

export const S3RoughV2 = () => <Section segments={SEGMENTS_V2} visuals={{...VISUALS, ...CARTO_VISUALS}} />;

export const S3Rough = () => {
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
