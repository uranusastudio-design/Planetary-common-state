/* Reachability probe for the EMPTY_OBLIGATION_SET assertion.
 * Question: can any input, legal or illegal, make generateObligations
 * produce an empty set and reach the guard? */
const D='/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification/';
const { generateObligations, INFERENCE_RULE } = await import(D+'proof-step.mjs');

const rules = [
  ...Object.values(INFERENCE_RULE),
  undefined, null, '', ' ', 0, 1, NaN, false, true, [], {}, 'constructor', '__proto__',
  'toString', 'hasOwnProperty', 'ALGEBRAIC_REWRITE ', 'algebraic_rewrite',
  Symbol.iterator, () => {}, 'valueOf', 'prototype',
];
const shapes = [
  {}, { conclusion: null }, { conclusion: '' }, { conclusion: 'Eq(x,x)' },
  { branches: [] }, { branches: null }, { citedHypotheses: [] }, { citedHypotheses: null },
  { premises: [] }, { assertionScope: null }, { assertionScope: { kind: 'UNIVERSAL' } },
  { conclusion: 'Eq(x,x)', branches: [], citedHypotheses: [], premises: [], assertionScope: null },
];

let runs = 0, min = Infinity, empties = 0, guardHit = 0, errors = 0;
const minBy = {};
for (const rule of rules) {
  for (const shape of shapes) {
    runs += 1;
    try {
      const obligations = generateObligations({ inferenceRule: rule, ...shape });
      const n = obligations.length;
      if (n === 0) empties += 1;
      const key = typeof rule === 'symbol' ? 'Symbol()' : String(rule);
      minBy[key] = Math.min(minBy[key] ?? Infinity, n);
      min = Math.min(min, n);
    } catch (e) {
      errors += 1;
      if (e.code === 'EMPTY_OBLIGATION_SET') guardHit += 1;
    }
  }
}
console.log(`inputs tried            ${runs}`);
console.log(`empty sets produced     ${empties}`);
console.log(`EMPTY_OBLIGATION_SET    ${guardHit}  <- the guard`);
console.log(`other refusals          ${errors - guardHit}`);
console.log(`minimum obligations     ${min}`);
console.log('\nminimum per rule value:');
for (const [k, v] of Object.entries(minBy).sort((a,b)=>a[1]-b[1]).slice(0, 6)) console.log(`  ${String(k).slice(0,28).padEnd(30)} ${v}`);
