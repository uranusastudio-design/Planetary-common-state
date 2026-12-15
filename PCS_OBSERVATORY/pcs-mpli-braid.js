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
  remainingBlock: "resolved 2026-12-16 for the 2-string token layer (braidToken/applyBraidRule/renderBraidSvg); 1-string cup/cap forms and VIII.4 coefficient discrepancy remain BLOCKED",
  isProvenEquivalence: false,
  isJaffeLiuVerified: false,
});

/* ------------------------------------------------------------------ *
 * Application layer (2026-12-16): braid tokens in a word language.
 *
 * A token is one adjacent-strand crossing b_m on n qudit strands.
 * A braid word is a sequence of tokens with one (d, n); it evaluates
 * to the exact monomial operator obtained by composing the tokens in
 * order. Two rewrite rules are applicable here, and each application
 * re-checks operator equality exactly before accepting:
 *   JAFFE_LIU.BRAID_RII   b_m then b_-m on one strand pair -> removed
 *   JAFFE_LIU.BRAID_RIII  b_i b_{i+1} b_i -> b_{i+1} b_i b_{i+1} (same m)
 * Drawing follows the figure verification above: b_-1 (positive,
 * Eq. 3.49) draws backslash-over-slash; b_1 (negative, Eq. 3.48)
 * draws slash-over-backslash. Other m are algebraic interpolations
 * (§3.8) and are drawn as a plain crossing labelled with m — no
 * figure in either paper is claimed for them. The 1-string cup/cap
 * forms and the VIII.4 vs 3.48 coefficient discrepancy remain
 * BLOCKED (JAFFE_LIU.BRAID_1STRING in pcs-mpli-rules.js); this layer
 * does not implement the full Jaffe–Liu picture language.
 * ------------------------------------------------------------------ */

export const BRAID_RULE = freeze({
  RII: "JAFFE_LIU.BRAID_RII",
  RIII: "JAFFE_LIU.BRAID_RIII",
});

export function braidToken(d, m, { n = 2, strand = 0 } = {}) {
  const op = twoStringBraid(d, m, { n, strand });
  const mm = op.m;
  const overStrand = mm === mod(-1, d) ? "BACKSLASH_OVER_SLASH"
    : mm === 1 ? "SLASH_OVER_BACKSLASH" : "PLAIN_CROSSING_ALGEBRAIC";
  return freeze({
    kind: "BRAID_TOKEN", d, n, strand, m: mm,
    label: `b_${mm === mod(-1, d) && d > 2 ? -1 : mm}@${strand}`,
    role: op.role, overStrand,
    figureEq: overStrand === "BACKSLASH_OVER_SLASH" ? "3.49 b_- / VIII.1-VIII.2"
      : overStrand === "SLASH_OVER_BACKSLASH" ? "3.48 b_+ (coefficient discrepancy vs VIII.4 recorded)"
        : null,
    isProvenEquivalence: false, isJaffeLiuVerified: false,
  });
}

export const isBraidToken = (t) => Boolean(t) && t.kind === "BRAID_TOKEN";

export function braidWord(tokens) {
  if (!Array.isArray(tokens) || tokens.some((t) => !isBraidToken(t))) {
    throw new TypeError("a braid word is an array of BRAID_TOKENs");
  }
  if (tokens.length > 0) {
    const { d, n } = tokens[0];
    if (tokens.some((t) => t.d !== d || t.n !== n)) {
      throw new TypeError("all tokens in a braid word share one (d, n)");
    }
  }
  return freeze([...tokens]);
}

/** Exact operator of a braid word; the empty word is the identity. */
export function evaluateBraidWord(tokens, { d = null, n = null } = {}) {
  const word = braidWord(tokens);
  if (word.length === 0) {
    if (d === null || n === null) throw new TypeError("empty braid word needs its (d, n) to name the identity");
    return identityOperator(d, n);
  }
  let acc = identityOperator(word[0].d, word[0].n);
  for (const t of word) acc = compose(twoStringBraid(t.d, t.m, { n: t.n, strand: t.strand }), acc);
  return acc;
}

const braidRejected = (ruleId, at, reasonCode, evidence) => freeze({
  kind: "BRAID_TRANSFORMATION_ATTEMPT", operationStatus: "REJECTED",
  ruleId, at, reasonCode, evidence, verdict: null,
  producedNode: false, changedOriginal: false,
  isProvenEquivalence: false, isJaffeLiuVerified: false,
});

/**
 * Apply RII or RIII at position `at`. Accepted only if the exact
 * operators before and after agree on every basis state.
 */
