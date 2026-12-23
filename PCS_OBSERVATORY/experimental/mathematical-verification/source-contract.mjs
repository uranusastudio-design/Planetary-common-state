/** PCS-MVL U4 · Source and semantic contract.
 *
 * U1-U3 decide mathematics they are GIVEN. This module is about what they are
 * given: whether the thing handed to a frozen engine is the thing the author
 * wrote, and what a result about it may therefore be said to be a result
 * about.
 *
 * The measurement that produced this module is in the audit of 2026-12-18.
 * Three control statements - one complete, one with a condition removed and
 * so false, one with a quantifier weakened and so trivial - went through the
 * paper-import and statement-extraction path and came out IDENTICAL. The
 * engines never saw a difference because no difference reached them.
 *
 * Four rules, each of which was a ruling before it was code:
 *
 * 1. The gate stands between a RESULT and the sentence "the author's claim is
 *    X". It never stands between a user and the engine. Exploratory
 *    computation on a hand-typed formula is always allowed, and a U4 that
 *    blocks it has misread its own job.
 *
 * 2. Obtainable, analysable locally and redistributable are three independent
 *    questions. None is inferred from another, and none from a field about
 *    something else: `contentIsUntrusted` is a SECURITY property about bytes
 *    from outside, not a copyright grant.
 *
 * 3. A caller declaring equivalence is not evidence of equivalence. If
 *    passing ESTABLISHED were believed, this module would be a field and not
 *    a gate.
 *
 * 4. Refusing well is not reading well. These gates can be accepted while
 *    quantifier and scope ANALYSIS stay NOT_ESTABLISHED, and passing them
 *    must never be written up as PCS having gained that analysis.
 */

import { sha256Hex } from './sha256.mjs';

export const SOURCE_CONTRACT_VERSION = 'pcs-mvl-source-contract-0.2.0';

/* ------------------------------------------------------------ 01 the hash
 *
 * One rule, written down because a hashing rule that is not written down is
 * not reproducible: SHA-256 over the exact UTF-8 bytes of the string, with no
 * normalisation whatever. Not Unicode normalisation, not whitespace
 * collapsing, not LaTeX canonicalisation.
 *
 * The temptation is to normalise so that `x+1` and `x + 1` hash alike. That
 * temptation is refused here. Whitespace inside a LaTeX token changes
 * mathematics (`\\int_0^1` against `\\int_0 ^1` is benign; `x^{12}` against
 * `x^{1 2}` is not), and a normaliser that knows which is which is a LaTeX
 * semantic engine, which PCS does not have and is not building. So the rule is
 * byte equality, and two spellings of one formula hash differently and are
 * treated as two transcriptions. That is a false NEGATIVE - it under-claims -
 * and this layer is allowed to under-claim.
 */
export const HASH_RULE = Object.freeze({
  algorithm: 'SHA-256',
  over: 'the exact UTF-8 bytes of the text, byte for byte',
  normalisation: 'NONE',
  why: 'Any normalisation able to equate two spellings of a formula is a judgement about mathematical meaning. PCS has no LaTeX semantic engine, so it makes no such judgement and compares bytes.',
  consequence: 'Two spellings of the same formula have different hashes and are treated as different transcriptions. This under-claims, never over-claims.',
});

/** SHA-256 of the exact bytes. The only hashing this contract performs. */
export const contentDigest = (text) => sha256Hex(text);

/* Content in hand is a string or a Node Buffer, as before. A browser has no
 * Buffer, so there only a string is; naming the global bare would throw instead
 * of answering. Bytes of any other kind are refused in both places, and the
 * verification is then NOT_PERFORMED rather than assumed. */
const isNodeBuffer = (value) => typeof Buffer !== 'undefined' && Buffer.isBuffer(value);

export class ContractError extends Error {
  constructor(code, message) { super(message); this.name = 'ContractError'; this.code = code; }
}
const fail = (code, message) => { throw new ContractError(code, message); };

/** Also goes into what is frozen already: a frozen object can hold open ones. */
const deepFreeze = (value, seen = new Set()) => {
  if (value && typeof value === 'object' && !seen.has(value)) {
    seen.add(value);
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item, seen);
  }
  return value;
};

const requireString = (value, name) => {
  if (typeof value !== 'string' || !value.trim()) fail('INVALID_FIELD', `${name} must be a non-empty string.`);
};

/* ---------------------------------------------------------------- 02 licence
 *
 * Three permissions, three records, no inference between them.
 */

export const PERMISSION = Object.freeze({
  ESTABLISHED: 'ESTABLISHED',
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
  DENIED: 'DENIED',
});

export const PERMISSION_MEANING = Object.freeze({
  ESTABLISHED: 'A named basis grants this permission. The basis is recorded beside it.',
  NOT_ESTABLISHED: 'Nobody has established it either way. NOT a denial, and NOT a grant - it is the absence of a finding, and the default.',
  DENIED: 'A named basis withholds this permission.',
});

/** The three questions, named so they cannot be collapsed into one. */
export const PERMISSION_QUESTIONS = Object.freeze({
  obtain: 'May the document be obtained at all?',
  localAnalysis: 'May it be read and analysed on this machine?',
  redistribute: 'May its content be published onward by PCS?',
});

const permission = (value, basis, label) => {
  if (!Object.values(PERMISSION).includes(value)) {
    fail('INVALID_PERMISSION', `${label} must be one of ${Object.values(PERMISSION).join(', ')}.`);
  }
  // A permission that claims to be settled must say on what. Without a basis
  // it is an opinion, and an opinion is NOT_ESTABLISHED.
  if (value !== PERMISSION.NOT_ESTABLISHED) requireString(basis, `${label}.basis`);
  return { status: value, basis: basis ?? null, question: PERMISSION_QUESTIONS[label] };
};

/**
 * The licence triple. Every field defaults to NOT_ESTABLISHED, and nothing
 * here reads the registry's `sourceStatus` or `contentIsUntrusted`: the first
 * says the source was confirmed to be what it claims, the second that its
 * bytes came from outside. Neither is a licence.
 */
