/**
 * MPLI · B0 — Algebra Verification Layer
 *
 * Exact 2x2 complex matrix arithmetic for the qubit Pauli algebra.
 *
 * This layer exists because of one finding in the Step 1 inventory: PCS
 * could not multiply Pauli operators. Every `matrix` in the codebase was
 * page-layout reconstruction, not linear algebra. So the first thing MPLI
 * needs is not a picture — it is arithmetic that a diagram can later be
 * checked against.
 *
 * Exactness: entries are Gaussian integers (a + bi with a, b integers).
 * Every entry of I, X, Y, Z and of any product of them lies in that ring,
 * so B0 needs no floating point and does no rounding. A non-integer input
 * is refused rather than approximated — see `gaussian`.
 *
 * Boundaries in force (GPT's R1–R4, 2026-10-19):
 *   R1 an algebraic verdict here never produces a picture-transformation verdict
 *   R2 PROVEN_EQUIVALENCE is not reachable from a single numeric test
 *   R4 an algebra check never makes a citation verified, and never makes a
 *      deployed UI accepted
 */

const freeze = Object.freeze;

export const MPLI_ALGEBRA_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "ALGEBRA_VERIFICATION_LAYER",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  ring: "Gaussian integers · a + bi, a and b integers",
  usesFloatingPoint: false,
  closure_condition:
    "the five B0 relations are verified by exact multiplication, a relation that omits a "
    + "required sign or phase is refused, and no verdict here crosses into Axis B",
  does_not_imply: freeze([
    "a verified relation is a picture-language rule",
    "a verified relation makes any citation checked",
    "B0 implements the Jaffe–Liu charged-string picture language",
    "passing these tests is a proof of anything beyond these cases",
  ]),
});

/* ------------------------------------------------------------------ *
 * Gaussian integers
 * ------------------------------------------------------------------ */

/**
 * A complex number with integer real and imaginary parts.
 *
 * Refuses anything else. B0's whole claim is exactness, and silently
 * accepting 0.5 would make "exact" a word rather than a property.
 */
export function gaussian(re, im = 0) {
  if (!Number.isInteger(re) || !Number.isInteger(im)) {
    throw new TypeError(
      `B0 arithmetic is exact over the Gaussian integers · ${re} + ${im}i is not one of them · `
      + "a non-integer entry would have to be rounded, and a rounded check is not a verification",
    );
  }
  return freeze({ kind: "GAUSSIAN", re, im });
}

export const C0 = gaussian(0);
export const C1 = gaussian(1);
export const CM1 = gaussian(-1);
export const CI = gaussian(0, 1);
export const CMI = gaussian(0, -1);

/** The four scalars a B0 phase may be. Nothing else counts as a phase here. */
export const PHASE_UNITS = freeze([C1, CI, CM1, CMI]);

export const cAdd = (x, y) => gaussian(x.re + y.re, x.im + y.im);
export const cNeg = (x) => gaussian(-x.re, -x.im);
export const cMul = (x, y) => gaussian(x.re * y.re - x.im * y.im, x.re * y.im + x.im * y.re);
export const cEq = (x, y) => x.re === y.re && x.im === y.im;
export const cIsZero = (x) => x.re === 0 && x.im === 0;

export function cText(x) {
  if (x.im === 0) return String(x.re);
  if (x.re === 0) return x.im === 1 ? "i" : x.im === -1 ? "-i" : `${x.im}i`;
  const sign = x.im < 0 ? "-" : "+";
  const mag = Math.abs(x.im) === 1 ? "i" : `${Math.abs(x.im)}i`;
  return `${x.re}${sign}${mag}`;
}

/* ------------------------------------------------------------------ *
 * 2x2 matrices
 * ------------------------------------------------------------------ */

/** Row-major: [[a, b], [c, d]]. */
export function matrix2(a, b, c, d) {
  return freeze({ kind: "MATRIX2", a, b, c, d });
}

export const mMul = (m, n) => matrix2(
  cAdd(cMul(m.a, n.a), cMul(m.b, n.c)),
  cAdd(cMul(m.a, n.b), cMul(m.b, n.d)),
  cAdd(cMul(m.c, n.a), cMul(m.d, n.c)),
  cAdd(cMul(m.c, n.b), cMul(m.d, n.d)),
);

