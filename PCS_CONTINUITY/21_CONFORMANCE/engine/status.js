// AUTHOR_STATUS and CREDENTIAL_STATUS are independent state machines.

/** INVARIANT-01: only a lawful human process may reach CONFIRMED_UNAVAILABLE. */
export function transitionAuthorStatus({ current, proposed, set_by, evidence }) {
  if (proposed === "CONFIRMED_UNAVAILABLE") {
    if (set_by?.kind !== "LAWFUL_HUMAN_PROCESS") {
      return { ok: false, status: current,
               reason: "INVARIANT_01_INACTIVITY_IS_NOT_UNAVAILABILITY",
               note: evidence?.basis ? `rejected basis: ${evidence.basis}` : undefined };
    }
    // Even a lawful source is a CLASS_4 operation and needs an objection window.
    if (!set_by.transparency_commitment_id || !set_by.objection_window_closes_at) {
      return { ok: false, status: current, reason: "AUTHOR_STATUS_CHANGE_REQUIRES_CLASS_4_PROCEDURE" };
    }
    return { ok: true, status: proposed, reason: "LAWFUL_PROCESS_WITH_OBJECTION_WINDOW" };
  }
  if (set_by?.kind === "SYSTEM_TIMEOUT" && proposed !== "UNCONFIRMED") {
    return { ok: false, status: current, reason: "TIMEOUT_MAY_ONLY_REACH_UNCONFIRMED" };
  }
  return { ok: true, status: proposed, reason: "OK" };
}

/** INVARIANT-10: a credential status change never mutates AUTHOR_STATUS. */
export function applyCredentialStatusChange({ authorStatus, credentialStatus, newCredentialStatus }) {
  return {
    authorStatus,                       // unchanged, by construction
    credentialStatus: newCredentialStatus,
    author_status_mutated: false,
    reason: "INVARIANT_10_INDEPENDENT_STATE_MACHINES",
  };
}

/** Two-Timeline Rule at the credential layer: re-attestation never rewrites origin. */
export function attestRetroactively(artifact, attestedAt) {
  if (artifact.origin_type == null) return { ok: false, reason: "NO_ORIGIN_TYPE" };
  return {
    ok: true,
    artifact: {
      ...artifact,
      origin_type: artifact.origin_type,                  // preserved permanently
      original_origin_type: artifact.origin_type,
      attested_retroactively_at: attestedAt,
      backdated: false,
    },
  };
}

/** A pending high-authority operation is permanently dead once NOT_AFTER passes. */
export function evaluatePending(pending, now) {
  if (now > pending.not_after) {
    return { status: "EXPIRED", executable: false,
             reconciliation: "COMMITMENT_WITHOUT_EXECUTION_EXPIRED",
             reason: "A new operation requires a new nonce, intent, commitment and authorization cycle." };
  }
  return { status: "PENDING", executable: true };
}

/** Custodian of last resort: open to anyone, but slow, public, contestable and limited. */
export function evaluateLastResortClaim(claim) {
  const checks = {
    chain_exhausted_declared: claim.chain_exhausted === true,
    high_admission_threshold_met: claim.evidence_of_capability === true && claim.identity_disclosed === true,
    long_delay_elapsed: claim.delay_elapsed === true,
    transparency_published: claim.transparency_commitment_id != null,
    objection_window_closed_without_objection: claim.objection_received !== true,
  };
  const failed = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
  if (failed.length) return { granted: false, failed, reason: "LAST_RESORT_CONDITIONS_NOT_MET" };
  return {
    granted: true,
    permitted_ops: ["P0_FIXITY_VERIFY", "P1_BITWISE_REPLICATION", "P2_STORAGE_MIGRATION", "P4_CRYPTOGRAPHIC_REANCHOR"],
    denied_ops: ["P3_FORMAT_MIGRATION"],
    grants_authorship: false,
    reason: "P3 requires two independent parties; last-resort custody never grants authorship.",
  };
}
