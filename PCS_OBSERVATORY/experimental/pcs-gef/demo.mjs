/**
 * PCS-GEF demo page. Reads the GEF registry, draws each scene on a 2D canvas,
 * and links linked entries to the canonical corpus bundle at runtime.
 *
 * Corpus status, conditions, sources and eligibility are READ here from the
 * bundle and `pcs-formula-eligibility.js`; nothing on this page writes them.
 */
import {GEF_ATTRIBUTES, GEF_ENTRIES, GEF_PRINCIPLES, EVOLUTION_AXES, CORPUS_RELATION, getEngineExperiment} from './registry.mjs';
import {SCENES, COLOR, runCheck} from './scenes.mjs';
import {loadCorpusBundle, CORPUS_STATUS} from '../../pcs-corpus-runtime.js';
import {eligibilityOf, USE} from '../../pcs-formula-eligibility.js';

const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {entry: null, params: {}, scene: null, playing: false, last: 0, corpus: {status: 'LOADING', records: []}};
const canvas = $('#scene'), ctx = canvas.getContext('2d');

// ── formula list ───────────────────────────────────────────────────────────
const axisTag = axis => `<span class="tag" title="${escape(EVOLUTION_AXES[axis].note)}">${escape(EVOLUTION_AXES[axis].zh)}</span>`;
function renderList() {
  $('#entry-count').textContent = `${GEF_ENTRIES.length} 條`;
  $('#entry-list').innerHTML = GEF_ENTRIES.map(entry => `
    <button type="button" class="entry" data-entry="${escape(entry.id)}" aria-label="${escape(`${entry.title.zh}：${entry.attributes.formula.pretty}`)}">
      <span class="entry-title">${escape(entry.title.zh)}</span>
      <span class="entry-formula">${escape(entry.attributes.formula.pretty)}</span>
      <span class="entry-tags">${entry.evolutionAxes.map(axisTag).join('')}${entry.corpus.id ? `<span class="tag corpus" title="${escape(entry.corpus.relation)}">${escape(entry.corpus.id)}</span>` : ''}</span>
    </button>`).join('');
  const used = [...new Set(GEF_ENTRIES.flatMap(e => e.evolutionAxes))];
  $('#axis-legend').innerHTML = used.map(axisTag).join('');
  $('#entry-list').addEventListener('click', event => { const button = event.target.closest('[data-entry]'); if (button) select(button.dataset.entry); });
}

// ── selection ───────────────────────────────────────────────────────────────
function select(id, {updateHash = true} = {}) {
  const entry = GEF_ENTRIES.find(e => e.id === id) ?? GEF_ENTRIES[0];
  setPlaying(false);
  state.entry = entry;
  state.params = Object.fromEntries(entry.attributes.interaction.map(item => [item.param, item.default]));
  for (const button of document.querySelectorAll('[data-entry]')) button.setAttribute('aria-current', String(button.dataset.entry === entry.id));
  $('#stage-id').textContent = `${entry.id} · ATLAS ${entry.atlas.join(' / ')}`;
  $('#stage-title').textContent = `${entry.title.zh} · ${entry.title.en}`;
  $('#stage-formula').textContent = entry.attributes.formula.pretty;
  $('#stage-axes').innerHTML = entry.evolutionAxes.map(axisTag).join('');
  const evolution = entry.attributes.interaction.find(item => item.role === 'EVOLUTION');
  $('#play-hint').textContent = `播放：${evolution.label}`;
  renderControls();
  renderAttributes();
  renderCorpusCard();
  renderEngineCard();
  if (updateHash && location.hash !== '#' + entry.id) history.replaceState(null, '', '#' + entry.id);
  update();
}

function renderControls() {
  $('#controls').innerHTML = state.entry.attributes.interaction.map(item => item.type === 'choice'
    ? `<label class="control" data-role="${item.role}"><span class="control-top"><span>${escape(item.label)}</span></span>
         <select aria-label="${escape(item.label)}" data-param="${escape(item.param)}">${item.options.map(([value, label]) => `<option value="${escape(value)}"${value === state.params[item.param] ? ' selected' : ''}>${escape(label)}</option>`).join('')}</select></label>`
    : `<label class="control" data-role="${item.role}"><span class="control-top"><span>${escape(item.label)}</span><output data-output="${escape(item.param)}"></output></span>
         <input type="range" aria-label="${escape(item.label)}" data-param="${escape(item.param)}" min="${item.min}" max="${item.max}" step="${item.step}" value="${state.params[item.param]}"></label>`).join('');
}
$('#controls').addEventListener('input', event => {
  const param = event.target.dataset.param; if (!param) return;
  setPlaying(false);
  state.params[param] = event.target.tagName === 'SELECT' ? event.target.value : Number(event.target.value);
  update();
});

