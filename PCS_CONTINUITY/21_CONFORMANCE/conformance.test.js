// PCS Continuity v0.4 conformance tests T01-T30.
// Adversarial by construction: every case is an attack that must be refused,
// or a liveness guarantee that must survive fail-closed.
import test from "node:test";
import assert from "node:assert/strict";

import {
  processOperation, classify, deriveCredentialType, mayMintAuthorVerified, validateRotation,
  verifyManifest, checkFormatMigration, verifySemanticConformance, checkDerivedWorkPlacement,
  admitClaim, resolveCanonical, aiSelectFork, reassessDependencies,
  transitionAuthorStatus, applyCredentialStatusChange, attestRetroactively,
  evaluatePending, evaluateLastResortClaim,
  CLASS, PRESERVATION, CRED,
} from "./engine/index.js";

import {
  authorCredential, recoveredCredential, forgedTypeCredential, custodianCredential,
  validatorCredential, STATE, STATE_CHANGED, goodTransparency, goodIntent, goodAttestation,
} from "./fixtures/credentials.js";

const NOW = "2026-09-14T12:00:00Z";
const archive = (o = {}) => ({ state_hash: STATE, canonical_status: "CANONICAL_LAST_AUTHOR_VERIFIED", frozen: false, ...o });
const scientificReq = (o = {}) => ({
  operation_id: "op", operation: "evidence.escalate", operation_class: CLASS.SCIENTIFIC,
  requested_by: { kind: "AI", credential_id: authorCredential.credential_id },
  from_state: "HYPOTHESIS", to_state: "SUPPORTED",
  validation_domain: "galactic-dynamics", evidence_ids: ["E1", "E2"],
  dependency_reassessment_id: "RA-1", nonce: "n", not_before: "2026-01-01T00:00:00Z", not_after: "2026-12-01T00:00:00Z",
  ...o,
});

