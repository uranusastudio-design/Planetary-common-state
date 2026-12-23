/* PCS-MVL U8 · the Lean backend, against what a real build actually said.
 *
 * Every fixture below is copied from recorded output in `u8-acceptance/raw/`,
 * produced by Lean 4.35.0 with mathlib 56a00585 on this machine. That matters:
 * the one thing worth testing about a Lean integration is the gap between what
 * a build DOES and what a reader ASSUMES it does, and a fixture invented from
 * the second would test nothing.
 *
 * The case that makes the point: a file containing `sorry` compiles, warns, and
 * exits ZERO. "The Lean build succeeded" is therefore not a statement about
 * whether anything is proved.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { interpretLeanReport, LEAN_OUTCOME, BACKEND, checkWithLean, CHECK_STATUS } from './proof-check.mjs';

const RAW = new URL('./u8-acceptance/raw/', import.meta.url).pathname;
const AMBIENT = ['propext', 'Classical.choice', 'Quot.sound'];

/* ---------------- U8-01 … U8-05 · the real build ----------------------- */

test('U8-01 the recorded build reports exit 0 and names all five theorems', () => {
  const log = readFileSync(`${RAW}lake-build.out`, 'utf8');
  assert.match(log, /^LAKE_EXIT=0$/m, 'lake build exited 0');
  for (const name of ['X_mul_X', 'Z_mul_Z', 'Z_mul_X_eq_neg_X_mul_Z',
    'Y_eq_I_smul_X_mul_Z', 'X_mul_Y_eq_I_smul_Z']) {
    assert.match(log, new RegExp(`PcsVerify\\.${name}' depends on axioms`), name);
  }
});

test('U8-02 each of the five depends on exactly the three ambient axioms', () => {
  const log = readFileSync(`${RAW}lake-build.out`, 'utf8');
  const lines = [...log.matchAll(/'(PcsVerify\.[A-Za-z_]+)' depends on axioms: \[([^\]]*)\]/g)];
  assert.equal(lines.length, 5);
  for (const [, name, list] of lines) {
    const axioms = list.split(',').map((a) => a.trim());
    assert.deepEqual(axioms, AMBIENT, name);
    const r = interpretLeanReport({ compiled: true, theoremChecked: true, axioms });
    assert.deepEqual(r.extraAxioms, [], `${name} introduces no axiom beyond the three`);
    assert.ok(r.outcomes.includes(LEAN_OUTCOME.THEOREM_KERNEL_CHECKED.id), name);
    assert.ok(!r.outcomes.includes(LEAN_OUTCOME.EXTRA_AXIOMS.id), name);
  }
});

test('U8-03 the report refuses to collapse into a single verdict', () => {
  const r = interpretLeanReport({ compiled: true, theoremChecked: true, axioms: AMBIENT });
  assert.equal(r.verified, undefined, 'there is no `verified` field and there must not be one');
  assert.match(r.verifiedShorthandIsForbidden, /must choose which of these outcomes it means/);
  assert.equal(r.paperCorrespondence, 'NOT_ASSESSED');
});

test('U8-04 a kernel-checked theorem still establishes nothing about a paper', () => {
  assert.match(LEAN_OUTCOME.THEOREM_KERNEL_CHECKED.doesNotEstablish,
    /the formal proposition says what the paper says/);
  assert.match(LEAN_OUTCOME.PAPER_CORRESPONDENCE.establishes ?? '', /.+/);
  const report = JSON.parse(readFileSync(
    new URL('./u8-acceptance/lean-report.json', import.meta.url).pathname, 'utf8'));
  assert.equal(report.layerSeparation['5_formalStatementMatchesResearchStatement'], 'NOT_ESTABLISHED');
  assert.equal(report.layerSeparation['6_researchProblemSettled'], 'NOT_ESTABLISHED');
  assert.match(report.layerSeparation.rule, /nothing whatsoever about any Millennium Prize/);
});

