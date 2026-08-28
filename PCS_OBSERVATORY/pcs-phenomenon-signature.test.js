import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { PHENOMENON_SIGNATURE_SCHEMA, buildPhenomenonSignatureV1, phenomenonSignatureFingerprint } from "./pcs-phenomenon-signature.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
async function graph(id, text, title = "Signature study") { const artifact = await Core.normalizeTextArtifact({ id, title, text, pages: [{ page: 1, text }] }); return buildUnifiedProductionGraph(artifact, Core.buildResearchGraph); }

test("S7 schema consumes the single production graph and preserves evidence identity", async () => {
  const g = await graph("s7-flow", "Measured velocity flow diffuses through a volume over time and converges to equilibrium.");
  const s = g.phenomenonSignature;
  assert.equal(s.schema_version, PHENOMENON_SIGNATURE_SCHEMA);
  assert.equal(s.artifact_id, g.artifact.id);
  for (const field of ["domain","phenomenon_families","spatial_character","dimensional_character","scale","quantities","observable_variables","dynamic_behaviors","temporal_modes","directionality","state_transition_properties","field_flow_trajectory_characteristics","data_requirements","renderer_requirements","search_features","exclusion_features","evidence_ids","completeness","status"]) assert.ok(Object.hasOwn(s, field), field);
  const valid = new Set(g.evidence.map((entry) => entry.id));
  assert.ok(s.evidence_ids.length > 0);
  assert.ok(s.evidence_ids.every((id) => valid.has(id)));
  assert.equal(s.domain.values.includes("nD"), false);
  assert.ok(s.quantities.values.length > 0);
});

test("S7 does not rerun or mutate S3 through S6", async () => {
  const g = await graph("s7-fingerprint", "The amplitude oscillates periodically with time and approaches equilibrium.");
  const before = JSON.stringify({ phenomena:g.phenomena, behaviors:g.behaviors, renderer:g.rendererCapabilities, integrated:g.integratedVisualModel, evidence:g.evidence });
  const first = phenomenonSignatureFingerprint(g.phenomenonSignature);
  const second = phenomenonSignatureFingerprint(buildPhenomenonSignatureV1(g));
  assert.equal(first, second);
  assert.equal(JSON.stringify({ phenomena:g.phenomena, behaviors:g.behaviors, renderer:g.rendererCapabilities, integrated:g.integratedVisualModel, evidence:g.evidence }), before);
  assert.deepEqual([g.productionPipeline.s3Runs,g.productionPipeline.s4Runs,g.productionPipeline.s5AdapterRuns], [1,1,1]);
});

test("quantum signature remains abstract and carries physical exclusions", async () => {
  const g = await graph("s7-quantum", "Quantum states in Hilbert space undergo convolution iteration and converge to an invariant entropy distribution under an operator transformation.", "Quantum convolution");
  const s = g.phenomenonSignature;
  assert.match(JSON.stringify(s), /HILBERT_SPACE|STATE_SPACE|ABSTRACT_DOMAIN/);
  assert.ok(s.exclusion_features.values.includes("NO_PHYSICAL_XYZ"));
  assert.ok(s.exclusion_features.values.includes("NO_PARTICLE_TRAJECTORY"));
  assert.doesNotMatch(JSON.stringify(s), /PHYSICAL_TRAJECTORY|EARTH_COORDINATES|PARTICLE_SYSTEM/);
});

test("negative artifact has unavailable signature without invented search claims", async () => {
  const g = await graph("s7-negative", "Welcome. Introductions. Lunch arrangements. Closing remarks.", "Meeting agenda");
  assert.equal(g.phenomenonSignature.status, "UNAVAILABLE");
  assert.deepEqual(g.phenomenonSignature.phenomenon_families.values, []);
  assert.deepEqual(g.phenomenonSignature.dynamic_behaviors.values, []);
  assert.deepEqual(g.phenomenonSignature.search_features.values, []);
});

test("unknown values stay unavailable instead of becoming evidence-backed properties", async () => {
  const g = await graph("s7-unknown", "A scientific concept is mentioned without measurements or defined dynamics.");
  for (const field of ["domain","phenomenon_families","quantities","dynamic_behaviors"]) assert.equal(g.phenomenonSignature[field].values.includes("UNKNOWN"), false);
});