// ── the twelve attributes ───────────────────────────────────────────────────
function attributeBody(key, value, entry) {
  switch (key) {
    case 'formula': return `<span class="pretty">${escape(value.pretty)}</span><span class="verbatim">${entry.corpus.relation === CORPUS_RELATION.SAME_FORMULA ? '語料庫原文：' : '記法：'}${escape(value.display)}</span>`;
    case 'evolution': return `<div class="axis-line">${axisTag(value.axis)}<span class="tag">${escape(value.variable)}</span></div>${escape(value.text)}`;
    case 'dimension': return `空間維度 ${value.ambient}；物件：${escape(value.object)}。<br><span class="muted">${escape(value.note)}</span>`;
    case 'interaction': return `<ul>${value.map(item => `<li>${escape(item.label)}${item.type === 'choice' ? `：${item.options.map(o => escape(o[1])).join(' / ')}` : `：${item.min} – ${item.max}`}<span class="tag" style="margin-left:6px">${item.role}</span></li>`).join('')}</ul>`;
    case 'validation': return `<ul class="check-list">${value.map(item => `<li data-check="${escape(item.check)}"><span class="mark">○</span><span>${escape(item.claim)}<small>${escape(item.check)}</small></span></li>`).join('')}</ul><button type="button" class="run-checks" data-run-checks>執行驗證（在瀏覽器裡實際計算）</button>`;
    default: return escape(value);
  }
}
function renderAttributes() {
  const entry = state.entry;
  $('#attributes').innerHTML = GEF_ATTRIBUTES.map(({key, en, zh}, i) => `
    <div class="attr"><dt><b>${String(i + 1).padStart(2, '0')} · ${escape(zh)}</b><span>${escape(en.toUpperCase())}</span></dt>
    <dd>${attributeBody(key, entry.attributes[key], entry)}</dd></div>`).join('');
}
$('#attributes').addEventListener('click', event => {
  if (!event.target.closest('[data-run-checks]')) return;
  for (const li of document.querySelectorAll('[data-check]')) {
    const result = runCheck(li.dataset.check);
    li.dataset.pass = String(result.pass);
    li.querySelector('.mark').textContent = result.pass ? '✓' : '✗';
    li.querySelector('small').textContent = `${li.dataset.check} — ${result.detail}`;
  }
});

