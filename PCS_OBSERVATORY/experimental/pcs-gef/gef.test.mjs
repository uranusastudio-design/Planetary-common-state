import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {
  GEF_ATTRIBUTES, GEF_ENTRIES, GEF_PRINCIPLES, EVOLUTION_AXES, CORPUS_RELATION,
  entryProblems, corpusLinkProblems, getEntry, getEngineExperiment,
} from './registry.mjs';
import {SCENES, runCheck, riemannSum01, geometricPartialSums, eulerPath, zetaPartialSums, interpolatedMatrix, singularTimes, waveField} from './scenes.mjs';
import {runExperiment} from '../pcs-4d-layered-viewer/geometric-evolution/engine.mjs';
import {eligibilityOf, USE} from '../../pcs-formula-eligibility.js';

const corpusPath = fileURLToPath(new URL('../../data/canonical-formulas/formulas-0001.json', import.meta.url));
const corpusText = readFileSync(corpusPath, 'utf8');
const records = JSON.parse(corpusText).records;
const close = (a, b, tol, label) => assert.ok(Math.abs(a - b) <= tol, `${label}: ${a} vs ${b} (tol ${tol})`);

// ── registry structure ──────────────────────────────────────────────────────
test('the twelve GEF attributes are fixed and every entry carries all of them', () => {
  assert.deepEqual(GEF_ATTRIBUTES.map(a => a.en), ['Formula', 'Definition', 'Geometry', 'Evolution', 'Dimension', 'Domain', 'Boundary', 'Symmetry', 'Invariant', 'Limit', 'Interaction', 'Validation']);
  assert.ok(GEF_ENTRIES.length >= 8);
  assert.equal(new Set(GEF_ENTRIES.map(e => e.id)).size, GEF_ENTRIES.length, 'ids are unique');
  for (const entry of GEF_ENTRIES) assert.deepEqual(entryProblems(entry), [], entry.id);
});

test('evolution is not only time: the demo set exercises at least five kinds of evolution axis', () => {
  const used = new Set(GEF_ENTRIES.flatMap(e => e.evolutionAxes));
  for (const axis of ['TIME', 'PARAMETER', 'ITERATION', 'LIMIT', 'INTERPOLATION']) assert.ok(used.has(axis), axis);
  for (const axis of used) assert.ok(EVOLUTION_AXES[axis], axis);
  assert.equal(GEF_PRINCIPLES.evolutionIsNotNecessarilyPhysicalTime, true);
});

test('atlas references point at the 30-figure Geometric Evolution Atlas and stay inside their category', () => {
  for (const entry of GEF_ENTRIES) for (const ref of entry.atlas) {
    const m = /^0([1-6])-(\d{2})$/.exec(ref);
    assert.ok(m, `${entry.id}: ${ref}`);
    const category = Number(m[1]), figure = Number(m[2]);
    assert.ok(figure >= (category - 1) * 5 + 1 && figure <= category * 5, `${entry.id}: figure ${figure} is not in category 0${category}`);
  }
});

test('the registry is frozen and engine templates are handed out as copies', () => {
  const entry = getEntry('GEF-PDE-WAVE-1D');
  assert.ok(Object.isFrozen(entry) && Object.isFrozen(entry.attributes.interaction[0]));
  const copy = getEngineExperiment(entry.id);
  copy.parameters.c = '99';
  assert.equal(getEngineExperiment(entry.id).parameters.c, '1');
  assert.throws(() => getEntry('GEF-NOPE-NOPE'), RangeError);
});

// ── corpus integrity ────────────────────────────────────────────────────────
test('linked entries repeat the corpus expression verbatim and the corpus file is not touched', () => {
  const linked = GEF_ENTRIES.filter(e => e.corpus.relation !== CORPUS_RELATION.NOT_REGISTERED);
  assert.ok(linked.length >= 3);
  for (const entry of GEF_ENTRIES) assert.deepEqual(corpusLinkProblems(entry, records), [], entry.id);
  assert.equal(readFileSync(corpusPath, 'utf8'), corpusText);
});

test('corpus drift is detected rather than silently papered over', () => {
  const entry = getEntry('GEF-PDE-WAVE-1D');
  const drifted = records.map(r => r.id === 'CF-WAVE-1D' ? {...r, expression: 'u_tt = c^2 u_xx'} : r);
  assert.match(corpusLinkProblems(entry, drifted)[0], /drifted/);
  assert.match(corpusLinkProblems(entry, records.filter(r => r.id !== 'CF-WAVE-1D'))[0], /not found/);
});

