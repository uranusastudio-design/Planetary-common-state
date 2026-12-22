import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  extractFormulas, classifyRole, inferDomain, assertCheckable,
  FORMULA_ROLE, DOMAIN, summarise, ContractError,
} from './formulas.mjs';
import {
  checkWithSympy, checkWithLean, interpretLeanReport,
  BACKEND, LEAN_OUTCOME, CHECK_STATUS,
} from './proof-check.mjs';
import {
  recordReview, buildLedger, REVIEW_OUTCOME, FORBIDDEN_OUTCOMES, ReviewError,
} from './statement-review.mjs';
import { createSympyRunner } from './sympy-runner.mjs';
import { REVIEWS } from './build-review-ledger.mjs';

/* ---- FORMULAS -------------------------------------------------------- */

test('a supposition is never read as an assertion', () => {
  // The dangerous case: an author supposes something in order to refute it.
  assert.equal(classifyRole('Suppose that x^2 = 2 for rational x.').id, 'HYPOTHESIS');
  assert.equal(classifyRole('Assume towards a contradiction that').id, 'HYPOTHESIS');
  assert.equal(FORMULA_ROLE.HYPOTHESIS.evaluable, false);
});

test('the cue window stops at the previous formula', () => {
  // A fixed-width window let one "Suppose" classify the next three displays
  // as hypotheses. This is that regression.
  const tex = 'Suppose $x^2=2$.\n\\[ x^2 = 2 \\]\nWe write\n\\[ f(s) = 1 \\]\nFor all integers $n$,\n\\[ \\sigma(n) \\le 2n \\]\n';
  const roles = extractFormulas(tex).map((f) => f.role);
  assert.deepEqual(roles, ['HYPOTHESIS', 'DEFINITION', 'ASSERTED_INEQUALITY']);
});

test('a role cue outranks the shape of the formula', () => {
  const [f] = extractFormulas('Suppose\n\\[ x = 1 \\]\n');
  assert.equal(f.role, 'HYPOTHESIS', 'an "=" inside a supposition became an assertion');
});

test('an undetermined role is a normal answer, not an error', () => {
  assert.equal(FORMULA_ROLE.SEMANTICS_UNDETERMINED.evaluable, false);
  assert.match(FORMULA_ROLE.SEMANTICS_UNDETERMINED.means, /is not an error/);
});

test('nothing may be checked for truth without a domain and variables', () => {
  const base = { role: 'ASSERTED_IDENTITY', latex: 'x = x', domain: DOMAIN.REAL, freeVariables: ['x'] };
  assert.equal(assertCheckable(base), true);
  assert.throws(
    () => assertCheckable({ ...base, domain: DOMAIN.UNSPECIFIED }),
    (e) => e instanceof ContractError && e.code === 'DOMAIN_UNSPECIFIED',
  );
  assert.throws(
    () => assertCheckable({ ...base, freeVariables: undefined }),
    (e) => e.code === 'VARIABLES_UNDECLARED',
  );
  assert.throws(
    () => assertCheckable({ ...base, role: 'HYPOTHESIS' }),
    (e) => e.code === 'ROLE_NOT_EVALUABLE',
  );
  assert.throws(
    () => assertCheckable({ ...base, role: 'DEFINITION' }),
    (e) => e.code === 'ROLE_NOT_EVALUABLE',
  );
});

test('the summary does not imply extraction produced checkable formulas', () => {
  const s = summarise(extractFormulas('\\[ a = b \\]\n'));
  assert.equal(s.checkableWithoutFurtherInput, 0);
  assert.match(s.checkableMeans, /expected figure for research prose/);
});

test('domains are inferred only from stated cues', () => {
  assert.equal(inferDomain('for all integers $n$'), DOMAIN.INTEGER);
  assert.equal(inferDomain('let x be arbitrary'), DOMAIN.UNSPECIFIED);
});

/* ---- PROOF CHECK ------------------------------------------------------ */

