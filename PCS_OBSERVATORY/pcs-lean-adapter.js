/**
 * PCS × Lean 4 · the verification adapter.
 *
 * A2–A3. Takes a structured request, picks a reviewable formalization
 * template, runs it through the local toolchain, and returns a structured
 * result with its provenance.
 *
 * The sentence the whole module is built around, from the brief:
 *
 *   A successful Lean compilation does not automatically prove that the
 *   generated theorem correctly represents the user's original claim.
 *
 * So compiling cleanly lands on FORMALIZATION_UNCONFIRMED. LEAN_CHECKED is
 * one step further and needs a separate record that somebody checked the
 * correspondence — the same shape as CONFIRMED in the exchange contract,
 * where the evidence is not supplied by the status name.
 *
 * And the boundary that matters most for what this is attached to:
 *
 *   a narrower statement compiling is not a Millennium Problem result.
 */

import { toolchainStamp, ENV_STATUS, LEAN_PROJECT, childEnv } from "./pcs-lean-environment.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { ORIGIN } from "./pcs-mpli-diagram.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { bilingual, hasWords } from "./pcs-human-words.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

export const LEAN_ADAPTER_SPEC = freeze({
  id: "PCS_LEAN",
  stage: "A2",
  name: "VERIFICATION_ADAPTER",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  executesArbitraryCode: false,
  closure_condition:
    "only templated theorems run, a clean compile is FORMALIZATION_UNCONFIRMED, and sorry, "
    + "admit or an unauthorized axiom makes the result unusable",
  does_not_imply: freeze([
    "a clean compile proves the theorem says what the user meant",
    "a clean compile proves anything outside the statement compiled",
    "Lean agreeing with the algebra engine merges their evidence",
  ]),
});

/** The six states the brief fixes. None of them derives from another. */
export const VERIFICATION_STATUS = freeze({
  // The exact Gaussian-integer engine checked it. Already true of B0.
  ALGEBRAICALLY_VERIFIED: "ALGEBRAICALLY_VERIFIED",
  // Lean compiled it AND the formalization correspondence is recorded.
  LEAN_CHECKED: "LEAN_CHECKED",
  // Lean said no.
  LEAN_REJECTED: "LEAN_REJECTED",
  // Lean compiled it and nobody has confirmed the theorem is the claim.
  FORMALIZATION_UNCONFIRMED: "FORMALIZATION_UNCONFIRMED",
  // Never sent.
  NOT_FORMALIZED: "NOT_FORMALIZED",
  // Outside what the templates can express.
  UNSUPPORTED: "UNSUPPORTED",
});

/** Whether anyone has checked that the theorem is the claim. */
export const CORRESPONDENCE = freeze({
  UNCONFIRMED: "UNCONFIRMED",
  CONFIRMED_BY_HUMAN: "CONFIRMED_BY_HUMAN",
  CONTRADICTED: "CONTRADICTED",
});

/** Axioms an accepted proof may depend on. Anything else is unauthorized. */
export const AUTHORIZED_AXIOMS = freeze(["propext", "Classical.choice", "Quot.sound"]);

/** Why a run could not be accepted. */
export const REJECTION = freeze({
  ENVIRONMENT_UNDESCRIBABLE: "ENVIRONMENT_UNDESCRIBABLE",
  NO_TEMPLATE: "NO_TEMPLATE",
  COMPILER_ERROR: "COMPILER_ERROR",
  SORRY_PRESENT: "SORRY_PRESENT",
  UNAUTHORIZED_AXIOM: "UNAUTHORIZED_AXIOM",
  AXIOMS_NOT_REPORTED: "AXIOMS_NOT_REPORTED",
  TIMED_OUT: "TIMED_OUT",
  ARBITRARY_SOURCE: "ARBITRARY_SOURCE",
});

/**
 * The formalization templates.
 *
 * A template is a theorem that already exists in a reviewable file in this
 * repository — not a string assembled at runtime. That is what keeps
 * "reviewable" true: a reader can open lean/PcsVerify/PauliB0.lean and read
 * the same text Lean compiled.
 */
