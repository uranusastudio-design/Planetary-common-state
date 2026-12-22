/* FORMULAS — extraction, and the semantic contract that must travel with it.
 *
 * Pulling display mathematics out of LaTeX is easy and nearly useless on its
 * own. "$x^2 = 2$" could be an equation to solve, an identity being asserted,
 * a definition of x, or a hypothesis in a proof by contradiction that the
 * author is about to refute. Extracting it without recording which one means
 * handing a reader a true-looking string with its meaning removed.
 *
 * So every extracted formula carries a contract, and the contract is allowed
 * to say it does not know. SEMANTICS_UNDETERMINED is the common case for
 * research prose and is not a failure.
 *
 * What this module will not do: decide whether a formula is TRUE. That needs
 * a domain, quantifiers over it, and assumptions — see proof-check.mjs, which
 * refuses to answer without them.
 */

export const FORMULA_ROLE = Object.freeze({
  DEFINITION: {
    id: 'DEFINITION',
    means: 'Introduces a symbol. The author is naming something, not claiming anything.',
    evaluable: false,
  },
  ASSERTED_IDENTITY: {
    id: 'ASSERTED_IDENTITY',
    means: 'An equality the author asserts holds.',
    evaluable: true,
  },
  ASSERTED_INEQUALITY: {
    id: 'ASSERTED_INEQUALITY',
    means: 'An inequality the author asserts holds.',
    evaluable: true,
  },
  HYPOTHESIS: {
    id: 'HYPOTHESIS',
    means: 'Supposed for the sake of argument. May be exactly what the author intends to refute.',
    evaluable: false,
  },
  SEMANTICS_UNDETERMINED: {
    id: 'SEMANTICS_UNDETERMINED',
    means: 'The role could not be determined from the surrounding text. This is the honest default and is not an error.',
    evaluable: false,
  },
});

export const DOMAIN = Object.freeze({
  UNSPECIFIED: 'UNSPECIFIED',
  NATURAL: 'NATURAL',
  INTEGER: 'INTEGER',
  REAL: 'REAL',
  POSITIVE_REAL: 'POSITIVE_REAL',
  COMPLEX: 'COMPLEX',
});

/* A formula is only machine-checkable if someone can say over what it ranges.
 * An identity in x is meaningless until x has a domain: 'sqrt(x^2) = x' is
 * true on the non-negative reals and false at x = -1. */
export class ContractError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ContractError';
    this.code = code;
  }
}