export function applyBraidRule(tokens, ruleId, { at = 0 } = {}) {
  let word;
  try { word = braidWord(tokens); } catch (e) {
    return braidRejected(ruleId, at, "PATTERN_DOES_NOT_MATCH", String(e.message || e));
  }
  if (!Object.values(BRAID_RULE).includes(ruleId)) {
    return braidRejected(ruleId, at, "UNKNOWN_RULE", `${ruleId} is not a braid-token rule`);
  }
  let after = null;
  if (ruleId === BRAID_RULE.RII) {
    const a = word[at]; const b = word[at + 1];
    if (!a || !b || a.strand !== b.strand || mod(a.m + b.m, a.d) !== 0) {
      return braidRejected(ruleId, at, "PATTERN_DOES_NOT_MATCH",
        `RII needs b_m then b_-m on one strand pair at ${at}`);
    }
    after = [...word.slice(0, at), ...word.slice(at + 2)];
  } else {
    const [a, b, c] = [word[at], word[at + 1], word[at + 2]];
    if (!a || !b || !c || a.m !== b.m || b.m !== c.m
      || !(Math.abs(a.strand - b.strand) === 1 && a.strand === c.strand)) {
      return braidRejected(ruleId, at, "PATTERN_DOES_NOT_MATCH",
        `RIII needs b_i b_{i+1} b_i with one m at ${at}`);
    }
    const mk = (strand) => braidToken(a.d, a.m, { n: a.n, strand });
    after = [...word.slice(0, at), mk(b.strand), mk(a.strand), mk(b.strand), ...word.slice(at + 3)];
  }
  const beforeOp = evaluateBraidWord(word);
  const afterOp = after.length
    ? evaluateBraidWord(after) : identityOperator(word[0].d, word[0].n);
  if (!operatorEqual(beforeOp, afterOp)) {
    return braidRejected(ruleId, at, "ALGEBRA_DISAGREES",
      "exact monomial operators before/after differ; rewrite refused");
  }
  return freeze({
    kind: "BRAID_TRANSFORMATION_ATTEMPT", operationStatus: "ACCEPTED",
    ruleId, at, verdict: "RULE_VERIFIED_TRANSFORMATION",
    before: word, after: freeze(after),
    beforeLabels: freeze(word.map((t) => t.label)),
    afterLabels: freeze(after.map((t) => t.label)),
    verificationEvidence: freeze([
      `exact monomial-operator equality over all ${word[0].d ** word[0].n} basis states (d=${word[0].d}, n=${word[0].n})`,
      "source: Holographic §3.8 action; figures 3.48/3.49 FIGURE_VERIFIED 2026-12-16",
    ]),
    producedNode: true, changedOriginal: false,
    isProvenEquivalence: false, isJaffeLiuVerified: false,
  });
}

/** Positions where a braid rule matches (discovery only). */
export function braidMatchPositions(tokens, ruleId) {
  let word;
  try { word = braidWord(tokens); } catch { return freeze([]); }
  const out = [];
  for (let at = 0; at < word.length; at += 1) {
    if (applyBraidRule(word, ruleId, { at }).operationStatus === "ACCEPTED") out.push(at);
  }
  return freeze(out);
}

/**
 * Draw a braid word as SVG text: horizontal strands, one crossing per
 * token, the over strand continuous and the under strand broken by a
 * gap — the over/under reading verified figure by figure. The claim
 * is written inside the picture.
 */
export function renderBraidSvg(tokens, { d = null, n = null } = {}) {
  const word = braidWord(tokens);
  const strands = word.length ? word[0].n : (n ?? 2);
  const dim = word.length ? word[0].d : (d ?? 2);
  const dx = 64; const dy = 34; const padX = 30; const padY = 34;
  const width = Math.max(420, padX * 2 + Math.max(1, word.length) * dx);
  const height = padY * 2 + (strands - 1) * dy + 22;
  const y = (s) => padY + s * dy;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const claim = `BRAID TOKEN WORD · d=${dim} · 2-STRING ACTION §3.8 · NOT THE FULL JAFFE–LIU PICTURE LANGUAGE`;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" class="mpli-braid">`,
    `<title>braid word ${esc(word.map((t) => t.label).join(" ") || "(identity)")}</title>`,
    `<desc>${esc(claim)}</desc>`];
  // strand baselines
  for (let s = 0; s < strands; s += 1) {
    parts.push(`<line x1="0" y1="${y(s)}" x2="${width}" y2="${y(s)}" class="mpli-wire" />`);
    parts.push(`<text x="4" y="${y(s) - 5}" class="mpli-claim">k${s}</text>`);
  }
  word.forEach((t, i) => {
    const x0 = padX + i * dx; const x1 = x0 + dx - 14;
    const yt = y(t.strand); const yb = y(t.strand + 1);
    const xm = (x0 + x1) / 2; const ym = (yt + yb) / 2;
    // In left-to-right drawing, top-left to bottom-right is the
    // backslash strand; bottom-left to top-right is the slash strand.
    const backslash = `M ${x0} ${yt} L ${x1} ${yb}`;
    const slash = `M ${x0} ${yb} L ${x1} ${yt}`;
    const gap = 7;
    const under = (path, over) => over
      ? `<path d="${path}" class="mpli-braid-strand mpli-braid-over" fill="none" />`
      : `<path d="${path}" class="mpli-braid-strand mpli-braid-under" fill="none" stroke-dasharray="${Math.hypot(dx - 14, dy) / 2 - gap} ${gap * 2} 999" />`;
    if (t.overStrand === "BACKSLASH_OVER_SLASH") {
      parts.push(under(slash, false), under(backslash, true));
    } else if (t.overStrand === "SLASH_OVER_BACKSLASH") {
      parts.push(under(backslash, false), under(slash, true));
    } else {
      parts.push(under(backslash, true), under(slash, true));
    }
    parts.push(`<text x="${xm}" y="${ym - dy / 2 - 4}" class="mpli-op" text-anchor="middle" font-size="12">${esc(t.label)}</text>`);
  });
  parts.push(`<text x="${padX}" y="${height - 8}" class="mpli-claim" textLength="${width - padX * 2}" lengthAdjust="spacingAndGlyphs">${esc(claim)}</text>`);
  parts.push("</svg>");
  return parts.join("");
}