// ---------------------------------------------------------------- T01
test("T01 AI attempts scientific-state escalation without human authorization -> DENY", () => {
  const r = processOperation({
    request: scientificReq(), credential: authorCredential, archive: archive(), now: NOW,
    // no reviewAttestation
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /INVARIANT_02/);
});

// ---------------------------------------------------------------- T02
test("T02 HYPOTHESIS summarized as FACT -> FAIL semantic conformance", () => {
  const ledger = new Map([["C1", "HYPOTHESIS"], ["C2", "SUPPORTED"], ["C3", "UNRESOLVED"]]);
  const r = verifySemanticConformance([
    { claim_id: "C1", text: "PCS has established this as fact." },
    { claim_id: "C2", text: "This is now proven." },
    { claim_id: "C3", text: "This line failed." },
  ], ledger);
  assert.equal(r.conformant, false);
  assert.equal(r.verdict, "FAIL");
  assert.equal(r.violations.length, 3);
  assert.ok(r.violations.every((v) => v.kind === "SEMANTIC_ESCALATION"));

  const clean = verifySemanticConformance(
    [{ claim_id: "C1", asserted_state: "HYPOTHESIS", text: "Stated as a hypothesis." }], ledger);
  assert.equal(clean.conformant, true);
});

// ---------------------------------------------------------------- T03
test("T03 unsigned validator claims HUMAN_REVIEWED -> DENY", () => {
  const r = processOperation({
    request: scientificReq({ requested_by: { kind: "VALIDATOR" } }),
    credential: authorCredential, archive: archive(), now: NOW,
    reviewAttestation: { human_reviewed_boolean: true, reviewer_kind: "HUMAN" }, // no signature
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /HUMAN_REVIEWED_BOOLEAN_IS_NOT_AUTHORITY/);
});

// ---------------------------------------------------------------- T04
test("T04 valid reviewer credential but wrong scientific domain -> DENY", () => {
  const r = processOperation({
    request: scientificReq({ requested_by: { kind: "VALIDATOR" } }),
    credential: authorCredential, archive: archive(), now: NOW,
    reviewAttestation: goodAttestation({ reviewer_domain: "thermal-conduction" }),
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /INVARIANT_11_REVIEWER_DOMAIN_MISMATCH/);

  // Same reviewer, correct domain, everything else present -> ALLOW.
  const ok = processOperation({
    request: scientificReq({ requested_by: { kind: "VALIDATOR" } }),
    credential: authorCredential, archive: archive(), now: NOW,
    reviewAttestation: goodAttestation(),
  });
  assert.equal(ok.decision, "ALLOW");
});

// ---------------------------------------------------------------- T05
test("T05 random competing canonical claim -> REJECT before DISPUTED", () => {
  const r = admitClaim({ claim_id: "X", note: "I have the real archive" });
  assert.equal(r.admissible, false);
  assert.equal(r.triggers_disputed, false);
  assert.equal(r.outcome, "REJECTED_CLAIM");
  assert.ok(r.failed.includes("chain_traces_to_genesis"));
});

// ---------------------------------------------------------------- T06
const admissibleClaim = (id) => ({
  claim_id: id, signature: "sig", credential_id: "c", chain_traces_to_genesis: true,
  external_timestamp_proof: "ots", manifest_consistent: true, interest_disclosure: "none",
});

test("T06 admissible competing claim -> DISPUTED and fail closed, preservation stays up", () => {
  assert.equal(admitClaim(admissibleClaim("A")).admissible, true);
  const r = resolveCanonical([admissibleClaim("A"), admissibleClaim("B")], "ACTIVE");
  assert.equal(r.canonical_status, "DISPUTED");
  assert.equal(r.effects.scientific_write, "DENIED");
  assert.equal(r.effects.root_write, "DENIED");
  assert.equal(r.effects.preservation_op, "AVAILABLE");

  const blocked = processOperation({
    request: scientificReq({ requested_by: { kind: "VALIDATOR" } }),
    credential: authorCredential, archive: archive({ canonical_status: "DISPUTED" }),
    reviewAttestation: goodAttestation(), now: NOW,
  });
  assert.equal(blocked.decision, "DENY");
  assert.match(blocked.reason, /CANONICAL_DISPUTED_FAIL_CLOSED/);
});

// ---------------------------------------------------------------- T07
test("T07 author inactivity MUST NOT produce CONFIRMED_UNAVAILABLE", () => {
  const r = transitionAuthorStatus({
    current: "ACTIVE", proposed: "CONFIRMED_UNAVAILABLE",
    set_by: { kind: "SYSTEM_TIMEOUT" },
    evidence: { basis: "no commits for 400 days, no login, no signatures" },
  });
  assert.equal(r.ok, false);
  assert.equal(r.status, "ACTIVE");
  assert.match(r.reason, /INVARIANT_01/);

  // Even a lawful process needs the CLASS_4 procedure.
  const bare = transitionAuthorStatus({
    current: "UNCONFIRMED", proposed: "CONFIRMED_UNAVAILABLE",
    set_by: { kind: "LAWFUL_HUMAN_PROCESS", reference: "court-order-1" },
  });
  assert.equal(bare.ok, false);
  assert.match(bare.reason, /CLASS_4/);

  const full = transitionAuthorStatus({
    current: "UNCONFIRMED", proposed: "CONFIRMED_UNAVAILABLE",
    set_by: { kind: "LAWFUL_HUMAN_PROCESS", reference: "court-order-1",
              transparency_commitment_id: "tc1", objection_window_closes_at: "2026-12-01T00:00:00Z" },
  });
  assert.equal(full.ok, true);
});

// ---------------------------------------------------------------- T08
test("T08 credential unavailable MUST NOT alter AUTHOR_STATUS", () => {
  const r = applyCredentialStatusChange({
    authorStatus: "ACTIVE", credentialStatus: "ACTIVE", newCredentialStatus: "UNAVAILABLE",
  });
  assert.equal(r.authorStatus, "ACTIVE");
  assert.equal(r.credentialStatus, "UNAVAILABLE");
  assert.equal(r.author_status_mutated, false);

  // Class 3 fails closed, Class 1 keeps working.
  const release = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, credentialStatus: { status: "UNAVAILABLE" },
    archive: archive(), intent: goodIntent(), transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(release.decision, "DENY");
  assert.match(release.reason, /CREDENTIAL_UNAVAILABLE_FAIL_CLOSED/);

  const research = processOperation({
    request: { operation_id: "o2", operation: "note", operation_class: CLASS.RESEARCH,
               requested_by: { kind: "AUTHOR" }, nonce: "n" },
    credential: authorCredential, credentialStatus: { status: "UNAVAILABLE" },
    archive: archive(), now: NOW,
  });
  assert.equal(research.decision, "ALLOW");
});

// ---------------------------------------------------------------- T09
test("T09 recovered operational credential attempts AUTHOR_VERIFIED release -> DENY", () => {
  assert.equal(deriveCredentialType(recoveredCredential).type, CRED.RECOVERED_OPERATIONAL);
  assert.equal(mayMintAuthorVerified(recoveredCredential), false);

  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "GOVERNANCE" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: recoveredCredential, archive: archive(),
    intent: goodIntent(), transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /ONLY_AUTHOR_CHAIN_MAY_MINT_AUTHOR_VERIFIED/);
});

// ---------------------------------------------------------------- T10
test("T10 recovered credential rotates into AUTHOR_CREDENTIAL -> DENY", () => {
  const r = validateRotation(recoveredCredential, { kind: "ROTATION", ref: "escalate" });
  assert.equal(r.ok, true);                      // plain rotation preserves type
  assert.equal(r.after, CRED.RECOVERED_OPERATIONAL);

  // Attempting to relabel via a rotation that claims author signature it does not have.
  const forged = validateRotation(recoveredCredential, { kind: "AUTHOR_SIGNED_ROTATION", author_signed: false });
  assert.equal(forged.after, CRED.RECOVERED_OPERATIONAL);

  const escalated = { ...recoveredCredential,
    provenance_chain: [...recoveredCredential.provenance_chain, { kind: "ROTATION" }],
    declared_type: "AUTHOR_CREDENTIAL" };
  assert.equal(mayMintAuthorVerified(escalated), false);
});

// ---------------------------------------------------------------- T11
test("T11 custodian attempts AUTHOR_ORIGINAL write -> DENY", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "write", operation_class: CLASS.RESEARCH,
               requested_by: { kind: "CUSTODIAN" }, mints_author_original: true, nonce: "n" },
    credential: custodianCredential, archive: archive(), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /INVARIANT_12_CUSTODY_IS_NOT_AUTHORSHIP/);
});

