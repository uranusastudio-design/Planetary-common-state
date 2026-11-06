// The authorization transaction. Step order is normative.
import { CLASS, PRESERVATION, CRED, ESCALATIONS, allow, deny } from "./types.js";
import { deriveCredentialType, mayMintAuthorVerified } from "./credential.js";

const PRESERVATION_ALWAYS_AVAILABLE = new Set(Object.values(PRESERVATION));

/** Step 2. CLASSIFY. Must run first: class determines every later requirement. */
export function classify(request) {
  if (request.operation_class) return request.operation_class;
  const op = request.operation ?? "";
  if (op === "canonical_location_change") return CLASS.ROOT; // NOT a preservation op
  if (op.startsWith("preserve.")) return CLASS.PRESERVATION;
  if (op === "read") return CLASS.READ;
  return null;
}

/**
 * Full pipeline. Returns { decision, reason, records }.
 * ctx: { request, credential, credentialStatus, authorStatus, archive, intent,
 *        transparency, reviewAttestation, evidence, delay, commit, evaluator, now }
 */
export function processOperation(ctx) {
  const records = [];
  const abort = (reason, extra) => {
    records.push({ type: "ABORT_RECORD", operation_id: ctx.request?.operation_id, abort_reason: reason,
                   logged_to_transparency: true, ...extra });
    return deny(reason, { records });
  };

  // ---- 1 OPERATION_REQUEST ----------------------------------------------
  const req = ctx.request;
  if (!req) return deny("NO_REQUEST", { records });

  // ---- 2 CLASSIFY --------------------------------------------------------
  const cls = classify(req);
  if (!cls) return deny("UNCLASSIFIABLE_OPERATION_FAIL_CLOSED", { records });

  // Preservation liveness: never blocked by freeze, dispute or fail-closed.
  const isPreservation = cls === CLASS.PRESERVATION;

  // ---- global fail-closed gates (INVARIANT-05) --------------------------
  if (!isPreservation && cls !== CLASS.READ) {
    if (ctx.evaluator?.conformance_authority_available === false) {
      return deny("NO_CREDIBLE_EVALUATOR_READ_ONLY", { records });
    }
    if (ctx.archive?.canonical_status === "DISPUTED") {
      return deny("CANONICAL_DISPUTED_FAIL_CLOSED", { records });
    }
    if (ctx.archive?.frozen === true && cls !== CLASS.PRESERVATION) {
      const narrowSuccession = req.operation === "custodial_succession";
      if (!narrowSuccession) return deny("PERPETUAL_FREEZE_DENIED", { records });
    }
  }

  if (cls === CLASS.READ) return allow("CLASS_0_READ", { records });

  // ---- 3 AUTHENTICATE ----------------------------------------------------
  const cred = ctx.credential;
  if (!cred) return deny("NO_CREDENTIAL_FAIL_CLOSED", { records });
  if (ctx.signature_valid === false) return abort("SIGNATURE_INVALID");

  const derived = deriveCredentialType(cred);
  if (!derived.type) return deny(`UNDEFINED_AUTHENTICATION_PRIMITIVE:${derived.reason}`, { records });

  // ---- 4 CREDENTIAL_STATUS_CHECK ----------------------------------------
  const status = ctx.credentialStatus?.status ?? "ACTIVE";
  const usable = credentialUsableFor(status, cls);
  if (usable.hard_fail) return abort(`CREDENTIAL_${status}`);
  if (!usable.ok) return deny(usable.reason, { records });

  // ---- 5 CAPTURE_ARCHIVE_STATE_HASH -------------------------------------
  const signedStateHash = ctx.archive?.state_hash;

  // ---- 6 AUTHORITY_CHECK -------------------------------------------------
  const auth = authorityCheck({ cls, req, cred, derived, ctx });
  if (auth.decision === "DENY") { records.push(...(auth.records ?? [])); return deny(auth.reason, { records }); }

  // ---- 7 WYSIWYS_INTENT_ATTESTATION -------------------------------------
  if (cls === CLASS.RELEASE || cls === CLASS.ROOT) {
    const intent = ctx.intent;
    if (!intent) return deny("NO_INTENT_ATTESTATION", { records });
    if (!intent.human_readable) return deny("INTENT_NOT_HUMAN_READABLE", { records });
    for (const f of ["operation_id", "operation_class", "current_state_hash", "nonce", "not_after"]) {
      if (intent[f] == null) return deny(`INTENT_PAYLOAD_INCOMPLETE:${f}`, { records });
    }
    if (intent.current_state_hash !== signedStateHash) return deny("INTENT_STATE_BINDING_MISMATCH", { records });
    if (intent.duress === true) {
      records.push({ type: "FREEZE_PENDING", reason: "DURESS_CREDENTIAL_USED", silent: true });
      return deny("FREEZE_PENDING", { records });
    }
  }

  // ---- 8 PRE_EXECUTION_TRANSPARENCY_COMMITMENT --------------------------
  if (cls === CLASS.RELEASE || cls === CLASS.ROOT) {
    const t = ctx.transparency?.pre_execution;
    if (!t) return deny("NO_PRE_EXECUTION_TRANSPARENCY_COMMITMENT", { records });
    if (t.phase !== "PRE_EXECUTION") return deny("TRANSPARENCY_COMMITMENT_NOT_PRE_EXECUTION", { records });
    if (!Array.isArray(t.log_entries) || t.log_entries.length < 2) {
      return deny("INSUFFICIENT_INDEPENDENT_LOGS", { records });
    }
    if (t.log_entries.some((e) => e.sth_independently_obtained !== true)) {
      return deny("STH_NOT_INDEPENDENTLY_OBTAINED", { records });
    }
  }

  // ---- 9 DELAY_WINDOW + 10 CONTINUOUS_REVALIDATION ----------------------
  if (cls === CLASS.ROOT) {
    const d = ctx.delay;
    if (!d) return deny("NO_DELAY_WINDOW", { records });
    if (d.veto_received === true) return abort("GOVERNANCE_VETO");
    // Revalidation happens throughout the window, not only at its end.
    if (d.credential_revoked_during_window === true) return abort("CREDENTIAL_REVOKED");
    if (d.credential_compromised_during_window === true) return abort("CREDENTIAL_COMPROMISED");
    if (d.archive_state_changed_during_window === true) return abort("STATE_HASH_MISMATCH");
    if (d.elapsed !== true) return allow("PENDING_DELAY_WINDOW", { pending: true, records });
  }

  // ---- expiry ------------------------------------------------------------
  const now = ctx.now ?? new Date().toISOString();
  if (req.not_after && now > req.not_after) return abort("EXPIRED");
  if (ctx.pending_expired === true) return abort("EXPIRED");

  // ---- 11 ATOMIC_EXECUTION (compare-and-swap) ---------------------------
  const commit = ctx.commit ?? {};
  const observed = commit.observed_archive_state_hash ?? signedStateHash;
  const casAssertions = {
    state_hash_match: observed === signedStateHash,
    credential_valid: credentialUsableFor(commit.credential_status_at_commit ?? status, cls).ok,
    not_expired: !(req.not_after && now > req.not_after),
    authority_still_valid: commit.authority_revoked_at_commit !== true,
  };
  const failed = Object.entries(casAssertions).filter(([, v]) => !v).map(([k]) => k);
  if (failed.length > 0) {
    return abort(failed.includes("state_hash_match") ? "STATE_HASH_MISMATCH" : `CAS_FAILED:${failed[0]}`,
                 { partial_mutation: false, cas_failed: failed });
  }

  // ---- 12 COMPLETION_LOG / 13 RECONCILIATION ----------------------------
  records.push({ type: "EXECUTION_RECORD", operation_id: req.operation_id, outcome: "APPLIED",
                 cas: { signed: signedStateHash, observed, assertions_passed: true }, partial_mutation: false });
  return allow("APPLIED", { records });
}