test('an absent backend produces no result of any kind', async () => {
  const r = await checkWithSympy({ latex: 'x', domain: 'REAL', freeVariables: ['x'], role: 'ASSERTED_IDENTITY' });
  assert.equal(r.status, CHECK_STATUS.BACKEND_NOT_AVAILABLE);
  assert.equal(r.isProof, false);
  assert.equal(checkWithLean().status, CHECK_STATUS.BACKEND_NOT_AVAILABLE);
  assert.match(checkWithLean().reason, /No file was compiled and no theorem was checked/);
});

test('no status this module returns is a proof', async () => {
  const r = await checkWithSympy({ latex: 'x', domain: 'REAL', freeVariables: ['x'], role: 'ASSERTED_IDENTITY' });
  assert.equal(r.isProof, false);
  assert.match(r.isProofMeans, /SYMPY computes/);
  // There is no status that says "proved".
  for (const status of Object.values(CHECK_STATUS)) {
    assert.ok(!/PROV|VERIFIED/i.test(status), `${status} overstates`);
  }
  assert.equal(CHECK_STATUS.TRUE_ON_STATED_DOMAIN, 'TRUE_ON_STATED_DOMAIN');
});

test('each backend records what it cannot do', () => {
  assert.ok(BACKEND.SYMPY.cannotDo.some((s) => /Certify a theorem/.test(s)));
  assert.ok(BACKEND.SYMPY.cannotDo.some((s) => /assumption that was not declared/.test(s)));
  assert.ok(BACKEND.LEAN.cannotDo.some((s) => /is the paper statement/.test(s)));
  // U8 corrected the claim this used to assert. The old text said Lean "is not
  // present in this environment", full stop; after U8 installed it, that was
  // false. The assertion is not relaxed -- it now requires MORE: that the
  // module distinguishes the development environment from the deployed one,
  // and that it still refuses to let a reader assume availability.
  assert.ok(BACKEND.LEAN.cannotDo.some((s) => /Be assumed present/.test(s)));
  assert.ok(BACKEND.LEAN.cannotDo.some((s) => /NOT present in the deployed Worker/.test(s)));
  assert.ok(BACKEND.LEAN.cannotDo.some((s) => /never from a live request/.test(s)));
  assert.ok(BACKEND.LEAN.cannotDo.some((s) => /taking this laboratory's word for it/.test(s)));
  assert.ok(!BACKEND.LEAN.cannotDo.some((s) => /is not present in this environment/.test(s)),
    'the superseded, now-false claim must not come back');
});

test('the five Lean outcomes stay apart', () => {
  assert.deepEqual(
    Object.keys(LEAN_OUTCOME),
    ['COMPILED', 'THEOREM_KERNEL_CHECKED', 'PROOF_INCOMPLETE', 'EXTRA_AXIOMS', 'PAPER_CORRESPONDENCE'],
  );
  assert.equal(LEAN_OUTCOME.PAPER_CORRESPONDENCE.machineWritable, false);
  assert.match(LEAN_OUTCOME.COMPILED.doesNotEstablish, /a file of definitions compiles/);
});

test('a theorem closed by sorry is never reported as kernel-checked', () => {
  // Such a file DOES compile, with a warning. This is the misreport.
  const r = interpretLeanReport({ compiled: true, theoremChecked: true, sorries: ['thm_rh'] });
  assert.deepEqual(r.outcomes, ['COMPILED', 'PROOF_INCOMPLETE']);
  assert.ok(!r.outcomes.includes('THEOREM_KERNEL_CHECKED'));
});

test('an added axiom is reported separately and the ambient ones are not', () => {
  const r = interpretLeanReport({ compiled: true, theoremChecked: true, axioms: ['propext', 'Classical.choice', 'myAxiom'] });
  assert.deepEqual(r.extraAxioms, ['myAxiom']);
  assert.ok(r.outcomes.includes('EXTRA_AXIOMS'));
  const clean = interpretLeanReport({ compiled: true, theoremChecked: true, axioms: ['propext'] });
  assert.deepEqual(clean.extraAxioms, []);
  assert.deepEqual(clean.outcomes, ['COMPILED', 'THEOREM_KERNEL_CHECKED']);
});

test('correspondence to the paper is never written by a tool', () => {
  const r = interpretLeanReport({ compiled: true, theoremChecked: true });
  assert.equal(r.paperCorrespondence, 'NOT_ASSESSED');
  assert.match(r.verifiedShorthandIsForbidden, /no single "verified" field/);
});

/* ---- SymPy, live where it is installed -------------------------------- */

/* MVL_PYTHON first. This was a bare absolute path into the session scratchpad,
 * which is cleared by routine cleanup - and when it was, every SymPy-dependent
 * test in this file went to SKIP while the suite still reported green. Seven
 * files shared that line; search-index-set.test.mjs already read the
 * environment, and now all of them do. The literal stays as a fallback so
 * recorded runs remain reproducible on the machine that made them. */
const VENV = process.env.MVL_PYTHON
  ?? '/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python';
const haveSympy = existsSync(VENV);

test('SymPy answers relative to the domain it was given', { skip: !haveSympy && 'no local sympy venv' }, async () => {
  const runner = createSympyRunner(VENV);
  const f = (expression, domain) => ({
    latex: expression, sympy: expression, domain, freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
  });
  const positive = await checkWithSympy(f('Eq(sqrt(x**2), x)', 'POSITIVE_REAL'), { runner });
  const real = await checkWithSympy(f('Eq(sqrt(x**2), x)', 'REAL'), { runner });
  // The whole point: the same string, two domains, two different answers, and
  // the wider one is NOT reported as true.
  //
  // U2 strengthened the wider answer rather than weakening this test. Before
  // it, the reals came back UNDECIDED because simplify stopped there. The
  // claim is false at x = -1, and the exact candidate scan now says so. The
  // assertion moved from "not true" to "refuted, with the point"; the thing
  // this test exists to protect is untouched.
  assert.equal(positive.status, 'TRUE_ON_STATED_DOMAIN');
  assert.equal(real.status, 'FALSE_WITH_WITNESS');
  assert.notEqual(real.status, 'TRUE_ON_STATED_DOMAIN');
  assert.ok(real.witness.x, 'the refutation names the point');
  assert.equal(positive.domainUsed, 'POSITIVE_REAL');
  assert.match(positive.assumptionsNote, /Quoted without them it is not a result/);
  assert.equal(positive.isProof, false);

  const garbage = await checkWithSympy(f('\\frac{\\zeta}{', 'REAL'), { runner });
  assert.equal(garbage.status, 'NOT_PARSED');
});

test('the contract is enforced before the backend runs', { skip: !haveSympy && 'no local sympy venv' }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(
    { latex: 'Eq(x,x)', sympy: 'Eq(x,x)', domain: 'UNSPECIFIED', freeVariables: ['x'], role: 'ASSERTED_IDENTITY' },
    { runner },
  );
  assert.equal(r.status, 'CONTRACT_REFUSED');
  assert.equal(r.code, 'DOMAIN_UNSPECIFIED');
});

test('the python backend is isolated and keeps the assumptions', () => {
  const py = readFileSync(fileURLToPath(new URL('./sympy_check.py', import.meta.url)), 'utf8');
  // -I stops a planted sympy.py next to a downloaded paper from being imported.
  const runnerSource = readFileSync(fileURLToPath(new URL('./sympy-runner.mjs', import.meta.url)), 'utf8');
  assert.match(runnerSource, /'-I', SCRIPT/);
  // Assumptions are applied to the symbols, not discarded.
  assert.match(py, /sympy\.Symbol\(name, \*\*assumptions\)/);
  assert.match(py, /assumptions\.update\(job\.get\("assumptions"\)/);
  assert.ok(!/"PROVED"|"VERIFIED"/.test(py));
});

/* ---- DEPENDENCIES: the review mechanism ------------------------------- */

test('there is no way to record that a proof is correct', () => {
  for (const banned of FORBIDDEN_OUTCOMES) {
    assert.throws(
      () => recordReview({ label: 'thm:x', outcome: banned, reviewer: 'r', date: '2026-12-18', checked: ['x'] }),
      (e) => e instanceof ReviewError && e.code === 'OUTCOME_OVERSTATES',
      `${banned} was accepted`,
    );
  }
  assert.ok(!Object.keys(REVIEW_OUTCOME).some((k) => /PROV|VERIF|CORRECT|VALID/.test(k)));
  assert.match(REVIEW_OUTCOME.READ_NO_DEFECT_FOUND.doesNotEstablish, /weakest possible positive result/);
});

test('a reading must name a reader, a date and what was checked', () => {
  const base = { label: 'thm:x', outcome: 'READ_NO_DEFECT_FOUND', checked: ['the algebra'] };
  assert.throws(() => recordReview({ ...base, date: '2026-12-18' }), (e) => e.code === 'NO_REVIEWER');
  assert.throws(() => recordReview({ ...base, reviewer: 'r' }), (e) => e.code === 'NO_DATE');
  assert.throws(
    () => recordReview({ label: 'thm:x', outcome: 'READ_NO_DEFECT_FOUND', reviewer: 'r', date: 'd' }),
    (e) => e.code === 'NOTHING_RECORDED_AS_CHECKED',
  );
  assert.throws(
    () => recordReview({ label: 'thm:x', outcome: 'READ_DEFECT_FOUND', reviewer: 'r', date: 'd' }),
    (e) => e.code === 'NO_DEFECT_STATED',
  );
});

test('every review leaves proofValidity untouched', () => {
  for (const review of REVIEWS) {
    assert.equal(review.proofValidity, 'NOT_ASSESSED');
    assert.ok(review.reviewer && review.date);
    assert.ok(review.checked.length > 0);
  }
});

test('the ledger reports counts, never a percentage', () => {
  const ledger = buildLedger({
    reviews: REVIEWS,
    scope: ['prop:cancel', 'lem:positive-mellin-criterion', 'prop:real-prime-remainder', 'prop:marked-determinant', 'lem:unread'],
    scopeMeans: 'test scope',
  });
  assert.equal(ledger.read, 4);
  assert.equal(ledger.notRead, 1);
  assert.deepEqual(ledger.notReadLabels, ['lem:unread']);
  assert.equal(ledger.percentage, null);
  assert.match(ledger.percentageMeans, /invites the reading/);
  assert.equal(ledger.defectsFound, 0);
  assert.equal(ledger.proofValidity, 'NOT_ASSESSED');
});

test('the published ledger matches the reading record', () => {
  const published = JSON.parse(readFileSync(new URL('./papers/arxiv-2611.38136v2.review-ledger.json', import.meta.url), 'utf8'));
  assert.equal(published.ledger.read, 4);
  assert.equal(published.ledger.scopeSize, 27);
  assert.equal(published.ledger.notRead, 23);
  assert.equal(published.ledger.defectsFound, 0);
  assert.equal(published.ledger.questionsOpen, 2);
  assert.equal(published.ledger.percentage, null);
  assert.deepEqual(published.notEstablished, ['RH', 'GRH', 'PROPOSITION_47_1']);
  assert.match(published.ledger.scopeMeans, /A reference is not a dependency/);
  // The one question that is the real finding must be in the published record.
  const cancel = published.reviews.find((r) => r.label === 'prop:cancel');
  assert.equal(cancel.outcome, 'READ_QUESTION_RAISED');
  assert.ok(cancel.questions[0].includes('A + L >= 0'));
});

test('the formula census publishes counts, not the author\'s formulas', () => {
  const census = JSON.parse(readFileSync(new URL('./papers/arxiv-2611.38136v2.formula-census.json', import.meta.url), 'utf8'));
  assert.equal(census.summary.total, 2869);
  assert.equal(census.summary.checkableWithoutFurtherInput, 0);
  assert.equal(census.summary.byDomain.UNSPECIFIED, 2802);
  assert.match(census.whatTheDomainCountMeans, /ceiling on automated formula checking/);
  assert.match(census.whatTheDomainCountMeans, /refuses rather than guesses/);
  assert.match(census.formulasWithheld, /third-party work/);
  // The paper's LaTeX must not have travelled into the repository.
  const text = JSON.stringify(census);
  assert.ok(!/\\begin\{equation|\\label\{eq:|\\frac|\\sum_/.test(text), 'the paper\'s LaTeX leaked into the census');
});

test('the module status record does not claim acceptance or deployment', () => {
  const status = readFileSync(new URL('./MODULE-STATUS.md', import.meta.url), 'utf8');
  for (const module of ['FORMULAS', 'DEPENDENCIES', 'PROOF CHECK']) {
    assert.ok(status.includes(`| ${module} | \`IMPLEMENTED_TESTED\``), `${module} status missing`);
  }
  assert.match(status, /It does not mean deployed, and it does not mean accepted/);
  assert.match(status, /Tests passing is not acceptance/);
  assert.match(status, /is not\s+pushed/);
  assert.ok(!/\bACCEPTED\b|\bDEPLOYED\b|\bPRODUCTION\b/.test(status.replace(/not (?:accepted|deployed)/gi, '')));
  // Lean must be stated as absent, not glossed.
  assert.match(status, /no file was compiled and no theorem was checked/i);
  assert.match(status, /zero of its displays are checkable/);
});

test('the acceptance report never fills in production from a local pass', async () => {
  const report = JSON.parse(readFileSync(new URL('./papers/mvl-v1-local-acceptance.json', import.meta.url), 'utf8'));
  assert.equal(report.specification, 'PCS-MVL-V1-ACCEPTANCE-01');
  assert.equal(report.gates.length, 12);
  /* The rule this test exists for is unchanged: a production column may be
   * filled only by a measurement taken against production. Two were, on
   * 2026-12-19, and they are the only two allowed to be non-NOT_RUN. */
  const measuredOnProduction = new Set(['G08', 'G12']);
  for (const g of report.gates) {
    if (measuredOnProduction.has(g.id)) {
      assert.equal(g.PRODUCTION_ACCEPTANCE, 'PASS_AFTER_FIX', `${g.id} lost its production result`);
      assert.equal(g.LOCAL_ACCEPTANCE, 'REQUIRES_PRODUCTION',
        `${g.id} must still say its local run could not settle it`);
    } else {
      assert.equal(g.PRODUCTION_ACCEPTANCE, 'NOT_RUN', `${g.id} claims a production result it never had`);
      assert.ok(['PASS', 'REQUIRES_BROWSER'].includes(g.LOCAL_ACCEPTANCE), `${g.id} failed`);
    }
  }
  // The two gates that cannot be settled locally must not be marked PASS.
  const byId = Object.fromEntries(report.gates.map((g) => [g.id, g.LOCAL_ACCEPTANCE]));
  assert.equal(byId.G08, 'REQUIRES_PRODUCTION');
  assert.equal(byId.G12, 'REQUIRES_PRODUCTION');
  assert.match(report.productionAcceptanceMeans, /G08 and G12 in particular must be re-run there/);
});

test('the rollback plan exists and says what it cannot undo', () => {
  const r = readFileSync(new URL('./ROLLBACK.md', import.meta.url), 'utf8');
  assert.match(r, /cf885509/);
  assert.match(r, /What rollback does not undo/);
  assert.match(r, /Reports visitors downloaded/);
  assert.match(r, /GitHub issues people opened/);
  assert.match(r, /NOT_AUTHORIZED/);
});

/* ---- the two fixes required before acceptance ------------------------- */

test('an exact witness refutes what the backend left undecided', { skip: !haveSympy && 'no local sympy venv' }, async () => {
  const { refuteWithWitness, UNDECIDED_IS_NOT_UNDECIDABLE } = await import('./proof-check.mjs');
  const runner = createSympyRunner(VENV);
  const claim = (domain) => ({
    latex: 'Eq(sqrt(x**2), x)', sympy: 'Eq(sqrt(x**2), x)',
    domain, freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
  });

  // simplify does not decide it on the reals, and before U2 that is where
  // the check stopped. UNDECIDED_IS_NOT_UNDECIDABLE was a principle written
  // in a comment; the chain that acts on it is what U2 added, so the backend
  // now reaches the same refutation on its own.
  const decided = await checkWithSympy(claim('REAL'), { runner });
  assert.equal(decided.status, 'FALSE_WITH_WITNESS');
  assert.equal(decided.basis, 'EXACT_RELATION_FAILS_AT_POINT');
  assert.equal(decided.simplifyReturned, 'Eq(x, Abs(x))',
    'simplify still did not decide it; something after simplify did');

  // Handing in a witness by hand must keep working, and keep being exact.
  const refuted = await refuteWithWitness(claim('REAL'), { x: '-1' }, { runner });
  assert.equal(refuted.status, 'FALSE_AT_WITNESS');
  assert.deepEqual(refuted.sides, { lhs: '1', rhs: '-1' });
  assert.match(refuted.establishes, /the universal claim is false/);
  assert.equal(refuted.isProof, false);
  assert.match(UNDECIDED_IS_NOT_UNDECIDABLE, /not a statement that the mathematics is undecidable/);
});

test('a satisfying point establishes nothing, and an out-of-domain one refutes nothing', { skip: !haveSympy && 'no local sympy venv' }, async () => {
  const { refuteWithWitness } = await import('./proof-check.mjs');
  const runner = createSympyRunner(VENV);
  const claim = (domain) => ({
    latex: 'Eq(sqrt(x**2), x)', sympy: 'Eq(sqrt(x**2), x)',
    domain, freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
  });
  const holds = await refuteWithWitness(claim('REAL'), { x: '2' }, { runner });
  assert.equal(holds.status, 'HOLDS_AT_WITNESS');
  assert.match(holds.establishes, /never establishes the universal claim/);

  // x = -1 cannot refute the positive-real claim, which is true.
  const outside = await refuteWithWitness(claim('POSITIVE_REAL'), { x: '-1' }, { runner });
  assert.equal(outside.status, 'WITNESS_OUTSIDE_DOMAIN');
  assert.match(outside.establishes, /not in the domain/);

  const onPositives = await checkWithSympy(claim('POSITIVE_REAL'), { runner });
  assert.equal(onPositives.status, 'TRUE_ON_STATED_DOMAIN');
});

test('refuting requires a witness', async () => {
  const { refuteWithWitness } = await import('./proof-check.mjs');
  await assert.rejects(
    () => refuteWithWitness({ domain: 'REAL', freeVariables: ['x'] }, {}, { runner: async () => ({}) }),
    /NO_WITNESS/,
  );
});

test('the 53 are REACHABILITY_NOT_ESTABLISHED everywhere they are named', () => {
  const audit = JSON.parse(readFileSync(new URL('./papers/arxiv-2611.38136v2.proof-audit.json', import.meta.url), 'utf8'));
  const layers = JSON.parse(readFileSync(new URL('./papers/arxiv-2611.38136v2.layers.json', import.meta.url), 'utf8'));
  assert.equal(audit.counts.reachabilityNotEstablished, 53);
  assert.ok(!('notReachableFromRoot' in audit.counts), 'the old count name survives');
  assert.equal(audit.statements.filter((s) => s.reachabilityStatus === 'REACHABILITY_NOT_ESTABLISHED').length, 53);
  assert.equal(audit.statements.filter((s) => s.reachabilityStatus === 'REACHABLE_BY_EXPLICIT_REFERENCE').length, 27);
  assert.equal(layers.reachability.reachabilityNotEstablished.length, 53);
  assert.ok(!('unreachableUnderEveryRule' in layers.reachability), 'the overclaiming name survives');
  assert.match(layers.reachability.reachabilityNotEstablishedMeans, /does not assert that they are unreachable/);
  // And the prose must not claim more than the status word.
  for (const doc of ['./papers/arxiv-2611.38136v2.hand-read.md', './papers/arxiv-2611.38136v2.statement-review.md']) {
    const text = readFileSync(new URL(doc, import.meta.url), 'utf8');
    assert.match(text, /REACHABILITY_NOT_ESTABLISHED/, doc);
  }
});

test('the rollback plan covers all four additions and the cache', () => {
  const r = readFileSync(new URL('./ROLLBACK.md', import.meta.url), 'utf8');
  assert.match(r, /What a full rollback must remove/);
  for (const part of ['research-navigation entry', 'README.md', 'ISSUE_TEMPLATE', 'laboratory page']) {
    assert.ok(r.includes(part), `rollback scope omits ${part}`);
  }
  assert.match(r, /cold\s*\n?\s*cache/);
  // Measured, not assumed: a withdrawn page returns 200 here, not 404.
  assert.match(r, /returns \*\*HTTP 200\*\*/);
  assert.match(r, /remove the entry \*\*first\*\*/);
});

test('the release candidate is fixed, hashed, and claims nothing extra', () => {
  const rc = JSON.parse(readFileSync(new URL('./papers/mvl-v1-release-candidate.json', import.meta.url), 'utf8'));
  assert.equal(rc.releaseCandidate, 'PCS-MVL-V1-RC1');
  /* Authorization is asserted in its own test below. What must hold here,
   * whatever the authorization says, is that the paper's status does not
   * move: deploying the laboratory establishes nothing about mathematics. */
  assert.deepEqual(rc.notEstablished, ['RH', 'GRH', 'PROPOSITION_47_1']);
  // Every served asset carries a hash, so what was accepted can be compared
  // to what gets deployed.
  assert.ok(rc.servedAssets.length >= 7);
  for (const a of rc.servedAssets) assert.match(a.sha256, /^[0-9a-f]{64}$/, a.path);
  // The limits must be the real ones, not a shorter list.
  const limits = rc.knownLimits.join(' ');
  for (const must of ['Lean is not installed', 'EXTRACTION_HOLD', 'no visitor can reach it',
    '2,802 carry no domain', '4 have been read', 'VERIFIED_FOR_THIS_BUILD']) {
    assert.ok(limits.includes(must), `the RC omits the limit: ${must}`);
  }
  assert.match(rc.whatAcceptanceWouldMean, /would not mean that arXiv:2611\.38136v2 has been verified/);
  // The record must not pretend to name its own commit.
  assert.ok(!('head' in rc), 'the RC names a HEAD it cannot be accurate about');
  assert.match(rc.describedCommit, /^[0-9a-f]{40}$/);
  assert.match(rc.identityIsTheHashes, /Compare servedAssets\[\]\.sha256, not the commit id/);
  /* The served hashes cover the laboratory, not the whole release: the
   * navigation entry lives in the observatory's index.html and moves without
   * moving any of them. Both identities must be recorded, and the record
   * must say plainly that one does not stand for the other. */
  const surface = rc.deploymentSurface;
  assert.match(surface.warning, /Do not use the seven served hashes alone/);
  assert.match(surface.observatoryChange.path, /^PCS_OBSERVATORY\/index\.html$/);
  assert.match(surface.observatoryChange.entryLine, /data-mathematical-verification-entry/);
  assert.match(surface.observatoryChange.entryLine, /Explore, reproduce, and examine mathematical claims/);
  assert.ok(!/data-solar-target/.test(surface.observatoryChange.entryLine), 'the entry would be treated as a body');
  assert.match(surface.observatoryChange.entryLineSha256, /^[0-9a-f]{64}$/);
  // One line added, nothing removed, against the base.
  assert.match(surface.observatoryChange.diffAgainstBase, /^1\s+0\s+PCS_OBSERVATORY\/index\.html$/);
  assert.ok(!rc.servedAssets.some((a) => a.path === 'PCS_OBSERVATORY/index.html'),
    'the observatory index must not be listed as a served laboratory asset');
  assert.equal(rc.tests.mvl, 175);
  assert.match(rc.tests.scope, /No claim is made about the rest of the repository/);
});

test('the acceptance checklist states what acceptance would not mean', () => {
  const c = readFileSync(new URL('./ACCEPTANCE-CHECKLIST.md', import.meta.url), 'utf8');
  assert.match(c, /does \*\*not\*\* mean arXiv:2611\.38136v2 has been\s*\n?verified/);
  assert.match(c, /0 defects found is not 0 defects/);
  assert.match(c, /The judgement I cannot make for you/);
  // Acceptance and deployment authorization must be asked for separately.
  assert.match(c, /they are two\s*\n?separate decisions/);
  assert.match(c, /Nothing is pushed\s*\n?until you do/);
});

test('the navigation entry describes what the page lets a reader do, and claims nothing more', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const entry = html.match(/<a[^>]*data-mathematical-verification-entry[\s\S]*?<\/a>/);
  assert.ok(entry, 'the research-navigation entry is missing');
  const text = entry[0];
  // Alvin's acceptance decision, 2026-12-18: GPT's wording.
  assert.match(text, /Explore, reproduce, and examine mathematical claims/);
  // GPT's limit on it: no claim of proving or of covering all mathematics.
  for (const overclaim of [/automatically prove/i, /verif(?:y|ies|ied) all/i,
    /proves?\b/i, /all mathematical papers/i, /solves?\b/i]) {
    assert.ok(!overclaim.test(text), `the entry overclaims: ${overclaim}`);
  }
  // The entry and the page it opens must agree on what the thing is called.
  const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.match(page, /<h1 data-i18n="title">PCS Mathematical Verification Laboratory<\/h1>/);
  assert.match(text, /Mathematical Verification/);
});

test('acceptance of the version is recorded without granting deployment', () => {
  const rc = JSON.parse(readFileSync(new URL('./papers/mvl-v1-release-candidate.json', import.meta.url), 'utf8'));
  assert.equal(rc.alvinAcceptance.status, 'ACCEPTED');
  assert.equal(rc.alvinAcceptance.date, '2026-12-19');
  // The two decisions must stay separate in the record itself.
  assert.match(rc.alvinAcceptance.doesNotCover, /two separate decisions, and only the first was given/);

  /* Deployment was authorized afterwards, as its own decision. The record
   * must keep the order visible: acceptance did not carry deployment with
   * it, and authorization does not carry PRODUCTION_FROZEN with it either. */
  assert.equal(rc.deploymentAuthorization, 'GRANTED');
  const auth = rc.deploymentAuthorizationDetail;
  assert.equal(auth.date, '2026-12-19');
  assert.match(auth.precededBy, /a separate decision given first/);
  assert.match(auth.doesNotCover, /^PRODUCTION_FROZEN\./);
  assert.match(auth.doesNotCover, /any major defect or freeze violation stops and rolls back/);

  const record = readFileSync(new URL('./ACCEPTANCE-RECORD.md', import.meta.url), 'utf8');
  assert.match(record, /AUTHORIZED by Alvin, 2026-12-19/);
  assert.match(record, /the push is the\s*\n?\s*deployment/);
  assert.match(record, /0 defects found is not 0 defects/);
  assert.match(record, /does \*\*not\*\* mean arXiv:2611\.38136v2 has been verified/);
  // Accepting the version accepted the limits; it did not fix them.
  assert.match(record, /accepted these as they stand\. None is fixed/);
  for (const limit of ['Lean is not installed', 'PDF import always holds', 'unreachable from',
    'No SymPy check has been run', '4 of the paper', 'Reachability was not established',
    'VERIFIED_FOR_THIS_BUILD']) {
    assert.ok(record.includes(limit), `the acceptance record drops the limit: ${limit}`);
  }
});

test('the production gates are recorded with what they did not establish', () => {
  const g = readFileSync(new URL('./PRODUCTION-GATES.md', import.meta.url), 'utf8');
  assert.match(g, /G08 · privacy, on production — PASS/);
  assert.match(g, /G12 · cache and rollback, on production — PASS/);
  // The beacon went away; the question it raised did not get answered.
  assert.match(g, /Closing the beacon removed the question; it did not answer it/);
  // The fix must be scoped: other pages keep their analytics.
  assert.match(g, /still inject the beacon/);
  assert.match(g, /PRODUCTION_FROZEN. is for Alvin and GPT to declare/);
});

test('the rollback plan no longer claims a withdrawn page 404s', () => {
  const r = readFileSync(new URL('./ROLLBACK.md', import.meta.url), 'utf8');
  assert.ok(!/those URLs 404/.test(r), 'the corrected claim came back');
  assert.match(r, /returns \*\*HTTP 200\*\* with the observatory's redirect page/);
  assert.match(r, /read the body, never the status code/);
  // The ?v= token is a cache-buster, not a server-side selector.
  assert.match(r, /token is a cache-buster only/);
});
