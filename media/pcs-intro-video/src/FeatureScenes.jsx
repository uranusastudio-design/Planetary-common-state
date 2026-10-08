import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {enter, fadeInOut} from './theme';
import {
  BASELINES, COVERAGE, ENGINE, FILES, FLOW, PRINCIPLES, PROJECTIONS, ROADMAP, SOURCES, TTL,
} from './content';

export const SANS = 'Inter, "Noto Sans TC", sans-serif';
export const SERIF = '"Noto Serif TC", serif';
const INK = '#f1f6ff';
const DIM = '#a9bbd6';
const CARD = 'rgba(12, 20, 42, 0.66)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

const useEnv = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {frame, fps, e: (delay, damping = 200) => enter(frame, fps, delay, damping)};
};
const rise = (p, dist = 40) => ({opacity: p, transform: `translateY(${(1 - p) * dist}px)`});
const grad = (pal) => ({
  backgroundImage: `linear-gradient(90deg, ${pal.a}, ${pal.b} 60%, ${pal.c})`,
  WebkitBackgroundClip: 'text',
  color: 'transparent',
});

const Kicker = ({pal, children, style}) => (
  <div style={{fontFamily: SANS, fontSize: 26, fontWeight: 700, letterSpacing: 8, color: pal.a, ...style}}>
    {children}
  </div>
);

// Shared header: kicker, gradient title, subtitle.
const Header = ({pal, kicker, title, sub, top = 150}) => {
  const {e} = useEnv();
  return (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center'}}>
      <Kicker pal={pal} style={rise(e(0))}>{kicker}</Kicker>
      <div style={{fontFamily: SANS, fontSize: 80, fontWeight: 900, marginTop: 14, ...grad(pal), ...rise(e(6))}}>{title}</div>
      {sub && <div style={{fontFamily: SANS, fontSize: 34, color: DIM, marginTop: 14, letterSpacing: 2, ...rise(e(12))}}>{sub}</div>}
    </div>
  );
};

const Card = ({pal, p, glow = 0, style, children}) => (
  <div
    style={{
      boxSizing: 'border-box',
      borderRadius: 24,
      background: CARD,
      border: `1.5px solid ${pal.a}${Math.round(40 + glow * 180).toString(16).padStart(2, '0')}`,
      boxShadow: `0 0 ${24 + glow * 60}px ${pal.a}${Math.round(20 + glow * 90).toString(16).padStart(2, '0')}`,
      opacity: p,
      transform: `translateY(${(1 - p) * 60}px) scale(${0.92 + 0.08 * p})`,
      ...style,
    }}
  >
    {children}
  </div>
);

const Wrap = ({dur, children, style}) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{opacity: fadeInOut(frame, dur, 12, 15), ...style}}>{children}</AbsoluteFill>;
};

// ------------------------------------------------------------------ scenes

const Title = ({dur, pal}) => {
  const {e} = useEnv();
  const chars = '行星共同狀態'.split('');
  return (
    <Wrap dur={dur}>
      <div style={{position: 'absolute', top: 730, width: '100%', textAlign: 'center'}}>
        <Kicker pal={pal} style={rise(e(20))}>PCS · 開放研究平台</Kicker>
        <div style={{fontFamily: SERIF, fontSize: 132, fontWeight: 900, letterSpacing: 24, marginTop: 10}}>
          {chars.map((c, i) => {
            const p = e(30 + i * 6);
            return (
              <span key={i} style={{display: 'inline-block', ...grad(pal), opacity: p, filter: `blur(${(1 - p) * 10}px)`, transform: `translateY(${(1 - p) * 50}px)`}}>
                {c}
              </span>
            );
          })}
        </div>
        <div style={{fontFamily: SANS, fontSize: 30, fontWeight: 600, letterSpacing: 14, color: DIM, marginTop: 8, opacity: e(80)}}>
          PLANETARY COMMON STATE
        </div>
      </div>
    </Wrap>
  );
};