export const mScale = (s, m) => matrix2(cMul(s, m.a), cMul(s, m.b), cMul(s, m.c), cMul(s, m.d));

/** Strict equality. Entry by entry, no tolerance, because there is nothing to tolerate. */
export const mEq = (m, n) => cEq(m.a, n.a) && cEq(m.b, n.b) && cEq(m.c, n.c) && cEq(m.d, n.d);

export const mIsZero = (m) => [m.a, m.b, m.c, m.d].every(cIsZero);

export function mText(m) {
  return `[[${cText(m.a)}, ${cText(m.b)}], [${cText(m.c)}, ${cText(m.d)}]]`;
}

/** The four operators, written out rather than generated, so a reader can check them. */
export const PAULI = freeze({
  I: matrix2(C1, C0, C0, C1),
  X: matrix2(C0, C1, C1, C0),
  Y: matrix2(C0, CMI, CI, C0),
  Z: matrix2(C1, C0, C0, CM1),
});

/* ------------------------------------------------------------------ *
 * A typed algebraic expression
 * ------------------------------------------------------------------ */

export const TERM = freeze({
  OPERATOR: "OPERATOR",
  SCALAR: "SCALAR",
  PRODUCT: "PRODUCT",
});

export function op(name) {
  if (!Object.hasOwn(PAULI, name)) {
    throw new TypeError(`B0 knows I, X, Y and Z · it does not know ${name}`);
  }
  return freeze({ kind: "TERM", term: TERM.OPERATOR, name });
}

export function scalar(value) {
  return freeze({ kind: "TERM", term: TERM.SCALAR, value });
}

/**
 * An ordered product. Order is kept because the algebra is noncommutative —
 * the whole point of ZX = -XZ is that writing them the other way round is a
 * different matrix.
 */
export function product(...factors) {
  if (factors.length === 0) throw new TypeError("an empty product has no value in B0");
  return freeze({ kind: "TERM", term: TERM.PRODUCT, factors: freeze(factors) });
}

/** Evaluate a term to an exact matrix. */
export function evaluate(term) {
  if (!term || term.kind !== "TERM") throw new TypeError("evaluate needs a B0 term");
  switch (term.term) {
    case TERM.OPERATOR: return PAULI[term.name];
    case TERM.SCALAR: return mScale(term.value, PAULI.I);
    case TERM.PRODUCT:
      return term.factors.reduce((acc, f) => mMul(acc, evaluate(f)), PAULI.I);
    default: throw new TypeError(`unknown term ${term.term}`);
  }
}

/** The expression as a reader would write it, for the evidence record. */
export function termText(term) {
  switch (term.term) {
    case TERM.OPERATOR: return term.name;
    case TERM.SCALAR: return cText(term.value);
    case TERM.PRODUCT: return term.factors.map(termText).join("");
    default: return "?";
  }
}

/* ------------------------------------------------------------------ *
 * Relations
 * ------------------------------------------------------------------ */

export const RELATION_RESULT = freeze({
  STRICT_EQUAL: "STRICT_EQUAL",
  EQUAL_UP_TO_PHASE: "EQUAL_UP_TO_PHASE",
  NOT_EQUAL: "NOT_EQUAL",
});

/**
 * Is there a unit phase s with s * left = right?
 *
 * Returns the phase when there is one. A zero matrix is refused rather than
 * reported as "equal up to phase" to everything, which is true and useless.
 */
export function phaseBetween(left, right) {
  if (mIsZero(left) || mIsZero(right)) {
    return freeze({ found: false, phase: null, reason: "A_ZERO_MATRIX_HAS_NO_PHASE" });
  }
  for (const s of PHASE_UNITS) {
    if (mEq(mScale(s, left), right)) return freeze({ found: true, phase: s, reason: null });
  }
  return freeze({ found: false, phase: null, reason: "NO_UNIT_PHASE_RELATES_THEM" });
}

/**
 * Check a claimed relation between two expressions.
 *
 * `phaseSensitive` is required, not defaulted. A relation that does not say
 * whether a phase matters cannot be checked, and guessing for the caller is
 * how a sign quietly goes missing — which is precisely what B0 is asked to
 * refuse.
 */
