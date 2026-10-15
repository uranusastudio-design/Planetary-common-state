import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BEATS, CONJECTURE, LEMMA, SOURCE} from './content';

const BG = '#05070d';
const INK = '#e8eef7';
const DIM = '#8b98ab';
const LINE = 'rgba(232, 238, 247, 0.28)';
const ACCENT = '#7dd3fc';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const MATH = '"STIX Two Math", "STIX Two Text", "Cambria Math", serif';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ease = Easing.bezier(0.45, 0, 0.25, 1);

// Start frame of each beat.
const START = BEATS.reduce((acc, b, i) => [...acc, i === 0 ? 0 : acc[i - 1] + BEATS[i - 1].dur], []);

const Subtitle = ({frame}) => {
  const i = BEATS.findIndex((b, k) => frame >= START[k] && frame < START[k] + b.dur);
  if (i < 0) return null;
  const local = frame - START[i];
  const dur = BEATS[i].dur;
  const opacity = interpolate(local, [6, 16, dur - 14, dur - 4], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 64, display: 'flex', justifyContent: 'center', opacity}}>
      <div style={{fontFamily: SANS, fontSize: 38, color: INK, maxWidth: 1500, textAlign: 'center', lineHeight: 1.35,
        padding: '10px 28px', background: 'rgba(0,0,0,0.55)', borderRadius: 6}}>
        {BEATS[i].en}
      </div>
    </div>
  );
};

const LemmaFigure = ({t}) => (
  <svg width="420" height="250" viewBox="0 0 420 250">
    <path d="M70 130 C60 60 170 30 230 50 C320 75 370 110 345 170 C320 225 200 230 140 210 C95 195 75 170 70 130 Z"
      fill="rgba(125, 211, 252, 0.10)" stroke={ACCENT} strokeWidth="2" />
    {[[120, 90], [180, 80], [250, 90], [300, 125], [130, 160], [200, 175], [270, 175]].map(([x, y], k) => (
      <line key={k} x1={x} y1={y} x2={x + 22} y2={y - 8} stroke={DIM} strokeWidth="2" markerEnd="url(#arrow)" />
    ))}
    <ellipse cx="210" cy="130" rx="85" ry="48" fill="none" stroke={INK} strokeWidth="2.5"
      strokeDasharray="534" strokeDashoffset={534 * (1 - t)} />
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L10 5 L0 10 z" fill={DIM} />
      </marker>
    </defs>
  </svg>
);

const ConjectureFigure = ({t}) => {
  // A loop on the sphere contracts to a point: the picture behind "simply connected".
  const r = interpolate(t, [0, 1], [70, 3], clamp);
  return (
    <svg width="420" height="250" viewBox="0 0 420 250">
      <circle cx="210" cy="125" r="110" fill="rgba(125, 211, 252, 0.08)" stroke={ACCENT} strokeWidth="2" />
      {[-60, -20, 20, 60].map((y) => {
        const rx = Math.sqrt(110 * 110 - y * y);
        return <ellipse key={y} cx="210" cy={125 + y} rx={rx} ry={rx * 0.18} fill="none" stroke={LINE} strokeWidth="1.2" />;
      })}
      {[0.35, 0.7].map((k) => (
        <ellipse key={k} cx="210" cy="125" rx={110 * k} ry="110" fill="none" stroke={LINE} strokeWidth="1.2" />
      ))}
      <ellipse cx="235" cy="100" rx={r} ry={r * 0.62} fill="none" stroke={INK} strokeWidth="2.5" />
      <circle cx="235" cy="100" r="3.5" fill={INK} opacity={interpolate(t, [0.85, 1], [0, 1], clamp)} />
    </svg>
  );
};