test('entries outside the corpus are NEEDS_SOURCE, never given an invented source', () => {
  for (const entry of GEF_ENTRIES.filter(e => e.corpus.relation === CORPUS_RELATION.NOT_REGISTERED)) {
    assert.equal(entry.corpus.id, null);
    assert.equal(entry.corpus.sourceStatus, 'NEEDS_SOURCE');
    assert.equal(entry.sources, undefined, `${entry.id} must not carry its own source list`);
  }
});

test('GEF is an exploratory preview: it never claims a scientific figure', () => {
  assert.equal(GEF_PRINCIPLES.use, USE.EXPLORATORY_PREVIEW);
  assert.equal(GEF_PRINCIPLES.visualizationIsNotProof, true);
  for (const entry of GEF_ENTRIES.filter(e => e.corpus.id)) {
    const record = records.find(r => r.id === entry.corpus.id), e = eligibilityOf(record);
    assert.equal(e[USE.EXPLORATORY_PREVIEW].allowed, true, entry.id);
    // Whatever the corpus decides later, nothing in a GEF entry grants or records figure authority.
    assert.equal(JSON.stringify(entry).includes('SCIENTIFIC_FIGURE'), false, entry.id);
  }
});

test('extensions beyond corpus conditions are declared on the entry', () => {
  assert.ok(getEntry('GEF-AG-WEIERSTRASS').beyondCorpusConditions.some(s => s.includes('整數')));
  assert.ok(getEntry('GEF-NT-ZETA-DIRICHLET').beyondCorpusConditions.some(s => s.includes('Re(s) > 1')));
  const weier = SCENES.weierstrass({a: -1.5, b: 0.4}), zeta = SCENES.zeta({sigma: 0.5, tau: 14, N: 50});
  assert.equal(weier.status.code, 'BEYOND_CORPUS_CONDITIONS');
  assert.equal(zeta.status.code, 'OUTSIDE_SOURCE_DOMAIN');
  assert.equal(SCENES.weierstrass({a: -1, b: 0}).status.code, 'ELLIPTIC_CURVE');
});

// ── executable validation ───────────────────────────────────────────────────
test('every Validation item names a real check, and every check passes', () => {
  for (const entry of GEF_ENTRIES) {
    assert.ok(SCENES[entry.scene], `${entry.id}: scene ${entry.scene}`);
    for (const item of entry.attributes.validation) {
      assert.ok(item.check.startsWith(entry.scene + '/'), `${entry.id}: ${item.check} belongs to another scene`);
      const result = runCheck(item.check);
      assert.equal(result.pass, true, `${item.check}: ${result.detail}`);
    }
  }
  assert.equal(runCheck('quadratic/nope').pass, false);
});

test('every scene renders at the default, minimum and maximum of each control', () => {
  for (const entry of GEF_ENTRIES) {
    const defaults = Object.fromEntries(entry.attributes.interaction.map(i => [i.param, i.default]));
    const variants = [defaults];
    for (const item of entry.attributes.interaction) {
      if (item.type === 'choice') for (const [value] of item.options) variants.push({...defaults, [item.param]: value});
      else variants.push({...defaults, [item.param]: item.min}, {...defaults, [item.param]: item.max});
    }
    for (const params of variants) {
      const scene = SCENES[entry.scene](params);
      for (const key of ['xmin', 'xmax', 'ymin', 'ymax']) assert.ok(Number.isFinite(scene.view[key]), `${entry.id} ${JSON.stringify(params)}: view.${key}`);
      assert.ok(scene.view.xmax > scene.view.xmin && scene.view.ymax > scene.view.ymin);
      assert.ok(scene.shapes.length > 0 && scene.readouts.length > 0 && scene.status?.code);
    }
  }
});

test('boundary events are reported where the mathematics changes type', () => {
  assert.equal(SCENES.quadratic({a: 0, p: 1}).status.code, 'DEGENERATE');
  assert.equal(SCENES.weierstrass({a: -3, b: 2}).status.code, 'SINGULAR_BOUNDARY');
  assert.equal(SCENES.weierstrass({a: 0, b: 0}).status.code, 'SINGULAR_BOUNDARY');
  assert.equal(SCENES.geometricSeries({r: -1, N: 9}).status.code, 'BOUNDED_NOT_CONVERGENT');
  assert.equal(SCENES.geometricSeries({r: 1, N: 9}).status.code, 'DIVERGES_LINEAR');
  assert.equal(SCENES.derivative({x0: 0.37, k: 40}).status.code, 'ROUNDOFF_DOMINATES');
  const m = {a11: 0.5, a12: 1.5, a21: 1.2, a22: 0.4}, [t0] = singularTimes(m);
  assert.equal(SCENES.determinant({t: t0, ...m}).status.code, 'SINGULAR');
  assert.equal(SCENES.determinant({t: t0 - 0.01, ...m}).status.code, 'ORIENTATION_PRESERVED');
  assert.equal(SCENES.determinant({t: t0 + 0.01, ...m}).status.code, 'ORIENTATION_REVERSED');
});

