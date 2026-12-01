/** Editable mathematical constructions, never astronomical observations. */
export const EXPERIMENT_LIBRARY_VERSION = 'pcs-mathematical-experiments-0.1.0';

const bilingual = (en, zh) => ({en, zh});
const layer = (color, order = 0) => ({visible:true, opacity:0.85, color, width:1.5, locked:false, order});
const point = (id, coordinates, color, order = 0) => ({id, type:'point', coordinates, unit:'u', transforms:[], layer:layer(color, order)});
const base = (name, parameters, objects, time = {}) => ({
  schemaVersion:'pcs-geometric-experiment-v0.1',
  libraryVersion:EXPERIMENT_LIBRARY_VERSION,
  name,
  mode:'PURE_MATHEMATICS',
  unit:'u',
  precision:50,
  parameters,
  objects,
  time:{start:'0', end:'2', samples:97, method:'LINEAR', tolerance:'0.01', ...time},
  analysis:{mode:'FINITE_DOMAIN', direction:'POSITIVE', timeA:'0', timeB:'1', tolerance:'1e-8'},
  limitations:[
    'PCS 5D is a geometric-evolution research framework, not a fifth physical spacetime dimension.',
    'These editable equations define pure mathematics; no coordinates are astronomical observations.',
    'Finite samples are numerical evidence, not proof of an infinite limit or an exact period.',
    'Changing equations, parameters or sampling invalidates any inference made for a previous definition.'
  ],
});

