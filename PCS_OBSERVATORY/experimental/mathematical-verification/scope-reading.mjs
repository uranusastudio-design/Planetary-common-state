/* PCS-MVL U7 · The scope a statement was proved over, and what it may support.
 *
 * Gap 10 of the capability audit: "A lemma proved for `n ≤ 10⁶` supporting a
 * universal theorem records a correct edge and raises no flag." The edge is
 * right. The paper says the theorem follows from the lemma, and the dependency
 * graph faithfully records that it says so. What nothing asked was whether the
 * lemma is big enough to carry the theorem.
 *
 * That is the single cheapest error in mathematics to make and one of the
 * hardest to see in a reference graph: every arrow is correct and the argument
 * is still broken.
 *
 * What a scope is here
 * -------------------
 * The set a statement was established over, read from how the statement
 * quantifies. Three answers, and the third is the common one:
 *
 *   UNIVERSAL        quantified with no finite upper bound
 *   BOUNDED          quantified with a finite upper bound, which is stated
 *   NOT_ESTABLISHED  this reader could not tell
 *
 * NOT_ESTABLISHED is not a near miss of either other answer, and it is
 * deliberately not treated as UNIVERSAL. A statement whose scope cannot be read
 * is a statement whose scope cannot be read.
 *
 * What this module will not do
 * ---------------------------
 * It does not understand mathematical English. It reads quantifier phrasing
 * and bound notation, both of which authors write in ways it will miss. A
 * missed reading yields NOT_ESTABLISHED, never a confident answer, and the
 * audit reports those separately from the widenings it found — because
 * "I could not read fourteen statements" and "I found no widening" are
 * different facts and a reader must be able to tell them apart.
 */
export const SCOPE_READING_VERSION = 'pcs-mvl-scope-reading-0.1.0';

export const SCOPE_KIND = Object.freeze({
  UNIVERSAL: {
    id: 'UNIVERSAL',
    means: 'Quantified over a set with no finite upper bound that this reader could find.',
  },
  BOUNDED: {
    id: 'BOUNDED',
    means: 'Quantified with a finite upper bound, stated in the statement itself.',
  },
  SINGLE_POINT: {
    id: 'SINGLE_POINT',
    means: 'Asserted at one point.',
  },
  NOT_ESTABLISHED: {
    id: 'NOT_ESTABLISHED',
    means: 'This reader could not determine what the statement was proved over.',
    isNotA: 'near miss of UNIVERSAL. An unread scope must never be treated as an unbounded one.',
  },
});

/** What one scope may be used to support. */
export const SCOPE_SUPPORT = Object.freeze({
  COVERED: 'COVERED',
  SCOPE_WIDENING: 'SCOPE_WIDENING',
  SCOPE_NOT_ESTABLISHED: 'SCOPE_NOT_ESTABLISHED',
});

export const SCOPE_SUPPORT_MEANING = Object.freeze({
  COVERED:
    'The premise was established over at least the set the conclusion asserts. '
    + 'This says nothing about whether the derivation is valid — only that the '
    + 'premise is not too small to be used.',
  SCOPE_WIDENING:
    'The premise was established over a strictly smaller set than the conclusion '
    + 'asserts. The dependency may be recorded correctly and the argument still '
    + 'be broken: a lemma proved to 10^6 does not establish a statement about '
    + 'every integer.',
  SCOPE_NOT_ESTABLISHED:
    'One of the two scopes could not be read, so the comparison was not made. '
    + 'This is not a finding that the scopes agree, and not a finding that they '
    + 'do not. It is the absence of a comparison.',
});

/* ---- reading a scope out of a statement -------------------------------- */

/** Quantifier phrasings this reader recognises. Not a grammar: a list. */
const UNIVERSAL_PHRASE = /\b(?:for\s+(?:every|all|each|any)|for\s+arbitrary)\b/i;
const EXISTS_PHRASE = /\b(?:there\s+(?:exists|is)|for\s+some)\b/i;

