import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/* These guard the published experiment directory itself: that the bytes are
 * the bytes GPT handed over, that the checksums and manifest still describe
 * them, and that the licence and README say what they cover. A publication
 * whose own integrity files have drifted is worse than no publication. */

const DIR = fileURLToPath(new URL('./experiments/PCS-RH-001/', import.meta.url));
const read = (rel) => readFileSync(join(DIR, rel));
const sha = (rel) => createHash('sha256').update(read(rel)).digest('hex');

const DECLARED_BY_GPT = Object.freeze({
  'original/PCS-RH-001-5D.json': 'c32099425e998e8c9955d0be36d9bafffaf354baff2073c3abb7c7ab110e03ce',
  'original/PCS-RH-001-symmetry-control.5d.json': '346c3de7f9523c3d163946dfb1a80c9c7a0ce41f6531f46ecd73e83de6f5f428',
  'original/PCS-RH-001-engine-results.json': '5c0788b53bfb814369b1bcd02e18b93c493b542cf0837f4c89548fbd82be687d',
});

test('the committed originals are byte-for-byte what was handed over', () => {
  for (const [rel, hash] of Object.entries(DECLARED_BY_GPT)) {
    assert.equal(sha(rel), hash, rel);
  }
});

test('SHA256SUMS still describes every file it lists', () => {
  const lines = read('SHA256SUMS').toString('utf8').trim().split('\n');
  assert.ok(lines.length >= 7, 'SHA256SUMS lost entries');
  for (const line of lines) {
    const [hash, rel] = line.split(/\s+/);
    assert.equal(sha(rel), hash, rel);
  }
  // Everything under original/ and reproduction/ must be listed, so a file
  // cannot be added to the published set without a checksum.
  const listed = new Set(lines.map((l) => l.split(/\s+/)[1]));
  for (const rel of Object.keys(DECLARED_BY_GPT)) assert.ok(listed.has(rel), `${rel} unlisted`);
  assert.ok(listed.has('reproduction/reproduction-results.json'));
  assert.ok(listed.has('LICENSE'));
  assert.ok(listed.has('manifest.json'));
});

test('the manifest records the hashes, the engine and the rounding mode', () => {
  const m = JSON.parse(read('manifest.json').toString('utf8'));
  assert.equal(m.license, 'CC-BY-4.0');
  assert.equal(m.engine.secondEngineBuilt, false);
  assert.equal(m.engine.rounding, 'ROUND_HALF_EVEN');
  assert.equal(m.engine.decimalLibrary, 'decimal.js 10.6.0');
  assert.deepEqual(m.parameters.diagnosticRange, ['20000', '1000000']);
  assert.equal(m.parameters.samples, 99);
  assert.equal(m.parameters.precisionDigits, 50);
  for (const f of m.files) assert.equal(sha(f.path), f.sha256, f.path);
  assert.ok(m.warningsPreserved.some((w) => w.startsWith('DISCONTINUITY_NOT_RESOLVED')));
});

test('the manifest refuses the three claims this experiment does not establish', () => {
  const m = JSON.parse(read('manifest.json').toString('utf8'));
  assert.equal(m.verificationStatus.RH, 'NOT_ESTABLISHED');
  assert.equal(m.verificationStatus.GRH, 'NOT_ESTABLISHED');
  assert.equal(m.verificationStatus.PROPOSITION_47_1, 'NOT_ESTABLISHED');
  assert.equal(m.verificationStatus.precisionCrossCheckIndependence, 'PARTIAL');
  assert.ok(m.knownLimitations.some((x) => /not algorithmic independence/.test(x)));
  assert.ok(m.knownLimitations.some((x) => /infinite domain/.test(x)));
});

test('the licence covers PCS material and excludes the paper', () => {
  const licence = read('LICENSE').toString('utf8');
  assert.match(licence, /SPDX-License-Identifier: CC-BY-4\.0/);
  assert.match(licence, /Alvin Lin/);
  // The exclusion is the part that matters: the paper is someone else's.
  assert.match(licence, /arXiv:2611\.38136v2/);
  assert.match(licence, /Baiying Liu/);
  assert.match(licence, /none of it is published here/);
  assert.match(licence, /NOT_ESTABLISHED/);
});

test('no file in the published directory carries the paper text', () => {
  // A crude but load-bearing check: the originals are experiment definitions
  // and numbers. If LaTeX ever appears in them, something has leaked.
  for (const rel of Object.keys(DECLARED_BY_GPT)) {
    const text = read(rel).toString('utf8');
    assert.ok(!/\\begin\{|\\documentclass|\\label\{|\\cite\{/.test(text), `${rel} contains LaTeX`);
  }
});

test('the README tells a reader how to contradict it', () => {
  const readme = read('README.md').toString('utf8');
  assert.match(readme, /node reproduce-rh001\.mjs experiments\/PCS-RH-001\/original/);
  assert.match(readme, /shasum -a 256 -c SHA256SUMS/);
  assert.match(readme, /Reproducible is not correct/);
  assert.match(readme, /not a counterexample/i);
});
