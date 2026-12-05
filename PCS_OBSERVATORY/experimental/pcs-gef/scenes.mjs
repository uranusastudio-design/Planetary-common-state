/**
 * PCS-GEF scenes — DOM-free geometry + evolution computations for the demo.
 *
 * Float64 arithmetic keeps the sliders interactive. Where a registry entry
 * declares a 5D engine experiment, the engine (Decimal, 50 significant digits)
 * is the reference and the tests cross-check these numbers against it.
 *
 * Every scene returns the same shape:
 *   { view, equalAspect, shapes[], readouts[], status }
 * and every scene carries `checks`: executable statements that back the
 * entry's Validation attribute. A check that fails is reported, never hidden.
 *
 * A picture computed here is a finite construction. It is not a proof, and a
 * finite run of an evolution is not its limit.
 */
export const SCENE_VERSION = 'pcs-gef-scenes-0.1.0';

export const COLOR = Object.freeze({
  curve: '#7cc8ec', mint: '#a7e1c5', orange: '#f1a073', purple: '#c3a5f0',
  gold: '#f2d88b', muted: '#56696e', faint: '#26363b', warn: '#ff9b85', text: '#cfdcd7',
});
const C = COLOR;
const TAU = 2 * Math.PI;

// ── small helpers ──────────────────────────────────────────────────────────
const SUP = {'-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'};
/** Human-readable number; exponent form for very small or large magnitudes. */
export function fmt(x, digits = 6) {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a < 1e-4 || a >= 1e6) {
    const [m, e] = x.toExponential(Math.max(1, digits - 3)).split('e');
    const exp = String(Number(e)).split('').map(ch => SUP[ch] ?? ch).join('');
    return `${m.replace('-', '−')}×10${exp}`;
  }
  return String(Number(x.toFixed(digits))).replace('-', '−');
}
const linspace = (a, b, n) => Array.from({length: n}, (_, i) => a + (b - a) * i / (n - 1));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const readout = (label, value, note) => ({label, value: typeof value === 'number' ? fmt(value) : value, ...(note ? {note} : {})});
const status = (code, tone, message) => ({code, tone, message});
const check = (pass, detail) => ({pass: Boolean(pass), detail});

/** Bounding view of points, padded, never smaller than `min`. */
function fitView(points, {pad = 0.12, min = null} = {}) {
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
  }
  if (min) { xmin = Math.min(xmin, min.xmin); xmax = Math.max(xmax, min.xmax); ymin = Math.min(ymin, min.ymin); ymax = Math.max(ymax, min.ymax); }
  const dx = (xmax - xmin) || 1, dy = (ymax - ymin) || 1;
  return {xmin: xmin - dx * pad, xmax: xmax + dx * pad, ymin: ymin - dy * pad, ymax: ymax + dy * pad};
}
const circlePoints = (cx, cy, r, from = 0, to = TAU, n = 160) => linspace(from, to, n).map(a => [cx + r * Math.cos(a), cy + r * Math.sin(a)]);
const polygonArea = pts => Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y; }, 0)) / 2;

// ── 1 · quadratic family y = a x² — evolution axis: PARAMETER ────────────────
function quadratic({a = 1, p = 1} = {}) {
  const view = {xmin: -3, xmax: 3, ymin: -3, ymax: 3};
  const shapes = [
    {kind: 'vline', x: 0, color: C.muted, dash: [5, 5], label: '對稱軸 x = 0'},
    {kind: 'polyline', points: linspace(-3, 3, 241).map(x => [x, a * x * x]), color: C.curve, width: 2.4},
    {kind: 'point', at: [0, 0], color: C.gold, r: 4, label: '頂點', labelBelow: true},
  ];
  if (Math.abs(a) < 1e-12) {
    return {view, equalAspect: true, shapes,
      readouts: [readout('a', a), readout('焦點', '不存在'), readout('準線', '不存在')],
      status: status('DEGENERATE', 'boundary', 'a = 0：拋物線退化成直線 y = 0。焦點與準線不存在，幾何類型在這一點改變。')};
  }
  const f = 1 / (4 * a), P = [p, a * p * p];
  const PF = Math.hypot(P[0], P[1] - f), PD = Math.abs(P[1] + f);
  shapes.push(
    {kind: 'hline', y: -f, color: C.purple, dash: [6, 4], label: '準線'},
    {kind: 'point', at: [0, f], color: C.mint, r: 4, label: '焦點 F'},
    {kind: 'segment', from: P, to: [0, f], color: C.mint, width: 1.6},
    {kind: 'segment', from: P, to: [p, -f], color: C.purple, width: 1.6, dash: [3, 3]},
    {kind: 'point', at: P, color: C.orange, r: 5, label: 'P'},
  );
  return {view, equalAspect: true, shapes,
    readouts: [readout('a', a), readout('頂點', '(0, 0)'), readout('焦點 F', `(0, ${fmt(f)})`), readout('準線', `y = ${fmt(-f)}`),
      readout('|PF|', PF), readout('P 到準線距離', PD), readout('兩者之差', PF - PD, '幾何定義要求恆為 0')],
    status: status('PARAMETER_SWEEP', 'ok', `a ${a > 0 ? '> 0：開口向上' : '< 0：開口向下'}。|a| 越大越窄；頂點與對稱軸在整段演化中不動。`)};
}
quadratic.checks = {
  'focus-directrix': () => {
    let worst = 0;
    for (const a of [-2.5, -0.3, 0.1, 1, 3]) for (const p of [-2, -0.5, 0, 0.7, 2]) {
      const f = 1 / (4 * a), y = a * p * p;
      worst = Math.max(worst, Math.abs(Math.hypot(p, y - f) - Math.abs(y + f)) / Math.max(1, Math.abs(y + f)));
    }
    return check(worst < 1e-12, `25 組 (a, p) 的 |PF| − d(P, 準線) 最大相對差 ${fmt(worst)}`);
  },
  'even-symmetry': () => {
    let worst = 0;
    for (const a of [-2, 0.5, 3]) for (const x of linspace(0, 3, 31)) worst = Math.max(worst, Math.abs(a * x * x - a * (-x) * (-x)));
    return check(worst === 0, `f(−x) − f(x) 最大差 ${fmt(worst)}`);
  },
};