export const TEMPLATES = freeze([
  freeze({
    id: "B0.X2", claim: "X² = I", theorem: "PcsVerify.X_mul_X",
    file: "lean/PcsVerify/PauliB0.lean",
    statement: "X * X = 1",
    assumptions: freeze(["X = !![0, 1; 1, 0] over ℂ"]),
    imports: freeze(["Mathlib"]),
  }),
  freeze({
    id: "B0.Z2", claim: "Z² = I", theorem: "PcsVerify.Z_mul_Z",
    file: "lean/PcsVerify/PauliB0.lean",
    statement: "Z * Z = 1",
    assumptions: freeze(["Z = !![1, 0; 0, -1] over ℂ"]),
    imports: freeze(["Mathlib"]),
  }),
  freeze({
    id: "B0.ZX_ANTI", claim: "ZX = -XZ", theorem: "PcsVerify.Z_mul_X_eq_neg_X_mul_Z",
    file: "lean/PcsVerify/PauliB0.lean",
    statement: "Z * X = -(X * Z)",
    assumptions: freeze(["X and Z as written out above"]),
    imports: freeze(["Mathlib"]),
  }),
  freeze({
    id: "B0.Y_DEF", claim: "Y = iXZ", theorem: "PcsVerify.Y_eq_I_smul_X_mul_Z",
    file: "lean/PcsVerify/PauliB0.lean",
    statement: "Y = Complex.I • (X * Z)",
    assumptions: freeze(["the standard Pauli Y convention", "Y = !![0, -I; I, 0]"]),
    imports: freeze(["Mathlib"]),
  }),
  freeze({
    id: "B0.XY", claim: "XY = iZ", theorem: "PcsVerify.X_mul_Y_eq_I_smul_Z",
    file: "lean/PcsVerify/PauliB0.lean",
    statement: "X * Y = Complex.I • Z",
    assumptions: freeze(["X, Y and Z as written out above"]),
    imports: freeze(["Mathlib"]),
  }),
]);

export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;
export const templateForClaim = (claim) => TEMPLATES.find((t) => t.claim === claim) || null;

/**
 * A verification request.
 *
 * `origin` comes from MPLI's own three, so a user's expression and a
 * source-bound one stay apart here too, and no documentId is invented.
 */
export function verificationRequest({
  expression = null, origin = ORIGIN.USER_PROVIDED_EXPRESSION,
  claim = null, templateId = null, leanSource = null,
} = {}) {
  if (typeof expression !== "string" || expression.trim() === "") {
    throw new TypeError("a verification request needs the expression as it was written");
  }
  if (!Object.hasOwn(ORIGIN, origin)) throw new TypeError(`unknown origin ${origin}`);
  if (leanSource !== null) {
    // The brief forbids running arbitrary Lean as a privileged process, so
    // the adapter will not accept source at all. It is refused here rather
    // than sandboxed, because a sandbox nobody has reviewed is a promise.
    throw new TypeError(
      "this adapter runs templated theorems only · arbitrary Lean source is ARBITRARY_SOURCE "
      + "and needs Alvin's explicit approval and a reviewed isolation design",
    );
  }
  const template = templateId ? templateById(templateId) : (claim ? templateForClaim(claim) : null);
  return freeze({
    kind: "LEAN_VERIFICATION_REQUEST",
    expression, origin, claim, templateId: template?.id ?? templateId ?? null,
    template,
  });
}

/* ------------------------------------------------------------------ *
 * reading what Lean said
 * ------------------------------------------------------------------ */

const AXIOM_LINE = /'([^']+)' depends on axioms: \[([^\]]*)\]/g;

/** Parse `#print axioms` output into a map of theorem → axioms. */
export function axiomsReported(output) {
  const out = {};
  for (const m of String(output ?? "").matchAll(AXIOM_LINE)) {
    out[m[1]] = m[2].split(",").map((s) => s.trim()).filter(Boolean);
  }
  return freeze(out);
}

/**
 * Is this proof path acceptable?
 *
 * `sorryAx` is the one that matters most: a file with `sorry` in it compiles
 * perfectly well and proves nothing, so a run that did not report its axioms
 * at all is refused too — absence of evidence is not a clean proof.
 */
