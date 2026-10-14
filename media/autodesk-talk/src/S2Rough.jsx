import {AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Caption, Clip, Slate, Still, Subtitles} from './S1Rough';
import {CLIPS, FPS, GML_BAND, GML_RECORD, LAYERS, SEGMENTS} from './s2content';

const BG = '#05070d';
const INK = '#e8eef7';
const DIM = '#8b98ab';
const ACCENT = '#7dd3fc';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const sec = (n) => Math.round(n * FPS);
const fade = (frame, dur, edge = 12) => interpolate(frame, [0, edge, dur - edge, dur], [0, 1, 1, 0], clamp);

const Tag = ({children, top = 40, left = 40}) => (
  <div style={{position: 'absolute', top, left, fontFamily: SANS, fontSize: 22, color: INK, letterSpacing: 1,
    padding: '8px 14px', background: 'rgba(0,0,0,0.65)', border: `1px solid ${ACCENT}`, borderRadius: 4}}>{children}</div>
);

// One provenance record, isolated: the rest of the list is dimmed, the four parts appear in turn.
const Measurement = ({dur}) => {
  const frame = useCurrentFrame();
  const focus = interpolate(frame, [sec(9), sec(11)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: BG, opacity: fade(frame, dur)}}>
      <Img src={staticFile(CLIPS.provenance)} style={{width: 1920, height: 1080}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: GML_BAND.top, background: `rgba(5,7,13,${0.78 * focus})`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: GML_BAND.top + GML_BAND.height, bottom: 0, background: `rgba(5,7,13,${0.78 * focus})`}} />
      <div style={{position: 'absolute', left: 8, right: 8, top: GML_BAND.top - 4, height: GML_BAND.height + 8, border: `2px solid ${ACCENT}`, borderRadius: 6, opacity: focus}} />
      <div style={{position: 'absolute', left: 120, top: 470, width: 1680}}>
        {GML_RECORD.map(([k, v], i) => {
          const o = interpolate(frame, [sec(13 + i * 6), sec(14 + i * 6)], [0, 1], clamp);
          return (
            <div key={k} style={{display: 'flex', alignItems: 'baseline', opacity: o, padding: '12px 0', borderBottom: '1px solid rgba(232,238,247,0.15)'}}>
              <div style={{width: 300, fontFamily: SANS, fontSize: 40, color: ACCENT}}>{k}</div>
              <div style={{fontFamily: SANS, fontSize: 30, color: INK}}>{v}</div>
            </div>
          );
        })}
      </div>
      <Tag>PCS Observatory · data-to-state list · captured 13 Oct 2026</Tag>
    </AbsoluteFill>
  );
};

// Concept only. Stations are fixed points with values; the field between them is an
// inverse-distance estimate drawn faintly, and cells far from any station are hatched as uncertain.
const STATIONS = [[330, 300, 14.2], [620, 230, 11.8], [910, 360, 17.5], [1240, 270, 13.1], [1500, 420, 19.4], [460, 560, 18.9], [820, 640, 22.3], [1170, 600, 20.6], [1450, 690, 24.1]];
const colorFor = (v) => {
  const t = Math.max(0, Math.min(1, (v - 10) / 15));
  return `rgb(${Math.round(40 + 200 * t)}, ${Math.round(110 + 60 * (1 - Math.abs(t - 0.5) * 2))}, ${Math.round(230 - 190 * t)})`;
};
const CELLS = (() => {
  const out = [];
  for (let y = 160; y < 780; y += 40) for (let x = 200; x < 1700; x += 40) {
    let num = 0, den = 0, near = Infinity;
    for (const [sx, sy, v] of STATIONS) { const d = Math.hypot(x + 20 - sx, y + 20 - sy); near = Math.min(near, d); const w = 1 / Math.max(d, 1) ** 2; num += w * v; den += w; }
    out.push({x, y, v: num / den, far: near > 230});
  }
  return out;
})();
const Models = ({dur}) => {
  const frame = useCurrentFrame();
  const stations = interpolate(frame, [sec(1), sec(4)], [0, 1], clamp);
  const values = interpolate(frame, [sec(9), sec(11)], [0, 1], clamp);
  const field = interpolate(frame, [sec(17), sec(22)], [0, 1], clamp);
  const uncertain = interpolate(frame, [sec(30), sec(33)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{background: BG, opacity: fade(frame, dur)}}>
      <svg width="1920" height="1080" style={{position: 'absolute'}}>
        <defs>
          <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="10" stroke="rgba(232,238,247,0.35)" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x="200" y="160" width="1500" height="620" fill="none" stroke="rgba(232,238,247,0.25)" />
        {CELLS.map((c) => <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="40" height="40" fill={colorFor(c.v)} opacity={0.45 * field} />)}
        {CELLS.filter((c) => c.far).map((c) => <rect key={`h${c.x}-${c.y}`} x={c.x} y={c.y} width="40" height="40" fill="url(#hatch)" opacity={uncertain} />)}
        {STATIONS.map(([x, y, v]) => (
          <g key={`${x}-${y}`} opacity={stations}>
            <circle cx={x} cy={y} r="11" fill={INK} stroke={BG} strokeWidth="3" />
            <text x={x} y={y - 22} textAnchor="middle" fill={INK} fontFamily={SANS} fontSize="26" opacity={values}>{v.toFixed(1)} °C</text>
          </g>
        ))}
      </svg>
      <div style={{position: 'absolute', left: 200, top: 800, display: 'flex', gap: 48, fontFamily: SANS, fontSize: 26, color: INK}}>
        <span style={{opacity: stations}}>● measured station</span>
        <span style={{opacity: field}}><span style={{display: 'inline-block', width: 28, height: 18, background: 'linear-gradient(90deg, rgb(40,140,230), rgb(240,140,40))', opacity: 0.6, marginRight: 10}} />model estimate (inverse-distance, illustrative)</span>
        <span style={{opacity: uncertain}}>▨ far from any station · uncertain</span>
      </div>
      <Tag>Concept illustration · not a PCS screen · values are invented for illustration</Tag>
    </AbsoluteFill>
  );
};

