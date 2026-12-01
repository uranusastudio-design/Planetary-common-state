import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPERIMENTS, getExperiment, EXPERIMENT_LIBRARY_VERSION} from './experiments.mjs';
import {createContext} from './expression.mjs';
import {buildGeometry} from './geometry.mjs';

const context = createContext({precision:50});
const close = (actual, expected, tolerance = '1e-40') => assert.ok(new context.D(actual).minus(expected).abs().lte(tolerance), `${actual} differs from ${expected}`);
const evaluateObject = (id, t, index = 0, parameters = {}) => {
  const model = getExperiment(id);
  return buildGeometry(model.objects[index], context, {...model.parameters, ...parameters, t});
};

test('ten independently identified editable constructions declare pure mathematics', () => {
  assert.equal(EXPERIMENTS.length, 10);
  assert.equal(new Set(EXPERIMENTS.map(item => item.id)).size, 10);
  for (const entry of EXPERIMENTS) {
    assert.ok(entry.name.en && entry.name.zh && entry.description.en && entry.description.zh);
    const model = getExperiment(entry.id);
    assert.equal(model.mode, 'PURE_MATHEMATICS');
    assert.equal(model.libraryVersion, EXPERIMENT_LIBRARY_VERSION);
    assert.equal(model.analysis.mode, 'FINITE_DOMAIN');
    assert.ok(model.limitations.some(note => note.includes('not proof')));
    assert.ok(model.objects.length > 0);
    assert.equal(new Set(model.objects.map(object => object.id)).size, model.objects.length);
    assert.ok(model.objects.every(object => object.unit === 'u' && object.layer));
  }
});

test('editable copies cannot mutate other experiments or the frozen library', () => {
  const before = JSON.stringify(EXPERIMENTS);
  const first = getExperiment('circle-ellipse');
  const second = getExperiment('circle-ellipse');
  first.parameters.a = '1e100';
  first.objects[0].coordinates[0] = 't';
  first.time.end = '1e100';
  first.objects[0].layer.color = '#000000';
  assert.equal(second.parameters.a, '2');
  assert.equal(second.time.end, '2');
  assert.equal(JSON.stringify(EXPERIMENTS), before);
  assert.throws(() => getExperiment('not-an-experiment'), RangeError);
});

test('time span is independent of sample count, and signed domains are explicit', () => {
  const helix = getExperiment('helix');
  assert.equal(helix.time.start, '-2');
  const originalCount = helix.time.samples;
  helix.time.start = '-1e100';
  helix.time.end = '1e100';
  assert.equal(helix.time.samples, originalCount);
  assert.equal(helix.precision, 50);
});

test('sequence definition preserves its initial conditions and model-space embedding', () => {
  const model = getExperiment('discrete-sequence');
  const sequence = model.objects[0];
  assert.equal(sequence.type, 'sequence');
  assert.deepEqual(sequence.recurrence.initial, ['0','1']);
  assert.equal(sequence.recurrence.expression, 'prev+prev2');
  assert.equal(sequence.recurrence.count, 32);
  assert.deepEqual(sequence.recurrence.coordinates.slice(0,2), ['n','ln(1+a)']);
});

test('editable circle/ellipse and signed helix match analytic positions', () => {
  assert.deepEqual(evaluateObject('circle-ellipse','0').vertices[0], ['2','0','0']);
  const quarter = evaluateObject('circle-ellipse','0.25').vertices[0];
  close(quarter[0], '0');close(quarter[1], '1');
  const circle = evaluateObject('circle-ellipse','0.125',0,{a:'3',b:'3'}).vertices[0];
  close(new context.D(circle[0]).pow(2).plus(new context.D(circle[1]).pow(2)), '9');
  const helix = evaluateObject('helix','-1').vertices[0];
  close(helix[0], '1');close(helix[1], '0');close(helix[2], '-0.4');
});

test('rigid triangle preserves area and zero-amplitude tetrahedron restores its initial vertices', () => {
  const triangle = evaluateObject('rotating-triangle','0.37').vertices.map(p => p.map(x=>new context.D(x)));
  const [a,b,c] = triangle;
  const signedDoubleArea = b[0].minus(a[0]).times(c[1].minus(a[1])).minus(b[1].minus(a[1]).times(c[0].minus(a[0])));
  close(signedDoubleArea.abs().div(2), '2');
  const tetra = evaluateObject('tetrahedron-deformation','0.37',0,{a:'0'});
  assert.deepEqual(tetra.vertices, [['0','0','0'],['1','0','0'],['0','1','0'],['0','0','1']]);
});

test('geometric growth and golden-ratio construction preserve their mathematical definitions', () => {
  const shrinking = evaluateObject('geometric-growth','5').vertices[0][0];
  const growing = evaluateObject('geometric-growth','5',1).vertices[0][1];
  close(new context.D(shrinking).times(growing), '1');
  assert.ok(new context.D(shrinking).lt(1));assert.ok(new context.D(growing).gt(1));
  const rectangle = evaluateObject('golden-ratio','0',1).vertices;
  const phi = new context.D(rectangle[1][0]).div(rectangle[2][1]);
  close(phi.pow(2).minus(phi), '1');
});

test('every non-sequence template evaluates finite 3D geometry across its initial interval', () => {
  for (const entry of EXPERIMENTS) {
    const model = entry.experiment;
    for (const t of [model.time.start, '0.25', model.time.end]) {
      for (const object of model.objects.filter(item => item.type !== 'sequence')) {
        const result = buildGeometry(object, context, {...model.parameters,t});
        assert.equal(result.status, 'VALID', `${entry.id}/${object.id}/${t}`);
        assert.ok(result.vertices.length > 0);
        for (const vertex of result.vertices) assert.ok(vertex.length === 3 && vertex.every(value => new context.D(value).isFinite()));
      }
    }
  }
});

test('the editable recurrence produces Fibonacci values without JavaScript execution', () => {
  const model = getExperiment('discrete-sequence'), {recurrence} = model.objects[0];
  const values = recurrence.initial.map(value => new context.D(value));
  for(let n=values.length;n<8;n++)values.push(context.evaluate(recurrence.expression,{n:String(n),prev:values[n-1],prev2:values[n-2]}));
  assert.deepEqual(values.map(value=>value.toString()), ['0','1','1','2','3','5','8','13']);
  const position = recurrence.coordinates.map(expression => context.evaluate(expression,{...model.parameters,n:'7',a:values[7],t:'0'}).toString());
  assert.equal(position[0],'7');close(position[1],new context.D(14).ln());
});