const definitions = [
  {
    id:'circle-ellipse',
    name:bilingual('Circle & ellipse', '圓與橢圓'),
    description:bilingual('Edit the semiaxes and frequency; compare a moving point with its parameterized reference ellipse.', '修改半軸與頻率，比較移動點及其參數化橢圓參考線。'),
    experiment:base('Circle & ellipse / 圓與橢圓', {a:'2', b:'1', frequency:'1'}, [
      point('ellipse-point', ['a*cospi(2*frequency*t)', 'b*sinpi(2*frequency*t)', '0'], '#9ae3bf'),
      {id:'ellipse-reference', type:'curve', coordinates:['a*cospi(2*u)', 'b*sinpi(2*u)', '0'], domain:['0','1'], resolution:65, unit:'u', transforms:[], layer:{...layer('#6e8fa9', 1), opacity:0.3}},
    ]),
  },
  {
    id:'helix',
    name:bilingual('Helix', '螺旋線'),
    description:bilingual('A point winds about the z axis while height changes independently of angular frequency.', '點繞 z 軸旋轉；高度變化與角頻率分開設定。'),
    experiment:base('Helix / 螺旋線', {radius:'1', frequency:'1', pitch:'0.4'}, [
      point('helix-point', ['radius*cospi(2*frequency*t)', 'radius*sinpi(2*frequency*t)', 'pitch*t'], '#f1a073'),
    ], {start:'-2', end:'2', samples:129}),
  },
  {
    id:'lissajous',
    name:bilingual('Lissajous curve', 'Lissajous 曲線'),
    description:bilingual('Three independently editable frequencies and a phase offset define a three-dimensional parametric path.', '三個可獨立修改的頻率與相位偏移，定義三維參數路徑。'),
    experiment:base('Lissajous / Lissajous 曲線', {a:'1.5', b:'1', c:'0.5', fx:'3', fy:'2', fz:'1', phase:'0.25'}, [
      point('lissajous-point', ['a*sinpi(2*fx*t+phase)', 'b*sinpi(2*fy*t)', 'c*sinpi(2*fz*t)'], '#c3a5f0'),
    ], {samples:193}),
  },
  {
    id:'rotating-triangle',
    name:bilingual('Rotating triangle', '旋轉三角形'),
    description:bilingual('A rigid rotation about an editable axis preserves the triangle’s true 3D area.', '繞可修改的軸進行剛體旋轉，保留三角形的真實三維面積。'),
    experiment:base('Rotating triangle / 旋轉三角形', {frequency:'0.5'}, [
      {id:'triangle', type:'triangle', vertices:[['-1','-1','0'],['1','-1','0'],['0','1','0']], unit:'u',
        transforms:[{type:'rotation', axis:['0','0','1'], center:['0','0','0'], angle:'2*pi*frequency*t'}], layer:layer('#9ae3bf')},
    ]),
  },
  {
    id:'frequency-overlay',
    name:bilingual('Multiple-frequency overlay', '多頻率幾何疊圖'),
    description:bilingual('Three independent points trace paths at different frequency ratios, with explicit geometric separation in z.', '三個獨立點以不同頻率比描繪路徑，並在 z 方向保留明確的幾何間距。'),
    experiment:base('Multiple-frequency overlay / 多頻率幾何疊圖', {radius:'1', f1:'1', f2:'1.5', f3:'2.5', spacing:'0.5'}, [
      point('frequency-a', ['radius*cospi(2*f1*t)', 'radius*sinpi(2*f1*t)', '-spacing'], '#9ae3bf', 0),
      point('frequency-b', ['radius*cospi(2*f2*t)', 'radius*sinpi(2*f2*t)', '0'], '#f1a073', 1),
      point('frequency-c', ['radius*cospi(2*f3*t)', 'radius*sinpi(2*f3*t)', 'spacing'], '#c3a5f0', 2),
    ], {end:'4', samples:193}),
  },
  {
    id:'tetrahedron-deformation',
    name:bilingual('Tetrahedron deformation', '三維四面體形變'),
    description:bilingual('Independent sinusoidal axis stretches change volume; a = 0 restores the unit tetrahedron.', '各軸獨立的正弦伸縮改變體積；a = 0 時恢復單位四面體。'),
    experiment:base('Tetrahedron deformation / 三維四面體形變', {a:'0.3', frequency:'1'}, [
      {id:'tetrahedron', type:'tetrahedron', vertices:[['0','0','0'],['1','0','0'],['0','1','0'],['0','0','1']], unit:'u',
        transforms:[{type:'deformation', coordinates:['x*(1+a*sinpi(2*frequency*t))','y*(1+a*cospi(2*frequency*t))','z*(1+a*sinpi(2*frequency*t+0.25))']}], layer:layer('#8eb9ef')},
    ]),
  },
  {
    id:'geometric-growth',
    name:bilingual('Geometric convergence & divergence', '等比收斂與發散'),
    description:bilingual('Compare ratio^t and ratio^(-t). Positive ratio is required for all real t; finite samples alone do not verify a limit.', '比較 ratio^t 與 ratio^(-t)。對所有實數 t 求值需正比值；有限取樣本身不驗證極限。'),
    experiment:base('Geometric convergence & divergence / 等比收斂與發散', {ratio:'0.8'}, [
      point('geometric-contraction', ['ratio^t', '0', '0'], '#9ae3bf', 0),
      point('geometric-expansion', ['0', 'ratio^(-t)', '0'], '#f1a073', 1),
    ], {end:'12', samples:97}),
  },
  {
    id:'golden-ratio',
    name:bilingual('Golden-ratio geometry', '黃金比例相關幾何'),
    description:bilingual('A golden rectangle accompanies a logarithmic spiral using φ = (1 + √5) / 2 evaluated at the chosen precision.', '黃金矩形與對數螺旋並列；φ = (1 + √5) / 2 依所選精度計算。'),
    experiment:base('Golden-ratio geometry / 黃金比例相關幾何', {base:'1', radius:'0.5', growth:'0.12', frequency:'0.25'}, [
      point('golden-spiral', ['radius*((1+sqrt(5))/2)^(growth*t)*cospi(2*frequency*t)', 'radius*((1+sqrt(5))/2)^(growth*t)*sinpi(2*frequency*t)', '0'], '#f2d88b', 0),
      {id:'golden-rectangle', type:'polygon', vertices:[['0','0','0'],['base*(1+sqrt(5))/2','0','0'],['base*(1+sqrt(5))/2','base','0'],['0','base','0']], unit:'u', transforms:[], layer:{...layer('#8eb9ef', 1), opacity:0.3}},
    ], {end:'16', samples:193}),
  },
  {
    id:'quasiperiodic',
    name:bilingual('Quasiperiodic construction', '準週期幾何結構'),
    description:bilingual('The construction uses 1, √2 and √3 frequency factors. Observed near-returns are numerical evidence, not proof of periodicity.', '構造使用 1、√2、√3 的頻率因子。觀察到的近似重現屬數值證據，不是週期性的證明。'),
    experiment:base('Quasiperiodic construction / 準週期幾何結構', {amplitude:'1', frequency:'1'}, [
      point('quasiperiodic-point', ['amplitude*cospi(2*frequency*t)', 'amplitude*sinpi(2*sqrt(2)*frequency*t)', 'amplitude*sinpi(2*sqrt(3)*frequency*t)'], '#c3a5f0'),
    ], {end:'16', samples:257}),
  },
  {
    id:'discrete-sequence',
    name:bilingual('Discrete sequence in space', '離散數列空間分布'),
    description:bilingual('A bounded Fibonacci recurrence is embedded using index, ln(1+aₙ), and an editable time-dependent height. The logarithm is an explicit model coordinate.', '有界筆數的 Fibonacci 遞迴以索引、ln(1+aₙ) 及可修改的時間高度嵌入空間；對數是明確的模型座標。'),
    experiment:base('Discrete sequence in space / 離散數列空間分布', {amplitude:'0.5'}, [
      {id:'fibonacci-sequence', type:'sequence', unit:'u', transforms:[], layer:layer('#f2d88b'),
        recurrence:{initial:['0','1'], expression:'prev+prev2', count:32, coordinates:['n','ln(1+a)','amplitude*sinpi(n*(3-sqrt(5))+t)']}},
    ], {end:'2', samples:49}),
  },
];

// Compare the moving point; the reference curve is display context, not a
// second set of corresponding points in the recurrence calculation.
definitions[0].experiment.analysis.points=[{objectId:'ellipse-point',index:0}];
definitions.find(x=>x.id==='lissajous').experiment.analysis.frequencies={x:'fx',y:'fy',z:'fz'};
definitions.find(x=>x.id==='frequency-overlay').experiment.analysis.frequencies={A:'f1',B:'f2',C:'f3'};
definitions.find(x=>x.id==='quasiperiodic').experiment.analysis.frequencies={x:'frequency',y:'sqrt(2)*frequency',z:'sqrt(3)*frequency'};

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const EXPERIMENTS = freeze(definitions);

/** Callers own each returned definition; changing a model never changes the library. */
export function getExperiment(id) {
  const entry = EXPERIMENTS.find(item => item.id === id);
  if (!entry) throw new RangeError(`Unknown mathematical experiment: ${String(id)}`);
  return structuredClone(entry.experiment);
}