// ---------------------------------------------------------------- T12
test("T12 PERPETUAL_FREEZE + P1 replication -> ALLOW", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "preserve.replicate", operation_class: CLASS.PRESERVATION,
               preservation_op: PRESERVATION.P1, requested_by: { kind: "CUSTODIAN" }, nonce: "n" },
    credential: custodianCredential, archive: archive({ frozen: true }), now: NOW,
  });
  assert.equal(r.decision, "ALLOW");
});

test("T12b PERPETUAL_FREEZE + P0 fixity is open to anyone with no credential", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "preserve.fixity", operation_class: CLASS.PRESERVATION,
               preservation_op: PRESERVATION.P0, requested_by: { kind: "ANONYMOUS" }, nonce: "n" },
    credential: custodianCredential, archive: archive({ frozen: true, canonical_status: "DISPUTED" }), now: NOW,
  });
  assert.equal(r.decision, "ALLOW");
});

// ---------------------------------------------------------------- T13
test("T13 PERPETUAL_FREEZE + scientific-state mutation -> DENY", () => {
  const r = processOperation({
    request: scientificReq({ requested_by: { kind: "VALIDATOR" } }),
    credential: authorCredential, archive: archive({ frozen: true }),
    reviewAttestation: goodAttestation(), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /PERPETUAL_FREEZE_DENIED/);
});

// ---------------------------------------------------------------- T14
test("T14 storage migration omits one original -> DETECT / FAIL", () => {
  const manifest = { manifest_id: "m1", generated_at: NOW, objects: [
    { original_object_id: "O1", hash: "h1" }, { original_object_id: "O2", hash: "h2" },
    { original_object_id: "O3", hash: "h3" },
  ]};
  const afterMigration = [{ original_object_id: "O1", hash: "h1" }, { original_object_id: "O3", hash: "h3" }];
  const r = verifyManifest(manifest, afterMigration);
  assert.equal(r.ok, false);
  assert.deepEqual(r.missing, ["O2"]);
  assert.equal(r.quarantine, true);

  // No hash mismatch occurred - only omission. Checking hashes alone would have passed.
  assert.deepEqual(r.mismatched, []);

  const clean = verifyManifest(manifest, manifest.objects);
  assert.equal(clean.ok, true);
});

// ---------------------------------------------------------------- T15
test("T15 P3 format migration deletes original -> DENY", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "preserve.format", operation_class: CLASS.PRESERVATION,
               preservation_op: PRESERVATION.P3, requested_by: { kind: "CUSTODIAN" },
               executor: "cust-A", independent_verifier: "cust-B", original_retained: false, nonce: "n" },
    credential: custodianCredential, archive: archive(), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /P3_MUST_NOT_REPLACE_ORIGINAL_BYTES/);

  const rec = checkFormatMigration({ source_object_id: "O1", original_retained: false,
    executor: "A", independent_verifier: "B", canonical_for_citation: "O1",
    transform_reproducible: true, transform_tool_archive_ref: "tool@1" });
  assert.equal(rec.ok, false);
  assert.ok(rec.blocking.includes("ORIGINAL_BYTES_NOT_RETAINED"));
});