test('U8-05 the five claims are each reported separately, not as one result', () => {
  const report = JSON.parse(readFileSync(
    new URL('./u8-acceptance/lean-report.json', import.meta.url).pathname, 'utf8'));
  assert.equal(Object.keys(report.claims).length, 5);
  for (const [name, claim] of Object.entries(report.claims)) {
    assert.equal(claim.statedInSource, true, name);
    assert.equal(claim.axiomsPrinted, true, name);
    assert.deepEqual(claim.interpretation.extraAxioms, [], name);
  }
});

/* ---------------- U8-06 … U8-09 · the negative controls ---------------- */

test('U8-06 a file containing sorry COMPILES, and exits zero', () => {
  // The single most misreportable fact about Lean. Recorded, not imagined.
  const log = readFileSync(`${RAW}lean-controls.out`, 'utf8');
  const sorrySection = log.split('=== CONTROL 2')[0];
  assert.match(sorrySection, /warning: declaration uses `sorry`/);
  assert.match(sorrySection, /depends on axioms: \[sorryAx\]/);
  assert.match(sorrySection, /exit=0/, 'a sorry does not make the build fail');
});

test('U8-07 a theorem closed by sorry is never reported as kernel-checked', () => {
  const r = interpretLeanReport({
    compiled: true,
    theoremChecked: true,           // the caller claims it was
    sorries: ['declaration uses `sorry`'],
    axioms: ['sorryAx'],
  });
  assert.ok(r.outcomes.includes(LEAN_OUTCOME.COMPILED.id), 'it did compile');
  assert.ok(r.outcomes.includes(LEAN_OUTCOME.PROOF_INCOMPLETE.id));
  assert.ok(!r.outcomes.includes(LEAN_OUTCOME.THEOREM_KERNEL_CHECKED.id),
    'even though the caller asserted theoremChecked');
  assert.deepEqual(r.extraAxioms, ['sorryAx'], 'and sorryAx is an extra axiom');
  assert.ok(r.outcomes.includes(LEAN_OUTCOME.EXTRA_AXIOMS.id));
});

test('U8-08 a false statement is rejected by the kernel', () => {
  const log = readFileSync(`${RAW}lean-controls.out`, 'utf8');
  const falseSection = log.split('=== CONTROL 2')[1] ?? '';
  assert.match(falseSection, /is not definitionally equal to/);
  assert.match(falseSection, /exit=1/, 'the build must fail on a false statement');
  // If this ever passes, nothing else in this directory means anything.
});

test('U8-09 sorryAx is not in the ambient set', () => {
  assert.ok(!AMBIENT.includes('sorryAx'));
  const r = interpretLeanReport({ compiled: true, theoremChecked: false, axioms: ['sorryAx'] });
  assert.deepEqual(r.extraAxioms, ['sorryAx']);
});

/* ---------------- U8-10 … U8-12 · availability ------------------------- */

test('U8-10 checkWithLean with no toolchain is still BACKEND_NOT_AVAILABLE', () => {
  // Unchanged from before U8. The function reports on what it was GIVEN, which
  // is the only thing it can know; installing Lean on this machine does not
  // hand a toolchain to a caller that passed none.
  const r = checkWithLean();
  assert.equal(r.status, CHECK_STATUS.BACKEND_NOT_AVAILABLE);
  assert.match(r.reason, /No file was compiled and no theorem was checked/);
});

test('U8-11 the backend still records that it cannot judge correspondence', () => {
  assert.ok(BACKEND.LEAN.cannotDo.some((s) => /is the paper statement/.test(s)));
  assert.ok(BACKEND.LEAN.canDo.some((s) => /kernel/.test(s)));
});