export function licenceTriple({
  licenceName = null,
  obtain = PERMISSION.NOT_ESTABLISHED, obtainBasis = null,
  localAnalysis = PERMISSION.NOT_ESTABLISHED, localAnalysisBasis = null,
  redistribute = PERMISSION.NOT_ESTABLISHED, redistributeBasis = null,
} = {}) {
  return deepFreeze({
    licenceName,
    obtain: permission(obtain, obtainBasis, 'obtain'),
    localAnalysis: permission(localAnalysis, localAnalysisBasis, 'localAnalysis'),
    redistribute: permission(redistribute, redistributeBasis, 'redistribute'),
    inferenceBetweenPermissions: 'NONE',
    note: 'Public readability is not redistribution authority. These three are recorded separately and never derived from each other or from sourceStatus or contentIsUntrusted.',
  });
}

/** May the original text go into a publicly served file? Only one field decides. */
export const mayPublishSourceText = (triple) =>
  triple?.redistribute?.status === PERMISSION.ESTABLISHED;

/* ------------------------------------------------- 03 transcription + semantics
 *
 * The record that says what was handed to the engines, and on whose word.
 */

export const EQUIVALENCE_BASIS = Object.freeze({
  AI_ASSISTED: 'AI_ASSISTED',
  HUMAN_REVIEW: 'HUMAN_REVIEW',
  FORMAL_PROOF: 'FORMAL_PROOF',
});

export const EQUIVALENCE_BASIS_MEANING = Object.freeze({
  AI_ASSISTED: 'A language model read the original and the transcription and reported them equivalent. This NEVER establishes equivalence by itself, on the same rule that forces an AI_ASSISTED extraction to HOLD in the registry.',
  HUMAN_REVIEW: 'A named person compared the two and signed the comparison, within a scope they stated. It establishes equivalence WITHIN THAT SCOPE and is not a formal proof.',
  FORMAL_PROOF: 'A machine checked that the two denote the same mathematical object. Not available in this build: Lean is not installed and no formal checker is wired.',
});

export const EQUIVALENCE_STATUS = Object.freeze({
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
  ESTABLISHED_WITHIN_SCOPE: 'ESTABLISHED_WITHIN_SCOPE',
  INCONSISTENT: 'INCONSISTENT',
});

export const EQUIVALENCE_MEANING = Object.freeze({
  NOT_ESTABLISHED: 'Nothing has shown the machine-readable form to mean what the original says. The default, and not a defect.',
  ESTABLISHED_WITHIN_SCOPE: 'A named reviewer established it, for the scope they wrote down. Outside that scope it is still NOT_ESTABLISHED.',
  INCONSISTENT: 'The two were compared and found to differ. Computation on the transcription is still legitimate research; attributing its result to the paper is not.',
});

/* The review scope, in a form a gate can read.
 *
 * `reviewScope` is a sentence a reviewer wrote. It was recorded from the
 * beginning and read by nothing, which is how a review of one equation came
 * to carry the same weight as a review of a whole statement. A sentence
 * cannot be the gate's input, because reading it would need exactly the
 * natural-language understanding this layer does not have and is not
 * acquiring. So the reviewer also ticks boxes.
 *
 * Six aspects. The default for each is NOT_ESTABLISHED, which is neither a
 * yes nor a no: nobody said.
 */
export const REVIEW_ASPECT = Object.freeze({
  formula: 'formula',
  domain: 'domain',
  assumptions: 'assumptions',
  quantifiers: 'quantifiers',
  scope: 'scope',
  wholeStatement: 'wholeStatement',
});

export const REVIEW_MARK = Object.freeze({
  REVIEWED: 'REVIEWED',
  NOT_REVIEWED: 'NOT_REVIEWED',
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
});

export const REVIEW_COVERAGE = Object.freeze({
  WHOLE_STATEMENT: 'WHOLE_STATEMENT',
  PARTIAL: 'PARTIAL',
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
});

const ASPECTS_BELOW_THE_WHOLE = ['formula', 'domain', 'assumptions', 'quantifiers', 'scope'];

/**
 * Read the ticked boxes. No sentence is parsed, no aspect is inferred from
 * another, and a partial review is NEVER promoted: five of five ticked is
 * WHOLE_STATEMENT only because five of five is what the whole statement is
 * made of, and `wholeStatement: REVIEWED` says so directly.
 */
export function reviewScopeStructured(marks = {}) {
  const out = {};
  for (const aspect of Object.keys(REVIEW_ASPECT)) {
    const mark = marks[aspect] ?? REVIEW_MARK.NOT_ESTABLISHED;
    if (!Object.values(REVIEW_MARK).includes(mark)) {
      fail('INVALID_REVIEW_MARK', `${aspect} must be one of ${Object.values(REVIEW_MARK).join(', ')}.`);
    }
    out[aspect] = mark;
  }
  const everyPart = ASPECTS_BELOW_THE_WHOLE.every((a) => out[a] === REVIEW_MARK.REVIEWED);
  const anyPart = ASPECTS_BELOW_THE_WHOLE.some((a) => out[a] === REVIEW_MARK.REVIEWED);
  const coverage = (out.wholeStatement === REVIEW_MARK.REVIEWED || everyPart)
    ? REVIEW_COVERAGE.WHOLE_STATEMENT
    : anyPart ? REVIEW_COVERAGE.PARTIAL : REVIEW_COVERAGE.NOT_ESTABLISHED;
  return deepFreeze({
    marks: out,
    coverage,
    notReviewed: Object.entries(out)
      .filter(([, mark]) => mark !== REVIEW_MARK.REVIEWED)
      .map(([aspect]) => aspect),
    coverageMeans: coverage === REVIEW_COVERAGE.WHOLE_STATEMENT
      ? 'The reviewer marked the whole statement, or every part of it, as reviewed.'
      : coverage === REVIEW_COVERAGE.PARTIAL
        ? 'Some aspects were reviewed and others were not. A partial review establishes equivalence for the aspects marked REVIEWED and for nothing else; it is never read as covering the statement.'
        : 'No aspect was marked REVIEWED. Nobody said what was looked at.',
    inference: 'NONE. Marks are read as given; no aspect is derived from another and no sentence is parsed.',
  });
}

/**
 * One transcription: what the author wrote, what the engines were given, and
 * what connects them.
 *
 * `equivalence` cannot be asserted into existence. A caller asking for
 * ESTABLISHED_WITHIN_SCOPE with no reviewer, no scope or an AI basis is
 * DOWNGRADED to NOT_ESTABLISHED and told why, in `statusForced`. This mirrors
 * `addExtraction`, which has forced AI_ASSISTED extractions to HOLD since the
 * registry was written.
 */