const Panel = ({x, data, figure, appear}) => (
  <div style={{position: 'absolute', left: x, top: 230, width: 680, height: 520, opacity: appear,
    transform: `translateY(${(1 - appear) * 24}px)`, border: `1px solid ${LINE}`, borderRadius: 10,
    background: 'rgba(255,255,255,0.025)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 28}}>
    <div style={{fontFamily: SANS, fontSize: 20, letterSpacing: 3, textTransform: 'uppercase', color: DIM}}>{data.field}</div>
    <div style={{fontFamily: SERIF, fontSize: 46, color: INK, marginTop: 10}}>{data.title}</div>
    <div style={{marginTop: 14}}>{figure}</div>
    <div style={{fontFamily: MATH, fontSize: 38, color: ACCENT, marginTop: 4}}>{data.formula}</div>
    <div style={{fontFamily: SANS, fontSize: 22, color: DIM, marginTop: 12, width: 630, textAlign: 'center', lineHeight: 1.4, whiteSpace: 'pre-line'}}>
      {data.statement}
    </div>
  </div>
);

const Comparison = ({frame, fps}) => {
  const left = spring({frame: frame - 18, fps, config: {damping: 200}});
  const right = spring({frame: frame - 30, fps, config: {damping: 200}});
  const headline = spring({frame: frame - 2, fps, config: {damping: 200}});
  const out = interpolate(frame, [300, 322], [1, 0], clamp);
  const dim = interpolate(frame, [230, 270], [1, 0.75], clamp);
  const draw = interpolate(frame, [40, 140], [0, 1], {...clamp, easing: ease});

  // Beat 2: a dashed "same name" bridge appears, then dissolves.
  const bridgeIn = interpolate(frame, [158, 190], [0, 1], clamp);
  const bridgeOut = interpolate(frame, [215, 250], [1, 0], clamp);
  const bridge = bridgeIn * bridgeOut;
  const verdict = interpolate(frame, [256, 278], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', top: 92, left: 0, right: 0, textAlign: 'center', opacity: headline,
        fontFamily: SERIF, fontSize: 84, color: INK, letterSpacing: 2}}>
        Poincaré
      </div>
      <div style={{opacity: dim}}>
        <Panel x={150} data={LEMMA} appear={left} figure={<LemmaFigure t={draw} />} />
        <Panel x={1090} data={CONJECTURE} appear={right} figure={<ConjectureFigure t={draw} />} />
      </div>
      <svg width="1920" height="1080" style={{position: 'absolute', inset: 0, opacity: bridge}}>
        <line x1="830" y1="490" x2="1090" y2="490" stroke={INK} strokeWidth="2.5" strokeDasharray="10 9" />
        <text x="960" y="470" textAnchor="middle" fill={DIM} fontFamily={SANS} fontSize="22" letterSpacing="2">SAME NAME</text>
      </svg>
      <div style={{position: 'absolute', top: 455, left: 830, width: 260, textAlign: 'center', opacity: verdict,
        fontFamily: SERIF, fontSize: 40, color: INK}}>
        Similarity
        <br />≠ Proof
      </div>
      <div style={{position: 'absolute', top: 770, left: 1090, width: 680, textAlign: 'center', opacity: right * dim,
        fontFamily: SANS, fontSize: 18, color: DIM}}>
        {CONJECTURE.note}
      </div>
    </AbsoluteFill>
  );
};

const Evidence = ({frame}) => {
  const {imageSize, levelDRow, correction3} = SOURCE;
  const width = 1500;
  const s = width / imageSize.w;
  const centre = (band) => ((band.top + band.bottom) / 2) * s;
  const pan = interpolate(frame, [330, 432], [0, 1], {...clamp, easing: ease});
  // Settle lower at the end so the page's foot reaches the subtitle band instead of leaving a black gap.
  const y = interpolate(pan, [0, 1], [470 - centre(levelDRow), 640 - centre(correction3)]);
  const opacity = interpolate(frame, [308, 334, 452, 476], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity}}>
      <Img src={staticFile(SOURCE.image)} style={{position: 'absolute', left: (1920 - width) / 2, top: y, width}} />
      {/* Vignette keeps attention on the band without marking the page itself. */}
      <AbsoluteFill style={{background: `linear-gradient(${BG} 0%, rgba(5,7,13,0) 22%, rgba(5,7,13,0) 70%, ${BG} 100%)`}} />
      <div style={{position: 'absolute', top: 34, left: 60, fontFamily: SANS, fontSize: 22, color: DIM, letterSpacing: 1,
        padding: '8px 16px', background: 'rgba(0,0,0,0.6)', borderRadius: 6}}>
        {SOURCE.paper} · {SOURCE.version} · {SOURCE.section} · p.{SOURCE.printedPage} · DOI {SOURCE.doi}
      </div>
      <div style={{position: 'absolute', top: 34, right: 60, fontFamily: SANS, fontSize: 22, color: DIM,
        padding: '8px 16px', background: 'rgba(0,0,0,0.6)', borderRadius: 6}}>
        Author's self-grading
      </div>
    </AbsoluteFill>
  );
};

const Title = ({frame}) => {
  const opacity = interpolate(frame, [478, 512, 586, 600], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: SERIF, fontSize: 96, color: INK, letterSpacing: 3, marginTop: -80}}>PCS Observatory</div>
      <div style={{fontFamily: SANS, fontSize: 26, color: DIM, letterSpacing: 4, marginTop: 18}}>
        PLANETARY COMMON STATE
      </div>
    </AbsoluteFill>
  );
};

export const ColdOpen = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: BG}}>
      {frame < 330 && <Comparison frame={frame} fps={fps} />}
      {frame >= 300 && frame < 480 && <Evidence frame={frame} />}
      {frame >= 470 && <Title frame={frame} />}
      <Subtitle frame={frame} />
    </AbsoluteFill>
  );
};