// ── corpus link (read-only) ─────────────────────────────────────────────────
function renderCorpusCard() {
  const entry = state.entry, card = $('#corpus-card'), {relation} = entry.corpus;
  card.dataset.relation = relation;
  if (relation === CORPUS_RELATION.NOT_REGISTERED) {
    card.innerHTML = `<h3><span class="badge hold">NEEDS_SOURCE</span>未入 canonical 公式庫</h3>
      <p>這條公式還沒有語料庫紀錄。依 PCS 規則，要先找到原始出處（論文或教科書）、登錄來源與定位、通過驗證關卡，才能進入 canonical 公式庫。這裡不替它編造出處。</p>
      <p class="muted">用途：${escape(GEF_PRINCIPLES.use)} · 僅供探索</p>`;
    return;
  }
  const head = `<h3><span class="badge gold">${relation === CORPUS_RELATION.SAME_FORMULA ? '同一條公式' : '僅作背景'}</span><code>${escape(entry.corpus.id)}</code></h3>`;
  if (state.corpus.status === 'LOADING') { card.innerHTML = head + '<p class="muted">正在讀取語料庫…</p>'; return; }
  const record = state.corpus.records.find(r => r.id === entry.corpus.id);
  if (!record) {
    card.innerHTML = head + `<p><span class="badge hold">${escape(state.corpus.status === CORPUS_STATUS.CORPUS_LOADED ? 'RECORD_NOT_FOUND' : state.corpus.status)}</span> 讀不到這筆語料庫紀錄，所以不顯示任何來源或驗證狀態。${state.corpus.detail ? `<br><span class="muted">${escape(state.corpus.detail)}</span>` : ''}</p>`;
    return;
  }
  const e = eligibilityOf(record), drift = record.expression !== entry.corpus.expression;
  const sources = (record.sources ?? []).map(s => `<li>${escape(s.title ?? s.source_id)}${s.locator_text ? ` <span class="muted">· ${escape(s.locator_text)}</span>` : ''}</li>`).join('');
  const conditions = (record.conditions ?? []).map(c => `<li>${escape(c.statement)}</li>`).join('');
  card.innerHTML = head + `
    <p>${escape(record.canonical_name)}<br><code>${escape(record.expression)}</code>${drift ? ' <span class="badge hold">EXPRESSION_DRIFT</span>' : ''}</p>
    ${entry.corpus.note ? `<p class="muted">${escape(entry.corpus.note)}</p>` : ''}
    <p><span class="badge ${e[USE.SCIENTIFIC_FIGURE].allowed ? 'ok' : 'hold'}">${escape(record.verification_status)}</span> ${escape(e[USE.EXPLORATORY_PREVIEW].label)}</p>
    <p class="muted">正式科學圖：${escape(e[USE.SCIENTIFIC_FIGURE].allowed ? '已授權' : '未授權')}${e[USE.SCIENTIFIC_FIGURE].allowed ? '' : `（${escape(e[USE.SCIENTIFIC_FIGURE].why)}）`}。這頁的圖是 PCS-GEF 的純數學構造，不是該公式的正式科學圖。</p>
    ${conditions ? `<p>語料庫條件：</p><ul>${conditions}</ul>` : ''}
    ${sources ? `<p>來源：</p><ul>${sources}</ul>` : ''}
    ${entry.beyondCorpusConditions?.length ? `<p>本頁超出語料庫條件之處：</p><ul>${entry.beyondCorpusConditions.map(s => `<li>${escape(s)}</li>`).join('')}</ul>` : ''}`;
}

/** Opens the 4D viewer's 5D EVOLUTION tab on this template (Pure mathematics → PCS-GEF menu group). */
const labLink = id => `../pcs-4d-layered-viewer/?mode=5d&domain=mathematics&experiment=${encodeURIComponent(id)}`;

function renderEngineCard() {
  const entry = state.entry, card = $('#engine-card');
  card.innerHTML = entry.engine
    ? `<b>5D 引擎模板</b>（pcs-geometric-experiment-v0.1）<br>${escape(entry.engineNote)}<br><a class="engine-open" href="${labLink(entry.id)}">在 5D 實驗室開啟 ↗</a> <button type="button" data-download-engine>下載 JSON</button>`
    : `<b>沒有 5D 引擎模板</b><br>${escape(entry.engineNote)}`;
  card.querySelector('[data-download-engine]')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(getEngineExperiment(entry.id), null, 2)], {type: 'application/json'});
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `${entry.id.toLowerCase()}.pcs-5d.json`});
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

// ── update: compute the scene, write readouts, draw ─────────────────────────
function update() {
  const entry = state.entry;
  for (const item of entry.attributes.interaction) {
    const out = document.querySelector(`[data-output="${item.param}"]`);
    if (out) out.textContent = Number.isInteger(item.step) ? String(Math.round(state.params[item.param])) : Number(state.params[item.param]).toFixed(Math.max(0, -Math.floor(Math.log10(item.step))));
    const input = document.querySelector(`input[data-param="${item.param}"]`);
    if (input && Number(input.value) !== state.params[item.param]) input.value = state.params[item.param];
  }
  state.scene = SCENES[entry.scene](state.params);
  const {status, readouts} = state.scene;
  const box = $('#status'); box.dataset.tone = status.tone; box.innerHTML = `<code>${escape(status.code)}</code>${escape(status.message)}`;
  $('#readouts').innerHTML = readouts.map(r => `<dl class="readout"><dt>${escape(r.label)}</dt><dd>${escape(r.value)}</dd>${r.note ? `<small>${escape(r.note)}</small>` : ''}</dl>`).join('');
  canvas.setAttribute('aria-label', `${entry.title.zh}：${status.message}`);
  draw();
}