// ── cross-check against the 5D engine (Decimal, 50 digits) ───────────────────
const run = (id, patch = p => p) => {
  const result = runExperiment(patch(getEngineExperiment(id)));
  assert.equal(result.status, 'COMPLETE', `${id}: ${JSON.stringify(result.diagnostics.issues)}`);
  assert.equal(result.dataMode, 'PURE_MATHEMATICS');
  return result;
};
const object = (frame, id) => frame.objects.find(o => o.id === id);

test('every engine template runs to COMPLETE in the existing 5D engine', () => {
  for (const entry of GEF_ENTRIES.filter(e => e.engine)) run(entry.id);
  assert.equal(GEF_ENTRIES.filter(e => !e.engine).every(e => e.engineNote.length > 20), true, 'missing templates explain why');
});

test('engine vs page: Riemann sums, geometric series, Euler path', () => {
  const riemann = object(run('GEF-CALC-RIEMANN-INTEGRAL').frames[0], 'right-riemann-sums');
  riemann.vertices.forEach(([n, y]) => close(Number(y), riemannSum01(Number(n), 'right'), 1e-13, `R_${n}`));

  for (const r of ['0.5', '-0.8']) {
    const sums = object(run('GEF-SERIES-GEOMETRIC', e => ({...e, parameters: {r}})).frames[0], 'partial-sums').recurrence.terms;
    const page = geometricPartialSums(Number(r), sums.length - 1);
    sums.forEach((s, k) => close(Number(s), page[k], 1e-12, `r=${r} S_${k}`));
  }

  const euler = object(run('GEF-COMPLEX-EULER').frames[0], 'euler-path').vertices, page = eulerPath(Math.PI, 16);
  euler.forEach(([x, y], k) => { close(Number(x), page[k][0], 1e-12, `Re z_${k}`); close(Number(y), page[k][1], 1e-12, `Im z_${k}`); });
});

test('engine vs page: determinant area, zeta partial sums, derivative, circle, wave', () => {
  const det = run('GEF-LINALG-DETERMINANT'), last = object(det.frames.at(-1), 'unit-square');
  const M = interpolatedMatrix(1, {a11: 0.5, a12: 1.5, a21: 1.2, a22: 0.4});
  const area = Math.abs(last.vertices.reduce((s, [x, y], i, arr) => s + Number(x) * Number(arr[(i + 1) % 4][1]) - Number(arr[(i + 1) % 4][0]) * Number(y), 0)) / 2;
  close(area, Math.abs(M[0][0] * M[1][1] - M[0][1] * M[1][0]), 1e-12, 'area at t = 1');

  const zeta = run('GEF-NT-ZETA-DIRICHLET', e => ({...e, parameters: {sigma: '1.5', tau: '14.134725'}})).frames[0];
  const re = object(zeta, 'zeta-real').recurrence.terms, im = object(zeta, 'zeta-imag').recurrence.terms, page = zetaPartialSums(1.5, 14.134725, re.length);
  re.forEach((value, i) => { close(Number(value), page[i + 1][0], 1e-12, `Re S_${i + 1}`); close(Number(im[i]), page[i + 1][1], 1e-12, `Im S_${i + 1}`); });

  const secant = object(run('GEF-CALC-DERIVATIVE').frames.at(-1), 'secant').vertices[1];
  close(Number(secant[0]), 0.5 + 2 ** -12, 1e-15, 'Q.x at k = 12');

  for (const frame of run('GEF-TRIG-UNIT-CIRCLE').frames) { const [x, y] = object(frame, 'circle-point').vertices[0].map(Number); close(x * x + y * y, 1, 1e-15, `t=${frame.t}`); }

  const waveRun = run('GEF-PDE-WAVE-1D'), u = waveField('standing', {c: 1, k: 2});
  for (const frame of [waveRun.frames[7], waveRun.frames[23]]) for (const [x, y] of object(frame, 'string').vertices.filter((_, i) => i % 8 === 0)) close(Number(y), u(Number(x), Number(frame.t)), 1e-12, `u(${x}, ${frame.t})`);
});