export function transcriptionRecord({
  id,
  originalRepresentation,
  machineReadableRepresentation,
  conversionMethod,
  tool = null,
  toolVersion = null,
  equivalence = EQUIVALENCE_STATUS.NOT_ESTABLISHED,
  equivalenceBasis = null,
  reviewer = null,
  reviewScope = null,
  reviewMarks = null,
  reviewedOriginalHash = null,
  reviewedMachineReadableHash = null,
  reviewedSemanticsHash = null,
  evidence = [],
  notes = [],
}) {
  requireString(id, 'id');
  requireString(originalRepresentation, 'originalRepresentation');
  requireString(machineReadableRepresentation, 'machineReadableRepresentation');
  requireString(conversionMethod, 'conversionMethod');
  if (!Object.values(EQUIVALENCE_STATUS).includes(equivalence)) {
    fail('INVALID_EQUIVALENCE', `equivalence must be one of ${Object.values(EQUIVALENCE_STATUS).join(', ')}.`);
  }
  if (equivalenceBasis !== null && !Object.values(EQUIVALENCE_BASIS).includes(equivalenceBasis)) {
    fail('INVALID_BASIS', `equivalenceBasis must be one of ${Object.values(EQUIVALENCE_BASIS).join(', ')}.`);
  }

  // Bind the review to the bytes it covers, not to the record's name. The
  // hashes are computed HERE from the strings in hand, never accepted from
  // the caller: a hash a caller supplies is a claim about content, and this
  // module does not take claims about content.
  const originalHash = contentDigest(originalRepresentation);
  const machineReadableHash = contentDigest(machineReadableRepresentation);
  const scope = reviewScopeStructured(reviewMarks ?? {});

  let status = equivalence;
  let statusForced = null;
  if (equivalence === EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE) {
    if (equivalenceBasis === EQUIVALENCE_BASIS.AI_ASSISTED) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'An AI_ASSISTED reading does not establish semantic equivalence, whoever asks. The registry forces AI_ASSISTED extractions to HOLD for the same reason, and a transcription is not a weaker kind of extraction.';
    } else if (equivalenceBasis === EQUIVALENCE_BASIS.FORMAL_PROOF) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'FORMAL_PROOF is not available in this build: no formal checker is wired and Lean is not installed. A basis that cannot be produced cannot be claimed.';
    } else if (equivalenceBasis === null) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'No basis was given. Declaring equivalence is not evidence of equivalence.';
    } else if (!reviewer || !reviewScope) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'A HUMAN_REVIEW establishment needs a named reviewer and a written scope. A review whose scope is unstated cannot be read as covering anything in particular.';
    } else if (!Array.isArray(evidence) || evidence.length === 0) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'No evidence was recorded. The reviewer may well be right; the record cannot show it.';
    } else if (!reviewedOriginalHash || !reviewedMachineReadableHash) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'The review does not name the content it covers. Evidence bound to an identifier and a reviewer\u2019s name, and not to the text itself, establishes equivalence for whatever text later arrives under that identifier - which is to say, for nothing.';
    } else if (reviewedOriginalHash !== originalHash || reviewedMachineReadableHash !== machineReadableHash) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = `The review names different content than this record holds. Reviewed ${reviewedOriginalHash.slice(0, 12)}\u2026 / ${reviewedMachineReadableHash.slice(0, 12)}\u2026; this record is ${originalHash.slice(0, 12)}\u2026 / ${machineReadableHash.slice(0, 12)}\u2026. The hashing rule is byte equality with no normalisation, so a changed space is enough to land here; that is deliberate, and the remedy is a fresh review, not a looser rule.`;
    } else if (!reviewedSemanticsHash) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = 'The review does not name the semantics it covered. Two representations can match while the domain, the assumptions or the order of the quantifiers beneath them have been replaced, and a review that names only the text would carry over to all of it.';
    } else if (scope.coverage !== REVIEW_COVERAGE.WHOLE_STATEMENT) {
      status = EQUIVALENCE_STATUS.NOT_ESTABLISHED;
      statusForced = scope.coverage === REVIEW_COVERAGE.PARTIAL
        ? `A partial review was offered for the whole statement. Not reviewed: ${scope.notReviewed.join(', ')}. The aspects marked REVIEWED stand as reviewed; the statement does not.`
        : 'No aspect of the review is marked REVIEWED. A written sentence about the scope is kept for a human reader, but the gate reads the marks, because reading the sentence would need the language understanding this layer does not have.';
    }
  }

  return deepFreeze({
    id,
    originalRepresentation,
    machineReadableRepresentation,
    conversionMethod,
    tool, toolVersion,
    equivalence: status,
    equivalenceRequested: equivalence,
    equivalenceBasis,
    basisMeans: equivalenceBasis ? EQUIVALENCE_BASIS_MEANING[equivalenceBasis] : null,
    originalHash,
    machineReadableHash,
    hashRule: HASH_RULE,
    reviewer, reviewScope,
    reviewScopeStructured: scope,
    reviewCoverage: scope.coverage,
    reviewedOriginalHash, reviewedMachineReadableHash, reviewedSemanticsHash,
    reviewIsBoundToContent:
      Boolean(reviewedOriginalHash && reviewedMachineReadableHash)
      && reviewedOriginalHash === originalHash
      && reviewedMachineReadableHash === machineReadableHash,
    evidence: [...evidence],
    statusForced,
    means: EQUIVALENCE_MEANING[status],
    notes: [...notes],
  });
}

/* ------------------------------------------- the semantic snapshot (P0-A)
 *
 * D-U4-07: binding a review to the two representations left the SEMANTICS
 * beside them unbound. Domain, assumptions and quantifier order could be
 * replaced wholesale after a review and the establishment carried over - the
 * same mistake as D-U4-04, one field short of where it was fixed.
 *
 * So the semantic record gets a hash too. Two rules decide its shape:
 *
 * 1. ORDER IS MEANING. `forall x, exists y` and `exists y, forall x` are
 *    different statements. Sorting a quantifier list to make hashing stable
 *    would erase the difference, so quantifier order is preserved exactly as
 *    written and only OBJECT KEYS are sorted, which carry no meaning.
 *
 * 2. ABSENT, EMPTY and NOT_ESTABLISHED are three different things, and are
 *    serialised as three different tokens. A field nobody filled in is not a
 *    field someone filled in with nothing.
 */