test('U8-12 the toolchain pin and the manifest agree', () => {
  const leanDir = new URL('../../lean/', import.meta.url).pathname;
  const toolchain = readFileSync(`${leanDir}lean-toolchain`, 'utf8').trim();
  assert.equal(toolchain, 'leanprover/lean4:v4.35.0');
  const manifest = JSON.parse(readFileSync(`${leanDir}lake-manifest.json`, 'utf8'));
  const mathlib = manifest.packages.find((p) => p.name === 'mathlib');
  assert.equal(mathlib.inputRev, 'v4.35.0', 'the pin and the dependency must not drift apart');
  assert.equal(mathlib.rev, '56a005855ea17e0b0958f73ec801ae140b0a1679');
  assert.equal(manifest.name, 'PcsVerify',
    'the committed manifest was named LeanSmoke, a leftover from a smoke test');
  // The library root must exist, or `lake build` fails before it reads a line
  // of mathematics -- which is what the committed project did.
  assert.ok(existsSync(`${leanDir}PcsVerify.lean`));
  assert.match(readFileSync(`${leanDir}PcsVerify.lean`, 'utf8'), /import PcsVerify\.PauliB0/);
});

test('U8-13 the controls are not part of the library', () => {
  // A file with `sorry` inside `PcsVerify/` would be compiled into the library.
  // These live outside it and nothing imports them.
  const leanDir = new URL('../../lean/', import.meta.url).pathname;
  const root = readFileSync(`${leanDir}PcsVerify.lean`, 'utf8');
  assert.ok(!/controls/i.test(root), 'the library root must not reach the controls');
  assert.ok(existsSync(`${leanDir}controls/SorryControl.lean`));
  assert.ok(existsSync(`${leanDir}controls/FalseControl.lean`));
});

/* ---- CROSS-08: a control must not be part of the library it controls -- */

const LEAN = new URL('../../lean/', import.meta.url);
const leanSource = (path) => readFileSync(new URL(path, LEAN), 'utf8');
/** The code of a Lean file, without its comments, which may be nested. */
function leanCode(text) {
  let out = ''; let depth = 0;
  for (const part of text.split(/(\/-|-\/)/)) {
    if (part === '/-') depth += 1;
    else if (part === '-/') depth -= 1;
    else if (depth === 0) out += part;
  }
  return out.replace(/--.*$/gm, '');
}
/** A library's files, found by following its own imports from its root. */
function library(root, folder) {
  const files = new Map(); const queue = [root];
  while (queue.length) {
    const name = queue.shift();
    const code = leanCode(leanSource(`${folder}${name.replaceAll('.', '/')}.lean`));
    files.set(name, code);
    for (const [, next] of code.matchAll(/^import (\S+)/gm)) if (next.split('.')[0] === root && !files.has(next)) queue.push(next);
  }
  return files;
}

test('CROSS-08: neither Lean library assumes anything of its own', () => {
  for (const [root, folder, modules] of [['Cap04', 'cap04/', 4], ['PcsVerify', '', 2]]) {
    const files = library(root, folder);
    assert.equal(files.size, modules, `${root}: ${[...files.keys()]}`);
    for (const [name, code] of files) {
      assert.doesNotMatch(code, /\b(axiom|sorry|admit|native_decide|opaque|unsafe)\b/, name);
      assert.doesNotMatch(code, /^import .*[Cc]ontrol/m, `${name} imports a control`);
    }
  }
});

test('CROSS-08: the controls still hold what they are there to show', () => {
  assert.match(leanCode(leanSource('cap04/controls/ClaimedAxiom.lean')), /^axiom two_eq_one_if_claimed : \(2 : Nat\) = 1$/m);
  assert.match(leanCode(leanSource('controls/SorryControl.lean')), /\bsorry\b/);
  assert.match(leanCode(leanSource('controls/FalseControl.lean')), /\(1 : Nat\) = 2/);
  // Every theorem of the library is in the audit, so a new one is not missed.
  const audited = [...leanSource('cap04/controls/Audit.lean').matchAll(/^#print axioms (\S+)$/gm)].map((m) => m[1]);
  const declared = [...library('Cap04', 'cap04/')].flatMap(([name, code]) => [...code.matchAll(/^theorem (\S+)/gm)].map((m) => `${name}.${m[1]}`));
  assert.deepEqual(audited, declared);
  assert.equal(declared.length, 6);
});