export function axiomVerdict(theorem, output) {
  const reported = axiomsReported(output);
  const axioms = reported[theorem];
  if (!axioms) {
    return freeze({
      ok: false, reason: REJECTION.AXIOMS_NOT_REPORTED, axioms: null,
      line: `${theorem} did not report its axioms · a run that cannot show its axioms is not an accepted proof`,
    });
  }
  if (axioms.includes("sorryAx")) {
    return freeze({
      ok: false, reason: REJECTION.SORRY_PRESENT, axioms: freeze(axioms),
      line: `${theorem} depends on sorryAx · a file with sorry in it compiles and proves nothing`,
    });
  }
  const unauthorized = axioms.filter((a) => !AUTHORIZED_AXIOMS.includes(a));
  if (unauthorized.length > 0) {
    return freeze({
      ok: false, reason: REJECTION.UNAUTHORIZED_AXIOM, axioms: freeze(axioms),
      unauthorized: freeze(unauthorized),
      line: `${theorem} depends on ${unauthorized.join(", ")} · not in the authorized set`,
    });
  }
  return freeze({ ok: true, reason: null, axioms: freeze(axioms), line: `${theorem} · axioms ${axioms.join(", ")}` });
}

/* ------------------------------------------------------------------ *
 * running
 * ------------------------------------------------------------------ */

/** The exact command a reader can repeat. Printed with every result. */
export function reproduceCommand(file) {
  return [
    `source ${LEAN_PROJECT.replace("/LeanSmoke", "")}/activate.sh`,
    `cd ${LEAN_PROJECT}`,
    `lake env lean <PCS_OBSERVATORY>/${file}`,
  ].join(" && ");
}

/** Which of the six a rejection lands in. Named so the human line can reuse it. */
function statusOf(reason) {
  if (reason === REJECTION.COMPILER_ERROR || reason === REJECTION.SORRY_PRESENT
    || reason === REJECTION.UNAUTHORIZED_AXIOM || reason === REJECTION.AXIOMS_NOT_REPORTED) {
    return VERIFICATION_STATUS.LEAN_REJECTED;
  }
  if (reason === REJECTION.NO_TEMPLATE || reason === REJECTION.ARBITRARY_SOURCE) {
    return VERIFICATION_STATUS.UNSUPPORTED;
  }
  return VERIFICATION_STATUS.NOT_FORMALIZED;
}

function failed({ request, env, reason, detail = null, output = null }) {
  return freeze({
    kind: "LEAN_VERIFICATION_RESULT",
    status: statusOf(reason),
    reason, detail, output,
    expression: request?.expression ?? null,
    origin: request?.origin ?? null,
    toolchain: env && env.status === ENV_STATUS.DESCRIBED ? toolchainStamp(env) : null,
    correspondence: CORRESPONDENCE.UNCONFIRMED,
    // Every result, including every failure, says its status in words too.
    humanStatus: hasWords(statusOf(reason)) ? bilingual(statusOf(reason)) : null,
    // Nothing failed into a claim.
    provesSourceMathematics: false,
    provesOpenProblem: false,
  });
}

/**
 * Verify one request.
 *
 * `exec({ command, cwd, env, timeoutMs })` is injected, so the production
 * path and the tested path are the same code, and so the sandbox decision is
 * the caller's to make explicit rather than this module's to assume.
 */
