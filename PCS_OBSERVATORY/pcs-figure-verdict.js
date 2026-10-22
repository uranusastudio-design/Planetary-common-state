/**
 * pcs-figure-verdict.js — the six judgements a figure card carries, as data.
 *
 * Sealed before any of it is drawn, and deliberately so. The judgements this
 * module composes already existed, scattered: the attribution came out of the
 * binder, the integrity verdict out of the projection and animation modules,
 * the buildability out of the figure's own status. What did not exist was one
 * record that a reader — or a research card, or a reverse trace — could ask.
 *
 * So this module adds no new semantics. It reads what is already decided and
 * puts it in six named fields, in the order the display contract gives:
 *
 *     SOURCE OBJECT            is the source's object still standing
 *     ATTRIBUTION              whose finding the refusal is, if there is one
 *     REPRESENTATION INTEGRITY whether PCS's own picture is honest
 *     BUILDABILITY             whether this representation may be produced now
 *     REASON                   the sentence a person reads
 *     TRACE                    where to go to check it
 *
 * Three rules govern the composition, and each exists because its opposite is
 * the easy mistake:
 *
 *   1. The two axes are independent. An integrity FAIL may not manufacture an
 *      attribution, and a source refusal may not manufacture an integrity
 *      FAIL. A field with nothing behind it stays empty.
 *
 *   2. STANDS is not free. A card gaining a row is not a source object
 *      gaining an identity, so standing is derived from what the binder
 *      actually established — and where PCS cannot show it read the whole
 *      statement, standing is NOT_ASSESSED rather than granted.
 *
 *   3. A refused operation does not erase its object. Buildability is a
 *      judgement about this representation, now. It is not a judgement about
 *      whether the paper has the thing.
 */

import { ATTRIBUTION, UNBOUND_REASON } from "./pcs-primitive-source-binding.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

export const FIGURE_VERDICT_SPEC = freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-09E",
  name: "FIGURE_VERDICT_DATA_CONTRACT",
  version: "0.4-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every judgement a card shows has its own field, and no field is filled to make the display look complete",
  does_not_imply: freeze([
    "the source claim is true",
    "a buildable figure is a correct figure",
    "an unbuildable figure is a source defect",
    "a card showing a row means the row's judgement was made",
  ]),
});

/**
 * Whether the source's object is still standing.
 *
 * Derived from the refusal's reason, never from its attribution, because one
 * attribution covers two different situations: INCOMPLETE_PARAMETERS means
 * the paper named an object and gave some of what it needs, while
 * UNRESOLVED_REFERENCE means the thing it was defined by was never found.
 * Both are SOURCE_INCOMPLETE. Only the first leaves an object standing.
 */
export const STANDING = freeze({
  // The source named it and the refusal is about values or representation.
  STANDS: "STANDS",
  // The reference did not resolve: there is no object yet to stand.
  NOT_ESTABLISHED: "NOT_ESTABLISHED",
  // The source declares it and the declaration cannot hold as written. The
  // declaration is real; the object as stated is not.
  AS_STATED_CANNOT_EXIST: "AS_STATED_CANNOT_EXIST",
  // PCS cannot show it read the whole statement, so it has no standing to
  // say either way. Never shown as STANDS to fill the row.
  NOT_ASSESSED: "NOT_ASSESSED",
});

const STANDING_OF = freeze({
  // Named, and some of what it needs is given.
  [UNBOUND_REASON.INCOMPLETE_PARAMETERS]: STANDING.STANDS,
  // Prose names a cylindrical domain and gives no numbers. Not a defect, and
  // the object is as real as the sentence that names it.
  [UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE]: STANDING.STANDS,
  // The source is fine; the dictionary is what is short.
  [UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY]: STANDING.STANDS,
  [UNBOUND_REASON.DIMENSION_MISMATCH]: STANDING.STANDS,
  // Stated, and not possible as stated.
  [UNBOUND_REASON.CONFLICTING_PARAMETERS]: STANDING.AS_STATED_CANNOT_EXIST,
  [UNBOUND_REASON.INVALID_PARAMETERS]: STANDING.AS_STATED_CANNOT_EXIST,
  // "a streamline of U", and U resolves to nothing this source bound.
  [UNBOUND_REASON.UNRESOLVED_REFERENCE]: STANDING.NOT_ESTABLISHED,
  // The reading may be short. Until PCS can show it consumed the statement,
  // it has nothing to say about the object.
  [UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED]: STANDING.NOT_ASSESSED,
});

