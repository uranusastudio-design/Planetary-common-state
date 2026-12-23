/* PROOF CHECK — two backends, each with its boundary written down.
 *
 * The failure mode this module exists to prevent is a tool reporting a check
 * it did not run. Everything here is built so that the absence of a backend
 * produces BACKEND_NOT_AVAILABLE and never a pass.
 *
 * SymPy answers questions about expressions under stated assumptions. It is
 * not a proof assistant and cannot certify a theorem. A SymPy "True" is a
 * result about the domain and assumptions it was given, and those must travel
 * with it or the answer means nothing.
 *
 * Lean, with mathlib, can check a proof. But "lean compiled" is four or five
 * different claims and conflating them is how a formalisation gets
 * misreported, so LEAN_OUTCOME keeps them apart. Most importantly: a Lean
 * file that compiles may state a theorem that is not the paper's theorem, and
 * it may lean on axioms the paper never granted.
 */

export const BACKEND = Object.freeze({
  SYMPY: {
    id: 'SYMPY',
    canDo: [
      'Decide or simplify an identity or inequality over a stated domain, under stated assumptions.',
      'Produce a counterexample witness for a claim that is false on the stated domain.',
      'Compute symbolically: limits, series, integrals, solutions.',
    ],
    cannotDo: [
      'Certify a theorem. SymPy has no proof object and no kernel; its answer is a computation, not a proof.',
      'Know an assumption that was not declared. An unstated positivity or integrality condition silently changes the answer.',
      'Answer about a domain it was not given. Without a domain it is answering a different question.',
      'Say anything about a statement it could not parse, which includes most research-paper notation.',
    ],
  },
  LEAN: {
    id: 'LEAN',
    canDo: [
      'Check a proof term against a kernel, which is a far stronger guarantee than any computation.',
      'Report exactly which axioms a theorem depends on.',
    ],
    cannotDo: [
      'Tell you that the formal statement is the paper statement. That correspondence is a human judgement and is the usual place a formalisation goes wrong.',
      'Distinguish a complete proof from one closed by sorry, unless the report is read for it.',
      // U8 corrected this line. It used to read "Be installed here. Lean with
      // mathlib is a multi-gigabyte toolchain and is not present in this
      // environment." That became false on 2026-12-22, when Lean 4.35.0 and
      // mathlib 56a00585 were installed for the U8 work -- 7.2 GB of .lake --
      // and five theorems in PcsVerify/PauliB0.lean were kernel-checked. A
      // module that reports kernel-checked theorems while also stating that
      // Lean cannot be installed is not being cautious, it is being incoherent,
      // and a reader cannot tell which half to believe.
      //
      // The caution the old line carried is real and is kept, split into the
      // two claims it was conflating:
      'Be assumed present. Lean with mathlib is a multi-gigabyte toolchain: it is installed in the development environment where this layer is built and tested, and it is NOT present in the deployed Worker, which has no filesystem to put it on. A Lean result therefore comes from a developer machine and a recorded build log, never from a live request.',
      'Be re-run by a reader without the toolchain. Reproducing a Lean result means installing the pinned toolchain and mathlib revision and building; reading the recorded log is taking this laboratory\'s word for it.',
    ],
  },
});

/* The five outcomes GPT required be kept distinct. Collapsing any two of
 * these into "verified" is the misreport. */
