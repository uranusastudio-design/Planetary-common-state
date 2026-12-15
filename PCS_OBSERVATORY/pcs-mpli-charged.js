/**
 * MPLI · B1 alignment layer — charged strings (Jaffe–Liu)
 *
 * Source: A. Jaffe and Z. Liu, Planar Para Algebras, Reflection Positivity,
 * arXiv:1602.02662, Definition 2.3(iv)-(v) and §2.4-2.6.
 *
 * The grading group is Z_N with bicharacter chi(j, k) = q^(j*k),
 * q = exp(2*pi*i/N). Para isotopy: exchanging a g-graded box past an
 * h-graded box multiplies by chi(g, h). Clockwise 2*pi rotation of a
 * g-graded box multiplies by chi(g, g).
 *
 * Phases are kept exact as exponents of q modulo N — no floating point.
 * N = 2 must reduce to the B0 Pauli fact ZX = -XZ (phase q^1 = -1).
 */

const freeze = (o) => Object.freeze(o);

function requireN(N) {
  if (!Number.isInteger(N) || N < 2) {
    throw new Error(`charged-string grading needs an integer N >= 2 · got ${N}`);
  }
  return N;
}

const mod = (a, N) => ((a % N) + N) % N;

function requireCharge(N, g, name) {
  if (!Number.isInteger(g)) {
    throw new Error(`charge ${name} must be an integer in Z_${N} · got ${g}`);
  }
  return mod(g, N);
}

/** A phase q^e, exact, e taken modulo N. */
export function phase(N, exponent) {
  requireN(N);
  if (!Number.isInteger(exponent)) throw new Error(`phase exponent must be an integer · got ${exponent}`);
  return freeze({ kind: "CHARGED_PHASE", N, exponent: mod(exponent, N) });
}

export const phaseEqual = (a, b) => a.N === b.N && a.exponent === b.exponent;
export const phaseMul = (a, b) => {
  if (a.N !== b.N) throw new Error("phases from different grading groups do not multiply");
  return phase(a.N, a.exponent + b.exponent);
};

/** chi(g, h) = q^(g*h), the bicharacter of Definition 2.3. */
export function bicharacter(N, g, h) {
  requireN(N);
  return phase(N, requireCharge(N, g, "g") * requireCharge(N, h, "h"));
}

/**
 * Para isotopy, Definition 2.3(iv): moving a g-graded box past an
 * h-graded box (the two vertical orders of the graded tensor product)
 * differs by chi(g, h):  x (x)+ y = chi(|x|, |y|) x (x)- y.
 */
export function paraIsotopyPhase(N, g, h) {
  return freeze({
    kind: "PARA_ISOTOPY",
    N: requireN(N),
    g: requireCharge(N, g, "g"),
    h: requireCharge(N, h, "h"),
    phase: bicharacter(N, g, h),
    relation: "x ⊗+ y = chi(|x|,|y|) · x ⊗− y",
    source: "Jaffe–Liu, arXiv:1602.02662, Definition 2.3(iv)",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}

/** Rotation, Definition 2.3(v): clockwise 2*pi rotation gives chi(g, g). */
export function rotationPhase(N, g) {
  return freeze({
    kind: "CHARGED_ROTATION",
    N: requireN(N),
    g: requireCharge(N, g, "g"),
    phase: bicharacter(N, g, g),
    source: "Jaffe–Liu, arXiv:1602.02662, Definition 2.3(v)",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}

export function chargedScope() {
  return freeze({
    kind: "CHARGED_STRING_SCOPE",
    line: "B1 alignment: charged-string phases exact as q-exponents mod N · "
      + "para isotopy and rotation recorded from arXiv:1602.02662 Definition 2.3 · "
      + "braid figures not yet verified · human acceptance pending",
  });
}

/**
 * String Fourier transform on the zero-graded 2-box space
 * (Proposition 6.2): Fs sends basis element i to
 * (1/sqrt(N)) * sum_j q^(i*j) * basis element j — the discrete
 * Fourier transform on Z_N. Returned as exact q-exponents.
 */
export function stringFourierTransform(N, i) {
  requireN(N);
  const charge = requireCharge(N, i, "i");
  return freeze({
    kind: "STRING_FOURIER_TRANSFORM",
    N,
    input: charge,
    normalization: `1/sqrt(${N})`,
    terms: freeze(Array.from({ length: N }, (_, j) => freeze({
      basis: j,
      phase: phase(N, charge * j),
    }))),
    source: "Jaffe–Liu, arXiv:1602.02662, Proposition 6.2",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}

/**
 * Braid status, §8: parafermion planar para algebras are half-braided
 * (Theorem 8.2, Definition 8.3, Eq. VIII.11). The braid itself is given
 * by a figure (VIII.4); strand labels and Reidemeister I sign were
 * verified figure by figure 2026-12-16 (BRAID_FIGURE_VERIFICATION in
 * pcs-mpli-braid.js). The 2-string braid token layer applies RII/RIII
 * with exact re-checks; 1-string cup/cap remains BLOCKED.
 */
export function braidStatus(N) {
  return freeze({
    kind: "BRAID_STATUS",
    N: requireN(N),
    property: "half-braided",
    status: "FIGURE_VERIFIED_2STRING_TOKEN_APPLICABLE_1STRING_BLOCKED",
    algebraicTwoString: "VERIFIED_EXACT — b_m|k,l>=q^(mkl)|l,k> (Holographic §3.8): Reidemeister II, unitarity, Yang-Baxter exact in pcs-mpli-braid.js (2026-12-16); 1-string figures VIII.1-VIII.4 / 3.48-3.51 and Reidemeister I omega sign FIGURE_VERIFIED 2026-12-16 (BRAID_FIGURE_VERIFICATION); 2-string braid token rules RII/RIII applicable in token layer (applyBraidRule, exact re-check); 1-string cup/cap BLOCKED",
    source: "Jaffe–Liu, arXiv:1602.02662, §8, Theorem 8.2, Definition 8.3",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}