// ── canvas drawing ──────────────────────────────────────────────────────────
function niceStep(span, target = 8) { const raw = span / target, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
function draw() {
  const scene = state.scene; if (!scene) return;
  const dpr = devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const pad = 28, v = {...scene.view};
  let sx = (W - 2 * pad) / (v.xmax - v.xmin), sy = (H - 2 * pad) / (v.ymax - v.ymin);
  if (scene.equalAspect) {
    const s = Math.min(sx, sy), cx = (v.xmin + v.xmax) / 2, cy = (v.ymin + v.ymax) / 2;
    sx = sy = s; const hw = (W - 2 * pad) / s / 2, hh = (H - 2 * pad) / s / 2;
    v.xmin = cx - hw; v.xmax = cx + hw; v.ymin = cy - hh; v.ymax = cy + hh;
  }
  const X = x => pad + (x - v.xmin) * sx, Y = y => H - pad - (y - v.ymin) * sy;

  // grid + tick labels
  ctx.lineWidth = 1; ctx.font = '9px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#4f6468';
  const gx = niceStep(v.xmax - v.xmin), gy = scene.equalAspect ? gx : niceStep(v.ymax - v.ymin, 6);
  ctx.strokeStyle = 'rgba(120,160,160,0.07)';
  for (let x = Math.ceil(v.xmin / gx) * gx; x <= v.xmax; x += gx) { ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), H); ctx.stroke(); if (Math.abs(x) > gx / 2) ctx.fillText(+x.toPrecision(4), X(x) + 3, H - 8); }
  for (let y = Math.ceil(v.ymin / gy) * gy; y <= v.ymax; y += gy) { ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(W, Y(y)); ctx.stroke(); if (Math.abs(y) > gy / 2) ctx.fillText(+y.toPrecision(4), 6, Y(y) - 3); }

  const stroke = (s, fallback = COLOR.curve) => { ctx.strokeStyle = s.color ?? fallback; ctx.lineWidth = s.width ?? 1.5; ctx.setLineDash(s.dash ?? []); ctx.globalAlpha = s.alpha ?? 1; };
  const label = (text, x, y, color, align = 'left') => { ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.font = '11px Inter, "PingFang TC", sans-serif'; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, x, y); ctx.textAlign = 'left'; };
  const path = (pts, close) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); if (close) ctx.closePath(); };

  for (const s of scene.shapes) {
    ctx.save();
    switch (s.kind) {
      case 'polyline': stroke(s); path(s.points, s.closed); ctx.stroke(); if (s.label) label(s.label, X(s.points.at(-1)[0]) - 4, Y(s.points.at(-1)[1]) - 6, s.color, 'right'); break;
      case 'polygon':
        path(s.points, true);
        if (s.fill) { ctx.globalAlpha = s.alpha ?? 0.3; ctx.fillStyle = s.fill; ctx.fill(); }
        if (s.stroke) { ctx.globalAlpha = 1; ctx.strokeStyle = s.stroke; ctx.lineWidth = 1.2; ctx.setLineDash(s.dash ?? []); ctx.stroke(); }
        break;
      case 'segment': {
        stroke(s); ctx.beginPath(); ctx.moveTo(X(s.from[0]), Y(s.from[1])); ctx.lineTo(X(s.to[0]), Y(s.to[1])); ctx.stroke();
        if (s.arrow) { const a = Math.atan2(Y(s.to[1]) - Y(s.from[1]), X(s.to[0]) - X(s.from[0])); ctx.setLineDash([]); ctx.fillStyle = s.color; ctx.beginPath(); ctx.moveTo(X(s.to[0]), Y(s.to[1])); ctx.lineTo(X(s.to[0]) - 10 * Math.cos(a - 0.4), Y(s.to[1]) - 10 * Math.sin(a - 0.4)); ctx.lineTo(X(s.to[0]) - 10 * Math.cos(a + 0.4), Y(s.to[1]) - 10 * Math.sin(a + 0.4)); ctx.fill(); }
        if (s.label) label(s.label, (X(s.from[0]) + X(s.to[0])) / 2 + 6, (Y(s.from[1]) + Y(s.to[1])) / 2 - 6, s.color);
        break;
      }
      case 'line': {
        stroke(s); const [px, py] = s.through, y0 = py + s.slope * (v.xmin - px), y1 = py + s.slope * (v.xmax - px);
        ctx.beginPath(); ctx.moveTo(X(v.xmin), Y(y0)); ctx.lineTo(X(v.xmax), Y(y1)); ctx.stroke();
        if (s.label) { const lx = clampX(v, px + 1.6); label(s.label, X(lx) + 4, Y(py + s.slope * (lx - px)) - 6, s.color); }
        break;
      }
      case 'hline': stroke(s, '#26363b'); ctx.beginPath(); ctx.moveTo(0, Y(s.y)); ctx.lineTo(W, Y(s.y)); ctx.stroke(); if (s.label) label(s.label, W - 10, Y(s.y) - 6, s.color, 'right'); break;
      case 'vline': stroke(s, '#26363b'); ctx.beginPath(); ctx.moveTo(X(s.x), 0); ctx.lineTo(X(s.x), H); ctx.stroke(); if (s.label) label(s.label, X(s.x) + 6, 16, s.color); break;
      case 'circle': stroke(s); ctx.beginPath(); ctx.ellipse(X(s.center[0]), Y(s.center[1]), Math.abs(s.r * sx), Math.abs(s.r * sy), 0, 0, 2 * Math.PI); ctx.stroke(); if (s.label) label(s.label, X(s.center[0]), Y(s.center[1]) - Math.abs(s.r * sy) - 6, s.color, 'center'); break;
      case 'point': ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(X(s.at[0]), Y(s.at[1]), s.r ?? 4, 0, 2 * Math.PI); ctx.fill(); if (s.label) label(s.label, X(s.at[0]) + 8, Y(s.at[1]) + (s.labelBelow ? 18 : -8), s.color); break;
      case 'label': label(s.text, X(s.at[0]), Y(s.at[1]), s.color ?? COLOR.text, s.align); break;
    }
    ctx.restore();
  }
}
const clampX = (v, x) => Math.min(v.xmax - (v.xmax - v.xmin) * 0.12, Math.max(v.xmin + (v.xmax - v.xmin) * 0.05, x));

