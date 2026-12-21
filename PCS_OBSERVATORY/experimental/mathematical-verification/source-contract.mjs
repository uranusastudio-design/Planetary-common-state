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

export const SOURCE_CONTRACT_VERSION = 'pcs-mvl-source-contract-0.1.0';

export class ContractError extends Error {
  constructor(code, message) { super(message); this.name = 'ContractError'; this.code = code; }
}
const fail = (code, message) => { throw new ContractError(code, message); };

const deepFreeze = (value) => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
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
    reviewer, reviewScope,
    evidence: [...evidence],
    statusForced,
    means: EQUIVALENCE_MEANING[status],
    notes: [...notes],
  });
}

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
} = {}) {
  for (const q of quantifiers) {
    if (!Object.values(QUANTIFIER).includes(q?.kind)) {
      fail('INVALID_QUANTIFIER', `each quantifier needs a kind from ${Object.values(QUANTIFIER).join(', ')}.`);
    }
    requireString(q.variable, 'quantifier.variable');
  }
  const stated = (list) => (Array.isArray(list) && list.length ? SEMANTIC_FIELD.RECORDED : SEMANTIC_FIELD.NOT_STATED);
  return deepFreeze({
    freeVariables: [...freeVariables],
    boundVariables: [...boundVariables],
    parameters: [...parameters],
    quantifiers: quantifiers.map((q) => ({ ...q })),
    quantifierScope,
    domain,
    boundaryConditions: [...boundaryConditions],
    assumptions: [...assumptions],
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
  VERIFICATION: 'Did a frozen engine reach a verdict on the machine-readable form?',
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
export function eligibility({
  source = null,
  extraction = null,
  transcription = null,
  semantics = null,
  licence = null,
} = {}) {
  const layers = {};

  const licenceOk = licence?.localAnalysis?.status === PERMISSION.ESTABLISHED;
  layers[LAYER.SOURCE] = {
    met: Boolean(source?.sha256 && source?.version && licenceOk),
    question: LAYER_QUESTION.SOURCE,
    missing: [
      ...(source?.sha256 ? [] : ['no source hash']),
      ...(source?.version ? [] : ['no source version']),
      ...(licenceOk ? [] : ['local-analysis permission is not ESTABLISHED']),
    ],
  };

  layers[LAYER.EXTRACTION] = {
    met: Boolean(extraction && extraction.status === 'EXTRACTION_VERIFIED'),
    question: LAYER_QUESTION.EXTRACTION,
    missing: extraction
      ? (extraction.status === 'EXTRACTION_VERIFIED' ? [] : [`extraction is ${extraction.status}`])
      : ['no extraction record'],
  };

  const equivalence = transcription?.equivalence ?? EQUIVALENCE_STATUS.NOT_ESTABLISHED;
  layers[LAYER.TRANSCRIPTION] = {
    met: equivalence === EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    inconsistent: equivalence === EQUIVALENCE_STATUS.INCONSISTENT,
    question: LAYER_QUESTION.TRANSCRIPTION,
    missing: equivalence === EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE
      ? []
      : [`semantic equivalence is ${equivalence}`],
  };

  const recorded = semantics?.recorded ?? {};
  const semanticGaps = Object.entries(recorded)
    .filter(([, value]) => value === SEMANTIC_FIELD.NOT_STATED)
    .map(([key]) => `${key} NOT_STATED`);
  layers[LAYER.SEMANTICS] = {
    met: Boolean(semantics) && semanticGaps.length === 0,
    question: LAYER_QUESTION.SEMANTICS,
    missing: semantics ? semanticGaps : ['no semantic record'],
  };

  layers[LAYER.VERIFICATION] = {
    met: null,
    question: LAYER_QUESTION.VERIFICATION,
    missing: ['decided per result, by the frozen engines, not by this module'],
  };

  const claimsASource = Boolean(source || extraction || transcription);
  const contractLayers = [LAYER.SOURCE, LAYER.EXTRACTION, LAYER.TRANSCRIPTION, LAYER.SEMANTICS];
  const unmet = contractLayers.filter((name) => layers[name].met !== true);

  let attribution;
  if (!claimsASource) attribution = ATTRIBUTION.NOT_APPLICABLE;
  else if (layers[LAYER.TRANSCRIPTION].inconsistent) attribution = ATTRIBUTION.FORBIDDEN;
  else if (unmet.length) attribution = ATTRIBUTION.HOLD;
  else attribution = ATTRIBUTION.WITHIN_EVIDENCE_SCOPE;

  return deepFreeze({
    schemaVersion: SOURCE_CONTRACT_VERSION,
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
}

/**
 * Attach the attribution verdict to one engine result.
 *
 * The engine result passes through untouched. That is the point: U4 adds a
 * sentence about what the result is ABOUT, and changes nothing about what it
 * says.
 */
export function attributeResult(result, eligibilityRecord) {
  if (!result || typeof result !== 'object') fail('INVALID_RESULT', 'An engine result object is required.');
  const record = eligibilityRecord ?? eligibility({});
  return deepFreeze({
    ...result,
    attribution: record.attribution,
    attributionMeans: record.attributionMeans,
    unmetLayers: record.unmetLayers,
    aboutTheOriginalClaim: record.attribution === ATTRIBUTION.WITHIN_EVIDENCE_SCOPE,
    aboutTheInputAsGiven: true,
  });
}
