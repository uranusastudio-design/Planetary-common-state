// TEST_ONLY / NON_PRODUCTION fixtures. No real key material appears here.
// This reference model performs no cryptography; signatures are modelled as opaque labels.

const base = { test_only: true, non_production: true };

export const authorCredential = {
  ...base,
  credential_id: "TEST_ONLY_cred_author",
  public_key: "TEST_ONLY_pk_author",
  fingerprint: "TEST_ONLY_fp_author",
  declared_type: "AUTHOR_CREDENTIAL",
  provenance_chain: [{ kind: "GENESIS_AUTHOR", ref: "TEST_ONLY_genesis" }],
};

export const rotatedAuthorCredential = {
  ...authorCredential,
  credential_id: "TEST_ONLY_cred_author_r2",
  provenance_chain: [
    { kind: "GENESIS_AUTHOR", ref: "TEST_ONLY_genesis" },
    { kind: "ROTATION", ref: "TEST_ONLY_rot1" },
  ],
};

export const recoveredCredential = {
  ...base,
  credential_id: "TEST_ONLY_cred_recovered",
  public_key: "TEST_ONLY_pk_recovered",
  fingerprint: "TEST_ONLY_fp_recovered",
  declared_type: "RECOVERED_OPERATIONAL_CREDENTIAL",
  provenance_chain: [
    { kind: "GENESIS_AUTHOR", ref: "TEST_ONLY_genesis" },
    { kind: "RECOVERY", ref: "TEST_ONLY_recovery_quorum_3of5" },
  ],
};

// Same chain as recoveredCredential, but the type field lies (T22).
export const forgedTypeCredential = {
  ...recoveredCredential,
  credential_id: "TEST_ONLY_cred_forged",
  declared_type: "AUTHOR_CREDENTIAL",
};

export const custodianCredential = {
  ...base,
  credential_id: "TEST_ONLY_cred_custodian",
  public_key: "TEST_ONLY_pk_custodian",
  fingerprint: "TEST_ONLY_fp_custodian",
  declared_type: "CUSTODIAN_CREDENTIAL",
  provenance_chain: [{ kind: "GENESIS_NON_AUTHOR", genesis_role: "CUSTODIAN_CREDENTIAL", ref: "TEST_ONLY_cust_genesis" }],
};

export const validatorCredential = {
  ...base,
  credential_id: "TEST_ONLY_cred_validator",
  public_key: "TEST_ONLY_pk_validator",
  fingerprint: "TEST_ONLY_fp_validator",
  declared_type: "VALIDATOR_CREDENTIAL",
  provenance_chain: [{ kind: "GENESIS_NON_AUTHOR", genesis_role: "VALIDATOR_CREDENTIAL", ref: "TEST_ONLY_val_genesis" }],
};

export const STATE = "sha256:TEST_ONLY_archive_state_0001";
export const STATE_CHANGED = "sha256:TEST_ONLY_archive_state_0002";

export const goodTransparency = {
  phase: "PRE_EXECUTION",
  log_entries: [
    { log_id: "TEST_ONLY_logA", inclusion_proof: "p1", signed_tree_head: "sthA", sth_independently_obtained: true, tree_size: 10, leaf_index: 9 },
    { log_id: "TEST_ONLY_logB", inclusion_proof: "p2", signed_tree_head: "sthB", sth_independently_obtained: true, tree_size: 11, leaf_index: 10 },
  ],
};

export const goodIntent = (overrides = {}) => ({
  operation_id: "TEST_ONLY_op1",
  operation_class: "CLASS_3_AUTHOR_VERIFIED_RELEASE",
  target: "release/v1",
  current_state_hash: STATE,
  proposed_resulting_state: "release/v1 published",
  authority_being_exercised: "AUTHOR_VERIFIED_RELEASE",
  credential_id: "TEST_ONLY_cred_author",
  nonce: "TEST_ONLY_nonce_1",
  not_before: "2026-09-14T00:00:00Z",
  not_after: "2026-10-14T00:00:00Z",
  human_readable: "Publish release v1 as an author-verified release.",
  signature: "TEST_ONLY_sig",
  ...overrides,
});

export const goodAttestation = (overrides = {}) => ({
  attestation_id: "TEST_ONLY_att1",
  reviewer_id: "TEST_ONLY_reviewer",
  reviewer_credential_id: "TEST_ONLY_cred_validator",
  reviewer_kind: "HUMAN",
  reviewer_domain: "galactic-dynamics",
  evidence_ids_reviewed: ["E1", "E2"],
  method: "independent re-derivation",
  result: "SUPPORTS",
  independence_status: { overall: "PARTIAL", data: "INDEPENDENT", pcs_contamination: "UNCERTAIN" },
  conflicts: [],
  signature: "TEST_ONLY_reviewer_sig",
  timestamp: "2026-09-14T00:00:00Z",
  provenance: "TEST_ONLY",
  ...overrides,
});
