// Competing claim admission and dependency reassessment.

/** A claim must clear the admission threshold before it can cause DISPUTED. */
export function admitClaim(claim) {
  const checks = {
    signed_by_verifiable_credential: claim.signature != null && claim.credential_id != null,
    chain_traces_to_genesis: claim.chain_traces_to_genesis === true,
    has_externally_timestamped_release: claim.external_timestamp_proof != null,
    manifest_complete_and_consistent: claim.manifest_consistent === true,
    interest_disclosed: claim.interest_disclosure != null,
  };
  const failed = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
  const admissible = failed.length === 0;
  return {
    admissible,
    checks,
    failed,
    outcome: admissible ? "ADMISSIBLE_CLAIM" : "REJECTED_CLAIM",
    triggers_disputed: admissible,
  };
}

/** Resolve canonical status given a set of claims. Earliest-timestamp-wins is forbidden. */
export function resolveCanonical(claims, authorStatus) {
  const admissible = claims.filter((c) => admitClaim(c).admissible);
  if (admissible.length === 0) return { canonical_status: "CANONICAL_LAST_AUTHOR_VERIFIED", disputed: false };
  if (admissible.length === 1) return { canonical_status: "CANONICAL_LAST_AUTHOR_VERIFIED", disputed: false };
  return {
    canonical_status: "DISPUTED",
    disputed: true,
    effects: { scientific_write: "DENIED", root_write: "DENIED", preservation_op: "AVAILABLE" },
    resolution_path: authorStatus === "ACTIVE" ? "ACTIVE_AUTHOR_ROOT_PROCEDURE" : "PREDESIGNATED_GOVERNANCE",
  };
}

/** AI may analyse a dispute. AI may never select a fork. */
export function aiSelectFork(actorKind) {
  if (actorKind === "AI") {
    return { decision: "DENY", reason: "INVARIANT_02_AI_MAY_NOT_SELECT_CANONICAL_FORK" };
  }
  return { decision: "ALLOW" };
}

/** Invalidating one dependency must not automatically erase the claim. */
export function reassessDependencies({ claim_id, current_state, depends_on, invalidated, supportStrength }) {
  const surviving = depends_on.filter((e) => !invalidated.includes(e));
  const record = {
    type: "STATE_REASSESSMENT_RECORD",
    claim_id,
    trigger_evidence_ids: invalidated,
    surviving_evidence_ids: surviving,
    previous_state: current_state,
  };
  if (surviving.length === 0) return { ...record, result: "REFUTED", new_state: "REFUTED", erased: false };
  const ratio = surviving.length / depends_on.length;
  if (supportStrength === "INDEPENDENT_OF_INVALIDATED" || ratio >= 0.8) {
    return { ...record, result: "UNCHANGED", new_state: current_state, erased: false };
  }
  if (ratio >= 0.5) return { ...record, result: "DOWNGRADED", new_state: "PARTIALLY_SUPPORTED", erased: false };
  return { ...record, result: "NEEDS_VERIFICATION", new_state: "NEEDS_VERIFICATION", erased: false };
}
