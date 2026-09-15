/**
 * alignment-gate.js — decides whether a structural alignment may be drawn as a
 * link in a generated figure.
 *
 * Exists because the rule already written in
 * PCS_OBSERVATORY/pcs-math-structure-schema.js —
 *
 *     "How strongly the source backs a claim. Figures may only use EXPLICIT/DERIVED."
 *
 * — is enforced nowhere in the codebase. Verified 2026-09-16: no filter, no
 * assertion, no gate. pcs-structural-scientific-figures.js carries
 * support_status into the figure payload and renders the record regardless.
 *
 * A stated rule with no guard is a convention, not a constraint.
 *
 * The level semantics are NOT hardcoded here. They are read from the ingested
 * table's own level_definitions, so editing the data to weaken the rule is
 * visible as a data change and is caught by alignment-gate.test.js.
 *
 * Source of the rule: millennium-v3.0 section 3.3.
 *   "Level D is not an error: it can be a useful figure of speech. But it may
 *    not appear as a link in an argument. The rule adopted here is that
 *    inferences travel only along links of Level A or B; Level C links must be
 *    labelled as conjectural; Level D links carry no argumentative weight."
 */

export const DECISION = Object.freeze({
  ALLOWED: "ALLOWED",
  ALLOWED_WITH_LABEL: "ALLOWED_WITH_LABEL",
  REFUSED: "REFUSED",
  UNKNOWN_LEVEL: "UNKNOWN_LEVEL",
});

/**
 * A single decision. Never throws on an unknown level: an unrecognised level
 * fails closed, because "the table does not say" must not read as "permitted".
 */
export function figureLinkDecision(level, levelDefinitions) {
  const definition = levelDefinitions?.[level];
  if (!definition) {
    return Object.freeze({
      decision: DECISION.UNKNOWN_LEVEL,
      drawable: false,
      label_required: null,
      reason: `level ${JSON.stringify(level)} is not defined in the table; failing closed`,
    });
  }
  if (!definition.figure_eligible) {
    return Object.freeze({
      decision: DECISION.REFUSED,
      drawable: false,
      label_required: null,
      reason: `level ${level} (${definition.name}) carries no argumentative weight and must not appear as a link`,
    });
  }
  if (definition.label_required) {
    return Object.freeze({
      decision: DECISION.ALLOWED_WITH_LABEL,
      drawable: true,
      label_required: definition.label_required,
      reason: `level ${level} (${definition.name}) is drawable only while carrying the ${definition.label_required} label`,
    });
  }
  return Object.freeze({
    decision: DECISION.ALLOWED,
    drawable: true,
    label_required: null,
    reason: `level ${level} (${definition.name}) may carry an inference`,
  });
}

/** Partition a whole ingested alignment table. */
export function gateAlignmentTable(table) {
  const definitions = table?.level_definitions || {};
  const out = { allowed: [], allowed_with_label: [], refused: [], unknown_level: [] };
  for (const alignment of table?.alignments || []) {
    const verdict = figureLinkDecision(alignment.level, definitions);
    const row = Object.freeze({ ...alignment, verdict });
    if (verdict.decision === DECISION.ALLOWED) out.allowed.push(row);
    else if (verdict.decision === DECISION.ALLOWED_WITH_LABEL) out.allowed_with_label.push(row);
    else if (verdict.decision === DECISION.REFUSED) out.refused.push(row);
    else out.unknown_level.push(row);
  }
  return Object.freeze(out);
}

/**
 * The table's own limitation text must travel with it. Section 13.4 records
 * that the levels are the author's judgement and that borderline B/C cases are
 * disputable; a table shipped without that paragraph reads as measurement.
 */
export function limitationsPresent(table) {
  return Array.isArray(table?.author_stated_limitations) && table.author_stated_limitations.length > 0;
}

/**
 * An alignment table authored by the paper's own author is INFERRED, never
 * EXPLICIT. Ingesting it as EXPLICIT is the failure mode described in
 * 03_DATA_PROVENANCE/README.md.
 */
export function supportStatusAcceptable(table) {
  return table?.support_status === "INFERRED";
}