export const SEMANTIC_ABSENCE = Object.freeze({
  ABSENT: '\u0000ABSENT',                  // the key is not present at all
  NULL: '\u0000NULL',                      // present and explicitly empty
  EMPTY_LIST: '\u0000EMPTY_LIST',          // present, a list, nothing in it
  NOT_ESTABLISHED: '\u0000NOT_ESTABLISHED', // present, and nobody has decided
});

export const SEMANTIC_SNAPSHOT_RULE = Object.freeze({
  serialisation: 'Object keys sorted; ARRAY ORDER PRESERVED; absent, null, empty-list and NOT_ESTABLISHED written as four distinct tokens.',
  whyOrderIsKept: 'Quantifier order is mathematical content. Sorting it for stable hashing would make "for all x there exists y" and "there exists y for all x" hash alike, which is the error this binding exists to prevent.',
  hash: HASH_RULE,
  covers: ['domain', 'assumptions', 'freeVariables', 'boundVariables', 'parameters', 'quantifiers', 'quantifierScope', 'boundaryConditions', 'initialConditions', 'applicabilityLimits'],
  doesNotEstablish: 'That the recorded semantics are CORRECT. The hash shows that what a reviewer saw is what a gate later reads. Whether it describes the paper is the reviewer\u2019s judgement, and PCS does not check it.',
});