export const LEAN_OUTCOME = Object.freeze({
  COMPILED: {
    id: 'COMPILED',
    means: 'The file compiled.',
    establishes: 'that the file is syntactically well formed and elaborated',
    doesNotEstablish: 'that any theorem in it is proved; a file of definitions compiles',
  },
  THEOREM_KERNEL_CHECKED: {
    id: 'THEOREM_KERNEL_CHECKED',
    means: 'A named theorem was accepted by the kernel.',
    establishes: 'that the proof term type-checks against the stated formal proposition',
    doesNotEstablish: 'that the formal proposition says what the paper says',
  },
  PROOF_INCOMPLETE: {
    id: 'PROOF_INCOMPLETE',
    means: 'The proof contains sorry, admit, or an unfilled goal.',
    establishes: 'nothing about the theorem',
    doesNotEstablish: 'anything at all; note that such a file still COMPILES, with a warning',
  },
  EXTRA_AXIOMS: {
    id: 'EXTRA_AXIOMS',
    means: 'The theorem depends on axioms beyond the ambient ones.',
    establishes: 'that the result holds given those axioms',
    doesNotEstablish: 'that it holds unconditionally; an added axiom may be false or may be the thing to be proved',
  },
  PAPER_CORRESPONDENCE: {
    id: 'PAPER_CORRESPONDENCE',
    means: 'Whether the formal statement matches the paper statement.',
    establishes: 'nothing on its own — this is recorded by a named human reader, never by a tool',
    doesNotEstablish: 'anything automatically. A formalisation of the wrong statement checks perfectly.',
    machineWritable: false,
  },
});

export const CHECK_STATUS = Object.freeze({
  BACKEND_NOT_AVAILABLE: 'BACKEND_NOT_AVAILABLE',
  CONTRACT_REFUSED: 'CONTRACT_REFUSED',
  NOT_PARSED: 'NOT_PARSED',
  TRUE_ON_STATED_DOMAIN: 'TRUE_ON_STATED_DOMAIN',
  FALSE_WITH_WITNESS: 'FALSE_WITH_WITNESS',
  FALSE_ON_STATED_DOMAIN: 'FALSE_ON_STATED_DOMAIN',
  UNDECIDED: 'UNDECIDED',
  FALSE_AT_WITNESS: 'FALSE_AT_WITNESS',
  HOLDS_AT_WITNESS: 'HOLDS_AT_WITNESS',
  WITNESS_OUTSIDE_DOMAIN: 'WITNESS_OUTSIDE_DOMAIN',
  UNDEFINED_IN_STATED_DOMAIN: 'UNDEFINED_IN_STATED_DOMAIN',
  DOMAIN_NOT_ESTABLISHED: 'DOMAIN_NOT_ESTABLISHED',
  BUDGET_EXHAUSTED: 'BUDGET_EXHAUSTED',
  SEMANTICS_NOT_ESTABLISHED: 'SEMANTICS_NOT_ESTABLISHED',
});

/* The three statuses U1 added, and why each is its own answer rather than a
 * shade of an existing one. Ruled by GPT, 2026-12-20.
 *
 * Before U1 the backend had one way to say "the relation reduced to True",
 * and it said it whether or not the expression was defined where the claim
 * was made. Proven-undefined and not-yet-determined were both invisible.
 *
 * BUDGET_EXHAUSTED was named by U1 and left empty on purpose, so that U2
 * would add a mechanism to a settled contract rather than inventing a
 * contract and a mechanism at once. U2 filled it in: see `sympy-runner.mjs`
 * for the half the child cannot enforce on itself.
 */
