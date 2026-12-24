/* The research axis page. Everything runs in the visitor's browser: no request
 * is made after the modules load, and no text is ever inserted as HTML. */
import { AXES, LEVEL, SOURCES, PROBLEMS, CLAY_STATUS, VERDICT, CHECK_TEXT, judge } from './axis.mjs';
import { CHECKS, runCheck, heatTrace, readShapeFromHeat, EARTH_DATA } from './checks.mjs';
import { CENSUS } from './official-text-census.mjs';

const $ = (id) => document.getElementById(id);
function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, String(v));
  node.append(...children.filter((c) => c !== null));
  return node;
}
/** Both languages go into the page; the style sheet shows one. */
const both = (pair) => {
  const part = document.createDocumentFragment();
  part.append(el('span', { lang: 'zh-Hant' }, String(pair.zh)), el('span', { lang: 'en' }, String(pair.en)));
  return part;
};
const say = (zh, en) => both({ zh, en });

const TITLE = { zh: '千禧年七題 × 幾何、時間、溫度 — PCS', en: 'The seven Millennium problems × geometry, time, temperature — PCS' };
function setLanguage(lang) {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
  document.documentElement.dataset.lang = lang;
  document.title = TITLE[lang];
  for (const button of document.querySelectorAll('[data-set-lang]')) {
    button.classList.toggle('is-active', button.dataset.setLang === lang);
    button.setAttribute('aria-pressed', String(button.dataset.setLang === lang));
  }
}

/* ---------- the table and its explanations ---------- */

const numbered = Object.keys(SOURCES);
const cite = (keys) => el('p', { class: 'cite' }, say('出處：', 'Source: '), ...keys.flatMap((key, i) => [
  ...(i ? [' · '] : []), el('a', { href: SOURCES[key].url, rel: 'noopener', title: SOURCES[key].text }, SOURCES[key].short)]));
const level = (key) => el('span', { class: 'level', 'data-k': key }, both(LEVEL[key]));
const COLUMNS = [['heat', { zh: '同一類機制：熱流', en: 'One kind of mechanism: heat flow' }],
  ...Object.entries(AXES).map(([key, axis]) => [key, { zh: axis.zh + (axis.symbol ? ` ${axis.symbol}` : ''), en: axis.en + (axis.symbol ? ` ${axis.symbol}` : '') }])];
const status = (p) => ({ zh: `克雷：${CLAY_STATUS[p.clay].zh}`, en: `Clay: ${CLAY_STATUS[p.clay].en}` });

function drawTable() {
  const head = el('tr', {}, el('th', { scope: 'col' }, say('題目', 'Problem')), ...COLUMNS.map(([, name]) => el('th', { scope: 'col' }, both(name))));
  $('matrix').append(el('thead', {}, head), el('tbody', {}, ...PROBLEMS.map((p) => {
    const link = el('a', { href: `#${p.id}` }, both(p));
    return el('tr', {}, el('th', { scope: 'row' }, link, el('small', {}, both(status(p)))), ...COLUMNS.map(([key]) => el('td', {}, level(p[key].level))));
  })));
  $('levels').append(...Object.keys(LEVEL).map((key) => el('li', {}, level(key))));
  $('problems').append(...PROBLEMS.map((p) => el('details', { id: p.id },
    el('summary', {}, both(p), el('small', {}, both(status(p)))),
    el('dl', {}, ...COLUMNS.flatMap(([key, name]) => [
      el('dt', {}, both(name), level(p[key].level)), el('dd', {}, both(p[key]), cite(p[key].sources))]),
    el('dt', {}, say('什麼情況算被推翻', 'What would refute it')), el('dd', {}, both(p.refute)),
    el('dt', {}, say('可以重跑的檢查', 'A check you can rerun')), el('dd', {}, el('a', { href: `#check-${p.check.replace('/', '-')}` }, both(CHECK_TEXT[p.check].name)))))));
  $('levels').after(el('p', { class: 'cite' }, say(`克雷的分類讀於 ${CLAY_STATUS.readOn}。`, `Clay’s groups as read on ${CLAY_STATUS.readOn}.`), ' ', el('a', { href: SOURCES[CLAY_STATUS.source].url, rel: 'noopener' }, SOURCES[CLAY_STATUS.source].text)));
  $('sources').append(...numbered.map((key) => el('li', {}, el('a', { href: SOURCES[key].url, rel: 'noopener' }, SOURCES[key].text))));
}