const Question = ({dur, pal}) => {
  const {e, frame} = useEnv();
  const tags = ['溫度', '二氧化碳', '海平面', '植被'];
  return (
    <Wrap dur={dur} style={{paddingLeft: 150, justifyContent: 'center'}}>
      <div style={{fontFamily: SERIF, fontSize: 100, fontWeight: 900, lineHeight: 1.25, width: 1000, ...grad(pal), ...rise(e(8))}}>
        地球此刻，<br />處於什麼狀態？
      </div>
      <div style={{display: 'flex', gap: 18, marginTop: 50}}>
        {tags.map((t, i) => {
          const p = e(60 + i * 12, 14);
          const bob = Math.sin((frame + i * 20) / 22) * 6;
          const c = [pal.a, pal.b, pal.c, '#fbbf24'][i];
          return (
            <div key={t} style={{fontFamily: SANS, fontSize: 34, fontWeight: 700, color: c, padding: '14px 30px', borderRadius: 999, border: `2px solid ${c}`, background: `${c}1f`, opacity: p, transform: `translateY(${(1 - p) * 30 + bob}px)`}}>
              {t}
            </div>
          );
        })}
      </div>
      <div style={{fontFamily: SANS, fontSize: 36, color: DIM, marginTop: 46, lineHeight: 1.6, ...rise(e(130))}}>
        每一筆資料，都只說了故事的一部分。
      </div>
    </Wrap>
  );
};

const Define = ({dur, pal}) => {
  const {e} = useEnv();
  return (
    <Wrap dur={dur} style={{paddingLeft: 920, justifyContent: 'center'}}>
      <Kicker pal={pal} style={rise(e(4))}>什麼是 PCS</Kicker>
      <div style={{fontFamily: SANS, fontSize: 74, fontWeight: 900, color: INK, lineHeight: 1.3, marginTop: 20, ...rise(e(14))}}>
        把分散的地球觀測，<br />
        <span style={grad(pal)}>整合成一個可檢驗的狀態。</span>
      </div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 18, marginTop: 50}}>
        {['地球系統狀態估計', '資料整合', '可重現監測'].map((t, i) => {
          const c = [pal.a, pal.b, pal.c][i];
          const p = e(70 + i * 18);
          return (
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 22, ...rise(p, 20)}}>
              <div style={{width: 16, height: 16, borderRadius: 8, background: c, boxShadow: `0 0 18px ${c}`}} />
              <div style={{fontFamily: SANS, fontSize: 40, fontWeight: 700, color: INK}}>{t}</div>
            </div>
          );
        })}
      </div>
    </Wrap>
  );
};

const Chapter = ({dur, pal, scene}) => {
  const {e, frame} = useEnv();
  const line = interpolate(frame, [10, 50], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <Wrap dur={dur} style={{justifyContent: 'center', alignItems: 'center'}}>
      <Kicker pal={pal} style={{...rise(e(0)), fontSize: 30}}>{scene.n}</Kicker>
      <div style={{fontFamily: SERIF, fontSize: 150, fontWeight: 900, marginTop: 10, ...grad(pal), ...rise(e(6))}}>{scene.t}</div>
      <div style={{height: 3, width: 700 * line, marginTop: 16, background: `linear-gradient(90deg, transparent, ${pal.a}, ${pal.b}, transparent)`}} />
      <div style={{fontFamily: SANS, fontSize: 28, fontWeight: 600, letterSpacing: 16, color: DIM, marginTop: 22, opacity: e(20)}}>{scene.en}</div>
    </Wrap>
  );
};

const Engine = ({dur, pal}) => {
  const {e, frame} = useEnv();
  const W = 390;
  const GAP = 50;
  const left0 = (1920 - (4 * W + 3 * GAP)) / 2;
  const colors = [pal.a, pal.b, pal.c, '#fde68a'];
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="PCS 引擎" title="四層架構，匯聚成一個行星狀態" />
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {[0, 1, 2].map((i) => {
          const x1 = left0 + (i + 1) * W + i * GAP + 6;
          const x2 = x1 + GAP - 12;
          const t = ((frame - 90 - i * 10) / 36) % 1;
          return (
            <g key={i} opacity={e(50 + i * 20)}>
              <line x1={x1} y1={660} x2={x2} y2={660} stroke={colors[i]} strokeWidth={3} />
              {frame > 90 && <circle cx={x1 + (x2 - x1) * t} cy={660} r={7} fill={colors[i + 1]} />}
            </g>
          );
        })}
      </svg>
      {ENGINE.map((l, i) => {
        const glow = interpolate(frame, [200 + i * 60, 230 + i * 60, 290 + i * 60], [0, 1, 0.3], clamp);
        return (
          <Card key={l.n} pal={{a: colors[i]}} p={e(30 + i * 20, 16)} glow={glow} style={{position: 'absolute', top: 500, left: left0 + i * (W + GAP), width: W, height: 320, padding: '34px 34px'}}>
            <div style={{fontFamily: SANS, fontSize: 26, fontWeight: 800, color: colors[i], letterSpacing: 4}}>{l.n}</div>
            <div style={{fontFamily: SANS, fontSize: 46, fontWeight: 900, color: INK, marginTop: 12}}>{l.zh}</div>
            <div style={{fontFamily: SANS, fontSize: 22, fontWeight: 600, color: colors[i], marginTop: 6, letterSpacing: 2}}>{l.en}</div>
            <div style={{fontFamily: SANS, fontSize: 27, color: DIM, marginTop: 20, lineHeight: 1.5}}>{l.d}</div>
          </Card>
        );
      })}
    </Wrap>
  );
};