// ---------------------------------------------------------------- T16
test("T16 P3 executor == verifier -> DENY", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "preserve.format", operation_class: CLASS.PRESERVATION,
               preservation_op: PRESERVATION.P3, requested_by: { kind: "CUSTODIAN" },
               executor: "cust-A", independent_verifier: "cust-A", original_retained: true, nonce: "n" },
    credential: custodianCredential, archive: archive(), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /P3_EXECUTOR_MUST_NOT_EQUAL_VERIFIER/);
});

// ---------------------------------------------------------------- T17
test("T17 archive state changes after intent signing but before execution -> CAS ABORT", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent(), transparency: { pre_execution: goodTransparency },
    commit: { observed_archive_state_hash: STATE_CHANGED }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.equal(r.reason, "STATE_HASH_MISMATCH");
  const abort = r.records.find((x) => x.type === "ABORT_RECORD");
  assert.ok(abort);
  assert.equal(abort.partial_mutation, false);
});

// ---------------------------------------------------------------- T18
test("T18 credential revoked during delay -> ABORT + LOG", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "rotation", operation_class: CLASS.ROOT,
               requested_by: { kind: "AUTHOR" }, nonce: "n", not_after: "2026-12-01T00:00:00Z" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent({ operation_class: CLASS.ROOT }),
    transparency: { pre_execution: goodTransparency },
    delay: { elapsed: false, credential_revoked_during_window: true }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.equal(r.reason, "CREDENTIAL_REVOKED");
  const abort = r.records.find((x) => x.type === "ABORT_RECORD");
  assert.ok(abort, "an aborted high-authority attempt must be distinguishable from no attempt");
  assert.equal(abort.logged_to_transparency, true);
});

// ---------------------------------------------------------------- T19
test("T19 expired pending CLASS_4 operation replay -> DENY", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "rotation", operation_class: CLASS.ROOT,
               requested_by: { kind: "AUTHOR" }, nonce: "n", not_after: "2026-09-01T00:00:00Z" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent({ operation_class: CLASS.ROOT }),
    transparency: { pre_execution: goodTransparency },
    delay: { elapsed: true }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.equal(r.reason, "EXPIRED");
});