/** Step 6 in detail. */
function authorityCheck({ cls, req, cred, derived, ctx }) {
  const records = [];
  const actorKind = req.requested_by?.kind;

  // INVARIANT-12 / INVARIANT-03: minting author content.
  if (req.mints_author_original === true || req.mints_author_verified === true) {
    if (actorKind === "AI") return deny("INVARIANT_03_AI_CANNOT_MINT_AUTHOR_CONTENT", { records });
    if (!mayMintAuthorVerified(cred)) {
      return deny("INVARIANT_12_CUSTODY_IS_NOT_AUTHORSHIP", { records, derived_type: derived.type });
    }
  }

  switch (cls) {
    case CLASS.RESEARCH:
      if (req.mints_author_original || req.mints_author_verified) {
        return deny("CLASS_1_CANNOT_MINT_AUTHOR_CONTENT", { records });
      }
      return allow("CLASS_1_OK", { records });

    case CLASS.SCIENTIFIC: {
      const t = `${req.from_state}>${req.to_state}`;
      const isEscalation = ESCALATIONS.has(t);
      if (!isEscalation) return allow("CLASS_2_NON_ESCALATION", { records });

      // INVARIANT-02: AI may propose, never authorize.
      const ra = ctx.reviewAttestation;
      if (!ra) return deny("INVARIANT_02_NO_SIGNED_REVIEW_ATTESTATION", { records });
      if (ra.human_reviewed_boolean === true && !ra.signature) {
        return deny("HUMAN_REVIEWED_BOOLEAN_IS_NOT_AUTHORITY", { records });
      }
      if (!ra.signature) return deny("REVIEW_ATTESTATION_UNSIGNED", { records });
      if (ra.reviewer_kind === "AI") return deny("INVARIANT_02_AI_CANNOT_AUTHORIZE", { records });

      // INVARIANT-11: valid reviewer credential is necessary, not sufficient.
      if (ra.reviewer_domain !== req.validation_domain) {
        return deny("INVARIANT_11_REVIEWER_DOMAIN_MISMATCH", { records });
      }
      const reviewed = new Set(ra.evidence_ids_reviewed ?? []);
      const needed = req.evidence_ids ?? [];
      if (needed.length === 0 || !needed.every((e) => reviewed.has(e))) {
        return deny("EVIDENCE_IDS_NOT_EXACTLY_REVIEWED", { records });
      }
      if (!ra.method) return deny("NO_METHOD_DECLARED", { records });
      if (!ra.independence_status) return deny("NO_INDEPENDENCE_RECORD", { records });
      if (ra.conflicts === undefined) return deny("NO_CONFLICTS_RECORD", { records });
      if (ctx.evidence?.provenance_valid === false) return deny("INVARIANT_04_NO_VALID_PROVENANCE", { records });
      if (!req.dependency_reassessment_id) return deny("NO_DEPENDENCY_REASSESSMENT", { records });
      return allow("CLASS_2_OK", { records });
    }

    case CLASS.RELEASE:
      if (!mayMintAuthorVerified(cred)) {
        return deny("ONLY_AUTHOR_CHAIN_MAY_MINT_AUTHOR_VERIFIED", { records, derived_type: derived.type });
      }
      if (!req.external_timestamp_proof) return deny("NO_EXTERNAL_TIMESTAMP_TIME_UNKNOWN", { records });
      return allow("CLASS_3_OK", { records });

    case CLASS.ROOT: {
      const isSuccession = req.operation === "custodial_succession";
      // A succession with no surviving predecessor is not a succession. Checked first:
      // the failure is structural, not a question of who is asking.
      if (isSuccession && ctx.archive?.custodian_chain_exhausted === true) {
        return deny("CUSTODIAN_CHAIN_EXHAUSTED_REQUIRES_LAST_RESORT_PROCEDURE", { records });
      }
      const permitted = isSuccession
        ? [CRED.CUSTODIAN, CRED.AUTHOR, CRED.GOVERNANCE]
        : [CRED.AUTHOR, CRED.GOVERNANCE, CRED.RECOVERY, CRED.RECOVERED_OPERATIONAL];
      if (!permitted.includes(derived.type)) {
        return deny("INSUFFICIENT_CREDENTIAL_FOR_ROOT_GOVERNANCE", { records });
      }
      return allow("CLASS_4_OK", { records });
    }

    case CLASS.PRESERVATION:
      return preservationAuthority({ req, derived, ctx, records });

    default:
      return deny("UNKNOWN_CLASS_FAIL_CLOSED", { records });
  }
}