export function verifyRelation({ left = null, right = null, claim = null, phaseSensitive = null } = {}) {
  if (!left || !right) throw new TypeError("a relation needs both sides");
  if (typeof phaseSensitive !== "boolean") {
    throw new TypeError(
      "a relation must declare whether it is phase-sensitive · "
      + "an undeclared phase is how a required factor goes missing",
    );
  }
  const L = evaluate(left);
  const R = evaluate(right);
  const strict = mEq(L, R);
  const ph = strict ? freeze({ found: true, phase: C1, reason: null }) : phaseBetween(L, R);

  const result = strict
    ? RELATION_RESULT.STRICT_EQUAL
    : ph.found ? RELATION_RESULT.EQUAL_UP_TO_PHASE : RELATION_RESULT.NOT_EQUAL;

  // A phase-sensitive relation holds only on strict equality. "Equal up to
  // phase" is then a failure that names the factor the claim left out.
  const holds = phaseSensitive ? strict : (strict || ph.found);

  const lines = [
    `${claim || `${termText(left)} = ${termText(right)}`}`,
    `left  ${termText(left)} = ${mText(L)}`,
    `right ${termText(right)} = ${mText(R)}`,
    `result ${result}${ph.found && !strict ? ` · phase ${cText(ph.phase)}` : ""}`,
    `phase-sensitive ${phaseSensitive} · holds ${holds}`,
  ];
  if (phaseSensitive && !strict && ph.found) {
    lines.push(`the claim omits a factor of ${cText(ph.phase)} · as written it does not hold`);
  }

  return freeze({
    kind: "ALGEBRA_RELATION_CHECK",
    claim: claim || `${termText(left)} = ${termText(right)}`,
    result,
    holds,
    phaseSensitive,
    phase: ph.found ? ph.phase : null,
    leftMatrix: L,
    rightMatrix: R,
    exact: true,
    usedFloatingPoint: false,
    // R1: nothing here is a statement about a diagram.
    isPictureRule: false,
    // R4: nothing here checks a citation or accepts a UI.
    verifiesCitation: false,
    isProductionEvidence: false,
    // R2: one passing case is one passing case.
    provesGeneralTheorem: false,
    lines: freeze(lines),
  });
}

/* ------------------------------------------------------------------ *
 * The five B0 relations
 * ------------------------------------------------------------------ */

/**
 * The relations GPT named for B0, with the conventions they rest on.
 *
 * X and Z are written out in `PAULI` above; Y follows the standard
 * convention Y = iXZ, which is stated here rather than assumed, because a
 * different Y convention changes two of these five lines.
 */
export const B0_RELATIONS = freeze([
  freeze({ id: "X2", claim: "X² = I", left: product(op("X"), op("X")), right: op("I"), phaseSensitive: true }),
  freeze({ id: "Z2", claim: "Z² = I", left: product(op("Z"), op("Z")), right: op("I"), phaseSensitive: true }),
  freeze({
    id: "ZX_ANTI", claim: "ZX = -XZ", phaseSensitive: true,
    left: product(op("Z"), op("X")),
    right: product(scalar(CM1), op("X"), op("Z")),
  }),
  freeze({
    id: "Y_DEF", claim: "Y = iXZ", phaseSensitive: true,
    left: op("Y"),
    right: product(scalar(CI), op("X"), op("Z")),
  }),
  freeze({
    id: "XY", claim: "XY = iZ", phaseSensitive: true,
    left: product(op("X"), op("Y")),
    right: product(scalar(CI), op("Z")),
  }),
]);

/** Run all five and return the records. */
export function verifyB0() {
  return freeze(B0_RELATIONS.map((r) => freeze({
    id: r.id,
    ...verifyRelation({ left: r.left, right: r.right, claim: r.claim, phaseSensitive: r.phaseSensitive }),
  })));
}

/**
 * What B0 passing is allowed to be called.
 *
 * Written as a function returning text so a page cannot print the first half
 * without the second.
 */
export function b0Scope() {
  const checks = verifyB0();
  const held = checks.filter((c) => c.holds).length;
  return freeze({
    kind: "B0_SCOPE",
    relations: checks.length,
    held,
    exact: true,
    line: `${held}/${checks.length} B0 relations verified by exact 2x2 complex multiplication · `
      + "this is PCS's first algebraic core and its own test cases · "
      + "it is not the Jaffe–Liu charged-string picture language, and it proves nothing beyond these cases",
  });
}