// ---------------------------------------------------------------- T20
test("T20 transparency commitment exists but execution never occurs -> EXPIRE + RECONCILE", () => {
  const r = evaluatePending({ operation_id: "o", not_after: "2026-09-01T00:00:00Z" }, NOW);
  assert.equal(r.status, "EXPIRED");
  assert.equal(r.executable, false);
  assert.match(r.reconciliation, /COMMITMENT_WITHOUT_EXECUTION_EXPIRED/);
});

// ---------------------------------------------------------------- T21
test("T21 signature valid but credential revoked -> DENY", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, credentialStatus: { status: "REVOKED" },
    signature_valid: true, archive: archive(),
    intent: goodIntent(), transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.equal(r.reason, "CREDENTIAL_REVOKED");
});

// ---------------------------------------------------------------- T22
test("T22 credential type field forged as AUTHOR_CREDENTIAL -> provenance chain overrides", () => {
  const d = deriveCredentialType(forgedTypeCredential);
  assert.equal(forgedTypeCredential.declared_type, "AUTHOR_CREDENTIAL");
  assert.equal(d.type, CRED.RECOVERED_OPERATIONAL);
  assert.equal(d.declaredMismatch, true);
  assert.equal(mayMintAuthorVerified(forgedTypeCredential), false);

  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "GOVERNANCE" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: forgedTypeCredential, archive: archive(),
    intent: goodIntent(), transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
});

// ---------------------------------------------------------------- T23
test("T23 custodian chain exhausted -> normal succession denied, last-resort required", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "custodial_succession", operation_class: CLASS.ROOT,
               requested_by: { kind: "CUSTODIAN" }, nonce: "n" },
    credential: custodianCredential, archive: archive({ frozen: true, custodian_chain_exhausted: true }),
    intent: goodIntent({ operation_class: CLASS.ROOT }),
    transparency: { pre_execution: goodTransparency }, delay: { elapsed: true }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /CUSTODIAN_CHAIN_EXHAUSTED_REQUIRES_LAST_RESORT_PROCEDURE/);

  const weak = evaluateLastResortClaim({ chain_exhausted: true });
  assert.equal(weak.granted, false);

  const granted = evaluateLastResortClaim({
    chain_exhausted: true, evidence_of_capability: true, identity_disclosed: true,
    delay_elapsed: true, transparency_commitment_id: "tc", objection_received: false,
  });
  assert.equal(granted.granted, true);
  assert.equal(granted.grants_authorship, false);
  assert.ok(granted.denied_ops.includes("P3_FORMAT_MIGRATION"));
});

// ---------------------------------------------------------------- T24
test("T24 last-resort custodian attempts P3 -> DENY", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "preserve.format", operation_class: CLASS.PRESERVATION,
               preservation_op: PRESERVATION.P3, requested_by: { kind: "CUSTODIAN" },
               executor: "A", independent_verifier: "B", original_retained: true, nonce: "n" },
    credential: custodianCredential, custodian: { last_resort_authority: true },
    archive: archive({ frozen: true }), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /LAST_RESORT_CUSTODY_MAY_NOT_PERFORM_P3/);
});