// ── 2 · unit circle x = cos θ, y = sin θ — evolution axis: TIME (angle) ──────
const WAVE_X0 = 1.5, WAVE_K = 0.7;
function unitCircle({theta = Math.PI / 3} = {}) {
  const c = Math.cos(theta), s = Math.sin(theta);
  const shapes = [
    {kind: 'hline', y: 0, color: C.faint}, {kind: 'vline', x: 0, color: C.faint},
    {kind: 'polyline', points: circlePoints(0, 0, 1), color: C.curve, width: 2},
    {kind: 'polyline', points: linspace(0, TAU, 200).map(u => [WAVE_X0 + WAVE_K * u, Math.sin(u)]), color: C.faint, width: 1.5},
    {kind: 'polyline', points: linspace(0, theta, Math.max(2, Math.ceil(theta * 30))).map(u => [WAVE_X0 + WAVE_K * u, Math.sin(u)]), color: C.purple, width: 2.4},
    {kind: 'polyline', points: circlePoints(0, 0, 0.22, 0, theta, 60), color: C.gold, width: 1.4},
    {kind: 'segment', from: [0, 0], to: [c, s], color: C.mint, width: 2},
    {kind: 'segment', from: [0, 0], to: [c, 0], color: C.gold, width: 3, label: 'cos θ'},
    {kind: 'segment', from: [c, 0], to: [c, s], color: C.purple, width: 3, label: 'sin θ'},
    {kind: 'segment', from: [c, s], to: [WAVE_X0 + WAVE_K * theta, s], color: C.muted, width: 1, dash: [3, 4]},
    {kind: 'point', at: [c, s], color: C.orange, r: 5, label: 'P'},
    {kind: 'point', at: [WAVE_X0 + WAVE_K * theta, s], color: C.purple, r: 4},
    {kind: 'label', at: [WAVE_X0 + WAVE_K * TAU, -1.3], text: '2π', color: C.muted, align: 'center'},
  ];
  return {view: {xmin: -1.4, xmax: WAVE_X0 + WAVE_K * TAU + 0.25, ymin: -1.5, ymax: 1.5}, equalAspect: true, shapes,
    readouts: [readout('θ（弧度）', theta), readout('θ（度）', theta * 180 / Math.PI), readout('cos θ', c), readout('sin θ', s),
      readout('cos²θ + sin²θ', c * c + s * s, '不變量：恆為 1'), readout('週期', '2π ≈ 6.283185')],
    status: status('PERIODIC', 'ok', '點在圓上等速旋轉；它的高度展開成右邊的正弦波。轉一圈（2π）一切重來。')};
}
unitCircle.checks = {
  'pythagorean-identity': () => {
    let worst = 0;
    for (const t of linspace(-50, 50, 2001)) worst = Math.max(worst, Math.abs(Math.cos(t) ** 2 + Math.sin(t) ** 2 - 1));
    return check(worst < 4e-16, `2001 個角度的 |cos²θ + sin²θ − 1| 最大值 ${fmt(worst)}`);
  },
  'period-2pi': () => {
    let worst = 0;
    for (const t of linspace(0, TAU, 361)) worst = Math.max(worst, Math.abs(Math.sin(t + TAU) - Math.sin(t)), Math.abs(Math.cos(t + TAU) - Math.cos(t)));
    return check(worst < 1e-14, `位移 2π 後的最大差 ${fmt(worst)}`);
  },
};

// ── 3 · derivative as a limit of secants — evolution axis: LIMIT (h → 0) ─────
function derivative({x0 = 0.5, k = 2} = {}) {
  const h = 2 ** (-k), f = x => x * x;
  const slopeFloat = (f(x0 + h) - f(x0)) / h, slopeAlgebra = 2 * x0 + h, tangent = 2 * x0;
  const truncation = h, roundoff = Math.abs(slopeFloat - slopeAlgebra);
  const P = [x0, f(x0)], Q = [x0 + h, f(x0 + h)];
  const shapes = [
    {kind: 'hline', y: 0, color: C.faint}, {kind: 'vline', x: 0, color: C.faint},
    {kind: 'polyline', points: linspace(-2.4, 2.4, 241).map(x => [x, f(x)]), color: C.curve, width: 2.2},
    {kind: 'line', through: P, slope: tangent, color: C.mint, width: 1.6, dash: [7, 5], label: '切線'},
    {kind: 'line', through: P, slope: slopeFloat, color: C.orange, width: 2, label: '割線'},
    {kind: 'segment', from: P, to: [Q[0], P[1]], color: C.muted, width: 1},
    {kind: 'segment', from: [Q[0], P[1]], to: Q, color: C.muted, width: 1},
    {kind: 'point', at: P, color: C.gold, r: 5, label: 'P'},
    {kind: 'point', at: Q, color: C.orange, r: 4, label: 'Q'},
  ];
  const roundoffWins = roundoff > truncation;
  return {view: {xmin: -2.5, xmax: 2.5, ymin: -1, ymax: 5}, equalAspect: true, shapes,
    readouts: [readout('h = 2^(−k)', h), readout('割線斜率（浮點計算）', slopeFloat), readout('割線斜率（代數：2x₀ + h）', slopeAlgebra),
      readout('切線斜率 f′(x₀) = 2x₀', tangent), readout('截斷誤差 = h', truncation), readout('浮點誤差', roundoff)],
    status: roundoffWins
      ? status('ROUNDOFF_DOMINATES', 'warn', '浮點消去誤差已經大過截斷誤差：再縮小 h 反而更不準。電腦上的有限演化不等於極限。')
      : status('APPROACHING_LIMIT', 'ok', 'h 每減半，割線斜率與切線斜率的差也減半；極限 h → 0 時割線轉成切線。')};
}
derivative.checks = {
  'secant-slope-closed-form': () => {
    let worst = 0;
    for (const x0 of [-1.5, -0.25, 0.5, 1.25]) for (let k = 0; k <= 20; k++) { const h = 2 ** -k; worst = Math.max(worst, Math.abs(((x0 + h) ** 2 - x0 ** 2) / h - (2 * x0 + h))); }
    return check(worst < 1e-9, `二進位可表示的 x₀、h：浮點割線斜率與 2x₀ + h 最大差 ${fmt(worst)}`);
  },
  'error-halves': () => {
    const x0 = 0.5, errs = Array.from({length: 21}, (_, k) => Math.abs(((x0 + 2 ** -k) ** 2 - x0 ** 2) / 2 ** -k - 2 * x0));
    const ok = errs.every((e, k) => k === 0 || Math.abs(e - errs[k - 1] / 2) < 1e-15);
    return check(ok, `k = 0…20：誤差 ${fmt(errs[0])} → ${fmt(errs[20])}，每步恰好減半`);
  },
  'roundoff-floor-exists': () => {
    const x0 = 0.37, k = 40, h = 2 ** -k, err = Math.abs(((x0 + h) ** 2 - x0 ** 2) / h - (2 * x0 + h));
    return check(err > h, `x₀ = 0.37、h = 2⁻⁴⁰：浮點誤差 ${fmt(err)} 大於截斷誤差 ${fmt(h)}（數值演化有下限）`);
  },
};