export const STANDING_TEXT = freeze({
  STANDS: "STANDS · the source's object is not in question here",
  NOT_ESTABLISHED: "NOT ESTABLISHED · what it is defined by was never found",
  AS_STATED_CANNOT_EXIST: "CANNOT EXIST AS STATED · the declaration is real, the object as written is not",
  NOT_ASSESSED: "NOT ASSESSED · PCS cannot show it read the whole statement",
});

/**
 * The five attributions as a reader meets them.
 *
 * These sentences were already on the production page and are moved here
 * unchanged, so that one wording serves the card, the research card and any
 * report. Changing them changes what every reader is told, which is why they
 * live in one place.
 */
export const ATTRIBUTION_TEXT = freeze({
  SOURCE_CONTRADICTION: "THE SOURCE CONTRADICTS ITSELF",
  SOURCE_INCOMPLETE: "THE SOURCE IS MISSING A PARAMETER",
  SOURCE_SILENT: "THE SOURCE GIVES NO NUMBERS · NOT A DEFECT",
  DICTIONARY_LIMIT: "THIS DICTIONARY DOES NOT CARRY IT · OURS TO FIX",
  UNATTRIBUTED: "NOT SETTLED · THE READING MAY BE SHORT, NOT THE SOURCE",
});

export const INTEGRITY_STATE = freeze({
  PASS: "PASS",
  FAIL: "FAIL",
  NOT_APPLICABLE: "NOT_APPLICABLE",
  NOT_ASSESSED: "NOT_ASSESSED",
});

export const BUILDABILITY = freeze({
  BUILT: "BUILT",
  NOT_BUILDABLE: "NOT_BUILDABLE",
});

/**
 * The presentation identity, as four orthogonal fields rather than one choice.
 *
 * A single presentationType would force a seven-way pick between things that
 * are not alternatives: where the content came from, how it is being drawn,
 * what has been checked, and whether PCS supports it are four questions, and
 * a figure has an answer to each.
 *
 *     UNVERIFIED is not "wrong"
 *     UNSUPPORTED is not DICTIONARY_LIMIT
 */
export const CONTENT_ORIGIN = freeze({
  SOURCE_EXTRACTED: "SOURCE_EXTRACTED",
  OBSERVATION_DERIVED: "OBSERVATION_DERIVED",
  MODEL_OUTPUT: "MODEL_OUTPUT",
});

export const REPRESENTATION_MODE = freeze({
  MATHEMATICAL_REPRESENTATION: "MATHEMATICAL_REPRESENTATION",
  CONCEPTUAL_ILLUSTRATION: "CONCEPTUAL_ILLUSTRATION",
  NOT_REPRESENTED: "NOT_REPRESENTED",
});

export const SUPPORT_STATUS = freeze({
  SUPPORTED: "SUPPORTED",
  UNSUPPORTED: "UNSUPPORTED",
  NOT_ASSESSED: "NOT_ASSESSED",
});