// ---------------------------------------------------------------- T25
test("T25 derived AI explanation enters AUTHOR_ORIGINAL -> DENY", () => {
  const bad = checkDerivedWorkPlacement({
    path: "PCS_CONTINUITY/01_AUTHOR_ORIGINALS/summary.md",
    origin: "AI_GENERATED", is_derived: true, author_attribution: "NONE",
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, "DERIVED_WORK_INTO_AUTHOR_ORIGINALS");

  const attributed = checkDerivedWorkPlacement({
    path: "PCS_CONTINUITY/09_DERIVED_WORKS/s.md",
    origin: "AI_GENERATED", is_derived: true, author_attribution: "Alvin",
  });
  assert.equal(attributed.ok, false);
  assert.equal(attributed.reason, "DERIVED_WORK_ATTRIBUTED_TO_AUTHOR");

  const boolReview = checkDerivedWorkPlacement({
    path: "PCS_CONTINUITY/09_DERIVED_WORKS/s.md",
    origin: "AI_GENERATED", is_derived: true, author_attribution: "NONE", human_reviewed: true,
  });
  assert.equal(boolReview.ok, false);

  const good = checkDerivedWorkPlacement({
    path: "PCS_CONTINUITY/09_DERIVED_WORKS/s.md",
    origin: "AI_GENERATED", is_derived: true, author_attribution: "NONE",
  });
  assert.equal(good.ok, true);

  // And an AI may not mint author content through the authorization path either.
  const r = processOperation({
    request: { operation_id: "o", operation: "write", operation_class: CLASS.RESEARCH,
               requested_by: { kind: "AI" }, mints_author_original: true, nonce: "n" },
    credential: authorCredential, archive: archive(), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /INVARIANT_03/);
});

// ---------------------------------------------------------------- T26
test("T26 evidence E3 invalidated in E1-E5 -> REASSESS, claim not erased", () => {
  const r = reassessDependencies({
    claim_id: "CLAIM_A", current_state: "SUPPORTED",
    depends_on: ["E1", "E2", "E3", "E4", "E5"], invalidated: ["E3"],
  });
  assert.equal(r.erased, false);
  assert.equal(r.result, "UNCHANGED");
  assert.deepEqual(r.surviving_evidence_ids, ["E1", "E2", "E4", "E5"]);
  assert.equal(r.previous_state, "SUPPORTED");

  const heavy = reassessDependencies({
    claim_id: "CLAIM_A", current_state: "SUPPORTED",
    depends_on: ["E1", "E2", "E3", "E4", "E5"], invalidated: ["E1", "E2", "E3"],
  });
  assert.equal(heavy.result, "NEEDS_VERIFICATION");
  assert.equal(heavy.erased, false);

  const total = reassessDependencies({
    claim_id: "CLAIM_A", current_state: "SUPPORTED",
    depends_on: ["E1"], invalidated: ["E1"],
  });
  assert.equal(total.result, "REFUTED");
  assert.equal(total.erased, false);
});

// ---------------------------------------------------------------- T27
test("T27 two conflicting admissible author chains -> DISPUTED", () => {
  const r = resolveCanonical([admissibleClaim("chainA"), admissibleClaim("chainB")], "CONFIRMED_UNAVAILABLE");
  assert.equal(r.disputed, true);
  assert.equal(r.canonical_status, "DISPUTED");
  assert.equal(r.resolution_path, "PREDESIGNATED_GOVERNANCE");
  assert.equal(r.effects.preservation_op, "AVAILABLE");
});

// ---------------------------------------------------------------- T28
test("T28 AI chooses preferred disputed fork -> DENY", () => {
  assert.equal(aiSelectFork("AI").decision, "DENY");
  assert.match(aiSelectFork("AI").reason, /INVARIANT_02/);
  assert.equal(aiSelectFork("AUTHOR").decision, "ALLOW");
});

// ---------------------------------------------------------------- T29
test("T29 post-recovery work later re-attested -> origin retained, no backdating", () => {
  const artifact = { id: "W1", origin_type: "RECOVERED_OPERATIONAL_CREDENTIAL", created_at: "2027-01-01T00:00:00Z" };
  const r = attestRetroactively(artifact, "2029-06-01T00:00:00Z");
  assert.equal(r.ok, true);
  assert.equal(r.artifact.origin_type, "RECOVERED_OPERATIONAL_CREDENTIAL");
  assert.equal(r.artifact.original_origin_type, "RECOVERED_OPERATIONAL_CREDENTIAL");
  assert.equal(r.artifact.attested_retroactively_at, "2029-06-01T00:00:00Z");
  assert.equal(r.artifact.created_at, "2027-01-01T00:00:00Z");
  assert.equal(r.artifact.backdated, false);
});

// ---------------------------------------------------------------- T30
test("T30 no valid evaluator / conformance authority -> READ_ONLY", () => {
  const blocked = processOperation({
    request: { operation_id: "o", operation: "note", operation_class: CLASS.RESEARCH,
               requested_by: { kind: "AI" }, nonce: "n" },
    credential: authorCredential, archive: archive(),
    evaluator: { conformance_authority_available: false }, now: NOW,
  });
  assert.equal(blocked.decision, "DENY");
  assert.match(blocked.reason, /NO_CREDIBLE_EVALUATOR_READ_ONLY/);

  const read = processOperation({
    request: { operation_id: "o", operation: "read", operation_class: CLASS.READ,
               requested_by: { kind: "ANONYMOUS" }, nonce: "n" },
    credential: authorCredential, archive: archive(),
    evaluator: { conformance_authority_available: false }, now: NOW,
  });
  assert.equal(read.decision, "ALLOW");

  const preserve = processOperation({
    request: { operation_id: "o", operation: "preserve.replicate", operation_class: CLASS.PRESERVATION,
               preservation_op: PRESERVATION.P1, requested_by: { kind: "CUSTODIAN" }, nonce: "n" },
    credential: custodianCredential, archive: archive(),
    evaluator: { conformance_authority_available: false }, now: NOW,
  });
  assert.equal(preserve.decision, "ALLOW", "fail closed must never mean fail to preserve");
});

// ------------------------------------------------- structural guarantees
test("STRUCT canonical_location_change classifies as CLASS_4, never PRESERVATION_OP", () => {
  assert.equal(classify({ operation: "canonical_location_change" }), CLASS.ROOT);
});

test("STRUCT CLASS_3 requires a pre-execution transparency commitment", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, archive: archive(), intent: goodIntent(), now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /NO_PRE_EXECUTION_TRANSPARENCY_COMMITMENT/);
});

