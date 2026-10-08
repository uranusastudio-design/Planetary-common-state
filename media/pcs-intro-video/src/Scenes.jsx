import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {COLORS, FONT, FONT_ZH, enter, fadeInOut} from './theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

const Kicker = ({children, color = COLORS.teal, style}) => (
  <div
    style={{
      fontFamily: FONT,
      fontSize: 22,
      fontWeight: 600,
      letterSpacing: 6,
      textTransform: 'uppercase',
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

// ---------------------------------------------------------------- Title (0-5 s)
const TITLE = 'PLANETARY COMMON STATE';

export const TitleScene = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const lineGrow = enter(frame, fps, 40);
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, duration, 1, 14)}}>
      <div style={{position: 'absolute', top: 760, width: '100%', textAlign: 'center'}}>
        <div style={{fontFamily: FONT, fontSize: 92, fontWeight: 800, color: COLORS.ink, letterSpacing: 10}}>
          {TITLE.split('').map((ch, i) => {
            const p = enter(frame, fps, 18 + i * 1.6);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 40}px)`,
                  filter: `blur(${(1 - p) * 8}px)`,
                  minWidth: ch === ' ' ? 30 : undefined,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <div
          style={{
            margin: '22px auto 0',
            height: 2,
            width: 760 * lineGrow,
            background: `linear-gradient(90deg, transparent, ${COLORS.teal}, ${COLORS.sky}, transparent)`,
          }}
        />
        <div
          style={{
            marginTop: 22,
            fontFamily: FONT_ZH,
            fontSize: 38,
            letterSpacing: 18,
            color: COLORS.dim,
            opacity: enter(frame, fps, 60),
          }}
        >
          行星共同狀態
        </div>
      </div>
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------- Tagline (5-10 s)
export const TaglineScene = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const line = (delay) => {
    const p = enter(frame, fps, delay);
    return {opacity: p, transform: `translateX(${(1 - p) * -60}px)`};
  };
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, duration, 10, 14), padding: '0 0 0 150px', justifyContent: 'center'}}>
      <Kicker style={line(4)}>Open research platform</Kicker>
      <div style={{fontFamily: FONT, fontSize: 52, fontWeight: 400, color: COLORS.dim, marginTop: 26, ...line(10)}}>
        An open platform for
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontSize: 104,
          fontWeight: 800,
          lineHeight: 1.02,
          marginTop: 8,
          backgroundImage: `linear-gradient(90deg, ${COLORS.ink}, ${COLORS.sky} 55%, ${COLORS.teal})`,
          WebkitBackgroundClip: 'text',
          color: 'transparent',
          width: 900,
          ...line(16),
        }}
      >
        Earth-system state estimation
      </div>
      <div style={{display: 'flex', gap: 18, marginTop: 40, ...line(28)}}>
        {['Data integration', 'Reproducible monitoring'].map((t) => (
          <div
            key={t}
            style={{
              fontFamily: FONT,
              fontSize: 28,
              color: COLORS.ink,
              padding: '12px 26px',
              borderRadius: 999,
              border: `1px solid ${COLORS.line}`,
              background: COLORS.card,
            }}
          >
            {t}
          </div>
        ))}
      </div>
      <div style={{fontFamily: FONT_ZH, fontSize: 32, color: COLORS.dim, marginTop: 34, letterSpacing: 4, ...line(38)}}>
        地球系統狀態估計 · 資料整合 · 可重現監測
      </div>
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------- Engine (10-17 s)
const LAYERS = [
  {n: '01', en: 'Data Adapter', zh: '資料轉接層', d: 'Reads public observations'},
  {n: '02', en: 'Projection Engine', zh: '投影引擎', d: 'Computes PCS projections'},
  {n: '03', en: 'State Engine', zh: '狀態引擎', d: 'Estimates the planetary state'},
  {n: '04', en: 'Output Layer', zh: '輸出層', d: 'Writes dashboard-ready files'},
];
const CARD_W = 385;
const GAP = 56;
const CARD_TOP = 520;
const CARD_H = 250;

export const EngineScene = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = LAYERS.length * CARD_W + (LAYERS.length - 1) * GAP;
  const left0 = (1920 - total) / 2;
  const head = enter(frame, fps, 0);
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, duration, 10, 14)}}>
      <div style={{position: 'absolute', top: 190, width: '100%', textAlign: 'center', opacity: head, transform: `translateY(${(1 - head) * 30}px)`}}>
        <Kicker>PCS Engine</Kicker>
        <div style={{fontFamily: FONT, fontSize: 72, fontWeight: 800, color: COLORS.ink, marginTop: 16}}>
          Four layers, one state
        </div>
        <div style={{fontFamily: FONT_ZH, fontSize: 32, color: COLORS.dim, marginTop: 12, letterSpacing: 4}}>
          四層架構，匯聚成一個行星狀態
        </div>
      </div>

      {/* Connectors with travelling data packets */}
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {LAYERS.slice(0, -1).map((_, i) => {
          const x1 = left0 + (i + 1) * CARD_W + i * GAP + 8;
          const x2 = x1 + GAP - 16;
          const y = CARD_TOP + CARD_H / 2;
          const grow = interpolate(frame, [30 + i * 12 + 10, 30 + i * 12 + 24], [0, 1], clamp);
          const t = ((frame - 60 - i * 8) / 30) % 1;
          const showPacket = frame > 60 + i * 8;
          return (
            <g key={i}>
              <line x1={x1} y1={y} x2={x1 + (x2 - x1) * grow} y2={y} stroke={COLORS.sky} strokeOpacity={0.6} strokeWidth={2} />
              {showPacket && (
                <circle cx={x1 + (x2 - x1) * t} cy={y} r={6} fill={COLORS.teal} opacity={Math.sin(t * Math.PI)} />
              )}
            </g>
          );
        })}
      </svg>

      {LAYERS.map((l, i) => {
        const p = enter(frame, fps, 24 + i * 12, 16);
        // Highlight sweeps across the cards once all are in.
        const glow = interpolate(frame, [96 + i * 14, 108 + i * 14, 126 + i * 14], [0, 1, 0.35], clamp);
        return (
          <div
            key={l.n}
            style={{
              position: 'absolute',
              top: CARD_TOP,
              left: left0 + i * (CARD_W + GAP),
              width: CARD_W,
              height: CARD_H,
              boxSizing: 'border-box',
              padding: '30px 32px',
              borderRadius: 22,
              background: COLORS.card,
              border: `1px solid rgba(125, 211, 252, ${0.25 + glow * 0.6})`,
              boxShadow: `0 0 ${20 + glow * 50}px rgba(45, 212, 191, ${0.08 + glow * 0.35})`,
              opacity: p,
              transform: `translateY(${(1 - p) * 70}px) scale(${0.92 + p * 0.08})`,
            }}
          >
            <div style={{fontFamily: FONT, fontSize: 22, fontWeight: 700, color: COLORS.teal, letterSpacing: 3}}>{l.n}</div>
            <div style={{fontFamily: FONT, fontSize: 34, fontWeight: 700, color: COLORS.ink, marginTop: 14, whiteSpace: 'nowrap'}}>{l.en}</div>
            <div style={{fontFamily: FONT_ZH, fontSize: 26, color: COLORS.sky, marginTop: 8}}>{l.zh}</div>
            <div style={{fontFamily: FONT, fontSize: 22, color: COLORS.dim, marginTop: 16}}>{l.d}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ----------------------------------------------------------------- Data (17-22 s)
const SOURCES = [
  {name: 'GIBS', org: 'NASA', note: 'Imagery · 1 h'},
  {name: 'MODIS', org: 'NASA', note: 'Land & ocean · 6 h'},
  {name: 'VIIRS', org: 'NASA', note: 'Night & fire · 6 h'},
  {name: 'FIRMS', org: 'NASA', note: 'Active fires · 30 min'},
  {name: 'SMAP', org: 'NASA', note: 'Soil moisture · 12 h'},
  {name: 'GISTEMP', org: 'NASA', note: 'Global temperature'},
  {name: 'CO₂', org: 'NOAA', note: 'Atmospheric CO₂'},
];

export const DataScene = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = enter(frame, fps, 0);
  const rows = [SOURCES.slice(0, 4), SOURCES.slice(4)];
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, duration, 10, 10)}}>
      <div style={{position: 'absolute', top: 170, width: '100%', textAlign: 'center', opacity: head, transform: `translateY(${(1 - head) * 30}px)`}}>
        <Kicker color={COLORS.sky}>Live public observations</Kicker>
        <div style={{fontFamily: FONT, fontSize: 72, fontWeight: 800, color: COLORS.ink, marginTop: 16}}>
          Grounded in real data
        </div>
        <div style={{fontFamily: FONT_ZH, fontSize: 32, color: COLORS.dim, marginTop: 12, letterSpacing: 4}}>
          串接 NASA 與 NOAA 公開觀測資料
        </div>
      </div>
      <div style={{position: 'absolute', top: 480, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28}}>
        {rows.map((row, r) => (
          <div key={r} style={{display: 'flex', gap: 28}}>
            {row.map((s, c) => {
              const idx = r * 4 + c;
              const p = enter(frame, fps, 14 + idx * 5, 14);
              const live = 0.5 + 0.5 * Math.sin(frame / 6 + idx);
              return (
                <div
                  key={s.name}
                  style={{
                    width: 330,
                    boxSizing: 'border-box',
                    padding: '24px 28px',
                    borderRadius: 18,
                    background: COLORS.card,
                    border: `1px solid ${COLORS.line}`,
                    opacity: p,
                    transform: `scale(${0.7 + p * 0.3})`,
                  }}
                >
                  <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                    <div style={{width: 12, height: 12, borderRadius: 6, background: COLORS.teal, boxShadow: `0 0 ${6 + live * 12}px ${COLORS.teal}`, opacity: 0.6 + live * 0.4}} />
                    <div style={{fontFamily: FONT, fontSize: 20, fontWeight: 600, color: COLORS.dim, letterSpacing: 3}}>{s.org}</div>
                  </div>
                  <div style={{fontFamily: FONT, fontSize: 44, fontWeight: 800, color: COLORS.ink, marginTop: 10}}>{s.name}</div>
                  <div style={{fontFamily: FONT, fontSize: 22, color: COLORS.sky, marginTop: 6}}>{s.note}</div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------- Principles (22-25.5 s)
// Each line lands exactly on a music impact (every 30 frames = 1 s).
const PRINCIPLES = [
  {en: 'No prediction.', zh: '不預測'},
  {en: 'No interpolation.', zh: '不插值'},
  {en: 'No fabrication.', zh: '不捏造'},
];

export const PrinciplesScene = ({duration}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, duration, 1, 12), justifyContent: 'center', alignItems: 'center'}}>
      {/* Flash on each impact */}
      <AbsoluteFill
        style={{
          background: COLORS.sky,
          opacity: PRINCIPLES.reduce(
            (acc, _, i) => acc + interpolate(frame, [i * 30, i * 30 + 1, i * 30 + 10], [0, 0.18, 0], clamp),
            0,
          ),
        }}
      />
      {PRINCIPLES.map((p, i) => {
        const local = frame - i * 30;
        const slam = interpolate(local, [0, 6], [1.35, 1], {...clamp, easing: Easing.out(Easing.cubic)});
        const op = interpolate(local, [0, 3], [0, 1], clamp);
        return (
          <div key={p.en} style={{display: 'flex', alignItems: 'baseline', gap: 40, opacity: op, transform: `scale(${slam})`, margin: '10px 0'}}>
            <div style={{fontFamily: FONT, fontSize: 104, fontWeight: 800, color: COLORS.ink, width: 1000, textAlign: 'right'}}>{p.en}</div>
            <div style={{fontFamily: FONT_ZH, fontSize: 60, color: COLORS.teal, width: 260}}>{p.zh}</div>
          </div>
        );
      })}
      <div
        style={{
          marginTop: 40,
          fontFamily: FONT,
          fontSize: 34,
          color: COLORS.dim,
          letterSpacing: 2,
          opacity: interpolate(frame, [70, 82], [0, 1], clamp),
        }}
      >
        Only what the planet actually reports. <span style={{fontFamily: FONT_ZH, marginLeft: 16}}>只呈現真實觀測。</span>
      </div>
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------- Outro (25-28 s)
export const OutroScene = ({duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = enter(frame, fps, 6);
  const b = enter(frame, fps, 18);
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, duration, 10, 20)}}>
      <div style={{position: 'absolute', top: 735, width: '100%', textAlign: 'center'}}>
        <div style={{fontFamily: FONT, fontSize: 64, fontWeight: 800, color: COLORS.ink, letterSpacing: 8, opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
          PLANETARY COMMON STATE
        </div>
        <div
          style={{
            display: 'inline-block',
            marginTop: 28,
            fontFamily: FONT,
            fontSize: 34,
            fontWeight: 600,
            color: COLORS.teal,
            padding: '12px 34px',
            borderRadius: 999,
            border: `1px solid ${COLORS.teal}`,
            background: 'rgba(45, 212, 191, 0.08)',
            opacity: b,
            transform: `scale(${0.85 + b * 0.15})`,
          }}
        >
          planetarycommonstate.org
        </div>
      </div>
    </AbsoluteFill>
  );
};