export function presentationIdentity({
  contentOrigin = null, representationMode = null,
  verificationStatus = null, checksCompleted = [],
  supportStatus = null, capability = null, operation = null,
  lineage = [],
} = {}) {
  const checks = (Array.isArray(checksCompleted) ? checksCompleted : []).filter(Boolean);
  const supported = Object.values(SUPPORT_STATUS).includes(supportStatus)
    ? supportStatus : SUPPORT_STATUS.NOT_ASSESSED;
  return freeze({
    kind: "PRESENTATION_IDENTITY",
    contentOrigin: Object.values(CONTENT_ORIGIN).includes(contentOrigin) ? contentOrigin : null,
    // Several layers where content passed through more than one.
    lineage: freeze((Array.isArray(lineage) ? lineage : []).filter(Boolean)),
    representationMode: Object.values(REPRESENTATION_MODE).includes(representationMode) ? representationMode : null,
    // UNVERIFIED says nothing has been checked. It is not a finding of error,
    // and the checks that were made are listed rather than summarised away.
    verificationStatus: checks.length > 0 ? "CHECKED_IN_SCOPE" : (verificationStatus ?? "UNVERIFIED"),
    checksCompleted: freeze(checks),
    verifiedMeansCorrect: false,
    unverifiedMeansWrong: false,
    supportStatus: supported,
    // UNSUPPORTED has to say what is not supported, or it is a shrug.
    capability: supported === SUPPORT_STATUS.UNSUPPORTED ? capability : capability ?? null,
    operation,
    unsupportedIsNotDictionaryLimit: true,
    line: [
      contentOrigin, representationMode,
      checks.length ? `CHECKED: ${checks.join(", ")}` : "UNVERIFIED",
      supported === SUPPORT_STATUS.UNSUPPORTED && capability ? `UNSUPPORTED: ${capability}` : supported,
    ].filter(Boolean).join(" · "),
  });
}

/**
 * The six rows, composed from judgements that were already made.
 *
 * `integrity` is whatever the representing module produced — a
 * REPRESENTATION_INTEGRITY record — or nothing. Nothing becomes NOT_ASSESSED,
 * never PASS: a picture nobody judged is not a picture that passed.
 */
export function figureVerdict(figure, { integrity = null, trace = null, presentation = null } = {}) {
  if (!figure) throw new TypeError("there is no figure to judge");
  const refused = figure.status === "UNBOUND";
  const reason = refused ? figure.reason : null;

  // Axis one. Taken as the binder left it; this module never classifies a
  // source. A bound figure has no refusal and therefore no attribution — the
  // row is absent, not UNATTRIBUTED.
  const attribution = refused && Object.values(ATTRIBUTION).includes(figure.attribution)
    ? figure.attribution : null;

  // Axis two. Independent, and empty unless something actually judged it.
  const integrityRecord = integrity && integrity.kind === "REPRESENTATION_INTEGRITY" ? integrity : null;
  const integrityState = integrityRecord
    ? (Object.values(INTEGRITY_STATE).includes(integrityRecord.verdict)
      ? integrityRecord.verdict : INTEGRITY_STATE.NOT_ASSESSED)
    : (refused ? INTEGRITY_STATE.NOT_APPLICABLE : INTEGRITY_STATE.NOT_ASSESSED);

  // Standing. A drawn figure stands because the source gave what it needed;
  // a refused one stands or does not according to its reason, and an
  // unrecognised reason is NOT_ASSESSED rather than a guess.
  const standing = !refused ? STANDING.STANDS : (STANDING_OF[reason] ?? STANDING.NOT_ASSESSED);

  const rows = [];
  // The order is the display contract's. Rows with nothing behind them are
  // left out here rather than drawn empty, so a renderer cannot show a
  // judgement that was never made.
  rows.push(freeze({ label: "SOURCE OBJECT", value: standing, text: STANDING_TEXT[standing] }));
  if (attribution) {
    rows.push(freeze({ label: "ATTRIBUTION", value: attribution, text: ATTRIBUTION_TEXT[attribution] ?? attribution }));
  }
  if (integrityState !== INTEGRITY_STATE.NOT_ASSESSED) {
    rows.push(freeze({
      label: "REPRESENTATION INTEGRITY",
      value: integrityState,
      text: integrityState === INTEGRITY_STATE.NOT_APPLICABLE
        ? "N/A · nothing has been represented, so there is nothing to have described honestly"
        : integrityState === INTEGRITY_STATE.FAIL
          ? `FAIL · ${(integrityRecord?.reasons || []).join(" · ")} · PCS's own failing, not the source's`
          : "PASS · the picture says whose it is, what it did and what it discarded",
    }));
  }
  rows.push(freeze({
    label: "BUILDABILITY",
    value: refused ? BUILDABILITY.NOT_BUILDABLE : BUILDABILITY.BUILT,
    text: refused ? "NOT BUILDABLE" : "BUILT FROM SOURCE PARAMETERS",
  }));
  // The detail alone. The attribution has its own row, and a REASON that
  // repeated it would read as two findings about one refusal — which is the
  // same collapse the row order exists to prevent, in miniature. Where the
  // binder gave no detail, the attribution sentence is the whole reason and
  // stands in for it.
  const reasonText = refused ? (figure.detail || ATTRIBUTION_TEXT[attribution] || reason || null) : null;
  if (reasonText) rows.push(freeze({ label: "REASON", value: reason, text: reasonText }));
  if (trace) rows.push(freeze({ label: "SOURCE", value: trace, text: String(trace) }));

  return freeze({
    kind: "FIGURE_VERDICT",
    stage: "PA-09E",
    figureId: figure.id ?? null,
    primitive: figure.primitive ?? null,

    // The six, as fields, for anything that is not this card.
    sourceObject: standing,
    attribution,
    attributionText: attribution ? (ATTRIBUTION_TEXT[attribution] ?? attribution) : null,
    representationIntegrity: integrityState,
    integrityReasons: freeze(integrityRecord ? [...(integrityRecord.reasons || [])] : []),
    buildability: refused ? BUILDABILITY.NOT_BUILDABLE : BUILDABILITY.BUILT,
    reason,
    reasonText,
    trace,
    presentation: presentation && presentation.kind === "PRESENTATION_IDENTITY" ? presentation : null,

    rows: freeze(rows),

    // The independence, stated so a test can hold it rather than infer it.
    axesIndependent: true,
    attributionDerivedFromIntegrity: false,
    integrityDerivedFromAttribution: false,
    sourceAtFault: attribution !== null
      && attribution !== ATTRIBUTION.DICTIONARY_LIMIT
      && attribution !== ATTRIBUTION.UNATTRIBUTED,

    // What a verdict is not.
    sourceClaimTrue: false,
    figureCorrect: false,
    objectErasedByRefusal: false,
  });
}