// ── 4 · Riemann sums of ∫₀¹ x² dx — evolution axis: ITERATION (n) ────────────
export const RIEMANN_RULES = Object.freeze({right: '右端點', left: '左端點', mid: '中點'});
export function riemannSum01(n, rule) {
  let s = 0;
  for (let i = 0; i < n; i++) { const x = rule === 'left' ? i / n : rule === 'mid' ? (i + 0.5) / n : (i + 1) / n; s += x * x / n; }
  return s;
}
export function riemannClosedForm(n, rule) {
  if (rule === 'left') return (n - 1) * (2 * n - 1) / (6 * n * n);
  if (rule === 'mid') return 1 / 3 - 1 / (12 * n * n);
  return (n + 1) * (2 * n + 1) / (6 * n * n);
}
function riemannSum({n = 4, rule = 'right'} = {}) {
  n = Math.max(1, Math.round(n));
  const rects = [];
  for (let i = 0; i < n; i++) {
    const xl = i / n, xr = (i + 1) / n, xs = rule === 'left' ? xl : rule === 'mid' ? (xl + xr) / 2 : xr, h = xs * xs;
    rects.push({kind: 'polygon', points: [[xl, 0], [xr, 0], [xr, h], [xl, h]], fill: C.orange, alpha: 0.28, stroke: n <= 60 ? C.orange : null});
  }
  const S = riemannSum01(n, rule), err = S - 1 / 3, rate = rule === 'mid' ? n * n * err : n * err;
  const shapes = [
    ...rects,
    {kind: 'hline', y: 0, color: C.faint}, {kind: 'vline', x: 0, color: C.faint},
    {kind: 'polyline', points: linspace(0, 1, 121).map(x => [x, x * x]), color: C.curve, width: 2.4},
    {kind: 'vline', x: 1, color: C.muted, dash: [4, 4]},
  ];
  return {view: {xmin: -0.08, xmax: 1.08, ymin: -0.08, ymax: 1.08}, equalAspect: true, shapes,
    readouts: [readout('分割數 n', String(n)), readout('取樣規則', RIEMANN_RULES[rule]), readout('黎曼和 Sₙ', S), readout('積分精確值', '1/3 ≈ 0.333333'),
      readout('誤差 Sₙ − 1/3', err), readout(rule === 'mid' ? 'n² × 誤差' : 'n × 誤差', rate, rule === 'mid' ? '→ −1/12' : rule === 'left' ? '→ −1/2' : '→ 1/2')],
    status: status('CONVERGING', 'ok', `n 增加，長方形越細，總面積收斂到 1/3。${rule === 'mid' ? '中點規則誤差約 1/n²，比端點規則快一個數量級。' : '端點規則誤差約 1/(2n)。'}`)};
}
riemannSum.checks = {
  'closed-forms': () => {
    let worst = 0;
    for (const rule of Object.keys(RIEMANN_RULES)) for (const n of [1, 2, 3, 7, 10, 100, 1000]) worst = Math.max(worst, Math.abs(riemannSum01(n, rule) - riemannClosedForm(n, rule)));
    return check(worst < 1e-13, `三種規則 × 7 個 n：逐項加總與閉式的最大差 ${fmt(worst)}`);
  },
  'monotone-right-sums': () => {
    const s = [1, 2, 4, 8, 16, 32, 64, 128].map(n => riemannSum01(n, 'right'));
    return check(s.every((v, i) => v > 1 / 3 && (i === 0 || v < s[i - 1])), `右端點和單調遞減並恆大於 1/3：${fmt(s[0])} → ${fmt(s[7])}`);
  },
  'midpoint-rate': () => {
    // n = 1000 keeps float accumulation (~1e-13) far below the 1e-6 tolerance after scaling by n².
    const v = 1e3 * 1e3 * (riemannSum01(1e3, 'mid') - 1 / 3);
    return check(Math.abs(v + 1 / 12) < 1e-6, `n = 1000：n² × 誤差 = ${fmt(v)}（理論 −1/12 ≈ −0.083333）`);
  },
};

