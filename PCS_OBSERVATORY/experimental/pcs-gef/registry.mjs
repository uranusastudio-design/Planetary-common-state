/**
 * PCS-GEF registry — the Geometric Evolution layer for formulas.
 *
 * This is a presentation layer that sits BESIDE the canonical formula corpus
 * (`PCS_OBSERVATORY/data/canonical-formulas/`), never inside it:
 *
 *   - It does not add, edit or upgrade any corpus record, source, locator,
 *     condition or verification status. A linked entry repeats the corpus
 *     expression verbatim (the tests enforce it) and reads everything else
 *     from the corpus bundle at runtime.
 *   - Every entry is an EXPLORATORY_PREVIEW in the sense of
 *     `pcs-formula-eligibility.js`. Nothing here is a SCIENTIFIC_FIGURE.
 *   - Entries not in the corpus are marked CORPUS_NOT_REGISTERED / NEEDS_SOURCE.
 *     No source is invented to fill the gap.
 *
 * Each entry carries the twelve GEF attributes. The Validation attribute is
 * executable: each item names a check in `scenes.mjs` that the tests run.
 */
export const GEF_SCHEMA = 'pcs-gef-entry-v0.1';
export const GEF_REGISTRY_VERSION = 'pcs-gef-registry-0.1.0';

/** The twelve attributes, in display order. Keys are the stored field names. */
export const GEF_ATTRIBUTES = Object.freeze([
  {key: 'formula', en: 'Formula', zh: '公式'},
  {key: 'definition', en: 'Definition', zh: '數學定義'},
  {key: 'geometry', en: 'Geometry', zh: '幾何結構'},
  {key: 'evolution', en: 'Evolution', zh: '演化規則'},
  {key: 'dimension', en: 'Dimension', zh: '維度'},
  {key: 'domain', en: 'Domain', zh: '定義域'},
  {key: 'boundary', en: 'Boundary', zh: '邊界條件'},
  {key: 'symmetry', en: 'Symmetry', zh: '對稱性'},
  {key: 'invariant', en: 'Invariant', zh: '不變量'},
  {key: 'limit', en: 'Limit', zh: '極限行為'},
  {key: 'interaction', en: 'Interaction', zh: '可操作參數'},
  {key: 'validation', en: 'Validation', zh: '數學與數值驗證'},
]);

/** What "evolution" may mean. It is not necessarily physical time. */
export const EVOLUTION_AXES = Object.freeze({
  TIME: {zh: '時間', note: '物理時間或角度等連續流動的量'},
  PARAMETER: {zh: '參數', note: '公式裡的係數連續改變'},
  ITERATION: {zh: '迭代次數', note: '項數、分割數、步數一個一個增加'},
  LIMIT: {zh: '極限過程', note: '某個量趨近一個值（h → 0、n → ∞）'},
  INTERPOLATION: {zh: '插值', note: '從一個物件連續變形成另一個物件'},
  SCALE: {zh: '尺度', note: '放大或縮小觀察的範圍'},
  PRECISION: {zh: '精度', note: '計算位數或容許誤差改變'},
});

/** How an entry relates to the canonical corpus. */
export const CORPUS_RELATION = Object.freeze({
  SAME_FORMULA: 'SAME_FORMULA',       // the corpus record states this formula
  CONTEXT_ONLY: 'CONTEXT_ONLY',       // a related corpus record; NOT the same statement
  NOT_REGISTERED: 'NOT_REGISTERED',   // no corpus record yet → NEEDS_SOURCE
});

/** Registry-wide rules, written as fields so tests and the page can read them. */
export const GEF_PRINCIPLES = Object.freeze({
  use: 'EXPLORATORY_PREVIEW',
  visualizationIsNotProof: true,
  finiteEvolutionIsNotLimit: true,
  evolutionIsNotNecessarilyPhysicalTime: true,
  geometryIsNotSourceEvidence: true,
  structuralSimilarityIsNotEquivalence: true,
  corpusRecordsAreReadNotModified: true,
});

// ── 5D engine experiment helper (schema pcs-geometric-experiment-v0.1) ──────
const layer = (color, order = 0) => ({visible: true, opacity: 0.85, color, width: 1.5, locked: false, order});
const experiment = (name, parameters, objects, time) => ({
  schemaVersion: 'pcs-geometric-experiment-v0.1',
  libraryVersion: GEF_REGISTRY_VERSION,
  name,
  mode: 'PURE_MATHEMATICS',
  unit: 'u',
  precision: 50,
  parameters,
  objects,
  time: {method: 'LINEAR', tolerance: '0.01', ...time},
  analysis: {mode: 'FINITE_DOMAIN', direction: 'POSITIVE', timeA: time.start, timeB: time.end, tolerance: '1e-8'},
  limitations: [
    'PCS-GEF engine template: pure mathematics, not an observation.',
    'Engine time t is the entry\'s evolution parameter, which is not necessarily physical time.',
    'Finite samples are numerical evidence, not proof of a limit.',
  ],
});
const notRegistered = Object.freeze({id: null, relation: CORPUS_RELATION.NOT_REGISTERED, sourceStatus: 'NEEDS_SOURCE'});
const v = (check, claim) => ({check, claim});