// Real layers from the production Earth viewer, crossfaded in order.
const Layers = ({dur}) => {
  const frame = useCurrentFrame();
  const spans = [sec(6), sec(14), sec(14), dur - sec(34)];
  let start = 0;
  return (
    <AbsoluteFill style={{background: BG}}>
      {LAYERS.map((layer, i) => {
        const from = start; start += spans[i];
        const local = frame - from;
        const o = interpolate(local, [-15, 0, spans[i] - 1, spans[i] + 15], [0, 1, 1, i === LAYERS.length - 1 ? 1 : 0], clamp);
        return (
          <AbsoluteFill key={layer.file} style={{opacity: o}}>
            <Img src={staticFile(layer.file)} style={{position: 'absolute', left: 262, top: -80, width: 1395, height: 1160}} />
            {i > 0 && <Tag>{layer.label}</Tag>}
          </AbsoluteFill>
        );
      })}
      <div style={{position: 'absolute', right: 26, top: 64, fontFamily: SANS, fontSize: 17, color: DIM, padding: '4px 10px', background: 'rgba(0,0,0,0.55)', borderRadius: 4}}>
        PCS Observatory · production · 13 Oct 2026 · lighting off and camera framed for recording
      </div>
    </AbsoluteFill>
  );
};

const VISUALS = {
  effects: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(33)}>
        <Clip src={CLIPS.quakes} from={0} dur={sec(33)} />
        <Caption dur={sec(33)} delay={sec(12)}>Live layers: clouds (OpenWeather) · recent earthquakes (USGS catalog events)</Caption>
      </Sequence>
      <Sequence from={sec(33)} durationInFrames={dur - sec(33)}>
        <Clip src={CLIPS.globe} from={12} dur={dur - sec(33)} />
        <Caption dur={dur - sec(33)} delay={8}>Observed layers ≠ direct visualization of every physical field</Caption>
      </Sequence>
    </>
  ),
  measurement: ({dur}) => <Measurement dur={dur} />,
  models: ({dur}) => <Layers dur={dur} />,
  geometry: ({dur}) => (
    <>
      <Sequence durationInFrames={sec(26)}>
        <Clip src={CLIPS.trajectory} from={0} dur={sec(26)} />
        <Tag>Trajectory primitive · FROZEN v1.0 · analytic specimen · not observational data</Tag>
      </Sequence>
      <Sequence from={sec(26)} durationInFrames={dur - sec(26)}>
        <Clip src={CLIPS.solar} from={0} dur={dur - sec(26)} ds />
        <Tag>Ephemeris-computed positions · NASA/JPL Horizons DE441 · not a continuous photograph</Tag>
      </Sequence>
    </>
  ),
  refusal: ({dur}) => {
    const part = Math.floor(dur / 3);
    return (
      <>
        <Sequence durationInFrames={part}><Clip src={CLIPS.state} from={0} dur={part} /></Sequence>
        <Sequence from={part} durationInFrames={part}>
          <AbsoluteFill style={{overflow: 'hidden'}}>
            <div style={{position: 'absolute', inset: 0, transform: 'scale(1.9)', transformOrigin: '0% 8%'}}><Clip src={CLIPS.state} from={0} dur={part} /></div>
          </AbsoluteFill>
          <Tag>Input complete 1 / 5 — as displayed when recorded, 13 Oct 2026</Tag>
        </Sequence>
        <Sequence from={part * 2} durationInFrames={dur - part * 2}>
          <Clip src={CLIPS.state} from={1} dur={dur - part * 2} />
          <Caption dur={dur - part * 2} delay={10}>The state calculation is still being connected — not a broken site, not missing data</Caption>
        </Sequence>
      </>
    );
  },
  return: ({dur}) => {
    const frame = useCurrentFrame();
    return (
      <>
        <Sequence durationInFrames={sec(14)}><Clip src={CLIPS.globe} from={0} dur={sec(14)} /></Sequence>
        <Sequence from={sec(13)} durationInFrames={sec(16)}><Clip src={CLIPS.solar} from={3} dur={sec(16)} ds /></Sequence>
        <Sequence from={sec(28)} durationInFrames={dur - sec(28)}><Clip src={CLIPS.outward} from={3} dur={dur - sec(28)} ds /></Sequence>
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: 'rgba(5,7,13,0.7)', opacity: interpolate(frame, [dur - sec(6), dur - sec(5), dur - 10, dur], [0, 1, 1, 0], clamp)}}>
          <div style={{fontFamily: SANS, fontSize: 26, color: DIM, letterSpacing: 4}}>NEXT · §3</div>
          <div style={{fontFamily: SERIF, fontSize: 64, color: INK, marginTop: 12}}>Geometry and Scale</div>
        </AbsoluteFill>
      </>
    );
  },
};

export const S2Rough = () => {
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