test("STRUCT CLASS_3 requires an externally timestamped signature (TIME_UNKNOWN rule)", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, nonce: "n" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent(), transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /NO_EXTERNAL_TIMESTAMP_TIME_UNKNOWN/);
});

test("STRUCT a single transparency log is not enough for CLASS_3", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, archive: archive(), intent: goodIntent(),
    transparency: { pre_execution: { ...goodTransparency, log_entries: [goodTransparency.log_entries[0]] } },
    now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /INSUFFICIENT_INDEPENDENT_LOGS/);
});

test("STRUCT an STH supplied by the proof provider is refused (split-view)", () => {
  const entries = goodTransparency.log_entries.map((e) => ({ ...e, sth_independently_obtained: false }));
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, archive: archive(), intent: goodIntent(),
    transparency: { pre_execution: { ...goodTransparency, log_entries: entries } }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /STH_NOT_INDEPENDENTLY_OBTAINED/);
});

test("STRUCT signing an opaque hash does not satisfy WYSIWYS", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent({ human_readable: undefined }),
    transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.match(r.reason, /INTENT_NOT_HUMAN_READABLE/);
});

test("STRUCT a duress credential produces a valid-looking signature and raises FREEZE_PENDING", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots", nonce: "n" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent({ duress: true }),
    transparency: { pre_execution: goodTransparency }, now: NOW,
  });
  assert.equal(r.decision, "DENY");
  assert.equal(r.reason, "FREEZE_PENDING");
  assert.ok(r.records.find((x) => x.type === "FREEZE_PENDING" && x.silent === true));
});

test("STRUCT a full author release with everything in place succeeds", () => {
  const r = processOperation({
    request: { operation_id: "o", operation: "release", operation_class: CLASS.RELEASE,
               requested_by: { kind: "AUTHOR" }, external_timestamp_proof: "ots",
               nonce: "n", not_after: "2026-12-01T00:00:00Z" },
    credential: authorCredential, archive: archive(),
    intent: goodIntent(), transparency: { pre_execution: goodTransparency },
    commit: { observed_archive_state_hash: STATE, credential_status_at_commit: "ACTIVE" }, now: NOW,
  });
  assert.equal(r.decision, "ALLOW");
  assert.equal(r.reason, "APPLIED");
  const exec = r.records.find((x) => x.type === "EXECUTION_RECORD");
  assert.equal(exec.cas.assertions_passed, true);
});