/* ---------- the plate ---------- */

const RAMP = [[13, 17, 24], [72, 32, 18], [150, 60, 28], [217, 89, 38], [246, 160, 110], [255, 231, 214]];
const colour = (x) => {
  const at = Math.min(0.9999, Math.max(0, x)) * (RAMP.length - 1), i = Math.floor(at);
  return RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * (at - i)));
};
/** Heat from the middle of a rod with ends held at 0, sampled at n points. */
const profile = (length, t, n) => Array.from({ length: n }, (_, i) => {
  const x = length * (i + 0.5) / n; let sum = 0;
  for (let m = 1; m < 400; m += 2) {
    const fade = Math.exp(-((Math.PI * m / length) ** 2) * t);
    if (fade < 1e-9) break;
    sum += fade * Math.sin(Math.PI * m / 2) * Math.sin(Math.PI * m * x / length);
  }
  return Math.max(0, sum);
});

function drawHeat(a, b, t) {
  // Every pixel is written here, none by the graphics card, so ask for a canvas in plain memory.
  const canvas = $('heat'), pen = canvas.getContext('2d', { willReadFrequently: true }), scale = 180;
  const w = Math.round(a * scale), h = Math.round(b * scale);
  const across = profile(a, t, w), down = profile(b, t, h), peak = Math.max(...across) * Math.max(...down);
  const image = pen.createImageData(w, h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const at = (y * w + x) * 4, [r, g, bl] = colour(Math.sqrt(across[x] * down[y] / peak));
    image.data.set([r, g, bl, 255], at);
  }
  pen.clearRect(0, 0, canvas.width, canvas.height);
  const left = Math.round((canvas.width - w) / 2), top = Math.round((canvas.height - h) / 2);
  pen.putImageData(image, left, top);
  pen.strokeStyle = '#8794a5'; pen.lineWidth = 1; pen.strokeRect(left - 0.5, top - 0.5, w + 1, h + 1);
}

