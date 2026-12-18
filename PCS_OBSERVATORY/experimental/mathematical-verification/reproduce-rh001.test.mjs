import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { agreeingDigits, DECLARED_Y_SCALE, loadMaterials, reproduce } from './reproduce-rh001.mjs';

const MATERIALS = '/private/tmp/claude-501/s/144978169953/scratchpad/rh001-materials';
const RECORD = new URL('./reproductions/PCS-RH-001.reproduction.json', import.meta.url);

/* The stored record is checked unconditionally. The live re-run is checked
 * only where the original materials are present, because they are not in the
 * repository: the record carries their hashes so the claim stays falsifiable
 * either way. */

test('the stored reproduction record says what it does and does not establish', () => {
  const record = JSON.parse(readFileSync(RECORD, 'utf8'));
  assert.equal(record.materialIntegrity.allHashesMatch, true);
  assert.equal(record.materialIntegrity.sourceHold, 'RELEASED');
  assert.equal(record.engine.secondEngineBuilt, false);
  assert.match(record.execution.executionStatusMeans, /says nothing about any mathematical claim/);
  assert.ok(record.whatThisDoesNotEstablish.some((x) => /Riemann Hypothesis|Generalized Riemann/.test(x)));
  assert.ok(record.whatThisDoesNotEstablish.some((x) => /reproducibility, not correctness/.test(x)));
  assert.match(record.negativeControl.isNotACounterexample, /refute nothing about RH or GRH/);
});

test('the stored record reproduces every original row exactly', () => {
  const record = JSON.parse(readFileSync(RECORD, 'utf8'));
  assert.equal(record.mainExperiment.rows.length, 4);
  for (const row of record.mainExperiment.rows) {
    assert.equal(row.deltaRAgreeingDigits, 'EXACT', `x=${row.x}`);
    assert.equal(row.twoRoutesIdentical, true, `x=${row.x}`);
    assert.equal(row.declaredYScale, '1000');
  }
  for (const row of record.negativeControl.rows) assert.equal(row.agreeingDigits, 'EXACT');
  assert.equal(record.execution.reproducedSamples, 99);
  assert.equal(record.execution.reproducedInvalidSamples, 0);
  assert.equal(record.execution.reproducedPrecisionDigits, 50);
});

test('the declared Y scale is cited, not quietly applied', () => {
  const record = JSON.parse(readFileSync(RECORD, 'utf8'));
  assert.match(record.mainExperiment.declaredYScaleSource, /Y=1000\*\(R\(x\)-R\(20000\)\)/);
  assert.match(record.mainExperiment.declaredYScaleNote, /not tuning a parameter/);
  assert.equal(DECLARED_Y_SCALE, '1000');
});

test('the precision cross-check is not claimed to be independent', () => {
  const record = JSON.parse(readFileSync(RECORD, 'utf8'));
  assert.equal(record.precisionCrossCheck.independence, 'PARTIAL');
  assert.match(record.precisionCrossCheck.independenceMeans, /SAME engine/);
  assert.match(record.precisionCrossCheck.independenceMeans, /not algorithmic independence/);
  assert.equal(record.precisionCrossCheck.measuredIsWithinClaim, true);
});

test('agreeingDigits reports exactness as Infinity and disagreement as a count', () => {
  assert.equal(agreeingDigits('1.5', '1.5'), Infinity);
  assert.ok(agreeingDigits('1.0000000001', '1.0000000002') >= 9);
  assert.ok(agreeingDigits('1', '2') <= 1);
});

test('a live re-run matches the stored record, when the materials are present', { skip: existsSync(MATERIALS) ? false : 'original materials are not in this checkout' }, () => {
  const materials = loadMaterials(MATERIALS);
  for (const [name, m] of Object.entries(materials)) assert.equal(m.hashMatchesDeclared, true, name);

  const live = reproduce(MATERIALS);
  const stored = JSON.parse(readFileSync(RECORD, 'utf8'));
  for (let i = 0; i < stored.mainExperiment.rows.length; i++) {
    assert.equal(live.mainExperiment.rows[i].reproducedDeltaR, stored.mainExperiment.rows[i].reproducedDeltaR);
  }
  assert.equal(live.precisionCrossCheck.measuredMaxDifference, stored.precisionCrossCheck.measuredMaxDifference);
  // The engine's own discontinuity warning must still be there: the original
  // run carried it, and a reproduction that lost it would not be one.
  assert.ok(live.execution.reproducedLimitations.some((x) => x.startsWith('DISCONTINUITY_NOT_RESOLVED')));
});