// ── 5D laboratory menu (copy of the engine templates inside the isolated viewer) ─
test('the 5D laboratory copy of the templates matches the registry byte for byte', async () => {
  const {LIBRARY_PATH, renderLibrary} = await import('./build-5d-library.mjs');
  assert.equal(readFileSync(LIBRARY_PATH, 'utf8'), renderLibrary(), 'stale copy: run node PCS_OBSERVATORY/experimental/pcs-gef/build-5d-library.mjs');
  const lib = await import('../pcs-4d-layered-viewer/geometric-evolution/pcs-gef-experiments.mjs');
  assert.deepEqual(lib.PCS_GEF_EXPERIMENTS.map(item => item.id), GEF_ENTRIES.filter(e => e.engine).map(e => e.id));
  for (const item of lib.PCS_GEF_EXPERIMENTS) assert.deepEqual(lib.getPcsGefExperiment(item.id), getEngineExperiment(item.id), item.id);
  assert.equal(lib.PCS_GEF_USE, 'EXPLORATORY_PREVIEW');
});

test('the 5D menu hands out copies, refuses unknown ids and never shadows a built-in experiment', async () => {
  const lib = await import('../pcs-4d-layered-viewer/geometric-evolution/pcs-gef-experiments.mjs');
  const {EXPERIMENTS} = await import('../pcs-4d-layered-viewer/geometric-evolution/experiments.mjs');
  const copy = lib.getPcsGefExperiment('GEF-NT-ZETA-DIRICHLET');
  copy.parameters.sigma = '0.5';
  assert.equal(lib.getPcsGefExperiment('GEF-NT-ZETA-DIRICHLET').parameters.sigma, '2');
  assert.throws(() => lib.getPcsGefExperiment('GEF-AG-WEIERSTRASS'), RangeError, 'no template, no menu item');
  assert.equal(lib.isPcsGefExperiment('circle-ellipse'), false);
  const builtIn = new Set(EXPERIMENTS.map(e => e.id));
  assert.equal(lib.PCS_GEF_EXPERIMENTS.some(item => builtIn.has(item.id)), false);
  assert.equal([...builtIn].some(id => id.startsWith('GEF-')), false);
});

test('the laboratory menu and the deep link are wired to the copy', () => {
  const lab = readFileSync(fileURLToPath(new URL('../pcs-4d-layered-viewer/geometric-evolution/lab.mjs', import.meta.url)), 'utf8');
  assert.match(lab, /from '\.\/pcs-gef-experiments\.mjs'/);
  assert.match(lab, /<optgroup label="PCS-GEF · 公式幾何演化 · EXPLORATORY_PREVIEW" data-ge-gef-group>/);
  assert.match(lab, /isPcsGefExperiment\(id\)\?getPcsGefExperiment\(id\):getExperiment\(id\)/);
  const modes = readFileSync(fileURLToPath(new URL('../pcs-4d-layered-viewer/geometric-evolution/mode-switch.mjs', import.meta.url)), 'utf8');
  assert.match(modes, /laboratories\.mathematics\.selectExperiment\(id\)/);
  const demo = readFileSync(fileURLToPath(new URL('./demo.mjs', import.meta.url)), 'utf8');
  assert.match(demo, /\.\.\/pcs-4d-layered-viewer\/\?mode=5d&domain=mathematics&experiment=/);
});

test('the viewer links back to this page: a masthead entry and a per-formula link', () => {
  const viewer = readFileSync(fileURLToPath(new URL('../pcs-4d-layered-viewer/index.html', import.meta.url)), 'utf8');
  const entry = viewer.match(/<header class="masthead">.*(<a class="gef-link" href="\.\.\/pcs-gef\/"[^>]*>.*?<\/a>).*<\/header>/)?.[1] ?? '';
  // Named by this page's own headline, in both languages.
  const page = readFileSync(fileURLToPath(new URL('./index.html', import.meta.url)), 'utf8');
  assert.match(page, /<h1>看見公式在做什麼。<\/h1>/);
  assert.match(entry, /<span>看見公式在做什麼<\/span>/);
  assert.match(entry, /<span>See what formulas do ↗<\/span>/);
  const lab = readFileSync(fileURLToPath(new URL('../pcs-4d-layered-viewer/geometric-evolution/lab.mjs', import.meta.url)), 'utf8');
  assert.match(lab, /new URL\('\.\.\/\.\.\/pcs-gef\/', import\.meta\.url\)/);
  // Hidden unless the menu shows a PCS-GEF template; then it carries that entry's id, which this page resolves from the hash.
  assert.match(lab, /<a class="ge-gef-link" data-ge-gef-link href="\$\{escape\(GEF_PAGE\)\}" hidden>/);
  assert.match(lab, /link\.hidden=!known;link\.href=GEF_PAGE\+\(known\?'#'\+encodeURIComponent\(id\):''\)/);
  const demo = readFileSync(fileURLToPath(new URL('./demo.mjs', import.meta.url)), 'utf8');
  assert.match(demo, /select\(decodeURIComponent\(location\.hash\.slice\(1\)\)/);
});