const entries = [
  {
    id: 'GEF-ALG-QUADRATIC',
    title: {zh: '二次函數族', en: 'Quadratic family'},
    scene: 'quadratic',
    atlas: ['04-20', '01-01'],
    evolutionAxes: ['PARAMETER'],
    corpus: notRegistered,
    attributes: {
      formula: {display: 'y = a x²', pretty: 'y = a·x²'},
      definition: '對每個實數 x，y 等於 a 乘以 x 的平方。a ≠ 0 時圖形是拋物線：到焦點 F(0, 1/(4a)) 與到準線 y = −1/(4a) 等距的點的集合。',
      geometry: '一條拋物線，加上對稱軸 x = 0、頂點 (0, 0)、焦點與準線。動點 P 連到焦點與準線，兩段長度相等。',
      evolution: {axis: 'PARAMETER', variable: 'a', text: '係數 a 從負到正連續改變：開口由下翻上，|a| 越大越窄；a 經過 0 的瞬間圖形退化成直線。'},
      dimension: {ambient: 2, object: '一維曲線', note: '平面 (x, y)'},
      domain: 'x 為全體實數；a 為實數。',
      boundary: 'a = 0 是邊界：拋物線退化成直線 y = 0，焦點與準線消失，幾何類型改變。',
      symmetry: '對 y 軸鏡射對稱：f(−x) = f(x)。',
      invariant: '整段演化中頂點 (0, 0) 與對稱軸 x = 0 不動；任何一點到焦點與到準線的距離永遠相等。',
      limit: 'a → 0 時焦點飛向無窮遠，曲線趨近直線；|a| → ∞ 時曲線收窄並貼近 y 軸。',
      interaction: [
        {param: 'a', label: '係數 a', min: -3, max: 3, step: 0.01, default: 1, role: 'EVOLUTION'},
        {param: 'p', label: '動點 P 的 x 座標', min: -2.5, max: 2.5, step: 0.01, default: 1, role: 'PROBE'},
      ],
      validation: [v('quadratic/focus-directrix', '|PF| 等於 P 到準線的距離（拋物線的幾何定義）'), v('quadratic/even-symmetry', 'f(−x) = f(x)')],
    },
    engine: experiment('Quadratic family / 二次函數族', {}, [
      {id: 'parabola', type: 'curve', coordinates: ['u', 't*u^2', '0'], domain: ['-2', '2'], resolution: 65, unit: 'u', transforms: [], layer: layer('#7cc8ec')},
    ], {start: '-2', end: '2', samples: 41}),
    engineNote: '引擎時間 t 代表係數 a。',
  },
  {
    id: 'GEF-TRIG-UNIT-CIRCLE',
    title: {zh: '單位圓與三角函數', en: 'Unit circle & trigonometry'},
    scene: 'unitCircle',
    atlas: ['05-21', '01-01'],
    evolutionAxes: ['TIME'],
    corpus: notRegistered,
    attributes: {
      formula: {display: 'x = cos θ, y = sin θ', pretty: '(x, y) = (cos θ, sin θ)'},
      definition: '從 (1, 0) 出發沿單位圓逆時針走過弧長 θ，停下的點的座標定義為 (cos θ, sin θ)。',
      geometry: '單位圓、半徑向量、它在 x 軸與 y 軸上的投影（cos θ、sin θ），以及把高度展開成的正弦波。',
      evolution: {axis: 'TIME', variable: 'θ', text: '角度 θ 隨時間等速增加，點繞圓旋轉；它的高度在右邊畫出正弦波。'},
      dimension: {ambient: 2, object: '圓（一維）＋ 波形（一維）', note: '左半是圓，右半是同一個量對 θ 展開'},
      domain: 'θ 為全體實數。',
      boundary: '沒有邊界；θ 每增加 2π，狀態完全重複。',
      symmetry: '旋轉對稱；cos 是偶函數、sin 是奇函數；sin(θ + π/2) = cos θ。',
      invariant: 'cos²θ + sin²θ = 1（點永遠在單位圓上）。',
      limit: '週期運動沒有極限值；長時間只會無限次重複同一圈。',
      interaction: [{param: 'theta', label: '角度 θ', min: 0, max: 6.283185, step: 0.001, default: 1.047198, role: 'EVOLUTION'}],
      validation: [v('unitCircle/pythagorean-identity', 'cos²θ + sin²θ = 1'), v('unitCircle/period-2pi', '週期為 2π')],
    },
    engine: experiment('Unit circle / 單位圓', {}, [
      {id: 'circle-point', type: 'point', coordinates: ['cospi(2*t)', 'sinpi(2*t)', '0'], unit: 'u', transforms: [], layer: layer('#f1a073')},
      {id: 'circle-reference', type: 'closed_curve', coordinates: ['cospi(2*u)', 'sinpi(2*u)', '0'], domain: ['0', '1'], resolution: 64, unit: 'u', transforms: [], layer: {...layer('#7cc8ec', 1), opacity: 0.3}},
    ], {start: '0', end: '1', samples: 49}),
    engineNote: '引擎時間 t ∈ [0, 1] 對應 θ = 2πt。',
  },
  {
    id: 'GEF-CALC-DERIVATIVE',
    title: {zh: '導數：割線變切線', en: 'Derivative as a limit of secants'},
    scene: 'derivative',
    atlas: ['06-26'],
    evolutionAxes: ['LIMIT', 'PRECISION'],
    corpus: notRegistered,
    attributes: {
      formula: {display: "f'(x₀) = lim_{h→0} (f(x₀+h) − f(x₀)) / h", pretty: "f′(x₀) = lim₍h→0₎ [f(x₀ + h) − f(x₀)] / h，以 f(x) = x² 示範"},
      definition: '函數在 x₀ 的導數是「割線斜率」在 h 趨近 0 時的極限。對 f(x) = x²，割線斜率恰好是 2x₀ + h，極限為 2x₀。',
      geometry: '曲線 y = x²、固定點 P、移動點 Q、通過兩點的割線，以及極限位置的切線。',
      evolution: {axis: 'LIMIT', variable: 'h = 2^(−k)', text: 'k 每增加 1，h 減半，Q 朝 P 靠近，割線繞著 P 轉向切線。k 推得太大時，浮點誤差反而變大。'},
      dimension: {ambient: 2, object: '曲線＋兩條直線', note: '平面 (x, y)'},
      domain: 'x₀ 為實數；h ≠ 0。',
      boundary: 'h = 0 時割線斜率的分母為零，沒有定義；導數只能以極限取得。在電腦上 h 小到約 10⁻⁸ 以下，消去誤差開始主導。',
      symmetry: 'f(x) = x² 為偶函數，導數 2x 為奇函數：f′(−x₀) = −f′(x₀)。',
      invariant: '不論 h 多小，割線都通過 P；割線斜率減切線斜率恆等於 h。',
      limit: 'h → 0：割線斜率 → 2x₀，割線 → 切線。極限是數學操作，有限步的數值演化只能接近，不能抵達。',
      interaction: [
        {param: 'k', label: '縮小次數 k（h = 2^−k）', min: 0, max: 40, step: 0.5, default: 2, role: 'EVOLUTION'},
        {param: 'x0', label: '切點 x₀', min: -1.8, max: 1.8, step: 0.01, default: 0.5, role: 'PROBE'},
      ],
      validation: [
        v('derivative/secant-slope-closed-form', '浮點割線斜率等於代數式 2x₀ + h（二進位可表示時）'),
        v('derivative/error-halves', 'h 減半，誤差恰好減半'),
        v('derivative/roundoff-floor-exists', '浮點運算存在誤差下限：數值演化 ≠ 極限'),
      ],
    },
    engine: experiment('Secant to tangent / 割線變切線', {x0: '0.5', h0: '1'}, [
      {id: 'parabola', type: 'curve', coordinates: ['u', 'u^2', '0'], domain: ['-2', '2'], resolution: 65, unit: 'u', transforms: [], layer: {...layer('#7cc8ec', 1), opacity: 0.4}},
      {id: 'secant', type: 'segment', vertices: [['x0', 'x0^2', '0'], ['x0+h0*2^(-t)', '(x0+h0*2^(-t))^2', '0']], unit: 'u', transforms: [], layer: layer('#f1a073')},
    ], {start: '0', end: '12', samples: 49}),
    engineNote: '引擎時間 t 代表 k，h = h0·2^(−t)；引擎以 50 位有效數字計算，沒有浮點消去誤差。',
  },
  {
    id: 'GEF-CALC-RIEMANN-INTEGRAL',
    title: {zh: '定積分：黎曼和收斂', en: 'Definite integral as a limit of Riemann sums'},
    scene: 'riemannSum',
    atlas: ['06-26'],
    evolutionAxes: ['ITERATION'],
    corpus: notRegistered,
    attributes: {
      formula: {display: '∫₀¹ x² dx = 1/3', pretty: '∫₀¹ x² dx = lim₍n→∞₎ Σ f(xᵢ*)·(1/n) = 1/3'},
      definition: '把 [0, 1] 等分成 n 段，每段取一個樣本點做長方形，面積總和 Sₙ 在 n → ∞ 的極限就是定積分。',
      geometry: '曲線 y = x² 底下的區域，以及 n 個長方形；長方形總面積逼近曲線下面積。',
      evolution: {axis: 'ITERATION', variable: 'n', text: '分割數 n 一次加一，長方形越切越細，總面積收斂到 1/3。可切換右端點、左端點、中點三種取樣。'},
      dimension: {ambient: 2, object: '二維區域', note: '「面積」是二維量'},
      domain: 'f(x) = x² 在 [0, 1] 上連續；n 為正整數。',
      boundary: '積分區間的兩端 x = 0 與 x = 1 固定。',
      symmetry: '左、右端點和對稱地夾住真值：Lₙ + Rₙ = 2/3 + 1/(3n²)。',
      invariant: '不論 n 為何，Sₙ 都有閉式：右端點 (n+1)(2n+1)/(6n²)、左端點 (n−1)(2n−1)/(6n²)、中點 1/3 − 1/(12n²)。',
      limit: 'n → ∞：Sₙ → 1/3。端點規則誤差約 1/(2n)，中點規則約 1/(12n²)，收斂速度不同。',
      interaction: [
        {param: 'n', label: '分割數 n', min: 1, max: 200, step: 1, default: 4, role: 'EVOLUTION'},
        {param: 'rule', label: '取樣規則', type: 'choice', options: [['right', '右端點'], ['left', '左端點'], ['mid', '中點']], default: 'right', role: 'MODEL'},
      ],
      validation: [
        v('riemannSum/closed-forms', '逐項加總與三種閉式一致'),
        v('riemannSum/monotone-right-sums', '右端點和單調遞減並恆大於 1/3'),
        v('riemannSum/midpoint-rate', '中點規則 n² × 誤差 → −1/12'),
      ],
    },
    engine: experiment('Right Riemann sums / 右端點黎曼和', {}, [
      {id: 'right-riemann-sums', type: 'sequence', unit: 'u', transforms: [], layer: layer('#f1a073'),
        recurrence: {initial: ['0'], expression: 'prev', count: 64, coordinates: ['n+1', '(n+2)*(2*n+3)/(6*(n+1)^2)', '0']}},
    ], {start: '0', end: '1', samples: 2}),
    engineNote: '引擎以數列物件畫出 (n, Rₙ)，n = 1…64；測試會拿它和逐項加總比對。',
  },
  {
    id: 'GEF-SERIES-GEOMETRIC',
    title: {zh: '等比級數：收斂與發散', en: 'Geometric series'},
    scene: 'geometricSeries',
    atlas: ['06-26', '06-27', '06-28'],
    evolutionAxes: ['ITERATION', 'PARAMETER'],
    corpus: notRegistered,
    attributes: {
      formula: {display: 'Σ_{k=0}^{∞} r^k = 1/(1 − r),  |r| < 1', pretty: '1 + r + r² + r³ + … = 1/(1 − r)，當 |r| < 1'},
      definition: '部分和 S_N = 1 + r + … + r^N。若 S_N 在 N → ∞ 時有極限，級數就收斂到該極限。',
      geometry: '階梯圖：橫軸是項數，每一步往上（或往下）跳 r^k；金色虛線是極限。',
      evolution: {axis: 'ITERATION', variable: 'N（並可改變 r）', text: '項數一項一項加上去；同時改變公比 r，觀察收斂、發散、有界擺盪三種命運。'},
      dimension: {ambient: 2, object: '離散點列', note: '(N, S_N)'},
      domain: 'r 為實數；N 為非負整數。',
      boundary: '|r| = 1 是收斂的邊界：r = 1 線性發散，r = −1 在 1 與 0 之間擺盪（有界不收斂）。',
      symmetry: 'r 與 −r 的部分和互相交錯：負的公比讓階梯上下交替。',
      invariant: 'S_N = (1 − r^(N+1))/(1 − r)（r ≠ 1）；誤差恰為 |r|^(N+1)/|1 − r|。',
      limit: '|r| < 1 時 S_N → 1/(1 − r)，誤差每步乘上 |r|；|r| ≥ 1 時沒有極限。',
      interaction: [
        {param: 'N', label: '項數 N', min: 1, max: 60, step: 1, default: 6, role: 'EVOLUTION'},
        {param: 'r', label: '公比 r', min: -1.2, max: 1.2, step: 0.01, default: 0.5, role: 'EVOLUTION'},
      ],
      validation: [
        v('geometricSeries/closed-form-partial-sum', '部分和等於閉式 (1 − r^(N+1))/(1 − r)'),
        v('geometricSeries/error-formula', '誤差等於 |r|^(N+1)/|1 − r|'),
        v('geometricSeries/bounded-oscillation-at-minus-one', 'r = −1 時有界但不收斂'),
      ],
    },
    engine: experiment('Geometric partial sums / 等比級數部分和', {r: '0.5'}, [
      {id: 'partial-sums', type: 'sequence', unit: 'u', transforms: [], layer: layer('#a7e1c5'),
        recurrence: {initial: ['1'], expression: 'prev + r^n', count: 40, coordinates: ['n', 'a', '0']}},
    ], {start: '0', end: '1', samples: 2}),
    engineNote: '引擎以遞迴 S_n = S_(n−1) + rⁿ 產生部分和；測試會和閉式比對。',
  },
  {
    id: 'GEF-COMPLEX-EULER',
    title: {zh: '歐拉公式：乘法變旋轉', en: "Euler's formula as a limit"},
    scene: 'euler',
    atlas: ['06-26', '05-21'],
    evolutionAxes: ['LIMIT', 'ITERATION'],
    corpus: notRegistered,
    attributes: {
      formula: {display: 'e^{iθ} = cos θ + i sin θ = lim_{n→∞} (1 + iθ/n)^n', pretty: 'e^{iθ} = cos θ + i·sin θ'},
      definition: '把 e^{iθ} 理解成「把 1 連續乘上 (1 + iθ/n) 共 n 次」在 n → ∞ 的極限；極限點落在單位圓上角度 θ 的位置。',
      geometry: '複數平面、單位圓、從 1 出發的 n 段折線（每段乘一次），以及目標點 e^{iθ}。',
      evolution: {axis: 'LIMIT', variable: 'n', text: '步數 n 增加，每一步轉的角度更小、放大得更少，折線從外側螺旋逐漸貼上單位圓。'},
      dimension: {ambient: 2, object: '折線（離散）→ 圓弧（連續）', note: '複數平面 ℂ ≅ ℝ²'},
      domain: 'θ 為實數；n 為正整數。',
      boundary: 'n = 1 時只有一步 1 + iθ，與圓相距最遠；θ = 0 時不動。',
      symmetry: 'θ 與 −θ 對實軸鏡射；θ 每增加 2π，極限點回到原處。',
      invariant: '第 k 個點的模長恰為 (1 + θ²/n²)^(k/2)，輻角恰為 k·atan(θ/n)。',
      limit: 'n → ∞：模長 → 1、輻角 → θ，折線 → 圓弧。θ = π 時極限為 −1，即 e^{iπ} + 1 = 0。',
      interaction: [
        {param: 'n', label: '步數 n', min: 1, max: 200, step: 1, default: 6, role: 'EVOLUTION'},
        {param: 'theta', label: '角度 θ', min: 0, max: 6.283185, step: 0.001, default: 3.141593, role: 'PROBE'},
      ],
      validation: [v('euler/modulus-closed-form', '模長符合 (1 + θ²/n²)^(n/2)'), v('euler/converges-to-unit-circle-point', 'θ = π 時距離 −1 單調縮小')],
    },
    engine: experiment('Euler limit / 歐拉極限', {theta: 'pi', N: '16'}, [
      {id: 'euler-path', type: 'sequence', unit: 'u', transforms: [], layer: layer('#f1a073'),
        recurrence: {initial: ['0'], expression: 'prev', count: 17, coordinates: ['(1+(theta/N)^2)^(n/2)*cos(n*atan(theta/N))', '(1+(theta/N)^2)^(n/2)*sin(n*atan(theta/N))', '0']}},
    ], {start: '0', end: '1', samples: 2}),
    engineNote: '引擎用極座標閉式畫出 N = 16 的折線頂點；測試會和逐步乘法的結果比對。',
  },
  {
    id: 'GEF-LINALG-DETERMINANT',
    title: {zh: '行列式：面積放大倍率', en: 'Determinant as signed area scale'},
    scene: 'determinant',
    atlas: ['04-16', '04-17', '04-19'],
    evolutionAxes: ['INTERPOLATION'],
    corpus: {id: 'CF-MATH-LINEAR-SYSTEM', relation: CORPUS_RELATION.CONTEXT_ONLY, expression: 'A x = b',
      note: '語料庫只登錄 A x = b 的定義。「det A ≠ 0 ⇔ 方陣系統有唯一解」沒有在語料庫登錄，這裡不宣稱已驗證，只作背景。'},
    attributes: {
      formula: {display: 'det A = a₁₁a₂₂ − a₁₂a₂₁', pretty: 'area(A·S) = |det A| · area(S)'},
      definition: '2×2 矩陣 A 把平面線性變換。行列式 det A 是任何圖形面積被放大的倍率；正負號表示方向是否被翻轉。',
      geometry: '變形後的座標格線、單位正方形的像（平行四邊形）、基底向量 Ae₁ 與 Ae₂，以及一個三角形的像。',
      evolution: {axis: 'INTERPOLATION', variable: 't', text: 'A(t) = (1 − t)I + tA，從「什麼都不做」的單位矩陣連續變形到 A。行列式跨過 0 的那一刻，平面被壓扁，然後翻面。'},
      dimension: {ambient: 2, object: '二維區域', note: '線性映射 ℝ² → ℝ²'},
      domain: 'A 的四個元素為實數；t ∈ [0, 1]。',
      boundary: 'det A(t) = 0：平面塌縮成一條線或一點，A 不可逆。這是演化中的邊界事件，頁面會算出它發生的時刻。',
      symmetry: 'det(Aᵀ) = det A；交換兩個基底向量會讓行列式變號。',
      invariant: '同一個 A 對所有圖形的面積比都相同，等於 |det A|；原點不動；直線仍是直線、平行仍平行。',
      limit: 't → 1 時 A(t) → A；det A(t) 是 t 的二次多項式，沒有發散。',
      interaction: [
        {param: 't', label: '插值 t（I → A）', min: 0, max: 1, step: 0.001, default: 0.25, role: 'EVOLUTION'},
        {param: 'a11', label: 'a₁₁', min: -2, max: 2, step: 0.05, default: 0.5, role: 'MODEL'},
        {param: 'a12', label: 'a₁₂', min: -2, max: 2, step: 0.05, default: 1.5, role: 'MODEL'},
        {param: 'a21', label: 'a₂₁', min: -2, max: 2, step: 0.05, default: 1.2, role: 'MODEL'},
        {param: 'a22', label: 'a₂₂', min: -2, max: 2, step: 0.05, default: 0.4, role: 'MODEL'},
      ],
      validation: [
        v('determinant/shoelace-equals-det', '單位正方形像的面積等於 |det|'),
        v('determinant/any-shape-same-ratio', '三角形的面積比也等於 |det|'),
        v('determinant/singular-time-collapses-area', 'det = 0 的時刻面積塌縮為 0'),
      ],
    },
    engine: experiment('Determinant interpolation / 行列式插值', {a11: '0.5', a12: '1.5', a21: '1.2', a22: '0.4'}, [
      {id: 'unit-square', type: 'polygon', vertices: [['0', '0', '0'], ['1', '0', '0'], ['1', '1', '0'], ['0', '1', '0']], unit: 'u', layer: layer('#a7e1c5'),
        transforms: [{type: 'deformation', coordinates: ['x*(1-t+t*a11)+y*(t*a12)', 'x*(t*a21)+y*(1-t+t*a22)', 'z']}]},
    ], {start: '0', end: '1', samples: 21}),
    engineNote: '引擎以 deformation 變換把單位正方形從 I 變形到 A；測試會比對最後一格的面積與 |det A|。',
  },
  {
    id: 'GEF-AG-WEIERSTRASS',
    title: {zh: '橢圓曲線：拓撲在判別式為零時改變', en: 'Weierstrass cubic and its topology'},
    scene: 'weierstrass',
    atlas: ['06-30'],
    evolutionAxes: ['PARAMETER'],
    corpus: {id: 'CF-AG-BSD-WEIERSTRASS-FORM', relation: CORPUS_RELATION.SAME_FORMULA, expression: 'C : y^2 = x^3 + ax + b'},
    beyondCorpusConditions: [
      '語料庫條件為「a 與 b 是整數」。頁面讓 a、b 在實數上連續演化，非整數值屬於 PCS 的探索延伸，頁面會標示。',
      '語料庫條件為「非奇異」。Δ = 0 的參數不是橢圓曲線，頁面以奇點標示這個邊界。',
      '這裡只畫實數點集合。BSD 猜想談的是有理點與 L 函數，這張圖不涉及。',
    ],
    attributes: {
      formula: {display: 'C : y^2 = x^3 + ax + b', pretty: 'y² = x³ + a·x + b'},
      definition: '滿足 y² = x³ + ax + b 的點 (x, y) 的集合。判別式 Δ = −16(4a³ + 27b²) ≠ 0 時曲線非奇異，是橢圓曲線。',
      geometry: '實數平面上的點集合：f(x) = x³ + ax + b ≥ 0 的地方才有點，上下兩支對 x 軸對稱。虛線是 f(x) 本身。',
      evolution: {axis: 'PARAMETER', variable: 'a, b', text: '連續改變 a、b。當 Δ 由正變負，封閉的蛋形先縮小、和無界分支相接（結點）或縮成一點，然後消失：連通分量從 2 變成 1。'},
      dimension: {ambient: 2, object: '一維曲線（實數點）', note: '完整的橢圓曲線是複數上的環面，這裡只看實數切片'},
      domain: 'x、y 為實數；語料庫限定 a、b 為整數，頁面延伸到實數。',
      boundary: 'Δ = 0 是拓撲改變的邊界：出現結點、孤立點或尖點（a = b = 0），曲線不再是橢圓曲線。',
      symmetry: '對 x 軸鏡射：(x, y) 在曲線上 ⇔ (x, −y) 也在曲線上。',
      invariant: '在不跨過 Δ = 0 的範圍內，實數分支的數量不變（Δ > 0 兩支、Δ < 0 一支）。',
      limit: 'x → ∞ 時 y ≈ ±x^(3/2)，曲線無界；Δ → 0 時蛋形與無界分支的距離 → 0。',
      interaction: [
        {param: 'b', label: '常數 b', min: -2, max: 2, step: 0.01, default: 0, role: 'EVOLUTION'},
        {param: 'a', label: '係數 a', min: -3, max: 2, step: 0.01, default: -1, role: 'EVOLUTION'},
      ],
      validation: [
        v('weierstrass/points-satisfy-equation', '所有取樣點代回方程式成立'),
        v('weierstrass/component-count-follows-discriminant', '分支數量由 Δ 的正負決定'),
        v('weierstrass/singular-point-is-critical', 'Δ = 0 的奇點梯度為零'),
      ],
    },
    engine: null,
    engineNote: '沒有引擎模板：實數點 y = ±√f(x) 在根附近有平方根邊界，5D 引擎會保守地切斷連線（PARAMETRIC_SQRT_BOUNDARY）。這一條由 scenes.mjs 計算，測試逐點代回方程式驗證。',
  },
  {
    id: 'GEF-PDE-WAVE-1D',
    title: {zh: '一維波動方程', en: 'One-dimensional wave equation'},
    scene: 'wave',
    atlas: ['05-21', '05-23'],
    evolutionAxes: ['TIME'],
    corpus: {id: 'CF-WAVE-1D', relation: CORPUS_RELATION.SAME_FORMULA, expression: '∂²u/∂t² = c² ∂²u/∂x²'},
    beyondCorpusConditions: [],
    attributes: {
      formula: {display: '∂²u/∂t² = c² ∂²u/∂x²', pretty: 'u_tt = c² · u_xx'},
      definition: 'u(x, t) 是弦（或介質）在位置 x、時刻 t 的位移。方程式說：加速度與曲率成正比，比例常數是波速平方 c²。',
      geometry: '每一個時刻 u(·, t) 是一條曲線；整段演化是這條曲線隨時間變形。紫色殘影是過去幾個時刻的形狀。',
      evolution: {axis: 'TIME', variable: 't', text: '駐波：兩端固定，形狀不動、振幅上下振盪。行進波（d\'Alembert）：一個脈衝分裂成兩個，以速度 c 向左右跑，形狀不變。'},
      dimension: {ambient: 2, object: '一維曲線隨時間演化', note: '(x, u) 平面 ＋ 時間軸'},
      domain: '駐波 x ∈ [0, 1]；行進波 x 為全體實數（畫面只顯示 [−4, 4]）；t ≥ 0；c > 0 為常數。',
      boundary: '駐波：u(0, t) = u(1, t) = 0（固定端）。行進波：無邊界，初速度為 0。',
      symmetry: '時間反演對稱（t → −t 仍是解）；行進波解對 x = 0 鏡射對稱。',
      invariant: '能量 E = ½∫(u_t² + c² u_x²) dx 不隨時間改變；行進波的兩個脈衝形狀不變。',
      limit: '駐波永遠週期振盪，週期 2/(ck)；行進波的兩個脈衝隨時間無限遠離。',
      interaction: [
        {param: 't', label: '時間 t', min: 0, max: 4, step: 0.002, default: 0, role: 'EVOLUTION'},
        {param: 'mode', label: '解的類型', type: 'choice', options: [['standing', '駐波（固定端）'], ['travel', "行進波（d'Alembert）"]], default: 'standing', role: 'MODEL'},
        {param: 'c', label: '波速 c', min: 0.2, max: 2, step: 0.01, default: 1, role: 'MODEL'},
        {param: 'k', label: '模態 k（駐波）', min: 1, max: 5, step: 1, default: 2, role: 'MODEL'},
      ],
      validation: [
        v('wave/pde-residual-small', '中央差分下 PDE 殘差接近 0'),
        v('wave/energy-conserved', '能量守恆，駐波能量符合 A²c²k²π²/4'),
        v('wave/pulses-move-at-c', '行進波波峰以速度 c 移動'),
      ],
    },
    engine: experiment('Standing wave / 駐波', {A: '0.8', k: '2', c: '1'}, [
      {id: 'string', type: 'curve', coordinates: ['u', 'A*sinpi(k*u)*cospi(c*k*t)', '0'], domain: ['0', '1'], resolution: 65, unit: 'u', transforms: [], layer: layer('#7cc8ec')},
    ], {start: '0', end: '2', samples: 41}),
    engineNote: '引擎模板是駐波 u = A sin(kπx) cos(ckπt)。',
  },
  {
    id: 'GEF-NT-ZETA-DIRICHLET',
    title: {zh: '黎曼 ζ 函數的狄利克雷級數', en: 'Riemann zeta, Dirichlet series'},
    scene: 'zeta',
    atlas: ['06-26', '06-27'],
    evolutionAxes: ['ITERATION', 'PARAMETER'],
    corpus: {id: 'CF-NT-ZETA-DIRICHLET-SERIES', relation: CORPUS_RELATION.SAME_FORMULA, expression: 'ζ(s) := Σ_{n=1}^{∞} 1/n^s'},
    beyondCorpusConditions: [
      '語料庫條件為 Re(s) > 1。頁面允許 σ 降到 0.3，用來顯示級數在條件外不收斂；那些部分和不是 ζ(s)。',
      '臨界線 Re(s) = 1/2 上的 ζ 值與零點需要解析延拓（見 CF-NT-ZETA-FUNCTIONAL-EQUATION），這個級數畫不出來。這張圖不涉及黎曼猜想的任何主張。',
    ],
    attributes: {
      formula: {display: 'ζ(s) := Σ_{n=1}^{∞} 1/n^s', pretty: 'ζ(s) = 1 + 1/2ˢ + 1/3ˢ + …'},
      definition: '對複數 s = σ + iτ，把 1/nˢ 從 n = 1 加到無窮。在 Re(s) > 1 時級數絕對收斂，和就是 ζ(s)。',
      geometry: '複數平面上的折線：每一項是一個向量，長度 n^(−σ)、方向 −τ ln n。部分和是向量首尾相接的終點。',
      evolution: {axis: 'ITERATION', variable: 'N（並可改變 σ、τ）', text: '一項一項加上去，折線繞成螺旋並收向極限；改變 σ 看收斂何時失效，改變 τ 看螺旋轉得多快。'},
      dimension: {ambient: 2, object: '離散折線', note: '複數平面 ℂ ≅ ℝ²'},
      domain: '語料庫條件：Re(s) > 1，n 取正整數。',
      boundary: 'σ = 1 是收斂邊界：σ ≤ 1 時級數不收斂。s = 1 是 ζ 的極點。',
      symmetry: 'τ 與 −τ 的折線對實軸鏡射：ζ(s̄) 是 ζ(s) 的共軛。',
      invariant: '每一項的長度只由 σ 決定（n^(−σ)），方向只由 τ 決定；尾項上界 Σ_{n>N} n^(−σ) ≤ N^(1−σ)/(σ − 1)。',
      limit: 'σ > 1 時 S_N → ζ(s)，誤差不超過 N^(1−σ)/(σ − 1)。s = 2 時極限是 π²/6（巴塞爾問題）。',
      interaction: [
        {param: 'N', label: '項數 N', min: 1, max: 1000, step: 1, default: 40, role: 'EVOLUTION'},
        {param: 'sigma', label: '實部 σ', min: 0.3, max: 3, step: 0.01, default: 1.5, role: 'EVOLUTION'},
        {param: 'tau', label: '虛部 τ（σ = 2、τ = 0 即巴塞爾問題 π²/6）', min: 0, max: 40, step: 0.01, default: 6, role: 'EVOLUTION'},
      ],
      validation: [v('zeta/basel-error-bracket', 's = 2 時誤差落在 (1/(N+1), 1/N)'), v('zeta/tail-bound-holds', '尾項上界成立')],
    },
    engine: experiment('Zeta partial sums / ζ 部分和（實部、虛部）', {sigma: '2', tau: '0'}, [
      {id: 'zeta-real', type: 'sequence', unit: 'u', transforms: [], layer: layer('#f1a073'),
        recurrence: {initial: ['1'], expression: 'prev + (n+1)^(-sigma)*cos(tau*ln(n+1))', count: 64, coordinates: ['n+1', 'a', '0']}},
      {id: 'zeta-imag', type: 'sequence', unit: 'u', transforms: [], layer: layer('#c3a5f0'),
        recurrence: {initial: ['0'], expression: 'prev - (n+1)^(-sigma)*sin(tau*ln(n+1))', count: 64, coordinates: ['n+1', 'a', '0.5']}},
    ], {start: '0', end: '1', samples: 2}),
    engineNote: '引擎的數列物件一次只帶一個數值，所以實部、虛部各用一條遞迴；測試會和頁面的複數部分和比對。',
  },
];

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(deepFreeze); Object.freeze(value); }
  return value;
}