export const DOMAIN_STATUS_MEANING = Object.freeze({
  UNDEFINED_IN_STATED_DOMAIN:
    'A point of the declared domain was PROVEN to leave a sub-expression undefined. The claim is not true on the domain it was stated over, whatever simplify returned after cancelling the exclusion away.',
  DOMAIN_NOT_ESTABLISHED:
    'The valid common domain could not be established. This is not a defect and not a clean bill of health: it is unknown. An undetermined exclusion set is not an empty one.',
  BUDGET_EXHAUSTED:
    'An execution budget ran out before a mathematical conclusion was reached. It establishes neither that the claim holds nor that it fails. U2 built the mechanism: the child carries its own wall clock and ends itself cleanly, and the parent measures the child RSS and kills it. Where the platform holds a memory limit inside the child as well, a refused allocation ends the run the same way.',
  FALSE_ON_STATED_DOMAIN:
    'that the claim fails at EVERY point of a non-empty declared domain, on complete '
    + 'symbolic evidence, or that it is a closed statement decided exactly. The `scope` '
    + 'field says which. A FINITE SAMPLE OF THE DOMAIN NEVER ESTABLISHES THIS: sampling '
    + 'gives `for all x in S, not P(x)` for some subset S, and this status asserts it for '
    + 'all of D, which is a different statement whenever S is not D. This is also NARROWER '
    + 'than "the claim is false": `not for all x, P(x)` and `for all x, not P(x)` are '
    + 'different facts, and Eq(x**2, 1) is the first without being the second - it holds '
    + 'at x = 1 and x = -1. A claim refuted somewhere carries FALSE_WITH_WITNESS and the '
    + 'point; a claim whose witness was merely not found, or whose only evidence is a '
    + 'sample, stays UNDECIDED, because finding no counterexample is not finding that '
    + 'none satisfies the claim.',
  SEMANTICS_NOT_ESTABLISHED:
    'The source text could not be read as a definite mathematical statement, so no verdict would be a verdict about the author\'s claim. U3 added this after C09: an undeclared f(x) was parsed as the product f*x, and Eq collapsed the two now-identical sides to the Boolean True at parse time, so the engine affirmed a statement nobody made. It outranks every other status, refutation included: being unable to say WHAT was claimed comes before deciding whether it holds.',
});

/* UNDECIDED and "undecidable" are different claims, and conflating them is
 * the error this distinction exists to prevent. sqrt(x^2) = x comes back
 * UNDECIDED on the reals because simplify did not finish, not because the
 * question has no answer: it is plainly false at x = -1. A backend that
 * cannot decide a claim can still be handed a point and asked whether the
 * claim survives there. */
export const UNDECIDED_IS_NOT_UNDECIDABLE =
  'UNDECIDED means the symbolic backend did not complete a decision. It is not a statement that the mathematics is undecidable, and it must never be read as one. An exact witness can settle a claim the backend left open.';

/** Every result says which backend answered and what that backend cannot do.
 *  A consumer that drops the boundary is at least dropping it visibly. */
function result(status, backend, extra = {}) {
  return Object.freeze({
    status,
    backend: backend?.id ?? null,
    backendCannotDo: backend?.cannotDo ?? null,
    isProof: false,
    isProofMeans:
      'No status this module can return is a proof. SYMPY computes; LEAN, when present, checks a formal statement that a human must still match to the paper.',
    ...extra,
  });
}

/* SymPy adapter. Runs the real thing when it is present, and says so plainly
 * when it is not. The assumptions and the domain are passed through to SymPy
 * rather than dropped, because dropping them changes the question. */