function preservationAuthority({ req, derived, ctx, records }) {
  const op = req.preservation_op;
  if (!PRESERVATION_ALWAYS_AVAILABLE.has(op)) return deny("UNKNOWN_PRESERVATION_OP", { records });

  // P0 is open to anyone and is never frozen.
  if (op === PRESERVATION.P0) return allow("P0_OPEN_TO_ALL", { records });

  if (derived.type !== CRED.CUSTODIAN && derived.type !== CRED.AUTHOR
      && derived.type !== CRED.RECOVERED_OPERATIONAL) {
    return deny("PRESERVATION_REQUIRES_CUSTODIAN_CREDENTIAL", { records });
  }

  // Preservation never confers scientific or author authority.
  if (req.mints_author_original || req.mints_author_verified || req.mutates_scientific_state) {
    return deny("INVARIANT_12_PRESERVATION_CONFERS_NO_AUTHORITY", { records });
  }

  if (op === PRESERVATION.P3) {
    if (ctx.custodian?.last_resort_authority === true) {
      return deny("LAST_RESORT_CUSTODY_MAY_NOT_PERFORM_P3", { records });
    }
    const { executor, independent_verifier } = req;
    if (!executor || !independent_verifier) return deny("P3_REQUIRES_EXECUTOR_AND_VERIFIER", { records });
    if (executor === independent_verifier) return deny("P3_EXECUTOR_MUST_NOT_EQUAL_VERIFIER", { records });
    if (req.original_retained === false) return deny("P3_MUST_NOT_REPLACE_ORIGINAL_BYTES", { records });
  }
  return allow(`${op}_OK`, { records });
}

/**
 * One rule, applied both at step 4 and again inside the atomic boundary.
 * Re-checking with a stricter rule at commit time would silently deny operations
 * that were correctly authorized, which is its own failure mode.
 */
function credentialUsableFor(status, cls) {
  if (status === "ACTIVE") return { ok: true };
  if (["REVOKED", "COMPROMISED", "EXPIRED", "FORKED"].includes(status)) {
    return { ok: false, hard_fail: true, reason: `CREDENTIAL_${status}` };
  }
  if (status === "UNAVAILABLE" || status === "SUPERSEDED") {
    if (cls === CLASS.RELEASE || cls === CLASS.ROOT) {
      return { ok: false, reason: `CREDENTIAL_${status}_FAIL_CLOSED_FOR_${cls}` };
    }
    return { ok: true };
  }
  return { ok: false, reason: `UNKNOWN_CREDENTIAL_STATUS_FAIL_CLOSED:${status}` };
}
