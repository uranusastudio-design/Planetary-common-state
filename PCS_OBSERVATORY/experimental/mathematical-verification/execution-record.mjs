/** PCS-MVL U4 · the execution record.
 *
 * D-U4-06, in one sentence: a report could carry the result of computing
 * something other than the proposition that was reviewed. J02 is the case
 * worth remembering - x^2 >= x is TRUE over the integers and FALSE over the
 * reals, both engine verdicts were correct, and the integer-domain result was
 * attributed to a claim whose reviewed domain is REAL. The mathematics was
 * right and the attribution was wrong.
 *
 * Three facts made it possible, and this module answers all three:
 *
 * 1. The frozen engine result does not carry the expression it ran on. It has
 *    `domainUsed` and `assumptionsUsed`, faithfully, and no field naming the
 *    input. The engine is frozen and is NOT modified: the input is recorded
 *    HERE, by the wrapper that hands it over, which is the only place that
 *    knows it first-hand.
 *
 * 2. Report items were caller-supplied `{ check, status }` pairs with nothing
 *    tying them to a transcription. An item now carries an execution record,
 *    and the record carries the hashes of the transcription and the semantic
 *    snapshot it was run under.
 *
 * 3. The engine status was translated into the report vocabulary by the
 *    caller. `reportStatusFor` does it here, from the engine status and the
 *    engine's own certification fields, and a caller cannot upgrade it.
 *
 * What this does NOT do: make the record unforgeable. It is an ordinary
 * object, and `wasExecutedHere` is a WeakSet identity check that does not
 * survive JSON. What it buys is that a record claiming PCS executed something
 * must have been produced by the call that executed it, rather than assembled
 * afterwards from values the caller chose.
 */
import { sha256Hex } from './sha256.mjs';
import { checkWithSympy, refuteWithWitness } from './proof-check.mjs';
import { contentDigest, semanticSnapshotHash, HASH_RULE, registerExecutionVerifier } from './source-contract.mjs';
import { VERIFICATION_STATUS } from './verification-status.mjs';

export const EXECUTION_RECORD_VERSION = 'pcs-mvl-execution-record-0.1.0';

export class ExecutionError extends Error {
  constructor(code, message) { super(message); this.name = 'ExecutionError'; this.code = code; }
}
const fail = (code, message) => { throw new ExecutionError(code, message); };

/** Also goes into what is frozen already: a frozen object can hold open ones.
 * checkWithSympy() freezes its result at the top only. The old rule stopped
 * there, so the evidence of a finished run could still be edited in place. */
const deepFreeze = (value, seen = new Set()) => {
  if (value && typeof value === 'object' && !seen.has(value)) {
    seen.add(value);
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item, seen);
  }
  return value;
};

/* Canonical text for the inputs, by the same rule as the semantic snapshot:
 * object keys sorted, array order preserved, no normalisation of the
 * mathematics. `x+1` and `x + 1` hash differently, deliberately. */
