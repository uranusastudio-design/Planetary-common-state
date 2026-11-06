import {AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Clip, Slate, Subtitles} from './S1Rough';
import {CLIPS, FPS, LEVELS, MILLENNIUM, SEGMENTS} from './s5to7content';
import ENGINE from '../data/s5-engine-2026-10-13.json';

const BG = '#05070d';
const INK = '#e8eef7';
const DIM = '#8b98ab';
const ACCENT = '#7dd3fc';
const WARN = '#fbbf24';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const sec = (n) => Math.round(n * FPS);
const fade = (frame, dur, edge = 15) => interpolate(frame, [0, edge, dur - edge, dur], [0, 1, 1, 0], clamp);

const Tag = ({children, top = 70, left = 40, color = ACCENT, size = 22}) => (
  <div style={{position: 'absolute', top, left, maxWidth: 1500, fontFamily: SANS, fontSize: size, color: INK, letterSpacing: 0.5,
    padding: '8px 14px', background: 'rgba(0,0,0,0.78)', border: `1px solid ${color}`, borderRadius: 4}}>{children}</div>
);

// Rows of text that appear one after another; `rows` are [main, note] pairs.
const Card = ({dur, kicker, rows, size = 44, gap = 4, top = 170, source}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: BG, opacity: fade(frame, dur)}}>
      <div style={{position: 'absolute', left: 140, top, width: 1640}}>
        {kicker && <div style={{fontFamily: SANS, fontSize: 22, color: DIM, letterSpacing: 4, marginBottom: 28}}>{kicker}</div>}
        {rows.map(([main, note], i) => (
          <div key={main} style={{marginBottom: 30, opacity: interpolate(frame, [sec(1 + i * gap), sec(1.8 + i * gap)], [0, 1], clamp)}}>
            <div style={{fontFamily: SERIF, fontSize: size, color: INK, lineHeight: 1.25}}>{main}</div>
            {note && <div style={{fontFamily: SANS, fontSize: 22, color: DIM, marginTop: 8}}>{note}</div>}
          </div>
        ))}
      </div>
      {source && <div style={{position: 'absolute', left: 140, bottom: 160, fontFamily: SANS, fontSize: 18, color: DIM}}>{source}</div>}
    </AbsoluteFill>
  );
};

// A portrait page scanned top to bottom between two fractions of its height.
const Page = ({src, dur, from = 0, to = 0.5, width = 1500, label}) => {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [0, dur], [from, to], clamp);
  return (
    <AbsoluteFill style={{background: '#1a1d24', opacity: fade(frame, dur), overflow: 'hidden', alignItems: 'center'}}>
      <Img src={staticFile(src)} style={{width, marginTop: 0, transform: `translateY(${-y * width * 1.414}px)`}} />
      {label && <Tag top={70}>{label}</Tag>}
    </AbsoluteFill>
  );
};

const PLANET_COLOR = {mercury: '#a8a29e', venus: '#fde68a', mars: '#f87171', jupiter: '#fdba74', saturn: '#fcd34d', uranus: '#67e8f9', neptune: '#818cf8'};
const fmtTime = (s) => (s < 3600 ? `${(s / 60).toFixed(1)} min` : `${Math.floor(s / 3600)} h ${((s % 3600) / 60).toFixed(1)} min`);