export async function checkWithSympy(formula, { python = null, runner = null } = {}) {
  if (!python && !runner) {
    return result(CHECK_STATUS.BACKEND_NOT_AVAILABLE, BACKEND.SYMPY, {
      reason: 'No SymPy interpreter was provided. Nothing was run, and nothing is claimed.',
    });
  }
  let contract;
  try {
    const { assertCheckable } = await import('./formulas.mjs');
    assertCheckable(formula);
    contract = 'SATISFIED';
  } catch (error) {
    return result(CHECK_STATUS.CONTRACT_REFUSED, BACKEND.SYMPY, {
      reason: error.message,
      code: error.code,
    });
  }
  const payload = {
    expression: formula.sympy ?? formula.latex,
    relation: formula.relation ?? null,
    domain: formula.domain,
    assumptions: formula.assumptions ?? {},
    freeVariables: formula.freeVariables,
    // U3. What the claim declares its own functions to be: {name: arity} or
    // {name: null} when the arity is not stated. A function declared here is
    // bound as an abstract SymPy Function with NO assumed properties - the
    // claim said it is a function, and nothing more is read into it.
    declaredFunctions: formula.declaredFunctions ?? {},
  };
  const raw = await runner(payload);
  return result(raw.status, BACKEND.SYMPY, {
    contract,
    domainUsed: formula.domain,
    assumptionsUsed: payload.assumptions,
    assumptionsNote:
      'The answer is relative to exactly these assumptions and this domain. Quoted without them it is not a result.',
    witness: raw.witness ?? null,
    detail: raw.detail ?? null,
    // U3. The transformation record: the text as written, what it parsed
    // to, and the role given to every name in it. A reader handed only the
    // parsed form cannot tell whether the mathematics survived the parse.
    semantics: raw.semantics ?? null,
    parameters: raw.parameters ?? null,
    // P0-C. Whether the point offered is a point at all: a free symbol of
    // the parsed statement, with both sides defined there. Candidate
    // 11e08349 offered a bound integration variable as a counterexample.
    witnessLegitimacy: raw.witnessLegitimacy ?? null,
    // The relation head as the author wrote it, the exact value of each
    // side at the point, and the test that was applied to them. A reader
    // checking a counterexample by hand needs all three.
    relationHead: raw.relationHead ?? null,
    sides: raw.sides ?? null,
    evidence: raw.evidence ?? null,
    scope: raw.scope ?? null,
    offeredWitness: raw.offeredWitness ?? null,
    samplingIsNotAProof: raw.samplingIsNotAProof ?? null,
    // The four-domain record, kept whatever the verdict. A reader who wants
    // to know WHY a claim was not called true needs the exclusion set, not
    // just the status word.
    domainAnalysis: raw.domain ?? null,
    // U2. `basis` says which kind of evidence produced the status: simplify
    // deciding it, an exact candidate, or an empty negation solution set are
    // three different things and a reader must be able to tell them apart.
    basis: raw.basis ?? null,
    solutionSet: raw.solutionSet ?? null,
    simplifyReturned: raw.simplifyReturned ?? null,
    establishes: raw.establishes ?? null,
    // Exhaustion reporting. `reason` and `stage` are present only when a
    // budget ended the run; `budget` and `resources` are always present so
    // that what a check cost is recorded even when it cost little.
    reason: raw.reason ?? null,
    stage: raw.stage ?? null,
    budget: raw.budget ?? null,
    resources: raw.resources ?? null,
  });
}

/** Refute a universal claim at one exact point.
 *
 * Deliberately separate from checkWithSympy. Deciding a claim and testing a
 * point are different questions with different costs, and keeping them apart
 * stops a cheap point test from being reported as a decision.
 *
 * A witness that holds is recorded as HOLDS_AT_WITNESS and establishes
 * nothing: one satisfying point never confirms a universal claim.
 */