/** An upper bound, written as a comparison: `1 \le n \le 10^{6}`, `n < 1000`.
 *
 *  Captures what is bounded as well as the bound. Both halves are needed,
 *  because a bound is only a bound on the SCOPE if it bounds the quantified
 *  variable. Running the first version of this reader over a real submitted
 *  paper made that obvious the hard way: the Riemann Hypothesis was read as
 *  BOUNDED, because its statement bounds the real part of a zero to the
 *  critical strip and the reader took `< 1` for a finite index set. A bound on
 *  the VALUE a statement talks about says nothing about how many things it
 *  talks about, and treating the two alike would have this layer reporting a
 *  widening under essentially every analytic theorem it ever read. */
const UPPER_BOUND =
  /([A-Za-z][A-Za-z0-9_]*(?:\^\{?[^\s}$]*\}?)?|\\[A-Za-z]+(?:\s*\{[^}]*\})?)\s*(?:\\le(?:q|slant)?|\\leqslant|<=|<|≤)\s*([^\s,.;$)\\]+|\\[A-Za-z]+(?:\{[^}]*\})?)/g;

/** The variable a universal quantifier ranges over, if it can be read.
 *  `for every integer $n$ with ...` -> n.  `for all $s \in \mathbb{C}$` -> s. */
const QUANTIFIED_VARIABLE =
  /\b(?:for\s+(?:every|all|each|any))\s+(?:[a-z\s-]{0,24}?\s)?\$?\\?([A-Za-z][A-Za-z0-9_]*)\b/i;

/** Phrases that state an unbounded range explicitly.
 *
 *  A list rather than one alternation, because a leading `\b` silently kills
 *  any branch that starts with a backslash: in `$s \in \mathbb{C}$` the
 *  position before `\mathbb` sits between two non-word characters, so there is
 *  no word boundary there and the branch can never match. The first version of
 *  this reader had exactly that bug, and it read a statement quantified over
 *  all of C as unreadable — the setting of most of the analysis this layer
 *  exists to examine. Each pattern now carries only the anchoring it needs. */
const UNBOUNDED_PHRASE = Object.freeze([
  /\ball\s+(?:natural\s+numbers|integers|reals|positive\s+integers|complex\s+numbers)/i,
  /\bevery\s+(?:integer|natural\s+number|real|complex\s+number)/i,
  /\binfinitely\s+many\b/i,
  /\\mathbb\s*\{\s*[NRZQC]\s*\}/,
  /\\infty/,
  // `n >= 1` with no upper bound anywhere after it in the same sentence.
  /[A-Za-z]\s*(?:\\ge(?:q|slant)?|>=|>|≥)\s*\d+\s*(?![^.]*(?:\\le|<=|<|≤))/,
]);

const matchUnbounded = (text) => {
  for (const pattern of UNBOUNDED_PHRASE) {
    const found = text.match(pattern);
    if (found) return found;
  }
  return null;
};

/** Whether a bound token is a finite literal rather than a symbol.
 *  `10^{6}` is finite. `N` is a symbol, and a symbol is not a bound: a
 *  statement proved "for n ≤ N" is proved for whatever N is, which the
 *  statement has not said. */
function finiteLiteral(token) {
  const text = String(token).replace(/[{}$\s]/g, '');
  if (/^\d+$/.test(text)) return { finite: true, value: text };
  const power = text.match(/^(\d+)\^(\d+)$/);
  if (power) return { finite: true, value: `${power[1]}^${power[2]}` };
  if (/^\\infty$/.test(text)) return { finite: false, value: 'infinity' };
  return { finite: false, value: text };
}

/**
 * Read the scope of one statement from its text.
 *
 * Returns `{kind, bound, quantifier, evidence, detail}`. `evidence` is the
 * phrase that decided it, so a reader can check the reading rather than
 * trusting it.
 */
