/**
 * pcs-figure-decision.js — deciding which figure a paper has earned.
 *
 * The measured shape of the problem decides the design. A real twelve-page
 * paper yields 114 relations, 47 of them readable, and 4 promoted structures.
 * An engine handed that much and asked to pick from a catalogue of figures
 * will usually not have enough to pick with. So this is a gate, not a
 * selector: its most common correct answer is that the evidence does not
 * support a figure, together with what is missing.
 *
 * Nothing here draws anything. It returns a decision, and a refusal is a
 * result rather than a failure.
 */
import { SUPPORT } from "./pcs-figure-evidence-validator.js";
import { AUTHORIZATION, corpusAuthorizationBlocks } from "./pcs-formula-corpus.js";
import { CONDITION_MATCH } from "./pcs-formula-alignment.js";

export { AUTHORIZATION };

export const DECISION = Object.freeze({
  LICENSED: "LICENSED",
  REFUSED: "REFUSED",
});

/**
 * The refusal codes, in the shared authorization vocabulary.
 *
 * Kept distinct on purpose. An empty corpus, a corpus whose sources have no
 * page numbers, and a paper that matched nothing need entirely different work
 * to fix, and collapsing them into one "no figure" hides which you are in.
 */
export const REFUSAL = Object.freeze({
  EMPTY_CORPUS: AUTHORIZATION.REJECTED_EMPTY_CORPUS,
  NO_ALIGNMENT: AUTHORIZATION.REJECTED_NO_ALIGNMENT,
  NO_AFFORDANCE: AUTHORIZATION.REJECTED_NO_AFFORDANCE,
  UNBOUND_VARIABLE: AUTHORIZATION.REJECTED_UNBOUND_VARIABLE,
  SOURCE_QUALITY: AUTHORIZATION.REJECTED_SOURCE_QUALITY,
  SOURCE_LOCATOR: AUTHORIZATION.REJECTED_SOURCE_LOCATOR,
  CONDITION: AUTHORIZATION.REJECTED_CONDITION,
  SCOPE_NOT_GLOBAL: AUTHORIZATION.REJECTED_SCOPE,
  SUPPORT_TOO_WEAK: AUTHORIZATION.REJECTED_UNSUPPORTED_CLAIM,
  VERIFICATION_STATUS: AUTHORIZATION.REJECTED_VERIFICATION_STATUS,
  NO_PROVENANCE: AUTHORIZATION.REJECTED_SOURCE_LOCATOR,
});

/**
 * Conditions are prose from the corpus. PCS cannot check them against a paper,
 * and pretending otherwise is how a figure acquires a guarantee nobody gave.
 * So they are carried to the decision as unverified, and a figure that depends
 * on one is licensed with that stated, never silently.
 */
export const CONDITION_STATE = Object.freeze({
  NOT_VERIFIABLE_BY_PCS: "NOT_VERIFIABLE_BY_PCS",
});

const SUPPORT_RANK = { [SUPPORT.EXPLICIT]: 3, [SUPPORT.DERIVED]: 2, [SUPPORT.INFERRED]: 1, [SUPPORT.UNSUPPORTED]: 0 };

/**
 * Which scopes can license a figure.
 *
 * A statement that holds over the document, or over a section, describes the
 * paper's objects; a figure of them is fair, provided the scope is carried
 * onto the figure rather than dropped. A hypothesis inside a theorem,
 * proposition or proof is a supposition made for the length of an argument.
 * Drawing it as though the paper asserted it is the difference between "γ
 * squares to the identity" and "suppose a squares to the identity".
 */
const LICENSABLE_SCOPES = new Set(["GLOBAL_DEFINITION", "SECTION_ASSUMPTION", "DERIVED_RESULT"]);

const SCOPE_NOTE = {
  GLOBAL_DEFINITION: "Stated for the document.",
  SECTION_ASSUMPTION: "Stated within its section; the figure is scoped to that section, not the whole paper.",
  DERIVED_RESULT: "A result the paper derives rather than assumes.",
};

/**
 * One decision for one alignment against one affordance.
 *
 * A refusal names every requirement that failed, not the first, so a caller
 * learns what the paper would have to say rather than being sent round a loop.
 */
