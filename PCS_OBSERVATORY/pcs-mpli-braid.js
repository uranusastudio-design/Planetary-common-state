/**
 * MPLI · braid algebraic verification layer (Jaffe–Liu)
 *
 * What is verified here, exactly, with q-exponents modulo d (no floats):
 * the 2-string braid action stated algebraically in Jaffe–Liu–
 * Wozniakowski, Holographic Software for Quantum Networks,
 * Sci. China Math. 61 (2018) 593-626, §3.8:
 *
 *     b_m |k, l> = q^(m*k*l) |l, k>,   m in Z_d,  q = exp(2*pi*i/d),
 *
 * with the positive braid b_{-1}, the negative braid b_1, and the
 * interpolation b_0 (the swap, b_0^2 = I).
 *
 * Checked as exact monomial operators (permutation + q-exponent per
 * basis state): Reidemeister II (b_m after b_{-m} is the identity,
 * i.e. inverse = adjoint), Reidemeister III / Yang–Baxter on three
 * qudits, unitarity, and b_0 = SWAP.
 *
 * Figure verification (2026-12-16): the 1-string braid figures
 * (Planar Para Algebras arXiv:1602.02662 Eqs. VIII.1-VIII.4, p.33,
 * Reidemeister I p.34; Holographic Eqs. 3.48-3.51, p.20,
 * Eqs. 3.55-3.56, p.21) were rendered at 300 dpi and read figure
 * by figure. Crossing type, strand labels and the Reidemeister I
 * omega sign assignment agree across both papers; see
 * BRAID_FIGURE_VERIFICATION below. One coefficient discrepancy is
 * recorded, not smoothed over. The Gauss sum omega is only checked
 * numerically below and is labelled as such. Figure verification
 * does not by itself make the BRAID rewrite rule applicable in the
 * B0 operator-word language, which has no braid token or diagram
 * drawing yet; that remaining block is stated in pcs-mpli-rules.js.
 */

const freeze = (o) => Object.freeze(o);
const mod = (a, d) => ((a % d) + d) % d;

function requireD(d) {
  if (!Number.isInteger(d) || d < 2) {
    throw new Error(`braid qudit dimension needs an integer d >= 2 · got ${d}`);
  }
  return d;
}

/**
 * A monomial operator on n qudits: each basis tuple maps to one basis
 * tuple times q^(exponent). Represented exactly: perm[i] is the output
 * basis index for input index i, exp[i] the q-exponent modulo d.
 * Basis index is the tuple read in base d, first qudit most significant.
 */
function monomial(d, n, perm, exp) {
  return freeze({
    kind: "MONOMIAL_OPERATOR", d, n,
    perm: freeze(perm.slice()), exp: freeze(exp.map((e) => mod(e, d))),
  });
}

export function identityOperator(d, n) {
  requireD(d);
  const size = d ** n;
  return monomial(d, n,
    Array.from({ length: size }, (_, i) => i),
    Array.from({ length: size }, () => 0));
}

const tupleOf = (d, n, index) => {
  const t = [];
  for (let s = n - 1; s >= 0; s -= 1) t.push(Math.floor(index / d ** s) % d);
  return t;
};
const indexOf = (d, tuple) => tuple.reduce((acc, k) => acc * d + k, 0);

/**
 * Generic adjacent-strand monomial braid with a caller-supplied phase
 * exponent function phaseExp(k, l). Exported so tests can plant a wrong
 * phase law and confirm the Yang–Baxter check actually detects it —
 * a check that cannot fail is not a verification.
 */
export function adjacentBraid(d, n, strand, phaseExp) {
  requireD(d);
  if (!Number.isInteger(n) || n < 2) throw new Error(`braid needs at least 2 strands · got ${n}`);
  if (!Number.isInteger(strand) || strand < 0 || strand > n - 2) {
    throw new Error(`strand must be in 0..${n - 2} · got ${strand}`);
  }
  const size = d ** n;
  const perm = new Array(size);
  const exp = new Array(size);
  for (let i = 0; i < size; i += 1) {
    const t = tupleOf(d, n, i);
    const k = t[strand];
    const l = t[strand + 1];
    t[strand] = l;
    t[strand + 1] = k;
    perm[i] = indexOf(d, t);
    exp[i] = phaseExp(k, l);
  }
  return monomial(d, n, perm, exp);
}