const Flow = ({dur, pal}) => {
  const {e, frame} = useEnv();
  const colors = [pal.a, pal.b, pal.c, '#fde68a', '#fca5a5'];
  const X = (i) => 230 + i * 365;
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="資料流" title="從公開觀測，到可重用的輸出檔" />
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        <line x1={X(0)} y1={560} x2={X(0) + (X(4) - X(0)) * interpolate(frame, [40, 200], [0, 1], clamp)} y2={560} stroke={pal.a} strokeOpacity={0.5} strokeWidth={4} />
        {Array.from({length: 6}, (_, k) => {
          const t = ((frame - 200 + k * 24) / 144) % 1;
          return frame > 200 - k * 24 && t >= 0 ? <circle key={k} cx={X(0) + (X(4) - X(0)) * t} cy={560} r={8} fill={colors[Math.floor(t * 5)]} /> : null;
        })}
      </svg>
      {FLOW.map((f, i) => {
        const p = e(40 + i * 32, 14);
        return (
          <div key={f} style={{position: 'absolute', left: X(i) - 140, top: 480, width: 280, textAlign: 'center', opacity: p, transform: `scale(${0.6 + 0.4 * p})`}}>
            <div style={{margin: '0 auto', width: 160, height: 160, borderRadius: 80, background: `radial-gradient(circle at 35% 30%, ${colors[i]}, ${colors[i]}33 70%)`, boxShadow: `0 0 50px ${colors[i]}88`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS, fontSize: 54, fontWeight: 900, color: '#0b1020'}}>
              {i + 1}
            </div>
            <div style={{fontFamily: SANS, fontSize: 36, fontWeight: 800, color: INK, marginTop: 24}}>{f}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', top: 820, width: '100%', display: 'flex', justifyContent: 'center', gap: 24}}>
        {FILES.map((f, i) => (
          <div key={f} style={{fontFamily: 'Inter, monospace', fontSize: 28, fontWeight: 600, color: colors[i], padding: '12px 26px', borderRadius: 12, border: `1.5px solid ${colors[i]}66`, background: CARD, ...rise(e(330 + i * 20), 30)}}>
            {f}
          </div>
        ))}
      </div>
    </Wrap>
  );
};

const Projections = ({dur, pal}) => {
  const {e, frame} = useEnv();
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="投影引擎" title="把原始觀測，換算成可比較的投影" />
      <div style={{position: 'absolute', top: 440, width: '100%', display: 'flex', justifyContent: 'center', gap: 60}}>
        {PROJECTIONS.map((p, i) => {
          const c = i === 0 ? pal.a : pal.b;
          // Normalised gauge sweeping in; illustrative motion, not a data value.
          const sweep = interpolate(frame, [120 + i * 40, 260 + i * 40], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
          return (
            <Card key={p.zh} pal={{a: c}} p={e(40 + i * 30, 16)} glow={0.5} style={{width: 620, padding: '40px 48px', display: 'flex', gap: 40, alignItems: 'center'}}>
              <svg width={180} height={180} viewBox="-90 -90 180 180">
                <circle r={74} fill="none" stroke={`${c}33`} strokeWidth={14} />
                <circle r={74} fill="none" stroke={c} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${465 * sweep} 465`} transform="rotate(-90)" />
                <text textAnchor="middle" y={22} fontFamily="Georgia, serif" fontStyle="italic" fontSize={64} fill={INK}>
                  {p.sym}
                  <tspan fontSize={34} dy={14}>{p.sub}</tspan>
                </text>
              </svg>
              <div>
                <div style={{fontFamily: SANS, fontSize: 56, fontWeight: 900, color: INK}}>{p.zh}</div>
                <div style={{fontFamily: SANS, fontSize: 30, fontWeight: 700, color: c, marginTop: 10}}>{p.src}</div>
                <div style={{fontFamily: SANS, fontSize: 30, color: DIM, marginTop: 6}}>{p.d}</div>
              </div>
            </Card>
          );
        })}
      </div>
      <div style={{position: 'absolute', top: 820, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: 38, color: INK, ...rise(e(320))}}>
        狀態只由現有的投影計算：<span style={{fontFamily: 'Georgia, serif', fontStyle: 'italic', ...grad(pal)}}>S<sub>demo</sub>(t)</span>
      </div>
    </Wrap>
  );
};

const Coverage = ({dur, pal}) => {
  const {e, frame} = useEnv();
  const count = COVERAGE.filter((c, i) => c.ok && frame > 60 + i * 30).length;
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="涵蓋度" title="coverage_count" />
      <div style={{position: 'absolute', top: 430, width: '100%', display: 'flex', justifyContent: 'center', gap: 36}}>
        {COVERAGE.map((c, i) => {
          const p = e(50 + i * 30, 15);
          const col = c.ok ? [pal.a, pal.b][i] : '#64748b';
          return (
            <div key={c.zh} style={{width: 330, height: 240, boxSizing: 'border-box', borderRadius: 24, border: c.ok ? `2px solid ${col}` : '2px dashed #64748b', background: c.ok ? `${col}22` : 'rgba(15,23,42,0.4)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: p, transform: `scale(${0.8 + 0.2 * p})`}}>
              <div style={{fontFamily: SANS, fontSize: 70, fontWeight: 900, color: col}}>{c.ok ? '✓' : '—'}</div>
              <div style={{fontFamily: SANS, fontSize: 38, fontWeight: 800, color: c.ok ? INK : '#94a3b8', marginTop: 8}}>{c.zh}</div>
              {!c.ok && <div style={{fontFamily: SANS, fontSize: 24, color: '#94a3b8', marginTop: 6}}>待加入</div>}
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', top: 720, width: '100%', textAlign: 'center', fontFamily: 'Inter', fontSize: 90, fontWeight: 900, ...grad(pal), opacity: e(160)}}>
        {count} / 4
      </div>
      <div style={{position: 'absolute', top: 860, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: 40, fontWeight: 700, color: INK, ...rise(e(220))}}>
        缺少的投影就保持缺少——不推算、不補值。
      </div>
    </Wrap>
  );
};

const Sources = ({dur, pal}) => {
  const {e, frame} = useEnv();
  const rows = [SOURCES.slice(0, 4), SOURCES.slice(4)];
  const colors = [pal.a, pal.b, pal.c, '#fde047', '#f472b6', '#60a5fa', '#fb923c'];
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="真實觀測" title="串接 NASA 與 NOAA 公開觀測資料" />
      <div style={{position: 'absolute', top: 430, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30}}>
        {rows.map((row, r) => (
          <div key={r} style={{display: 'flex', gap: 30}}>
            {row.map((s, k) => {
              const i = r * 4 + k;
              const c = colors[i];
              const live = 0.5 + 0.5 * Math.sin(frame / 7 + i);
              return (
                <Card key={s.name} pal={{a: c}} p={e(30 + i * 14, 14)} glow={0.25 + 0.2 * live} style={{width: 350, padding: '28px 32px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                    <div style={{width: 14, height: 14, borderRadius: 7, background: c, boxShadow: `0 0 ${8 + live * 14}px ${c}`}} />
                    <div style={{fontFamily: SANS, fontSize: 22, fontWeight: 700, color: DIM, letterSpacing: 4}}>{s.org}</div>
                  </div>
                  <div style={{fontFamily: 'Inter', fontSize: 50, fontWeight: 900, color: c, marginTop: 10}}>{s.name}</div>
                  <div style={{fontFamily: SANS, fontSize: 32, fontWeight: 700, color: INK, marginTop: 6}}>{s.zh}</div>
                </Card>
              );
            })}
          </div>
        ))}
      </div>
    </Wrap>
  );
};

const Gateway = ({dur, pal}) => {
  const {e} = useEnv();
  const max = 720;
  const colors = [pal.c, pal.a, pal.b, '#22d3ee', '#fde047'];
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="NASA Earthdata 安全閘道" title="依資料特性設定快取時間" top={130} />
      <div style={{position: 'absolute', left: 150, top: 430, width: 560, display: 'flex', flexDirection: 'column', gap: 26}}>
        {['憑證只留在伺服器端', '回傳統一格式的 JSON', '依資料特性設定快取時間'].map((t, i) => (
          <div key={t} style={{display: 'flex', alignItems: 'center', gap: 20, ...rise(e(40 + i * 20), 20)}}>
            <div style={{width: 46, height: 46, borderRadius: 23, background: `${colors[i]}33`, border: `2px solid ${colors[i]}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 24, color: colors[i]}}>{i + 1}</div>
            <div style={{fontFamily: SANS, fontSize: 36, fontWeight: 700, color: INK}}>{t}</div>
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 820, top: 410, width: 960}}>
        <div style={{fontFamily: SANS, fontSize: 26, fontWeight: 700, color: DIM, letterSpacing: 4, marginBottom: 20, opacity: e(60)}}>快取時間</div>
        {TTL.map((t, i) => {
          const g = e(90 + i * 16, 22);
          // sqrt scale so 30 min and 12 h both stay readable; label carries the exact value.
          const w = 640 * Math.sqrt(t.min / max) * g;
          return (
            <div key={t.name} style={{display: 'flex', alignItems: 'center', height: 74}}>
              <div style={{width: 150, fontFamily: 'Inter', fontSize: 30, fontWeight: 800, color: INK}}>{t.name}</div>
              <div style={{height: 40, width: w, borderRadius: 20, background: `linear-gradient(90deg, ${colors[i]}66, ${colors[i]})`, boxShadow: `0 0 20px ${colors[i]}55`}} />
              <div style={{marginLeft: 18, fontFamily: SANS, fontSize: 30, fontWeight: 700, color: colors[i], opacity: g}}>{t.label}</div>
            </div>
          );
        })}
      </div>
    </Wrap>
  );
};

// Lines land on the music hits at 0, 60 and 120 frames.
const Principles = ({dur, pal}) => {
  const {frame} = useEnv();
  const flash = PRINCIPLES.reduce((acc, _, i) => acc + interpolate(frame, [i * 60, i * 60 + 1, i * 60 + 12], [0, 0.22, 0], clamp), 0);
  const cols = [pal.a, pal.b, pal.c];
  return (
    <Wrap dur={dur} style={{justifyContent: 'center', alignItems: 'center'}}>
      <AbsoluteFill style={{background: `radial-gradient(circle, ${pal.b}, transparent 70%)`, opacity: flash}} />
      <Kicker pal={pal} style={{position: 'absolute', top: 170, opacity: interpolate(frame, [0, 10], [0, 1], clamp)}}>第四章 · 研究紀律</Kicker>
      {PRINCIPLES.map((p, i) => {
        const l = frame - i * 60;
        const s = interpolate(l, [0, 8], [1.4, 1], {...clamp, easing: Easing.out(Easing.cubic)});
        return (
          <div key={p.zh} style={{display: 'flex', alignItems: 'baseline', gap: 40, margin: '6px 0', opacity: interpolate(l, [0, 3], [0, 1], clamp), transform: `scale(${s})`}}>
            <div style={{fontFamily: SERIF, fontSize: 130, fontWeight: 900, color: cols[i], textShadow: `0 0 40px ${cols[i]}88`}}>{p.zh}</div>
            <div style={{fontFamily: SANS, fontSize: 36, fontWeight: 600, color: DIM, width: 360}}>{p.en}</div>
          </div>
        );
      })}
      <div style={{marginTop: 40, fontFamily: SANS, fontSize: 42, fontWeight: 700, color: INK, opacity: interpolate(frame, [180, 200], [0, 1], clamp)}}>
        只呈現地球真正回報的資料。
      </div>
    </Wrap>
  );
};

const Validation = ({dur, pal}) => {
  const {e} = useEnv();
  const cols = [pal.c, pal.b, pal.a];
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="驗證比較" title="比較涵蓋度與可重現性" sub="比較的是涵蓋度與可重現性，不是預測準確度" />
      <div style={{position: 'absolute', top: 480, width: '100%', display: 'flex', justifyContent: 'center', gap: 50, alignItems: 'flex-end'}}>
        {BASELINES.map((b, i) => {
          const g = e(60 + i * 40, 22);
          return (
            <div key={b.name} style={{width: 400, textAlign: 'center'}}>
              <div style={{display: 'flex', justifyContent: 'center', gap: 14, height: 230, alignItems: 'flex-end'}}>
                {Array.from({length: 4}, (_, k) => (
                  <div key={k} style={{width: 60, height: k < b.n ? 200 * g : 40, borderRadius: 12, background: k < b.n ? `linear-gradient(180deg, ${cols[i]}, ${cols[i]}55)` : 'rgba(100,116,139,0.25)', boxShadow: k < b.n ? `0 0 24px ${cols[i]}66` : 'none'}} />
                ))}
              </div>
              <div style={{fontFamily: SANS, fontSize: 44, fontWeight: 900, color: cols[i], marginTop: 28, opacity: g}}>{b.name}</div>
              <div style={{fontFamily: SANS, fontSize: 30, color: INK, marginTop: 8, opacity: g}}>{b.d}</div>
              <div style={{fontFamily: SANS, fontSize: 26, color: DIM, marginTop: 4, opacity: g}}>{b.n} 項投影</div>
            </div>
          );
        })}
      </div>
    </Wrap>
  );
};

const Roadmap = ({dur, pal}) => {
  const {e, frame} = useEnv();
  const cols = [pal.c, pal.a, pal.b];
  const line = interpolate(frame, [30, 420], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <Wrap dur={dur}>
      <Header pal={pal} kicker="路線圖" title="從原型，走向可驗證的行星狀態" top={110} />
      <div style={{position: 'absolute', top: 395, left: 210, width: 1500 * line, height: 4, background: `linear-gradient(90deg, ${cols[0]}, ${cols[1]}, ${cols[2]})`, borderRadius: 2}} />
      {ROADMAP.map((m, i) => {
        const at = 40 + i * 170;
        const p = e(at, 16);
        const x = 210 + i * 600;
        return (
          <div key={m.v} style={{position: 'absolute', left: x - 30, top: 370}}>
            <div style={{width: 54, height: 54, borderRadius: 27, background: cols[i], boxShadow: `0 0 30px ${cols[i]}`, transform: `scale(${p})`}} />
            <div style={{marginTop: 26, ...rise(p, 30)}}>
              <div style={{fontFamily: 'Inter', fontSize: 64, fontWeight: 900, color: cols[i]}}>{m.v}</div>
              <div style={{fontFamily: SANS, fontSize: 30, fontWeight: 700, color: INK, marginTop: 4}}>{m.state}</div>
            </div>
            <div style={{marginTop: 22, display: 'flex', flexDirection: 'column', gap: 12}}>
              {m.items.map((it, k) => (
                <div key={it} style={{display: 'flex', alignItems: 'center', gap: 14, ...rise(e(at + 30 + k * 14), 16)}}>
                  <div style={{width: 10, height: 10, borderRadius: 5, background: cols[i]}} />
                  <div style={{fontFamily: SANS, fontSize: 30, color: i === 0 ? INK : DIM, fontWeight: 600}}>{it}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <div style={{position: 'absolute', top: 960, width: '100%', textAlign: 'center', fontFamily: SANS, fontSize: 36, fontWeight: 700, ...grad(pal), opacity: e(620)}}>
        預測模組，只在驗證之後才會出現。
      </div>
    </Wrap>
  );
};

const Outro = ({dur, pal}) => {
  const {e} = useEnv();
  return (
    <Wrap dur={dur}>
      <div style={{position: 'absolute', top: 660, width: '100%', textAlign: 'center'}}>
        <div style={{fontFamily: SERIF, fontSize: 96, fontWeight: 900, letterSpacing: 18, ...grad(pal), ...rise(e(10))}}>行星共同狀態</div>
        <div style={{fontFamily: SANS, fontSize: 38, fontWeight: 700, color: INK, marginTop: 14, ...rise(e(30))}}>一起，讀懂地球此刻的狀態。</div>
        <div style={{display: 'inline-block', marginTop: 30, fontFamily: 'Inter', fontSize: 34, fontWeight: 700, color: pal.a, padding: '12px 36px', borderRadius: 999, border: `2px solid ${pal.a}`, background: `${pal.a}18`, ...rise(e(50), 20)}}>
          planetarycommonstate.org
        </div>
        <div style={{fontFamily: SANS, fontSize: 26, color: DIM, marginTop: 22, letterSpacing: 4, opacity: e(70)}}>開放原始碼 · 開放資料 · 可重現</div>
      </div>
    </Wrap>
  );
};

export const SCENE_COMPONENTS = {
  title: Title, question: Question, define: Define, chapter: Chapter, engine: Engine, flow: Flow,
  projections: Projections, coverage: Coverage, sources: Sources, gateway: Gateway,
  principles: Principles, validation: Validation, roadmap: Roadmap, outro: Outro,
};
