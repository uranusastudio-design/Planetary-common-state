import {EXPERIMENTS, getExperiment} from './experiments.mjs';
import {PCS_GEF_EXPERIMENTS, isPcsGefExperiment, getPcsGefExperiment} from './pcs-gef-experiments.mjs';
import {ExtendedTimeController, TIME_PRESETS} from './time.mjs';
import {DEFAULT_LAYERS, normalizeLayers} from './history.mjs';
import {createRenderer} from './renderer.mjs';
import {buildExport, toJSON, toCSV, toSVG, toPNG} from './export.mjs';

const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
// A hyperlink to the PCS-GEF page, not an import: the viewer stays an isolated release.
const GEF_PAGE = new URL('../../pcs-gef/', import.meta.url).href;
const pretty = value => JSON.stringify(value, null, 2);
const clone = value => structuredClone(value);
const tabs = ['GEOMETRY','FUNCTION','TRANSFORMATION','TIME','EVOLUTION','ANALYSIS','HISTORY','EXPORT'];
const labels = {GEOMETRY:'幾何',FUNCTION:'函數',TRANSFORMATION:'變換',TIME:'時間',EVOLUTION:'演化',ANALYSIS:'分析',HISTORY:'歷史',EXPORT:'匯出'};
const metricLabels = {distance:'Distance / 距離',angle:'Angle ABC / 夾角',area:'Triangle area / 面積',volume:'Tetrahedron volume / 體積',centroid:'Centroid / 幾何中心',normal:'Plane normal / 法向量'};
const primitives = ['point','points','line','segment','vector','curve','closed_curve','triangle','polygon','plane','orbit_plane','surface','parametric_surface','tetrahedron','polyhedron','sphere','ellipsoid'];

function primitiveDefinition(type, id) {
  const base = {id, type, unit:'u', layer:{visible:true, opacity:1, color:'#9ae3bf'}};
  if (type === 'point') return {...base, coordinates:['cospi(2*t)','sinpi(2*t)','0']};
  if (type === 'points') return {...base, vertices:[['0','0','0'],['1','0','0'],['0','1','0']]};
  if (['line','segment','vector'].includes(type)) return {...base, vertices:[['-1','0','0'],['1','1','0']], domain:['-2','2']};
  if (['curve','closed_curve'].includes(type)) return {...base, coordinates:['cospi(2*u)','sinpi(2*u)','0'], domain:['0','1'], resolution:65};
  if (['triangle','polygon'].includes(type)) return {...base, vertices:[['0','0','0'],['1','0','0'],['0','1','0']]};
  if (['plane','orbit_plane'].includes(type)) return {...base, center:['0','0','0'], normal:['0','0','1'], size:'2'};
  if (['surface','parametric_surface'].includes(type)) return {...base, coordinates:['u','v','sinpi(u)*cospi(v)'], uDomain:['-1','1'], vDomain:['-1','1'], resolution:[10,10]};
  if (['tetrahedron','polyhedron'].includes(type)) return {...base, vertices:[['0','0','0'],['1','0','0'],['0','1','0'],['0','0','1']], faces:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]};
  return {...base, center:['0','0','0'], radius:'1', radii:type==='ellipsoid'?['1.5','1','0.7']:['1','1','1'], resolution:[12,8]};
}