function decideOne(alignment, entry, affordance, { minimumSupport = SUPPORT.EXPLICIT, licensableScopes = LICENSABLE_SCOPES } = {}) {
  const missing = [];

  // Corpus-side grounds first, each named separately: a record can fail on
  // verification and locator at once, and a caller fixing one needs to know
  // the other is still there.
  for (const block of corpusAuthorizationBlocks(entry)) {
    const detail = {
      [AUTHORIZATION.REJECTED_VERIFICATION_STATUS]: `${entry.formula_id} is ${entry.verification_status ?? "unverified"}, not CANONICAL_VERIFIED`,
      [AUTHORIZATION.REJECTED_SOURCE_LOCATOR]: `${entry.formula_id} has a source but no locator`,
      [AUTHORIZATION.REJECTED_SOURCE_QUALITY]: `${entry.formula_id} rests on a ${entry.source_quality} source`,
      [AUTHORIZATION.REJECTED_CONDITION]: `${entry.formula_id} states no condition`,
    }[block] ?? `${entry.formula_id}: ${block}`;
    missing.push({ reason: block, detail });
  }

  const required = affordance.requires || [];
  const unbound = required.filter((name) => !alignment.bindings || alignment.bindings[name] === undefined);
  if (unbound.length) missing.push({ reason: REFUSAL.UNBOUND_VARIABLE, detail: `unbound: ${unbound.join(", ")}` });

  const rank = SUPPORT_RANK[alignment.paper_support_status] ?? -1;
  if (rank < (SUPPORT_RANK[minimumSupport] ?? 3)) {
    missing.push({ reason: REFUSAL.SUPPORT_TOO_WEAK, detail: `paper support is ${alignment.paper_support_status ?? "absent"}, ${minimumSupport} required` });
  }

  const scope = alignment.paper_context_scope;
  if (scope && !licensableScopes.has(scope)) {
    missing.push({ reason: REFUSAL.SCOPE_NOT_GLOBAL, detail: `stated under ${scope}, which is a supposition rather than a statement about the paper's objects` });
  }

  const conditions = (entry.conditions || []).map((text) => ({ condition: text, state: CONDITION_STATE.NOT_VERIFIABLE_BY_PCS }));
  const conditionMatch = alignment.condition_match
    ?? (conditions.length ? CONDITION_MATCH.UNVERIFIED : CONDITION_MATCH.NOT_APPLICABLE);

  const base = {
    figure_kind: affordance.figure_kind,
    formula_id: entry.formula_id,
    formula_name: entry.name,
    domain: entry.domain,
    entity: alignment.bindings?.[required[0]] ?? null,
    page: alignment.page,
    section: alignment.section,
    paper_claim: alignment.expression,
    paper_support_status: alignment.paper_support_status,
    paper_context_scope: alignment.paper_context_scope,
    corpus_locator: entry.corpus_locator ?? entry.locator ?? null,
    corpus_verification_status: entry.verification_status ?? null,
    corpus_source_quality: entry.source_quality ?? null,
    canonical_scope: entry.canonical_scope ?? "CANONICAL",
    canonical_expression: entry.statement ?? null,
    paper_relation_id: alignment.paper_relation_id ?? null,
    paper_scope: alignment.paper_scope ?? null,
    condition_match: conditionMatch,
    scope_note: scope ? (SCOPE_NOTE[scope] ?? null) : null,
    unverified_conditions: Object.freeze(conditions),
    limitations: Object.freeze([...(alignment.limitations || [])]),
  };

  if (missing.length) {
    return Object.freeze({
      ...base, decision: DECISION.REFUSED, licensed: false,
      // The first is the headline; every one is listed.
      authorization: missing[0].reason,
      reason: missing[0].reason,
      missing: Object.freeze(missing),
    });
  }

  return Object.freeze({
    ...base,
    decision: DECISION.LICENSED,
    licensed: true,
    // A condition PCS could not check makes this authorized with a stated
    // limitation, never plain authorized.
    authorization: conditionMatch === CONDITION_MATCH.UNVERIFIED
      ? AUTHORIZATION.AUTHORIZED_WITH_LIMITATION
      : AUTHORIZATION.AUTHORIZED,
    missing: Object.freeze([]),
    // Stated on every licensed decision, because this is the sentence a reader
    // of the finished figure would otherwise have to infer.
    limitation: "Licensed by a structural match to a catalogued formula. PCS has not verified the formula's conditions against this paper, and the figure asserts nothing the paper did not state.",
  });
}

/**
 * Decides what may be drawn from an alignment result.
 *
 * Returns licensed decisions and refusals side by side. An empty corpus or a
 * paper that matched nothing produces a refusal that says which, so "we drew
 * nothing" is never ambiguous between "nothing applies" and "nothing loaded".
 */