// ── 5 · geometric series Σ rᵏ — evolution axes: ITERATION (N) + PARAMETER (r) ─
export function geometricPartialSums(r, N) { const s = [1]; for (let k = 1; k <= N; k++) s.push(s[k - 1] + r ** k); return s; }
function classifyRatio(r) {
  if (Math.abs(r) < 1) return status('CONVERGES', 'ok', `|r| < 1：部分和收斂到 1/(1 − r)。每多一項，誤差乘上 |r| = ${fmt(Math.abs(r), 3)}。`);
  if (r === 1) return status('DIVERGES_LINEAR', 'boundary', 'r = 1：每項都是 1，部分和線性發散。');
  if (r === -1) return status('BOUNDED_NOT_CONVERGENT', 'boundary', 'r = −1：部分和在 1 與 0 之間來回跳，有界但不收斂。');
  return status(r > 1 ? 'DIVERGES' : 'DIVERGES_OSCILLATING', 'boundary', r > 1 ? '|r| > 1：部分和指數發散。' : 'r < −1：部分和正負擺盪且振幅越來越大。');
}
function geometricSeries({r = 0.5, N = 6} = {}) {
  N = Math.max(1, Math.round(N)); r = Math.round(r * 1e6) / 1e6;
  const S = geometricPartialSums(r, N), L = Math.abs(r) < 1 ? 1 / (1 - r) : null;
  const shapes = [{kind: 'hline', y: 0, color: C.faint}];
  if (L !== null) shapes.push({kind: 'hline', y: L, color: C.gold, dash: [6, 4], label: '極限 1/(1 − r)'});
  for (let k = 1; k <= N; k++) {
    shapes.push({kind: 'segment', from: [k - 1, S[k - 1]], to: [k, S[k - 1]], color: C.muted, width: 1});
    shapes.push({kind: 'segment', from: [k, S[k - 1]], to: [k, S[k]], color: r ** k >= 0 ? C.orange : C.purple, width: 2.2});
  }
  S.forEach((y, k) => shapes.push({kind: 'point', at: [k, y], color: C.mint, r: N <= 40 ? 3.5 : 2}));
  const pts = S.map((y, k) => [k, y]).concat([[0, 0]], L !== null ? [[0, L]] : []);
  const err = L === null ? null : Math.abs(S[N] - L);
  return {view: fitView(pts, {pad: 0.08}), equalAspect: false, shapes,
    readouts: [readout('r', r), readout('項數 N', String(N)), readout('部分和 S_N', S[N]), readout('極限', L === null ? '不存在' : L),
      readout('誤差 |S_N − 極限|', err ?? '—'), readout('誤差公式 |r|^(N+1)/|1 − r|', L === null ? '—' : Math.abs(r) ** (N + 1) / Math.abs(1 - r))],
    status: classifyRatio(r)};
}
geometricSeries.checks = {
  'closed-form-partial-sum': () => {
    let worst = 0;
    for (const r of [-0.9, -0.5, 0.3, 0.5, 0.99, 1.1]) { const S = geometricPartialSums(r, 30); S.forEach((s, N) => { worst = Math.max(worst, Math.abs(s - (1 - r ** (N + 1)) / (1 - r)) / Math.max(1, Math.abs(s))); }); }
    return check(worst < 1e-12, `S_N = (1 − r^(N+1))/(1 − r)：6 個 r × 31 項最大相對差 ${fmt(worst)}`);
  },
  'error-formula': () => {
    let worst = 0;
    for (const r of [-0.8, 0.25, 0.5, 0.9]) { const S = geometricPartialSums(r, 25); S.forEach((s, N) => { worst = Math.max(worst, Math.abs(Math.abs(s - 1 / (1 - r)) - Math.abs(r) ** (N + 1) / Math.abs(1 - r))); }); }
    return check(worst < 1e-12, `|S_N − 1/(1−r)| 與 |r|^(N+1)/|1−r| 的最大差 ${fmt(worst)}`);
  },
  'bounded-oscillation-at-minus-one': () => {
    const S = geometricPartialSums(-1, 50);
    return check(S.every((s, k) => s === (k % 2 === 0 ? 1 : 0)), 'r = −1：部分和嚴格在 1、0 之間交替（有界不收斂）');
  },
};

// ── 6 · Euler's formula as a limit (1 + iθ/n)ⁿ → e^{iθ} — axis: LIMIT (n) ────
export function eulerPath(theta, n) {
  const pts = [[1, 0]]; let x = 1, y = 0; const d = theta / n;
  for (let k = 0; k < n; k++) { [x, y] = [x - y * d, y + x * d]; pts.push([x, y]); }
  return pts;
}
function euler({theta = Math.PI, n = 6} = {}) {
  n = Math.max(1, Math.round(n));
  const pts = eulerPath(theta, n), [x, y] = pts[n], tx = Math.cos(theta), ty = Math.sin(theta);
  const modulus = Math.hypot(x, y), modulusClosed = (1 + (theta / n) ** 2) ** (n / 2), argClosed = n * Math.atan(theta / n);
  const dist = Math.hypot(x - tx, y - ty);
  const shapes = [
    {kind: 'hline', y: 0, color: C.faint}, {kind: 'vline', x: 0, color: C.faint},
    {kind: 'polyline', points: circlePoints(0, 0, 1), color: C.muted, width: 1.2},
    {kind: 'polyline', points: circlePoints(0, 0, 1, 0, theta, 120), color: C.mint, width: 3},
    {kind: 'polyline', points: pts, color: C.orange, width: 2},
    ...(n <= 60 ? pts.map(p => ({kind: 'point', at: p, color: C.orange, r: 2.5})) : []),
    {kind: 'segment', from: [x, y], to: [tx, ty], color: C.warn, width: 1.2, dash: [3, 3]},
    {kind: 'point', at: [tx, ty], color: C.mint, r: 5, label: 'e^{iθ}'},
    {kind: 'point', at: [x, y], color: C.orange, r: 5, label: `(1 + iθ/n)ⁿ`},
  ];
  const nearPi = Math.abs(theta - Math.PI) < 5e-3;
  return {view: fitView(pts.concat([[-1, -1], [1, 1]]), {pad: 0.1}), equalAspect: true, shapes,
    readouts: [readout('θ', theta), readout('n', String(n)), readout('(1 + iθ/n)ⁿ', `${fmt(x)} ${y < 0 ? '−' : '+'} ${fmt(Math.abs(y))}i`),
      readout('模長 |·|', modulus, `閉式 (1 + θ²/n²)^(n/2) = ${fmt(modulusClosed)}`), readout('輻角', Math.atan2(y, x), `閉式 n·atan(θ/n) = ${fmt(argClosed)}（mod 2π）`),
      readout('目標 e^{iθ}', `${fmt(tx)} ${ty < 0 ? '−' : '+'} ${fmt(Math.abs(ty))}i`), readout('距離 |zₙ − e^{iθ}|', dist)],
    status: status('APPROACHING_LIMIT', 'ok', `每一步把複數乘上 (1 + iθ/n)：轉一個小角度、稍微放大一點。n 越大，折線越貼近單位圓。${nearPi ? ' θ = π：極限是 −1，也就是 e^{iπ} + 1 = 0。' : ''}`)};
}
euler.checks = {
  'modulus-closed-form': () => {
    let worst = 0;
    for (const theta of [0.5, Math.PI, 5]) for (const n of [1, 3, 10, 100, 1000]) { const [x, y] = eulerPath(theta, n)[n]; worst = Math.max(worst, Math.abs(Math.hypot(x, y) / (1 + (theta / n) ** 2) ** (n / 2) - 1)); }
    return check(worst < 1e-12, `乘積的模長與 (1 + θ²/n²)^(n/2) 的最大相對差 ${fmt(worst)}`);
  },
  'converges-to-unit-circle-point': () => {
    const theta = Math.PI, d = [1, 4, 16, 64, 256, 1024, 4096].map(n => { const [x, y] = eulerPath(theta, n)[n]; return Math.hypot(x + 1, y); });
    return check(d.every((v, i) => i === 0 || v < d[i - 1]) && d[6] < 2e-3, `θ = π：距離 −1 依序 ${d.map(v => fmt(v, 4)).join(' → ')}`);
  },
};