export const GEF_ENTRIES = deepFreeze(entries.map(entry => ({schemaVersion: GEF_SCHEMA, ...entry})));

export function getEntry(id) {
  const entry = GEF_ENTRIES.find(item => item.id === id);
  if (!entry) throw new RangeError(`Unknown GEF entry: ${String(id)}`);
  return entry;
}

/** Callers own the returned copy; changing it never changes the registry. */
export function getEngineExperiment(id) {
  const entry = getEntry(id);
  return entry.engine ? structuredClone(entry.engine) : null;
}

/**
 * Structural problems with one entry, as a list of strings. Empty means valid.
 * Corpus integrity (record exists, expression verbatim) needs the bundle and
 * is checked by `corpusLinkProblems`.
 */
export function entryProblems(entry) {
  const problems = [];
  if (entry?.schemaVersion !== GEF_SCHEMA) problems.push('schemaVersion');
  if (!/^GEF-[A-Z0-9]+(-[A-Z0-9]+)+$/.test(entry?.id ?? '')) problems.push('id format');
  for (const {key} of GEF_ATTRIBUTES) if (entry?.attributes?.[key] === undefined || entry.attributes[key] === null || entry.attributes[key] === '') problems.push(`missing attribute: ${key}`);
  const extra = Object.keys(entry?.attributes ?? {}).filter(key => !GEF_ATTRIBUTES.some(a => a.key === key));
  if (extra.length) problems.push(`unknown attributes: ${extra.join(', ')}`);
  for (const axis of entry?.evolutionAxes ?? []) if (!EVOLUTION_AXES[axis]) problems.push(`unknown evolution axis: ${axis}`);
  if (!entry?.evolutionAxes?.length) problems.push('no evolution axis');
  if (entry?.attributes?.evolution && !entry.evolutionAxes?.includes(entry.attributes.evolution.axis)) problems.push('evolution.axis not listed in evolutionAxes');
  const interaction = entry?.attributes?.interaction ?? [];
  if (!interaction.some(item => item.role === 'EVOLUTION')) problems.push('no EVOLUTION control');
  for (const item of interaction) {
    if (item.type === 'choice') { if (!item.options?.some(([value]) => value === item.default)) problems.push(`choice default not an option: ${item.param}`); }
    else if (!(item.min <= item.default && item.default <= item.max && item.step > 0)) problems.push(`range: ${item.param}`);
  }
  if (!entry?.attributes?.validation?.length) problems.push('no validation items');
  const relation = entry?.corpus?.relation;
  if (!Object.values(CORPUS_RELATION).includes(relation)) problems.push('corpus.relation');
  if (relation === CORPUS_RELATION.NOT_REGISTERED && (entry.corpus.id !== null || entry.corpus.sourceStatus !== 'NEEDS_SOURCE')) problems.push('NOT_REGISTERED must have id null and NEEDS_SOURCE');
  if (relation !== CORPUS_RELATION.NOT_REGISTERED && (!entry.corpus.id || typeof entry.corpus.expression !== 'string')) problems.push('linked corpus entry needs id and verbatim expression');
  if (relation === CORPUS_RELATION.SAME_FORMULA && entry.attributes?.formula?.display !== entry.corpus.expression) problems.push('SAME_FORMULA display must equal the corpus expression verbatim');
  if (entry?.engine === undefined || (entry.engine === null && !entry.engineNote)) problems.push('engine must be a template or null with a reason');
  return problems;
}

/** Problems with the corpus links, given the loaded corpus records. */
export function corpusLinkProblems(entry, records) {
  if (entry.corpus.relation === CORPUS_RELATION.NOT_REGISTERED) return [];
  const record = records.find(r => r.id === entry.corpus.id);
  if (!record) return [`corpus record not found: ${entry.corpus.id}`];
  if (record.expression !== entry.corpus.expression) return [`corpus expression drifted for ${entry.corpus.id}: corpus has “${record.expression}”`];
  return [];
}