const TIMES = [0.005, 0.01, 0.02], END = 0.1, START = 0.002;
const svg = (tag, attributes = {}, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  return node;
};
function drawCurve(a, b, now) {
  const W = 400, HEIGHT = 280, left = 44, right = 12, top = 12, bottom = 34;
  const x = (t) => left + (W - left - right) * (t - 0) / END;
  const y = (z) => top + (HEIGHT - top - bottom) * (2.5 - Math.log10(z)) / 4.5;
  const picture = svg('svg', { viewBox: `0 0 ${W} ${HEIGHT}`, role: 'img', 'aria-label': 'Heat still in place against time' });
  for (const power of [-2, -1, 0, 1, 2]) {
    const value = 10 ** power;
    picture.append(svg('line', { x1: left, x2: W - right, y1: y(value), y2: y(value), stroke: '#1e2633', 'stroke-width': 1 }),
      svg('text', { x: left - 8, y: y(value) + 4, 'text-anchor': 'end' }, String(value)));
  }
  for (const t of [0, 0.05, 0.1]) picture.append(svg('text', { x: x(t), y: HEIGHT - 12, 'text-anchor': t === 0.1 ? 'end' : 'middle' }, t === 0.1 ? 't = 0.1' : String(t)));
  const points = Array.from({ length: 99 }, (_, i) => START + (END - START) * i / 98).map((t) => [t, heatTrace(a, b, t)]);
  picture.append(svg('path', { d: points.map(([t, z], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(z).toFixed(1)}`).join(''), fill: 'none', stroke: '#d95926', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  for (const t of TIMES) picture.append(svg('circle', { cx: x(t), cy: y(heatTrace(a, b, t)), r: 5, fill: '#d95926', stroke: '#0d1118', 'stroke-width': 2 }));
  const cross = svg('line', { y1: top, y2: HEIGHT - bottom, stroke: '#8794a5', 'stroke-width': 1 });
  const tip = el('div', { class: 'tip' });
  const point = (t) => {
    const z = heatTrace(a, b, t);
    cross.setAttribute('x1', x(t)); cross.setAttribute('x2', x(t));
    tip.textContent = `t = ${t.toFixed(3)}  ·  ${z < 1 ? z.toFixed(3) : z.toFixed(1)}`;
    tip.style.left = t > END / 2 ? '' : `${(x(t) + 8) / W * 100}%`;
    tip.style.right = t > END / 2 ? `${(W - x(t) + 8) / W * 100}%` : '';
  };
  picture.append(cross); point(now);
  const box = $('curve');
  picture.addEventListener('pointermove', (event) => {
    const r = picture.getBoundingClientRect(), t = ((event.clientX - r.left) / r.width * W - left) / (W - left - right) * END;
    point(Math.min(END, Math.max(START, t)));
  });
  picture.addEventListener('pointerleave', () => point(now));
  box.replaceChildren(picture, tip);
}

function drawPlate() {
  const a = Number($('wide').value), b = Number($('high').value), t = Number($('when').value);
  $('wide-out').textContent = a.toFixed(1); $('high-out').textContent = b.toFixed(1); $('when-out').textContent = t.toFixed(3);
  drawHeat(a, b, t); drawCurve(a, b, t);
  const read = readShapeFromHeat((s) => heatTrace(a, b, s), TIMES);
  const rows = [[{ zh: '面積', en: 'Area' }, a * b, read.area], [{ zh: '周長', en: 'Perimeter' }, 2 * (a + b), read.perimeter], [{ zh: '直角的數量', en: 'Right angles' }, 4, read.corners * 16]];
  $('reading').replaceChildren(
    el('thead', {}, el('tr', {}, ...[['', ''], ['從散熱讀回', 'Read from the heat'], ['板子實際上', 'The plate itself']].map(([zh, en]) => el('th', { scope: 'col' }, say(zh, en))))),
    el('tbody', {}, ...rows.map(([name, real, got]) => el('tr', {}, el('th', { scope: 'row' }, both(name)), el('td', { class: 'v' }, got.toFixed(3)), el('td', { class: 'v' }, real.toFixed(3))))));
}

/* ---------- the checks ---------- */

const round = (x, n) => Number(x).toFixed(n);
const RESULT = {
  'core/rod-cools-by-its-length': (v) => ({ zh: `速度的比是 ${round(v.ratio, 6)}。`, en: `The ratio of speeds is ${round(v.ratio, 6)}.` }),
  'core/shape-is-heard-in-the-heat': (v) => ({ zh: `讀回面積 ${round(v.area, 6)}、周長 ${round(v.perimeter, 6)}，跟板子一樣。`, en: `Read back area ${round(v.area, 6)} and perimeter ${round(v.perimeter, 6)}, the same as the plate.` }),
  'poincare/curvature-flows-like-heat': (v) => ({ zh: `環面曲率的高低差從 ${round(v.curvatureSpreadBefore, 2)} 降到 ${round(v.curvatureSpreadAfter, 2)}，面積不變。`, en: `The spread of the torus’s curvature fell from ${round(v.curvatureSpreadBefore, 2)} to ${round(v.curvatureSpreadAfter, 2)}, with the area unchanged.` }),
  'riemann/zeta-comes-from-heat': (v) => ({ zh: `算出 ${round(v.firstZeroFromHeat, 9)}，已知 ${round(v.firstZeroReference, 9)}。`, en: `Computed ${round(v.firstZeroFromHeat, 9)}; known ${round(v.firstZeroReference, 9)}.` }),
  'navier-stokes/vortex-cools-like-heat': (v) => ({ zh: `黏滯係數 ${v.viscosity}，時間 10 之後剩下 ${round(v.speedLeftAfterTime10 * 100, 1)}% 的速度。`, en: `With viscosity ${v.viscosity}, ${round(v.speedLeftAfterTime10 * 100, 1)}% of the speed is left at time 10.` }),
  'yang-mills/gauge-group-has-a-gap': (v) => ({ zh: `間隙是 ${round(v.gap, 6)}，理論值是 3/4。`, en: `The gap is ${round(v.gap, 6)}; theory says 3/4.` }),
  'hodge/heat-counts-holes': (v) => ({ zh: `（塊、環、空腔）球面 ${v.sphereHoles.join('、')}；甜甜圈 ${v.torusHoles.join('、')}。`, en: `(Pieces, loops, cavities) sphere ${v.sphereHoles.join(', ')}; doughnut ${v.torusHoles.join(', ')}.` }),
  'bsd/curve-has-the-same-mirror': (v) => ({ zh: `第一條曲線數出 ${v.a37.slice(0, 7).join('、')}…，鏡子兩邊相等。`, en: `The first curve counts ${v.a37.slice(0, 7).join(', ')}…, and both sides of the mirror agree.` }),
  'p-vs-np/cooling-finds-the-least-broken': (v) => ({ zh: `冷到底：有解的剩 ${round(v.satisfiableCold, 0)} 個錯，無解的剩 ${round(v.impossibleCold, 0)} 個錯。`, en: `Fully cooled: ${round(v.satisfiableCold, 0)} mistakes left where a solution exists, ${round(v.impossibleCold, 0)} where none does.` }),
  'earth/ball-sets-the-temperature': (v) => ({ zh: `兩個起點都停在 ${round(v.computed, 1)} K。`, en: `Both starts end at ${round(v.computed, 1)} K.` }),
};

function showCheck(id, outcome) {
  const text = CHECK_TEXT[id], ok = outcome.passed;
  return el('article', { class: 'check', id: `check-${id.replace('/', '-')}`, 'data-passed': ok },
    el('h3', {}, el('span', { class: 'mark', 'aria-hidden': 'true' }, ok ? '✓' : '✕'), both(text.name)),
    el('p', {}, both(text.does), ' ', ok ? el('strong', {}, both(RESULT[id](outcome.values))) : say('這一項沒有過。', 'This check did not pass.')),
    el('p', { class: 'cite' }, say('故意做錯：', 'Made wrong on purpose: '), both(text.wrong), ' ', outcome.controlRefused ? say('抓到了。', 'Caught.') : say('沒有抓到。', 'Not caught.'), ' ', say('範圍：', 'Scope: '), both(text.limit)),
    el('code', {}, outcome.error ?? `${id} · ${outcome.record.verification} · ${outcome.record.evidence.join(' · ')}`));
}

function showEarth({ values: v }) {
  // The observation is printed as 288 K, so nothing here is shown finer than a degree.
  const tile = (zh, en, kelvin, noteZh, noteEn, zero = 273.15) => { const c = Math.round(kelvin - zero); return el('div', {}, el('span', {}, say(zh, en)), el('strong', {}, `${c < 0 ? '−' : ''}${Math.abs(c)} °C`), el('small', {}, `${Math.round(kelvin)} K · `, say(noteZh, noteEn))); };
  $('earth').replaceChildren(
    el('div', { class: 'numbers' },
      tile('數值（算出來的）', 'Value (computed)', v.computed, '球面、陽光、反射', 'ball, sunlight, reflection'),
      tile('數據（觀察來的）', 'Data (observed)', v.observed, 'NASA 平均溫度', 'NASA average temperature'),
      tile('兩者相差', 'Difference', v.leftOver, '保留，不抹掉', 'kept, not smoothed away', 0)),
    el('p', {}, say(
      '幾何給出四分之一：球面平均只分到陽光的 1/4。時間給出過程：不管從多冷或多熱開始，最後都走到同一個溫度。溫度給出檢驗：算出來的比觀察到的冷很多，因為這個算式裡沒有大氣。差距告訴我們少了什麼。',
      'Geometry gives the quarter: a ball receives a quarter of the sunlight on average. Time gives the path: from colder or hotter, it ends at the same temperature. Temperature gives the test: the value is far colder than the data, because this formula has no atmosphere. The difference shows what is missing.')),
    el('p', { class: 'cite' }, say(
      `輸入：陽光 ${EARTH_DATA.irradiance} W/m²、反射率 ${EARTH_DATA.albedo}。NASA 同一頁印的黑體溫度是 ${EARTH_DATA.blackBody} K，跟我們用它自己的輸入算出來的差 ${(v.computed - EARTH_DATA.blackBody).toFixed(1)} K；反射率用 0.306 才會得到那個數字。`,
      `Inputs: sunlight ${EARTH_DATA.irradiance} W/m², reflection ${EARTH_DATA.albedo}. The same NASA page prints a black-body temperature of ${EARTH_DATA.blackBody} K, ${(v.computed - EARTH_DATA.blackBody).toFixed(1)} K below what its own inputs give here; a reflection of 0.306 would give that number.`)),
    cite(['NASA_EARTH']));
}

function showAnswers(outcomes) {
  const answers = judge({ census: CENSUS, passed: (id) => outcomes.get(id)?.passed });
  $('answers').replaceChildren(...answers.map((q) => el('li', { 'data-verdict': q.verdict }, el('h3', {}, both(q.ask)),
    el('span', { class: 'verdict', 'data-k': q.verdict }, both(VERDICT[q.verdict])), el('p', {}, both(q.because)), q.sources.length ? cite(q.sources) : null)));
}

const pause = () => new Promise((resolve) => { setTimeout(resolve, 0); });
async function computeAll() {
  const ids = Object.keys(CHECKS), outcomes = new Map(), list = $('checks');
  $('again').disabled = true; list.replaceChildren();
  for (const [i, id] of ids.entries()) {
    for (const where of ['checks-state', 'answers-state']) $(where).replaceChildren(say(`計算中 ${i + 1} / ${ids.length}`, `Computing ${i + 1} of ${ids.length}`));
    await pause();
    let outcome;
    try { outcome = runCheck(id); } catch (error) { outcome = { passed: false, controlRefused: false, error: `${id} · ${error.message}` }; }
    outcomes.set(id, outcome); list.append(showCheck(id, outcome));
    if (id.startsWith('earth/') && outcome.passed) showEarth(outcome);
  }
  const passed = [...outcomes.values()].filter((o) => o.passed).length;
  showAnswers(outcomes);
  $('answers-state').replaceChildren(say('根據下面的對照表，和剛剛在你的瀏覽器裡算完的檢查。', 'Drawn from the table below and the checks your browser just computed.'));
  $('checks-state').replaceChildren(say(`${passed} / ${ids.length} 項吻合`, `${passed} of ${ids.length} agree`));
  $('checks-state').dataset.tone = passed === ids.length ? 'ok' : 'hold';
  $('again').disabled = false;
  document.documentElement.dataset.ready = String(passed);
}

for (const button of document.querySelectorAll('[data-set-lang]')) button.addEventListener('click', () => setLanguage(button.dataset.setLang));
setLanguage(/^zh/i.test(navigator.language) ? 'zh' : 'en');
drawTable(); drawPlate();
for (const id of ['wide', 'high', 'when']) $(id).addEventListener('input', drawPlate);
$('again').addEventListener('click', computeAll);
/** A link to a problem opens its explanation, from the table or from outside. */
function openWanted() {
  const wanted = $(location.hash.slice(1));
  if (wanted?.tagName === 'DETAILS') { wanted.open = true; wanted.scrollIntoView(); }
}
addEventListener('hashchange', openWanted); openWanted();
computeAll();