const HYPOTHESIS_CUES = [
  /\bsuppose\b/i, /\bassume\b/i, /\bfor the sake of\b/i,
  /\bif\s+(?:there|we|one)\b/i, /\btowards? a contradiction\b/i,
];
const DEFINITION_CUES = [
  /\b(?:write|put|set|define|denote|let)\b/i, /\bwe write\b/i, /:=/,
];
const DOMAIN_CUES = [
  [/\bfor (?:all|every) (?:real|\\\(\s*x\s*\\\)\s*(?:real|\\in\\mathbb R))/i, DOMAIN.REAL],
  [/\\in\s*\\mathbb\s*\{?\s*R/i, DOMAIN.REAL],
  [/\\in\s*\\mathbb\s*\{?\s*C/i, DOMAIN.COMPLEX],
  [/\\in\s*\\mathbb\s*\{?\s*Z/i, DOMAIN.INTEGER],
  [/\\in\s*\\mathbb\s*\{?\s*N/i, DOMAIN.NATURAL],
  [/\bfor (?:all |every )?(?:integers?|\\\(\s*n\s*\\\))\b/i, DOMAIN.INTEGER],
  [/\bsufficiently large\b/i, DOMAIN.POSITIVE_REAL],
];

/** Read the sentence(s) before a formula to guess its role. Cues only. */
export function classifyRole(precedingText) {
  const window = precedingText.slice(-320);
  // Hypothesis is checked first: "Suppose x^2 = 2" must never read as an
  // asserted identity, because the author may be about to refute it.
  if (HYPOTHESIS_CUES.some((r) => r.test(window))) return FORMULA_ROLE.HYPOTHESIS;
  if (DEFINITION_CUES.some((r) => r.test(window))) return FORMULA_ROLE.DEFINITION;
  return FORMULA_ROLE.SEMANTICS_UNDETERMINED;
}

export function inferDomain(contextText) {
  for (const [pattern, domain] of DOMAIN_CUES) if (pattern.test(contextText)) return domain;
  return DOMAIN.UNSPECIFIED;
}

const RELATION = /(?:\\le|\\leq|\\ge|\\geq|\\ll|\\gg|<|>)/;

/** Extract display formulas with their contracts. Text is not retained
 *  beyond the formula itself and a short cue window. */
export function extractFormulas(tex, { limit = 500 } = {}) {
  const out = [];
  const blocks = [
    ...tex.matchAll(/\\begin\{(equation\*?|align\*?|gather\*?|displaymath)\}([\s\S]*?)\\end\{\1\}/g),
    ...tex.matchAll(/\\\[([\s\S]{1,4000}?)\\\]/g),
  ].sort((a, b) => a.index - b.index);

  let previousEnd = 0;
  for (const block of blocks) {
    if (out.length >= limit) break;
    const body = (block[2] ?? block[1]).trim();
    const blockEnd = block.index + block[0].length;
    if (!body) { previousEnd = blockEnd; continue; }
    /* The cue window stops at the previous formula. A fixed-width window
     * lets "Suppose" from one paragraph classify the next three displays as
     * hypotheses, which is how the first version of this read a definition
     * and an asserted inequality as suppositions. */
    const windowStart = Math.max(previousEnd, block.index - 400);
    const preceding = tex.slice(windowStart, block.index);
    previousEnd = blockEnd;
    const role = classifyRole(preceding);
    const label = body.match(/\\label\{([^}]+)\}/)?.[1] ?? null;

    // Role refinement by shape, but only from the undetermined state: a cue
    // that says "suppose" outranks the fact that the formula contains "=".
    let resolved = role;
    if (role === FORMULA_ROLE.SEMANTICS_UNDETERMINED) {
      if (RELATION.test(body)) resolved = FORMULA_ROLE.ASSERTED_INEQUALITY;
      else if (/=/.test(body)) resolved = FORMULA_ROLE.ASSERTED_IDENTITY;
    }

    out.push(Object.freeze({
      index: out.length,
      label,
      latex: body.replace(/\\label\{[^}]+\}/g, '').trim(),
      role: resolved.id,
      roleMeans: resolved.means,
      roleEvidence: preceding.replace(/\s+/g, ' ').trim().slice(-160) || null,
      domain: inferDomain(preceding + ' ' + body),
      offset: block.index,
    }));
  }
  return out;
}

/* The contract a formula must satisfy before any checker may touch it. */
/**
 * U4. Attach a recorded semantic contract to an extracted formula.
 *
 * `extractFormulas` reads displays out of LaTeX; the conditions a statement
 * depends on are in the prose around them, which it does not read. This
 * attaches what a person wrote down about those conditions and marks the
 * formula as carrying a semantic record - it does NOT derive anything, and
 * PCS still has no quantifier parser.
 */
export function withSemantics(formula, semantics) {
  if (!semantics || typeof semantics !== 'object') {
    throw new ContractError('SEMANTICS_REQUIRED', 'A semantic record from source-contract.mjs is required.');
  }
  return Object.freeze({
    ...formula,
    semanticContract: semantics,
    semanticContractIsRecorded: true,
    semanticContractMeans:
      'These conditions were recorded by a person, not read out of the paper by PCS. A formula carrying a full record has a full transcription of someone else\u2019s reading of it.',
  });
}

export function assertCheckable(formula) {
  const role = FORMULA_ROLE[formula.role];
  if (!role) throw new ContractError('UNKNOWN_ROLE', `Unknown role: ${formula.role}`);
  if (!role.evaluable) {
    throw new ContractError(
      'ROLE_NOT_EVALUABLE',
      `A formula whose role is ${formula.role} must not be checked for truth: ${role.means}`,
    );
  }
  if (formula.domain === DOMAIN.UNSPECIFIED) {
    throw new ContractError(
      'DOMAIN_UNSPECIFIED',
      'No domain was recorded, so there is nothing to check over. sqrt(x^2)=x is true on the non-negative reals and false at x=-1; a checker given no domain would be answering a different question.',
    );
  }
  if (!Array.isArray(formula.freeVariables)) {
    throw new ContractError('VARIABLES_UNDECLARED', 'The free variables must be declared before checking.');
  }
  return true;
}

export function summarise(formulas) {
  const byRole = {};
  const byDomain = {};
  for (const f of formulas) {
    byRole[f.role] = (byRole[f.role] ?? 0) + 1;
    byDomain[f.domain] = (byDomain[f.domain] ?? 0) + 1;
  }
  return {
    total: formulas.length,
    labelled: formulas.filter((f) => f.label).length,
    byRole,
    byDomain,
    checkableWithoutFurtherInput: 0,
    checkableMeans:
      'Zero, and that is the expected figure for research prose. Every extracted formula still needs a declared domain and free-variable list before any checker may touch it; extraction cannot supply those, because the author wrote them in the surrounding mathematics rather than in the display.',
  };
}