/** The §3.8 two-string braid b_m, placed on adjacent strands of n qudits. */
export function twoStringBraid(d, m, { n = 2, strand = 0 } = {}) {
  requireD(d);
  if (!Number.isInteger(m)) throw new Error(`braid index m must be an integer in Z_${d} · got ${m}`);
  const mm = mod(m, d);
  const op = adjacentBraid(d, n, strand, (k, l) => mm * k * l);
  return freeze({
    ...op,
    kind: "TWO_STRING_BRAID",
    m: mm,
    role: mm === mod(-1, d) ? "positive braid b_{-1} (§3.8)"
      : mm === 1 ? "negative braid b_1 (§3.8)"
        : mm === 0 ? "interpolation b_0 = SWAP (§3.8)" : `b_${mm}`,
    source: "Jaffe–Liu–Wozniakowski, Sci. China Math. 61 (2018), §3.8: b_m|k,l> = q^(mkl)|l,k>",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}

/** Composition: apply `first`, then `second`. Exact. */
export function compose(second, first) {
  if (second.d !== first.d || second.n !== first.n) {
    throw new Error("operators on different spaces do not compose");
  }
  const size = second.d ** second.n;
  const perm = new Array(size);
  const exp = new Array(size);
  for (let i = 0; i < size; i += 1) {
    const mid = first.perm[i];
    perm[i] = second.perm[mid];
    exp[i] = first.exp[i] + second.exp[mid];
  }
  return monomial(second.d, second.n, perm, exp);
}

export const operatorEqual = (a, b) =>
  a.d === b.d && a.n === b.n
  && a.perm.every((p, i) => p === b.perm[i])
  && a.exp.every((e, i) => e === b.exp[i]);

/** Adjoint of a monomial operator: inverse permutation, negated phases. */
export function adjoint(op) {
  const size = op.d ** op.n;
  const perm = new Array(size);
  const exp = new Array(size);
  for (let i = 0; i < size; i += 1) {
    perm[op.perm[i]] = i;
    exp[op.perm[i]] = -op.exp[i];
  }
  return monomial(op.d, op.n, perm, exp);
}

/**
 * Exact verification bundle for one (d, m). Every entry is an exact
 * q-exponent equality over all basis states, not a sample.
 */
export function verifyTwoStringBraid(d, m) {
  requireD(d);
  const b = twoStringBraid(d, m);
  const bInv = twoStringBraid(d, -m);
  const id2 = identityOperator(d, 2);
  const b12 = twoStringBraid(d, m, { n: 3, strand: 0 });
  const b23 = twoStringBraid(d, m, { n: 3, strand: 1 });
  const lhs = compose(b12, compose(b23, b12));
  const rhs = compose(b23, compose(b12, b23));
  return freeze({
    kind: "BRAID_ALGEBRAIC_VERIFICATION",
    d, m: mod(m, d),
    // Reidemeister II, Eq. 3.57 / VIII.9 at the algebraic level:
    reidemeisterII: operatorEqual(compose(bInv, b), id2)
      && operatorEqual(compose(b, bInv), id2),
    // Inverse equals adjoint (unitarity of a monomial operator):
    unitary: operatorEqual(adjoint(b), bInv),
    // Reidemeister III / Yang–Baxter, Eq. 3.58, on three qudits:
    yangBaxter: operatorEqual(lhs, rhs),
    // b_m^2 is diagonal with phase q^(2mkl); it is the identity only
    // when 2mkl = 0 mod d for all k, l. Recorded, not assumed:
    squareIsIdentity: operatorEqual(compose(b, b), id2),
    method: "exact monomial-operator equality, q-exponents mod d, all basis states",
    figureVerification: "FIGURE_VERIFIED 2026-12-16 — VIII.1-VIII.4 / 3.48-3.51 crossing, strand labels and Reidemeister I omega sign read figure by figure (see BRAID_FIGURE_VERIFICATION); coefficient discrepancy VIII.4 vs 3.48 recorded",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}

/**
 * omega = (1/sqrt(d)) * sum_j zeta^(j^2), arXiv:1602.02662 Eq. II.4,
 * with zeta per Eq. II.3 (odd d: zeta = -exp(pi*i/d); even d: a chosen
 * sign, here +exp(pi*i/d)). Proposition 2.15 states |omega| = 1.
 * This is a floating-point sanity check only — labelled numeric,
 * never exact, and it does not verify which Reidemeister I figure
 * carries omega^{1/2} versus omega^{-1/2}.
 */
export function gaussOmegaNumeric(d) {
  requireD(d);
  const zetaAngle = d % 2 === 1 ? Math.PI + Math.PI / d : Math.PI / d;
  let re = 0;
  let im = 0;
  for (let j = 0; j < d; j += 1) {
    const a = zetaAngle * j * j;
    re += Math.cos(a);
    im += Math.sin(a);
  }
  re /= Math.sqrt(d);
  im /= Math.sqrt(d);
  return freeze({
    kind: "GAUSS_OMEGA_NUMERIC",
    d, re, im, abs: Math.hypot(re, im),
    exact: false,
    note: "numeric check of |omega|=1 (Prop. 2.15); Reidemeister I figure sign assignment verified 2026-12-16 (see BRAID_FIGURE_VERIFICATION)",
    source: "Jaffe–Liu, arXiv:1602.02662, Eqs. II.3–II.4, Proposition 2.15",
  });
}

/**
 * Figure-by-figure verification record, 2026-12-16.
 * Rendered sources (local copies): sources/ppa.pdf pp.33-34,
 * sources/holographic.pdf pp.20-21, 300 dpi, crossings enlarged.
 * Crossing named by the continuous (over) strand direction.
 */
export const BRAID_FIGURE_VERIFICATION = freeze({
  kind: "BRAID_FIGURE_VERIFICATION",
  status: "FIGURE_VERIFIED",
  verifiedOn: "2026-12-16",
  method: "rendered PDF pages at 300 dpi; enlarged each crossing; read over-strand continuity, strand labels, coefficients and Reidemeister I kinks in both papers",
  crossings: freeze([
    freeze({ eq: "VIII.1/VIII.2 (ppa p.33)", overStrand: "BACKSLASH_OVER_SLASH", omegaExponent: "+1/2", zetaExponent: "-i^2", strandLabels: "left i, right -i" }),
    freeze({ eq: "VIII.3 (ppa p.33)", overStrand: "SLASH_OVER_BACKSLASH", omegaExponent: "-1/2", zetaExponent: null, strandLabels: "left i (top), right -i (bottom)" }),
    freeze({ eq: "VIII.4 (ppa p.33, as printed)", overStrand: "SLASH_OVER_BACKSLASH", omegaExponent: "+1/2", zetaExponent: "+i^2", strandLabels: "left i, right -i" }),
    freeze({ eq: "3.48 b_+ (holographic p.20)", overStrand: "SLASH_OVER_BACKSLASH", omegaExponent: "-1/2", zetaExponent: "+k^2", strandLabels: "left k, right -k" }),
    freeze({ eq: "3.49 b_- (holographic p.20)", overStrand: "BACKSLASH_OVER_SLASH", omegaExponent: "+1/2", zetaExponent: "-k^2", strandLabels: "left k, right -k" }),
    freeze({ eq: "3.50 (holographic p.20, cup/cap form)", overStrand: "SLASH_OVER_BACKSLASH", omegaExponent: "+1/2", zetaExponent: "-k^2", strandLabels: "cup -k, cap k" }),
    freeze({ eq: "3.51 (holographic p.20, cup/cap form)", overStrand: "BACKSLASH_OVER_SLASH", omegaExponent: "-1/2", zetaExponent: "+k^2", strandLabels: "cup -k, cap k" }),
  ]),
  reidemeisterI: freeze([
    freeze({ eq: "ppa p.34 left; holographic 3.56", kinkOverStrand: "BACKSLASH_OVER_SLASH", factor: "omega^{+1/2}" }),
    freeze({ eq: "ppa p.34 right; holographic 3.55", kinkOverStrand: "SLASH_OVER_BACKSLASH", factor: "omega^{-1/2}" }),
  ]),
  agreement: "crossing type, strand labels (i/-i, k/-k, cup -k / cap k) and Reidemeister I sign assignment agree across both papers; cup/cap forms 3.50-3.51 draw the opposite crossing direction to the vertical-strand form with the same formula, consistent with the pi/2 rotation behaviour (VIII.6-VIII.8)",
  discrepancy: "PARTIAL coefficient: slash-over-backslash vertical form printed omega^{+1/2} zeta^{+i^2} in VIII.4 but omega^{-1/2} zeta^{+k^2} in 3.48 (factor omega apart); recorded as printed in both, not adjudicated here",
  remainingBlock: "BRAID rewrite rule still not applicable in B0 operator-word language (no braid token / diagram drawing); figure block removed, applicability block remains",
  isProvenEquivalence: false,
  isJaffeLiuVerified: false,
});