// Heliocentric ecliptic x–y from the engine run; radius compressed (√AU) so all eight orbits fit.
// The OBSERVED–SYNCHRONIZED offset is drawn at a fixed exaggeration, stated on screen.
const EngineViz = ({dur}) => {
  const frame = useCurrentFrame();
  const C = [500, 540], R = 78;
  const place = ([x, y]) => { const r = Math.hypot(x, y); const k = (Math.sqrt(r) * R) / r; return [C[0] + x * k, C[1] - y * k]; };
  const earth = place(ENGINE.rows[0].earthPositionAu);
  const sync = interpolate(frame, [sec(2), sec(5)], [0, 1], clamp);
  const light = interpolate(frame, [sec(22), sec(40)], [0, 1], clamp);
  const observed = interpolate(frame, [sec(42), sec(46)], [0, 1], clamp);
  const table = interpolate(frame, [sec(55), sec(58)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: BG, opacity: fade(frame, dur)}}>
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        <circle cx={C[0]} cy={C[1]} r="12" fill="#f6c453" />
        {ENGINE.rows.map((r) => {
          const p = place(r.synchronizedPositionAu);
          return <circle key={`o${r.id}`} cx={C[0]} cy={C[1]} r={Math.hypot(p[0] - C[0], p[1] - C[1])} fill="none" stroke="rgba(232,238,247,0.08)" />;
        })}
        <circle cx={earth[0]} cy={earth[1]} r="8" fill="#3b82f6" />
        <text x={earth[0] + 12} y={earth[1] + 24} fill={DIM} fontFamily={SANS} fontSize="20">Earth</text>
        {ENGINE.rows.map((r) => {
          const p = place(r.synchronizedPositionAu);
          const d = r.observedPositionAu.map((v, i) => v - r.synchronizedPositionAu[i]);
          const n = Math.hypot(d[0], d[1]) || 1;
          const off = 10 + r.observedVsSynchronizedKm / 2500;
          const q = [p[0] + (d[0] / n) * off, p[1] - (d[1] / n) * off];
          const col = PLANET_COLOR[r.id];
          return (
            <g key={r.id}>
              <line x1={q[0]} y1={q[1]} x2={q[0] + (earth[0] - q[0]) * light} y2={q[1] + (earth[1] - q[1]) * light} stroke={col} strokeOpacity={0.35 * Math.min(1, light * 3)} strokeDasharray="4 6" />
              <circle cx={p[0]} cy={p[1]} r="9" fill={col} opacity={sync} />
              <circle cx={q[0]} cy={q[1]} r="11" fill="none" stroke={col} strokeWidth="2.5" opacity={observed} />
              <text x={p[0] + 14} y={p[1] - 12} fill={INK} fontFamily={SANS} fontSize="20" opacity={sync}>{r.id[0].toUpperCase() + r.id.slice(1)}</text>
            </g>
          );
        })}
      </svg>
      <div style={{position: 'absolute', left: 60, top: 140, fontFamily: SANS, fontSize: 22, color: INK, lineHeight: 1.7}}>
        <div style={{opacity: sync}}><span style={{display: 'inline-block', width: 16, height: 16, borderRadius: 8, background: INK, marginRight: 10}} />SYNCHRONIZED · geometric state at the common epoch</div>
        <div style={{opacity: observed}}><span style={{display: 'inline-block', width: 14, height: 14, borderRadius: 8, border: `2px solid ${INK}`, marginRight: 10}} />OBSERVED · state when the light now arriving at Earth left</div>
      </div>
      <div style={{position: 'absolute', right: 70, top: 200, width: 760, opacity: table, fontFamily: SANS}}>
        <div style={{display: 'flex', fontSize: 18, color: DIM, letterSpacing: 1, paddingBottom: 8, borderBottom: '1px solid rgba(232,238,247,0.25)'}}>
          <div style={{width: 170}}>BODY</div><div style={{width: 200}}>LIGHT TIME</div><div style={{width: 220}}>OBS − SYNC</div><div>FROM EARTH</div>
        </div>
        {ENGINE.rows.map((r) => (
          <div key={r.id} style={{display: 'flex', fontSize: 26, color: INK, padding: '8px 0', borderBottom: '1px solid rgba(232,238,247,0.1)', fontVariantNumeric: 'tabular-nums'}}>
            <div style={{width: 170, color: PLANET_COLOR[r.id]}}>{r.id[0].toUpperCase() + r.id.slice(1)}</div>
            <div style={{width: 200}}>{fmtTime(r.lightTravelTimeSeconds)}</div>
            <div style={{width: 220}}>{Math.round(r.observedVsSynchronizedKm).toLocaleString('en-US')} km</div>
            <div>{r.observedVsSynchronizedArcsecFromEarth.toFixed(1)}″</div>
          </div>
        ))}
        <div style={{fontSize: 18, color: DIM, marginTop: 14, lineHeight: 1.5}}>
          Jupiter: {ENGINE.rows.find((r) => r.id === 'jupiter').lightTravelTimeSeconds.toFixed(3)} s · geometric light travel time only · no aberration or relativistic terms<br />
          OBS − SYNC: difference of the engine's two positions · FROM EARTH: angle derived from those positions by the film's script (scripts/s5-engine.mjs), not an engine output
        </div>
      </div>
      <Tag top={70} color={WARN} size={20}>Explanatory animation · values computed by the PCS temporal engine (deep-space-temporal-state.js) over JPL Horizons DE441 · epoch 2026-10-13 00:00 UTC</Tag>
      <div style={{position: 'absolute', left: 60, top: 880, fontFamily: SANS, fontSize: 19, color: WARN}}>Orbital radii compressed (√AU) · OBSERVED–SYNCHRONIZED offsets exaggerated, not to scale</div>
    </AbsoluteFill>
  );
};