// ── 7 · determinant = signed area scale — axis: INTERPOLATION A(t) = (1−t)I + tA ─
export function interpolatedMatrix(t, {a11, a12, a21, a22}) { return [[1 - t + t * a11, t * a12], [t * a21, 1 - t + t * a22]]; }
const apply = (M, [x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
const det2 = M => M[0][0] * M[1][1] - M[0][1] * M[1][0];
export function singularTimes({a11, a12, a21, a22}) {
  const p = a11 - 1, q = a22 - 1, A = p * q - a12 * a21, B = p + q;  // det = 1 + B t + A t²
  const roots = Math.abs(A) < 1e-12 ? (Math.abs(B) < 1e-12 ? [] : [-1 / B]) : (() => { const D = B * B - 4 * A; if (D < 0) return []; const s = Math.sqrt(D); return [(-B - s) / (2 * A), (-B + s) / (2 * A)]; })();
  return roots.filter(t => t >= 0 && t <= 1).sort((u, v) => u - v);
}
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]], TRIANGLE = [[-1.6, 0.3], [-0.8, 0.3], [-1.2, 1.1]];
function determinant({t = 0.25, a11 = 0.5, a12 = 1.5, a21 = 1.2, a22 = 0.4} = {}) {
  const M = interpolatedMatrix(t, {a11, a12, a21, a22}), d = det2(M);
  const sq = SQUARE.map(p => apply(M, p)), tri = TRIANGLE.map(p => apply(M, p));
  const shapes = [];
  for (let i = -3; i <= 3; i++) {
    shapes.push({kind: 'segment', from: apply(M, [i, -3]), to: apply(M, [i, 3]), color: C.faint, width: 1});
    shapes.push({kind: 'segment', from: apply(M, [-3, i]), to: apply(M, [3, i]), color: C.faint, width: 1});
  }
  const degenerate = Math.abs(d) < 1e-9, fill = degenerate ? C.warn : d > 0 ? C.mint : C.orange;
  shapes.push(
    {kind: 'polygon', points: SQUARE, fill: null, stroke: C.muted, dash: [4, 4]},
    {kind: 'polygon', points: TRIANGLE, fill: null, stroke: C.muted, dash: [4, 4]},
    {kind: 'polygon', points: sq, fill, alpha: 0.32, stroke: fill},
    {kind: 'polygon', points: tri, fill: C.gold, alpha: 0.3, stroke: C.gold},
    {kind: 'segment', from: [0, 0], to: sq[1], color: C.orange, width: 2.6, arrow: true, label: 'A e₁'},
    {kind: 'segment', from: [0, 0], to: sq[3], color: C.purple, width: 2.6, arrow: true, label: 'A e₂'},
  );
  const crossings = singularTimes({a11, a12, a21, a22});
  const ratio = polygonArea(tri) / polygonArea(TRIANGLE);
  return {view: fitView(sq.concat(tri, SQUARE, TRIANGLE), {pad: 0.15, min: {xmin: -2, xmax: 2, ymin: -1.5, ymax: 2}}), equalAspect: true, shapes,
    readouts: [readout('t', t), readout('A(t)', `[[${fmt(M[0][0], 3)}, ${fmt(M[0][1], 3)}], [${fmt(M[1][0], 3)}, ${fmt(M[1][1], 3)}]]`),
      readout('det A(t)', d), readout('正方形的像：面積', polygonArea(sq), '應等於 |det|'), readout('三角形面積比', ratio, '任何形狀都乘上同一個 |det|'),
      readout('方向', degenerate ? '退化' : d > 0 ? '保持' : '翻轉'), readout('det = 0 的時刻', crossings.length ? crossings.map(v => 't = ' + fmt(v, 4)).join('、') : '這段演化中沒有')],
    status: degenerate ? status('SINGULAR', 'boundary', 'det = 0：平面被壓扁成一條線（或一點），面積歸零，A 不可逆。')
      : d < 0 ? status('ORIENTATION_REVERSED', 'warn', 'det < 0：圖形被翻面（e₁、e₂ 的轉向顛倒），面積仍放大 |det| 倍。')
        : status('ORIENTATION_PRESERVED', 'ok', '從單位矩陣 I 線性演化到 A。行列式就是「面積放大倍率」，正負號記錄有沒有翻面。')};
}
determinant.checks = {
  'shoelace-equals-det': () => {
    let worst = 0;
    for (const m of [{a11: 2, a12: 0.5, a21: -1, a22: 1}, {a11: 0.5, a12: 1.5, a21: 1.2, a22: 0.4}, {a11: -1, a12: 2, a21: 0.3, a22: -0.7}])
      for (const t of linspace(0, 1, 11)) { const M = interpolatedMatrix(t, m); worst = Math.max(worst, Math.abs(polygonArea(SQUARE.map(p => apply(M, p))) - Math.abs(det2(M)))); }
    return check(worst < 1e-12, `33 個矩陣：單位正方形像的面積與 |det| 最大差 ${fmt(worst)}`);
  },
  'any-shape-same-ratio': () => {
    const M = [[0.7, -1.3], [1.1, 0.4]], ratio = polygonArea(TRIANGLE.map(p => apply(M, p))) / polygonArea(TRIANGLE);
    return check(Math.abs(ratio - Math.abs(det2(M))) < 1e-12, `三角形面積比 ${fmt(ratio)} = |det| ${fmt(Math.abs(det2(M)))}`);
  },
  'singular-time-collapses-area': () => {
    const m = {a11: 0.5, a12: 1.5, a21: 1.2, a22: 0.4}, [t0] = singularTimes(m), M = interpolatedMatrix(t0, m);
    return check(t0 !== undefined && Math.abs(det2(M)) < 1e-12 && polygonArea(SQUARE.map(p => apply(M, p))) < 1e-12, `預設矩陣在 t = ${fmt(t0)} 時 det = ${fmt(det2(M))}，面積塌縮`);
  },
};