export function readScope(text) {
  const source = String(text ?? '');
  if (!source.trim()) {
    return Object.freeze({
      kind: SCOPE_KIND.NOT_ESTABLISHED.id, bound: null, quantifier: null,
      evidence: null, detail: 'there is no statement text to read',
    });
  }

  const universal = source.match(UNIVERSAL_PHRASE);
  const exists = source.match(EXISTS_PHRASE);
  if (!universal && !exists) {
    return Object.freeze({
      kind: SCOPE_KIND.NOT_ESTABLISHED.id, bound: null, quantifier: null,
      evidence: null,
      detail: 'no quantifier phrase this reader recognises. The statement may well be '
        + 'quantified; this reader could not see how.',
    });
  }
  if (exists && !universal) {
    return Object.freeze({
      kind: SCOPE_KIND.SINGLE_POINT.id, bound: null, quantifier: 'EXISTENTIAL',
      evidence: exists[0],
      detail: 'an existential statement asserts one point, and one point supports no '
        + 'universal conclusion',
    });
  }

  // Universally quantified. The question is whether a FINITE upper bound was
  // stated ON THE QUANTIFIED VARIABLE. A symbolic bound is not a finite one,
  // and a bound on something else is not a bound on the scope at all.
  const variable = source.match(QUANTIFIED_VARIABLE)?.[1] ?? null;
  const bounds = !variable ? [] : [...source.matchAll(UPPER_BOUND)]
    .filter((m) => m[1].replace(/[{}$\s\\]/g, '') === variable)
    .map((m) => ({ token: m[2], ...finiteLiteral(m[2]) }))
    .filter((b) => b.finite);

  if (bounds.length) {
    return Object.freeze({
      kind: SCOPE_KIND.BOUNDED.id,
      bound: bounds[bounds.length - 1].value,
      quantifier: 'UNIVERSAL_PHRASE', variable,
      evidence: `${universal[0]} … ${variable} ≤ ${bounds[bounds.length - 1].value}`,
      detail: `universally quantified over ${variable}, up to a stated finite bound of `
        + `${bounds[bounds.length - 1].value}`,
    });
  }

  const unbounded = matchUnbounded(source);
  if (unbounded) {
    return Object.freeze({
      kind: SCOPE_KIND.UNIVERSAL.id, bound: null, quantifier: 'UNIVERSAL_PHRASE',
      evidence: `${universal[0]} … ${unbounded[0]}`,
      detail: 'universally quantified with no finite upper bound stated',
    });
  }

  return Object.freeze({
    kind: SCOPE_KIND.NOT_ESTABLISHED.id, bound: null, quantifier: 'UNIVERSAL_PHRASE',
    evidence: universal[0],
    detail: 'a universal quantifier was found but the set it ranges over could not be '
      + 'read. Treating it as unbounded would be a guess in the direction that hides '
      + 'a widening.',
  });
}

/* ---- comparing two scopes ---------------------------------------------- */

/** Numeric value of a bound like "10^6", for comparing two bounded scopes. */
function boundValue(bound) {
  if (bound === null || bound === undefined) return null;
  const text = String(bound);
  const power = text.match(/^(\d+)\^(\d+)$/);
  if (power) return Number(power[1]) ** Number(power[2]);
  return /^\d+$/.test(text) ? Number(text) : null;
}

/**
 * Whether `premise` is large enough to support `conclusion`.
 *
 * The asymmetry that matters: UNIVERSAL supports anything, BOUNDED supports a
 * BOUNDED conclusion no larger than itself, and NOT_ESTABLISHED supports
 * nothing — but failing to support is reported as the absence of a comparison,
 * not as a widening. Accusing a paper of over-reach because this reader could
 * not parse it would be the same error in the other direction.
 */