function canonicalise(value) {
  if (value === undefined) return '"\u0000ABSENT"';
  if (value === null) return '"\u0000NULL"';
  if (Array.isArray(value)) return value.length ? `[${value.map(canonicalise).join(',')}]` : '"\u0000EMPTY_LIST"';
  if (typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonicalise(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export const inputText = (actualInput) => `pcs-execution-input-1${canonicalise(actualInput)}`;
export const resultText = (rawEngineResult) => `pcs-execution-result-1${canonicalise(rawEngineResult)}`;

/* ---------------------------------------------------------- report status
 *
 * The engine's vocabulary and the report's are different vocabularies, and
 * the translation used to be the caller's. It is a rule here, and it is a
 * rule about EVIDENCE, not about words: a counterexample is reported as
 * confirmed only when the engine itself certified the witness as legitimate.
 */
export const STATUS_TRANSLATION = Object.freeze({
  FALSE_WITH_WITNESS: 'a witness was produced; CONFIRMED only if the engine certified it, otherwise CANDIDATE',
  TRUE_ON_STATED_DOMAIN: 'the engine decided the claim holds on the stated domain, by analysis and not by sampling',
  FALSE_ON_STATED_DOMAIN: 'the engine decided the claim fails on the stated domain',
  UNDEFINED_IN_STATED_DOMAIN: 'a point of the stated domain leaves a sub-expression undefined; this is HOLD, not a counterexample',
  HOLDS_AT_WITNESS: 'the claim held at the offered point; holding at a point is not holding',
  UNDECIDED: 'the engine reached no verdict. UNDECIDED is not UNDECIDABLE and is not a failure of the claim',
  SEMANTICS_NOT_ESTABLISHED: 'the input was not established to mean anything checkable',
  NOT_PARSED: 'the input did not parse',
  BUDGET_EXHAUSTED: 'the computation was stopped by its budget. This says nothing about the claim',
});

/**
 * The report status a raw engine result licenses. Derived, never accepted.
 *
 * A witness is reported as CONFIRMED_COUNTEREXAMPLE only when the engine's own
 * `witnessLegitimacy` says the assignment is legal, complete, and leaves the
 * original operation defined. Otherwise it is a CANDIDATE, whatever the
 * caller would prefer.
 */
export function reportStatusFor(rawEngineResult) {
  const status = rawEngineResult?.status ?? null;
  const legitimacy = rawEngineResult?.witnessLegitimacy ?? null;
  const certified = Boolean(
    legitimacy?.establishesANumericalWitness
    && legitimacy?.assignmentIsLegal !== false
    && legitimacy?.originalOperationDefinedHere !== false,
  );
  switch (status) {
    case 'FALSE_WITH_WITNESS':
      return certified ? VERIFICATION_STATUS.CONFIRMED_COUNTEREXAMPLE : VERIFICATION_STATUS.CANDIDATE_COUNTEREXAMPLE;
    case 'FALSE_ON_STATED_DOMAIN': return VERIFICATION_STATUS.FAIL;
    case 'TRUE_ON_STATED_DOMAIN': return VERIFICATION_STATUS.ANALYTICAL_PASS;
    case 'NOT_PARSED':
    case 'SEMANTICS_NOT_ESTABLISHED': return VERIFICATION_STATUS.UNSUPPORTED;
    default: return VERIFICATION_STATUS.HOLD;
  }
}

/* ------------------------------------------------------- the record itself */

const EXECUTED_HERE = new WeakSet();

/** Was this record produced by the call that ran the engine, in this process? */
export const wasExecutedHere = (record) => EXECUTED_HERE.has(record);

export const EXECUTION_TRUST_BOUNDARY = Object.freeze({
  checked: 'The expression, domain, assumptions and parameters recorded here are the ones this wrapper handed to the engine, captured before the call and hashed after it. The raw engine result is recorded verbatim.',
  notChecked: 'That the engine is correct, or that the expression means what the paper says. Both are outside this record.',
  notAClaim: 'Not a cryptographic attestation and not a sandbox. The record is an ordinary object; the identity check is in-process only and does not survive serialisation.',
  whyNotInTheEngine: 'proof-check.mjs is frozen. The input is recorded by the caller of the engine rather than inside it, which is the only change available that does not touch an accepted engine.',
});

function engineIdentity(extra) {
  return {
    module: 'proof-check.mjs/checkWithSympy',
    contractVersion: EXECUTION_RECORD_VERSION,
    backend: extra?.backend ?? null,
    pythonPath: extra?.pythonPath ?? null,
    ...(extra?.engine ?? {}),
  };
}

/**
 * Run a claim through the frozen engine and record what was run.
 *
 * `transcription` and `semantics` are optional: an exploratory computation on
 * a hand-typed formula is always allowed and simply produces a record with no
 * proposition bound to it. What is NOT allowed is producing such a record and
 * later presenting it as evidence about a paper - that is what
 * `verifyExecutionAgainst` below refuses.
 */
export async function execute({ expression, domain, assumptions = null, operationParameters = null, freeVariables = [], role = 'ASSERTED_IDENTITY', witness = null, transcription = null, semantics = null }, { runner = null, python = null } = {}) {
  if (typeof expression !== 'string' || !expression.trim()) fail('INVALID_INPUT', 'expression must be the exact text handed to the engine.');
  if (typeof domain !== 'string' || !domain.trim()) fail('INVALID_INPUT', 'domain must be stated; an unstated domain is not a default.');

  // Captured BEFORE the call, from the values about to be passed. Nothing is
  // read back out of the result to describe the input.
  const actualInput = deepFreeze({
    expression,
    domain,
    assumptions: assumptions ?? null,
    operationParameters: operationParameters ?? null,
    freeVariables: [...freeVariables],
    role,
    witness: witness ?? null,
  });

  const formula = {
    latex: expression, sympy: expression, domain,
    freeVariables: [...freeVariables], role,
    ...(assumptions ? { assumptions } : {}),
    ...(operationParameters ?? {}),
  };

  const startedAtUtc = new Date().toISOString();
  const rawEngineResult = witness
    ? await refuteWithWitness(formula, witness, { runner })
    : await checkWithSympy(formula, { runner, python });
  const finishedAtUtc = new Date().toISOString();

  const record = deepFreeze({
    schemaVersion: EXECUTION_RECORD_VERSION,
    executionId: sha256Hex(`${startedAtUtc}|${inputText(actualInput)}`).slice(0, 32),
    startedAtUtc, finishedAtUtc,
    transcriptionHash: transcription?.machineReadableHash ?? null,
    transcriptionId: transcription?.id ?? null,
    semanticsHash: semantics ? semanticSnapshotHash(semantics) : null,
    actualInput,
    engineIdentity: engineIdentity({ backend: rawEngineResult?.backend, pythonPath: python }),
    rawEngineResult,
    inputHash: contentDigest(inputText(actualInput)),
    resultHash: contentDigest(resultText(rawEngineResult)),
    hashRule: HASH_RULE,
    reportStatus: reportStatusFor(rawEngineResult),
    reportStatusDerivedFrom: {
      engineStatus: rawEngineResult?.status ?? null,
      means: STATUS_TRANSLATION[rawEngineResult?.status] ?? 'unmapped engine status; reported as HOLD',
      witnessLegitimacy: rawEngineResult?.witnessLegitimacy ?? null,
    },
    trustBoundary: EXECUTION_TRUST_BOUNDARY,
  });
  EXECUTED_HERE.add(record);
  return record;
}

/** What, in the record itself, fails to show that it came from a run made here. */
export function executionRecordProblems(execution) {
  const problems = [];
  if (!wasExecutedHere(execution)) {
    problems.push('the execution record was not produced by execute() in this process; it may have been assembled by the caller rather than by the call that ran the engine');
  }
  // The result must be the result of this execution, re-hashed from it.
  if (contentDigest(resultText(execution.rawEngineResult)) !== execution.resultHash) {
    problems.push('the raw engine result does not hash to the result hash recorded beside it');
  }
  if (contentDigest(inputText(execution.actualInput)) !== execution.inputHash) {
    problems.push('the recorded input does not hash to the input hash recorded beside it');
  }
  return problems;
}

/* --------------------------------------------- does it match the claim? */

export const BINDING = Object.freeze({
  BOUND: 'BOUND',
  NOT_BOUND: 'NOT_BOUND',
  NO_EXECUTION_RECORD: 'NO_EXECUTION_RECORD',
});

/**
 * Check one execution record against the proposition it is offered as
 * evidence about. Every comparison is recomputed here; nothing is taken from
 * a field the record itself asserts.
 *
 * The assumption test is deliberately one-directional. An engine that used
 * FEWER assumptions than the reviewer recorded has proved something stronger,
 * which is fine; one that used an assumption the reviewer never saw has
 * answered a different question.
 */
export function verifyExecutionAgainst(execution, { transcription = null, semantics = null } = {}) {
  if (!execution) {
    return deepFreeze({
      binding: BINDING.NO_EXECUTION_RECORD,
      reasons: ['no execution record was supplied, so nothing shows what was computed'],
      producedByThisProcess: false,
    });
  }
  const producedHere = wasExecutedHere(execution);
  // First where the record came from, last whether it agrees with itself.
  const problems = executionRecordProblems(execution);
  const reasons = producedHere ? [] : [problems.shift()];
  if (transcription) {
    const expected = transcription.machineReadableHash;
    const actual = contentDigest(execution.actualInput?.expression ?? '');
    if (expected !== actual) {
      reasons.push(`the expression executed is not the transcription that was reviewed (executed ${actual.slice(0, 12)}\u2026, reviewed ${expected?.slice(0, 12)}\u2026)`);
    }
    if (execution.transcriptionHash && execution.transcriptionHash !== expected) {
      reasons.push('the record names a different transcription than the one offered');
    }
  } else {
    reasons.push('no transcription was supplied, so the computation is not bound to any stated proposition');
  }
  if (semantics) {
    const snapshot = semanticSnapshotHash(semantics);
    if (execution.semanticsHash && execution.semanticsHash !== snapshot) {
      reasons.push('the record names a different semantic snapshot than the one offered');
    }
    const statedDomain = semantics.domain ?? null;
    const usedDomain = execution.actualInput?.domain ?? null;
    if (statedDomain && usedDomain && statedDomain !== usedDomain) {
      reasons.push(`the computation ran over ${usedDomain} and the reviewed domain is ${statedDomain}; a claim can be true over one and false over the other`);
    }
    const stated = new Set((semantics.assumptions ?? []).map(String));
    const used = execution.actualInput?.assumptions;
    const extra = used
      ? (Array.isArray(used) ? used.map(String) : Object.keys(used)).filter((a) => !stated.has(a))
      : [];
    if (extra.length) {
      reasons.push(`the computation used assumptions the review did not cover: ${extra.join(', ')}`);
    }
  } else {
    reasons.push('no semantic record was supplied, so the domain and assumptions the computation used are not compared with anything');
  }
  reasons.push(...problems);
  // The report status must be the one the raw result licenses.
  const derived = reportStatusFor(execution.rawEngineResult);
  if (execution.reportStatus !== derived) {
    reasons.push(`the record's report status is ${execution.reportStatus}, and the raw engine result licenses ${derived}`);
  }
  return deepFreeze({
    binding: reasons.length ? BINDING.NOT_BOUND : BINDING.BOUND,
    reasons,
    producedByThisProcess: producedHere,
    executedExpression: execution.actualInput?.expression ?? null,
    executedDomain: execution.actualInput?.domain ?? null,
    engineStatus: execution.rawEngineResult?.status ?? null,
    reportStatus: derived,
    trustBoundary: EXECUTION_TRUST_BOUNDARY,
  });
}

/* Registered on load, so that `eligibility()` can check an execution without
 * importing the frozen engine. Absent this import the contract fails closed:
 * an execution offered as evidence comes back UNVERIFIABLE. */
registerExecutionVerifier(verifyExecutionAgainst);