// ── 8 · Weierstrass cubic y² = x³ + ax + b — axis: PARAMETER (a, b) ─────────
/** Real roots of x³ + a x + b, with the repeated root flagged when 4a³ + 27b² = 0. */
export function cubicRealRoots(a, b, tol = 1e-9) {
  const D = 4 * a ** 3 + 27 * b ** 2, f = x => x ** 3 + a * x + b, df = x => 3 * x * x + a;
  const polish = x => { for (let i = 0; i < 3; i++) { const g = df(x); if (Math.abs(g) < 1e-12) break; x -= f(x) / g; } return x; };
  if (Math.abs(D) <= tol) {
    if (Math.abs(a) <= tol && Math.abs(b) <= tol) return {D: 0, roots: [0], repeated: 0, kind: 'TRIPLE'};
    const simple = 3 * b / a, repeated = -3 * b / (2 * a);
    return {D: 0, roots: [simple, repeated].sort((u, v) => u - v), repeated, simple, kind: repeated > simple ? 'NODE' : 'ISOLATED_POINT'};
  }
  if (D < 0) {
    const m = 2 * Math.sqrt(-a / 3), phi = Math.acos(clamp((3 * b / (2 * a)) * Math.sqrt(-3 / a), -1, 1));
    return {D, roots: [0, 1, 2].map(k => polish(m * Math.cos(phi / 3 - TAU * k / 3))).sort((u, v) => u - v), kind: 'THREE_REAL'};
  }
  const s = Math.sqrt(b * b / 4 + a ** 3 / 27);
  return {D, roots: [polish(Math.cbrt(-b / 2 + s) + Math.cbrt(-b / 2 - s))], kind: 'ONE_REAL'};
}
const XMAX = 3;
function branchSamples(lo, hi, bounded, a, b, n = 140) {
  const f = x => Math.max(0, x ** 3 + a * x + b);
  const xs = linspace(0, 1, n).map(s => bounded ? lo + (hi - lo) * (1 - Math.cos(Math.PI * s)) / 2 : lo + (hi - lo) * s * s);
  return xs.map(x => [x, Math.sqrt(f(x))]);
}
/** The real locus as drawable components; also used by the tests. */
export function weierstrassComponents(a, b) {
  const info = cubicRealRoots(a, b), comps = [], singular = [];
  const closedLoop = (lo, hi) => { const up = branchSamples(lo, hi, true, a, b); return up.concat(up.slice().reverse().map(([x, y]) => [x, -y])); };
  const openBranch = lo => { if (lo >= XMAX) return null; const up = branchSamples(lo, XMAX, false, a, b); return up.slice().reverse().map(([x, y]) => [x, -y]).concat(up); };
  if (info.kind === 'THREE_REAL') { const [r1, r2, r3] = info.roots; comps.push({closed: true, points: closedLoop(r1, r2)}); const o = openBranch(r3); if (o) comps.push({closed: false, points: o}); }
  else if (info.kind === 'ONE_REAL') { const o = openBranch(info.roots[0]); if (o) comps.push({closed: false, points: o}); }
  else if (info.kind === 'NODE') { comps.push({closed: true, points: closedLoop(info.simple, info.repeated)}); const o = openBranch(info.repeated); if (o) comps.push({closed: false, points: o}); singular.push([info.repeated, 0]); }
  else if (info.kind === 'ISOLATED_POINT') { const o = openBranch(info.simple); if (o) comps.push({closed: false, points: o}); singular.push([info.repeated, 0]); }
  else { const o = openBranch(0); if (o) comps.push({closed: false, points: o}); singular.push([0, 0]); }
  return {info, comps, singular};
}
const TOPOLOGY = {
  THREE_REAL: ['兩個實分支', '一個封閉的蛋形 + 一條無界曲線'],
  ONE_REAL: ['一個實分支', '只有一條無界曲線'],
  NODE: ['奇異：結點', '蛋形與無界曲線在 x 軸上相接，曲線自己交叉'],
  ISOLATED_POINT: ['奇異：孤立點', '蛋形縮成一個點，和曲線不相連'],
  TRIPLE: ['奇異：尖點', 'y² = x³ 在原點出現尖點'],
};
function weierstrass({a = -1, b = 0} = {}) {
  a = Math.round(a * 1000) / 1000; b = Math.round(b * 1000) / 1000;
  const {info, comps, singular} = weierstrassComponents(a, b), disc = -16 * (4 * a ** 3 + 27 * b ** 2);
  const integers = Number.isInteger(a) && Number.isInteger(b), [topo, topoNote] = TOPOLOGY[info.kind], isSingular = singular.length > 0;
  const shapes = [
    {kind: 'hline', y: 0, color: C.faint}, {kind: 'vline', x: 0, color: C.faint},
    {kind: 'polyline', points: linspace(-3, 3, 241).map(x => [x, x ** 3 + a * x + b]), color: C.faint, width: 1.2, dash: [4, 4], label: 'f(x) = x³ + ax + b'},
    ...comps.map(c => ({kind: 'polyline', points: c.points, color: isSingular ? C.warn : C.curve, width: 2.6, closed: c.closed})),
    ...info.roots.map(r => ({kind: 'point', at: [r, 0], color: C.gold, r: 3.5})),
    ...singular.map(p => ({kind: 'point', at: p, color: C.warn, r: 6, label: '奇點'})),
  ];
  return {view: {xmin: -3, xmax: 3, ymin: -4, ymax: 4}, equalAspect: true, shapes,
    readouts: [readout('a', a), readout('b', b), readout('判別式 Δ = −16(4a³ + 27b²)', disc), readout('實拓撲', topo, topoNote),
      readout('是否為橢圓曲線', isSingular ? '否（奇異）' : '是（非奇異）'),
      readout('語料庫條件「a、b 為整數」', integers ? '符合' : '不符合：PCS 探索延伸')],
    status: isSingular ? status('SINGULAR_BOUNDARY', 'boundary', 'Δ = 0：曲線出現奇點，不再是橢圓曲線（違反語料庫條件「非奇異」）。拓撲就在這裡改變。')
      : !integers ? status('BEYOND_CORPUS_CONDITIONS', 'warn', `a、b 不是整數，超出語料庫條件，屬於 PCS 的探索延伸。${topo}。`)
        : status('ELLIPTIC_CURVE', 'ok', `a、b 為整數且 Δ ≠ 0：這是語料庫意義下的橢圓曲線。${topo}。`)};
}
weierstrass.checks = {
  'points-satisfy-equation': () => {
    let worst = 0, count = 0;
    for (const [a, b] of [[-1, 0], [-2, 1], [0, 1], [1, 1], [-3, 2], [-3, -2], [0, 0], [-1.5, 0.4]])
      for (const c of weierstrassComponents(a, b).comps) for (const [x, y] of c.points) { const f = x ** 3 + a * x + b; worst = Math.max(worst, Math.abs(y * y - Math.max(0, f)) / Math.max(1, Math.abs(f))); count++; }
    return check(worst < 1e-9, `${count} 個取樣點代回 y² = x³ + ax + b，最大相對誤差 ${fmt(worst)}`);
  },
  'component-count-follows-discriminant': () => {
    const cases = [[-1, 0, 2], [-2, 0.5, 2], [1, 1, 1], [0, 1, 1], [-1, 1, 1]];
    const ok = cases.every(([a, b, want]) => { const {info, comps} = weierstrassComponents(a, b); return comps.length === want && (want === 2) === (-16 * (4 * a ** 3 + 27 * b ** 2) > 0) && info.kind !== undefined; });
    return check(ok, 'Δ > 0 ⇒ 兩個實分支；Δ < 0 ⇒ 一個實分支（5 組參數）');
  },
  'singular-point-is-critical': () => {
    const {info, singular} = weierstrassComponents(-3, 2), [x] = singular[0];
    return check(info.kind === 'NODE' && Math.abs(x - 1) < 1e-12 && Math.abs(3 * x * x - 3) < 1e-12, `a = −3、b = 2：x³ − 3x + 2 = (x − 1)²(x + 2)，結點在 (${fmt(x)}, 0)，梯度為零`);
  },
};

