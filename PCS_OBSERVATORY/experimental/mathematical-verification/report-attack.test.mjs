/* CROSS-01 and CROSS-02: a report attacked from outside, not read.
 * The attacks are in test-support/report-attacks.mjs, which also runs alone
 * and against an older version. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ATTACKS, CONTROLS, outcome } from './test-support/report-attacks.mjs';

test('every attack on a report is refused, or leaves it saying that nothing is bound', () => {
  assert.ok(ATTACKS.length >= 37, `${ATTACKS.length}`);
  const broken = ATTACKS.map((a) => [a[0], outcome('attack', a)]).filter(([, said]) => !said.startsWith('HELD'));
  assert.deepEqual(broken, []);
});

test('and a genuine result still gets through, word for word', () => {
  assert.deepEqual(CONTROLS.map((c) => [c[0], outcome('control', c)]), CONTROLS.map((c) => [c[0], 'ok']));
});
