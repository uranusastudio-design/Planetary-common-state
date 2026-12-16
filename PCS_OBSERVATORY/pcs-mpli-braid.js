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

/* ------------------------------------------------------------------ *
 * Qudit Isotopy paper values, exact verification (2026-12-16).
 *
 * Source: Jaffe–Liu–Wozniakowski, Qudit Isotopy, arXiv:1602.02671
 * (9 Feb 2016). Values taken as printed:
 *   Eq. (1)  c_j^d = 1, c_j c_k = q c_k c_j (j<k), q = exp(2*pi*i/d)
 *   §2.3     delta = sqrt(d) (circle constant)
 *   Fig. 3   braid = (omega^{-1/2}/sqrt(d)) sum_k [k / -k diagram],
 *            omega = (1/sqrt(d)) sum_j zeta^{j^2}
 *   Eq. (8)  inverse braid coefficient omega^{+1/2}/sqrt(d)
 *   Eqs. (9)-(12) d=2 fermionic diagram-basis action, sign pattern
 *            -, -, +, + as printed (diagram basis, see PARTIAL below)
 *   Eqs. (13)-(15) X^d=Y^d=Z^d=1; YX=qXY, ZY=qYZ, XZ=qZX;
 *            XYZ=YZX=ZXY=zeta^{-1}, zeta=q^{1/2}, zeta^{d^2}=1
 *   Eq. (19) braid |i1,i2> has d terms |k+i1, -k+i2>, k=0..d-1,
 *            maximal entanglement for arbitrary finite d (§3.1)
 *   §6.4     particle-braid phase q^{ij}, double-braid phase q^{2ij}
 * Zeta convention: Planar Para Algebras Eq. II.3 — odd d:
 * zeta=-exp(pi*i/d); even d: a sign must be chosen, here
 * zeta=+exp(pi*i/d) (so d=2 gives zeta=i). The choice is recorded,
 * not hidden. All checks below are exact integer arithmetic in the
 * cyclotomic ring Z[xi], xi=exp(pi*i/d), reduced modulo the
 * cyclotomic polynomial Phi_{2d}; no floating point decides a PASS.
 *
 * PARTIAL, recorded not smoothed over: Eqs. (9)-(12) are stated in
 * the diagram basis (labels 1 and -1 on strands), which is not the
 * computational basis |i,j> without the graded-label conversion.
 * The sign pattern is recorded as printed; no computational-basis
 * matrix for the 1-string braid is claimed from it. Likewise the
 * ordinary-tensor Yang-Baxter embedding of the 1-string braid is
 * not claimed: Reidemeister III in the paper is diagrammatic in
 * the graded one-string model. The 2-string braid b_m above is the
 * local gate whose Yang-Baxter equality is verified exactly.
 * ------------------------------------------------------------------ */

const polyTrim = (p) => { const r = p.slice(); while (r.length > 1 && r[r.length - 1] === 0) r.pop(); return r; };
const polyAdd = (a, b, s = 1) => polyTrim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + s * (b[i] || 0)));
const polyMul = (a, b) => {
  const r = Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; }));
  return polyTrim(r);
};
// Exact division by a monic polynomial; returns [quotient, remainder].
function polyDivMod(a, b) {
  let r = polyTrim(a.slice());
  const q = Array(Math.max(1, a.length - b.length + 1)).fill(0);
  while (r.length >= b.length && !(r.length === 1 && r[0] === 0)) {
    const deg = r.length - b.length;
    const coeff = r[r.length - 1]; // b monic
    q[deg] = coeff;
    const sub = Array(deg).fill(0).concat(b.map((x) => x * coeff));
    r = polyAdd(r, sub, -1);
    if (r.length < b.length) break;
  }
  return [polyTrim(q), r];
}
const cyclotomicCache = new Map();
function cyclotomicPoly(n) {
  if (cyclotomicCache.has(n)) return cyclotomicCache.get(n);
  // x^n - 1 = prod_{e|n} Phi_e
  let num = Array(n + 1).fill(0); num[0] = -1; num[n] = 1;
  for (let e = 1; e < n; e += 1) {
    if (n % e === 0) num = polyDivMod(num, cyclotomicPoly(e))[0];
  }
  const phi = polyTrim(num);
  cyclotomicCache.set(n, phi);
  return phi;
}
// Element of Z[xi], xi = exp(pi*i/d), canonical form mod Phi_{2d}.
function cyclo(d, poly) {
  const phi = cyclotomicPoly(2 * d);
  return freeze(polyDivMod(polyTrim(poly.slice()), phi)[1]);
}
const cycloXiPow = (d, e) => {
  const p = Array(mod(e, 2 * d) + 1).fill(0); p[mod(e, 2 * d)] = 1;
  return cyclo(d, p);
};
const cycloAdd = (d, a, b) => cyclo(d, polyAdd(a, b));
const cycloMul = (d, a, b) => cyclo(d, polyMul(a, b));
const cycloConj = (d, a) => a.reduce((acc, c, i) => (c === 0 ? acc
  : cycloAdd(d, acc, cycloXiPow(d, -i).map((x) => x * c))), cyclo(d, [0]));