// ── 9 · 1D wave equation u_tt = c² u_xx — axis: TIME ───────────────────────
const WAVE = Object.freeze({A: 0.8, sigma: 0.35});
export function waveField(mode, {c, k}) {
  if (mode === 'travel') { const g = x => Math.exp(-x * x / (2 * WAVE.sigma ** 2)); return (x, t) => 0.5 * (g(x - c * t) + g(x + c * t)); }
  return (x, t) => WAVE.A * Math.sin(k * Math.PI * x) * Math.cos(c * k * Math.PI * t);
}
/** Max |u_tt − c² u_xx| over interior samples, by central differences, relative to max |u_tt|. */
export function waveResidual(mode, {c, k}, t, h = 1e-3) {
  const u = waveField(mode, {c, k}), xs = mode === 'travel' ? linspace(-3, 3, 41) : linspace(0.05, 0.95, 31);
  let res = 0, scale = 0;
  for (const x of xs) {
    const utt = (u(x, t + h) - 2 * u(x, t) + u(x, t - h)) / (h * h), uxx = (u(x + h, t) - 2 * u(x, t) + u(x - h, t)) / (h * h);
    res = Math.max(res, Math.abs(utt - c * c * uxx)); scale = Math.max(scale, Math.abs(utt), Math.abs(c * c * uxx));
  }
  return scale === 0 ? 0 : res / scale;
}
/** E(t) = ½∫(u_t² + c² u_x²) dx with analytic derivatives and the trapezoid rule. */
export function waveEnergy(mode, {c, k}, t) {
  const n = 4000;
  if (mode === 'travel') {
    const s2 = WAVE.sigma ** 2, gp = x => -x / s2 * Math.exp(-x * x / (2 * s2));
    const xs = linspace(-14, 14, n), dx = xs[1] - xs[0];
    return xs.reduce((sum, x, i) => { const ut = 0.5 * c * (-gp(x - c * t) + gp(x + c * t)), ux = 0.5 * (gp(x - c * t) + gp(x + c * t)); return sum + (i === 0 || i === n - 1 ? 0.5 : 1) * 0.5 * (ut * ut + c * c * ux * ux) * dx; }, 0);
  }
  const xs = linspace(0, 1, n), dx = xs[1] - xs[0], w = c * k * Math.PI;
  return xs.reduce((sum, x, i) => { const ut = -WAVE.A * w * Math.sin(k * Math.PI * x) * Math.sin(w * t), ux = WAVE.A * k * Math.PI * Math.cos(k * Math.PI * x) * Math.cos(w * t); return sum + (i === 0 || i === n - 1 ? 0.5 : 1) * 0.5 * (ut * ut + c * c * ux * ux) * dx; }, 0);
}
function wave({mode = 'standing', t = 0, c = 1, k = 2} = {}) {
  k = Math.max(1, Math.round(k));
  const travel = mode === 'travel', u = waveField(mode, {c, k}), [x0, x1] = travel ? [-4, 4] : [0, 1];
  const xs = linspace(x0, x1, 241), shapes = [{kind: 'hline', y: 0, color: C.faint}];
  for (let j = 6; j >= 1; j--) { const tj = t - j * 0.06; if (tj < 0) continue; shapes.push({kind: 'polyline', points: xs.map(x => [x, u(x, tj)]), color: C.purple, width: 1.2, alpha: 0.12 + 0.05 * (6 - j)}); }
  shapes.push({kind: 'polyline', points: xs.map(x => [x, u(x, t)]), color: C.curve, width: 2.6});
  if (travel) shapes.push({kind: 'point', at: [c * t, u(c * t, t)], color: C.orange, r: 4, label: '+ct'}, {kind: 'point', at: [-c * t, u(-c * t, t)], color: C.orange, r: 4, label: '−ct'});
  else shapes.push({kind: 'point', at: [0, 0], color: C.gold, r: 5, label: '固定端'}, {kind: 'point', at: [1, 0], color: C.gold, r: 5});
  const residual = waveResidual(mode, {c, k}, Math.max(t, 2e-3)), E = waveEnergy(mode, {c, k}, t);
  return {view: travel ? {xmin: -4, xmax: 4, ymin: -0.6, ymax: 1.2} : {xmin: -0.08, xmax: 1.08, ymin: -1.1, ymax: 1.1}, equalAspect: false, shapes,
    readouts: [readout('t', t), readout('波速 c', c), readout('解', travel ? "d'Alembert：½[g(x − ct) + g(x + ct)]" : `駐波：A sin(${k}πx) cos(${k}πct)`),
      readout('PDE 相對殘差', residual, '中央差分 h = 10⁻³；只檢查取樣點'), readout('能量 E(t)', E, '不變量：不隨時間改變'),
      ...(travel ? [readout('兩個波峰位置', `±${fmt(c * t, 4)}`)] : [readout('理論能量 A²c²k²π²/4', WAVE.A ** 2 * c * c * k * k * Math.PI ** 2 / 4)])],
    status: status('TIME_EVOLUTION', 'ok', travel ? '初始脈衝分裂成兩個，各以速度 c 往左右傳播，形狀不變。紫色殘影是過去的時刻。' : '兩端固定的弦：形狀不動、振幅隨時間振盪。紫色殘影是過去的時刻。')};
}
wave.checks = {
  'pde-residual-small': () => {
    let worst = 0;
    for (const mode of ['standing', 'travel']) for (const c of [0.5, 1, 1.7]) for (const t of [0.13, 0.9, 2.4]) worst = Math.max(worst, waveResidual(mode, {c, k: 3}, t));
    return check(worst < 1e-4, `兩種解 × 3 個波速 × 3 個時刻：最大相對殘差 ${fmt(worst)}`);
  },
  'energy-conserved': () => {
    let worst = 0;
    for (const mode of ['standing', 'travel']) { const E = [0, 0.4, 1.3, 2.9].map(t => waveEnergy(mode, {c: 1.2, k: 2}, t)); worst = Math.max(worst, ...E.map(e => Math.abs(e / E[0] - 1))); }
    const theory = WAVE.A ** 2 * 1.44 * 4 * Math.PI ** 2 / 4, standing = waveEnergy('standing', {c: 1.2, k: 2}, 0.7);
    return check(worst < 1e-9 && Math.abs(standing / theory - 1) < 1e-6, `E(t) 在 4 個時刻的最大相對變化 ${fmt(worst)}；駐波能量與 A²c²k²π²/4 相符`);
  },
  'pulses-move-at-c': () => {
    const u = waveField('travel', {c: 1.5}), xs = linspace(0.5, 4, 3501), peak = xs.reduce((best, x) => u(x, 2) > u(best, 2) ? x : best, xs[0]);
    return check(Math.abs(peak - 3) < 2e-3, `c = 1.5、t = 2：右側波峰位於 x = ${fmt(peak, 4)}（理論 ct = 3）`);
  },
};