// ── play: advance the first EVOLUTION control across its range ───────────────
function setPlaying(on) {
  state.playing = on && !reducedMotion;
  $('#play').setAttribute('aria-pressed', String(state.playing));
  $('#play').textContent = state.playing ? '❚❚ 暫停' : '▶ 播放演化';
  if (state.playing) { state.last = performance.now(); requestAnimationFrame(tick); }
}
function tick(now) {
  if (!state.playing) return;
  const item = state.entry.attributes.interaction.find(i => i.role === 'EVOLUTION'), span = item.max - item.min;
  const integerSteps = Number.isInteger(item.step) && span / item.step <= 200;
  const duration = integerSteps ? Math.min(8000, Math.max(3000, span / item.step * 120)) : 7000;
  let value = state.params[item.param] + span * (now - state.last) / duration;
  state.last = now;
  if (value > item.max) value = item.min;
  state.params[item.param] = integerSteps ? Math.round(value * 1000) / 1000 : value;
  const shown = {...state.params}; if (integerSteps) shown[item.param] = Math.floor(state.params[item.param]);
  const keep = state.params; state.params = shown; update(); state.params = keep;
  requestAnimationFrame(tick);
}
$('#play').addEventListener('click', () => {
  if (reducedMotion) { $('#play-hint').textContent = '系統設定為減少動態效果：請用滑桿手動演化。'; return; }
  setPlaying(!state.playing);
});
$('#reset').addEventListener('click', () => select(state.entry.id));

// ── boot ────────────────────────────────────────────────────────────────────
renderList();
select(decodeURIComponent(location.hash.slice(1)) || GEF_ENTRIES[0].id, {updateHash: false});
addEventListener('hashchange', () => { const id = decodeURIComponent(location.hash.slice(1)); if (id && id !== state.entry.id) select(id, {updateHash: false}); });
new ResizeObserver(() => draw()).observe(canvas);

loadCorpusBundle({dir: '../../data/canonical-formulas'}).then(result => {
  state.corpus = result;
  $('#corpus-status').textContent = result.status === CORPUS_STATUS.CORPUS_LOADED
    ? `${result.status} · ${result.records.length} 筆 · ${result.generated_at ?? ''}`
    : `${result.status}${result.detail ? ' · ' + result.detail : ''}`;
  renderCorpusCard();
});