export function verify(request, { env = null, exec = null, timeoutMs = 900000 } = {}) {
  if (!request || request.kind !== "LEAN_VERIFICATION_REQUEST") {
    throw new TypeError("verify needs a verification request");
  }
  if (!env || env.status !== ENV_STATUS.DESCRIBED) {
    return failed({ request, env, reason: REJECTION.ENVIRONMENT_UNDESCRIBABLE });
  }
  if (!request.template) {
    return failed({
      request, env, reason: REJECTION.NO_TEMPLATE,
      detail: `no formalization template for ${request.claim ?? request.templateId ?? "this request"} · `
        + `templates: ${TEMPLATES.map((t) => t.id).join(", ")}`,
    });
  }
  if (typeof exec !== "function") {
    return failed({ request, env, reason: REJECTION.NOT_FORMALIZED, detail: "no runner was supplied" });
  }

  const t = request.template;
  const run = exec({
    command: `lake env lean ${t.file}`,
    cwd: LEAN_PROJECT,
    env: childEnv({}),
    timeoutMs,
  });

  if (run && run.timedOut) return failed({ request, env, reason: REJECTION.TIMED_OUT, output: run.output ?? null });
  if (!run || run.code !== 0) {
    return failed({ request, env, reason: REJECTION.COMPILER_ERROR, output: run?.output ?? null,
      detail: `lean exited ${run?.code ?? "with no status"}` });
  }

  const verdict = axiomVerdict(t.theorem, run.output);
  if (!verdict.ok) {
    return failed({ request, env, reason: verdict.reason, output: run.output, detail: verdict.line });
  }

  /*
   * Compiled, axioms clean. That is as far as compilation can carry it:
   * whether this theorem is the claim the reader made is a separate
   * question, and the answer is not yet in.
   */
  return freeze({
    kind: "LEAN_VERIFICATION_RESULT",
    status: VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED,
    reason: null,
    expression: request.expression,
    origin: request.origin,
    claim: request.claim,
    templateId: t.id,
    theorem: t.theorem,
    statement: t.statement,
    assumptions: t.assumptions,
    imports: t.imports,
    proofSourceFile: t.file,
    axioms: verdict.axioms,
    compilerExit: 0,
    output: run.output,
    toolchain: toolchainStamp(env),
    reproduce: reproduceCommand(t.file),
    correspondence: CORRESPONDENCE.UNCONFIRMED,
    provesSourceMathematics: false,
    provesOpenProblem: false,
    /*
     * The line a person reads. It used to end in the enum, which is a word
     * for a program; the status still travels in `status` for machines.
     */
    line: `${t.theorem} 在 Lean ${toolchainStamp(env).lean} 編譯通過 · 公理 ${verdict.axioms.join(", ")} · `
      + `${bilingual(VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED).zh} · `
      + `${bilingual(VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED).en}`,
    humanStatus: bilingual(VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED),
  });
}

/**
 * Promote a compiled result to LEAN_CHECKED.
 *
 * Needs a correspondence record with a person's name on it. Without one the
 * call throws, so LEAN_CHECKED cannot be reached by running the compiler
 * again.
 */
export function confirmFormalization(result, { checkedBy = null, checkedAt = null, note = null } = {}) {
  if (!result || result.kind !== "LEAN_VERIFICATION_RESULT") throw new TypeError("needs a verification result");
  if (result.status !== VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED) {
    throw new TypeError(`only FORMALIZATION_UNCONFIRMED can be confirmed · this is ${result.status}`);
  }
  if (checkedBy !== "HUMAN") {
    throw new TypeError(
      "the formalization correspondence is confirmed by a person reading both statements · "
      + "an automated check cannot confirm that a theorem is the claim",
    );
  }
  if (typeof checkedAt !== "string" || !checkedAt.trim()) throw new TypeError("a confirmation needs its date");
  if (typeof note !== "string" || !note.trim()) {
    throw new TypeError("a confirmation needs the reader's own sentence about why the theorem is the claim");
  }
  return freeze({
    ...result,
    status: VERIFICATION_STATUS.LEAN_CHECKED,
    correspondence: CORRESPONDENCE.CONFIRMED_BY_HUMAN,
    correspondenceRecord: freeze({ checkedBy, checkedAt, note }),
    // Still true, and still printed.
    provesSourceMathematics: false,
    provesOpenProblem: false,
  });
}

/**
 * Compare Lean's answer with the algebra engine's, without merging them.
 *
 * Two independent witnesses agreeing is worth saying. It is not one stronger
 * witness, and the record keeps both identities so nobody can later cite the
 * pair as a single result.
 */
export function compareWitnesses({ algebra = null, lean = null } = {}) {
  const algebraHeld = Boolean(algebra && algebra.holds);
  const leanCompiled = Boolean(lean && (lean.status === VERIFICATION_STATUS.FORMALIZATION_UNCONFIRMED
    || lean.status === VERIFICATION_STATUS.LEAN_CHECKED));
  return freeze({
    kind: "WITNESS_COMPARISON",
    algebra: freeze({ engine: "pcs-mpli-algebra.js exact 2x2 Gaussian integers", held: algebraHeld }),
    lean: freeze({ engine: "Lean 4 + Mathlib", status: lean?.status ?? VERIFICATION_STATUS.NOT_FORMALIZED,
      theorem: lean?.theorem ?? null, toolchain: lean?.toolchain ?? null }),
    agree: algebraHeld === leanCompiled,
    // The point of the whole exercise.
    evidenceMerged: false,
    line: algebraHeld === leanCompiled
      ? "both witnesses agree · two independent checks, not one stronger one · their evidence stays separate"
      : "the witnesses disagree · that is a finding about the formalization or the engine, and neither is assumed right",
  });
}