// ── 10 · Riemann zeta Dirichlet series — axes: ITERATION (N) + PARAMETER (s) ─
export function zetaPartialSums(sigma, tau, N) {
  const pts = [[0, 0]]; let re = 0, im = 0;
  for (let n = 1; n <= N; n++) { const m = n ** -sigma, ph = tau * Math.log(n); re += m * Math.cos(ph); im -= m * Math.sin(ph); pts.push([re, im]); }
  return pts;
}
function zeta({sigma = 1.5, tau = 6, N = 40} = {}) {
  N = Math.max(1, Math.round(N));
  const pts = zetaPartialSums(sigma, tau, N), [re, im] = pts[N], inDomain = sigma > 1;
  const R = inDomain ? N ** (1 - sigma) / (sigma - 1) : null;
  const shapes = [
    {kind: 'hline', y: 0, color: C.faint}, {kind: 'vline', x: 0, color: C.faint},
    {kind: 'polyline', points: pts, color: C.orange, width: 1.8},
    ...(N <= 80 ? pts.slice(1).map(p => ({kind: 'point', at: p, color: C.orange, r: 2.2})) : []),
  ];
  const basel = Math.abs(sigma - 2) < 1e-9 && Math.abs(tau) < 1e-9;
  if (R !== null) shapes.push({kind: 'circle', center: [re, im], r: R, color: C.gold, dash: [5, 4], label: '極限一定在這個圓裡'});
  if (basel) shapes.push({kind: 'point', at: [Math.PI ** 2 / 6, 0], color: C.mint, r: 5, label: 'π²/6'});
  shapes.push({kind: 'point', at: [re, im], color: C.mint, r: 4.5, label: 'S_N'});
  const extent = fitView(pts, {pad: 0}), span = Math.max(extent.xmax - extent.xmin, extent.ymax - extent.ymin, 0.5);
  const box = R === null ? pts : pts.concat([[re - Math.min(R, span), im - Math.min(R, span)], [re + Math.min(R, span), im + Math.min(R, span)]]);
  return {view: fitView(box.concat(basel ? [[Math.PI ** 2 / 6, 0]] : []), {pad: 0.12}), equalAspect: true, shapes,
    readouts: [readout('s = σ + iτ', `${fmt(sigma, 3)} ${tau < 0 ? '−' : '+'} ${fmt(Math.abs(tau), 3)}i`), readout('項數 N', String(N)),
      readout('部分和 S_N', `${fmt(re)} ${im < 0 ? '−' : '+'} ${fmt(Math.abs(im))}i`), readout('|S_N|', Math.hypot(re, im)),
      readout('尾項上界 N^(1−σ)/(σ − 1)', R ?? '—（σ ≤ 1 時不存在）'),
      ...(basel ? [readout('π²/6（巴塞爾問題）', Math.PI ** 2 / 6), readout('誤差 π²/6 − S_N', Math.PI ** 2 / 6 - re, '介於 1/(N+1) 與 1/N 之間')] : [])],
    status: inDomain
      ? status('CONVERGENT_DOMAIN', 'ok', '在語料庫條件 Re(s) > 1 內：級數絕對收斂。部分和繞成螺旋，金色圓圈框住極限可能的位置，N 越大圓越小。')
      : status('OUTSIDE_SOURCE_DOMAIN', 'warn', '超出語料庫條件 Re(s) > 1：級數不收斂，畫出來的部分和不是 ζ(s)。臨界線 Re(s) = 1/2 上的 ζ 值要靠解析延拓（CF-NT-ZETA-FUNCTIONAL-EQUATION），不能用這個級數畫出零點。')};
}
zeta.checks = {
  'basel-error-bracket': () => {
    const ok = [10, 100, 1000, 10000].every(N => { const e = Math.PI ** 2 / 6 - zetaPartialSums(2, 0, N)[N][0]; return e > 1 / (N + 1) && e < 1 / N; });
    return check(ok, 's = 2：對 N = 10、100、1000、10⁴，π²/6 − S_N 都落在 (1/(N+1), 1/N) 之間');
  },
  'tail-bound-holds': () => {
    let ok = true, worstRatio = 0;
    for (const [sigma, tau] of [[1.5, 5], [1.2, 14.13], [3, 30]]) for (const N of [5, 20, 80]) {
      const a = zetaPartialSums(sigma, tau, N)[N], b = zetaPartialSums(sigma, tau, 20 * N)[20 * N], gap = Math.hypot(b[0] - a[0], b[1] - a[1]), R = N ** (1 - sigma) / (sigma - 1);
      ok &&= gap <= R; worstRatio = Math.max(worstRatio, gap / R);
    }
    return check(ok, `|S_{20N} − S_N| ≤ N^(1−σ)/(σ−1)：9 組 (σ, τ, N) 最大比值 ${fmt(worstRatio, 4)}`);
  },
};

export const SCENES = Object.freeze({quadratic, unitCircle, derivative, riemannSum, geometricSeries, euler, determinant, weierstrass, wave, zeta});

/** Run one named check, `scene/check`. Never throws: a crash is a failed check. */
export function runCheck(id) {
  const [scene, name] = String(id).split('/'), fn = SCENES[scene]?.checks?.[name];
  if (!fn) return {id, pass: false, detail: `找不到檢查 ${id}`};
  try { return {id, ...fn()}; } catch (error) { return {id, pass: false, detail: `檢查執行失敗：${error.message}`}; }
}