// Observation → Visualization → Mathematical Description → Verification.
const Chain = ({dur}) => {
  const frame = useCurrentFrame();
  const steps = ['Observation', 'Visualization', 'Mathematical description', 'Verification'];
  return (
    <AbsoluteFill style={{background: BG, opacity: fade(frame, dur), alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', marginTop: -140}}>
        {steps.map((t, i) => (
          <div key={t} style={{display: 'flex', alignItems: 'center', opacity: interpolate(frame, [sec(2 + i * 3), sec(3 + i * 3)], [0, 1], clamp)}}>
            {i > 0 && <div style={{fontFamily: SANS, fontSize: 48, color: DIM, margin: '0 26px'}}>→</div>}
            <div style={{fontFamily: SERIF, fontSize: 40, color: INK, padding: '22px 30px', border: `1px solid ${ACCENT}`, borderRadius: 6, maxWidth: 330, textAlign: 'center'}}>{t}</div>
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', top: 640, fontFamily: SANS, fontSize: 26, color: DIM, opacity: interpolate(frame, [sec(16), sec(18)], [0, 1], clamp)}}>
        measured · reconstructed · inferred · unknown — kept apart at every link
      </div>
    </AbsoluteFill>
  );
};

const EndCard = ({dur}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: BG, alignItems: 'center', justifyContent: 'center', opacity: interpolate(frame, [0, 20], [0, 1], clamp)}}>
      <div style={{fontFamily: SERIF, fontSize: 72, color: INK, marginTop: -160}}>Planetary Common State</div>
      <div style={{fontFamily: SANS, fontSize: 34, color: ACCENT, marginTop: 24}}>planetarycommonstate.org</div>
      <div style={{fontFamily: SANS, fontSize: 22, color: DIM, marginTop: 40, textAlign: 'center', lineHeight: 1.6}}>
        Common State and Unified Field v1.5 · DOI 10.5281/zenodo.22827563 · v2.0 not peer reviewed<br />
        Millennium v3.0 · DOI 10.5281/zenodo.22769958
      </div>
      <div style={{position: 'absolute', bottom: 40, fontFamily: SANS, fontSize: 18, color: WARN, letterSpacing: 2}}>WORKING MASTER · NOT FOR RELEASE</div>
    </AbsoluteFill>
  );
};

const VISUALS = {
  foundations: ({dur}) => <Card dur={dur} kicker="ESTABLISHED STRUCTURE" rows={[
    ['Newton · Philosophiæ Naturalis Principia Mathematica (1687)', 'terrestrial and celestial motion in one mechanical framework'],
    ['Einstein · General relativity (1915)', 'gravitation as spacetime geometry; Newtonian gravity recovered in the appropriate limit'],
    ['G_μν + Λ g_μν = (8πG / c⁴) T_μν', 'Einstein field equations, as written in the PCS paper (eq. 3)'],
  ]} gap={12} />,
  einstein: ({dur}) => <Card dur={dur} kicker="EINSTEIN, 1925 · EINHEITLICHE FELDTHEORIE VON GRAVITATION UND ELEKTRIZITÄT" rows={[
    ['Before asking whether the fields are unified, are the observations entering the comparison reconstructed to one common reference state?', null],
  ]} size={52} top={300} source="Common State and Unified Field v2.0 · §2 · quoted" />,
  frames: ({dur}) => {
    const frame = useCurrentFrame();
    return (
      <>
        <Clip src={CLIPS.solar} from={0} dur={dur} ds rate={22 / (dur / FPS)} />
        <div style={{position: 'absolute', right: 80, top: 200, fontFamily: SANS, color: INK, background: 'rgba(0,0,0,0.7)', padding: '20px 28px', borderRadius: 6}}>
          {[['Moon', 'about 1 second'], ['Sun', 'about 8 minutes'], ['Neptune', 'about 4 hours']].map(([b, t], i) => (
            <div key={b} style={{fontSize: 34, padding: '8px 0', opacity: interpolate(frame, [sec(12 + i * 3), sec(13 + i * 3)], [0, 1], clamp)}}>
              <span style={{color: DIM, display: 'inline-block', width: 170}}>{b}</span>{t}
            </div>
          ))}
          <div style={{fontSize: 18, color: DIM, marginTop: 10}}>light travel time to Earth · PCS paper v2.0 §0</div>
        </div>
      </>
    );
  },
  engine: ({dur}) => <EngineViz dur={dur} />,
  calibration: ({dur}) => {
    const one = sec(30), two = sec(30), three = dur - one - two;
    return (
      <>
        <Sequence durationInFrames={one}>
          <Card dur={one} kicker="PCS UNIVERSAL CALIBRATION · PAPER v2.0" rows={[
            ['O_i  →(K_i,T)→  X̂_i(T),     Û(T) = ⊕ K_i,T [O_i]', 'each observation calibrated onto the common reference state T'],
            ['E[ Û(T) ] = R(T)', 'only then a field-level consistency test, with residual R'],
          ]} gap={8} />
        </Sequence>
        <Sequence from={one} durationInFrames={two}>
          <Clip src={CLIPS.state} from={0} dur={two} rate={21 / (two / FPS)} />
          <Tag>PCS STATE · UNAVAILABLE — as displayed on the public site, 13 Oct 2026</Tag>
        </Sequence>
        <Sequence from={one + two} durationInFrames={three}>
          <AbsoluteFill style={{transform: 'scale(0.84)', transformOrigin: '50% 2%'}}>
            <Clip src={CLIPS.laniakea} from={0} dur={three} rate={26.6 / (three / FPS)} />
          </AbsoluteFill>
        </Sequence>
      </>
    );
  },
  paper: ({dur}) => {
    const one = sec(50), two = dur - one;
    return (
      <>
        <Sequence durationInFrames={one}><Page src={CLIPS.paperP1} dur={one} from={0} to={0.22} label="Common State and Unified Field · v2.0 · not peer reviewed · p. 1" /></Sequence>
        <Sequence from={one} durationInFrames={two}><Page src={CLIPS.paperP8} dur={two} from={0.05} to={0.35} label="v2.0 · §14–15 · p. 8" /></Sequence>
      </>
    );
  },
  limits: ({dur}) => <Card dur={dur} kicker="STOPPING RULE AND INVARIANTS · PAPER v2.0 §15" rows={[
    ['Revise or narrow the framework if:', 'the calibration cannot be defined on real data · no coherent common state forms within the uncertainty budget · the frozen pipeline cannot be independently recomputed · residuals are unstable under timestamp, frame, instrument or calibration choices · a candidate field operator fails to recover established limits'],
    ['UNKNOWN ≠ 0   ·   UNOBSERVED ≠ RECONSTRUCTED   ·   RECONSTRUCTED ≠ DIRECTLY OBSERVED', null],
    ['No experimental validation yet · not a completed unified field theory', null],
  ]} gap={14} size={40} />,
  hilbert: ({dur}) => <Card dur={dur} kicker="1900 · DAVID HILBERT" rows={[['Twenty-three problems', 'resolved · partly resolved · open · too vaguely stated for a single answer']]} size={64} top={300} />,
  millennium: ({dur}) => {
    const frame = useCurrentFrame();
    return (
      <AbsoluteFill style={{background: BG, opacity: fade(frame, dur)}}>
        <div style={{position: 'absolute', left: 160, top: 120, width: 1600}}>
          <div style={{fontFamily: SANS, fontSize: 22, color: DIM, letterSpacing: 4, marginBottom: 20}}>2000 · CLAY MATHEMATICS INSTITUTE · MILLENNIUM PRIZE PROBLEMS</div>
          {MILLENNIUM.map(([p, st], i) => (
            <div key={p} style={{display: 'flex', padding: '10px 0', borderBottom: '1px solid rgba(232,238,247,0.12)', opacity: interpolate(frame, [sec(1 + i * 1.2), sec(1.6 + i * 1.2)], [0, 1], clamp)}}>
              <div style={{width: 1000, fontFamily: SERIF, fontSize: 38, color: INK}}>{p}</div>
              <div style={{fontFamily: SANS, fontSize: 26, color: st === 'open' ? DIM : ACCENT}}>{st}</div>
            </div>
          ))}
          <div style={{fontFamily: SANS, fontSize: 24, color: WARN, marginTop: 24, opacity: interpolate(frame, [sec(26), sec(27)], [0, 1], clamp)}}>PCS has not solved any of these problems, and does not claim to.</div>
        </div>
      </AbsoluteFill>
    );
  },
  grading: ({dur}) => {
    const one = sec(50), two = dur - one;
    return (
      <>
        <Sequence durationInFrames={one}>
          <Card dur={one} kicker="MILLENNIUM v3.0 · §3.3 · AUTHOR-DEFINED CLASSIFICATION · NOT INDEPENDENTLY VALIDATED" rows={LEVELS.map(([l, name, inf]) => [`${l} · ${name}`, inf])} gap={5} size={46} />
        </Sequence>
        <Sequence from={one} durationInFrames={two}><Page src={CLIPS.v3p16} dur={two} from={0.25} to={0.45} label="millennium v3.0 · printed p. 14 (PDF p. 16) · §3.3" /></Sequence>
      </>
    );
  },
  corrections: ({dur}) => <Page src={CLIPS.v3p63} dur={dur} from={0.42} to={0.6} label="millennium v3.0 · §13.3 · printed p. 61 (PDF p. 63) · Three corrections that the grading exposed" />,
  tools: ({dur}) => (
    <>
      <Clip src={CLIPS.mpli} from={30} dur={dur} rate={21 / (dur / FPS)} />
      <Tag>MPLI · ZXZX = −1 · I · an accepted rewrite is not a proof</Tag>
    </>
  ),
  chain: ({dur}) => <Chain dur={dur} />,
  human: ({dur}) => <Card dur={dur} kicker="HOW PCS IS MADE" rows={[
    ['One independent researcher', 'decisions about claims and release'],
    ['Claude and GPT', 'code, tests, evidence, narrative, cross-checking'],
    ['Proposed · pending review · not yet connected', 'stated on the pages themselves'],
  ]} gap={10} />,
  invite: ({dur}) => {
    const one = sec(42), two = dur - one;
    return (
      <>
        <Sequence durationInFrames={one}><Clip src={CLIPS.globe} from={0} dur={one} rate={30 / (one / FPS)} /></Sequence>
        <Sequence from={one} durationInFrames={two}><EndCard dur={two} /></Sequence>
      </>
    );
  },
};

export const S5to7 = () => {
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