export function createLaboratory(container, {initialExperiment, debugName='PCS5DDebug', idPrefix='ge'}={}) {
  if (!container) throw new TypeError('Laboratory host required');
  if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(idPrefix)||!/^PCS[A-Za-z0-9_]*$/.test(debugName))throw new TypeError('Invalid laboratory namespace.');
  const state = {active:false, busy:false, dirty:false, result:null, worker:null, request:0, index:0, tab:'GEOMETRY', experiment:clone(initialExperiment||getExperiment(EXPERIMENTS[0].id)), layers:clone(DEFAULT_LAYERS), controller:null, displayOptions:null};
  const $ = selector => container.querySelector(selector);
  const all = selector => [...container.querySelectorAll(selector)];
  container.classList.add('ge-lab');
  container.innerHTML = `
    <header class="ge-header"><div><p class="ge-kicker">PCS · GEOMETRIC EVOLUTION LABORATORY · V0.1</p><h1 data-ge-title>Geometry, through time.</h1><p class="ge-intro" data-ge-intro>由方程式建立幾何，研究它如何演化。5D 是 PCS 自定義的幾何研究架構，並非物理學上的第五個時空維度。<br>PURE_MATHEMATICS · Mathematical constructions, never astronomical observations.</p></div><span class="ge-badge">MATHEMATICAL MODEL · V0.1</span></header>
    <details class="ge-seed-info" data-ge-seed-info hidden><summary>Initial celestial geometry / 初始天體幾何</summary><p data-ge-seed-summary></p><p>這裡保存來源快照與初始條件。變換結果是自由數學幾何，不是天體軌道或歷史／未來位置；匯入的來源聲明不等於重新驗證。</p><pre data-ge-seed-provenance></pre></details>
    <div class="ge-runbar"><label>Experiment / 可修改的實驗<select data-ge-experiment><option value="custom">Custom definition / 自訂實驗</option>${EXPERIMENTS.map(item=>`<option value="${escape(item.id)}">${escape(item.name.en)} · ${escape(item.name.zh)}</option>`).join('')}<optgroup label="PCS-GEF · 公式幾何演化 · EXPLORATORY_PREVIEW" data-ge-gef-group>${PCS_GEF_EXPERIMENTS.map(item=>`<option value="${escape(item.id)}">${escape(item.name.en)} · ${escape(item.name.zh)}</option>`).join('')}</optgroup></select></label><button class="ge-primary" type="button" data-ge-run>Run experiment / 計算</button><button type="button" data-ge-cancel disabled>Cancel / 取消</button><a class="ge-gef-link" data-ge-gef-link href="${escape(GEF_PAGE)}" hidden>Open in PCS-GEF / 在 PCS-GEF 開啟這條公式 ↗</a></div>
    <p class="ge-status" data-ge-status role="status" aria-live="polite">準備數學實驗 / Ready for a mathematical experiment.</p>
    <div class="ge-layout">
      <details class="ge-tools" open><summary>Research tools / 研究工具</summary><div class="ge-tabs" role="tablist" aria-label="Geometry research tools">${tabs.map((tab,index)=>`<button type="button" role="tab" id="ge-tab-${tab}" data-ge-tab="${tab}" aria-controls="ge-panel-${tab}" aria-selected="${index===0}" tabindex="${index===0?'0':'-1'}">${tab==='TRANSFORMATION'?'TRANSFORM':tab}<br>${labels[tab]}</button>`).join('')}</div>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-GEOMETRY" aria-labelledby="ge-tab-GEOMETRY"><h2>Objects / 幾何物件</h2><div class="ge-fields two"><label>Primitive / 基元<select data-ge-primitive>${primitives.map(type=>`<option>${type}</option>`).join('')}</select></label><label>Coordinate unit / 座標單位<input data-ge-unit value="u" maxlength="40"></label></div><div class="ge-actions"><button type="button" data-ge-add-object>Add object / 新增</button><button type="button" data-ge-apply-objects>Read object definitions / 套用</button></div><p class="ge-help">物件定義是可編輯的 JSON。座標可用字串方程式；相機與歷史圖層只改變呈現。Line / plane are displayed as declared finite patches.</p><label>Objects JSON / 物件定義<textarea class="ge-editor" data-ge-objects spellcheck="false"></textarea></label><p class="ge-help" data-ge-object-count></p></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-FUNCTION" aria-labelledby="ge-tab-FUNCTION" hidden><h2>Equation laboratory / 方程式</h2><div class="ge-fields"><label>Object / 物件<select data-ge-function-object></select></label>${['x','y','z'].map(axis=>`<label>${axis} = f(t, u, v, parameters)<input data-ge-coordinate="${axis}" spellcheck="false"></label>`).join('')}<button type="button" data-ge-apply-function>Apply coordinates / 套用座標函數</button><label>Parameters JSON / 參數<textarea class="ge-editor small" data-ge-parameters spellcheck="false"></textarea></label></div><p class="ge-help">t 為使用者定義的模型時間（預設無因次）；u、v 為曲線／曲面參數。sinpi(x) = sin(πx)，可先做週期化簡。支援安全函數、分段條件與參數；不能執行 JavaScript。</p><details><summary>Syntax / 語法與離散數列</summary><p>+, −, *, /, ^, comparisons, condition ? a : b; sin, cos, tan, exp, ln, log, sqrt, abs, sinpi, cospi. 多點、多變數與遞迴數列請編輯完整物件 JSON。沒有坐標函數的多面體請編輯 vertices，不會用函數偷偷改寫它。</p></details></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-TRANSFORMATION" aria-labelledby="ge-tab-TRANSFORMATION" hidden><h2>Evolution transforms / 演化變換</h2><div class="ge-fields"><label>Object / 物件<select data-ge-transform-object></select></label><fieldset class="ge-transform-builder"><legend>Free transform / 自由變換</legend><div class="ge-fields"><label>Operation / 操作<select data-ge-builder-type><option value="translation">Translation / 平移</option><option value="rotation">Rotation / 旋轉</option><option value="scaling">Scaling / 縮放</option><option value="shearing">Shearing / 剪切</option><option value="deformation">Deformation / 形變</option><option value="oscillation">Oscillation / 振盪</option></select></label><label>Apply to / 對象<select data-ge-builder-scope><option value="current">Current object / 目前物件</option><option value="all">All objects / 全部物件</option></select></label><div data-ge-builder-vector-group><p class="ge-help" data-ge-builder-vector-label></p><div class="ge-fields three">${['X','Y','Z'].map((axis,index)=>`<label>${axis}<input type="text" data-ge-builder-vector="${index}" spellcheck="false"></label>`).join('')}</div></div><label data-ge-builder-scalar-group><span data-ge-builder-scalar-label></span><input type="text" data-ge-builder-scalar spellcheck="false"></label><label data-ge-builder-plane-group hidden>Shear / 剪切方向<select data-ge-builder-plane><option value="xy">X += k · Y</option><option value="xz">X += k · Z</option><option value="yx">Y += k · X</option><option value="yz">Y += k · Z</option><option value="zx">Z += k · X</option><option value="zy">Z += k · Y</option></select></label><div data-ge-builder-center-group><p class="ge-help">Shared center / 共用變換中心</p><div class="ge-fields three">${['X','Y','Z'].map((axis,index)=>`<label>${axis}<input type="text" data-ge-builder-center="${index}" value="0" spellcheck="false"></label>`).join('')}</div></div><div class="ge-actions"><button type="button" data-ge-builder-apply>Add transform / 加入變換</button><button type="button" data-ge-builder-clear>Clear transforms / 清除變換</button></div><p class="ge-help" data-ge-builder-help></p></div></fieldset><label>Advanced transforms JSON / 進階變換（依序組合）<textarea class="ge-editor" data-ge-transforms spellcheck="false"></textarea></label><button type="button" data-ge-apply-transforms>Apply transforms / 套用變換</button></div><p class="ge-help">Translation, rotation, scaling, reflection, shearing, deformation, expansion, contraction, oscillation and composition. Rotations use radians and an explicit axis / center.</p><details><summary>Example / 範例</summary><pre>[{"type":"rotation","axis":["0","0","1"],"angle":"t","center":["0","0","0"]}]</pre><p>These operations define mathematical evolution. Camera orbit and display normalization remain separate.</p></details></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-TIME" aria-labelledby="ge-tab-TIME" hidden><h2>User-defined time / 自訂時間</h2><div class="ge-fields two"><label class="ge-wide">Preset [0, end] / 時間區間<select data-ge-time-preset><option value="custom">Custom / 自訂</option><option value="signed-15000">−15,000 → +15,000</option>${TIME_PRESETS.map(n=>`<option value="${n}">0 → ${n}</option>`).join('')}</select></label><label>Start / 起始<input type="text" data-ge-time-start spellcheck="false"></label><label>End / 結束<input type="text" data-ge-time-end spellcheck="false"></label><label class="ge-wide">Model time unit / 模型時間單位<select data-ge-time-unit><option value="dimensionless">Dimensionless / 無因次</option><option value="day">Model day / 模型日</option><option value="year">Model year / 模型年（365.25 日）</option></select></label><label>Samples / 取樣上限<input type="number" data-ge-samples min="2" max="4096" step="1"></label><label>Decimal digits / 精度<input type="number" data-ge-precision min="20" max="512" step="1"></label><label class="ge-wide">Sampling / 取樣方法<select data-ge-sampling><option>LINEAR</option><option>LOG</option><option>SEGMENTED</option><option>ADAPTIVE</option></select></label><label class="ge-wide">Optional interval / 線性取樣間隔<input type="text" data-ge-interval placeholder="Blank: use sample count / 空白：依筆數" spellcheck="false"></label><label class="ge-wide">Adaptive tolerance / 自適應容許誤差<input type="text" data-ge-adaptive-tolerance spellcheck="false"></label></div><p class="ge-help">TIME_DOMAIN = USER_DEFINED · FIXED_TIME_LIMIT = NONE。支援正負時間與 1e10、1e100 科學記號。時間跨度、取樣數、播放速度、精度彼此獨立。模型時間單位只定義方程式與變化率，不會換算來源 UTC 日期；切換單位不自動縮放方程式。取樣及精度上限是運算資源預算，不是科學年份限制。</p><details data-ge-segments-details><summary>Segmented time / 分段區間</summary><label>Segments JSON<textarea class="ge-editor small" data-ge-segments spellcheck="false"></textarea></label></details><p class="ge-help">LOG 須同號且非零；跨越零請明確分段。取樣不能保證看見每次振盪或奇點。數值範圍與相位精度不足會顯示限制。</p></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-EVOLUTION" aria-labelledby="ge-tab-EVOLUTION" hidden><h2>Finite / asymptotic research</h2><div class="ge-fields"><label>Research mode / 研究模式<select data-ge-analysis-mode><option>FINITE_DOMAIN</option><option>ASYMPTOTIC_ANALYSIS</option></select></label><label>Limit direction / 極限方向<select data-ge-direction><option value="POSITIVE">t → +∞</option><option value="NEGATIVE">t → −∞</option></select></label></div><p class="ge-help">∞ 是解析研究方向，不是最後一筆時間。畫面即使在 ASYMPTOTIC_ANALYSIS 下，也只顯示明確設定的有限診斷區間。有限取樣不構成無窮極限或精確週期的證明。</p><pre data-ge-asymptotic>No calculation yet / 尚未計算</pre><details><summary>Evolution / 變化率與曲率</summary><pre data-ge-evolution></pre></details></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-ANALYSIS" aria-labelledby="ge-tab-ANALYSIS" hidden><h2>Geometric relations / 幾何關係</h2><div class="ge-fields two"><label>Compare t A<input type="text" data-ge-compare-a spellcheck="false"></label><label>Compare t B<input type="text" data-ge-compare-b spellcheck="false"></label><label class="ge-wide">Tolerance / 容許誤差<input type="text" data-ge-compare-tolerance spellcheck="false"></label></div><p class="ge-help">依所選點順序計算 A–B 距離、ABC 夾角／面積、ABCD 體積及全部選取點的中心。保持原始單位。TRUE_3D 數值與投影／顯示距離分開。</p><label>Point selection / 選取點 JSON<textarea class="ge-editor small" data-ge-analysis-points spellcheck="false" placeholder='[{"objectId":"point-1","index":0}]'></textarea></label><p class="ge-help">空陣列使用引擎預設物件頂點；可依 ID 選取任意所需點。分析預算不足會明示，不用隱藏抽樣取代。重現比較只提供有限時間的數值證據。</p><pre data-ge-recurrence>No calculation yet / 尚未計算</pre><details><summary>Declared frequency ratios / 宣告的模型頻率比</summary><label>Frequency expressions JSON<textarea class="ge-editor small" data-ge-frequencies spellcheck="false"></textarea></label><p class="ge-help">以 cycles/t 宣告模型頻率；此處不從有限取樣估測或證明精確週期。</p><pre data-ge-frequency-results></pre></details><details><summary>Current metrics / 當前完整幾何量</summary><pre data-ge-full-metrics></pre></details></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-HISTORY" aria-labelledby="ge-tab-HISTORY" hidden><h2>History overlays / 歷史疊圖</h2><p class="ge-help">每層可設定時間區間。鎖定只限制顯示控制；排序與視覺簡化不覆寫計算結果。Envelope 是取樣包圍盒，並非解析連續包絡。</p><div data-ge-layers></div></section>
      <section class="ge-tool-body" role="tabpanel" id="ge-panel-EXPORT" aria-labelledby="ge-tab-EXPORT" hidden><h2>Reproducible export / 可重現匯出</h2><div class="ge-export-buttons">${['JSON','CSV','SVG','PNG'].map(kind=>`<button type="button" data-ge-export="${kind.toLowerCase()}" disabled>${kind} ↗</button>`).join('')}</div><p class="ge-help">JSON 保存定義、方程式、初始條件、時間、取樣、精度、計算結果與圖層。CSV / PNG 同時下載完整 JSON manifest；SVG 內含 metadata。</p><label>Import experiment / 匯入 JSON<input class="ge-file-input" type="file" data-ge-import accept=".json,application/json"></label><details><summary>Full experiment JSON / 完整實驗定義</summary><label>Editable definition<textarea class="ge-editor" data-ge-experiment-json spellcheck="false"></textarea></label><button type="button" data-ge-apply-experiment>Apply definition / 套用定義</button></details><p class="ge-help" data-ge-export-status role="status"></p></section>
      </details>
      <section class="ge-stage" aria-label="Mathematical geometry view"><div class="ge-stage-toolbar"><div class="ge-camera-buttons" aria-label="Geometry camera presets">${[['free','Free orbit'],['xy','XY'],['xz','XZ'],['yz','YZ']].map(([id,name])=>`<button type="button" data-ge-view="${id}">${name}</button>`).join('')}<button type="button" data-ge-fit>Fit / 全景</button></div><div class="ge-camera-buttons"><button type="button" data-ge-zoom="in" aria-label="Geometry zoom in">＋</button><button type="button" data-ge-zoom="out" aria-label="Geometry zoom out">−</button></div></div><section class="ge-overlay-controls" data-ge-overlay-controls hidden aria-label="Geometric overlay controls"><div class="ge-overlay-heading"><strong>Geometric overlay / 幾何疊圖</strong><label class="ge-overlay-check"><input type="checkbox" data-ge-overlay-accumulate>從區間起點累積輪廓</label><label class="ge-overlay-check"><input type="checkbox" data-ge-overlay-grid>Reference grid / 參考格線</label></div><div class="ge-overlay-fields"><label>Connect points / 連接點<select data-ge-overlay-connect><option value="CLOSED_CHAIN">Closed outline / 封閉輪廓</option><option value="ALL_PAIRS">All pairs / 所有連線</option><option value="NONE">Points only / 僅點</option></select></label><label>History density / 歷史密度 <span data-ge-overlay-density-readout>64</span><input type="range" min="2" max="64" step="1" value="64" data-ge-overlay-density></label><label>Frames / 層數<input type="number" min="2" max="64" step="1" value="64" data-ge-overlay-density-value></label><button type="button" class="ge-primary" data-ge-overlay-rotate>加入旋轉並顯示累積 / Rotate + show accumulated</button></div><p>依選取點順序連線；歷史輪廓從時間區間起點累積到目前時刻。密度只簡化顯示，完整計算結果保留。旋轉按鈕保留既有變換，再加入共用中心旋轉，採 ±15,000 模型年與 257 筆樣本；每 15,000 模型年一圈是自訂幾何設定，不是天體軌道週期。</p></section><div class="ge-canvas-wrap"><canvas class="ge-canvas" data-ge-canvas tabindex="0" aria-label="Mathematical 3D geometry. Drag or arrow keys rotate; Shift drag pans; wheel or plus/minus zoom. Two-finger pinch changes display only."></canvas></div><p class="ge-render-note" data-ge-scale>Uniform display normalization · calculation coordinates preserved</p><div class="ge-transport"><div class="ge-time-readout"><output data-ge-time-label>t = —</output><small data-ge-sample-label>NO SAMPLES</small></div><input class="ge-scrubber" type="range" min="0" max="0" value="0" data-ge-scrubber aria-label="Mathematical sample time" disabled><div class="ge-transport-row"><button type="button" data-ge-step="-1" aria-label="Previous mathematical sample" disabled>←</button><button type="button" data-ge-play="-1" disabled>◀ Reverse</button><button type="button" data-ge-pause disabled>Pause Ⅱ</button><button type="button" data-ge-play="1" disabled>Play ▶</button><button type="button" data-ge-step="1" aria-label="Next mathematical sample" disabled>→</button><label>Rate <input type="number" data-ge-rate value="4" min="0.1" max="60" step="0.1"> samples/s</label><label><input type="checkbox" data-ge-loop> Loop / 循環</label></div><p class="ge-transport-note" data-ge-window-note>播放只切換已計算的樣本，不整合方程式，也不改變科學時間。</p></div><div class="ge-current-metrics"><h3>Current geometry / 當前幾何量 · TRUE_3D</h3><dl class="ge-metric-grid" data-ge-metrics></dl></div></section>
    </div><details class="ge-limits"><summary>Scientific & numerical limits / 科學與數值限制</summary><ul data-ge-limitations><li>Mathematical constructions are not observed astronomical data.</li><li>Finite samples cannot prove infinity, exact recurrence, periodicity or a theorem.</li></ul><details><summary>Computation diagnostics / 運算紀錄</summary><pre data-ge-diagnostics></pre></details></details>`.replaceAll('ge-tab-', `${idPrefix}-tab-`).replaceAll('ge-panel-', `${idPrefix}-panel-`);

  function status(text, kind='info') { $('[data-ge-status]').textContent=text; $('[data-ge-status]').dataset.kind=kind; }
  function error(error) { status(`${error.code||'INVALID_INPUT'} · ${error.message||error}`, 'error'); }
  function markDirty() {
    state.dirty=true;
    const menu=$('[data-ge-experiment]');
    if(menu.value!=='custom'){menu.value='custom';menu.querySelector('option[value="custom"]').textContent=`Custom / 自訂 · ${state.experiment.name||'Mathematical experiment'}`;syncGefLink();}
    all('[data-ge-export]').forEach(button=>button.disabled=true);
    status('定義已變更；畫面保留上次結果。按 Run 重新計算 / Definitions changed; displaying the previous run until recalculated.');
  }
  function setBusy(busy) {
    state.busy=busy;
    $('[data-ge-run]').disabled=busy;
    $('[data-ge-cancel]').disabled=!busy;
    all('[data-ge-export]').forEach(button=>button.disabled=busy||!state.result||state.dirty);
  }
  function parseJSON(text, name, kind) {
    let value;
    try {value=JSON.parse(text);} catch(err) {throw new Error(`${name}: ${err.message}`);}
    if(kind==='array'&&!Array.isArray(value))throw new Error(`${name} must be a JSON array.`);
    if(kind==='object'&&(!value||typeof value!=='object'||Array.isArray(value)))throw new Error(`${name} must be a JSON object.`);
    return value;
  }
  function readObjects() {return parseJSON($('[data-ge-objects]').value,'Objects','array');}
  function syncObjectSelectors() {
    const objects=readObjects();
    for(const selector of ['[data-ge-function-object]','[data-ge-transform-object]']) {
      const select=$(selector), before=select.value;
      select.replaceChildren(...objects.map(item=>new Option(`${item.name||item.id} · ${item.type}`,item.id)));
      if(objects.some(item=>item.id===before))select.value=before;
    }
    $('[data-ge-object-count]').textContent=`${objects.length} objects · IDs remain independent / 每個物件保留獨立 ID`;
    fillFunction(); fillTransforms();
  }
  function fillFunction() {
    const object=readObjects().find(item=>item.id===$('[data-ge-function-object]').value);
    const supports=Array.isArray(object?.coordinates);
    for(const [index,input]of all('[data-ge-coordinate]').entries()){input.value=supports?String(object.coordinates[index]??'0'):'';input.disabled=!supports;}
    $('[data-ge-apply-function]').disabled=!supports;
  }
  function fillTransforms() {
    const object=readObjects().find(item=>item.id===$('[data-ge-transform-object]').value);
    $('[data-ge-transforms]').value=pretty(object?.transforms||[]);
  }
  function renderSeedInfo(experiment) {
    const seed=experiment.initialConditions,seeded=seed?.kind==='CELESTIAL_SNAPSHOT';
    $('[data-ge-seed-info]').hidden=!seeded;
    $('[data-ge-overlay-controls]').hidden=!seeded;
    $('[data-ge-title]').textContent=seeded?'天體自由幾何 / Celestial free geometry':'Geometry, through time.';
    $('[data-ge-intro]').textContent=seeded
      ?'以天體位置作為幾何初始條件，自由平移、旋轉、縮放與形變。模型時間可向前或向後延伸；原始來源保持不變。PURE_MATHEMATICS · NOT SCIENTIFIC POSITION · 非天體真實運動。'
      :'由方程式建立幾何，研究它如何演化。5D 是 PCS 自定義的幾何研究架構，並非物理學上的第五個時空維度。PURE_MATHEMATICS · Mathematical constructions, never astronomical observations.';
    if(seeded){
      $('[data-ge-seed-summary]').textContent=`${seed.sources?.length||0} initial bodies · ${seed.sourceEpoch||'未宣告來源時刻'} ${seed.sourceTimeScale||''} · ${seed.positionUnits||experiment.unit||'u'} · 來源時刻與模型 t 分開。`;
      $('[data-ge-seed-provenance]').textContent=pretty(seed);
    }else{
      $('[data-ge-seed-summary]').textContent='';
      $('[data-ge-seed-provenance]').textContent='';
    }
  }
  function resetTransformBuilder() {
    const type=$('[data-ge-builder-type]').value,seeded=state.experiment.initialConditions?.kind==='CELESTIAL_SNAPSHOT',t=seeded?'t/15000':'t';
    const settings={
      translation:{vector:[t,'0','0'],vectorLabel:'Offset expressions / 位移方程式（座標單位）',help:'位移可含 t，例如 t/15000。這是自由幾何速率，不是天體來源速度。'},
      rotation:{vector:['0','0','1'],vectorLabel:'Rotation axis / 旋轉軸',scalar:`2*pi*(${t})`,scalarLabel:'Angle expression / 角度方程式（radians）',center:true,help:'全部物件共用此中心與旋轉軸；中心不會按物件偷偷改變。'},
      scaling:{scalar:`1+0.2*sinpi(2*(${t}))`,scalarLabel:'Uniform scale / 等比例縮放方程式',center:true,help:'倍率 1 保持原大小；0 造成退化幾何。可用進階 JSON 設定各軸倍率。'},
      shearing:{scalar:`0.1*(${t})`,scalarLabel:'Shear coefficient k / 剪切係數方程式',center:true,plane:true,help:'在共用中心座標中，將一軸乘 k 加到另一軸。'},
      deformation:{vector:[`x*(1+0.2*sinpi(2*(${t})))`,'y','z'],vectorLabel:"Transformed x′ / y′ / z′ expressions / 形變方程式",center:true,help:'x、y、z 是相對共用中心的座標，t 是模型時間；方程式由安全解析器求值。'},
      oscillation:{vector:['1','0','0'],vectorLabel:'Amplitude vector / 振幅向量',scalar:seeded?'1/15000':'1',scalarLabel:'Frequency / 頻率（cycles per model t）',help:'各軸振幅乘 sin(2π · frequency · t)，相位預設 0；進階 JSON 可調整。'},
    }[type];
    if(!settings)return;
    $('[data-ge-builder-vector-group]').hidden=!settings.vector;
    $('[data-ge-builder-scalar-group]').hidden=settings.scalar===undefined;
    $('[data-ge-builder-center-group]').hidden=!settings.center;
    $('[data-ge-builder-plane-group]').hidden=!settings.plane;
    $('[data-ge-builder-vector-label]').textContent=settings.vectorLabel||'';
    $('[data-ge-builder-scalar-label]').textContent=settings.scalarLabel||'';
    $('[data-ge-builder-help]').textContent=settings.help+' 按「加入變換」後再計算；變換按加入順序組合。';
    if(settings.vector)all('[data-ge-builder-vector]').forEach((input,index)=>input.value=settings.vector[index]);
    if(settings.scalar!==undefined)$('[data-ge-builder-scalar]').value=settings.scalar;
  }
  function builderOperation() {
    const type=$('[data-ge-builder-type]').value;
    const required=input=>{const value=input.value.trim();if(!value)throw new Error('Transform expressions must not be blank.');return value;};
    const vector=()=>all('[data-ge-builder-vector]').map(required),center=()=>all('[data-ge-builder-center]').map(required),scalar=()=>required($('[data-ge-builder-scalar]'));
    if(type==='translation')return{type,vector:vector()};
    if(type==='rotation')return{type,axis:vector(),angle:scalar(),center:center()};
    if(type==='scaling')return{type,factor:scalar(),center:center()};
    if(type==='deformation')return{type,coordinates:vector(),center:center()};
    if(type==='oscillation')return{type,amplitude:vector(),frequency:scalar(),phase:'0'};
    if(type==='shearing'){
      const axes=$('[data-ge-builder-plane]').value.split('').map(axis=>'xyz'.indexOf(axis));
      if(axes.length!==2||axes.includes(-1)||axes[0]===axes[1])throw new Error('Choose a valid shear direction.');
      const matrix=[['1','0','0'],['0','1','0'],['0','0','1']];matrix[axes[0]][axes[1]]=scalar();
      return{type,matrix,center:center()};
    }
    throw new Error('Unsupported transform builder operation.');
  }
  function changeBuiltTransforms(clear=false) {
    const objects=readObjects(),current=objects.find(object=>object.id===$('[data-ge-transform-object]').value),allObjects=$('[data-ge-builder-scope]').value==='all';
    if(!current)throw new Error('Select an object before changing transforms.');
    if(!clear)current.transforms=parseJSON($('[data-ge-transforms]').value,'Transforms','array');
    const operation=clear?null:builderOperation();
    for(const object of objects)if(allObjects||object===current){
      if(!clear&&object.transforms!==undefined&&!Array.isArray(object.transforms))throw new Error('Existing transforms must be an array.');
      object.transforms=clear?[]:[...(object.transforms||[]),clone(operation)];
    }
    $('[data-ge-objects]').value=pretty(objects);fillTransforms();markDirty();
  }
  function syncOverlayControls() {
    const options=state.displayOptions||{relationMode:'NONE',maxHistoryFrames:64,referenceGrid:false};
    $('[data-ge-overlay-connect]').value=options.relationMode;
    $('[data-ge-overlay-density]').value=String(options.maxHistoryFrames);
    $('[data-ge-overlay-density-value]').value=String(options.maxHistoryFrames);
    $('[data-ge-overlay-density-readout]').textContent=String(options.maxHistoryFrames);
    $('[data-ge-overlay-grid]').checked=options.referenceGrid;
    const gradient=state.layers.find(layer=>layer.id==='TIME_GRADIENT'),current=state.layers.find(layer=>layer.id==='CURRENT');
    $('[data-ge-overlay-accumulate]').checked=Boolean(gradient?.visible);
    $('[data-ge-overlay-accumulate]').disabled=Boolean(gradient?.locked||current?.locked);
  }
  function applyOverlayOptions(options) {
    if(!options||!['CLOSED_CHAIN','ALL_PAIRS','NONE'].includes(options.relationMode)||!Number.isInteger(options.maxHistoryFrames)||options.maxHistoryFrames<2||options.maxHistoryFrames>64||typeof options.referenceGrid!=='boolean')throw new Error('Invalid display overlay: choose a connection mode, 2–64 history frames and a grid flag.');
    const next={relationMode:options.relationMode,maxHistoryFrames:options.maxHistoryFrames,referenceGrid:options.referenceGrid};
    renderer.setDisplayOptions?.(next);
    state.displayOptions=next;
    syncOverlayControls();
  }
  function overlayLayers(enabled,{disableTrails=false}={}) {
    const visibility={CURRENT:true,TIME_GRADIENT:enabled,...(disableTrails?{TRAILS:false}:{})};
    return state.layers.map(layer=>{
      if(!Object.hasOwn(visibility,layer.id))return clone(layer);
      if(layer.locked&&layer.visible!==visibility[layer.id])throw new Error(`Unlock ${layer.name} before changing this overlay.`);
      return{...layer,visible:visibility[layer.id]};
    });
  }
  function setAccumulation(enabled) {
    const layers=overlayLayers(enabled);renderer.setLayers(layers);state.layers=renderer.snapshot().layers;
    state.experiment.layers=clone(state.layers);renderLayers();
  }
  function addRotatingOverlay() {
    if(state.experiment.initialConditions?.kind!=='CELESTIAL_SNAPSHOT')throw new Error('Select celestial initial geometry first.');
    const layers=overlayLayers(true,{disableTrails:true}),experiment=collectExperiment();
    for(const object of experiment.objects){
      if(object.transforms!==undefined&&!Array.isArray(object.transforms))throw new Error('Existing transforms must be an array.');
      object.transforms=[...(object.transforms||[]),{type:'rotation',axis:['0','0','1'],center:['0','0','0'],angle:'2*pi*t/15000'}];
    }
    experiment.time={...experiment.time,start:'-15000',end:'15000',samples:257,method:'LINEAR',unit:'year',unitDefinition:'Julian model year = 365.25 model days; no mapping to UTC or physical ephemerides.'};
    delete experiment.time.interval;delete experiment.time.segments;
    experiment.analysis={...experiment.analysis,timeA:'-15000',timeB:'15000'};
    experiment.initialConditions.mathematicalTime={...experiment.initialConditions.mathematicalTime,unit:'year',unitDefinition:experiment.time.unitDefinition,physicalTimeMapping:'NONE'};
    experiment.layers=layers;
    pause();stopWorker();fillInputs(experiment,{relationMode:'CLOSED_CHAIN',maxHistoryFrames:64,referenceGrid:true});
    renderer.setView('xy');markDirty();run({seekLast:true});
  }
  function fillInputs(experiment,displayOptions=null) {
    if(experiment.initialConditions?.kind==='CELESTIAL_SNAPSHOT'&&!Array.isArray(experiment.initialConditions.sources))throw new Error('Celestial initial conditions require a sources array; imported metadata was not admitted.');
    state.experiment=clone(experiment);
    renderSeedInfo(experiment);
    $('[data-ge-experiment]').value='custom';syncGefLink();
    $('[data-ge-experiment] option[value="custom"]').textContent=`Custom / 自訂 · ${experiment.name||'Mathematical experiment'}`;
    const time=experiment.time||{}, analysis=experiment.analysis||{};
    $('[data-ge-objects]').value=pretty(experiment.objects||[]);
    $('[data-ge-parameters]').value=pretty(experiment.parameters||{});
    $('[data-ge-unit]').value=experiment.unit||'u';
    $('[data-ge-time-start]').value=String(time.start??'0');
    $('[data-ge-time-end]').value=String(time.end??'10');
    const timeUnit=$('[data-ge-time-unit]'),unit=time.unit||'dimensionless';
    timeUnit.querySelectorAll('[data-custom-unit]').forEach(option=>option.remove());
    if(![...timeUnit.options].some(option=>option.value===unit)){const option=new Option(unit,unit);option.dataset.customUnit='';timeUnit.append(option);}
    timeUnit.value=unit;
    $('[data-ge-builder-scope]').value=experiment.initialConditions?.kind==='CELESTIAL_SNAPSHOT'?'all':'current';
    $('[data-ge-samples]').value=String(time.samples??96);
    $('[data-ge-precision]').value=String(experiment.precision??50);
    $('[data-ge-sampling]').value=time.method||'LINEAR';
    $('[data-ge-interval]').value=String(time.interval??'');
    $('[data-ge-adaptive-tolerance]').value=String(time.tolerance??'0.01');
    $('[data-ge-segments]').value=pretty(time.segments||[{start:'-10',end:'-1',samples:24},{start:'1',end:'10',samples:24}]);
    $('[data-ge-analysis-mode]').value=analysis.mode||'FINITE_DOMAIN';
    $('[data-ge-direction]').value=analysis.direction||'POSITIVE';
    $('[data-ge-compare-a]').value=String(analysis.timeA??time.start??'0');
    $('[data-ge-compare-b]').value=String(analysis.timeB??time.end??'1');
    $('[data-ge-compare-tolerance]').value=String(analysis.tolerance??'1e-8');
    $('[data-ge-analysis-points]').value=pretty(analysis.points||[]);
    $('[data-ge-frequencies]').value=pretty(analysis.frequencies||{});
    $('[data-ge-experiment-json]').value=pretty(experiment);
    $('[data-ge-time-preset]').value='custom';
    state.layers=normalizeLayers(experiment.layers?.length?experiment.layers:DEFAULT_LAYERS);
    syncObjectSelectors(); renderLayers(); resetTransformBuilder();
    applyOverlayOptions(displayOptions||experiment.displayOptions||(experiment.initialConditions?.kind==='CELESTIAL_SNAPSHOT'?{relationMode:'CLOSED_CHAIN',maxHistoryFrames:64,referenceGrid:true}:{relationMode:'NONE',maxHistoryFrames:64,referenceGrid:false}));
  }
  function collectExperiment() {
    const experiment=clone(state.experiment), time=experiment.time||{}, analysis=experiment.analysis||{};
    experiment.schemaVersion='pcs-geometric-experiment-v0.1';
    experiment.mode='PURE_MATHEMATICS';
    experiment.objects=readObjects();
    if(state.tab==='FUNCTION'&&!$('[data-ge-apply-function]').disabled){const object=experiment.objects.find(item=>item.id===$('[data-ge-function-object]').value);if(object)object.coordinates=all('[data-ge-coordinate]').map(input=>input.value.trim());}
    if(state.tab==='TRANSFORMATION'){const object=experiment.objects.find(item=>item.id===$('[data-ge-transform-object]').value);if(object)object.transforms=parseJSON($('[data-ge-transforms]').value,'Transforms','array');}
    $('[data-ge-objects]').value=pretty(experiment.objects);
    experiment.parameters=parseJSON($('[data-ge-parameters]').value,'Parameters','object');
    experiment.unit=$('[data-ge-unit]').value.trim()||'u';
    experiment.precision=Number($('[data-ge-precision]').value);
    experiment.time={...time,start:$('[data-ge-time-start]').value.trim(),end:$('[data-ge-time-end]').value.trim(),samples:Number($('[data-ge-samples]').value),method:$('[data-ge-sampling]').value,unit:$('[data-ge-time-unit]').value,tolerance:$('[data-ge-adaptive-tolerance]').value.trim()};
    experiment.time.unitDefinition=experiment.time.unit==='year'?'Julian model year = 365.25 model days; no mapping to UTC or physical ephemerides.':experiment.time.unit==='day'?'User-defined model day; no mapping to UTC or physical ephemerides.':'User-defined mathematical parameter; no mapping to UTC or physical ephemerides.';
    if(experiment.initialConditions?.kind==='CELESTIAL_SNAPSHOT')experiment.initialConditions.mathematicalTime={...experiment.initialConditions.mathematicalTime,unit:experiment.time.unit,unitDefinition:experiment.time.unitDefinition,physicalTimeMapping:'NONE'};
    const interval=$('[data-ge-interval]').value.trim();
    if(interval)experiment.time.interval=interval;else delete experiment.time.interval;
    if(experiment.time.method==='SEGMENTED')experiment.time.segments=parseJSON($('[data-ge-segments]').value,'Segments','array');
    else delete experiment.time.segments;
    experiment.analysis={...analysis,mode:$('[data-ge-analysis-mode]').value,direction:$('[data-ge-direction]').value,timeA:$('[data-ge-compare-a]').value.trim(),timeB:$('[data-ge-compare-b]').value.trim(),tolerance:$('[data-ge-compare-tolerance]').value.trim()};
    experiment.analysis.frequencies=parseJSON($('[data-ge-frequencies]').value||'{}','Declared frequencies','object');
    const points=parseJSON($('[data-ge-analysis-points]').value||'[]','Point selection','array');
    if(points.length)experiment.analysis.points=points;else delete experiment.analysis.points;
    experiment.layers=clone(state.layers);
    return experiment;
  }
  function stopWorker() {state.request++;state.worker?.terminate();state.worker=null;setBusy(false);}
  function pause() {state.controller?.pause();updatePlayback();}
  function updatePlayback() {
    const playing=state.controller?.snapshot().playing||false;
    $('[data-ge-pause]').classList.toggle('active',!playing);
    all('[data-ge-play]').forEach(button=>button.classList.toggle('active',playing&&Number(button.dataset.gePlay)===state.controller.snapshot().direction));
  }
  function drawMetrics(frame) {
    const metrics=frame?.metrics||{};
    $('[data-ge-metrics]').replaceChildren(...Object.entries(metricLabels).map(([key,label])=>{
      const metric=metrics[key], box=document.createElement('div');box.className='ge-metric';
      const dt=document.createElement('dt');dt.textContent=label;
      const dd=document.createElement('dd');dd.textContent=metric?.value==null?'UNDEFINED':Array.isArray(metric.value)?metric.value.join(', '):String(metric.value);
      const note=document.createElement('small');note.textContent=`${metric?.unit||'—'} · ${metric?.status||'UNDEFINED'}`;
      box.append(dt,dd,note);return box;
    }));
    $('[data-ge-full-metrics]').textContent=pretty(metrics);
  }
  function showFrame(snapshot) {
    if(!state.result)return;
    state.index=snapshot.index;
    const frame=state.result.frames[state.index];
    $('[data-ge-scrubber]').value=String(state.index);
    $('[data-ge-time-label]').textContent=`t = ${frame?.t??'UNDEFINED'} · ${state.result.time?.unit==='dimensionless'?'dimensionless / 無因次':(state.result.time?.unit||'dimensionless')+' / 模型時間'}`;
    $('[data-ge-sample-label]').textContent=`${state.index+1} / ${state.result.frames.length}`;
    renderer.setFrame(state.index);drawMetrics(frame);updatePlayback();
  }
  const renderer=createRenderer($('[data-ge-canvas]'),{onChange:snapshot=>{
    const normalization=snapshot.render.normalization;
    const radius=normalization?.radius||normalization?.scale||normalization?.span;
    $('[data-ge-scale]').textContent=`ORTHOGRAPHIC · uniform display normalization${radius?' · '+radius+' '+(state.result?.positionUnit||'u'):''} · ${snapshot.render.renderedVertexCount||0} rendered vertices`;
  }});
  renderer.setActive(false);

  function acceptResult(result) {
    state.result=result;state.index=0;state.dirty=false;
    state.controller?.dispose();
    state.controller=new ExtendedTimeController(result.frames.map(frame=>frame.t),{rate:Number($('[data-ge-rate]').value)||4,loop:$('[data-ge-loop]').checked,onFrame:showFrame});
    renderer.setData(result,{index:0,layers:state.layers});renderer.fit();
    $('[data-ge-scrubber]').max=String(Math.max(0,result.frames.length-1));
    all('[data-ge-step],[data-ge-play],[data-ge-pause],[data-ge-scrubber]').forEach(input=>input.disabled=!result.frames.length);
    $('[data-ge-asymptotic]').textContent=pretty(result.analysis?.asymptotic??{status:'INCONCLUSIVE',reason:'Finite-domain mode; no infinity result requested.'});
    $('[data-ge-evolution]').textContent=pretty(result.analysis?.evolution??{});
    $('[data-ge-recurrence]').textContent=pretty(result.analysis?.recurrence??{});
    $('[data-ge-frequency-results]').textContent=pretty(result.analysis?.frequencyRatios??{});
    $('[data-ge-diagnostics]').textContent=pretty(result.diagnostics||{});
    $('[data-ge-experiment-json]').value=pretty(result.experiment||state.experiment);
    const limits=[...new Set(['PURE_MATHEMATICS: constructions are not astronomical observations.','Finite sampling cannot certify exact periodicity, infinity or a theorem.',...(result.limitations||[]),...(result.time?.warnings||[])])];
    $('[data-ge-limitations]').replaceChildren(...limits.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
    $('[data-ge-window-note]').textContent=(result.experiment?.analysis?.mode==='ASYMPTOTIC_ANALYSIS'?'ASYMPTOTIC_ANALYSIS · 下方動畫只顯示有限診斷區間；∞ 不在時間軸上。 ':'')+'Playback selects computed samples; it does not integrate equations or alter scientific time.';
    showFrame(state.controller.snapshot());
    status(`${result.status||'COMPLETE'} · ${result.frames.length} samples · ${result.precision?.digits??state.experiment.precision} decimal digits · PURE_MATHEMATICS`);
  }
  function run(options={}) {
    const seekLast=options?.seekLast===true;
    if(!state.active)return;
    pause();stopWorker();
    let experiment;
    try {experiment=collectExperiment();} catch(err) {error(err);return;}
    state.experiment=clone(experiment);state.dirty=true;setBusy(true);
    status('計算中；時間跨度不會轉成逐年遍歷 / Computing a bounded sample set in an isolated worker…');
    const id=++state.request;
    const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});state.worker=worker;
    worker.onmessage=event=>{
      if(id!==state.request||!state.active)return;
      const response=event.data;if(response.id!==id)return;
      if(response.error){worker.terminate();state.worker=null;setBusy(false);error(response.error);return;}
      if(!response.result)return;
      worker.terminate();state.worker=null;
      try {acceptResult(response.result);setBusy(false);if(seekLast)state.controller?.seek(response.result.frames.length-1);} catch(err) {setBusy(false);error(err);}
    };
    worker.onerror=event=>{if(id!==state.request)return;worker.terminate();state.worker=null;setBusy(false);error(new Error(event.message||'Worker failed'));};
    worker.postMessage({id,experiment});
  }

  function activateTab(tab,focus=false) {
    if(!tabs.includes(tab))return;state.tab=tab;
    all('[data-ge-tab]').forEach(button=>{const selected=button.dataset.geTab===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;if(selected&&focus)button.focus();});
    all('[role=tabpanel]').forEach(panel=>panel.hidden=panel.id!==`${idPrefix}-panel-${tab}`);
    $('.ge-tools').open=true;
  }
  function renderLayers() {
    $('[data-ge-layers]').replaceChildren(...[...state.layers].sort((a,b)=>a.displayOrder-b.displayOrder).map(layer=>{
      const row=document.createElement('div');row.className='ge-layer';row.dataset.geLayer=layer.id;
      row.innerHTML=`<div class="ge-layer-head"><label><input type="checkbox" data-visible ${layer.visible?'checked':''} ${layer.locked?'disabled':''}>${escape(layer.name)}</label><button type="button" data-lock aria-label="${layer.locked?'Unlock':'Lock'} ${escape(layer.name)}">${layer.locked?'🔒':'○'}</button></div><div class="ge-layer-fields"><label>Opacity / 透明度<input type="range" min="0" max="1" step="0.05" value="${layer.opacity}" data-opacity ${layer.locked?'disabled':''}></label><label>Color / 顏色<input type="color" value="${layer.color}" data-color ${layer.locked?'disabled':''}></label><label>Line width / 線寬<input type="number" min="0.1" max="20" step="0.1" value="${layer.lineWidth}" data-width ${layer.locked?'disabled':''}></label><label>Order / 順序<input type="number" value="${layer.displayOrder}" readonly aria-readonly="true"></label><label>From t / 起點<input type="text" data-start value="${escape(layer.timeStart??'')}" placeholder="All" ${layer.locked?'disabled':''}></label><label>To t / 終點<input type="text" data-end value="${escape(layer.timeEnd??'')}" placeholder="All" ${layer.locked?'disabled':''}></label></div><div class="ge-layer-order"><button type="button" data-up ${layer.locked?'disabled':''}>↑ Up</button><button type="button" data-down ${layer.locked?'disabled':''}>↓ Down</button></div>`;
      function update(patch){try{const next=state.layers.map(item=>item.id===layer.id?{...item,...patch}:item);renderer.setLayers(next);state.layers=renderer.snapshot().layers;state.experiment.layers=clone(state.layers);syncOverlayControls();}catch(err){error(err);renderLayers();}}
      row.querySelector('[data-visible]').addEventListener('change',event=>update({visible:event.target.checked}));
      row.querySelector('[data-opacity]').addEventListener('input',event=>update({opacity:Number(event.target.value)}));
      row.querySelector('[data-color]').addEventListener('input',event=>update({color:event.target.value}));
      row.querySelector('[data-width]').addEventListener('change',event=>update({lineWidth:Number(event.target.value)}));
      row.querySelector('[data-start]').addEventListener('change',event=>update({timeStart:event.target.value.trim()||null}));
      row.querySelector('[data-end]').addEventListener('change',event=>update({timeEnd:event.target.value.trim()||null}));
      row.querySelector('[data-lock]').addEventListener('click',()=>{update({locked:!state.layers.find(item=>item.id===layer.id).locked});renderLayers();});
      for(const [selector,delta]of [['[data-up]',-1],['[data-down]',1]])row.querySelector(selector).addEventListener('click',()=>{
        const current=state.layers.find(item=>item.id===layer.id),neighbor=state.layers.find(item=>item.displayOrder===current.displayOrder+delta);
        if(current.locked||!neighbor||neighbor.locked)return;
        const next=state.layers.map(item=>item.id===current.id?{...item,displayOrder:neighbor.displayOrder}:item.id===neighbor.id?{...item,displayOrder:current.displayOrder}:item);
        renderer.setLayers(next);state.layers=renderer.snapshot().layers;state.experiment.layers=clone(state.layers);renderLayers();
      });
      return row;
    }));
    syncOverlayControls();
  }
  function download(value,type,name) {
    const blob=value instanceof Blob?value:new Blob([value],{type});
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  async function exportResult(kind) {
    if(!state.result||state.busy||state.dirty)return;
    pause();renderer.draw();
    const result=state.result,display=renderer.snapshot();
    try {
      const bundle=await buildExport(result,display),manifest=toJSON(bundle);
      if(kind==='json')download(manifest,'application/json','pcs-5d-experiment.json');
      if(kind==='csv'){download(toCSV(bundle),'text/csv','pcs-5d-results.csv');download(manifest,'application/json','pcs-5d-csv.manifest.json');}
      if(kind==='svg')download(toSVG(bundle),'image/svg+xml','pcs-5d-view.svg');
      if(kind==='png'){download(await toPNG(bundle),'image/png','pcs-5d-view.png');download(manifest,'application/json','pcs-5d-png.manifest.json');}
      $('[data-ge-export-status]').textContent=`${kind.toUpperCase()} exported / 已匯出 · definition, precision, results and display manifest included.`;
    } catch(err) {error(err);}
  }
  function applyDefinition(value) {
    const experiment=value?.experiment||value?.result?.experiment||value?.scientific?.experiment||value;
    if(!experiment||typeof experiment!=='object'||!Array.isArray(experiment.objects))throw new Error('Experiment JSON requires an objects array.');
    if(experiment.mode&&experiment.mode!=='PURE_MATHEMATICS')throw new Error('Only PURE_MATHEMATICS is available in Phase 01.');
    pause();stopWorker();fillInputs(experiment,value?.display?.displayOptions||null);markDirty();
  }

  $('[data-ge-run]').addEventListener('click',run);
  $('[data-ge-cancel]').addEventListener('click',()=>{stopWorker();status('計算已取消；先前結果保留 / Calculation cancelled; previous result retained.');});
  function showMenuItem(id){const menu=$('[data-ge-experiment]');menu.value=id;menu.querySelector('option[value="custom"]').textContent='Custom definition / 自訂實驗';syncGefLink();}
  // Shown only while the menu shows a PCS-GEF template; an edited definition is no longer that formula.
  function syncGefLink(){const id=$('[data-ge-experiment]').value,link=$('[data-ge-gef-link]'),known=isPcsGefExperiment(id);link.hidden=!known;link.href=GEF_PAGE+(known?'#'+encodeURIComponent(id):'');}
  function selectExperiment(id){const experiment=isPcsGefExperiment(id)?getPcsGefExperiment(id):getExperiment(id);pause();stopWorker();fillInputs(experiment);markDirty();showMenuItem(id);run();return true;}
  $('[data-ge-experiment]').addEventListener('change',event=>{if(event.target.value==='custom'){syncGefLink();return;}selectExperiment(event.target.value);});
  all('[data-ge-tab]').forEach(button=>{
    button.addEventListener('click',()=>activateTab(button.dataset.geTab));
    button.addEventListener('keydown',event=>{const index=tabs.indexOf(button.dataset.geTab);if(['ArrowRight','ArrowLeft','Home','End'].includes(event.key)){event.preventDefault();activateTab(event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length],true);}});
  });
  $('[data-ge-add-object]').addEventListener('click',()=>{try{const objects=readObjects();let n=objects.length+1;while(objects.some(item=>item.id===`geometry-${n}`))n++;const object=primitiveDefinition($('[data-ge-primitive]').value,`geometry-${n}`);object.unit=$('[data-ge-unit]').value||'u';objects.push(object);$('[data-ge-objects]').value=pretty(objects);syncObjectSelectors();markDirty();}catch(err){error(err);}});
  $('[data-ge-apply-objects]').addEventListener('click',()=>{try{syncObjectSelectors();markDirty();}catch(err){error(err);}});
  $('[data-ge-function-object]').addEventListener('change',()=>{try{fillFunction();}catch(err){error(err);}});
  $('[data-ge-transform-object]').addEventListener('change',()=>{try{fillTransforms();}catch(err){error(err);}});
  $('[data-ge-apply-function]').addEventListener('click',()=>{try{const objects=readObjects(),object=objects.find(item=>item.id===$('[data-ge-function-object]').value);if(!object||!Array.isArray(object.coordinates))throw new Error('Select an object with coordinate functions.');object.coordinates=all('[data-ge-coordinate]').map(input=>input.value.trim());$('[data-ge-objects]').value=pretty(objects);markDirty();}catch(err){error(err);}});
  $('[data-ge-apply-transforms]').addEventListener('click',()=>{try{const objects=readObjects(),object=objects.find(item=>item.id===$('[data-ge-transform-object]').value);if(!object)throw new Error('Select an object.');object.transforms=parseJSON($('[data-ge-transforms]').value,'Transforms','array');$('[data-ge-objects]').value=pretty(objects);markDirty();}catch(err){error(err);}});
  $('[data-ge-time-preset]').addEventListener('change',event=>{if(event.target.value==='custom')return;const signed=event.target.value==='signed-15000';$('[data-ge-time-start]').value=signed?'-15000':'0';$('[data-ge-time-end]').value=signed?'15000':event.target.value;markDirty();});
  $('[data-ge-builder-type]').addEventListener('change',resetTransformBuilder);
  $('[data-ge-builder-apply]').addEventListener('click',()=>{try{changeBuiltTransforms();}catch(err){error(err);}});
  $('[data-ge-builder-clear]').addEventListener('click',()=>{try{changeBuiltTransforms(true);}catch(err){error(err);}});
  $('[data-ge-overlay-connect]').addEventListener('change',event=>{try{applyOverlayOptions({...state.displayOptions,relationMode:event.target.value});}catch(err){error(err);syncOverlayControls();}});
  for(const selector of ['[data-ge-overlay-density]','[data-ge-overlay-density-value]'])$(selector).addEventListener(selector==='[data-ge-overlay-density]'?'input':'change',event=>{try{applyOverlayOptions({...state.displayOptions,maxHistoryFrames:Number(event.target.value)});}catch(err){error(err);syncOverlayControls();}});
  $('[data-ge-overlay-grid]').addEventListener('change',event=>{try{applyOverlayOptions({...state.displayOptions,referenceGrid:event.target.checked});}catch(err){error(err);syncOverlayControls();}});
  $('[data-ge-overlay-accumulate]').addEventListener('change',event=>{try{setAccumulation(event.target.checked);}catch(err){error(err);syncOverlayControls();}});
  $('[data-ge-overlay-rotate]').addEventListener('click',()=>{try{addRotatingOverlay();}catch(err){error(err);}});
  all('[data-ge-coordinate],[data-ge-transforms],[data-ge-objects],[data-ge-parameters],[data-ge-unit],[data-ge-time-start],[data-ge-time-end],[data-ge-time-unit],[data-ge-samples],[data-ge-precision],[data-ge-sampling],[data-ge-interval],[data-ge-adaptive-tolerance],[data-ge-segments],[data-ge-analysis-mode],[data-ge-direction],[data-ge-compare-a],[data-ge-compare-b],[data-ge-compare-tolerance],[data-ge-analysis-points],[data-ge-frequencies]').forEach(input=>input.addEventListener('input',markDirty));
  $('[data-ge-sampling]').addEventListener('change',()=>{$('[data-ge-segments-details]').open=$('[data-ge-sampling]').value==='SEGMENTED';});
  all('[data-ge-view]').forEach(button=>button.addEventListener('click',()=>renderer.setView(button.dataset.geView)));
  $('[data-ge-fit]').addEventListener('click',()=>renderer.fit());
  all('[data-ge-zoom]').forEach(button=>button.addEventListener('click',()=>renderer.zoom(button.dataset.geZoom==='in'?1.2:1/1.2)));
  $('[data-ge-scrubber]').addEventListener('input',event=>{pause();state.controller?.seek(Number(event.target.value));});
  all('[data-ge-step]').forEach(button=>button.addEventListener('click',()=>{pause();state.controller?.step(Number(button.dataset.geStep));}));
  all('[data-ge-play]').forEach(button=>button.addEventListener('click',()=>{state.controller?.play(Number(button.dataset.gePlay));updatePlayback();}));
  $('[data-ge-pause]').addEventListener('click',pause);
  $('[data-ge-rate]').addEventListener('change',event=>{try{state.controller?.setRate(Number(event.target.value));}catch(err){error(err);}});
  $('[data-ge-loop]').addEventListener('change',event=>{if(state.controller)state.controller.loop=event.target.checked;});
  all('[data-ge-export]').forEach(button=>button.addEventListener('click',()=>exportResult(button.dataset.geExport)));
  $('[data-ge-apply-experiment]').addEventListener('click',()=>{try{applyDefinition(parseJSON($('[data-ge-experiment-json]').value,'Experiment','object'));}catch(err){error(err);}});
  $('[data-ge-import]').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{if(file.size>20*1024*1024)throw new Error('Import exceeds the 20 MiB local resource budget.');applyDefinition(parseJSON(await file.text(),'Imported experiment','object'));}catch(err){error(err);}finally{event.target.value='';}});
  fillInputs(state.experiment);if(!initialExperiment)showMenuItem(EXPERIMENTS[0].id);drawMetrics(null);

  const api=Object.freeze({
    activate(){state.active=true;renderer.setActive(true);if(!state.result)run();else renderer.draw();},
    deactivate(){state.active=false;pause();stopWorker();renderer.setActive(false);},
    runtimeStatus(){return {active:state.active,busy:state.busy,dirty:state.dirty,workerActive:Boolean(state.worker),index:state.index,playing:state.controller?.snapshot().playing||false,sampleCount:state.result?.frames.length||0};},
    snapshot(){return {active:state.active,busy:state.busy,dirty:state.dirty,workerActive:Boolean(state.worker),request:state.request,index:state.index,experiment:clone(state.experiment),result:state.result?clone(state.result):null,playback:state.controller?.snapshot()||null,renderer:renderer.snapshot()};},
    run,applyDefinition,exportResult,selectExperiment,showTab:activateTab,
  });
  window[debugName]=api;
  return api;
}