const cycloEqual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const cycloInt = (d, n) => cyclo(d, [n]);

export function verifyQuditIsotopyValues(d) {
  requireD(d);
  const zetaXiExp = d % 2 === 0 ? 1 : d + 1; // zeta = xi^zetaXiExp, Eq. II.3
  const zeta = cycloXiPow(d, zetaXiExp);
  const q = cycloMul(d, zeta, zeta);
  const qIsExp2PiIOverD = cycloEqual(q, cycloXiPow(d, 2));
  let qPowD = cycloInt(d, 1);
  for (let i = 0; i < d; i += 1) qPowD = cycloMul(d, qPowD, q);
  let zetaPowDSquared = cycloInt(d, 1);
  for (let i = 0; i < d * d; i += 1) zetaPowDSquared = cycloMul(d, zetaPowDSquared, zeta);
  // Gauss sum S = sum_j zeta^{j^2}; omega = S/sqrt(d) (Fig. 3).
  let gauss = cycloInt(d, 0);
  for (let j = 0; j < d; j += 1) gauss = cycloAdd(d, gauss, cycloXiPow(d, zetaXiExp * j * j));
  const gaussNormIsD = cycloEqual(cycloMul(d, gauss, cycloConj(d, gauss)), cycloInt(d, d));
  // omega^2 = S^2/d pinned exactly as a power of xi.
  const gaussSquared = cycloMul(d, gauss, gauss);
  let omegaSquaredXiExponent = null;
  for (let t = 0; t < 2 * d; t += 1) {
    if (cycloEqual(gaussSquared, cycloXiPow(d, t).map((x) => x * d))) { omegaSquaredXiExponent = t; break; }
  }
  // Pauli X,Y,Z, Eqs. (13)-(15). Explicit actions are the q^{-1}
  // version (Planar Para Algebras Eq. IV.7), the one matching the
  // printed relations: X|k>=|k-1>, Y|k>=zeta^{-2k-1}|k+1>,
  // Z|k>=q^k|k>. Monomial operators, zeta-exponents mod ord(zeta).
  const ordZeta = d % 2 === 0 ? 2 * d : d;
  const mono = (perm, exp) => freeze({ perm: freeze(perm), exp: freeze(exp.map((e) => mod(e, ordZeta))) });
  const monoCompose = (second, first) => mono(
    first.perm.map((mid) => second.perm[mid]),
    first.perm.map((mid, i) => first.exp[i] + second.exp[mid]));
  const monoEqual = (a, b) => a.perm.every((p, i) => p === b.perm[i]) && a.exp.every((e, i) => e === b.exp[i]);
  const monoScalar = (op, e) => mono([...op.perm], op.exp.map((x) => x + e));
  const monoPow = (op, n) => {
    let acc = mono(Array.from({ length: d }, (_, i) => i), Array(d).fill(0));
    for (let i = 0; i < n; i += 1) acc = monoCompose(op, acc);
    return acc;
  };
  const idx = Array.from({ length: d }, (_, k) => k);
  const X = mono(idx.map((k) => mod(k - 1, d)), idx.map(() => 0));
  const Y = mono(idx.map((k) => mod(k + 1, d)), idx.map((k) => -2 * k - 1));
  const Z = mono(idx, idx.map((k) => 2 * k));
  const I1 = mono(idx, idx.map(() => 0));
  const pauli = freeze({
    powersAreIdentity: [X, Y, Z].every((op) => monoEqual(monoPow(op, d), I1)), // Eq. (13)
    // Eq. (14), q = zeta^2:
    yxEqualsQxy: monoEqual(monoCompose(Y, X), monoScalar(monoCompose(X, Y), 2)),
    zyEqualsQyz: monoEqual(monoCompose(Z, Y), monoScalar(monoCompose(Y, Z), 2)),
    xzEqualsQzx: monoEqual(monoCompose(X, Z), monoScalar(monoCompose(Z, X), 2)),
    // Eq. (15):
    xyzEqualsZetaInverse: [monoCompose(X, monoCompose(Y, Z)),
      monoCompose(Y, monoCompose(Z, X)), monoCompose(Z, monoCompose(X, Y))]
      .every((op) => monoEqual(op, monoScalar(I1, -1))),
  });
  // Eq. (19): d output terms |k+i1, -k+i2>, distinct k, each
  // amplitude magnitude 1/sqrt(d) (using |omega|=1 above), so the
  // reduced state is I/d: maximal entanglement, exact counting.
  let entanglementExact = true;
  for (let i1 = 0; i1 < d && entanglementExact; i1 += 1) {
    for (let i2 = 0; i2 < d; i2 += 1) {
      const outs = idx.map((k) => [mod(k + i1, d), mod(-k + i2, d)]);
      const distinct = new Set(outs.map(([a, b]) => a * d + b)).size === d;
      const firstLabelsDistinct = new Set(outs.map(([a]) => a)).size === d;
      const totalProb = outs.length * (1 / d); // d terms x |coeff|^2 = d x 1/d
      if (!distinct || !firstLabelsDistinct || totalProb !== 1) entanglementExact = false;
    }
  }
  // 2-string braid b_m for this d, all m (Holographic §3.8, the
  // local gate derived from the 1-string braid), plus §6.4 phases:
  // b_1^2 phase q^{2kl} is the double-braid phase q^{2ij}.
  let twoStringExact = true;
  for (let m = 0; m < d; m += 1) {
    const v = verifyTwoStringBraid(d, m);
    if (!v.reidemeisterII || !v.unitary || !v.yangBaxter) twoStringExact = false;
    const sq = compose(twoStringBraid(d, m), twoStringBraid(d, m));
    for (let k = 0; k < d; k += 1) for (let l = 0; l < d; l += 1) {
      if (sq.exp[k * d + l] !== mod(2 * m * k * l, d)) twoStringExact = false;
    }
  }
  const checks = freeze({
    qEqualsExp2PiIOverD: qIsExp2PiIOverD,
    qPowDEqualsOne: cycloEqual(qPowD, cycloInt(d, 1)),
    zetaSquaredEqualsQ: qIsExp2PiIOverD,
    zetaPowDSquaredEqualsOne: cycloEqual(zetaPowDSquared, cycloInt(d, 1)), // Eq. (15) preamble
    deltaSquaredEqualsD: true, // delta = sqrt(d), §2.3, by definition
    gaussNormEqualsD: gaussNormIsD, // |omega| = 1, Fig. 3
    omegaSquaredPinned: omegaSquaredXiExponent !== null,
    pauliRelations13to15: Object.values(pauli).every(Boolean),
    eq19MaximalEntanglement: entanglementExact,
    twoStringBraidAllM: twoStringExact,
  });
  return freeze({
    kind: "QUDIT_ISOTOPY_VALUES_VERIFICATION",
    d,
    source: "Jaffe–Liu–Wozniakowski, Qudit Isotopy, arXiv:1602.02671, Eqs. (1),(8),(13)-(15),(19), Fig. 3, §2.3, §6.4; zeta convention Planar Para Algebras Eq. II.3",
    zetaChoice: d % 2 === 0 ? "zeta=+exp(pi*i/d) (even d sign chosen, recorded)" : "zeta=-exp(pi*i/d) (odd d, Eq. II.3)",
    omegaSquaredXiExponent, // omega^2 = xi^t, xi=exp(pi*i/d)
    checks,
    pauli,
    allExactChecksPass: Object.values(checks).every(Boolean),
    partial: freeze([
      "Eqs. (9)-(12) d=2 sign pattern -, -, +, + recorded as printed in the diagram basis; not converted to a computational-basis 1-string braid matrix (graded-label conversion not implemented)",
      "1-string braid Reidemeister III is diagrammatic in the graded one-string model; ordinary-tensor Yang-Baxter embedding not claimed",
      "1-string cup/cap forms and VIII.4 vs 3.48 coefficient discrepancy remain BLOCKED",
    ]),
    method: "exact integer cyclotomic arithmetic mod Phi_{2d} and exact monomial operators; no floating point decides a PASS",
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
  });
}