export function decideFigures(alignmentResult, corpus, options = {}) {
  const licensed = [];
  const refused = [];

  if (!alignmentResult || alignmentResult.corpus_empty) {
    // A corpus with no records at all and a corpus whose records all fail the
    // evidence gate are different situations. Reporting the second as "empty"
    // would send someone looking for a loader bug when the real answer is that
    // the canonical sources have no page numbers yet.
    const loaded = corpus?.entries?.length ?? 0;
    if (loaded > 0) {
      const blocks = {};
      for (const record of corpus.entries) {
        for (const block of corpusAuthorizationBlocks(record)) blocks[block] = (blocks[block] || 0) + 1;
      }
      const ranked = Object.entries(blocks).sort((a, b) => b[1] - a[1]);
      return Object.freeze({
        licensed: Object.freeze([]),
        refused: Object.freeze([{
          decision: DECISION.REFUSED,
          reason: ranked[0]?.[0] ?? AUTHORIZATION.REJECTED_VERIFICATION_STATUS,
          authorization: ranked[0]?.[0] ?? AUTHORIZATION.REJECTED_VERIFICATION_STATUS,
          blocked_by: "BLOCKED_BY_CORPUS_EVIDENCE",
          records_loaded: loaded,
          records_licensing: 0,
          blocks: Object.freeze(blocks),
          detail: `${loaded} record(s) are loaded and searchable, none authorization-eligible: ${ranked.map(([k, n]) => `${k} ×${n}`).join(", ")}.`,
        }]),
        considered: 0,
        corpus_empty: false,
        corpus_blocked: true,
      });
    }
    return Object.freeze({
      licensed: Object.freeze([]),
      refused: Object.freeze([{ decision: DECISION.REFUSED, reason: REFUSAL.EMPTY_CORPUS, authorization: AUTHORIZATION.REJECTED_EMPTY_CORPUS, detail: "No formula is loaded at all, so no figure can be justified." }]),
      considered: alignmentResult?.matched?.length ?? 0,
      corpus_empty: true,
    });
  }

  if (!alignmentResult.matched.length) {
    return Object.freeze({
      licensed: Object.freeze([]),
      refused: Object.freeze([{
        decision: DECISION.REFUSED, reason: REFUSAL.NO_ALIGNMENT, authorization: AUTHORIZATION.REJECTED_NO_ALIGNMENT,
        detail: `${alignmentResult.readable} readable relations matched no catalogued formula.`,
        readable: alignmentResult.readable, unreadable: alignmentResult.unreadable.length,
      }]),
      considered: 0,
      corpus_empty: false,
    });
  }

  for (const alignment of alignmentResult.matched) {
    const entry = corpus.get(alignment.formula_id);
    if (!entry) continue;
    if (!entry.figure_affordances.length) {
      refused.push(Object.freeze({
        decision: DECISION.REFUSED, reason: REFUSAL.NO_AFFORDANCE, authorization: AUTHORIZATION.REJECTED_NO_AFFORDANCE,
        formula_id: entry.formula_id, page: alignment.page,
        detail: `${entry.formula_id} matched but offers no figure.`,
      }));
      continue;
    }
    for (const affordance of entry.figure_affordances) {
      const decision = decideOne(alignment, entry, affordance, options);
      (decision.licensed ? licensed : refused).push(decision);
    }
  }

  const tally = {};
  for (const row of [...licensed, ...refused]) {
    const code = row.authorization ?? row.reason;
    if (code) tally[code] = (tally[code] || 0) + 1;
  }

  return Object.freeze({
    licensed: Object.freeze(licensed),
    refused: Object.freeze(refused),
    considered: alignmentResult.matched.length,
    corpus_empty: false,
    authorization_tally: Object.freeze(tally),
  });
}

/** A one-line account for a reader, licensed or not. */
export function explainDecision(decision) {
  if (decision.decision === DECISION.LICENSED) {
    return `${decision.authorization}: ${decision.figure_kind} for ${decision.entity}, by ${decision.formula_id} (${decision.corpus_locator}), from "${decision.paper_claim}" on p.${decision.page} [${decision.paper_scope ?? decision.paper_context_scope}].`;
  }
  const reasons = decision.missing?.length
    ? decision.missing.map((m) => m.detail).join("; ")
    : decision.detail;
  return `${decision.authorization ?? decision.reason}: ${reasons}`;
}