export function scopeSupports({ premise, conclusion }) {
  const p = premise?.kind ?? SCOPE_KIND.NOT_ESTABLISHED.id;
  const c = conclusion?.kind ?? SCOPE_KIND.NOT_ESTABLISHED.id;

  if (p === SCOPE_KIND.NOT_ESTABLISHED.id || c === SCOPE_KIND.NOT_ESTABLISHED.id) {
    return Object.freeze({
      support: SCOPE_SUPPORT.SCOPE_NOT_ESTABLISHED,
      premiseScope: p, conclusionScope: c,
      means: SCOPE_SUPPORT_MEANING.SCOPE_NOT_ESTABLISHED,
      detail: p === SCOPE_KIND.NOT_ESTABLISHED.id
        ? "the premise's scope could not be read"
        : "the conclusion's scope could not be read",
    });
  }
  if (p === SCOPE_KIND.UNIVERSAL.id) {
    return Object.freeze({
      support: SCOPE_SUPPORT.COVERED, premiseScope: p, conclusionScope: c,
      means: SCOPE_SUPPORT_MEANING.COVERED,
      detail: 'the premise is unbounded, so it is not too small for any conclusion',
    });
  }
  // The premise is BOUNDED or SINGLE_POINT from here.
  if (c === SCOPE_KIND.UNIVERSAL.id) {
    return Object.freeze({
      support: SCOPE_SUPPORT.SCOPE_WIDENING, premiseScope: p, conclusionScope: c,
      means: SCOPE_SUPPORT_MEANING.SCOPE_WIDENING,
      detail: p === SCOPE_KIND.SINGLE_POINT.id
        ? 'one point is offered for an unbounded conclusion. Note that an existential '
          + 'premise standing beside other premises may be entirely legitimate: the '
          + 'universality can come from a sibling. This is reported because nothing here '
          + 'has established which premise carries it, not because the step is wrong'
        : `a premise established up to ${premise.bound} is offered for an unbounded conclusion`,
    });
  }
  if (p === SCOPE_KIND.SINGLE_POINT.id && c !== SCOPE_KIND.SINGLE_POINT.id) {
    return Object.freeze({
      support: SCOPE_SUPPORT.SCOPE_WIDENING, premiseScope: p, conclusionScope: c,
      means: SCOPE_SUPPORT_MEANING.SCOPE_WIDENING,
      detail: 'one point is offered for a conclusion about more than one point',
    });
  }
  if (p === SCOPE_KIND.BOUNDED.id && c === SCOPE_KIND.BOUNDED.id) {
    const pv = boundValue(premise.bound);
    const cv = boundValue(conclusion.bound);
    if (pv === null || cv === null) {
      return Object.freeze({
        support: SCOPE_SUPPORT.SCOPE_NOT_ESTABLISHED, premiseScope: p, conclusionScope: c,
        means: SCOPE_SUPPORT_MEANING.SCOPE_NOT_ESTABLISHED,
        detail: 'both scopes are bounded but at least one bound is not a number this '
          + 'reader can compare',
      });
    }
    if (pv < cv) {
      return Object.freeze({
        support: SCOPE_SUPPORT.SCOPE_WIDENING, premiseScope: p, conclusionScope: c,
        means: SCOPE_SUPPORT_MEANING.SCOPE_WIDENING,
        detail: `a premise established up to ${premise.bound} is offered for a conclusion `
          + `about everything up to ${conclusion.bound}`,
      });
    }
  }
  return Object.freeze({
    support: SCOPE_SUPPORT.COVERED, premiseScope: p, conclusionScope: c,
    means: SCOPE_SUPPORT_MEANING.COVERED,
    detail: 'the premise covers at least what the conclusion asserts',
  });
}

/**
 * Audit a set of edges for scope widening.
 *
 * `statements` maps a label to its text. `edges` are `{from, to}` with `from`
 * the conclusion and `to` the premise, matching the premise-relation direction
 * used by `dependency-graph.mjs`.
 */
export function scopeAudit({ statements, edges }) {
  const read = new Map();
  for (const [label, text] of Object.entries(statements ?? {})) read.set(label, readScope(text));

  const widenings = [];
  const notEstablished = [];
  for (const edge of edges ?? []) {
    const conclusion = read.get(edge.from);
    const premise = read.get(edge.to);
    if (!conclusion || !premise) continue;
    const verdict = scopeSupports({ premise, conclusion });
    const record = Object.freeze({
      conclusion: edge.from, premise: edge.to,
      conclusionScope: Object.freeze({ ...conclusion }),
      premiseScope: Object.freeze({ ...premise }),
      ...verdict,
    });
    if (verdict.support === SCOPE_SUPPORT.SCOPE_WIDENING) widenings.push(record);
    else if (verdict.support === SCOPE_SUPPORT.SCOPE_NOT_ESTABLISHED) notEstablished.push(record);
  }

  return Object.freeze({
    version: SCOPE_READING_VERSION,
    scopesRead: Object.fromEntries([...read].map(([k, v]) => [k, v.kind])),
    scopeWidening: Object.freeze(widenings),
    scopeNotEstablished: Object.freeze(notEstablished),
    // Said here so a report cannot quote the empty list as an all-clear.
    scopeNotEstablishedMeans:
      'Edges whose scope comparison was NOT MADE, because one of the two scopes could '
      + 'not be read. An empty scopeWidening list beside a non-empty list here means '
      + 'no widening was FOUND, not that none exists.',
  });
}