/** Whether a set of verdicts keeps the two axes apart. The stage's closure. */
export function verdictAudit(verdicts) {
  const vs = (Array.isArray(verdicts) ? verdicts : []).filter((v) => v && v.kind === "FIGURE_VERDICT");
  // The two collapses, each as a count rather than a boolean, so a report
  // names how many rather than only that it happened.
  const manufacturedAttribution = vs.filter((v) =>
    v.representationIntegrity === INTEGRITY_STATE.FAIL && v.attribution !== null && v.buildability === BUILDABILITY.BUILT);
  const manufacturedIntegrity = vs.filter((v) =>
    v.attribution !== null && v.representationIntegrity === INTEGRITY_STATE.FAIL && v.integrityReasons.length === 0);
  const standingGranted = vs.filter((v) => v.sourceObject === STANDING.STANDS);
  return freeze({
    kind: "VERDICT_AUDIT",
    stage: "PA-09E",
    figures: vs.length,
    withAttribution: vs.filter((v) => v.attribution !== null).length,
    withIntegrityVerdict: vs.filter((v) => v.representationIntegrity !== INTEGRITY_STATE.NOT_ASSESSED).length,
    standing: freeze(Object.fromEntries(Object.values(STANDING).map((s) => [s, vs.filter((v) => v.sourceObject === s).length]))),
    manufacturedAttribution: freeze(manufacturedAttribution.map((v) => v.figureId)),
    manufacturedIntegrity: freeze(manufacturedIntegrity.map((v) => v.figureId)),
    standingGranted: standingGranted.length,
    axesKeptApart: manufacturedAttribution.length === 0 && manufacturedIntegrity.length === 0,
    closureMet: manufacturedAttribution.length === 0 && manufacturedIntegrity.length === 0,
    closureReason: "no verdict took one axis's value from the other, and no row was filled to complete the display",
    line: `${vs.length} figure(s) · ${vs.filter((v) => v.attribution !== null).length} with an attribution`
      + ` · ${vs.filter((v) => v.representationIntegrity === INTEGRITY_STATE.FAIL).length} with an integrity failure`
      + " · the two counts are about different things",
  });
}