/** Deterministic text for a value: keys sorted, array order untouched. */
function canonicalise(value) {
  if (value === undefined) return JSON.stringify(SEMANTIC_ABSENCE.ABSENT);
  if (value === null) return JSON.stringify(SEMANTIC_ABSENCE.NULL);
  if (Array.isArray(value)) {
    if (!value.length) return JSON.stringify(SEMANTIC_ABSENCE.EMPTY_LIST);
    // Order preserved. This is the rule that cannot be relaxed.
    return `[${value.map(canonicalise).join(',')}]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalise(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** The ten semantic fields, in a fixed order, as one canonical string. */
export function semanticSnapshotText(record) {
  const field = (name) => (record && name in record ? record[name] : undefined);
  const ordered = SEMANTIC_SNAPSHOT_RULE.covers
    .map((name) => `${JSON.stringify(name)}:${canonicalise(field(name))}`)
    .join(',');
  return `pcs-semantic-snapshot-1{${ordered}}`;
}

export const semanticSnapshotHash = (record) => contentDigest(semanticSnapshotText(record));

/** Everything about a claim's semantics that U4 records and does not analyse. */
export const SEMANTIC_FIELD = Object.freeze({
  NOT_STATED: 'NOT_STATED',
  RECORDED: 'RECORDED',
});

export const QUANTIFIER = Object.freeze({
  UNIVERSAL: 'UNIVERSAL',
  EXISTENTIAL: 'EXISTENTIAL',
  NOT_STATED: 'NOT_STATED',
});

/**
 * The semantic record. Every field is something a HUMAN writes down, read
 * back by this module and never inferred by it.
 *
 * `analysisCapability` is NOT_ESTABLISHED and stays there. PCS does not parse
 * quantifiers or analyse scope, and this record existing does not change that
 * - it only stops the absence from being silent. U3 already emits
 * `"quantifier": "NOT_STATED"` from `parameter_conditions`; this is where that
 * admission is answered, not where it is resolved.
 */
export function semanticRecord({
  freeVariables = [], boundVariables = [], parameters = [],
  quantifiers = [], quantifierScope = null,
  domain = null, boundaryConditions = [], assumptions = [],
  initialConditions = [], applicabilityLimits = [],
} = {}) {
  for (const q of quantifiers) {
    if (!Object.values(QUANTIFIER).includes(q?.kind)) {
      fail('INVALID_QUANTIFIER', `each quantifier needs a kind from ${Object.values(QUANTIFIER).join(', ')}.`);
    }
    requireString(q.variable, 'quantifier.variable');
  }
  const stated = (list) => (Array.isArray(list) && list.length ? SEMANTIC_FIELD.RECORDED : SEMANTIC_FIELD.NOT_STATED);
  const fields = {
    freeVariables: [...freeVariables],
    boundVariables: [...boundVariables],
    parameters: [...parameters],
    quantifiers: quantifiers.map((q) => ({ ...q })),
    quantifierScope,
    domain,
    boundaryConditions: [...boundaryConditions],
    initialConditions: [...initialConditions],
    applicabilityLimits: [...applicabilityLimits],
    assumptions: [...assumptions],
  };
  return deepFreeze({
    ...fields,
    snapshotHash: semanticSnapshotHash(fields),
    snapshotRule: SEMANTIC_SNAPSHOT_RULE,
    recorded: {
      quantifiers: stated(quantifiers),
      quantifierScope: quantifierScope ? SEMANTIC_FIELD.RECORDED : SEMANTIC_FIELD.NOT_STATED,
      boundVariables: stated(boundVariables),
      assumptions: stated(assumptions),
      domain: domain ? SEMANTIC_FIELD.RECORDED : SEMANTIC_FIELD.NOT_STATED,
    },
    analysisCapability: 'NOT_ESTABLISHED',
    analysisCapabilityMeans: 'These fields were RECORDED by a person, not derived. PCS has no quantifier parser and no scope analyser; a complete record here is a complete transcription of someone else\u2019s reading, and a gate passing on it is not PCS having read the paper.',
  });
}

/* ------------------------------------------------------------ 04 eligibility
 *
 * The five layers, and the one thing they are allowed to decide.
 */

export const LAYER = Object.freeze({
  SOURCE: 'SOURCE',
  EXTRACTION: 'EXTRACTION',
  TRANSCRIPTION: 'TRANSCRIPTION',
  SEMANTICS: 'SEMANTICS',
  VERIFICATION: 'VERIFICATION',
});

export const LAYER_QUESTION = Object.freeze({
  SOURCE: 'Is the source and its version identified, hashed, and licensed for local analysis?',
  EXTRACTION: 'Is the extracted statement located in that source and not AI-produced?',
  TRANSCRIPTION: 'Is the machine-readable form established to mean what the original says?',
  SEMANTICS: 'Are the assumptions, quantifiers, scope and domain recorded?',
  VERIFICATION: 'Did a frozen engine reach a verdict on THIS machine-readable form, over the reviewed domain and assumptions?',
});

export const ATTRIBUTION = Object.freeze({
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  HOLD: 'HOLD',
  FORBIDDEN: 'FORBIDDEN',
  WITHIN_EVIDENCE_SCOPE: 'WITHIN_EVIDENCE_SCOPE',
});

export const ATTRIBUTION_MEANING = Object.freeze({
  NOT_APPLICABLE: 'No source was claimed. The result is about the formula as given, which is the whole of what was asked.',
  HOLD: 'A source was claimed but the contract is incomplete. The computation stands; saying it is about the author\u2019s claim does not.',
  FORBIDDEN: 'The transcription was compared with the original and found to differ. Computing on it remains legitimate research; presenting the result as the paper\u2019s is misattribution.',
  WITHIN_EVIDENCE_SCOPE: 'The contract holds. The result may be attributed to the author\u2019s claim, within the scope the evidence itself names and no further.',
});

/**
 * Whether a result may be attributed to the original paper - and, separately
 * and always, whether it may be computed at all.
 *
 * `mayComputeIndependently` is true unconditionally. It is a field rather than
 * an omission because the first thing a gate like this does wrong is to stop
 * being a gate and start being a wall. U1-U3 were independent before U4 and
 * remain independent after it.
 */
/* The execution layer is verified by `execution-record.mjs`, which imports
 * the frozen engine and therefore cannot be imported from here without a
 * cycle. It registers its verifier on load. If nothing has registered one,
 * an execution offered as evidence is treated as UNVERIFIABLE - this fails
 * CLOSED, so forgetting the import downgrades an attribution instead of
 * silently waving it through.
 */
let executionVerifier = null;
export function registerExecutionVerifier(fn) {
  if (typeof fn !== 'function') fail('INVALID_VERIFIER', 'An execution verifier must be a function.');
  executionVerifier = fn;
}
export const executionVerifierIsRegistered = () => executionVerifier !== null;

export function verifyExecution(execution, context) {
  if (!executionVerifier) {
    return {
      binding: execution ? 'UNVERIFIABLE' : 'NO_EXECUTION_RECORD',
      reasons: [execution
        ? 'no execution verifier is registered in this process, so an execution record cannot be checked; import execution-record.mjs'
        : 'no execution record was supplied, so nothing shows what was computed'],
      producedByThisProcess: false,
    };
  }
  return executionVerifier(execution, context);
}

export function eligibility({
  source = null,
  content = null,
  extraction = null,
  transcription = null,
  semantics = null,
  licence = null,
  execution = null,
} = {}) {
  const layers = {};

  // A hash that is present is not a hash that matches. The first version of
  // this gate checked `Boolean(source.sha256)`, which a stale or invented
  // hash satisfies exactly as well as a correct one. So the bytes are hashed
  // again here when they are in hand, and when they are NOT in hand the
  // verification is recorded as NOT_PERFORMED rather than assumed.
  let hashVerification = 'NOT_PERFORMED';
  if (source?.sha256 && (typeof content === 'string' || isNodeBuffer(content))) {
    hashVerification = contentDigest(content) === source.sha256 ? 'MATCHES' : 'MISMATCH';
  }
  const licenceOk = licence?.localAnalysis?.status === PERMISSION.ESTABLISHED;
  layers[LAYER.SOURCE] = {
    met: Boolean(source?.sha256 && source?.version && licenceOk) && hashVerification === 'MATCHES',
    question: LAYER_QUESTION.SOURCE,
    hashVerification,
    hashVerificationMeans: {
      MATCHES: 'The content in hand was re-hashed and equals the recorded hash.',
      MISMATCH: 'The content in hand does NOT hash to the recorded hash. One of the two is not what it claims; this gate does not guess which.',
      NOT_PERFORMED: 'No content was supplied, so no hash was compared. The recorded hash is unverified, and this is said rather than treated as a pass.',
    }[hashVerification],
    missing: [
      ...(source?.sha256 ? [] : ['no source hash']),
      ...(source?.version ? [] : ['no source version']),
      ...(licenceOk ? [] : ['local-analysis permission is not ESTABLISHED']),
      ...(hashVerification === 'MATCHES' ? [] : [`source hash ${hashVerification === 'MISMATCH' ? 'does not match the content' : 'was not verified against any content'}`]),
    ],
  };

  // An extraction satisfied in isolation says nothing. It has to be the
  // extraction from THIS source, at THIS version, with THESE bytes, and it
  // has to say where in the document it was found - otherwise four layers can
  // each be in order while belonging to four different documents.
  const boundToSource = Boolean(
    extraction && source
    && extraction.sourceId === source.id
    && extraction.sourceVersion === source.version
    && extraction.sourceSha256 === source.sha256,
  );
  const located = Boolean(extraction && (extraction.page || extraction.equationNumber || extraction.sourceExcerpt));
  layers[LAYER.EXTRACTION] = {
    met: Boolean(extraction && extraction.status === 'EXTRACTION_VERIFIED') && boundToSource && located,
    question: LAYER_QUESTION.EXTRACTION,
    boundToSource,
    missing: extraction
      ? [
        ...(extraction.status === 'EXTRACTION_VERIFIED' ? [] : [`extraction is ${extraction.status}`]),
        ...(boundToSource ? [] : [source
          ? `extraction is not bound to this source at this version (extraction says ${extraction.sourceId ?? 'no source'} ${extraction.sourceVersion ?? 'no version'}, source is ${source.id} ${source.version})`
          : 'no source record to bind the extraction to']),
        ...(located ? [] : ['extraction has no locator: no page, equation number or quoted excerpt']),
      ]
      : ['no extraction record'],
  };

  const equivalence = transcription?.equivalence ?? EQUIVALENCE_STATUS.NOT_ESTABLISHED;
  // The transcription must be of the extraction in hand, and `transcriptionRecord`
  // must have found the review bound to the content. Both are re-read here
  // rather than trusted, because this is the gate and that was the producer.
  const boundToExtraction = Boolean(
    transcription && extraction && transcription.extractionId === extraction.id,
  );
  const transcribesTheExtraction = Boolean(
    transcription && extraction
    && transcription.originalHash === contentDigest(extraction.latex ?? ''),
  );
  layers[LAYER.TRANSCRIPTION] = {
    met: equivalence === EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE
      && transcription?.reviewIsBoundToContent === true
      && transcription?.reviewCoverage === REVIEW_COVERAGE.WHOLE_STATEMENT
      && boundToExtraction && transcribesTheExtraction,
    inconsistent: equivalence === EQUIVALENCE_STATUS.INCONSISTENT,
    question: LAYER_QUESTION.TRANSCRIPTION,
    reviewCoverage: transcription?.reviewCoverage ?? REVIEW_COVERAGE.NOT_ESTABLISHED,
    missing: [
      ...(equivalence === EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE ? [] : [`semantic equivalence is ${equivalence}`]),
      ...(!transcription || transcription.reviewIsBoundToContent ? [] : ['the review is not bound to the content it covers']),
      ...(!transcription || transcription.reviewCoverage === REVIEW_COVERAGE.WHOLE_STATEMENT ? []
        : [`review coverage is ${transcription.reviewCoverage}; not reviewed: ${transcription.reviewScopeStructured?.notReviewed?.join(', ') ?? 'unknown'}`]),
      ...(!transcription || boundToExtraction ? [] : ['the transcription is not bound to this extraction']),
      ...(!transcription || !extraction || transcribesTheExtraction ? [] : ['the transcription\u2019s original text is not the extracted statement']),
    ],
  };

  const recorded = semantics?.recorded ?? {};
  const semanticGaps = Object.entries(recorded)
    .filter(([, value]) => value === SEMANTIC_FIELD.NOT_STATED)
    .map(([key]) => `${key} NOT_STATED`);
  // D-U4-07. The review names a semantic snapshot; this must be that
  // snapshot. Recomputed from the record in hand rather than read off it, so
  // a hand-made object claiming a hash does not pass.
  const snapshotNow = semantics ? semanticSnapshotHash(semantics) : null;
  const reviewedSnapshot = transcription?.reviewedSemanticsHash ?? null;
  const semanticsMatchTheReview = Boolean(snapshotNow && reviewedSnapshot && snapshotNow === reviewedSnapshot);
  layers[LAYER.SEMANTICS] = {
    met: Boolean(semantics) && semanticGaps.length === 0
      && (transcription ? semanticsMatchTheReview : true),
    question: LAYER_QUESTION.SEMANTICS,
    snapshotHash: snapshotNow,
    reviewedSnapshotHash: reviewedSnapshot,
    boundToTheReview: semanticsMatchTheReview,
    missing: semantics
      ? [
        ...semanticGaps,
        ...(!transcription || semanticsMatchTheReview ? []
          : [reviewedSnapshot
            ? 'the semantic record is not the one the review covered; domain, assumptions or quantifier order have changed since'
            : 'the review does not name any semantic snapshot']),
      ]
      : ['no semantic record'],
  };

  // D-U4-06. The verdict is still the engines'; what this layer decides is
  // whether the verdict in hand is a verdict about THIS proposition. An
  // execution bound to nothing is not a defect in the computation - it is a
  // computation that may not be reported as being about the paper.
  //
  // Only when one is OFFERED. A contract with no computation yet is not a
  // contract with a wrong computation: the first is a paper whose statement
  // has been established and not yet checked, and reading it as a failure
  // would make the gate a wall. What may not happen is attributing a RESULT
  // without this layer, and that is enforced in `attributeResult` and in
  // `buildReport`, where results actually appear.
  const executionCheck = execution === null
    ? null
    : verifyExecution(execution, { transcription, semantics });
  layers[LAYER.VERIFICATION] = {
    met: executionCheck ? executionCheck.binding === 'BOUND' : null,
    question: LAYER_QUESTION.VERIFICATION,
    binding: executionCheck?.binding ?? 'NOT_OFFERED',
    executedExpression: executionCheck?.executedExpression ?? null,
    executedDomain: executionCheck?.executedDomain ?? null,
    missing: executionCheck
      ? executionCheck.reasons
      : ['no execution was offered with this contract. This is not a failure of the contract; it is a claim that has not been computed yet. A RESULT may not be attributed without this layer.'],
  };

  const claimsASource = Boolean(source || extraction || transcription);
  const contractLayers = [LAYER.SOURCE, LAYER.EXTRACTION, LAYER.TRANSCRIPTION, LAYER.SEMANTICS,
    ...(executionCheck ? [LAYER.VERIFICATION] : [])];
  const unmet = contractLayers.filter((name) => layers[name].met !== true);

  let attribution;
  if (!claimsASource) attribution = ATTRIBUTION.NOT_APPLICABLE;
  else if (layers[LAYER.TRANSCRIPTION].inconsistent) attribution = ATTRIBUTION.FORBIDDEN;
  else if (unmet.length) attribution = ATTRIBUTION.HOLD;
  else attribution = ATTRIBUTION.WITHIN_EVIDENCE_SCOPE;

  const record = deepFreeze({
    schemaVersion: SOURCE_CONTRACT_VERSION,
    computedBy: SOURCE_CONTRACT_VERSION,
    trustBoundary: TRUST_BOUNDARY,
    layers,
    unmetLayers: unmet,
    attribution,
    attributionMeans: ATTRIBUTION_MEANING[attribution],
    mayComputeIndependently: true,
    mayComputeIndependentlyMeans: 'Always true. The contract governs what a result may be SAID to be about, never whether it may be computed. A formula handed to PCS is checked on its own terms whatever is or is not known about its provenance.',
    analysisCapability: {
      quantifier: 'NOT_ESTABLISHED',
      scope: 'NOT_ESTABLISHED',
      latexSemanticEquivalence: 'NOT_ESTABLISHED',
      means: 'A gate that correctly HOLDS a claim whose semantics are unrecorded has done its job. It has not acquired the ability to read quantifiers, and no passing gate may be reported as if it had.',
    },
  });
  COMPUTED_HERE.add(record);
  return record;
}

/**
 * Was this verdict computed by `eligibility()` in this process?
 *
 * Read the boundary before relying on it. The set below is a WeakSet of
 * object identities, so it answers one question only: is this the very object
 * that function returned. It is NOT a signature, NOT a credential, and NOT
 * tamper-proof - any code in this process can call `eligibility()` with
 * fabricated records and get a genuine verdict out, and nothing here survives
 * being written to JSON and read back.
 *
 * What it does buy is the thing D-U4-01 was about: a caller can no longer
 * skip the rules by writing the CONCLUSION by hand. To get WITHIN_EVIDENCE_SCOPE
 * they must now supply primary records, every one of which is re-hashed and
 * re-bound above. The forgery that remains is forging the evidence, which is
 * a different and much harder act than typing a status string, and one no
 * in-process check can prevent.
 */
const COMPUTED_HERE = new WeakSet();
export const wasComputedHere = (record) => COMPUTED_HERE.has(record);

export const TRUST_BOUNDARY = Object.freeze({
  checked: 'Every layer verdict is recomputed from primary records on each call: the source hash is compared against the bytes, the extraction is bound to the source id, version and hash, the transcription is bound to the extraction and to the reviewed bytes, and the review scope is read from marks.',
  notChecked: 'That the primary records themselves are truthful. A person who writes a false locator, or signs a review they did not perform, defeats this contract, and no code in the same process can stop them.',
  notAClaim: 'No object here is unforgeable. These are ordinary JavaScript objects; the identity check is an in-process convenience, not a security boundary, and it does not survive serialisation.',
  whatMoved: 'The rules used to live only in the producer, so a consumer that never called it was never bound by them. They are now enforced where the verdict is USED.',
});

/**
 * Attach the attribution verdict to one engine result.
 *
 * The engine result passes through untouched. That is the point: U4 adds a
 * sentence about what the result is ABOUT, and changes nothing about what it
 * says.
 */
export function attributeResult(result, contractInput) {
  if (!result || typeof result !== 'object') fail('INVALID_RESULT', 'An engine result object is required.');
  const record = contractVerdict(contractInput);
  // D-U4-06. If an execution record came with the contract, the result being
  // annotated must be THAT execution's result. Annotating result B with the
  // binding established for result A is the same misattribution one step on.
  const execution = (contractInput && typeof contractInput === 'object') ? contractInput.execution ?? null : null;
  const resultIsTheExecuted = execution ? execution.rawEngineResult === result : null;
  const executionLayer = record.layers?.[LAYER.VERIFICATION] ?? null;
  // A result needs the execution layer, always. Without an execution record
  // nothing shows that THIS result came from computing the reviewed
  // proposition, and D-U4-06 was exactly that gap.
  const boundToThisClaim = record.attribution === ATTRIBUTION.WITHIN_EVIDENCE_SCOPE
    && execution !== null
    && record.layers?.[LAYER.VERIFICATION]?.met === true
    && resultIsTheExecuted === true;
  return deepFreeze({
    ...result,
    attribution: record.attribution,
    attributionMeans: record.attributionMeans,
    unmetLayers: record.unmetLayers,
    aboutTheOriginalClaim: boundToThisClaim,
    aboutTheInputAsGiven: true,
    resultIsTheExecutedOne: resultIsTheExecuted,
    resultBinding: executionLayer ? {
      binding: executionLayer.binding,
      executedExpression: executionLayer.executedExpression,
      executedDomain: executionLayer.executedDomain,
      reasons: executionLayer.missing,
    } : null,
    // Written from the module's own constant, never copied from an input.
    analysisCapability: record.analysisCapability,
    attributionComputedBy: record.computedBy,
  });
}

/**
 * Turn whatever a consumer was handed into a verdict, or refuse it.
 *
 * The refusal is the fix. A consumer used to accept a finished verdict, which
 * meant the easiest way past every rule in this file was to not call this
 * file. Now a finished verdict is the one thing that is NOT accepted: pass the
 * primary records and the verdict is computed here, or pass the object this
 * module itself returned and it is recognised by identity.
 */
export function contractVerdict(input) {
  if (input === null || input === undefined) return eligibility({});
  if (typeof input !== 'object') fail('INVALID_CONTRACT_INPUT', 'The contract input must be an object of primary records.');
  if (wasComputedHere(input)) return input;
  if ('attribution' in input || 'attributionMeans' in input || 'analysisCapability' in input) {
    fail(
      'VERDICT_NOT_ACCEPTED',
      'A finished attribution verdict was supplied instead of the records it should be computed from, and it is refused. '
      + 'Pass { source, content, extraction, transcription, semantics, licence } and the verdict will be computed from them. '
      + 'This is not a claim that the records cannot be falsified - see TRUST_BOUNDARY - only that a conclusion may no longer be asserted in place of them.',
    );
  }
  return eligibility(input);
}

/* ------------------------------------------------- 05 what may be published
 *
 * The repository that holds this file is public, and its docs directory is
 * served. So the question "may this object be written out" has a wrong answer
 * that is permanent.
 *
 * The rule is a whitelist, not a blacklist. A blacklist is a list of the
 * leaks somebody thought of; everything added later leaks by default. Here a
 * field is absent from the published record unless it is named below, so a
 * new field added to a record next year is withheld until someone decides it
 * may go out.
 */

/** Source fields that describe a document rather than reproduce it. */
const PUBLISHABLE_SOURCE_FIELDS = Object.freeze([
  'id', 'title', 'authors', 'publicationDate', 'version', 'doi', 'arxivId',
  'sourceUrl', 'sourceKind', 'sourceLicense', 'retrievalTimestamp',
  'sha256', 'byteLength', 'status',
]);

/** Extraction fields that locate a statement rather than quote it. */
const PUBLISHABLE_EXTRACTION_FIELDS = Object.freeze([
  'id', 'kind', 'page', 'equationNumber', 'producedBy', 'status', 'statusForced',
  'sourceId', 'sourceVersion', 'sourceSha256',
]);

/** Transcription fields that describe a review rather than reproduce the text. */
const PUBLISHABLE_TRANSCRIPTION_FIELDS = Object.freeze([
  'id', 'extractionId', 'conversionMethod', 'tool', 'toolVersion',
  'equivalence', 'equivalenceRequested', 'equivalenceBasis', 'reviewer',
  'reviewScope', 'reviewCoverage', 'statusForced', 'originalHash',
  'machineReadableHash', 'reviewIsBoundToContent',
]);

const pick = (object, fields) => {
  const out = {};
  for (const field of fields) if (object && field in object) out[field] = object[field];
  return out;
};

/**
 * The publishable view of a registry record.
 *
 * `content`, `sourceExcerpt`, `latex`, `originalRepresentation` and
 * `machineReadableRepresentation` are the document, or pieces of it. They are
 * withheld unless redistribution is ESTABLISHED - and a hash is published in
 * their place, which identifies the text to anyone who already has it and
 * reconstructs it for nobody.
 *
 * This separates the local record from the publishable one. It is not a
 * sandbox: a program reading the repository's files directly is outside what
 * any function here can govern, and the complete record stays on disk by
 * design, because withholding it from PCS would defeat the verification.
 */
export function publishableRecord(record) {
  if (!record?.source) fail('INVALID_RECORD', 'A registered paper record is required.');
  const mayRedistribute = mayPublishSourceText(record.source.permissions);
  const published = {
    schemaVersion: record.schemaVersion,
    publishedUnder: SOURCE_CONTRACT_VERSION,
    source: pick(record.source, PUBLISHABLE_SOURCE_FIELDS),
    permissions: record.source.permissions,
    extractions: (record.extractions ?? []).map((x) => ({
      ...pick(x, PUBLISHABLE_EXTRACTION_FIELDS),
      latexHash: contentDigest(x.latex ?? ''),
    })),
    transcriptions: (record.transcriptions ?? []).map((t) => pick(t, PUBLISHABLE_TRANSCRIPTION_FIELDS)),
    embeddedInstructionFindings: record.instructionScan?.findings?.length ?? 0,
    sourceTextWithheld: !mayRedistribute,
    withholdingRule: mayRedistribute
      ? 'Redistribution is ESTABLISHED for this source, so its text may be included; this view still omits it, and a caller that wants it must take it from the record deliberately.'
      : 'Redistribution is not ESTABLISHED, so no document text, excerpt, formula body or transcription text appears in this view. Hashes identify the text to a reader who already holds it and reconstruct it for a reader who does not.',
    whitelistRule: 'Fields are omitted unless named in the whitelist. A field added to a record later does not appear here until someone decides it may.',
    notASandbox: 'This governs what PCS writes out. It does not and cannot govern a program that reads the repository\u2019s files itself.',
  };
  return deepFreeze(published);
}

/** A list of every field this view will ever emit, for a test to pin. */
export const PUBLISHABLE_FIELDS = Object.freeze({
  source: PUBLISHABLE_SOURCE_FIELDS,
  extraction: PUBLISHABLE_EXTRACTION_FIELDS,
  transcription: PUBLISHABLE_TRANSCRIPTION_FIELDS,
  neverPublished: Object.freeze([
    'content', 'sourceExcerpt', 'latex', 'originalRepresentation', 'machineReadableRepresentation', 'evidence',
  ]),
});

/* ------------------------------------------------- 06 who made the evidence
 *
 * A report that says "attribution: WITHIN_EVIDENCE_SCOPE" and stops has told
 * the reader that something was established and not who established it. One
 * person's careful reading and a machine-checked proof are both "within the
 * evidence scope", and they are not the same thing.
 */

export const EVIDENCE_KIND = Object.freeze({
  HUMAN_REVIEW: 'HUMAN_REVIEW',
  AI_ASSISTED: 'AI_ASSISTED',
  PCS_COMPUTED: 'PCS_COMPUTED',
  FORMAL: 'FORMAL',
  NONE: 'NONE',
});

export const EVIDENCE_KIND_MEANING = Object.freeze({
  HUMAN_REVIEW: 'A named person read both forms and signed the comparison. PCS did not confirm it and cannot; this is that person\u2019s judgement, recorded.',
  AI_ASSISTED: 'A language model reported the two equivalent. It establishes nothing on its own and is held for human confirmation.',
  PCS_COMPUTED: 'A frozen PCS engine computed this, exactly, on the machine-readable form. It says nothing about whether that form matches the paper.',
  FORMAL: 'A formal checker verified it. Not available in this build.',
  NONE: 'No evidence of semantic equivalence was recorded.',
});

/**
 * Name the evidence behind an attribution, and name what PCS did not do.
 *
 * The last field is the one that matters. A human review is evidence from a
 * human; describing it as PCS having independently confirmed the equivalence
 * is the misattribution U4 exists to prevent, and it is prevented by saying
 * so in the report rather than by hoping the reader infers it.
 */
export function evidenceProvenance(transcription) {
  const basis = transcription?.equivalenceBasis ?? null;
  const established = transcription?.equivalence === EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE;
  const kind = !basis ? EVIDENCE_KIND.NONE
    : basis === EQUIVALENCE_BASIS.HUMAN_REVIEW ? EVIDENCE_KIND.HUMAN_REVIEW
      : basis === EQUIVALENCE_BASIS.AI_ASSISTED ? EVIDENCE_KIND.AI_ASSISTED
        : EVIDENCE_KIND.FORMAL;
  return deepFreeze({
    kind,
    kindMeans: EVIDENCE_KIND_MEANING[kind],
    createdBy: transcription?.reviewer ?? null,
    method: transcription?.conversionMethod ?? null,
    tool: transcription?.tool ?? null,
    toolVersion: transcription?.toolVersion ?? null,
    scopeAsWritten: transcription?.reviewScope ?? null,
    scopeAsMarked: transcription?.reviewScopeStructured?.marks ?? null,
    coverage: transcription?.reviewCoverage ?? REVIEW_COVERAGE.NOT_ESTABLISHED,
    locator: {
      originalHash: transcription?.originalHash ?? null,
      machineReadableHash: transcription?.machineReadableHash ?? null,
      boundToContent: transcription?.reviewIsBoundToContent ?? false,
    },
    pcsIndependentlyConfirmed: false,
    pcsDidNot: [
      'read the original document and judge it against the transcription',
      'parse quantifiers or analyse the scope of the statement',
      'establish that the LaTeX and the machine-readable form denote the same object',
    ],
    whatPcsDid: established
      ? 'Recorded a named person\u2019s comparison, checked that it names the bytes in hand, and computed on the machine-readable form with frozen engines.'
      : 'Computed on the machine-readable form with frozen engines. Nothing more is claimed.',
  });
}