export async function refuteWithWitness(formula, witness, { runner = null } = {}) {
  if (!runner) {
    return result(CHECK_STATUS.BACKEND_NOT_AVAILABLE, BACKEND.SYMPY, {
      reason: 'No SymPy interpreter was provided. Nothing was run, and nothing is claimed.',
    });
  }
  if (!witness || Object.keys(witness).length === 0) {
    throw new Error('NO_WITNESS: refuting a claim requires a point to refute it at.');
  }
  const raw = await runner({
    mode: 'WITNESS',
    expression: formula.sympy ?? formula.latex,
    domain: formula.domain,
    assumptions: formula.assumptions ?? {},
    freeVariables: formula.freeVariables,
    // U3. What the claim declares its own functions to be: {name: arity} or
    // {name: null} when the arity is not stated. A function declared here is
    // bound as an abstract SymPy Function with NO assumed properties - the
    // claim said it is a function, and nothing more is read into it.
    declaredFunctions: formula.declaredFunctions ?? {},
    witness,
  });
  const establishes = {
    FALSE_AT_WITNESS: 'that the universal claim is false, because it fails at this exact point',
    HOLDS_AT_WITNESS: 'nothing. One point that satisfies a claim never establishes the universal claim.',
    WITNESS_OUTSIDE_DOMAIN: 'nothing. The point is not in the domain the claim was made over, so it cannot refute it.',
    UNDECIDED: 'nothing. Substitution did not reduce to a truth value.',
    UNDEFINED_IN_STATED_DOMAIN: 'that the claim has an undefined point inside the domain it was stated over. An undefined side is not a value, so it neither satisfies nor fails the relation.',
    NOT_PARSED: 'nothing.',
    FALSE_ON_STATED_DOMAIN: 'that the claim is false on the stated domain, on the recorded basis, with no witness point offered. Never established by a finite sample of the domain.',
    SEMANTICS_NOT_ESTABLISHED: 'nothing. The statement could not be read as a definite mathematical claim, so substituting a point into it refutes nothing about the author claim, however exact the substitution is.',
  }[raw.status] ?? 'nothing.';
  return result(raw.status, BACKEND.SYMPY, {
    witness: raw.witness ?? witness,
    sides: raw.sides ?? null,
    undefinedSides: raw.undefinedSides ?? null,
    domainUsed: formula.domain,
    establishes,
    detail: raw.detail ?? null,
    // U3. The transformation record: the text as written, what it parsed
    // to, and the role given to every name in it. A reader handed only the
    // parsed form cannot tell whether the mathematics survived the parse.
    reason: raw.reason ?? null,
    semantics: raw.semantics ?? null,
    parameters: raw.parameters ?? null,
    // P0-C. Whether the point offered is a point at all: a free symbol of
    // the parsed statement, with both sides defined there. Candidate
    // 11e08349 offered a bound integration variable as a counterexample.
    witnessLegitimacy: raw.witnessLegitimacy ?? null,
    // The relation head as the author wrote it, the exact value of each
    // side at the point, and the test that was applied to them. A reader
    // checking a counterexample by hand needs all three.
    relationHead: raw.relationHead ?? null,
    evidence: raw.evidence ?? null,
    scope: raw.scope ?? null,
    offeredWitness: raw.offeredWitness ?? null,
    samplingIsNotAProof: raw.samplingIsNotAProof ?? null,
    undecidedIsNotUndecidable: UNDECIDED_IS_NOT_UNDECIDABLE,
  });
}

/** Lean adapter. Not installed here; it reports that and stops. */
export function checkWithLean({ leanToolchain = null } = {}) {
  if (!leanToolchain) {
    return result(CHECK_STATUS.BACKEND_NOT_AVAILABLE, BACKEND.LEAN, {
      reason: 'No Lean toolchain is present in this environment. No file was compiled and no theorem was checked.',
      outcomesThatWouldBeReported: Object.keys(LEAN_OUTCOME),
    });
  }
  throw new Error('NOT_IMPLEMENTED: a Lean run must report every LEAN_OUTCOME separately; no partial implementation is offered.');
}

/** Read a Lean axiom/sorry report into the five outcomes, keeping them apart. */
export function interpretLeanReport({ compiled, theoremChecked, sorries = [], axioms = [], ambientAxioms = ['propext', 'Classical.choice', 'Quot.sound'] }) {
  const extra = axioms.filter((a) => !ambientAxioms.includes(a));
  const outcomes = [];
  if (compiled) outcomes.push(LEAN_OUTCOME.COMPILED.id);
  if (sorries.length) outcomes.push(LEAN_OUTCOME.PROOF_INCOMPLETE.id);
  // A theorem closed by sorry must never be reported as kernel-checked, even
  // though such a file compiles.
  if (theoremChecked && !sorries.length) outcomes.push(LEAN_OUTCOME.THEOREM_KERNEL_CHECKED.id);
  if (extra.length) outcomes.push(LEAN_OUTCOME.EXTRA_AXIOMS.id);
  return Object.freeze({
    outcomes,
    extraAxioms: extra,
    sorries,
    paperCorrespondence: 'NOT_ASSESSED',
    paperCorrespondenceMeans: LEAN_OUTCOME.PAPER_CORRESPONDENCE.establishes,
    verifiedShorthandIsForbidden:
      'There is no single "verified" field. A caller that wants one must choose which of these outcomes it means and say so.',
  });
}
